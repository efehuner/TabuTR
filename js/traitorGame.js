/**
 * TabuTR – Aramızdaki Hain Oyun Motoru.
 * Sosyal çıkarım modu: her turda gizli kelime dağıtımı, sırayla kelime söyleme,
 * iki turlu gizli oylama ve kesin beraberlik/eleme çözümlemesi.
 */
import { shuffle, uid, deepClone } from './utils.js';
import {
  TRAITOR_MIN_PLAYERS,
  TRAITOR_MAX_TRAITORS,
  TRAITOR_ROUND_OPTIONS,
} from './config.js';

export const TRAITOR_PHASE = Object.freeze({
  REVEAL: 'reveal',
  SPEAKING: 'speaking',
  VOTING_1: 'voting_1',
  TIE_NOTICE: 'tie_notice',
  VOTING_2: 'voting_2',
  FINISHED: 'finished',
});

export const TRAITOR_ROLE = Object.freeze({
  INNOCENT: 'innocent',
  TRAITOR: 'traitor',
});

export const TRAITOR_OUTCOME = Object.freeze({
  INNOCENTS_WIN: 'innocents_win',
  TRAITORS_WIN: 'traitors_win',
  DRAW: 'draw',
});

const VALID_PHASES = new Set(Object.values(TRAITOR_PHASE));
const VALID_ROLES = new Set(Object.values(TRAITOR_ROLE));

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
      id = uid('tp');
    }
    usedIds.add(id);
    list.push({ id, name, order: list.length });
  }
  return list;
}

function normalizePairs(pairs) {
  if (!Array.isArray(pairs)) return [];
  const result = [];
  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    if (!p || typeof p !== 'object') continue;
    const normalWord = String(p.normal ?? p.normalWord ?? '').trim();
    const traitorWord = String(p.traitor ?? p.traitorWord ?? '').trim();
    if (!normalWord || !traitorWord || normalWord === traitorWord) continue;
    result.push({
      pairId: String(p.id || p.pairId || `pair-${i + 1}`),
      groupId: p.groupId ? String(p.groupId).trim() : null,
      groupName: p.groupName ? String(p.groupName).trim() : null,
      setId: String(p.setId || 'default'),
      setName: String(p.setName || 'Genel'),
      normalWord,
      traitorWord,
    });
  }
  return result;
}

function normalizeGroups(groups) {
  if (!Array.isArray(groups)) return [];
  const result = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (!g || typeof g !== 'object') continue;
    const rawWords = Array.isArray(g.words) ? g.words : [];
    const seenNorm = new Set();
    const words = [];
    for (const raw of rawWords) {
      const w = String(raw ?? '').trim();
      if (!w) continue;
      const key = w.toLocaleLowerCase('tr-TR');
      if (seenNorm.has(key)) continue;
      seenNorm.add(key);
      words.push(w);
    }
    if (words.length < 2) continue;
    const id = String(g.id || '').trim() || `grp-${i + 1}`;
    const name = String(g.name || g.groupName || '').trim() || `Grup ${i + 1}`;
    result.push({
      id,
      name,
      words,
      setId: String(g.setId || 'default'),
      setName: String(g.setName || 'Genel'),
      fixedDirection: Boolean(g.fixedDirection),
    });
  }
  return result;
}

function canonicalUnorderedPairKey(groupId, a, b) {
  const sorted = [a, b].sort((x, y) => x.localeCompare(y, 'tr-TR'));
  return `${groupId}::${sorted.join('|')}`;
}

function canonicalOrderedPairKey(groupId, normal, traitor) {
  return `${groupId}::${normal}->${traitor}`;
}

function listGroupUnorderedPairs(group) {
  const list = [];
  for (let i = 0; i < group.words.length; i++) {
    for (let j = i + 1; j < group.words.length; j++) {
      const w1 = group.words[i];
      const w2 = group.words[j];
      list.push({
        w1,
        w2,
        pairId: canonicalUnorderedPairKey(group.id, w1, w2),
      });
    }
  }
  return list;
}

function listGroupOrderedPairs(group) {
  const list = [];
  for (let i = 0; i < group.words.length; i++) {
    for (let j = 0; j < group.words.length; j++) {
      if (i === j) continue;
      if (group.fixedDirection && i > j) continue;
      const normalWord = group.words[i];
      const traitorWord = group.words[j];
      list.push({
        normalWord,
        traitorWord,
        pairId: canonicalUnorderedPairKey(group.id, normalWord, traitorWord),
        orderedPairId: canonicalOrderedPairKey(group.id, normalWord, traitorWord),
      });
    }
  }
  return list;
}

function pickWordDataFromGroups(normalizedGroups, seenPairIds, seenGroupIds, rng) {
  const seenPairSet = new Set(Array.isArray(seenPairIds) ? seenPairIds.map(String) : []);
  const seenGroupList = Array.isArray(seenGroupIds)
    ? seenGroupIds.map((id) => String(id ?? '').trim()).filter(Boolean)
    : [];
  const seenGroupSet = new Set(seenGroupList);
  const lastSeenGroupId = seenGroupList.length > 0 ? seenGroupList[seenGroupList.length - 1] : null;

  const entries = normalizedGroups.map((group) => {
    const allUnordered = listGroupUnorderedPairs(group);
    const unseenUnordered = allUnordered.filter((p) => !seenPairSet.has(p.pairId));
    return { group, allUnordered, unseenUnordered };
  });

  const buildWordData = (group, normalWord, traitorWord) => ({
    pairId: canonicalUnorderedPairKey(group.id, normalWord, traitorWord),
    orderedPairId: canonicalOrderedPairKey(group.id, normalWord, traitorWord),
    groupId: group.id,
    groupName: group.name,
    setId: group.setId,
    setName: group.setName,
    normalWord,
    traitorWord,
  });

  const pickPairWithDirection = (group, candidate) => {
    const flip = !group.fixedDirection && safeRand(rng) >= 0.5;
    const normalWord = flip ? candidate.w2 : candidate.w1;
    const traitorWord = flip ? candidate.w1 : candidate.w2;
    return buildWordData(group, normalWord, traitorWord);
  };

  // Katman 1: Görülmemiş grup + görülmemiş sırasız çift
  const tier1 = entries.filter((e) => !seenGroupSet.has(e.group.id) && e.unseenUnordered.length > 0);
  if (tier1.length > 0) {
    const chosenEntry = tier1[Math.floor(safeRand(rng) * tier1.length)];
    const chosenPair = chosenEntry.unseenUnordered[Math.floor(safeRand(rng) * chosenEntry.unseenUnordered.length)];
    return pickPairWithDirection(chosenEntry.group, chosenPair);
  }

  // Katman 2: Tüm gruplar oynandı — herhangi bir gruptan görülmemiş sırasız çift (en son gruba tekrar düşmekten kaçınır)
  const tier2All = entries.filter((e) => e.unseenUnordered.length > 0);
  if (tier2All.length > 0) {
    const nonRecent = lastSeenGroupId
      ? tier2All.filter((e) => e.group.id !== lastSeenGroupId)
      : tier2All;
    const tier2 = nonRecent.length > 0 ? nonRecent : tier2All;
    const chosenEntry = tier2[Math.floor(safeRand(rng) * tier2.length)];
    const chosenPair = chosenEntry.unseenUnordered[Math.floor(safeRand(rng) * chosenEntry.unseenUnordered.length)];
    return pickPairWithDirection(chosenEntry.group, chosenPair);
  }

  // Katman 3: Tüm sırasız çiftler tükendi — görülmemiş sıralı yön veya tam döngü yedeği
  const tier3Groups = entries
    .map((e) => ({
      group: e.group,
      unseenOrdered: listGroupOrderedPairs(e.group).filter((p) => !seenPairSet.has(p.orderedPairId)),
    }))
    .filter((e) => e.unseenOrdered.length > 0);

  if (tier3Groups.length > 0) {
    const nonRecent = lastSeenGroupId
      ? tier3Groups.filter((e) => e.group.id !== lastSeenGroupId)
      : tier3Groups;
    const pool = nonRecent.length > 0 ? nonRecent : tier3Groups;
    const chosenEntry = pool[Math.floor(safeRand(rng) * pool.length)];
    const chosenOrdered = chosenEntry.unseenOrdered[Math.floor(safeRand(rng) * chosenEntry.unseenOrdered.length)];
    return buildWordData(chosenEntry.group, chosenOrdered.normalWord, chosenOrdered.traitorWord);
  }

  const nonRecentFallback = lastSeenGroupId
    ? normalizedGroups.filter((g) => g.id !== lastSeenGroupId)
    : normalizedGroups;
  const fallbackGroups = nonRecentFallback.length > 0 ? nonRecentFallback : normalizedGroups;
  const chosenGroup = fallbackGroups[Math.floor(safeRand(rng) * fallbackGroups.length)];
  const allOrdered = listGroupOrderedPairs(chosenGroup);
  const chosenOrdered = allOrdered[Math.floor(safeRand(rng) * allOrdered.length)];
  return buildWordData(chosenGroup, chosenOrdered.normalWord, chosenOrdered.traitorWord);
}

/**
 * Verilen hain sayısı için gereken minimum oyuncu sayısı.
 * 1 hain -> 3, 2 hain -> 5, 3 hain -> 7 (masumlar her zaman kesin çoğunlukta).
 */
export function minPlayersForTraitors(count) {
  const c = Math.max(1, Math.floor(Number(count) || 1));
  return Math.max(TRAITOR_MIN_PLAYERS, c * 2 + 1);
}

/**
 * Verilen oyuncu sayısı için seçilebilecek maksimum hain sayısı.
 * <3 -> 0, 3-4 -> 1, 5-6 -> 2, 7+ -> 3.
 */
export function maxTraitorsForPlayers(playerCount) {
  const n = Math.floor(Number(playerCount) || 0);
  if (n < TRAITOR_MIN_PLAYERS) return 0;
  return Math.min(TRAITOR_MAX_TRAITORS, Math.floor((n - 1) / 2));
}

/**
 * Oyun kurulum parametrelerini doğrular ve Türkçe hata mesajı döndürür.
 */
export function validateTraitorSetup({
  players,
  traitorMode = 'random',
  traitorCount = 1,
  roundMode = 'random',
  wordRounds = 2,
  pairs,
  groups,
} = {}) {
  const cleanPlayers = normalizePlayers(players);
  const playerCount = cleanPlayers.length;
  const maxTraitors = maxTraitorsForPlayers(playerCount);

  if (playerCount < TRAITOR_MIN_PLAYERS) {
    return {
      ok: false,
      error: `Oyunu başlatmak için en az ${TRAITOR_MIN_PLAYERS} oyuncu gereklidir.`,
      maxTraitors: 0,
    };
  }

  if (traitorMode !== 'random' && traitorMode !== 'manual') {
    return {
      ok: false,
      error: 'Geçersiz hain sayısı seçimi.',
      maxTraitors,
    };
  }

  if (traitorMode === 'manual') {
    const tc = Number(traitorCount);
    if (!Number.isInteger(tc) || tc < 1 || tc > TRAITOR_MAX_TRAITORS) {
      return {
        ok: false,
        error: `Hain sayısı 1 ile ${TRAITOR_MAX_TRAITORS} arasında olmalıdır.`,
        maxTraitors,
      };
    }
    if (tc > maxTraitors) {
      const needed = minPlayersForTraitors(tc);
      return {
        ok: false,
        error: `${tc} hain için en az ${needed} oyuncu gereklidir.`,
        maxTraitors,
      };
    }
  }

  if (roundMode !== 'random' && roundMode !== 'manual') {
    return {
      ok: false,
      error: 'Geçersiz kelime turu seçimi.',
      maxTraitors,
    };
  }

  if (roundMode === 'manual') {
    const wr = Number(wordRounds);
    if (!TRAITOR_ROUND_OPTIONS.includes(wr)) {
      return {
        ok: false,
        error: 'Kelime tur sayısı 1, 2 veya 3 olmalıdır.',
        maxTraitors,
      };
    }
  }

  const validGroups = normalizeGroups(groups);
  const validPairs = normalizePairs(pairs);
  if (validGroups.length < 1 && validPairs.length < 1) {
    return {
      ok: false,
      error: 'Oyunu başlatmak için en az 1 kelime grubu veya kelime çifti seçilmelidir.',
      maxTraitors,
    };
  }

  return {
    ok: true,
    error: null,
    maxTraitors,
  };
}

/**
 * Oyuncu sayısına ve moda göre hain sayısını belirler.
 */
export function pickTraitorCount({
  playerCount,
  traitorMode = 'random',
  traitorCount = 1,
  rng = Math.random,
} = {}) {
  const maxTraitors = maxTraitorsForPlayers(playerCount);
  if (maxTraitors < 1) {
    throw new Error(`Oyunu başlatmak için en az ${TRAITOR_MIN_PLAYERS} oyuncu gereklidir.`);
  }
  if (traitorMode === 'manual') {
    const tc = Number(traitorCount);
    if (!Number.isInteger(tc) || tc < 1 || tc > TRAITOR_MAX_TRAITORS) {
      throw new Error(`Hain sayısı 1 ile ${TRAITOR_MAX_TRAITORS} arasında olmalıdır.`);
    }
    if (tc > maxTraitors) {
      throw new Error(`${tc} hain için en az ${minPlayersForTraitors(tc)} oyuncu gereklidir.`);
    }
    return tc;
  }
  return 1 + Math.floor(safeRand(rng) * maxTraitors);
}

/**
 * Kelime söyleme tur sayısını (1, 2 veya 3) belirler.
 */
export function pickWordRounds({
  roundMode = 'random',
  wordRounds = 2,
  rng = Math.random,
} = {}) {
  if (roundMode === 'manual') {
    const wr = Number(wordRounds);
    if (!TRAITOR_ROUND_OPTIONS.includes(wr)) {
      throw new Error('Kelime tur sayısı 1, 2 veya 3 olmalıdır.');
    }
    return wr;
  }
  return TRAITOR_ROUND_OPTIONS[Math.floor(safeRand(rng) * TRAITOR_ROUND_OPTIONS.length)];
}

export class TraitorGame {
  constructor({
    players,
    groups = [],
    pairs = [],
    seenPairIds = [],
    seenGroupIds = [],
    traitorMode = 'random',
    traitorCount = 1,
    roundMode = 'random',
    wordRounds = 2,
    secretMode = false,
    rng = Math.random,
    sessionId,
    _restore = null,
  } = {}) {
    this.rng = typeof rng === 'function' ? rng : Math.random;

    if (_restore) {
      this.#hydrate(_restore);
      return;
    }

    const validation = validateTraitorSetup({
      players,
      traitorMode,
      traitorCount,
      roundMode,
      wordRounds,
      pairs,
      groups,
    });
    if (!validation.ok) {
      throw new Error(validation.error);
    }

    this.sessionId = sessionId ? String(sessionId) : uid('tr');
    this.createdAt = Date.now();
    this.players = normalizePlayers(players);

    this.traitorMode = traitorMode === 'manual' ? 'manual' : 'random';
    this.configuredTraitorCount = this.traitorMode === 'manual' ? Number(traitorCount) : null;
    this.traitorCount = pickTraitorCount({
      playerCount: this.players.length,
      traitorMode: this.traitorMode,
      traitorCount,
      rng: this.rng,
    });

    this.roundMode = roundMode === 'manual' ? 'manual' : 'random';
    this.configuredWordRounds = this.roundMode === 'manual' ? Number(wordRounds) : null;
    this.secretMode = Boolean(secretMode);
    const totalRounds = pickWordRounds({
      roundMode: this.roundMode,
      wordRounds,
      rng: this.rng,
    });

    // Roller oyuncular dizisinden tamamen ayrı tutulur.
    const shuffledIds = shuffle(this.players.map((p) => p.id), this.rng);
    const traitorIdSet = new Set(shuffledIds.slice(0, this.traitorCount));
    this.roles = {};
    for (const p of this.players) {
      this.roles[p.id] = traitorIdSet.has(p.id) ? TRAITOR_ROLE.TRAITOR : TRAITOR_ROLE.INNOCENT;
    }

    // Kelime seçimi: grup tabanlı dinamik seçim (öncelikli) veya geriye dönük çift seçimi.
    const normalizedGroups = normalizeGroups(groups);
    if (normalizedGroups.length > 0) {
      this.wordData = pickWordDataFromGroups(normalizedGroups, seenPairIds, seenGroupIds, this.rng);
    } else {
      const normalizedPairs = normalizePairs(pairs);
      const seenSet = new Set(Array.isArray(seenPairIds) ? seenPairIds.map(String) : []);
      const unseenPairs = normalizedPairs.filter((p) => !seenSet.has(p.pairId));
      const pool = unseenPairs.length > 0 ? unseenPairs : normalizedPairs;
      const pickedPair = pool[Math.floor(safeRand(this.rng) * pool.length)];
      this.wordData = {
        pairId: pickedPair.pairId,
        orderedPairId: pickedPair.pairId,
        groupId: pickedPair.groupId || null,
        groupName: pickedPair.groupName || null,
        setId: pickedPair.setId,
        setName: pickedPair.setName,
        normalWord: pickedPair.normalWord,
        traitorWord: pickedPair.traitorWord,
      };
    }

    this.speaking = {
      currentRound: 1,
      totalRounds,
      currentSpeakerIndex: 0,
      totalSpeeches: this.players.length * totalRounds,
      completedSpeeches: 0,
    };

    this.reveal = {
      currentPlayerIndex: 0,
      isRevealed: false,
    };

    this.voting = {
      round: 1,
      candidates: [],
      voterIndex: 0,
      round1Votes: {},
      round1Tally: null,
      round1TopIds: [],
      round2Votes: {},
      round2Tally: null,
      round2TopIds: [],
    };

    this.voteUI = {
      isBallotOpen: false,
    };

    this.phase = TRAITOR_PHASE.REVEAL;
    this.result = null;
  }

  #hydrate(snapshot) {
    this.sessionId = snapshot.sessionId;
    this.createdAt = snapshot.createdAt;
    this.phase = snapshot.phase;
    this.players = snapshot.players;
    this.roles = snapshot.roles;
    this.wordData = snapshot.wordData;
    this.traitorMode = snapshot.traitorMode;
    this.configuredTraitorCount = snapshot.configuredTraitorCount;
    this.traitorCount = snapshot.traitorCount;
    this.roundMode = snapshot.roundMode;
    this.configuredWordRounds = snapshot.configuredWordRounds;
    this.secretMode = Boolean(snapshot.secretMode);
    this.speaking = snapshot.speaking;
    this.reveal = {
      currentPlayerIndex: snapshot.reveal.currentPlayerIndex,
      isRevealed: false,
    };
    this.voting = snapshot.voting;
    this.voteUI = {
      isBallotOpen: false,
    };
    this.result = snapshot.result;
  }

  #getPlayerById(id) {
    return this.players.find((p) => p.id === id) || null;
  }

  #getPlayerPublic(id) {
    const p = this.#getPlayerById(id);
    return p ? { id: p.id, name: p.name, order: p.order } : null;
  }

  #formatTallyList(tallyMap, candidateIds) {
    if (!tallyMap || typeof tallyMap !== 'object') return [];
    const ids = Array.isArray(candidateIds) && candidateIds.length
      ? candidateIds
      : Object.keys(tallyMap);
    return ids
      .map((id) => {
        const p = this.#getPlayerById(id);
        if (!p) return null;
        return {
          id: p.id,
          name: p.name,
          votes: Number(tallyMap[id]) || 0,
          _order: p.order,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.votes - a.votes) || (a._order - b._order))
      .map(({ id, name, votes }) => ({ id, name, votes }));
  }

  #computeTally(votesMap, candidateIds) {
    const tally = {};
    for (const id of candidateIds) {
      tally[id] = 0;
    }
    for (const targetId of Object.values(votesMap)) {
      if (Object.prototype.hasOwnProperty.call(tally, targetId)) {
        tally[targetId] += 1;
      }
    }
    const maxVotes = candidateIds.length
      ? Math.max(...candidateIds.map((id) => tally[id]))
      : 0;
    const topIds = candidateIds.filter((id) => tally[id] === maxVotes);
    return { tally, maxVotes, topIds };
  }

  #joinNames(ids) {
    return ids
      .map((id) => this.#getPlayerById(id)?.name)
      .filter(Boolean)
      .join(', ');
  }

  #finalizeGame({ outcome, eliminatedIds, hadRound2, resolvedByRound2Tie }) {
    const eliminatedSet = new Set(eliminatedIds);
    const eliminated = eliminatedIds
      .map((id) => {
        const p = this.#getPlayerById(id);
        if (!p) return null;
        return { id: p.id, name: p.name, role: this.roles[p.id] };
      })
      .filter(Boolean);

    const traitors = this.players
      .filter((p) => this.roles[p.id] === TRAITOR_ROLE.TRAITOR)
      .map((p) => ({ id: p.id, name: p.name }));

    const r2CandidateSet = hadRound2 ? new Set(this.voting.candidates) : null;
    const playersReport = this.players.map((p) => ({
      id: p.id,
      name: p.name,
      role: this.roles[p.id],
      round1VotesReceived: this.voting.round1Tally ? (this.voting.round1Tally[p.id] ?? 0) : 0,
      round2VotesReceived: (hadRound2 && r2CandidateSet.has(p.id))
        ? (this.voting.round2Tally ? (this.voting.round2Tally[p.id] ?? 0) : 0)
        : null,
      isEliminated: eliminatedSet.has(p.id),
    }));

    const round1TallyList = this.#formatTallyList(
      this.voting.round1Tally,
      this.players.map((p) => p.id),
    );
    const round1 = {
      tally: round1TallyList,
      topIds: this.voting.round1TopIds.slice(),
      hadTie: this.voting.round1TopIds.length > 1,
    };

    const round2 = hadRound2
      ? {
        candidates: this.voting.candidates
          .map((id) => this.#getPlayerById(id))
          .filter(Boolean)
          .map((p) => ({ id: p.id, name: p.name })),
        tally: this.#formatTallyList(this.voting.round2Tally, this.voting.candidates),
        topIds: this.voting.round2TopIds.slice(),
        hadTie: this.voting.round2TopIds.length > 1,
      }
      : null;

    let title = '';
    let reason = '';
    if (outcome === TRAITOR_OUTCOME.INNOCENTS_WIN) {
      title = 'Masumlar Kazandı!';
      if (resolvedByRound2Tie) {
        reason = `2. oylamada en yüksek oyu paylaşan oyuncuların (${this.#joinNames(eliminatedIds)}) tamamı hain olduğu için tümü elendi ve masumlar kazandı.`;
      } else {
        const roundLabel = hadRound2 ? '2. oylamada' : '1. oylamada';
        reason = `${roundLabel} en çok oyu alan ${this.#joinNames(eliminatedIds)} hain olduğu için elendi ve masumlar kazandı.`;
      }
    } else if (outcome === TRAITOR_OUTCOME.TRAITORS_WIN) {
      title = 'Hainler Kazandı!';
      if (resolvedByRound2Tie) {
        reason = `2. oylamada en yüksek oyu paylaşan oyuncuların (${this.#joinNames(eliminatedIds)}) tamamı masum olduğu için tümü elendi ve hainler kazandı.`;
      } else {
        const roundLabel = hadRound2 ? '2. oylamada' : '1. oylamada';
        reason = `${roundLabel} en çok oyu alan ${this.#joinNames(eliminatedIds)} masum olduğu için elendi ve hainler kazandı.`;
      }
    } else {
      title = 'Oyun Berabere!';
      reason = `2. oylamada en yüksek oyu paylaşan oyuncular (${this.#joinNames(this.voting.round2TopIds)}) arasında hem hain hem masum bulunduğu için kimse elenmedi ve oyun berabere bitti.`;
    }

    this.result = {
      sessionId: this.sessionId,
      secretMode: this.secretMode,
      outcome,
      title,
      reason,
      wordInfo: {
        pairId: this.wordData.pairId,
        orderedPairId: this.wordData.orderedPairId || this.wordData.pairId,
        groupId: this.wordData.groupId || null,
        groupName: this.wordData.groupName || null,
        setId: this.wordData.setId,
        setName: this.wordData.setName,
        normalWord: this.wordData.normalWord,
        traitorWord: this.wordData.traitorWord,
      },
      eliminated,
      traitors,
      players: playersReport,
      round1,
      round2,
    };

    this.phase = TRAITOR_PHASE.FINISHED;
  }

  /** Bu oyunda seçilen kelime çiftinin kimliğini (görüldü kaydı için) döndürür. */
  getUsedPairId() {
    return this.wordData.pairId;
  }

  /** Bu oyunda seçilen kelime grubunun kimliğini (görüldü kaydı için) döndürür. */
  getUsedGroupId() {
    return this.wordData.groupId || null;
  }

  /**
   * Arayüz için güvenli genel durum özeti.
   * Oyun bitmeden rolleri, gizli kelimeleri veya bireysel oyları ASLA sızdırmaz.
   */
  getPublicState() {
    const isFinished = this.phase === TRAITOR_PHASE.FINISHED;
    const playersCopy = this.players.map((p) => ({ id: p.id, name: p.name, order: p.order }));
    const currentRevealPlayer = this.phase === TRAITOR_PHASE.REVEAL
      ? (playersCopy[this.reveal.currentPlayerIndex] || null)
      : null;
    const currentSpeaker = this.phase === TRAITOR_PHASE.SPEAKING
      ? (playersCopy[this.speaking.currentSpeakerIndex] || null)
      : null;
    const currentVoter = (this.phase === TRAITOR_PHASE.VOTING_1 || this.phase === TRAITOR_PHASE.VOTING_2)
      ? (playersCopy[this.voting.voterIndex] || null)
      : null;
    const knownTraitorCount = this.traitorMode === 'manual' ? this.traitorCount : null;
    const actualTraitorCount = (this.traitorMode === 'manual' || isFinished) ? this.traitorCount : null;

    return {
      sessionId: this.sessionId,
      phase: this.phase,
      players: playersCopy,
      traitorMode: this.traitorMode,
      configuredTraitorCount: this.configuredTraitorCount,
      knownTraitorCount,
      actualTraitorCount,
      roundMode: this.roundMode,
      secretMode: this.secretMode,
      totalRounds: this.speaking.totalRounds,
      totalSpeeches: this.speaking.totalSpeeches,
      reveal: {
        currentPlayerIndex: this.reveal.currentPlayerIndex,
        totalPlayers: this.players.length,
        isRevealed: this.reveal.isRevealed,
        currentPlayer: currentRevealPlayer,
        isLastPlayer: this.reveal.currentPlayerIndex >= this.players.length - 1,
      },
      speaking: {
        currentRound: this.speaking.currentRound,
        totalRounds: this.speaking.totalRounds,
        remainingRounds: Math.max(0, this.speaking.totalRounds - this.speaking.currentRound),
        currentSpeakerIndex: this.speaking.currentSpeakerIndex,
        currentSpeaker,
        totalSpeeches: this.speaking.totalSpeeches,
        completedSpeeches: this.speaking.completedSpeeches,
        isLastSpeech: this.speaking.completedSpeeches >= this.speaking.totalSpeeches - 1,
      },
      voting: {
        round: this.voting.round,
        candidates: this.voting.candidates.map((id) => this.#getPlayerPublic(id)).filter(Boolean),
        candidateIds: this.voting.candidates.slice(),
        voterIndex: this.voting.voterIndex,
        totalVoters: this.players.length,
        currentVoter,
        isBallotOpen: this.voteUI.isBallotOpen,
        round1Tally: this.voting.round1Tally
          ? this.#formatTallyList(this.voting.round1Tally, this.players.map((p) => p.id))
          : null,
        round1TopIds: this.voting.round1TopIds.slice(),
        round1TopPlayers: this.voting.round1TopIds.map((id) => this.#getPlayerPublic(id)).filter(Boolean),
        round2Tally: this.voting.round2Tally
          ? this.#formatTallyList(this.voting.round2Tally, this.voting.candidates)
          : null,
        round2TopIds: this.voting.round2TopIds.slice(),
        round2TopPlayers: this.voting.round2TopIds.map((id) => this.#getPlayerPublic(id)).filter(Boolean),
      },
      result: isFinished ? this.getResult() : null,
    };
  }

  /**
   * Yalnızca sıradaki oyuncunun kendi rolünü, kendi kelimesini ve
   * (sadece hainse) diğer hainleri döndürür.
   */
  openReveal() {
    if (this.phase !== TRAITOR_PHASE.REVEAL) {
      throw new Error('Gizli kelime dağıtımı şu anda aktif değil.');
    }
    const player = this.players[this.reveal.currentPlayerIndex];
    if (!player) {
      throw new Error('Sıradaki oyuncu bulunamadı.');
    }
    this.reveal.isRevealed = true;
    const actualRole = this.roles[player.id];
    const word = actualRole === TRAITOR_ROLE.TRAITOR
      ? this.wordData.traitorWord
      : this.wordData.normalWord;
    const isLastPlayer = this.reveal.currentPlayerIndex >= this.players.length - 1;

    if (this.secretMode) {
      return {
        player: { id: player.id, name: player.name, order: player.order },
        role: null,
        word,
        fellowTraitors: [],
        isLastPlayer,
        secretMode: true,
      };
    }

    const fellowTraitors = actualRole === TRAITOR_ROLE.TRAITOR
      ? this.players
        .filter((p) => p.id !== player.id && this.roles[p.id] === TRAITOR_ROLE.TRAITOR)
        .map((p) => ({ id: p.id, name: p.name }))
      : [];

    return {
      player: { id: player.id, name: player.name, order: player.order },
      role: actualRole,
      word,
      fellowTraitors,
      isLastPlayer,
      secretMode: false,
    };
  }

  /**
   * Mevcut oyuncunun gizli ekranını kapatır ve sıradaki oyuncuya geçer.
   * Son oyuncudan sonra konuşma aşamasına geçiş yapar.
   */
  confirmRevealAndNext() {
    if (this.phase !== TRAITOR_PHASE.REVEAL) {
      throw new Error('Gizli kelime dağıtımı şu anda aktif değil.');
    }
    this.reveal.isRevealed = false;
    this.reveal.currentPlayerIndex += 1;

    if (this.reveal.currentPlayerIndex >= this.players.length) {
      this.phase = TRAITOR_PHASE.SPEAKING;
      this.speaking.currentRound = 1;
      this.speaking.currentSpeakerIndex = 0;
      this.speaking.completedSpeeches = 0;
    }

    return this.getPublicState();
  }

  /**
   * Kelime söyleme aşamasının genel (gizli bilgiden arındırılmış) durumunu döndürür.
   */
  getSpeakingState() {
    const currentSpeaker = this.phase === TRAITOR_PHASE.SPEAKING
      ? this.#getPlayerPublic(this.players[this.speaking.currentSpeakerIndex]?.id)
      : null;

    return {
      currentRound: this.speaking.currentRound,
      totalRounds: this.speaking.totalRounds,
      remainingRounds: Math.max(0, this.speaking.totalRounds - this.speaking.currentRound),
      currentSpeaker,
      currentSpeakerIndex: this.speaking.currentSpeakerIndex,
      totalSpeeches: this.speaking.totalSpeeches,
      completedSpeeches: this.speaking.completedSpeeches,
      speakerOrder: this.players.map((p, idx) => ({
        id: p.id,
        name: p.name,
        order: p.order,
        status: this.phase !== TRAITOR_PHASE.SPEAKING
          ? 'done'
          : idx < this.speaking.currentSpeakerIndex
            ? 'done'
            : idx === this.speaking.currentSpeakerIndex
              ? 'active'
              : 'waiting',
      })),
    };
  }

  /**
   * Konuşma sırasını bir sonraki oyuncuya ilerletir.
   * Tüm turlar bittiğinde 1. oylama aşamasına geçer.
   */
  advanceSpeaker() {
    if (this.phase !== TRAITOR_PHASE.SPEAKING) {
      throw new Error('Kelime söyleme aşaması aktif değil.');
    }
    this.speaking.completedSpeeches += 1;
    this.speaking.currentSpeakerIndex += 1;

    if (this.speaking.currentSpeakerIndex >= this.players.length) {
      if (this.speaking.currentRound < this.speaking.totalRounds) {
        this.speaking.currentRound += 1;
        this.speaking.currentSpeakerIndex = 0;
      } else {
        this.phase = TRAITOR_PHASE.VOTING_1;
        this.voting = {
          round: 1,
          candidates: this.players.map((p) => p.id),
          voterIndex: 0,
          round1Votes: {},
          round1Tally: null,
          round1TopIds: [],
          round2Votes: {},
          round2Tally: null,
          round2TopIds: [],
        };
        this.voteUI.isBallotOpen = false;
      }
    }

    return this.getPublicState();
  }

  /**
   * Sıradaki seçmen için gizli oy pusulasını açar (seçmenin kendisi aday listesinden çıkarılır).
   */
  openBallot() {
    if (this.phase !== TRAITOR_PHASE.VOTING_1 && this.phase !== TRAITOR_PHASE.VOTING_2) {
      throw new Error('Oylama aşaması aktif değil.');
    }
    const voter = this.players[this.voting.voterIndex];
    if (!voter) {
      throw new Error('Sıradaki seçmen bulunamadı.');
    }
    this.voteUI.isBallotOpen = true;
    const candidates = this.voting.candidates
      .filter((id) => id !== voter.id)
      .map((id) => this.#getPlayerPublic(id))
      .filter(Boolean);

    return {
      votingRound: this.voting.round,
      voter: { id: voter.id, name: voter.name, order: voter.order },
      candidates,
      voterIndex: this.voting.voterIndex,
      totalVoters: this.players.length,
    };
  }

  /**
   * Tekil gizli oy kaydeder. Kendi kendine oy, çift oy ve aday dışı oy kesinlikle engellenir.
   */
  castVote(voterId, targetId) {
    if (this.phase !== TRAITOR_PHASE.VOTING_1 && this.phase !== TRAITOR_PHASE.VOTING_2) {
      throw new Error('Oylama aşaması aktif değil.');
    }
    const currentVoter = this.players[this.voting.voterIndex];
    if (!currentVoter || voterId !== currentVoter.id) {
      throw new Error('Şu anda oy kullanma sırası bu oyuncuda değil.');
    }
    const isRound1 = this.phase === TRAITOR_PHASE.VOTING_1;
    const votesMap = isRound1 ? this.voting.round1Votes : this.voting.round2Votes;

    if (Object.prototype.hasOwnProperty.call(votesMap, voterId)) {
      throw new Error('Bu oyuncu bu turda zaten oy kullandı.');
    }
    if (voterId === targetId) {
      throw new Error('Oyuncu kendisine oy veremez.');
    }
    if (!this.voting.candidates.includes(targetId)) {
      throw new Error('Seçilen oyuncu bu oylamada aday değil.');
    }

    votesMap[voterId] = targetId;
    this.voteUI.isBallotOpen = false;
    this.voting.voterIndex += 1;

    if (this.voting.voterIndex >= this.players.length) {
      if (isRound1) {
        const { tally, topIds } = this.#computeTally(this.voting.round1Votes, this.voting.candidates);
        this.voting.round1Tally = tally;
        this.voting.round1TopIds = topIds;

        if (topIds.length === 1) {
          const eliminatedId = topIds[0];
          const outcome = this.roles[eliminatedId] === TRAITOR_ROLE.TRAITOR
            ? TRAITOR_OUTCOME.INNOCENTS_WIN
            : TRAITOR_OUTCOME.TRAITORS_WIN;
          this.#finalizeGame({
            outcome,
            eliminatedIds: [eliminatedId],
            hadRound2: false,
            resolvedByRound2Tie: false,
          });
        } else {
          this.phase = TRAITOR_PHASE.TIE_NOTICE;
        }
      } else {
        // 2. oylamada yalnızca 2. turun yeni oyları sayılır (1. tur oyları taşınmaz).
        const { tally, topIds } = this.#computeTally(this.voting.round2Votes, this.voting.candidates);
        this.voting.round2Tally = tally;
        this.voting.round2TopIds = topIds;

        if (topIds.length === 1) {
          const eliminatedId = topIds[0];
          const outcome = this.roles[eliminatedId] === TRAITOR_ROLE.TRAITOR
            ? TRAITOR_OUTCOME.INNOCENTS_WIN
            : TRAITOR_OUTCOME.TRAITORS_WIN;
          this.#finalizeGame({
            outcome,
            eliminatedIds: [eliminatedId],
            hadRound2: true,
            resolvedByRound2Tie: false,
          });
        } else {
          const allTraitors = topIds.every((id) => this.roles[id] === TRAITOR_ROLE.TRAITOR);
          const allInnocents = topIds.every((id) => this.roles[id] === TRAITOR_ROLE.INNOCENT);
          if (allTraitors) {
            this.#finalizeGame({
              outcome: TRAITOR_OUTCOME.INNOCENTS_WIN,
              eliminatedIds: topIds.slice(),
              hadRound2: true,
              resolvedByRound2Tie: true,
            });
          } else if (allInnocents) {
            this.#finalizeGame({
              outcome: TRAITOR_OUTCOME.TRAITORS_WIN,
              eliminatedIds: topIds.slice(),
              hadRound2: true,
              resolvedByRound2Tie: true,
            });
          } else {
            this.#finalizeGame({
              outcome: TRAITOR_OUTCOME.DRAW,
              eliminatedIds: [],
              hadRound2: true,
              resolvedByRound2Tie: true,
            });
          }
        }
      }
    }

    return this.getPublicState();
  }

  /**
   * 1. oylamadaki eşitliğin ardından yalnızca en yüksek oyu paylaşan adaylarla 2. oylamayı başlatır.
   */
  proceedToSecondVote() {
    if (this.phase !== TRAITOR_PHASE.TIE_NOTICE) {
      throw new Error('2. oylama yalnızca eşitlik durumunda başlatılabilir.');
    }
    this.voting.round = 2;
    this.voting.candidates = this.voting.round1TopIds.slice();
    this.voting.voterIndex = 0;
    this.voting.round2Votes = {};
    this.voting.round2Tally = null;
    this.voting.round2TopIds = [];
    this.voteUI.isBallotOpen = false;
    this.phase = TRAITOR_PHASE.VOTING_2;
    return this.getPublicState();
  }

  /**
   * Oyun bitmeden null; bittikten sonra tam sonuç raporunu döndürür.
   */
  getResult() {
    if (this.phase !== TRAITOR_PHASE.FINISHED || !this.result) return null;
    const copy = deepClone(this.result);
    copy.secretMode = Boolean(copy.secretMode ?? this.secretMode);
    return copy;
  }

  /**
   * Sayfa yenilemesine dayanıklı tam durum serileştirmesi.
   * Açık gizli kart veya oy pusulası ASLA açık olarak kaydedilmez.
   */
  toJSON() {
    return {
      version: 1,
      sessionId: this.sessionId,
      createdAt: this.createdAt,
      phase: this.phase,
      players: this.players.map((p) => ({ id: p.id, name: p.name, order: p.order })),
      roles: { ...this.roles },
      wordData: { ...this.wordData },
      traitorMode: this.traitorMode,
      configuredTraitorCount: this.configuredTraitorCount,
      traitorCount: this.traitorCount,
      roundMode: this.roundMode,
      configuredWordRounds: this.configuredWordRounds,
      secretMode: this.secretMode,
      speaking: { ...this.speaking },
      reveal: {
        currentPlayerIndex: this.reveal.currentPlayerIndex,
        isRevealed: false,
      },
      voting: deepClone(this.voting),
      voteUI: {
        isBallotOpen: false,
      },
      result: this.result ? deepClone(this.result) : null,
    };
  }

  /**
   * Kaydedilmiş durumdan güvenli biçimde oyun örneği oluşturur.
   * Geri yüklemede `reveal.isRevealed` ve `voteUI.isBallotOpen` daima false zorlanır.
   */
  static fromJSON(snapshot, { rng = Math.random } = {}) {
    if (!snapshot || typeof snapshot !== 'object') {
      throw new Error('Geçersiz oyun kaydı.');
    }
    if (!VALID_PHASES.has(snapshot.phase)) {
      throw new Error('Geçersiz oyun aşaması.');
    }
    const players = normalizePlayers(snapshot.players);
    if (players.length < TRAITOR_MIN_PLAYERS) {
      throw new Error('Kayıtlı oyuncu listesi geçersiz.');
    }
    if (!snapshot.roles || typeof snapshot.roles !== 'object') {
      throw new Error('Kayıtlı rol verisi geçersiz.');
    }
    const roles = {};
    let traitorCount = 0;
    for (const p of players) {
      const role = snapshot.roles[p.id];
      if (!VALID_ROLES.has(role)) {
        throw new Error('Oyuncu rol bilgisi eksik veya geçersiz.');
      }
      roles[p.id] = role;
      if (role === TRAITOR_ROLE.TRAITOR) traitorCount += 1;
    }
    if (traitorCount < 1 || traitorCount >= players.length) {
      throw new Error('Kayıtlı hain sayısı geçersiz.');
    }

    const wd = snapshot.wordData;
    if (!wd || typeof wd !== 'object' || !String(wd.normalWord || '').trim() || !String(wd.traitorWord || '').trim()) {
      throw new Error('Kayıtlı kelime verisi geçersiz.');
    }
    const wordData = {
      pairId: String(wd.pairId || 'pair'),
      orderedPairId: String(wd.orderedPairId || wd.pairId || 'pair'),
      groupId: wd.groupId ? String(wd.groupId).trim() : null,
      groupName: wd.groupName ? String(wd.groupName).trim() : null,
      setId: String(wd.setId || 'default'),
      setName: String(wd.setName || 'Genel'),
      normalWord: String(wd.normalWord).trim(),
      traitorWord: String(wd.traitorWord).trim(),
    };

    const totalRounds = TRAITOR_ROUND_OPTIONS.includes(Number(snapshot.speaking?.totalRounds))
      ? Number(snapshot.speaking.totalRounds)
      : 1;
    const totalSpeeches = players.length * totalRounds;
    const currentRound = Math.min(totalRounds, Math.max(1, Number(snapshot.speaking?.currentRound) || 1));
    const currentSpeakerIndex = Math.min(
      players.length - 1,
      Math.max(0, Number(snapshot.speaking?.currentSpeakerIndex) || 0),
    );
    const completedSpeeches = Math.min(
      totalSpeeches,
      Math.max(0, Number(snapshot.speaking?.completedSpeeches) || 0),
    );

    const revealIndex = Math.min(
      players.length,
      Math.max(0, Number(snapshot.reveal?.currentPlayerIndex) || 0),
    );

    const playerIdSet = new Set(players.map((p) => p.id));
    const v = snapshot.voting && typeof snapshot.voting === 'object' ? snapshot.voting : {};
    const filterIds = (arr) => (Array.isArray(arr) ? arr.filter((id) => playerIdSet.has(id)) : []);
    const filterVoteMap = (map) => {
      const clean = {};
      if (!map || typeof map !== 'object') return clean;
      for (const [k, val] of Object.entries(map)) {
        if (playerIdSet.has(k) && playerIdSet.has(val) && k !== val) {
          clean[k] = val;
        }
      }
      return clean;
    };
    const filterTally = (map) => {
      if (!map || typeof map !== 'object') return null;
      const clean = {};
      for (const [k, val] of Object.entries(map)) {
        if (playerIdSet.has(k)) clean[k] = Math.max(0, Number(val) || 0);
      }
      return clean;
    };

    let candidates = filterIds(v.candidates);
    const round1TopIds = filterIds(v.round1TopIds);
    if (snapshot.phase === TRAITOR_PHASE.VOTING_1 && candidates.length === 0) {
      candidates = players.map((p) => p.id);
    } else if (snapshot.phase === TRAITOR_PHASE.VOTING_2 && candidates.length < 2) {
      candidates = round1TopIds.slice();
    }
    if (snapshot.phase === TRAITOR_PHASE.FINISHED && (!snapshot.result || typeof snapshot.result !== 'object')) {
      throw new Error('Kayıtlı oyun sonucu eksik.');
    }

    const voting = {
      round: v.round === 2 ? 2 : 1,
      candidates,
      voterIndex: Math.min(players.length, Math.max(0, Number(v.voterIndex) || 0)),
      round1Votes: filterVoteMap(v.round1Votes),
      round1Tally: filterTally(v.round1Tally),
      round1TopIds,
      round2Votes: filterVoteMap(v.round2Votes),
      round2Tally: filterTally(v.round2Tally),
      round2TopIds: filterIds(v.round2TopIds),
    };

    const traitorMode = snapshot.traitorMode === 'manual' ? 'manual' : 'random';
    const roundMode = snapshot.roundMode === 'manual' ? 'manual' : 'random';

    return new TraitorGame({
      rng,
      _restore: {
        sessionId: String(snapshot.sessionId || uid('tr')),
        createdAt: Number(snapshot.createdAt) || Date.now(),
        phase: snapshot.phase,
        players,
        roles,
        wordData,
        traitorMode,
        configuredTraitorCount: traitorMode === 'manual'
          ? (Number(snapshot.configuredTraitorCount) || traitorCount)
          : null,
        traitorCount,
        roundMode,
        configuredWordRounds: roundMode === 'manual'
          ? (Number(snapshot.configuredWordRounds) || totalRounds)
          : null,
        secretMode: Boolean(snapshot.secretMode),
        speaking: {
          currentRound,
          totalRounds,
          currentSpeakerIndex,
          totalSpeeches,
          completedSpeeches,
        },
        reveal: {
          currentPlayerIndex: revealIndex,
          isRevealed: false,
        },
        voting,
        voteUI: {
          isBallotOpen: false,
        },
        result: snapshot.phase === TRAITOR_PHASE.FINISHED && snapshot.result
          ? deepClone(snapshot.result)
          : null,
      },
    });
  }
}
