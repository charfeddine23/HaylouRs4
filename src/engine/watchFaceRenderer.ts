import type { WatchFaceConfig, WatchFaceTemplate } from '../types/studio';
import { WATCH_HEIGHT, WATCH_WIDTH } from '../data/watchFaceCatalog';

const W = WATCH_WIDTH;
const H = WATCH_HEIGHT;
const CX = W / 2;
const CY = H / 2;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 56;
  const g = parseInt(full.slice(2, 4), 16) || 189;
  const b = parseInt(full.slice(4, 6), 16) || 248;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function formatClock(hour24: number, minute: number, second: number, is24h: boolean) {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const displayHour = is24h ? hour24 : hour24 % 12 || 12;
  return {
    hh: String(displayHour).padStart(2, '0'),
    mm: String(minute).padStart(2, '0'),
    ss: String(second).padStart(2, '0'),
    period,
  };
}

function drawAnalogHands(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  hour24: number,
  minute: number,
  second: number,
  hourLen: number,
  minLen: number,
  secLen: number,
  accent: string,
  aod: boolean,
  handColor = '#F8FAFC'
) {
  const hAngle = (((hour24 % 12) + minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const mAngle = ((minute + second / 60) / 60) * Math.PI * 2 - Math.PI / 2;
  const sAngle = (second / 60) * Math.PI * 2 - Math.PI / 2;

  ctx.save();
  ctx.lineCap = 'round';
  // Hour
  ctx.strokeStyle = aod ? 'rgba(248,250,252,0.72)' : handColor;
  ctx.lineWidth = aod ? 4 : 6.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hAngle) * hourLen, cy + Math.sin(hAngle) * hourLen);
  ctx.stroke();

  // Minute
  ctx.strokeStyle = aod ? 'rgba(248,250,252,0.88)' : handColor;
  ctx.lineWidth = aod ? 2.5 : 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(mAngle) * minLen, cy + Math.sin(mAngle) * minLen);
  ctx.stroke();

  // Second
  if (!aod) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(sAngle) * 18, cy - Math.sin(sAngle) * 18);
    ctx.lineTo(cx + Math.cos(sAngle) * secLen, cy + Math.sin(sAngle) * secLen);
    ctx.stroke();
  }

  ctx.fillStyle = aod ? '#000' : accent;
  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = handColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawGlassPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  alphaScale: number,
  accent: string
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, `rgba(255,255,255,${0.16 * alphaScale})`);
  grad.addColorStop(1, `rgba(255,255,255,${0.04 * alphaScale})`);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1;
  const border = ctx.createLinearGradient(x, y, x + w, y + h);
  border.addColorStop(0, `rgba(255,255,255,${0.42 * alphaScale})`);
  border.addColorStop(0.5, hexToRgba(accent, 0.25 * alphaScale));
  border.addColorStop(1, `rgba(255,255,255,${0.1 * alphaScale})`);
  ctx.strokeStyle = border;
  ctx.stroke();
  ctx.restore();
}

// Crisp 5x7 dot-matrix font map for digits and colon
const DOT_GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
};

function drawDotMatrixText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  topY: number,
  dotSize: number,
  gap: number,
  color: string,
  dimColor: string,
  square = false
) {
  const step = dotSize + gap;
  const charW = 5 * step;
  const totalW = text.length * charW + (text.length - 1) * gap * 2;
  let startX = cx - totalW / 2;

  for (const ch of text) {
    const grid = DOT_GLYPHS[ch] ?? DOT_GLYPHS['0'];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        const active = grid[r][c] === '1';
        ctx.fillStyle = active ? color : dimColor;
        const px = startX + c * step;
        const py = topY + r * step;
        if (square) {
          ctx.fillRect(px, py, dotSize, dotSize);
        } else {
          ctx.beginPath();
          ctx.arc(px + dotSize / 2, py + dotSize / 2, dotSize / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    startX += charW + gap * 2;
  }
}

// 7-segment renderer for Retro LCD & VFD styles
const SEG_MAP: Record<string, number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function drawSevenSegDigit(
  ctx: CanvasRenderingContext2D,
  ch: string,
  x: number,
  y: number,
  w: number,
  h: number,
  t: number,
  onColor: string,
  offColor: string
) {
  const segs = SEG_MAP[ch] ?? SEG_MAP['0'];
  const mid = y + h / 2;
  const coords: [number, number, number, number][] = [
    [x + t, y, w - 2 * t, t], // a
    [x + w - t, y + t, t, h / 2 - 1.5 * t], // b
    [x + w - t, mid + 0.5 * t, t, h / 2 - 1.5 * t], // c
    [x + t, y + h - t, w - 2 * t, t], // d
    [x, mid + 0.5 * t, t, h / 2 - 1.5 * t], // e
    [x, y + t, t, h / 2 - 1.5 * t], // f
    [x + t, mid - t / 2, w - 2 * t, t], // g
  ];
  coords.forEach(([sx, sy, sw, sh], i) => {
    ctx.fillStyle = segs[i] ? onColor : offColor;
    roundRect(ctx, sx, sy, sw, sh, t / 2);
    ctx.fill();
  });
}

function drawFooterStats(
  ctx: CanvasRenderingContext2D,
  config: WatchFaceConfig,
  accent: string,
  y: number,
  color = 'rgba(226,232,240,0.88)'
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `600 13px "JetBrains Mono", monospace`;
  ctx.fillStyle = 'rgba(148,163,184,0.68)';
  ctx.fillText('BAT', 76, y - 20);
  ctx.fillText('STEPS', CX, y - 20);
  ctx.fillText('BPM', W - 76, y - 20);

  ctx.font = `700 20px "JetBrains Mono", monospace`;
  ctx.fillStyle = color;
  ctx.fillText(`${config.battery}%`, 76, y + 6);
  ctx.fillText(config.steps.toLocaleString(), CX, y + 6);
  ctx.fillStyle = accent;
  ctx.fillText(`${config.heartRate}`, W - 76, y + 6);
  ctx.restore();
}

export function renderWatchFace(
  ctx: CanvasRenderingContext2D,
  template: WatchFaceTemplate,
  config: WatchFaceConfig,
  nowDate: Date
) {
  const hour24 = config.useLiveTime ? nowDate.getHours() : config.manualHour;
  const minute = config.useLiveTime ? nowDate.getMinutes() : config.manualMinute;
  const second = config.useLiveTime ? nowDate.getSeconds() : config.manualSecond;
  const { hh, mm, ss, period } = formatClock(hour24, minute, second, config.is24Hour);
  const accent = config.accentColor || template.defaultAccent;
  const secAccent = template.secondaryAccent;
  const wt = config.fontWeight || template.defaultWeight;
  const aod = config.aodMode;
  const glassA = Math.max(0.25, Math.min(1, config.glassOpacity / 100));
  const stepPct = Math.min(1, config.steps / Math.max(1, config.stepGoal));
  const batPct = Math.min(1, config.battery / 100);
  const hrPct = Math.min(1, Math.max(0.15, (config.heartRate - 45) / 145));

  ctx.save();
  // Pure AMOLED Black base
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient background glow only when not in AOD mode
  const paintAmbientBlob = (x: number, y: number, r: number, color: string, alpha: number) => {
    if (aod) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexToRgba(color, alpha));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // ══════════════════════════════════════════════════════════════════════════
  // CATEGORY 1: LIQUID GLASS & MINIMAL
  // ══════════════════════════════════════════════════════════════════════════
  if (template.category === 'liquid_glass') {
    const v = template.variant;
    if (v === 0) {
      // Frosted Horizon
      paintAmbientBlob(CX, 145, 195, accent, 0.32 * glassA);
      paintAmbientBlob(80, 350, 150, secAccent, 0.22 * glassA);
      if (!aod) drawGlassPanel(ctx, 26, 118, W - 52, 178, 32, glassA, accent);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(203,213,225,0.75)';
      ctx.font = `500 16px "DM Sans", sans-serif`;
      ctx.fillText(`${config.dayLabel}  ·  ${config.dateLabel}`, CX, 84);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 102px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 234);
      ctx.fillStyle = accent;
      ctx.font = `600 18px "JetBrains Mono", monospace`;
      ctx.fillText(config.is24Hour ? `:${ss}` : `${period} · ${ss}`, CX, 272);
      if (!aod) drawFooterStats(ctx, config, accent, 376);
    } else if (v === 1) {
      // Obsidian Capsule
      paintAmbientBlob(CX, CY, 220, accent, 0.22 * glassA);
      if (!aod) drawGlassPanel(ctx, 56, 48, W - 112, H - 96, 62, glassA, accent);
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, CX, 96);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 118px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 206);
      ctx.fillStyle = 'rgba(241,245,249,0.78)';
      ctx.fillText(mm, CX, 314);
      if (!aod) {
        ctx.fillStyle = 'rgba(148,163,184,0.8)';
        ctx.font = `600 15px "JetBrains Mono", monospace`;
        ctx.fillText(`${config.battery}%  ·  ${config.heartRate} BPM`, CX, 366);
      }
    } else if (v === 2) {
      // Whisper Arc
      paintAmbientBlob(CX, CY, 190, accent, 0.25 * glassA);
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(CX, CY, 152, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(CX, CY, 152, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * batPct));
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 92px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, CY + 22);
      ctx.fillStyle = 'rgba(203,213,225,0.72)';
      ctx.font = `500 15px "DM Sans", sans-serif`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, CX, CY - 56);
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.steps.toLocaleString()} steps`, CX, CY + 72);
    } else if (v === 3) {
      // Mist Numerals
      paintAmbientBlob(100, 120, 210, accent, 0.34 * glassA);
      ctx.textAlign = 'center';
      ctx.fillStyle = aod ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.16)';
      ctx.font = `800 198px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 226);
      if (!aod) drawGlassPanel(ctx, 44, 194, W - 88, 122, 28, glassA * 1.1, accent);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 98px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(mm, CX, 288);
      ctx.fillStyle = accent;
      ctx.font = `600 16px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} · ${config.dateLabel}`, CX, 366);
      if (!aod) {
        ctx.fillStyle = 'rgba(226,232,240,0.78)';
        ctx.font = `500 14px "JetBrains Mono", monospace`;
        ctx.fillText(`BAT ${config.battery}%   HR ${config.heartRate}`, CX, 398);
      }
    } else if (v === 4) {
      // Glacier Stack (3 Bento Glass Cards)
      paintAmbientBlob(W - 60, 100, 210, accent, 0.28 * glassA);
      if (!aod) {
        drawGlassPanel(ctx, 22, 28, W - 44, 168, 28, glassA, accent);
        drawGlassPanel(ctx, 22, 212, (W - 58) / 2, 100, 24, glassA, accent);
        drawGlassPanel(ctx, 36 + (W - 58) / 2, 212, (W - 58) / 2, 100, 24, glassA, accent);
        drawGlassPanel(ctx, 22, 328, W - 44, 88, 24, glassA, accent);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} · ${config.dateLabel}`, 44, 68);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 96px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, 40, 162);
      if (!aod) {
        ctx.fillStyle = '#94A3B8';
        ctx.font = `500 13px "DM Sans", sans-serif`;
        ctx.fillText('Heart Rate', 40, 246);
        ctx.fillText('Battery', 56 + (W - 58) / 2, 246);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `700 32px "JetBrains Mono", monospace`;
        ctx.fillText(`${config.heartRate}`, 40, 290);
        ctx.fillText(`${config.battery}%`, 56 + (W - 58) / 2, 290);
        ctx.fillStyle = '#94A3B8';
        ctx.font = `500 13px "DM Sans", sans-serif`;
        ctx.fillText('Steps', 42, 360);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `700 28px "JetBrains Mono", monospace`;
        ctx.fillText(config.steps.toLocaleString(), 42, 396);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        roundRect(ctx, 178, 376, 146, 12, 6);
        ctx.fill();
        ctx.fillStyle = accent;
        roundRect(ctx, 178, 376, 146 * stepPct, 12, 6);
        ctx.fill();
      }
    } else if (v === 5) {
      // Prism Bevel (Glass Analog Hybrid)
      paintAmbientBlob(CX, CY - 30, 200, accent, 0.28 * glassA);
      paintAmbientBlob(CX + 50, CY + 80, 160, secAccent, 0.22 * glassA);
      if (!aod) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY - 16, 144, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${0.05 * glassA})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.25 * glassA})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.strokeStyle = i % 3 === 0 ? '#F8FAFC' : 'rgba(255,255,255,0.35)';
        ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(CX + Math.cos(a) * 122, CY - 16 + Math.sin(a) * 122);
        ctx.lineTo(CX + Math.cos(a) * 136, CY - 16 + Math.sin(a) * 136);
        ctx.stroke();
      }
      drawAnalogHands(ctx, CX, CY - 16, hour24, minute, second, 72, 108, 122, accent, aod);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(226,232,240,0.85)';
      ctx.font = `600 18px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}  ·  ${config.dateLabel}`, CX, 396);
    } else if (v === 6) {
      // Halo Dial
      if (!aod) {
        const halo = ctx.createRadialGradient(CX, CY, 60, CX, CY, 165);
        halo.addColorStop(0, 'rgba(0,0,0,0)');
        halo.addColorStop(0.68, hexToRgba(secAccent, 0.25 * glassA));
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(CX, CY, 165, 0, Math.PI * 2);
        ctx.fill();
      }
      const secAngle = (second / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(CX, CY, 134, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = secAccent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CX, CY, 134, -Math.PI / 2, secAngle);
      ctx.stroke();
      drawAnalogHands(ctx, CX, CY, hour24, minute, second, 70, 108, 120, accent, aod);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(148,163,184,0.8)';
      ctx.font = `500 14px "DM Sans", sans-serif`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, CX, 70);
      ctx.fillText(`${config.battery}%`, CX, H - 56);
    } else if (v === 7) {
      // Quiet Serif
      paintAmbientBlob(CX, 200, 210, accent, 0.16 * glassA);
      if (!aod) drawGlassPanel(ctx, 30, 80, W - 60, H - 160, 34, glassA * 0.7, accent);
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `500 15px "DM Sans", sans-serif`;
      ctx.fillText(`${config.dayLabel}, ${config.dateLabel}`, CX, 134);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `600 94px "Playfair Display", Georgia, serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 250);
      ctx.strokeStyle = hexToRgba(accent, 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX - 54, 282);
      ctx.lineTo(CX + 54, 282);
      ctx.stroke();
      ctx.fillStyle = 'rgba(226,232,240,0.82)';
      ctx.font = `500 16px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.steps.toLocaleString()}  ·  ${config.battery}%`, CX, 326);
    } else if (v === 8) {
      // Dew Split
      paintAmbientBlob(70, 180, 210, accent, 0.28 * glassA);
      if (!aod) drawGlassPanel(ctx, 250, 48, 92, H - 96, 28, glassA, accent);
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(config.dayLabel, 34, 88);
      ctx.fillStyle = 'rgba(226,232,240,0.75)';
      ctx.fillText(config.dateLabel, 34, 110);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 122px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, 28, 254);
      ctx.fillStyle = accent;
      ctx.fillText(mm, 28, 376);
      if (!aod) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#94A3B8';
        ctx.font = `600 11px "JetBrains Mono", monospace`;
        ctx.fillText('BAT', 296, 98);
        ctx.fillText('HR', 296, 214);
        ctx.fillText('STP', 296, 330);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `700 22px "JetBrains Mono", monospace`;
        ctx.fillText(`${config.battery}%`, 296, 130);
        ctx.fillText(`${config.heartRate}`, 296, 246);
        ctx.fillText(`${Math.round(config.steps / 100) / 10}k`, 296, 362);
      }
    } else {
      // Satin Frame
      paintAmbientBlob(CX, CY, 220, secAccent, 0.24 * glassA);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1;
      roundRect(ctx, 22, 22, W - 44, H - 44, 34);
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(203,213,225,0.78)';
      ctx.font = `500 14px "JetBrains Mono", monospace`;
      ctx.fillText(config.dateLabel, 44, 62);
      ctx.textAlign = 'right';
      ctx.fillText(`${config.battery}%`, W - 44, 62);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 108px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 200);
      ctx.fillStyle = hexToRgba(secAccent, 0.92);
      ctx.fillText(mm, CX, 314);
      ctx.fillStyle = 'rgba(203,213,225,0.78)';
      ctx.font = `500 14px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(`${config.steps.toLocaleString()} stp`, 44, H - 48);
      ctx.textAlign = 'right';
      ctx.fillText(`${config.heartRate} bpm`, W - 44, H - 48);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CATEGORY 2: AMOLED PURE BLACK TELEMETRY
  // ══════════════════════════════════════════════════════════════════════════
  else if (template.category === 'amoled_telemetry') {
    const v = template.variant;
    if (v === 0) {
      // Void Chronometer
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const maj = i % 5 === 0;
        ctx.strokeStyle = maj ? 'rgba(248,250,252,0.75)' : 'rgba(148,163,184,0.28)';
        ctx.lineWidth = maj ? 2.5 : 1;
        ctx.beginPath();
        ctx.moveTo(CX + Math.cos(a) * (maj ? 132 : 140), CY + Math.sin(a) * (maj ? 132 : 140));
        ctx.lineTo(CX + Math.cos(a) * 148, CY + Math.sin(a) * 148);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `600 13px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, CX, 152);
      drawAnalogHands(ctx, CX, CY, hour24, minute, second, 68, 108, 126, accent, aod);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`HR ${config.heartRate}  ·  BAT ${config.battery}%`, CX, 404);
    } else if (v === 1) {
      // Micro Telemetry
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      ctx.font = `600 13px "JetBrains Mono", monospace`;
      ctx.fillText(`LS11 · ${config.dayLabel} ${config.dateLabel}`, 28, 48);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 112px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}`, 24, 168);
      ctx.fillStyle = accent;
      ctx.font = `600 26px "JetBrains Mono", monospace`;
      ctx.fillText(`:${ss}`, W - 76, 168);
      const bars = [
        { label: 'BATTERY', val: `${config.battery}%`, pct: batPct, col: accent },
        { label: 'STEPS', val: config.steps.toLocaleString(), pct: stepPct, col: '#38BDF8' },
        { label: 'HEART RATE', val: `${config.heartRate} BPM`, pct: hrPct, col: '#FB7185' },
      ];
      bars.forEach((b, i) => {
        const y = 232 + i * 64;
        ctx.fillStyle = '#94A3B8';
        ctx.font = `500 12px "JetBrains Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(b.label, 28, y);
        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'right';
        ctx.fillText(b.val, W - 28, y);
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        roundRect(ctx, 28, y + 12, W - 56, 12, 6);
        ctx.fill();
        ctx.fillStyle = b.col;
        roundRect(ctx, 28, y + 12, Math.max(8, (W - 56) * b.pct), 12, 6);
        ctx.fill();
      });
    } else if (v === 2) {
      // Dual Rail
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      roundRect(ctx, 24, 44, 14, H - 88, 7);
      ctx.fill();
      roundRect(ctx, W - 38, 44, 14, H - 88, 7);
      ctx.fill();
      ctx.fillStyle = accent;
      const bh = (H - 88) * batPct;
      roundRect(ctx, 24, 44 + (H - 88 - bh), 14, bh, 7);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      const sh = (H - 88) * stepPct;
      roundRect(ctx, W - 38, 44 + (H - 88 - sh), 14, sh, 7);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} · ${config.dateLabel}`, CX, 88);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 122px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 206);
      ctx.fillStyle = accent;
      ctx.fillText(mm, CX, 316);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 16px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.heartRate} BPM`, CX, 376);
    } else if (v === 3) {
      // Sector Zero
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX, 28);
      ctx.lineTo(CX, H - 28);
      ctx.moveTo(28, CY);
      ctx.lineTo(W - 28, CY);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 102px "JetBrains Mono", monospace`;
      ctx.fillText(hh, 106, 152);
      ctx.fillStyle = accent;
      ctx.fillText(mm, W - 106, 152);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 13px "JetBrains Mono", monospace`;
      ctx.fillText('DATE', 106, 272);
      ctx.fillText('STEPS', W - 106, 272);
      ctx.fillText('BATTERY', 106, 360);
      ctx.fillText('HEART RATE', W - 106, 360);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 26px "JetBrains Mono", monospace`;
      ctx.fillText(config.dateLabel, 106, 306);
      ctx.fillText(config.steps.toLocaleString(), W - 106, 306);
      ctx.fillText(`${config.battery}%`, 106, 394);
      ctx.fillStyle = accent;
      ctx.fillText(`${config.heartRate}`, W - 106, 394);
    } else if (v === 4) {
      // Carbon Bar
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, W * batPct, 6);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 16px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel}  /  ${config.dateLabel}`, CX, 78);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 118px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 234);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(28, 290);
      ctx.lineTo(W - 28, 290);
      ctx.stroke();
      drawFooterStats(ctx, config, accent, 366);
    } else if (v === 5) {
      // Signal Grid + ECG line
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 86px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}`, 28, 126);
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}  ·  ${ss}s`, 30, 162);
      // Waveform
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const waveY = 236;
      const pts = [0, 0, -4, 0, -10, 4, -36, 26, -8, 0, -6, 0, 0, 0];
      for (let i = 0; i < 64; i++) {
        const px = 28 + (i / 63) * (W - 56);
        const py = waveY + pts[i % pts.length] * (aod ? 0.4 : 1);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // Cells
      const cells = [
        ['STEPS', config.steps.toLocaleString()],
        ['GOAL', `${Math.round(stepPct * 100)}%`],
        ['HEART', `${config.heartRate} bpm`],
        ['CHARGE', `${config.battery}%`],
      ];
      cells.forEach(([k, val], i) => {
        const x = i % 2 === 0 ? 28 : 192;
        const y = i < 2 ? 292 : 362;
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        roundRect(ctx, x, y, 148, 56, 12);
        ctx.stroke();
        ctx.fillStyle = '#64748B';
        ctx.font = `500 11px "JetBrains Mono", monospace`;
        ctx.fillText(k, x + 14, y + 20);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `700 20px "JetBrains Mono", monospace`;
        ctx.fillText(val, x + 14, y + 44);
      });
    } else if (v === 6) {
      // Deep Horizon
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 126px "DM Sans", sans-serif`;
      ctx.fillText(hh, CX, 174);
      ctx.fillStyle = accent;
      ctx.fillText(mm, CX, 304);
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.beginPath();
      ctx.moveTo(46, 354);
      ctx.lineTo(W - 46, 354);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(46, 354);
      ctx.lineTo(46 + (W - 92) * stepPct, 354);
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dateLabel}  ·  ${config.steps}  ·  ${config.battery}%`, CX, 392);
    } else if (v === 7) {
      // Night Watch (low-glare amber/orange)
      const nightCol = aod ? 'rgba(249,115,22,0.55)' : accent;
      ctx.strokeStyle = hexToRgba(nightCol, 0.25);
      ctx.lineWidth = 2;
      roundRect(ctx, 22, 22, W - 44, H - 44, 38);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = hexToRgba(nightCol, 0.72);
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`NIGHT  ·  ${config.dayLabel} ${config.dateLabel}`, CX, 86);
      ctx.fillStyle = nightCol;
      ctx.font = `${wt} 112px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}`, CX, 232);
      ctx.font = `500 17px "JetBrains Mono", monospace`;
      ctx.fillText(`BAT ${config.battery}%    HR ${config.heartRate}`, CX, 326);
      ctx.fillText(`STEPS ${config.steps.toLocaleString()}`, CX, 362);
    } else if (v === 8) {
      // Apex Pulse
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 122px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 152);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(30, CY);
      ctx.lineTo(132, CY);
      ctx.lineTo(150, CY - 24);
      ctx.lineTo(170, CY + 28);
      ctx.lineTo(192, CY - 14);
      ctx.lineTo(208, CY);
      ctx.lineTo(W - 30, CY);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 122px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(mm, CX, 358);
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.heartRate} BPM  ·  ${config.battery}%`, CX, 408);
    } else {
      // Monolith Data
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 134px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, 26, 176);
      ctx.fillStyle = accent;
      ctx.fillText(mm, 26, 316);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, 30, 386);
      const ledger = [
        ['BAT', `${config.battery}%`],
        ['HR', `${config.heartRate}`],
        ['STP', `${Math.round(config.steps / 100) / 10}k`],
        ['SEC', ss],
      ];
      ledger.forEach(([k, vTxt], i) => {
        const y = 84 + i * 84;
        ctx.textAlign = 'right';
        ctx.fillStyle = '#64748B';
        ctx.font = `500 12px "JetBrains Mono", monospace`;
        ctx.fillText(k, W - 26, y);
        ctx.fillStyle = i === 1 ? accent : '#F8FAFC';
        ctx.font = `700 24px "JetBrains Mono", monospace`;
        ctx.fillText(vTxt, W - 26, y + 30);
      });
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CATEGORY 3: SPORT, PACE & HR RINGS
  // ══════════════════════════════════════════════════════════════════════════
  else if (template.category === 'sport_rings') {
    const v = template.variant;
    const drawRing = (r: number, pct: number, color: string, lw: number, cyOffset = 0) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.1)';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(CX, CY + cyOffset, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(CX, CY + cyOffset, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.03, pct));
      ctx.stroke();
    };

    if (v === 0) {
      // Stride Arc
      drawRing(148, stepPct, accent, 16, -8);
      drawRing(124, batPct, secAccent, 12, -8);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 76px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, CY + 12);
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.steps.toLocaleString()} STP`, CX, CY + 54);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `500 13px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, CX, CY - 58);
      ctx.fillText(`HR ${config.heartRate}  ·  ${config.battery}%`, CX, H - 36);
    } else if (v === 1) {
      // Cardio Triple
      drawRing(154, stepPct, secAccent, 14, -22);
      drawRing(134, hrPct, accent, 14, -22);
      drawRing(114, batPct, '#38BDF8', 14, -22);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 68px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, CY - 4);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(config.dateLabel, CX, CY + 28);
      drawFooterStats(ctx, config, accent, 396);
    } else if (v === 2) {
      // Track Split
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 10;
      roundRect(ctx, 20, 20, W - 40, H - 40, 44);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.setLineDash([Math.max(10, 1420 * stepPct), 1600]);
      roundRect(ctx, 20, 20, W - 40, H - 40, 44);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `700 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} · ${config.dateLabel}`, CX, 88);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 112px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 206);
      ctx.fillStyle = secAccent;
      ctx.fillText(mm, CX, 312);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 17px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.steps}  ·  ${config.heartRate} BPM`, CX, 378);
    } else if (v === 3) {
      // Tempo Bar
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `italic ${wt} 102px "Bricolage Grotesque", sans-serif`;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(`${hh}:${mm}`, CX, 178);
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `700 15px "JetBrains Mono", monospace`;
      ctx.fillText(`PACE ${(5 + (1 - hrPct) * 2).toFixed(2)} /km  ·  ${config.heartRate} BPM`, CX, 226);
      const zoneColors = ['#38BDF8', '#34D399', '#FACC15', '#F97316', '#F43F5E'];
      const activeZone = Math.min(4, Math.floor(hrPct * 5));
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i <= activeZone ? zoneColors[i] : 'rgba(255,255,255,0.12)';
        roundRect(ctx, 28 + i * 64, 268, 56, 26, 8);
        ctx.fill();
      }
      drawFooterStats(ctx, config, accent, 378);
    } else if (v === 4) {
      // Zone Five Tachometer
      const zones = ['#38BDF8', '#34D399', '#FACC15', '#F97316', '#F43F5E'];
      zones.forEach((zCol, i) => {
        const a0 = Math.PI * (0.75 + i * 0.3);
        const a1 = a0 + Math.PI * 0.27;
        ctx.strokeStyle = zCol;
        ctx.lineWidth = 14;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.arc(CX, CY - 14, 148, a0, a1);
        ctx.stroke();
      });
      const needleA = Math.PI * (0.75 + 1.5 * hrPct);
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(CX + Math.cos(needleA) * 148, CY - 14 + Math.sin(needleA) * 148, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 82px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, CY + 8);
      ctx.fillStyle = '#F97316';
      ctx.font = `700 20px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.heartRate} BPM`, CX, CY + 54);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.steps.toLocaleString()} STP  ·  ${config.battery}%`, CX, 396);
    } else if (v === 5) {
      // Marathon Pro
      ctx.fillStyle = hexToRgba(accent, 0.16);
      if (!aod) {
        roundRect(ctx, 20, 22, W - 40, 144, 26);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 94px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}`, CX, 128);
      const km = (config.steps * 0.00078).toFixed(2);
      ctx.textAlign = 'left';
      ctx.fillStyle = secAccent;
      ctx.font = `600 13px "JetBrains Mono", monospace`;
      ctx.fillText('DISTANCE', 32, 214);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 44px "JetBrains Mono", monospace`;
      ctx.fillText(`${km}`, 32, 264);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 16px "JetBrains Mono", monospace`;
      ctx.fillText('km', 148, 264);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FB7185';
      ctx.font = `600 13px "JetBrains Mono", monospace`;
      ctx.fillText('HR', W - 32, 214);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 44px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.heartRate}`, W - 32, 264);

      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      roundRect(ctx, 28, 314, W - 56, 18, 9);
      ctx.fill();
      ctx.fillStyle = accent;
      roundRect(ctx, 28, 314, (W - 56) * stepPct, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.steps.toLocaleString()} / ${config.stepGoal.toLocaleString()}  ·  ${config.battery}%`, CX, 382);
    } else if (v === 6) {
      // Surge Gauge
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(CX, CY, 146, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(CX, CY, 146, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();

      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.arc(CX, CY, 146, Math.PI * 0.65, Math.PI * (0.65 + 0.7 * batPct));
      ctx.stroke();
      ctx.strokeStyle = secAccent;
      ctx.beginPath();
      ctx.arc(CX, CY, 146, Math.PI * 0.35 - Math.PI * 0.7 * stepPct, Math.PI * 0.35);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 92px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 200);
      ctx.fillStyle = accent;
      ctx.fillText(mm, CX, 294);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 13px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, CX, 78);
      ctx.fillText(`${config.heartRate} BPM`, CX, H - 56);
    } else if (v === 7) {
      // Velocity Dial
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(CX, 276, 138, Math.PI * 0.85, Math.PI * 2.15);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.arc(CX, 276, 138, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * stepPct));
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 96px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 256);
      ctx.fillStyle = secAccent;
      ctx.font = `700 26px "JetBrains Mono", monospace`;
      ctx.fillText(ss, CX, 312);
      drawFooterStats(ctx, config, accent, 404);
    } else if (v === 8) {
      // Interval Pulse
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 92px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, 26, 128);
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}  ·  ${config.battery}%`, 28, 166);
      const heights = [36, 52, 74, 62, 92, 118, 86, 128, 102, 76, 110, 66];
      heights.forEach((bh, i) => {
        const mod = (bh + (second % 5) * 4) % 132;
        ctx.fillStyle = i >= 6 ? accent : secAccent;
        roundRect(ctx, 26 + i * 26.5, 326 - mod, 18, mod, 5);
        ctx.fill();
      });
      drawFooterStats(ctx, config, accent, 396);
    } else {
      // Peak Ascent
      paintAmbientBlob(CX, 220, 210, accent, 0.24);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 104px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 146);
      ctx.fillStyle = accent;
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel}  ·  ${config.dateLabel}`, CX, 186);
      // Mountain ridge silhouette
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, 326);
      ctx.lineTo(74, 254);
      ctx.lineTo(132, 304);
      ctx.lineTo(212, 222);
      ctx.lineTo(298, 292);
      ctx.lineTo(W, 248);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = aod ? 'rgba(255,255,255,0.08)' : hexToRgba(secAccent, 0.34);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      drawFooterStats(ctx, config, accent, 392);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CATEGORY 4: RETRO, NIXIE & DIGITAL MATRIX
  // ══════════════════════════════════════════════════════════════════════════
  else if (template.category === 'retro_matrix') {
    const v = template.variant;
    if (v === 0) {
      // Nixie Tube
      const digits = [hh[0], hh[1], mm[0], mm[1]];
      digits.forEach((d, i) => {
        const row = Math.floor(i / 2);
        const col = i % 2;
        const tx = 62 + col * 136;
        const ty = 46 + row * 168;
        roundRect(ctx, tx, ty, 108, 148, 42);
        ctx.fillStyle = aod ? '#080402' : '#160B06';
        ctx.fill();
        ctx.strokeStyle = hexToRgba(accent, aod ? 0.3 : 0.48);
        ctx.lineWidth = 2;
        ctx.stroke();
        // Wire mesh lines
        if (!aod) {
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.lineWidth = 1;
          for (let my = ty + 20; my < ty + 130; my += 18) {
            ctx.beginPath();
            ctx.moveTo(tx + 12, my);
            ctx.lineTo(tx + 96, my);
            ctx.stroke();
          }
        }
        ctx.save();
        if (!aod) {
          ctx.shadowColor = accent;
          ctx.shadowBlur = 22;
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.font = `500 102px "JetBrains Mono", monospace`;
        ctx.fillText(d, tx + 54, ty + 110);
        ctx.restore();
      });
      ctx.textAlign = 'center';
      ctx.fillStyle = hexToRgba(accent, 0.85);
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dateLabel}  ·  ${config.battery}%  ·  ${config.heartRate} BPM`, CX, 412);
    } else if (v === 1) {
      // Amber LCD (7-segment)
      const bgLcd = aod ? '#000' : '#1A160B';
      roundRect(ctx, 18, 22, W - 36, H - 44, 24);
      ctx.fillStyle = bgLcd;
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.35);
      ctx.lineWidth = 2;
      ctx.stroke();
      const onCol = accent;
      const offCol = aod ? 'rgba(255,255,255,0.03)' : hexToRgba(accent, 0.11);
      ctx.textAlign = 'center';
      ctx.fillStyle = onCol;
      ctx.font = `700 16px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel}  ${config.dateLabel}        ${config.battery}%`, CX, 78);
      drawSevenSegDigit(ctx, hh[0], 34, 134, 62, 136, 11, onCol, offCol);
      drawSevenSegDigit(ctx, hh[1], 108, 134, 62, 136, 11, onCol, offCol);
      ctx.fillStyle = second % 2 === 0 ? onCol : offCol;
      ctx.fillRect(179, 174, 10, 14);
      ctx.fillRect(179, 220, 10, 14);
      drawSevenSegDigit(ctx, mm[0], 198, 134, 62, 136, 11, onCol, offCol);
      drawSevenSegDigit(ctx, mm[1], 272, 134, 62, 136, 11, onCol, offCol);
      ctx.fillStyle = onCol;
      ctx.font = `600 18px "JetBrains Mono", monospace`;
      ctx.fillText(`STP ${config.steps.toLocaleString()}   HR ${config.heartRate}`, CX, 356);
    } else if (v === 2) {
      // Dot Matrix LED
      drawDotMatrixText(ctx, `${hh}:${mm}`, CX, 152, 9, 3, accent, 'rgba(255,255,255,0.06)', false);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel}  ${config.dateLabel}  ·  :${ss}`, CX, 104);
      drawFooterStats(ctx, config, accent, 344);
    } else if (v === 3) {
      // CRT Scan
      if (!aod) {
        ctx.fillStyle = 'rgba(0,20,8,0.45)';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `600 16px "JetBrains Mono", monospace`;
      ctx.fillText(`CRT-LS11  [${config.dayLabel} ${config.dateLabel}]`, CX, 86);
      ctx.save();
      if (!aod) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 16;
      }
      ctx.font = `700 100px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}`, CX, 232);
      ctx.restore();
      ctx.font = `600 18px "JetBrains Mono", monospace`;
      ctx.fillText(`SEC:${ss}  BAT:${config.battery}%`, CX, 310);
      ctx.fillText(`STP:${config.steps}  HR:${config.heartRate}`, CX, 346);
      if (!aod) {
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        for (let y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 2);
      }
    } else if (v === 4) {
      // Cassette Deck
      roundRect(ctx, 26, 62, W - 52, 234, 20);
      ctx.fillStyle = aod ? '#050505' : '#18181B';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = accent;
      roundRect(ctx, 42, 78, W - 84, 34, 8);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09090B';
      ctx.font = `700 16px "JetBrains Mono", monospace`;
      ctx.fillText(`SIDE A  ·  ${config.dayLabel} ${config.dateLabel}`, CX, 101);
      // Reels
      [114, W - 114].forEach((rx) => {
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(rx, 174, 32, 0, Math.PI * 2);
        ctx.stroke();
        const rot = (second / 60) * Math.PI * 2;
        for (let k = 0; k < 3; k++) {
          const a = rot + (k * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(rx, 174);
          ctx.lineTo(rx + Math.cos(a) * 26, 174 + Math.sin(a) * 26);
          ctx.stroke();
        }
      });
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 46px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}:${ss}`, CX, 268);
      drawFooterStats(ctx, config, accent, 376);
    } else if (v === 5) {
      // VFD Glow
      ctx.save();
      if (!aod) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
      }
      drawSevenSegDigit(ctx, hh[0], 34, 128, 62, 134, 9, accent, 'rgba(255,255,255,0.05)');
      drawSevenSegDigit(ctx, hh[1], 108, 128, 62, 134, 9, accent, 'rgba(255,255,255,0.05)');
      drawSevenSegDigit(ctx, mm[0], 198, 128, 62, 134, 9, accent, 'rgba(255,255,255,0.05)');
      drawSevenSegDigit(ctx, mm[1], 272, 128, 62, 134, 9, accent, 'rgba(255,255,255,0.05)');
      ctx.fillStyle = accent;
      ctx.fillRect(181, 170, 6, 12);
      ctx.fillRect(181, 214, 6, 12);
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = accent;
      ctx.font = `500 15px "JetBrains Mono", monospace`;
      ctx.fillText(`VFD · ${config.dayLabel} ${config.dateLabel}`, CX, 82);
      ctx.fillText(`BAT ${config.battery}%   STP ${config.steps}`, CX, 344);
      ctx.fillText(`PULSE ${config.heartRate} BPM`, CX, 376);
    } else if (v === 6) {
      // Terminal 84
      ctx.textAlign = 'left';
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText('RS4_OS > clock --live', 26, 56);
      ctx.fillStyle = '#64748B';
      ctx.fillText('-----------------------', 26, 82);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 84px "JetBrains Mono", monospace`;
      ctx.fillText(`${hh}:${mm}`, 26, 174);
      ctx.fillStyle = accent;
      ctx.font = `600 22px "JetBrains Mono", monospace`;
      ctx.fillText(`sec = ${ss}`, 26, 224);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 18px "JetBrains Mono", monospace`;
      ctx.fillText(`date  : ${config.dayLabel} ${config.dateLabel}`, 26, 282);
      ctx.fillText(`bat   : ${config.battery}%`, 26, 316);
      ctx.fillText(`steps : ${config.steps}`, 26, 350);
      ctx.fillStyle = accent;
      ctx.fillText(`bpm   : ${config.heartRate}_`, 26, 384);
    } else if (v === 7) {
      // Flip Clock
      const drawCard = (val: string, y: number) => {
        roundRect(ctx, 48, y, W - 96, 148, 20);
        ctx.fillStyle = aod ? '#0A0A0A' : '#181C24';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F8FAFC';
        ctx.font = `${wt} 118px "Bricolage Grotesque", sans-serif`;
        ctx.fillText(val, CX, y + 114);
        ctx.fillStyle = '#000000';
        ctx.fillRect(48, y + 72, W - 96, 4);
      };
      drawCard(hh, 44);
      drawCard(mm, 212);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}  ·  ${config.battery}%  ·  ${config.heartRate} BPM`, CX, 404);
    } else if (v === 8) {
      // Pixel Arcade
      drawDotMatrixText(ctx, `${hh}:${mm}`, CX, 128, 9, 2, accent, 'rgba(255,255,255,0.06)', true);
      ctx.textAlign = 'center';
      ctx.fillStyle = secAccent;
      ctx.font = `700 16px "JetBrains Mono", monospace`;
      ctx.fillText(`SCORE ${String(config.steps).padStart(5, '0')}`, CX, 286);
      ctx.fillStyle = accent;
      ctx.fillText(`HP ${config.heartRate}   PWR ${config.battery}%`, CX, 326);
      // Pixel battery pips
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i < Math.round(batPct * 10) ? secAccent : 'rgba(255,255,255,0.12)';
        ctx.fillRect(74 + i * 22, 362, 16, 20);
      }
    } else {
      // Vector Synth
      if (!aod) {
        const horizon = 266;
        const sun = ctx.createLinearGradient(0, 120, 0, horizon);
        sun.addColorStop(0, secAccent);
        sun.addColorStop(1, accent);
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(CX, horizon - 18, 94, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(accent, 0.55);
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 7; i++) {
          const gy = horizon + i * i * 5.2;
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
          ctx.stroke();
        }
        for (let i = -5; i <= 5; i++) {
          ctx.beginPath();
          ctx.moveTo(CX + i * 18, horizon);
          ctx.lineTo(CX + i * 95, H);
          ctx.stroke();
        }
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 92px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 148);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}  ·  ${config.battery}%`, CX, 404);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CATEGORY 5: ARTISTIC, GRADIENT & ABSTRACT
  // ══════════════════════════════════════════════════════════════════════════
  else {
    const v = template.variant;
    if (v === 0) {
      // Aurora Ribbon
      if (!aod) {
        paintAmbientBlob(90, 110, 220, accent, 0.44);
        paintAmbientBlob(280, 240, 230, secAccent, 0.36);
        paintAmbientBlob(150, 380, 180, accent, 0.25);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(248,250,252,0.82)';
      ctx.font = `500 15px "DM Sans", sans-serif`;
      ctx.fillText(`${config.dayLabel}  ·  ${config.dateLabel}`, CX, 96);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 112px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 214);
      ctx.fillText(mm, CX, 318);
      drawFooterStats(ctx, config, '#F8FAFC', 398);
    } else if (v === 1) {
      // Solar Eclipse
      if (!aod) {
        const corona = ctx.createRadialGradient(CX, CY - 26, 78, CX, CY - 26, 168);
        corona.addColorStop(0, accent);
        corona.addColorStop(0.35, hexToRgba(secAccent, 0.55));
        corona.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(CX, CY - 26, 168, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(CX, CY - 26, 94, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.65);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 64px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, CY - 6);
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}  ·  ${config.battery}%`, CX, 392);
    } else if (v === 2) {
      // Dune Horizon
      if (!aod) {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#120B09');
        sky.addColorStop(0.55, hexToRgba(secAccent, 0.45));
        sky.addColorStop(1, '#090605');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        // Dunes
        ctx.fillStyle = hexToRgba(accent, 0.25);
        ctx.beginPath();
        ctx.moveTo(0, 310);
        ctx.bezierCurveTo(110, 260, 240, 350, W, 286);
        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.fill();
        ctx.fillStyle = '#140C07';
        ctx.beginPath();
        ctx.moveTo(0, 360);
        ctx.bezierCurveTo(140, 326, 260, 384, W, 344);
        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FEF3C7';
      ctx.font = `${wt} 96px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 168);
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} · ${config.dateLabel}`, CX, 212);
      drawFooterStats(ctx, config, '#FDE68A', 402);
    } else if (v === 3) {
      // Fluid Ink
      if (!aod) {
        paintAmbientBlob(CX - 70, 140, 175, accent, 0.48);
        paintAmbientBlob(CX + 90, 280, 195, secAccent, 0.44);
        paintAmbientBlob(CX - 40, 340, 145, accent, 0.28);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 122px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, 34, 186);
      ctx.textAlign = 'right';
      ctx.fillText(mm, W - 34, 316);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(248,250,252,0.85)';
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dateLabel}  ·  ${config.battery}%  ·  ${config.steps}`, CX, 402);
    } else if (v === 4) {
      // Prism Wave
      if (!aod) {
        [accent, secAccent, '#F8FAFC'].forEach((col, j) => {
          ctx.strokeStyle = hexToRgba(col, 0.52);
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 6) {
            const y = 264 + Math.sin(x * 0.02 + j * 1.1 + second * 0.2) * (28 + j * 8);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 102px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 168);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `500 15px "DM Sans", sans-serif`;
      ctx.fillText(`${config.dayLabel}  ·  ${config.dateLabel}`, CX, 86);
      drawFooterStats(ctx, config, accent, 388);
    } else if (v === 5) {
      // Obsidian Gold (luxury analog)
      ctx.strokeStyle = hexToRgba(accent, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(CX, CY - 8, 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = hexToRgba(accent, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(CX, CY - 8, 138, 0, Math.PI * 2);
      ctx.stroke();
      const romans = ['XII', 'III', 'VI', 'IX'];
      ctx.fillStyle = accent;
      ctx.font = `600 24px "Playfair Display", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(romans[0], CX, CY - 108);
      ctx.fillText(romans[2], CX, CY + 112);
      ctx.fillText(romans[1], CX + 112, CY);
      ctx.fillText(romans[3], CX - 112, CY);
      drawAnalogHands(ctx, CX, CY - 8, hour24, minute, second, 68, 102, 118, accent, aod, '#FEF3C7');
      ctx.fillStyle = 'rgba(254,243,199,0.78)';
      ctx.font = `500 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dateLabel}  ·  ${config.battery}%`, CX, 408);
    } else if (v === 6) {
      // Terracotta Sun
      if (!aod) {
        const sun = ctx.createLinearGradient(0, 70, 0, 290);
        sun.addColorStop(0, accent);
        sun.addColorStop(1, secAccent);
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(CX, 224, 126, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 286, W, H - 286);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFBEB';
      ctx.font = `${wt} 88px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 250);
      ctx.fillStyle = accent;
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel}  ·  ${config.dateLabel}`, CX, 326);
      drawFooterStats(ctx, config, accent, 396);
    } else if (v === 7) {
      // Nordic Dusk
      if (!aod) {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#0B1224');
        sky.addColorStop(1, '#020617');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(147,197,253,0.16)';
        ctx.beginPath();
        ctx.moveTo(0, 320);
        ctx.lineTo(100, 240);
        ctx.lineTo(220, 310);
        ctx.lineTo(310, 232);
        ctx.lineTo(W, 296);
        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.fill();
        ctx.fillStyle = 'rgba(30,58,138,0.42)';
        ctx.beginPath();
        ctx.moveTo(0, 358);
        ctx.lineTo(150, 292);
        ctx.lineTo(260, 354);
        ctx.lineTo(W, 316);
        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = '#EFF6FF';
      ctx.font = `${wt} 102px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, 168);
      ctx.fillStyle = accent;
      ctx.font = `500 15px "DM Sans", sans-serif`;
      ctx.fillText(`${config.dayLabel}  ·  ${config.dateLabel}`, CX, 208);
      ctx.fillStyle = 'rgba(219,234,254,0.84)';
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.steps.toLocaleString()} STP  ·  ${config.battery}%`, CX, 404);
    } else if (v === 8) {
      // Velvet Mesh
      if (!aod) {
        paintAmbientBlob(70, 80, 240, accent, 0.5);
        paintAmbientBlob(W - 60, H - 90, 250, secAccent, 0.48);
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.font = `${wt} 122px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(hh, CX, 188);
      ctx.fillText(mm, CX, 312);
      ctx.font = `600 15px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}`, CX, 66);
      ctx.fillText(`${config.battery}%  ·  ${config.heartRate} BPM`, CX, 398);
    } else {
      // Kinetic Rings
      ctx.save();
      ctx.translate(CX, CY - 16);
      [0, 1, 2].forEach((k) => {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3 + (second / 60) * Math.PI * 0.25);
        ctx.strokeStyle = hexToRgba(k % 2 === 0 ? accent : secAccent, aod ? 0.26 : 0.65);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 146, 62, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `${wt} 82px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(`${hh}:${mm}`, CX, CY + 10);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 14px "JetBrains Mono", monospace`;
      ctx.fillText(`${config.dayLabel} ${config.dateLabel}  ·  ${config.battery}%`, CX, 404);
    }
  }

  ctx.restore();
}
