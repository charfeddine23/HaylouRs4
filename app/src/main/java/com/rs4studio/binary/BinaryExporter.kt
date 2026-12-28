package com.rs4studio.binary

import android.graphics.Bitmap
import java.io.File
import java.security.MessageDigest

enum class ByteOrderMode { LITTLE_ENDIAN, BIG_ENDIAN }

data class PatchResult(
    val backupFile: File,
    val outputFile: File,
    val originalSha256: String,
    val patchedSha256: String,
    val bytesWritten: Int
)

object BinaryExporter {
    const val WATCH_WIDTH = 368
    const val WATCH_HEIGHT = 448
    const val PAYLOAD_SIZE = WATCH_WIDTH * WATCH_HEIGHT * 2 // 329,728 bytes

    /**
     * Converts a 368x448 Bitmap into raw RGB565 bytes (LE or BE).
     * Verify byte order against your captured Haylou RS4 Plus (LS11) reference .bin.
     */
    fun bitmapToRgb565(
        bitmap: Bitmap,
        order: ByteOrderMode = ByteOrderMode.LITTLE_ENDIAN
    ): ByteArray {
        val scaled = if (bitmap.width != WATCH_WIDTH || bitmap.height != WATCH_HEIGHT) {
            Bitmap.createScaledBitmap(bitmap, WATCH_WIDTH, WATCH_HEIGHT, true)
        } else {
            bitmap
        }
        val pixels = IntArray(WATCH_WIDTH * WATCH_HEIGHT)
        scaled.getPixels(pixels, 0, WATCH_WIDTH, 0, 0, WATCH_WIDTH, WATCH_HEIGHT)
        val out = ByteArray(pixels.size * 2)

        for (i in pixels.indices) {
            val c = pixels[i]
            val r5 = ((c shr 16) and 0xFF) shr 3
            val g6 = ((c shr 8) and 0xFF) shr 2
            val b5 = (c and 0xFF) shr 3
            val rgb565 = (r5 shl 11) or (g6 shl 5) or b5
            val idx = i * 2
            if (order == ByteOrderMode.LITTLE_ENDIAN) {
                out[idx] = (rgb565 and 0xFF).toByte()
                out[idx + 1] = ((rgb565 shr 8) and 0xFF).toByte()
            } else {
                out[idx] = ((rgb565 shr 8) and 0xFF).toByte()
                out[idx + 1] = (rgb565 and 0xFF).toByte()
            }
        }
        return out
    }

    /** Creates a synthetic 368x448 LS11 container for safe offline hex inspection testing. */
    fun buildSampleContainer(): ByteArray {
        val headerSize = 64
        val out = ByteArray(headerSize + PAYLOAD_SIZE + 16)
        // PLACEHOLDER header magic bytes: A5 5A 04 11
        out[0] = 0xA5.toByte()
        out[1] = 0x5A.toByte()
        out[2] = 0x04.toByte()
        out[3] = 0x11.toByte()
        val label = "LS11_SAMPLE_TEMPLATE".toByteArray()
        System.arraycopy(label, 0, out, 16, label.size)
        return out
    }

    /** Safely patches RGB565 bytes into a copy of the reference .bin with backup and SHA-256. */
    fun patchBytesSafely(
        original: ByteArray,
        payload: ByteArray,
        patchOffset: Int,
        outputDir: File,
        baseName: String
    ): PatchResult {
        require(patchOffset >= 0 && patchOffset + payload.size <= original.size) {
            "Patch out of bounds"
        }
        outputDir.mkdirs()
        val ts = System.currentTimeMillis()
        val backupFile = File(outputDir, "${baseName}_backup_$ts.bin")
        val outputFile = File(outputDir, "${baseName}_patched_$ts.bin")
        backupFile.writeBytes(original)

        val patched = original.copyOf()
        System.arraycopy(payload, 0, patched, patchOffset, payload.size)
        outputFile.writeBytes(patched)

        return PatchResult(
            backupFile = backupFile,
            outputFile = outputFile,
            originalSha256 = sha256Hex(original),
            patchedSha256 = sha256Hex(patched),
            bytesWritten = payload.size
        )
    }

    fun sha256Hex(bytes: ByteArray): String =
        MessageDigest.getInstance("SHA-256")
            .digest(bytes)
            .joinToString("") { "%02x".format(it) }

    fun hexDumpRows(bytes: ByteArray, startOffset: Int = 0, rows: Int = 20): List<String> {
        val result = mutableListOf<String>()
        var off = startOffset.coerceAtLeast(0)
        var r = 0
        while (off < bytes.size && r < rows) {
            val end = (off + 16).coerceAtMost(bytes.size)
            val hex = (off until end).joinToString(" ") { "%02X".format(bytes[it]) }
            val ascii = (off until end).map {
                val b = bytes[it].toInt() and 0xFF
                if (b in 32..126) b.toChar() else '.'
            }.joinToString("")
            result.add("%06X  %-47s  %s".format(off, hex, ascii))
            off += 16
            r++
        }
        return result
    }
}
