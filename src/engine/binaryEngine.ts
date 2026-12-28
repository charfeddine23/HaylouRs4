import type { ByteOrder } from '../types/studio';
import { WATCH_HEIGHT, WATCH_WIDTH } from '../data/watchFaceCatalog';

export const RGB565_PAYLOAD_BYTES = WATCH_WIDTH * WATCH_HEIGHT * 2; // 329,728 bytes

export function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

/**
 * Converts RGBA8888 ImageData into raw RGB565 bytes (Little-Endian or Big-Endian)
 * with optional Floyd-Steinberg error diffusion dithering for smoother gradients on 16-bit AMOLED.
 */
export function encodeImageDataToRgb565(
  source: ImageData,
  byteOrder: ByteOrder,
  dither = false
): Uint8Array {
  const { width, height, data } = source;
  const out = new Uint8Array(width * height * 2);

  // Clone float buffer only when dithering is enabled
  const work = dither ? new Float32Array(data.length) : null;
  if (work) {
    for (let i = 0; i < data.length; i++) work[i] = data[i];
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pIdx = (y * width + x) * 4;
      const r0 = work ? work[pIdx] : data[pIdx];
      const g0 = work ? work[pIdx + 1] : data[pIdx + 1];
      const b0 = work ? work[pIdx + 2] : data[pIdx + 2];

      const r = clampByte(r0);
      const g = clampByte(g0);
      const b = clampByte(b0);

      // Pack 5-6-5
      const r5 = (r >> 3) & 0x1f;
      const g6 = (g >> 2) & 0x3f;
      const b5 = (b >> 3) & 0x1f;
      const rgb565 = (r5 << 11) | (g6 << 5) | b5;

      if (work) {
        // Reconstructed 8-bit values for diffusion error
        const rq = (r5 << 3) | (r5 >> 2);
        const gq = (g6 << 2) | (g6 >> 4);
        const bq = (b5 << 3) | (b5 >> 2);
        const er = r - rq;
        const eg = g - gq;
        const eb = b - bq;

        const spread = (nx: number, ny: number, w: number) => {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) return;
          const idx = (ny * width + nx) * 4;
          work[idx] += er * w;
          work[idx + 1] += eg * w;
          work[idx + 2] += eb * w;
        };
        spread(x + 1, y, 7 / 16);
        spread(x - 1, y + 1, 3 / 16);
        spread(x, y + 1, 5 / 16);
        spread(x + 1, y + 1, 1 / 16);
      }

      const oIdx = (y * width + x) * 2;
      if (byteOrder === 'LE') {
        out[oIdx] = rgb565 & 0xff;
        out[oIdx + 1] = (rgb565 >> 8) & 0xff;
      } else {
        out[oIdx] = (rgb565 >> 8) & 0xff;
        out[oIdx + 1] = rgb565 & 0xff;
      }
    }
  }
  return out;
}

/**
 * Decodes raw RGB565 bytes back to RGBA8888 ImageData for visual round-trip verification.
 */
export function decodeRgb565ToImageData(
  bytes: Uint8Array,
  width: number,
  height: number,
  byteOrder: ByteOrder
): ImageData {
  const rgba = new Uint8ClampedArray(width * height * 4);
  const pixelCount = Math.min(width * height, Math.floor(bytes.length / 2));

  for (let i = 0; i < pixelCount; i++) {
    const oIdx = i * 2;
    const val =
      byteOrder === 'LE'
        ? bytes[oIdx] | (bytes[oIdx + 1] << 8)
        : (bytes[oIdx] << 8) | bytes[oIdx + 1];
    const r5 = (val >> 11) & 0x1f;
    const g6 = (val >> 5) & 0x3f;
    const b5 = val & 0x1f;

    const pIdx = i * 4;
    rgba[pIdx] = (r5 << 3) | (r5 >> 2);
    rgba[pIdx + 1] = (g6 << 2) | (g6 >> 4);
    rgba[pIdx + 2] = (b5 << 3) | (b5 >> 2);
    rgba[pIdx + 3] = 255;
  }
  return new ImageData(rgba, width, height);
}

/**
 * Computes real SHA-256 hex digest using the browser Web Crypto API.
 */
export async function computeSha256Hex(buffer: Uint8Array): Promise<string> {
  const copy = new Uint8Array(buffer.byteLength);
  copy.set(buffer);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * CRC-16/CCITT-FALSE checksum commonly used for BLE frame validation.
 */
export function crc16Ccitt(bytes: Uint8Array): number {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xffff;
      else crc = (crc << 1) & 0xffff;
    }
  }
  return crc & 0xffff;
}

export function parseHexOffset(input: string): number {
  const cleaned = input.trim().toLowerCase().replace(/^0x/, '');
  if (!/^[0-9a-f]+$/.test(cleaned)) return NaN;
  return parseInt(cleaned, 16);
}

export function formatHexOffset(offset: number, pad = 6): string {
  return `0x${Math.max(0, offset).toString(16).toUpperCase().padStart(pad, '0')}`;
}

export function bytesToHexLine(bytes: Uint8Array, start = 0, length = bytes.length): string {
  const end = Math.min(bytes.length, start + length);
  const parts: string[] = [];
  for (let i = start; i < end; i++) {
    parts.push(bytes[i].toString(16).toUpperCase().padStart(2, '0'));
  }
  return parts.join(' ');
}

export function parseHexByteList(hexString: string): Uint8Array {
  const clean = hexString.replace(/[^0-9a-fA-F]/g, '');
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Generates a clearly labeled synthetic LS11 test .bin container (64-byte header + 368x448 RGB565 slot + 16-byte footer)
 * so users can test the hex inspector and safe patcher workflow before capturing a real watch face dump.
 */
export function buildSampleRs4Bin(): Uint8Array {
  const headerLen = 64; // 0x40
  const footerLen = 16;
  const total = headerLen + RGB565_PAYLOAD_BYTES + footerLen;
  const buf = new Uint8Array(total);
  const view = new DataView(buf.buffer);

  // PLACEHOLDER header magic bytes: A5 5A 04 11
  buf[0] = 0xa5;
  buf[1] = 0x5a;
  buf[2] = 0x04;
  buf[3] = 0x11;
  // Width/Height LE metadata
  view.setUint16(4, WATCH_WIDTH, true);
  view.setUint16(6, WATCH_HEIGHT, true);
  // Payload length at 0x08
  view.setUint32(8, RGB565_PAYLOAD_BYTES, true);
  // ASCII label
  const label = 'LS11_SAMPLE_CONTAINER_UNVERIFIED';
  for (let i = 0; i < label.length && 16 + i < headerLen; i++) {
    buf[16 + i] = label.charCodeAt(i);
  }
  // Fill initial preview region with a soft diagonal dark gradient pattern
  for (let y = 0; y < WATCH_HEIGHT; y++) {
    for (let x = 0; x < WATCH_WIDTH; x++) {
      const r5 = Math.floor((x / WATCH_WIDTH) * 6);
      const g6 = Math.floor((y / WATCH_HEIGHT) * 14);
      const b5 = Math.floor(((x + y) / (WATCH_WIDTH + WATCH_HEIGHT)) * 18);
      const val = (r5 << 11) | (g6 << 5) | b5;
      const idx = headerLen + (y * WATCH_WIDTH + x) * 2;
      buf[idx] = val & 0xff;
      buf[idx + 1] = (val >> 8) & 0xff;
    }
  }
  // Footer CRC placeholder
  const crc = crc16Ccitt(buf.subarray(headerLen, headerLen + RGB565_PAYLOAD_BYTES));
  view.setUint16(headerLen + RGB565_PAYLOAD_BYTES, crc, true);
  buf[total - 2] = 0xed;
  buf[total - 1] = 0xfe;
  return buf;
}

/**
 * Safely patches payload bytes into a cloned copy of the template buffer, returning both original backup and patched output.
 */
export function patchBinarySafely(
  templateBytes: Uint8Array,
  payloadBytes: Uint8Array,
  patchOffset: number
): { backup: Uint8Array; patched: Uint8Array; bytesWritten: number } {
  if (patchOffset < 0 || Number.isNaN(patchOffset)) {
    throw new Error('Patch offset must be a valid non-negative hexadecimal value.');
  }
  if (patchOffset + payloadBytes.length > templateBytes.length) {
    throw new Error(
      `Out of bounds: offset ${formatHexOffset(patchOffset)} + ${payloadBytes.length.toLocaleString()} bytes exceeds template size (${templateBytes.length.toLocaleString()} bytes).`
    );
  }
  const backup = new Uint8Array(templateBytes);
  const patched = new Uint8Array(templateBytes);
  patched.set(payloadBytes, patchOffset);
  return { backup, patched, bytesWritten: payloadBytes.length };
}

export function triggerBinaryDownload(bytes: Uint8Array, fileName: string, mime = 'application/octet-stream'): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerTextDownload(text: string, fileName: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
