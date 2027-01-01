/**
 * TabuTR – Kukla Modu (Yönlendir & Bil) Oyun Motoru.
 * Her turda aktif takımdan birbirinden farklı bir Yönlendirici (narrator) ve
 * bir Kukla (actor) seçilir; Yönlendirici yalnızca fiziksel hareket komutları
 * verir, Kukla hareketleri yaparak ne yaptığını tahmin etmeye çalışır.
 */
import { shuffle, clamp } from './utils.js';
import { PHASE } from './game.js';
import {
  PUPPET_MIN_PLAYERS_PER_TEAM,
  PASS_LIMITS,
  TURN_PASS_LIMITS,
  PASS_MODES,
  TABOO_PENALTIES,
} from './config.js';

export class PuppetGame {
  constructor({ teams, settings = {}, cards = [], seenIds = [], rng = Math.random }) {
    if (
      (teams?.blue?.players?.length || 0) < PUPPET_MIN_PLAYERS_PER_TEAM ||
      (teams?.red?.players?.length || 0) < PUPPET_MIN_PLAYERS_PER_TEAM
    ) {
      throw new Error(`Her iki takımda da en az ${PUPPET_MIN_PLAYERS_PER_TEAM} oyuncu olmalı.`);
    }
    if (!cards?.length) {
      throw new Error('Seçili filtreler için kukla kartı bulunamadı.');
    }

    this.mode = 'puppet';
    this.rng = rng;
    this.settings = { ...settings };
    this.winMode = settings?.winMode === 'targetScore' ? 'targetScore' : 'rounds';
    this.rounds = Math.max(1, Number(settings?.rounds) || 5);
    this.targetScore = Math.max(1, Number(settings?.targetScore) || 30);
    this.totalTurns = this.winMode === 'rounds' ? this.rounds * 2 : Infinity;

    if (PASS_MODES.includes(settings?.passMode)) {
      this.passMode = settings.passMode;
    } else {
      this.passMode = settings?.unlimitedPasses ? 'unlimited' : 'game';
    }
    this.unlimitedPasses = this.passMode === 'unlimited';
    const hasPasses = settings?.passes !== '' && settings?.passes != null && Number.isFinite(Number(settings.passes));
    this.passesPerTeam = clamp(
      hasPasses ? Number(settings.passes) : 5,
      PASS_LIMITS.min,
      PASS_LIMITS.max,
    );
    this.turnPasses = clamp(
      Number(settings?.turnPasses) || 3,
      TURN_PASS_LIMITS.min,
      TURN_PASS_LIMITS.max,
    );
    const hasFp = settings?.foulPenalty !== '' && settings?.foulPenalty != null && Number.isFinite(Number(settings.foulPenalty));
    const fp = hasFp ? Number(settings.foulPenalty) : NaN;
    this.foulPenalty = TABOO_PENALTIES.includes(fp) ? fp : 1;

    this.turnIndex = 0;
    this.phase = null;
    this.startedAt = Date.now();

    this.teams = ['blue', 'red'].map((key) => ({
      key,
      name: teams[key].name,
      players: teams[key].players.slice(),
      score: 0,
      passesLeft: this.unlimitedPasses ? Infinity : this.passesPerTeam,
      narratorQueue: [],
      lastNarrator: null,
      actorQueue: [],
      lastActor: null,
      playerTurns: Object.fromEntries(teams[key].players.map((p) => [p, 0])),
      narratorTurns: Object.fromEntries(teams[key].players.map((p) => [p, 0])),
      actorTurns: Object.fromEntries(teams[key].players.map((p) => [p, 0])),
    }));

    this.cards = cards.slice();
    const seen = new Set(seenIds);
    this.freshCards = shuffle(this.cards.filter((c) => !seen.has(c.id)), this.rng);
    this.oldCards = shuffle(this.cards.filter((c) => seen.has(c.id)), this.rng);

    this.usedIds = new Set();
    this.current = null;
    this.currentCard = null;
    this.log = [];
  }

  #drawCard() {
    let item = this.freshCards.pop();
    if (!item) item = this.oldCards.pop();
    if (!item) {
      const forbidId = this.currentCard?.id || null;
      const rebuilt = shuffle(this.cards, this.rng);
      if (rebuilt.length > 1 && forbidId && rebuilt[rebuilt.length - 1].id === forbidId) {
        const last = rebuilt.length - 1;
        [rebuilt[last], rebuilt[last - 1]] = [rebuilt[last - 1], rebuilt[last]];
      }
      this.oldCards.push(...rebuilt);
      item = this.oldCards.pop();
    }
    if (item?.id) this.usedIds.add(item.id);
    this.currentCard = {
      id: item.id,
      word: item.word,
      category: item.category,
      difficulty: item.difficulty,
      source: item.source || 'default',
    };
    return this.currentCard;
  }

  #pickPair(team) {
    if (team.narratorQueue.length === 0) {
      const q = shuffle(team.players, this.rng);
      if (q.length > 1 && q[0] === team.lastNarrator) {
        const j = 1 + Math.floor(this.rng() * (q.length - 1));
        [q[0], q[j]] = [q[j], q[0]];
      }
      team.narratorQueue = q;
    }

    // Küresel en az kukla sayısına sahip tek oyuncu anlatıcı olursa kukla dağılımı bozulur;
    // kuyrukta bunu önleyen bir aday varsa önce onu seçerek hem anlatıcı döngüsünü
    // hem de kukla dengesini (fark <= 1) aynı anda garanti et.
    const globalMinActor = Math.min(...team.players.map((p) => team.actorTurns[p] || 0));
    const minActorHolders = team.players.filter((p) => (team.actorTurns[p] || 0) === globalMinActor);
    let narratorIdx = 0;
    if (minActorHolders.length === 1 && team.narratorQueue.length > 1 && team.narratorQueue[0] === minActorHolders[0]) {
      const altIdx = team.narratorQueue.findIndex((p) => p !== minActorHolders[0]);
      if (altIdx !== -1) narratorIdx = altIdx;
    }
    const [narrator] = team.narratorQueue.splice(narratorIdx, 1);
    team.lastNarrator = narrator;

    // Kukla (actor) seçimi: anlatıcı dışındaki oyuncular arasında en az kukla olmuş
    // olanı seç (eşitlikte son kukla olmayan tercih edilir). 3v2 gibi dengesiz
    // takımlarda da kimse üst üste tekrar etmez ve sayılar dengeli kalır.
    const candidates = team.players.filter((p) => p !== narrator);
    const minTurns = Math.min(...candidates.map((p) => team.actorTurns[p] || 0));
    const leastUsed = candidates.filter((p) => (team.actorTurns[p] || 0) === minTurns);
    const remainingNarrators = new Set(team.narratorQueue);
    const urgent = leastUsed.filter((p) => remainingNarrators.has(p));
    const preferred = urgent.length ? urgent : leastUsed;
    const nonRepeat = preferred.filter((p) => p !== team.lastActor);
    const pool = nonRepeat.length ? nonRepeat : preferred;
    const actor = pool[Math.floor(this.rng() * pool.length)];

    team.lastActor = actor;
    team.narratorTurns[narrator] = (team.narratorTurns[narrator] || 0) + 1;
    team.actorTurns[actor] = (team.actorTurns[actor] || 0) + 1;
    team.playerTurns[narrator] = (team.playerTurns[narrator] || 0) + 1;
    return { narrator, actor };
  }

  get activeTeamIndex() {
    return this.turnIndex % 2;
  }

  get activeTeam() {
    return this.teams[this.activeTeamIndex];
  }

  get activePassesLeft() {
    if (this.passMode === 'unlimited') return Infinity;
    if (this.passMode === 'turn') return this.current ? this.current.passesLeft : this.turnPasses;
    return this.activeTeam.passesLeft;
  }

  get currentRound() {
    const r = Math.floor(this.turnIndex / 2) + 1;
    return this.winMode === 'targetScore' ? r : Math.min(this.rounds, r);
  }

  get completedRounds() {
    return Math.floor(this.turnIndex / 2);
  }

  get remainingRounds() {
    if (this.winMode === 'targetScore') return null;
    return Math.max(0, this.rounds - this.completedRounds);
  }

  get isOver() {
    return this.phase === PHASE.GAME_OVER;
  }

  #isGameComplete() {
    if (this.winMode === 'rounds') return this.turnIndex >= this.totalTurns;
    if (this.turnIndex === 0 || this.turnIndex % 2 !== 0) return false;
    const [blue, red] = this.teams;
    return Math.max(blue.score, red.score) >= this.targetScore && blue.score !== red.score;
  }

  prepareTurn() {
    if (this.#isGameComplete()) {
      this.phase = PHASE.GAME_OVER;
      return null;
    }
    if (this.phase === PHASE.READY && this.current) return this.current;
    if (this.phase === PHASE.PLAYING) throw new Error('Aktif tur bitmeden yeni tur hazırlanamaz.');

    const team = this.activeTeam;
    const { narrator, actor } = this.#pickPair(team);
    this.current = {
      turnNumber: this.turnIndex + 1,
      round: this.currentRound,
      teamIndex: this.activeTeamIndex,
      teamKey: team.key,
      narrator,
      actor,
      player: `${narrator} → ${actor}`,
      correct: 0,
      taboo: 0,
      pass: 0,
      points: 0,
      passesLeft: this.passMode === 'turn' ? this.turnPasses : team.passesLeft,
      cards: [],
    };
    this.phase = PHASE.READY;
    return this.current;
  }

  startTurn() {
    if (this.phase !== PHASE.READY || !this.current) return null;
    this.phase = PHASE.PLAYING;
    return this.#drawCard();
  }

  correct() {
    if (this.phase !== PHASE.PLAYING || !this.current || !this.currentCard) return null;
    const card = this.currentCard;
    const team = this.activeTeam;
    team.score += 1;
    this.current.correct++;
    this.current.points += 1;
    this.current.cards.push({
      label: card.word,
      result: 'correct',
      points: 1,
    });
    return this.#drawCard();
  }

  foul() {
    if (this.phase !== PHASE.PLAYING || !this.current || !this.currentCard) return null;
    const card = this.currentCard;
    const team = this.activeTeam;
    team.score -= this.foulPenalty;
    this.current.taboo++;
    this.current.points -= this.foulPenalty;
    this.current.cards.push({
      label: card.word,
      result: 'foul',
      points: -this.foulPenalty,
    });
    return this.#drawCard();
  }

  canPass() {
    if (this.phase !== PHASE.PLAYING) return false;
    if (this.passMode === 'unlimited') return true;
    if (this.passMode === 'turn') return (this.current?.passesLeft || 0) > 0;
    return this.activeTeam.passesLeft > 0;
  }

  pass() {
    if (this.phase !== PHASE.PLAYING || !this.current || !this.currentCard) return null;
    const team = this.activeTeam;
    if (this.passMode === 'turn') {
      if (this.current.passesLeft <= 0) return null;
      this.current.passesLeft--;
    } else if (this.passMode === 'game') {
      if (team.passesLeft <= 0) return null;
      team.passesLeft--;
      this.current.passesLeft = team.passesLeft;
    }
    this.current.pass++;
    this.current.cards.push({
      label: this.currentCard.word,
      result: 'pass',
      points: 0,
    });
    return this.#drawCard();
  }

  endTurn() {
    if (this.phase !== PHASE.PLAYING) return this.phase;
    this.log.push({ ...this.current, teamName: this.activeTeam.name });
    this.turnIndex++;
    this.phase = this.#isGameComplete() ? PHASE.GAME_OVER : PHASE.TURN_OVER;
    this.currentCard = null;
    return this.phase;
  }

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
      mode: 'puppet',
      scoreUnit: 'puan',
    };
  }

  getUsedWordIds() {
    return [...this.usedIds];
  }
}
