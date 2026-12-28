import { useState } from 'react';
import { Bookmark, Check, Download, RotateCcw } from 'lucide-react';
import type { FontWeightOption, WatchFaceConfig, WatchFaceTemplate } from '../types/studio';
import type { TranslationStrings } from '../data/i18n';
import { ACCENT_SWATCHES, createDefaultConfig } from '../data/watchFaceCatalog';
import { WatchFaceCanvas } from './WatchFaceCanvas';

interface EditorViewProps {
  t: TranslationStrings;
  template: WatchFaceTemplate;
  config: WatchFaceConfig;
  nowDate: Date;
  liquidGlass: boolean;
  developerMode: boolean;
  onChangeConfig: (next: WatchFaceConfig) => void;
  onSaveFace: (config: WatchFaceConfig) => void;
  onOpenPatcher: () => void;
}

const FONT_WEIGHTS: { value: FontWeightOption; label: string }[] = [
  { value: 300, label: 'Thin' },
  { value: 400, label: 'Reg' },
  { value: 500, label: 'Med' },
  { value: 600, label: 'Semi' },
  { value: 700, label: 'Bold' },
  { value: 800, label: 'Max' },
];

export function EditorView({
  t,
  template,
  config,
  nowDate,
  liquidGlass,
  developerMode,
  onChangeConfig,
  onSaveFace,
  onOpenPatcher,
}: EditorViewProps) {
  const [savedToast, setSavedToast] = useState(false);
  const surface = liquidGlass ? 'liquid-glass' : 'surface-solid';

  const patch = (partial: Partial<WatchFaceConfig>) => {
    onChangeConfig({ ...config, ...partial });
  };

  const handleSave = () => {
    onSaveFace(config);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div className="adaptive-page max-w-[1320px] mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display sp-title font-semibold tracking-tight text-[var(--ink-primary)]">
            {t.editorTitle}
          </h1>
          <p className="sp-caption text-[var(--ink-secondary)] mt-1">
            {developerMode
              ? `${String(template.index).padStart(2, '0')} · ${template.name} · ${t.categories[template.category]} · 368 × 448`
              : `${template.name} · ${t.categories[template.category]}`}
          </p>
        </div>
        <div className="flex items-center gap-2.5 mt-2 sm:mt-0">
          <button
            type="button"
            onClick={() => onChangeConfig(createDefaultConfig(template))}
            className={`${surface} min-h-[42px] px-3.5 rounded-xl flex items-center gap-2 sp-caption font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={`${surface} min-h-[42px] px-4 rounded-xl flex items-center gap-2 sp-caption font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] whitespace-nowrap`}
          >
            {savedToast ? <Check className="w-4 h-4 text-emerald-400" /> : <Bookmark className="w-4 h-4" />}
            {savedToast ? t.savedConfirm : t.saveToLibrary}
          </button>
          <button
            type="button"
            onClick={onOpenPatcher}
            className="min-h-[42px] px-4 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold sp-caption flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {t.sendToExporter}
          </button>
        </div>
      </div>

      {/* Responsive Split: Stacked on Phones, Balanced 2-Column on Tablets (sw600dp+) & Desktops */}
      <div className="grid grid-cols-1 md:grid-cols-12 adaptive-gap items-start">
        {/* Live 368x448 Watch Frame */}
        <div className="md:col-span-5 flex flex-col items-center">
          <div className={`${surface} adaptive-card w-full flex flex-col items-center gap-4`}>
            <div className="relative p-3 sm:p-4 rounded-[46px] bg-gradient-to-b from-slate-600/45 via-slate-800/80 to-slate-950 watch-bezel">
              {/* Side Crown Button Detail */}
              <div
                aria-hidden="true"
                className="absolute -right-1.5 top-[34%] h-12 w-1.5 rounded-r-md bg-gradient-to-b from-slate-400 via-slate-600 to-slate-800"
              />
              <div className="w-[228px] sm:w-[268px] lg:w-[296px] aspect-[368/448] overflow-hidden rounded-[34px] bg-black ring-1 ring-white/15">
                <WatchFaceCanvas template={template} config={config} nowDate={nowDate} />
              </div>
            </div>

            {developerMode && (
              <div className="w-full flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] sp-caption text-[var(--ink-muted)] font-mono-data">
                <span>368 × 448 px</span>
                <span>329,728 bytes (RGB565)</span>
              </div>
            )}
          </div>
        </div>

        {/* Customization Controls */}
        <div className="md:col-span-7 flex flex-col adaptive-gap">
          {/* Identity & Accent */}
          <section className={`${surface} adaptive-card flex flex-col gap-5`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="sp-caption font-medium text-[var(--ink-secondary)]">Face Name</span>
                <input
                  type="text"
                  value={config.customName}
                  onChange={(e) => patch({ customName: e.target.value })}
                  className="h-11 px-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="sp-caption font-medium text-[var(--ink-secondary)]">{t.fontWeight}</span>
                <div className="grid grid-cols-6 gap-1 p-1 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                  {FONT_WEIGHTS.map((w) => (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => patch({ fontWeight: w.value })}
                      className={`h-9 rounded-lg text-[11px] transition-colors ${
                        config.fontWeight === w.value
                          ? 'bg-[var(--accent)] text-slate-950 font-bold'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {developerMode ? w.value : w.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="sp-caption font-medium text-[var(--ink-secondary)]">{t.accentColor}</span>
                {developerMode && (
                  <span className="sp-caption font-mono-data text-[var(--ink-muted)]">{config.accentColor.toUpperCase()}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => patch({ accentColor: hex })}
                    aria-label={`Set accent ${hex}`}
                    className={`w-9 h-9 rounded-full transition-transform hover:scale-105 ${
                      config.accentColor.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-offset-2 ring-offset-[var(--surface-panel)] ring-[var(--accent)]'
                        : 'border border-white/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <label className="w-9 h-9 rounded-full overflow-hidden border border-[var(--border-specular)] cursor-pointer flex items-center justify-center relative">
                  <input
                    type="color"
                    value={config.accentColor}
                    onChange={(e) => patch({ accentColor: e.target.value })}
                    className="w-12 h-12 cursor-pointer border-0 bg-transparent -m-2"
                    aria-label="Custom accent color picker"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between sp-caption">
                  <span className="text-[var(--ink-secondary)]">{t.glassOpacity}</span>
                  <span className="font-mono-data text-[var(--ink-primary)]">{config.glassOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={config.glassOpacity}
                  onChange={(e) => patch({ glassOpacity: Number(e.target.value) })}
                  className="accent-sky-400"
                />
              </label>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => patch({ is24Hour: !config.is24Hour })}
                  className={`min-h-[40px] px-3.5 rounded-xl sp-caption font-medium transition-colors ${
                    config.is24Hour
                      ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                      : 'bg-[var(--surface-elevated)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {t.format24h}
                </button>
                <button
                  type="button"
                  onClick={() => patch({ aodMode: !config.aodMode })}
                  className={`min-h-[40px] px-3.5 rounded-xl sp-caption font-medium transition-colors ${
                    config.aodMode
                      ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                      : 'bg-[var(--surface-elevated)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {t.aodPreview}
                </button>
                <button
                  type="button"
                  onClick={() => patch({ useLiveTime: !config.useLiveTime })}
                  className={`min-h-[40px] px-3.5 rounded-xl sp-caption font-medium transition-colors ${
                    config.useLiveTime
                      ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                      : 'bg-[var(--surface-elevated)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {config.useLiveTime ? t.liveTime : t.manualTime}
                </button>
              </div>
            </div>
          </section>

          {/* Live Preview Telemetry Scrubbers */}
          <section className={`${surface} adaptive-card flex flex-col gap-4`}>
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              Live Preview Telemetry
            </h2>

            {!config.useLiveTime && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-3 border-b border-[var(--border-subtle)]">
                <label className="flex flex-col gap-1">
                  <span className="sp-caption flex justify-between text-[var(--ink-secondary)]">
                    Hour <span className="font-mono-data text-[var(--ink-primary)]">{String(config.manualHour).padStart(2, '0')}</span>
                  </span>
                  <input
                    type="range" min={0} max={23} value={config.manualHour}
                    onChange={(e) => patch({ manualHour: Number(e.target.value) })}
                    className="accent-sky-400"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="sp-caption flex justify-between text-[var(--ink-secondary)]">
                    Minute <span className="font-mono-data text-[var(--ink-primary)]">{String(config.manualMinute).padStart(2, '0')}</span>
                  </span>
                  <input
                    type="range" min={0} max={59} value={config.manualMinute}
                    onChange={(e) => patch({ manualMinute: Number(e.target.value) })}
                    className="accent-sky-400"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="sp-caption flex justify-between text-[var(--ink-secondary)]">
                    Second <span className="font-mono-data text-[var(--ink-primary)]">{String(config.manualSecond).padStart(2, '0')}</span>
                  </span>
                  <input
                    type="range" min={0} max={59} value={config.manualSecond}
                    onChange={(e) => patch({ manualSecond: Number(e.target.value) })}
                    className="accent-sky-400"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="sp-caption flex justify-between text-[var(--ink-secondary)]">
                  {t.battery} <span className="font-mono-data text-[var(--ink-primary)]">{config.battery}%</span>
                </span>
                <input
                  type="range" min={5} max={100} value={config.battery}
                  onChange={(e) => patch({ battery: Number(e.target.value) })}
                  className="accent-sky-400"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="sp-caption flex justify-between text-[var(--ink-secondary)]">
                  {t.steps} <span className="font-mono-data text-[var(--ink-primary)]">{config.steps.toLocaleString()}</span>
                </span>
                <input
                  type="range" min={0} max={20000} step={100} value={config.steps}
                  onChange={(e) => patch({ steps: Number(e.target.value) })}
                  className="accent-sky-400"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="sp-caption flex justify-between text-[var(--ink-secondary)]">
                  {t.heartRate} <span className="font-mono-data text-[var(--ink-primary)]">{config.heartRate} bpm</span>
                </span>
                <input
                  type="range" min={45} max={190} value={config.heartRate}
                  onChange={(e) => patch({ heartRate: Number(e.target.value) })}
                  className="accent-sky-400"
                />
              </label>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
