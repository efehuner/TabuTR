/** TabuTR – Genel sabitler ve varsayılan değerler. */

export const APP_NAME = 'TabuTR';

/** Bir kelime setinde bulunması gereken minimum kelime sayıları. */
export const MIN_WORDS = {
  default: 20,
  custom: 10,
};

export const TABOO_COUNT = 5;
export const MIN_PLAYERS_PER_TEAM = 2;

export const TIME_OPTIONS = [30, 45, 60, 90, 120];
export const ROUND_LIMITS = { min: 1, max: 20 };
export const PASS_LIMITS = { min: 0, max: 30 };
export const WARNING_SECONDS = 10;

export const DEFAULT_SETTINGS = {
  turnTime: 60,
  rounds: 5,
  passes: 5,
  soundAlerts: true,     // Son 10 saniye sesli uyarısı
  visualWarning: true,   // Son 10 saniye görsel uyarısı
  endSound: true,        // Süre bitişi / oyun sonu bildirim sesi
  vibration: true,       // Mobil cihazlarda dokunsal titreşim geri bildirimi
};

export const DEFAULT_TEAMS = {
  blue: { name: 'Mavi Takım', players: [] },
  red: { name: 'Kırmızı Takım', players: [] },
};

export const REPORT_REASONS = [
  { id: 'main', label: 'Ana kelime hatalı' },
  { id: 'taboo', label: 'Yasaklı kelimeler hatalı' },
  { id: 'unrelated', label: 'Kelimeler birbiriyle alakasız' },
  { id: 'inappropriate', label: 'Uygunsuz kelime' },
  { id: 'other', label: 'Diğer' },
];

export const SET_LABELS = {
  default: 'Varsayılan Kelimeler',
  custom: 'Kendi Kelimelerim',
  mixed: 'Karışık (İkisi Birden)',
};
