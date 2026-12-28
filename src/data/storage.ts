import type {
  DeviceProfileEntity,
  ExportRecordEntity,
  SavedFaceEntity,
  StudioSettings,
} from '../types/studio';

const KEYS = {
  settings: 'rs4_studio_settings_v1',
  savedFaces: 'rs4_studio_saved_faces_v1',
  exportHistory: 'rs4_studio_export_history_v1',
  profiles: 'rs4_studio_device_profiles_v1',
} as const;

export const DEFAULT_DEVICE_PROFILES: DeviceProfileEntity[] = [
  {
    id: 'haylou-rs4-plus-ls11',
    profileName: 'Haylou RS4 Plus (LS11) — GloryFit 0x55FF',
    deviceFilter: 'Haylou RS4 Plus',
    // Realtek RTL8762 / GloryFit command service defaults — verify against your live GATT scan or btsnoop_hci.log.
    serviceUuid: '000055ff-0000-1000-8000-00805f9b34fb',
    writeCharUuid: '000033f1-0000-1000-8000-00805f9b34fb',
    notifyCharUuid: '000033f2-0000-1000-8000-00805f9b34fb',
    mtuSize: 247,
    // PLACEHOLDER header/offset map: Replace with verified offsets from a captured LS11 watch face .bin.
    headerMagicHex: 'A5 5A 04 11',
    previewOffsetHex: '0x000040',
    backgroundOffsetHex: '0x000040',
    cmdStartHex: '0x01',
    cmdChunkHex: '0x02',
    cmdEndHex: '0x03',
    cmdAbortHex: '0x04',
    maxRetries: 3,
    ackTimeoutMs: 1800,
    isVerifiedFromHci: false,
    notes:
      'Realtek RTL8762 / GloryFit command profile. Confirm exact UUIDs and bind bytes from your watch GATT table or btsnoop_hci.log.',
  },
  {
    id: 'ls11-gloryfit-data-56ff',
    profileName: 'LS11 Data/Sync Service (0x56FF)',
    deviceFilter: 'LS11',
    serviceUuid: '000056ff-0000-1000-8000-00805f9b34fb',
    writeCharUuid: '000034f1-0000-1000-8000-00805f9b34fb',
    notifyCharUuid: '000034f2-0000-1000-8000-00805f9b34fb',
    mtuSize: 185,
    headerMagicHex: 'AA 55 11 00',
    previewOffsetHex: '0x000080',
    backgroundOffsetHex: '0x000100',
    cmdStartHex: '0x10',
    cmdChunkHex: '0x11',
    cmdEndHex: '0x12',
    cmdAbortHex: '0x1F',
    maxRetries: 4,
    ackTimeoutMs: 2200,
    isVerifiedFromHci: false,
    notes: 'Secondary GloryFit data/sync pipeline channel (0x56FF: 34F1 write / 34F2 notify).',
  },
];

export const DEFAULT_SETTINGS: StudioSettings = {
  language: 'en',
  darkMode: true,
  liquidGlass: true,
  developerMode: false,
  defaultByteOrder: 'LE',
  activeProfileId: DEFAULT_DEVICE_PROFILES[0].id,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const StudioDb = {
  getSettings(): StudioSettings {
    return { ...DEFAULT_SETTINGS, ...safeRead<Partial<StudioSettings>>(KEYS.settings, {}) };
  },
  saveSettings(settings: StudioSettings): void {
    safeWrite(KEYS.settings, settings);
  },

  getSavedFaces(): SavedFaceEntity[] {
    return safeRead<SavedFaceEntity[]>(KEYS.savedFaces, []);
  },
  upsertSavedFace(face: SavedFaceEntity): SavedFaceEntity[] {
    const existing = this.getSavedFaces();
    const idx = existing.findIndex((item) => item.id === face.id);
    const updated =
      idx >= 0
        ? existing.map((item, i) => (i === idx ? face : item))
        : [face, ...existing];
    safeWrite(KEYS.savedFaces, updated);
    return updated;
  },
  deleteSavedFace(id: string): SavedFaceEntity[] {
    const updated = this.getSavedFaces().filter((item) => item.id !== id);
    safeWrite(KEYS.savedFaces, updated);
    return updated;
  },

  getExportHistory(): ExportRecordEntity[] {
    return safeRead<ExportRecordEntity[]>(KEYS.exportHistory, []);
  },
  addExportRecord(record: ExportRecordEntity): ExportRecordEntity[] {
    const updated = [record, ...this.getExportHistory()].slice(0, 60);
    safeWrite(KEYS.exportHistory, updated);
    return updated;
  },
  clearHistory(): void {
    safeWrite(KEYS.exportHistory, []);
  },

  getProfiles(): DeviceProfileEntity[] {
    const stored = safeRead<DeviceProfileEntity[]>(KEYS.profiles, []);
    return stored.length > 0 ? stored : DEFAULT_DEVICE_PROFILES;
  },
  upsertProfile(profile: DeviceProfileEntity): DeviceProfileEntity[] {
    const existing = this.getProfiles();
    const idx = existing.findIndex((p) => p.id === profile.id);
    const updated =
      idx >= 0 ? existing.map((p, i) => (i === idx ? profile : p)) : [...existing, profile];
    safeWrite(KEYS.profiles, updated);
    return updated;
  },

  resetAll(): void {
    localStorage.removeItem(KEYS.settings);
    localStorage.removeItem(KEYS.savedFaces);
    localStorage.removeItem(KEYS.exportHistory);
    localStorage.removeItem(KEYS.profiles);
  },
};
