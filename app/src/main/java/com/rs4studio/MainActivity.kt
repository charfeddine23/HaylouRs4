package com.rs4studio

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas as AndroidCanvas
import android.graphics.Color as AndroidColor
import android.graphics.Paint
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bluetooth
import androidx.compose.material.icons.filled.BluetoothConnected
import androidx.compose.material.icons.filled.BluetoothSearching
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Memory
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Tune
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.rs4studio.binary.BinaryExporter
import com.rs4studio.binary.ByteOrderMode
import com.rs4studio.ble.BleUploader
import com.rs4studio.data.ExportRecordEntity
import com.rs4studio.data.FaceCategory
import com.rs4studio.data.Rs4StudioDatabase
import com.rs4studio.data.SavedFaceEntity
import com.rs4studio.data.WatchFaceCatalog
import com.rs4studio.data.WatchFaceTemplate
import com.rs4studio.ui.HomeDashboardScreen
import com.rs4studio.ui.StudioStrings
import com.rs4studio.ui.WatchFaceArtwork
import com.rs4studio.ui.stringsFor
import com.rs4studio.ui.theme.AuroraBackdrop
import com.rs4studio.ui.theme.FixedLtrChrome
import com.rs4studio.ui.theme.LocalAdaptiveSpec
import com.rs4studio.ui.theme.Rs4StudioTheme
import com.rs4studio.ui.theme.liquidGlass
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

enum class StudioTab { HOME, GALLERY, EDITOR, PATCHER, BLE, SETTINGS }

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Rs4StudioApp() }
    }
}

private fun composeWatchFaceBitmap(
    face: WatchFaceTemplate,
    accent: Color,
    hour24: Int,
    minute: Int,
    dateLabel: String,
    battery: Int,
    hr: Int
): Bitmap {
    val bmp = Bitmap.createBitmap(BinaryExporter.WATCH_WIDTH, BinaryExporter.WATCH_HEIGHT, Bitmap.Config.ARGB_8888)
    val c = AndroidCanvas(bmp)
    val w = BinaryExporter.WATCH_WIDTH.toFloat()
    val h = BinaryExporter.WATCH_HEIGHT.toFloat()
    c.drawColor(AndroidColor.rgb(6, 9, 15))

    val accentInt = accent.toArgb()
    val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = accentInt
        style = Paint.Style.STROKE
        strokeWidth = 10f
        alpha = 180
    }
    c.drawCircle(w / 2f, h / 2f, 156f, ringPaint)

    val subtlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = AndroidColor.WHITE
        style = Paint.Style.STROKE
        strokeWidth = 2f
        alpha = 55
    }
    c.drawRoundRect(22f, 22f, w - 22f, h - 22f, 56f, 56f, subtlePaint)

    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = accentInt
        textAlign = Paint.Align.CENTER
        textSize = 24f
    }
    c.drawText(dateLabel, w / 2f, 128f, paint)
    paint.color = AndroidColor.WHITE
    paint.textSize = 98f
    paint.isFakeBoldText = true
    val timeText = "%02d:%02d".format(hour24, minute)
    c.drawText(timeText, w / 2f, 250f, paint)

    val barBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = AndroidColor.WHITE
        alpha = 40
    }
    c.drawRoundRect(92f, 294f, w - 92f, 304f, 6f, 6f, barBg)
    val barFg = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = accentInt }
    val fillW = ((w - 184f) * (battery / 100f)).coerceIn(8f, w - 184f)
    c.drawRoundRect(92f, 294f, 92f + fillW, 304f, 6f, 6f, barFg)

    paint.color = accentInt
    paint.textSize = 24f
    paint.isFakeBoldText = false
    c.drawText("$battery%   $hr BPM", w / 2f, 344f, paint)
    paint.color = AndroidColor.LTGRAY
    paint.textSize = 18f
    c.drawText(face.name, w / 2f, 380f, paint)
    return bmp
}

@Composable
private fun Rs4StudioApp() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val dao = remember { Rs4StudioDatabase.get(context).studioDao() }
    val savedFaces by dao.observeSavedFaces().collectAsState(initial = emptyList())
    val exportHistory by dao.observeExports().collectAsState(initial = emptyList())

    var darkMode by remember { mutableStateOf(true) }
    var liquidGlassEnabled by remember { mutableStateOf(true) }
    var developerMode by remember { mutableStateOf(false) }
    var appLanguage by remember { mutableStateOf("en") } // en / fr / ar
    var activeTab by remember { mutableStateOf(StudioTab.HOME) }
    var selectedFace by remember { mutableStateOf(WatchFaceCatalog.all.first()) }
    var accentColor by remember { mutableStateOf(selectedFace.accent) }
    var batteryPct by remember { mutableFloatStateOf(84f) }
    var stepsCount by remember { mutableFloatStateOf(7842f) }
    var heartRate by remember { mutableFloatStateOf(68f) }
    var fontWeightStep by remember { mutableIntStateOf(600) }
    var is24Hour by remember { mutableStateOf(true) }
    var aodMode by remember { mutableStateOf(false) }

    // Live device clock ticking every second
    var hour24 by remember { mutableIntStateOf(10) }
    var minute by remember { mutableIntStateOf(9) }
    var second by remember { mutableIntStateOf(30) }
    var dateLabel by remember { mutableStateOf("MON · 28") }

    LaunchedEffect(Unit) {
        val fmt = SimpleDateFormat("EEE · dd", Locale.ENGLISH)
        while (true) {
            val cal = Calendar.getInstance()
            hour24 = cal.get(Calendar.HOUR_OF_DAY)
            minute = cal.get(Calendar.MINUTE)
            second = cal.get(Calendar.SECOND)
            dateLabel = fmt.format(cal.time).uppercase()
            delay(1000L)
        }
    }

    val uploader = remember { BleUploader(context.applicationContext, WatchFaceCatalog.defaultProfile) }
    val connectedDeviceLabel by uploader.connectedDeviceLabel.collectAsState()
    DisposableEffect(Unit) { onDispose { uploader.stopScan() } }

    val s = stringsFor(appLanguage)
    val contentDir = if (appLanguage == "ar") LayoutDirection.Rtl else LayoutDirection.Ltr
    val activeWeight = when {
        fontWeightStep >= 700 -> FontWeight.Bold
        fontWeightStep >= 600 -> FontWeight.SemiBold
        fontWeightStep >= 500 -> FontWeight.Medium
        else -> FontWeight.Normal
    }

    Rs4StudioTheme(darkMode = darkMode) {
        val spec = LocalAdaptiveSpec.current
        AuroraBackdrop(darkMode = darkMode, modifier = Modifier.fillMaxSize()) {
            Scaffold(
                containerColor = Color.Transparent,
                topBar = {
                    // Fixed LTR top navigation bar regardless of language
                    FixedLtrChrome {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .liquidGlass(liquidGlassEnabled, darkMode)
                                .padding(horizontal = spec.pagePadding, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "RS4 Studio",
                                color = MaterialTheme.colorScheme.onBackground,
                                fontSize = spec.sectionSp,
                                fontWeight = FontWeight.Bold
                            )
                            IconButton(onClick = { activeTab = StudioTab.SETTINGS }) {
                                Icon(
                                    imageVector = Icons.Default.Settings,
                                    contentDescription = "Settings",
                                    tint = if (activeTab == StudioTab.SETTINGS) Color(0xFF2D7BFF)
                                    else MaterialTheme.colorScheme.onBackground
                                )
                            }
                        }
                    }
                },
                bottomBar = {
                    // Fixed LTR bottom navigation bar regardless of language
                    FixedLtrChrome {
                        NavigationBar(
                            containerColor = if (darkMode) Color(0xCC0A0E16) else Color(0xDDFFFFFF)
                        ) {
                            val items = listOf(
                                Triple(StudioTab.HOME, Icons.Default.Home, s.navHome),
                                Triple(StudioTab.GALLERY, Icons.Default.GridView, s.navGallery),
                                Triple(StudioTab.EDITOR, Icons.Default.Tune, s.navEditor),
                                Triple(StudioTab.PATCHER, Icons.Default.Memory, s.navPatcher),
                                Triple(StudioTab.BLE, Icons.Default.Bluetooth, s.navBle)
                            )
                            items.forEach { (tab, icon, label) ->
                                NavigationBarItem(
                                    selected = activeTab == tab,
                                    onClick = { activeTab = tab },
                                    icon = { Icon(icon, contentDescription = label) },
                                    label = { Text(label, maxLines = 1, fontSize = 10.sp, overflow = TextOverflow.Ellipsis) }
                                )
                            }
                        }
                    }
                }
            ) { innerPadding ->
                CompositionLocalProvider(LocalLayoutDirection provides contentDir) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                    ) {
                        when (activeTab) {
                            StudioTab.HOME -> HomeDashboardScreen(
                                s = s,
                                activeFace = selectedFace,
                                activeAccent = accentColor,
                                hour24 = hour24,
                                minute = minute,
                                second = second,
                                dateLabel = dateLabel,
                                battery = batteryPct.toInt(),
                                steps = stepsCount.toInt(),
                                heartRate = heartRate.toInt(),
                                connectedDevice = connectedDeviceLabel,
                                savedCount = savedFaces.size,
                                exportCount = exportHistory.size,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                onOpenDials = { activeTab = StudioTab.GALLERY },
                                onOpenEditor = { activeTab = StudioTab.EDITOR },
                                onOpenBle = { activeTab = StudioTab.BLE },
                                onOpenPatcher = { activeTab = StudioTab.PATCHER },
                                onPickFeatured = {
                                    selectedFace = it
                                    accentColor = it.accent
                                    activeTab = StudioTab.EDITOR
                                }
                            )
                            StudioTab.GALLERY -> GalleryScreen(
                                s = s,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                language = appLanguage,
                                hour24 = hour24,
                                minute = minute,
                                second = second,
                                dateLabel = dateLabel,
                                battery = batteryPct.toInt(),
                                steps = stepsCount.toInt(),
                                heartRate = heartRate.toInt(),
                                savedFaces = savedFaces,
                                onSelect = {
                                    selectedFace = it
                                    accentColor = it.accent
                                    activeTab = StudioTab.EDITOR
                                }
                            )
                            StudioTab.EDITOR -> EditorScreen(
                                s = s,
                                language = appLanguage,
                                face = selectedFace,
                                accent = accentColor,
                                hour24 = hour24,
                                minute = minute,
                                second = second,
                                dateLabel = dateLabel,
                                battery = batteryPct.toInt(),
                                steps = stepsCount.toInt(),
                                heartRate = heartRate.toInt(),
                                fontWeightStep = fontWeightStep,
                                activeWeight = activeWeight,
                                is24Hour = is24Hour,
                                aodMode = aodMode,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                onAccentChange = { accentColor = it },
                                onBatteryChange = { batteryPct = it },
                                onStepsChange = { stepsCount = it },
                                onHrChange = { heartRate = it },
                                onWeightChange = { fontWeightStep = it },
                                onToggle24h = { is24Hour = !is24Hour },
                                onToggleAod = { aodMode = !aodMode },
                                onSave = {
                                    scope.launch {
                                        dao.upsertFace(
                                            SavedFaceEntity(
                                                id = "saved-${selectedFace.id}-${System.currentTimeMillis()}",
                                                templateId = selectedFace.id,
                                                name = selectedFace.name,
                                                category = selectedFace.category.key,
                                                accentHex = "#%06X".format(accentColor.toArgb() and 0xFFFFFF),
                                                fontWeight = fontWeightStep,
                                                is24Hour = is24Hour,
                                                updatedAt = System.currentTimeMillis()
                                            )
                                        )
                                    }
                                },
                                onExport = { activeTab = StudioTab.PATCHER }
                            )
                            StudioTab.PATCHER -> PatcherScreen(
                                s = s,
                                face = selectedFace,
                                accent = accentColor,
                                hour24 = hour24,
                                minute = minute,
                                second = second,
                                dateLabel = dateLabel,
                                battery = batteryPct.toInt(),
                                steps = stepsCount.toInt(),
                                heartRate = heartRate.toInt(),
                                exportHistory = exportHistory,
                                developerMode = developerMode,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                onRecordExport = { rec ->
                                    scope.launch { dao.insertExport(rec) }
                                }
                            )
                            StudioTab.BLE -> BleConsoleScreen(
                                s = s,
                                uploader = uploader,
                                developerMode = developerMode,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled
                            )
                            StudioTab.SETTINGS -> SettingsScreen(
                                s = s,
                                language = appLanguage,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                developerMode = developerMode,
                                savedFaces = savedFaces,
                                exportHistory = exportHistory,
                                onLanguageChange = { appLanguage = it },
                                onDarkModeChange = { darkMode = it },
                                onGlassChange = { liquidGlassEnabled = it },
                                onDeveloperModeChange = { developerMode = it },
                                onOpenSavedFace = { saved ->
                                    val tpl = WatchFaceCatalog.all.find { it.id == saved.templateId } ?: WatchFaceCatalog.all.first()
                                    selectedFace = tpl
                                    accentColor = try { Color(AndroidColor.parseColor(saved.accentHex)) } catch (_: Exception) { tpl.accent }
                                    fontWeightStep = saved.fontWeight
                                    is24Hour = saved.is24Hour
                                    activeTab = StudioTab.EDITOR
                                },
                                onDeleteSavedFace = { saved ->
                                    scope.launch { dao.deleteFace(saved) }
                                }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun GalleryScreen(
    s: StudioStrings,
    darkMode: Boolean,
    glass: Boolean,
    language: String,
    hour24: Int,
    minute: Int,
    second: Int,
    dateLabel: String,
    battery: Int,
    steps: Int,
    heartRate: Int,
    savedFaces: List<SavedFaceEntity>,
    onSelect: (WatchFaceTemplate) -> Unit
) {
    val spec = LocalAdaptiveSpec.current
    var category by remember { mutableStateOf<FaceCategory?>(null) }
    val filtered = remember(category) {
        if (category == null) WatchFaceCatalog.all else WatchFaceCatalog.all.filter { it.category == category }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = spec.pagePadding, vertical = 12.dp)
    ) {
        Text(
            text = s.gallerySubtitle,
            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.78f),
            fontSize = spec.captionSp
        )
        if (savedFaces.isNotEmpty()) {
            Spacer(Modifier.height(4.dp))
            Text(
                text = "${s.savedFaces}: ${savedFaces.size}",
                color = Color(0xFF2D7BFF),
                fontSize = spec.captionSp,
                fontWeight = FontWeight.Medium
            )
        }
        Spacer(Modifier.height(10.dp))
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            FilterTab(s.allFaces, category == null) { category = null }
            FaceCategory.entries.forEach { cat ->
                val lbl = when (language) {
                    "fr" -> cat.labelFr
                    "ar" -> cat.labelAr
                    else -> cat.labelEn
                }
                FilterTab(lbl, category == cat) { category = cat }
            }
        }
        Spacer(Modifier.height(12.dp))
        LazyVerticalGrid(
            columns = GridCells.Fixed(spec.gridColumns),
            horizontalArrangement = Arrangement.spacedBy(spec.gridGap),
            verticalArrangement = Arrangement.spacedBy(spec.gridGap),
            contentPadding = PaddingValues(bottom = 16.dp)
        ) {
            items(filtered, key = { it.id }) { face ->
                val catLabel = when (language) {
                    "fr" -> face.category.labelFr
                    "ar" -> face.category.labelAr
                    else -> face.category.labelEn
                }
                Column(
                    modifier = Modifier
                        .liquidGlass(glass, darkMode)
                        .clickable { onSelect(face) }
                        .padding(10.dp)
                ) {
                    WatchFaceArtwork(
                        face = face,
                        accent = face.accent,
                        hour24 = hour24,
                        minute = minute,
                        second = second,
                        dateLabel = dateLabel,
                        battery = battery,
                        steps = steps,
                        hr = heartRate,
                        compact = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = face.name,
                        color = MaterialTheme.colorScheme.onBackground,
                        fontSize = spec.bodySp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = catLabel,
                        color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f),
                        fontSize = spec.captionSp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}

@Composable
private fun FilterTab(label: String, selected: Boolean, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(12.dp))
            .background(if (selected) Color(0xFF2D7BFF) else Color(0x2894A3B8))
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 9.dp)
    ) {
        Text(
            text = label,
            color = if (selected) Color.White else MaterialTheme.colorScheme.onBackground,
            fontSize = 12.sp,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
            maxLines = 1
        )
    }
}

@Composable
private fun EditorScreen(
    s: StudioStrings,
    language: String,
    face: WatchFaceTemplate,
    accent: Color,
    hour24: Int,
    minute: Int,
    second: Int,
    dateLabel: String,
    battery: Int,
    steps: Int,
    heartRate: Int,
    fontWeightStep: Int,
    activeWeight: FontWeight,
    is24Hour: Boolean,
    aodMode: Boolean,
    darkMode: Boolean,
    glass: Boolean,
    onAccentChange: (Color) -> Unit,
    onBatteryChange: (Float) -> Unit,
    onStepsChange: (Float) -> Unit,
    onHrChange: (Float) -> Unit,
    onWeightChange: (Int) -> Unit,
    onToggle24h: () -> Unit,
    onToggleAod: () -> Unit,
    onSave: () -> Unit,
    onExport: () -> Unit
) {
    val spec = LocalAdaptiveSpec.current
    var savedFlash by remember { mutableStateOf(false) }
    LaunchedEffect(face.id, accent, fontWeightStep, is24Hour, aodMode) {
        savedFlash = false
    }
    val swatches = listOf(
        Color(0xFF38BDF8), Color(0xFF34D399), Color(0xFFF59E0B),
        Color(0xFFFB7185), Color(0xFFA78BFA), Color(0xFFE2E8F0)
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        val catLabel = when (language) {
            "fr" -> face.category.labelFr
            "ar" -> face.category.labelAr
            else -> face.category.labelEn
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = face.name,
                fontSize = spec.titleSp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = catLabel,
                fontSize = spec.captionSp,
                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f)
            )
        }

        WatchFaceArtwork(
            face = face,
            accent = accent,
            hour24 = hour24,
            minute = minute,
            second = second,
            dateLabel = dateLabel,
            battery = battery,
            steps = steps,
            hr = heartRate,
            is24Hour = is24Hour,
            aodMode = aodMode,
            fontWeight = activeWeight,
            compact = false,
            modifier = Modifier.width(spec.watchPreviewWidth)
        )

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(s.accentColor, fontSize = spec.bodySp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                swatches.forEach { color ->
                    Box(
                        modifier = Modifier
                            .size(34.dp)
                            .clip(CircleShape)
                            .background(color)
                            .border(
                                width = if (accent == color) 2.5.dp else 1.dp,
                                color = if (accent == color) Color.White else Color.Transparent,
                                shape = CircleShape
                            )
                            .clickable { onAccentChange(color) }
                    )
                }
            }

            val weightLabel = when (fontWeightStep) {
                400 -> s.weightRegular
                500 -> s.weightMedium
                600 -> s.weightSemi
                else -> s.weightBold
            }
            Text("${s.fontWeight}: $weightLabel", fontSize = spec.bodySp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(400 to s.weightRegular, 500 to s.weightMedium, 600 to s.weightSemi, 700 to s.weightBold).forEach { (w, lbl) ->
                    FilterTab(lbl, fontWeightStep == w) { onWeightChange(w) }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterTab(s.clockFormat24h, is24Hour, onToggle24h)
                FilterTab(s.aodMode, aodMode, onToggleAod)
            }

            Text("${s.batteryLabel}: $battery%", fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground)
            Slider(value = battery.toFloat(), onValueChange = onBatteryChange, valueRange = 5f..100f)

            Text("${s.stepsLabel}: $steps", fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground)
            Slider(value = steps.toFloat(), onValueChange = onStepsChange, valueRange = 0f..20000f)

            Text("${s.heartRateLabel}: $heartRate bpm", fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground)
            Slider(value = heartRate.toFloat(), onValueChange = onHrChange, valueRange = 45f..190f)

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = {
                        onSave()
                        savedFlash = true
                    },
                    modifier = Modifier.weight(1f)
                ) {
                    if (savedFlash) Icon(Icons.Default.Check, null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(if (savedFlash) s.savedSuccess else s.saveFace, maxLines = 1)
                }
                Button(
                    onClick = onExport,
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2D7BFF), contentColor = Color.White),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(s.goToExport, fontWeight = FontWeight.SemiBold, maxLines = 1)
                }
            }
        }
    }
}

@Composable
private fun PatcherScreen(
    s: StudioStrings,
    face: WatchFaceTemplate,
    accent: Color,
    hour24: Int,
    minute: Int,
    second: Int,
    dateLabel: String,
    battery: Int,
    steps: Int,
    heartRate: Int,
    exportHistory: List<ExportRecordEntity>,
    developerMode: Boolean,
    darkMode: Boolean,
    glass: Boolean,
    onRecordExport: (ExportRecordEntity) -> Unit
) {
    val context = LocalContext.current
    val spec = LocalAdaptiveSpec.current
    var endian by remember { mutableStateOf(ByteOrderMode.LITTLE_ENDIAN) }
    var templateBytes by remember { mutableStateOf(BinaryExporter.buildSampleContainer()) }
    var templateName by remember { mutableStateOf("sample_ls11_container.bin") }
    var statusMsg by remember { mutableStateOf<String?>(null) }
    var pendingSaveBytes by remember { mutableStateOf<ByteArray?>(null) }
    var showTech by remember { mutableStateOf(false) }
    val showDev = developerMode || showTech
    val dateFmt = remember { SimpleDateFormat("dd MMM · HH:mm", Locale.getDefault()) }

    val sha = remember(templateBytes) { BinaryExporter.sha256Hex(templateBytes) }
    val hexRows = remember(templateBytes) { BinaryExporter.hexDumpRows(templateBytes, 0, 10) }

    val openBinLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            try {
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                if (bytes != null && bytes.isNotEmpty()) {
                    templateBytes = bytes
                    templateName = uri.lastPathSegment?.substringAfterLast('/') ?: "template.bin"
                    statusMsg = "Loaded $templateName (${bytes.size} bytes)"
                }
            } catch (e: Exception) {
                statusMsg = "Failed to load .bin: ${e.message}"
            }
        }
    }

    val createFileLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.CreateDocument("application/octet-stream")
    ) { uri ->
        val data = pendingSaveBytes
        if (uri != null && data != null) {
            try {
                context.contentResolver.openOutputStream(uri)?.use { it.write(data) }
                val outSha = BinaryExporter.sha256Hex(data)
                onRecordExport(
                    ExportRecordEntity(
                        id = "exp-${System.currentTimeMillis()}",
                        fileName = uri.lastPathSegment?.substringAfterLast('/') ?: "${face.id}.bin",
                        faceName = face.name,
                        byteOrder = if (endian == ByteOrderMode.LITTLE_ENDIAN) "LE" else "BE",
                        payloadBytes = data.size,
                        patchOffsetHex = "0x000040",
                        originalSha256 = sha,
                        patchedSha256 = outSha,
                        createdAt = System.currentTimeMillis()
                    )
                )
                statusMsg = "Saved ${data.size} bytes · SHA-256 ${outSha.take(12)}…"
            } catch (e: Exception) {
                statusMsg = "Export failed: ${e.message}"
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = s.patcherTitle,
            fontSize = spec.titleSp,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onBackground
        )

        // Visual Summary Card
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            WatchFaceArtwork(
                face = face,
                accent = accent,
                hour24 = hour24,
                minute = minute,
                second = second,
                dateLabel = dateLabel,
                battery = battery,
                steps = steps,
                hr = heartRate,
                compact = true,
                modifier = Modifier.width(86.dp)
            )
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(face.name, fontSize = spec.sectionSp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
                Text(
                    text = if (showDev) "368×448 RGB565 · ${BinaryExporter.PAYLOAD_SIZE} B" else "Haylou RS4 Plus · ${"%.0f".format(Locale.US, BinaryExporter.PAYLOAD_SIZE / 1024f)} KB",
                    fontSize = spec.captionSp,
                    color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f)
                )
                Text(s.byteOrder, fontSize = spec.captionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    FilterTab("LE", endian == ByteOrderMode.LITTLE_ENDIAN) { endian = ByteOrderMode.LITTLE_ENDIAN }
                    FilterTab("BE", endian == ByteOrderMode.BIG_ENDIAN) { endian = ByteOrderMode.BIG_ENDIAN }
                }
            }
        }

        // Actions Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = if (showDev) "$templateName (${templateBytes.size} bytes)" else "$templateName · ${"%.0f".format(Locale.US, templateBytes.size / 1024f)} KB",
                fontSize = spec.bodySp,
                fontWeight = FontWeight.Medium,
                color = MaterialTheme.colorScheme.onBackground
            )
            if (showDev) {
                Text(
                    text = "SHA-256: ${sha.take(28)}…",
                    fontFamily = FontFamily.Monospace,
                    fontSize = spec.captionSp,
                    color = Color(0xFF2D7BFF)
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                OutlinedButton(
                    onClick = { openBinLauncher.launch(arrayOf("*/*")) },
                    modifier = Modifier.weight(1f)
                ) { Text(s.loadBin, maxLines = 1) }
                OutlinedButton(
                    onClick = {
                        templateBytes = BinaryExporter.buildSampleContainer()
                        templateName = "sample_ls11_container.bin"
                        statusMsg = "Loaded synthetic LS11 sample container."
                    },
                    modifier = Modifier.weight(1f)
                ) { Text(s.loadSample, maxLines = 1) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = {
                        val bmp = composeWatchFaceBitmap(face, accent, hour24, minute, dateLabel, battery, heartRate)
                        pendingSaveBytes = BinaryExporter.bitmapToRgb565(bmp, endian)
                        createFileLauncher.launch("${face.id}_rgb565.bin")
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2D7BFF), contentColor = Color.White),
                    modifier = Modifier.weight(1f)
                ) { Text(s.exportRgb565, fontWeight = FontWeight.SemiBold, maxLines = 1) }
                Button(
                    onClick = {
                        val bmp = composeWatchFaceBitmap(face, accent, hour24, minute, dateLabel, battery, heartRate)
                        val payload = BinaryExporter.bitmapToRgb565(bmp, endian)
                        val offset = 0x40
                        if (offset + payload.size <= templateBytes.size) {
                            val patched = templateBytes.copyOf()
                            System.arraycopy(payload, 0, patched, offset, payload.size)
                            pendingSaveBytes = patched
                            createFileLauncher.launch("${face.id}_patched.bin")
                        } else {
                            statusMsg = "Template is too small for offset 0x40 + ${payload.size} bytes."
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF16C98D), contentColor = Color(0xFF05070B)),
                    modifier = Modifier.weight(1f)
                ) { Text(s.patchTemplate, fontWeight = FontWeight.SemiBold, maxLines = 1) }
            }
            if (statusMsg != null) {
                Text(statusMsg!!, fontSize = spec.captionSp, color = Color(0xFF34D399))
            }
        }

        if (!developerMode) {
            OutlinedButton(
                onClick = { showTech = !showTech },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (showTech) s.hideTechnical else s.showTechnical, fontSize = 12.sp)
            }
        }

        // Clean Hex Preview Card (Developer Mode)
        if (showDev) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .liquidGlass(glass, darkMode)
                    .padding(spec.cardPadding),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(s.hexPreview, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(Color(0xFF090C12))
                        .horizontalScroll(rememberScrollState())
                        .padding(10.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        hexRows.forEach { row ->
                            Text(row, fontFamily = FontFamily.Monospace, fontSize = 10.sp, color = Color(0xFFCBD5E1), maxLines = 1)
                        }
                    }
                }
            }
        }

        if (exportHistory.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .liquidGlass(glass, darkMode)
                    .padding(spec.cardPadding),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Text(s.exportHistoryTitle, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
                exportHistory.take(6).forEach { rec ->
                    val sizeLabel = if (showDev) "${rec.payloadBytes} B" else "${"%.0f".format(Locale.US, rec.payloadBytes / 1024f)} KB"
                    val whenLabel = dateFmt.format(Date(rec.createdAt))
                    Text(
                        text = "${rec.faceName} · $sizeLabel · $whenLabel",
                        fontSize = spec.captionSp,
                        color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.8f)
                    )
                }
            }
        }
    }
}

private fun friendlySignalLabel(rssi: Int, s: StudioStrings): String = when {
    rssi >= -60 -> s.signalStrong
    rssi >= -78 -> s.signalMedium
    else -> s.signalWeak
}

private fun friendlyGattLabel(line: String, s: StudioStrings): String {
    val low = line.lowercase(Locale.US)
    return when {
        low.contains("00001800") -> s.gattGap
        low.contains("00001801") -> s.gattGatt
        low.contains("0000180a") -> s.gattDeviceInfo
        low.contains("0000180f") -> s.gattBattery
        low.contains("0000180d") -> s.gattHeartRate
        low.contains("000055ff") || low.contains("000033f1") || low.contains("000033f2") -> s.gattCommand
        low.contains("000056ff") || low.contains("000034f1") || low.contains("000034f2") -> s.gattData
        low.contains("00006287") -> s.gattDfu
        else -> s.gattCustom
    }
}

@Composable
private fun BleConsoleScreen(
    s: StudioStrings,
    uploader: BleUploader,
    developerMode: Boolean,
    darkMode: Boolean,
    glass: Boolean
) {
    val context = LocalContext.current
    val spec = LocalAdaptiveSpec.current
    val state by uploader.state.collectAsState()
    val isScanning by uploader.isScanning.collectAsState()
    val devices by uploader.devices.collectAsState()
    val connectedLabel by uploader.connectedDeviceLabel.collectAsState()
    val discoveredServices by uploader.discoveredServices.collectAsState()
    val negotiatedMtu by uploader.negotiatedMtu.collectAsState()
    val lastErrorCode by uploader.lastErrorCode.collectAsState()
    val lastErrorMessage by uploader.lastErrorMessage.collectAsState()
    val lastQrSummary by uploader.lastQrSummary.collectAsState()
    val detectedWriteUuid by uploader.detectedWriteUuid.collectAsState()
    val detectedNotifyUuid by uploader.detectedNotifyUuid.collectAsState()
    val logs by uploader.logs.collectAsState()

    var haylouOnly by remember { mutableStateOf(false) }
    var serviceUuid by remember { mutableStateOf(uploader.profile.serviceUuid) }
    var manualQrInput by remember { mutableStateOf("") }
    var rawHexInput by remember { mutableStateOf("") }
    var permissionNotice by remember { mutableStateOf<String?>(null) }
    var showTech by remember { mutableStateOf(false) }
    val showDev = developerMode || showTech

    val requiredPermissions = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)
        }
    }

    LaunchedEffect(Unit) {
        val hasAll = requiredPermissions.all {
            ContextCompat.checkSelfPermission(context, it) == PackageManager.PERMISSION_GRANTED
        }
        if (hasAll) uploader.loadKnownDevices()
    }

    val qrLauncher = rememberLauncherForActivityResult(ScanContract()) { result ->
        val content = result.contents
        if (!content.isNullOrBlank()) {
            manualQrInput = content
            val missingBle = requiredPermissions.any {
                ContextCompat.checkSelfPermission(context, it) != PackageManager.PERMISSION_GRANTED
            }
            if (missingBle) {
                permissionNotice = "QR read! Grant Bluetooth permission then tap Link."
            } else if (!uploader.isBluetoothEnabled()) {
                permissionNotice = "QR read! Turn Bluetooth ON then tap Link."
                try { context.startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) } catch (_: Exception) {}
            } else {
                permissionNotice = null
                uploader.connectFromQr(content)
            }
        }
    }

    val launchQrCamera = {
        val options = ScanOptions().apply {
            setDesiredBarcodeFormats(ScanOptions.QR_CODE)
            setPrompt("Scan the QR code on your Haylou RS4 Plus")
            setBeepEnabled(false)
            setOrientationLocked(false)
        }
        qrLauncher.launch(options)
    }

    val cameraPermLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            permissionNotice = null
            launchQrCamera()
        } else {
            permissionNotice = "Camera permission is required to scan the watch QR code."
        }
    }

    val permLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { grants ->
        if (grants.values.all { it }) {
            permissionNotice = null
            if (!uploader.isBluetoothEnabled()) {
                permissionNotice = "Bluetooth is OFF — turn it ON then scan again."
                try { context.startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) } catch (_: Exception) {}
            } else {
                uploader.startScan()
            }
        } else {
            permissionNotice = "Bluetooth permission is required to find your watch."
        }
    }

    val startQrPairing = {
        val hasCamera = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED
        if (hasCamera) {
            launchQrCamera()
        } else {
            cameraPermLauncher.launch(Manifest.permission.CAMERA)
        }
    }

    val startBleScan = {
        val missing = requiredPermissions.any {
            ContextCompat.checkSelfPermission(context, it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing) {
            permLauncher.launch(requiredPermissions)
        } else if (!uploader.isBluetoothEnabled()) {
            permissionNotice = "Bluetooth is OFF — turn it ON then scan again."
            try { context.startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) } catch (_: Exception) {}
        } else {
            permissionNotice = null
            uploader.startScan()
        }
    }

    val visibleDevices = remember(devices, haylouOnly) {
        if (haylouOnly) devices.filter { it.isHaylouMatch } else devices
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (showDev) "${s.bleTitle} · $state" else s.bleTitle,
            fontSize = spec.titleSp,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onBackground
        )

        // Haylou Fun QR Code Pairing Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Text(
                text = s.qrSectionTitle,
                fontSize = spec.sectionSp,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onBackground
            )
            Button(
                onClick = startQrPairing,
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFF2D7BFF),
                    contentColor = Color.White
                ),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Icon(Icons.Default.QrCodeScanner, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(s.scanQr, fontWeight = FontWeight.SemiBold, maxLines = 1)
            }
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                OutlinedTextField(
                    value = manualQrInput,
                    onValueChange = { manualQrInput = it },
                    placeholder = { Text(s.qrPlaceholder, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                Button(
                    onClick = {
                        val missingBle = requiredPermissions.any {
                            ContextCompat.checkSelfPermission(context, it) != PackageManager.PERMISSION_GRANTED
                        }
                        if (missingBle) {
                            permLauncher.launch(requiredPermissions)
                        } else if (!uploader.isBluetoothEnabled()) {
                            permissionNotice = "Bluetooth is OFF — turn it ON then tap Link."
                            try { context.startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) } catch (_: Exception) {}
                        } else if (manualQrInput.isNotBlank()) {
                            permissionNotice = null
                            uploader.connectFromQr(manualQrInput)
                        }
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color(0xFF16C98D),
                        contentColor = Color(0xFF05070B)
                    ),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text(s.connectMac, fontWeight = FontWeight.SemiBold, maxLines = 1)
                }
            }
            if (lastQrSummary != null) {
                Text(
                    text = lastQrSummary!!,
                    fontSize = spec.captionSp,
                    fontFamily = FontFamily.Monospace,
                    color = Color(0xFF16C98D)
                )
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(
                    imageVector = when {
                        connectedLabel != null -> Icons.Default.BluetoothConnected
                        isScanning -> Icons.Default.BluetoothSearching
                        else -> Icons.Default.Bluetooth
                    },
                    contentDescription = null,
                    tint = if (connectedLabel != null) Color(0xFF16C98D) else Color(0xFF2D7BFF)
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = connectedLabel ?: if (isScanning) s.searching else s.noDeviceConnected,
                        fontSize = spec.bodySp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onBackground,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = if (showDev) {
                            "MTU: ${negotiatedMtu ?: "default (23)"} · Devices: ${devices.size}"
                        } else {
                            if (connectedLabel != null) s.connectedLabel else s.nearbyDevices
                        },
                        fontSize = spec.captionSp,
                        fontFamily = if (showDev) FontFamily.Monospace else FontFamily.Default,
                        color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f)
                    )
                }
                if (isScanning) CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp, color = Color(0xFF2D7BFF))
            }

            if (permissionNotice != null) {
                Text(permissionNotice!!, fontSize = spec.captionSp, color = Color(0xFFFBBF24))
            }

            if (lastErrorMessage != null) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(Color(0x22FF5B4D))
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text(
                        text = lastErrorMessage!!,
                        fontSize = spec.captionSp,
                        color = Color(0xFFFF7A6D),
                        fontWeight = FontWeight.Medium
                    )
                    if (lastErrorCode == 19 || lastErrorCode == 133 || lastErrorCode == 22) {
                        OutlinedButton(
                            onClick = {
                                try { context.startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) } catch (_: Exception) {}
                            },
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                        ) {
                            Text("Bluetooth Settings", fontSize = 11.sp)
                        }
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = { if (isScanning) uploader.stopScan() else startBleScan() },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isScanning) Color(0xFFFF5B4D) else Color(0xFF2D7BFF),
                        contentColor = Color.White
                    ),
                    modifier = Modifier.weight(1f)
                ) { Text(if (isScanning) s.stopScan else s.scanWatch, fontWeight = FontWeight.SemiBold) }
                if (connectedLabel != null) {
                    OutlinedButton(onClick = { uploader.disconnect() }) { Text(s.disconnect) }
                }
            }

            if (connectedLabel != null) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (showDev) {
                        OutlinedButton(
                            onClick = { uploader.discoverServicesNow() },
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(horizontal = 6.dp, vertical = 6.dp)
                        ) { Text("GATT", fontSize = 10.sp, maxLines = 1) }
                        OutlinedButton(
                            onClick = { uploader.enableNotifications() },
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(horizontal = 6.dp, vertical = 6.dp)
                        ) { Text("Notify", fontSize = 10.sp, maxLines = 1) }
                        OutlinedButton(
                            onClick = { uploader.requestMtuSafe() },
                            modifier = Modifier.weight(1f),
                            contentPadding = PaddingValues(horizontal = 6.dp, vertical = 6.dp)
                        ) { Text("MTU", fontSize = 10.sp, maxLines = 1) }
                    }
                    OutlinedButton(
                        onClick = { uploader.requestBond() },
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(horizontal = 6.dp, vertical = 6.dp)
                    ) { Text(s.pairWatch, fontSize = 11.sp, maxLines = 1) }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterTab(if (showDev) "${s.allBle} (${devices.size})" else s.allBle, !haylouOnly) { haylouOnly = false }
                FilterTab(s.haylouOnly, haylouOnly) { haylouOnly = true }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(s.nearbyDevices, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
            if (visibleDevices.isEmpty()) {
                Text(
                    text = if (isScanning) s.searching else s.noDeviceConnected,
                    fontSize = spec.captionSp,
                    color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f)
                )
            } else {
                visibleDevices.forEach { dev ->
                    val badge = if (showDev) {
                        buildString {
                            append(dev.address)
                            append(" · ")
                            append(dev.rssi)
                            append(" dBm")
                            if (dev.isSystemConnected) append(" · ACTIVE")
                            else if (dev.isBonded) append(" · PAIRED")
                        }
                    } else {
                        buildString {
                            append(friendlySignalLabel(dev.rssi, s))
                            if (dev.isSystemConnected) append(" · ${s.statusActive}")
                            else if (dev.isBonded) append(" · ${s.statusPaired}")
                        }
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color(0x1894A3B8))
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = dev.name,
                                fontSize = spec.bodySp,
                                fontWeight = if (dev.isHaylouMatch) FontWeight.Bold else FontWeight.Medium,
                                color = if (dev.isHaylouMatch) Color(0xFF2D7BFF) else MaterialTheme.colorScheme.onBackground,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = badge,
                                fontSize = 11.sp,
                                fontFamily = if (showDev) FontFamily.Monospace else FontFamily.Default,
                                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Spacer(Modifier.width(8.dp))
                        Button(
                            onClick = { uploader.connect(dev) },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (dev.isHaylouMatch) Color(0xFF16C98D) else Color(0xFF2D7BFF),
                                contentColor = if (dev.isHaylouMatch) Color(0xFF05070B) else Color.White
                            ),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                        ) { Text(s.connect, fontSize = 12.sp, fontWeight = FontWeight.SemiBold) }
                    }
                }
            }
        }

        if (discoveredServices.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .liquidGlass(glass, darkMode)
                    .padding(spec.cardPadding),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text(s.discoveredGatt, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = Color(0xFF34D399))
                if (showDev) {
                    discoveredServices.take(24).forEach { line ->
                        Text(
                            text = "${friendlyGattLabel(line, s)} · $line",
                            fontFamily = FontFamily.Monospace,
                            fontSize = 10.sp,
                            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.85f),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                } else {
                    val friendlyUnique = remember(discoveredServices, s) {
                        discoveredServices.map { friendlyGattLabel(it, s) }.distinct()
                    }
                    friendlyUnique.forEach { label ->
                        Text(
                            text = "• $label",
                            fontSize = spec.captionSp,
                            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.85f),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }

        if (!developerMode) {
            OutlinedButton(
                onClick = { showTech = !showTech },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (showTech) s.hideTechnical else s.showTechnical, fontSize = 12.sp)
            }
        }

        if (showDev) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .liquidGlass(glass, darkMode)
                    .padding(spec.cardPadding),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = serviceUuid,
                    onValueChange = {
                        serviceUuid = it
                        uploader.profile = uploader.profile.copy(serviceUuid = it.trim())
                    },
                    label = { Text("Service UUID") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                if (detectedWriteUuid != null || detectedNotifyUuid != null) {
                    Text(
                        text = "W: ${detectedWriteUuid ?: "—"} | N: ${detectedNotifyUuid ?: "—"}",
                        fontSize = 10.sp,
                        fontFamily = FontFamily.Monospace,
                        color = Color(0xFF16C98D),
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                }
                if (connectedLabel != null) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        OutlinedTextField(
                            value = rawHexInput,
                            onValueChange = { rawHexInput = it },
                            label = { Text("Send Raw Hex (test)") },
                            placeholder = { Text("A5 5A 01", fontSize = 11.sp) },
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        Button(
                            onClick = { uploader.sendRawHex(rawHexInput) },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF16C98D), contentColor = Color(0xFF05070B))
                        ) { Text("TX", fontWeight = FontWeight.Bold) }
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = { uploader.runDryRun(BinaryExporter.PAYLOAD_SIZE) },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2D7BFF), contentColor = Color.White)
                    ) { Text(s.dryRun, fontWeight = FontWeight.SemiBold) }
                    OutlinedButton(onClick = { uploader.abort() }) { Text(s.abort) }
                    OutlinedButton(onClick = { uploader.clearLogs() }) { Text(s.clear) }
                }
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .liquidGlass(glass, darkMode)
                    .padding(spec.cardPadding),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text("${s.packetLog} (${logs.size})", fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
                logs.take(35).forEach { entry ->
                    Text(
                        text = "${entry.direction} ${entry.frameType} #${entry.seq}  ${entry.hexPreview}",
                        fontFamily = FontFamily.Monospace,
                        fontSize = 10.5.sp,
                        color = when (entry.direction) {
                            "TX" -> Color(0xFF38BDF8)
                            "RX" -> Color(0xFF34D399)
                            else -> Color(0xFFFBBF24)
                        }
                    )
                }
            }
        }
    }
}

@Composable
private fun SettingsScreen(
    s: StudioStrings,
    language: String,
    darkMode: Boolean,
    glass: Boolean,
    developerMode: Boolean,
    savedFaces: List<SavedFaceEntity>,
    exportHistory: List<ExportRecordEntity>,
    onLanguageChange: (String) -> Unit,
    onDarkModeChange: (Boolean) -> Unit,
    onGlassChange: (Boolean) -> Unit,
    onDeveloperModeChange: (Boolean) -> Unit,
    onOpenSavedFace: (SavedFaceEntity) -> Unit,
    onDeleteSavedFace: (SavedFaceEntity) -> Unit
) {
    val spec = LocalAdaptiveSpec.current
    val dateFmt = remember { SimpleDateFormat("dd MMM · HH:mm", Locale.getDefault()) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = s.settingsTitle,
            fontSize = spec.titleSp,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onBackground
        )
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(s.languageTitle, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
            Text(s.languageHint, fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.68f))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterTab("English", language == "en") { onLanguageChange("en") }
                FilterTab("Français", language == "fr") { onLanguageChange("fr") }
                FilterTab("العربية", language == "ar") { onLanguageChange("ar") }
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(s.darkMode, fontSize = spec.bodySp, color = MaterialTheme.colorScheme.onBackground)
                Switch(checked = darkMode, onCheckedChange = onDarkModeChange)
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(s.liquidGlass, fontSize = spec.bodySp, color = MaterialTheme.colorScheme.onBackground)
                Switch(checked = glass, onCheckedChange = onGlassChange)
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
                    Text(s.devMode, fontSize = spec.bodySp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
                    Text(s.devModeHint, fontSize = 11.sp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f))
                }
                Switch(checked = developerMode, onCheckedChange = onDeveloperModeChange)
            }
        }

        // Actual Saved Custom Faces List
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(s.savedLibraryTitle, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
            if (savedFaces.isEmpty()) {
                Text(s.noSavedFaces, fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.68f))
            } else {
                savedFaces.forEach { saved ->
                    val swatch = try { Color(AndroidColor.parseColor(saved.accentHex)) } catch (_: Exception) { Color(0xFF2D7BFF) }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(Color(0x1894A3B8))
                            .padding(horizontal = 12.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(14.dp)
                                .clip(CircleShape)
                                .background(swatch)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = saved.name,
                                fontSize = spec.bodySp,
                                fontWeight = FontWeight.Medium,
                                color = MaterialTheme.colorScheme.onBackground,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                text = dateFmt.format(Date(saved.updatedAt)),
                                fontSize = 11.sp,
                                color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.6f)
                            )
                        }
                        OutlinedButton(
                            onClick = { onOpenSavedFace(saved) },
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                        ) { Text(s.openFace, fontSize = 11.sp) }
                        IconButton(onClick = { onDeleteSavedFace(saved) }) {
                            Icon(
                                imageVector = Icons.Default.Delete,
                                contentDescription = s.deleteFace,
                                tint = Color(0xFFFF7A6D),
                                modifier = Modifier.size(18.dp)
                            )
                        }
                    }
                }
            }
        }

        // Actual Recent Exports List
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(s.exportHistoryTitle, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
            if (exportHistory.isEmpty()) {
                Text(s.noExports, fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.68f))
            } else {
                exportHistory.take(8).forEach { rec ->
                    val kb = "%.0f KB".format(Locale.US, rec.payloadBytes / 1024f)
                    Text(
                        text = "${rec.faceName} · $kb · ${dateFmt.format(Date(rec.createdAt))}",
                        fontSize = spec.captionSp,
                        color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.8f),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Text(s.versionInfo, fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.onBackground)
            Text("Haylou RS4 Plus · RS4 Studio", fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f))
        }
    }
}
