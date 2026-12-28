package com.rs4studio.ble

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.BluetoothLeScanner
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import com.rs4studio.data.DeviceProfileEntity
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.util.UUID

enum class TransferState {
    IDLE, SCANNING, CONNECTING, CONNECTED, MTU_NEGOTIATED, START_FRAME,
    SENDING_CHUNKS, WAITING_ACK, RETRYING, COMPLETE, ABORTED, ERROR
}

data class DiscoveredDevice(
    val name: String,
    val address: String,
    val rssi: Int,
    val isHaylouMatch: Boolean,
    val isBonded: Boolean = false,
    val isSystemConnected: Boolean = false,
    val device: BluetoothDevice
)

data class PacketFrameLog(
    val timestampMs: Long,
    val direction: String,
    val frameType: String,
    val seq: Int,
    val hexPreview: String
)

data class ParsedQrWatch(
    val macAddress: String?,
    val displayName: String,
    val hintToken: String?,
    val rawPayload: String
)

/**
 * Production-hardened Android Bluetooth Low Energy scanner + BluetoothGatt client for Haylou RS4 Plus (LS11).
 *
 * Key stability fixes against instant connect-then-disconnect:
 * 1. All BluetoothGatt operations run strictly on the Main Looper thread.
 * 2. Closing a previous GATT handle waits 350ms after disconnect() instead of calling close() immediately.
 * 3. GATT cache refresh() is triggered safely before discovering services.
 * 4. MTU negotiation is NOT forced automatically right after connecting (many Haylou/Realtek watches drop the
 *    link when an unauthenticated client immediately calls requestMtu). Users can tap "Negotiate MTU" safely.
 * 5. Automatic retry with fallback (TRANSPORT_LE -> autoConnect) on transient status=133 / 8 / 62 errors.
 * 6. Lists already-bonded and system-connected GATT devices alongside live BLE scan results.
 */
class BleUploader(private val appContext: Context, var profile: DeviceProfileEntity) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val bluetoothManager: BluetoothManager? =
        appContext.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    private val adapter: BluetoothAdapter? get() = bluetoothManager?.adapter
    private val scanner: BluetoothLeScanner? get() = adapter?.bluetoothLeScanner

    private var activeGatt: BluetoothGatt? = null
    private var detectedWriteChar: BluetoothGattCharacteristic? = null
    private var detectedNotifyChar: BluetoothGattCharacteristic? = null
    private var targetDevice: DiscoveredDevice? = null
    private var userRequestedDisconnect = false
    private var retryAttempt = 0
    private val maxConnectRetries = 2
    private var scanTimeoutRunnable: Runnable? = null
    private var pendingGattAction: Runnable? = null
    private var retryRunnable: Runnable? = null

    private val _state = MutableStateFlow(TransferState.IDLE)
    val state: StateFlow<TransferState> = _state

    private val _isScanning = MutableStateFlow(false)
    val isScanning: StateFlow<Boolean> = _isScanning

    private val _devices = MutableStateFlow<List<DiscoveredDevice>>(emptyList())
    val devices: StateFlow<List<DiscoveredDevice>> = _devices

    private val _connectedDeviceLabel = MutableStateFlow<String?>(null)
    val connectedDeviceLabel: StateFlow<String?> = _connectedDeviceLabel

    private val _discoveredServices = MutableStateFlow<List<String>>(emptyList())
    val discoveredServices: StateFlow<List<String>> = _discoveredServices

    private val _negotiatedMtu = MutableStateFlow<Int?>(null)
    val negotiatedMtu: StateFlow<Int?> = _negotiatedMtu

    private val _lastErrorCode = MutableStateFlow<Int?>(null)
    val lastErrorCode: StateFlow<Int?> = _lastErrorCode

    private val _lastErrorMessage = MutableStateFlow<String?>(null)
    val lastErrorMessage: StateFlow<String?> = _lastErrorMessage

    private val _lastQrSummary = MutableStateFlow<String?>(null)
    val lastQrSummary: StateFlow<String?> = _lastQrSummary

    private val _detectedWriteUuid = MutableStateFlow<String?>(null)
    val detectedWriteUuid: StateFlow<String?> = _detectedWriteUuid

    private val _detectedNotifyUuid = MutableStateFlow<String?>(null)
    val detectedNotifyUuid: StateFlow<String?> = _detectedNotifyUuid

    private val _logs = MutableStateFlow<List<PacketFrameLog>>(emptyList())
    val logs: StateFlow<List<PacketFrameLog>> = _logs

    private val cccdUuid: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")

    val serviceUuid: UUID get() = UUID.fromString(profile.serviceUuid)
    val writeUuid: UUID get() = UUID.fromString(profile.writeCharUuid)
    val notifyUuid: UUID get() = UUID.fromString(profile.notifyCharUuid)

    fun isBluetoothEnabled(): Boolean = adapter?.isEnabled == true

    private fun normalizeMac(candidate: String): String? {
        val cleaned = candidate.trim().replace("-", ":").uppercase()
        val withColons = if (cleaned.length == 12 && cleaned.all { it in "0123456789ABCDEF" }) {
            cleaned.chunked(2).joinToString(":")
        } else {
            cleaned
        }
        return withColons.takeIf { BluetoothAdapter.checkBluetoothAddress(it) }
    }

    /**
     * Parses Haylou RS4 Plus (LS11) and generic smartwatch pairing QR codes.
     * Supports raw MACs, URL query parameters (?mac= / ?addr= / ?bt= / ?m= / ?did=), JSON, or bare 12-hex IDs.
     */
    fun parseQrWatchPayload(raw: String): ParsedQrWatch {
        val trimmed = raw.trim()
        val normalizedText = trimmed
            .replace("%3A", ":", ignoreCase = true)
            .replace("%2D", "-", ignoreCase = true)

        val colonOrDash = Regex("([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}")
            .find(normalizedText)?.value?.let(::normalizeMac)

        val queryMac = Regex(
            "(?:mac|addr|address|bt|baddr|m)=([0-9A-Fa-f]{12})(?:[^0-9A-Fa-f]|$)",
            RegexOption.IGNORE_CASE
        ).find(normalizedText)?.groupValues?.getOrNull(1)?.let(::normalizeMac)

        val jsonMac = Regex("\"mac\"\\s*:\\s*\"([^\"]+)\"", RegexOption.IGNORE_CASE)
            .find(normalizedText)?.groupValues?.getOrNull(1)?.let(::normalizeMac)

        val bareHex = Regex("\\b([0-9A-Fa-f]{12})\\b")
            .find(normalizedText)?.groupValues?.getOrNull(1)?.let(::normalizeMac)

        val mac = colonOrDash ?: jsonMac ?: queryMac ?: bareHex

        val nameMatch = Regex(
            "(?:name|model|dev|device)=([^&\\s]+)",
            RegexOption.IGNORE_CASE
        ).find(normalizedText)?.groupValues?.getOrNull(1)
            ?.replace("+", " ")
            ?.replace("%20", " ")

        val jsonName = Regex("\"(?:name|model)\"\\s*:\\s*\"([^\"]+)\"", RegexOption.IGNORE_CASE)
            .find(normalizedText)?.groupValues?.getOrNull(1)

        val displayName = when {
            !nameMatch.isNullOrBlank() -> nameMatch
            !jsonName.isNullOrBlank() -> jsonName
            normalizedText.contains("LS11", ignoreCase = true) -> "Haylou RS4 Plus (LS11)"
            normalizedText.contains("RS4", ignoreCase = true) -> "Haylou RS4 Plus"
            normalizedText.contains("Haylou", ignoreCase = true) -> "Haylou Watch"
            else -> "Haylou RS4 Plus (QR)"
        }

        val hint = Regex("(?:sn|did|id|code)=([A-Za-z0-9_-]{3,})", RegexOption.IGNORE_CASE)
            .find(normalizedText)?.groupValues?.getOrNull(1)
            ?: mac?.takeLast(5)

        return ParsedQrWatch(
            macAddress = mac,
            displayName = displayName,
            hintToken = hint,
            rawPayload = trimmed
        )
    }

    @SuppressLint("MissingPermission")
    fun connectByMac(mac: String, displayName: String? = null, initiateBond: Boolean = false): Boolean {
        val currentAdapter = adapter
        if (currentAdapter == null || !currentAdapter.isEnabled) {
            _state.value = TransferState.ERROR
            _lastErrorMessage.value = "Bluetooth is OFF — turn it ON before connecting via QR."
            log("SYS", "QR", 0, "Bluetooth OFF — cannot connect to $mac")
            return false
        }
        val normalized = normalizeMac(mac)
        if (normalized == null) {
            _lastQrSummary.value = "Invalid MAC format: $mac"
            log("SYS", "QR", 0, "Invalid MAC address: $mac")
            return false
        }
        return try {
            val remote = currentAdapter.getRemoteDevice(normalized)
            val resolvedName = try {
                remote.name?.takeIf { it.isNotBlank() } ?: displayName ?: "Haylou RS4 Plus"
            } catch (_: SecurityException) {
                displayName ?: "Haylou RS4 Plus"
            }
            val bonded = try {
                remote.bondState == BluetoothDevice.BOND_BONDED
            } catch (_: SecurityException) {
                false
            }
            val entry = DiscoveredDevice(
                name = resolvedName,
                address = normalized,
                rssi = -40,
                isHaylouMatch = true,
                isBonded = bonded,
                device = remote
            )
            upsertDevice(entry)
            _lastQrSummary.value = "QR target: $resolvedName ($normalized)"
            log("SYS", "QR", 0, "Linking directly via QR MAC $normalized")
            // Do NOT invoke createBond() simultaneously with connectGatt() — that causes Android status=133/22 races.
            // Use the explicit Pair (Bond) button only after GATT services are discovered if desired.
            if (initiateBond && !bonded) {
                log("SYS", "INFO", 0, "Tip: connect first, then tap Pair (Bond) or Enable Notify once GATT discovers.")
            }
            connect(entry)
            true
        } catch (e: Exception) {
            _state.value = TransferState.ERROR
            _lastErrorMessage.value = "QR connect failed: ${e.message}"
            log("SYS", "QR_ERR", 0, "Failed to link $normalized: ${e.message}")
            false
        }
    }

    @SuppressLint("MissingPermission")
    fun connectFromQr(rawPayload: String): Boolean {
        val parsed = parseQrWatchPayload(rawPayload)
        if (parsed.rawPayload.isBlank()) {
            _lastQrSummary.value = "Empty QR code payload."
            return false
        }
        log("SYS", "QR", 0, "Decoded QR: ${parsed.rawPayload.take(96)}")
        val mac = parsed.macAddress
        return if (mac != null) {
            connectByMac(mac, parsed.displayName, initiateBond = false)
        } else {
            val hint = parsed.hintToken ?: parsed.rawPayload.take(18)
            _lastQrSummary.value = "No MAC found in QR ($hint). Scanning nearby Haylou watches…"
            log("SYS", "QR", 0, "No MAC in QR text — starting BLE scan to match '$hint'")
            startScan()
            false
        }
    }

    @SuppressLint("MissingPermission")
    fun requestBond() {
        runOnMain {
            val dev = activeGatt?.device ?: targetDevice?.device
            if (dev == null) {
                log("SYS", "BOND", 0, "Select or scan a watch first to pair.")
                return@runOnMain
            }
            try {
                val ok = dev.createBond()
                log("SYS", "BOND", 0, "createBond() called for ${dev.address} -> $ok")
            } catch (e: SecurityException) {
                log("SYS", "PERM", 0, "Missing permission to pair watch: ${e.message}")
            } catch (e: Exception) {
                log("SYS", "BOND", 0, "Pairing failed: ${e.message}")
            }
        }
    }

    private fun runOnMain(action: () -> Unit) {
        if (Looper.myLooper() == Looper.getMainLooper()) action() else mainHandler.post(action)
    }

    private fun explainGattStatus(status: Int): String = when (status) {
        0 -> "Normal disconnect (0)"
        8 -> "Connection timeout (8) — keep the watch close and awake"
        19 -> "Watch terminated connection (19) — Force Stop Haylou Fun app or wait for watch auth"
        22 -> "Phone ended connection (22) — Bluetooth stack or bonding conflict"
        62 -> "Failed to establish BLE link (62) — retry or toggle Bluetooth OFF/ON"
        133 -> "Android GATT busy/error (133) — retrying automatically; if repeated toggle Bluetooth"
        257 -> "GATT failure (257) — restart Bluetooth and try again"
        else -> "GATT status=$status"
    }

    private fun matchesHaylou(name: String): Boolean {
        val lower = name.lowercase()
        val filterPrefix = profile.deviceFilter.lowercase().take(5)
        return lower.contains("haylou") ||
            lower.contains("ls11") ||
            lower.contains("rs4") ||
            (filterPrefix.isNotBlank() && lower.contains(filterPrefix))
    }

    @SuppressLint("MissingPermission")
    private fun upsertDevice(entry: DiscoveredDevice) {
        val current = _devices.value.toMutableList()
        val idx = current.indexOfFirst { it.address == entry.address }
        if (idx >= 0) {
            val prev = current[idx]
            current[idx] = entry.copy(
                name = if (entry.name == "Unknown BLE Device" && prev.name != "Unknown BLE Device") prev.name else entry.name,
                isBonded = entry.isBonded || prev.isBonded,
                isSystemConnected = entry.isSystemConnected || prev.isSystemConnected,
                isHaylouMatch = entry.isHaylouMatch || prev.isHaylouMatch
            )
        } else {
            current.add(entry)
        }
        current.sortWith(
            compareByDescending<DiscoveredDevice> { it.isHaylouMatch }
                .thenByDescending { it.isSystemConnected }
                .thenByDescending { it.isBonded }
                .thenByDescending { it.rssi }
        )
        _devices.value = current
    }

    @SuppressLint("MissingPermission")
    fun loadKnownDevices() {
        try {
            val mgr = bluetoothManager
            val systemConnected = try {
                mgr?.getConnectedDevices(BluetoothProfile.GATT).orEmpty()
            } catch (_: Exception) {
                emptyList()
            }
            systemConnected.forEach { dev ->
                val name = dev.name ?: "Connected BLE Device"
                upsertDevice(
                    DiscoveredDevice(
                        name = name,
                        address = dev.address,
                        rssi = -45,
                        isHaylouMatch = matchesHaylou(name),
                        isBonded = dev.bondState == BluetoothDevice.BOND_BONDED,
                        isSystemConnected = true,
                        device = dev
                    )
                )
            }
            val bonded = adapter?.bondedDevices.orEmpty()
            bonded.forEach { dev ->
                val name = dev.name ?: "Paired Watch"
                if (dev.type != BluetoothDevice.DEVICE_TYPE_CLASSIC) {
                    upsertDevice(
                        DiscoveredDevice(
                            name = name,
                            address = dev.address,
                            rssi = -55,
                            isHaylouMatch = matchesHaylou(name),
                            isBonded = true,
                            isSystemConnected = systemConnected.any { it.address == dev.address },
                            device = dev
                        )
                    )
                }
            }
            if (systemConnected.isNotEmpty() || bonded.isNotEmpty()) {
                log("SYS", "KNOWN", 0, "Loaded ${bonded.size} paired & ${systemConnected.size} active GATT devices.")
            }
        } catch (e: SecurityException) {
            log("SYS", "PERM", 0, "Need BLUETOOTH_CONNECT permission to read paired watches.")
        }
    }

    private fun refreshDeviceCache(gatt: BluetoothGatt) {
        try {
            val refresh = gatt.javaClass.getMethod("refresh")
            val ok = refresh.invoke(gatt) as? Boolean
            log("SYS", "CACHE", 0, "GATT cache refresh=$ok")
        } catch (_: Exception) {
            // Hidden API may be unavailable on some Android builds; safe to ignore
        }
    }

    private fun cancelScheduledWork() {
        pendingGattAction?.let { mainHandler.removeCallbacks(it) }
        pendingGattAction = null
        retryRunnable?.let { mainHandler.removeCallbacks(it) }
        retryRunnable = null
    }

    @SuppressLint("MissingPermission")
    private fun closeGattHandle(gatt: BluetoothGatt?) {
        if (gatt == null) return
        try {
            gatt.disconnect()
        } catch (_: Exception) {
            // Ignore
        }
        try {
            gatt.close()
        } catch (_: Exception) {
            // Ignore
        }
    }

    private val scanCallback = object : ScanCallback() {
        @SuppressLint("MissingPermission")
        override fun onScanResult(callbackType: Int, result: ScanResult) {
            val device = result.device ?: return
            val address = device.address ?: return
            val rawName = try {
                result.scanRecord?.deviceName ?: device.name
            } catch (_: SecurityException) {
                null
            }
            val displayName = if (rawName.isNullOrBlank()) "Unknown BLE Device" else rawName
            val bonded = try {
                device.bondState == BluetoothDevice.BOND_BONDED
            } catch (_: SecurityException) {
                false
            }
            runOnMain {
                upsertDevice(
                    DiscoveredDevice(
                        name = displayName,
                        address = address,
                        rssi = result.rssi,
                        isHaylouMatch = matchesHaylou(displayName),
                        isBonded = bonded,
                        device = device
                    )
                )
            }
        }

        override fun onScanFailed(errorCode: Int) {
            runOnMain {
                _isScanning.value = false
                _state.value = TransferState.ERROR
                _lastErrorCode.value = errorCode
                _lastErrorMessage.value = "BLE scan failed (code=$errorCode)"
                log("SYS", "SCAN_ERR", 0, "BLE scan failed (code=$errorCode)")
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun startScan(durationMs: Long = 12_000L) {
        runOnMain {
            val currentAdapter = adapter
            if (currentAdapter == null) {
                _state.value = TransferState.ERROR
                _lastErrorMessage.value = "Bluetooth hardware not available on this device."
                log("SYS", "BLE", 0, "Bluetooth hardware not available on this device.")
                return@runOnMain
            }
            if (!currentAdapter.isEnabled) {
                _state.value = TransferState.ERROR
                _lastErrorMessage.value = "Bluetooth is OFF — turn it ON first."
                log("SYS", "BLE", 0, "Bluetooth is OFF — please turn it ON first.")
                return@runOnMain
            }
            val leScanner = scanner ?: run {
                _state.value = TransferState.ERROR
                _lastErrorMessage.value = "BLE scanner unavailable."
                log("SYS", "BLE", 0, "BLE scanner unavailable.")
                return@runOnMain
            }

            stopScan()
            _devices.value = emptyList()
            _lastErrorCode.value = null
            _lastErrorMessage.value = null
            loadKnownDevices()
            _isScanning.value = true
            _state.value = TransferState.SCANNING
            log("SYS", "SCAN", 0, "Scanning for Haylou RS4 Plus (LS11) and nearby BLE watches…")

            val settings = ScanSettings.Builder()
                .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
                .build()
            try {
                leScanner.startScan(null, settings, scanCallback)
                val runnable = Runnable { stopScan() }
                scanTimeoutRunnable = runnable
                mainHandler.postDelayed(runnable, durationMs)
            } catch (e: SecurityException) {
                _isScanning.value = false
                _state.value = TransferState.ERROR
                _lastErrorMessage.value = "Missing Bluetooth permission: ${e.message}"
                log("SYS", "PERM", 0, "Missing Bluetooth permission: ${e.message}")
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun stopScan() {
        runOnMain {
            scanTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
            scanTimeoutRunnable = null
            if (_isScanning.value) {
                try {
                    scanner?.stopScan(scanCallback)
                } catch (_: Exception) {
                    // Ignore if adapter toggled off
                }
                _isScanning.value = false
                if (_state.value == TransferState.SCANNING) {
                    _state.value = if (_connectedDeviceLabel.value != null) TransferState.CONNECTED else TransferState.IDLE
                }
                log("SYS", "SCAN", 0, "Scan stopped (${_devices.value.size} devices listed).")
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun connect(target: DiscoveredDevice) {
        runOnMain {
            stopScan()
            cancelScheduledWork()
            userRequestedDisconnect = false
            targetDevice = target
            retryAttempt = 0
            _lastErrorCode.value = null
            _lastErrorMessage.value = null
            _discoveredServices.value = emptyList()
            _negotiatedMtu.value = null
            _connectedDeviceLabel.value = null

            val prev = activeGatt
            activeGatt = null
            if (prev != null) {
                log("SYS", "CONN", 0, "Closing previous GATT handle before connecting…")
                try {
                    prev.disconnect()
                } catch (_: Exception) {}
                val closeAndConnect = Runnable {
                    try {
                        prev.close()
                    } catch (_: Exception) {}
                    openGattConnection(target, useAutoConnect = false)
                }
                pendingGattAction = closeAndConnect
                mainHandler.postDelayed(closeAndConnect, 350L)
            } else {
                openGattConnection(target, useAutoConnect = false)
            }
        }
    }

    @SuppressLint("MissingPermission")
    private fun openGattConnection(target: DiscoveredDevice, useAutoConnect: Boolean) {
        _state.value = if (retryAttempt > 0) TransferState.RETRYING else TransferState.CONNECTING
        val modeLabel = if (useAutoConnect) "autoConnect=true" else "direct LE"
        log("SYS", "CONN", retryAttempt, "Connecting to ${target.name} (${target.address}) [$modeLabel, try ${retryAttempt + 1}/${maxConnectRetries + 1}]")

        try {
            val gatt = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                target.device.connectGatt(
                    appContext,
                    useAutoConnect,
                    gattCallback,
                    BluetoothDevice.TRANSPORT_LE
                )
            } else {
                target.device.connectGatt(appContext, useAutoConnect, gattCallback)
            }
            if (gatt == null) {
                _state.value = TransferState.ERROR
                _lastErrorMessage.value = "connectGatt returned null — toggle Bluetooth OFF/ON."
                log("SYS", "ERR", 0, "connectGatt returned null.")
                return
            }
            activeGatt = gatt
        } catch (e: SecurityException) {
            _state.value = TransferState.ERROR
            _lastErrorMessage.value = "Bluetooth connect permission denied."
            log("SYS", "PERM", 0, "Bluetooth connect permission denied.")
        }
    }

    @SuppressLint("MissingPermission")
    fun disconnect() {
        runOnMain {
            userRequestedDisconnect = true
            retryAttempt = 0
            cancelScheduledWork()
            val prev = activeGatt
            activeGatt = null
            detectedWriteChar = null
            detectedNotifyChar = null
            _detectedWriteUuid.value = null
            _detectedNotifyUuid.value = null
            _connectedDeviceLabel.value = null
            _negotiatedMtu.value = null
            _discoveredServices.value = emptyList()
            _state.value = if (_isScanning.value) TransferState.SCANNING else TransferState.IDLE
            if (prev != null) {
                try {
                    prev.disconnect()
                } catch (_: Exception) {}
                // Closing shortly after disconnect avoids blocking future reconnects with status=133
                val closeTask = Runnable {
                    try {
                        prev.close()
                    } catch (_: Exception) {}
                }
                pendingGattAction = closeTask
                mainHandler.postDelayed(closeTask, 200L)
            }
            log("SYS", "DISC", 0, "Disconnected by user.")
        }
    }

    @SuppressLint("MissingPermission")
    fun discoverServicesNow() {
        runOnMain {
            val gatt = activeGatt ?: run {
                log("SYS", "GATT", 0, "No active watch connection.")
                return@runOnMain
            }
            refreshDeviceCache(gatt)
            val task = Runnable {
                if (activeGatt === gatt) {
                    try {
                        gatt.discoverServices()
                        log("SYS", "GATT", 0, "Refreshing GATT services…")
                    } catch (e: SecurityException) {
                        log("SYS", "PERM", 0, "Cannot discover services: ${e.message}")
                    }
                }
            }
            pendingGattAction?.let { mainHandler.removeCallbacks(it) }
            pendingGattAction = task
            mainHandler.postDelayed(task, 250L)
        }
    }

    @SuppressLint("MissingPermission")
    fun requestMtuSafe(mtu: Int = profile.mtuSize) {
        runOnMain {
            val gatt = activeGatt ?: run {
                log("SYS", "MTU", 0, "Connect to a watch first before negotiating MTU.")
                return@runOnMain
            }
            val safeMtu = mtu.coerceIn(23, 517)
            log("SYS", "MTU", 0, "Requesting optional MTU=$safeMtu…")
            try {
                gatt.requestMtu(safeMtu)
            } catch (e: Exception) {
                log("SYS", "MTU", 0, "MTU request skipped: ${e.message}")
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun enableNotifications() {
        runOnMain {
            val gatt = activeGatt ?: run {
                log("SYS", "NOTIFY", 0, "Connect to a watch first before enabling notifications.")
                return@runOnMain
            }
            val ch = detectedNotifyChar ?: run {
                log("SYS", "NOTIFY", 0, "No Notify characteristic detected yet — refresh GATT first.")
                return@runOnMain
            }
            try {
                val localOk = gatt.setCharacteristicNotification(ch, true)
                val desc = ch.getDescriptor(cccdUuid)
                if (desc != null) {
                    val value = if ((ch.properties and BluetoothGattCharacteristic.PROPERTY_NOTIFY) != 0) {
                        BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
                    } else {
                        BluetoothGattDescriptor.ENABLE_INDICATION_VALUE
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        gatt.writeDescriptor(desc, value)
                    } else {
                        @Suppress("DEPRECATION")
                        desc.value = value
                        @Suppress("DEPRECATION")
                        gatt.writeDescriptor(desc)
                    }
                    log("SYS", "NOTIFY", 0, "CCCD enabled on ${ch.uuid} (local=$localOk)")
                } else {
                    log("SYS", "NOTIFY", 0, "Local notify set=$localOk on ${ch.uuid} (no 0x2902 descriptor)")
                }
            } catch (e: Exception) {
                log("SYS", "NOTIFY", 0, "Notify enable failed: ${e.message}")
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun sendRawHex(hexInput: String) {
        runOnMain {
            val gatt = activeGatt ?: run {
                log("SYS", "TX", 0, "Not connected — connect to the watch first.")
                return@runOnMain
            }
            val ch = detectedWriteChar ?: run {
                log("SYS", "TX", 0, "No Write characteristic detected — tap Refresh GATT first.")
                return@runOnMain
            }
            val clean = hexInput.replace(Regex("[^0-9A-Fa-f]"), "")
            if (clean.isEmpty() || clean.length % 2 != 0) {
                log("SYS", "TX", 0, "Enter valid even-length hex bytes (e.g. A5 5A 01).")
                return@runOnMain
            }
            val bytes = ByteArray(clean.length / 2) { i ->
                clean.substring(i * 2, i * 2 + 2).toInt(16).toByte()
            }
            val writeType = if ((ch.properties and BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE) != 0) {
                BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
            } else {
                BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
            }
            try {
                val ok = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    gatt.writeCharacteristic(ch, bytes, writeType) == 0
                } else {
                    @Suppress("DEPRECATION")
                    ch.writeType = writeType
                    @Suppress("DEPRECATION")
                    ch.value = bytes
                    @Suppress("DEPRECATION")
                    gatt.writeCharacteristic(ch)
                }
                log("TX", if (ok) "RAW" else "ERR", 0, "${bytes.toHexPreview(20)} -> ${ch.uuid.toString().take(8)}")
            } catch (e: Exception) {
                log("SYS", "TX_ERR", 0, "Write failed: ${e.message}")
            }
        }
    }

    @SuppressLint("MissingPermission")
    private val gattCallback = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
            runOnMain {
                if (activeGatt != null && activeGatt !== gatt) {
                    try {
                        gatt.close()
                    } catch (_: Exception) {}
                    return@runOnMain
                }

                if (newState == BluetoothProfile.STATE_CONNECTED && status == BluetoothGatt.GATT_SUCCESS) {
                    activeGatt = gatt
                    retryAttempt = 0
                    _lastErrorCode.value = null
                    _lastErrorMessage.value = null
                    val label = try {
                        val devName = gatt.device.name ?: targetDevice?.name ?: "Haylou Watch"
                        "$devName (${gatt.device.address})"
                    } catch (_: SecurityException) {
                        gatt.device.address ?: "BLE Watch"
                    }
                    _connectedDeviceLabel.value = label
                    _state.value = TransferState.CONNECTED
                    log("SYS", "CONN", 0, "Connected to $label — keeping link steady (discovering services in 600ms).")

                    val discoverTask = Runnable {
                        if (activeGatt === gatt) {
                            refreshDeviceCache(gatt)
                            try {
                                gatt.discoverServices()
                            } catch (_: SecurityException) {
                                log("SYS", "PERM", 0, "Cannot discover services without permission.")
                            }
                        }
                    }
                    pendingGattAction?.let { mainHandler.removeCallbacks(it) }
                    pendingGattAction = discoverTask
                    mainHandler.postDelayed(discoverTask, 600L)
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    pendingGattAction?.let { mainHandler.removeCallbacks(it) }
                    pendingGattAction = null
                    val wasSameHandle = activeGatt === gatt
                    if (wasSameHandle) activeGatt = null
                    closeGattHandle(gatt)

                    detectedWriteChar = null
                    detectedNotifyChar = null
                    _detectedWriteUuid.value = null
                    _detectedNotifyUuid.value = null
                    _connectedDeviceLabel.value = null
                    _negotiatedMtu.value = null
                    _discoveredServices.value = emptyList()

                    val explanation = explainGattStatus(status)
                    log("SYS", "DISC", retryAttempt, explanation)

                    val savedTarget = targetDevice
                    val isRetryable = status == 133 || status == 8 || status == 62 || status == 257
                    if (!userRequestedDisconnect && savedTarget != null && isRetryable && retryAttempt < maxConnectRetries) {
                        retryAttempt += 1
                        val delayMs = 800L * retryAttempt
                        val useAuto = retryAttempt >= 2
                        _state.value = TransferState.RETRYING
                        _lastErrorCode.value = status
                        _lastErrorMessage.value = "Retry $retryAttempt/$maxConnectRetries after: $explanation"
                        val task = Runnable {
                            if (!userRequestedDisconnect) {
                                openGattConnection(savedTarget, useAutoConnect = useAuto)
                            }
                        }
                        retryRunnable = task
                        mainHandler.postDelayed(task, delayMs)
                    } else {
                        _state.value = if (userRequestedDisconnect || status == 0) TransferState.IDLE else TransferState.ERROR
                        if (!userRequestedDisconnect && status != 0) {
                            _lastErrorCode.value = status
                            _lastErrorMessage.value = explanation
                        }
                    }
                }
            }
        }

        override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
            runOnMain {
                if (activeGatt !== gatt) return@runOnMain
                if (status != BluetoothGatt.GATT_SUCCESS) {
                    log("SYS", "GATT", 0, "Service discovery failed (status=$status)")
                    return@runOnMain
                }
                val found = mutableListOf<String>()
                var pickedWrite: BluetoothGattCharacteristic? = null
                var pickedNotify: BluetoothGattCharacteristic? = null

                // Prioritize known Realtek RTL8762 / GloryFit / custom vendor UUIDs, otherwise first W+N pair
                val preferredPrefixes = listOf(
                    profile.serviceUuid.lowercase(),
                    "000055ff",
                    "000056ff",
                    "0000feea",
                    "6e400001"
                )
                val sortedServices = gatt.services.sortedBy { svc ->
                    val u = svc.uuid.toString().lowercase()
                    val idx = preferredPrefixes.indexOfFirst { p -> u.startsWith(p.take(8)) }
                    if (idx >= 0) idx else 100
                }

                sortedServices.forEach { svc ->
                    val svcUuidStr = svc.uuid.toString()
                    val isStandard = svcUuidStr.startsWith("00001800", true) ||
                        svcUuidStr.startsWith("00001801", true) ||
                        svcUuidStr.startsWith("0000180a", true)
                    found.add("SVC $svcUuidStr")
                    svc.characteristics.forEach { ch ->
                        val props = mutableListOf<String>()
                        val canWrite = (ch.properties and BluetoothGattCharacteristic.PROPERTY_WRITE) != 0
                        val canWnr = (ch.properties and BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE) != 0
                        val canNotify = (ch.properties and BluetoothGattCharacteristic.PROPERTY_NOTIFY) != 0
                        val canIndicate = (ch.properties and BluetoothGattCharacteristic.PROPERTY_INDICATE) != 0
                        if ((ch.properties and BluetoothGattCharacteristic.PROPERTY_READ) != 0) props.add("R")
                        if (canWrite) props.add("W")
                        if (canWnr) props.add("WNR")
                        if (canNotify) props.add("N")
                        if (canIndicate) props.add("I")
                        val flag = if (props.isEmpty()) "" else " [${props.joinToString(",")}]"
                        found.add("  CHAR ${ch.uuid}$flag")

                        if (!isStandard) {
                            if (pickedWrite == null && (canWrite || canWnr)) pickedWrite = ch
                            if (pickedNotify == null && (canNotify || canIndicate)) pickedNotify = ch
                        }
                    }
                }
                detectedWriteChar = pickedWrite
                detectedNotifyChar = pickedNotify
                _detectedWriteUuid.value = pickedWrite?.uuid?.toString()
                _detectedNotifyUuid.value = pickedNotify?.uuid?.toString()
                _discoveredServices.value = found
                log(
                    "SYS",
                    "GATT",
                    0,
                    "Found ${gatt.services.size} services | W=${pickedWrite?.uuid?.toString()?.take(8) ?: "none"} N=${pickedNotify?.uuid?.toString()?.take(8) ?: "none"}"
                )
            }
        }

        override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
            runOnMain {
                if (activeGatt !== gatt) return@runOnMain
                _negotiatedMtu.value = mtu
                if (status == BluetoothGatt.GATT_SUCCESS) {
                    _state.value = TransferState.MTU_NEGOTIATED
                }
                log("SYS", "MTU", 0, "MTU=$mtu (status=$status)")
            }
        }

        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray
        ) {
            runOnMain { log("RX", "ACK", 0, value.toHexPreview()) }
        }

        @Deprecated("Deprecated in Java")
        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic
        ) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                @Suppress("DEPRECATION")
                val v = characteristic.value ?: ByteArray(0)
                runOnMain { log("RX", "ACK", 0, v.toHexPreview()) }
            }
        }
    }

    fun runDryRun(payloadSize: Int) {
        val mtu = _negotiatedMtu.value ?: profile.mtuSize
        val usable = (mtu - 10).coerceAtLeast(16)
        val total = (payloadSize + usable - 1) / usable
        _state.value = TransferState.START_FRAME
        log("TX", "START", 0, "${profile.headerMagicHex} ${profile.cmdStartHex} len=$payloadSize")
        val previewCount = total.coerceAtMost(8)
        for (i in 0 until previewCount) {
            val seq = i * (total / previewCount).coerceAtLeast(1)
            log("TX", "CHUNK", seq, "A5 ${profile.cmdChunkHex} seq=$seq")
            log("RX", "ACK", seq, "A5 00 %02X".format(seq and 0xFF))
        }
        log("TX", "END", total, "A5 ${profile.cmdEndHex}")
        _state.value = TransferState.COMPLETE
    }

    fun abort() {
        stopScan()
        cancelScheduledWork()
        _state.value = TransferState.ABORTED
        log("TX", "ABORT", 0, "A5 ${profile.cmdAbortHex}")
    }

    fun clearLogs() {
        _logs.value = emptyList()
    }

    private fun log(dir: String, type: String, seq: Int, hex: String) {
        val entry = PacketFrameLog(System.currentTimeMillis(), dir, type, seq, hex)
        _logs.value = listOf(entry) + _logs.value.take(149)
    }

    private fun ByteArray.toHexPreview(limit: Int = 12): String =
        take(limit).joinToString(" ") { "%02X".format(it) }
}
