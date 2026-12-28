package com.rs4studio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.rs4studio.data.WatchFaceCatalog
import com.rs4studio.data.WatchFaceTemplate
import com.rs4studio.ui.theme.LocalAdaptiveSpec
import com.rs4studio.ui.theme.liquidGlass
import java.util.Locale

@Composable
private fun ActivityRing(
    value: Float,
    max: Float,
    color: Color,
    sizeDp: Int = 64
) {
    val pct = (value / max.coerceAtLeast(1f)).coerceIn(0.04f, 1f)
    Canvas(modifier = Modifier.size(sizeDp.dp)) {
        val stroke = 7.dp.toPx()
        val inset = stroke / 2f
        val arcSize = Size(size.width - stroke, size.height - stroke)
        drawArc(
            color = color.copy(alpha = 0.18f),
            startAngle = 0f,
            sweepAngle = 360f,
            useCenter = false,
            topLeft = Offset(inset, inset),
            size = arcSize,
            style = Stroke(width = stroke)
        )
        drawArc(
            color = color,
            startAngle = -90f,
            sweepAngle = 360f * pct,
            useCenter = false,
            topLeft = Offset(inset, inset),
            size = arcSize,
            style = Stroke(width = stroke, cap = StrokeCap.Round)
        )
    }
}

@Composable
fun HomeDashboardScreen(
    s: StudioStrings,
    activeFace: WatchFaceTemplate,
    activeAccent: Color,
    hour24: Int,
    minute: Int,
    second: Int,
    dateLabel: String,
    battery: Int,
    steps: Int,
    heartRate: Int,
    connectedDevice: String?,
    savedCount: Int,
    exportCount: Int,
    darkMode: Boolean,
    glass: Boolean,
    onOpenDials: () -> Unit,
    onOpenEditor: () -> Unit,
    onOpenBle: () -> Unit,
    onOpenPatcher: () -> Unit,
    onPickFeatured: (WatchFaceTemplate) -> Unit
) {
    val spec = LocalAdaptiveSpec.current
    val calories = (steps * 0.042f).toInt()
    val distanceKm = String.format(Locale.US, "%.2f", steps * 0.00078f)
    val featured = WatchFaceCatalog.all.filter {
        it.id in setOf("lg-01", "sr-02", "rm-01", "aa-01", "at-02", "sr-05")
    }
    val hrBars = listOf(0.45f, 0.56f, 0.68f, 0.58f, 0.78f, 0.72f, 0.62f, 0.85f, 0.92f, 0.74f, 0.60f, 0.54f)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(spec.pagePadding),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Haylou Fun Device Hero Card
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = connectedDevice ?: s.noDeviceConnected,
                    fontSize = spec.captionSp,
                    fontWeight = FontWeight.Medium,
                    color = if (connectedDevice != null) Color(0xFF1DD898) else Color(0xFF3B8BFF),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = "Haylou RS4 Plus",
                    fontSize = spec.titleSp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onBackground
                )
                Text(
                    text = activeFace.name,
                    fontSize = spec.captionSp,
                    color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                // Battery Bar
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(7.dp)
                            .clip(RoundedCornerShape(4.dp))
                            .background(Color(0x2694A3B8))
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(battery / 100f)
                                .height(7.dp)
                                .clip(RoundedCornerShape(4.dp))
                                .background(Color(0xFF16C98D))
                        )
                    }
                    Text(
                        text = "$battery%",
                        fontFamily = FontFamily.Monospace,
                        fontSize = spec.captionSp,
                        fontWeight = FontWeight.SemiBold,
                        color = MaterialTheme.colorScheme.onBackground
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(
                        onClick = onOpenBle,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFF2D7BFF),
                            contentColor = Color.White
                        ),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Text(s.scanWatch, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    OutlinedButton(
                        onClick = onOpenPatcher,
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Text(s.navPatcher, fontSize = 11.sp, maxLines = 1)
                    }
                }
            }
            WatchFaceArtwork(
                face = activeFace,
                accent = activeAccent,
                hour24 = hour24,
                minute = minute,
                second = second,
                dateLabel = dateLabel,
                battery = battery,
                steps = steps,
                hr = heartRate,
                compact = true,
                modifier = Modifier
                    .width(96.dp)
                    .clickable { onOpenEditor() }
            )
        }

        // Signature Haylou Fun 3-Ring Daily Activity Card
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(s.dailyActivity, fontSize = spec.sectionSp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
                Text(
                    text = s.navEditor,
                    fontSize = spec.captionSp,
                    fontWeight = FontWeight.SemiBold,
                    color = Color(0xFF2D7BFF),
                    modifier = Modifier.clickable { onOpenEditor() }
                )
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    ActivityRing(steps.toFloat(), 10000f, Color(0xFF2D7BFF))
                    Text("$steps", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, fontSize = spec.bodySp, color = MaterialTheme.colorScheme.onBackground)
                    Text(s.stepsLabel, fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f))
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    ActivityRing(calories.toFloat(), 500f, Color(0xFFFF6B4A))
                    Text("$calories", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, fontSize = spec.bodySp, color = MaterialTheme.colorScheme.onBackground)
                    Text(s.caloriesLabel, fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f))
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    ActivityRing(steps * 0.00078f, 8f, Color(0xFF16C98D))
                    Text("$distanceKm km", fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold, fontSize = spec.bodySp, color = MaterialTheme.colorScheme.onBackground)
                    Text(s.distanceLabel, fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.65f))
                }
            }
        }

        // Health Cards Row: Heart Rate Sparkline + Sleep + SpO2
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .liquidGlass(glass, darkMode)
                    .padding(spec.cardPadding),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text(s.heartRateLabel, fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f))
                Text("$heartRate bpm", fontFamily = FontFamily.Monospace, fontSize = spec.sectionSp, fontWeight = FontWeight.Bold, color = Color(0xFFFF5B4D))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(34.dp),
                    horizontalArrangement = Arrangement.spacedBy(3.dp),
                    verticalAlignment = Alignment.Bottom
                ) {
                    hrBars.forEach { frac ->
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height((34 * frac).dp)
                                .clip(RoundedCornerShape(topStart = 3.dp, topEnd = 3.dp))
                                .background(Color(0xFFFF5B4D).copy(alpha = 0.8f))
                        )
                    }
                }
            }
            Column(
                modifier = Modifier
                    .weight(1f)
                    .liquidGlass(glass, darkMode)
                    .padding(spec.cardPadding),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("${s.sleepLabel} · ${s.spo2Label}", fontSize = spec.captionSp, color = MaterialTheme.colorScheme.onBackground.copy(alpha = 0.7f))
                Text("7h 24m", fontFamily = FontFamily.Monospace, fontSize = spec.sectionSp, fontWeight = FontWeight.Bold, color = Color(0xFF6366F1))
                Text("SpO2  98% · ${s.sampleBadge}", fontFamily = FontFamily.Monospace, fontSize = spec.captionSp, fontWeight = FontWeight.SemiBold, color = Color(0xFF16C98D), maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(8.dp)
                        .clip(RoundedCornerShape(4.dp))
                ) {
                    Box(Modifier.weight(0.24f).height(8.dp).background(Color(0xFF6366F1)))
                    Box(Modifier.weight(0.46f).height(8.dp).background(Color(0xFF2D7BFF)))
                    Box(Modifier.weight(0.18f).height(8.dp).background(Color(0xFF16C98D)))
                    Box(Modifier.weight(0.12f).height(8.dp).background(Color(0xFFFFA928)))
                }
            }
        }

        // Recommended Dials Horizontal Carousel
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .liquidGlass(glass, darkMode)
                .padding(spec.cardPadding),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(s.featuredDials, fontSize = spec.sectionSp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onBackground)
                Text(
                    text = s.viewAllDials,
                    fontSize = spec.captionSp,
                    fontWeight = FontWeight.SemiBold,
                    color = Color(0xFF2D7BFF),
                    modifier = Modifier.clickable { onOpenDials() }
                )
            }
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                featured.forEach { tpl ->
                    Column(
                        modifier = Modifier
                            .width(104.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .clickable { onPickFeatured(tpl) }
                            .padding(4.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        WatchFaceArtwork(
                            face = tpl,
                            accent = tpl.accent,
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
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = tpl.name,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Medium,
                            color = MaterialTheme.colorScheme.onBackground,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }
    }
}
