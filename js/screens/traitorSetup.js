/** Aramızdaki Hain – Kurulum ekranı: oyuncular, kelime setleri, hain & tur sayısı ve oyun özeti. */
import { navigate } from '../router.js';
import { headerHTML, toast, alertDialog } from '../ui.js';
import {
  getTraitorPlayers,
  saveTraitorPlayers,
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
import {
  getGroupsForSelectedSets,
  countSetStats,
  countGroupCombinations,
} from '../data/traitorData.js';
import {
  TRAITOR_MIN_PLAYERS,
  TRAITOR_MAX_TRAITORS,
  TRAITOR_ROUND_OPTIONS,
} from '../config.js';
import {
  TraitorGame,
  TRAITOR_PHASE,
  minPlayersForTraitors,
  maxTraitorsForPlayers,
  validateTraitorSetup,
} from '../traitorGame.js';
import { esc, uid } from '../utils.js';

const MAX_NAME = 24;

function formatNum(n) {
  return Number(n || 0).toLocaleString('tr-TR');
}

function previewGroupNames(set) {
  const groups = Array.isArray(set?.groups) ? set.groups : [];
  if (!groups.length) return '';
  const sample = groups.slice(0, 3).map((g) => g.name).filter(Boolean);
  if (!sample.length) return '';
  return groups.length > 3 ? `${sample.join(', ')}…` : sample.join(', ');
}

const PHASE_LABELS = {
  [TRAITOR_PHASE.REVEAL]: 'Gizli Kelime Dağıtımı',
  [TRAITOR_PHASE.SPEAKING]: 'Konuşma Aşaması',
  [TRAITOR_PHASE.VOTING_1]: '1. Oylama',
  [TRAITOR_PHASE.TIE_NOTICE]: 'Eşitlik Turu',
  [TRAITOR_PHASE.VOTING_2]: '2. Oylama',
  [TRAITOR_PHASE.FINISHED]: 'Tamamlandı',
};

export function renderTraitorSetup(view) {
  let players = getTraitorPlayers();
  const settings = getTraitorSettings();
  const wordSets = getTraitorWordSets();
  let editingId = null;

  const isAllSelected = () =>
    !Array.isArray(settings.selectedSetIds)
    || settings.selectedSetIds.length === 0
    || settings.selectedSetIds.includes('all');

  const persistPlayers = () => {
    saveTraitorPlayers(players);
  };

  const persistSettings = () => {
    saveTraitorSettings(settings);
  };

  const getSelectedGroups = () => getGroupsForSelectedSets(wordSets, settings.selectedSetIds);

  const setStatsList = wordSets.map((s) => ({ set: s, stats: countSetStats(s) }));
  const totalGroups = setStatsList.reduce((sum, x) => sum + x.stats.groupCount, 0);
  const totalCombinations = setStatsList.reduce((sum, x) => sum + x.stats.orderedPairCount, 0);

  const activeSession = getActiveTraitorSession();
  const hasUnfinishedSession = Boolean(
    activeSession
    && activeSession.phase
    && activeSession.phase !== TRAITOR_PHASE.FINISHED
    && Array.isArray(activeSession.players)
    && activeSession.players.length >= TRAITOR_MIN_PLAYERS,
  );

  view.innerHTML = `
    ${headerHTML('🕵️ Aramızdaki Hain', { back: true })}
    <div class="container narrow">
      ${hasUnfinishedSession ? `
        <section class="card traitor-resume-banner" data-resume-banner>
          <div class="traitor-resume-head">
            <span class="traitor-resume-title">🕵️ Devam Eden Oyun Var</span>
            <span class="badge">${activeSession.players.length} Oyuncu · ${esc(PHASE_LABELS[activeSession.phase] || 'Devam Ediyor')}</span>
          </div>
          <p class="traitor-resume-meta">Yarım kalan oturuma güvenli devir ekranından kaldığınız yerden devam edebilirsiniz.</p>
          <div class="traitor-resume-actions">
            <button type="button" class="btn btn-traitor" data-action="resume">▶ Oyuna Devam Et</button>
            <button type="button" class="btn btn-secondary" data-action="discard-session">Vazgeç</button>
          </div>
        </section>
      ` : ''}

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Oyuncular</h3>
          <span class="badge" data-player-badge></span>
        </div>

        <form class="traitor-add-form" data-traitor-add-form autocomplete="off">
          <input name="player" maxlength="${MAX_NAME}" placeholder="Oyuncu adı ekle..." aria-label="Oyuncu adı" />
          <button class="btn btn-traitor" type="submit">Ekle</button>
        </form>

        <ul class="traitor-player-list" data-player-list></ul>
        <p class="empty-players hidden" data-player-empty>
          Henüz oyuncu eklenmedi. Başlamak için en az ${TRAITOR_MIN_PLAYERS} oyuncu ekleyin.
        </p>
        <p class="hint small muted">Oyuncular eklenme sırasıyla konuşur ve oy kullanır. Aynı isimde birden fazla oyuncu eklenebilir.</p>
      </section>

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Kelime Setleri</h3>
          <span class="badge" data-pool-badge></span>
        </div>

        <button type="button" class="traitor-set-card traitor-set-all" data-tset="all" aria-pressed="false" style="--set-accent: #7c3aed">
          <div class="traitor-set-top">
            <span class="traitor-set-icon">🎲</span>
            <span class="traitor-set-name">Varsayılan Set (Tümü)</span>
            <span class="set-check" aria-hidden="true">✓</span>
          </div>
          <span class="traitor-set-desc">Her oyunda aynı gruptan rastgele iki kelime seçilir.</span>
          <span class="traitor-set-count">${formatNum(totalGroups)} kelime grubu · ${formatNum(totalCombinations)} kombinasyon</span>
        </button>

        <div class="traitor-set-grid">
          ${setStatsList.map(({ set: s, stats }) => {
            const preview = previewGroupNames(s);
            return `
            <button type="button" class="traitor-set-card" data-tset="${esc(s.id)}" aria-pressed="false" style="--set-accent: ${esc(s.color || '#7c3aed')}">
              <div class="traitor-set-top">
                <span class="traitor-set-icon">${esc(s.icon || '🗂️')}</span>
                <span class="traitor-set-name">${esc(s.name)}</span>
                <span class="set-check" aria-hidden="true">✓</span>
              </div>
              ${s.description ? `<span class="traitor-set-desc">${esc(s.description)}</span>` : ''}
              ${preview ? `<span class="traitor-set-preview">${esc(preview)}</span>` : ''}
              <span class="traitor-set-count">${formatNum(stats.groupCount)} grup · ${formatNum(stats.orderedPairCount)} kombinasyon</span>
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="card">
        <h3 class="section-title">Hain Sayısı</h3>
        <div class="segmented" role="radiogroup" aria-label="Hain sayısı belirleme modu">
          <button type="button" role="radio" class="seg" data-tmode="random">Rastgele</button>
          <button type="button" role="radio" class="seg" data-tmode="manual">Kendim Belirleyeceğim</button>
        </div>

        <p class="hint" data-tmode-hint></p>

        <div class="traitor-count-grid hidden" data-tcount-wrap role="radiogroup" aria-label="Hain sayısı">
          ${Array.from({ length: TRAITOR_MAX_TRAITORS }, (_, idx) => {
            const n = idx + 1;
            const req = minPlayersForTraitors(n);
            return `
              <button type="button" role="radio" class="traitor-choice-btn" data-tcount="${n}">
                <span>${n} Hain</span>
                <small>En az ${req} kişi</small>
              </button>`;
          }).join('')}
        </div>
        <div class="traitor-validation-warn hidden" data-traitor-warn role="alert"></div>
      </section>

      <section class="card">
        <h3 class="section-title">Kelime Tur Sayısı</h3>
        <div class="segmented" role="radiogroup" aria-label="Kelime tur sayısı modu">
          <button type="button" role="radio" class="seg" data-rmode="random">Rastgele</button>
          <button type="button" role="radio" class="seg" data-rmode="manual">Kendim Belirleyeceğim</button>
        </div>

        <p class="hint" data-rmode-hint></p>

        <div class="traitor-count-grid hidden" data-rcount-wrap role="radiogroup" aria-label="Tur sayısı">
          ${TRAITOR_ROUND_OPTIONS.map((r) => `
            <button type="button" role="radio" class="traitor-choice-btn" data-rcount="${r}">
              <span>${r} Tur</span>
              <small>${r === 1 ? 'Hızlı' : (r === 2 ? 'Dengeli' : 'Derin')}</small>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="card">
        <h3 class="section-title">Özel Mod</h3>
        <div class="setting">
          <div class="setting-text">
            <label for="traitor-secret-mode">🕶️ Gizli Mod</label>
            <small>Açıldığında kimse Masum mu Hain mi olduğunu bilmez; herkes yalnızca kendi kelimesini görür ve hainler birbirini göremez.</small>
          </div>
          <label class="switch">
            <input type="checkbox" id="traitor-secret-mode" data-tsecret ${settings.secretMode ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
      </section>

      <section class="card">
        <h3 class="section-title">Oyun Özeti</h3>
        <div class="traitor-summary-grid">
          <div class="traitor-summary-item">
            <span>Oyuncu Sayısı</span>
            <b data-sum-players>0</b>
          </div>
          <div class="traitor-summary-item">
            <span>Hain Sayısı</span>
            <b data-sum-traitors>Rastgele</b>
          </div>
          <div class="traitor-summary-item">
            <span>Kelime Turu</span>
            <b data-sum-rounds>Rastgele</b>
          </div>
          <div class="traitor-summary-item">
            <span>Toplam Kelime Söyleme</span>
            <b data-sum-speeches>—</b>
          </div>
          <div class="traitor-summary-item summary-wide">
            <span>🕶️ Gizli Mod</span>
            <b data-sum-secret>Kapalı</b>
          </div>
        </div>
        <div class="traitor-validation-warn hidden" data-setup-error role="alert"></div>
      </section>

      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">Geri</button>
        <button class="btn btn-traitor btn-lg" type="button" data-action="start">🕵️ Oyunu Başlat</button>
      </div>
    </div>`;

  const $ = (sel) => view.querySelector(sel);

  const renderPlayers = () => {
    const ul = $('[data-player-list]');
    const emptyEl = $('[data-player-empty]');
    const badge = $('[data-player-badge]');

    emptyEl.classList.toggle('hidden', players.length > 0);
    if (players.length < TRAITOR_MIN_PLAYERS) {
      badge.className = 'badge badge-warn';
      badge.textContent = `En az ${TRAITOR_MIN_PLAYERS} oyuncu (${players.length}/${TRAITOR_MIN_PLAYERS})`;
    } else {
      badge.className = 'badge badge-ok';
      badge.textContent = `${players.length} Oyuncu`;
    }

    ul.innerHTML = players.map((p, i) => {
      if (editingId === p.id) {
        return `
          <li class="traitor-player-row" data-pid="${esc(p.id)}">
            <span class="traitor-player-num">${i + 1}</span>
            <form class="traitor-inline-edit" data-edit-form="${esc(p.id)}" autocomplete="off">
              <input name="editName" value="${esc(p.name)}" maxlength="${MAX_NAME}" aria-label="Oyuncu adını düzenle" />
              <button class="icon-btn" type="submit" aria-label="Kaydet">✓</button>
              <button class="icon-btn" type="button" data-cancel-edit aria-label="İptal">✕</button>
            </form>
          </li>`;
      }
      return `
        <li class="traitor-player-row" data-pid="${esc(p.id)}">
          <span class="traitor-player-num">${i + 1}</span>
          <span class="traitor-player-name">${esc(p.name)}</span>
          <div class="traitor-player-actions">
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

  const refreshUI = () => {
    const groups = getSelectedGroups();
    const selectedCombinations = groups.reduce((sum, g) => sum + countGroupCombinations(g).ordered, 0);
    const maxT = maxTraitorsForPlayers(players.length);
    const allOn = isAllSelected();

    // Kelime setleri
    $('[data-pool-badge]').textContent = `${formatNum(groups.length)} grup · ${formatNum(selectedCombinations)} kombinasyon`;
    view.querySelectorAll('[data-tset]').forEach((btn) => {
      const id = btn.dataset.tset;
      const active = id === 'all' ? allOn : (!allOn && settings.selectedSetIds.includes(id));
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    // Hain modu
    view.querySelectorAll('[data-tmode]').forEach((b) => {
      const on = b.dataset.tmode === settings.traitorMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    const tCountWrap = $('[data-tcount-wrap]');
    const tModeHint = $('[data-tmode-hint]');
    const traitorWarn = $('[data-traitor-warn]');

    if (settings.traitorMode === 'random') {
      tCountWrap.classList.add('hidden');
      traitorWarn.classList.add('hidden');
      traitorWarn.textContent = '';
      if (players.length < TRAITOR_MIN_PLAYERS) {
        tModeHint.textContent = `Rastgele hain sayısı oyuncu sayısına göre belirlenir (en az ${TRAITOR_MIN_PLAYERS} oyuncu gerekli).`;
      } else if (maxT === 1) {
        tModeHint.textContent = `${players.length} oyuncu ile rastgele seçimde otomatik olarak 1 hain atanır.`;
      } else {
        tModeHint.textContent = `${players.length} oyuncu ile 1–${maxT} hain arasından rastgele seçilir.`;
      }
    } else {
      tCountWrap.classList.remove('hidden');
      tModeHint.textContent = 'Oyundaki hain sayısını kendiniz belirleyin.';
      const req = minPlayersForTraitors(settings.traitorCount);
      const insufficient = players.length < req;
      view.querySelectorAll('[data-tcount]').forEach((b) => {
        const n = Number(b.dataset.tcount);
        const on = n === settings.traitorCount;
        const bad = players.length < minPlayersForTraitors(n);
        b.classList.toggle('active', on);
        b.classList.toggle('invalid-choice', bad);
        b.setAttribute('aria-checked', String(on));
      });
      if (insufficient) {
        traitorWarn.textContent = `⚠️ ${settings.traitorCount} hain için en az ${req} oyuncu gereklidir (şu an ${players.length} oyuncu var).`;
        traitorWarn.classList.remove('hidden');
      } else {
        traitorWarn.textContent = '';
        traitorWarn.classList.add('hidden');
      }
    }

    // Tur sayısı modu
    view.querySelectorAll('[data-rmode]').forEach((b) => {
      const on = b.dataset.rmode === settings.roundMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    const rCountWrap = $('[data-rcount-wrap]');
    const rModeHint = $('[data-rmode-hint]');
    if (settings.roundMode === 'random') {
      rCountWrap.classList.add('hidden');
      rModeHint.textContent = 'Her oyun için 1, 2 veya 3 konuşma turu rastgele seçilir.';
    } else {
      rCountWrap.classList.remove('hidden');
      rModeHint.textContent = 'Oylamadan önce herkesin kaç tur ipucu vereceğini seçin.';
      view.querySelectorAll('[data-rcount]').forEach((b) => {
        const on = Number(b.dataset.rcount) === settings.wordRounds;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', String(on));
      });
    }

    // Özet
    $('[data-sum-players]').textContent = String(players.length);
    if (settings.traitorMode === 'manual') {
      $('[data-sum-traitors]').textContent = `${settings.traitorCount} Hain`;
    } else if (players.length < TRAITOR_MIN_PLAYERS) {
      $('[data-sum-traitors]').textContent = 'Rastgele';
    } else if (maxT === 1) {
      $('[data-sum-traitors]').textContent = 'Rastgele (1)';
    } else {
      $('[data-sum-traitors]').textContent = `Rastgele (1–${maxT})`;
    }

    $('[data-sum-rounds]').textContent = settings.roundMode === 'random'
      ? 'Rastgele (1–3)'
      : `${settings.wordRounds} Tur`;

    if (players.length === 0) {
      $('[data-sum-speeches]').textContent = '—';
    } else if (settings.roundMode === 'manual') {
      $('[data-sum-speeches]').textContent = String(players.length * settings.wordRounds);
    } else {
      $('[data-sum-speeches]').textContent = `${players.length}–${players.length * 3}`;
    }

    const secretEl = $('[data-sum-secret]');
    if (secretEl) {
      secretEl.textContent = settings.secretMode ? 'Açık' : 'Kapalı';
    }
    const secretInput = $('[data-tsecret]');
    if (secretInput) {
      secretInput.checked = Boolean(settings.secretMode);
    }

    // Genel doğrulama
    const validation = validateTraitorSetup({
      players,
      traitorMode: settings.traitorMode,
      traitorCount: settings.traitorCount,
      roundMode: settings.roundMode,
      wordRounds: settings.wordRounds,
      groups,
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
  refreshUI();

  // Devam eden oturum
  $('[data-action="resume"]')?.addEventListener('click', () => {
    const snap = getActiveTraitorSession();
    if (!snap) return;
    try {
      const game = TraitorGame.fromJSON(snap);
      navigate('traitorplay', { game });
    } catch {
      clearActiveTraitorSession();
      $('[data-resume-banner]')?.remove();
      toast('Kayıtlı oturum açılamadı, yeni oyun başlatabilirsiniz.', 'error');
    }
  });

  $('[data-action="discard-session"]')?.addEventListener('click', () => {
    clearActiveTraitorSession();
    $('[data-resume-banner]')?.remove();
    toast('Önceki oturum temizlendi.', 'info');
  });

  // Oyuncu ekleme (aynı isim serbest, benzersiz ID)
  $('[data-traitor-add-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.currentTarget.player;
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) {
      toast('Oyuncu adı boş olamaz.', 'error');
      input.focus();
      return;
    }
    players.push({ id: uid('tp'), name });
    input.value = '';
    input.focus();
    persistPlayers();
    renderPlayers();
    refreshUI();
  });

  // Oyuncu listesi etkileşimleri (sil, düzenle, sırala)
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

  // Kelime setleri seçimi
  view.querySelectorAll('[data-tset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.tset;
      if (id === 'all') {
        settings.selectedSetIds = ['all'];
      } else if (isAllSelected()) {
        settings.selectedSetIds = [id];
      } else if (settings.selectedSetIds.includes(id)) {
        const next = settings.selectedSetIds.filter((x) => x !== id);
        settings.selectedSetIds = next.length ? next : ['all'];
      } else {
        const next = [...settings.selectedSetIds, id];
        settings.selectedSetIds = next.length >= wordSets.length ? ['all'] : next;
      }
      persistSettings();
      refreshUI();
    });
  });

  // Hain & Tur kontrolleri
  view.querySelectorAll('[data-tmode]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.traitorMode = b.dataset.tmode;
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-tcount]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.traitorCount = Number(b.dataset.tcount);
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-rmode]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.roundMode = b.dataset.rmode;
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-rcount]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.wordRounds = Number(b.dataset.rcount);
      persistSettings();
      refreshUI();
    }),
  );

  $('[data-tsecret]')?.addEventListener('change', (e) => {
    settings.secretMode = Boolean(e.target.checked);
    persistSettings();
    refreshUI();
  });

  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('gameselect')),
  );

  // Oyunu Başlat
  $('[data-action="start"]').addEventListener('click', async () => {
    const addInput = view.querySelector('[data-traitor-add-form] input[name="player"]');
    if (addInput && addInput.value.trim()) {
      await alertDialog({
        title: 'Eklenmemiş oyuncu',
        message: `"${addInput.value.trim()}" adı yazıldı ama eklenmedi. Lütfen "Ekle" butonuna basın veya alanı temizleyin.`,
      });
      addInput.focus();
      return;
    }

    const groups = getSelectedGroups();
    const validation = validateTraitorSetup({
      players,
      traitorMode: settings.traitorMode,
      traitorCount: settings.traitorCount,
      roundMode: settings.roundMode,
      wordRounds: settings.wordRounds,
      groups,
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
    clearActiveTraitorSession();

    const game = new TraitorGame({
      players,
      groups,
      seenPairIds: getSeenTraitorPairs(),
      seenGroupIds: getSeenTraitorGroups(),
      traitorMode: settings.traitorMode,
      traitorCount: settings.traitorCount,
      roundMode: settings.roundMode,
      wordRounds: settings.wordRounds,
      secretMode: Boolean(settings.secretMode),
    });

    const usedPairId = game.getUsedPairId();
    if (usedPairId) {
      markSeenTraitorPairs([usedPairId]);
    }
    const usedGroupId = game.getUsedGroupId();
    if (usedGroupId) {
      markSeenTraitorGroups([usedGroupId]);
    }
    saveActiveTraitorSession(game.toJSON());
    navigate('traitorplay', { game });
  });
}
