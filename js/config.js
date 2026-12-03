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
export const TARGET_SCORE_LIMITS = { min: 10, max: 100 };
export const PASS_LIMITS = { min: 0, max: 30 };
export const TURN_PASS_LIMITS = { min: 1, max: 7 };
export const PASS_MODES = ['game', 'turn', 'unlimited'];
export const TABOO_PENALTIES = [0, 1, 2];
export const THEME_OPTIONS = ['light', 'dark', 'system'];
export const GOLDEN_CARD_CHANCE = 0.15;
export const WARNING_SECONDS = 10;

export const DIFFICULTY_WEIGHTS = {
  easy: 35,
  medium: 35,
  hard: 20,
  very_hard: 10,
  default: 35,
};

export const DEFAULT_SETTINGS = {
  winMode: 'rounds',       // 'rounds' | 'targetScore'
  turnTime: 60,
  rounds: 5,
  targetScore: 30,
  passMode: 'game',        // 'game' | 'turn' | 'unlimited'
  passes: 5,               // Oyun boyunca toplam pas hakkı (0–30)
  turnPasses: 3,           // Tur başına pas hakkı (1–7)
  unlimitedPasses: false,  // passMode === 'unlimited' ile senkron tutulur
  tabooPenalty: 1,         // 0 | 1 | 2
  goldenCards: false,      // Altın kart (+2 puan)
  soundAlerts: true,       // Son 10 saniye sesli uyarısı
  actionSounds: true,      // Doğru / Tabu / Pas buton sesleri
  visualWarning: true,     // Son 10 saniye görsel uyarısı
  endSound: true,          // Süre bitişi / oyun sonu bildirim sesi
  vibration: true,         // Mobil cihazlarda dokunsal titreşim geri bildirimi
  theme: 'light',          // 'light' | 'dark' | 'system'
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

export const DIFFICULTIES = [
  { id: 'easy', label: 'Kolay', short: 'Kolay' },
  { id: 'medium', label: 'Orta', short: 'Orta' },
  { id: 'hard', label: 'Zor', short: 'Zor' },
  { id: 'very_hard', label: 'Çok Zor', short: 'Çok Zor' },
];

export const DIFFICULTY_MAP = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d]));

export const SET_COLORS = [
  '#e11d48',
  '#7c3aed',
  '#0891b2',
  '#059669',
  '#d97706',
  '#db2777',
  '#4f46e5',
  '#0d9488',
];
