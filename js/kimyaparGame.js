/**
 * TabuTR – "Kim Yapar?" (Most Likely To) Oyun Motoru.
 * Sosyal parti modu: her turda tek bir soru, sırayla gizli oylama,
 * toplu sonuç açıklama ve oyun sonu ödülleri.
 */
import { uid, deepClone } from './utils.js';
import {
  KIMYAPAR_MIN_PLAYERS,
  KIMYAPAR_ROUND_OPTIONS,
} from './config.js';

export const KIMYAPAR_PHASE = Object.freeze({
  QUESTION: 'question',
  VOTING: 'voting',
  REVEAL_READY: 'reveal_ready',
  ROUND_RESULT: 'round_result',
  FINISHED: 'finished',
});

const VALID_PHASES = new Set(Object.values(KIMYAPAR_PHASE));

function safeRand(rng) {
  const fn = typeof rng === 'function' ? rng : Math.random;
  const val = Number(fn());
  if (!Number.isFinite(val)) return 0;
  return Math.min(0.999999999999, Math.max(0, val));
}

function normalizePlayers(players) {
  if (!Array.isArray(players)) return [];
  const usedIds = new Set();
  const list = [];
  for (const item of players) {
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
    list.push({ id, name, order: list.length });
  }
  return list;
}

function normalizeQuestion(raw, fallbackIndex = 0) {
  if (typeof raw === 'string') {
    const text = raw.trim().replace(/\s+/g, ' ');
    if (!text) return null;
    return {
      id: `ky-q-${fallbackIndex + 1}`,
      text,
      category: 'custom',
      isCustom: true,
    };
  }
  if (!raw || typeof raw !== 'object') return null;
  const text = String(raw.text ?? '').trim().replace(/\s+/g, ' ');
  if (!text) return null;
  const id = String(raw.id ?? '').trim() || `ky-q-${fallbackIndex + 1}`;
  const category = String(raw.category ?? '').trim() || 'custom';
  const isCustom = Boolean(raw.isCustom || category === 'custom');
  return { id, text, category, isCustom };
}

function normalizeQuestions(questions) {
  if (!Array.isArray(questions)) return [];
  const seenIds = new Set();
  const result = [];
  for (let i = 0; i < questions.length; i++) {
    const q = normalizeQuestion(questions[i], i);
    if (!q || seenIds.has(q.id)) continue;
    seenIds.add(q.id);
    result.push(q);
  }
  return result;
}

/**
 * Kurulum parametrelerini doğrular ve Türkçe hata mesajı döndürür.
 */
export function validateKimyaparSetup({
  players,
  questions,
  totalRounds = 10,
} = {}) {
  const cleanPlayers = normalizePlayers(players);
  if (cleanPlayers.length < KIMYAPAR_MIN_PLAYERS) {
    return {
      ok: false,
      error: `Oyunu başlatmak için en az ${KIMYAPAR_MIN_PLAYERS} oyuncu gereklidir.`,
    };
  }

  const cleanQuestions = normalizeQuestions(questions);
  if (cleanQuestions.length < 1) {
    return {
      ok: false,
      error: 'Oyunu başlatmak için en az 1 soru bulunmalıdır.',
    };
  }

  const tr = Number(totalRounds);
  if (!Number.isFinite(tr) || !KIMYAPAR_ROUND_OPTIONS.includes(tr)) {
    return {
      ok: false,
      error: 'Geçersiz tur sayısı seçimi.',
    };
  }

  return { ok: true, error: null };
}

/**
 * Oyun sonu istatistiklerinden eğlenceli ödülleri hesaplar.
 * hideVoters === true iken kimsenin kendi kendine oy verip vermediği asla açıklanmaz.
 */
export function computeKimyaparAwards({
  players,
  rounds,
  hideVoters = false,
  allowSelfVote = true,
} = {}) {
  const cleanPlayers = normalizePlayers(players);
  const safeRounds = Array.isArray(rounds) ? rounds : [];
  if (!cleanPlayers.length || !safeRounds.length) return [];

  const stats = {};
  for (const p of cleanPlayers) {
    stats[p.id] = {
      id: p.id,
      name: p.name,
      totalVotesReceived: 0,
      timesSelected: 0,
      selfVotes: 0,
    };
  }

  let unanimousRound = null;

  for (const r of safeRounds) {
    if (!r || typeof r !== 'object') continue;
    const tally = Array.isArray(r.tally) ? r.tally : [];
    const topIds = Array.isArray(r.topIds) ? r.topIds : [];

    for (const entry of tally) {
      if (!entry || !stats[entry.id]) continue;
      stats[entry.id].totalVotesReceived += Number(entry.votes) || 0;
      if (!hideVoters && allowSelfVote && Array.isArray(entry.voters)) {
        if (entry.voters.some((v) => v && v.id === entry.id)) {
          stats[entry.id].selfVotes += 1;
        }
      }
    }

    for (const tid of topIds) {
      if (stats[tid]) stats[tid].timesSelected += 1;
    }

    if (!unanimousRound && r.isUnanimous === true && topIds.length === 1 && stats[topIds[0]]) {
      unanimousRound = {
        questionText: r.question?.text || '',
        winnerId: topIds[0],
        winnerName: stats[topIds[0]].name,
        votes: Number(r.maxVotes) || cleanPlayers.length,
      };
    }
  }

  const statList = cleanPlayers.map((p) => stats[p.id]);
  const awards = [];

  // 1. Gecenin Hedefi: en çok tur kazanan (eşitlikte en çok toplam oy alan)
  const maxSelected = Math.max(...statList.map((s) => s.timesSelected));
  const selectedLeaders = statList.filter((s) => s.timesSelected === maxSelected);
  const maxVotesAmongLeaders = Math.max(...selectedLeaders.map((s) => s.totalVotesReceived));
  const targetWinners = selectedLeaders
    .filter((s) => s.totalVotesReceived === maxVotesAmongLeaders)
    .map((s) => ({ id: s.id, name: s.name }));
  awards.push({
    id: 'target',
    icon: '👑',
    title: 'Gecenin Hedefi',
    subtitle: 'En çok turda seçilen oyuncu',
    winners: targetWinners,
    detail: `${maxSelected} turda seçildi (${maxVotesAmongLeaders} toplam oy)`,
  });

  // 2. Sütten Çıkmış Ak Kaşık: toplamda en az oy alan
  const minVotes = Math.min(...statList.map((s) => s.totalVotesReceived));
  const angelWinners = statList
    .filter((s) => s.totalVotesReceived === minVotes)
    .map((s) => ({ id: s.id, name: s.name }));
  awards.push({
    id: 'angel',
    icon: '😇',
    title: 'Sütten Çıkmış Ak Kaşık',
    subtitle: 'Toplamda en az oy alan oyuncu',
    winners: angelWinners,
    detail: `Sadece ${minVotes} oy aldı`,
  });

  // 3. Oybirliği Anı: yalnızca en az 1 oybirliği turu varsa
  if (unanimousRound) {
    awards.push({
      id: 'unanimous',
      icon: '🎯',
      title: 'Oybirliği Anı',
      subtitle: 'Herkesin aynı kişiyi gösterdiği soru',
      winners: [{ id: unanimousRound.winnerId, name: unanimousRound.winnerName }],
      detail: `${unanimousRound.winnerName} — "${unanimousRound.questionText}"`,
    });
  }

  // 4. Kendi Kendini Ele Veren: yalnızca kendine oy açık ve oylar gizli değilse
  if (allowSelfVote && !hideVoters) {
    const maxSelf = Math.max(...statList.map((s) => s.selfVotes));
    if (maxSelf >= 1) {
      const selfWinners = statList
        .filter((s) => s.selfVotes === maxSelf)
        .map((s) => ({ id: s.id, name: s.name }));
      awards.push({
        id: 'self_confessor',
        icon: '🪞',
        title: 'Kendi Kendini Ele Veren',
        subtitle: 'En çok kendisine oy veren oyuncu',
        winners: selfWinners,
        detail: `${maxSelf} kez kendisine oy verdi`,
      });
    }
  }

  return awards;
}

export class KimyaparGame {
  constructor({
    players,
    questions,
    seenQuestionIds = [],
    totalRounds = 10,
    hideVoters = false,
    allowSelfVote = true,
    rng = Math.random,
    sessionId,
    _restore = null,
  } = {}) {
    this.rng = typeof rng === 'function' ? rng : Math.random;

    if (_restore) {
      this.#hydrate(_restore);
      return;
    }

    const validation = validateKimyaparSetup({ players, questions, totalRounds });
    if (!validation.ok) {
      throw new Error(validation.error);
    }

    this.sessionId = sessionId ? String(sessionId) : uid('ky');
    this.createdAt = Date.now();
    this.players = normalizePlayers(players);
    this.questions = normalizeQuestions(questions);
    this.totalRounds = Number(totalRounds);
    this.hideVoters = Boolean(hideVoters);
    this.allowSelfVote = Boolean(allowSelfVote);

    this.seenQuestionIds = new Set(
      Array.isArray(seenQuestionIds)
        ? seenQuestionIds.map((id) => String(id ?? '').trim()).filter(Boolean)
        : [],
    );
    this.usedQuestionIds = [];
    this.usedQuestionSet = new Set();

    this.roundNumber = 1;
    this.completedRounds = 0;
    this.rounds = [];

    this.voting = {
      voterIndex: 0,
      currentVotes: {},
    };
    this.voteUI = {
      isBallotOpen: false,
    };

    this.currentQuestion = null;
    this.currentRoundResult = null;
    this.phase = KIMYAPAR_PHASE.QUESTION;

    const firstQuestion = this.#pickNextQuestion(null);
    this.#setCurrentQuestion(firstQuestion);
  }

  #hydrate(snapshot) {
    this.sessionId = snapshot.sessionId;
    this.createdAt = snapshot.createdAt;
    this.phase = snapshot.phase;
    this.players = snapshot.players;
    this.questions = snapshot.questions;
    this.totalRounds = snapshot.totalRounds;
    this.hideVoters = Boolean(snapshot.hideVoters);
    this.allowSelfVote = Boolean(snapshot.allowSelfVote);
    this.seenQuestionIds = new Set(snapshot.seenQuestionIds);
    this.usedQuestionIds = snapshot.usedQuestionIds.slice();
    this.usedQuestionSet = new Set(snapshot.usedQuestionIds);
    this.roundNumber = snapshot.roundNumber;
    this.completedRounds = snapshot.completedRounds;
    this.rounds = snapshot.rounds;
    this.currentQuestion = snapshot.currentQuestion;
    this.currentRoundResult = snapshot.currentRoundResult;
    this.voting = snapshot.voting;
    this.voteUI = {
      isBallotOpen: false,
    };
  }

  #isUnlimited() {
    return this.totalRounds === 0;
  }

  #getPlayerById(id) {
    return this.players.find((p) => p.id === id) || null;
  }

  #getPlayerPublic(id) {
    const p = this.#getPlayerById(id);
    return p ? { id: p.id, name: p.name } : null;
  }

  #cloneQuestion(q) {
    return q ? { id: q.id, text: q.text, category: q.category, isCustom: q.isCustom } : null;
  }

  #markUsed(questionId) {
    if (!questionId) return;
    if (!this.usedQuestionSet.has(questionId)) {
      this.usedQuestionSet.add(questionId);
      this.usedQuestionIds.push(questionId);
    }
    this.seenQuestionIds.add(questionId);
  }

  #setCurrentQuestion(question) {
    this.currentQuestion = question ? this.#cloneQuestion(question) : null;
    if (question?.id) {
      this.#markUsed(question.id);
    }
  }

  #pickNextQuestion(avoidId = null) {
    if (!this.questions.length) {
      throw new Error('Soru havuzu boş.');
    }

    // 1. Öncelik: bu oturumda ve geçmişte hiç görülmemiş sorular
    const neverSeen = this.questions.filter(
      (q) => !this.usedQuestionSet.has(q.id) && !this.seenQuestionIds.has(q.id),
    );
    if (neverSeen.length > 0) {
      return neverSeen[Math.floor(safeRand(this.rng) * neverSeen.length)];
    }

    // 2. Öncelik: yalnızca bu oturumda henüz sorulmamış/atlanmamış sorular
    const unusedThisSession = this.questions.filter((q) => !this.usedQuestionSet.has(q.id));
    if (unusedThisSession.length > 0) {
      return unusedThisSession[Math.floor(safeRand(this.rng) * unusedThisSession.length)];
    }

    // 3. Öncelik: havuz tükendi — temiz döngü (havuz > 1 ise bir önceki sorudan kaçın)
    const cyclePool = (avoidId && this.questions.length > 1)
      ? this.questions.filter((q) => q.id !== avoidId)
      : this.questions;
    return cyclePool[Math.floor(safeRand(this.rng) * cyclePool.length)];
  }

  #sanitizeRoundResult(round) {
    if (!round) return null;
    return {
      roundNumber: round.roundNumber,
      question: this.#cloneQuestion(round.question),
      tally: (Array.isArray(round.tally) ? round.tally : []).map((entry) => ({
        id: entry.id,
        name: entry.name,
        votes: Number(entry.votes) || 0,
        voters: this.hideVoters
          ? null
          : (Array.isArray(entry.voters) ? entry.voters.map((v) => ({ id: v.id, name: v.name })) : []),
      })),
      topIds: Array.isArray(round.topIds) ? round.topIds.slice() : [],
      topPlayers: Array.isArray(round.topPlayers)
        ? round.topPlayers.map((p) => ({ id: p.id, name: p.name }))
        : [],
      maxVotes: Number(round.maxVotes) || 0,
      isTie: Boolean(round.isTie),
      isUnanimous: Boolean(round.isUnanimous),
      totalVotes: Number(round.totalVotes) || 0,
    };
  }

  /** Bu oturumda gösterilen veya atlanan soru kimliklerini döndürür. */
  getUsedQuestionIds() {
    return this.usedQuestionIds.slice();
  }

  /**
   * Arayüz için güvenli genel durum özeti.
   * VOTING/REVEAL_READY sırasında ham oylar ASLA dışarı sızdırılmaz.
   * hideVoters === true iken oy veren kimlikleri ASLA dışarı sızdırılmaz.
   */
  getPublicState() {
    const isVoting = this.phase === KIMYAPAR_PHASE.VOTING;
    const currentVoter = isVoting
      ? this.#getPlayerPublic(this.players[this.voting.voterIndex]?.id)
      : null;
    const isFinished = this.phase === KIMYAPAR_PHASE.FINISHED;
    const showRoundResult = this.phase === KIMYAPAR_PHASE.ROUND_RESULT;

    return {
      sessionId: this.sessionId,
      createdAt: this.createdAt,
      phase: this.phase,
      players: this.players.map((p) => ({ id: p.id, name: p.name })),
      totalRounds: this.totalRounds,
      isUnlimited: this.#isUnlimited(),
      hideVoters: this.hideVoters,
      allowSelfVote: this.allowSelfVote,
      roundNumber: this.roundNumber,
      completedRounds: this.completedRounds,
      currentQuestion: this.#cloneQuestion(this.currentQuestion),
      canSwapQuestion: this.phase === KIMYAPAR_PHASE.QUESTION && this.questions.length > 1,
      voting: {
        voterIndex: this.voting.voterIndex,
        totalVoters: this.players.length,
        currentVoter,
        isBallotOpen: isVoting ? this.voteUI.isBallotOpen : false,
      },
      currentRoundResult: showRoundResult ? this.#sanitizeRoundResult(this.currentRoundResult) : null,
      summary: isFinished ? this.getSummary() : null,
    };
  }

  /**
   * QUESTION aşamasında tamamlanan tur sayısını artırmadan yeni bir soru çeker.
   */
  swapQuestion() {
    if (this.phase !== KIMYAPAR_PHASE.QUESTION) {
      throw new Error('Soru yalnızca soru ekranında değiştirilebilir.');
    }
    const prevId = this.currentQuestion?.id || null;
    const next = this.#pickNextQuestion(prevId);
    this.#setCurrentQuestion(next);
    return this.#cloneQuestion(this.currentQuestion);
  }

  /**
   * Oyun sırasında yazılan özel soruyu canlı havuza ekler; istenirse hemen aktif soru yapar.
   */
  injectQuestion(question, { useNow = true } = {}) {
    const normalized = normalizeQuestion(question, this.questions.length);
    if (!normalized) {
      throw new Error('Geçersiz soru metni.');
    }
    const existing = this.questions.find((q) => q.id === normalized.id);
    const stored = existing || normalized;
    if (!existing) {
      this.questions.push(stored);
    }
    if (useNow && this.phase === KIMYAPAR_PHASE.QUESTION) {
      this.#setCurrentQuestion(stored);
    }
    return this.#cloneQuestion(stored);
  }

  /** QUESTION -> VOTING geçişi; oy sayacını ve seçmen sırasını sıfırlar. */
  startVoting() {
    if (this.phase !== KIMYAPAR_PHASE.QUESTION) {
      throw new Error('Oylama yalnızca soru gösteriminden sonra başlatılabilir.');
    }
    this.voting = {
      voterIndex: 0,
      currentVotes: {},
    };
    this.voteUI.isBallotOpen = false;
    this.currentRoundResult = null;
    this.phase = KIMYAPAR_PHASE.VOTING;
    return this.getPublicState();
  }

  /** Sıradaki seçmen için gizli oy pusulasını açar. */
  openBallot() {
    if (this.phase !== KIMYAPAR_PHASE.VOTING) {
      throw new Error('Oylama aşaması aktif değil.');
    }
    const voter = this.players[this.voting.voterIndex];
    if (!voter) {
      throw new Error('Sıradaki seçmen bulunamadı.');
    }
    this.voteUI.isBallotOpen = true;
    const candidates = this.players
      .filter((p) => (this.allowSelfVote ? true : p.id !== voter.id))
      .map((p) => ({ id: p.id, name: p.name }));

    return {
      voter: { id: voter.id, name: voter.name },
      candidates,
      question: this.#cloneQuestion(this.currentQuestion),
      roundNumber: this.roundNumber,
      totalRounds: this.totalRounds,
      voterIndex: this.voting.voterIndex,
      totalVoters: this.players.length,
    };
  }

  /**
   * Tekil gizli oyu kaydeder. Son seçmenden sonra sonuçlar otomatik açılmaz; REVEAL_READY aşamasına geçer.
   */
  castVote(voterId, targetId) {
    if (this.phase !== KIMYAPAR_PHASE.VOTING) {
      throw new Error('Oylama aşaması aktif değil.');
    }
    const currentVoter = this.players[this.voting.voterIndex];
    if (!currentVoter || voterId !== currentVoter.id) {
      throw new Error('Şu anda oy kullanma sırası bu oyuncuda değil.');
    }
    if (Object.prototype.hasOwnProperty.call(this.voting.currentVotes, voterId)) {
      throw new Error('Bu oyuncu bu turda zaten oy kullandı.');
    }
    const targetPlayer = this.#getPlayerById(targetId);
    if (!targetPlayer) {
      throw new Error('Seçilen oyuncu bulunamadı.');
    }
    if (!this.allowSelfVote && voterId === targetId) {
      throw new Error('Bu oyunda kendine oy verme kapalı.');
    }

    this.voting.currentVotes[voterId] = targetId;
    this.voteUI.isBallotOpen = false;
    this.voting.voterIndex += 1;

    if (this.voting.voterIndex >= this.players.length) {
      this.phase = KIMYAPAR_PHASE.REVEAL_READY;
    }

    return this.getPublicState();
  }

  /**
   * Tüm oylar toplandıktan sonra sonuçları hesaplar, geçmişe kaydeder ve ROUND_RESULT aşamasına geçer.
   */
  revealRoundResult() {
    if (this.phase !== KIMYAPAR_PHASE.REVEAL_READY) {
      throw new Error('Sonuçlar yalnızca tüm oylar tamamlandığında açıklanabilir.');
    }

    const voterBuckets = {};
    const counts = {};
    for (const p of this.players) {
      counts[p.id] = 0;
      voterBuckets[p.id] = [];
    }

    let totalVotes = 0;
    for (const voter of this.players) {
      const targetId = this.voting.currentVotes[voter.id];
      if (!targetId || !Object.prototype.hasOwnProperty.call(counts, targetId)) continue;
      counts[targetId] += 1;
      voterBuckets[targetId].push({ id: voter.id, name: voter.name });
      totalVotes += 1;
    }

    const tally = this.players
      .map((p) => ({
        id: p.id,
        name: p.name,
        votes: counts[p.id],
        voters: this.hideVoters ? null : voterBuckets[p.id],
        _order: p.order,
      }))
      .sort((a, b) => (b.votes - a.votes) || (a._order - b._order))
      .map(({ id, name, votes, voters }) => ({ id, name, votes, voters }));

    const maxVotes = tally.length ? tally[0].votes : 0;
    const topIds = maxVotes > 0
      ? tally.filter((entry) => entry.votes === maxVotes).map((entry) => entry.id)
      : [];
    const topPlayers = topIds.map((id) => this.#getPlayerPublic(id)).filter(Boolean);
    const isTie = topIds.length > 1;
    const isUnanimous = topIds.length === 1 && maxVotes === this.players.length;

    const roundRecord = {
      roundNumber: this.roundNumber,
      question: this.#cloneQuestion(this.currentQuestion),
      tally,
      topIds,
      topPlayers,
      maxVotes,
      isTie,
      isUnanimous,
      totalVotes,
    };

    this.rounds.push(roundRecord);
    this.completedRounds += 1;
    this.currentRoundResult = roundRecord;
    this.voting.currentVotes = {};
    this.voteUI.isBallotOpen = false;
    this.phase = KIMYAPAR_PHASE.ROUND_RESULT;

    return this.#sanitizeRoundResult(roundRecord);
  }

  /**
   * ROUND_RESULT sonrasında sonraki tura geçer veya tur limiti dolduysa oyunu bitirir.
   */
  nextRound() {
    if (this.phase !== KIMYAPAR_PHASE.ROUND_RESULT) {
      throw new Error('Sonraki tura yalnızca tur sonucu ekranından geçilebilir.');
    }

    if (!this.#isUnlimited() && this.completedRounds >= this.totalRounds) {
      this.phase = KIMYAPAR_PHASE.FINISHED;
      return this.getPublicState();
    }

    const prevId = this.currentQuestion?.id || null;
    const nextQ = this.#pickNextQuestion(prevId);
    this.roundNumber += 1;
    this.currentRoundResult = null;
    this.voting = {
      voterIndex: 0,
      currentVotes: {},
    };
    this.voteUI.isBallotOpen = false;
    this.#setCurrentQuestion(nextQ);
    this.phase = KIMYAPAR_PHASE.QUESTION;

    return this.getPublicState();
  }

  /**
   * En az 1 tur tamamlanmışsa oyunu QUESTION veya ROUND_RESULT aşamasında erken sonlandırır.
   */
  finishEarly() {
    if (this.phase !== KIMYAPAR_PHASE.QUESTION && this.phase !== KIMYAPAR_PHASE.ROUND_RESULT) {
      throw new Error('Oyun şu anda sonlandırılamaz.');
    }
    if (this.completedRounds < 1) {
      throw new Error('Oyunu bitirmek için en az 1 tur tamamlanmalıdır.');
    }
    this.voteUI.isBallotOpen = false;
    this.phase = KIMYAPAR_PHASE.FINISHED;
    return this.getSummary();
  }

  /**
   * Oyun sonu (veya mevcut ilerleme) özet raporunu döndürür.
   * hideVoters === true iken selfVotes her oyuncu için null olur ve rounds[].tally[].voters null olur.
   */
  getSummary() {
    const stats = {};
    for (const p of this.players) {
      stats[p.id] = {
        id: p.id,
        name: p.name,
        totalVotesReceived: 0,
        timesSelected: 0,
        selfVotes: this.hideVoters ? null : 0,
      };
    }

    let totalVotes = 0;
    const sanitizedRounds = this.rounds.map((r) => {
      totalVotes += Number(r.totalVotes) || 0;
      for (const entry of r.tally) {
        if (!stats[entry.id]) continue;
        stats[entry.id].totalVotesReceived += Number(entry.votes) || 0;
        if (!this.hideVoters && Array.isArray(entry.voters)) {
          if (entry.voters.some((v) => v.id === entry.id)) {
            stats[entry.id].selfVotes += 1;
          }
        }
      }
      for (const tid of r.topIds) {
        if (stats[tid]) stats[tid].timesSelected += 1;
      }
      return this.#sanitizeRoundResult(r);
    });

    const awards = computeKimyaparAwards({
      players: this.players,
      rounds: sanitizedRounds,
      hideVoters: this.hideVoters,
      allowSelfVote: this.allowSelfVote,
    });

    return {
      sessionId: this.sessionId,
      completedRounds: this.completedRounds,
      totalVotes,
      hideVoters: this.hideVoters,
      allowSelfVote: this.allowSelfVote,
      players: this.players.map((p) => stats[p.id]),
      rounds: sanitizedRounds,
      awards,
    };
  }

  /**
   * Sayfa yenilemesine dayanıklı tam durum serileştirmesi.
   * Açık oy pusulası ASLA açık olarak kaydedilmez.
   */
  toJSON() {
    return {
      version: 1,
      sessionId: this.sessionId,
      createdAt: this.createdAt,
      phase: this.phase,
      players: this.players.map((p) => ({ id: p.id, name: p.name, order: p.order })),
      questions: this.questions.map((q) => this.#cloneQuestion(q)),
      seenQuestionIds: [...this.seenQuestionIds],
      usedQuestionIds: this.usedQuestionIds.slice(),
      totalRounds: this.totalRounds,
      hideVoters: this.hideVoters,
      allowSelfVote: this.allowSelfVote,
      roundNumber: this.roundNumber,
      completedRounds: this.completedRounds,
      currentQuestion: this.#cloneQuestion(this.currentQuestion),
      currentRoundResult: this.currentRoundResult ? deepClone(this.currentRoundResult) : null,
      rounds: deepClone(this.rounds),
      voting: {
        voterIndex: this.voting.voterIndex,
        currentVotes: { ...this.voting.currentVotes },
      },
      voteUI: {
        isBallotOpen: false,
      },
    };
  }

  /**
   * Kaydedilmiş durumdan güvenli biçimde KimyaparGame örneği oluşturur.
   * Geri yüklemede `voteUI.isBallotOpen` daima false zorlanır.
   */
  static fromJSON(snapshot, { rng = Math.random } = {}) {
    if (!snapshot || typeof snapshot !== 'object') {
      throw new Error('Geçersiz oyun kaydı.');
    }
    if (!VALID_PHASES.has(snapshot.phase)) {
      throw new Error('Geçersiz oyun aşaması.');
    }
    const players = normalizePlayers(snapshot.players);
    if (players.length < KIMYAPAR_MIN_PLAYERS) {
      throw new Error('Kayıtlı oyuncu listesi geçersiz.');
    }
    const questions = normalizeQuestions(snapshot.questions);
    if (questions.length < 1) {
      throw new Error('Kayıtlı soru havuzu geçersiz.');
    }
    const totalRounds = Number(snapshot.totalRounds);
    if (!Number.isFinite(totalRounds) || !KIMYAPAR_ROUND_OPTIONS.includes(totalRounds)) {
      throw new Error('Kayıtlı tur sayısı geçersiz.');
    }

    const playerIdSet = new Set(players.map((p) => p.id));
    const currentVotes = {};
    if (snapshot.voting?.currentVotes && typeof snapshot.voting.currentVotes === 'object') {
      for (const [k, v] of Object.entries(snapshot.voting.currentVotes)) {
        if (playerIdSet.has(k) && playerIdSet.has(v)) {
          if (snapshot.allowSelfVote === false && k === v) continue;
          currentVotes[k] = v;
        }
      }
    }

    const voterIndex = Math.min(
      players.length,
      Math.max(0, Number(snapshot.voting?.voterIndex) || 0),
    );
    const hideVoters = Boolean(snapshot.hideVoters);
    const allowSelfVote = snapshot.allowSelfVote !== undefined ? Boolean(snapshot.allowSelfVote) : true;
    const roundNumber = Math.max(1, Number(snapshot.roundNumber) || 1);
    const completedRounds = Math.max(0, Number(snapshot.completedRounds) || 0);

    const rounds = Array.isArray(snapshot.rounds) ? deepClone(snapshot.rounds) : [];
    const currentQuestion = normalizeQuestion(snapshot.currentQuestion, 0) || questions[0];
    const currentRoundResult = snapshot.currentRoundResult ? deepClone(snapshot.currentRoundResult) : null;
    const seenQuestionIds = Array.isArray(snapshot.seenQuestionIds)
      ? snapshot.seenQuestionIds.map((id) => String(id ?? '').trim()).filter(Boolean)
      : [];
    const usedQuestionIds = Array.isArray(snapshot.usedQuestionIds)
      ? snapshot.usedQuestionIds.map((id) => String(id ?? '').trim()).filter(Boolean)
      : [];

    return new KimyaparGame({
      rng,
      _restore: {
        sessionId: String(snapshot.sessionId || uid('ky')),
        createdAt: Number(snapshot.createdAt) || Date.now(),
        phase: snapshot.phase,
        players,
        questions,
        seenQuestionIds,
        usedQuestionIds,
        totalRounds,
        hideVoters,
        allowSelfVote,
        roundNumber,
        completedRounds,
        rounds,
        currentQuestion,
        currentRoundResult,
        voting: {
          voterIndex,
          currentVotes,
        },
        voteUI: {
          isBallotOpen: false,
        },
      },
    });
  }
}
