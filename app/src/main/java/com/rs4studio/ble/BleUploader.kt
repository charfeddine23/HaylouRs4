package com.rs4studio.ble

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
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
    val device: BluetoothDevice
)

data class PacketFrameLog(
    val timestampMs: Long,
    val direction: String,
    val frameType: String,
    val seq: Int,
    val hexPreview: String
)

/**
 * Real Bluetooth Low Energy scanner + BluetoothGatt client for Haylou RS4 Plus (LS11).
 * Configure exact verified UUIDs in [DeviceProfileEntity] after viewing discovered services below.
 */
class BleUploader(private val appContext: Context, var profile: DeviceProfileEntity) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val bluetoothManager: BluetoothManager? =
        appContext.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    private val adapter: BluetoothAdapter? get() = bluetoothManager?.adapter
    private val scanner: BluetoothLeScanner? get() = adapter?.bluetoothLeScanner

    private var activeGatt: BluetoothGatt? = null
    private var scanTimeoutRunnable: Runnable? = null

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

    private val _logs = MutableStateFlow<List<PacketFrameLog>>(emptyList())
    val logs: StateFlow<List<PacketFrameLog>> = _logs

    val serviceUuid: UUID get() = UUID.fromString(profile.serviceUuid)
    val writeUuid: UUID get() = UUID.fromString(profile.writeCharUuid)
    val notifyUuid: UUID get() = UUID.fromString(profile.notifyCharUuid)

    fun isBluetoothEnabled(): Boolean = adapter?.isEnabled == true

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
            val lower = displayName.lowercase()
            val isMatch = lower.contains("haylou") ||
                lower.contains("ls11") ||
                lower.contains("rs4") ||
                lower.contains(profile.deviceFilter.lowercase().take(5))

            val entry = DiscoveredDevice(
                name = displayName,
                address = address,
                rssi = result.rssi,
                isHaylouMatch = isMatch,
                device = device
            )
            val current = _devices.value.toMutableList()
            val idx = current.indexOfFirst { it.address == address }
            if (idx >= 0) current[idx] = entry else current.add(entry)
            current.sortWith(compareByDescending<DiscoveredDevice> { it.isHaylouMatch }.thenByDescending { it.rssi })
            _devices.value = current
        }

        override fun onScanFailed(errorCode: Int) {
            _isScanning.value = false
            _state.value = TransferState.ERROR
            log("SYS", "SCAN_ERR", 0, "BLE scan failed (code=$errorCode)")
        }
    }

    @SuppressLint("MissingPermission")
    fun startScan(durationMs: Long = 12_000L) {
        val currentAdapter = adapter
        if (currentAdapter == null) {
            _state.value = TransferState.ERROR
            log("SYS", "BLE", 0, "Bluetooth hardware not available on this device.")
            return
        }
        if (!currentAdapter.isEnabled) {
            _state.value = TransferState.ERROR
            log("SYS", "BLE", 0, "Bluetooth is OFF — please turn it ON first.")
            return
        }
        val leScanner = scanner ?: run {
            _state.value = TransferState.ERROR
            log("SYS", "BLE", 0, "BLE scanner unavailable.")
            return
        }

        stopScan()
        _devices.value = emptyList()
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
            log("SYS", "PERM", 0, "Missing Bluetooth permission: ${e.message}")
        }
    }

    @SuppressLint("MissingPermission")
    fun stopScan() {
        scanTimeoutRunnable?.let { mainHandler.removeCallbacks(it) }
        scanTimeoutRunnable = null
        if (_isScanning.value) {
            try {
                scanner?.stopScan(scanCallback)
            } catch (_: Exception) {
                // Ignore if adapter was toggled off mid-scan
            }
            _isScanning.value = false
            if (_state.value == TransferState.SCANNING) {
                _state.value = if (_connectedDeviceLabel.value != null) TransferState.CONNECTED else TransferState.IDLE
            }
            log("SYS", "SCAN", 0, "Scan stopped (${_devices.value.size} devices found).")
        }
    }

    @SuppressLint("MissingPermission")
    fun connect(target: DiscoveredDevice) {
        stopScan()
        disconnect()
        _discoveredServices.value = emptyList()
        _negotiatedMtu.value = null
        _state.value = TransferState.CONNECTING
        log("SYS", "CONN", 0, "Connecting to ${target.name} (${target.address})…")
        try {
            activeGatt = target.device.connectGatt(
                appContext,
                false,
                gattCallback,
                BluetoothDevice.TRANSPORT_LE
            )
            _connectedDeviceLabel.value = "${target.name} (${target.address})"
        } catch (e: SecurityException) {
            _state.value = TransferState.ERROR
            _connectedDeviceLabel.value = null
            log("SYS", "PERM", 0, "Bluetooth connect permission denied.")
        }
    }

    @SuppressLint("MissingPermission")
    fun disconnect() {
        try {
            activeGatt?.disconnect()
            activeGatt?.close()
        } catch (_: Exception) {
            // Safe cleanup
        }
        activeGatt = null
        _connectedDeviceLabel.value = null
        _negotiatedMtu.value = null
        _discoveredServices.value = emptyList()
        if (_state.value != TransferState.SCANNING) {
            _state.value = TransferState.IDLE
        }
    }

    @SuppressLint("MissingPermission")
    private val gattCallback = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                activeGatt = gatt
                _state.value = TransferState.CONNECTED
                log("SYS", "CONN", 0, "Connected! Requesting MTU ${profile.mtuSize}…")
                try {
                    gatt.requestMtu(profile.mtuSize)
                } catch (_: SecurityException) {
                    gatt.discoverServices()
                }
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                _connectedDeviceLabel.value = null
                _negotiatedMtu.value = null
                _discoveredServices.value = emptyList()
                _state.value = TransferState.IDLE
                log("SYS", "DISC", 0, "Disconnected (status=$status)")
                try {
                    gatt.close()
                } catch (_: Exception) {
                    // Ignore
                }
                activeGatt = null
            }
        }

        override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
            _negotiatedMtu.value = mtu
            _state.value = TransferState.MTU_NEGOTIATED
            log("SYS", "MTU", 0, "Negotiated MTU=$mtu (status=$status). Discovering GATT services…")
            try {
                gatt.discoverServices()
            } catch (_: SecurityException) {
                log("SYS", "PERM", 0, "Cannot discover services without permission.")
            }
        }

        override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
            if (status != BluetoothGatt.GATT_SUCCESS) {
                log("SYS", "GATT", 0, "Service discovery failed (status=$status)")
                return
            }
            val found = mutableListOf<String>()
            gatt.services.forEach { svc ->
                found.add("SVC ${svc.uuid}")
                svc.characteristics.forEach { ch ->
                    found.add("  CHAR ${ch.uuid}")
                }
            }
            _discoveredServices.value = found
            log("SYS", "GATT", 0, "Discovered ${gatt.services.size} GATT services.")
        }

        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray
        ) {
            log("RX", "ACK", 0, value.toHexPreview())
        }

        @Deprecated("Deprecated in Java")
        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic
        ) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                @Suppress("DEPRECATION")
                val v = characteristic.value ?: ByteArray(0)
                log("RX", "ACK", 0, v.toHexPreview())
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
