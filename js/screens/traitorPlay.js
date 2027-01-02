/** Aramızdaki Hain – Oyun akışı ekranı: Gizli Dağıtım, Konuşma, Oylama, Eşitlik ve Oyun Sonu. */
import { navigate } from '../router.js';
import { confirmDialog, openModal, toast } from '../ui.js';
import {
  getSettings,
  getTraitorSettings,
  saveTraitorSettings,
  getTraitorWordSets,
  getSeenTraitorPairs,
  markSeenTraitorPairs,
  getSeenTraitorGroups,
  markSeenTraitorGroups,
  getActiveTraitorSession,
  saveActiveTraitorSession,
  clearActiveTraitorSession,
} from '../storage.js';
import { getGroupsForSelectedSets, countSetStats } from '../data/traitorData.js';
import { TRAITOR_MAX_TRAITORS, TRAITOR_ROUND_OPTIONS } from '../config.js';
import {
  TraitorGame,
  TRAITOR_PHASE,
  TRAITOR_ROLE,
  TRAITOR_OUTCOME,
  minPlayersForTraitors,
  maxTraitorsForPlayers,
  validateTraitorSetup,
} from '../traitorGame.js';
import { esc } from '../utils.js';
import { launchConfetti } from '../confetti.js';
import { playGameOver, vibrate } from '../sound.js';

function topbarHTML(title, pillText = '') {
  return `
    <header class="topbar">
      <button class="btn btn-ghost back-btn" type="button" data-action="quit">✕ Çıkış</button>
      <h1 class="topbar-title">${esc(title)}</h1>
      <div class="topbar-extra">${pillText ? `<span class="traitor-pill traitor-pill-violet">${esc(pillText)}</span>` : ''}</div>
    </header>`;
}

function tallyListHTML(tally, topIds = [], { highlightLabel = '' } = {}) {
  const topSet = new Set(topIds);
  const maxVotes = Math.max(1, ...tally.map((t) => t.votes));
  return `
    <div class="traitor-tally-list">
      ${tally.map((row) => {
        const isTop = topSet.has(row.id) && row.votes > 0;
        const pct = Math.round((row.votes / maxVotes) * 100);
        return `
          <div class="traitor-tally-row ${isTop ? 'is-top' : ''}">
            <div class="traitor-tally-head">
              <span class="traitor-tally-name">
                ${esc(row.name)}
                ${isTop && highlightLabel ? `<span class="badge badge-warn">${esc(highlightLabel)}</span>` : ''}
              </span>
              <span class="traitor-tally-votes">${row.votes} oy</span>
            </div>
            <div class="traitor-tally-track" aria-hidden="true">
              <div class="traitor-tally-fill" style="width: ${pct}%"></div>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

export function renderTraitorPlay(view, { game: passedGame } = {}) {
  let game = passedGame;
  if (!game) {
    const snap = getActiveTraitorSession();
    if (snap) {
      try {
        game = TraitorGame.fromJSON(snap);
      } catch {
        clearActiveTraitorSession();
      }
    }
  }
  if (!game) {
    navigate('traitorsetup');
    return;
  }

  let currentBriefing = null;
  let currentBallot = null;
  let selectedCandidateId = null;
  let celebratedSessionId = null;
  let stopConfetti = null;

  const persistSession = () => {
    saveActiveTraitorSession(game.toJSON());
  };

  const confirmQuit = async () => {
    const ok = await confirmDialog({
      title: 'Oyundan Çık',
      message: 'Devam eden Aramızdaki Hain oyunu sonlandırılacak ve ana menüye dönülecek. Emin misiniz?',
      confirmLabel: 'Oyundan Çık',
      danger: true,
    });
    if (ok) {
      currentBriefing = null;
      currentBallot = null;
      selectedCandidateId = null;
      clearActiveTraitorSession();
      navigate('menu');
    }
  };

  const openReplayModal = (result) => {
    const saved = getTraitorSettings();
    const wordSets = getTraitorWordSets();
    const samePlayers = game.getPublicState().players.map((p) => ({ id: p.id, name: p.name }));
    const draft = {
      selectedSetIds: Array.isArray(saved.selectedSetIds) ? [...saved.selectedSetIds] : ['all'],
      traitorMode: saved.traitorMode || 'random',
      traitorCount: saved.traitorCount || 1,
      roundMode: saved.roundMode || 'random',
      wordRounds: saved.wordRounds || 2,
      secretMode: Boolean(result?.secretMode ?? game.getPublicState().secretMode ?? saved.secretMode),
    };

    const body = document.createElement('div');
    body.className = 'traitor-replay-modal';

    const renderBody = () => {
      const groups = getGroupsForSelectedSets(wordSets, draft.selectedSetIds);
      const maxT = maxTraitorsForPlayers(samePlayers.length);
      const validation = validateTraitorSetup({
        players: samePlayers,
        traitorMode: draft.traitorMode,
        traitorCount: draft.traitorCount,
        roundMode: draft.roundMode,
        wordRounds: draft.wordRounds,
        groups,
      });

      const currentSetId = (!draft.selectedSetIds.length || draft.selectedSetIds.includes('all'))
        ? 'all'
        : (draft.selectedSetIds.length === 1 ? draft.selectedSetIds[0] : 'custom-multi');

      body.innerHTML = `
        <div>
          <span class="section-title" style="display:block;margin-bottom:6px;">Oyuncular (${samePlayers.length})</span>
          <div class="traitor-chip-list">
            ${samePlayers.map((p, idx) => `<span class="badge">${idx + 1}. ${esc(p.name)}</span>`).join('')}
          </div>
        </div>

        <div class="field">
          <label for="replay-set-select">Kelime Seti</label>
          <select id="replay-set-select" data-replay-set>
            <option value="all" ${currentSetId === 'all' ? 'selected' : ''}>🎲 Varsayılan Set (Tümü)</option>
            ${currentSetId === 'custom-multi' ? `<option value="custom-multi" selected>Seçili ${draft.selectedSetIds.length} Set (${groups.length} grup)</option>` : ''}
            ${wordSets.map((s) => {
              const st = countSetStats(s);
              return `<option value="${esc(s.id)}" ${currentSetId === s.id ? 'selected' : ''}>${esc(s.icon || '🗂️')} ${esc(s.name)} (${st.groupCount} grup · ${st.orderedPairCount.toLocaleString('tr-TR')} kombinasyon)</option>`;
            }).join('')}
          </select>
        </div>

        <div class="setting setting-col" style="border-top:none;padding-top:0;">
          <div class="setting-text"><label>Hain Sayısı</label></div>
          <div class="segmented" role="radiogroup" aria-label="Yeni oyun hain modu">
            <button type="button" role="radio" class="seg ${draft.traitorMode === 'random' ? 'active' : ''}" data-rp-tmode="random">Rastgele ${maxT > 1 ? `(1–${maxT})` : '(1)'}</button>
            <button type="button" role="radio" class="seg ${draft.traitorMode === 'manual' ? 'active' : ''}" data-rp-tmode="manual">Kendim Belirle</button>
          </div>
          ${draft.traitorMode === 'manual' ? `
            <div class="traitor-count-grid">
              ${Array.from({ length: TRAITOR_MAX_TRAITORS }, (_, idx) => {
                const n = idx + 1;
                const bad = samePlayers.length < minPlayersForTraitors(n);
                return `
                  <button type="button" class="traitor-choice-btn ${draft.traitorCount === n ? 'active' : ''} ${bad ? 'invalid-choice' : ''}" data-rp-tcount="${n}">
                    <span>${n} Hain</span>
                    <small>Min ${minPlayersForTraitors(n)}</small>
                  </button>`;
              }).join('')}
            </div>
          ` : ''}
        </div>

        <div class="setting setting-col">
          <div class="setting-text"><label>Kelime Tur Sayısı</label></div>
          <div class="segmented" role="radiogroup" aria-label="Yeni oyun tur modu">
            <button type="button" role="radio" class="seg ${draft.roundMode === 'random' ? 'active' : ''}" data-rp-rmode="random">Rastgele (1–3)</button>
            <button type="button" role="radio" class="seg ${draft.roundMode === 'manual' ? 'active' : ''}" data-rp-rmode="manual">Kendim Belirle</button>
          </div>
          ${draft.roundMode === 'manual' ? `
            <div class="traitor-count-grid">
              ${TRAITOR_ROUND_OPTIONS.map((r) => `
                <button type="button" class="traitor-choice-btn ${draft.wordRounds === r ? 'active' : ''}" data-rp-rcount="${r}">
                  <span>${r} Tur</span>
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <div class="setting">
          <div class="setting-text">
            <label for="replay-secret-mode">🕶️ Gizli Mod</label>
            <small>Kimse Masum mu Hain mi olduğunu bilmez; hainler birbirini göremez.</small>
          </div>
          <label class="switch">
            <input type="checkbox" id="replay-secret-mode" data-rp-secret ${draft.secretMode ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>

        ${!validation.ok ? `<div class="traitor-validation-warn" role="alert">⚠️ ${esc(validation.error)}</div>` : ''}

        <button type="button" class="btn btn-ghost btn-sm" data-rp-open-setup>⚙️ Oyuncuları / Tüm Ayarları Düzenle</button>
      `;

      body.querySelector('[data-replay-set]')?.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'all') draft.selectedSetIds = ['all'];
        else if (val !== 'custom-multi') draft.selectedSetIds = [val];
        renderBody();
      });
      body.querySelectorAll('[data-rp-tmode]').forEach((b) =>
        b.addEventListener('click', () => { draft.traitorMode = b.dataset.rpTmode; renderBody(); }),
      );
      body.querySelectorAll('[data-rp-tcount]').forEach((b) =>
        b.addEventListener('click', () => { draft.traitorCount = Number(b.dataset.rpTcount); renderBody(); }),
      );
      body.querySelectorAll('[data-rp-rmode]').forEach((b) =>
        b.addEventListener('click', () => { draft.roundMode = b.dataset.rpRmode; renderBody(); }),
      );
      body.querySelectorAll('[data-rp-rcount]').forEach((b) =>
        b.addEventListener('click', () => { draft.wordRounds = Number(b.dataset.rpRcount); renderBody(); }),
      );
      body.querySelector('[data-rp-secret]')?.addEventListener('change', (e) => {
        draft.secretMode = Boolean(e.target.checked);
      });
      body.querySelector('[data-rp-open-setup]')?.addEventListener('click', () => {
        modal.close();
        clearActiveTraitorSession();
        navigate('traitorsetup');
      });
    };

    const modal = openModal({
      title: '🔄 Yeniden Oyna',
      body,
      actions: [
        { label: 'Vazgeç', kind: 'btn-secondary' },
        {
          label: '🕵️ Yeni Oyunu Başlat',
          kind: 'btn-traitor',
          keepOpen: true,
          onClick: (close) => {
            const groups = getGroupsForSelectedSets(wordSets, draft.selectedSetIds);
            const validation = validateTraitorSetup({
              players: samePlayers,
              traitorMode: draft.traitorMode,
              traitorCount: draft.traitorCount,
              roundMode: draft.roundMode,
              wordRounds: draft.wordRounds,
              groups,
            });
            if (!validation.ok) {
              toast(validation.error, 'error');
              return false;
            }
            saveTraitorSettings(draft);
            const prevPairId = result?.wordInfo?.pairId;
            const prevGroupId = result?.wordInfo?.groupId;
            const seenSet = new Set(getSeenTraitorPairs());
            if (prevPairId) seenSet.add(prevPairId);
            const seenGroupSet = new Set(getSeenTraitorGroups());
            if (prevGroupId) seenGroupSet.add(prevGroupId);

            clearActiveTraitorSession();
            const nextGame = new TraitorGame({
              players: samePlayers,
              groups,
              seenPairIds: [...seenSet],
              seenGroupIds: [...seenGroupSet],
              traitorMode: draft.traitorMode,
              traitorCount: draft.traitorCount,
              roundMode: draft.roundMode,
              wordRounds: draft.wordRounds,
              secretMode: Boolean(draft.secretMode),
            });
            const usedPairId = nextGame.getUsedPairId();
            if (usedPairId) {
              markSeenTraitorPairs([usedPairId]);
            }
            const usedGroupId = nextGame.getUsedGroupId();
            if (usedGroupId) {
              markSeenTraitorGroups([usedGroupId]);
            }
            saveActiveTraitorSession(nextGame.toJSON());
            close();
            navigate('traitorplay', { game: nextGame });
          },
        },
      ],
    });

    renderBody();
  };

  const renderReveal = (pub) => {
    const idx = pub.reveal.currentPlayerIndex;
    const total = pub.players.length;
    const player = pub.players[idx];
    const isLast = idx + 1 >= total;

    if (!currentBriefing) {
      // KESİN GİZLİLİK: Devir ekranında hiçbir gizli kelime veya rol DOM'a yazılmaz!
      view.innerHTML = `
        ${topbarHTML('Kelime Dağıtımı', `Oyuncu ${idx + 1} / ${total}`)}
        <div class="traitor-stage">
          <section class="traitor-handoff-card" data-phase="reveal-handoff">
            <div class="traitor-handoff-icon" aria-hidden="true">🤫</div>
            <span class="traitor-handoff-kicker">Sıradaki Oyuncu</span>
            <div class="traitor-handoff-name">${esc(player.name)}</div>
            <p class="traitor-handoff-note">
              Telefonu sadece <b>${esc(player.name)}</b> görsün. Kimse ekrana bakmıyorken dokunun.
            </p>
            <button type="button" class="btn btn-traitor btn-lg" data-action="open-reveal">
              👁️ Kelimenizi görmek için dokunun
            </button>
          </section>
        </div>`;

      view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
      view.querySelector('[data-action="open-reveal"]').addEventListener('click', () => {
        currentBriefing = game.openReveal();
        render();
      });
      return;
    }

    const isSecretMode = Boolean(currentBriefing.secretMode);
    const isTraitor = !isSecretMode && currentBriefing.role === TRAITOR_ROLE.TRAITOR;
    const fellows = (!isSecretMode && isTraitor) ? (currentBriefing.fellowTraitors || []) : [];
    const cardRoleClass = isSecretMode ? 'role-hidden' : (isTraitor ? 'role-traitor' : 'role-innocent');
    const roleBadgeText = isSecretMode ? '🕶️ ROL GİZLİ' : (isTraitor ? '🕵️ HAİN' : '🛡️ MASUM');

    view.innerHTML = `
      ${topbarHTML('Gizli Kelimeniz', `Oyuncu ${idx + 1} / ${total}`)}
      <div class="traitor-stage">
        <section class="traitor-secret-card ${cardRoleClass}" data-phase="reveal-secret">
          <div class="traitor-secret-head">
            <span class="traitor-secret-player">${esc(currentBriefing.player.name)}</span>
            <span class="traitor-role-badge">${roleBadgeText}</span>
          </div>
          <div class="traitor-secret-body">
            <span class="traitor-secret-label">Gizli Kelimeniz</span>
            <div class="traitor-secret-word" data-secret-word>${esc(currentBriefing.word)}</div>

            ${isSecretMode ? `
              <p class="traitor-secret-tip">Masum mu yoksa hain mi olduğunu bilmiyorsun. Konuşmalardan çözmeye çalış!</p>
            ` : (isTraitor ? `
              ${fellows.length > 0 ? `
                <div class="traitor-fellows-box" data-fellow-traitors>
                  <span class="traitor-fellows-title">Diğer Hainler</span>
                  <div class="traitor-fellows-list">
                    ${fellows.map((f) => `<span class="traitor-fellow-pill">🕵️ ${esc(f.name)}</span>`).join('')}
                  </div>
                </div>
              ` : `
                <p class="traitor-secret-tip"><b>Tek hainsin!</b> Masumların kelimesini anlamaya çalış ve kendini belli etme.</p>
              `}
            ` : `
              <p class="traitor-secret-tip">Kelimeyi doğrudan söylemeden ilişkili bir ipucu ver ve aranızdaki haini bul.</p>
            `)}
          </div>
        </section>

        <button type="button" class="btn btn-traitor btn-lg" data-action="confirm-reveal">
          ${isLast ? '✔ Gördüm, Konuşmaya Başla →' : '✔ Gördüm, Sıradaki Oyuncuya Ver →'}
        </button>
      </div>`;

    view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
    view.querySelector('[data-action="confirm-reveal"]').addEventListener('click', () => {
      // Önceki oyuncunun gizli bilgilerini hemen bellekten ve DOM'dan temizle
      currentBriefing = null;
      game.confirmRevealAndNext();
      persistSession();
      render();
    });
  };

  const renderSpeaking = (pub) => {
    const sp = game.getSpeakingState();
    const isFinalSpeech = sp.completedSpeeches + 1 >= sp.totalSpeeches;

    view.innerHTML = `
      ${topbarHTML('Konuşma Aşaması', `${sp.currentRound}. Tur / ${sp.totalRounds}`)}
      <div class="traitor-stage" data-phase="speaking">
        <div class="traitor-progress-row">
          <span class="traitor-pill">Kalan tur: <b>${sp.remainingRounds}</b></span>
          <span class="traitor-pill">Konuşma: <b>${sp.completedSpeeches + 1} / ${sp.totalSpeeches}</b></span>
          ${pub.secretMode ? '<span class="traitor-pill traitor-pill-violet" data-secret-mode-badge>🕶️ Gizli Mod</span>' : ''}
        </div>

        <section class="traitor-speaker-card">
          <span class="traitor-handoff-kicker">Şimdi Konuşma Sırası</span>
          <div class="traitor-speaker-name" data-current-speaker>${esc(sp.currentSpeaker.name)}</div>
          <p class="traitor-speaker-tip">
            Kelimeyi doğrudan söylemeden ilişkili bir kelime veya kısa bir ipucu ver.
          </p>
        </section>

        <section class="card">
          <h3 class="section-title">${sp.currentRound}. Tur Konuşma Sırası</h3>
          <ol class="traitor-order-list">
            ${sp.speakerOrder.map((p, i) => {
              const cls = i < sp.currentSpeakerIndex
                ? 'spoken'
                : (i === sp.currentSpeakerIndex ? 'active' : 'waiting');
              const statusText = i < sp.currentSpeakerIndex
                ? '✔ Konuştu'
                : (i === sp.currentSpeakerIndex ? '🎙️ Konuşuyor' : 'Sıra bekliyor');
              return `
                <li class="traitor-order-item ${cls}">
                  <span class="traitor-order-idx">${i < sp.currentSpeakerIndex ? '✓' : i + 1}</span>
                  <span class="traitor-order-name">${esc(p.name)}</span>
                  <span class="traitor-order-status">${statusText}</span>
                </li>`;
            }).join('')}
          </ol>
        </section>

        <div class="sticky-actions">
          <button type="button" class="btn btn-traitor btn-lg" style="width:100%;" data-action="next-speaker">
            ${isFinalSpeech ? '🗳️ Oylamaya Geç →' : 'Konuştu, Sıradaki Oyuncu →'}
          </button>
        </div>
      </div>`;

    view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
    view.querySelector('[data-action="next-speaker"]').addEventListener('click', () => {
      game.advanceSpeaker();
      persistSession();
      render();
    });
  };

  const renderVoting = (pub) => {
    const isRound2 = pub.phase === TRAITOR_PHASE.VOTING_2;
    const topTitle = isRound2 ? '2. Oylama' : '1. Oylama';
    const roundTitle = isRound2 ? '2. Oylama — Eşitlik Turu' : '1. Oylama';
    const voterIdx = pub.voting.voterIndex;
    const total = pub.players.length;
    const voter = pub.players[voterIdx];

    if (!currentBallot) {
      view.innerHTML = `
        ${topbarHTML(topTitle, `Oy ${voterIdx + 1} / ${total}`)}
        <div class="traitor-stage">
          ${pub.secretMode ? '<div class="traitor-mode-row"><span class="traitor-pill traitor-pill-violet" data-secret-mode-badge>🕶️ Gizli Mod</span></div>' : ''}
          <section class="traitor-handoff-card" data-phase="vote-handoff">
            <div class="traitor-handoff-icon" aria-hidden="true">🗳️</div>
            <span class="traitor-handoff-kicker">${esc(roundTitle)}</span>
            <div class="traitor-handoff-name">${esc(voter.name)}</div>
            <p class="traitor-handoff-note">
              Telefonu sadece <b>${esc(voter.name)}</b> görsün. ${isRound2 ? '2. oylamada yalnızca eşit kalan adaylara sıfırdan oy verilir.' : 'Hain olduğunu düşündüğün oyuncuya gizlice oy ver.'}
            </p>
            <button type="button" class="btn btn-traitor btn-lg" data-action="open-ballot">
              🗳️ Oy Kullanmak İçin Dokunun
            </button>
          </section>
        </div>`;

      view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
      view.querySelector('[data-action="open-ballot"]').addEventListener('click', () => {
        currentBallot = game.openBallot();
        selectedCandidateId = null;
        render();
      });
      return;
    }

    view.innerHTML = `
      ${topbarHTML(topTitle, `Oy ${voterIdx + 1} / ${total}`)}
      <div class="traitor-stage" data-phase="vote-ballot">
        <section class="card">
          <div class="section-head-row">
            <h3 class="section-title">${esc(currentBallot.voter.name)} oy kullanıyor</h3>
            <div class="row-actions">
              ${pub.secretMode ? '<span class="traitor-pill traitor-pill-violet" data-secret-mode-badge>🕶️ Gizli Mod</span>' : ''}
              <span class="badge">${esc(roundTitle)}</span>
            </div>
          </div>
          <p class="hint" style="margin-top:0;margin-bottom:12px;">
            ${isRound2
              ? '1. oylamada eşit kalan adaylardan hain olduğunu düşündüğün 1 kişiyi seç (kendine oy veremezsin).'
              : 'Hain olduğunu düşündüğün 1 oyuncuyu seç (kendine oy veremezsin).'}
          </p>

          <div class="traitor-ballot-list" role="radiogroup" aria-label="Oy verilecek adaylar">
            ${currentBallot.candidates.map((c) => {
              const sel = selectedCandidateId === c.id;
              return `
                <button type="button" role="radio" aria-checked="${sel}" class="traitor-candidate-btn ${sel ? 'selected' : ''}" data-candidate-id="${esc(c.id)}">
                  <span>${esc(c.name)}</span>
                  <span class="traitor-radio-dot" aria-hidden="true">✓</span>
                </button>`;
            }).join('')}
          </div>
        </section>

        <div class="sticky-actions">
          <button type="button" class="btn btn-traitor btn-lg" style="width:100%;" data-action="cast-vote" ${selectedCandidateId ? '' : 'disabled'}>
            ✔ Oyunu Onayla
          </button>
        </div>
      </div>`;

    view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);

    const confirmBtn = view.querySelector('[data-action="cast-vote"]');
    view.querySelectorAll('[data-candidate-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCandidateId = btn.dataset.candidateId;
        view.querySelectorAll('[data-candidate-id]').forEach((other) => {
          const isSel = other.dataset.candidateId === selectedCandidateId;
          other.classList.toggle('selected', isSel);
          other.setAttribute('aria-checked', String(isSel));
        });
        confirmBtn.disabled = false;
      });
    });

    confirmBtn.addEventListener('click', () => {
      if (!selectedCandidateId || !currentBallot) return;
      const voterId = currentBallot.voter.id;
      const targetId = selectedCandidateId;
      currentBallot = null;
      selectedCandidateId = null;
      game.castVote(voterId, targetId);
      persistSession();
      render();
    });
  };

  const renderTieNotice = (pub) => {
    const r1Tally = pub.voting.round1Tally || [];
    const r1TopIds = pub.voting.round1TopIds || [];
    const playerMap = new Map(pub.players.map((p) => [p.id, p.name]));
    const formattedTally = r1Tally.map((item) => ({
      id: item.id,
      name: item.name || playerMap.get(item.id) || '',
      votes: item.votes,
    }));

    view.innerHTML = `
      ${topbarHTML('1. Oylama Eşitliği', '2. Tur Gerekli')}
      <div class="traitor-stage" data-phase="tie-notice">
        <section class="card traitor-tie-banner">
          <h2>⚖️ 1. Oylamada Eşitlik Çıktı!</h2>
          <p>
            En yüksek oyu <b>${r1TopIds.length} oyuncu</b> paylaştı. Kurallar gereği yalnızca eşit kalan adaylar arasında
            <b>sıfırdan 2. oylama</b> yapılacak (1. oylama oyları taşınmaz).
          </p>
        </section>

        <section class="card">
          <h3 class="section-title">1. Oylama Sonuçları</h3>
          ${tallyListHTML(formattedTally, r1TopIds, { highlightLabel: '2. Tura Kaldı' })}
        </section>

        <div class="sticky-actions">
          <button type="button" class="btn btn-traitor btn-lg" style="width:100%;" data-action="start-vote-2">
            🗳️ 2. Oylamayı Başlat →
          </button>
        </div>
      </div>`;

    view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
    view.querySelector('[data-action="start-vote-2"]').addEventListener('click', () => {
      currentBallot = null;
      selectedCandidateId = null;
      game.proceedToSecondVote();
      persistSession();
      render();
    });
  };

  const renderFinished = () => {
    const res = game.getResult();
    if (!res) return;

    const appSettings = getSettings();
    if (celebratedSessionId !== res.sessionId) {
      celebratedSessionId = res.sessionId;
      if (appSettings.soundAlerts || appSettings.endSound) playGameOver();
      if (appSettings.vibration) vibrate([120, 60, 120]);
      if (res.outcome === TRAITOR_OUTCOME.INNOCENTS_WIN) {
        if (stopConfetti) stopConfetti();
        stopConfetti = launchConfetti();
      }
    }

    const heroMeta = res.outcome === TRAITOR_OUTCOME.INNOCENTS_WIN
      ? { cls: 'outcome-innocents', emoji: '🎉', title: 'Masumlar Kazandı!' }
      : (res.outcome === TRAITOR_OUTCOME.TRAITORS_WIN
        ? { cls: 'outcome-traitors', emoji: '🕵️', title: 'Hainler Kazandı!' }
        : { cls: 'outcome-draw', emoji: '⚖️', title: 'Oyun Berabere!' });

    const hasR2 = Boolean(res.round2);
    const wordSourceLabel = [res.wordInfo?.setName, res.wordInfo?.groupName].filter(Boolean).join(' · ');

    view.innerHTML = `
      <header class="topbar">
        <span></span>
        <h1 class="topbar-title">Oyun Sonu</h1>
        <div class="topbar-extra"></div>
      </header>

      <div class="traitor-stage" data-phase="finished">
        <section class="traitor-result-hero ${heroMeta.cls}">
          ${res.secretMode ? '<span class="traitor-hero-mode-pill" data-secret-mode-badge>🕶️ Gizli Mod</span>' : ''}
          <div class="traitor-result-emoji" aria-hidden="true">${heroMeta.emoji}</div>
          <h2 class="traitor-result-title">${esc(res.title || heroMeta.title)}</h2>
          <p class="traitor-result-reason">${esc(res.reason)}</p>
        </section>

        <section class="card">
          <div class="section-head-row">
            <h3 class="section-title">Gizli Kelimeler</h3>
            ${wordSourceLabel ? `<span class="badge" data-word-group-badge>${esc(wordSourceLabel)}</span>` : ''}
          </div>
          <div class="traitor-words-reveal">
            <div class="traitor-word-tile tile-normal">
              <span>Normal Kelime (Masumlar)</span>
              <b>${esc(res.wordInfo.normalWord)}</b>
            </div>
            <div class="traitor-word-tile tile-traitor">
              <span>Hain Kelimesi (Hainler)</span>
              <b>${esc(res.wordInfo.traitorWord)}</b>
            </div>
          </div>
        </section>

        <div class="row-2">
          <section class="card">
            <h3 class="section-title">Elenen Oyuncular</h3>
            ${res.eliminated.length > 0 ? `
              <div class="traitor-chip-list">
                ${res.eliminated.map((p) => `
                  <span class="traitor-role-pill ${p.role === TRAITOR_ROLE.TRAITOR ? 'pill-traitor' : 'pill-innocent'}">
                    ${p.role === TRAITOR_ROLE.TRAITOR ? '🕵️' : '🛡️'} ${esc(p.name)} (${p.role === TRAITOR_ROLE.TRAITOR ? 'Hain' : 'Masum'})
                  </span>
                `).join('')}
              </div>
            ` : `<p class="muted small" style="margin:0;">Kimse elenmedi (Beraberlik).</p>`}
          </section>

          <section class="card">
            <h3 class="section-title">Hainler</h3>
            <div class="traitor-chip-list">
              ${res.traitors.map((t) => `<span class="traitor-role-pill pill-traitor">🕵️ ${esc(t.name)}</span>`).join('')}
            </div>
          </section>
        </div>

        <section class="card">
          <h3 class="section-title">Oyuncu Rolleri ve Alınan Oylar</h3>
          <div class="table-wrap">
            <table class="turn-table traitor-result-table">
              <thead>
                <tr>
                  <th>Oyuncu</th>
                  <th>Rol</th>
                  <th>1. Tur</th>
                  ${hasR2 ? '<th>2. Tur</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${res.players.map((p) => `
                  <tr>
                    <td>
                      ${esc(p.name)}
                      ${p.isEliminated ? '<span class="traitor-role-pill pill-eliminated" style="margin-left:4px;">Elendi</span>' : ''}
                    </td>
                    <td>
                      <span class="traitor-role-pill ${p.role === TRAITOR_ROLE.TRAITOR ? 'pill-traitor' : 'pill-innocent'}">
                        ${p.role === TRAITOR_ROLE.TRAITOR ? 'Hain' : 'Masum'}
                      </span>
                    </td>
                    <td><b>${p.round1VotesReceived}</b></td>
                    ${hasR2 ? `<td><b>${p.round2VotesReceived == null ? '—' : p.round2VotesReceived}</b></td>` : ''}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <h3 class="section-title">1. Oylama Sonuçları</h3>
          ${tallyListHTML(res.round1.tally, res.round1.topIds, {
            highlightLabel: res.round1.hadTie ? 'Eşitlik' : 'En Çok Oy',
          })}
        </section>

        ${hasR2 ? `
          <section class="card">
            <h3 class="section-title">2. Oylama Sonuçları</h3>
            ${tallyListHTML(res.round2.tally, res.round2.topIds, {
              highlightLabel: res.round2.hadTie ? 'Eşitlik' : 'En Çok Oy',
            })}
          </section>
        ` : ''}

        <div class="bottom-actions sticky-actions">
          <button type="button" class="btn btn-secondary btn-lg" data-action="exit-menu">Çıkış</button>
          <button type="button" class="btn btn-traitor btn-lg" data-action="replay">🔄 Yeniden Oyna</button>
        </div>
      </div>`;

    view.querySelector('[data-action="exit-menu"]').addEventListener('click', () => {
      clearActiveTraitorSession();
      navigate('menu');
    });

    view.querySelector('[data-action="replay"]').addEventListener('click', () => {
      openReplayModal(res);
    });
  };

  const render = () => {
    const pub = game.getPublicState();
    switch (pub.phase) {
      case TRAITOR_PHASE.REVEAL:
        renderReveal(pub);
        break;
      case TRAITOR_PHASE.SPEAKING:
        renderSpeaking(pub);
        break;
      case TRAITOR_PHASE.VOTING_1:
      case TRAITOR_PHASE.VOTING_2:
        renderVoting(pub);
        break;
      case TRAITOR_PHASE.TIE_NOTICE:
        renderTieNotice(pub);
        break;
      case TRAITOR_PHASE.FINISHED:
        renderFinished();
        break;
      default:
        navigate('traitorsetup');
    }
  };

  render();

  return () => {
    if (stopConfetti) {
      stopConfetti();
      stopConfetti = null;
    }
  };
}
