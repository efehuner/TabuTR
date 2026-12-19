/**
 * TabuTR – Sessiz Sinema (Charades) Oyun Motoru.
 * Klasik Sessiz Sinema, Gizli Görevli Sessiz Sinema ve Sahne & Hikâye Anlatma
 * modlarını tek bir tutarlı motor altında birleştirir.
 */
import { shuffle, clamp } from './utils.js';
import { PHASE } from './game.js';
import {
  CHARADES_MIN_PLAYERS_PER_TEAM,
  CHARADES_PASS_LIMITS,
  CHARADES_BONUS_OPTIONS,
  CHARADES_SCENE_POINT_OPTIONS,
  TURN_PASS_LIMITS,
  PASS_MODES,
  TABOO_PENALTIES,
} from './config.js';

export class CharadesGame {
  constructor({ teams, settings, words = [], tasks = [], scenes = [], seenIds = [], rng = Math.random }) {
    if (
      (teams?.blue?.players?.length || 0) < CHARADES_MIN_PLAYERS_PER_TEAM ||
      (teams?.red?.players?.length || 0) < CHARADES_MIN_PLAYERS_PER_TEAM
    ) {
      throw new Error(`Her iki takımda da en az ${CHARADES_MIN_PLAYERS_PER_TEAM} oyuncu olmalı.`);
    }

    const reqModes = Array.isArray(settings?.modes) && settings.modes.length ? settings.modes : ['classic'];
    this.modes = [...new Set(reqModes)].filter((m) => ['classic', 'secret_task', 'scene'].includes(m));
    if (!this.modes.length) this.modes = ['classic'];

    const needsWord = this.modes.includes('classic') || this.modes.includes('secret_task');
    if (needsWord && !words.length) throw new Error('Seçili filtreler için kelime kartı bulunamadı.');
    if (this.modes.includes('secret_task') && !tasks.length) throw new Error('Gizli görev kartı bulunamadı.');
    if (this.modes.includes('scene') && !scenes.length) throw new Error('Seçili filtreler için sahne kartı bulunamadı.');

    this.mode = 'charades';
    this.rng = rng;
    this.settings = { ...settings };
    this.winMode = settings?.winMode === 'targetScore' ? 'targetScore' : 'rounds';
    this.rounds = Math.max(1, Number(settings?.rounds) || 5);
    this.targetScore = Math.max(1, Number(settings?.targetScore) || 30);
    this.totalTurns = this.rounds * 2;

    if (PASS_MODES.includes(settings?.passMode)) {
      this.passMode = settings.passMode;
    } else {
      this.passMode = settings?.unlimitedPasses ? 'unlimited' : 'game';
    }
    this.unlimitedPasses = this.passMode === 'unlimited';
    this.passesPerTeam = clamp(
      Number.isFinite(Number(settings?.passes)) ? Number(settings.passes) : 3,
      CHARADES_PASS_LIMITS.min,
      CHARADES_PASS_LIMITS.max,
    );
    this.turnPasses = clamp(
      Number(settings?.turnPasses) || 3,
      TURN_PASS_LIMITS.min,
      TURN_PASS_LIMITS.max,
    );
    const fp = Number(settings?.foulPenalty);
    this.foulPenalty = TABOO_PENALTIES.includes(fp) ? fp : 1;

    const bonus = Number(settings?.secretTaskBonus);
    this.secretTaskBonus = CHARADES_BONUS_OPTIONS.includes(bonus) ? bonus : 1;
    const sp = Number(settings?.scenePoints);
    this.scenePoints = CHARADES_SCENE_POINT_OPTIONS.includes(sp) ? sp : 2;

    this.turnIndex = 0;
    this.phase = null;
    this.startedAt = Date.now();

    this.teams = ['blue', 'red'].map((key) => ({
      key,
      name: teams[key].name,
      players: teams[key].players.slice(),
      score: 0,
      passesLeft: this.unlimitedPasses ? Infinity : this.passesPerTeam,
      queue: [],
      lastPlayer: null,
      playerTurns: Object.fromEntries(teams[key].players.map((p) => [p, 0])),
    }));

    this.words = words.slice();
    this.tasks = tasks.slice();
    this.scenes = scenes.slice();

    const seen = new Set(seenIds);
    this.freshWords = shuffle(this.words.filter((w) => !seen.has(w.id)), this.rng);
    this.oldWords = shuffle(this.words.filter((w) => seen.has(w.id)), this.rng);
    this.freshTasks = shuffle(this.tasks.filter((t) => !seen.has(t.id)), this.rng);
    this.oldTasks = shuffle(this.tasks.filter((t) => seen.has(t.id)), this.rng);
    this.freshScenes = shuffle(this.scenes.filter((s) => !seen.has(s.id)), this.rng);
    this.oldScenes = shuffle(this.scenes.filter((s) => seen.has(s.id)), this.rng);

    this.usedIds = new Set();
    this.current = null;
    this.currentCard = null;
    this.log = [];
  }

  #drawFromPool(fresh, old, all, forbidId = null) {
    let item = fresh.pop();
    if (!item) item = old.pop();
    if (!item) {
      const rebuilt = shuffle(all, this.rng);
      if (rebuilt.length > 1 && forbidId && rebuilt[rebuilt.length - 1].id === forbidId) {
        const last = rebuilt.length - 1;
        [rebuilt[last], rebuilt[last - 1]] = [rebuilt[last - 1], rebuilt[last]];
      }
      old.push(...rebuilt);
      item = old.pop();
    }
    if (item?.id) this.usedIds.add(item.id);
    return item;
  }

  #pickCardType() {
    const enabled = this.modes.filter((m) => {
      if (m === 'classic') return this.words.length > 0;
      if (m === 'secret_task') return this.words.length > 0 && this.tasks.length > 0;
      if (m === 'scene') return this.scenes.length > 0;
      return false;
    });
    return enabled[Math.floor(this.rng() * enabled.length)];
  }

  #drawCard() {
    const type = this.#pickCardType();
    if (type === 'scene') {
      const s = this.#drawFromPool(
        this.freshScenes,
        this.oldScenes,
        this.scenes,
        this.currentCard?.id || null,
      );
      this.currentCard = {
        type: 'scene',
        id: s.id,
        scene: s.scene,
        answer: s.answer,
        category: s.category,
        difficulty: s.difficulty,
        points: Number(s.points) > 0 ? Number(s.points) : this.scenePoints,
        source: s.source || 'default',
      };
      return this.currentCard;
    }

    const w = this.#drawFromPool(
      this.freshWords,
      this.oldWords,
      this.words,
      this.currentCard?.wordId || null,
    );
    if (type === 'secret_task') {
      const t = this.#drawFromPool(
        this.freshTasks,
        this.oldTasks,
        this.tasks,
        this.currentCard?.taskId || null,
      );
      this.currentCard = {
        type: 'secret_task',
        id: `${w.id}__${t.id}`,
        wordId: w.id,
        taskId: t.id,
        word: w.word,
        task: t.text,
        category: w.category,
        difficulty: w.difficulty,
        bonusPoints: this.secretTaskBonus,
        source: w.source || 'default',
      };
      return this.currentCard;
    }

    this.currentCard = {
      type: 'classic',
      id: w.id,
      wordId: w.id,
      word: w.word,
      category: w.category,
      difficulty: w.difficulty,
      source: w.source || 'default',
    };
    return this.currentCard;
  }

  #pickPlayer(team) {
    if (team.queue.length === 0) {
      const q = shuffle(team.players, this.rng);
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

  get activeTeamIndex() {
    return this.turnIndex % 2;
  }

  get activeTeam() {
    return this.teams[this.activeTeamIndex];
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
      bonus: 0,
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

  correct({ taskCompleted = false } = {}) {
    if (this.phase !== PHASE.PLAYING || !this.current || !this.currentCard) return null;
    const card = this.currentCard;
    const team = this.activeTeam;
    let pts = 1;
    let bonusAwarded = 0;

    if (card.type === 'scene') {
      pts = card.points || this.scenePoints;
    } else if (card.type === 'secret_task' && taskCompleted) {
      bonusAwarded = card.bonusPoints || this.secretTaskBonus;
      pts = 1 + bonusAwarded;
      this.current.bonus += bonusAwarded;
    }

    team.score += pts;
    this.current.correct++;
    this.current.points += pts;
    this.current.cards.push({
      label: card.type === 'scene' ? card.answer : card.word,
      type: card.type,
      result: 'correct',
      points: pts,
      bonus: bonusAwarded,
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
      label: this.currentCard.type === 'scene' ? this.currentCard.answer : this.currentCard.word,
      type: this.currentCard.type,
      result: 'pass',
      points: 0,
      bonus: 0,
    });
    return this.#drawCard();
  }

  foul() {
    if (this.phase !== PHASE.PLAYING || !this.current || !this.currentCard) return null;
    const team = this.activeTeam;
    team.score -= this.foulPenalty;
    this.current.taboo++;
    this.current.points -= this.foulPenalty;
    this.current.cards.push({
      label: this.currentCard.type === 'scene' ? this.currentCard.answer : this.currentCard.word,
      type: this.currentCard.type,
      result: 'foul',
      points: -this.foulPenalty,
      bonus: 0,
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
      mode: 'charades',
      scoreUnit: 'puan',
    };
  }

  getUsedWordIds() {
    return [...this.usedIds];
  }
}
