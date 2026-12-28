package com.rs4studio.data

import androidx.compose.ui.graphics.Color

enum class FaceCategory(val key: String, val labelEn: String, val labelFr: String, val labelAr: String) {
    LIQUID_GLASS("liquid_glass", "Liquid Glass", "Liquid Glass", "زجاج سائل"),
    AMOLED_TELEMETRY("amoled_telemetry", "AMOLED", "Télémétrie", "قياسات"),
    SPORT_RINGS("sport_rings", "Sport", "Sport", "رياضة"),
    RETRO_MATRIX("retro_matrix", "Retro", "Rétro", "ريترو"),
    ARTISTIC_ABSTRACT("artistic_abstract", "Artistic", "Artistique", "فني")
}

data class WatchFaceTemplate(
    val id: String,
    val index: Int,
    val name: String,
    val category: FaceCategory,
    val variant: Int,
    val accent: Color,
    val secondary: Color
)

object WatchFaceCatalog {
    val all: List<WatchFaceTemplate> = listOf(
        // 1. Liquid Glass & Minimal (10)
        WatchFaceTemplate("lg-01", 1, "Frosted Horizon", FaceCategory.LIQUID_GLASS, 0, Color(0xFF38BDF8), Color(0xFF94A3B8)),
        WatchFaceTemplate("lg-02", 2, "Obsidian Capsule", FaceCategory.LIQUID_GLASS, 1, Color(0xFFE2E8F0), Color(0xFF64748B)),
        WatchFaceTemplate("lg-03", 3, "Whisper Arc", FaceCategory.LIQUID_GLASS, 2, Color(0xFF22D3EE), Color(0xFF475569)),
        WatchFaceTemplate("lg-04", 4, "Mist Numerals", FaceCategory.LIQUID_GLASS, 3, Color(0xFFA78BFA), Color(0xFFCBD5E1)),
        WatchFaceTemplate("lg-05", 5, "Glacier Stack", FaceCategory.LIQUID_GLASS, 4, Color(0xFF60A5FA), Color(0xFF1E293B)),
        WatchFaceTemplate("lg-06", 6, "Prism Bevel", FaceCategory.LIQUID_GLASS, 5, Color(0xFF34D399), Color(0xFF38BDF8)),
        WatchFaceTemplate("lg-07", 7, "Halo Dial", FaceCategory.LIQUID_GLASS, 6, Color(0xFFF8FAFC), Color(0xFF38BDF8)),
        WatchFaceTemplate("lg-08", 8, "Quiet Serif", FaceCategory.LIQUID_GLASS, 7, Color(0xFFFDE68A), Color(0xFF94A3B8)),
        WatchFaceTemplate("lg-09", 9, "Dew Split", FaceCategory.LIQUID_GLASS, 8, Color(0xFF67E8F9), Color(0xFF334155)),
        WatchFaceTemplate("lg-10", 10, "Satin Frame", FaceCategory.LIQUID_GLASS, 9, Color(0xFFCBD5E1), Color(0xFF38BDF8)),
        // 2. AMOLED Pure Black Telemetry (10)
        WatchFaceTemplate("at-01", 11, "Void Chronometer", FaceCategory.AMOLED_TELEMETRY, 0, Color(0xFF38BDF8), Color(0xFF1E293B)),
        WatchFaceTemplate("at-02", 12, "Micro Telemetry", FaceCategory.AMOLED_TELEMETRY, 1, Color(0xFF34D399), Color(0xFF64748B)),
        WatchFaceTemplate("at-03", 13, "Dual Rail", FaceCategory.AMOLED_TELEMETRY, 2, Color(0xFFF59E0B), Color(0xFF475569)),
        WatchFaceTemplate("at-04", 14, "Sector Zero", FaceCategory.AMOLED_TELEMETRY, 3, Color(0xFFFB7185), Color(0xFF334155)),
        WatchFaceTemplate("at-05", 15, "Carbon Bar", FaceCategory.AMOLED_TELEMETRY, 4, Color(0xFFE2E8F0), Color(0xFF38BDF8)),
        WatchFaceTemplate("at-06", 16, "Signal Grid", FaceCategory.AMOLED_TELEMETRY, 5, Color(0xFF22D3EE), Color(0xFF0F172A)),
        WatchFaceTemplate("at-07", 17, "Deep Horizon", FaceCategory.AMOLED_TELEMETRY, 6, Color(0xFF818CF8), Color(0xFF334155)),
        WatchFaceTemplate("at-08", 18, "Night Watch", FaceCategory.AMOLED_TELEMETRY, 7, Color(0xFFF97316), Color(0xFF7C2D12)),
        WatchFaceTemplate("at-09", 19, "Apex Pulse", FaceCategory.AMOLED_TELEMETRY, 8, Color(0xFFF43F5E), Color(0xFF475569)),
        WatchFaceTemplate("at-10", 20, "Monolith Data", FaceCategory.AMOLED_TELEMETRY, 9, Color(0xFFEAB308), Color(0xFF334155)),
        // 3. Sport, Pace & HR Rings (10)
        WatchFaceTemplate("sr-01", 21, "Stride Arc", FaceCategory.SPORT_RINGS, 0, Color(0xFF34D399), Color(0xFF38BDF8)),
        WatchFaceTemplate("sr-02", 22, "Cardio Triple", FaceCategory.SPORT_RINGS, 1, Color(0xFFF43F5E), Color(0xFF34D399)),
        WatchFaceTemplate("sr-03", 23, "Track Split", FaceCategory.SPORT_RINGS, 2, Color(0xFFF59E0B), Color(0xFF22D3EE)),
        WatchFaceTemplate("sr-04", 24, "Tempo Bar", FaceCategory.SPORT_RINGS, 3, Color(0xFF22D3EE), Color(0xFFF43F5E)),
        WatchFaceTemplate("sr-05", 25, "Zone Five", FaceCategory.SPORT_RINGS, 4, Color(0xFFF97316), Color(0xFFFACC15)),
        WatchFaceTemplate("sr-06", 26, "Marathon Pro", FaceCategory.SPORT_RINGS, 5, Color(0xFF38BDF8), Color(0xFF34D399)),
        WatchFaceTemplate("sr-07", 27, "Surge Gauge", FaceCategory.SPORT_RINGS, 6, Color(0xFFA78BFA), Color(0xFFFB7185)),
        WatchFaceTemplate("sr-08", 28, "Velocity Dial", FaceCategory.SPORT_RINGS, 7, Color(0xFF10B981), Color(0xFFF59E0B)),
        WatchFaceTemplate("sr-09", 29, "Interval Pulse", FaceCategory.SPORT_RINGS, 8, Color(0xFFFB7185), Color(0xFF38BDF8)),
        WatchFaceTemplate("sr-10", 30, "Peak Ascent", FaceCategory.SPORT_RINGS, 9, Color(0xFFFACC15), Color(0xFF34D399)),
        // 4. Retro, Nixie & Digital Matrix (10)
        WatchFaceTemplate("rm-01", 31, "Nixie Tube", FaceCategory.RETRO_MATRIX, 0, Color(0xFFFF7B29), Color(0xFF451A03)),
        WatchFaceTemplate("rm-02", 32, "Amber LCD", FaceCategory.RETRO_MATRIX, 1, Color(0xFFFBBF24), Color(0xFF292524)),
        WatchFaceTemplate("rm-03", 33, "Dot Matrix", FaceCategory.RETRO_MATRIX, 2, Color(0xFF38BDF8), Color(0xFF1E293B)),
        WatchFaceTemplate("rm-04", 34, "CRT Scan", FaceCategory.RETRO_MATRIX, 3, Color(0xFF4ADE80), Color(0xFF052E16)),
        WatchFaceTemplate("rm-05", 35, "Cassette Deck", FaceCategory.RETRO_MATRIX, 4, Color(0xFFFB923C), Color(0xFFE2E8F0)),
        WatchFaceTemplate("rm-06", 36, "VFD Glow", FaceCategory.RETRO_MATRIX, 5, Color(0xFF2DD4BF), Color(0xFF042F2E)),
        WatchFaceTemplate("rm-07", 37, "Terminal 84", FaceCategory.RETRO_MATRIX, 6, Color(0xFF34D399), Color(0xFF64748B)),
        WatchFaceTemplate("rm-08", 38, "Flip Clock", FaceCategory.RETRO_MATRIX, 7, Color(0xFFF8FAFC), Color(0xFF334155)),
        WatchFaceTemplate("rm-09", 39, "Pixel Arcade", FaceCategory.RETRO_MATRIX, 8, Color(0xFFF472B6), Color(0xFF38BDF8)),
        WatchFaceTemplate("rm-10", 40, "Vector Synth", FaceCategory.RETRO_MATRIX, 9, Color(0xFF38BDF8), Color(0xFFF43F5E)),
        // 5. Artistic, Gradient & Abstract (10)
        WatchFaceTemplate("aa-01", 41, "Aurora Ribbon", FaceCategory.ARTISTIC_ABSTRACT, 0, Color(0xFF2DD4BF), Color(0xFF818CF8)),
        WatchFaceTemplate("aa-02", 42, "Solar Eclipse", FaceCategory.ARTISTIC_ABSTRACT, 1, Color(0xFFF59E0B), Color(0xFFF43F5E)),
        WatchFaceTemplate("aa-03", 43, "Dune Horizon", FaceCategory.ARTISTIC_ABSTRACT, 2, Color(0xFFFBBF24), Color(0xFF9A3412)),
        WatchFaceTemplate("aa-04", 44, "Fluid Ink", FaceCategory.ARTISTIC_ABSTRACT, 3, Color(0xFFA78BFA), Color(0xFF38BDF8)),
        WatchFaceTemplate("aa-05", 45, "Prism Wave", FaceCategory.ARTISTIC_ABSTRACT, 4, Color(0xFF38BDF8), Color(0xFFF472B6)),
        WatchFaceTemplate("aa-06", 46, "Obsidian Gold", FaceCategory.ARTISTIC_ABSTRACT, 5, Color(0xFFEAB308), Color(0xFFA16207)),
        WatchFaceTemplate("aa-07", 47, "Terracotta Sun", FaceCategory.ARTISTIC_ABSTRACT, 6, Color(0xFFFB923C), Color(0xFFBE123C)),
        WatchFaceTemplate("aa-08", 48, "Nordic Dusk", FaceCategory.ARTISTIC_ABSTRACT, 7, Color(0xFF93C5FD), Color(0xFF1E3A8A)),
        WatchFaceTemplate("aa-09", 49, "Velvet Mesh", FaceCategory.ARTISTIC_ABSTRACT, 8, Color(0xFFFB7185), Color(0xFF6366F1)),
        WatchFaceTemplate("aa-10", 50, "Kinetic Rings", FaceCategory.ARTISTIC_ABSTRACT, 9, Color(0xFF22D3EE), Color(0xFFA78BFA))
    )

    val defaultProfile = DeviceProfileEntity(
        id = "haylou-rs4-plus-ls11",
        profileName = "Haylou RS4 Plus (LS11)",
        deviceFilter = "Haylou RS4 Plus",
        // Realtek RTL8762 / GloryFit family defaults — auto-detected on connect or verify via btsnoop_hci.log
        serviceUuid = "000055ff-0000-1000-8000-00805f9b34fb",
        writeCharUuid = "000033f1-0000-1000-8000-00805f9b34fb",
        notifyCharUuid = "000033f2-0000-1000-8000-00805f9b34fb",
        mtuSize = 247,
        headerMagicHex = "A5 5A 04 11",
        previewOffsetHex = "0x000040",
        cmdStartHex = "0x01",
        cmdChunkHex = "0x02",
        cmdEndHex = "0x03",
        cmdAbortHex = "0x04",
        maxRetries = 3,
        ackTimeoutMs = 1800L
    )
}
