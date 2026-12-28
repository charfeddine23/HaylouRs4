export type AppLanguage = 'en' | 'fr' | 'ar';

export type NavTab = 'home' | 'gallery' | 'editor' | 'patcher' | 'ble' | 'settings';

export type FaceCategory =
  | 'liquid_glass'
  | 'amoled_telemetry'
  | 'sport_rings'
  | 'retro_matrix'
  | 'artistic_abstract';

export type ByteOrder = 'LE' | 'BE';

export type FontWeightOption = 300 | 400 | 500 | 600 | 700 | 800;

export interface WatchFaceTemplate {
  id: string;
  index: number; // 1..50
  name: string;
  category: FaceCategory;
  variant: number; // 0..9 unique design renderer per category
  defaultAccent: string;
  secondaryAccent: string;
  defaultWeight: FontWeightOption;
  summary: string;
  supportsAod: boolean;
}

export interface WatchFaceConfig {
  templateId: string;
  customName: string;
  accentColor: string;
  fontWeight: FontWeightOption;
  is24Hour: boolean;
  aodMode: boolean;
  glassOpacity: number; // 0..100
  useLiveTime: boolean;
  manualHour: number;
  manualMinute: number;
  manualSecond: number;
  battery: number; // 0..100
  steps: number;
  stepGoal: number;
  heartRate: number; // bpm
  dateLabel: string;
  dayLabel: string;
}

/** Room Entity mirror: SavedFaceEntity */
export interface SavedFaceEntity {
  id: string;
  templateId: string;
  name: string;
  category: FaceCategory;
  accentColor: string;
  fontWeight: FontWeightOption;
  is24Hour: boolean;
  glassOpacity: number;
  updatedAt: number;
}

/** Room Entity mirror: ExportRecordEntity */
export interface ExportRecordEntity {
  id: string;
  fileName: string;
  faceName: string;
  mode: 'raw_rgb565' | 'patched_bin';
  byteOrder: ByteOrder;
  payloadBytes: number;
  patchOffsetHex: string;
  originalSha256: string;
  patchedSha256: string;
  dithered: boolean;
  createdAt: number;
}

/** Room Entity mirror: DeviceProfileEntity */
export interface DeviceProfileEntity {
  id: string;
  profileName: string;
  deviceFilter: string;
  serviceUuid: string;
  writeCharUuid: string;
  notifyCharUuid: string;
  mtuSize: number;
  headerMagicHex: string;
  previewOffsetHex: string;
  backgroundOffsetHex: string;
  cmdStartHex: string;
  cmdChunkHex: string;
  cmdEndHex: string;
  cmdAbortHex: string;
  maxRetries: number;
  ackTimeoutMs: number;
  isVerifiedFromHci: boolean;
  notes: string;
}

export type BleState =
  | 'IDLE'
  | 'SCANNING'
  | 'CONNECTING'
  | 'MTU_NEGOTIATED'
  | 'START_FRAME'
  | 'SENDING_CHUNKS'
  | 'WAITING_ACK'
  | 'RETRYING'
  | 'COMPLETE'
  | 'ABORTED'
  | 'ERROR';

export interface PacketLogEntry {
  id: string;
  timestamp: string;
  direction: 'TX' | 'RX' | 'SYS';
  frameType: 'START' | 'CHUNK' | 'ACK' | 'NACK' | 'END' | 'ABORT' | 'MTU' | 'INFO';
  seq: number;
  length: number;
  crc16: string;
  hexPreview: string;
  note: string;
}

export interface StudioSettings {
  language: AppLanguage;
  darkMode: boolean;
  liquidGlass: boolean;
  developerMode: boolean;
  defaultByteOrder: ByteOrder;
  activeProfileId: string;
}
