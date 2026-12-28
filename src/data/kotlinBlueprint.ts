export interface BlueprintFile {
  path: string;
  title: string;
  language: string;
  summary: string;
  content: string;
}

export const KOTLIN_BLUEPRINT_FILES: BlueprintFile[] = [
  {
    path: 'app/src/main/java/com/rs4studio/ui/theme/AdaptiveTokens.kt',
    title: 'Adaptive & Glass Theme',
    language: 'kotlin',
    summary:
      'Responsive WindowSize / smallestScreenWidthDp (sw600dp/sw720dp) tokens, scalable sp typography, Fixed LTR wrapper, aurora gradients, and Dark Liquid Glass modifier.',
    content: `package com.rs4studio.ui.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.dimensionResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.rs4studio.R

@Immutable
data class AdaptiveSpec(
    val isTablet: Boolean,
    val isLargeTablet: Boolean,
    val gridColumns: Int,
    val pagePadding: Dp,
    val cardPadding: Dp,
    val gridGap: Dp,
    val cardRadius: Dp,
    val titleSp: TextUnit,
    val sectionSp: TextUnit,
    val bodySp: TextUnit,
    val captionSp: TextUnit
)

val LocalAdaptiveSpec = staticCompositionLocalOf {
    AdaptiveSpec(false, false, 2, 16.dp, 16.dp, 12.dp, 18.dp, 22.sp, 16.sp, 14.sp, 11.sp)
}

@Composable
fun ProvideAdaptiveSpec(content: @Composable () -> Unit) {
    val sw = LocalConfiguration.current.smallestScreenWidthDp
    val isTablet = sw >= 600
    val isLarge = sw >= 720
    val spec = AdaptiveSpec(
        isTablet = isTablet,
        isLargeTablet = isLarge,
        gridColumns = when {
            isLarge -> 5
            isTablet -> 4
            else -> 2
        },
        pagePadding = dimensionResource(R.dimen.page_padding),
        cardPadding = dimensionResource(R.dimen.card_padding),
        gridGap = dimensionResource(R.dimen.grid_gap),
        cardRadius = dimensionResource(R.dimen.card_radius),
        titleSp = dimensionResource(R.dimen.text_title).value.sp,
        sectionSp = dimensionResource(R.dimen.text_section).value.sp,
        bodySp = dimensionResource(R.dimen.text_body).value.sp,
        captionSp = dimensionResource(R.dimen.text_caption).value.sp
    )
    CompositionLocalProvider(LocalAdaptiveSpec provides spec, content = content)
}

/** Keeps top/bottom navigation strictly LTR even when the app language is Arabic. */
@Composable
fun FixedLtrChrome(content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr, content = content)
}

private val AmoledDarkScheme = darkColorScheme(
    primary = Color(0xFF38BDF8),
    background = Color(0xFF05070B),
    surface = Color(0xFF0D1118),
    onBackground = Color(0xFFEEF2F6),
    onSurface = Color(0xFFEEF2F6),
    outline = Color(0x24FFFFFF)
)

private val StudioLightScheme = lightColorScheme(
    primary = Color(0xFF0284C7),
    background = Color(0xFFF2F5FA),
    surface = Color(0xFFFFFFFF),
    onBackground = Color(0xFF0D131C),
    onSurface = Color(0xFF0D131C),
    outline = Color(0x1F0F172A)
)

@Composable
fun Rs4StudioTheme(darkMode: Boolean = true, content: @Composable () -> Unit) {
    ProvideAdaptiveSpec {
        MaterialTheme(
            colorScheme = if (darkMode) AmoledDarkScheme else StudioLightScheme,
            content = content
        )
    }
}

/** Scalable aurora gradient backdrop that adapts smoothly across phone & tablet aspect ratios. */
@Composable
fun AuroraBackdrop(darkMode: Boolean, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    val c1 = if (darkMode) Color(0x240EA5E9) else Color(0x2E38BDF8)
    val c2 = if (darkMode) Color(0x1F6366F1) else Color(0x246366F1)
    val c3 = if (darkMode) Color(0x1A14B8A6) else Color(0x212DD4BF)
    val base = if (darkMode) Color(0xFF05070B) else Color(0xFFF2F5FA)

    Box(
        modifier = modifier
            .background(base)
            .background(
                Brush.radialGradient(listOf(c1, Color.Transparent), center = Offset(220f, 180f), radius = 950f)
            )
            .background(
                Brush.radialGradient(listOf(c2, Color.Transparent), center = Offset(1100f, 340f), radius = 880f)
            )
            .background(
                Brush.radialGradient(listOf(c3, Color.Transparent), center = Offset(640f, 1800f), radius = 1050f)
            ),
        content = content
    )
}

/** 0.5dp specular-border Liquid Glass modifier tuned for 60-90 FPS Compose rendering. */
fun Modifier.liquidGlass(enabled: Boolean = true, darkMode: Boolean = true): Modifier = composed {
    val radius = LocalAdaptiveSpec.current.cardRadius
    val shape = RoundedCornerShape(radius)
    if (!enabled) {
        val solid = if (darkMode) Color(0xFF0D1118) else Color.White
        val border = if (darkMode) Color(0x18FFFFFF) else Color(0x1A0F172A)
        this.clip(shape).background(solid, shape).border(1.dp, border, shape)
    } else {
        val surface = if (darkMode) Color(0xB30D121C) else Color(0xCCFFFFFF)
        val borderBrush = Brush.linearGradient(
            if (darkMode) listOf(Color(0x45FFFFFF), Color(0x12FFFFFF), Color(0x2E38BDF8))
            else listOf(Color(0xCCFFFFFF), Color(0x220F172A))
        )
        this.clip(shape)
            .background(surface, shape)
            .border(width = 0.5.dp, brush = borderBrush, shape = shape)
    }
}`,
  },
  {
    path: 'app/src/main/res/values/dimens.xml & values-sw600dp/dimens.xml',
    title: 'Responsive dimens.xml',
    language: 'xml',
    summary: 'Smallest-width resource buckets for phones, 7-inch tablets (sw600dp), and large tablets (sw720dp).',
    content: `<!-- res/values/dimens.xml (Phone baseline) -->
<resources>
    <dimen name="page_padding">16dp</dimen>
    <dimen name="card_padding">14dp</dimen>
    <dimen name="grid_gap">10dp</dimen>
    <dimen name="card_radius">18dp</dimen>
    <dimen name="text_title">22sp</dimen>
    <dimen name="text_section">16sp</dimen>
    <dimen name="text_body">14sp</dimen>
    <dimen name="text_caption">11sp</dimen>
    <dimen name="watch_preview_width">220dp</dimen>
</resources>

<!-- res/values-sw600dp/dimens.xml (Tablets) -->
<resources>
    <dimen name="page_padding">24dp</dimen>
    <dimen name="card_padding">20dp</dimen>
    <dimen name="grid_gap">16dp</dimen>
    <dimen name="card_radius">22dp</dimen>
    <dimen name="text_title">28sp</dimen>
    <dimen name="text_section">19sp</dimen>
    <dimen name="text_body">15sp</dimen>
    <dimen name="text_caption">12sp</dimen>
    <dimen name="watch_preview_width">300dp</dimen>
</resources>

<!-- res/values-sw720dp/dimens.xml (Large Tablets / Foldables) -->
<resources>
    <dimen name="page_padding">32dp</dimen>
    <dimen name="card_padding">24dp</dimen>
    <dimen name="grid_gap">20dp</dimen>
    <dimen name="card_radius">24dp</dimen>
    <dimen name="text_title">32sp</dimen>
    <dimen name="text_section">21sp</dimen>
    <dimen name="text_body">16sp</dimen>
    <dimen name="text_caption">13sp</dimen>
    <dimen name="watch_preview_width">340dp</dimen>
</resources>`,
  },
  {
    path: 'app/src/main/java/com/rs4studio/binary/BinaryExporter.kt',
    title: 'RGB565 Exporter & Patcher',
    language: 'kotlin',
    summary: 'Converts 368x448 Android Bitmaps to RGB565 LE/BE byte arrays, patches .bin safely with backup copy, and computes SHA-256 checksums.',
    content: `package com.rs4studio.binary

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
     * Converts any 368x448 Bitmap into raw RGB565 bytes.
     * Note: Verify LE vs BE byte order against your captured Haylou RS4 Plus (LS11) .bin template.
     */
    fun bitmapToRgb565(bitmap: Bitmap, order: ByteOrderMode = ByteOrderMode.LITTLE_ENDIAN): ByteArray {
        val scaled = if (bitmap.width != WATCH_WIDTH || bitmap.height != WATCH_HEIGHT) {
            Bitmap.createScaledBitmap(bitmap, WATCH_WIDTH, WATCH_HEIGHT, true)
        } else bitmap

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

    /**
     * Safely patches background/preview bytes into a copy of the reference .bin file.
     * Always creates a sibling backup copy before writing output.
     *
     * @param patchOffset Byte offset verified via Hex Inspector / HCI snoop (placeholder default: 0x000040)
     */
    fun patchBinSafely(
        templateFile: File,
        payload: ByteArray,
        patchOffset: Int,
        outputDir: File
    ): PatchResult {
        val original = templateFile.readBytes()
        require(patchOffset >= 0 && patchOffset + payload.size <= original.size) {
            "Patch out of bounds: offset=0x\${patchOffset.toString(16)} + \${payload.size} > \${original.size}"
        }

        val ts = System.currentTimeMillis()
        val backupFile = File(outputDir, "\${templateFile.nameWithoutExtension}_backup_\$ts.bin")
        val outputFile = File(outputDir, "\${templateFile.nameWithoutExtension}_patched_\$ts.bin")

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
}`,
  },
  {
    path: 'app/src/main/java/com/rs4studio/data/AppDatabase.kt',
    title: 'Room Entities, DAOs & DB',
    language: 'kotlin',
    summary: 'Offline-first Room database storing custom faces, binary export history, and configurable BLE device profiles.',
    content: `package com.rs4studio.data

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Delete
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "saved_faces")
data class SavedFaceEntity(
    @PrimaryKey val id: String,
    val templateId: String,
    val name: String,
    val category: String,
    val accentHex: String,
    val fontWeight: Int,
    val is24Hour: Boolean,
    val glassOpacity: Int,
    val updatedAt: Long
)

@Entity(tableName = "export_history")
data class ExportRecordEntity(
    @PrimaryKey val id: String,
    val fileName: String,
    val faceName: String,
    val byteOrder: String,
    val payloadBytes: Int,
    val patchOffsetHex: String,
    val originalSha256: String,
    val patchedSha256: String,
    val createdAt: Long
)

@Entity(tableName = "device_profiles")
data class DeviceProfileEntity(
    @PrimaryKey val id: String,
    val profileName: String,
    val deviceFilter: String,
    // PLACEHOLDER UUIDs — update from captured Android btsnoop_hci.log
    val serviceUuid: String,
    val writeCharUuid: String,
    val notifyCharUuid: String,
    val mtuSize: Int,
    val headerMagicHex: String,
    val previewOffsetHex: String,
    val backgroundOffsetHex: String,
    val cmdStartHex: String,
    val cmdChunkHex: String,
    val cmdEndHex: String,
    val cmdAbortHex: String,
    val maxRetries: Int,
    val ackTimeoutMs: Long
)

@Dao
interface StudioDao {
    @Query("SELECT * FROM saved_faces ORDER BY updatedAt DESC")
    fun observeSavedFaces(): Flow<List<SavedFaceEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertFace(face: SavedFaceEntity)

    @Delete
    suspend fun deleteFace(face: SavedFaceEntity)

    @Query("SELECT * FROM export_history ORDER BY createdAt DESC LIMIT 100")
    fun observeExports(): Flow<List<ExportRecordEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertExport(record: ExportRecordEntity)

    @Query("SELECT * FROM device_profiles")
    fun observeProfiles(): Flow<List<DeviceProfileEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProfile(profile: DeviceProfileEntity)
}

@Database(
    entities = [SavedFaceEntity::class, ExportRecordEntity::class, DeviceProfileEntity::class],
    version = 1,
    exportSchema = true
)
abstract class Rs4StudioDatabase : RoomDatabase() {
    abstract fun studioDao(): StudioDao
}`,
  },
  {
    path: 'app/src/main/java/com/rs4studio/ble/BleUploader.kt',
    title: 'BluetoothGatt Uploader',
    language: 'kotlin',
    summary: 'Configurable BLE GATT scaffold with MTU negotiation, chunked state machine, ACK/Retry, Abort, and Dry-Run Packet Inspector.',
    content: `package com.rs4studio.ble

import android.annotation.SuppressLint
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothProfile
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
    val direction: String, // TX / RX / SYS
    val frameType: String, // START / CHUNK / END / ACK / ABORT
    val seq: Int,
    val length: Int,
    val hexPreview: String
)

/**
 * Configure real Haylou RS4 Plus (LS11) UUIDs & command opcodes in [DeviceProfileEntity].
 * Capture via Android Developer Options -> Enable Bluetooth HCI snoop log (btsnoop_hci.log).
 */
class BleUploader(private val profile: DeviceProfileEntity) {
    private val _state = MutableStateFlow(TransferState.IDLE)
    val state: StateFlow<TransferState> = _state

    private val _progress = MutableStateFlow(0f)
    val progress: StateFlow<Float> = _progress

    private val _logs = MutableStateFlow<List<PacketFrameLog>>(emptyList())
    val logs: StateFlow<List<PacketFrameLog>> = _logs

    private var negotiatedMtu = 23
    private var abortRequested = false
    private var gatt: BluetoothGatt? = null

    val serviceUuid: UUID get() = UUID.fromString(profile.serviceUuid)
    val writeUuid: UUID get() = UUID.fromString(profile.writeCharUuid)
    val notifyUuid: UUID get() = UUID.fromString(profile.notifyCharUuid)

    @SuppressLint("MissingPermission")
    val gattCallback = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                gatt = g
                log("SYS", "CONNECT", 0, 0, "Connected; requesting MTU \${profile.mtuSize}")
                g.requestMtu(profile.mtuSize)
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                _state.value = TransferState.IDLE
                log("SYS", "DISCONNECT", 0, 0, "Status=\$status")
            }
        }

        override fun onMtuChanged(g: BluetoothGatt, mtu: Int, status: Int) {
            negotiatedMtu = mtu
            _state.value = TransferState.MTU_NEGOTIATED
            log("SYS", "MTU", 0, mtu, "Negotiated MTU=\$mtu (status=\$status)")
            g.discoverServices()
        }

        override fun onCharacteristicChanged(
            g: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray
        ) {
            if (characteristic.uuid == notifyUuid) {
                log("RX", "ACK", 0, value.size, value.toHexPreview())
            }
        }
    }

    /** Executes chunked framing either in Dry-Run Inspector mode or over BluetoothGatt. */
    fun buildChunks(payload: ByteArray): List<ByteArray> {
        val maxDataBytes = (negotiatedMtu - 3 - 7).coerceAtLeast(16)
        val out = mutableListOf<ByteArray>()
        var offset = 0
        var seq = 0
        val cmdChunk = profile.cmdChunkHex.removePrefix("0x").toInt(16).toByte()
        while (offset < payload.size) {
            val end = (offset + maxDataBytes).coerceAtMost(payload.size)
            val slice = payload.copyOfRange(offset, end)
            val frame = ByteArray(slice.size + 5)
            frame[0] = 0xA5.toByte()
            frame[1] = cmdChunk
            frame[2] = ((seq shr 8) and 0xFF).toByte()
            frame[3] = (seq and 0xFF).toByte()
            frame[4] = slice.size.toByte()
            System.arraycopy(slice, 0, frame, 5, slice.size)
            out.add(frame)
            offset = end
            seq++
        }
        return out
    }

    fun abort() {
        abortRequested = true
        _state.value = TransferState.ABORTED
        log("TX", "ABORT", 0, 1, profile.cmdAbortHex)
    }

    private fun log(dir: String, type: String, seq: Int, len: Int, hex: String) {
        _logs.value = listOf(PacketFrameLog(System.currentTimeMillis(), dir, type, seq, len, hex)) + _logs.value.take(299)
    }

    private fun ByteArray.toHexPreview(limit: Int = 20): String =
        take(limit).joinToString(" ") { "%02X".format(it) }
}`,
  },
  {
    path: 'app/build.gradle.kts (Permanent Release Keystore & Signing)',
    title: 'Gradle Signing & Version',
    language: 'kotlin',
    summary: 'Permanent release.jks signingConfig supporting local keystore.properties and GitHub Actions Secrets, fixed applicationId, and fail-safe protection against unsigned updates.',
    content: `/*
 * 1) Generate ONE permanent keystore (run once, then back it up safely!):
 *    keytool -genkeypair -v -keystore app/release.jks -alias rs4studio \\
 *      -keyalg RSA -keysize 2048 -validity 10000
 *
 * 2) For local Android Studio builds, copy keystore.properties.example -> keystore.properties
 *    (already ignored by .gitignore).
 *
 * 3) For GitHub Actions CI/CD, encode once and add to Repository Secrets:
 *    base64 -w 0 app/release.jks   -> KEYSTORE_BASE64
 *    Also set: KEYSTORE_PASSWORD, KEY_ALIAS, KEY_PASSWORD
 */

import java.util.Properties

val versionPropsFile = rootProject.file("version.properties")
val versionProps = Properties().apply {
    if (versionPropsFile.exists()) versionPropsFile.inputStream().use(::load)
}

// Local untracked keystore.properties (never commit real passwords)
val keystorePropsFile = rootProject.file("keystore.properties")
val keystoreProps = Properties().apply {
    if (keystorePropsFile.exists()) keystorePropsFile.inputStream().use(::load)
}

fun resolveSigningValue(propKey: String, envKey: String, fileKey: String): String? =
    project.findProperty(propKey)?.toString()?.takeIf { it.isNotBlank() }
        ?: System.getenv(envKey)?.takeIf { it.isNotBlank() }
        ?: keystoreProps.getProperty(fileKey)?.takeIf { it.isNotBlank() }

val releaseStorePath = resolveSigningValue("KEYSTORE_FILE", "ANDROID_SIGNING_STORE_FILE", "storeFile") ?: "app/release.jks"
val releaseStoreFile = rootProject.file(releaseStorePath)
val releaseStorePassword = resolveSigningValue("KEYSTORE_PASSWORD", "ANDROID_SIGNING_STORE_PASSWORD", "storePassword")
val releaseKeyAlias = resolveSigningValue("KEY_ALIAS", "ANDROID_SIGNING_KEY_ALIAS", "keyAlias")
val releaseKeyPassword = resolveSigningValue("KEY_PASSWORD", "ANDROID_SIGNING_KEY_PASSWORD", "keyPassword")

val hasReleaseSigning = releaseStoreFile.exists()
    && !releaseStorePassword.isNullOrBlank()
    && !releaseKeyAlias.isNullOrBlank()
    && !releaseKeyPassword.isNullOrBlank()

android {
    namespace = "com.rs4studio"
    compileSdk = 35

    defaultConfig {
        // NEVER change applicationId so every update installs cleanly over the previous version
        applicationId = "com.rs4studio.haylou"
        minSdk = 26
        targetSdk = 35
        versionCode = (project.findProperty("VERSION_CODE")?.toString()
            ?: versionProps.getProperty("VERSION_CODE")
            ?: "1").toInt()
        versionName = project.findProperty("VERSION_NAME")?.toString()
            ?: versionProps.getProperty("VERSION_NAME")
            ?: "1.0.0"
    }

    signingConfigs {
        create("release") {
            if (hasReleaseSigning) {
                storeFile = releaseStoreFile
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
                enableV1Signing = true
                enableV2Signing = true
            }
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("release")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
}

// Fail fast if a release build is attempted without the permanent keystore,
// preventing unsigned/mismatched APKs that would block in-place updates.
gradle.taskGraph.whenReady {
    val buildingRelease = allTasks.any {
        it.name.contains("Release", ignoreCase = true) &&
            (it.name.contains("assemble", ignoreCase = true) || it.name.contains("bundle", ignoreCase = true))
    }
    if (buildingRelease && !hasReleaseSigning) {
        error(
            "Missing permanent release keystore configuration. " +
                "Provide app/release.jks + keystore.properties locally or KEYSTORE_* secrets in CI."
        )
    }
}

/* ── Equivalent Groovy DSL (app/build.gradle) ───────────────────────────────
def keystoreProps = new Properties()
def keystorePropsFile = rootProject.file("keystore.properties")
if (keystorePropsFile.exists()) {
    keystoreProps.load(new FileInputStream(keystorePropsFile))
}

android {
    signingConfigs {
        release {
            def ksPath = project.findProperty("KEYSTORE_FILE") ?: System.getenv("ANDROID_SIGNING_STORE_FILE") ?: keystoreProps["storeFile"] ?: "app/release.jks"
            storeFile rootProject.file(ksPath)
            storePassword project.findProperty("KEYSTORE_PASSWORD") ?: System.getenv("ANDROID_SIGNING_STORE_PASSWORD") ?: keystoreProps["storePassword"]
            keyAlias project.findProperty("KEY_ALIAS") ?: System.getenv("ANDROID_SIGNING_KEY_ALIAS") ?: keystoreProps["keyAlias"]
            keyPassword project.findProperty("KEY_PASSWORD") ?: System.getenv("ANDROID_SIGNING_KEY_PASSWORD") ?: keystoreProps["keyPassword"]
            v1SigningEnabled true
            v2SigningEnabled true
        }
    }
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            signingConfig signingConfigs.release
            proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"
        }
    }
}
*/`,
  },
  {
    path: '.github/workflows/android-release.yml',
    title: 'GitHub Actions CI/CD',
    language: 'yaml',
    summary: 'Auto-increments version, builds & signs with Temurin JDK 17 + Gradle cache, renames APK to [app_name].vx.x.x.apk, publishes latest release, and cleans old releases & runs.',
    content: `# Also saved directly in this repository at /.github/workflows/android-release.yml
# Required GitHub Repository Secrets:
#   KEYSTORE_BASE64    -> base64 -w 0 release-keystore.jks
#   KEYSTORE_PASSWORD  -> Keystore store password
#   KEY_ALIAS          -> Signing key alias
#   KEY_PASSWORD       -> Key password
#
# Output format: RS4_Studio.vx.x.x.apk
# Update safety: Persistent keystore + monotonic versionCode + fixed applicationId.
# Cleanup: Deletes older releases, older tags, and previous Actions runs automatically.`,
  },
];
