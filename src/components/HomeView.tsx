import { Battery, Binary, Bluetooth, ChevronRight, Footprints, Flame, Heart, Moon, Route, Sliders } from 'lucide-react';
import type { NavTab, WatchFaceConfig, WatchFaceTemplate } from '../types/studio';
import type { TranslationStrings } from '../data/i18n';
import { WATCH_FACE_TEMPLATES, createDefaultConfig } from '../data/watchFaceCatalog';
import { WatchFaceCanvas } from './WatchFaceCanvas';

interface HomeViewProps {
  t: TranslationStrings;
  nowDate: Date;
  liquidGlass: boolean;
  activeTemplate: WatchFaceTemplate;
  activeConfig: WatchFaceConfig;
  savedCount: number;
  exportCount: number;
  onNavigate: (tab: NavTab) => void;
  onSelectTemplate: (template: WatchFaceTemplate) => void;
}

function RingGauge({
  value,
  max,
  color,
  size = 86,
  stroke = 8,
}: {
  value: number;
  max: number;
  color: string;
  size?: number;
  stroke?: number;
}) {
  const pct = Math.max(0.04, Math.min(1, value / Math.max(1, max)));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * (1 - pct);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-slate-400/20"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={dash}
        className="transition-all duration-300"
      />
    </svg>
  );
}

const FEATURED_IDS = ['lg-01', 'sr-02', 'rm-01', 'aa-01', 'at-02', 'sr-05'];
const HR_SPARKLINE = [64, 66, 70, 68, 73, 71, 69, 75, 82, 74, 68, 66];

export function HomeView({
  t,
  nowDate,
  liquidGlass,
  activeTemplate,
  activeConfig,
  savedCount,
  exportCount,
  onNavigate,
  onSelectTemplate,
}: HomeViewProps) {
  const surface = liquidGlass ? 'liquid-glass' : 'surface-solid';
  const featured = WATCH_FACE_TEMPLATES.filter((f) => FEATURED_IDS.includes(f.id));
  const calories = Math.round(activeConfig.steps * 0.042);
  const distanceKm = (activeConfig.steps * 0.00078).toFixed(2);
  const stepGoal = activeConfig.stepGoal || 10000;

  return (
    <div className="adaptive-page max-w-[1360px] mx-auto flex flex-col gap-5">
      {/* Top Haylou Fun Device Hero Card */}
      <section className={`${surface} adaptive-card overflow-hidden relative`}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-8 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <span className="sp-caption font-medium text-[var(--accent)]">
                {t.connectedPreview}
              </span>
              <h1 className="font-display sp-title font-bold tracking-tight text-[var(--ink-primary)]">
                {t.deviceCardTitle}
              </h1>
              <p className="sp-caption text-[var(--ink-secondary)]">
                368 × 448 AMOLED · {activeTemplate.name} · {savedCount} saved · {exportCount} exports
              </p>
            </div>

            {/* Battery Meter Bar */}
            <div className="flex items-center gap-3 max-w-sm">
              <Battery className="w-4 h-4 text-[var(--haylou-green)] shrink-0" />
              <div className="flex-1 h-2 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${activeConfig.battery}%`, backgroundColor: 'var(--haylou-green)' }}
                />
              </div>
              <span className="font-mono-data sp-caption font-semibold text-[var(--ink-primary)]">
                {activeConfig.battery}%
              </span>
            </div>

            {/* Haylou Fun Style Quick Action Buttons */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('ble')}
                className="min-h-[42px] px-5 rounded-2xl bg-[var(--accent)] text-white font-semibold sp-caption flex items-center gap-2 hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <Bluetooth className="w-4 h-4" />
                {t.scanConnect}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="min-h-[42px] px-4 rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)] font-medium sp-caption flex items-center gap-2 hover:opacity-90 whitespace-nowrap"
              >
                <Sliders className="w-4 h-4" />
                {t.viewAllDials}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('patcher')}
                className="min-h-[42px] px-4 rounded-2xl bg-[var(--surface-elevated)] text-[var(--ink-primary)] font-medium sp-caption flex items-center gap-2 hover:opacity-90 whitespace-nowrap"
              >
                <Binary className="w-4 h-4" />
                {t.navPatcher}
              </button>
            </div>
          </div>

          {/* Live RS4 Plus Watch Bezel Preview */}
          <div className="md:col-span-4 flex justify-center md:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('editor')}
              aria-label="Open watch face editor"
              className="group relative p-2.5 rounded-[36px] bg-gradient-to-b from-slate-500/45 via-slate-800/80 to-slate-950 watch-bezel transition-transform duration-200 hover:scale-[1.03]"
            >
              <div className="w-[144px] sm:w-[164px] aspect-[368/448] overflow-hidden rounded-[26px] bg-black ring-1 ring-white/15">
                <WatchFaceCanvas template={activeTemplate} config={activeConfig} nowDate={nowDate} />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Signature Haylou Fun 3-Ring Daily Activity Card */}
      <section className={`${surface} adaptive-card flex flex-col gap-4`}>
        <div className="flex items-center justify-between">
          <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
            {t.dailyActivity}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('editor')}
            className="sp-caption font-medium text-[var(--accent)] flex items-center gap-0.5 hover:underline"
          >
            Edit values
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          {/* Steps */}
          <div className="flex items-center gap-4 p-3 rounded-2xl bg-[var(--surface-elevated)]/70">
            <div className="relative flex items-center justify-center">
              <RingGauge value={activeConfig.steps} max={stepGoal} color="#2D7BFF" />
              <Footprints className="w-5 h-5 text-[#2D7BFF] absolute" />
            </div>
            <div className="min-w-0">
              <p className="sp-caption text-[var(--ink-muted)]">{t.steps}</p>
              <p className="font-display text-2xl font-bold font-mono-data text-[var(--ink-primary)]">
                {activeConfig.steps.toLocaleString()}
              </p>
              <p className="sp-caption font-mono-data text-[var(--ink-muted)]">
                / {stepGoal.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Calories */}
          <div className="flex items-center gap-4 p-3 rounded-2xl bg-[var(--surface-elevated)]/70">
            <div className="relative flex items-center justify-center">
              <RingGauge value={calories} max={500} color="#FF6B4A" />
              <Flame className="w-5 h-5 text-[#FF6B4A] absolute" />
            </div>
            <div className="min-w-0">
              <p className="sp-caption text-[var(--ink-muted)]">{t.caloriesLabel}</p>
              <p className="font-display text-2xl font-bold font-mono-data text-[var(--ink-primary)]">
                {calories}
              </p>
              <p className="sp-caption font-mono-data text-[var(--ink-muted)]">kcal</p>
            </div>
          </div>

          {/* Distance */}
          <div className="flex items-center gap-4 p-3 rounded-2xl bg-[var(--surface-elevated)]/70">
            <div className="relative flex items-center justify-center">
              <RingGauge value={Number(distanceKm)} max={8} color="#16C98D" />
              <Route className="w-5 h-5 text-[#16C98D] absolute" />
            </div>
            <div className="min-w-0">
              <p className="sp-caption text-[var(--ink-muted)]">{t.distanceLabel}</p>
              <p className="font-display text-2xl font-bold font-mono-data text-[var(--ink-primary)]">
                {distanceKm}
              </p>
              <p className="sp-caption font-mono-data text-[var(--ink-muted)]">km</p>
            </div>
          </div>
        </div>
      </section>

      {/* Health Metric Trio: Heart Rate Sparkline · Sleep · SpO2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 adaptive-gap">
        <div className={`${surface} adaptive-card flex flex-col gap-3`}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium sp-body text-[var(--ink-primary)]">
              <Heart className="w-4 h-4 text-[#FF5B4D]" />
              {t.heartRate}
            </span>
            <span className="sp-caption text-[var(--ink-muted)]">Preview</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold font-mono-data text-[var(--ink-primary)]">
              {activeConfig.heartRate}
            </span>
            <span className="sp-caption text-[var(--ink-muted)]">bpm</span>
          </div>
          <div className="flex items-end gap-1.5 h-10 pt-1">
            {HR_SPARKLINE.map((v, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-md bg-[#FF5B4D]/75 transition-all"
                style={{ height: `${Math.max(24, ((v - 55) / 35) * 100)}%` }}
              />
            ))}
          </div>
        </div>

        <div className={`${surface} adaptive-card flex flex-col justify-between gap-3`}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium sp-body text-[var(--ink-primary)]">
              <Moon className="w-4 h-4 text-[#6366F1]" />
              {t.sleepLabel}
            </span>
            <span className="sp-caption text-[var(--ink-muted)]">Sample</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold font-mono-data text-[var(--ink-primary)]">
              7h 24m
            </span>
          </div>
          <div className="flex gap-1 h-2.5 rounded-full overflow-hidden">
            <div className="w-[24%] bg-[#6366F1]" />
            <div className="w-[46%] bg-[#2D7BFF]" />
            <div className="w-[18%] bg-[#16C98D]" />
            <div className="w-[12%] bg-[#FFA928]" />
          </div>
        </div>

        <div className={`${surface} adaptive-card flex flex-col justify-between gap-3 sm:col-span-2 lg:col-span-1`}>
          <div className="flex items-center justify-between">
            <span className="font-medium sp-body text-[var(--ink-primary)]">
              {t.spo2Label}
            </span>
            <span className="sp-caption text-[var(--ink-muted)]">Sample</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold font-mono-data text-[#16C98D]">
              98%
            </span>
            <span className="sp-caption text-[var(--ink-muted)]">SpO2</span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
            <div className="h-full w-[98%] rounded-full bg-[#16C98D]" />
          </div>
        </div>
      </div>

      {/* Haylou Fun Recommended Watch Dials Carousel */}
      <section className={`${surface} adaptive-card flex flex-col gap-4`}>
        <div className="flex items-center justify-between">
          <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
            {t.featuredDials}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="sp-caption font-semibold text-[var(--accent)] flex items-center gap-0.5 hover:underline whitespace-nowrap"
          >
            {t.viewAllDials}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {featured.map((tpl) => {
            const cfg = createDefaultConfig(tpl);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl)}
                className="group flex flex-col gap-2 text-start p-2 rounded-2xl bg-[var(--surface-elevated)]/65 hover:bg-[var(--surface-elevated)] transition-colors"
              >
                <div className="w-full aspect-[368/448] overflow-hidden rounded-[20px] bg-black border border-white/10">
                  <WatchFaceCanvas template={tpl} config={cfg} nowDate={nowDate} />
                </div>
                <span className="font-medium text-xs text-[var(--ink-primary)] truncate group-hover:text-[var(--accent)]">
                  {tpl.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
