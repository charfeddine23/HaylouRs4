import { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import type {
  FaceCategory,
  SavedFaceEntity,
  WatchFaceConfig,
  WatchFaceTemplate,
} from '../types/studio';
import type { TranslationStrings } from '../data/i18n';
import {
  CATEGORY_ORDER,
  WATCH_FACE_TEMPLATES,
  createDefaultConfig,
  getTemplateById,
} from '../data/watchFaceCatalog';
import { WatchFaceCanvas } from './WatchFaceCanvas';

interface GalleryViewProps {
  t: TranslationStrings;
  nowDate: Date;
  liquidGlass: boolean;
  activeTemplateId: string;
  savedFaces: SavedFaceEntity[];
  onSelectTemplate: (template: WatchFaceTemplate, overrideConfig?: WatchFaceConfig) => void;
  onDeleteSaved: (id: string) => void;
}

export function GalleryView({
  t,
  nowDate,
  liquidGlass,
  activeTemplateId,
  savedFaces,
  onSelectTemplate,
  onDeleteSaved,
}: GalleryViewProps) {
  const [category, setCategory] = useState<FaceCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WATCH_FACE_TEMPLATES.filter((face) => {
      if (category !== 'all' && face.category !== category) return false;
      if (!q) return true;
      return (
        face.name.toLowerCase().includes(q) ||
        face.summary.toLowerCase().includes(q) ||
        t.categories[face.category].toLowerCase().includes(q) ||
        String(face.index).includes(q)
      );
    });
  }, [category, query, t.categories]);

  const cardSurface = liquidGlass ? 'liquid-glass' : 'surface-solid';

  // Freeze thumbnail configs once per template so canvases repaint only when clock changes
  const defaultConfigs = useMemo(() => {
    const map: Record<string, WatchFaceConfig> = {};
    for (const tpl of WATCH_FACE_TEMPLATES) {
      map[tpl.id] = createDefaultConfig(tpl);
    }
    return map;
  }, []);

  return (
    <div className="adaptive-page flex flex-col gap-6 max-w-[1440px] mx-auto">
      {/* Header & Search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display sp-title font-semibold tracking-tight text-[var(--ink-primary)] text-balance">
            {t.brand}
          </h1>
          <p className="sp-caption mt-1.5 text-[var(--ink-secondary)]">
            Haylou RS4 Plus (LS11) · 368 × 448 AMOLED · {filtered.length} {t.facesCount}
          </p>
        </div>

        <label className={`${cardSurface} flex items-center gap-2.5 rounded-xl px-3.5 h-11 w-full md:w-72 transition-colors focus-within:border-[var(--accent)]`}>
          <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchFaces}
            className="w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
        </label>
      </div>

      {/* Category Filter Bar */}
      <div
        role="tablist"
        aria-label="Watch face categories"
        className="flex items-center gap-2 overflow-x-auto pb-1 studio-scroll"
      >
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`min-h-[40px] px-4 rounded-xl sp-caption font-medium whitespace-nowrap shrink-0 transition-colors ${
            category === 'all'
              ? 'bg-[var(--accent)] text-slate-950 font-semibold'
              : `${cardSurface} text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]`
          }`}
        >
          {t.allCategories}
        </button>
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`min-h-[40px] px-4 rounded-xl sp-caption font-medium whitespace-nowrap shrink-0 transition-colors ${
              category === cat
                ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                : `${cardSurface} text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]`
            }`}
          >
            {t.categories[cat]}
          </button>
        ))}
      </div>

      {/* Saved Custom Faces Row */}
      {savedFaces.length > 0 && category === 'all' && !query && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              {t.savedFaces}
            </h2>
            <span className="sp-caption font-mono-data text-[var(--ink-muted)]">
              {savedFaces.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 adaptive-gap">
            {savedFaces.map((saved) => {
              const tpl = getTemplateById(saved.templateId);
              const cfg: WatchFaceConfig = {
                ...defaultConfigs[tpl.id],
                customName: saved.name,
                accentColor: saved.accentColor,
                fontWeight: saved.fontWeight,
                is24Hour: saved.is24Hour,
                glassOpacity: saved.glassOpacity,
              };
              return (
                <div
                  key={saved.id}
                  className={`${cardSurface} adaptive-card flex items-center gap-3.5 transition-transform duration-150 hover:-translate-y-0.5`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTemplate(tpl, cfg)}
                    className="w-16 aspect-[368/448] shrink-0 overflow-hidden rounded-[14px] border border-white/15 bg-black"
                  >
                    <WatchFaceCanvas template={tpl} config={cfg} nowDate={nowDate} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onSelectTemplate(tpl, cfg)}
                      className="text-start font-medium text-sm text-[var(--ink-primary)] hover:text-[var(--accent)] truncate block w-full"
                    >
                      {saved.name}
                    </button>
                    <p className="sp-caption text-[var(--ink-muted)] truncate mt-0.5">
                      {t.categories[saved.category]}
                    </p>
                    <p className="sp-caption font-mono-data text-[var(--ink-muted)] mt-1">
                      {saved.accentColor} · {saved.fontWeight}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSaved(saved.id)}
                    aria-label={`Delete ${saved.name}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--ink-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 50 Watch Face Adaptive Grid */}
      {filtered.length === 0 ? (
        <div className={`${cardSurface} adaptive-card text-center py-12`}>
          <p className="sp-body text-[var(--ink-secondary)]">
            No watch faces match “{query}”.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="mt-4 min-h-[40px] px-5 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold text-sm"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 adaptive-gap">
          {filtered.map((face) => {
            const isSelected = face.id === activeTemplateId;
            return (
              <button
                key={face.id}
                type="button"
                onClick={() => onSelectTemplate(face)}
                className={`${cardSurface} group text-start flex flex-col p-2.5 sm:p-3 rounded-[var(--dimen-radius-card)] transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isSelected ? 'ring-1.5 ring-[var(--accent)]' : ''
                }`}
              >
                <div className="relative w-full aspect-[368/448] overflow-hidden rounded-[22px] sm:rounded-[26px] bg-black border border-white/15">
                  <WatchFaceCanvas
                    template={face}
                    config={defaultConfigs[face.id]}
                    nowDate={nowDate}
                  />
                </div>
                <div className="pt-2.5 px-0.5 flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display font-semibold text-sm text-[var(--ink-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                      {face.name}
                    </span>
                    <span className="font-mono-data sp-caption text-[var(--ink-muted)] shrink-0">
                      {String(face.index).padStart(2, '0')}
                    </span>
                  </div>
                  <span className="sp-caption text-[var(--ink-muted)] truncate">
                    {t.categories[face.category]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
