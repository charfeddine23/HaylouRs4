package com.rs4studio

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bluetooth
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.Memory
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.rs4studio.binary.BinaryExporter
import com.rs4studio.ble.BleUploader
import com.rs4studio.data.FaceCategory
import com.rs4studio.data.WatchFaceCatalog
import com.rs4studio.data.WatchFaceTemplate
import com.rs4studio.ui.theme.AuroraBackdrop
import com.rs4studio.ui.theme.FixedLtrChrome
import com.rs4studio.ui.theme.LocalAdaptiveSpec
import com.rs4studio.ui.theme.Rs4StudioTheme
import com.rs4studio.ui.theme.liquidGlass

enum class StudioTab(val label: String) {
    GALLERY("Gallery"),
    EDITOR("Editor"),
    PATCHER("Patcher"),
    BLE("BLE"),
    SETTINGS("Settings")
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            Rs4StudioApp()
        }
    }
}

@Composable
private fun Rs4StudioApp() {
    var darkMode by remember { mutableStateOf(true) }
    var liquidGlassEnabled by remember { mutableStateOf(true) }
    var appLanguage by remember { mutableStateOf("en") } // en / fr / ar
    var activeTab by remember { mutableStateOf(StudioTab.GALLERY) }
    var selectedFace by remember { mutableStateOf(WatchFaceCatalog.all.first()) }
    var accentColor by remember { mutableStateOf(selectedFace.accent) }
    var batteryPct by remember { mutableFloatStateOf(84f) }
    var stepsCount by remember { mutableFloatStateOf(7842f) }
    var heartRate by remember { mutableFloatStateOf(68f) }
    var fontWeightStep by remember { mutableIntStateOf(600) }
    val uploader = remember { BleUploader(WatchFaceCatalog.defaultProfile) }
    val contentDir = if (appLanguage == "ar") LayoutDirection.Rtl else LayoutDirection.Ltr

    Rs4StudioTheme(darkMode = darkMode) {
        val spec = LocalAdaptiveSpec.current
        AuroraBackdrop(darkMode = darkMode, modifier = Modifier.fillMaxSize()) {
            Scaffold(
                containerColor = Color.Transparent,
                topBar = {
                    // Fixed LTR Top Navigation Bar regardless of language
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
                                    tint = if (activeTab == StudioTab.SETTINGS) Color(0xFF38BDF8)
                                    else MaterialTheme.colorScheme.onBackground
                                )
                            }
                        }
                    }
                },
                bottomBar = {
                    // Fixed LTR Bottom Navigation Bar regardless of language
                    FixedLtrChrome {
                        NavigationBar(
                            containerColor = if (darkMode) Color(0xCC0A0E16) else Color(0xDDFFFFFF)
                        ) {
                            val items = listOf(
                                StudioTab.GALLERY to Icons.Default.GridView,
                                StudioTab.EDITOR to Icons.Default.Tune,
                                StudioTab.PATCHER to Icons.Default.Memory,
                                StudioTab.BLE to Icons.Default.Bluetooth
                            )
                            items.forEach { (tab, icon) ->
                                NavigationBarItem(
                                    selected = activeTab == tab,
                                    onClick = { activeTab = tab },
                                    icon = { Icon(icon, contentDescription = tab.label) },
                                    label = { Text(tab.label, maxLines = 1) }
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
                            StudioTab.GALLERY -> GalleryScreen(
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                language = appLanguage,
                                onSelect = {
                                    selectedFace = it
                                    accentColor = it.accent
                                    activeTab = StudioTab.EDITOR
                                }
                            )
                            StudioTab.EDITOR -> EditorScreen(
                                face = selectedFace,
                                accent = accentColor,
                                battery = batteryPct.toInt(),
                                steps = stepsCount.toInt(),
                                heartRate = heartRate.toInt(),
                                fontWeightStep = fontWeightStep,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                onAccentChange = { accentColor = it },
                                onBatteryChange = { batteryPct = it },
                                onStepsChange = { stepsCount = it },
                                onHrChange = { heartRate = it },
                                onWeightChange = { fontWeightStep = it },
                                onExport = { activeTab = StudioTab.PATCHER }
                            )
                            StudioTab.PATCHER -> PatcherScreen(
                                face = selectedFace,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled
                            )
                            StudioTab.BLE -> BleConsoleScreen(
                                uploader = uploader,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled
                            )
                            StudioTab.SETTINGS -> SettingsScreen(
                                language = appLanguage,
                                darkMode = darkMode,
                                glass = liquidGlassEnabled,
                                onLanguageChange = { appLanguage = it },
                                onDarkModeChange = { darkMode = it },
                                onGlassChange = { liquidGlassEnabled = it }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun WatchFacePreview(
    face: WatchFaceTemplate,
    accent: Color,
    battery: Int,
    steps: Int,
    hr: Int,
    modifier: Modifier = Modifier
) {
    val bgBrush = when (face.category) {
        FaceCategory.ARTISTIC_ABSTRACT -> Brush.linearGradient(listOf(face.accent.copy(alpha = 0.42f), Color.Black, face.secondary.copy(alpha = 0.36f)))
        FaceCategory.LIQUID_GLASS -> Brush.verticalGradient(listOf(face.accent.copy(alpha = 0.25f), Color(0xFF020408)))
        else -> Brush.verticalGradient(listOf(Color.Black, Color.Black))
    }

    Box(
        modifier = modifier
            .aspectRatio(368f / 448f)
            .clip(RoundedCornerShape(24.dp))
            .background(bgBrush)
            .border(1.dp, Color.White.copy(alpha = 0.16f), RoundedCornerShape(24.dp)),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            if (face.category == FaceCategory.SPORT_RINGS || face.variant % 3 == 2) {
                drawArc(
                    color = accent.copy(alpha = 0.22f),
                    startAngle = 135f,
                    sweepAngle = 270f,
                    useCenter = false,
                    topLeft = Offset(w * 0.12f, h * 0.16f),
                    size = Size(w * 0.76f, w * 0.76f),
                    style = Stroke(width = w * 0.045f, cap = StrokeCap.Round)
                )
                drawArc(
                    color = accent,
                    startAngle = 135f,
                    sweepAngle = 270f * (battery / 100f),
                    useCenter = false,
                    topLeft = Offset(w * 0.12f, h * 0.16f),
                    size = Size(w * 0.76f, w * 0.76f),
                    style = Stroke(width = w * 0.045f, cap = StrokeCap.Round)
                )
            }
        }
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text("MON · 28", color = accent, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
            Spacer(Modifier.height(4.dp))
            Text("10:09", color = Color(0xFFF8FAFC), fontSize = 26.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            Text("$battery% · $hr bpm", color = Color(0xFF94A3B8), fontSize = 9.sp, fontFamily = FontFamily.Monospace)
            if (steps > 0) {
                Text("$steps stp", color = Color(0xFF64748B), fontSize = 9.sp, fontFamily = FontFamily.Monospace)
            }
        }
    }
}

@Composable
private fun GalleryScreen(
    darkMode: Boolean,
    glass: Boolean,
    language: String,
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
            text = "Haylou RS4 Plus · 368×448 · ${filtered.size} faces",
            color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f),
            fontSize = spec.captionSp
        )
        Spacer(Modifier.height(10.dp))
        Row(
            modifier = Modifier.horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            FilterTab("All 50", category == null, { category = null })
            FaceCategory.entries.forEach { cat ->
                val lbl = when (language) {
                    "fr" -> cat.labelFr
                    "ar" -> cat.labelAr
                    else -> cat.labelEn
                }
                FilterTab(lbl, category == cat, { category = cat })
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
                Column(
                    modifier = Modifier
                        .liquidGlass(glass, darkMode)
                        .clickable { onSelect(face) }
                        .padding(10.dp)
                ) {
                    WatchFacePreview(
                        face = face,
                        accent = face.accent,
                        battery = 84,
                        steps = 7842,
                        hr = 68,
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
                        text = "${face.index.toString().padStart(2, '0')} · ${face.category.labelEn}",
                        color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.55f),
                        fontSize = spec.captionSp,
                        maxLines = 1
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
            .background(if (selected) Color(0xFF38BDF8) else Color(0x2294A3B8))
            .clickable(onClick = onClick)
            .padding(horizontal = 14.dp, vertical = 9.dp)
    ) {
        Text(
            text = label,
            color = if (selected) Color(0xFF05070B) else MaterialTheme.colorScheme.onBackground,
            fontSize = 12.sp,
            fontWeight = FontWeight.Medium
        )
    }
}

@Composable
private fun EditorScreen(
    face: WatchFaceTemplate,
    accent: Color,
    battery: Int,
    steps: Int,
    heartRate: Int,
    fontWeightStep: Int,
    darkMode: Boolean,
    glass: Boolean,
    onAccentChange: (Color) -> Unit,
    onBatteryChange: (Float) -> Unit,
    onStepsChange: (Float) -> Unit,
    onHrChange: (Float) -> Unit,
    onWeightChange: (Int) -> Unit,
    onExport: () -> Unit
) {
    val spec = LocalAdaptiveSpec.current
    val swatches = listOf(
        Color(0xFF38BDF8), Color(0xFF34D399), Color(0xFFF59E0B),
        Color(0xFFFB7185), Color(0xFFA78BFA), Color(0xFFE2E8F0)
    )
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(face.name, fontSize = spec.titleSp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
        Text("${face.category.labelEn} · 368×448 AMOLED · Weight $fontWeightStep", fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f))
        Spacer(Modifier.height(16.dp))
        WatchFacePreview(
            face = face,
            accent = accent,
            battery = battery,
            steps = steps,
            hr = heartRate,
            modifier = Modifier.width(spec.watchPreviewWidth)
        )
        Spacer(Modifier.height(16.dp))
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding)
        ) {
            Text("Accent Color", fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f))
            Spacer(Modifier.height(8.dp))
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
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(400, 500, 600, 700).forEach { w ->
                    FilterTab("$w", fontWeightStep == w, { onWeightChange(w) })
                }
            }
            Spacer(Modifier.height(12.dp))
            Text("Battery: $battery%", fontSize = spec.captionSp)
            Slider(value = battery.toFloat(), onValueChange = onBatteryChange, valueRange = 5f..100f)
            Text("Steps: $steps", fontSize = spec.captionSp)
            Slider(value = steps.toFloat(), onValueChange = onStepsChange, valueRange = 0f..20000f)
            Text("Heart Rate: $heartRate bpm", fontSize = spec.captionSp)
            Slider(value = heartRate.toFloat(), onValueChange = onHrChange, valueRange = 45f..190f)
            Spacer(Modifier.height(8.dp))
            Button(
                onClick = onExport,
                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF38BDF8), contentColor = Color(0xFF05070B)),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Inspect & Export RGB565", fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun PatcherScreen(face: WatchFaceTemplate, darkMode: Boolean, glass: Boolean) {
    val spec = LocalAdaptiveSpec.current
    val sample = remember { BinaryExporter.buildSampleContainer() }
    val sha = remember { BinaryExporter.sha256Hex(sample) }
    val hexRows = remember { BinaryExporter.hexDumpRows(sample, 0, 14) }
    var endian by remember { mutableStateOf("LE") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Binary Exporter & Hex Inspector", fontSize = spec.titleSp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding)
        ) {
            Text("Active face: ${face.name} · RGB565 ${BinaryExporter.PAYLOAD_SIZE} bytes", fontSize = spec.bodySp)
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterTab("Little-Endian", endian == "LE", { endian = "LE" })
                FilterTab("Big-Endian", endian == "BE", { endian = "BE" })
            }
            Spacer(Modifier.height(10.dp))
            Text("SHA-256: ${sha.take(28)}…", fontFamily = FontFamily.Monospace, fontSize = spec.captionSp, color = Color(0xFF38BDF8))
        }
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding)
        ) {
            Text("Sample LS11 Header Hex Preview", fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(8.dp))
            hexRows.forEach { row ->
                Text(row, fontFamily = FontFamily.Monospace, fontSize = 10.sp, color = Color(0xFFCBD5E1), maxLines = 1)
            }
        }
    }
}

@Composable
private fun BleConsoleScreen(uploader: BleUploader, darkMode: Boolean, glass: Boolean) {
    val spec = LocalAdaptiveSpec.current
    val state by uploader.state.collectAsState()
    val logs by uploader.logs.collectAsState()
    var serviceUuid by remember { mutableStateOf(uploader.profile.serviceUuid) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(spec.pagePadding),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("BLE Uploader · $state", fontSize = spec.titleSp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding)
        ) {
            OutlinedTextField(
                value = serviceUuid,
                onValueChange = { serviceUuid = it },
                label = { Text("Service UUID (HCI Placeholder)") },
                modifier = Modifier.fillMaxWidth()
            )
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(
                    onClick = { uploader.runDryRun(BinaryExporter.PAYLOAD_SIZE) },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF38BDF8), contentColor = Color(0xFF05070B))
                ) {
                    Text("Run Dry-Run", fontWeight = FontWeight.SemiBold)
                }
                Button(onClick = { uploader.abort() }) { Text("Abort") }
                Button(onClick = { uploader.clearLogs() }) { Text("Clear") }
            }
        }
        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding)
        ) {
            items(logs) { entry ->
                Text(
                    text = "${entry.direction} ${entry.frameType} #${entry.seq}  ${entry.hexPreview}",
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp,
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

@Composable
private fun SettingsScreen(
    language: String,
    darkMode: Boolean,
    glass: Boolean,
    onLanguageChange: (String) -> Unit,
    onDarkModeChange: (Boolean) -> Unit,
    onGlassChange: (Boolean) -> Unit
) {
    val spec = LocalAdaptiveSpec.current
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Settings", fontSize = spec.titleSp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text("Language (Navigation stays LTR)", fontSize = spec.sectionSp, fontWeight = FontWeight.SemiBold)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterTab("English", language == "en", { onLanguageChange("en") })
                FilterTab("Français", language == "fr", { onLanguageChange("fr") })
                FilterTab("العربية", language == "ar", { onLanguageChange("ar") })
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text("AMOLED Dark Mode", fontSize = spec.bodySp)
                Switch(checked = darkMode, onCheckedChange = onDarkModeChange)
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text("Dark Liquid Glass", fontSize = spec.bodySp)
                Switch(checked = glass, onCheckedChange = onGlassChange)
            }
        }
    }
}
