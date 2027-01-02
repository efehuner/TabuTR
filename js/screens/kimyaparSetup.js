/** Kim Yapar? – Kurulum ekranı: oyuncular, kategoriler, özel sorular, oyun ayarları ve özet. */
import { navigate } from '../router.js';
import { headerHTML, toast, alertDialog } from '../ui.js';
import {
  getKimyaparPlayers,
  saveKimyaparPlayers,
  getKimyaparSettings,
  saveKimyaparSettings,
  getCustomKimyaparQuestions,
  addCustomKimyaparQuestion,
  deleteCustomKimyaparQuestion,
  getAllKimyaparQuestions,
  getSeenKimyaparQuestions,
  markSeenKimyaparQuestions,
  getActiveKimyaparSession,
  saveActiveKimyaparSession,
  clearActiveKimyaparSession,
} from '../storage.js';
import {
  KIMYAPAR_CATEGORIES,
  getBuiltInKimyaparQuestions,
  getQuestionsForCategories,
} from '../data/kimyaparData.js';
import {
  KIMYAPAR_MIN_PLAYERS,
  KIMYAPAR_ROUND_OPTIONS,
} from '../config.js';
import {
  KimyaparGame,
  KIMYAPAR_PHASE,
  validateKimyaparSetup,
} from '../kimyaparGame.js';
import { esc, uid } from '../utils.js';

const MAX_NAME = 24;
const MAX_QUESTION = 220;

const PHASE_LABELS = {
  [KIMYAPAR_PHASE.QUESTION]: 'Soru Ekranı',
  [KIMYAPAR_PHASE.VOTING]: 'Oylama',
  [KIMYAPAR_PHASE.REVEAL_READY]: 'Sonuç Bekleniyor',
  [KIMYAPAR_PHASE.ROUND_RESULT]: 'Tur Sonucu',
  [KIMYAPAR_PHASE.FINISHED]: 'Tamamlandı',
};

function formatNum(n) {
  return Number(n || 0).toLocaleString('tr-TR');
}

function roundLabel(r) {
  return r === 0 ? 'Sınırsız' : `${r} Tur`;
}

export function renderKimyaparSetup(view) {
  let players = getKimyaparPlayers();
  const settings = getKimyaparSettings();
  let customQuestions = getCustomKimyaparQuestions();
  const builtInQuestions = getBuiltInKimyaparQuestions();
  let editingId = null;

  const builtInCountMap = {};
  for (const cat of KIMYAPAR_CATEGORIES) builtInCountMap[cat.id] = 0;
  for (const q of builtInQuestions) {
    if (Object.prototype.hasOwnProperty.call(builtInCountMap, q.category)) {
      builtInCountMap[q.category] += 1;
    }
  }

  const allSelectableCategoryIds = [...KIMYAPAR_CATEGORIES.map((c) => c.id), 'custom'];

  const isAllSelected = () =>
    !Array.isArray(settings.selectedCategories)
    || settings.selectedCategories.length === 0
    || settings.selectedCategories.includes('all');

  const persistPlayers = () => {
    saveKimyaparPlayers(players);
  };

  const persistSettings = () => {
    saveKimyaparSettings(settings);
  };

  const getAllQuestions = () => [...customQuestions, ...builtInQuestions];
  const getSelectedQuestions = () =>
    getQuestionsForCategories(getAllQuestions(), settings.selectedCategories);

  const activeSession = getActiveKimyaparSession();
  const hasUnfinishedSession = Boolean(
    activeSession
    && activeSession.phase
    && activeSession.phase !== KIMYAPAR_PHASE.FINISHED
    && Array.isArray(activeSession.players)
    && activeSession.players.length >= KIMYAPAR_MIN_PLAYERS,
  );

  view.innerHTML = `
    ${headerHTML('👉 Kim Yapar?', { back: true })}
    <div class="container narrow">
      ${hasUnfinishedSession ? `
        <section class="card ky-resume-banner" data-resume-banner>
          <div class="ky-resume-head">
            <span class="ky-resume-title">👉 Devam Eden Oyun Var</span>
            <span class="badge">${activeSession.players.length} Oyuncu · ${esc(PHASE_LABELS[activeSession.phase] || 'Devam Ediyor')}</span>
          </div>
          <p class="ky-resume-meta">Yarım kalan oturuma kaldığınız yerden devam edebilirsiniz.</p>
          <div class="ky-resume-actions">
            <button type="button" class="btn btn-kimyapar" data-action="resume">▶ Oyuna Devam Et</button>
            <button type="button" class="btn btn-secondary" data-action="discard-session">Vazgeç</button>
          </div>
        </section>
      ` : ''}

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Oyuncular</h3>
          <span class="badge" data-player-badge></span>
        </div>

        <form class="ky-add-form" data-ky-add-form autocomplete="off">
          <input name="player" maxlength="${MAX_NAME}" placeholder="Oyuncu adı ekle..." aria-label="Oyuncu adı" />
          <button class="btn btn-kimyapar" type="submit">Ekle</button>
        </form>

        <ul class="ky-player-list" data-player-list></ul>
        <p class="empty-players hidden" data-player-empty>
          Henüz oyuncu eklenmedi. Başlamak için en az ${KIMYAPAR_MIN_PLAYERS} oyuncu ekleyin.
        </p>
        <p class="hint small muted">Aynı isimde birden fazla oyuncu eklenebilir; her oyuncu benzersiz kimlikle takip edilir.</p>
      </section>

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Kategoriler</h3>
          <span class="badge" data-pool-badge></span>
        </div>

        <button type="button" class="ky-cat-card ky-cat-all" data-kcat="all" aria-pressed="false" style="--set-accent: #db2777">
          <div class="ky-cat-top">
            <span class="ky-cat-icon">🎲</span>
            <span class="ky-cat-name">Tümü</span>
            <span class="set-check" aria-hidden="true">✓</span>
          </div>
          <span class="ky-cat-desc">Tüm yerleşik kategoriler ve özel sorularınız karışık gelir.</span>
          <span class="ky-cat-count" data-all-count></span>
        </button>

        <div class="ky-cat-grid">
          ${KIMYAPAR_CATEGORIES.map((c) => `
            <button type="button" class="ky-cat-card" data-kcat="${esc(c.id)}" aria-pressed="false" style="--set-accent: ${esc(c.color || '#db2777')}">
              <div class="ky-cat-top">
                <span class="ky-cat-icon">${esc(c.icon || '🎯')}</span>
                <span class="ky-cat-name">${esc(c.name)}</span>
                <span class="set-check" aria-hidden="true">✓</span>
              </div>
              ${c.description ? `<span class="ky-cat-desc">${esc(c.description)}</span>` : ''}
              <span class="ky-cat-count">${formatNum(builtInCountMap[c.id] || 0)} soru</span>
            </button>
          `).join('')}

          <button type="button" class="ky-cat-card" data-kcat="custom" aria-pressed="false" style="--set-accent: #db2777">
            <div class="ky-cat-top">
              <span class="ky-cat-icon">✏️</span>
              <span class="ky-cat-name">Özel Sorularım</span>
              <span class="set-check" aria-hidden="true">✓</span>
            </div>
            <span class="ky-cat-desc">Kendi eklediğiniz sorularla oynayın veya karışıma dahil edin.</span>
            <span class="ky-cat-count" data-custom-cat-count></span>
          </button>
        </div>
      </section>

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">✏️ Özel Soru Ekle</h3>
          <span class="badge" data-custom-badge></span>
        </div>

        <form class="ky-add-form" data-ky-custom-form autocomplete="off">
          <input name="question" maxlength="${MAX_QUESTION}" placeholder="Örn: Zombi kıyametinde ilk kim elenir?" aria-label="Özel soru metni" />
          <button class="btn btn-kimyapar" type="submit">Ekle</button>
        </form>

        <ul class="ky-custom-list" data-custom-list></ul>
        <p class="empty-players hidden" data-custom-empty>
          Henüz özel soru eklemediniz. Yukarıdan hemen ekleyebilir ve sadece kendi sorularınızla bile oynayabilirsiniz.
        </p>
      </section>

      <section class="card">
        <h3 class="section-title">Oyun Ayarları</h3>

        <div class="setting setting-col" style="border-top:none;padding-top:0;">
          <div class="setting-text">
            <label>Tur Sayısı</label>
            <small>Her turda tek soru oylanır. Sınırsız modda istediğiniz zaman bitirebilirsiniz.</small>
          </div>
          <div class="ky-round-grid" role="radiogroup" aria-label="Tur sayısı">
            ${KIMYAPAR_ROUND_OPTIONS.map((r) => `
              <button type="button" role="radio" class="ky-choice-btn" data-kround="${r}">
                <span>${r === 0 ? '∞' : r}</span>
                <small>${r === 0 ? 'Sınırsız' : 'Tur'}</small>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setting">
          <div class="setting-text">
            <label for="ky-hide-voters">🕶️ Oyları Gizle (Anonim)</label>
            <small>Açıldığında kimin kaç oy aldığı görünür ama kimin kime oy verdiği gizli kalır.</small>
          </div>
          <label class="switch">
            <input type="checkbox" id="ky-hide-voters" data-khide ${settings.hideVoters ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>

        <div class="setting">
          <div class="setting-text">
            <label for="ky-allow-self">🙋 Kendine Oy Verilebilir</label>
            <small>Açıldığında oyuncular kendilerine de oy verebilir.</small>
          </div>
          <label class="switch">
            <input type="checkbox" id="ky-allow-self" data-kself ${settings.allowSelfVote !== false ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
      </section>

      <section class="card">
        <h3 class="section-title">Oyun Özeti</h3>
        <div class="ky-summary-grid">
          <div class="ky-summary-item">
            <span>Oyuncu Sayısı</span>
            <b data-sum-players>0</b>
          </div>
          <div class="ky-summary-item">
            <span>Soru Havuzu</span>
            <b data-sum-questions>0</b>
          </div>
          <div class="ky-summary-item">
            <span>Tur Sayısı</span>
            <b data-sum-rounds>10 Tur</b>
          </div>
          <div class="ky-summary-item">
            <span>Oylama Gizliliği</span>
            <b data-sum-privacy>Açık</b>
          </div>
        </div>
        <div class="ky-validation-warn hidden" data-setup-error role="alert"></div>
      </section>

      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">Geri</button>
        <button class="btn btn-kimyapar btn-lg" type="button" data-action="start">👉 Oyunu Başlat</button>
      </div>
    </div>`;

  const $ = (sel) => view.querySelector(sel);

  const renderPlayers = () => {
    const ul = $('[data-player-list]');
    const emptyEl = $('[data-player-empty]');
    const badge = $('[data-player-badge]');

    emptyEl.classList.toggle('hidden', players.length > 0);
    if (players.length < KIMYAPAR_MIN_PLAYERS) {
      badge.className = 'badge badge-warn';
      badge.textContent = `En az ${KIMYAPAR_MIN_PLAYERS} oyuncu (${players.length}/${KIMYAPAR_MIN_PLAYERS})`;
    } else {
      badge.className = 'badge badge-ok';
      badge.textContent = `${players.length} Oyuncu`;
    }

    ul.innerHTML = players.map((p, i) => {
      if (editingId === p.id) {
        return `
          <li class="ky-player-row" data-pid="${esc(p.id)}">
            <span class="ky-player-num">${i + 1}</span>
            <form class="ky-inline-edit" data-edit-form="${esc(p.id)}" autocomplete="off">
              <input name="editName" value="${esc(p.name)}" maxlength="${MAX_NAME}" aria-label="Oyuncu adını düzenle" />
              <button class="icon-btn" type="submit" aria-label="Kaydet">✓</button>
              <button class="icon-btn" type="button" data-cancel-edit aria-label="İptal">✕</button>
            </form>
          </li>`;
      }
      return `
        <li class="ky-player-row" data-pid="${esc(p.id)}">
          <span class="ky-player-num">${i + 1}</span>
          <span class="ky-player-name">${esc(p.name)}</span>
          <div class="ky-player-actions">
            <button class="icon-btn" type="button" data-move-up="${esc(p.id)}" ${i === 0 ? 'disabled' : ''} aria-label="${esc(p.name)} yukarı taşı">↑</button>
            <button class="icon-btn" type="button" data-move-down="${esc(p.id)}" ${i === players.length - 1 ? 'disabled' : ''} aria-label="${esc(p.name)} aşağı taşı">↓</button>
            <button class="icon-btn" type="button" data-edit-player="${esc(p.id)}" aria-label="${esc(p.name)} düzenle">✎</button>
            <button class="icon-btn danger" type="button" data-remove-player="${esc(p.id)}" aria-label="${esc(p.name)} sil">✕</button>
          </div>
        </li>`;
    }).join('');

    if (editingId) {
      const inp = ul.querySelector('input[name="editName"]');
      if (inp) {
        inp.focus();
        inp.select();
      }
    }
  };

  const renderCustomQuestions = () => {
    const ul = $('[data-custom-list]');
    const emptyEl = $('[data-custom-empty]');
    const badge = $('[data-custom-badge]');
    const catCount = $('[data-custom-cat-count]');

    emptyEl.classList.toggle('hidden', customQuestions.length > 0);
    badge.textContent = `${formatNum(customQuestions.length)} soru`;
    catCount.textContent = `${formatNum(customQuestions.length)} soru`;

    ul.innerHTML = customQuestions.map((q) => `
      <li class="ky-custom-item" data-qid="${esc(q.id)}">
        <span class="ky-custom-text">${esc(q.text)}</span>
        <button class="icon-btn danger" type="button" data-delete-custom="${esc(q.id)}" aria-label="Soruyu sil">✕</button>
      </li>
    `).join('');
  };

  const refreshUI = () => {
    const allQuestions = getAllQuestions();
    const selectedQuestions = getSelectedQuestions();
    const allOn = isAllSelected();

    $('[data-all-count]').textContent = `${formatNum(allQuestions.length)} soru`;
    $('[data-pool-badge]').textContent = `${formatNum(selectedQuestions.length)} soru seçili`;

    view.querySelectorAll('[data-kcat]').forEach((btn) => {
      const id = btn.dataset.kcat;
      const active = id === 'all' ? allOn : (!allOn && settings.selectedCategories.includes(id));
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    view.querySelectorAll('[data-kround]').forEach((btn) => {
      const r = Number(btn.dataset.kround);
      const on = r === settings.totalRounds;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });

    $('[data-khide]').checked = Boolean(settings.hideVoters);
    $('[data-kself]').checked = settings.allowSelfVote !== false;

    $('[data-sum-players]').textContent = String(players.length);
    $('[data-sum-questions]').textContent = `${formatNum(selectedQuestions.length)} Soru`;
    $('[data-sum-rounds]').textContent = roundLabel(settings.totalRounds);
    $('[data-sum-privacy]').textContent = settings.hideVoters ? 'Anonim' : 'Açık';

    const validation = validateKimyaparSetup({
      players,
      questions: selectedQuestions,
      totalRounds: settings.totalRounds,
    });
    const errEl = $('[data-setup-error]');
    if (!validation.ok) {
      errEl.textContent = `⚠️ ${validation.error}`;
      errEl.classList.remove('hidden');
    } else {
      errEl.textContent = '';
      errEl.classList.add('hidden');
    }
  };

  renderPlayers();
  renderCustomQuestions();
  refreshUI();

  // Devam eden oturum
  $('[data-action="resume"]')?.addEventListener('click', () => {
    const snap = getActiveKimyaparSession();
    if (!snap) return;
    try {
      const game = KimyaparGame.fromJSON(snap);
      navigate('kimyaparplay', { game });
    } catch {
      clearActiveKimyaparSession();
      $('[data-resume-banner]')?.remove();
      toast('Kayıtlı oturum açılamadı, yeni oyun başlatabilirsiniz.', 'error');
    }
  });

  $('[data-action="discard-session"]')?.addEventListener('click', () => {
    clearActiveKimyaparSession();
    $('[data-resume-banner]')?.remove();
    toast('Önceki oturum temizlendi.', 'info');
  });

  // Oyuncu ekleme
  $('[data-ky-add-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.currentTarget.player;
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) {
      toast('Oyuncu adı boş olamaz.', 'error');
      input.focus();
      return;
    }
    players.push({ id: uid('kp'), name });
    input.value = '';
    input.focus();
    persistPlayers();
    renderPlayers();
    refreshUI();
  });

  // Oyuncu listesi etkileşimleri
  const listEl = $('[data-player-list]');
  listEl.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-player]');
    if (removeBtn) {
      const id = removeBtn.dataset.removePlayer;
      players = players.filter((p) => p.id !== id);
      if (editingId === id) editingId = null;
      persistPlayers();
      renderPlayers();
      refreshUI();
      return;
    }

    const editBtn = e.target.closest('[data-edit-player]');
    if (editBtn) {
      editingId = editBtn.dataset.editPlayer;
      renderPlayers();
      return;
    }

    if (e.target.closest('[data-cancel-edit]')) {
      editingId = null;
      renderPlayers();
      return;
    }

    const upBtn = e.target.closest('[data-move-up]');
    if (upBtn) {
      const idx = players.findIndex((p) => p.id === upBtn.dataset.moveUp);
      if (idx > 0) {
        [players[idx - 1], players[idx]] = [players[idx], players[idx - 1]];
        persistPlayers();
        renderPlayers();
      }
      return;
    }

    const downBtn = e.target.closest('[data-move-down]');
    if (downBtn) {
      const idx = players.findIndex((p) => p.id === downBtn.dataset.moveDown);
      if (idx >= 0 && idx < players.length - 1) {
        [players[idx], players[idx + 1]] = [players[idx + 1], players[idx]];
        persistPlayers();
        renderPlayers();
      }
    }
  });

  listEl.addEventListener('submit', (e) => {
    const form = e.target.closest('[data-edit-form]');
    if (!form) return;
    e.preventDefault();
    const id = form.dataset.editForm;
    const nextName = form.editName.value.trim().replace(/\s+/g, ' ');
    if (!nextName) {
      toast('Oyuncu adı boş olamaz.', 'error');
      form.editName.focus();
      return;
    }
    const target = players.find((p) => p.id === id);
    if (target) target.name = nextName;
    editingId = null;
    persistPlayers();
    renderPlayers();
    refreshUI();
  });

  listEl.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editingId) {
      editingId = null;
      renderPlayers();
    }
  });

  // Kategori seçimi
  view.querySelectorAll('[data-kcat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.kcat;
      if (id === 'all') {
        settings.selectedCategories = ['all'];
      } else if (isAllSelected()) {
        settings.selectedCategories = [id];
      } else if (settings.selectedCategories.includes(id)) {
        const next = settings.selectedCategories.filter((x) => x !== id);
        settings.selectedCategories = next.length ? next : ['all'];
      } else {
        const next = [...settings.selectedCategories, id];
        settings.selectedCategories = next.length >= allSelectableCategoryIds.length ? ['all'] : next;
      }
      persistSettings();
      refreshUI();
    });
  });

  // Özel soru ekleme
  $('[data-ky-custom-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.currentTarget.question;
    const created = addCustomKimyaparQuestion(input.value);
    if (!created) {
      toast('Soru metni boş olamaz.', 'error');
      input.focus();
      return;
    }
    customQuestions = getCustomKimyaparQuestions();
    input.value = '';
    input.focus();
    renderCustomQuestions();
    refreshUI();
    toast('Özel soru eklendi!', 'success');
  });

  // Özel soru silme
  $('[data-custom-list]').addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-delete-custom]');
    if (!delBtn) return;
    customQuestions = deleteCustomKimyaparQuestion(delBtn.dataset.deleteCustom);
    renderCustomQuestions();
    refreshUI();
    toast('Özel soru silindi.', 'info');
  });

  // Tur sayısı ve anahtarlar
  view.querySelectorAll('[data-kround]').forEach((btn) => {
    btn.addEventListener('click', () => {
      settings.totalRounds = Number(btn.dataset.kround);
      persistSettings();
      refreshUI();
    });
  });

  $('[data-khide]').addEventListener('change', (e) => {
    settings.hideVoters = Boolean(e.target.checked);
    persistSettings();
    refreshUI();
  });

  $('[data-kself]').addEventListener('change', (e) => {
    settings.allowSelfVote = Boolean(e.target.checked);
    persistSettings();
    refreshUI();
  });

  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('gameselect')),
  );

  // Oyunu başlat
  $('[data-action="start"]').addEventListener('click', async () => {
    const addInput = view.querySelector('[data-ky-add-form] input[name="player"]');
    if (addInput && addInput.value.trim()) {
      await alertDialog({
        title: 'Eklenmemiş oyuncu',
        message: `"${addInput.value.trim()}" adı yazıldı ama eklenmedi. Lütfen "Ekle" butonuna basın veya alanı temizleyin.`,
      });
      addInput.focus();
      return;
    }

    const questions = getQuestionsForCategories(getAllKimyaparQuestions(), settings.selectedCategories);
    const validation = validateKimyaparSetup({
      players,
      questions,
      totalRounds: settings.totalRounds,
    });

    if (!validation.ok) {
      toast(validation.error, 'error');
      await alertDialog({
        title: 'Oyun Başlatılamadı',
        message: validation.error,
      });
      return;
    }

    persistPlayers();
    persistSettings();
    clearActiveKimyaparSession();

    const game = new KimyaparGame({
      players,
      questions,
      seenQuestionIds: getSeenKimyaparQuestions(),
      totalRounds: settings.totalRounds,
      hideVoters: Boolean(settings.hideVoters),
      allowSelfVote: settings.allowSelfVote !== false,
    });

    const usedIds = game.getUsedQuestionIds();
    if (usedIds.length) {
      markSeenKimyaparQuestions(usedIds);
    }
    saveActiveKimyaparSession(game.toJSON());
    navigate('kimyaparplay', { game });
  });
}
