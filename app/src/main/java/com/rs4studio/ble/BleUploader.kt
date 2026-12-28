package com.rs4studio.ble

import android.annotation.SuppressLint
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothProfile
import android.os.Build
import com.rs4studio.data.DeviceProfileEntity
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.util.UUID

enum class TransferState {
    IDLE, SCANNING, CONNECTING, MTU_NEGOTIATED, START_FRAME,
    SENDING_CHUNKS, WAITING_ACK, RETRYING, COMPLETE, ABORTED, ERROR
}

data class PacketFrameLog(
    val timestampMs: Long,
    val direction: String,
    val frameType: String,
    val seq: Int,
    val hexPreview: String
)

/**
 * Configure real Haylou RS4 Plus (LS11) UUIDs and command bytes in [DeviceProfileEntity].
 * Confirm exact values using Android Developer Options -> Bluetooth HCI snoop log (btsnoop_hci.log).
 */
class BleUploader(var profile: DeviceProfileEntity) {
    private val _state = MutableStateFlow(TransferState.IDLE)
    val state: StateFlow<TransferState> = _state

    private val _logs = MutableStateFlow<List<PacketFrameLog>>(emptyList())
    val logs: StateFlow<List<PacketFrameLog>> = _logs

    var negotiatedMtu: Int = 23
        private set

    val serviceUuid: UUID get() = UUID.fromString(profile.serviceUuid)
    val writeUuid: UUID get() = UUID.fromString(profile.writeCharUuid)
    val notifyUuid: UUID get() = UUID.fromString(profile.notifyCharUuid)

    @SuppressLint("MissingPermission")
    val gattCallback = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                _state.value = TransferState.CONNECTING
                log("SYS", "CONN", 0, "Requesting MTU ${profile.mtuSize}")
                gatt.requestMtu(profile.mtuSize)
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                _state.value = TransferState.IDLE
                log("SYS", "DISC", 0, "status=$status")
            }
        }

        override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
            negotiatedMtu = mtu
            _state.value = TransferState.MTU_NEGOTIATED
            log("SYS", "MTU", 0, "MTU=$mtu status=$status")
            gatt.discoverServices()
        }

        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray
        ) {
            if (characteristic.uuid == notifyUuid) {
                log("RX", "ACK", 0, value.toHexPreview())
            }
        }

        @Deprecated("Deprecated in Java")
        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic
        ) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU && characteristic.uuid == notifyUuid) {
                @Suppress("DEPRECATION")
                val v = characteristic.value ?: ByteArray(0)
                log("RX", "ACK", 0, v.toHexPreview())
            }
        }
    }

    fun runDryRun(payloadSize: Int) {
        val usable = (profile.mtuSize - 10).coerceAtLeast(16)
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
