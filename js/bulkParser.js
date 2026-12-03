/**
 * TabuTR – Toplu kelime ve JSON içe aktarma ayrıştırıcısı.
 * Desteklenen satır biçimleri:
 *  - Sekme ile ayrılmış (Excel / Google E-Tablolar): Kelime\tt1\tt2\tt3\tt4\tt5[\tzorluk]
 *  - İki nokta / tire ile ayrılmış: Kelime: t1, t2, t3, t4, t5 [zor]  veya  Kelime - t1, t2, t3, t4, t5 (kolay)
 *  - Noktalı virgül ile ayrılmış: Kelime; t1; t2; t3; t4; t5[; zorluk]
 *  - Virgül ile ayrılmış (CSV): Kelime, t1, t2, t3, t4, t5[, zorluk]
 */
import { TABOO_COUNT, DIFFICULTY_MAP } from './config.js';
import { norm } from './utils.js';

const DIFFICULTY_TOKENS = new Map([
  ['kolay', 'easy'],
  ['easy', 'easy'],
  ['1', 'easy'],
  ['orta', 'medium'],
  ['medium', 'medium'],
  ['2', 'medium'],
  ['zor', 'hard'],
  ['hard', 'hard'],
  ['3', 'hard'],
  ['çok zor', 'very_hard'],
  ['cok zor', 'very_hard'],
  ['çokzor', 'very_hard'],
  ['cokzor', 'very_hard'],
  ['very_hard', 'very_hard'],
  ['very hard', 'very_hard'],
  ['veryhard', 'very_hard'],
  ['4', 'very_hard'],
]);

/** Zorluk metnini geçerli kimliğe çevirir; tanınmazsa null döner. */
export function parseDifficultyToken(raw) {
  if (raw == null) return null;
  const key = norm(String(raw)).replace(/[\[\]()]/g, '').trim();
  return DIFFICULTY_TOKENS.get(key) || null;
}

function cleanText(s) {
  return String(s ?? '').trim().replace(/\s+/g, ' ');
}

function splitCsvLine(line, delimiter) {
  const parts = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      parts.push(cleanText(cur));
      cur = '';
    } else {
      cur += ch;
    }
  }
  parts.push(cleanText(cur));
  return parts;
}

function extractTrailingTag(text) {
  const m = text.match(/^(.*?)\s*[\[(]([^\]()]+)[\])]\s*$/);
  if (!m) return { text, difficulty: null };
  const diff = parseDifficultyToken(m[2]);
  if (!diff) return { text, difficulty: null };
  return { text: m[1].trim(), difficulty: diff };
}

function parseLineFields(rawLine) {
  let line = rawLine.trim();
  let trailingDiff = null;

  const tagged = extractTrailingTag(line);
  if (tagged.difficulty) {
    line = tagged.text;
    trailingDiff = tagged.difficulty;
  }

  // 1. Sekme ile ayrılmış (Excel / E-Tablolar)
  if (line.includes('\t')) {
    const parts = line.split('\t').map(cleanText).filter((_, i, arr) => i < arr.length - 1 || arr[i] !== '');
    return { word: parts[0] || '', rest: parts.slice(1), trailingDiff };
  }

  // 2. İki nokta veya boşluklu tire ile ana kelime ayrımı: "Kelime: t1, t2, ..."
  const sepMatch = line.match(/^([^:–—-]+?)\s*(?::|\s+[-–—]\s+)\s*(.+)$/);
  if (sepMatch) {
    const word = cleanText(sepMatch[1]);
    let rhs = sepMatch[2].trim();
    const rhsTagged = extractTrailingTag(rhs);
    if (rhsTagged.difficulty && !trailingDiff) {
      rhs = rhsTagged.text;
      trailingDiff = rhsTagged.difficulty;
    }
    const delim = rhs.includes(';') ? ';' : rhs.includes('|') ? '|' : ',';
    const rest = splitCsvLine(rhs, delim).filter((x) => x !== '');
    return { word, rest, trailingDiff };
  }

  // 3. Noktalı virgül veya dik çizgi veya virgül (CSV)
  const delim = line.includes(';') ? ';' : line.includes('|') ? '|' : ',';
  const parts = splitCsvLine(line, delim);
  return { word: parts[0] || '', rest: parts.slice(1), trailingDiff };
}

function validateCard({ word, taboo, difficulty }, seenSet) {
  const cleanWord = cleanText(word);
  if (!cleanWord) return { error: 'Ana kelime boş.' };

  const cleanTaboo = (taboo || []).map(cleanText).filter(Boolean);
  if (cleanTaboo.length !== TABOO_COUNT) {
    return { error: `Tam ${TABOO_COUNT} yasaklı kelime gerekli (${cleanTaboo.length} bulundu).` };
  }
  if (new Set(cleanTaboo.map(norm)).size !== TABOO_COUNT) {
    return { error: 'Yasaklı kelimeler birbirinden farklı olmalı.' };
  }
  if (cleanTaboo.some((t) => norm(t) === norm(cleanWord))) {
    return { error: 'Yasaklı kelimeler ana kelimeyle aynı olamaz.' };
  }
  const key = norm(cleanWord);
  if (seenSet.has(key)) {
    return { duplicate: true, word: cleanWord };
  }
  seenSet.add(key);

  const validDiff = difficulty && DIFFICULTY_MAP[difficulty] ? difficulty : null;
  return { card: { word: cleanWord, taboo: cleanTaboo, difficulty: validDiff } };
}

/**
 * Metin bloğundan toplu Tabu kartları ayrıştırır.
 * @param {string} text
 * @param {{ existingWords?: {word:string}[], defaultDifficulty?: string|null }} [opts]
 */
export function parseBulkText(text, { existingWords = [], defaultDifficulty = null } = {}) {
  const seen = new Set((existingWords || []).map((w) => norm(w.word)));
  const fallbackDiff = parseDifficultyToken(defaultDifficulty) || (DIFFICULTY_MAP[defaultDifficulty] ? defaultDifficulty : null);
  const valid = [];
  const duplicates = [];
  const errors = [];

  const lines = String(text ?? '').split(/\r?\n/);
  lines.forEach((raw, idx) => {
    const lineNum = idx + 1;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) return;

    const { word, rest, trailingDiff } = parseLineFields(trimmed);
    let taboo = rest.slice();
    let lineDiff = trailingDiff;

    if (taboo.length === TABOO_COUNT + 1) {
      const maybeDiff = parseDifficultyToken(taboo[TABOO_COUNT]);
      if (maybeDiff) {
        lineDiff = lineDiff || maybeDiff;
        taboo = taboo.slice(0, TABOO_COUNT);
      }
    }

    const res = validateCard(
      { word, taboo, difficulty: lineDiff || fallbackDiff },
      seen,
    );
    if (res.error) errors.push({ line: lineNum, raw: trimmed, reason: res.error });
    else if (res.duplicate) duplicates.push({ line: lineNum, word: res.word });
    else valid.push(res.card);
  });

  return { valid, duplicates, errors };
}

/**
 * JSON metninden kelime listesi veya set içe aktarır.
 * Desteklenen biçimler:
 *  - { name?, description?, color?, words: [...] }
 *  - [ { word, taboo: [...], difficulty? }, ... ]
 *  - [ ["word", "t1", "t2", "t3", "t4", "t5", "diff?"], ... ]
 */
export function parseImportJSON(jsonText, { existingWords = [], defaultDifficulty = null } = {}) {
  let parsed;
  try {
    parsed = JSON.parse(String(jsonText ?? ''));
  } catch {
    return {
      setName: null,
      description: '',
      color: null,
      valid: [],
      duplicates: [],
      errors: [{ line: 1, raw: '', reason: 'Geçersiz JSON biçimi.' }],
    };
  }

  let setName = null;
  let description = '';
  let color = null;
  let items = parsed;

  if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
    if (typeof parsed.name === 'string') setName = cleanText(parsed.name);
    if (typeof parsed.description === 'string') description = cleanText(parsed.description);
    if (typeof parsed.color === 'string') color = parsed.color;
    items = Array.isArray(parsed.words) ? parsed.words : [];
  }

  if (!Array.isArray(items)) {
    return {
      setName,
      description,
      color,
      valid: [],
      duplicates: [],
      errors: [{ line: 1, raw: '', reason: 'JSON içinde geçerli bir kelime dizisi bulunamadı.' }],
    };
  }

  const seen = new Set((existingWords || []).map((w) => norm(w.word)));
  const fallbackDiff = parseDifficultyToken(defaultDifficulty) || (DIFFICULTY_MAP[defaultDifficulty] ? defaultDifficulty : null);
  const valid = [];
  const duplicates = [];
  const errors = [];

  items.forEach((entry, idx) => {
    const lineNum = idx + 1;
    let word = '';
    let taboo = [];
    let diff = null;

    if (Array.isArray(entry)) {
      word = entry[0];
      taboo = entry.slice(1, 1 + TABOO_COUNT);
      if (entry.length > 1 + TABOO_COUNT) diff = parseDifficultyToken(entry[1 + TABOO_COUNT]);
    } else if (entry && typeof entry === 'object') {
      word = entry.word;
      taboo = Array.isArray(entry.taboo) ? entry.taboo : [];
      diff = DIFFICULTY_MAP[entry.difficulty] ? entry.difficulty : parseDifficultyToken(entry.difficulty);
    } else {
      errors.push({ line: lineNum, raw: String(entry), reason: 'Geçersiz kart nesnesi.' });
      return;
    }

    const res = validateCard({ word, taboo, difficulty: diff || fallbackDiff }, seen);
    if (res.error) errors.push({ line: lineNum, raw: String(word || ''), reason: res.error });
    else if (res.duplicate) duplicates.push({ line: lineNum, word: res.word });
    else valid.push(res.card);
  });

  return { setName, description, color, valid, duplicates, errors };
}
