import { useState } from 'react';
import { Check, Copy, Download, RotateCcw, Trash2 } from 'lucide-react';
import type { AppLanguage, ByteOrder, StudioSettings } from '../types/studio';
import type { TranslationStrings } from '../data/i18n';
import { KOTLIN_BLUEPRINT_FILES } from '../data/kotlinBlueprint';
import { triggerTextDownload } from '../engine/binaryEngine';

interface SettingsViewProps {
  t: TranslationStrings;
  settings: StudioSettings;
  onUpdateSettings: (next: StudioSettings) => void;
  onClearHistory: () => void;
  onResetAll: () => void;
}

const LANGUAGES: { id: AppLanguage; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
  { id: 'ar', label: 'العربية' },
];

export function SettingsView({
  t,
  settings,
  onUpdateSettings,
  onClearHistory,
  onResetAll,
}: SettingsViewProps) {
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [copiedPath, setCopiedPath] = useState('');
  const [resetConfirm, setResetConfirm] = useState(false);
  const [showSource, setShowSource] = useState(false);

  const surface = settings.liquidGlass ? 'liquid-glass' : 'surface-solid';
  const showDev = settings.developerMode || showSource;
  const activeFile = KOTLIN_BLUEPRINT_FILES[activeFileIdx] ?? KOTLIN_BLUEPRINT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedPath(activeFile.path);
      setTimeout(() => setCopiedPath(''), 1600);
    } catch {
      // Clipboard may be blocked in restricted frames
    }
  };

  return (
    <div className="adaptive-page max-w-[1320px] mx-auto flex flex-col gap-6">
      <div>
        <h1 className="font-display sp-title font-semibold tracking-tight text-[var(--ink-primary)]">
          {t.settingsTitle}
        </h1>
        <p className="sp-caption text-[var(--ink-secondary)] mt-1">
          Offline-first preferences · Adaptive phone/tablet scaling · Android Kotlin & GitHub Actions CI/CD
        </p>
      </div>

      {/* Top Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 adaptive-gap">
        {/* Language */}
        <section className={`${surface} adaptive-card flex flex-col gap-4`}>
          <div>
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              {t.language}
            </h2>
            <p className="sp-caption text-[var(--ink-muted)] mt-1">
              Top and bottom navigation remain strictly LTR in every language.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, language: lang.id })}
                className={`min-h-[42px] rounded-lg sp-caption font-medium transition-colors ${
                  settings.language === lang.id
                    ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </section>

        {/* Appearance */}
        <section className={`${surface} adaptive-card flex flex-col gap-3`}>
          <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
            {t.appearance}
          </h2>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, darkMode: !settings.darkMode })}
            className="min-h-[46px] px-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-between sp-caption"
          >
            <span className="text-[var(--ink-primary)] font-medium">{t.darkMode}</span>
            <span className="font-mono-data text-[var(--accent)]">
              {settings.darkMode ? 'ON' : 'OFF'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, liquidGlass: !settings.liquidGlass })}
            className="min-h-[46px] px-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-between sp-caption"
          >
            <span className="text-[var(--ink-primary)] font-medium">{t.liquidGlass}</span>
            <span className="font-mono-data text-[var(--accent)]">
              {settings.liquidGlass ? 'ON' : 'OFF'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, developerMode: !settings.developerMode })}
            className="min-h-[46px] px-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-start sp-caption"
          >
            <span className="min-w-0">
              <span className="text-[var(--ink-primary)] font-medium block">{t.devMode}</span>
              <span className="text-[11px] text-[var(--ink-muted)] block">{t.devModeHint}</span>
            </span>
            <span className="font-mono-data text-[var(--accent)] shrink-0">
              {settings.developerMode ? 'ON' : 'OFF'}
            </span>
          </button>
        </section>

        {/* Defaults & Local Storage */}
        <section className={`${surface} adaptive-card flex flex-col gap-3 md:col-span-2 lg:col-span-1`}>
          <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
            {t.defaultByteOrder}
          </h2>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
            {(['LE', 'BE'] as ByteOrder[]).map((order) => (
              <button
                key={order}
                type="button"
                onClick={() => onUpdateSettings({ ...settings, defaultByteOrder: order })}
                className={`min-h-[40px] rounded-lg sp-caption font-medium transition-colors ${
                  settings.defaultByteOrder === order
                    ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                {order === 'LE' ? 'Little-Endian' : 'Big-Endian'}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClearHistory}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] sp-caption flex items-center justify-center gap-1.5 hover:text-[var(--ink-primary)]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.clearStorage}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!resetConfirm) {
                  setResetConfirm(true);
                  setTimeout(() => setResetConfirm(false), 3000);
                  return;
                }
                onResetAll();
                setResetConfirm(false);
              }}
              className={`min-h-[40px] px-3 rounded-xl border sp-caption flex items-center justify-center gap-1.5 ${
                resetConfirm
                  ? 'bg-rose-500/20 border-rose-500 text-rose-300 font-semibold'
                  : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-rose-400'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {resetConfirm ? 'Confirm Reset' : t.resetDefaults}
            </button>
          </div>
        </section>
      </div>

      {!settings.developerMode && (
        <button
          type="button"
          onClick={() => setShowSource((v) => !v)}
          className={`${surface} min-h-[42px] px-4 rounded-xl sp-caption font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] self-start`}
        >
          {showSource ? t.hideTechnical : t.showTechnical}
        </button>
      )}

      {/* GitHub Secrets Checklist for Automated APK Releases (Developer Mode) */}
      {showDev && (
      <>
      <section className={`${surface} adaptive-card flex flex-col gap-3`}>
        <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
          Automated GitHub Release CI/CD Secrets
        </h2>
        <p className="sp-caption text-[var(--ink-secondary)]">
          Workflow <span className="font-mono-data text-[var(--ink-primary)]">.github/workflows/android-release.yml</span> is configured in this repository. Add these four secrets under <strong>Repository Settings → Secrets and variables → Actions</strong> to build, sign, rename (<span className="font-mono-data">RS4_Studio.vx.x.x.apk</span>), publish only the latest release, prune old workflow runs, and support seamless in-place updates:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {[
            ['KEYSTORE_BASE64', 'Single-line base64 of your persistent release .jks keystore'],
            ['KEYSTORE_PASSWORD', 'Password for the release keystore file'],
            ['KEY_ALIAS', 'Signing key alias inside the keystore'],
            ['KEY_PASSWORD', 'Password for the signing key alias'],
          ].map(([key, desc]) => (
            <div
              key={key}
              className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]"
            >
              <div className="font-mono-data text-xs font-semibold text-[var(--accent)]">{key}</div>
              <p className="sp-caption text-[var(--ink-muted)] mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Kotlin / Jetpack Compose / Responsive dimens.xml Blueprint Viewer */}
      <section className={`${surface} adaptive-card flex flex-col gap-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              {t.kotlinBlueprint}
            </h2>
            <p className="sp-caption text-[var(--ink-muted)] mt-0.5">{activeFile.summary}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[38px] px-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--ink-primary)] sp-caption flex items-center gap-1.5"
            >
              {copiedPath === activeFile.path ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPath === activeFile.path ? t.copied : t.copyCode}
            </button>
            <button
              type="button"
              onClick={() =>
                triggerTextDownload(
                  activeFile.content,
                  activeFile.path.split('/').pop() || 'blueprint.kt'
                )
              }
              className="min-h-[38px] px-3.5 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold sp-caption flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              {t.downloadFile}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 studio-scroll">
          {KOTLIN_BLUEPRINT_FILES.map((file, idx) => (
            <button
              key={file.path}
              type="button"
              onClick={() => setActiveFileIdx(idx)}
              className={`min-h-[38px] px-3.5 rounded-xl sp-caption font-medium whitespace-nowrap shrink-0 transition-colors ${
                idx === activeFileIdx
                  ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                  : 'bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {file.title}
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-black/65 border border-[var(--border-subtle)] overflow-hidden">
          <div className="px-4 py-2 border-b border-white/10 font-mono-data text-[11px] text-[var(--ink-muted)] truncate">
            {activeFile.path}
          </div>
          <pre className="p-4 overflow-auto max-h-[460px] studio-scroll font-mono-data text-[11.5px] leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </section>
      </>
      )}
    </div>
  );
}
