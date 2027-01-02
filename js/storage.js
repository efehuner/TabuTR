/**
 * TabuTR – Kalıcı veri katmanı (LocalStorage).
 * Bütün okuma/yazma işlemleri bu modül üzerinden yapılır.
 */
import {
  DEFAULT_SETTINGS,
  DEFAULT_TEAMS,
  TIME_OPTIONS,
  ROUND_LIMITS,
  TARGET_SCORE_LIMITS,
  PASS_LIMITS,
  TURN_PASS_LIMITS,
  PASS_MODES,
  TABOO_PENALTIES,
  BOMB_TIME_RANGE_MAP,
  MIN_WORDS_PASS_PENALTIES,
  MIN_WORDS_PER_TURN_LIMITS,
  THEME_OPTIONS,
  DIFFICULTIES,
  DIFFICULTY_MAP,
  SET_COLORS,
  CHARADES_PASS_LIMITS,
  CHARADES_BONUS_OPTIONS,
  CHARADES_SCENE_POINT_OPTIONS,
  CHARADES_MODES,
  CHARADES_DIFFICULTIES,
  CHARADES_CATEGORIES,
  DEFAULT_CHARADES_SETTINGS,
  PUPPET_DIFFICULTIES,
  PUPPET_CATEGORIES,
  DEFAULT_PUPPET_SETTINGS,
  TRAITOR_MAX_TRAITORS,
  TRAITOR_ROUND_OPTIONS,
  DEFAULT_TRAITOR_SETTINGS,
  KIMYAPAR_ROUND_OPTIONS,
  DEFAULT_KIMYAPAR_SETTINGS,
} from './config.js';
import { getBuiltInWords } from './data/defaultWords.js';
import { getBuiltInCharadesWords, getBuiltInCharadesTasks, getBuiltInCharadesScenes } from './data/charadesData.js';
import { getBuiltInPuppetCards } from './data/puppetData.js';
import { getBuiltInTraitorSets, normalizeTraitorSet } from './data/traitorData.js';
import {
  getBuiltInKimyaparQuestions,
  normalizeKimyaparQuestion,
  KIMYAPAR_CATEGORY_MAP,
} from './data/kimyaparData.js';
import { clamp, deepClone, uid } from './utils.js';

const PREFIX = 'tabutr.';
const KEYS = {
  settings: 'settings',
  defaultWords: 'words.default',
  customWords: 'words.custom', // Eski tekli özel set (otomatik göç için okunur)
  customSets: 'sets.custom',
  history: 'history',
  reports: 'reports',
  teams: 'teams.last',
  seen: 'words.seen',
  wordSet: 'wordset.last',
  selectedSets: 'wordsets.selected',
  selectedDifficulties: 'difficulties.last',
  gameMode: 'gamemode.last',
  charadesSettings: 'charades.settings',
  charadesWords: 'charades.custom.words',
  charadesTasks: 'charades.custom.tasks',
  charadesScenes: 'charades.custom.scenes',
  charadesAllWords: 'charades.words',
  charadesAllTasks: 'charades.tasks',
  charadesAllScenes: 'charades.scenes',
  charadesSeen: 'charades.seen',
  puppetSettings: 'puppet.settings',
  puppetCards: 'puppet.cards',
  puppetSeen: 'puppet.seen',
  traitorPlayers: 'traitor.players',
  traitorSettings: 'traitor.settings',
  traitorCustomSets: 'traitor.custom.sets',
  traitorSeenPairs: 'traitor.seen.pairs',
  traitorSeenGroups: 'traitor.seenGroups',
  traitorActiveSession: 'traitor.session.active',
  kimyaparPlayers: 'kimyapar.players',
  kimyaparSettings: 'kimyapar.settings',
  kimyaparCustomQuestions: 'kimyapar.custom.questions',
  kimyaparSeen: 'kimyapar.seen',
  kimyaparActiveSession: 'kimyapar.session.active',
};

let memoryFallback = {};

function hasKey(key) {
  try {
    return localStorage.getItem(PREFIX + key) !== null;
  } catch {
    return key in memoryFallback;
  }
}

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return deepClone(fallback);
    return JSON.parse(raw);
  } catch {
    return key in memoryFallback ? deepClone(memoryFallback[key]) : deepClone(fallback);
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch (e) {
    memoryFallback[key] = deepClone(value);
    console.warn('Depolama hatası:', e);
    return false;
  }
}

/* ——— Ayarlar ——— */
export function getSettings() {
  const stored = read(KEYS.settings, {});
  const s = { ...DEFAULT_SETTINGS, ...stored };
  s.winMode = s.winMode === 'targetScore' ? 'targetScore' : 'rounds';
  if (!TIME_OPTIONS.includes(Number(s.turnTime))) s.turnTime = DEFAULT_SETTINGS.turnTime;
  s.rounds = clamp(Number(s.rounds) || DEFAULT_SETTINGS.rounds, ROUND_LIMITS.min, ROUND_LIMITS.max);
  s.targetScore = clamp(Number(s.targetScore) || DEFAULT_SETTINGS.targetScore, TARGET_SCORE_LIMITS.min, TARGET_SCORE_LIMITS.max);
  if (!PASS_MODES.includes(stored.passMode)) {
    s.passMode = stored.unlimitedPasses ? 'unlimited' : DEFAULT_SETTINGS.passMode;
  }
  s.passes = clamp(Number.isFinite(Number(s.passes)) ? Number(s.passes) : DEFAULT_SETTINGS.passes, PASS_LIMITS.min, PASS_LIMITS.max);
  s.turnPasses = clamp(Number(s.turnPasses) || DEFAULT_SETTINGS.turnPasses, TURN_PASS_LIMITS.min, TURN_PASS_LIMITS.max);
  const pen = Number(s.tabooPenalty);
  s.tabooPenalty = TABOO_PENALTIES.includes(pen) ? pen : DEFAULT_SETTINGS.tabooPenalty;
  if (!BOMB_TIME_RANGE_MAP[s.bombRange]) s.bombRange = DEFAULT_SETTINGS.bombRange;
  const mwPen = Number(s.minWordsPassPenalty);
  s.minWordsPassPenalty = MIN_WORDS_PASS_PENALTIES.includes(mwPen) ? mwPen : DEFAULT_SETTINGS.minWordsPassPenalty;
  s.minWordsPerTurn = clamp(Number(s.minWordsPerTurn) || DEFAULT_SETTINGS.minWordsPerTurn, MIN_WORDS_PER_TURN_LIMITS.min, MIN_WORDS_PER_TURN_LIMITS.max);
  if (!THEME_OPTIONS.includes(s.theme)) s.theme = DEFAULT_SETTINGS.theme;
  for (const k of ['unlimitedPasses', 'goldenCards', 'soundAlerts', 'actionSounds', 'visualWarning', 'endSound', 'vibration']) {
    s[k] = Boolean(s[k]);
  }
  s.unlimitedPasses = s.passMode === 'unlimited';
  return s;
}
export function saveSettings(settings) {
  return write(KEYS.settings, settings);
}

/* ——— Kelime setleri ——— */
export function sanitizeWords(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((w) => w && typeof w.word === 'string' && Array.isArray(w.taboo))
    .map((w) => ({
      id: String(w.id || uid('w')),
      word: w.word,
      taboo: w.taboo.slice(0, 5).map(String),
      difficulty: w.difficulty && DIFFICULTY_MAP[w.difficulty] ? w.difficulty : null,
    }));
}

/** type: 'default' | 'custom' (geriye dönük uyumluluk dahil) */
export function getWords(type) {
  if (type === 'default') {
    const stored = read(KEYS.defaultWords, null);
    return stored ? sanitizeWords(stored) : getBuiltInWords();
  }
  const sets = getCustomSets();
  return sets[0]?.words ? sanitizeWords(sets[0].words) : [];
}
export function saveWords(type, list) {
  if (type === 'default') return write(KEYS.defaultWords, list);
  const sets = getCustomSets();
  if (sets.length) {
    sets[0].words = sanitizeWords(list);
    return saveCustomSets(sets);
  }
  createCustomSet({ name: 'Kendi Kelimelerim', words: sanitizeWords(list) });
  return true;
}
export function resetDefaultWords() {
  try { localStorage.removeItem(PREFIX + KEYS.defaultWords); } catch { /* yok say */ }
  delete memoryFallback[KEYS.defaultWords];
}

/* ——— Çoklu özel kelime setleri ——— */
function sanitizeSet(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim() || `Özel Set ${idx + 1}`;
  return {
    id: String(raw.id || uid('set')),
    name,
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    color: SET_COLORS.includes(raw.color) ? raw.color : SET_COLORS[idx % SET_COLORS.length],
    createdAt: Number(raw.createdAt) || Date.now(),
    words: sanitizeWords(raw.words),
  };
}

export function getCustomSets() {
  if (!hasKey(KEYS.customSets)) {
    // Eski tekli özel kelime setini otomatik olarak çoklu set yapısına geçir
    const legacy = sanitizeWords(read(KEYS.customWords, []));
    if (legacy.length > 0) {
      const migrated = [{
        id: 'custom-legacy',
        name: 'Kendi Kelimelerim',
        description: 'Önceki sürümden aktarılan özel kelime setiniz.',
        color: SET_COLORS[0],
        createdAt: Date.now(),
        words: legacy,
      }];
      write(KEYS.customSets, migrated);
      return migrated;
    }
    return [];
  }
  const raw = read(KEYS.customSets, []);
  if (!Array.isArray(raw)) return [];
  return raw.map((s, i) => sanitizeSet(s, i)).filter(Boolean);
}

export function saveCustomSets(sets) {
  const clean = (Array.isArray(sets) ? sets : []).map((s, i) => sanitizeSet(s, i)).filter(Boolean);
  return write(KEYS.customSets, clean);
}

export function getCustomSet(id) {
  return getCustomSets().find((s) => s.id === id) || null;
}

export function createCustomSet({ name, description = '', color = SET_COLORS[0], words = [] }) {
  const sets = getCustomSets();
  const created = sanitizeSet({
    id: uid('set'),
    name: String(name || '').trim() || `Özel Set ${sets.length + 1}`,
    description,
    color,
    createdAt: Date.now(),
    words,
  }, sets.length);
  sets.push(created);
  saveCustomSets(sets);
  return created;
}

export function updateCustomSet(id, patch) {
  const sets = getCustomSets();
  const idx = sets.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  const current = sets[idx];
  const updated = sanitizeSet({
    ...current,
    ...patch,
    id: current.id,
    words: patch.words !== undefined ? patch.words : current.words,
  }, idx);
  sets[idx] = updated;
  saveCustomSets(sets);
  return updated;
}

export function deleteCustomSet(id) {
  const sets = getCustomSets().filter((s) => s.id !== id);
  saveCustomSets(sets);
  const selected = getSelectedSetIds().filter((sid) => sid !== id);
  saveSelectedSetIds(selected.length ? selected : ['default']);
  return sets;
}

/* ——— Seçili setler & zorluk seviyeleri ——— */
export function getSelectedSetIds() {
  const customIds = new Set(getCustomSets().map((s) => s.id));
  const isValid = (id) => id === 'default' || customIds.has(id);

  if (!hasKey(KEYS.selectedSets)) {
    const legacy = read(KEYS.wordSet, 'default');
    const firstCustom = getCustomSets()[0]?.id;
    let initial = ['default'];
    if (legacy === 'custom' && firstCustom) initial = [firstCustom];
    else if (legacy === 'mixed') initial = ['default', ...customIds];
    return initial;
  }

  const raw = read(KEYS.selectedSets, ['default']);
  const filtered = (Array.isArray(raw) ? raw : []).filter(isValid);
  return filtered.length ? [...new Set(filtered)] : ['default'];
}

export function saveSelectedSetIds(ids) {
  const clean = Array.isArray(ids) ? [...new Set(ids.map(String))] : ['default'];
  return write(KEYS.selectedSets, clean.length ? clean : ['default']);
}

export function getSelectedDifficulties() {
  const validIds = new Set(DIFFICULTIES.map((d) => d.id));
  const raw = read(KEYS.selectedDifficulties, null);
  if (!Array.isArray(raw)) return DIFFICULTIES.map((d) => d.id);
  const filtered = raw.filter((d) => validIds.has(d));
  return filtered.length ? [...new Set(filtered)] : DIFFICULTIES.map((d) => d.id);
}

export function saveSelectedDifficulties(list) {
  const validIds = new Set(DIFFICULTIES.map((d) => d.id));
  const clean = (Array.isArray(list) ? list : []).filter((d) => validIds.has(d));
  return write(KEYS.selectedDifficulties, clean.length ? [...new Set(clean)] : DIFFICULTIES.map((d) => d.id));
}

/* ——— Kelime görülme kaydı (oyunlar arası farklı kelime önceliği) ——— */
export function getSeenWords() {
  return read(KEYS.seen, []);
}
export function saveSeenWords(ids) {
  return write(KEYS.seen, ids);
}

/* ——— Son kullanılan takımlar / kelime seti ——— */
export function getLastTeams() {
  const t = read(KEYS.teams, DEFAULT_TEAMS);
  return {
    blue: { name: t.blue?.name || DEFAULT_TEAMS.blue.name, players: Array.isArray(t.blue?.players) ? t.blue.players : [] },
    red: { name: t.red?.name || DEFAULT_TEAMS.red.name, players: Array.isArray(t.red?.players) ? t.red.players : [] },
  };
}
export function saveLastTeams(teams) {
  return write(KEYS.teams, teams);
}
export function getLastWordSet() {
  const v = read(KEYS.wordSet, 'default');
  return ['default', 'custom', 'mixed'].includes(v) ? v : 'default';
}
export function saveLastWordSet(v) {
  return write(KEYS.wordSet, v);
}
export function getLastGameMode() {
  const v = read(KEYS.gameMode, 'classic');
  return ['classic', 'bomb', 'minwords'].includes(v) ? v : 'classic';
}
export function saveLastGameMode(v) {
  return write(KEYS.gameMode, ['classic', 'bomb', 'minwords'].includes(v) ? v : 'classic');
}

/* ——— Oyun geçmişi ——— */
export function getHistory() {
  const h = read(KEYS.history, []);
  return Array.isArray(h) ? h : [];
}
export function addHistory(record) {
  const h = getHistory();
  h.unshift(record);
  return write(KEYS.history, h.slice(0, 200));
}
export function clearHistory() {
  return write(KEYS.history, []);
}

/* ——— Hatalı kelime bildirimleri (varsayılan / özel ayrı tutulur) ——— */
export function getReports() {
  const r = read(KEYS.reports, { default: [], custom: [] });
  return {
    default: Array.isArray(r.default) ? r.default : [],
    custom: Array.isArray(r.custom) ? r.custom : [],
  };
}
export function addReport(source, report) {
  const r = getReports();
  const key = source === 'custom' ? 'custom' : 'default';
  r[key].unshift(report);
  return write(KEYS.reports, r);
}
export function clearReports(source) {
  const r = getReports();
  if (source) r[source] = [];
  else { r.default = []; r.custom = []; }
  return write(KEYS.reports, r);
}

/* ═════════════ Sessiz Sinema Ayarları & Özel Kartlar ═════════════ */
const validCharadesModes = CHARADES_MODES.map((m) => m.id);
const validCharadesDiffs = CHARADES_DIFFICULTIES.map((d) => d.id);
const validCharadesCats = CHARADES_CATEGORIES.map((c) => c.id);

export function getCharadesSettings() {
  const stored = read(KEYS.charadesSettings, {});
  const s = { ...DEFAULT_CHARADES_SETTINGS, ...stored };
  s.winMode = s.winMode === 'targetScore' ? 'targetScore' : 'rounds';
  if (!TIME_OPTIONS.includes(Number(s.turnTime))) s.turnTime = DEFAULT_CHARADES_SETTINGS.turnTime;
  s.rounds = clamp(Number(s.rounds) || DEFAULT_CHARADES_SETTINGS.rounds, ROUND_LIMITS.min, ROUND_LIMITS.max);
  s.targetScore = clamp(Number(s.targetScore) || DEFAULT_CHARADES_SETTINGS.targetScore, TARGET_SCORE_LIMITS.min, TARGET_SCORE_LIMITS.max);
  if (!PASS_MODES.includes(stored.passMode)) {
    s.passMode = stored.unlimitedPasses ? 'unlimited' : DEFAULT_CHARADES_SETTINGS.passMode;
  }
  s.passes = clamp(
    Number.isFinite(Number(s.passes)) ? Number(s.passes) : DEFAULT_CHARADES_SETTINGS.passes,
    CHARADES_PASS_LIMITS.min,
    CHARADES_PASS_LIMITS.max,
  );
  s.turnPasses = clamp(Number(s.turnPasses) || DEFAULT_CHARADES_SETTINGS.turnPasses, TURN_PASS_LIMITS.min, TURN_PASS_LIMITS.max);
  s.unlimitedPasses = s.passMode === 'unlimited';
  const fp = Number(s.foulPenalty);
  s.foulPenalty = TABOO_PENALTIES.includes(fp) ? fp : DEFAULT_CHARADES_SETTINGS.foulPenalty;
  const modes = Array.isArray(s.modes) ? s.modes.filter((m) => validCharadesModes.includes(m)) : [];
  s.modes = modes.length ? [...new Set(modes)] : [...DEFAULT_CHARADES_SETTINGS.modes];
  const diffs = Array.isArray(s.difficulties) ? s.difficulties.filter((d) => validCharadesDiffs.includes(d)) : [];
  s.difficulties = diffs.length ? [...new Set(diffs)] : [...DEFAULT_CHARADES_SETTINGS.difficulties];
  const cats = Array.isArray(s.categories) ? s.categories.filter((c) => validCharadesCats.includes(c)) : [];
  s.categories = cats.length ? [...new Set(cats)] : [...DEFAULT_CHARADES_SETTINGS.categories];
  const bonus = Number(s.secretTaskBonus);
  s.secretTaskBonus = CHARADES_BONUS_OPTIONS.includes(bonus) ? bonus : DEFAULT_CHARADES_SETTINGS.secretTaskBonus;
  const sp = Number(s.scenePoints);
  s.scenePoints = CHARADES_SCENE_POINT_OPTIONS.includes(sp) ? sp : DEFAULT_CHARADES_SETTINGS.scenePoints;
  return s;
}

export function saveCharadesSettings(s) {
  return write(KEYS.charadesSettings, s);
}

export function getCustomCharadesWords() {
  const list = read(KEYS.charadesWords, []);
  return Array.isArray(list) ? list : [];
}
export function saveCustomCharadesWords(list) {
  return write(KEYS.charadesWords, Array.isArray(list) ? list : []);
}

export function getCustomCharadesTasks() {
  const list = read(KEYS.charadesTasks, []);
  return Array.isArray(list) ? list : [];
}
export function saveCustomCharadesTasks(list) {
  return write(KEYS.charadesTasks, Array.isArray(list) ? list : []);
}

export function getCustomCharadesScenes() {
  const list = read(KEYS.charadesScenes, []);
  return Array.isArray(list) ? list : [];
}
export function saveCustomCharadesScenes(list) {
  return write(KEYS.charadesScenes, Array.isArray(list) ? list : []);
}

export function getSeenCharades() {
  const list = read(KEYS.charadesSeen, []);
  return Array.isArray(list) ? list : [];
}
export function saveSeenCharades(ids) {
  return write(KEYS.charadesSeen, Array.isArray(ids) ? ids : []);
}

export function getCharadesWords() {
  if (hasKey(KEYS.charadesAllWords)) {
    const list = read(KEYS.charadesAllWords, []);
    return Array.isArray(list) ? list : getBuiltInCharadesWords();
  }
  return [...getCustomCharadesWords(), ...getBuiltInCharadesWords()];
}
export function saveCharadesWords(list) {
  return write(KEYS.charadesAllWords, Array.isArray(list) ? list : []);
}
export function resetCharadesWords() {
  try {
    localStorage.removeItem(PREFIX + KEYS.charadesAllWords);
    localStorage.removeItem(PREFIX + KEYS.charadesWords);
  } catch { /* yok say */ }
  delete memoryFallback[KEYS.charadesAllWords];
  delete memoryFallback[KEYS.charadesWords];
  return getBuiltInCharadesWords();
}

export function getCharadesTasks() {
  if (hasKey(KEYS.charadesAllTasks)) {
    const list = read(KEYS.charadesAllTasks, []);
    return Array.isArray(list) ? list : getBuiltInCharadesTasks();
  }
  return [...getCustomCharadesTasks(), ...getBuiltInCharadesTasks()];
}
export function saveCharadesTasks(list) {
  return write(KEYS.charadesAllTasks, Array.isArray(list) ? list : []);
}
export function resetCharadesTasks() {
  try {
    localStorage.removeItem(PREFIX + KEYS.charadesAllTasks);
    localStorage.removeItem(PREFIX + KEYS.charadesTasks);
  } catch { /* yok say */ }
  delete memoryFallback[KEYS.charadesAllTasks];
  delete memoryFallback[KEYS.charadesTasks];
  return getBuiltInCharadesTasks();
}

export function getCharadesScenes() {
  if (hasKey(KEYS.charadesAllScenes)) {
    const list = read(KEYS.charadesAllScenes, []);
    return Array.isArray(list) ? list : getBuiltInCharadesScenes();
  }
  return [...getCustomCharadesScenes(), ...getBuiltInCharadesScenes()];
}
export function saveCharadesScenes(list) {
  return write(KEYS.charadesAllScenes, Array.isArray(list) ? list : []);
}
export function resetCharadesScenes() {
  try {
    localStorage.removeItem(PREFIX + KEYS.charadesAllScenes);
    localStorage.removeItem(PREFIX + KEYS.charadesScenes);
  } catch { /* yok say */ }
  delete memoryFallback[KEYS.charadesAllScenes];
  delete memoryFallback[KEYS.charadesScenes];
  return getBuiltInCharadesScenes();
}

/* ═════════════ Kukla Modu Ayarları & Kartları ═════════════ */
const validPuppetDiffs = PUPPET_DIFFICULTIES.map((d) => d.id);
const validPuppetCats = PUPPET_CATEGORIES.map((c) => c.id);

function normalizePuppetSettings(raw) {
  const stored = raw && typeof raw === 'object' ? raw : {};
  const s = { ...DEFAULT_PUPPET_SETTINGS, ...stored };
  s.winMode = s.winMode === 'targetScore' ? 'targetScore' : 'rounds';
  if (!TIME_OPTIONS.includes(Number(s.turnTime))) s.turnTime = DEFAULT_PUPPET_SETTINGS.turnTime;
  s.rounds = clamp(Number(s.rounds) || DEFAULT_PUPPET_SETTINGS.rounds, ROUND_LIMITS.min, ROUND_LIMITS.max);
  s.targetScore = clamp(Number(s.targetScore) || DEFAULT_PUPPET_SETTINGS.targetScore, TARGET_SCORE_LIMITS.min, TARGET_SCORE_LIMITS.max);
  if (!PASS_MODES.includes(stored.passMode)) {
    s.passMode = stored.unlimitedPasses ? 'unlimited' : DEFAULT_PUPPET_SETTINGS.passMode;
  }
  const hasPasses = s.passes !== '' && s.passes != null && Number.isFinite(Number(s.passes));
  s.passes = clamp(
    hasPasses ? Number(s.passes) : DEFAULT_PUPPET_SETTINGS.passes,
    PASS_LIMITS.min,
    PASS_LIMITS.max,
  );
  s.turnPasses = clamp(Number(s.turnPasses) || DEFAULT_PUPPET_SETTINGS.turnPasses, TURN_PASS_LIMITS.min, TURN_PASS_LIMITS.max);
  s.unlimitedPasses = s.passMode === 'unlimited';
  const hasFp = s.foulPenalty !== '' && s.foulPenalty != null && Number.isFinite(Number(s.foulPenalty));
  const fp = hasFp ? Number(s.foulPenalty) : NaN;
  s.foulPenalty = TABOO_PENALTIES.includes(fp) ? fp : DEFAULT_PUPPET_SETTINGS.foulPenalty;
  const diffs = Array.isArray(s.difficulties) ? s.difficulties.filter((d) => validPuppetDiffs.includes(d)) : [];
  s.difficulties = diffs.length ? [...new Set(diffs)] : [...DEFAULT_PUPPET_SETTINGS.difficulties];
  const cats = Array.isArray(s.categories) ? s.categories.filter((c) => validPuppetCats.includes(c)) : [];
  s.categories = cats.length ? [...new Set(cats)] : [...DEFAULT_PUPPET_SETTINGS.categories];
  return s;
}

export function getPuppetSettings() {
  return normalizePuppetSettings(read(KEYS.puppetSettings, {}));
}

export function savePuppetSettings(s) {
  return write(KEYS.puppetSettings, normalizePuppetSettings(s));
}

export function getPuppetCards() {
  if (hasKey(KEYS.puppetCards)) {
    const list = read(KEYS.puppetCards, []);
    return Array.isArray(list) ? list : getBuiltInPuppetCards();
  }
  return getBuiltInPuppetCards();
}

export function savePuppetCards(list) {
  return write(KEYS.puppetCards, Array.isArray(list) ? list : []);
}

export function resetPuppetCards() {
  try {
    localStorage.removeItem(PREFIX + KEYS.puppetCards);
  } catch { /* yok say */ }
  delete memoryFallback[KEYS.puppetCards];
  return getBuiltInPuppetCards();
}

export function getSeenPuppet() {
  const list = read(KEYS.puppetSeen, []);
  return Array.isArray(list) ? list : [];
}

export function saveSeenPuppet(ids) {
  return write(KEYS.puppetSeen, Array.isArray(ids) ? ids : []);
}

/* ═════════════ Aramızdaki Hain Depolama Yardımcıları ═════════════ */
function sanitizeTraitorPlayers(list) {
  if (!Array.isArray(list)) return [];
  const usedIds = new Set();
  const result = [];
  for (const item of list) {
    const rawName = typeof item === 'string'
      ? item
      : (item && typeof item === 'object' ? item.name : '');
    const name = String(rawName ?? '').trim();
    if (!name) continue;
    let id = (item && typeof item === 'object' && item.id != null) ? String(item.id).trim() : '';
    while (!id || usedIds.has(id)) {
      id = uid('tp');
    }
    usedIds.add(id);
    result.push({ id, name });
  }
  return result;
}

export function getTraitorPlayers() {
  return sanitizeTraitorPlayers(read(KEYS.traitorPlayers, []));
}

export function saveTraitorPlayers(players) {
  return write(KEYS.traitorPlayers, sanitizeTraitorPlayers(players));
}

function normalizeTraitorSettings(raw) {
  const stored = raw && typeof raw === 'object' ? raw : {};
  const merged = { ...DEFAULT_TRAITOR_SETTINGS, ...stored };

  const rawSetIds = Array.isArray(merged.selectedSetIds)
    ? [...new Set(merged.selectedSetIds.map((id) => String(id ?? '').trim()).filter(Boolean))]
    : [];
  const selectedSetIds = !rawSetIds.length || rawSetIds.includes('all') ? ['all'] : rawSetIds;

  const traitorMode = merged.traitorMode === 'manual' ? 'manual' : 'random';
  const rawTraitorCount = Number(merged.traitorCount);
  const traitorCount = clamp(
    Number.isFinite(rawTraitorCount) ? Math.round(rawTraitorCount) : DEFAULT_TRAITOR_SETTINGS.traitorCount,
    1,
    TRAITOR_MAX_TRAITORS,
  );

  const roundMode = merged.roundMode === 'manual' ? 'manual' : 'random';
  const rawWordRounds = Number(merged.wordRounds);
  const wordRounds = TRAITOR_ROUND_OPTIONS.includes(rawWordRounds)
    ? rawWordRounds
    : DEFAULT_TRAITOR_SETTINGS.wordRounds;
  const secretMode = Boolean(merged.secretMode);

  return {
    selectedSetIds,
    traitorMode,
    traitorCount,
    roundMode,
    wordRounds,
    secretMode,
  };
}

export function getTraitorSettings() {
  return normalizeTraitorSettings(read(KEYS.traitorSettings, {}));
}

export function saveTraitorSettings(settings) {
  return write(KEYS.traitorSettings, normalizeTraitorSettings(settings));
}

function sanitizeCustomTraitorSets(sets) {
  if (!Array.isArray(sets)) return [];
  const usedIds = new Set();
  const result = [];
  for (let i = 0; i < sets.length; i++) {
    const raw = sets[i];
    if (!raw || typeof raw !== 'object') continue;
    let id = raw.id != null ? String(raw.id).trim() : '';
    while (!id || usedIds.has(id)) {
      id = uid('trset');
    }
    const normalized = normalizeTraitorSet({
      ...raw,
      id,
      isBuiltIn: false,
    });
    if (!normalized) continue;
    const hasGroups = Array.isArray(normalized.groups) && normalized.groups.length > 0;
    const hasPairs = Array.isArray(normalized.pairs) && normalized.pairs.length > 0;
    if (!hasGroups && !hasPairs) continue;
    usedIds.add(normalized.id);
    result.push({
      ...normalized,
      isBuiltIn: false,
    });
  }
  return result;
}

export function getCustomTraitorSets() {
  return sanitizeCustomTraitorSets(read(KEYS.traitorCustomSets, []));
}

export function saveCustomTraitorSets(sets) {
  return write(KEYS.traitorCustomSets, sanitizeCustomTraitorSets(sets));
}

export function getTraitorWordSets() {
  const builtIn = getBuiltInTraitorSets();
  const builtInIds = new Set(builtIn.map((s) => s.id));
  const custom = getCustomTraitorSets().filter((s) => !builtInIds.has(s.id));
  return [...builtIn, ...custom];
}

export function getSeenTraitorPairs() {
  const list = read(KEYS.traitorSeenPairs, []);
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map((id) => String(id ?? '').trim()).filter(Boolean))];
}

export function markSeenTraitorPairs(pairIds) {
  const incoming = Array.isArray(pairIds) ? pairIds : (pairIds != null ? [pairIds] : []);
  const cleanIncoming = incoming.map((id) => String(id ?? '').trim()).filter(Boolean);
  const merged = [...new Set([...getSeenTraitorPairs(), ...cleanIncoming])];
  return write(KEYS.traitorSeenPairs, merged);
}

export function clearSeenTraitorPairs() {
  return write(KEYS.traitorSeenPairs, []);
}

export function getSeenTraitorGroups() {
  const list = read(KEYS.traitorSeenGroups, []);
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map((id) => String(id ?? '').trim()).filter(Boolean))];
}

export function markSeenTraitorGroups(groupIds) {
  const incoming = Array.isArray(groupIds) ? groupIds : (groupIds != null ? [groupIds] : []);
  const cleanIncoming = [...new Set(incoming.map((id) => String(id ?? '').trim()).filter(Boolean))];
  if (!cleanIncoming.length) return true;
  const incomingSet = new Set(cleanIncoming);
  const merged = [...getSeenTraitorGroups().filter((id) => !incomingSet.has(id)), ...cleanIncoming];
  return write(KEYS.traitorSeenGroups, merged);
}

export function clearSeenTraitorGroups() {
  return write(KEYS.traitorSeenGroups, []);
}

function sanitizeSessionForStorage(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  if (!snapshot.sessionId || !snapshot.phase || !Array.isArray(snapshot.players)) return null;
  const clone = deepClone(snapshot);
  if (clone.reveal && typeof clone.reveal === 'object') {
    clone.reveal.isRevealed = false;
  }
  if (clone.voteUI && typeof clone.voteUI === 'object') {
    clone.voteUI.isBallotOpen = false;
  }
  return clone;
}

export function getActiveTraitorSession() {
  const stored = read(KEYS.traitorActiveSession, null);
  return sanitizeSessionForStorage(stored);
}

export function saveActiveTraitorSession(snapshot) {
  const safe = sanitizeSessionForStorage(snapshot);
  if (!safe) return clearActiveTraitorSession();
  return write(KEYS.traitorActiveSession, safe);
}

export function clearActiveTraitorSession() {
  try {
    localStorage.removeItem(PREFIX + KEYS.traitorActiveSession);
  } catch { /* yok say */ }
  delete memoryFallback[KEYS.traitorActiveSession];
  return true;
}

/* ═════════════ Kim Yapar? Depolama Yardımcıları ═════════════ */
function sanitizeKimyaparPlayers(list) {
  if (!Array.isArray(list)) return [];
  const usedIds = new Set();
  const result = [];
  for (const item of list) {
    const rawName = typeof item === 'string'
      ? item
      : (item && typeof item === 'object' ? item.name : '');
    const name = String(rawName ?? '').trim();
    if (!name) continue;
    let id = (item && typeof item === 'object' && item.id != null) ? String(item.id).trim() : '';
    while (!id || usedIds.has(id)) {
      id = uid('kp');
    }
    usedIds.add(id);
    result.push({ id, name });
  }
  return result;
}

export function getKimyaparPlayers() {
  return sanitizeKimyaparPlayers(read(KEYS.kimyaparPlayers, []));
}

export function saveKimyaparPlayers(players) {
  return write(KEYS.kimyaparPlayers, sanitizeKimyaparPlayers(players));
}

function normalizeKimyaparSettings(raw) {
  const stored = raw && typeof raw === 'object' ? raw : {};
  const merged = { ...DEFAULT_KIMYAPAR_SETTINGS, ...stored };

  const rawCats = Array.isArray(merged.selectedCategories)
    ? [...new Set(merged.selectedCategories.map((id) => String(id ?? '').trim()).filter(Boolean))]
    : [];
  const validCats = rawCats.filter((id) => id === 'all' || id === 'custom' || Boolean(KIMYAPAR_CATEGORY_MAP[id]));
  const selectedCategories = !validCats.length || validCats.includes('all') ? ['all'] : validCats;

  const rawTotalRounds = Number(merged.totalRounds);
  const totalRounds = Number.isFinite(rawTotalRounds) && KIMYAPAR_ROUND_OPTIONS.includes(rawTotalRounds)
    ? rawTotalRounds
    : DEFAULT_KIMYAPAR_SETTINGS.totalRounds;

  return {
    selectedCategories,
    totalRounds,
    hideVoters: Boolean(merged.hideVoters),
    allowSelfVote: Boolean(merged.allowSelfVote),
  };
}

export function getKimyaparSettings() {
  return normalizeKimyaparSettings(read(KEYS.kimyaparSettings, {}));
}

export function saveKimyaparSettings(settings) {
  return write(KEYS.kimyaparSettings, normalizeKimyaparSettings(settings));
}

function sanitizeCustomKimyaparQuestions(list) {
  if (!Array.isArray(list)) return [];
  const usedIds = new Set();
  const result = [];
  for (const item of list) {
    const normalized = normalizeKimyaparQuestion(item, 'custom');
    if (!normalized) continue;
    let id = String(normalized.id || '').trim();
    while (!id || usedIds.has(id)) {
      id = uid('kyc');
    }
    usedIds.add(id);
    const createdAt = (item && typeof item === 'object' && Number.isFinite(Number(item.createdAt)))
      ? Number(item.createdAt)
      : Date.now();
    result.push({
      id,
      text: normalized.text,
      category: 'custom',
      isCustom: true,
      createdAt,
    });
  }
  return result;
}

export function getCustomKimyaparQuestions() {
  return sanitizeCustomKimyaparQuestions(read(KEYS.kimyaparCustomQuestions, []));
}

export function saveCustomKimyaparQuestions(list) {
  return write(KEYS.kimyaparCustomQuestions, sanitizeCustomKimyaparQuestions(list));
}

export function addCustomKimyaparQuestion(text) {
  const cleanText = String(text ?? '').trim().replace(/\s+/g, ' ');
  if (!cleanText) return null;
  const created = {
    id: uid('kyc'),
    text: cleanText,
    category: 'custom',
    isCustom: true,
    createdAt: Date.now(),
  };
  const updated = [created, ...getCustomKimyaparQuestions()];
  saveCustomKimyaparQuestions(updated);
  return created;
}

export function deleteCustomKimyaparQuestion(id) {
  const targetId = String(id ?? '').trim();
  const updated = getCustomKimyaparQuestions().filter((q) => q.id !== targetId);
  saveCustomKimyaparQuestions(updated);
  return updated;
}

export function getAllKimyaparQuestions() {
  return [...getCustomKimyaparQuestions(), ...getBuiltInKimyaparQuestions()];
}

export function getSeenKimyaparQuestions() {
  const list = read(KEYS.kimyaparSeen, []);
  if (!Array.isArray(list)) return [];
  return [...new Set(list.map((id) => String(id ?? '').trim()).filter(Boolean))];
}

export function markSeenKimyaparQuestions(ids) {
  const incoming = Array.isArray(ids) ? ids : (ids != null ? [ids] : []);
  const cleanIncoming = incoming.map((id) => String(id ?? '').trim()).filter(Boolean);
  if (!cleanIncoming.length) return true;
  const merged = [...new Set([...getSeenKimyaparQuestions(), ...cleanIncoming])];
  return write(KEYS.kimyaparSeen, merged);
}

export function clearSeenKimyaparQuestions() {
  return write(KEYS.kimyaparSeen, []);
}

function sanitizeKimyaparSessionForStorage(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  if (!snapshot.sessionId || !snapshot.phase || !Array.isArray(snapshot.players)) return null;
  const clone = deepClone(snapshot);
  if (clone.voteUI && typeof clone.voteUI === 'object') {
    clone.voteUI.isBallotOpen = false;
  } else {
    clone.voteUI = { isBallotOpen: false };
  }
  return clone;
}

export function getActiveKimyaparSession() {
  const stored = read(KEYS.kimyaparActiveSession, null);
  return sanitizeKimyaparSessionForStorage(stored);
}

export function saveActiveKimyaparSession(snapshot) {
  const safe = sanitizeKimyaparSessionForStorage(snapshot);
  if (!safe) return clearActiveKimyaparSession();
  return write(KEYS.kimyaparActiveSession, safe);
}

export function clearActiveKimyaparSession() {
  try {
    localStorage.removeItem(PREFIX + KEYS.kimyaparActiveSession);
  } catch { /* yok say */ }
  delete memoryFallback[KEYS.kimyaparActiveSession];
  return true;
}
