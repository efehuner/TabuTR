/**
 * TabuTR – Oyun motoru.
 * DOM'dan ve depolamadan bağımsızdır; bu sayede kolayca test edilebilir.
 *
 * Akış:  prepareTurn() → 'ready'  → startTurn() → 'playing'
 *        → (correct / taboo / pass)* → endTurn() → 'turnOver' | 'gameOver'
 */
import { shuffle, clamp } from './utils.js';
import {
  MIN_PLAYERS_PER_TEAM,
  GOLDEN_CARD_CHANCE,
  DIFFICULTY_WEIGHTS,
  TURN_PASS_LIMITS,
  PASS_MODES,
} from './config.js';

export const PHASE = {
  READY: 'ready',
  PLAYING: 'playing',
  TURN_OVER: 'turnOver',
  GAME_OVER: 'gameOver',
};

export class TabuGame {
  /**
   * @param {object} opts
   * @param {{blue:{name:string,players:string[]}, red:{name:string,players:string[]}}} opts.teams
   * @param {object} opts.settings
   * @param {{id:string, word:string, taboo:string[], source:'default'|'custom', difficulty?:string|null}[]} opts.words
   * @param {string[]} [opts.seenIds] Daha önceki oyunlarda görülmüş kelime kimlikleri
   * @param {() => number} [opts.rng]
   */
  constructor({ teams, settings, words, seenIds = [], rng = Math.random }) {
    if (
      (teams?.blue?.players?.length || 0) < MIN_PLAYERS_PER_TEAM ||
      (teams?.red?.players?.length || 0) < MIN_PLAYERS_PER_TEAM
    ) {
      throw new Error(`Her iki takımda da en az ${MIN_PLAYERS_PER_TEAM} oyuncu olmalı.`);
    }
    if (!words?.length) throw new Error('Kelime havuzu boş.');

    this.rng = rng;
    this.settings = { ...settings };
    this.winMode = settings.winMode === 'targetScore' ? 'targetScore' : 'rounds';
    this.rounds = settings.rounds || 5;
    this.targetScore = Math.max(1, Number(settings.targetScore) || 30);
    this.tabooPenalty = Number.isFinite(Number(settings.tabooPenalty))
      ? Math.max(0, Number(settings.tabooPenalty))
      : 1;

    if (PASS_MODES.includes(settings.passMode)) {
      this.passMode = settings.passMode;
    } else {
      this.passMode = settings.unlimitedPasses ? 'unlimited' : 'game';
    }
    this.unlimitedPasses = this.passMode === 'unlimited';
    this.turnPasses = clamp(
      Number(settings.turnPasses) || 3,
      TURN_PASS_LIMITS.min,
      TURN_PASS_LIMITS.max,
    );

    this.goldenCards = Boolean(settings.goldenCards);
    this.totalTurns = this.winMode === 'rounds' ? this.rounds * 2 : Infinity;
    this.turnIndex = 0; // tamamlanan anlatma sırası sayısı
    this.phase = null;
    this.startedAt = Date.now();

    this.teams = ['blue', 'red'].map((key) => ({
      key,
      name: teams[key].name,
      players: teams[key].players.slice(),
      score: 0,
      passesLeft: this.unlimitedPasses ? Infinity : (Number.isFinite(settings.passes) ? settings.passes : 5),
      queue: [],
      lastPlayer: null,
      playerTurns: Object.fromEntries(teams[key].players.map((p) => [p, 0])),
    }));

    this.words = words.slice();
    this.reshuffleCount = 0;
    this.usedIds = new Set();
    this.#initBuckets(seenIds);

    this.current = null;
    this.currentWord = null;
    this.log = [];
  }

  /* ——— Ağırlıklı & tekrarsız kelime destesi ——— */

  #partitionBuckets(list) {
    const map = new Map();
    for (const w of list) {
      const k = w.difficulty || 'none';
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(w);
    }
    for (const [k, arr] of map.entries()) {
      map.set(k, shuffle(arr, this.rng));
    }
    return map;
  }

  #initBuckets(seenIds) {
    const seen = new Set(seenIds);
    this.freshBuckets = this.#partitionBuckets(this.words.filter((w) => !seen.has(w.id)));
    this.oldBuckets = this.#partitionBuckets(this.words.filter((w) => seen.has(w.id)));
  }

  #pickFromLayer(layer, forbidId = null) {
    const available = [];
    for (const [key, arr] of layer.entries()) {
      if (arr.length > 0) available.push([key, arr]);
    }
    if (!available.length) return null;

    // Ağırlıklı zorluk seçimi (Kolay 35, Orta 35, Zor 20, Çok Zor 10)
    let totalWeight = 0;
    for (const [key] of available) {
      totalWeight += DIFFICULTY_WEIGHTS[key] || DIFFICULTY_WEIGHTS.default;
    }
    let roll = this.rng() * totalWeight;
    let chosenArr = available[available.length - 1][1];
    for (const [key, arr] of available) {
      roll -= DIFFICULTY_WEIGHTS[key] || DIFFICULTY_WEIGHTS.default;
      if (roll <= 0) {
        chosenArr = arr;
        break;
      }
    }

    // Yeniden karıştırma sonrası son gösterilen kelime hemen tekrar gelmesin
    if (forbidId && chosenArr[chosenArr.length - 1].id === forbidId) {
      if (chosenArr.length > 1) {
        const lastIdx = chosenArr.length - 1;
        [chosenArr[lastIdx], chosenArr[lastIdx - 1]] = [chosenArr[lastIdx - 1], chosenArr[lastIdx]];
      } else {
        const other = available.find(([, arr]) => arr !== chosenArr);
        if (other) chosenArr = other[1];
      }
    }

    return chosenArr.pop();
  }

  #drawWord() {
    let base = this.#pickFromLayer(this.freshBuckets);
    if (!base) {
      base = this.#pickFromLayer(this.oldBuckets);
    }
    if (!base) {
      // Havuz tamamen bitti: tüm kelimeleri yeniden karıştır
      const lastId = this.currentWord?.id || null;
      this.oldBuckets = this.#partitionBuckets(this.words);
      this.reshuffleCount++;
      base = this.#pickFromLayer(this.oldBuckets, this.words.length > 1 ? lastId : null);
    }
    this.usedIds.add(base.id);
    const isGolden = this.goldenCards && this.rng() < GOLDEN_CARD_CHANCE;
    const word = { ...base, isGolden };
    this.currentWord = word;
    return word;
  }

  /* ——— Oyuncu seçimi ——— */

  #pickPlayer(team) {
    if (team.queue.length === 0) {
      const q = shuffle(team.players, this.rng);
      // Yeni döngünün ilk oyuncusu bir önceki ile aynı olmasın
      if (q.length > 1 && q[0] === team.lastPlayer) {
        const j = 1 + Math.floor(this.rng() * (q.length - 1));
        [q[0], q[j]] = [q[j], q[0]];
      }
      team.queue = q;
    }
    const player = team.queue.shift();
    team.lastPlayer = player;
    team.playerTurns[player] = (team.playerTurns[player] || 0) + 1;
    return player;
  }

  /* ——— Tur yönetimi ——— */

  get activeTeamIndex() {
    return this.turnIndex % 2; // 0: Mavi, 1: Kırmızı → her zaman dönüşümlü
  }

  get activeTeam() {
    return this.teams[this.activeTeamIndex];
  }

  get activePassesLeft() {
    if (this.passMode === 'unlimited') return Infinity;
    if (this.passMode === 'turn') return this.current ? this.current.passesLeft : this.turnPasses;
    return this.activeTeam.passesLeft;
  }

  /** Şu anki turun numarası (1'den başlar). */
  get currentRound() {
    if (this.winMode === 'targetScore') return Math.floor(this.turnIndex / 2) + 1;
    return Math.min(this.rounds, Math.floor(this.turnIndex / 2) + 1);
  }

  /** Tamamlanan tur sayısı (iki takım da anlattığında 1 artar). */
  get completedRounds() {
    return Math.floor(this.turnIndex / 2);
  }

  /** Kalan tur sayısı (hedef puan modunda null döner). */
  get remainingRounds() {
    if (this.winMode === 'targetScore') return null;
    return Math.max(0, this.rounds - this.completedRounds);
  }

  get isOver() {
    return this.phase === PHASE.GAME_OVER;
  }

  #isGameComplete() {
    if (this.winMode === 'rounds') {
      return this.turnIndex >= this.totalTurns;
    }
    if (this.turnIndex === 0 || this.turnIndex % 2 !== 0) return false;
    const [blue, red] = this.teams;
    return Math.max(blue.score, red.score) >= this.targetScore && blue.score !== red.score;
  }

  /** Sıradaki anlatıcıyı seçer ve "hazır" aşamasına geçer. */
  prepareTurn() {
    if (this.#isGameComplete()) {
      this.phase = PHASE.GAME_OVER;
      return null;
    }
    if (this.phase === PHASE.READY && this.current) return this.current;
    if (this.phase === PHASE.PLAYING) throw new Error('Aktif tur bitmeden yeni tur hazırlanamaz.');

    const team = this.activeTeam;
    const player = this.#pickPlayer(team);
    this.current = {
      turnNumber: this.turnIndex + 1,
      round: this.currentRound,
      teamIndex: this.activeTeamIndex,
      teamKey: team.key,
      player,
      correct: 0,
      taboo: 0,
      pass: 0,
      points: 0,
      passesLeft: this.passMode === 'turn' ? this.turnPasses : team.passesLeft,
      words: [],
    };
    this.phase = PHASE.READY;
    return this.current;
  }

  /** Süreyi başlatır; yalnızca "hazır" aşamasında çalışır (biten tur tekrar başlatılamaz). */
  startTurn() {
    if (this.phase !== PHASE.READY || !this.current) return null;
    this.phase = PHASE.PLAYING;
    return this.#drawWord();
  }

  #answer(result) {
    if (this.phase !== PHASE.PLAYING) return null;
    const team = this.activeTeam;
    if (result === 'pass') {
      if (this.passMode === 'turn') {
        if (this.current.passesLeft <= 0) return null;
        this.current.passesLeft--;
      } else if (this.passMode === 'game') {
        if (team.passesLeft <= 0) return null;
        team.passesLeft--;
        this.current.passesLeft = team.passesLeft;
      }
      this.current.pass++;
    } else if (result === 'correct') {
      const pts = this.currentWord?.isGolden ? 2 : 1;
      team.score += pts;
      this.current.correct++;
      this.current.points += pts;
    } else if (result === 'taboo') {
      team.score -= this.tabooPenalty;
      this.current.taboo++;
      this.current.points -= this.tabooPenalty;
    }
    this.current.words.push({
      word: this.currentWord.word,
      result,
      isGolden: Boolean(this.currentWord.isGolden),
    });
    return this.#drawWord();
  }

  correct() { return this.#answer('correct'); }
  taboo() { return this.#answer('taboo'); }
  pass() { return this.#answer('pass'); }

  canPass() {
    if (this.phase !== PHASE.PLAYING) return false;
    if (this.passMode === 'unlimited') return true;
    if (this.passMode === 'turn') return (this.current?.passesLeft || 0) > 0;
    return this.activeTeam.passesLeft > 0;
  }

  /** Süre dolduğunda çağrılır. Birden fazla çağrılsa da yalnızca bir kez işler. */
  endTurn() {
    if (this.phase !== PHASE.PLAYING) return this.phase;
    this.log.push({ ...this.current, teamName: this.activeTeam.name });
    this.turnIndex++;
    this.phase = this.#isGameComplete() ? PHASE.GAME_OVER : PHASE.TURN_OVER;
    this.currentWord = null;
    return this.phase;
  }

  /* ——— Sonuç ——— */

  getResult() {
    const [blue, red] = this.teams;
    let winner = 'draw';
    if (blue.score > red.score) winner = 'blue';
    else if (red.score > blue.score) winner = 'red';
    return {
      blue: { name: blue.name, score: blue.score, players: blue.players.slice() },
      red: { name: red.name, score: red.score, players: red.players.slice() },
      winner,
      winnerName: winner === 'draw' ? null : this.teams[winner === 'blue' ? 0 : 1].name,
      roundsPlayed: this.completedRounds,
      roundsPlanned: this.rounds,
      winMode: this.winMode,
      targetScore: this.targetScore,
    };
  }

  getUsedWordIds() {
    return [...this.usedIds];
  }
}
