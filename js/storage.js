/**
 * TabuTR – Kalıcı veri katmanı (LocalStorage).
 * Bütün okuma/yazma işlemleri bu modül üzerinden yapılır.
 */
import { DEFAULT_SETTINGS, DEFAULT_TEAMS, TIME_OPTIONS, ROUND_LIMITS, PASS_LIMITS } from './config.js';
import { getBuiltInWords } from './data/defaultWords.js';
import { clamp, deepClone } from './utils.js';

const PREFIX = 'tabutr.';
const KEYS = {
  settings: 'settings',
  defaultWords: 'words.default',
  customWords: 'words.custom',
  history: 'history',
  reports: 'reports',
  teams: 'teams.last',
  seen: 'words.seen',
  wordSet: 'wordset.last',
};

let memoryFallback = {};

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
  const s = { ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) };
  if (!TIME_OPTIONS.includes(Number(s.turnTime))) s.turnTime = DEFAULT_SETTINGS.turnTime;
  s.rounds = clamp(Number(s.rounds) || DEFAULT_SETTINGS.rounds, ROUND_LIMITS.min, ROUND_LIMITS.max);
  s.passes = clamp(Number.isFinite(Number(s.passes)) ? Number(s.passes) : DEFAULT_SETTINGS.passes, PASS_LIMITS.min, PASS_LIMITS.max);
  for (const k of ['soundAlerts', 'visualWarning', 'endSound', 'vibration']) s[k] = Boolean(s[k]);
  return s;
}
export function saveSettings(settings) {
  return write(KEYS.settings, settings);
}

/* ——— Kelime setleri ——— */
function sanitizeWords(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((w) => w && typeof w.word === 'string' && Array.isArray(w.taboo))
    .map((w) => ({ id: String(w.id), word: w.word, taboo: w.taboo.slice(0, 5).map(String) }));
}

/** type: 'default' | 'custom' */
export function getWords(type) {
  if (type === 'default') {
    const stored = read(KEYS.defaultWords, null);
    return stored ? sanitizeWords(stored) : getBuiltInWords();
  }
  return sanitizeWords(read(KEYS.customWords, []));
}
export function saveWords(type, list) {
  return write(type === 'default' ? KEYS.defaultWords : KEYS.customWords, list);
}
export function resetDefaultWords() {
  try { localStorage.removeItem(PREFIX + KEYS.defaultWords); } catch { /* yok say */ }
  delete memoryFallback[KEYS.defaultWords];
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
