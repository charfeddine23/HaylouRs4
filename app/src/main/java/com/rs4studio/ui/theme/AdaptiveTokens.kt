package com.rs4studio.ui.theme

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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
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
    val watchPreviewWidth: Dp,
    val titleSp: TextUnit,
    val sectionSp: TextUnit,
    val bodySp: TextUnit,
    val captionSp: TextUnit
)

val LocalAdaptiveSpec = staticCompositionLocalOf {
    AdaptiveSpec(
        isTablet = false,
        isLargeTablet = false,
        gridColumns = 2,
        pagePadding = 16.dp,
        cardPadding = 14.dp,
        gridGap = 10.dp,
        cardRadius = 18.dp,
        watchPreviewWidth = 220.dp,
        titleSp = 22.sp,
        sectionSp = 16.sp,
        bodySp = 14.sp,
        captionSp = 11.sp
    )
}

@Composable
private fun dimenSp(id: Int): TextUnit {
    val density = LocalDensity.current
    val px = with(density) { dimensionResource(id).toPx() }
    return with(density) { px.toSp() }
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
        watchPreviewWidth = dimensionResource(R.dimen.watch_preview_width),
        titleSp = dimenSp(R.dimen.text_title),
        sectionSp = dimenSp(R.dimen.text_section),
        bodySp = dimenSp(R.dimen.text_body),
        captionSp = dimenSp(R.dimen.text_caption)
    )
    CompositionLocalProvider(LocalAdaptiveSpec provides spec, content = content)
}

/** Keeps top/bottom navigation chrome strictly LTR regardless of Arabic/French/English locale. */
@Composable
fun FixedLtrChrome(content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr, content = content)
}

private val AmoledDarkScheme = darkColorScheme(
    primary = Color(0xFF3B8BFF),
    secondary = Color(0xFF1DD898),
    background = Color(0xFF07090F),
    surface = Color(0xFF101520),
    onBackground = Color(0xFFF1F5F9),
    onSurface = Color(0xFFF1F5F9),
    outline = Color(0x22FFFFFF)
)

private val StudioLightScheme = lightColorScheme(
    primary = Color(0xFF2D7BFF),
    secondary = Color(0xFF16C98D),
    background = Color(0xFFF4F6FA),
    surface = Color(0xFFFFFFFF),
    onBackground = Color(0xFF111827),
    onSurface = Color(0xFF111827),
    outline = Color(0x160F172A)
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

@Composable
fun AuroraBackdrop(
    darkMode: Boolean,
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit
) {
    val c1 = if (darkMode) Color(0x262D7BFF) else Color(0x1F2D7BFF)
    val c2 = if (darkMode) Color(0x1B16C98D) else Color(0x1816C98D)
    val c3 = if (darkMode) Color(0x15FF6B4A) else Color(0x12FF6B4A)
    val base = if (darkMode) Color(0xFF07090F) else Color(0xFFF4F6FA)

    Box(
        modifier = modifier
            .background(base)
            .background(
                Brush.radialGradient(
                    colors = listOf(c1, Color.Transparent),
                    center = Offset(220f, 180f),
                    radius = 960f
                )
            )
            .background(
                Brush.radialGradient(
                    colors = listOf(c2, Color.Transparent),
                    center = Offset(1100f, 340f),
                    radius = 880f
                )
            )
            .background(
                Brush.radialGradient(
                    colors = listOf(c3, Color.Transparent),
                    center = Offset(640f, 1800f),
                    radius = 1080f
                )
            ),
        content = content
    )
}

fun Modifier.liquidGlass(enabled: Boolean = true, darkMode: Boolean = true): Modifier = composed {
    val radius = LocalAdaptiveSpec.current.cardRadius
    val shape = RoundedCornerShape(radius)
    if (!enabled) {
        val solid = if (darkMode) Color(0xFF0D1118) else Color.White
        val border = if (darkMode) Color(0x18FFFFFF) else Color(0x1A0F172A)
        this
            .clip(shape)
            .background(solid, shape)
            .border(1.dp, border, shape)
    } else {
        val surface = if (darkMode) Color(0xB30D121C) else Color(0xCCFFFFFF)
        val borderBrush = Brush.linearGradient(
            if (darkMode) listOf(Color(0x45FFFFFF), Color(0x12FFFFFF), Color(0x2E38BDF8))
            else listOf(Color(0xCCFFFFFF), Color(0x220F172A))
        )
        this
            .clip(shape)
            .background(surface, shape)
            .border(width = 0.5.dp, brush = borderBrush, shape = shape)
    }
}
