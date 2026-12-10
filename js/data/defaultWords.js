/**
 * TabuTR – Varsayılan Türkçe Tabu kelime veri seti (4.000 kart, 4 zorluk seviyesi).
 * Her satır: [ana kelime, yasaklı1, yasaklı2, yasaklı3, yasaklı4, yasaklı5]
 */
import { WORDS_EASY } from './wordsEasy.js';
import { WORDS_MEDIUM } from './wordsMedium.js';
import { WORDS_HARD } from './wordsHard.js';
import { WORDS_VERY_HARD } from './wordsVeryHard.js';

const TIERS = [
  ['easy', WORDS_EASY],
  ['medium', WORDS_MEDIUM],
  ['hard', WORDS_HARD],
  ['very_hard', WORDS_VERY_HARD],
];

/** Varsayılan kelimeleri { id, word, taboo[], difficulty } yapısında döndürür. */
export function getBuiltInWords() {
  const list = [];
  let idx = 1;
  for (const [difficulty, rows] of TIERS) {
    for (const row of rows) {
      list.push({
        id: `d${idx++}`,
        word: row[0],
        taboo: row.slice(1, 6),
        difficulty,
      });
    }
  }
  return list;
}

export const BUILT_IN_COUNTS_BY_DIFFICULTY = {
  easy: WORDS_EASY.length,
  medium: WORDS_MEDIUM.length,
  hard: WORDS_HARD.length,
  very_hard: WORDS_VERY_HARD.length,
};

export const BUILT_IN_COUNT =
  WORDS_EASY.length + WORDS_MEDIUM.length + WORDS_HARD.length + WORDS_VERY_HARD.length;
