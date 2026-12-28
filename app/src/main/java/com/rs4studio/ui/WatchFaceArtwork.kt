package com.rs4studio.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.rs4studio.data.FaceCategory
import com.rs4studio.data.WatchFaceTemplate
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun WatchFaceArtwork(
    face: WatchFaceTemplate,
    accent: Color,
    hour24: Int,
    minute: Int,
    second: Int,
    dateLabel: String,
    battery: Int,
    steps: Int,
    hr: Int,
    is24Hour: Boolean = true,
    aodMode: Boolean = false,
    fontWeight: FontWeight = FontWeight.Bold,
    compact: Boolean = false,
    modifier: Modifier = Modifier
) {
    val displayHour = if (is24Hour) hour24 else {
        val h = hour24 % 12
        if (h == 0) 12 else h
    }
    val hh = displayHour.toString().padStart(2, '0')
    val mm = minute.toString().padStart(2, '0')
    val ss = second.toString().padStart(2, '0')
    val batPct = (battery / 100f).coerceIn(0f, 1f)
    val stepPct = (steps / 10000f).coerceIn(0f, 1f)
    val hrPct = ((hr - 45f) / 145f).coerceIn(0.1f, 1f)
    val secColor = face.secondary

    val isAnalog = (face.category == FaceCategory.LIQUID_GLASS && (face.variant == 5 || face.variant == 6)) ||
        (face.category == FaceCategory.AMOLED_TELEMETRY && face.variant == 0) ||
        (face.category == FaceCategory.ARTISTIC_ABSTRACT && face.variant == 5)

    val bgBrush = if (aodMode) {
        Brush.verticalGradient(listOf(Color.Black, Color.Black))
    } else {
        when (face.category) {
            FaceCategory.LIQUID_GLASS -> Brush.linearGradient(
                listOf(accent.copy(alpha = 0.24f), Color(0xFF04060A), secColor.copy(alpha = 0.2f))
            )
            FaceCategory.ARTISTIC_ABSTRACT -> when (face.variant % 4) {
                0 -> Brush.linearGradient(listOf(accent.copy(alpha = 0.45f), Color(0xFF060913), secColor.copy(alpha = 0.4f)))
                1 -> Brush.radialGradient(listOf(accent.copy(alpha = 0.5f), secColor.copy(alpha = 0.22f), Color.Black))
                2 -> Brush.verticalGradient(listOf(Color(0xFF140B07), secColor.copy(alpha = 0.45f), Color(0xFF080504)))
                else -> Brush.linearGradient(listOf(secColor.copy(alpha = 0.45f), Color(0xFF090D18), accent.copy(alpha = 0.35f)))
            }
            FaceCategory.RETRO_MATRIX -> if (face.variant == 3) {
                Brush.verticalGradient(listOf(Color(0xFF021308), Color.Black))
            } else if (face.variant == 1) {
                Brush.verticalGradient(listOf(Color(0xFF1B1508), Color(0xFF0B0904)))
            } else {
                Brush.verticalGradient(listOf(Color(0xFF06080D), Color.Black))
            }
            else -> Brush.verticalGradient(listOf(Color.Black, Color.Black))
        }
    }

    val radius = if (compact) 18.dp else 28.dp
    val bigSize = if (compact) 23.sp else 46.sp
    val stackSize = if (compact) 26.sp else 54.sp
    val metaSize = if (compact) 8.sp else 12.sp

    Box(
        modifier = modifier
            .aspectRatio(368f / 448f)
            .clip(RoundedCornerShape(radius))
            .background(bgBrush)
            .border(1.dp, Color.White.copy(alpha = if (aodMode) 0.1f else 0.18f), RoundedCornerShape(radius))
    ) {
        // Procedural category-specific vector artwork
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val cx = w / 2f
            val cy = h / 2f

            when (face.category) {
                FaceCategory.LIQUID_GLASS -> {
                    if (!aodMode) {
                        if (face.variant % 3 == 0) {
                            drawRoundRect(
                                color = Color.White.copy(alpha = 0.10f),
                                topLeft = Offset(w * 0.08f, h * 0.25f),
                                size = Size(w * 0.84f, h * 0.42f),
                                cornerRadius = CornerRadius(w * 0.09f)
                            )
                            drawRoundRect(
                                color = Color.White.copy(alpha = 0.28f),
                                topLeft = Offset(w * 0.08f, h * 0.25f),
                                size = Size(w * 0.84f, h * 0.42f),
                                cornerRadius = CornerRadius(w * 0.09f),
                                style = Stroke(width = 1.dp.toPx())
                            )
                        } else if (face.variant % 3 == 1) {
                            drawRoundRect(
                                color = Color.White.copy(alpha = 0.09f),
                                topLeft = Offset(w * 0.14f, h * 0.12f),
                                size = Size(w * 0.72f, h * 0.76f),
                                cornerRadius = CornerRadius(w * 0.18f)
                            )
                        } else {
                            drawArc(
                                color = accent.copy(alpha = 0.2f),
                                startAngle = 135f,
                                sweepAngle = 270f,
                                useCenter = false,
                                topLeft = Offset(w * 0.1f, h * 0.16f),
                                size = Size(w * 0.8f, w * 0.8f),
                                style = Stroke(width = w * 0.025f, cap = StrokeCap.Round)
                            )
                            drawArc(
                                color = accent,
                                startAngle = 135f,
                                sweepAngle = 270f * batPct,
                                useCenter = false,
                                topLeft = Offset(w * 0.1f, h * 0.16f),
                                size = Size(w * 0.8f, w * 0.8f),
                                style = Stroke(width = w * 0.025f, cap = StrokeCap.Round)
                            )
                        }
                    }
                }

                FaceCategory.AMOLED_TELEMETRY -> {
                    if (face.variant == 2) {
                        // Dual side rails
                        drawRoundRect(Color.White.copy(0.12f), Offset(w * 0.07f, h * 0.12f), Size(w * 0.04f, h * 0.76f), CornerRadius(8f))
                        drawRoundRect(accent, Offset(w * 0.07f, h * (0.12f + 0.76f * (1 - batPct))), Size(w * 0.04f, h * 0.76f * batPct), CornerRadius(8f))
                        drawRoundRect(Color.White.copy(0.12f), Offset(w * 0.89f, h * 0.12f), Size(w * 0.04f, h * 0.76f), CornerRadius(8f))
                        drawRoundRect(secColor, Offset(w * 0.89f, h * (0.12f + 0.76f * (1 - stepPct))), Size(w * 0.04f, h * 0.76f * stepPct), CornerRadius(8f))
                    } else if (face.variant == 3) {
                        drawLine(Color.White.copy(0.15f), Offset(cx, h * 0.08f), Offset(cx, h * 0.92f), 1.dp.toPx())
                        drawLine(Color.White.copy(0.15f), Offset(w * 0.08f, cy), Offset(w * 0.92f, cy), 1.dp.toPx())
                    } else if (face.variant == 5 || face.variant == 8) {
                        // ECG pulse line
                        val path = Path().apply {
                            moveTo(w * 0.08f, cy + h * 0.06f)
                            lineTo(w * 0.32f, cy + h * 0.06f)
                            lineTo(w * 0.39f, cy - h * 0.02f)
                            lineTo(w * 0.45f, cy + h * 0.13f)
                            lineTo(w * 0.52f, cy - h * 0.04f)
                            lineTo(w * 0.58f, cy + h * 0.06f)
                            lineTo(w * 0.92f, cy + h * 0.06f)
                        }
                        drawPath(path, accent, style = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round))
                    } else {
                        // Horizontal progress bar
                        drawRoundRect(Color.White.copy(0.12f), Offset(w * 0.12f, h * 0.70f), Size(w * 0.76f, h * 0.028f), CornerRadius(6f))
                        drawRoundRect(accent, Offset(w * 0.12f, h * 0.70f), Size(w * 0.76f * stepPct, h * 0.028f), CornerRadius(6f))
                    }
                }

                FaceCategory.SPORT_RINGS -> {
                    val d1 = w * 0.80f
                    drawArc(Color.White.copy(0.12f), -90f, 360f, false, Offset((w - d1) / 2f, h * 0.12f), Size(d1, d1), style = Stroke(w * 0.055f))
                    drawArc(accent, -90f, 360f * stepPct, false, Offset((w - d1) / 2f, h * 0.12f), Size(d1, d1), style = Stroke(w * 0.055f, cap = StrokeCap.Round))
                    val d2 = w * 0.64f
                    drawArc(Color.White.copy(0.10f), -90f, 360f, false, Offset((w - d2) / 2f, h * 0.12f + (d1 - d2) / 2f), Size(d2, d2), style = Stroke(w * 0.045f))
                    drawArc(secColor, -90f, 360f * batPct, false, Offset((w - d2) / 2f, h * 0.12f + (d1 - d2) / 2f), Size(d2, d2), style = Stroke(w * 0.045f, cap = StrokeCap.Round))
                    if (face.variant % 2 == 1) {
                        val d3 = w * 0.49f
                        drawArc(Color(0xFFFB7185), -90f, 360f * hrPct, false, Offset((w - d3) / 2f, h * 0.12f + (d1 - d3) / 2f), Size(d3, d3), style = Stroke(w * 0.036f, cap = StrokeCap.Round))
                    }
                }

                FaceCategory.RETRO_MATRIX -> {
                    if (face.variant == 0) {
                        // Four Nixie tubes
                        val tw = w * 0.34f
                        val th = h * 0.30f
                        for (r in 0..1) for (c in 0..1) {
                            val tx = w * (0.12f + c * 0.42f)
                            val ty = h * (0.12f + r * 0.36f)
                            drawRoundRect(Color(0xFF1A0D06), Offset(tx, ty), Size(tw, th), CornerRadius(w * 0.11f))
                            drawRoundRect(accent.copy(alpha = 0.5f), Offset(tx, ty), Size(tw, th), CornerRadius(w * 0.11f), style = Stroke(1.2.dp.toPx()))
                        }
                    } else if (face.variant == 3 && !aodMode) {
                        var y = 0f
                        while (y < h) {
                            drawLine(Color.Black.copy(alpha = 0.35f), Offset(0f, y), Offset(w, y), 1.5.dp.toPx())
                            y += h * 0.025f
                        }
                    } else if (face.variant == 7) {
                        // Flip clock split cards
                        drawRoundRect(Color(0xFF1A202C), Offset(w * 0.14f, h * 0.12f), Size(w * 0.72f, h * 0.30f), CornerRadius(w * 0.06f))
                        drawRoundRect(Color(0xFF1A202C), Offset(w * 0.14f, h * 0.46f), Size(w * 0.72f, h * 0.30f), CornerRadius(w * 0.06f))
                        drawLine(Color.Black, Offset(w * 0.14f, h * 0.27f), Offset(w * 0.86f, h * 0.27f), 2.dp.toPx())
                        drawLine(Color.Black, Offset(w * 0.14f, h * 0.61f), Offset(w * 0.86f, h * 0.61f), 2.dp.toPx())
                    } else {
                        drawRoundRect(
                            accent.copy(alpha = 0.3f),
                            Offset(w * 0.07f, h * 0.08f),
                            Size(w * 0.86f, h * 0.84f),
                            CornerRadius(w * 0.08f),
                            style = Stroke(1.dp.toPx())
                        )
                    }
                }

                FaceCategory.ARTISTIC_ABSTRACT -> {
                    if (!aodMode) {
                        if (face.variant == 1) {
                            // Solar eclipse orb
                            drawCircle(Color.Black, w * 0.27f, Offset(cx, cy - h * 0.04f))
                            drawCircle(accent.copy(alpha = 0.75f), w * 0.27f, Offset(cx, cy - h * 0.04f), style = Stroke(2.dp.toPx()))
                        } else if (face.variant == 2 || face.variant == 7) {
                            // Mountain / Dune contour
                            val ridge = Path().apply {
                                moveTo(0f, h)
                                lineTo(0f, h * 0.70f)
                                lineTo(w * 0.24f, h * 0.56f)
                                lineTo(w * 0.48f, h * 0.66f)
                                lineTo(w * 0.72f, h * 0.52f)
                                lineTo(w, h * 0.64f)
                                lineTo(w, h)
                                close()
                            }
                            drawPath(ridge, Color.Black.copy(alpha = 0.55f))
                            drawPath(ridge, accent.copy(alpha = 0.5f), style = Stroke(1.5.dp.toPx()))
                        } else if (face.variant == 4 || face.variant == 9) {
                            // Concentric orbital rings
                            drawCircle(accent.copy(alpha = 0.42f), w * 0.38f, Offset(cx, cy), style = Stroke(1.5.dp.toPx()))
                            drawCircle(secColor.copy(alpha = 0.35f), w * 0.26f, Offset(cx, cy), style = Stroke(1.5.dp.toPx()))
                        }
                    }
                }
            }

            // Analog dial ticks & hands for hybrid/analog templates
            if (isAnalog) {
                val r = w * 0.37f
                val dialCy = cy - h * 0.03f
                for (i in 0 until 12) {
                    val a = (i / 12.0) * 2.0 * PI - PI / 2.0
                    val inner = if (i % 3 == 0) r * 0.80f else r * 0.88f
                    drawLine(
                        color = if (i % 3 == 0) Color.White else Color.White.copy(0.45f),
                        start = Offset(cx + (cos(a) * inner).toFloat(), dialCy + (sin(a) * inner).toFloat()),
                        end = Offset(cx + (cos(a) * r).toFloat(), dialCy + (sin(a) * r).toFloat()),
                        strokeWidth = if (i % 3 == 0) 2.5.dp.toPx() else 1.2.dp.toPx()
                    )
                }
                val hA = (((hour24 % 12) + minute / 60.0) / 12.0) * 2.0 * PI - PI / 2.0
                val mA = ((minute + second / 60.0) / 60.0) * 2.0 * PI - PI / 2.0
                val sA = (second / 60.0) * 2.0 * PI - PI / 2.0
                drawLine(Color.White, Offset(cx, dialCy), Offset(cx + (cos(hA) * r * 0.52f).toFloat(), dialCy + (sin(hA) * r * 0.52f).toFloat()), 4.dp.toPx(), StrokeCap.Round)
                drawLine(Color.White, Offset(cx, dialCy), Offset(cx + (cos(mA) * r * 0.78f).toFloat(), dialCy + (sin(mA) * r * 0.78f).toFloat()), 2.6.dp.toPx(), StrokeCap.Round)
                if (!aodMode) {
                    drawLine(accent, Offset(cx, dialCy), Offset(cx + (cos(sA) * r * 0.86f).toFloat(), dialCy + (sin(sA) * r * 0.86f).toFloat()), 1.4.dp.toPx(), StrokeCap.Round)
                }
                drawCircle(accent, 4.dp.toPx(), Offset(cx, dialCy))
            }
        }

        // Foreground Typography & Live Complications
        if (isAnalog) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(if (compact) 10.dp else 20.dp),
                verticalArrangement = Arrangement.SpaceBetween,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(dateLabel, color = accent, fontSize = metaSize, fontFamily = FontFamily.Monospace)
                Text("$battery% · $hr bpm", color = Color(0xFFE2E8F0), fontSize = metaSize, fontFamily = FontFamily.Monospace)
            }
        } else if (face.category == FaceCategory.RETRO_MATRIX && face.variant == 0) {
            // 2x2 Nixie Tube Digits
            Column(
                modifier = Modifier.fillMaxSize(),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(if (compact) 22.dp else 44.dp)) {
                    Text(hh[0].toString(), color = accent, fontSize = stackSize, fontFamily = FontFamily.Monospace)
                    Text(hh[1].toString(), color = accent, fontSize = stackSize, fontFamily = FontFamily.Monospace)
                }
                Spacer(Modifier.height(if (compact) 6.dp else 14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(if (compact) 22.dp else 44.dp)) {
                    Text(mm[0].toString(), color = accent, fontSize = stackSize, fontFamily = FontFamily.Monospace)
                    Text(mm[1].toString(), color = accent, fontSize = stackSize, fontFamily = FontFamily.Monospace)
                }
                Spacer(Modifier.height(if (compact) 6.dp else 14.dp))
                Text("$dateLabel · $battery%", color = accent.copy(0.8f), fontSize = metaSize, fontFamily = FontFamily.Monospace)
            }
        } else if (face.variant % 2 == 1) {
            // Stacked Vertical Clock Style
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(if (compact) 8.dp else 18.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(dateLabel, color = accent, fontSize = metaSize, fontFamily = FontFamily.Monospace)
                Text(hh, color = Color(0xFFF8FAFC), fontSize = stackSize, fontWeight = fontWeight, lineHeight = stackSize)
                Text(mm, color = if (face.category == FaceCategory.LIQUID_GLASS) Color(0xFFE2E8F0) else accent, fontSize = stackSize, fontWeight = fontWeight, lineHeight = stackSize)
                Spacer(Modifier.height(if (compact) 4.dp else 10.dp))
                Text(
                    text = if (compact) "$battery% · $hr" else "$battery% · $steps stp · $hr bpm",
                    color = Color(0xFF94A3B8),
                    fontSize = metaSize,
                    fontFamily = FontFamily.Monospace
                )
            }
        } else {
            // Horizontal Hero Clock Style
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(if (compact) 8.dp else 18.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(dateLabel, color = Color(0xFFCBD5E1), fontSize = metaSize, fontFamily = FontFamily.Monospace)
                Spacer(Modifier.height(if (compact) 2.dp else 6.dp))
                Text(
                    text = "$hh:$mm",
                    color = if (face.category == FaceCategory.RETRO_MATRIX) accent else Color(0xFFF8FAFC),
                    fontSize = bigSize,
                    fontWeight = fontWeight,
                    fontFamily = if (face.category == FaceCategory.RETRO_MATRIX || face.category == FaceCategory.AMOLED_TELEMETRY) {
                        FontFamily.Monospace
                    } else {
                        FontFamily.SansSerif
                    }
                )
                if (!compact) {
                    Text(":$ss", color = accent, fontSize = 14.sp, fontFamily = FontFamily.Monospace)
                }
                Spacer(Modifier.height(if (compact) 4.dp else 12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceEvenly
                ) {
                    Text("$battery%", color = Color(0xFFE2E8F0), fontSize = metaSize, fontFamily = FontFamily.Monospace)
                    Text("$hr bpm", color = accent, fontSize = metaSize, fontFamily = FontFamily.Monospace)
                }
            }
        }
    }
}
