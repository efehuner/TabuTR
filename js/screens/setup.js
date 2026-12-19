/** Oyun kurulumu: takımlar, oyuncular, çoklu kelime seti ve zorluk seçimi. */
import { navigate } from '../router.js';
import { headerHTML, toast, alertDialog } from '../ui.js';
import {
  getLastTeams,
  saveLastTeams,
  getSettings,
  saveSettings,
  getWords,
  getCustomSets,
  getSelectedSetIds,
  saveSelectedSetIds,
  getSelectedDifficulties,
  saveSelectedDifficulties,
  getSeenWords,
  getLastGameMode,
  saveLastGameMode,
} from '../storage.js';
import {
  MIN_WORDS,
  MIN_PLAYERS_PER_TEAM,
  DEFAULT_TEAMS,
  TIME_OPTIONS,
  ROUND_LIMITS,
  TARGET_SCORE_LIMITS,
  PASS_LIMITS,
  TURN_PASS_LIMITS,
  TABOO_PENALTIES,
  DIFFICULTIES,
  DIFFICULTY_WEIGHTS,
  BOMB_TIME_RANGES,
  BOMB_TIME_RANGE_MAP,
  MIN_WORDS_PASS_PENALTIES,
  MIN_WORDS_PER_TURN_LIMITS,
} from '../config.js';
import { esc, norm, clamp } from '../utils.js';
import { TabuGame, BombGame, MinWordsGame } from '../game.js';

const MAX_NAME = 24;

export function renderSetup(view) {
  const teams = getLastTeams();
  const settings = getSettings();
  const defaultWords = getWords('default');
  const customSets = getCustomSets();

  const allSets = [
    { id: 'default', name: 'Varsayılan Kelimeler', color: '#2563eb', source: 'default', words: defaultWords },
    ...customSets.map((s) => ({ id: s.id, name: s.name, color: s.color, source: 'custom', words: s.words })),
  ];

  let selectedSetIds = getSelectedSetIds();
  let selectedDifficulties = getSelectedDifficulties();
  let gameMode = getLastGameMode();

  const teamPanel = (key) => `
    <section class="team-panel team-${key}" data-team="${key}">
      <div class="team-panel-head">
        <span class="team-dot"></span>
        <input class="team-name" data-team-name="${key}" maxlength="${MAX_NAME}" value="${esc(teams[key].name)}" aria-label="${key === 'blue' ? 'Mavi' : 'Kırmızı'} takım adı" />
        <span class="edit-hint" aria-hidden="true">✏️</span>
      </div>
      <ul class="player-list" data-players="${key}"></ul>
      <form class="add-player" data-add="${key}" autocomplete="off">
        <input name="player" maxlength="${MAX_NAME}" placeholder="Oyuncu adı" aria-label="Oyuncu adı" />
        <button class="btn btn-team" type="submit">＋ Ekle</button>
      </form>
    </section>`;

  const stepper = (key, label, stepSize = 1) => `
    <div class="setting" data-ts-row="${key}">
      <div class="setting-text"><label>${label}</label></div>
      <div class="stepper" data-ts-stepper="${key}">
        <button class="btn btn-step" type="button" data-ts-step="-${stepSize}" aria-label="${label} azalt">−</button>
        <output data-ts-out="${key}">${settings[key]}</output>
        <button class="btn btn-step" type="button" data-ts-step="${stepSize}" aria-label="${label} artır">+</button>
      </div>
    </div>`;

  view.innerHTML = `
    ${headerHTML('Oyun Kurulumu', { backLabel: 'Ana Menü' })}
    <div class="container">
      <div class="teams-grid">
        ${teamPanel('blue')}
        ${teamPanel('red')}
      </div>

      <section class="card">
        <h3 class="section-title">Oyun Modu</h3>
        <div class="mode-select-grid" role="radiogroup" aria-label="Oyun modu">
          <button type="button" role="radio" class="mode-card" data-gamemode="classic" aria-checked="true">
            <span class="mode-icon">🎯</span>
            <div>
              <b>Klasik Tabu</b>
              <small>Sırayla anlat, en çok puanı topla</small>
            </div>
          </button>
          <button type="button" role="radio" class="mode-card" data-gamemode="bomb" aria-checked="false">
            <span class="mode-icon">💣</span>
            <div>
              <b>Bomba Modu</b>
              <small>Gizli sayaç! Bil ve telefonu rakibe ver</small>
            </div>
          </button>
          <button type="button" role="radio" class="mode-card" data-gamemode="minwords" aria-checked="false">
            <span class="mode-icon">🗣️</span>
            <div>
              <b>Az Kelime</b>
              <small>Yasak yok! En az kelimeyle anlat</small>
            </div>
          </button>
        </div>
        <div class="mode-subconfig hidden" data-subconfig="bomb">
          <span class="subconfig-label">💣 Bomba Süre Aralığı:</span>
          <div class="diff-filter-row">
            ${BOMB_TIME_RANGES.map((r) => `
              <button type="button" class="diff-chip" data-setup-bombrange="${r.id}">${r.label}</button>
            `).join('')}
          </div>
        </div>
        <div class="mode-subconfig hidden" data-subconfig="minwords">
          <div class="subconfig-row">
            <span class="subconfig-label">🎯 Tur Başına Kelime (1–10):</span>
            <div class="stepper" data-setup-mwcount>
              <button class="btn btn-step" type="button" data-mw-step="-1" aria-label="Kelime sayısını azalt">−</button>
              <output data-setup-mwcount-out>${settings.minWordsPerTurn}</output>
              <button class="btn btn-step" type="button" data-mw-step="1" aria-label="Kelime sayısını artır">+</button>
            </div>
          </div>
          <span class="subconfig-label">🗣️ Pas Geçme Cezası (Pas Hakkı Sınırsız):</span>
          <div class="diff-filter-row">
            ${MIN_WORDS_PASS_PENALTIES.map((p) => `
              <button type="button" class="diff-chip" data-setup-mwpass="${p}">+${p} Kelime</button>
            `).join('')}
          </div>
        </div>
        <p class="hint" data-mode-hint></p>
      </section>

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Kelime Setleri (Çoklu Seçim)</h3>
          <button class="btn btn-ghost btn-sm" type="button" data-action="manage-sets">📚 Setleri Yönet / Oluştur</button>
        </div>
        <div class="set-select-grid" role="group" aria-label="Kelime setleri">
          ${allSets.map((s) => `
            <button type="button" role="checkbox" class="set-select-card" data-set-id="${esc(s.id)}" style="--set-accent:${esc(s.color)}" aria-checked="false">
              <div class="set-select-top">
                <span class="set-color-dot" style="background:${esc(s.color)}"></span>
                <span class="set-select-name">${esc(s.name)}</span>
                <span class="set-check" aria-hidden="true">✓</span>
              </div>
              <span class="set-select-count">${s.words.length} kelime</span>
            </button>
          `).join('')}
        </div>

        <h3 class="section-title diff-section-title">Zorluk Seviyesi</h3>
        <div class="diff-filter-row" role="group" aria-label="Zorluk seviyesi">
          ${DIFFICULTIES.map((d) => `
            <button type="button" role="checkbox" class="diff-chip diff-${d.id}" data-diff-id="${d.id}" aria-checked="true">
              <span class="diff-label">${d.label}</span>
              <small data-diff-count="${d.id}">(0)</small>
            </button>
          `).join('')}
        </div>
        <p class="hint" data-set-hint></p>
      </section>

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Oyun Ayarları</h3>
          <button class="btn btn-ghost btn-sm" type="button" data-action="settings">⚙️ Ses &amp; Tema</button>
        </div>

        <div class="setting setting-col" data-ts-row="winMode">
          <div class="setting-text"><label>Oyun Bitiş Modu</label></div>
          <div class="segmented" role="radiogroup" aria-label="Oyun bitiş modu">
            <button type="button" role="radio" class="seg" data-ts-winmode="rounds">Tur Sayısı</button>
            <button type="button" role="radio" class="seg" data-ts-winmode="targetScore">Hedef Puan</button>
          </div>
        </div>

        ${stepper('rounds', `Tur Sayısı (${ROUND_LIMITS.min}–${ROUND_LIMITS.max})`, 1)}
        ${stepper('targetScore', `Hedef Puan (${TARGET_SCORE_LIMITS.min}–${TARGET_SCORE_LIMITS.max})`, 5)}

        <div class="setting setting-col" data-ts-row="turnTime">
          <div class="setting-text"><label>Tur Süresi</label></div>
          <div class="segmented" role="radiogroup" aria-label="Tur süresi">
            ${TIME_OPTIONS.map((t) => `<button type="button" role="radio" class="seg" data-ts-time="${t}">${t} sn</button>`).join('')}
          </div>
        </div>

        <div class="setting setting-col" data-ts-row="passMode">
          <div class="setting-text"><label>Pas Sistemi</label></div>
          <div class="segmented" role="radiogroup" aria-label="Pas sistemi">
            <button type="button" role="radio" class="seg" data-ts-passmode="game">Oyun Boyunca</button>
            <button type="button" role="radio" class="seg" data-ts-passmode="turn">Tur Başına</button>
            <button type="button" role="radio" class="seg" data-ts-passmode="unlimited">Sınırsız</button>
          </div>
        </div>

        ${stepper('passes', `Toplam Pas Hakkı (${PASS_LIMITS.min}–${PASS_LIMITS.max})`, 1)}
        ${stepper('turnPasses', `Tur Başına Pas Hakkı (${TURN_PASS_LIMITS.min}–${TURN_PASS_LIMITS.max})`, 1)}

        <div class="setting setting-col" data-ts-row="tabooPenalty">
          <div class="setting-text"><label>Tabu Cezası</label></div>
          <div class="segmented" role="radiogroup" aria-label="Tabu cezası">
            ${TABOO_PENALTIES.map((p) => `<button type="button" role="radio" class="seg" data-ts-penalty="${p}">${p === 0 ? 'Ceza Yok (0)' : `−${p} Puan`}</button>`).join('')}
          </div>
        </div>

        <div class="setting" data-ts-row="goldenCards">
          <div class="setting-text">
            <label for="setup-golden">⭐ Altın Kartlar (+2 Puan)</label>
            <small>Rastgele çıkan altın kartlar +2 puan kazandırır.</small>
          </div>
          <label class="switch">
            <input id="setup-golden" type="checkbox" data-ts-golden ${settings.goldenCards ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
      </section>

      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">Geri</button>
        <button class="btn btn-play btn-lg" type="button" data-action="start">▶ Başlat</button>
      </div>
    </div>`;

  const persist = () => saveLastTeams(teams);

  const computePool = () => {
    const activeSets = allSets.filter((s) => selectedSetIds.includes(s.id));
    const diffSet = new Set(selectedDifficulties);
    const diffCounts = { easy: 0, medium: 0, hard: 0, very_hard: 0 };
    const seenNorm = new Set();
    const pool = [];

    for (const set of activeSets) {
      for (const w of set.words) {
        if (w.difficulty && w.difficulty in diffCounts) {
          diffCounts[w.difficulty]++;
        }
        // Özel setlerde zorluk atanmamış kartlar (difficulty: null) her zorluk seçiminde dahil edilir
        if (w.difficulty && !diffSet.has(w.difficulty)) continue;
        const key = norm(w.word);
        if (seenNorm.has(key)) continue;
        seenNorm.add(key);
        pool.push({ ...w, source: set.source, setName: set.name });
      }
    }

    const minNeeded = selectedSetIds.includes('default') ? MIN_WORDS.default : MIN_WORDS.custom;
    return { activeSets, diffCounts, pool, minNeeded };
  };

  const renderPlayers = (key) => {
    const ul = view.querySelector(`[data-players="${key}"]`);
    const players = teams[key].players;
    const items = players.map((p, i) => `
      <li class="player">
        <span class="player-num">${i + 1}</span>
        <span class="player-name">${esc(p)}</span>
        <button class="icon-btn" type="button" data-remove="${key}:${i}" aria-label="${esc(p)} adlı oyuncuyu sil" title="Sil">✕</button>
      </li>`).join('');
    const need = MIN_PLAYERS_PER_TEAM - players.length;
    const note = need > 0
      ? `<li class="empty small">${players.length === 0 ? `En az ${MIN_PLAYERS_PER_TEAM} oyuncu ekleyin.` : `En az ${need} oyuncu daha ekleyin (takım başına min. ${MIN_PLAYERS_PER_TEAM}).`}</li>`
      : '';
    ul.innerHTML = items + note;
  };

  const renderPoolUI = () => {
    const { activeSets, diffCounts, pool, minNeeded } = computePool();

    view.querySelectorAll('[data-set-id]').forEach((b) => {
      const on = selectedSetIds.includes(b.dataset.setId);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });

    view.querySelectorAll('[data-diff-id]').forEach((b) => {
      const id = b.dataset.diffId;
      const on = selectedDifficulties.includes(id);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
      b.querySelector(`[data-diff-count="${id}"]`).textContent = `(${diffCounts[id]})`;
    });

    view.querySelectorAll('[data-gamemode]').forEach((b) => {
      const on = b.dataset.gamemode === gameMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelector('[data-subconfig="bomb"]').classList.toggle('hidden', gameMode !== 'bomb');
    view.querySelector('[data-subconfig="minwords"]').classList.toggle('hidden', gameMode !== 'minwords');
    view.querySelectorAll('[data-setup-bombrange]').forEach((b) => {
      b.classList.toggle('active', b.dataset.setupBombrange === settings.bombRange);
    });
    view.querySelectorAll('[data-setup-mwpass]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.setupMwpass) === settings.minWordsPassPenalty);
    });
    const mwCountOut = view.querySelector('[data-setup-mwcount-out]');
    if (mwCountOut) {
      mwCountOut.textContent = settings.minWordsPerTurn;
      view.querySelector('[data-mw-step="-1"]').disabled = settings.minWordsPerTurn <= MIN_WORDS_PER_TURN_LIMITS.min;
      view.querySelector('[data-mw-step="1"]').disabled = settings.minWordsPerTurn >= MIN_WORDS_PER_TURN_LIMITS.max;
    }
    const modeHint = view.querySelector('[data-mode-hint]');
    if (modeHint) {
      const rangeLbl = (BOMB_TIME_RANGE_MAP[settings.bombRange] || BOMB_TIME_RANGE_MAP['30-60']).label;
      if (gameMode === 'bomb') {
        modeHint.textContent = `💣 Gizli ${rangeLbl} sayaç! Başlamadan oturma sırası belirlenir; bilen telefonu rakibe verir, Tabu −4 sn yakar.`;
      } else if (gameMode === 'minwords') {
        modeHint.textContent = `🗣️ Yasaklı kelime yok, pas hakkı sınırsız! Her turda ${settings.minWordsPerTurn} kelime anlatılır. Pas +${settings.minWordsPassPenalty} kelime ekler; oyun sonunda en az toplam kelime kullanan takım kazanır!`;
      } else {
        modeHint.textContent = '';
      }
    }

    const tsLimits = {
      rounds: ROUND_LIMITS,
      targetScore: TARGET_SCORE_LIMITS,
      passes: PASS_LIMITS,
      turnPasses: TURN_PASS_LIMITS,
    };
    const isClassic = gameMode === 'classic';
    const isMinWords = gameMode === 'minwords';

    view.querySelector('[data-ts-row="winMode"]').classList.toggle('hidden', isMinWords);
    view.querySelector('[data-ts-row="rounds"]').classList.toggle('hidden', !isMinWords && settings.winMode !== 'rounds');
    view.querySelector('[data-ts-row="targetScore"]').classList.toggle('hidden', isMinWords || settings.winMode !== 'targetScore');
    view.querySelector('[data-ts-row="turnTime"]').classList.toggle('hidden', !isClassic);
    view.querySelector('[data-ts-row="passMode"]').classList.toggle('hidden', isMinWords);
    view.querySelector('[data-ts-row="passes"]').classList.toggle('hidden', isMinWords || settings.passMode !== 'game');
    view.querySelector('[data-ts-row="turnPasses"]').classList.toggle('hidden', isMinWords || settings.passMode !== 'turn');
    view.querySelector('[data-ts-row="tabooPenalty"]').classList.toggle('hidden', !isClassic);
    view.querySelector('[data-ts-row="goldenCards"]').classList.toggle('hidden', !isClassic);

    view.querySelectorAll('[data-ts-winmode]').forEach((b) => {
      const on = b.dataset.tsWinmode === settings.winMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-ts-time]').forEach((b) => {
      const on = Number(b.dataset.tsTime) === settings.turnTime;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-ts-passmode]').forEach((b) => {
      const on = b.dataset.tsPassmode === settings.passMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-ts-penalty]').forEach((b) => {
      const on = Number(b.dataset.tsPenalty) === settings.tabooPenalty;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    const goldenEl = view.querySelector('[data-ts-golden]');
    if (goldenEl) goldenEl.checked = Boolean(settings.goldenCards);

    for (const k of ['rounds', 'targetScore', 'passes', 'turnPasses']) {
      view.querySelector(`[data-ts-out="${k}"]`).textContent = settings[k];
      const st = view.querySelector(`[data-ts-stepper="${k}"]`);
      st.querySelector('[data-ts-step^="-"]').disabled = settings[k] <= tsLimits[k].min;
      st.querySelector('[data-ts-step]:not([data-ts-step^="-"])').disabled = settings[k] >= tsLimits[k].max;
    }

    const hint = view.querySelector('[data-set-hint]');
    const setNames = activeSets.map((s) => s.name).join(' + ');
    if (pool.length < minNeeded) {
      hint.textContent = `⚠️ Seçili havuzda ${pool.length} kelime var. Oynamak için en az ${minNeeded} kelime gerekli.`;
      hint.classList.add('hint-warn');
    } else {
      const activeDiffs = DIFFICULTIES.filter((d) => selectedDifficulties.includes(d.id) && diffCounts[d.id] > 0);
      let weightNote = '';
      if (activeDiffs.length > 1) {
        const totalW = activeDiffs.reduce((acc, d) => acc + DIFFICULTY_WEIGHTS[d.id], 0);
        const pcts = activeDiffs.map((d) => `${d.short} %${Math.round((DIFFICULTY_WEIGHTS[d.id] / totalW) * 100)}`).join(' · ');
        weightNote = ` Çıkma olasılığı: ${pcts}.`;
      }
      hint.textContent = `✅ ${pool.length} kelime havuzu hazır (${setNames}).${weightNote}`;
      hint.classList.remove('hint-warn');
    }
  };

  renderPlayers('blue');
  renderPlayers('red');
  renderPoolUI();

  const allNames = () => [...teams.blue.players, ...teams.red.players].map(norm);

  view.querySelectorAll('[data-add]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const key = form.dataset.add;
      const input = form.player;
      const name = input.value.trim().replace(/\s+/g, ' ');
      if (!name) { toast('Oyuncu adı boş olamaz.', 'error'); input.focus(); return; }
      if (allNames().includes(norm(name))) { toast(`"${name}" adında bir oyuncu zaten var.`, 'error'); input.select(); return; }
      teams[key].players.push(name);
      input.value = '';
      input.focus();
      renderPlayers(key);
      persist();
    });
  });

  view.querySelectorAll('[data-players]').forEach((ul) =>
    ul.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove]');
      if (!btn) return;
      const [key, idx] = btn.dataset.remove.split(':');
      teams[key].players.splice(Number(idx), 1);
      renderPlayers(key);
      persist();
    }),
  );

  view.querySelectorAll('[data-team-name]').forEach((inp) => {
    inp.addEventListener('input', () => { teams[inp.dataset.teamName].name = inp.value; persist(); });
    inp.addEventListener('blur', () => {
      const key = inp.dataset.teamName;
      if (!inp.value.trim()) {
        teams[key].name = DEFAULT_TEAMS[key].name;
        inp.value = teams[key].name;
        persist();
      }
    });
  });

  view.querySelectorAll('[data-set-id]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.setId;
      if (selectedSetIds.includes(id)) {
        if (selectedSetIds.length === 1) {
          toast('En az bir kelime seti seçili olmalı.', 'error');
          return;
        }
        selectedSetIds = selectedSetIds.filter((x) => x !== id);
      } else {
        selectedSetIds = [...selectedSetIds, id];
      }
      saveSelectedSetIds(selectedSetIds);
      renderPoolUI();
    }),
  );

  view.querySelectorAll('[data-diff-id]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.diffId;
      if (selectedDifficulties.includes(id)) {
        if (selectedDifficulties.length === 1) {
          toast('En az bir zorluk seviyesi seçili olmalı.', 'error');
          return;
        }
        selectedDifficulties = selectedDifficulties.filter((x) => x !== id);
      } else {
        selectedDifficulties = [...selectedDifficulties, id];
      }
      saveSelectedDifficulties(selectedDifficulties);
      renderPoolUI();
    }),
  );

  view.querySelectorAll('[data-gamemode]').forEach((b) =>
    b.addEventListener('click', () => {
      gameMode = b.dataset.gamemode;
      saveLastGameMode(gameMode);
      renderPoolUI();
    }),
  );

  view.querySelectorAll('[data-setup-bombrange]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.bombRange = b.dataset.setupBombrange;
      saveSettings(settings);
      renderPoolUI();
    }),
  );

  view.querySelectorAll('[data-setup-mwpass]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.minWordsPassPenalty = Number(b.dataset.setupMwpass);
      saveSettings(settings);
      renderPoolUI();
    }),
  );

  view.querySelectorAll('[data-mw-step]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.minWordsPerTurn = clamp(
        settings.minWordsPerTurn + Number(b.dataset.mwStep),
        MIN_WORDS_PER_TURN_LIMITS.min,
        MIN_WORDS_PER_TURN_LIMITS.max,
      );
      saveSettings(settings);
      renderPoolUI();
    }),
  );

  const tsLimitsMap = {
    rounds: ROUND_LIMITS,
    targetScore: TARGET_SCORE_LIMITS,
    passes: PASS_LIMITS,
    turnPasses: TURN_PASS_LIMITS,
  };
  view.querySelectorAll('[data-ts-winmode]').forEach((b) =>
    b.addEventListener('click', () => { settings.winMode = b.dataset.tsWinmode; saveSettings(settings); renderPoolUI(); }),
  );
  view.querySelectorAll('[data-ts-time]').forEach((b) =>
    b.addEventListener('click', () => { settings.turnTime = Number(b.dataset.tsTime); saveSettings(settings); renderPoolUI(); }),
  );
  view.querySelectorAll('[data-ts-passmode]').forEach((b) =>
    b.addEventListener('click', () => {
      settings.passMode = b.dataset.tsPassmode;
      settings.unlimitedPasses = settings.passMode === 'unlimited';
      saveSettings(settings);
      renderPoolUI();
    }),
  );
  view.querySelectorAll('[data-ts-penalty]').forEach((b) =>
    b.addEventListener('click', () => { settings.tabooPenalty = Number(b.dataset.tsPenalty); saveSettings(settings); renderPoolUI(); }),
  );
  view.querySelector('[data-ts-golden]').addEventListener('change', (e) => {
    settings.goldenCards = e.target.checked;
    saveSettings(settings);
    renderPoolUI();
  });
  view.querySelectorAll('[data-ts-stepper]').forEach((st) => {
    const k = st.dataset.tsStepper;
    st.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ts-step]');
      if (!btn) return;
      settings[k] = clamp(settings[k] + Number(btn.dataset.tsStep), tsLimitsMap[k].min, tsLimitsMap[k].max);
      saveSettings(settings);
      renderPoolUI();
    });
  });

  view.querySelector('[data-action="manage-sets"]').addEventListener('click', () => navigate('wordsets'));
  view.querySelector('[data-action="settings"]').addEventListener('click', () => navigate('settings'));
  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('menu')),
  );

  view.querySelector('[data-action="start"]').addEventListener('click', async () => {
    const pending = [...view.querySelectorAll('.add-player input')].find((i) => i.value.trim());
    if (pending) {
      await alertDialog({ title: 'Eklenmemiş oyuncu', message: `"${pending.value.trim()}" adı yazıldı ama eklenmedi. Lütfen "Ekle" butonuna basın veya alanı temizleyin.` });
      pending.focus();
      return;
    }
    const blueName = teams.blue.name.trim() || DEFAULT_TEAMS.blue.name;
    const redName = teams.red.name.trim() || DEFAULT_TEAMS.red.name;
    if (norm(blueName) === norm(redName)) {
      await alertDialog({ title: 'Takım adları', message: 'İki takımın adı birbirinden farklı olmalı.' });
      return;
    }
    if (teams.blue.players.length < MIN_PLAYERS_PER_TEAM || teams.red.players.length < MIN_PLAYERS_PER_TEAM) {
      const missing = [
        teams.blue.players.length < MIN_PLAYERS_PER_TEAM && `${blueName} (${teams.blue.players.length}/${MIN_PLAYERS_PER_TEAM})`,
        teams.red.players.length < MIN_PLAYERS_PER_TEAM && `${redName} (${teams.red.players.length}/${MIN_PLAYERS_PER_TEAM})`,
      ].filter(Boolean).join(' ve ');
      await alertDialog({
        title: 'Oyuncu eksik',
        message: `Oyunu başlatmak için her iki takımda da en az ${MIN_PLAYERS_PER_TEAM} oyuncu (toplam ${MIN_PLAYERS_PER_TEAM * 2} kişi) bulunmalı. Lütfen ${missing} için oyuncu ekleyin.`,
      });
      return;
    }

    const { activeSets, pool, minNeeded } = computePool();
    if (pool.length < minNeeded) {
      await alertDialog({
        title: 'Yetersiz kelime',
        message: `Seçili kelime havuzunda ${pool.length} kelime var. Oyunu başlatmak için en az ${minNeeded} kelime gerekli. Kelime Setleri bölümünden kelime ekleyebilir veya daha fazla set/zorluk seçebilirsiniz.`,
      });
      return;
    }

    teams.blue.name = blueName;
    teams.red.name = redName;
    persist();

    const diffNames = DIFFICULTIES.filter((d) => selectedDifficulties.includes(d.id)).map((d) => d.label);
    const setSummary = activeSets.map((s) => s.name).join(' + ');
    const diffSummary = diffNames.length === DIFFICULTIES.length ? 'Tüm Zorluklar' : diffNames.join(', ');

    const GameCls = gameMode === 'bomb' ? BombGame : (gameMode === 'minwords' ? MinWordsGame : TabuGame);
    const game = new GameCls({ teams, settings, words: pool, seenIds: getSeenWords() });
    game.wordSet = selectedSetIds.join(',');
    game.wordSetLabel = `${setSummary} (${diffSummary})`;
    const targetScreen = gameMode === 'bomb' ? 'bombintro' : (gameMode === 'minwords' ? 'minwordsintro' : 'turnintro');
    navigate(targetScreen, { game });
  });
}
