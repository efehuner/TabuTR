/**
 * TabuTR – Oyun motoru.
 * DOM'dan ve depolamadan bağımsızdır; bu sayede kolayca test edilebilir.
 *
 * Akış:  prepareTurn() → 'ready'  → startTurn() → 'playing'
 *        → (correct / taboo / pass)* → endTurn() → 'turnOver' | 'gameOver'
 */
import { shuffle } from './utils.js';
import { MIN_PLAYERS_PER_TEAM } from './config.js';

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
   * @param {{rounds:number, passes:number, turnTime:number}} opts.settings
   * @param {{id:string, word:string, taboo:string[], source:'default'|'custom'}[]} opts.words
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
    this.rounds = settings.rounds;
    this.totalTurns = settings.rounds * 2;
    this.turnIndex = 0; // tamamlanan anlatma sırası sayısı
    this.phase = null;
    this.startedAt = Date.now();

    this.teams = ['blue', 'red'].map((key) => ({
      key,
      name: teams[key].name,
      players: teams[key].players.slice(),
      score: 0,
      passesLeft: settings.passes,
      queue: [],
      lastPlayer: null,
      playerTurns: Object.fromEntries(teams[key].players.map((p) => [p, 0])),
    }));

    this.words = words.slice();
    this.reshuffleCount = 0;
    this.usedIds = new Set();
    this.deck = this.#buildInitialDeck(seenIds);
    this.deckPos = 0;

    this.current = null;
    this.currentWord = null;
    this.log = [];
  }

  /* ——— Kelime destesi ——— */

  #buildInitialDeck(seenIds) {
    const seen = new Set(seenIds);
    const fresh = shuffle(this.words.filter((w) => !seen.has(w.id)), this.rng);
    const old = shuffle(this.words.filter((w) => seen.has(w.id)), this.rng);
    return fresh.concat(old); // daha önce görülmeyen kelimelere öncelik
  }

  #drawWord() {
    if (this.deckPos >= this.deck.length) {
      // Havuz bitti: yeniden karıştır, son gösterilen kelime ilk sıraya gelmesin
      const last = this.currentWord;
      let deck = shuffle(this.words, this.rng);
      if (last && deck.length > 1 && deck[0].id === last.id) {
        [deck[0], deck[1]] = [deck[1], deck[0]];
      }
      this.deck = deck;
      this.deckPos = 0;
      this.reshuffleCount++;
    }
    const word = this.deck[this.deckPos++];
    this.usedIds.add(word.id);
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

  /** Şu anki turun numarası (1'den başlar). */
  get currentRound() {
    return Math.min(this.rounds, Math.floor(this.turnIndex / 2) + 1);
  }

  /** Tamamlanan tur sayısı (iki takım da anlattığında 1 artar). */
  get completedRounds() {
    return Math.floor(this.turnIndex / 2);
  }

  /** Kalan tur sayısı (içinde bulunulan tur dahil). */
  get remainingRounds() {
    return Math.max(0, this.rounds - this.completedRounds);
  }

  get isOver() {
    return this.phase === PHASE.GAME_OVER;
  }

  /** Sıradaki anlatıcıyı seçer ve "hazır" aşamasına geçer. */
  prepareTurn() {
    if (this.turnIndex >= this.totalTurns) {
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
      if (team.passesLeft <= 0) return null;
      team.passesLeft--;
      this.current.pass++;
    } else if (result === 'correct') {
      team.score++;
      this.current.correct++;
    } else if (result === 'taboo') {
      team.score--;
      this.current.taboo++;
    }
    this.current.words.push({ word: this.currentWord.word, result });
    return this.#drawWord();
  }

  correct() { return this.#answer('correct'); }
  taboo() { return this.#answer('taboo'); }
  pass() { return this.#answer('pass'); }

  canPass() {
    return this.phase === PHASE.PLAYING && this.activeTeam.passesLeft > 0;
  }

  /** Süre dolduğunda çağrılır. Birden fazla çağrılsa da yalnızca bir kez işler. */
  endTurn() {
    if (this.phase !== PHASE.PLAYING) return this.phase;
    this.log.push({ ...this.current, teamName: this.activeTeam.name });
    this.turnIndex++;
    this.phase = this.turnIndex >= this.totalTurns ? PHASE.GAME_OVER : PHASE.TURN_OVER;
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
    };
  }

  getUsedWordIds() {
    return [...this.usedIds];
  }
}
