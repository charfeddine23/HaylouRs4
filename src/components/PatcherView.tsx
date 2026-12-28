import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileUp, ShieldCheck, Layers } from 'lucide-react';
import type {
  ByteOrder,
  ExportRecordEntity,
  WatchFaceConfig,
  WatchFaceTemplate,
} from '../types/studio';
import type { TranslationStrings } from '../data/i18n';
import { WATCH_HEIGHT, WATCH_WIDTH } from '../data/watchFaceCatalog';
import { renderWatchFace } from '../engine/watchFaceRenderer';
import {
  RGB565_PAYLOAD_BYTES,
  buildSampleRs4Bin,
  computeSha256Hex,
  decodeRgb565ToImageData,
  encodeImageDataToRgb565,
  formatHexOffset,
  parseHexOffset,
  patchBinarySafely,
  triggerBinaryDownload,
} from '../engine/binaryEngine';

interface PatcherViewProps {
  t: TranslationStrings;
  template: WatchFaceTemplate;
  config: WatchFaceConfig;
  nowDate: Date;
  liquidGlass: boolean;
  developerMode: boolean;
  defaultByteOrder: ByteOrder;
  exportHistory: ExportRecordEntity[];
  onRecordExport: (record: ExportRecordEntity) => void;
  onPayloadReady?: (bytes: Uint8Array, label: string) => void;
}

const BYTES_PER_ROW = 16;
const VISIBLE_ROWS = 28;

export function PatcherView({
  t,
  template,
  config,
  nowDate,
  liquidGlass,
  developerMode,
  defaultByteOrder,
  exportHistory,
  onRecordExport,
  onPayloadReady,
}: PatcherViewProps) {
  const [byteOrder, setByteOrder] = useState<ByteOrder>(defaultByteOrder);
  const [dither, setDither] = useState(true);
  const [payload, setPayload] = useState<Uint8Array | null>(null);
  const [payloadSha, setPayloadSha] = useState('');

  const [templateFileName, setTemplateFileName] = useState('');
  const [templateBytes, setTemplateBytes] = useState<Uint8Array | null>(null);
  const [originalSha, setOriginalSha] = useState('');

  const [offsetInput, setOffsetInput] = useState('0x000040');
  const [jumpInput, setJumpInput] = useState('0x000000');
  const [hexStartRow, setHexStartRow] = useState(0);

  const [patchedBytes, setPatchedBytes] = useState<Uint8Array | null>(null);
  const [backupBytes, setBackupBytes] = useState<Uint8Array | null>(null);
  const [patchedSha, setPatchedSha] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showTech, setShowTech] = useState(false);

  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const decodedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const surface = liquidGlass ? 'liquid-glass' : 'surface-solid';
  const showDev = developerMode || showTech;

  // Render active face & encode real RGB565 whenever face, byteOrder, or dithering changes
  useEffect(() => {
    const srcCanvas = sourceCanvasRef.current;
    const decCanvas = decodedCanvasRef.current;
    if (!srcCanvas || !decCanvas) return;
    const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    const dCtx = decCanvas.getContext('2d');
    if (!sCtx || !dCtx) return;

    renderWatchFace(sCtx, template, config, nowDate);
    const imgData = sCtx.getImageData(0, 0, WATCH_WIDTH, WATCH_HEIGHT);
    const encoded = encodeImageDataToRgb565(imgData, byteOrder, dither);
    setPayload(encoded);
    onPayloadReady?.(encoded, `${config.customName.replace(/\s+/g, '_')}_${byteOrder}.rgb565`);

    const roundTrip = decodeRgb565ToImageData(encoded, WATCH_WIDTH, WATCH_HEIGHT, byteOrder);
    dCtx.putImageData(roundTrip, 0, 0);

    let active = true;
    computeSha256Hex(encoded).then((hash) => {
      if (active) setPayloadSha(hash);
    });
    return () => {
      active = false;
    };
  }, [template, config, byteOrder, dither]);

  const parsedPatchOffset = parseHexOffset(offsetInput);
  const activeHexBytes = patchedBytes ?? templateBytes;
  const totalRows = activeHexBytes ? Math.ceil(activeHexBytes.length / BYTES_PER_ROW) : 0;

  const hexRows = useMemo(() => {
    if (!activeHexBytes) return [];
    const safeStart = Math.max(0, Math.min(hexStartRow, Math.max(0, totalRows - VISIBLE_ROWS)));
    const rows: { offset: number; bytes: Uint8Array }[] = [];
    for (let r = safeStart; r < Math.min(totalRows, safeStart + VISIBLE_ROWS); r++) {
      const off = r * BYTES_PER_ROW;
      rows.push({
        offset: off,
        bytes: activeHexBytes.subarray(off, Math.min(activeHexBytes.length, off + BYTES_PER_ROW)),
      });
    }
    return rows;
  }, [activeHexBytes, hexStartRow, totalRows]);

  const handleLoadSampleBin = async () => {
    setErrorMsg('');
    const sample = buildSampleRs4Bin();
    setTemplateBytes(sample);
    setTemplateFileName('sample_ls11_container.bin');
    setPatchedBytes(null);
    setBackupBytes(null);
    setPatchedSha('');
    setOffsetInput('0x000040');
    setHexStartRow(0);
    setOriginalSha(await computeSha256Hex(sample));
  };

  const handleUploadBin = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    const buf = new Uint8Array(await file.arrayBuffer());
    setTemplateBytes(buf);
    setTemplateFileName(file.name);
    setPatchedBytes(null);
    setBackupBytes(null);
    setPatchedSha('');
    setHexStartRow(0);
    setOriginalSha(await computeSha256Hex(buf));
    e.target.value = '';
  };

  const handleExportRaw = async () => {
    if (!payload) return;
    const slug = config.customName.toLowerCase().replace(/[^a-z0-9]+/g, '_') || template.id;
    const fileName = `${slug}_368x448_${byteOrder}.rgb565.bin`;
    triggerBinaryDownload(payload, fileName);
    const sha = await computeSha256Hex(payload);
    onRecordExport({
      id: `exp-${Date.now()}`,
      fileName,
      faceName: config.customName,
      mode: 'raw_rgb565',
      byteOrder,
      payloadBytes: payload.length,
      patchOffsetHex: 'N/A',
      originalSha256: sha,
      patchedSha256: sha,
      dithered: dither,
      createdAt: Date.now(),
    });
  };

  const handleApplyPatch = async () => {
    setErrorMsg('');
    if (!templateBytes || !payload) {
      setErrorMsg('Load a reference .bin template (or sample container) first.');
      return;
    }
    try {
      const { backup, patched } = patchBinarySafely(templateBytes, payload, parsedPatchOffset);
      const newSha = await computeSha256Hex(patched);
      setBackupBytes(backup);
      setPatchedBytes(patched);
      setPatchedSha(newSha);
      setHexStartRow(Math.floor(parsedPatchOffset / BYTES_PER_ROW));
      onRecordExport({
        id: `patch-${Date.now()}`,
        fileName: `${templateFileName.replace(/\.bin$/i, '')}_patched.bin`,
        faceName: config.customName,
        mode: 'patched_bin',
        byteOrder,
        payloadBytes: payload.length,
        patchOffsetHex: formatHexOffset(parsedPatchOffset),
        originalSha256: originalSha,
        patchedSha256: newSha,
        dithered: dither,
        createdAt: Date.now(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to patch template.');
    }
  };

  const handleJump = () => {
    const val = parseHexOffset(jumpInput);
    if (!Number.isNaN(val) && activeHexBytes) {
      const clamped = Math.min(val, activeHexBytes.length - 1);
      setHexStartRow(Math.floor(clamped / BYTES_PER_ROW));
    }
  };

  return (
    <div className="adaptive-page max-w-[1400px] mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display sp-title font-semibold tracking-tight text-[var(--ink-primary)]">
            {t.patcherTitle}
          </h1>
          <p className="sp-caption text-[var(--ink-secondary)] mt-1">
            {showDev
              ? `${config.customName} · 368 × 448 · ${RGB565_PAYLOAD_BYTES.toLocaleString()} bytes RGB565`
              : `${config.customName} · ${Math.round(RGB565_PAYLOAD_BYTES / 1024)} KB`}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportRaw}
          className="min-h-[42px] px-4 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold sp-caption flex items-center justify-center gap-2 hover:opacity-90 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          {t.exportRgb565}
        </button>
      </div>

      {/* Top Adaptive Row: Visual Comparison + Encoding & Patch Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 adaptive-gap items-stretch">
        {/* Source vs RGB565 Round-Trip Comparison */}
        <section className={`${surface} adaptive-card lg:col-span-5 flex flex-col gap-4`}>
          <div className="flex items-center justify-between">
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              16-Bit Color Check
            </h2>
            <span className="sp-caption font-mono-data text-[var(--ink-muted)]">
              {byteOrder} · {dither ? 'Dithered' : 'Nearest'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5 items-center">
              <div className="w-full max-w-[180px] aspect-[368/448] overflow-hidden rounded-[22px] bg-black border border-white/15">
                <canvas
                  ref={sourceCanvasRef}
                  width={WATCH_WIDTH}
                  height={WATCH_HEIGHT}
                  className="w-full h-full block"
                />
              </div>
              <span className="sp-caption text-[var(--ink-muted)]">{t.compareSource}</span>
            </div>
            <div className="flex flex-col gap-1.5 items-center">
              <div className="w-full max-w-[180px] aspect-[368/448] overflow-hidden rounded-[22px] bg-black border border-white/15">
                <canvas
                  ref={decodedCanvasRef}
                  width={WATCH_WIDTH}
                  height={WATCH_HEIGHT}
                  className="w-full h-full block"
                />
              </div>
              <span className="sp-caption text-[var(--ink-muted)]">{t.compareRgb565}</span>
            </div>
          </div>
          {showDev && (
            <div className="pt-2 border-t border-[var(--border-subtle)] sp-caption font-mono-data text-[var(--ink-muted)] break-all">
              Payload SHA-256: {payloadSha ? `${payloadSha.slice(0, 24)}…${payloadSha.slice(-8)}` : 'computing…'}
            </div>
          )}
        </section>

        {/* Encoding, Template Loading & Safe Patching */}
        <section className={`${surface} adaptive-card lg:col-span-7 flex flex-col gap-5 justify-between`}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="sp-caption font-medium text-[var(--ink-secondary)]">{t.byteOrder}</span>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                  {(['LE', 'BE'] as ByteOrder[]).map((order) => (
                    <button
                      key={order}
                      type="button"
                      onClick={() => setByteOrder(order)}
                      className={`min-h-[36px] px-3.5 rounded-lg sp-caption font-medium transition-colors ${
                        byteOrder === order
                          ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {order === 'LE' ? t.littleEndian : t.bigEndian}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDither((d) => !d)}
                className={`min-h-[40px] px-4 rounded-xl sp-caption font-medium transition-colors mt-4 sm:mt-0 ${
                  dither
                    ? 'bg-[var(--accent)] text-slate-950 font-semibold'
                    : 'bg-[var(--surface-elevated)] text-[var(--ink-secondary)]'
                }`}
              >
                {t.dithering}: {dither ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <input
                ref={fileInputRef}
                type="file"
                accept=".bin,.wf,.dat,application/octet-stream"
                onChange={handleUploadBin}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--ink-primary)] sp-caption font-medium flex items-center justify-center gap-2 hover:border-[var(--accent)]"
              >
                <FileUp className="w-4 h-4" />
                {t.loadBinTemplate}
              </button>
              <button
                type="button"
                onClick={handleLoadSampleBin}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--ink-primary)] sp-caption font-medium flex items-center justify-center gap-2 hover:border-[var(--accent)]"
              >
                <Layers className="w-4 h-4" />
                {t.loadSampleBin}
              </button>
            </div>

            {templateBytes && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-2 border-t border-[var(--border-subtle)]">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="sp-caption text-[var(--ink-secondary)]">
                    {t.patchOffset} · {templateFileName} ({templateBytes.length.toLocaleString()} bytes)
                  </span>
                  <input
                    type="text"
                    value={offsetInput}
                    onChange={(e) => setOffsetInput(e.target.value)}
                    placeholder="0x000040"
                    className="h-11 px-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleApplyPatch}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold sp-caption flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {t.applyPatch}
                </button>
              </div>
            )}

            {errorMsg && (
              <p className="sp-caption text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}
          </div>

          {/* SHA-256 Verification & Safe Downloads */}
          {(showDev || (patchedBytes && backupBytes)) && (
            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col gap-3">
              {showDev && (
                <>
                  <span className="sp-caption font-semibold text-[var(--ink-secondary)]">{t.checksumTitle}</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sp-caption font-mono-data">
                    <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                      <span className="text-[var(--ink-muted)] block mb-0.5">Original Template</span>
                      <span className="text-[var(--ink-primary)] break-all">
                        {originalSha ? `${originalSha.slice(0, 20)}…${originalSha.slice(-10)}` : '—'}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                      <span className="text-[var(--ink-muted)] block mb-0.5">Patched Output</span>
                      <span className="text-emerald-400 break-all">
                        {patchedSha ? `${patchedSha.slice(0, 20)}…${patchedSha.slice(-10)}` : '—'}
                      </span>
                    </div>
                  </div>
                </>
              )}

              {patchedBytes && backupBytes && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      triggerBinaryDownload(
                        patchedBytes,
                        `${templateFileName.replace(/\.bin$/i, '')}_patched.bin`
                      )
                    }
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold sp-caption flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    {t.downloadPatched}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerBinaryDownload(
                        backupBytes,
                        `${templateFileName.replace(/\.bin$/i, '')}_backup.bin`
                      )
                    }
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--ink-primary)] font-medium sp-caption flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    {t.downloadBackup}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {!developerMode && (
        <button
          type="button"
          onClick={() => setShowTech((v) => !v)}
          className={`${surface} min-h-[42px] px-4 rounded-xl sp-caption font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] self-start`}
        >
          {showTech ? t.hideTechnical : t.showTechnical}
        </button>
      )}

      {/* Virtualized Hex Inspector (Developer Mode) */}
      {showDev && (
      <section className={`${surface} adaptive-card flex flex-col gap-4`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              {t.hexInspector}
            </h2>
            <p className="sp-caption text-[var(--ink-muted)]">
              {activeHexBytes
                ? `${templateFileName} · ${totalRows.toLocaleString()} rows · Header (0x00–0x3F) & patch region highlighted`
                : 'Load a .bin template or sample container above to inspect offsets and headers.'}
            </p>
          </div>
          {activeHexBytes && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder={t.jumpOffset}
                className="h-9 w-36 px-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-xs text-[var(--ink-primary)]"
              />
              <button
                type="button"
                onClick={handleJump}
                className="h-9 px-3 rounded-lg bg-[var(--accent)] text-slate-950 font-semibold text-xs whitespace-nowrap"
              >
                {t.jump}
              </button>
            </div>
          )}
        </div>

        {activeHexBytes ? (
          <div className="flex flex-col gap-2">
            <div className="overflow-x-auto rounded-xl bg-black/55 border border-[var(--border-subtle)] studio-scroll">
              <table className="w-full text-left font-mono-data text-[11px] sm:text-xs min-w-[640px]">
                <thead className="border-b border-white/10 text-[var(--ink-muted)]">
                  <tr>
                    <th className="py-2 px-3 w-24">Offset</th>
                    <th className="py-2 px-2">00 01 02 03 04 05 06 07  08 09 0A 0B 0C 0D 0E 0F</th>
                    <th className="py-2 px-3 w-44">ASCII</th>
                  </tr>
                </thead>
                <tbody>
                  {hexRows.map(({ offset, bytes }) => {
                    const inHeader = offset < 64;
                    const inPatch =
                      !Number.isNaN(parsedPatchOffset) &&
                      offset + 15 >= parsedPatchOffset &&
                      offset < parsedPatchOffset + RGB565_PAYLOAD_BYTES;
                    const hexStr = Array.from(bytes)
                      .map((b, idx) => {
                        const s = b.toString(16).toUpperCase().padStart(2, '0');
                        return idx === 7 ? `${s} ` : s;
                      })
                      .join(' ');
                    const ascii = Array.from(bytes)
                      .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
                      .join('');
                    return (
                      <tr
                        key={offset}
                        className={`border-b border-white/[0.04] ${
                          inHeader
                            ? 'bg-amber-500/10 text-amber-200'
                            : inPatch && patchedBytes
                            ? 'bg-sky-500/10 text-sky-100'
                            : 'text-slate-300'
                        }`}
                      >
                        <td className="py-1 px-3 text-[var(--ink-muted)]">{formatHexOffset(offset)}</td>
                        <td className="py-1 px-2 whitespace-pre">{hexStr}</td>
                        <td className="py-1 px-3 whitespace-pre text-slate-400">{ascii}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-3 sp-caption text-[var(--ink-muted)]">
              <button
                type="button"
                disabled={hexStartRow <= 0}
                onClick={() => setHexStartRow((r) => Math.max(0, r - VISIBLE_ROWS))}
                className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] disabled:opacity-40"
              >
                Prev
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(0, totalRows - VISIBLE_ROWS)}
                value={hexStartRow}
                onChange={(e) => setHexStartRow(Number(e.target.value))}
                className="flex-1 accent-sky-400"
              />
              <button
                type="button"
                disabled={hexStartRow >= totalRows - VISIBLE_ROWS}
                onClick={() => setHexStartRow((r) => Math.min(Math.max(0, totalRows - VISIBLE_ROWS), r + VISIBLE_ROWS))}
                className="px-3 py-1.5 rounded-lg bg-[var(--surface-elevated)] disabled:opacity-40"
              >
                Next
              </button>
              <span className="font-mono-data whitespace-nowrap">
                {formatHexOffset(hexStartRow * BYTES_PER_ROW)}
              </span>
            </div>
          </div>
        ) : (
          <div className="py-10 text-center rounded-xl bg-[var(--surface-elevated)] border border-dashed border-[var(--border-specular)]">
            <p className="sp-caption text-[var(--ink-muted)]">No .bin loaded yet.</p>
            <button
              type="button"
              onClick={handleLoadSampleBin}
              className="mt-3 min-h-[38px] px-4 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold sp-caption"
            >
              {t.loadSampleBin}
            </button>
          </div>
        )}
      </section>
      )}

      {/* Export History (Room mirror) */}
      <section className={`${surface} adaptive-card flex flex-col gap-3`}>
        <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
          {t.exportHistory}
        </h2>
        {exportHistory.length === 0 ? (
          <p className="sp-caption text-[var(--ink-muted)]">{t.noExports}</p>
        ) : (
          <div className="overflow-x-auto studio-scroll">
            <table className="w-full text-left text-xs min-w-[480px]">
              <thead className="text-[var(--ink-muted)] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="py-2 pr-3 font-medium">File</th>
                  <th className="py-2 px-3 font-medium">Face</th>
                  {showDev && <th className="py-2 px-3 font-medium">Order</th>}
                  {showDev && <th className="py-2 px-3 font-medium">Offset</th>}
                  <th className="py-2 px-3 font-medium">Size</th>
                  {showDev && <th className="py-2 pl-3 font-medium">SHA-256</th>}
                </tr>
              </thead>
              <tbody>
                {exportHistory.map((rec) => (
                  <tr key={rec.id} className="border-b border-[var(--border-subtle)]">
                    <td className="py-2.5 pr-3 text-[var(--ink-primary)]">{rec.fileName}</td>
                    <td className="py-2.5 px-3 text-[var(--ink-secondary)]">{rec.faceName}</td>
                    {showDev && <td className="py-2.5 px-3 font-mono-data text-[var(--ink-secondary)]">{rec.byteOrder}</td>}
                    {showDev && <td className="py-2.5 px-3 font-mono-data text-[var(--ink-secondary)]">{rec.patchOffsetHex}</td>}
                    <td className="py-2.5 px-3 text-[var(--ink-secondary)]">
                      {showDev ? `${rec.payloadBytes.toLocaleString()} B` : `${Math.round(rec.payloadBytes / 1024)} KB`}
                    </td>
                    {showDev && (
                      <td className="py-2.5 pl-3 font-mono-data text-[var(--ink-muted)]">
                        {rec.patchedSha256.slice(0, 14)}…
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
