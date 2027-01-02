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

export const BOMB_TIME_RANGES = [
  { id: '30-60', min: 30, max: 60, label: '30–60 sn' },
  { id: '60-90', min: 60, max: 90, label: '60–90 sn' },
  { id: '90-120', min: 90, max: 120, label: '90–120 sn' },
  { id: '30-90', min: 30, max: 90, label: '30–90 sn' },
  { id: '60-120', min: 60, max: 120, label: '60–120 sn' },
  { id: '30-120', min: 30, max: 120, label: '30–120 sn' },
];
export const BOMB_TIME_RANGE_MAP = Object.fromEntries(BOMB_TIME_RANGES.map((r) => [r.id, r]));
export const MIN_WORDS_PASS_PENALTIES = [3, 4, 5];
export const MIN_WORDS_PER_TURN_LIMITS = { min: 1, max: 10 };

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
  bombRange: '30-60',      // Bomba modu rastgele süre aralığı
  minWordsPassPenalty: 4,  // Az Kelime modunda pas başına eklenen kelime sayısı (3–5)
  minWordsPerTurn: 3,      // Az Kelime modunda bir turda anlatılacak kelime sayısı (1–10)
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

export const FEEDBACK_EMAIL = 'tabu.destek@gmail.com';
export const FEEDBACK_ENDPOINT = 'https://formsubmit.co/ajax/tabu.destek@gmail.com';
export const FEEDBACK_CATEGORIES = [
  { id: 'suggestion', label: '💡 İstek / Öneri', placeholder: 'Oyuna eklenmesini istediğiniz özellik veya fikrinizi yazın...' },
  { id: 'bug', label: '🐛 Hata Bildirimi', placeholder: 'Karşılaştığınız hatayı ve hangi ekranda olduğunu kısaca anlatın...' },
  { id: 'thanks', label: '❤️ Teşekkür', placeholder: 'Görüşlerinizi ve beğendiğiniz yönleri paylaşın...' },
  { id: 'word', label: '🚩 Hatalı Kelime', placeholder: 'Hatalı olduğunu düşündüğünüz ana kelime ve yasaklı kelimeleri yazın...' },
];

/* ═════════════ Sessiz Sinema Sabitleri ═════════════ */
export const CHARADES_MIN_PLAYERS_PER_TEAM = 1;
export const CHARADES_PASS_LIMITS = { min: 0, max: 10 };
export const CHARADES_BONUS_OPTIONS = [1, 2];
export const CHARADES_SCENE_POINT_OPTIONS = [1, 2, 3];

export const CHARADES_MODES = [
  { id: 'classic', label: 'Klasik Sessiz Sinema', icon: '🎭', desc: 'Konuşmadan yalnızca hareketlerle kelime anlat' },
  { id: 'secret_task', label: 'Gizli Görevli', icon: '🕵️', desc: 'Kelimeyi anlatırken gizli görevi de yap (+bonus)' },
  { id: 'scene', label: 'Sahne & Hikâye', icon: '📖', desc: 'Kısa bir olayı veya sahneyi canlandır (+2 puan)' },
];

export const CHARADES_DIFFICULTIES = [
  { id: 'easy', label: 'Kolay' },
  { id: 'medium', label: 'Orta' },
  { id: 'hard', label: 'Zor' },
];
export const CHARADES_DIFFICULTY_MAP = Object.fromEntries(CHARADES_DIFFICULTIES.map((d) => [d.id, d]));

export const CHARADES_CATEGORIES = [
  { id: 'hayvanlar', label: '🐾 Hayvanlar' },
  { id: 'meslekler', label: '👷 Meslekler' },
  { id: 'sporlar', label: '⚽ Sporlar' },
  { id: 'filmler', label: '🎬 Filmler' },
  { id: 'nesneler', label: '📦 Günlük Nesneler' },
  { id: 'eylemler', label: '🏃 Eylemler' },
  { id: 'duygular', label: '😊 Duygular' },
  { id: 'doga', label: '🌿 Doğa' },
  { id: 'karakterler', label: '🦸 Karakterler' },
];
export const CHARADES_CATEGORY_MAP = Object.fromEntries(CHARADES_CATEGORIES.map((c) => [c.id, c]));

export const DEFAULT_CHARADES_SETTINGS = {
  winMode: 'rounds',       // 'rounds' | 'targetScore'
  turnTime: 60,
  rounds: 5,
  targetScore: 30,
  passMode: 'game',        // 'game' | 'turn' | 'unlimited'
  passes: 3,               // Oyun boyunca pas hakkı (0–10)
  turnPasses: 3,           // Tur başına pas hakkı (1–7)
  unlimitedPasses: false,
  foulPenalty: 1,          // Konuştu cezası: 0 | 1 | 2
  modes: ['classic'],
  difficulties: ['easy', 'medium', 'hard'],
  categories: CHARADES_CATEGORIES.map((c) => c.id),
  secretTaskBonus: 1,
  scenePoints: 2,
};

/* ═════════════ Kukla Modu (Yönlendir & Bil) Sabitleri ═════════════ */
export const PUPPET_MIN_PLAYERS_PER_TEAM = 2;

export const PUPPET_DIFFICULTIES = [
  { id: 'easy', label: 'Kolay' },
  { id: 'medium', label: 'Orta' },
  { id: 'hard', label: 'Zor' },
];
export const PUPPET_DIFFICULTY_MAP = Object.fromEntries(PUPPET_DIFFICULTIES.map((d) => [d.id, d]));

export const PUPPET_CATEGORIES = [
  { id: 'gunluk', label: '🚗 Günlük Eylemler' },
  { id: 'mutfak', label: '🍳 Mutfak & Ev' },
  { id: 'spor', label: '⚽ Spor & Hareket' },
  { id: 'meslek', label: '👷 Meslek Hareketleri' },
  { id: 'doga', label: '🐾 Hayvan & Doğa' },
  { id: 'olaylar', label: '🎭 Komik Olaylar' },
];
export const PUPPET_CATEGORY_MAP = Object.fromEntries(PUPPET_CATEGORIES.map((c) => [c.id, c]));

export const DEFAULT_PUPPET_SETTINGS = {
  winMode: 'rounds',       // 'rounds' | 'targetScore'
  turnTime: 60,
  rounds: 5,
  targetScore: 30,
  passMode: 'game',        // 'game' | 'turn' | 'unlimited'
  passes: 5,               // Oyun boyunca pas hakkı (0–30)
  turnPasses: 3,           // Tur başına pas hakkı (1–7)
  unlimitedPasses: false,
  foulPenalty: 1,          // İpucu ihlali cezası: 0 | 1 | 2
  difficulties: ['easy', 'medium', 'hard'],
  categories: PUPPET_CATEGORIES.map((c) => c.id),
};

/* ═════════════ Aramızdaki Hain Sabitleri ═════════════ */
export const TRAITOR_MIN_PLAYERS = 3;
export const TRAITOR_MAX_TRAITORS = 3;
export const TRAITOR_ROUND_OPTIONS = [1, 2, 3];

export const DEFAULT_TRAITOR_SETTINGS = {
  selectedSetIds: ['all'],
  traitorMode: 'random',   // 'random' | 'manual'
  traitorCount: 1,         // 1 | 2 | 3
  roundMode: 'random',     // 'random' | 'manual'
  wordRounds: 2,           // 1 | 2 | 3
  secretMode: false,       // Gizli Mod: kimse rolünü bilmez, hainler birbirini göremez
};

/* ═════════════ Kim Yapar? Sabitleri ═════════════ */
export const KIMYAPAR_MIN_PLAYERS = 3;
export const KIMYAPAR_ROUND_OPTIONS = [5, 10, 15, 20, 0]; // 0 = Sınırsız

export const DEFAULT_KIMYAPAR_SETTINGS = {
  selectedCategories: ['all'],
  totalRounds: 10,
  hideVoters: false,
  allowSelfVote: true,
};
