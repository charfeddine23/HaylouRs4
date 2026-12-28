import type { AppLanguage, FaceCategory } from '../types/studio';

export interface TranslationStrings {
  brand: string;
  navHome: string;
  navGallery: string;
  navEditor: string;
  navPatcher: string;
  navBle: string;
  navSettings: string;
  homeGreeting: string;
  dailyActivity: string;
  caloriesLabel: string;
  distanceLabel: string;
  sleepLabel: string;
  spo2Label: string;
  featuredDials: string;
  viewAllDials: string;
  deviceCardTitle: string;
  connectedPreview: string;
  quickActions: string;
  allCategories: string;
  searchFaces: string;
  facesCount: string;
  openInEditor: string;
  savedFaces: string;
  noSavedFaces: string;
  editorTitle: string;
  accentColor: string;
  fontWeight: string;
  glassOpacity: string;
  liveTime: string;
  manualTime: string;
  format24h: string;
  aodPreview: string;
  battery: string;
  steps: string;
  heartRate: string;
  saveToLibrary: string;
  savedConfirm: string;
  sendToExporter: string;
  patcherTitle: string;
  byteOrder: string;
  littleEndian: string;
  bigEndian: string;
  dithering: string;
  exportRgb565: string;
  loadBinTemplate: string;
  loadSampleBin: string;
  patchOffset: string;
  applyPatch: string;
  downloadPatched: string;
  downloadBackup: string;
  hexInspector: string;
  jumpOffset: string;
  jump: string;
  checksumTitle: string;
  exportHistory: string;
  noExports: string;
  compareSource: string;
  compareRgb565: string;
  bleTitle: string;
  dryRunMode: string;
  liveBleMode: string;
  scanConnect: string;
  qrTitle: string;
  qrScanBtn: string;
  qrPlaceholder: string;
  qrLinkBtn: string;
  disconnect: string;
  startTransfer: string;
  injectNack: string;
  abort: string;
  clearLog: string;
  exportLog: string;
  profileConfig: string;
  packetInspector: string;
  saveProfile: string;
  settingsTitle: string;
  language: string;
  appearance: string;
  darkMode: string;
  liquidGlass: string;
  defaultByteOrder: string;
  kotlinBlueprint: string;
  copyCode: string;
  downloadFile: string;
  copied: string;
  clearStorage: string;
  resetDefaults: string;
  devMode: string;
  devModeHint: string;
  showTechnical: string;
  hideTechnical: string;
  sampleBadge: string;
  previewBadge: string;
  editValues: string;
  categories: Record<FaceCategory, string>;
}

const EN: TranslationStrings = {
  brand: 'RS4 Studio',
  navHome: 'Home',
  navGallery: 'Dials',
  navEditor: 'Editor',
  navPatcher: 'Patcher',
  navBle: 'Device',
  navSettings: 'Settings',
  homeGreeting: 'Haylou RS4 Plus',
  dailyActivity: 'Daily Activity (Preview)',
  caloriesLabel: 'Calories',
  distanceLabel: 'Distance',
  sleepLabel: 'Sleep',
  spo2Label: 'SpO2',
  featuredDials: 'Recommended Dials',
  viewAllDials: 'View All 50',
  deviceCardTitle: 'Haylou RS4 Plus (LS11)',
  connectedPreview: 'Ready · BLE Scaffold',
  quickActions: 'Quick Studio Actions',
  allCategories: 'All 50',
  searchFaces: 'Search 50 faces...',
  facesCount: 'faces',
  openInEditor: 'Customize',
  savedFaces: 'Saved Custom Faces',
  noSavedFaces: 'No saved faces yet. Edit any template and click Save to Library.',
  editorTitle: 'Watch Face Studio',
  accentColor: 'Accent Color',
  fontWeight: 'Font Weight',
  glassOpacity: 'Glass Surface',
  liveTime: 'Live Clock',
  manualTime: 'Manual',
  format24h: '24-Hour',
  aodPreview: 'AOD Mode',
  battery: 'Battery',
  steps: 'Steps',
  heartRate: 'Heart Rate',
  saveToLibrary: 'Save to Library',
  savedConfirm: 'Saved locally',
  sendToExporter: 'Export RGB565',
  patcherTitle: 'Binary Exporter & Patcher',
  byteOrder: 'Byte Order',
  littleEndian: 'Little-Endian',
  bigEndian: 'Big-Endian',
  dithering: 'Floyd-Steinberg Dither',
  exportRgb565: 'Download RGB565 (.bin)',
  loadBinTemplate: 'Load .bin Template',
  loadSampleBin: 'Load Sample RS4 .bin',
  patchOffset: 'Patch Offset (hex)',
  applyPatch: 'Patch Template Safely',
  downloadPatched: 'Download Patched .bin',
  downloadBackup: 'Download Backup .bin',
  hexInspector: 'Hex Inspector',
  jumpOffset: 'Offset e.g. 0x000040',
  jump: 'Jump',
  checksumTitle: 'SHA-256 Verification',
  exportHistory: 'Export History',
  noExports: 'No binary exports recorded yet.',
  compareSource: 'Source Canvas',
  compareRgb565: 'RGB565 Round-Trip',
  bleTitle: 'BLE Uploader Console',
  dryRunMode: 'Dry-Run Inspector',
  liveBleMode: 'Web Bluetooth',
  scanConnect: 'Scan & Connect',
  qrTitle: 'Pair via Watch QR Code',
  qrScanBtn: 'Scan QR',
  qrPlaceholder: 'Paste QR text or MAC (AA:BB:CC:DD:EE:FF)',
  qrLinkBtn: 'Link',
  disconnect: 'Disconnect',
  startTransfer: 'Start Transfer',
  injectNack: 'Simulate Retry',
  abort: 'Abort',
  clearLog: 'Clear Log',
  exportLog: 'Export Log',
  profileConfig: 'Device Profile & UUIDs',
  packetInspector: 'Outgoing Packet Inspector',
  saveProfile: 'Save Profile',
  settingsTitle: 'Settings & Android Source',
  language: 'App Language (Nav stays LTR)',
  appearance: 'Appearance',
  darkMode: 'AMOLED Dark Mode',
  liquidGlass: 'Liquid Glass Surfaces',
  defaultByteOrder: 'Default RGB565 Order',
  kotlinBlueprint: 'Kotlin & Jetpack Compose Source',
  copyCode: 'Copy Code',
  downloadFile: 'Download File',
  copied: 'Copied',
  clearStorage: 'Clear Local History',
  resetDefaults: 'Reset Defaults',
  devMode: 'Developer Mode',
  devModeHint: 'Show raw Hex, UUIDs, SHA-256, packet logs, and source code',
  showTechnical: 'Show technical details',
  hideTechnical: 'Hide technical details',
  sampleBadge: 'Sample',
  previewBadge: 'Preview',
  editValues: 'Edit values',
  categories: {
    liquid_glass: 'Liquid Glass & Minimal',
    amoled_telemetry: 'AMOLED Telemetry',
    sport_rings: 'Sport & HR Rings',
    retro_matrix: 'Retro & Nixie',
    artistic_abstract: 'Artistic & Gradient',
  },
};

const FR: TranslationStrings = {
  brand: 'RS4 Studio',
  navHome: 'Home',
  navGallery: 'Dials',
  navEditor: 'Editor',
  navPatcher: 'Patcher',
  navBle: 'Device',
  navSettings: 'Réglages',
  homeGreeting: 'Haylou RS4 Plus',
  dailyActivity: 'Activité du jour (Aperçu)',
  caloriesLabel: 'Calories',
  distanceLabel: 'Distance',
  sleepLabel: 'Sommeil',
  spo2Label: 'SpO2',
  featuredDials: 'Cadrans recommandés',
  viewAllDials: 'Voir les 50',
  deviceCardTitle: 'Haylou RS4 Plus (LS11)',
  connectedPreview: 'Prêt · BLE Scaffold',
  quickActions: 'Accès rapides',
  allCategories: 'Tous (50)',
  searchFaces: 'Rechercher un cadran...',
  facesCount: 'cadrans',
  openInEditor: 'Personnaliser',
  savedFaces: 'Cadrans sauvegardés',
  noSavedFaces: 'Aucun cadran enregistré. Modifiez un modèle puis enregistrez-le.',
  editorTitle: 'Studio de cadrans',
  accentColor: 'Couleur d’accent',
  fontWeight: 'Graisse de police',
  glassOpacity: 'Surface verre',
  liveTime: 'Heure réelle',
  manualTime: 'Manuelle',
  format24h: 'Format 24h',
  aodPreview: 'Aperçu AOD',
  battery: 'Batterie',
  steps: 'Pas',
  heartRate: 'Fréquence cardiaque',
  saveToLibrary: 'Enregistrer',
  savedConfirm: 'Sauvegardé',
  sendToExporter: 'Exporter RGB565',
  patcherTitle: 'Exportateur & Patcheur Binaire',
  byteOrder: 'Boutisme',
  littleEndian: 'Little-Endian',
  bigEndian: 'Big-Endian',
  dithering: 'Tramage Floyd-Steinberg',
  exportRgb565: 'Télécharger RGB565 (.bin)',
  loadBinTemplate: 'Charger un .bin',
  loadSampleBin: 'Modèle test RS4 .bin',
  patchOffset: 'Offset du patch (hex)',
  applyPatch: 'Patcher avec sauvegarde',
  downloadPatched: 'Télécharger .bin patché',
  downloadBackup: 'Télécharger la sauvegarde',
  hexInspector: 'Inspecteur Hex',
  jumpOffset: 'Offset ex. 0x000040',
  jump: 'Aller',
  checksumTitle: 'Vérification SHA-256',
  exportHistory: 'Historique d’export',
  noExports: 'Aucun export binaire enregistré.',
  compareSource: 'Canvas source',
  compareRgb565: 'Rendu RGB565',
  bleTitle: 'Console de transfert BLE',
  dryRunMode: 'Simulation (Dry-Run)',
  liveBleMode: 'Web Bluetooth',
  scanConnect: 'Scanner & Connecter',
  qrTitle: 'Associer par QR Code',
  qrScanBtn: 'Scanner QR',
  qrPlaceholder: 'Coller le texte QR ou MAC (AA:BB:CC:DD:EE:FF)',
  qrLinkBtn: 'Associer',
  disconnect: 'Déconnecter',
  startTransfer: 'Démarrer l’envoi',
  injectNack: 'Simuler erreur',
  abort: 'Annuler',
  clearLog: 'Effacer',
  exportLog: 'Exporter log',
  profileConfig: 'Profil matériel & UUID',
  packetInspector: 'Inspecteur de paquets',
  saveProfile: 'Sauvegarder profil',
  settingsTitle: 'Réglages & Code Android',
  language: 'Langue (Navigation LTR fixe)',
  appearance: 'Apparence',
  darkMode: 'Mode sombre AMOLED',
  liquidGlass: 'Effet Liquid Glass',
  defaultByteOrder: 'Ordre RGB565 par défaut',
  kotlinBlueprint: 'Code source Kotlin & Compose',
  copyCode: 'Copier',
  downloadFile: 'Télécharger',
  copied: 'Copié',
  clearStorage: 'Vider l’historique',
  resetDefaults: 'Réinitialiser',
  devMode: 'Mode développeur',
  devModeHint: 'Afficher Hex, UUID, SHA-256, journaux et code source',
  showTechnical: 'Afficher les détails techniques',
  hideTechnical: 'Masquer les détails techniques',
  sampleBadge: 'Exemple',
  previewBadge: 'Aperçu',
  editValues: 'Modifier',
  categories: {
    liquid_glass: 'Liquid Glass & Minimal',
    amoled_telemetry: 'Télémétrie AMOLED',
    sport_rings: 'Sport & Anneaux FC',
    retro_matrix: 'Rétro & Nixie',
    artistic_abstract: 'Artistique & Dégradé',
  },
};

const AR: TranslationStrings = {
  brand: 'RS4 Studio',
  navHome: 'Home',
  navGallery: 'Dials',
  navEditor: 'Editor',
  navPatcher: 'Patcher',
  navBle: 'Device',
  navSettings: 'Settings',
  homeGreeting: 'Haylou RS4 Plus',
  dailyActivity: 'النشاط اليومي (معاينة)',
  caloriesLabel: 'السعرات',
  distanceLabel: 'المسافة',
  sleepLabel: 'النوم',
  spo2Label: 'الأكسجين',
  featuredDials: 'واجهات مقترحة',
  viewAllDials: 'عرض الكل (50)',
  deviceCardTitle: 'Haylou RS4 Plus (LS11)',
  connectedPreview: 'جاهز · بحث BLE',
  quickActions: 'أدوات سريعة',
  allCategories: 'الكل (50)',
  searchFaces: 'ابحث في 50 واجهة...',
  facesCount: 'واجهة',
  openInEditor: 'تخصيص',
  savedFaces: 'الواجهات المحفوظة',
  noSavedFaces: 'لا توجد واجهات محفوظة بعد. عدّل أي قالب ثم احفظه محلياً.',
  editorTitle: 'استوديو واجهات الساعة',
  accentColor: 'لون التمييز',
  fontWeight: 'سمك الخط',
  glassOpacity: 'سطح الزجاج',
  liveTime: 'الوقت المباشر',
  manualTime: 'يدوي',
  format24h: 'نظام 24 ساعة',
  aodPreview: 'وضع AOD',
  battery: 'البطارية',
  steps: 'الخطوات',
  heartRate: 'نبض القلب',
  saveToLibrary: 'حفظ في المكتبة',
  savedConfirm: 'تم الحفظ',
  sendToExporter: 'تصدير RGB565',
  patcherTitle: 'مُصدّر وباتش الملفات الثنائية',
  byteOrder: 'ترتيب البايتات',
  littleEndian: 'Little-Endian',
  bigEndian: 'Big-Endian',
  dithering: 'تنعيم Floyd-Steinberg',
  exportRgb565: 'تنزيل RGB565 (.bin)',
  loadBinTemplate: 'تحميل قالب .bin',
  loadSampleBin: 'تحميل قالب تجريبي RS4',
  patchOffset: 'إزاحة التعديل (hex)',
  applyPatch: 'تطبيق التعديل بأمان',
  downloadPatched: 'تنزيل الملف المعدل',
  downloadBackup: 'تنزيل النسخة الاحتياطية',
  hexInspector: 'فاحص Hex',
  jumpOffset: 'الإزاحة مثل 0x000040',
  jump: 'انتقال',
  checksumTitle: 'التحقق عبر SHA-256',
  exportHistory: 'سجل التصدير',
  noExports: 'لا توجد عمليات تصدير مسجلة حتى الآن.',
  compareSource: 'الصورة الأصلية',
  compareRgb565: 'معاينة RGB565',
  bleTitle: 'وحدة النقل عبر BLE',
  dryRunMode: 'وضع المحاكاة Dry-Run',
  liveBleMode: 'Web Bluetooth',
  scanConnect: 'بحث واتصال',
  qrTitle: 'الربط برمز QR الخاص بالساعة',
  qrScanBtn: 'مسح QR',
  qrPlaceholder: 'الصق نص QR أو MAC مثل AA:BB:CC:DD:EE:FF',
  qrLinkBtn: 'ربط',
  disconnect: 'قطع الاتصال',
  startTransfer: 'بدء الإرسال',
  injectNack: 'محاكاة إعادة محاولة',
  abort: 'إيقاف',
  clearLog: 'مسح السجل',
  exportLog: 'تصدير السجل',
  profileConfig: 'ملف الجهاز و UUIDs',
  packetInspector: 'فاحص الحزم الصادرة',
  saveProfile: 'حفظ الملف',
  settingsTitle: 'الإعدادات وكود أندرويد',
  language: 'اللغة (الشريط ثابت LTR)',
  appearance: 'المظهر',
  darkMode: 'الوضع الداكن AMOLED',
  liquidGlass: 'سطح Liquid Glass',
  defaultByteOrder: 'ترتيب RGB565 الافتراضي',
  kotlinBlueprint: 'ملفات Kotlin و Jetpack Compose',
  copyCode: 'نسخ الكود',
  downloadFile: 'تنزيل الملف',
  copied: 'تم النسخ',
  clearStorage: 'مسح السجل المحلي',
  resetDefaults: 'إعادة الضبط',
  devMode: 'وضع المطور',
  devModeHint: 'إظهار Hex و UUIDs و SHA-256 وسجل الحزم والكود المصدري',
  showTechnical: 'إظهار التفاصيل التقنية',
  hideTechnical: 'إخفاء التفاصيل التقنية',
  sampleBadge: 'نموذج معاينة',
  previewBadge: 'معاينة',
  editValues: 'تعديل القيم',
  categories: {
    liquid_glass: 'زجاج سائل وبسيط',
    amoled_telemetry: 'قياسات AMOLED',
    sport_rings: 'الرياضة وحلقات النبض',
    retro_matrix: 'ريترو ونيكسي',
    artistic_abstract: 'فني وتدرجات',
  },
};

export const I18N: Record<AppLanguage, TranslationStrings> = {
  en: EN,
  fr: FR,
  ar: AR,
};
