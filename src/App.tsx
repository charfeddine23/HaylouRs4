import { useEffect, useMemo, useState } from 'react';
import {
  Binary,
  Bluetooth,
  Home,
  LayoutGrid,
  Menu,
  Settings,
  Sliders,
  X,
} from 'lucide-react';
import type {
  DeviceProfileEntity,
  ExportRecordEntity,
  NavTab,
  SavedFaceEntity,
  StudioSettings,
  WatchFaceConfig,
  WatchFaceTemplate,
} from './types/studio';
import { I18N } from './data/i18n';
import {
  WATCH_FACE_TEMPLATES,
  createDefaultConfig,
  getTemplateById,
} from './data/watchFaceCatalog';
import { DEFAULT_DEVICE_PROFILES, DEFAULT_SETTINGS, StudioDb } from './data/storage';
import { HomeView } from './components/HomeView';
import { GalleryView } from './components/GalleryView';
import { EditorView } from './components/EditorView';
import { PatcherView } from './components/PatcherView';
import { BleView } from './components/BleView';
import { SettingsView } from './components/SettingsView';

export default function App() {
  const [settings, setSettings] = useState<StudioSettings>(() => StudioDb.getSettings());
  const [savedFaces, setSavedFaces] = useState<SavedFaceEntity[]>(() => StudioDb.getSavedFaces());
  const [exportHistory, setExportHistory] = useState<ExportRecordEntity[]>(() =>
    StudioDb.getExportHistory()
  );
  const [profiles, setProfiles] = useState<DeviceProfileEntity[]>(() => StudioDb.getProfiles());

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);

  const [activeTemplateId, setActiveTemplateId] = useState<string>(WATCH_FACE_TEMPLATES[0].id);
  const [activeConfig, setActiveConfig] = useState<WatchFaceConfig>(() =>
    createDefaultConfig(WATCH_FACE_TEMPLATES[0])
  );
  const [payloadBytes, setPayloadBytes] = useState<Uint8Array | null>(null);
  const [payloadLabel, setPayloadLabel] = useState('');

  // Smooth 1Hz live clock tick across gallery & editor
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNowDate(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Keep Tailwind .dark class in sync with settings
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    StudioDb.saveSettings(settings);
  }, [settings]);

  const t = I18N[settings.language];
  const activeTemplate = useMemo(() => getTemplateById(activeTemplateId), [activeTemplateId]);
  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === settings.activeProfileId) ?? profiles[0] ?? DEFAULT_DEVICE_PROFILES[0],
    [profiles, settings.activeProfileId]
  );

  const handleSelectTemplate = (template: WatchFaceTemplate, overrideConfig?: WatchFaceConfig) => {
    setActiveTemplateId(template.id);
    setActiveConfig(overrideConfig ?? createDefaultConfig(template));
    setActiveTab('editor');
  };

  const handleSaveFace = (cfg: WatchFaceConfig) => {
    const entity: SavedFaceEntity = {
      id: `face-${cfg.templateId}-${cfg.customName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      templateId: cfg.templateId,
      name: cfg.customName.trim() || activeTemplate.name,
      category: activeTemplate.category,
      accentColor: cfg.accentColor,
      fontWeight: cfg.fontWeight,
      is24Hour: cfg.is24Hour,
      glassOpacity: cfg.glassOpacity,
      updatedAt: Date.now(),
    };
    setSavedFaces(StudioDb.upsertSavedFace(entity));
  };

  const handleDeleteSaved = (id: string) => {
    setSavedFaces(StudioDb.deleteSavedFace(id));
  };

  const handleRecordExport = (record: ExportRecordEntity) => {
    setExportHistory(StudioDb.addExportRecord(record));
  };

  const handleSaveProfile = (profile: DeviceProfileEntity) => {
    setProfiles(StudioDb.upsertProfile(profile));
    setSettings((s) => ({ ...s, activeProfileId: profile.id }));
  };

  const handleClearHistory = () => {
    StudioDb.clearHistory();
    setExportHistory([]);
  };

  const handleResetAll = () => {
    StudioDb.resetAll();
    setSettings(DEFAULT_SETTINGS);
    setSavedFaces([]);
    setExportHistory([]);
    setProfiles(DEFAULT_DEVICE_PROFILES);
  };

  const isArabic = settings.language === 'ar';
  const navGlass = settings.liquidGlass ? 'liquid-glass' : 'surface-solid';

  const navItems: { id: NavTab; label: string; Icon: typeof LayoutGrid }[] = [
    { id: 'home', label: t.navHome, Icon: Home },
    { id: 'gallery', label: t.navGallery, Icon: LayoutGrid },
    { id: 'editor', label: t.navEditor, Icon: Sliders },
    { id: 'patcher', label: t.navPatcher, Icon: Binary },
    { id: 'ble', label: t.navBle, Icon: Bluetooth },
  ];

  return (
    <div className="aurora-canvas min-h-[100svh] flex flex-col">
      {/* FIXED LTR TOP NAVIGATION BAR (always LTR regardless of app language) */}
      <header
        dir="ltr"
        className={`${navGlass} sticky top-0 z-40 h-[var(--dimen-nav-height)] px-4 sm:px-6 flex items-center justify-between gap-4 border-x-0 border-t-0`}
      >
        {/* Left Zone: Drawer toggle (mobile) + single-line Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation menu"
            className="min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-white/5 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display font-bold text-base sm:text-lg tracking-tight text-[var(--ink-primary)] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </button>
        </div>

        {/* Center Zone: Clean single-line links on tablet/desktop (sw600dp+) */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {navItems.map(({ id, label }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  active
                    ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Right Zone: Settings Action (always accessible top-right) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            aria-label={t.navSettings}
            className={`min-h-[40px] px-3 sm:px-3.5 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab === 'settings'
                ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-white/5'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">{t.navSettings}</span>
          </button>
        </div>
      </header>

      {/* Left Quick Menu Drawer (always LTR) */}
      {menuOpen && (
        <div dir="ltr" className="fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <aside className={`${navGlass} relative z-10 w-72 max-w-[82vw] h-full p-5 flex flex-col gap-6 border-y-0 border-l-0`}>
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-lg text-[var(--ink-primary)]">{t.brand}</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {[...navItems, { id: 'settings' as NavTab, label: t.navSettings, Icon: Settings }].map(
                ({ id, label, Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActiveTab(id);
                        setMenuOpen(false);
                      }}
                      className={`min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-white/5'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  );
                }
              )}
            </div>
            <div className="mt-auto pt-4 border-t border-[var(--border-subtle)] sp-caption text-[var(--ink-muted)]">
              Haylou RS4 Plus (LS11) · 368 × 448 AMOLED
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area — follows active language direction (RTL for Arabic, LTR for EN/FR) */}
      <main
        dir={isArabic ? 'rtl' : 'ltr'}
        className={`flex-1 pb-24 md:pb-10 ${isArabic ? 'arabic-font' : ''}`}
      >
        {activeTab === 'home' && (
          <HomeView
            t={t}
            nowDate={nowDate}
            liquidGlass={settings.liquidGlass}
            activeTemplate={activeTemplate}
            activeConfig={activeConfig}
            onNavigate={setActiveTab}
            onSelectTemplate={handleSelectTemplate}
          />
        )}
        {activeTab === 'gallery' && (
          <GalleryView
            t={t}
            nowDate={nowDate}
            liquidGlass={settings.liquidGlass}
            activeTemplateId={activeTemplateId}
            savedFaces={savedFaces}
            onSelectTemplate={handleSelectTemplate}
            onDeleteSaved={handleDeleteSaved}
          />
        )}
        {activeTab === 'editor' && (
          <EditorView
            t={t}
            template={activeTemplate}
            config={activeConfig}
            nowDate={nowDate}
            liquidGlass={settings.liquidGlass}
            developerMode={settings.developerMode}
            onChangeConfig={setActiveConfig}
            onSaveFace={handleSaveFace}
            onOpenPatcher={() => setActiveTab('patcher')}
          />
        )}
        {activeTab === 'patcher' && (
          <PatcherView
            t={t}
            template={activeTemplate}
            config={activeConfig}
            nowDate={nowDate}
            liquidGlass={settings.liquidGlass}
            developerMode={settings.developerMode}
            defaultByteOrder={settings.defaultByteOrder}
            exportHistory={exportHistory}
            onRecordExport={handleRecordExport}
            onPayloadReady={(bytes, label) => {
              setPayloadBytes(bytes);
              setPayloadLabel(label);
            }}
          />
        )}
        {activeTab === 'ble' && (
          <BleView
            t={t}
            liquidGlass={settings.liquidGlass}
            developerMode={settings.developerMode}
            profiles={profiles}
            activeProfile={activeProfile}
            payloadBytes={payloadBytes}
            payloadLabel={payloadLabel}
            onSelectProfile={(id) => setSettings((s) => ({ ...s, activeProfileId: id }))}
            onSaveProfile={handleSaveProfile}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            t={t}
            settings={settings}
            onUpdateSettings={setSettings}
            onClearHistory={handleClearHistory}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      {/* FIXED LTR BOTTOM NAVIGATION BAR (Mobile <768px — always LTR regardless of app language) */}
      <nav
        dir="ltr"
        aria-label="Mobile bottom navigation"
        className={`${navGlass} md:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 h-16 pb-safe border-x-0 border-b-0`}
      >
        {navItems.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
