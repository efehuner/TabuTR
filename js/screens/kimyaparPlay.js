/** Kim Yapar? – Oyun akışı ekranı: Soru, Sırayla Oylama, Sonucu Aç, Tur Sonucu ve Oyun Sonu. */
import { navigate } from '../router.js';
import { confirmDialog, openModal, toast } from '../ui.js';
import {
  getSettings,
  getKimyaparSettings,
  saveKimyaparSettings,
  addCustomKimyaparQuestion,
  getAllKimyaparQuestions,
  getCustomKimyaparQuestions,
  getSeenKimyaparQuestions,
  markSeenKimyaparQuestions,
  getActiveKimyaparSession,
  saveActiveKimyaparSession,
  clearActiveKimyaparSession,
} from '../storage.js';
import {
  KIMYAPAR_CATEGORIES,
  KIMYAPAR_CATEGORY_MAP,
  getQuestionsForCategories,
} from '../data/kimyaparData.js';
import { KIMYAPAR_ROUND_OPTIONS } from '../config.js';
import {
  KimyaparGame,
  KIMYAPAR_PHASE,
  validateKimyaparSetup,
} from '../kimyaparGame.js';
import { esc } from '../utils.js';
import { launchConfetti } from '../confetti.js';
import { playGameOver, vibrate } from '../sound.js';

const MAX_QUESTION = 220;

function topbarHTML(title, pillText = '') {
  return `
    <header class="topbar">
      <button class="btn btn-ghost back-btn" type="button" data-action="quit">✕ Çıkış</button>
      <h1 class="topbar-title">${esc(title)}</h1>
      <div class="topbar-extra">${pillText ? `<span class="ky-pill ky-pill-rose">${esc(pillText)}</span>` : ''}</div>
    </header>`;
}

function categoryMeta(catId) {
  if (catId === 'custom') {
    return { icon: '✏️', name: 'Özel Soru' };
  }
  const found = KIMYAPAR_CATEGORY_MAP[catId];
  if (found) return { icon: found.icon || '🎯', name: found.name };
  return { icon: '👉', name: 'Genel' };
}

function roundPillText(pub) {
  if (pub.isUnlimited) return `Tur ${pub.roundNumber} · Sınırsız`;
  return `Tur ${pub.roundNumber} / ${pub.totalRounds}`;
}

export function renderKimyaparPlay(view, { game: passedGame } = {}) {
  let game = passedGame;
  if (!game) {
    const snap = getActiveKimyaparSession();
    if (snap) {
      try {
        game = KimyaparGame.fromJSON(snap);
      } catch {
        clearActiveKimyaparSession();
      }
    }
  }
  if (!game) {
    navigate('kimyaparsetup');
    return;
  }

  let currentBallot = null;
  let selectedCandidateId = null;
  let lastCelebratedRound = null;
  let celebratedFinish = false;
  let stopConfetti = null;

  const persistSession = () => {
    const usedIds = game.getUsedQuestionIds();
    if (usedIds.length) markSeenKimyaparQuestions(usedIds);
    saveActiveKimyaparSession(game.toJSON());
  };

  const confirmQuit = async () => {
    const ok = await confirmDialog({
      title: 'Oyundan Çık',
      message: 'Devam eden Kim Yapar? oyunu sonlandırılacak ve ana menüye dönülecek. Emin misiniz?',
      confirmLabel: 'Oyundan Çık',
      danger: true,
    });
    if (ok) {
      currentBallot = null;
      selectedCandidateId = null;
      clearActiveKimyaparSession();
      navigate('menu');
    }
  };

  const confirmFinishEarly = async () => {
    const ok = await confirmDialog({
      title: 'Oyunu Bitir',
      message: 'Oyun şimdi sonlandırılacak ve gecenin unvanları ile özet ekranı açılacak. Emin misiniz?',
      confirmLabel: 'Özeti Gör',
    });
    if (ok) {
      game.finishEarly();
      persistSession();
      render();
    }
  };

  const openAddQuestionModal = () => {
    const body = document.createElement('div');
    body.className = 'ky-modal-form';
    body.innerHTML = `
      <p class="small muted" style="margin:0;">Yeni sorunuz kaydedilir ve isterseniz hemen bu turda ekrana getirilir.</p>
      <textarea data-new-q-text maxlength="${MAX_QUESTION}" placeholder="Örn: Bir adaya düşse ilk gün hindistan cevizi kırmayı kim becerir?" aria-label="Özel soru metni"></textarea>
      <label class="radio">
        <input type="checkbox" data-use-now checked />
        <span>Hemen bu turda bu soruyu sor</span>
      </label>
    `;

    const modal = openModal({
      title: '➕ Özel Soru Ekle',
      body,
      actions: [
        { label: 'Vazgeç', kind: 'btn-secondary' },
        {
          label: 'Kaydet',
          kind: 'btn-kimyapar',
          keepOpen: true,
          onClick: (close) => {
            const textarea = body.querySelector('[data-new-q-text]');
            const useNow = Boolean(body.querySelector('[data-use-now]')?.checked);
            const created = addCustomKimyaparQuestion(textarea?.value || '');
            if (!created) {
              toast('Soru metni boş olamaz.', 'error');
              textarea?.focus();
              return false;
            }
            game.injectQuestion(created, { useNow });
            persistSession();
            close();
            toast(useNow ? 'Soru eklendi ve ekrana yüklendi!' : 'Soru havuza eklendi!', 'success');
            render();
            return true;
          },
        },
      ],
    });

    setTimeout(() => body.querySelector('[data-new-q-text]')?.focus(), 60);
    return modal;
  };

  const openReplayModal = () => {
    const saved = getKimyaparSettings();
    const samePlayers = game.getPublicState().players.map((p) => ({ id: p.id, name: p.name }));
    const draft = {
      selectedCategories: Array.isArray(saved.selectedCategories) ? [...saved.selectedCategories] : ['all'],
      totalRounds: saved.totalRounds,
      hideVoters: Boolean(saved.hideVoters),
      allowSelfVote: saved.allowSelfVote !== false,
    };
    const allSelectableIds = [...KIMYAPAR_CATEGORIES.map((c) => c.id), 'custom'];

    const body = document.createElement('div');
    body.className = 'ky-replay-modal';

    const renderBody = () => {
      const allQs = getAllKimyaparQuestions();
      const customCount = getCustomKimyaparQuestions().length;
      const selectedQs = getQuestionsForCategories(allQs, draft.selectedCategories);
      const validation = validateKimyaparSetup({
        players: samePlayers,
        questions: selectedQs,
        totalRounds: draft.totalRounds,
      });
      const allOn = !draft.selectedCategories.length || draft.selectedCategories.includes('all');

      body.innerHTML = `
        <div>
          <span class="section-title" style="display:block;margin-bottom:6px;">Oyuncular (${samePlayers.length})</span>
          <div class="traitor-chip-list">
            ${samePlayers.map((p, idx) => `<span class="badge">${idx + 1}. ${esc(p.name)}</span>`).join('')}
          </div>
        </div>

        <div class="setting setting-col" style="border-top:none;padding-top:0;">
          <div class="setting-text"><label>Kategoriler (${selectedQs.length} soru)</label></div>
          <div class="diff-filter-row">
            <button type="button" class="diff-chip ${allOn ? 'active' : ''}" data-rp-cat="all">🎲 Tümü</button>
            ${KIMYAPAR_CATEGORIES.map((c) => `
              <button type="button" class="diff-chip ${!allOn && draft.selectedCategories.includes(c.id) ? 'active' : ''}" data-rp-cat="${esc(c.id)}">
                ${esc(c.icon || '')} ${esc(c.name)}
              </button>
            `).join('')}
            <button type="button" class="diff-chip ${!allOn && draft.selectedCategories.includes('custom') ? 'active' : ''}" data-rp-cat="custom">
              ✏️ Özel (${customCount})
            </button>
          </div>
        </div>

        <div class="setting setting-col">
          <div class="setting-text"><label>Tur Sayısı</label></div>
          <div class="ky-round-grid">
            ${KIMYAPAR_ROUND_OPTIONS.map((r) => `
              <button type="button" class="ky-choice-btn ${draft.totalRounds === r ? 'active' : ''}" data-rp-round="${r}">
                <span>${r === 0 ? '∞' : r}</span>
                <small>${r === 0 ? 'Sınırsız' : 'Tur'}</small>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setting">
          <div class="setting-text">
            <label for="ky-rp-hide">🕶️ Oyları Gizle (Anonim)</label>
            <small>Kimin kime oy verdiği gizli kalır.</small>
          </div>
          <label class="switch">
            <input type="checkbox" id="ky-rp-hide" data-rp-hide ${draft.hideVoters ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>

        <div class="setting">
          <div class="setting-text">
            <label for="ky-rp-self">🙋 Kendine Oy Verilebilir</label>
            <small>Oyuncular kendilerine de oy verebilir.</small>
          </div>
          <label class="switch">
            <input type="checkbox" id="ky-rp-self" data-rp-self ${draft.allowSelfVote ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>

        ${!validation.ok ? `<div class="ky-validation-warn" role="alert">⚠️ ${esc(validation.error)}</div>` : ''}

        <button type="button" class="btn btn-ghost btn-sm" data-rp-open-setup>⚙️ Oyuncuları / Tüm Ayarları Düzenle</button>
      `;

      body.querySelectorAll('[data-rp-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.rpCat;
          if (id === 'all') {
            draft.selectedCategories = ['all'];
          } else if (allOn) {
            draft.selectedCategories = [id];
          } else if (draft.selectedCategories.includes(id)) {
            const next = draft.selectedCategories.filter((x) => x !== id);
            draft.selectedCategories = next.length ? next : ['all'];
          } else {
            const next = [...draft.selectedCategories, id];
            draft.selectedCategories = next.length >= allSelectableIds.length ? ['all'] : next;
          }
          renderBody();
        });
      });

      body.querySelectorAll('[data-rp-round]').forEach((btn) => {
        btn.addEventListener('click', () => {
          draft.totalRounds = Number(btn.dataset.rpRound);
          renderBody();
        });
      });

      body.querySelector('[data-rp-hide]')?.addEventListener('change', (e) => {
        draft.hideVoters = Boolean(e.target.checked);
      });

      body.querySelector('[data-rp-self]')?.addEventListener('change', (e) => {
        draft.allowSelfVote = Boolean(e.target.checked);
      });

      body.querySelector('[data-rp-open-setup]')?.addEventListener('click', () => {
        modal.close();
        clearActiveKimyaparSession();
        navigate('kimyaparsetup');
      });
    };

    const modal = openModal({
      title: '🔄 Yeniden Oyna',
      body,
      actions: [
        { label: 'Vazgeç', kind: 'btn-secondary' },
        {
          label: '👉 Yeni Oyunu Başlat',
          kind: 'btn-kimyapar',
          keepOpen: true,
          onClick: (close) => {
            const questions = getQuestionsForCategories(getAllKimyaparQuestions(), draft.selectedCategories);
            const validation = validateKimyaparSetup({
              players: samePlayers,
              questions,
              totalRounds: draft.totalRounds,
            });
            if (!validation.ok) {
              toast(validation.error, 'error');
              return false;
            }
            saveKimyaparSettings(draft);
            const seenSet = new Set(getSeenKimyaparQuestions());
            for (const qid of game.getUsedQuestionIds()) seenSet.add(qid);

            clearActiveKimyaparSession();
            const nextGame = new KimyaparGame({
              players: samePlayers,
              questions,
              seenQuestionIds: [...seenSet],
              totalRounds: draft.totalRounds,
              hideVoters: Boolean(draft.hideVoters),
              allowSelfVote: Boolean(draft.allowSelfVote),
            });
            const nextUsed = nextGame.getUsedQuestionIds();
            if (nextUsed.length) markSeenKimyaparQuestions(nextUsed);
            saveActiveKimyaparSession(nextGame.toJSON());
            close();
            navigate('kimyaparplay', { game: nextGame });
            return true;
          },
        },
      ],
    });

    renderBody();
  };

  const renderQuestion = (pub) => {
    const q = pub.currentQuestion;
    const cat = categoryMeta(q?.category);

    view.innerHTML = `
      ${topbarHTML('Kim Yapar?', roundPillText(pub))}
      <div class="ky-stage" data-phase="ky-question">
        <section class="ky-question-card">
          <span class="ky-cat-pill">${esc(cat.icon)} ${esc(cat.name)}</span>
          <h2 class="ky-question-text">${esc(q?.text || 'Soru yükleniyor...')}</h2>
          <p class="ky-question-sub">
            ${pub.hideVoters ? '🕶️ Anonim Oylama' : '👀 Açık Oylama'} · ${pub.allowSelfVote ? 'Kendine oy serbest' : 'Kendine oy yok'}
          </p>
        </section>

        <div class="ky-question-actions">
          <button type="button" class="btn btn-kimyapar btn-lg" data-action="start-voting">
            🗳️ Oylamayı Başlat
          </button>

          <div class="ky-question-actions-row">
            <button type="button" class="btn btn-secondary" data-action="swap-question" ${pub.canSwapQuestion ? '' : 'disabled'}>
              🔄 Soruyu Değiştir
            </button>
            <button type="button" class="btn btn-secondary" data-action="add-question">
              ➕ Soru Ekle
            </button>
          </div>

          ${pub.completedRounds >= 1 ? `
            <button type="button" class="btn btn-ghost" data-action="finish-early">
              🏁 Oyunu Bitir &amp; Özeti Gör
            </button>
          ` : ''}
        </div>
      </div>`;

    view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
    view.querySelector('[data-action="start-voting"]').addEventListener('click', () => {
      currentBallot = null;
      selectedCandidateId = null;
      game.startVoting();
      persistSession();
      render();
    });
    view.querySelector('[data-action="swap-question"]').addEventListener('click', () => {
      if (!pub.canSwapQuestion) return;
      game.swapQuestion();
      persistSession();
      render();
    });
    view.querySelector('[data-action="add-question"]').addEventListener('click', openAddQuestionModal);
    view.querySelector('[data-action="finish-early"]')?.addEventListener('click', confirmFinishEarly);
  };

  const renderVoting = (pub) => {
    const v = pub.voting;
    const voter = v.currentVoter || pub.players[v.voterIndex];

    if (!currentBallot) {
      // KESİN GİZLİLİK: Devir ekranında önceki oylar hiçbir şekilde DOM'a yazılmaz.
      view.innerHTML = `
        ${topbarHTML('Gizli Oylama', `Oy ${v.voterIndex + 1} / ${v.totalVoters}`)}
        <div class="ky-stage">
          <section class="ky-handoff-card" data-phase="ky-vote-handoff">
            <div class="ky-handoff-icon" aria-hidden="true">🗳️</div>
            <span class="ky-handoff-kicker">${esc(roundPillText(pub))}</span>
            <div class="ky-handoff-name">${esc(voter?.name || '')}</div>
            <p class="ky-handoff-note">
              Telefonu sadece <b>${esc(voter?.name || '')}</b> görsün. Kimse ekrana bakmıyorken dokunun.
            </p>
            <button type="button" class="btn btn-kimyapar btn-lg" data-action="open-ballot">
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
      ${topbarHTML('Gizli Oylama', `Oy ${currentBallot.voterIndex + 1} / ${currentBallot.totalVoters}`)}
      <div class="ky-stage" data-phase="ky-vote-ballot">
        <section class="card">
          <div class="ky-ballot-question">${esc(currentBallot.question?.text || pub.currentQuestion?.text || '')}</div>

          <div class="section-head-row" style="margin-bottom:6px;">
            <h3 class="section-title">${esc(currentBallot.voter.name)} oy kullanıyor</h3>
            <span class="badge">${pub.hideVoters ? '🕶️ Anonim' : '👀 Açık'}</span>
          </div>
          <p class="hint" style="margin-top:0;margin-bottom:12px;">
            ${pub.allowSelfVote ? 'Kendine de oy verebilirsin.' : 'Kendine oy veremezsin.'}
          </p>

          <div class="ky-ballot-list" role="radiogroup" aria-label="Oy verilecek oyuncular">
            ${currentBallot.candidates.map((c) => {
              const sel = selectedCandidateId === c.id;
              return `
                <button type="button" role="radio" aria-checked="${sel}" class="ky-candidate-btn ${sel ? 'selected' : ''}" data-candidate-id="${esc(c.id)}">
                  <span>${esc(c.name)}</span>
                  <span class="ky-radio-dot" aria-hidden="true">✓</span>
                </button>`;
            }).join('')}
          </div>
        </section>

        <div class="sticky-actions">
          <button type="button" class="btn btn-kimyapar btn-lg" style="width:100%;" data-action="cast-vote" ${selectedCandidateId ? '' : 'disabled'}>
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

  const renderRevealReady = (pub) => {
    view.innerHTML = `
      ${topbarHTML('Oylama Tamamlandı', roundPillText(pub))}
      <div class="ky-stage">
        <section class="ky-handoff-card" data-phase="ky-reveal-ready">
          <div class="ky-handoff-icon" aria-hidden="true">🎉</div>
          <span class="ky-handoff-kicker">Tüm Oylar Alındı</span>
          <div class="ky-handoff-name">🎉 Herkes Oy Verdi!</div>
          <p class="ky-handoff-note">
            Telefonu masaya / ortaya koyun. Hazırsanız sonuçları açın!
          </p>
          <button type="button" class="btn btn-kimyapar btn-lg" data-action="reveal-result">
            👀 Sonuçları Aç
          </button>
        </section>
      </div>`;

    view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
    view.querySelector('[data-action="reveal-result"]').addEventListener('click', () => {
      game.revealRoundResult();
      persistSession();
      render();
    });
  };

  const renderRoundResult = (pub) => {
    const rr = pub.currentRoundResult;
    if (!rr) {
      renderQuestion(pub);
      return;
    }

    const appSettings = getSettings();
    const roundKey = `${pub.sessionId}:${rr.roundNumber}`;
    if (lastCelebratedRound !== roundKey) {
      lastCelebratedRound = roundKey;
      if (appSettings.soundAlerts || appSettings.endSound) playGameOver();
      if (appSettings.vibration) vibrate([80, 40, 80]);
      if (stopConfetti) stopConfetti();
      stopConfetti = launchConfetti();
    }

    const isLastRound = !pub.isUnlimited && pub.completedRounds >= pub.totalRounds;
    const maxVotes = Math.max(1, rr.maxVotes || 0);
    const topSet = new Set(rr.topIds || []);
    const heroCls = rr.isUnanimous ? 'is-unanimous' : (rr.isTie ? 'is-tie' : '');
    const kickerText = rr.isUnanimous
      ? '🎯 Oybirliğiyle Seçildi!'
      : (rr.isTie ? '⚖️ Ortak Seçilenler!' : '👑 Seçilen Kişi');

    view.innerHTML = `
      ${topbarHTML('Tur Sonucu', roundPillText(pub))}
      <div class="ky-stage" data-phase="ky-round-result">
        <section class="ky-result-hero ${heroCls}">
          <span class="ky-result-kicker">${kickerText}</span>
          <p class="ky-result-question">${esc(rr.question?.text || '')}</p>
          <div class="ky-result-winners">
            ${(rr.topPlayers || []).map((p, idx) => `
              ${idx > 0 ? '<span class="ky-winner-sep">&amp;</span>' : ''}
              <span class="ky-winner-name">${esc(p.name)}</span>
            `).join('')}
          </div>
          <div class="ky-result-votes">${rr.maxVotes} oy aldı</div>
        </section>

        <section class="card">
          <div class="section-head-row">
            <h3 class="section-title">Oy Dağılımı</h3>
            <span class="badge">${rr.totalVotes || pub.players.length} toplam oy</span>
          </div>

          ${pub.hideVoters ? `
            <div class="ky-anon-badge" data-anon-badge>🕶️ Anonim Oylama · Kim kime oy verdi gizli</div>
          ` : ''}

          <div class="ky-tally-list">
            ${(rr.tally || []).map((row) => {
              const isTop = topSet.has(row.id) && row.votes > 0;
              const pct = row.votes > 0 ? Math.round((row.votes / maxVotes) * 100) : 0;
              const showVoters = !pub.hideVoters && Array.isArray(row.voters) && row.voters.length > 0;
              return `
                <div class="ky-tally-row ${isTop ? 'is-top' : ''}">
                  <div class="ky-tally-head">
                    <span class="ky-tally-name">
                      ${esc(row.name)}
                      ${isTop ? `<span class="badge badge-warn">${rr.isTie ? 'Ortak' : 'Lider'}</span>` : ''}
                    </span>
                    <span class="ky-tally-votes">${row.votes} oy</span>
                  </div>
                  <div class="ky-tally-track" aria-hidden="true">
                    <div class="ky-tally-fill" style="width: ${pct}%"></div>
                  </div>
                  ${showVoters ? `
                    <div class="ky-voters-line">Oy verenler: ${row.voters.map((voter) => esc(voter.name)).join(', ')}</div>
                  ` : ''}
                </div>`;
            }).join('')}
          </div>
        </section>

        <div class="sticky-actions" style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="btn btn-kimyapar btn-lg" style="width:100%;" data-action="next-round">
            ${isLastRound ? '🏆 Oyun Özetini Gör' : 'Sıradaki Soru →'}
          </button>
          ${!isLastRound && pub.completedRounds >= 1 ? `
            <button type="button" class="btn btn-ghost" style="width:100%;" data-action="finish-early">
              🏁 Oyunu Bitir
            </button>
          ` : ''}
        </div>
      </div>`;

    view.querySelector('[data-action="quit"]').addEventListener('click', confirmQuit);
    view.querySelector('[data-action="next-round"]').addEventListener('click', () => {
      game.nextRound();
      persistSession();
      render();
    });
    view.querySelector('[data-action="finish-early"]')?.addEventListener('click', confirmFinishEarly);
  };

  const renderFinished = (pub) => {
    const summary = pub.summary || game.getSummary();
    if (!summary) return;

    const appSettings = getSettings();
    if (!celebratedFinish) {
      celebratedFinish = true;
      if (appSettings.soundAlerts || appSettings.endSound) playGameOver();
      if (appSettings.vibration) vibrate([120, 60, 120]);
      if (stopConfetti) stopConfetti();
      stopConfetti = launchConfetti();
    }

    const sortedPlayers = [...(summary.players || [])].sort(
      (a, b) => (b.timesSelected - a.timesSelected) || (b.totalVotesReceived - a.totalVotesReceived),
    );

    view.innerHTML = `
      <header class="topbar">
        <span></span>
        <h1 class="topbar-title">Oyun Sonu</h1>
        <div class="topbar-extra"></div>
      </header>

      <div class="ky-stage" data-phase="ky-finished">
        <section class="ky-result-hero">
          <div style="font-size:2.8rem;line-height:1;" aria-hidden="true">🏆</div>
          <h2 style="font-size:clamp(1.7rem,7.5vw,2.3rem);font-weight:800;">Oyun Bitti!</h2>
          <p class="ky-result-question">
            ${summary.completedRounds} tur oynandı · ${summary.totalVotes} toplam oy kullanıldı
            ${summary.hideVoters ? ' · 🕶️ Anonim' : ''}
          </p>
        </section>

        ${(summary.awards || []).length > 0 ? `
          <section class="card">
            <h3 class="section-title">🏅 Gecenin Unvanları</h3>
            <div class="ky-awards-grid">
              ${summary.awards.map((a) => `
                <article class="ky-award-card">
                  <div class="ky-award-head">
                    <span class="ky-award-icon" aria-hidden="true">${esc(a.icon || '🏅')}</span>
                    <span class="ky-award-title">${esc(a.title)}</span>
                  </div>
                  <div class="ky-award-winners">
                    ${(a.winners || []).map((w) => `<span class="ky-award-pill">${esc(w.name)}</span>`).join('')}
                  </div>
                  ${a.detail ? `<span class="ky-award-detail">${esc(a.detail)}</span>` : ''}
                </article>
              `).join('')}
            </div>
          </section>
        ` : ''}

        <section class="card">
          <h3 class="section-title">📊 Oyuncu İstatistikleri</h3>
          <div class="table-wrap">
            <table class="turn-table">
              <thead>
                <tr>
                  <th style="text-align:left;">Oyuncu</th>
                  <th>Seçilme</th>
                  <th>Toplam Oy</th>
                </tr>
              </thead>
              <tbody>
                ${sortedPlayers.map((p) => `
                  <tr>
                    <td style="text-align:left;font-weight:700;">${esc(p.name)}</td>
                    <td><b>${p.timesSelected}</b></td>
                    <td><b>${p.totalVotesReceived}</b></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        ${(summary.rounds || []).length > 0 ? `
          <section class="card">
            <h3 class="section-title">📜 Tur Özeti</h3>
            <div class="ky-round-summary-list">
              ${summary.rounds.map((r) => {
                const winnerNames = (r.topPlayers || []).map((p) => p.name).join(', ');
                return `
                  <div class="ky-round-summary-item">
                    <div class="ky-round-summary-q"><b>${r.roundNumber}.</b> ${esc(r.question?.text || '')}</div>
                    <div class="ky-round-summary-meta">
                      <span>👑 <b>${esc(winnerNames)}</b> (${r.maxVotes} oy)</span>
                      <span>
                        ${r.isUnanimous ? '<span class="badge badge-ok">Oybirliği</span>' : ''}
                        ${r.isTie ? '<span class="badge badge-warn">Eşitlik</span>' : ''}
                      </span>
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </section>
        ` : ''}

        <div class="bottom-actions sticky-actions">
          <button type="button" class="btn btn-secondary btn-lg" data-action="exit-menu">Çıkış</button>
          <button type="button" class="btn btn-kimyapar btn-lg" data-action="replay">🔄 Yeniden Oyna</button>
        </div>
      </div>`;

    view.querySelector('[data-action="exit-menu"]').addEventListener('click', () => {
      clearActiveKimyaparSession();
      navigate('menu');
    });
    view.querySelector('[data-action="replay"]').addEventListener('click', openReplayModal);
  };

  const render = () => {
    const pub = game.getPublicState();
    switch (pub.phase) {
      case KIMYAPAR_PHASE.QUESTION:
        renderQuestion(pub);
        break;
      case KIMYAPAR_PHASE.VOTING:
        renderVoting(pub);
        break;
      case KIMYAPAR_PHASE.REVEAL_READY:
        renderRevealReady(pub);
        break;
      case KIMYAPAR_PHASE.ROUND_RESULT:
        renderRoundResult(pub);
        break;
      case KIMYAPAR_PHASE.FINISHED:
        renderFinished(pub);
        break;
      default:
        navigate('kimyaparsetup');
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
