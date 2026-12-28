import type { FaceCategory, WatchFaceConfig, WatchFaceTemplate } from '../types/studio';

export const WATCH_WIDTH = 368;
export const WATCH_HEIGHT = 448;

export const CATEGORY_ORDER: FaceCategory[] = [
  'liquid_glass',
  'amoled_telemetry',
  'sport_rings',
  'retro_matrix',
  'artistic_abstract',
];

export const ACCENT_SWATCHES = [
  '#38BDF8', // Glacier Ice
  '#22D3EE', // Frost Cyan
  '#F59E0B', // Warm Amber
  '#FB7185', // Coral Rose
  '#34D399', // Mint Signal
  '#A78BFA', // Soft Iris
  '#F97316', // Solar Orange
  '#E2E8F0', // Titanium White
  '#EAB308', // Ochre Gold
  '#F43F5E', // Crimson Pulse
];

export const WATCH_FACE_TEMPLATES: WatchFaceTemplate[] = [
  // ── 1. Liquid Glass & Minimal (10) ─────────────────────────────────────────
  {
    id: 'lg-01', index: 1, name: 'Frosted Horizon', category: 'liquid_glass', variant: 0,
    defaultAccent: '#38BDF8', secondaryAccent: '#94A3B8', defaultWeight: 600,
    summary: 'Suspended frosted time band above a calm dual-line horizon.', supportsAod: true,
  },
  {
    id: 'lg-02', index: 2, name: 'Obsidian Capsule', category: 'liquid_glass', variant: 1,
    defaultAccent: '#E2E8F0', secondaryAccent: '#64748B', defaultWeight: 500,
    summary: 'Vertical frosted pane framing ultra-crisp stacked hours and minutes.', supportsAod: true,
  },
  {
    id: 'lg-03', index: 3, name: 'Whisper Arc', category: 'liquid_glass', variant: 2,
    defaultAccent: '#22D3EE', secondaryAccent: '#475569', defaultWeight: 400,
    summary: 'Fine outer glass arc tracking battery paired with centered numerals.', supportsAod: true,
  },
  {
    id: 'lg-04', index: 4, name: 'Mist Numerals', category: 'liquid_glass', variant: 3,
    defaultAccent: '#A78BFA', secondaryAccent: '#CBD5E1', defaultWeight: 700,
    summary: 'Oversized layered ghost hour behind a floating translucent minute plate.', supportsAod: true,
  },
  {
    id: 'lg-05', index: 5, name: 'Glacier Stack', category: 'liquid_glass', variant: 4,
    defaultAccent: '#60A5FA', secondaryAccent: '#1E293B', defaultWeight: 600,
    summary: 'Three-tier frosted bento tiles balancing clock, date, and vital stats.', supportsAod: true,
  },
  {
    id: 'lg-06', index: 6, name: 'Prism Bevel', category: 'liquid_glass', variant: 5,
    defaultAccent: '#34D399', secondaryAccent: '#38BDF8', defaultWeight: 500,
    summary: 'Minimal analog-digital hybrid inside a soft specular glass ring.', supportsAod: true,
  },
  {
    id: 'lg-07', index: 7, name: 'Halo Dial', category: 'liquid_glass', variant: 6,
    defaultAccent: '#F8FAFC', secondaryAccent: '#38BDF8', defaultWeight: 300,
    summary: 'Luminous radial halo marking elapsed seconds with hair-thin hands.', supportsAod: true,
  },
  {
    id: 'lg-08', index: 8, name: 'Quiet Serif', category: 'liquid_glass', variant: 7,
    defaultAccent: '#FDE68A', secondaryAccent: '#94A3B8', defaultWeight: 500,
    summary: 'Editorial serif clock suspended over dark smoked glass reflections.', supportsAod: true,
  },
  {
    id: 'lg-09', index: 9, name: 'Dew Split', category: 'liquid_glass', variant: 8,
    defaultAccent: '#67E8F9', secondaryAccent: '#334155', defaultWeight: 600,
    summary: 'Asymmetric left-aligned time column beside a slim vertical telemetry bar.', supportsAod: true,
  },
  {
    id: 'lg-10', index: 10, name: 'Satin Frame', category: 'liquid_glass', variant: 9,
    defaultAccent: '#CBD5E1', secondaryAccent: '#38BDF8', defaultWeight: 400,
    summary: 'Architectural hairline bezel framing understated corner complications.', supportsAod: true,
  },

  // ── 2. AMOLED Pure Black Telemetry (10) ────────────────────────────────────
  {
    id: 'at-01', index: 11, name: 'Void Chronometer', category: 'amoled_telemetry', variant: 0,
    defaultAccent: '#38BDF8', secondaryAccent: '#1E293B', defaultWeight: 600,
    summary: 'Pure #000000 background with precision tick ring and mono sub-dials.', supportsAod: true,
  },
  {
    id: 'at-02', index: 12, name: 'Micro Telemetry', category: 'amoled_telemetry', variant: 1,
    defaultAccent: '#34D399', secondaryAccent: '#64748B', defaultWeight: 500,
    summary: 'High-contrast instrument layout showing HR, steps, and battery bars.', supportsAod: true,
  },
  {
    id: 'at-03', index: 13, name: 'Dual Rail', category: 'amoled_telemetry', variant: 2,
    defaultAccent: '#F59E0B', secondaryAccent: '#475569', defaultWeight: 700,
    summary: 'Left battery rail and right step rail flanking bold central numerals.', supportsAod: true,
  },
  {
    id: 'at-04', index: 14, name: 'Sector Zero', category: 'amoled_telemetry', variant: 3,
    defaultAccent: '#FB7185', secondaryAccent: '#334155', defaultWeight: 600,
    summary: 'Crosshair calibrated quadrants with zero-glare AMOLED negative space.', supportsAod: true,
  },
  {
    id: 'at-05', index: 15, name: 'Carbon Bar', category: 'amoled_telemetry', variant: 4,
    defaultAccent: '#E2E8F0', secondaryAccent: '#38BDF8', defaultWeight: 700,
    summary: 'Full-width horizontal progress dividers for crisp wrist readability.', supportsAod: true,
  },
  {
    id: 'at-06', index: 16, name: 'Signal Grid', category: 'amoled_telemetry', variant: 5,
    defaultAccent: '#22D3EE', secondaryAccent: '#0F172A', defaultWeight: 500,
    summary: 'Modular matrix of numeric cells paired with a compact HR waveform.', supportsAod: true,
  },
  {
    id: 'at-07', index: 17, name: 'Deep Horizon', category: 'amoled_telemetry', variant: 6,
    defaultAccent: '#818CF8', secondaryAccent: '#334155', defaultWeight: 400,
    summary: 'Ultralight stacked numerals floating above thin baseline step ticks.', supportsAod: true,
  },
  {
    id: 'at-08', index: 18, name: 'Night Watch', category: 'amoled_telemetry', variant: 7,
    defaultAccent: '#F97316', secondaryAccent: '#7C2D12', defaultWeight: 600,
    summary: 'Low-luminance red-amber instrument mode preserving night vision.', supportsAod: true,
  },
  {
    id: 'at-09', index: 19, name: 'Apex Pulse', category: 'amoled_telemetry', variant: 8,
    defaultAccent: '#F43F5E', secondaryAccent: '#475569', defaultWeight: 700,
    summary: 'Centered ECG pulse line separating hours above from minutes below.', supportsAod: true,
  },
  {
    id: 'at-10', index: 20, name: 'Monolith Data', category: 'amoled_telemetry', variant: 9,
    defaultAccent: '#EAB308', secondaryAccent: '#334155', defaultWeight: 800,
    summary: 'Massive condensed digits pinned left with vertical stat ledger right.', supportsAod: true,
  },

  // ── 3. Sport, Pace & HR Rings (10) ─────────────────────────────────────────
  {
    id: 'sr-01', index: 21, name: 'Stride Arc', category: 'sport_rings', variant: 0,
    defaultAccent: '#34D399', secondaryAccent: '#38BDF8', defaultWeight: 700,
    summary: 'Concentric dual progress arcs tracking daily steps and battery charge.', supportsAod: true,
  },
  {
    id: 'sr-02', index: 22, name: 'Cardio Triple', category: 'sport_rings', variant: 1,
    defaultAccent: '#F43F5E', secondaryAccent: '#34D399', defaultWeight: 700,
    summary: 'Three interlocking activity rings mirroring steps, heart rate, and power.', supportsAod: true,
  },
  {
    id: 'sr-03', index: 23, name: 'Track Split', category: 'sport_rings', variant: 2,
    defaultAccent: '#F59E0B', secondaryAccent: '#22D3EE', defaultWeight: 800,
    summary: 'Rounded stadium track perimeter progress bar built for outdoor runs.', supportsAod: true,
  },
  {
    id: 'sr-04', index: 24, name: 'Tempo Bar', category: 'sport_rings', variant: 3,
    defaultAccent: '#22D3EE', secondaryAccent: '#F43F5E', defaultWeight: 700,
    summary: 'Segmented HR zone scale beneath oversized slanted sport numerals.', supportsAod: true,
  },
  {
    id: 'sr-05', index: 25, name: 'Zone Five', category: 'sport_rings', variant: 4,
    defaultAccent: '#F97316', secondaryAccent: '#FACC15', defaultWeight: 700,
    summary: 'Five-color radial heart-rate tachometer framing central digital time.', supportsAod: true,
  },
  {
    id: 'sr-06', index: 26, name: 'Marathon Pro', category: 'sport_rings', variant: 5,
    defaultAccent: '#38BDF8', secondaryAccent: '#34D399', defaultWeight: 800,
    summary: 'High-visibility runner cockpit with instant distance-equivalent pace.', supportsAod: true,
  },
  {
    id: 'sr-07', index: 27, name: 'Surge Gauge', category: 'sport_rings', variant: 6,
    defaultAccent: '#A78BFA', secondaryAccent: '#FB7185', defaultWeight: 700,
    summary: 'Twin opposing semi-circular dial gauges with crisp center readout.', supportsAod: true,
  },
  {
    id: 'sr-08', index: 28, name: 'Velocity Dial', category: 'sport_rings', variant: 7,
    defaultAccent: '#10B981', secondaryAccent: '#F59E0B', defaultWeight: 600,
    summary: 'Sweeping bottom speedometer arc anchored with bold seconds counter.', supportsAod: true,
  },
  {
    id: 'sr-09', index: 29, name: 'Interval Pulse', category: 'sport_rings', variant: 8,
    defaultAccent: '#FB7185', secondaryAccent: '#38BDF8', defaultWeight: 700,
    summary: 'Live-style bar equalizer illustrating recent HR zone intensity.', supportsAod: true,
  },
  {
    id: 'sr-10', index: 30, name: 'Peak Ascent', category: 'sport_rings', variant: 9,
    defaultAccent: '#FACC15', secondaryAccent: '#34D399', defaultWeight: 700,
    summary: 'Step-goal mountain silhouette rising behind clean time typography.', supportsAod: true,
  },

  // ── 4. Retro, Nixie & Digital Matrix (10) ──────────────────────────────────
  {
    id: 'rm-01', index: 31, name: 'Nixie Tube', category: 'retro_matrix', variant: 0,
    defaultAccent: '#FF7B29', secondaryAccent: '#451A03', defaultWeight: 600,
    summary: 'Four warm glass cathode tubes with wire mesh glow and glowing filaments.', supportsAod: true,
  },
  {
    id: 'rm-02', index: 32, name: 'Amber LCD', category: 'retro_matrix', variant: 1,
    defaultAccent: '#FBBF24', secondaryAccent: '#292524', defaultWeight: 600,
    summary: 'Classic wristwatch 7-segment layout with ghost unlit crystal cells.', supportsAod: true,
  },
  {
    id: 'rm-03', index: 33, name: 'Dot Matrix', category: 'retro_matrix', variant: 2,
    defaultAccent: '#38BDF8', secondaryAccent: '#1E293B', defaultWeight: 700,
    summary: 'Crisp LED dot-array clock digits inspired by departure boards.', supportsAod: true,
  },
  {
    id: 'rm-04', index: 34, name: 'CRT Scan', category: 'retro_matrix', variant: 3,
    defaultAccent: '#4ADE80', secondaryAccent: '#052E16', defaultWeight: 600,
    summary: 'Phosphor green oscilloscope styling with subtle horizontal scanlines.', supportsAod: true,
  },
  {
    id: 'rm-05', index: 35, name: 'Cassette Deck', category: 'retro_matrix', variant: 4,
    defaultAccent: '#FB923C', secondaryAccent: '#E2E8F0', defaultWeight: 700,
    summary: 'Dual-reel analog tape window with stacked counter-style metrics.', supportsAod: true,
  },
  {
    id: 'rm-06', index: 36, name: 'VFD Glow', category: 'retro_matrix', variant: 5,
    defaultAccent: '#2DD4BF', secondaryAccent: '#042F2E', defaultWeight: 500,
    summary: 'Vintage stereo vacuum fluorescent display in crisp seafoam teal.', supportsAod: true,
  },
  {
    id: 'rm-07', index: 37, name: 'Terminal 84', category: 'retro_matrix', variant: 6,
    defaultAccent: '#34D399', secondaryAccent: '#64748B', defaultWeight: 500,
    summary: 'Structured monospaced readout styled like an 80s field computer.', supportsAod: true,
  },
  {
    id: 'rm-08', index: 38, name: 'Flip Clock', category: 'retro_matrix', variant: 7,
    defaultAccent: '#F8FAFC', secondaryAccent: '#334155', defaultWeight: 700,
    summary: 'Split-flap mechanical airport cards with center hinge shadows.', supportsAod: true,
  },
  {
    id: 'rm-09', index: 39, name: 'Pixel Arcade', category: 'retro_matrix', variant: 8,
    defaultAccent: '#F472B6', secondaryAccent: '#38BDF8', defaultWeight: 700,
    summary: 'Blocky 8-bit scoreboard digits with stepped retro battery pips.', supportsAod: true,
  },
  {
    id: 'rm-10', index: 40, name: 'Vector Synth', category: 'retro_matrix', variant: 9,
    defaultAccent: '#38BDF8', secondaryAccent: '#F43F5E', defaultWeight: 600,
    summary: 'Wireframe perspective horizon grid supporting sharp vector numerals.', supportsAod: true,
  },

  // ── 5. Artistic, Gradient & Abstract (10) ──────────────────────────────────
  {
    id: 'aa-01', index: 41, name: 'Aurora Ribbon', category: 'artistic_abstract', variant: 0,
    defaultAccent: '#2DD4BF', secondaryAccent: '#818CF8', defaultWeight: 600,
    summary: 'Layered translucent northern-lights curves drifting over midnight ink.', supportsAod: true,
  },
  {
    id: 'aa-02', index: 42, name: 'Solar Eclipse', category: 'artistic_abstract', variant: 1,
    defaultAccent: '#F59E0B', secondaryAccent: '#F43F5E', defaultWeight: 400,
    summary: 'Glowing corona disk eclipsed by a deep obsidian shadow orb.', supportsAod: true,
  },
  {
    id: 'aa-03', index: 43, name: 'Dune Horizon', category: 'artistic_abstract', variant: 2,
    defaultAccent: '#FBBF24', secondaryAccent: '#9A3412', defaultWeight: 500,
    summary: 'Sculpted desert contour silhouettes catching warm dusk twilight.', supportsAod: true,
  },
  {
    id: 'aa-04', index: 44, name: 'Fluid Ink', category: 'artistic_abstract', variant: 3,
    defaultAccent: '#A78BFA', secondaryAccent: '#38BDF8', defaultWeight: 600,
    summary: 'Soft overlapping color blooms creating painterly depth behind clean type.', supportsAod: true,
  },
  {
    id: 'aa-05', index: 45, name: 'Prism Wave', category: 'artistic_abstract', variant: 4,
    defaultAccent: '#38BDF8', secondaryAccent: '#F472B6', defaultWeight: 600,
    summary: 'Harmonic sine ribbons sweeping gracefully behind centered time.', supportsAod: true,
  },
  {
    id: 'aa-06', index: 46, name: 'Obsidian Gold', category: 'artistic_abstract', variant: 5,
    defaultAccent: '#EAB308', secondaryAccent: '#A16207', defaultWeight: 500,
    summary: 'Luxury brushed champagne rings and classical serif analog hands.', supportsAod: true,
  },
  {
    id: 'aa-07', index: 47, name: 'Terracotta Sun', category: 'artistic_abstract', variant: 6,
    defaultAccent: '#FB923C', secondaryAccent: '#BE123C', defaultWeight: 600,
    summary: 'Mid-century poster sun arching above crisp architectural minimalism.', supportsAod: true,
  },
  {
    id: 'aa-08', index: 48, name: 'Nordic Dusk', category: 'artistic_abstract', variant: 7,
    defaultAccent: '#93C5FD', secondaryAccent: '#1E3A8A', defaultWeight: 400,
    summary: 'Layered fjord peaks fading into atmospheric steel-blue mist.', supportsAod: true,
  },
  {
    id: 'aa-09', index: 49, name: 'Velvet Mesh', category: 'artistic_abstract', variant: 8,
    defaultAccent: '#FB7185', secondaryAccent: '#6366F1', defaultWeight: 700,
    summary: 'Rich multi-stop radial gradient mesh framing stark white numerals.', supportsAod: true,
  },
  {
    id: 'aa-10', index: 50, name: 'Kinetic Rings', category: 'artistic_abstract', variant: 9,
    defaultAccent: '#22D3EE', secondaryAccent: '#A78BFA', defaultWeight: 500,
    summary: 'Orbital elliptical geometry spinning quietly with each passing second.', supportsAod: true,
  },
];

export function createDefaultConfig(template: WatchFaceTemplate): WatchFaceConfig {
  const now = new Date();
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return {
    templateId: template.id,
    customName: template.name,
    accentColor: template.defaultAccent,
    fontWeight: template.defaultWeight,
    is24Hour: true,
    aodMode: false,
    glassOpacity: 65,
    useLiveTime: true,
    manualHour: 10,
    manualMinute: 9,
    manualSecond: 32,
    battery: 84,
    steps: 7842,
    stepGoal: 10000,
    heartRate: 68,
    dayLabel: days[now.getDay()],
    dateLabel: `${months[now.getMonth()]} ${String(now.getDate()).padStart(2, '0')}`,
  };
}

export function getTemplateById(id: string): WatchFaceTemplate {
  return WATCH_FACE_TEMPLATES.find((t) => t.id === id) ?? WATCH_FACE_TEMPLATES[0];
}
