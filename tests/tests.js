/* TabuTR – Tarayıcı içi otomatik testler (birim + arayüz akışı). */
import { TabuGame, BombGame, MinWordsGame, PHASE } from '../js/game.js';
import { CharadesGame } from '../js/charadesGame.js';
import { PuppetGame } from '../js/puppetGame.js';
import {
  TraitorGame,
  TRAITOR_PHASE,
  TRAITOR_ROLE,
  TRAITOR_OUTCOME,
  minPlayersForTraitors,
  maxTraitorsForPlayers,
  validateTraitorSetup,
  pickTraitorCount,
  pickWordRounds,
} from '../js/traitorGame.js';
import {
  KimyaparGame,
  KIMYAPAR_PHASE,
  validateKimyaparSetup,
  computeKimyaparAwards,
} from '../js/kimyaparGame.js';
import { getBuiltInWords, BUILT_IN_COUNTS_BY_DIFFICULTY } from '../js/data/defaultWords.js';
import { getBuiltInCharadesWords, getBuiltInCharadesTasks, getBuiltInCharadesScenes } from '../js/data/charadesData.js';
import { getBuiltInPuppetCards } from '../js/data/puppetData.js';
import {
  TRAITOR_DATA_SCHEMA_VERSION,
  getBuiltInTraitorSets,
  normalizeTraitorGroup,
  normalizeTraitorPair,
  normalizeTraitorSet,
  countGroupCombinations,
  countSetStats,
  getGroupsForSelectedSets,
  getPairsForSelectedSets,
} from '../js/data/traitorData.js';
import {
  KIMYAPAR_CATEGORIES,
  KIMYAPAR_CATEGORY_MAP,
  getBuiltInKimyaparQuestions,
  normalizeKimyaparQuestion,
  getQuestionsForCategories,
} from '../js/data/kimyaparData.js';
import { parseBulkText, parseImportJSON } from '../js/bulkParser.js';
import {
  getCustomSets,
  createCustomSet,
  updateCustomSet,
  deleteCustomSet,
  getTraitorPlayers,
  saveTraitorPlayers,
  getTraitorSettings,
  saveTraitorSettings,
  getCustomTraitorSets,
  saveCustomTraitorSets,
  getTraitorWordSets,
  getSeenTraitorPairs,
  markSeenTraitorPairs,
  clearSeenTraitorPairs,
  getSeenTraitorGroups,
  markSeenTraitorGroups,
  clearSeenTraitorGroups,
  getActiveTraitorSession,
  saveActiveTraitorSession,
  clearActiveTraitorSession,
  getKimyaparPlayers,
  saveKimyaparPlayers,
  getKimyaparSettings,
  saveKimyaparSettings,
  getCustomKimyaparQuestions,
  saveCustomKimyaparQuestions,
  addCustomKimyaparQuestion,
  deleteCustomKimyaparQuestion,
  getAllKimyaparQuestions,
  getSeenKimyaparQuestions,
  markSeenKimyaparQuestions,
  clearSeenKimyaparQuestions,
  getActiveKimyaparSession,
  saveActiveKimyaparSession,
  clearActiveKimyaparSession,
} from '../js/storage.js';
import { encodeSetToCode, decodeSetFromCode, formatShareMessage, buildShareUrl } from '../js/share.js';

const out = document.getElementById('results');
const lines = [];
let passed = 0;
let failed = 0;
function ok(cond, name) {
  if (cond) { passed++; lines.push(`✔ ${name}`); }
  else { failed++; lines.push(`✘ BAŞARISIZ: ${name}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ═══════════ Birim testleri: oyun motoru ═══════════ */
function makeWords(n) {
  return Array.from({ length: n }, (_, i) => ({ id: `w${i}`, word: `Kelime${i}`, taboo: ['a', 'b', 'c', 'd', 'e'], source: 'default' }));
}
function newGame({ blue = ['A', 'B', 'C'], red = ['X', 'Y'], rounds = 6, passes = 3, words = makeWords(25), seenIds = [] } = {}) {
  return new TabuGame({
    teams: { blue: { name: 'Mavi', players: blue }, red: { name: 'Kırmızı', players: red } },
    settings: { rounds, passes, turnTime: 60 },
    words, seenIds,
  });
}

function unitTests() {
  // Veri seti
  const data = getBuiltInWords();
  ok(data.length === 5000, `Varsayılan veri seti tam 5000 kart içeriyor (${data.length})`);
  ok(
    BUILT_IN_COUNTS_BY_DIFFICULTY.easy === 1500 &&
    BUILT_IN_COUNTS_BY_DIFFICULTY.medium === 1500 &&
    BUILT_IN_COUNTS_BY_DIFFICULTY.hard === 1000 &&
    BUILT_IN_COUNTS_BY_DIFFICULTY.very_hard === 1000,
    'Zorluk dağılımı doğru (Kolay: 1500, Orta: 1500, Zor: 1000, Çok Zor: 1000)',
  );
  ok(data.every((w) => w.word && w.taboo.length === 5 && w.taboo.every((t) => t.trim()) && w.difficulty), 'Her kartta ana kelime + 5 yasaklı kelime + zorluk seviyesi var');
  const names = data.map((w) => w.word.toLocaleLowerCase('tr-TR'));
  const dups = names.filter((n, i) => names.indexOf(n) !== i);
  ok(dups.length === 0, `Varsayılan sette tekrar eden ana kelime yok ${dups.length ? '(' + dups.join(', ') + ')' : ''}`);
  const badTaboo = data.filter((w) => new Set(w.taboo.map((t) => t.toLocaleLowerCase('tr-TR'))).size !== 5 || w.taboo.some((t) => t.toLocaleLowerCase('tr-TR') === w.word.toLocaleLowerCase('tr-TR')));
  ok(badTaboo.length === 0, `Yasaklı kelimeler benzersiz ve ana kelimeden farklı ${badTaboo.map((w) => w.word).join(', ')}`);

  // Ana kelimenin parçası yasaklı kelimede olmamalı
  const tokensOf = (s) => s.toLocaleLowerCase('tr-TR').split(/[^a-zçğıöşü0-9]+/).filter((t) => t.length >= 2);
  const overlapCards = data.filter((w) => {
    const wNorm = w.word.toLocaleLowerCase('tr-TR');
    const wToks = tokensOf(w.word);
    return w.taboo.some((t) => {
      const tNorm = t.toLocaleLowerCase('tr-TR');
      const tToks = tokensOf(t);
      if (wToks.some((wt) => wt.length >= 3 && tNorm.includes(wt))) return true;
      if (tToks.some((tt) => tt.length >= 3 && wNorm.includes(tt))) return true;
      return wToks.some((wt) => wt.length >= 4 && tToks.some((tt) => tt.length >= 4 && tt.startsWith(wt.slice(0, 4))));
    });
  });
  ok(overlapCards.length === 0, `Ana kelimenin parçasını/kökünü içeren yasaklı kelime yok (${overlapCards.length})`);

  // Toplu kelime ayrıştırıcı
  const bulkInput = [
    '# yorum satırı',
    'Kütüphane: Kitap, Sessiz, Okumak, Raf, Ödünç [kolay]',
    'Spotify; Müzik; Dinlemek; Podcast; Yeşil; Çalma Listesi; orta',
    'Paradoks, Çelişki, Mantık, İmkansız, Döngü, Bulmaca, zor',
    'Entropi\tDüzensizlik\tTermodinamik\tEnerji\tFizik\tSistem\tçok zor',
    'Kütüphane: Tekrar, A, B, C, D',
    'HatalıSatır: Eksik, Kelime',
  ].join('\n');
  const parsed = parseBulkText(bulkInput, { existingWords: [{ word: 'Mevcut' }] });
  ok(parsed.valid.length === 4, `Toplu ayrıştırıcı 4 geçerli biçimi (:, ;, ,, sekme) tanıdı (${parsed.valid.length})`);
  ok(
    parsed.valid[0].difficulty === 'easy' &&
    parsed.valid[1].difficulty === 'medium' &&
    parsed.valid[2].difficulty === 'hard' &&
    parsed.valid[3].difficulty === 'very_hard',
    'Toplu ayrıştırıcı 4 zorluk etiketini de doğru atadı',
  );
  ok(parsed.duplicates.length === 1 && parsed.errors.length === 1, 'Toplu ayrıştırıcı tekrarları ve hatalı satırları ayırdı');

  const jsonParsed = parseImportJSON(JSON.stringify({
    name: 'Örnek JSON',
    words: [['TestKelime', 'a', 'b', 'c', 'd', 'e', 'zor']],
  }));
  ok(jsonParsed.setName === 'Örnek JSON' && jsonParsed.valid.length === 1 && jsonParsed.valid[0].difficulty === 'hard', 'JSON set içe aktarma doğru çalışıyor');

  // Çoklu özel set depolama + eski sürüm göçü
  const storageBackup = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith('tabutr.')) storageBackup[k] = localStorage.getItem(k);
  }
  Object.keys(storageBackup).forEach((k) => localStorage.removeItem(k));
  try {
    localStorage.setItem('tabutr.words.custom', JSON.stringify([{ id: 'old1', word: 'EskiKart', taboo: ['1', '2', '3', '4', '5'] }]));
    const migrated = getCustomSets();
    ok(migrated.length === 1 && migrated[0].words[0].word === 'EskiKart', 'Eski tekli özel kelime seti otomatik olarak çoklu set yapısına taşındı');
    const s2 = createCustomSet({ name: 'İkinci Set', words: [] });
    ok(getCustomSets().length === 2, 'Birden fazla özel set oluşturulabiliyor');
    updateCustomSet(s2.id, { name: 'Güncel Set' });
    ok(getCustomSets().find((s) => s.id === s2.id)?.name === 'Güncel Set', 'Özel set adı güncellenebiliyor');
    deleteCustomSet(s2.id);
    ok(getCustomSets().length === 1, 'Özel set silinebiliyor');
  } finally {
    Object.keys(localStorage).filter((k) => k.startsWith('tabutr.')).forEach((k) => localStorage.removeItem(k));
    Object.entries(storageBackup).forEach(([k, v]) => localStorage.setItem(k, v));
  }

  // Takım sırası & tur sayısı
  let g = newGame({ rounds: 5 });
  const order = [];
  while (true) {
    const t = g.prepareTurn();
    if (!t) break;
    order.push(t.teamIndex);
    g.startTurn();
    g.endTurn();
  }
  ok(order.length === 10, '5 tur = 10 anlatma sırası');
  ok(order.every((t, i) => t === i % 2), 'Takımlar her zaman dönüşümlü (Mavi başlar)');
  ok(g.phase === PHASE.GAME_OVER && g.completedRounds === 5, 'Tur sayısı tamamlanınca oyun otomatik biter');

  // Adil oyuncu dağılımı + tekrar etmeme
  let fair = true; let noBackToBack = true; let cycleOk = true;
  for (let k = 0; k < 300; k++) {
    g = newGame({ blue: ['A', 'B', 'C'], red: ['X', 'Y'], rounds: 6 });
    const seq = { 0: [], 1: [] };
    while (g.prepareTurn()) { seq[g.current.teamIndex].push(g.current.player); g.startTurn(); g.endTurn(); }
    const counts = Object.values(g.teams[0].playerTurns);
    if (!counts.every((c) => c === 2)) fair = false;
    if (!Object.values(g.teams[1].playerTurns).every((c) => c === 3)) fair = false;
    for (const s of Object.values(seq)) {
      for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) noBackToBack = false;
    }
    // Her döngüde herkes bir kez
    if (new Set(seq[0].slice(0, 3)).size !== 3 || new Set(seq[0].slice(3, 6)).size !== 3) cycleOk = false;
  }
  ok(fair, 'Takım içi oyuncular eşit sayıda anlatıyor (300 simülasyon)');
  ok(cycleOk, 'Herkes seçilmeden aynı oyuncu tekrar seçilmiyor');
  ok(noBackToBack, 'Aynı oyuncu art arda iki kez anlatmıyor');

  // Puan & pas bağımsızlığı
  g = newGame({ passes: 2 });
  g.prepareTurn(); g.startTurn();
  g.correct(); g.correct(); g.taboo();
  ok(g.teams[0].score === 1 && g.teams[1].score === 0, 'DOĞRU +1, TABU −1; yalnızca aktif takım etkilenir');
  ok(g.pass() && g.pass() && g.teams[0].passesLeft === 0, 'PAS hakkı her kullanımda 1 azalır');
  const scoreBefore = g.teams[0].score;
  ok(g.pass() === null && !g.canPass(), 'Pas hakkı 0 iken PAS çalışmaz');
  ok(g.teams[0].score === scoreBefore, 'PAS puanı değiştirmez');
  g.endTurn();
  ok(g.endTurn() === PHASE.TURN_OVER && g.turnIndex === 1, 'Süre bitişi birden fazla tetiklense de tur bir kez biter');
  ok(g.startTurn() === null && g.correct() === null, 'Süresi biten tur yeniden başlatılamaz / cevap kabul etmez');
  g.prepareTurn(); g.startTurn();
  ok(g.teams[1].passesLeft === 2 && g.canPass(), 'Kırmızı takımın pas hakkı bağımsız');
  g.taboo();
  ok(g.teams[1].score === -1 && g.teams[0].score === 1, 'Takım puanları bağımsız tutuluyor');

  // Kalan tur
  g = newGame({ rounds: 3 });
  g.prepareTurn();
  ok(g.remainingRounds === 3 && g.currentRound === 1, 'Başlangıçta kalan tur = 3');
  g.startTurn(); g.endTurn(); g.prepareTurn();
  ok(g.remainingRounds === 3 && g.currentRound === 1, 'Kırmızı anlatırken hâlâ 1. tur');
  g.startTurn(); g.endTurn(); g.prepareTurn();
  ok(g.remainingRounds === 2 && g.currentRound === 2, 'İki takım da anlatınca tur sayısı artar');

  // Kelime tekrar etmeme ve yeniden karıştırma
  g = newGame({ words: makeWords(25), rounds: 20 });
  g.prepareTurn();
  const shown = [g.startTurn().id];
  for (let i = 0; i < 24; i++) shown.push(g.correct().id);
  ok(new Set(shown).size === 25, 'Havuz bitene kadar hiçbir kelime tekrar etmiyor');
  const last = shown[shown.length - 1];
  const after = g.correct();
  ok(after && after.id !== last && g.reshuffleCount === 1, 'Havuz bitince yeniden karıştırılıyor (son kelime hemen tekrar gelmez)');

  // Farklı oyunlarda farklı sıra
  const firsts = new Set();
  for (let i = 0; i < 10; i++) { const x = newGame({ words: makeWords(50) }); x.prepareTurn(); firsts.add(x.startTurn().id); }
  ok(firsts.size > 3, 'Her yeni oyunda kelime sırası farklı');

  // Görülmemiş kelimelere öncelik
  const seen = makeWords(25).slice(0, 20).map((w) => w.id);
  g = newGame({ words: makeWords(25), seenIds: seen });
  g.prepareTurn();
  const firstFive = [g.startTurn().id, g.correct().id, g.correct().id, g.correct().id, g.correct().id];
  ok(firstFive.every((id) => !seen.includes(id)), 'Önceki oyunlarda görülmeyen kelimelere öncelik veriliyor');

  // Hatalı kurulum
  let threw = false;
  try { newGame({ red: [] }); } catch { threw = true; }
  ok(threw, 'Oyuncusu olmayan takımla oyun başlatılamaz');
  let threwOne = false;
  try { newGame({ blue: ['Ali'], red: ['Can', 'Ece'] }); } catch { threwOne = true; }
  ok(threwOne, 'Takım başına 2 oyuncudan az (toplam 4 kişiden az) iken oyun başlatılamaz');

  // Hedef puan modu
  g = new TabuGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { winMode: 'targetScore', targetScore: 2, passes: 1, turnTime: 60 },
    words: makeWords(25),
  });
  g.prepareTurn(); g.startTurn();
  g.correct(); g.correct(); // Mavi: 2 (hedefe ulaştı ama Kırmızı daha oynamadı)
  ok(g.endTurn() === PHASE.TURN_OVER, 'Hedef puan modunda tur bitmeden (Kırmızı anlatmadan) oyun bitmez');
  g.prepareTurn(); g.startTurn();
  g.correct(); g.correct(); // Kırmızı: 2 (beraberlik → devam etmeli)
  ok(g.endTurn() === PHASE.TURN_OVER, 'Hedef puanda beraberlik varsa oyun devam eder');
  g.prepareTurn(); g.startTurn();
  g.correct(); // Mavi: 3
  g.endTurn();
  g.prepareTurn(); g.startTurn();
  ok(g.endTurn() === PHASE.GAME_OVER && g.getResult().winner === 'blue', 'Hedef puanda tam tur sonunda önde olan kazanır');

  // Esnek tabu cezası, sınırsız pas ve altın kart
  g = new TabuGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { rounds: 2, passes: 0, unlimitedPasses: true, tabooPenalty: 2, goldenCards: true, turnTime: 60 },
    words: makeWords(25),
    rng: () => 0.01, // her kart altın kart olacak (< 0.15)
  });
  g.prepareTurn();
  const firstCard = g.startTurn();
  ok(firstCard.isGolden === true, 'Altın kart özelliği aktifken kart altın olarak işaretlenebiliyor');
  g.correct();
  ok(g.teams[0].score === 2, 'Altın kart doğru bilindiğinde +2 puan kazandırıyor');
  g.taboo();
  ok(g.teams[0].score === 0, 'Tabu cezası −2 puan olarak uygulanıyor');
  ok(g.canPass() && g.pass() && g.pass(), 'Sınırsız pas aktifken pas hakkı 0 olsa bile pas geçilebiliyor');

  // Tur başına pas modu (maksimum 7 sınırıyla)
  g = new TabuGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { rounds: 2, passMode: 'turn', turnPasses: 2, turnTime: 60 },
    words: makeWords(25),
  });
  g.prepareTurn(); g.startTurn();
  ok(g.pass() && g.pass() && g.pass() === null && !g.canPass(), 'Tur başına pas modunda belirlenen hak kadar pas geçilebilir');
  g.endTurn();
  g.prepareTurn(); g.startTurn();
  ok(g.activePassesLeft === 2 && g.canPass(), 'Yeni turda pas hakkı sıfırlanır');
  g.endTurn();
  g.prepareTurn(); g.startTurn();
  ok(g.activePassesLeft === 2 && g.canPass(), 'Mavi takımın yeni turunda pas hakkı tekrar 2 olur');

  const gCapped = new TabuGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { rounds: 1, passMode: 'turn', turnPasses: 15, turnTime: 60 },
    words: makeWords(25),
  });
  ok(gCapped.turnPasses === 7, 'Tur başına pas hakkı en fazla 7 olarak sınırlandırılır');

  // Ağırlıklı zorluk olasılığı (Kolay 35 / Orta 35 / Zor 20 / Çok Zor 10)
  const mixedDeck = [
    ...Array.from({ length: 150 }, (_, i) => ({ id: `e${i}`, word: `E${i}`, taboo: ['a', 'b', 'c', 'd', 'e'], difficulty: 'easy', source: 'default' })),
    ...Array.from({ length: 150 }, (_, i) => ({ id: `m${i}`, word: `M${i}`, taboo: ['a', 'b', 'c', 'd', 'e'], difficulty: 'medium', source: 'default' })),
    ...Array.from({ length: 150 }, (_, i) => ({ id: `h${i}`, word: `H${i}`, taboo: ['a', 'b', 'c', 'd', 'e'], difficulty: 'hard', source: 'default' })),
    ...Array.from({ length: 150 }, (_, i) => ({ id: `v${i}`, word: `V${i}`, taboo: ['a', 'b', 'c', 'd', 'e'], difficulty: 'very_hard', source: 'default' })),
  ];
  const wg = newGame({ words: mixedDeck, rounds: 10 });
  wg.prepareTurn();
  const drawn = { easy: 0, medium: 0, hard: 0, very_hard: 0 };
  let card = wg.startTurn();
  for (let i = 0; i < 200; i++) {
    drawn[card.difficulty]++;
    card = wg.correct();
  }
  ok((drawn.easy + drawn.medium) > drawn.very_hard * 2, `Ağırlıklı dağılımda Kolay+Orta (${drawn.easy + drawn.medium}) Çok Zor (${drawn.very_hard}) kartlardan belirgin şekilde fazla`);

  // Bomba modu (Sıcak Patates)
  const bg = new BombGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { rounds: 2, passes: 2, turnTime: 60 },
    words: makeWords(25),
    rng: () => 0.5,
  });
  const b1 = bg.prepareBomb();
  ok(b1.fuseSeconds >= 30 && b1.fuseSeconds <= 60 && b1.teamKey === 'blue', 'Bomba modu 30–60 sn gizli fitil ile başlar');
  ok(
    b1.criticalAt >= 5 && b1.criticalAt < b1.warnAt && b1.warnAt < b1.fuseSeconds,
    'Bomba hızlanma ve renk değişimi eşikleri fitil içinde geçerli aralıklarda belirlenir',
  );
  ok(
    bg.circleOrder.length === 4 &&
    bg.circleOrder[0].teamKey === 'blue' &&
    bg.circleOrder[1].teamKey === 'red',
    'Bomba modu başlamadan önce dönüşümlü oturma sırası oluşturulur',
  );
  bg.startBomb();
  const afterCorrect = bg.correct();
  ok(
    afterCorrect.team.key === 'red' &&
    afterCorrect.player === bg.circleOrder[1].player &&
    bg.current.handoffs === 1,
    'Bomba modunda DOĞRU telefonu oturma sırasındaki karşı takım oyuncusuna devreder',
  );
  const afterTaboo = bg.taboo();
  ok(afterTaboo.fusePenalty === 4 && bg.activeTeam.key === 'red', 'Bomba modunda TABU 4 sn ceza keser ve bomba aynı takımda kalır');
  const exp = bg.explode();
  ok(exp.explodedTeam.key === 'red' && exp.winnerTeam.key === 'blue' && bg.teams[0].score === 1, 'Bomba kimin elinde patlarsa karşı takım +1 puan alır');
  const initialCircle = bg.circleOrder.map((s) => `${s.teamKey}:${s.player}`);
  const b2 = bg.prepareBomb();
  ok(
    b2.seatIndex === 2 &&
    b2.player === bg.circleOrder[2].player &&
    bg.circleOrder.map((s) => `${s.teamKey}:${s.player}`).join('|') === initialCircle.join('|'),
    'Bomba modunda oturma sırası oyun boyunca sabit kalır ve sonraki bomba sıradaki oyuncudan devam eder',
  );
  bg.startBomb();
  const afterCorrect2 = bg.correct();
  ok(afterCorrect2.player === bg.circleOrder[3].player && bg.current.seatIndex === 3, '2. bombada da devir sabit oturma sırasını takip eder');
  bg.explode();
  ok(bg.phase === PHASE.GAME_OVER, 'Belirlenen bomba sayısı tamamlanınca Bomba Modu biter');

  // Bomba modu 3 vs 2 sıra adaleti (küçük takımda aynı oyuncu üst üste gelmez)
  const bg32 = new BombGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B', 'C'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { rounds: 6, passes: 2, winMode: 'rounds' },
    words: makeWords(30),
  });
  bg32.prepareBomb();
  bg32.startBomb();
  const redSeq = [];
  for (let i = 0; i < 12; i++) {
    if (bg32.current.teamKey === 'red') redSeq.push(bg32.current.player);
    bg32.correct();
  }
  const redNoBackToBack = redSeq.every((p, idx) => idx === 0 || p !== redSeq[idx - 1]);
  ok(redSeq.length === 6 && redNoBackToBack, `Bomba modunda 3v2 eşleşmesinde Kırmızı sırası üst üste tekrar etmez (${redSeq.join(', ')})`);

  // Bomba modu özel süre aralığı
  const bgCustom = new BombGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['C', 'D'] } },
    settings: { rounds: 1, passes: 2, winMode: 'rounds', bombRange: '90-120' },
    words: makeWords(20),
  });
  const bc1 = bgCustom.prepareBomb();
  ok(
    bc1.fuseSeconds >= 90 && bc1.fuseSeconds <= 120 && bgCustom.bombRangeLabel === '90–120 sn',
    `Bomba modu 90–120 sn özel süre aralığını uygular (${bc1.fuseSeconds} sn)`,
  );

  // Az Kelime Modu (MinWordsGame): sınırsız pas + tur başına seçilen kelime sayısı + kümülatif toplam
  const mw = new MinWordsGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['C', 'D'] } },
    settings: { rounds: 2, passes: 0, passMode: 'game', minWordsPassPenalty: 5, minWordsPerTurn: 2 },
    words: makeWords(25),
  });
  ok(mw.unlimitedPasses === true && mw.wordsPerTurn === 2, 'Az Kelime Modunda pas her zaman sınırsızdır ve tur başına kelime sayısı ayarlanır');
  mw.prepareTurn();
  mw.startTurn();
  mw.addWord(); mw.addWord(); mw.addWord();
  mw.undoWord();
  ok(mw.current.cardWords === 2 && mw.current.turnWords === 2, 'Az Kelime Modunda +1 Kelime ve Geri Al doğru çalışıyor');
  mw.pass();
  ok(mw.current.turnWords === 7 && mw.current.cardWords === 0 && mw.canPass() === true, 'Az Kelime Modunda Pas sınırsızdır ve seçilen cezayı (+5) ekler');
  const c1 = mw.correct(); // 1. kart (cardWords=0 -> min 1 => turnWords=8), tur bitmez!
  ok(c1.finished === false && mw.phase === PHASE.PLAYING && mw.current.solvedCount === 1, 'Az Kelime Modunda belirlenen kelime sayısına ulaşılmadan tur bitmez');
  mw.addWord(); mw.addWord(); // 2. kart (+2 => turnWords=10)
  const c2 = mw.correct();
  ok(c2.finished === true && mw.teams[0].score === 10, `Az Kelime Modunda hedef kelime sayısı tamamlanınca tur biter ve toplam yazılır (${mw.teams[0].score})`);

  // Kırmızı 1. tur: 2 kartı 1+1 = 2 kelime ile anlatır
  mw.prepareTurn(); mw.startTurn();
  mw.addWord(); mw.correct();
  mw.addWord(); mw.correct();
  ok(mw.teams[1].score === 2, 'Az Kelime Modunda Kırmızı takım 1. tur skoru doğru');

  // 2. tur: skorlar oyun sonuna kadar kümülatif artar
  mw.prepareTurn(); mw.startTurn();
  mw.addWord(); mw.correct();
  mw.addWord(); mw.addWord(); mw.correct(); // Mavi +3 => 13
  mw.prepareTurn(); mw.startTurn();
  mw.addWord(); mw.addWord(); mw.correct();
  mw.addWord(); mw.addWord(); mw.correct(); // Kırmızı +4 => 6
  const mwRes = mw.getResult();
  ok(
    mw.phase === PHASE.GAME_OVER && mw.teams[0].score === 13 && mw.teams[1].score === 6 && mwRes.winner === 'red' && mwRes.scoreUnit === 'kelime',
    'Az Kelime Modunda kelime sayısı oyun boyunca artar ve en az toplam kelimeyle bitiren kazanır (6 < 13)',
  );
}

function charadesUnitTests() {
  const cWords = getBuiltInCharadesWords();
  const cTasks = getBuiltInCharadesTasks();
  const cScenes = getBuiltInCharadesScenes();
  ok(cWords.length === 900 && cTasks.length === 120 && cScenes.length === 120, `Sessiz Sinema veri seti hazır (${cWords.length} kelime, ${cTasks.length} görev, ${cScenes.length} sahne)`);
  ok(new Set(cWords.map((w) => w.word.toLocaleLowerCase('tr-TR'))).size === cWords.length, 'Sessiz Sinema kelimelerinde tekrar yok');
  ok(new Set(cTasks.map((t) => t.text.toLocaleLowerCase('tr-TR'))).size === cTasks.length, 'Sessiz Sinema görevlerinde tekrar yok');
  ok(new Set(cScenes.map((s) => s.scene.toLocaleLowerCase('tr-TR'))).size === cScenes.length, 'Sessiz Sinema sahnelerinde tekrar yok');

  // 1 kişi/takım + maksimum 10 pas + Klasik/Gizli Görev/Sahne puanlaması
  const cg = new CharadesGame({
    teams: { blue: { name: 'Mavi', players: ['TekOyuncu'] }, red: { name: 'Kırmızı', players: ['RakipOyuncu'] } },
    settings: { rounds: 1, passes: 25, modes: ['secret_task'], secretTaskBonus: 2, scenePoints: 2 },
    words: cWords.slice(0, 10),
    tasks: cTasks.slice(0, 10),
    scenes: cScenes.slice(0, 10),
  });
  ok(cg.passesPerTeam === 10 && cg.teams[0].passesLeft === 10, 'Sessiz Sinema pas hakkı en fazla 10 ile sınırlıdır ve takım başına 1 oyuncu kabul eder');
  cg.prepareTurn();
  const card1 = cg.startTurn();
  ok(card1.type === 'secret_task' && card1.word && card1.task, 'Gizli Görevli modda ana kelime ve gizli görev birlikte sunulur');
  const card2 = cg.correct({ taskCompleted: true });
  ok(cg.teams[0].score === 3 && card2.id !== card1.id, 'Gizli görev tamamlanınca +1 kelime +2 bonus (toplam 3) verilir ve yeni karta geçilir');
  cg.correct({ taskCompleted: false });
  ok(cg.teams[0].score === 4, 'Gizli görev yapılmadığında yalnızca +1 kelime puanı verilir');
  cg.pass();
  ok(cg.teams[0].score === 4 && cg.teams[0].passesLeft === 9, 'Pas puanı değiştirmez ve pas hakkını azaltır');
  cg.foul();
  ok(cg.teams[0].score === 3 && cg.current.taboo === 1, 'Konuştu cezası (-1 puan) uygular ve yeni karta geçer');
  cg.endTurn();
  ok(cg.phase === PHASE.TURN_OVER && cg.currentCard === null, 'Tur Bitti çağrısı turu sonlandırır');

  // Sahne modu (+2 puan)
  const sg = new CharadesGame({
    teams: { blue: { name: 'Mavi', players: ['A'] }, red: { name: 'Kırmızı', players: ['B'] } },
    settings: { rounds: 1, passes: 2, modes: ['scene'], scenePoints: 2 },
    scenes: cScenes.slice(0, 10),
  });
  sg.prepareTurn();
  const sc1 = sg.startTurn();
  ok(sc1.type === 'scene' && sc1.scene && sc1.answer, 'Sahne modunda sahne ve tahmin edilecek cevap gösterilir');
  sg.correct();
  ok(sg.teams[0].score === 2, 'Sahne modunda doğru tahmin +2 puan kazandırır');
  sg.endTurn();
  sg.prepareTurn(); sg.startTurn(); sg.endTurn();
  ok(sg.phase === PHASE.GAME_OVER && sg.getResult().mode === 'charades', 'Sessiz Sinema belirlenen tur sonunda biter');

  // Tur başına pas + hedef puan + Konuştu cezası (2)
  const tg = new CharadesGame({
    teams: { blue: { name: 'Mavi', players: ['A'] }, red: { name: 'Kırmızı', players: ['B'] } },
    settings: { winMode: 'targetScore', targetScore: 3, passMode: 'turn', turnPasses: 1, foulPenalty: 2, modes: ['classic'] },
    words: cWords.slice(0, 15),
  });
  tg.prepareTurn(); tg.startTurn();
  tg.pass();
  ok(!tg.canPass() && tg.current.passesLeft === 0, 'Sessiz Sinema tur başına pas hakkı bitince pas devre dışı kalır');
  tg.correct(); tg.correct(); tg.correct(); tg.correct(); // Mavi: 4
  tg.foul(); // Mavi: 4 - 2 = 2
  ok(tg.teams[0].score === 2, 'Sessiz Sinema özel Konuştu cezası (-2) doğru düşülür');
  tg.correct(); // Mavi: 3 (hedefe ulaştı ama Kırmızı turunu oynamadı)
  tg.endTurn();
  ok(tg.phase === PHASE.TURN_OVER, 'Hedef puan modunda eşit tur tamamlanmadan oyun bitmez');
  tg.prepareTurn(); tg.startTurn();
  ok(tg.current.passesLeft === 1 && tg.canPass(), 'Tur başına pas hakkı yeni turda sıfırlanır');
  tg.endTurn();
  ok(tg.phase === PHASE.GAME_OVER && tg.getResult().winner === 'blue', 'Tam tur sonunda hedef puana ulaşan takım kazanır');

  // Sınırsız pas
  const ug = new CharadesGame({
    teams: { blue: { name: 'Mavi', players: ['A'] }, red: { name: 'Kırmızı', players: ['B'] } },
    settings: { rounds: 1, passMode: 'unlimited', modes: ['classic'] },
    words: cWords.slice(0, 15),
  });
  ug.prepareTurn(); ug.startTurn();
  ug.pass(); ug.pass(); ug.pass(); ug.pass();
  ok(ug.canPass() && ug.unlimitedPasses === true, 'Sessiz Sinema sınırsız pas modunda pas hakkı hiç bitmez');
}

function puppetUnitTests() {
  const pCards = getBuiltInPuppetCards();
  ok(pCards.length === 240, `Kukla veri seti tam 240 kart içeriyor (${pCards.length})`);
  ok(
    pCards.every((c) => c.id && c.word && c.category && c.difficulty),
    'Her Kukla kartında id, eylem, kategori ve zorluk bilgisi var',
  );
  const pNorms = pCards.map((c) => c.word.toLocaleLowerCase('tr-TR'));
  const pDups = pNorms.filter((w, i) => pNorms.indexOf(w) !== i);
  ok(pDups.length === 0, `Kukla kartlarında tekrar eden eylem yok ${pDups.length ? '(' + pDups.join(', ') + ')' : ''}`);
  const pTooLong = pCards.filter((c) => c.word.trim().split(/\s+/).length > 3);
  ok(pTooLong.length === 0, `Kukla kartlarının tamamı en fazla 3 kelimelik (${pTooLong.map((c) => c.word).join(', ')})`);

  // Takım başına en az 2 oyuncu zorunluluğu
  let threwLowBlue = false;
  try {
    new PuppetGame({
      teams: { blue: { name: 'Mavi', players: ['Tek'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
      settings: { rounds: 1 },
      cards: pCards.slice(0, 20),
    });
  } catch { threwLowBlue = true; }
  let threwLowRed = false;
  try {
    new PuppetGame({
      teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['Tek'] } },
      settings: { rounds: 1 },
      cards: pCards.slice(0, 20),
    });
  } catch { threwLowRed = true; }
  ok(threwLowBlue && threwLowRed, 'Kukla Modu takım başına 2 oyuncudan az iken başlatmayı reddeder');

  // Adil Yönlendirici + Kukla eşleştirmesi (her turda narrator !== actor, herkes yönlendirici olmadan tekrar etmez)
  let pairDistinctOk = true;
  let narratorCycleOk = true;
  for (let sim = 0; sim < 40; sim++) {
    const pg = new PuppetGame({
      teams: { blue: { name: 'Mavi', players: ['A', 'B', 'C'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
      settings: { rounds: 6, passes: 3 },
      cards: pCards.slice(0, 30),
    });
    const blueNarrators = [];
    const redNarrators = [];
    while (true) {
      const t = pg.prepareTurn();
      if (!t) break;
      if (!t.narrator || !t.actor || t.narrator === t.actor) pairDistinctOk = false;
      if (t.teamIndex === 0) blueNarrators.push(t.narrator);
      else redNarrators.push(t.narrator);
      pg.startTurn();
      pg.endTurn();
    }
    if (new Set(blueNarrators.slice(0, 3)).size !== 3 || new Set(blueNarrators.slice(3, 6)).size !== 3) {
      narratorCycleOk = false;
    }
    if (new Set(redNarrators.slice(0, 2)).size !== 2 || new Set(redNarrators.slice(2, 4)).size !== 2) {
      narratorCycleOk = false;
    }
  }
  ok(pairDistinctOk, 'Kukla Modunda her turda Yönlendirici ve Kukla farklı oyunculardır');
  ok(narratorCycleOk, 'Kukla Modunda takımdaki herkes yönlendirici olmadan aynı oyuncu tekrar seçilmez');

  // 3 vs 2 kukla dağılım dengesi
  let actorBalanceOk = true;
  for (let sim = 0; sim < 30; sim++) {
    const pg32 = new PuppetGame({
      teams: { blue: { name: 'Mavi', players: ['A', 'B', 'C'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
      settings: { rounds: 12, passes: 3 },
      cards: pCards.slice(0, 30),
    });
    while (true) {
      const t = pg32.prepareTurn();
      if (!t) break;
      pg32.startTurn();
      pg32.endTurn();
    }
    const bVals = Object.values(pg32.teams[0].actorTurns);
    const rVals = Object.values(pg32.teams[1].actorTurns);
    if (Math.max(...bVals) - Math.min(...bVals) > 1 || Math.max(...rVals) - Math.min(...rVals) > 1) {
      actorBalanceOk = false;
    }
  }
  ok(actorBalanceOk, 'Kukla Modunda 3v2 oyununda kukla olma sayıları dengeli dağılır (fark <= 1)');

  // Puanlama: correct (+1), foul (-foulPenalty), pass (game modu) & rounds bitişi
  const pg1 = new PuppetGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { winMode: 'rounds', rounds: 1, passMode: 'game', passes: 1, foulPenalty: 2 },
    cards: pCards.slice(0, 20),
  });
  pg1.prepareTurn();
  const pc1 = pg1.startTurn();
  ok(Boolean(pc1?.word), 'Kukla Modu tur başlayınca kart çeker');
  pg1.correct(); pg1.correct(); // +2
  ok(pg1.teams[0].score === 2 && pg1.current.correct === 2, 'Kukla Modunda DOĞRU +1 puan verir');
  pg1.foul(); // -2 => 0
  ok(pg1.teams[0].score === 0 && pg1.current.taboo === 1, 'Kukla Modunda İHLAL seçilen cezayı (-2) düşer');
  ok(pg1.canPass() && pg1.pass() && !pg1.canPass() && pg1.pass() === null && pg1.teams[0].score === 0, 'Kukla Modunda oyun boyunca pas hakkı doğru çalışır ve puanı değiştirmez');
  pg1.endTurn();
  pg1.prepareTurn(); pg1.startTurn(); pg1.correct(); pg1.endTurn();
  ok(pg1.phase === PHASE.GAME_OVER && pg1.getResult().mode === 'puppet' && pg1.getResult().winner === 'red', 'Kukla Modunda tur sayısı dolunca oyun biter ve kazanan doğru belirlenir');

  // Tur başına pas + hedef puan modu
  const pg2 = new PuppetGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { winMode: 'targetScore', targetScore: 2, passMode: 'turn', turnPasses: 1, foulPenalty: 1 },
    cards: pCards.slice(0, 20),
  });
  pg2.prepareTurn(); pg2.startTurn();
  ok(pg2.pass() && !pg2.canPass() && pg2.current.passesLeft === 0, 'Kukla Modunda tur başına pas hakkı bitince pas devre dışı kalır');
  pg2.correct(); pg2.correct(); // Mavi: 2
  pg2.endTurn();
  ok(pg2.phase === PHASE.TURN_OVER, 'Kukla hedef puan modunda eşit tur tamamlanmadan oyun bitmez');
  pg2.prepareTurn(); pg2.startTurn();
  ok(pg2.canPass() && pg2.current.passesLeft === 1, 'Kukla tur başına pas hakkı yeni turda sıfırlanır');
  pg2.endTurn();
  ok(pg2.phase === PHASE.GAME_OVER && pg2.getResult().winner === 'blue', 'Kukla hedef puan modunda tam tur sonunda hedefe ulaşan kazanır');

  // Sınırsız pas modu
  const pg3 = new PuppetGame({
    teams: { blue: { name: 'Mavi', players: ['A', 'B'] }, red: { name: 'Kırmızı', players: ['X', 'Y'] } },
    settings: { rounds: 1, passMode: 'unlimited' },
    cards: pCards.slice(0, 20),
  });
  pg3.prepareTurn(); pg3.startTurn();
  pg3.pass(); pg3.pass(); pg3.pass(); pg3.pass();
  ok(pg3.canPass() && pg3.unlimitedPasses === true, 'Kukla sınırsız pas modunda pas hakkı hiç bitmez');
}

function traitorUnitTests() {
  // 1. Veri seti & şema v2 (Kelime Grupları / Nested Word Clusters) doğrulaması
  ok(TRAITOR_DATA_SCHEMA_VERSION === 2, 'Aramızdaki Hain veri şeması sürümü 2 (Kelime Grupları)');
  const sets = getBuiltInTraitorSets();
  const allGroups = getGroupsForSelectedSets(sets, ['all']);
  const allPairs = getPairsForSelectedSets(sets, ['all']);
  ok(sets.length === 8 && allGroups.length === 120, `Aramızdaki Hain veri seti 8 tematik set ve 120 kelime grubu içeriyor (${sets.length} set, ${allGroups.length} grup)`);
  ok(
    allGroups.every((g) => g.id && g.name && Array.isArray(g.words) && g.words.length >= 5 && g.words.length <= 7),
    'Her kelime grubu 5–7 benzersiz Türkçe kelime içeriyor',
  );
  const groupIdsUnique = new Set(allGroups.map((g) => g.id)).size === allGroups.length;
  const noIntraGroupDups = allGroups.every((g) => {
    const norms = g.words.map((w) => w.toLocaleLowerCase('tr-TR'));
    return new Set(norms).size === norms.length;
  });
  ok(groupIdsUnique && noIntraGroupDups, 'Grup kimlikleri benzersiz ve hiçbir grup içinde tekrar eden kelime yok');

  const totalOrderedCombos = sets.reduce((sum, s) => sum + countSetStats(s).orderedPairCount, 0);
  const totalUnorderedCombos = sets.reduce((sum, s) => sum + countSetStats(s).unorderedPairCount, 0);
  ok(
    totalOrderedCombos >= 3000 && allPairs.length === totalUnorderedCombos,
    `Kombinasyon sayısı 3000+ (${totalOrderedCombos} sıralı / ${totalUnorderedCombos} sırasız)`,
  );

  // Su Kütleleri (Okyanus, Deniz, Göl) ve tüm 7 başlangıç çifti kendi gruplarında birlikte bulunmalı
  const suGrubu = allGroups.find((g) => g.id === 'su-kutleleri');
  ok(
    suGrubu && ['Okyanus', 'Deniz', 'Göl'].every((w) => suGrubu.words.includes(w)),
    'Su Kütleleri grubunda Okyanus, Deniz ve Göl birlikte bulunuyor',
  );
  const starterPairs = [
    ['Kedi', 'Kaplan'],
    ['Deniz', 'Okyanus'],
    ['Kahve', 'Çay'],
    ['Uçak', 'Helikopter'],
    ['Doktor', 'Hemşire'],
    ['Elma', 'Armut'],
    ['Futbol', 'Basketbol'],
  ];
  const allStarterInGroups = starterPairs.every(([w1, w2]) =>
    allGroups.some((g) => g.words.includes(w1) && g.words.includes(w2)),
  );
  const allStarterInPairs = starterPairs.every(([w1, w2]) =>
    allPairs.some((p) => (p.normal === w1 && p.traitor === w2) || (p.normal === w2 && p.traitor === w1)),
  );
  ok(allStarterInGroups && allStarterInPairs, '7 başlangıç kelime çiftinin tamamı kendi gruplarında ve geriye dönük çift havuzunda mevcut');

  ok(
    allPairs.every((p) => p.id && p.normal && p.traitor && p.normal.toLocaleLowerCase('tr-TR') !== p.traitor.toLocaleLowerCase('tr-TR')),
    'Aramızdaki Hain genişletilmiş kelime çiftlerinde kendine eşit çift yok',
  );

  // Genişletilebilir şema v2 yardımcıları (normalizeTraitorGroup, countGroupCombinations, countSetStats, legacy pairs)
  const normG = normalizeTraitorGroup({ id: 'g1', name: 'Test', words: ['A', 'a', 'B', 'C'] });
  const comboStats = countGroupCombinations(normG);
  ok(
    normG && normG.words.length === 3 && comboStats.words === 3 && comboStats.unordered === 3 && comboStats.ordered === 6 &&
    normalizeTraitorGroup({ words: ['Tek'] }) === null,
    'normalizeTraitorGroup tekrarları temizliyor ve countGroupCombinations (3 kelime -> 3 sırasız / 6 sıralı) doğru hesaplıyor',
  );
  const customSet = normalizeTraitorSet({
    id: 'ozel-set',
    name: 'Özel Test Seti',
    groups: [{ id: 'og1', name: 'Özel Grup', words: ['X', 'Y', 'Z'] }],
    pairs: [['Çiçek', 'Ağaç'], { id: 'p2', normal: 'Gündüz', traitor: 'Gece' }, ['Aynı', 'aynı']],
  });
  const customStats = countSetStats(customSet);
  const customGroupsFlat = getGroupsForSelectedSets([customSet], ['all']);
  ok(
    customSet && customSet.groups.length === 1 && customSet.pairs.length === 2 &&
    customStats.groupCount === 3 && customStats.unorderedPairCount === 5 &&
    customGroupsFlat.length === 3 && customGroupsFlat.filter((g) => g.fixedDirection).length === 2 &&
    normalizeTraitorPair(['X', 'X']) === null,
    'normalizeTraitorSet, countSetStats ve getGroupsForSelectedSets hem yeni grupları hem eski pairs listesini destekliyor',
  );
  const singleSetGroups = getGroupsForSelectedSets(sets, [sets[0].id]);
  const singleSetPairs = getPairsForSelectedSets(sets, [sets[0].id]);
  ok(
    singleSetGroups.length === sets[0].groups.length &&
    singleSetPairs.length === countSetStats(sets[0]).unorderedPairCount,
    'getGroupsForSelectedSets ve getPairsForSelectedSets yalnızca seçili seti döndürüyor',
  );

  // Yardımcı: belirli isimlerle ve deterministik kurulumla oyun yaratıp konuşma sonuna kadar ilerletir
  const makePlayers = (names) => names.map((name, i) => ({ id: `p${i + 1}`, name }));
  const completeRevealAndSpeaking = (g) => {
    const pub0 = g.getPublicState();
    const n = pub0.players.length;
    for (let i = 0; i < n; i++) {
      g.openReveal();
      g.confirmRevealAndNext();
    }
    const totalSpeeches = g.getSpeakingState().totalSpeeches;
    for (let i = 0; i < totalSpeeches; i++) {
      g.advanceSpeaker();
    }
  };
  const castVotesInOrder = (g, targetByVoterId) => {
    for (const p of g.getPublicState().players) {
      g.castVote(p.id, targetByVoterId[p.id]);
    }
  };

  // Senaryo 1: 3 oyuncu, 1 hain + doğrulama kuralları
  ok(
    minPlayersForTraitors(1) === 3 && minPlayersForTraitors(2) === 5 && minPlayersForTraitors(3) === 7,
    'Minimum oyuncu hesaplaması doğru (1->3, 2->5, 3->7)',
  );
  ok(
    maxTraitorsForPlayers(2) === 0 && maxTraitorsForPlayers(3) === 1 && maxTraitorsForPlayers(4) === 1 &&
    maxTraitorsForPlayers(5) === 2 && maxTraitorsForPlayers(6) === 2 && maxTraitorsForPlayers(7) === 3 && maxTraitorsForPlayers(8) === 3,
    'Maksimum hain sayısı tüm oyuncu sayıları için doğru',
  );
  const vLow = validateTraitorSetup({ players: makePlayers(['A', 'B']), pairs: allPairs });
  const v3p2t = validateTraitorSetup({ players: makePlayers(['A', 'B', 'C']), traitorMode: 'manual', traitorCount: 2, pairs: allPairs });
  const v3p3t = validateTraitorSetup({ players: makePlayers(['A', 'B', 'C']), traitorMode: 'manual', traitorCount: 3, pairs: allPairs });
  ok(!vLow.ok && vLow.error.includes('en az 3'), '3 oyuncudan az iken kurulum Türkçe uyarıyla reddediliyor');
  ok(!v3p2t.ok && v3p2t.error.includes('en az 5') && !v3p3t.ok && v3p3t.error.includes('en az 7'), '3 oyuncuda manuel 2 veya 3 hain seçimi engelleniyor');

  const g3 = new TraitorGame({
    players: makePlayers(['Ali', 'Veli', 'Ayşe']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  let g3Traitors = 0;
  let g3Innocents = 0;
  for (let i = 0; i < 3; i++) {
    const b = g3.openReveal();
    if (b.role === TRAITOR_ROLE.TRAITOR) {
      g3Traitors++;
      ok(b.fellowTraitors.length === 0, 'Tek hainli oyunda hainin başka hain arkadaşı yok');
    } else {
      g3Innocents++;
    }
    g3.confirmRevealAndNext();
  }
  ok(g3Traitors === 1 && g3Innocents === 2, 'Senaryo 1: 3 oyuncu, 1 hain doğru atanıyor');

  // Senaryo 2: 5 oyuncu, 2 hain + Senaryo 15 & 16 (Hainler birbirini görür, masumlar görmez)
  const g5 = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D', 'E']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 2,
    roundMode: 'manual',
    wordRounds: 2,
  });
  const g5Briefings = [];
  for (let i = 0; i < 5; i++) {
    g5Briefings.push(g5.openReveal());
    g5.confirmRevealAndNext();
  }
  const g5TraitorBriefs = g5Briefings.filter((b) => b.role === TRAITOR_ROLE.TRAITOR);
  const g5InnocentBriefs = g5Briefings.filter((b) => b.role === TRAITOR_ROLE.INNOCENT);
  ok(g5TraitorBriefs.length === 2 && g5InnocentBriefs.length === 3, 'Senaryo 2: 5 oyuncu, 2 hain ve 3 masum doğru atanıyor');
  ok(
    g5TraitorBriefs.every((tb) => {
      const otherIds = g5TraitorBriefs.filter((x) => x.player.id !== tb.player.id).map((x) => x.player.id);
      return tb.fellowTraitors.length === 1 && tb.fellowTraitors[0].id === otherIds[0];
    }),
    'Senaryo 15: Hainler diğer hainleri eksiksiz ve doğru görüyor',
  );
  ok(
    g5InnocentBriefs.every((ib) => Array.isArray(ib.fellowTraitors) && ib.fellowTraitors.length === 0),
    'Senaryo 16: Masumlar hain kimliklerini asla görmüyor',
  );
  ok(
    new Set(g5InnocentBriefs.map((b) => b.word)).size === 1 &&
    new Set(g5TraitorBriefs.map((b) => b.word)).size === 1 &&
    g5InnocentBriefs[0].word !== g5TraitorBriefs[0].word,
    'Masumlar ortak normal kelimeyi, hainler ortak hain kelimesini alıyor',
  );

  // Senaryo 3: 8 oyuncu, 3 hain (her hain diğer 2 haini görür)
  const g8 = new TraitorGame({
    players: makePlayers(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 3,
    roundMode: 'manual',
    wordRounds: 3,
  });
  const g8Briefs = [];
  for (let i = 0; i < 8; i++) {
    g8Briefs.push(g8.openReveal());
    g8.confirmRevealAndNext();
  }
  const g8T = g8Briefs.filter((b) => b.role === TRAITOR_ROLE.TRAITOR);
  ok(
    g8T.length === 3 &&
    g8T.every((tb) => tb.fellowTraitors.length === 2 && !tb.fellowTraitors.some((f) => f.id === tb.player.id)) &&
    g8.getSpeakingState().totalSpeeches === 24,
    'Senaryo 3: 8 oyuncu, 3 hain doğru atanıyor, her hain diğer 2 haini görüyor ve 3 tur = 24 konuşma',
  );

  // Senaryo 4: Rastgele hain sayısı seçimi (3p -> hep 1, 5p -> 1..2, 8p -> 1..3)
  const rand3 = new Set();
  const rand5 = new Set();
  const rand8 = new Set();
  for (let i = 0; i < 120; i++) {
    rand3.add(pickTraitorCount({ playerCount: 3, traitorMode: 'random' }));
    rand5.add(pickTraitorCount({ playerCount: 5, traitorMode: 'random' }));
    rand8.add(pickTraitorCount({ playerCount: 8, traitorMode: 'random' }));
  }
  ok(
    rand3.size === 1 && rand3.has(1) &&
    rand5.has(1) && rand5.has(2) && rand5.size === 2 &&
    rand8.has(1) && rand8.has(2) && rand8.has(3) && rand8.size === 3,
    'Senaryo 4: Rastgele hain sayısı (3p: sadece 1, 5p: 1-2, 8p: 1-3) doğru çalışıyor',
  );

  // Senaryo 5: Rastgele kelime tur sayısı (1-3)
  const randRounds = new Set();
  for (let i = 0; i < 120; i++) {
    randRounds.add(pickWordRounds({ roundMode: 'random' }));
  }
  ok(
    randRounds.size === 3 && randRounds.has(1) && randRounds.has(2) && randRounds.has(3),
    'Senaryo 5: Rastgele kelime tur sayısı 1, 2 ve 3 değerlerini üretiyor',
  );

  // Aynı isimli oyuncular (duplicate names) + sıra koruma
  const gDup = new TraitorGame({
    players: [{ name: 'Ali' }, { name: 'Ali' }, { name: 'Ayşe' }, { name: 'Ali' }],
    pairs: allPairs,
    traitorMode: 'random',
    roundMode: 'manual',
    wordRounds: 1,
  });
  const dupPub = gDup.getPublicState();
  ok(
    dupPub.players.length === 4 &&
    new Set(dupPub.players.map((p) => p.id)).size === 4 &&
    dupPub.players.map((p) => p.name).join(',') === 'Ali,Ali,Ayşe,Ali',
    'Aynı isimli oyuncular benzersiz ID ile kabul ediliyor ve giriş sırası korunuyor',
  );
  // Gizlilik kontrolü (getPublicState hiçbir gizli alan sızdırmamalı)
  ok(
    dupPub.knownTraitorCount === null &&
    dupPub.actualTraitorCount === null &&
    dupPub.result === null &&
    !('roles' in dupPub) &&
    !('wordData' in dupPub),
    'Senaryo 17 (motor): getPublicState oyun bitmeden rol, kelime ve rastgele hain sayısını sızdırmıyor',
  );

  // Senaryo 6: 1. oylamada hain elenirse Masumlar kazanır
  const g6 = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const g6Briefs = [];
  for (let i = 0; i < 4; i++) { g6Briefs.push(g6.openReveal()); g6.confirmRevealAndNext(); }
  for (let i = 0; i < 4; i++) g6.advanceSpeaker();
  const traitor6 = g6Briefs.find((b) => b.role === TRAITOR_ROLE.TRAITOR).player.id;
  const inn6 = g6Briefs.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);

  // Kendine oy ve çift oy / sıra dışı oy reddi testleri
  const ballot6 = g6.openBallot();
  ok(!ballot6.candidates.some((c) => c.id === ballot6.voter.id), 'Oy pusulasında seçmenin kendisi listelenmiyor');
  let selfThrew = false;
  try { g6.castVote(ballot6.voter.id, ballot6.voter.id); } catch { selfThrew = true; }
  ok(selfThrew, 'Kendi kendine oy verme kesinlikle engelleniyor');
  let wrongVoterThrew = false;
  try { g6.castVote(g6.getPublicState().players[1].id, g6.getPublicState().players[0].id); } catch { wrongVoterThrew = true; }
  ok(wrongVoterThrew, 'Sırası olmayan oyuncunun oy vermesi engelleniyor');

  const votes6 = {};
  for (const id of inn6) votes6[id] = traitor6;
  votes6[traitor6] = inn6[0];
  const firstVoter6 = g6.getPublicState().players[0].id;
  g6.castVote(firstVoter6, votes6[firstVoter6]);
  let doubleVoteThrew = false;
  try { g6.castVote(firstVoter6, votes6[firstVoter6]); } catch { doubleVoteThrew = true; }
  ok(doubleVoteThrew, 'Aynı turda ikinci kez oy kullanma engelleniyor');
  for (const p of g6.getPublicState().players.slice(1)) g6.castVote(p.id, votes6[p.id]);

  const res6 = g6.getResult();
  ok(
    g6.phase === TRAITOR_PHASE.FINISHED &&
    res6.outcome === TRAITOR_OUTCOME.INNOCENTS_WIN &&
    res6.eliminated.length === 1 &&
    res6.eliminated[0].id === traitor6 &&
    res6.round2 === null,
    'Senaryo 6: 1. oylamada hain elenince Masumlar kazanıyor',
  );

  // Senaryo 7: 1. oylamada masum elenirse Hainler kazanır
  const g7 = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const g7Briefs = [];
  for (let i = 0; i < 4; i++) { g7Briefs.push(g7.openReveal()); g7.confirmRevealAndNext(); }
  for (let i = 0; i < 4; i++) g7.advanceSpeaker();
  const traitor7 = g7Briefs.find((b) => b.role === TRAITOR_ROLE.TRAITOR).player.id;
  const inn7 = g7Briefs.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);
  const targetInn7 = inn7[0];
  const votes7 = { [traitor7]: targetInn7, [inn7[1]]: targetInn7, [inn7[2]]: targetInn7, [targetInn7]: traitor7 };
  castVotesInOrder(g7, votes7);
  const res7 = g7.getResult();
  ok(
    res7 && res7.outcome === TRAITOR_OUTCOME.TRAITORS_WIN && res7.eliminated.length === 1 && res7.eliminated[0].id === targetInn7,
    'Senaryo 7: 1. oylamada masum elenince Hainler kazanıyor',
  );

  // Senaryo 8: 1. oylamada eşitlik -> 2. oylama yalnızca eşit adaylar arasında, sıfırdan oylarla
  const g8Tie = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const g8TieBriefs = [];
  for (let i = 0; i < 4; i++) { g8TieBriefs.push(g8Tie.openReveal()); g8Tie.confirmRevealAndNext(); }
  for (let i = 0; i < 4; i++) g8Tie.advanceSpeaker();
  const t8 = g8TieBriefs.find((b) => b.role === TRAITOR_ROLE.TRAITOR).player.id;
  const i8 = g8TieBriefs.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);
  // R1: t8 -> 2 oy, i8[0] -> 2 oy (eşitlik!)
  castVotesInOrder(g8Tie, { [t8]: i8[0], [i8[0]]: t8, [i8[1]]: t8, [i8[2]]: i8[0] });
  ok(
    g8Tie.phase === TRAITOR_PHASE.TIE_NOTICE &&
    g8Tie.getPublicState().voting.round1TopIds.length === 2,
    'Senaryo 8a: 1. oylamada eşitlik çıkınca TIE_NOTICE aşamasına geçiliyor',
  );
  g8Tie.proceedToSecondVote();
  const pubR2 = g8Tie.getPublicState();
  ok(
    pubR2.phase === TRAITOR_PHASE.VOTING_2 &&
    pubR2.voting.candidateIds.length === 2 &&
    pubR2.voting.candidateIds.includes(t8) &&
    pubR2.voting.candidateIds.includes(i8[0]),
    'Senaryo 8b: 2. oylama yalnızca eşit kalan adayları içeriyor',
  );
  // Aday olmayan oyuncuya oy reddedilmeli
  let nonCandThrew = false;
  try { g8Tie.castVote(pubR2.players[0].id, i8[1]); } catch { nonCandThrew = true; }
  ok(nonCandThrew, '2. oylamada eşit kalmayan oyuncuya oy verilemiyor');
  // R2: t8 -> 3 oy, i8[0] -> 1 oy (1. tur oyları taşınmamalı: toplam 3+1=4, 5+3 değil!)
  castVotesInOrder(g8Tie, { [t8]: i8[0], [i8[0]]: t8, [i8[1]]: t8, [i8[2]]: t8 });
  const res8 = g8Tie.getResult();
  const r2Sum = res8.round2.tally.reduce((s, r) => s + r.votes, 0);
  ok(
    res8.outcome === TRAITOR_OUTCOME.INNOCENTS_WIN &&
    r2Sum === 4 &&
    res8.round2.tally.find((r) => r.id === t8).votes === 3 &&
    res8.round2.tally.find((r) => r.id === i8[0]).votes === 1,
    'Senaryo 8c: 2. oylamada oylar sıfırdan sayılıyor (1. tur oyları taşınmıyor) ve kazanan doğru belirleniyor',
  );

  // Senaryo 9: 2. oylama eşitliği - eşitlerin TAMAMI HAİN -> Masumlar kazanır
  const g9 = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D', 'E', 'F']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 2,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const b9 = [];
  for (let i = 0; i < 6; i++) { b9.push(g9.openReveal()); g9.confirmRevealAndNext(); }
  for (let i = 0; i < 6; i++) g9.advanceSpeaker();
  const t9 = b9.filter((b) => b.role === TRAITOR_ROLE.TRAITOR).map((b) => b.player.id);
  const i9 = b9.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);
  const allTraitorsTieVotes = { [t9[0]]: t9[1], [t9[1]]: t9[0], [i9[0]]: t9[0], [i9[1]]: t9[0], [i9[2]]: t9[1], [i9[3]]: t9[1] };
  castVotesInOrder(g9, allTraitorsTieVotes);
  g9.proceedToSecondVote();
  castVotesInOrder(g9, allTraitorsTieVotes);
  const res9 = g9.getResult();
  ok(
    res9.outcome === TRAITOR_OUTCOME.INNOCENTS_WIN &&
    res9.eliminated.length === 2 &&
    res9.eliminated.every((e) => e.role === TRAITOR_ROLE.TRAITOR),
    'Senaryo 9: 2. oylamada eşit kalanların tamamı hainse tümü elenir ve Masumlar kazanır',
  );

  // Senaryo 10: 2. oylama eşitliği - eşitlerin TAMAMI MASUM -> Hainler kazanır
  const g10 = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const b10 = [];
  for (let i = 0; i < 4; i++) { b10.push(g10.openReveal()); g10.confirmRevealAndNext(); }
  for (let i = 0; i < 4; i++) g10.advanceSpeaker();
  const t10 = b10.find((b) => b.role === TRAITOR_ROLE.TRAITOR).player.id;
  const i10 = b10.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);
  const allInnTieVotes = { [t10]: i10[0], [i10[2]]: i10[1], [i10[0]]: i10[1], [i10[1]]: i10[0] };
  castVotesInOrder(g10, allInnTieVotes);
  g10.proceedToSecondVote();
  castVotesInOrder(g10, allInnTieVotes);
  const res10 = g10.getResult();
  ok(
    res10.outcome === TRAITOR_OUTCOME.TRAITORS_WIN &&
    res10.eliminated.length === 2 &&
    res10.eliminated.every((e) => e.role === TRAITOR_ROLE.INNOCENT),
    'Senaryo 10: 2. oylamada eşit kalanların tamamı masumsa tümü elenir ve Hainler kazanır',
  );

  // Senaryo 11: 2. oylama eşitliği - eşitlerde hem hain hem masum -> Berabere (kimse elenmez)
  const g11 = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const b11 = [];
  for (let i = 0; i < 4; i++) { b11.push(g11.openReveal()); g11.confirmRevealAndNext(); }
  for (let i = 0; i < 4; i++) g11.advanceSpeaker();
  const t11 = b11.find((b) => b.role === TRAITOR_ROLE.TRAITOR).player.id;
  const i11 = b11.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);
  const mixedTieVotes = { [t11]: i11[0], [i11[0]]: t11, [i11[1]]: t11, [i11[2]]: i11[0] };
  castVotesInOrder(g11, mixedTieVotes);
  g11.proceedToSecondVote();
  castVotesInOrder(g11, mixedTieVotes);
  const res11 = g11.getResult();
  ok(
    res11.outcome === TRAITOR_OUTCOME.DRAW && res11.eliminated.length === 0,
    'Senaryo 11: 2. oylamada eşit kalanlar karışık (hain+masum) ise kimse elenmez ve oyun Berabere biter',
  );

  // Senaryo 12: 3 veya daha fazla oyuncu eşit oyda (hem 3'lü tüm hain, hem 3'lü tüm masum, hem 3'lü karışık)
  // 12a: 9 oyunculu oyunda 3 hain 3'er oyla eşit -> Masumlar kazanır (3 hain elenir)
  const g12a = new TraitorGame({
    players: makePlayers(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 3,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const b12a = [];
  for (let i = 0; i < 9; i++) { b12a.push(g12a.openReveal()); g12a.confirmRevealAndNext(); }
  for (let i = 0; i < 9; i++) g12a.advanceSpeaker();
  const t12a = b12a.filter((b) => b.role === TRAITOR_ROLE.TRAITOR).map((b) => b.player.id);
  const i12a = b12a.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);
  const v12a = {
    [t12a[0]]: t12a[1], [t12a[1]]: t12a[2], [t12a[2]]: t12a[0],
    [i12a[0]]: t12a[0], [i12a[1]]: t12a[0],
    [i12a[2]]: t12a[1], [i12a[3]]: t12a[1],
    [i12a[4]]: t12a[2], [i12a[5]]: t12a[2],
  };
  castVotesInOrder(g12a, v12a);
  ok(g12a.phase === TRAITOR_PHASE.TIE_NOTICE && g12a.getPublicState().voting.round1TopIds.length === 3, 'Senaryo 12a: 3 oyunculu 1. tur eşitliği tespit edildi');
  g12a.proceedToSecondVote();
  castVotesInOrder(g12a, v12a);
  const res12a = g12a.getResult();
  ok(
    res12a.outcome === TRAITOR_OUTCOME.INNOCENTS_WIN && res12a.eliminated.length === 3,
    'Senaryo 12b: 3 eşit adayın tamamı hainse 3’ü de elenir ve Masumlar kazanır',
  );

  // 12c: 3 oyunculu oyunda 3-yönlü karışık eşitlik (1 hain + 2 masum, her biri 1 oy) -> Berabere
  const g12b = new TraitorGame({
    players: makePlayers(['X', 'Y', 'Z']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  completeRevealAndSpeaking(g12b);
  const p12b = g12b.getPublicState().players;
  const v12b = { [p12b[0].id]: p12b[1].id, [p12b[1].id]: p12b[2].id, [p12b[2].id]: p12b[0].id };
  castVotesInOrder(g12b, v12b);
  g12b.proceedToSecondVote();
  castVotesInOrder(g12b, v12b);
  const res12b = g12b.getResult();
  ok(
    res12b.outcome === TRAITOR_OUTCOME.DRAW && res12b.eliminated.length === 0 && res12b.round2.topIds.length === 3,
    'Senaryo 12c: 3-yönlü karışık (hain+masum) 2. tur eşitliği Berabere ve 0 elenen ile biter',
  );

  // 12d: 6 oyunculu oyunda 3 masum 2'şer oyla eşit -> Hainler kazanır (3 masum elenir)
  const g12c = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D', 'E', 'F']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const b12c = [];
  for (let i = 0; i < 6; i++) { b12c.push(g12c.openReveal()); g12c.confirmRevealAndNext(); }
  for (let i = 0; i < 6; i++) g12c.advanceSpeaker();
  const t12c = b12c.find((b) => b.role === TRAITOR_ROLE.TRAITOR).player.id;
  const i12c = b12c.filter((b) => b.role === TRAITOR_ROLE.INNOCENT).map((b) => b.player.id);
  // i12c[0], i12c[1], i12c[2] her biri 2 oy alsın
  const v12c = {
    [t12c]: i12c[0],
    [i12c[3]]: i12c[1],
    [i12c[4]]: i12c[2],
    [i12c[0]]: i12c[1],
    [i12c[1]]: i12c[2],
    [i12c[2]]: i12c[0],
  };
  castVotesInOrder(g12c, v12c);
  g12c.proceedToSecondVote();
  castVotesInOrder(g12c, v12c);
  const res12c = g12c.getResult();
  ok(
    res12c.outcome === TRAITOR_OUTCOME.TRAITORS_WIN && res12c.eliminated.length === 3 &&
    res12c.eliminated.every((e) => e.role === TRAITOR_ROLE.INNOCENT),
    'Senaryo 12d: 3 eşit adayın tamamı masumsa 3’ü de elenir ve Hainler kazanır',
  );

  // Senaryo 13: Yeniden oyna (yeni sessionId, yeni roller, önceki kelime çifti tekrar edilmez)
  const usedPair1 = g6.getUsedPairId();
  const gReplay = new TraitorGame({
    players: g6.getPublicState().players,
    pairs: allPairs,
    seenPairIds: [usedPair1],
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 2,
  });
  ok(
    gReplay.sessionId !== g6.sessionId && gReplay.getUsedPairId() !== usedPair1,
    'Senaryo 13 (motor): Yeniden oyna taze sessionId üretiyor ve önceki kelime çiftini tekrar etmiyor',
  );

  // Senaryo 17 (persist/restore): toJSON / fromJSON açık kart ve pusulayı her zaman gizli (handoff) olarak geri yükler
  const gRef = new TraitorGame({
    players: makePlayers(['A', 'B', 'C']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  gRef.openReveal(); // şu an bellek içinde açık!
  const snap = gRef.toJSON();
  ok(snap.reveal.isRevealed === false && snap.voteUI.isBallotOpen === false, 'toJSON açık gizli kartı asla açık kaydetmiyor');
  const restored = TraitorGame.fromJSON({ ...snap, reveal: { ...snap.reveal, isRevealed: true }, voteUI: { isBallotOpen: true } });
  const restoredPub = restored.getPublicState();
  ok(
    restoredPub.reveal.isRevealed === false &&
    restoredPub.voting.isBallotOpen === false &&
    restoredPub.sessionId === gRef.sessionId,
    'Senaryo 17 (restore): fromJSON her zaman gizli devir (handoff) durumunda geri yükler',
  );

  // Storage yardımcıları izolasyon testi
  const backup = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith('tabutr.')) backup[k] = localStorage.getItem(k);
  }
  Object.keys(backup).forEach((k) => localStorage.removeItem(k));
  try {
    saveTraitorPlayers([{ name: 'Mert' }, { name: 'Mert' }, { name: 'Selin' }]);
    const savedPlayers = getTraitorPlayers();
    ok(
      savedPlayers.length === 3 &&
      savedPlayers[0].name === 'Mert' && savedPlayers[1].name === 'Mert' &&
      savedPlayers[0].id !== savedPlayers[1].id,
      'Depolama aynı isimli oyuncuları sıra koruyarak benzersiz ID ile saklıyor',
    );
    saveTraitorSettings({ selectedSetIds: ['hayvanlar-doga'], traitorMode: 'manual', traitorCount: 2, roundMode: 'manual', wordRounds: 3 });
    const ts = getTraitorSettings();
    ok(
      ts.selectedSetIds[0] === 'hayvanlar-doga' && ts.traitorMode === 'manual' && ts.traitorCount === 2 && ts.wordRounds === 3,
      'Aramızdaki Hain ayarları kalıcı olarak kaydedilip okunabiliyor',
    );
    saveCustomTraitorSets([{ id: 'my-set', name: 'Benim Setim', pairs: [['Ay', 'Güneş']] }]);
    ok(getCustomTraitorSets().length === 1 && getTraitorWordSets().length === 9, 'Özel Hain kelime seti mevcut setlerle birleşiyor');
    markSeenTraitorPairs(['pair-a', 'pair-b']);
    ok(getSeenTraitorPairs().length === 2, 'Görülen kelime çiftleri kaydediliyor');
    clearSeenTraitorPairs();
    ok(getSeenTraitorPairs().length === 0, 'Görülen kelime çiftleri temizlenebiliyor');
    markSeenTraitorGroups(['grp-a', 'grp-b']);
    markSeenTraitorGroups(['grp-a']); // en sona taşınmalı
    const seenGrps = getSeenTraitorGroups();
    ok(seenGrps.length === 2 && seenGrps[1] === 'grp-a', 'Görülen kelime grupları kaydediliyor ve son oynanan grup en sona alınıyor');
    clearSeenTraitorGroups();
    ok(getSeenTraitorGroups().length === 0, 'Görülen kelime grupları temizlenebiliyor');
    saveActiveTraitorSession({ ...snap, reveal: { currentPlayerIndex: 0, isRevealed: true }, voteUI: { isBallotOpen: true } });
    const loadedSess = getActiveTraitorSession();
    ok(loadedSess && loadedSess.reveal.isRevealed === false && loadedSess.voteUI.isBallotOpen === false, 'Aktif oturum depolamada her zaman gizli devir halinde tutuluyor');
    clearActiveTraitorSession();
    ok(getActiveTraitorSession() === null, 'Aktif oturum temizlenebiliyor');

    // Gizli Mod (secretMode) varsayılan false & kalıcılık kontrolü
    localStorage.removeItem('tabutr.traitor.settings');
    ok(getTraitorSettings().secretMode === false, 'Gizli Mod (secretMode) varsayılan olarak false');
    saveTraitorSettings({ ...getTraitorSettings(), secretMode: true });
    ok(getTraitorSettings().secretMode === true, 'Gizli Mod (secretMode: true) depolamada kalıcı saklanıyor');
  } finally {
    Object.keys(localStorage).filter((k) => k.startsWith('tabutr.')).forEach((k) => localStorage.removeItem(k));
    Object.entries(backup).forEach(([k, v]) => localStorage.setItem(k, v));
  }

  // Gizli Mod (secretMode: true) oyun motoru testleri
  const gSecret = new TraitorGame({
    players: makePlayers(['A', 'B', 'C', 'D', 'E']),
    pairs: allPairs,
    traitorMode: 'manual',
    traitorCount: 2,
    roundMode: 'manual',
    wordRounds: 1,
    secretMode: true,
  });
  ok(gSecret.getPublicState().secretMode === true, 'Gizli Mod getPublicState içinde secretMode: true olarak görünür');
  const sBriefs = [];
  for (let i = 0; i < 5; i++) {
    sBriefs.push(gSecret.openReveal());
    gSecret.confirmRevealAndNext();
  }
  const sSnapMid = gSecret.toJSON();
  const sTraitorIds = sSnapMid.players.filter((p) => sSnapMid.roles[p.id] === TRAITOR_ROLE.TRAITOR).map((p) => p.id);
  const sInnIds = sSnapMid.players.filter((p) => sSnapMid.roles[p.id] === TRAITOR_ROLE.INNOCENT).map((p) => p.id);
  const sTraitorWords = sBriefs.filter((b) => sTraitorIds.includes(b.player.id)).map((b) => b.word);
  const sInnWords = sBriefs.filter((b) => sInnIds.includes(b.player.id)).map((b) => b.word);
  ok(
    sBriefs.every((b) => b.secretMode === true && b.role === null && Array.isArray(b.fellowTraitors) && b.fellowTraitors.length === 0),
    'Gizli Mod: openReveal hem masumlara hem hainlere role: null ve boş fellowTraitors döndürür',
  );
  ok(
    sTraitorIds.length === 2 &&
    new Set(sTraitorWords).size === 1 &&
    new Set(sInnWords).size === 1 &&
    sTraitorWords[0] === sSnapMid.wordData.traitorWord &&
    sInnWords[0] === sSnapMid.wordData.normalWord &&
    sTraitorWords[0] !== sInnWords[0],
    'Gizli Mod: roller gizlenirken normal ve hain kelimeleri oyunculara doğru dağıtılır',
  );

  // toJSON / fromJSON secretMode: true korur ve reveal/ballot kapalı tutar
  const sRestored = TraitorGame.fromJSON({
    ...sSnapMid,
    reveal: { ...sSnapMid.reveal, isRevealed: true },
    voteUI: { isBallotOpen: true },
  });
  ok(
    sRestored.getPublicState().secretMode === true &&
    sRestored.getPublicState().reveal.isRevealed === false &&
    sRestored.getPublicState().voting.isBallotOpen === false,
    'Gizli Mod: toJSON/fromJSON secretMode: true değerini korur ve kart/pusulayı kapalı yükler',
  );

  // Gizli Modda hainler birbirini oylayıp eleyebilir -> Masumlar kazanır!
  for (let i = 0; i < 5; i++) gSecret.advanceSpeaker();
  const targetTraitor = sTraitorIds[0];
  const otherTraitor = sTraitorIds[1];
  const secretVotes = {
    [otherTraitor]: targetTraitor, // hain kendi hain arkadaşına oy veriyor!
    [sInnIds[0]]: targetTraitor,
    [sInnIds[1]]: targetTraitor,
    [sInnIds[2]]: otherTraitor,
    [targetTraitor]: otherTraitor,
  };
  castVotesInOrder(gSecret, secretVotes);
  const sRes = gSecret.getResult();
  ok(
    sRes &&
    sRes.secretMode === true &&
    sRes.outcome === TRAITOR_OUTCOME.INNOCENTS_WIN &&
    sRes.eliminated.length === 1 &&
    sRes.eliminated[0].id === targetTraitor &&
    sRes.traitors.length === 2,
    'Gizli Mod: Hain diğer haini oylayıp elediğinde Masumlar kazanır ve oyun sonunda gerçek roller açılır',
  );

  // Kelime Grupları (Clusters) dinamik seçim, 3 katmanlı tekrar önleme & gizlilik testleri
  const waterCluster = [{ id: 'su-test', name: 'Su Kütleleri', setId: 'doga', setName: 'Doğa', words: ['Okyanus', 'Deniz', 'Göl', 'Nehir'] }];
  const seenDirections = new Set();
  const seenWordsDrawn = new Set();
  let allClusterValid = true;
  for (let i = 0; i < 40; i++) {
    const gc = new TraitorGame({
      players: makePlayers(['A', 'B', 'C']),
      groups: waterCluster,
      traitorMode: 'manual',
      traitorCount: 1,
      roundMode: 'manual',
      wordRounds: 1,
    });
    const sn = gc.toJSON();
    const { normalWord, traitorWord } = sn.wordData;
    if (normalWord === traitorWord || !waterCluster[0].words.includes(normalWord) || !waterCluster[0].words.includes(traitorWord)) {
      allClusterValid = false;
    }
    seenWordsDrawn.add(normalWord);
    seenWordsDrawn.add(traitorWord);
    seenDirections.add(`${normalWord}->${traitorWord}`);
  }
  const hasReversedDirection = [...seenDirections].some((d) => {
    const [a, b] = d.split('->');
    return seenDirections.has(`${b}->${a}`);
  });
  ok(
    allClusterValid && seenWordsDrawn.size === 4 && hasReversedDirection,
    'Kelime grubundan dinamik seçim: her zaman aynı gruptan 2 farklı kelime seçilir ve her iki yön de üretilir',
  );

  // Katman 1 (tüm gruplar tekrar etmeden gezilir) + Katman 2 (sırasız çiftler tükenmeden tekrar etmez) + Katman 3 (hata vermeden döngü)
  const twoSmallGroups = [
    { id: 'grp-1', name: 'Grup 1', setId: 's1', setName: 'Set 1', words: ['Elma', 'Armut', 'Kiraz'] },
    { id: 'grp-2', name: 'Grup 2', setId: 's1', setName: 'Set 1', words: ['Kedi', 'Kaplan', 'Aslan'] },
  ];
  const seenP = [];
  const seenG = [];
  // İlk 2 oyunda Katman 1 her iki grubu da 1'er kez seçmeli
  for (let draw = 0; draw < 2; draw++) {
    const gd = new TraitorGame({
      players: makePlayers(['A', 'B', 'C']),
      groups: twoSmallGroups,
      seenPairIds: seenP,
      seenGroupIds: seenG,
      traitorMode: 'manual',
      traitorCount: 1,
      roundMode: 'manual',
      wordRounds: 1,
    });
    seenP.push(gd.getUsedPairId());
    seenG.push(gd.getUsedGroupId());
  }
  ok(new Set(seenG).size === 2, 'Katman 1: Tüm görülmemiş gruplar gezilmeden aynı grup tekrar seçilmiyor');

  // Kalan 4 sırasız çift (toplam 2 grup × 3 = 6 sırasız çift) Katman 2 ile benzersiz çekilmeli ve art arda son gruptan kaçınmalı
  let avoidedImmediateRepeat = true;
  for (let draw = 2; draw < 6; draw++) {
    const prevGroup = seenG[seenG.length - 1];
    const gd = new TraitorGame({
      players: makePlayers(['A', 'B', 'C']),
      groups: twoSmallGroups,
      seenPairIds: seenP,
      seenGroupIds: seenG,
      traitorMode: 'manual',
      traitorCount: 1,
      roundMode: 'manual',
      wordRounds: 1,
    });
    if (gd.getUsedGroupId() === prevGroup) avoidedImmediateRepeat = false;
    seenP.push(gd.getUsedPairId());
    seenG.push(gd.getUsedGroupId());
  }
  ok(
    new Set(seenP).size === 6 && avoidedImmediateRepeat,
    'Katman 2: Tüm sırasız çiftler tekrarsız geziliyor ve ardışık aynı grup seçilmiyor',
  );

  // Katman 3: Tüm sırasız çiftler tükendiğinde hata vermeden geçerli çift üretir
  const gTier3 = new TraitorGame({
    players: makePlayers(['A', 'B', 'C']),
    groups: twoSmallGroups,
    seenPairIds: seenP,
    seenGroupIds: seenG,
    traitorMode: 'manual',
    traitorCount: 1,
    roundMode: 'manual',
    wordRounds: 1,
  });
  const pubT3 = gTier3.getPublicState();
  ok(
    Boolean(gTier3.getUsedGroupId()) &&
    !('groupName' in pubT3) && !('groupId' in pubT3) && !('setName' in pubT3) &&
    !JSON.stringify(pubT3).includes('Grup 1') && !JSON.stringify(pubT3).includes('Grup 2'),
    'Katman 3 hatasız çalışıyor ve getPublicState oyun bitmeden grup/set adını asla sızdırmıyor',
  );
  // Oyun bitince wordInfo içinde groupId & groupName görünmeli ve fromJSON korumalı
  completeRevealAndSpeaking(gTier3);
  const pT3 = gTier3.getPublicState().players;
  castVotesInOrder(gTier3, { [pT3[0].id]: pT3[1].id, [pT3[1].id]: pT3[0].id, [pT3[2].id]: pT3[1].id });
  const resT3 = gTier3.getResult();
  const restoredT3 = TraitorGame.fromJSON(gTier3.toJSON());
  ok(
    resT3 && Boolean(resT3.wordInfo.groupId) && Boolean(resT3.wordInfo.groupName) &&
    restoredT3.getResult().wordInfo.groupName === resT3.wordInfo.groupName,
    'Oyun bitiminde getResult().wordInfo grup adını içeriyor ve toJSON/fromJSON koruyor',
  );
}

function kimyaparUnitTests() {
  // 1. Veri seti doğrulaması: 5 kategori × 60 = 300 benzersiz soru
  ok(KIMYAPAR_CATEGORIES.length === 5, `Kim Yapar? kategori sayısı 5 (${KIMYAPAR_CATEGORIES.length})`);
  const allBuiltIn = getBuiltInKimyaparQuestions();
  ok(allBuiltIn.length === 300, `Kim Yapar? varsayılan veri seti tam 300 soru içeriyor (${allBuiltIn.length})`);
  const perCatOk = KIMYAPAR_CATEGORIES.every((c) => allBuiltIn.filter((q) => q.category === c.id).length === 60);
  ok(perCatOk, 'Kim Yapar? her kategoride tam 60 soru bulunuyor');
  const idUnique = new Set(allBuiltIn.map((q) => q.id)).size === allBuiltIn.length;
  const textNorms = allBuiltIn.map((q) => q.text.trim().toLocaleLowerCase('tr-TR'));
  const textUnique = new Set(textNorms).size === allBuiltIn.length;
  ok(idUnique && textUnique, 'Kim Yapar? soru kimlikleri ve metinleri tamamen benzersiz (0 tekrar)');
  ok(
    allBuiltIn.every((q) => q.id && q.text && KIMYAPAR_CATEGORY_MAP[q.category] && q.isCustom === false),
    'Her varsayılan Kim Yapar? sorusu beklenen alanlara sahip',
  );

  // normalizeKimyaparQuestion & getQuestionsForCategories
  const nq = normalizeKimyaparQuestion('   Kim   ilk uyur?\n  ', 'custom');
  ok(
    nq && nq.text === 'Kim ilk uyur?' && nq.category === 'custom' && normalizeKimyaparQuestion('   ') === null,
    'normalizeKimyaparQuestion boşlukları temizliyor ve boş metni reddediyor',
  );
  const customSample = { id: 'kyc-1', text: 'Özel soru?', category: 'custom', isCustom: true };
  ok(
    getQuestionsForCategories([customSample, ...allBuiltIn], ['all']).length === 301 &&
    getQuestionsForCategories([customSample, ...allBuiltIn], ['gunluk']).length === 60 &&
    getQuestionsForCategories([customSample, ...allBuiltIn], ['custom']).length === 1,
    'getQuestionsForCategories tümü / kategori / özel filtrelerini doğru uyguluyor',
  );

  // 2. Kurulum doğrulaması
  const makePlayers = (names) => names.map((name, i) => ({ id: `kp${i + 1}`, name }));
  const sampleQs = allBuiltIn.slice(0, 6);
  ok(!validateKimyaparSetup({ players: makePlayers(['A', 'B']), questions: sampleQs, totalRounds: 5 }).ok, 'Kim Yapar? en az 3 oyuncu gerektiriyor');
  ok(!validateKimyaparSetup({ players: makePlayers(['A', 'B', 'C']), questions: [], totalRounds: 5 }).ok, 'Kim Yapar? en az 1 soru gerektiriyor');
  ok(!validateKimyaparSetup({ players: makePlayers(['A', 'B', 'C']), questions: sampleQs, totalRounds: 7 }).ok, 'Kim Yapar? geçersiz tur sayısını reddediyor');
  ok(validateKimyaparSetup({ players: makePlayers(['A', 'B', 'C']), questions: sampleQs, totalRounds: 0 }).ok, 'Kim Yapar? sınırsız (0) tur sayısını kabul ediyor');

  // 3. Temel oyun akışı, REVEAL_READY kapısı, gizlilik ve sonuç hesaplama
  const g1 = new KimyaparGame({
    players: makePlayers(['Ali', 'Ayşe', 'Can', 'Ece']),
    questions: sampleQs,
    seenQuestionIds: sampleQs.slice(0, 5).map((q) => q.id),
    totalRounds: 5,
    hideVoters: false,
    allowSelfVote: true,
    rng: () => 0,
  });
  ok(
    g1.getPublicState().phase === KIMYAPAR_PHASE.QUESTION &&
    g1.getPublicState().currentQuestion.id === sampleQs[5].id,
    'Kim Yapar? görülmemiş soruya öncelik veriyor',
  );

  // swapQuestion tamamlanan tur sayısını artırmamalı
  const firstQId = g1.getPublicState().currentQuestion.id;
  const swappedQ = g1.swapQuestion();
  ok(
    swappedQ.id !== firstQId && g1.getPublicState().completedRounds === 0 && g1.getUsedQuestionIds().length === 2,
    'swapQuestion tur sayısını artırmadan yeni soru getiriyor',
  );

  // injectQuestion canlı havuza ekleyip hemen aktif yapmalı
  const injected = g1.injectQuestion({ id: 'kyc-live', text: 'Toplantıda kim uyuklar?', category: 'custom', isCustom: true }, { useNow: true });
  ok(
    injected.id === 'kyc-live' && g1.getPublicState().currentQuestion.id === 'kyc-live',
    'injectQuestion özel soruyu canlı havuza ekleyip aktif soru yapıyor',
  );

  // Oylama aşaması ve gizlilik garantisi
  g1.startVoting();
  const pubVoting = g1.getPublicState();
  ok(
    pubVoting.phase === KIMYAPAR_PHASE.VOTING &&
    pubVoting.currentRoundResult === null &&
    !('currentVotes' in pubVoting.voting),
    'VOTING aşamasında ham oylar getPublicState içinde sızdırılmıyor',
  );
  const b0 = g1.openBallot();
  ok(b0.candidates.length === 4 && b0.candidates.some((c) => c.id === b0.voter.id), 'allowSelfVote: true iken oyuncu kendisini aday listesinde görüyor');

  // Oy kullanma: Ali->Ali (self-vote!), Ayşe->Ali, Can->Ali, Ece->Ali => Oybirliği!
  g1.castVote('kp1', 'kp1');
  let dupErr = false;
  try { g1.castVote('kp1', 'kp2'); } catch { dupErr = true; }
  ok(dupErr, 'Aynı turda ikinci kez veya sıra dışı oy engelleniyor');
  g1.castVote('kp2', 'kp1');
  g1.castVote('kp3', 'kp1');
  g1.castVote('kp4', 'kp1');
  ok(
    g1.getPublicState().phase === KIMYAPAR_PHASE.REVEAL_READY &&
    g1.getPublicState().currentRoundResult === null &&
    !('currentVotes' in g1.getPublicState().voting),
    'Son oydan sonra sonuçlar otomatik açılmıyor; REVEAL_READY aşamasında gizli bekliyor',
  );

  const rr1 = g1.revealRoundResult();
  ok(
    g1.getPublicState().phase === KIMYAPAR_PHASE.ROUND_RESULT &&
    rr1.isUnanimous === true &&
    rr1.isTie === false &&
    rr1.topIds.length === 1 &&
    rr1.topIds[0] === 'kp1' &&
    rr1.maxVotes === 4 &&
    Array.isArray(rr1.tally[0].voters) &&
    rr1.tally[0].voters.length === 4,
    'Oybirliği turu doğru hesaplanıyor ve hideVoters: false iken oy verenler görünüyor',
  );

  // Erken bitirme ve ödüller (target, angel, unanimous, self_confessor)
  const sum1 = g1.finishEarly();
  ok(g1.getPublicState().phase === KIMYAPAR_PHASE.FINISHED && sum1.completedRounds === 1, 'finishEarly en az 1 tur bitince oyunu sonlandırıyor');
  const awardIds = sum1.awards.map((a) => a.id);
  ok(
    awardIds.includes('target') &&
    awardIds.includes('angel') &&
    awardIds.includes('unanimous') &&
    awardIds.includes('self_confessor'),
    'Tüm 4 ödül (target, angel, unanimous, self_confessor) doğru koşullarda üretiliyor',
  );
  ok(
    sum1.awards.find((a) => a.id === 'self_confessor').winners[0].id === 'kp1' &&
    sum1.awards.find((a) => a.id === 'unanimous').detail.includes('Ali') &&
    sum1.awards.find((a) => a.id === 'unanimous').detail.includes('Toplantıda kim uyuklar?'),
    'Ödül kazananları ve detay metinleri doğru',
  );

  // 4. hideVoters: true & allowSelfVote: false gizlilik + beraberlik + tur limiti testi
  const smallQs = allBuiltIn.slice(0, 2);
  const gPriv = new KimyaparGame({
    players: makePlayers(['A', 'B', 'C', 'D']),
    questions: smallQs,
    totalRounds: 5,
    hideVoters: true,
    allowSelfVote: false,
  });
  // İlk turda 2-2 beraberlik
  gPriv.startVoting();
  const bp = gPriv.openBallot();
  ok(bp.candidates.length === 3 && !bp.candidates.some((c) => c.id === bp.voter.id), 'allowSelfVote: false iken seçmen kendi aday listesinde yok');
  let selfBlocked = false;
  try { gPriv.castVote('kp1', 'kp1'); } catch { selfBlocked = true; }
  ok(selfBlocked, 'allowSelfVote: false iken kendine oy vermek engelleniyor');
  gPriv.castVote('kp1', 'kp2');
  gPriv.castVote('kp2', 'kp1');
  gPriv.castVote('kp3', 'kp2');
  gPriv.castVote('kp4', 'kp1');
  const rrPriv = gPriv.revealRoundResult();
  ok(
    rrPriv.isTie === true &&
    rrPriv.isUnanimous === false &&
    rrPriv.topIds.length === 2 &&
    rrPriv.tally.every((e) => e.voters === null),
    'hideVoters: true iken beraberlik doğru bulunuyor ve oy veren kimlikleri null olarak gizleniyor',
  );
  const privSum = gPriv.getSummary();
  ok(
    privSum.players.every((p) => p.selfVotes === null) &&
    !privSum.awards.some((a) => a.id === 'self_confessor') &&
    !privSum.awards.some((a) => a.id === 'unanimous'),
    'hideVoters: true iken selfVotes null ve self_confessor ödülü üretilmiyor',
  );

  // Havuz tükendiğinde bir önceki sorudan kaçınma (pool > 1)
  const qIdsSeen = [gPriv.getPublicState().currentQuestion.id];
  gPriv.nextRound();
  qIdsSeen.push(gPriv.getPublicState().currentQuestion.id);
  ok(qIdsSeen[0] !== qIdsSeen[1], 'İki soruluk havuzda ilk 2 tur farklı sorular geliyor');
  gPriv.startVoting();
  gPriv.castVote('kp1', 'kp2');
  gPriv.castVote('kp2', 'kp3');
  gPriv.castVote('kp3', 'kp4');
  gPriv.castVote('kp4', 'kp2');
  gPriv.revealRoundResult();
  gPriv.nextRound();
  ok(gPriv.getPublicState().currentQuestion.id !== qIdsSeen[1], 'Havuz tükenip döngüye girince aynı soru art arda gelmiyor');

  // 5. toJSON / fromJSON gizlilik garantisi
  gPriv.startVoting();
  gPriv.openBallot();
  const snap = gPriv.toJSON();
  ok(snap.voteUI.isBallotOpen === false, 'toJSON açık oy pusulasını kapalı kaydediyor');
  const restored = KimyaparGame.fromJSON({ ...snap, voteUI: { isBallotOpen: true } });
  ok(
    restored.getPublicState().sessionId === gPriv.sessionId &&
    restored.getPublicState().voting.isBallotOpen === false,
    'fromJSON oy pusulasını her zaman kapalı (isBallotOpen: false) geri yüklüyor',
  );

  // 6. computeKimyaparAwards doğrudan kontrol (oybirliği yok, self_confessor allowSelfVote: false iken yok)
  const directAwards = computeKimyaparAwards({
    players: makePlayers(['X', 'Y', 'Z']),
    rounds: [{
      roundNumber: 1,
      question: { id: 'q1', text: 'Soru?' },
      tally: [
        { id: 'kp1', name: 'X', votes: 2, voters: [{ id: 'kp1', name: 'X' }, { id: 'kp2', name: 'Y' }] },
        { id: 'kp2', name: 'Y', votes: 1, voters: [{ id: 'kp3', name: 'Z' }] },
        { id: 'kp3', name: 'Z', votes: 0, voters: [] },
      ],
      topIds: ['kp1'],
      maxVotes: 2,
      isTie: false,
      isUnanimous: false,
    }],
    hideVoters: false,
    allowSelfVote: false,
  });
  ok(!directAwards.some((a) => a.id === 'self_confessor'), 'allowSelfVote: false iken self_confessor ödülü üretilmiyor');

  // 7. Storage yardımcıları izolasyon testi
  const backup = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith('tabutr.')) backup[k] = localStorage.getItem(k);
  }
  Object.keys(backup).forEach((k) => localStorage.removeItem(k));
  try {
    saveKimyaparPlayers(['  Zeynep  ', '', { name: 'Kaan' }, { name: 'Zeynep' }]);
    const kp = getKimyaparPlayers();
    ok(
      kp.length === 3 &&
      kp[0].name === 'Zeynep' &&
      kp[2].name === 'Zeynep' &&
      kp[0].id !== kp[2].id,
      'Kim Yapar? depolama boş isimleri eliyor ve benzersiz ID üretiyor',
    );

    saveKimyaparSettings({ selectedCategories: ['gunluk', 'invalid-cat', 'custom'], totalRounds: 99, hideVoters: true, allowSelfVote: false });
    const ks = getKimyaparSettings();
    ok(
      ks.selectedCategories.join(',') === 'gunluk,custom' &&
      ks.totalRounds === 10 &&
      ks.hideVoters === true &&
      ks.allowSelfVote === false,
      'Kim Yapar? ayarları kategori ve tur değerlerini doğru normalize ediyor',
    );

    ok(addCustomKimyaparQuestion('   ') === null, 'Boş özel Kim Yapar? sorusu eklenemiyor');
    const c1 = addCustomKimyaparQuestion('İlk özel soru?');
    const c2 = addCustomKimyaparQuestion('İkinci özel soru?');
    ok(
      c1 && c2 &&
      getCustomKimyaparQuestions().length === 2 &&
      getCustomKimyaparQuestions()[0].id === c2.id &&
      getAllKimyaparQuestions().length === 302,
      'Özel Kim Yapar? sorusu başa ekleniyor ve varsayılan sorularla birleşiyor',
    );
    deleteCustomKimyaparQuestion(c1.id);
    ok(getCustomKimyaparQuestions().length === 1, 'Özel Kim Yapar? sorusu ID ile silinebiliyor');
    saveCustomKimyaparQuestions([]);
    ok(getCustomKimyaparQuestions().length === 0, 'saveCustomKimyaparQuestions özel soru listesini güncelliyor');

    markSeenKimyaparQuestions(['ky-gunluk-01', 'ky-gunluk-02']);
    ok(getSeenKimyaparQuestions().length === 2, 'Görülen Kim Yapar? soruları kaydediliyor');
    clearSeenKimyaparQuestions();
    ok(getSeenKimyaparQuestions().length === 0, 'Görülen Kim Yapar? soruları temizlenebiliyor');

    saveActiveKimyaparSession({ ...snap, voteUI: { isBallotOpen: true } });
    const loadedSess = getActiveKimyaparSession();
    ok(loadedSess && loadedSess.voteUI.isBallotOpen === false, 'Aktif Kim Yapar? oturumu her zaman kapalı oy pusulasıyla saklanıyor');
    clearActiveKimyaparSession();
    ok(getActiveKimyaparSession() === null, 'Aktif Kim Yapar? oturumu temizlenebiliyor');
  } finally {
    Object.keys(localStorage).filter((k) => k.startsWith('tabutr.')).forEach((k) => localStorage.removeItem(k));
    Object.entries(backup).forEach(([k, v]) => localStorage.setItem(k, v));
  }
}

async function shareUnitTests() {
  const sampleSet = {
    name: 'Paylaşım Testi',
    description: 'Açıklama',
    color: '#7c3aed',
    words: [
      { word: 'Deneme', taboo: ['Bir', 'İki', 'Üç', 'Dört', 'Beş'], difficulty: 'hard' },
    ],
  };
  const code = await encodeSetToCode(sampleSet);
  ok(code.startsWith('T1:') || code.startsWith('T2:'), 'Set paylaşım kodu üretildi');
  const decoded = await decodeSetFromCode(`https://example.com/#import=${code}`);
  ok(
    decoded.name === 'Paylaşım Testi' &&
    decoded.words.length === 1 &&
    decoded.words[0].word === 'Deneme' &&
    decoded.words[0].difficulty === 'hard',
    'Paylaşım bağlantısı/kodu hatasız çözümlendi',
  );

  // WhatsApp mesajından akıllı kod ayıklama
  const msg = formatShareMessage(sampleSet, code);
  ok(msg.includes('Paylaşım Testi') && msg.includes(code), 'Paylaşım mesajı set adı ve kodu içeriyor');
  const whatsappText = `[17:30, 10.12.2026] Ahmet:\n${msg}\nHadi oynayalım! 🎉`;
  const fromWhatsapp = await decodeSetFromCode(whatsappText);
  ok(fromWhatsapp.name === 'Paylaşım Testi' && fromWhatsapp.words.length === 1, 'Tam WhatsApp mesajı içindeki kod otomatik ayıklanıp çözümlendi');

  // APK (localhost) vs herkese açık URL kontrolü
  ok(
    buildShareUrl(code, { protocol: 'https:', hostname: 'localhost', origin: 'https://localhost', pathname: '/' }) === null,
    'APK/localhost ortamında kırık paylaşım bağlantısı üretilmiyor',
  );
  ok(
    buildShareUrl(code, { protocol: 'https:', hostname: 'efehuner.github.io', origin: 'https://efehuner.github.io', pathname: '/TabuTR/' }) === `https://efehuner.github.io/TabuTR/#import=${code}`,
    'Herkese açık web adresinde geçerli paylaşım bağlantısı üretiliyor',
  );
}

/* ═══════════ Arayüz akış testleri ═══════════ */
const frame = document.getElementById('frame');
let W; let D; let speed = 1;

function loadApp() {
  return new Promise((resolve) => {
    frame.onload = () => {
      W = frame.contentWindow; D = W.document;
      // Zamanlayıcıyı hızlandırabilmek için performance.now yamalanır
      const perf = W.performance;
      const orig = perf.now.bind(perf);
      let lastReal = orig(); let virt = lastReal;
      perf.now = () => { const t = orig(); virt += (t - lastReal) * speed; lastReal = t; return virt; };
      resolve();
    };
    frame.src = '../index.html?t=' + Date.now();
  });
}
const $ = (s) => D.querySelector(s);
const $$ = (s) => [...D.querySelectorAll(s)];
async function waitFor(fn, ms = 4000, label = '') {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const v = fn(); if (v) return v; } catch { /* bekle */ }
    await sleep(15);
  }
  throw new Error('Zaman aşımı: ' + label);
}
const click = (s) => { const el = typeof s === 'string' ? $(s) : s; if (!el) throw new Error('Bulunamadı: ' + s); el.click(); };
const LS = (k) => JSON.parse(W.localStorage.getItem('tabutr.' + k));
function addPlayer(team, name) {
  const f = $(`form[data-add="${team}"]`);
  f.player.value = name;
  f.requestSubmit();
}
async function closeModal() {
  click('.modal-actions .btn:last-child');
  await waitFor(() => !$('.modal-overlay'), 2000, 'modal kapanması');
}
async function fastForwardTurn() {
  speed = 25;
  let sawWarning = false;
  await waitFor(() => { if ($('.timer.warning')) sawWarning = true; return $('.turn-over'); }, 8000, 'süre bitişi');
  speed = 1;
  return sawWarning;
}

async function uiTests() {
  // Kullanıcı verisini yedekle
  const backup = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('tabutr.')) backup[k] = localStorage.getItem(k); }
  Object.keys(backup).forEach((k) => localStorage.removeItem(k));
  try {
    localStorage.setItem('tabutr.settings', JSON.stringify({ turnTime: 30, rounds: 2, passes: 2, soundAlerts: false, visualWarning: true, endSound: false }));
    await loadApp();
    await waitFor(() => $('.screen-menu'), 4000, 'ana menü');
    ok(true, 'Uygulama açılınca ana menü görünüyor');
    const menuTexts = $$('.menu-buttons .btn').map((b) => b.textContent);
    ok(['Oyna', 'Kelime Setleri', 'Ayarlar', 'Oyun Geçmişi', 'Çıkış'].every((t) => menuTexts.some((m) => m.includes(t))), 'Ana menüde Oyna / Kelime Setleri / Ayarlar / Oyun Geçmişi / Çıkış var');
    ok(!$('.menu-stats-pill') && !$('.menu-teams'), 'Ana menüde 3000 kart rozeti ve takım çipleri kaldırıldı');

    // Çıkış onayı
    click('[data-action="exit"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'çıkış modalı');
    click('.modal-actions .btn:first-child');
    await sleep(50);
    ok($('.screen-menu') && !$('.modal-overlay'), 'Çıkış onayından vazgeçince menüde kalınıyor');

    // ——— Kurulum ———
    click('[data-go="gameselect"]');
    await waitFor(() => $('.screen-gameselect'), 2000, 'oyun seçimi');
    click('[data-select-game="tabu"]');
    await waitFor(() => $('.screen-setup'), 2000, 'kurulum');
    click('[data-action="start"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'oyuncu eksik uyarısı');
    ok($('.modal-body').textContent.includes('en az 2 oyuncu'), 'Oyuncusuz başlatma engelleniyor (Türkçe uyarı)');
    await closeModal();

    addPlayer('blue', 'Ali'); addPlayer('blue', 'Ayşe'); addPlayer('blue', 'ali');
    $('form[data-add="blue"]').player.value = '';
    addPlayer('red', 'Can');
    ok($$('[data-players="blue"] .player').length === 2, 'Aynı isimli oyuncu tekrar eklenemiyor');
    addPlayer('red', 'Silinecek');
    click('[data-remove="red:1"]');
    ok($$('[data-players="red"] .player').length === 1, 'Oyuncu silinebiliyor');
    // 1 kişiyle (toplam 3 kişi) başlatma engellenmeli
    click('[data-action="start"]');
    await waitFor(() => $('.modal-overlay'), 2000, '3 kişi uyarısı');
    ok($('.modal-body').textContent.includes('toplam 4 kişi'), 'Takım başına 2 oyuncudan az iken başlatma engelleniyor');
    await closeModal();
    addPlayer('red', 'Ece');
    const blueName = $('[data-team-name="blue"]');
    blueName.value = 'Kartallar'; blueName.dispatchEvent(new W.Event('input'));
    ok(LS('teams.last').blue.name === 'Kartallar', 'Takım adı değiştirilebiliyor ve saklanıyor');

    // Zorluk filtresi & çoklu set seçimi kontrolü
    ok($$('[data-diff-id]').length === 4, 'Kurulum ekranında 4 zorluk filtresi görünüyor');
    ok($('[data-set-id="default"]').classList.contains('active'), 'Varsayılan set başlangıçta seçili');

    // ——— 1. sıra: Mavi ———
    click('[data-action="start"]');
    await waitFor(() => $('.screen-turnintro'), 2000, 'sıra ekranı');
    ok($('.intro-team').textContent === 'Kartallar' && $('.screen-turnintro').classList.contains('bg-blue'), 'İlk sıra Mavi takımda (takım adı ve rengi)');
    const p1 = $('.intro-player').textContent;
    ok(['Ali', 'Ayşe'].includes(p1), 'Mavi takımdan rastgele oyuncu seçildi');
    ok($('.intro-msg').textContent === 'Anlatma Sırası Sende!', '"Anlatma Sırası Sende!" mesajı gösteriliyor');
    ok($('.intro-info').textContent.includes('Kalan Tur') && $('.intro-info b').textContent === '2', 'Kalan tur sayısı gösteriliyor');

    click('[data-action="start"]');
    await waitFor(() => $('.screen-play'), 2000, 'oyun ekranı');
    ok($('[data-word]').textContent.length > 0 && $$('[data-taboo] li').length === 5, 'Kartta ana kelime ve 5 yasaklı kelime var');
    ok(['Kolay', 'Orta', 'Zor', 'Çok Zor'].includes($('[data-card-diff]').textContent), 'Oyun kartında zorluk seviyesi rozeti gösteriliyor');
    const seenWords = new Set([$('[data-word]').textContent]);
    click('[data-answer="correct"]'); seenWords.add($('[data-word]').textContent);
    click('[data-answer="correct"]'); seenWords.add($('[data-word]').textContent);
    click('[data-answer="correct"]'); seenWords.add($('[data-word]').textContent);
    ok($('[data-score="blue"]').textContent === '3', 'DOĞRU butonu puanı artırıyor');
    click('[data-answer="taboo"]'); seenWords.add($('[data-word]').textContent);
    ok($('[data-score="blue"]').textContent === '2', 'TABU butonu puanı düşürüyor');
    click('[data-answer="pass"]'); seenWords.add($('[data-word]').textContent);
    click('[data-answer="pass"]'); seenWords.add($('[data-word]').textContent);
    ok($('[data-answer="pass"]').disabled && $('[data-pass="blue"]').textContent === '0', 'Pas hakkı bitince PAS devre dışı');
    ok($('[data-score="blue"]').textContent === '2', 'PAS puanı değiştirmiyor');
    ok(seenWords.size === 7, 'Gösterilen kelimeler tekrar etmiyor');

    // Hatalı kelime bildir
    const reportedWord = $('[data-word]').textContent;
    click('[data-action="report"]');
    await waitFor(() => $('.report-form'), 2000, 'bildirim formu');
    D.querySelector('input[name="reason"][value="taboo"]').checked = true;
    $('.report-form').note.value = 'Test notu';
    await closeModal();
    const reps = LS('reports');
    ok(reps.default.length === 1 && reps.default[0].reason === 'taboo' && reps.default[0].word === reportedWord, 'Hatalı kelime bildirimi varsayılan sete ayrı kaydedildi');
    ok($('[data-score="blue"]').textContent === '2' && $('[data-word]').textContent === reportedWord, 'Bildirim puanı ve kartı değiştirmiyor');

    const sawWarning = await fastForwardTurn();
    ok(sawWarning, 'Son 10 saniyede görsel uyarı gösterildi');
    ok($$('[data-answers] button').every((b) => b.disabled), 'Süre dolunca cevap butonları devre dışı');
    ok($('.turn-over').textContent.includes('Süre Doldu') && $('[data-action="continue"]').textContent === 'Devam Et' && $('[data-action="exit"]'), 'Süre bitiminde skorlar + Devam Et + Çıkış gösteriliyor');
    ok($('.turn-over [data-score="blue"]').textContent === '2' && $('.turn-over [data-score="red"]').textContent === '0', 'Tur sonunda iki takımın puanı doğru');

    // ——— 2. sıra: Kırmızı ———
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-turnintro'), 2000, 'sıra 2');
    ok($('.screen-turnintro').classList.contains('bg-red') && ['Can', 'Ece'].includes($('.intro-player').textContent), 'İkinci sıra Kırmızı takımda');
    ok($('.intro-info b').textContent === '2', 'Kırmızı anlatırken kalan tur hâlâ 2 (tur iki takım anlatınca artar)');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-play'), 2000, 'oyun 2');
    ok(!$('[data-answer="pass"]').disabled && $('[data-pass="red"]').textContent === '2', 'Kırmızının pas hakkı bağımsız (2)');
    click('[data-answer="correct"]');
    seenWords.add($('[data-word]').textContent);
    await fastForwardTurn();

    // ——— 3. sıra: Mavi (diğer oyuncu) ———
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-turnintro'), 2000, 'sıra 3');
    const p3 = $('.intro-player').textContent;
    ok($('.screen-turnintro').classList.contains('bg-blue') && p3 !== p1 && ['Ali', 'Ayşe'].includes(p3), 'Mavi takımda sıra diğer oyuncuya geçti');
    ok($('.intro-info b').textContent === '1', 'Kalan tur 1’e düştü');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-play'), 2000, 'oyun 3');
    ok(!seenWords.has($('[data-word]').textContent), 'Yeni turda önceki kelimeler tekrar gelmiyor');
    ok($('[data-answer="pass"]').disabled, 'Mavinin pas hakkı turlar arasında korunuyor (0)');
    await fastForwardTurn();
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-turnintro'), 2000, 'sıra 4');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-play'), 2000, 'oyun 4');
    await fastForwardTurn();
    ok($('[data-action="continue"]').textContent === 'Sonuçları Gör', 'Son turda "Sonuçları Gör" gösteriliyor');
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-results'), 2000, 'sonuç');
    ok($('.results-title').textContent.includes('Kartallar Kazandı'), 'Kazanan takım doğru gösteriliyor');
    ok($('.final-blue .final-score').textContent === '2' && $('.final-red .final-score').textContent === '1', 'Sonuç ekranında puanlar doğru');
    ok($('.results-meta').textContent.includes('2'), 'Oynanan toplam tur gösteriliyor');
    ok($('.results-highlights').textContent.includes('Günün Yıldızı') && $('.totals-row').textContent.includes('Doğru'), 'Sonuç ekranında maç özeti ve Günün Yıldızı gösteriliyor');
    const hist = LS('history');
    ok(hist.length === 1 && hist[0].blueScore === 2 && hist[0].redScore === 1 && hist[0].winner === 'blue' && hist[0].roundsPlayed === 2 && hist[0].blueName === 'Kartallar', 'Oyun geçmişe kaydedildi');
    ok(Array.isArray(LS('words.seen')) && LS('words.seen').length >= 9, 'Görülen kelimeler sonraki oyunlar için kaydedildi');

    click('[data-action="again"]');
    await waitFor(() => $('.screen-setup'), 2000, 'yeniden oyna');
    ok($$('[data-players="blue"] .player').length === 2 && $('[data-team-name="blue"]').value === 'Kartallar', 'Yeniden Oyna kurulum ekranını açıyor (takımlar hatırlanıyor)');

    // Oyun ortasında çıkış
    click('[data-action="start"]');
    await waitFor(() => $('.screen-turnintro'), 2000, 'yeni oyun');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-play'), 2000, 'yeni oyun ekranı');
    click('[data-action="quit"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'çıkış onayı');
    await closeModal();
    await waitFor(() => $('.screen-menu'), 2000, 'menüye dönüş');
    ok(LS('history').length === 1, 'Yarıda bırakılan oyun ana menüye döner ve geçmişe kaydedilmez');
    speed = 50; await sleep(400); speed = 1;
    ok($('.screen-menu') && !$('.turn-over'), 'Çıkıştan sonra zamanlayıcı tamamen durdu');

    // ——— Kelime setleri (çoklu set + toplu ekleme) ———
    click('[data-go="wordsets"]');
    await waitFor(() => $('.screen-wordsets'), 2000, 'kelime setleri');
    click('[data-action="new-set"]');
    await waitFor(() => $('#set-meta-submit'), 2000, 'yeni set modalı');
    $('.word-form input[name="name"]').value = 'Özel Set 1';
    click('#set-meta-submit');
    await waitFor(() => $('.screen-wordeditor'), 2000, 'düzenleyici');
    const addWord = async (word, taboo) => {
      click('[data-action="add"]');
      await waitFor(() => $('.word-form'), 2000, 'kelime formu');
      const f = $('.word-form');
      f.word.value = word;
      taboo.forEach((t, i) => { f[`t${i}`].value = t; });
      click('#word-form-submit');
      await sleep(20);
    };
    await addWord('Boş', ['', '', '', '', '']);
    ok($('.word-form') && $('.form-error').textContent.length > 0, 'Eksik yasaklı kelimelerle kart eklenemiyor');
    click('.modal-actions .btn:first-child');
    await sleep(20);

    // Toplu ekleme ile 10 kart birden ekle
    click('[data-action="bulk"]');
    await waitFor(() => $('[data-bulk-input]'), 2000, 'toplu ekleme modalı');
    const bulkLines = Array.from({ length: 10 }, (_, idx) => `Özel${idx + 1}: a${idx + 1}, b${idx + 1}, c${idx + 1}, d${idx + 1}, e${idx + 1} [orta]`).join('\n');
    const ta = $('[data-bulk-input]');
    ta.value = bulkLines;
    ta.dispatchEvent(new W.Event('input'));
    ok($('[data-bulk-summary]').textContent.includes('10 eklenecek'), 'Toplu ekleme önizlemesi 10 geçerli kartı gösterdi');
    click('#bulk-add-submit');
    await waitFor(() => !$('.modal-overlay'), 2000, 'toplu modal kapanışı');
    ok($$('.word-item').length === 10, 'Toplu ekleme ile 10 kelime tek seferde eklendi');

    await addWord('Özel1', ['x', 'y', 'z', 'q', 'w']);
    ok($('.form-error')?.textContent.includes('zaten'), 'Aynı ana kelime iki kez eklenemiyor');
    click('.modal-actions .btn:first-child');
    await sleep(20);
    click($$('[data-del]')[0]);
    await waitFor(() => $('.modal-overlay'), 2000, 'silme onayı (sınır altı)');
    await closeModal();
    ok($$('.word-item').length === 9 && $('[data-hint]').textContent.includes('en az 10 kelime'), 'Minimum sayının altına düşse de kelime silinebiliyor ve uyarı gösteriliyor');
    await addWord('Özel11', ['a', 'b', 'c', 'd', 'e']);
    const firstId = $$('[data-edit]')[0].dataset.edit;
    click(`[data-edit="${firstId}"]`);
    await waitFor(() => $('.word-form'), 2000, 'düzenleme formu');
    $('.word-form').word.value = 'Düzenlendi';
    click('#word-form-submit');
    await sleep(20);
    ok($$('.word-item strong').some((s) => s.textContent === 'Düzenlendi'), 'Kelime düzenlenebiliyor');
    click($$('[data-del]')[1]);
    await waitFor(() => $('.modal-overlay'), 2000, 'silme onayı');
    await closeModal();
    ok($$('.word-item').length === 9, 'Silme sonrası kelime sayısı doğru güncelleniyor');
    await addWord('Özel12', ['a', 'b', 'c', 'd', 'e']);
    click('[data-action="save"]');
    await waitFor(() => $('.screen-wordsets'), 2000, 'kaydet sonrası');
    ok(LS('sets.custom').length === 1 && LS('sets.custom')[0].words.length === 10, 'Kaydet ile özel set ve 10 kelime kalıcı saklandı');

    // İkinci özel set oluştur
    click('[data-action="new-set"]');
    await waitFor(() => $('#set-meta-submit'), 2000, '2. set modalı');
    $('.word-form input[name="name"]').value = 'Özel Set 2';
    click('#set-meta-submit');
    await waitFor(() => $('.screen-wordeditor'), 2000, '2. set düzenleyici');
    await addWord('İkinciSetKart', ['u', 'v', 'y', 'z', 'w']);
    click('[data-action="save"]');
    await waitFor(() => $('.screen-wordsets'), 2000, '2. set kaydet sonrası');
    ok(LS('sets.custom').length === 2, 'Birden fazla özel kelime seti eklenebiliyor');

    // Kurulumda yetersiz özel set seçimi & çoklu set seçimi
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');
    click('[data-go="gameselect"]');
    await waitFor(() => $('.screen-gameselect'), 2000, 'oyun seçimi 2');
    click('[data-select-game="tabu"]');
    await waitFor(() => $('.screen-setup'), 2000, 'kurulum çoklu set');
    const custom2Id = LS('sets.custom')[1].id;
    click(`[data-set-id="${custom2Id}"]`);
    click('[data-set-id="default"]');
    click('[data-action="start"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'yetersiz kelime uyarısı');
    ok($('.modal-body').textContent.includes('en az 10 kelime'), 'Yetersiz kelimeli özel setle oyun başlatılamıyor');
    await closeModal();
    click('[data-set-id="default"]');
    click(`[data-set-id="${custom2Id}"]`);
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');

    // Varsayılan set: 5000 kart sayfalama, zorluk filtresi, arama + kaydetmeden çıkış uyarısı
    click('[data-go="wordsets"]');
    await waitFor(() => $('.screen-wordsets'), 2000, 'setler');
    click('[data-open="default"]');
    await waitFor(() => $('.screen-wordeditor'), 2000, 'varsayılan düzenleyici');
    ok($('[data-count]').textContent.includes('5000'), 'Varsayılan sette 5000 kart gösteriliyor');
    ok($$('.word-item').length === 80 && !$('.load-more-wrap').classList.contains('hidden'), 'Varsayılan liste sayfalama ile hızlı açılıyor (ilk 80 kart)');
    click('[data-filter-diff="hard"]');
    ok($$('.word-item .diff-badge').every((b) => b.textContent === 'Zor'), 'Düzenleyicide zorluk filtresi çalışıyor');
    click('[data-filter-diff="all"]');
    const search = $('.search'); search.value = 'einstein'; search.dispatchEvent(new W.Event('input'));
    ok($$('.word-item').length >= 1 && $$('.word-item').length < 80, 'Kelime arama çalışıyor');
    click($$('[data-del]')[0]);
    await waitFor(() => $('.modal-overlay'), 2000, 'silme onayı');
    await closeModal();
    click('[data-action="back-menu"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'kaydedilmemiş uyarısı');
    ok($('.modal-header h2').textContent.includes('Kaydedilmemiş'), 'Kaydedilmemiş değişiklikte uyarı veriliyor');
    await closeModal();
    await waitFor(() => $('.screen-menu'), 2000, 'menü');
    ok(LS('words.default') === null, 'Kaydetmeden çıkınca değişiklik saklanmadı; Geri ana menüye döndü');

    // ——— Ayarlar ———
    click('[data-go="settings"]');
    await waitFor(() => $('.screen-settings'), 2000, 'ayarlar');
    click('[data-time="90"]');
    click('.stepper[data-key="rounds"] [data-step="1"]');
    for (let i = 0; i < 35; i++) click('.stepper[data-key="passes"] [data-step="1"]');
    ok($('[data-out="passes"]').textContent === '30', 'Pas hakkı en fazla 30');
    const sw = $('[data-toggle="visualWarning"]'); sw.checked = false; sw.dispatchEvent(new W.Event('change'));
    click('[data-action="save"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');
    const st = LS('settings');
    ok(st.turnTime === 90 && st.rounds === 3 && st.passes === 30 && st.visualWarning === false, 'Ayarlar kaydedildi');

    // Geri tuşu (popstate) testi
    click('[data-go="history"]');
    await waitFor(() => $('.screen-history'), 2000, 'geçmiş geri testi');
    W.dispatchEvent(new W.PopStateEvent('popstate'));
    await waitFor(() => $('.screen-menu'), 2000, 'popstate ile menüye dönüş');
    ok(true, 'Geri tuşu alt ekrandan ana menüye döndürüyor');
    W.dispatchEvent(new W.PopStateEvent('popstate'));
    await waitFor(() => $('.modal-overlay'), 2000, 'popstate çıkış onayı');
    ok($('.modal-body').textContent.includes('çıkmak istediğinize'), 'Ana menüde geri tuşuna basınca çıkış onayı soruluyor');
    click('.modal-actions .btn:first-child');
    await waitFor(() => !$('.modal-overlay'), 2000, 'modal kapanışı');

    // Yenileme sonrası kalıcılık
    await loadApp();
    await waitFor(() => $('.screen-menu'), 4000, 'yeniden yükleme');
    click('[data-go="settings"]');
    await waitFor(() => $('.screen-settings'), 2000, 'ayarlar 2');
    ok($('[data-time="90"]').classList.contains('active') && $('[data-out="rounds"]').textContent === '3', 'Sayfa yenilenince ayarlar korunuyor');
    for (let i = 0; i < 35; i++) click('.stepper[data-key="passes"] [data-step="-1"]');
    ok($('[data-out="passes"]').textContent === '0', 'Pas hakkı en az 0');
    click('[data-action="back"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'ayar uyarısı');
    await closeModal();
    await waitFor(() => $('.screen-menu'), 2000, 'menü');
    click('[data-go="wordsets"]');
    await waitFor(() => $('.screen-wordsets'), 2000, 'setler');
    ok($$('.set-custom-card').length === 2, 'Sayfa yenilenince çoklu özel setler korunuyor');
    click('[data-open-reports]');
    await waitFor(() => $('.screen-reports'), 2000, 'bildirimler');
    ok($$('.report-item').length === 1, 'Bildirimler listeleniyor');
    click('[data-tab="custom"]');
    await waitFor(() => $('.tab.active')?.dataset.tab === 'custom', 2000, 'sekme');
    ok($$('.report-item').length === 0, 'Özel kelime bildirimleri ayrı tutuluyor');
    click('[data-action="back"]');
    await waitFor(() => $('.screen-wordsets'), 2000, 'setler');
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');

    // ——— Koyu tema & yeni ayarlar ———
    click('[data-go="settings"]');
    await waitFor(() => $('.screen-settings'), 2000, 'ayarlar tema');
    click('[data-theme-opt="dark"]');
    ok(D.documentElement.dataset.theme === 'dark', 'Ayarlardan koyu tema anında uygulanıyor');
    click('[data-action="save"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');
    click('[data-go="settings"]');
    await waitFor(() => $('.screen-settings'), 2000, 'ayarlar tema sıfırla');
    click('[data-theme-opt="light"]');
    click('[data-action="save"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');

    // ——— Geçmiş & Liderlik Tablosu ———
    click('[data-go="history"]');
    await waitFor(() => $('.screen-history'), 2000, 'geçmiş');
    ok($$('.history-item').length === 1, 'Geçmiş oyunlar listeleniyor');
    click('[data-history-tab="leaderboard"]');
    await waitFor(() => $('.leader-grid'), 2000, 'liderlik tablosu');
    ok($('.stats-grid').textContent.includes('Toplam Oyun') && $$('.leader-row').length >= 2, 'Liderlik tablosu ve oyuncu istatistikleri görüntüleniyor');
    click('[data-history-tab="games"]');
    await waitFor(() => $('.history-item'), 2000, 'oyunlar sekmesi');
    click('.history-item');
    await waitFor(() => $('.history-detail'), 2000, 'ayrıntı');
    ok($('.history-detail').textContent.includes('Kartallar') && $$('.turn-table tbody tr').length === 4, 'Geçmiş oyun ayrıntısı görüntüleniyor');
    await closeModal();
    click('[data-action="clear"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'temizleme onayı');
    click('.modal-actions .btn:first-child');
    await sleep(30);
    ok(LS('history').length === 1, 'Onay verilmezse geçmiş silinmiyor');
    click('[data-action="clear"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'temizleme onayı 2');
    await closeModal();
    await waitFor(() => $('.empty-state'), 2000, 'boş geçmiş');
    ok(LS('history').length === 0, 'Onay sonrası geçmiş temizlendi');

    // ——— Geri Bildirim Ekranı ———
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü geri dönüş');
    click('[data-go="feedback"]');
    await waitFor(() => $('.screen-feedback'), 2000, 'geri bildirim ekranı');
    ok($('.topbar-title').textContent.includes('Geri Bildirim') && $$('.fb-cat-btn').length === 4, 'Geri bildirim ekranı başlığı ve 4 kategorisi doğru görüntüleniyor');
    click('[data-fb-cat="bug"]');
    ok(
      $('[data-fb-cat="bug"]').classList.contains('active') &&
      $('[data-fb-form] textarea').placeholder.includes('hatayı'),
      'Geri bildirim kategorisi seçilince yer tutucu metin güncelleniyor',
    );
    $('[data-fb-form] textarea').value = 'ab';
    click('[data-fb-submit]');
    await waitFor(() => $('.toast-error'), 2000, 'kısa mesaj uyarısı');
    ok($('.toast-error').textContent.includes('en az 5 karakter'), '5 karakterden kısa geri bildirim gönderilmiyor');
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'geri bildirimden menüye dönüş');

    // ——— Nasıl Oynanır? Ekranı ———
    click('[data-go="howtoplay"]');
    await waitFor(() => $('.screen-howtoplay'), 2000, 'nasıl oynanır ekranı');
    ok($('.howto-content').textContent.includes('Bomba Modu') && $('.howto-content').textContent.includes('Az Kelime'), 'Nasıl Oynanır Tabu sekmesi tüm Tabu modlarını anlatıyor');
    click('[data-htp-tab="charades"]');
    ok($('.howto-content').textContent.includes('Gizli Görevli') && $('.howto-content').textContent.includes('Sahne'), 'Nasıl Oynanır Sessiz Sinema sekmesi tüm alt modları anlatıyor');
    click('[data-htp-tab="puppet"]');
    ok($('.howto-content').textContent.includes('Yönlendirici') && $('.howto-content').textContent.includes('takım arkadaşları'), 'Nasıl Oynanır Kukla sekmesi kuralları ve örneği gösteriyor');
    click('[data-htp-tab="traitor"]');
    ok($('.howto-content').textContent.includes('Aramızdaki Hain') && $('.howto-content').textContent.includes('Berabere'), 'Nasıl Oynanır Aramızdaki Hain sekmesi tüm kuralları gösteriyor');
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'nasıl oynanırdan menüye dönüş');

    // ——— Sessiz Sinema Akışı ———
    click('[data-go="gameselect"]');
    await waitFor(() => $('.screen-gameselect'), 2000, 'oyun seçimi sessiz sinema');
    click('[data-select-game="charades"]');
    await waitFor(() => $('.screen-charadessetup'), 2000, 'sessiz sinema kurulum');

    // Kart havuzunu görüntüle, ekle, sil
    click('[data-action="custom-cards"]');
    await waitFor(() => $('.screen-charadeseditor'), 2000, 'sessiz sinema kart yöneticisi');
    ok($('[data-ce-count]').textContent.includes('900'), 'Sessiz Sinema kart yöneticisinde varsayılan 900 kelime listeleniyor');
    $('[data-ce-add="words"] input[name="word"]').value = 'TestSinemaKart';
    $('[data-ce-add="words"]').dispatchEvent(new W.Event('submit', { cancelable: true }));
    await waitFor(() => $('.word-item strong')?.textContent === 'TestSinemaKart', 2000, 'özel kelime eklendi');
    ok(LS('charades.words').length === 901, 'Sessiz Sinema kelimesi eklendiğinde havuz 901 oluyor');
    click('[data-ce-del]');
    await waitFor(() => $('.modal-overlay'), 2000, 'özel kelime silme onayı');
    await closeModal();
    ok(LS('charades.words').length === 900, 'Sessiz Sinema kart yöneticisinden kart silinebiliyor');
    click('[data-action="back"]');
    await waitFor(() => $('.screen-charadessetup'), 2000, 'kuruluma dönüş');

    // Tur sayısını 1, süreyi 30 sn yap ve oyna
    click('[data-cs-time="30"]');
    for (let i = 0; i < 6; i++) click('[data-cs-stepper="rounds"] [data-cs-step="-1"]');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-charadesintro'), 2000, 'sessiz sinema sıra 1');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-charadesplay'), 2000, 'sessiz sinema oyun 1');
    click('[data-answer="correct"]');
    click('[data-answer="pass"]');
    ok($('[data-score="blue"]').textContent === '1', 'Sessiz Sinema oyun ekranında Doğru puanı artırıyor, Pas değiştirmiyor');
    click('[data-answer="foul"]');
    ok($('[data-score="blue"]').textContent === '0', 'Sessiz Sinema oyun ekranında KONUŞTU butonu -1 puan düşüyor');
    await fastForwardTurn();
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-charadesintro'), 2000, 'sessiz sinema sıra 2');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-charadesplay'), 2000, 'sessiz sinema oyun 2');
    await fastForwardTurn();
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-results'), 2000, 'sessiz sinema sonuçlar');
    click('[data-action="menu"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');
    click('[data-go="history"]');
    await waitFor(() => $('.screen-history'), 2000, 'geçmiş sessiz sinema');
    ok($('.history-item').textContent.includes('Sessiz Sinema'), 'Sessiz Sinema oyunu geçmişe türüyle kaydediliyor');

    // ——— Kukla Modu Akışı ———
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü kukla');
    click('[data-go="gameselect"]');
    await waitFor(() => $('.screen-gameselect'), 2000, 'oyun seçimi kukla');
    click('[data-select-game="puppet"]');
    await waitFor(() => $('.screen-puppetsetup'), 2000, 'kukla kurulum');

    // Kart havuzunu görüntüle, ekle, sil
    click('[data-action="puppet-cards"]');
    await waitFor(() => $('.screen-puppeteditor'), 2000, 'kukla kart yöneticisi');
    ok($('[data-pe-count]').textContent.includes('240'), 'Kukla kart yöneticisinde varsayılan 240 kart listeleniyor');
    const peForm = $('[data-pe-add]');
    const peInput = peForm.querySelector('input[name="word"]') || peForm.querySelector('input');
    peInput.value = 'TestKuklaEylem';
    peForm.dispatchEvent(new W.Event('submit', { cancelable: true }));
    await waitFor(() => $('.word-item strong')?.textContent === 'TestKuklaEylem', 2000, 'kukla özel kartı eklendi');
    ok($('[data-pe-count]').textContent.includes('241') && LS('puppet.cards').length === 241, 'Kukla kartı eklendiğinde havuz 241 oluyor');
    click('[data-pe-del]');
    await waitFor(() => $('.modal-overlay'), 2000, 'kukla kart silme onayı');
    await closeModal();
    await waitFor(() => $('[data-pe-count]')?.textContent.includes('240'), 2000, 'kukla kartı silindi');
    ok(LS('puppet.cards').length === 240, 'Kukla kart yöneticisinden kart silinebiliyor');
    click('[data-action="back"]');
    await waitFor(() => $('.screen-puppetsetup'), 2000, 'kukla kuruluma dönüş');

    // Tur sayısını 1, süreyi 30 sn yap ve oyna
    click('[data-ps-time="30"]');
    for (let i = 0; i < 6; i++) click('[data-ps-stepper="rounds"] [data-ps-step="-1"]');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-puppetintro'), 2000, 'kukla sıra 1');
    const pRoles1 = $('.puppet-roles');
    const pNames1 = $$('.puppet-roles .puppet-role-name').map((el) => el.textContent.trim()).filter(Boolean);
    ok(
      Boolean(pRoles1) &&
      (pNames1.length === 2
        ? (pNames1[0] !== pNames1[1] && ['Ali', 'Ayşe'].includes(pNames1[0]) && ['Ali', 'Ayşe'].includes(pNames1[1]))
        : (pRoles1.textContent.includes('Ali') && pRoles1.textContent.includes('Ayşe'))),
      'Kukla giriş ekranında Yönlendirici ve Kukla farklı takım oyuncuları olarak gösteriliyor',
    );
    click('[data-action="start"]');
    await waitFor(() => $('.screen-puppetplay'), 2000, 'kukla oyun 1');
    click('[data-answer="correct"]');
    click('[data-answer="pass"]');
    ok($('[data-score="blue"]').textContent === '1', 'Kukla oyun ekranında Doğru puanı artırıyor, Pas değiştirmiyor');
    click('[data-answer="foul"]');
    ok($('[data-score="blue"]').textContent === '0', 'Kukla oyun ekranında İHLAL butonu -1 puan düşüyor');
    await fastForwardTurn();
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-puppetintro'), 2000, 'kukla sıra 2');
    const pRoles2 = $('.puppet-roles');
    const pNames2 = $$('.puppet-roles .puppet-role-name').map((el) => el.textContent.trim()).filter(Boolean);
    ok(
      Boolean(pRoles2) &&
      (pNames2.length === 2
        ? (pNames2[0] !== pNames2[1] && ['Can', 'Ece'].includes(pNames2[0]) && ['Can', 'Ece'].includes(pNames2[1]))
        : (pRoles2.textContent.includes('Can') && pRoles2.textContent.includes('Ece'))),
      'Kukla 2. sırada Kırmızı takım için farklı Yönlendirici ve Kukla gösteriliyor',
    );
    click('[data-action="start"]');
    await waitFor(() => $('.screen-puppetplay'), 2000, 'kukla oyun 2');
    await fastForwardTurn();
    click('[data-action="continue"]');
    await waitFor(() => $('.screen-results'), 2000, 'kukla sonuçlar');
    click('[data-action="menu"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü');
    click('[data-go="history"]');
    await waitFor(() => $('.screen-history'), 2000, 'geçmiş kukla');
    ok($('.history-item').textContent.includes('Kukla'), 'Kukla oyunu geçmişe türüyle kaydediliyor');

    // ——— Aramızdaki Hain Tam Arayüz Akışı ———
    click('[data-action="back"]');
    await waitFor(() => $('.screen-menu'), 2000, 'menü hain');
    click('[data-go="gameselect"]');
    await waitFor(() => $('.screen-gameselect'), 2000, 'oyun seçimi hain');
    const gameCards = $$('.gameselect-card').map((b) => b.dataset.selectGame);
    ok(
      gameCards.join(',') === 'tabu,charades,puppet,traitor,kimyapar',
      'Oyun Seç ekranında 5 oyun (Tabu, Sessiz Sinema, Kukla, Aramızdaki Hain, Kim Yapar?) doğru sırada',
    );
    click('[data-select-game="traitor"]');
    await waitFor(() => $('.screen-traitorsetup'), 2000, 'hain kurulum');
    ok(
      $('.traitor-set-all').textContent.includes('Varsayılan Set (Tümü)') &&
      $('.traitor-set-all').textContent.includes('120 kelime grubu') &&
      $('[data-pool-badge]').textContent.includes('120 grup'),
      'Kurulum ekranında Varsayılan Set (Tümü) 120 kelime grubu ve kombinasyon sayısını gösteriyor',
    );

    // 3 oyuncudan azken başlatma engellenmeli
    const addTraitorPlayer = (name) => {
      const f = $('[data-traitor-add-form]');
      f.player.value = name;
      f.requestSubmit();
    };
    addTraitorPlayer('Deniz');
    addTraitorPlayer('Deniz'); // aynı isim serbest!
    ok($$('.traitor-player-row').length === 2, 'Aramızdaki Hain kurulumunda aynı isimle birden fazla oyuncu eklenebiliyor');
    click('[data-action="start"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'hain min 3 oyuncu uyarısı');
    ok($('.modal-body').textContent.includes('en az 3 oyuncu'), '3 oyuncudan az iken Aramızdaki Hain başlatılamıyor');
    await closeModal();

    // 3. ve 4. ve 5. oyuncuyu ekle, birini düzenle
    addTraitorPlayer('Can');
    addTraitorPlayer('Zeynep');
    addTraitorPlayer('Mert');
    const secondEditBtn = $$('[data-edit-player]')[1];
    secondEditBtn.click();
    const editForm = $('[data-edit-form]');
    editForm.editName.value = 'Deniz 2';
    editForm.requestSubmit();
    ok($$('.traitor-player-name').map((el) => el.textContent.trim()).join(',') === 'Deniz,Deniz 2,Can,Zeynep,Mert', 'Oyuncu düzenleme çalışıyor ve eklenme sırası korunuyor');

    // 5 oyuncuda manuel 3 hain uyarısı kontrolü, 2 hain geçerli!
    click('[data-tmode="manual"]');
    click('[data-tcount="3"]');
    ok(!$('[data-traitor-warn]').classList.contains('hidden') && $('[data-traitor-warn]').textContent.includes('en az 7'), '5 oyuncuda 3 hain seçilince Türkçe uyarı gösteriliyor');
    click('[data-tcount="2"]');
    ok($('[data-traitor-warn]').classList.contains('hidden'), '5 oyuncuda 2 hain geçerli');

    // Manuel 1 tur + Özet kontrolü
    click('[data-rmode="manual"]');
    click('[data-rcount="1"]');
    ok(
      $('[data-sum-players]').textContent === '5' &&
      $('[data-sum-traitors]').textContent === '2 Hain' &&
      $('[data-sum-rounds]').textContent === '1 Tur' &&
      $('[data-sum-speeches]').textContent === '5',
      'Kurulum özet kartı oyuncu, hain, tur ve toplam konuşma sayısını doğru gösteriyor',
    );

    // Oyunu Başlat -> Gizli Kelime Dağıtımı (REVEAL)
    click('[data-action="start"]');
    await waitFor(() => $('.screen-traitorplay [data-phase="reveal-handoff"]'), 2000, 'hain gizli dağıtım');
    const sess1 = LS('traitor.session.active');
    const normalW1 = sess1.wordData.normalWord;
    const traitorW1 = sess1.wordData.traitorWord;
    const pair1Id = sess1.wordData.pairId;
    const group1Id = sess1.wordData.groupId;
    const group1Name = sess1.wordData.groupName;
    const set1Name = sess1.wordData.setName;
    const session1Id = sess1.sessionId;

    // Gizlilik: handoff ekranında gizli kelimeler veya grup adı bulunmamalı
    const handoffText1 = $('.screen-traitorplay').textContent;
    ok(
      !handoffText1.includes(normalW1) && !handoffText1.includes(traitorW1) &&
      (!group1Name || !handoffText1.includes(group1Name)) && !$('[data-secret-word]'),
      'Senaryo 17 (UI): Devir (handoff) ekranında hiçbir gizli kelime veya grup adı DOM’da bulunmuyor',
    );

    // 1. oyuncunun kelimesini aç, sonra sayfa yenile -> güvenli devir ekranına dönmeli!
    click('[data-action="open-reveal"]');
    await waitFor(() => $('[data-phase="reveal-secret"]'), 2000, 'gizli kart açıldı');
    const firstWordShown = $('[data-secret-word]').textContent.trim();
    ok(firstWordShown === normalW1 || firstWordShown === traitorW1, 'Oyuncu kendi gizli kelimesini görüyor');

    await loadApp();
    await waitFor(() => $('.screen-traitorplay [data-phase="reveal-handoff"]'), 4000, 'yenileme sonrası güvenli devir');
    ok(
      !$('.screen-traitorplay').textContent.includes(normalW1) &&
      !$('.screen-traitorplay').textContent.includes(traitorW1) &&
      !$('.screen-traitorplay [data-secret-word]'),
      'Senaryo 17 (UI refresh): Sayfa yenilenince açık gizli kart gizlenip güvenli devir ekranına dönüyor',
    );

    // Tüm 5 oyuncu için gizli dağıtımı tamamla; masumlar hain görmemeli, 2 hain birbirini görmeli!
    const observedRoles = [];
    const expectedTraitorNames = sess1.players.filter((p) => sess1.roles[p.id] === 'traitor').map((p) => p.name);
    for (let i = 0; i < 5; i++) {
      await waitFor(() => $('[data-phase="reveal-handoff"]'), 2000, `devir ${i + 1}`);
      ok(!$('.screen-traitorplay').textContent.includes(normalW1) && !$('.screen-traitorplay').textContent.includes(traitorW1), `Oyuncu ${i + 1} devir ekranı gizli kelime sızdırmıyor`);
      click('[data-action="open-reveal"]');
      await waitFor(() => $('[data-phase="reveal-secret"]'), 2000, `kart ${i + 1}`);
      const isT = $('.traitor-secret-card').classList.contains('role-traitor');
      const shownWord = $('[data-secret-word]').textContent.trim();
      const playerName = $('.traitor-secret-player').textContent.trim();
      observedRoles.push({ name: playerName, isTraitor: isT, word: shownWord });
      if (!isT) {
        ok(!$('[data-fellow-traitors]') && shownWord === normalW1, `Senaryo 16 (UI): Masum oyuncu (${playerName}) yalnızca normal kelimeyi görüyor ve hain listesi yok`);
      } else {
        const otherTraitorName = expectedTraitorNames.find((n) => n !== playerName);
        const fellowsEl = $('[data-fellow-traitors]');
        ok(
          shownWord === traitorW1 && Boolean(fellowsEl) && fellowsEl.textContent.includes(otherTraitorName),
          `Senaryo 15 (UI): Hain oyuncu (${playerName}) hain kelimesini ve diğer haini (${otherTraitorName}) görüyor`,
        );
      }
      click('[data-action="confirm-reveal"]');
    }

    // Konuşma Aşaması (SPEAKING) — eklenme sırası + gizlilik kontrolü
    await waitFor(() => $('[data-phase="speaking"]'), 2000, 'konuşma aşaması');
    const speakingDom = $('.screen-traitorplay').textContent;
    ok(!speakingDom.includes(normalW1) && !speakingDom.includes(traitorW1), 'Konuşma aşamasında gizli kelimeler DOM’da yer almıyor');
    const speakersSeen = [];
    for (let i = 0; i < 5; i++) {
      speakersSeen.push($('[data-current-speaker]').textContent.trim());
      click('[data-action="next-speaker"]');
      await sleep(10);
    }
    ok(speakersSeen.join(',') === 'Deniz,Deniz 2,Can,Zeynep,Mert', 'Konuşma aşaması tam olarak eklenme sırasını izliyor');

    // 1. Oylama (VOTING_1) — 2-2-1 eşitlik oluşturup 2. Oylamaya geç!
    await waitFor(() => $('[data-phase="vote-handoff"]'), 2000, '1. oylama');
    const snapV1 = LS('traitor.session.active');
    const pIds = snapV1.players.map((p) => p.id);
    const pNames = Object.fromEntries(snapV1.players.map((p) => [p.id, p.name]));
    // pIds[0]: 2 oy (from 1, 2), pIds[1]: 2 oy (from 0, 3), pIds[2]: 1 oy (from 4) -> eşitlik!
    const r1Targets = [pIds[1], pIds[0], pIds[0], pIds[1], pIds[2]];
    for (let i = 0; i < 5; i++) {
      await waitFor(() => $('[data-phase="vote-handoff"]'), 2000, `r1 devir ${i + 1}`);
      click('[data-action="open-ballot"]');
      await waitFor(() => $('[data-phase="vote-ballot"]'), 2000, `r1 pusula ${i + 1}`);
      const candIds = $$('[data-candidate-id]').map((b) => b.dataset.candidateId);
      ok(!candIds.includes(pIds[i]), `1. oylamada ${pNames[pIds[i]]} kendisine oy veremiyor`);
      click(`[data-candidate-id="${r1Targets[i]}"]`);
      click('[data-action="cast-vote"]');
    }

    // Eşitlik Bildirimi (TIE_NOTICE) -> 2. Oylama (VOTING_2)
    await waitFor(() => $('[data-phase="tie-notice"]'), 2000, 'eşitlik ekranı');
    ok($('.traitor-tie-banner').textContent.includes('Eşitlik'), '1. oylama eşitliği kullanıcıya bildiriliyor');
    click('[data-action="start-vote-2"]');

    // 2. Oylama: yalnızca pIds[0] ve pIds[1] aday olmalı; pIds[0] 4 oy, pIds[1] 1 oy -> pIds[0] elenir
    const r2Targets = [pIds[1], pIds[0], pIds[0], pIds[0], pIds[0]];
    for (let i = 0; i < 5; i++) {
      await waitFor(() => $('[data-phase="vote-handoff"]'), 2000, `r2 devir ${i + 1}`);
      click('[data-action="open-ballot"]');
      await waitFor(() => $('[data-phase="vote-ballot"]'), 2000, `r2 pusula ${i + 1}`);
      const candIds = $$('[data-candidate-id]').map((b) => b.dataset.candidateId);
      ok(
        candIds.every((id) => id === pIds[0] || id === pIds[1]) && !candIds.includes(pIds[i]),
        `2. oylamada yalnızca eşit adaylar sunuluyor (${pNames[pIds[i]]})`,
      );
      click(`[data-candidate-id="${r2Targets[i]}"]`);
      click('[data-action="cast-vote"]');
    }

    // Oyun Sonu (FINISHED)
    await waitFor(() => $('[data-phase="finished"]'), 2000, 'hain oyun sonu');
    const finText = $('.screen-traitorplay').textContent;
    const wordGroupBadge = $('[data-word-group-badge]')?.textContent || '';
    ok(
      finText.includes(normalW1) &&
      finText.includes(traitorW1) &&
      wordGroupBadge.includes(set1Name) &&
      wordGroupBadge.includes(group1Name) &&
      finText.includes('Elenen Oyuncular') &&
      finText.includes('Hainler') &&
      finText.includes('1. Oylama Sonuçları') &&
      finText.includes('2. Oylama Sonuçları'),
      'Oyun sonu ekranı kelimeleri, set · grup rozetini, elenenleri, hainleri ve 1./2. oylama sonuçlarını eksiksiz gösteriyor',
    );

    // Senaryo 13 (UI): Yeniden Oyna modalı -> ayarları değiştirip aynı oyuncularla taze oyun başlat
    click('[data-action="replay"]');
    await waitFor(() => $('.traitor-replay-modal'), 2000, 'yeniden oyna modalı');
    click('[data-rp-rmode="manual"]');
    click('[data-rp-rcount="2"]');
    click('.modal-actions .btn-traitor');
    await waitFor(() => !$('.modal-overlay') && $('.screen-traitorplay [data-phase="reveal-handoff"]'), 2000, 'yeniden oyna başlatıldı');
    const sess2 = LS('traitor.session.active');
    const seenGroupsAfterReplay = LS('traitor.seenGroups') || [];
    ok(
      sess2 &&
      sess2.sessionId !== session1Id &&
      sess2.wordData.pairId !== pair1Id &&
      sess2.wordData.groupId !== group1Id &&
      seenGroupsAfterReplay.includes(group1Id) &&
      seenGroupsAfterReplay.includes(sess2.wordData.groupId) &&
      sess2.players.length === 5 &&
      sess2.speaking.totalRounds === 2,
      'Senaryo 13 (UI): Yeniden Oyna aynı oyuncularla taze oturum başlatıyor, yeni görülmemiş grup seçiyor ve görülen grupları kaydediyor',
    );

    // Senaryo 14 (UI): Oyun ortasında Çıkış -> Ana Menü
    click('[data-action="quit"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'hain çıkış onayı');
    await closeModal();
    await waitFor(() => $('.screen-menu'), 2000, 'hain ana menüye çıkış');
    ok(LS('traitor.session.active') === null, 'Senaryo 14 (UI): Çıkış aktif oturumu temizleyip ana menüye dönüyor');

    // ——— Aramızdaki Hain: Gizli Mod (secretMode) Tam UI Akışı ———
    click('[data-go="gameselect"]');
    await waitFor(() => $('.screen-gameselect'), 2000, 'oyun seçimi gizli mod');
    click('[data-select-game="traitor"]');
    await waitFor(() => $('.screen-traitorsetup'), 2000, 'gizli mod kurulum');
    const secretChk = $('[data-tsecret]');
    ok(Boolean(secretChk) && secretChk.checked === false && $('[data-sum-secret]').textContent.includes('Kapalı'), 'Gizli Mod kurulum anahtarı varsayılan olarak kapalı');
    secretChk.click();
    ok(secretChk.checked === true && $('[data-sum-secret]').textContent.includes('Açık') && LS('traitor.settings').secretMode === true, 'Gizli Mod açıldığında özet ve depolama güncelleniyor');
    click('[data-rmode="manual"]');
    click('[data-rcount="1"]');
    click('[data-tmode="manual"]');
    click('[data-tcount="2"]');
    click('[data-action="start"]');
    await waitFor(() => $('.screen-traitorplay [data-phase="reveal-handoff"]'), 2000, 'gizli mod dağıtım');

    const gmSess = LS('traitor.session.active');
    ok(gmSess && gmSess.secretMode === true, 'Gizli Mod oturumu secretMode: true ile başlatıldı');
    let allHiddenCardsClean = true;
    for (let i = 0; i < 5; i++) {
      await waitFor(() => $('[data-phase="reveal-handoff"]'), 2000, `gizli mod devir ${i + 1}`);
      click('[data-action="open-reveal"]');
      await waitFor(() => $('[data-phase="reveal-secret"]'), 2000, `gizli mod kart ${i + 1}`);
      const cardEl = $('.traitor-secret-card');
      const badgeTxt = $('.traitor-role-badge')?.textContent || '';
      const hasRoleLeak = cardEl.classList.contains('role-traitor') ||
        cardEl.classList.contains('role-innocent') ||
        !cardEl.classList.contains('role-hidden') ||
        !badgeTxt.includes('ROL GİZLİ') ||
        Boolean($('[data-fellow-traitors]'));
      if (hasRoleLeak) allHiddenCardsClean = false;
      click('[data-action="confirm-reveal"]');
    }
    ok(allHiddenCardsClean, 'Gizli Mod (UI): Tüm oyuncular (hain+masum) nötr .role-hidden kartı görüyor; rol ve hain listesi DOM’da yok');

    // Konuşma ve oylamada Gizli Mod rozeti + hızlı bitiş -> Oyun sonunda gerçek roller açıklanmalı
    await waitFor(() => $('[data-phase="speaking"]'), 2000, 'gizli mod konuşma');
    ok(Boolean($('[data-secret-mode-badge]')), 'Gizli Mod konuşma aşamasında rozet gösteriliyor');
    for (let i = 0; i < 5; i++) {
      click('[data-action="next-speaker"]');
      await sleep(10);
    }
    const gmPlayers = gmSess.players;
    const gmTraitorId = gmPlayers.find((p) => gmSess.roles[p.id] === 'traitor').id;
    const gmInnId = gmPlayers.find((p) => gmSess.roles[p.id] === 'innocent').id;
    for (let i = 0; i < 5; i++) {
      await waitFor(() => $('[data-phase="vote-handoff"]'), 2000, `gizli mod oy devir ${i + 1}`);
      click('[data-action="open-ballot"]');
      await waitFor(() => $('[data-phase="vote-ballot"]'), 2000, `gizli mod oy pusula ${i + 1}`);
      const target = gmPlayers[i].id === gmTraitorId ? gmInnId : gmTraitorId;
      click(`[data-candidate-id="${target}"]`);
      click('[data-action="cast-vote"]');
    }
    await waitFor(() => $('[data-phase="finished"]'), 2000, 'gizli mod sonuç');
    ok(
      Boolean($('[data-secret-mode-badge]')) &&
      $('.screen-traitorplay').textContent.includes('Masumlar Kazandı') &&
      $$('.traitor-result-table .pill-traitor').length === 2,
      'Gizli Mod oyun sonunda rozet ve gerçek roller (2 hain) eksiksiz açıklanıyor',
    );

    // Yeniden Oyna modalında Gizli Mod anahtarını kapatıp normal modda yeni oyun başlat
    click('[data-action="replay"]');
    await waitFor(() => $('.traitor-replay-modal'), 2000, 'gizli mod yeniden oyna modalı');
    const rpSecret = $('[data-rp-secret]');
    ok(Boolean(rpSecret) && rpSecret.checked === true, 'Yeniden Oyna modalında Gizli Mod anahtarı mevcut oyuna göre açık geliyor');
    rpSecret.click();
    click('.modal-actions .btn-traitor');
    await waitFor(() => !$('.modal-overlay') && $('.screen-traitorplay [data-phase="reveal-handoff"]'), 2000, 'gizli mod kapalı yeni oyun');
    ok(LS('traitor.session.active')?.secretMode === false && LS('traitor.settings')?.secretMode === false, 'Yeniden Oyna modalından Gizli Mod kapatılarak yeni oyun başlatılabiliyor');
    click('[data-action="quit"]');
    await waitFor(() => $('.modal-overlay'), 2000, 'gizli mod çıkış');
    await closeModal();
    await waitFor(() => $('.screen-menu'), 2000, 'gizli mod menü');
  } catch (e) {
    ok(false, 'Arayüz testi hatası: ' + e.message);
  } finally {
    Object.keys(localStorage).filter((k) => k.startsWith('tabutr.')).forEach((k) => localStorage.removeItem(k));
    Object.entries(backup).forEach(([k, v]) => localStorage.setItem(k, v));
  }
}

(async () => {
  try { unitTests(); } catch (e) { ok(false, 'Birim testi hatası: ' + e.message); }
  try { charadesUnitTests(); } catch (e) { ok(false, 'Sessiz Sinema birim testi hatası: ' + e.message); }
  try { puppetUnitTests(); } catch (e) { ok(false, 'Kukla birim testi hatası: ' + e.message); }
  try { traitorUnitTests(); } catch (e) { ok(false, 'Aramızdaki Hain birim testi hatası: ' + e.message); }
  try { kimyaparUnitTests(); } catch (e) { ok(false, 'Kim Yapar? birim testi hatası: ' + e.message); }
  try { await shareUnitTests(); } catch (e) { ok(false, 'Paylaşım testi hatası: ' + e.message); }
  await uiTests();
  out.innerHTML = lines.map((l) => `<span class="${l.startsWith('✔') ? 'pass' : 'fail'}">${l}</span>`).join('\n')
    + `\n\nSONUÇ: ${passed} başarılı, ${failed} başarısız\nTESTS_DONE`;
})();
