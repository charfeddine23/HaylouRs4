import { useEffect, useRef, useState } from 'react';
import { Bluetooth, Download, Play, QrCode, Save, ShieldAlert, Square, Trash2, Zap } from 'lucide-react';
import type {
  BleState,
  DeviceProfileEntity,
  PacketLogEntry,
} from '../types/studio';
import type { TranslationStrings } from '../data/i18n';
import {
  bytesToHexLine,
  crc16Ccitt,
  parseHexByteList,
  triggerTextDownload,
} from '../engine/binaryEngine';

interface BleViewProps {
  t: TranslationStrings;
  liquidGlass: boolean;
  developerMode: boolean;
  profiles: DeviceProfileEntity[];
  activeProfile: DeviceProfileEntity;
  payloadBytes: Uint8Array | null;
  payloadLabel: string;
  onSelectProfile: (id: string) => void;
  onSaveProfile: (profile: DeviceProfileEntity) => void;
}

const STATE_ORDER: BleState[] = [
  'IDLE',
  'SCANNING',
  'CONNECTING',
  'MTU_NEGOTIATED',
  'START_FRAME',
  'SENDING_CHUNKS',
  'WAITING_ACK',
  'RETRYING',
  'COMPLETE',
];

function parseQrMac(raw: string): { mac: string | null; label: string } {
  const cleaned = raw.trim().replace(/%3A/gi, ':').replace(/%2D/gi, '-');
  const colonMatch = cleaned.match(/([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}/);
  const queryMatch = cleaned.match(/(?:mac|addr|address|bt|baddr|m)=([0-9A-Fa-f]{12})(?:[^0-9A-Fa-f]|$)/i);
  const bareMatch = cleaned.match(/\b([0-9A-Fa-f]{12})\b/);
  let mac: string | null = null;
  if (colonMatch) {
    mac = colonMatch[0].replace(/-/g, ':').toUpperCase();
  } else {
    const raw12 = queryMatch?.[1] ?? bareMatch?.[1];
    if (raw12) {
      mac = raw12.toUpperCase().match(/.{2}/g)?.join(':') ?? null;
    }
  }
  const label = /ls11/i.test(cleaned)
    ? 'Haylou RS4 Plus (LS11)'
    : /rs4/i.test(cleaned)
    ? 'Haylou RS4 Plus'
    : 'Haylou Watch (QR)';
  return { mac, label };
}

function nowStamp(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(
    d.getSeconds()
  ).padStart(2, '0')}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

export function BleView({
  t,
  liquidGlass,
  developerMode,
  profiles,
  activeProfile,
  payloadBytes,
  payloadLabel,
  onSelectProfile,
  onSaveProfile,
}: BleViewProps) {
  const [draft, setDraft] = useState<DeviceProfileEntity>(activeProfile);
  const [dryRun, setDryRun] = useState(true);
  const [bleState, setBleState] = useState<BleState>('IDLE');
  const [connectedName, setConnectedName] = useState('');
  const [negotiatedMtu, setNegotiatedMtu] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [chunkSeq, setChunkSeq] = useState(0);
  const [totalChunks, setTotalChunks] = useState(0);
  const [retries, setRetries] = useState(0);
  const [logs, setLogs] = useState<PacketLogEntry[]>([]);
  const [profileSaved, setProfileSaved] = useState(false);
  const [qrInput, setQrInput] = useState('');
  const [qrStatus, setQrStatus] = useState<string | null>(null);
  const [showTech, setShowTech] = useState(false);

  const timerRef = useRef<number | null>(null);
  const injectNackRef = useRef(false);
  const abortRef = useRef(false);

  const surface = liquidGlass ? 'liquid-glass' : 'surface-solid';
  const showDev = developerMode || showTech;
  const webBtAvailable = typeof navigator !== 'undefined' && 'bluetooth' in navigator;

  useEffect(() => {
    setDraft(activeProfile);
  }, [activeProfile]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const pushLog = (entry: Omit<PacketLogEntry, 'id' | 'timestamp'>) => {
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random()}`, timestamp: nowStamp(), ...entry },
      ...prev.slice(0, 199),
    ]);
  };

  const handleSaveDraft = () => {
    onSaveProfile(draft);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 1600);
  };

  const handleConnect = async () => {
    abortRef.current = false;
    setBleState('SCANNING');
    pushLog({
      direction: 'SYS',
      frameType: 'INFO',
      seq: 0,
      length: 0,
      crc16: '----',
      hexPreview: '',
      note: dryRun
        ? `Dry-Run scan for "${draft.deviceFilter}" (Service ${draft.serviceUuid.slice(0, 8)}…)`
        : 'Requesting Web Bluetooth device chooser…',
    });

    if (!dryRun) {
      if (!webBtAvailable) {
        setBleState('ERROR');
        pushLog({
          direction: 'SYS',
          frameType: 'INFO',
          seq: 0,
          length: 0,
          crc16: '----',
          hexPreview: '',
          note: 'Web Bluetooth API is unavailable in this browser/sandbox. Switch to Dry-Run Inspector or build the native Android app.',
        });
        return;
      }
      try {
        const nav = navigator as Navigator & {
          bluetooth: {
            requestDevice: (opts: {
              filters: { namePrefix: string }[];
              optionalServices: string[];
            }) => Promise<{ name?: string; gatt?: { connect: () => Promise<unknown> } }>;
          };
        };
        const device = await nav.bluetooth.requestDevice({
          filters: [{ namePrefix: draft.deviceFilter.slice(0, 6) || 'Haylou' }],
          optionalServices: [draft.serviceUuid],
        });
        setBleState('CONNECTING');
        await device.gatt?.connect();
        setConnectedName(device.name ?? draft.deviceFilter);
        setNegotiatedMtu(draft.mtuSize);
        setBleState('MTU_NEGOTIATED');
        pushLog({
          direction: 'SYS',
          frameType: 'MTU',
          seq: 0,
          length: draft.mtuSize,
          crc16: '----',
          hexPreview: '',
          note: `Connected to ${device.name ?? 'LS11'} (verify characteristic UUIDs before writing).`,
        });
      } catch (err) {
        setBleState('ERROR');
        pushLog({
          direction: 'SYS',
          frameType: 'INFO',
          seq: 0,
          length: 0,
          crc16: '----',
          hexPreview: '',
          note: err instanceof Error ? err.message : 'BLE connection cancelled or failed.',
        });
      }
      return;
    }

    // Dry-run connection + MTU negotiation simulation
    timerRef.current = window.setTimeout(() => {
      if (abortRef.current) return;
      setBleState('CONNECTING');
      pushLog({
        direction: 'SYS',
        frameType: 'INFO',
        seq: 0,
        length: 0,
        crc16: '----',
        hexPreview: '',
        note: `GATT connected (Dry-Run): ${draft.deviceFilter}`,
      });
      timerRef.current = window.setTimeout(() => {
        if (abortRef.current) return;
        setConnectedName(`${draft.deviceFilter} (Dry-Run)`);
        setNegotiatedMtu(draft.mtuSize);
        setBleState('MTU_NEGOTIATED');
        pushLog({
          direction: 'SYS',
          frameType: 'MTU',
          seq: 0,
          length: draft.mtuSize,
          crc16: '----',
          hexPreview: `${draft.mtuSize.toString(16).toUpperCase().padStart(4, '0')}`,
          note: `Negotiated ATT_MTU=${draft.mtuSize} bytes (usable payload ≈ ${Math.max(16, draft.mtuSize - 10)} bytes/frame)`,
        });
      }, 360);
    }, 340);
  };

  const handleQrLink = (raw = qrInput) => {
    if (!raw.trim()) return;
    const parsed = parseQrMac(raw);
    pushLog({
      direction: 'SYS',
      frameType: 'INFO',
      seq: 0,
      length: raw.length,
      crc16: '----',
      hexPreview: '',
      note: parsed.mac
        ? `QR decoded MAC ${parsed.mac} (${parsed.label})`
        : `QR decoded text (no MAC found): ${raw.trim().slice(0, 48)}`,
    });
    if (parsed.mac) {
      setQrStatus(`${parsed.label} · ${parsed.mac}`);
      setDraft((d) => ({ ...d, deviceFilter: parsed.label }));
      handleConnect();
    } else {
      setQrStatus('No MAC detected in QR text — switch to Android APK to scan & match via BLE.');
    }
  };

  const handleQrCamera = async () => {
    type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
      detect: (source: ImageBitmap) => Promise<{ rawValue: string }[]>;
    };
    const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!ctor || !navigator.mediaDevices?.getUserMedia) {
      setQrStatus('Live camera QR scan requires the Android APK (or paste QR/MAC below).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();
      const detector = new ctor({ formats: ['qr_code'] });
      const bitmap = await createImageBitmap(video);
      const results = await detector.detect(bitmap);
      stream.getTracks().forEach((tr) => tr.stop());
      if (results[0]?.rawValue) {
        setQrInput(results[0].rawValue);
        handleQrLink(results[0].rawValue);
      } else {
        setQrStatus('No QR code detected in frame. Try again or paste the QR text.');
      }
    } catch {
      setQrStatus('Camera unavailable — paste QR text or install the Android APK.');
    }
  };

  const handleDisconnect = () => {
    abortRef.current = true;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setConnectedName('');
    setNegotiatedMtu(null);
    setBleState('IDLE');
    setProgress(0);
    setChunkSeq(0);
    pushLog({
      direction: 'SYS',
      frameType: 'INFO',
      seq: 0,
      length: 0,
      crc16: '----',
      hexPreview: '',
      note: 'Disconnected.',
    });
  };

  const handleStartTransfer = () => {
    if (bleState === 'IDLE' || bleState === 'ERROR') {
      pushLog({
        direction: 'SYS',
        frameType: 'INFO',
        seq: 0,
        length: 0,
        crc16: '----',
        hexPreview: '',
        note: 'Connect to a device (or Dry-Run simulator) first.',
      });
      return;
    }
    abortRef.current = false;
    injectNackRef.current = false;
    setRetries(0);
    setProgress(0);
    setChunkSeq(0);

    const activePayload = payloadBytes ?? new Uint8Array(4096);
    const chunkSize = Math.max(16, (negotiatedMtu ?? draft.mtuSize) - 10);
    const realTotal = Math.ceil(activePayload.length / chunkSize);
    // Keep Dry-Run UI fast & legible by stepping through representative framed packets
    const simFrames = Math.min(realTotal, 18);
    setTotalChunks(realTotal);

    const magic = parseHexByteList(draft.headerMagicHex);
    const startCmd = parseHexByteList(draft.cmdStartHex)[0] ?? 0x01;
    const chunkCmd = parseHexByteList(draft.cmdChunkHex)[0] ?? 0x02;
    const endCmd = parseHexByteList(draft.cmdEndHex)[0] ?? 0x03;

    const startFrame = new Uint8Array(magic.length + 5);
    startFrame.set(magic, 0);
    startFrame[magic.length] = startCmd;
    new DataView(startFrame.buffer).setUint32(magic.length + 1, activePayload.length, true);
    const startCrc = crc16Ccitt(startFrame).toString(16).toUpperCase().padStart(4, '0');

    setBleState('START_FRAME');
    pushLog({
      direction: 'TX',
      frameType: 'START',
      seq: 0,
      length: startFrame.length,
      crc16: startCrc,
      hexPreview: bytesToHexLine(startFrame, 0, Math.min(16, startFrame.length)),
      note: `Begin "${payloadLabel || 'watchface.rgb565'}" (${activePayload.length.toLocaleString()} bytes, ${realTotal} total chunks)`,
    });

    let step = 0;
    const sendNext = () => {
      if (abortRef.current) return;
      if (step >= simFrames) {
        const endFrame = new Uint8Array([0xa5, endCmd, 0x00, 0x00]);
        pushLog({
          direction: 'TX',
          frameType: 'END',
          seq: realTotal,
          length: endFrame.length,
          crc16: crc16Ccitt(endFrame).toString(16).toUpperCase().padStart(4, '0'),
          hexPreview: bytesToHexLine(endFrame),
          note: 'End-of-transfer commit frame',
        });
        setProgress(100);
        setChunkSeq(realTotal);
        setBleState('COMPLETE');
        return;
      }

      const mappedSeq = Math.floor((step / Math.max(1, simFrames - 1)) * (realTotal - 1));
      const byteOffset = mappedSeq * chunkSize;
      const slice = activePayload.subarray(byteOffset, Math.min(activePayload.length, byteOffset + chunkSize));
      const frame = new Uint8Array(5 + slice.length);
      frame[0] = 0xa5;
      frame[1] = chunkCmd;
      frame[2] = (mappedSeq >> 8) & 0xff;
      frame[3] = mappedSeq & 0xff;
      frame[4] = slice.length & 0xff;
      frame.set(slice, 5);
      const crc = crc16Ccitt(frame).toString(16).toUpperCase().padStart(4, '0');

      setBleState('SENDING_CHUNKS');
      setChunkSeq(mappedSeq + 1);
      pushLog({
        direction: 'TX',
        frameType: 'CHUNK',
        seq: mappedSeq,
        length: frame.length,
        crc16: crc,
        hexPreview: bytesToHexLine(frame, 0, Math.min(18, frame.length)),
        note: `Offset 0x${byteOffset.toString(16).toUpperCase().padStart(6, '0')}`,
      });

      timerRef.current = window.setTimeout(() => {
        if (abortRef.current) return;
        setBleState('WAITING_ACK');
        if (injectNackRef.current) {
          injectNackRef.current = false;
          setRetries((r) => r + 1);
          setBleState('RETRYING');
          pushLog({
            direction: 'RX',
            frameType: 'NACK',
            seq: mappedSeq,
            length: 3,
            crc16: 'BAD0',
            hexPreview: `A5 7F ${(mappedSeq & 0xff).toString(16).toUpperCase().padStart(2, '0')}`,
            note: `Simulated ACK timeout — retrying seq #${mappedSeq}`,
          });
          timerRef.current = window.setTimeout(sendNext, 260);
          return;
        }
        pushLog({
          direction: 'RX',
          frameType: 'ACK',
          seq: mappedSeq,
          length: 3,
          crc16: '0000',
          hexPreview: `A5 00 ${(mappedSeq & 0xff).toString(16).toUpperCase().padStart(2, '0')}`,
          note: `ACK seq #${mappedSeq}`,
        });
        step++;
        setProgress(Math.round((step / simFrames) * 100));
        timerRef.current = window.setTimeout(sendNext, 120);
      }, 100);
    };

    timerRef.current = window.setTimeout(sendNext, 250);
  };

  const handleAbort = () => {
    abortRef.current = true;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setBleState('ABORTED');
    pushLog({
      direction: 'TX',
      frameType: 'ABORT',
      seq: chunkSeq,
      length: 2,
      crc16: '0000',
      hexPreview: `A5 ${draft.cmdAbortHex.replace(/^0x/i, '').toUpperCase().padStart(2, '0')}`,
      note: 'User aborted transfer',
    });
  };

  const handleExportLog = () => {
    const lines = logs
      .slice()
      .reverse()
      .map(
        (l) =>
          `[${l.timestamp}] ${l.direction} ${l.frameType} seq=${l.seq} len=${l.length} crc=${l.crc16} | ${l.hexPreview} | ${l.note}`
      )
      .join('\n');
    triggerTextDownload(lines, `rs4_ble_packet_log_${Date.now()}.txt`);
  };

  const activeStepIndex = STATE_ORDER.indexOf(bleState);

  return (
    <div className="adaptive-page max-w-[1400px] mx-auto flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display sp-title font-semibold tracking-tight text-[var(--ink-primary)]">
            {t.bleTitle}
          </h1>
          <p className="sp-caption text-[var(--ink-secondary)] mt-1">
            {showDev ? (
              <>BluetoothGatt scaffold · Chunked state machine · State: <span className="font-mono-data text-[var(--accent)]">{bleState}</span></>
            ) : (
              connectedName ? connectedName : 'Haylou RS4 Plus'
            )}
          </p>
        </div>

        {/* Dry-Run vs Live Web Bluetooth Switch (Developer Mode) */}
        {showDev && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setDryRun(true)}
              className={`min-h-[38px] px-3.5 rounded-lg sp-caption font-medium transition-colors ${
                dryRun ? 'bg-[var(--accent)] text-slate-950 font-semibold' : 'text-[var(--ink-secondary)]'
              }`}
            >
              {t.dryRunMode}
            </button>
            <button
              type="button"
              onClick={() => setDryRun(false)}
              className={`min-h-[38px] px-3.5 rounded-lg sp-caption font-medium transition-colors ${
                !dryRun ? 'bg-[var(--accent)] text-slate-950 font-semibold' : 'text-[var(--ink-secondary)]'
              }`}
            >
              {t.liveBleMode}
            </button>
          </div>
        )}
      </div>

      {/* HCI Verification Notice (Developer Mode) */}
      {showDev && (
        <div className={`${surface} rounded-2xl px-4 py-3 flex items-start gap-3`}>
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="sp-caption text-[var(--ink-secondary)] leading-relaxed">
            Default UUIDs and opcodes below are <strong className="text-[var(--ink-primary)]">configurable placeholders</strong>.
            Confirm exact Haylou RS4 Plus (LS11) values from your captured <span className="font-mono-data">btsnoop_hci.log</span> before sending real writes.
            Dry-Run mode lets you inspect every outgoing frame safely.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 adaptive-gap items-start">
        {/* Transfer State Machine & Controls */}
        <section className={`${surface} adaptive-card ${showDev ? 'lg:col-span-5' : 'lg:col-span-12'} flex flex-col gap-5`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              {showDev ? 'Transfer Console' : 'Haylou RS4 Plus'}
            </h2>
            {showDev && (
              <span className="sp-caption font-mono-data text-[var(--ink-muted)]">
                MTU {negotiatedMtu ?? '—'}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2.5 p-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-2">
              <span className="sp-caption font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[var(--accent)]" />
                {t.qrTitle}
              </span>
              <button
                type="button"
                onClick={handleQrCamera}
                className="h-8 px-3 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5" />
                {t.qrScanBtn}
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder={t.qrPlaceholder}
                className="flex-1 h-9 px-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-mono-data text-[var(--ink-primary)]"
              />
              <button
                type="button"
                onClick={() => handleQrLink()}
                className="h-9 px-3.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold"
              >
                {t.qrLinkBtn}
              </button>
            </div>
            {qrStatus && (
              <p className="text-[11px] font-mono-data text-emerald-400 break-all">{qrStatus}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {!connectedName ? (
              <button
                type="button"
                onClick={handleConnect}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-slate-950 font-semibold sp-caption flex items-center justify-center gap-2 col-span-2"
              >
                <Bluetooth className="w-4 h-4" />
                {t.scanConnect}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleStartTransfer}
                  disabled={bleState === 'SENDING_CHUNKS' || bleState === 'WAITING_ACK' || bleState === 'START_FRAME'}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold sp-caption flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  {t.startTransfer}
                </button>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="min-h-[44px] px-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--ink-primary)] font-medium sp-caption"
                >
                  {t.disconnect}
                </button>
              </>
            )}
            {showDev && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    injectNackRef.current = true;
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] sp-caption font-medium flex items-center justify-center gap-1.5 hover:text-amber-300"
                >
                  <Zap className="w-3.5 h-3.5" />
                  {t.injectNack}
                </button>
                <button
                  type="button"
                  onClick={handleAbort}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-rose-400 sp-caption font-medium flex items-center justify-center gap-1.5 hover:bg-rose-500/10"
                >
                  <Square className="w-3.5 h-3.5" />
                  {t.abort}
                </button>
              </>
            )}
          </div>

          {/* Progress */}
          {(showDev || progress > 0) && (
            <div className="flex flex-col gap-2">
              <div className="flex justify-between sp-caption">
                <span className="text-[var(--ink-secondary)]">
                  {showDev ? `Chunks: ${chunkSeq.toLocaleString()} / ${totalChunks.toLocaleString()}` : connectedName || 'Transfer'}
                </span>
                <span className="text-[var(--ink-primary)]">{progress}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--surface-elevated)] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
              {showDev && (
                <div className="flex justify-between sp-caption text-[var(--ink-muted)] font-mono-data">
                  <span>Payload: {payloadBytes ? `${payloadBytes.length.toLocaleString()} B` : '4,096 B test'}</span>
                  <span>Retries: {retries}</span>
                </div>
              )}
            </div>
          )}

          {/* Compact State Machine Track (Developer Mode) */}
          {showDev && (
            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
              {STATE_ORDER.map((st, idx) => {
                const active = bleState === st;
                const passed = activeStepIndex > idx;
                return (
                  <div
                    key={st}
                    className={`px-2 py-1.5 rounded-lg font-mono-data text-[10px] truncate text-center border ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)] font-semibold'
                        : passed
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                        : 'bg-[var(--surface-elevated)] border-transparent text-[var(--ink-muted)]'
                    }`}
                  >
                    {st}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Configurable Device Profile & UUIDs (Developer Mode) */}
        {showDev && (
        <section className={`${surface} adaptive-card lg:col-span-7 flex flex-col gap-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
              {t.profileConfig}
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={draft.id}
                onChange={(e) => onSelectProfile(e.target.value)}
                aria-label="Select device profile"
                className="h-9 px-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)]"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.profileName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="h-9 px-3 rounded-lg bg-[var(--accent)] text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                {profileSaved ? 'Saved' : t.saveProfile}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[var(--ink-muted)]">Service UUID (configurable placeholder)</span>
              <input
                type="text"
                value={draft.serviceUuid}
                onChange={(e) => setDraft({ ...draft, serviceUuid: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[var(--ink-muted)]">Write Characteristic UUID</span>
              <input
                type="text"
                value={draft.writeCharUuid}
                onChange={(e) => setDraft({ ...draft, writeCharUuid: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[var(--ink-muted)]">Notify / ACK Characteristic UUID</span>
              <input
                type="text"
                value={draft.notifyCharUuid}
                onChange={(e) => setDraft({ ...draft, notifyCharUuid: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[var(--ink-muted)]">Target MTU (23–517)</span>
              <input
                type="number"
                min={23}
                max={517}
                value={draft.mtuSize}
                onChange={(e) => setDraft({ ...draft, mtuSize: Number(e.target.value) })}
                className="h-10 px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-[var(--ink-primary)]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[var(--ink-muted)]">Header Magic Bytes (hex)</span>
              <input
                type="text"
                value={draft.headerMagicHex}
                onChange={(e) => setDraft({ ...draft, headerMagicHex: e.target.value })}
                className="h-10 px-3 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-[var(--ink-primary)]"
              />
            </label>
            <div className="grid grid-cols-4 gap-2 sm:col-span-2">
              {(
                [
                  ['Start', 'cmdStartHex'],
                  ['Chunk', 'cmdChunkHex'],
                  ['End', 'cmdEndHex'],
                  ['Abort', 'cmdAbortHex'],
                ] as const
              ).map(([label, key]) => (
                <label key={key} className="flex flex-col gap-1">
                  <span className="text-[var(--ink-muted)]">{label}</span>
                  <input
                    type="text"
                    value={draft[key]}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="h-10 px-2.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono-data text-[var(--ink-primary)] text-center"
                  />
                </label>
              ))}
            </div>
          </div>
        </section>
        )}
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

      {/* Outgoing Packet Inspector (Developer Mode) */}
      {showDev && (
      <section className={`${surface} adaptive-card flex flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display sp-section font-semibold text-[var(--ink-primary)]">
            {t.packetInspector}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportLog}
              disabled={logs.length === 0}
              className="min-h-[36px] px-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)] flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportLog}
            </button>
            <button
              type="button"
              onClick={() => setLogs([])}
              className="min-h-[36px] px-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)] flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t.clearLog}
            </button>
          </div>
        </div>

        <div className="max-h-72 overflow-auto rounded-xl bg-black/55 border border-[var(--border-subtle)] studio-scroll">
          {logs.length === 0 ? (
            <p className="py-10 text-center sp-caption text-[var(--ink-muted)]">
              Connect and start transfer in Dry-Run mode to inspect every framed TX/RX packet.
            </p>
          ) : (
            <table className="w-full text-left font-mono-data text-[11px] min-w-[700px]">
              <thead className="sticky top-0 bg-slate-950/90 text-[var(--ink-muted)] border-b border-white/10">
                <tr>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-2">Dir</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Seq</th>
                  <th className="py-2 px-2">CRC16</th>
                  <th className="py-2 px-2">Frame Bytes</th>
                  <th className="py-2 px-3">Note</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => (
                  <tr key={entry.id} className="border-b border-white/[0.04]">
                    <td className="py-1.5 px-3 text-slate-400">{entry.timestamp}</td>
                    <td
                      className={`py-1.5 px-2 font-semibold ${
                        entry.direction === 'TX'
                          ? 'text-sky-400'
                          : entry.direction === 'RX'
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {entry.direction}
                    </td>
                    <td className="py-1.5 px-2 text-slate-200">{entry.frameType}</td>
                    <td className="py-1.5 px-2 text-slate-400">#{entry.seq}</td>
                    <td className="py-1.5 px-2 text-slate-400">{entry.crc16}</td>
                    <td className="py-1.5 px-2 text-slate-300 whitespace-nowrap">{entry.hexPreview || '—'}</td>
                    <td className="py-1.5 px-3 text-slate-400">{entry.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      )}
    </div>
  );
}
