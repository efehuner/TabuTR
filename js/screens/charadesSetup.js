/** Sessiz Sinema kurulum ekranı: takımlar, oynanış türleri, kategoriler ve kurallar. */
import { navigate } from '../router.js';
import { headerHTML, toast, alertDialog } from '../ui.js';
import {
  getLastTeams,
  saveLastTeams,
  getCharadesSettings,
  saveCharadesSettings,
  getCharadesWords,
  getCharadesTasks,
  getCharadesScenes,
  getSeenCharades,
} from '../storage.js';
import {
  CHARADES_MIN_PLAYERS_PER_TEAM,
  DEFAULT_TEAMS,
  TIME_OPTIONS,
  ROUND_LIMITS,
  TARGET_SCORE_LIMITS,
  CHARADES_PASS_LIMITS,
  TURN_PASS_LIMITS,
  TABOO_PENALTIES,
  CHARADES_MODES,
  CHARADES_DIFFICULTIES,
  CHARADES_CATEGORIES,
  CHARADES_BONUS_OPTIONS,
  CHARADES_SCENE_POINT_OPTIONS,
} from '../config.js';
import { CharadesGame } from '../charadesGame.js';
import { esc, norm, clamp } from '../utils.js';

const MAX_NAME = 24;

export function renderCharadesSetup(view) {
  const teams = getLastTeams();
  const cs = getCharadesSettings();

  const teamCard = (key, label) => `
    <section class="card team-card team-${key}">
      <div class="team-head">
        <span class="team-dot dot-${key}"></span>
        <input class="team-name" data-team-name="${key}" value="${esc(teams[key].name)}" maxlength="${MAX_NAME}" aria-label="${label} adı" />
      </div>
      <form class="add-player" data-add="${key}" autocomplete="off">
        <input name="player" maxlength="${MAX_NAME}" placeholder="Oyuncu adı ekle..." aria-label="${label} için oyuncu adı" />
        <button class="btn btn-team" type="submit">Ekle</button>
      </form>
      <ul class="player-list" data-players="${key}"></ul>
      <p class="empty-players muted small" data-empty="${key}">Henüz oyuncu eklenmedi (en az ${CHARADES_MIN_PLAYERS_PER_TEAM} kişi).</p>
    </section>`;

  const stepper = (key, label, min, max, stepSize = 1) => `
    <div class="setting" data-cs-row="${key}">
      <div class="setting-text"><label>${label}</label></div>
      <div class="stepper" data-cs-stepper="${key}">
        <button class="btn btn-step" type="button" data-cs-step="-${stepSize}" aria-label="${label} azalt">−</button>
        <output data-cs-out="${key}">${cs[key]}</output>
        <button class="btn btn-step" type="button" data-cs-step="${stepSize}" aria-label="${label} artır">+</button>
      </div>
    </div>`;

  view.innerHTML = `
    ${headerHTML('🎬 Sessiz Sinema', { back: true })}
    <div class="container">
      <div class="teams-grid">
        ${teamCard('blue', 'Mavi Takım')}
        ${teamCard('red', 'Kırmızı Takım')}
      </div>

      <section class="card">
        <h3 class="section-title">Oynanış Türleri</h3>
        <p class="muted small">Birden fazla tür seçilebilir.</p>
        <div class="mode-select-grid" role="group" aria-label="Sessiz Sinema oynanış türleri">
          ${CHARADES_MODES.map((m) => `
            <button type="button" role="checkbox" class="mode-card" data-cs-mode="${m.id}" aria-checked="false">
              <span class="mode-icon">${m.icon}</span>
              <div>
                <b>${m.label}</b>
                <small>${m.desc}</small>
              </div>
            </button>
          `).join('')}
        </div>
        <p class="hint" data-cs-mode-guide></p>
      </section>

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Zorluk ve Kategoriler</h3>
          <button class="btn btn-ghost btn-sm" type="button" data-action="custom-cards">📚 Kartları Yönet</button>
        </div>
        <div class="diff-filter-row" role="group" aria-label="Zorluk seviyesi">
          ${CHARADES_DIFFICULTIES.map((d) => `
            <button type="button" role="checkbox" class="diff-chip diff-${d.id}" data-cs-diff="${d.id}" aria-checked="false">${d.label}</button>
          `).join('')}
        </div>

        <div class="section-head-row" style="margin-top: 12px;">
          <span class="subconfig-label">Kategoriler</span>
          <div class="row-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-cs-cats="all">Tümü</button>
            <button type="button" class="btn btn-ghost btn-sm" data-cs-cats="none">Temizle</button>
          </div>
        </div>
        <div class="diff-filter-row" role="group" aria-label="Kategoriler">
          ${CHARADES_CATEGORIES.map((c) => `
            <button type="button" role="checkbox" class="diff-chip" data-cs-cat="${c.id}" aria-checked="false">${c.label}</button>
          `).join('')}
        </div>
        <p class="hint" data-cs-hint></p>
      </section>

      <section class="card">
        <h3 class="section-title">Oyun Ayarları</h3>

        <div class="setting setting-col">
          <div class="setting-text"><label>Oyun Bitiş Modu</label></div>
          <div class="segmented" role="radiogroup" aria-label="Oyun bitiş modu">
            <button type="button" role="radio" class="seg" data-cs-winmode="rounds">Tur Sayısı</button>
            <button type="button" role="radio" class="seg" data-cs-winmode="targetScore">Hedef Puan</button>
          </div>
        </div>

        ${stepper('rounds', `Tur Sayısı (${ROUND_LIMITS.min}–${ROUND_LIMITS.max})`, ROUND_LIMITS.min, ROUND_LIMITS.max, 1)}
        ${stepper('targetScore', `Hedef Puan (${TARGET_SCORE_LIMITS.min}–${TARGET_SCORE_LIMITS.max})`, TARGET_SCORE_LIMITS.min, TARGET_SCORE_LIMITS.max, 5)}

        <div class="setting setting-col">
          <div class="setting-text"><label>Tur Süresi</label></div>
          <div class="segmented" role="radiogroup" aria-label="Tur süresi">
            ${TIME_OPTIONS.map((t) => `<button type="button" role="radio" class="seg" data-cs-time="${t}">${t} sn</button>`).join('')}
          </div>
        </div>

        <div class="setting setting-col">
          <div class="setting-text"><label>Pas Sistemi</label></div>
          <div class="segmented" role="radiogroup" aria-label="Pas sistemi">
            <button type="button" role="radio" class="seg" data-cs-passmode="game">Oyun Boyunca</button>
            <button type="button" role="radio" class="seg" data-cs-passmode="turn">Tur Başına</button>
            <button type="button" role="radio" class="seg" data-cs-passmode="unlimited">Sınırsız</button>
          </div>
        </div>

        ${stepper('passes', `Toplam Pas Hakkı (${CHARADES_PASS_LIMITS.min}–${CHARADES_PASS_LIMITS.max})`, CHARADES_PASS_LIMITS.min, CHARADES_PASS_LIMITS.max, 1)}
        ${stepper('turnPasses', `Tur Başına Pas Hakkı (${TURN_PASS_LIMITS.min}–${TURN_PASS_LIMITS.max})`, TURN_PASS_LIMITS.min, TURN_PASS_LIMITS.max, 1)}

        <div class="setting setting-col">
          <div class="setting-text"><label>🗣️ Konuştu Cezası</label></div>
          <div class="segmented" role="radiogroup" aria-label="Konuştu cezası">
            ${TABOO_PENALTIES.map((p) => `<button type="button" role="radio" class="seg" data-cs-foul="${p}">${p === 0 ? 'Ceza Yok (0)' : `−${p} Puan`}</button>`).join('')}
          </div>
        </div>

        <div class="setting setting-col" data-cs-row="bonus">
          <div class="setting-text">
            <label>🕵️ Gizli Görev Bonus Puanı</label>
            <small>Kelime bilinip gizli görev de yapılırsa eklenecek bonus.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Gizli görev bonusu">
            ${CHARADES_BONUS_OPTIONS.map((b) => `<button type="button" role="radio" class="seg" data-cs-bonus="${b}">+${b} Puan</button>`).join('')}
          </div>
        </div>

        <div class="setting setting-col" data-cs-row="scene">
          <div class="setting-text">
            <label>📖 Sahne Puanı</label>
            <small>Varsayılan sahne kartları bilindiğinde verilecek puan.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Sahne puanı">
            ${CHARADES_SCENE_POINT_OPTIONS.map((p) => `<button type="button" role="radio" class="seg" data-cs-scenep="${p}">+${p} Puan</button>`).join('')}
          </div>
        </div>
        <p class="hint" data-cs-mode-guide></p>
      </section>

      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">Geri</button>
        <button class="btn btn-play btn-lg" type="button" data-action="start">▶ Başlat</button>
      </div>
    </div>`;

  const persistTeams = () => saveLastTeams(teams);
  const persistSettings = () => saveCharadesSettings(cs);

  const renderPlayers = (key) => {
    const list = teams[key].players;
    const ul = view.querySelector(`[data-players="${key}"]`);
    view.querySelector(`[data-empty="${key}"]`).classList.toggle('hidden', list.length > 0);
    ul.innerHTML = list.map((p, i) => `
      <li class="player">
        <span>${esc(p)}</span>
        <button class="icon-btn" type="button" data-remove="${key}:${i}" aria-label="${esc(p)} sil">✕</button>
      </li>`).join('');
  };

  const buildPools = () => {
    const diffSet = new Set(cs.difficulties);
    const catSet = new Set(cs.categories);
    const words = getCharadesWords().filter((w) => diffSet.has(w.difficulty) && catSet.has(w.category));
    const tasks = getCharadesTasks().filter((t) => diffSet.has(t.difficulty));
    const scenes = getCharadesScenes().filter((s) => diffSet.has(s.difficulty) && catSet.has(s.category));
    return { words, tasks, scenes };
  };

  const limits = {
    rounds: ROUND_LIMITS,
    targetScore: TARGET_SCORE_LIMITS,
    passes: CHARADES_PASS_LIMITS,
    turnPasses: TURN_PASS_LIMITS,
  };

  const refreshUI = () => {
    view.querySelectorAll('[data-cs-winmode]').forEach((b) => {
      const on = b.dataset.csWinmode === cs.winMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelector('[data-cs-row="rounds"]').classList.toggle('hidden', cs.winMode !== 'rounds');
    view.querySelector('[data-cs-row="targetScore"]').classList.toggle('hidden', cs.winMode !== 'targetScore');

    view.querySelectorAll('[data-cs-passmode]').forEach((b) => {
      const on = b.dataset.csPassmode === cs.passMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelector('[data-cs-row="passes"]').classList.toggle('hidden', cs.passMode !== 'game');
    view.querySelector('[data-cs-row="turnPasses"]').classList.toggle('hidden', cs.passMode !== 'turn');

    view.querySelectorAll('[data-cs-foul]').forEach((b) => {
      const on = Number(b.dataset.csFoul) === cs.foulPenalty;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-cs-mode]').forEach((b) => {
      const on = cs.modes.includes(b.dataset.csMode);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-cs-diff]').forEach((b) => {
      const on = cs.difficulties.includes(b.dataset.csDiff);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-cs-cat]').forEach((b) => {
      const on = cs.categories.includes(b.dataset.csCat);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-cs-winmode]').forEach((b) =>
    b.addEventListener('click', () => { cs.winMode = b.dataset.csWinmode; persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-cs-passmode]').forEach((b) =>
    b.addEventListener('click', () => {
      cs.passMode = b.dataset.csPassmode;
      cs.unlimitedPasses = cs.passMode === 'unlimited';
      persistSettings();
      refreshUI();
    }),
  );
  view.querySelectorAll('[data-cs-foul]').forEach((b) =>
    b.addEventListener('click', () => { cs.foulPenalty = Number(b.dataset.csFoul); persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-cs-time]').forEach((b) => {
      const on = Number(b.dataset.csTime) === cs.turnTime;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-cs-bonus]').forEach((b) => {
      const on = Number(b.dataset.csBonus) === cs.secretTaskBonus;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-cs-scenep]').forEach((b) => {
      const on = Number(b.dataset.csScenep) === cs.scenePoints;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    for (const k of ['rounds', 'targetScore', 'passes', 'turnPasses']) {
      view.querySelector(`[data-cs-out="${k}"]`).textContent = cs[k];
      const st = view.querySelector(`[data-cs-stepper="${k}"]`);
      st.querySelector('[data-cs-step^="-"]').disabled = cs[k] <= limits[k].min;
      st.querySelector('[data-cs-step]:not([data-cs-step^="-"])').disabled = cs[k] >= limits[k].max;
    }

    view.querySelector('[data-cs-row="bonus"]').classList.toggle('hidden', !cs.modes.includes('secret_task'));
    view.querySelector('[data-cs-row="scene"]').classList.toggle('hidden', !cs.modes.includes('scene'));

    const guide = view.querySelector('[data-cs-mode-guide]');
    if (guide) {
      const parts = [];
      if (cs.modes.includes('classic')) {
        parts.push('🎭 Klasik: Konuşmadan hareketlerle kelimeyi anlat (+1 puan).');
      }
      if (cs.modes.includes('secret_task')) {
        parts.push(`🕵️ Gizli Görevli: Kelimeyi anlatırken gizli görevi de kimseye söylemeden yap (+${cs.secretTaskBonus} bonus).`);
      }
      if (cs.modes.includes('scene')) {
        parts.push(`📖 Sahne & Hikâye: Ekranda kısa bir olay çıkar. Anlatıcı konuşmadan sahneyi canlandırır; takımı alttaki ana olayı bilince DOĞRU'ya basılır (+${cs.scenePoints} puan).`);
      }
      guide.textContent = parts.join(' ');
    }

    const { words, tasks, scenes } = buildPools();
    const hint = view.querySelector('[data-cs-hint]');
    const needsWord = cs.modes.includes('classic') || cs.modes.includes('secret_task');
    const okPool = (!needsWord || words.length > 0)
      && (!cs.modes.includes('secret_task') || tasks.length > 0)
      && (!cs.modes.includes('scene') || scenes.length > 0);
    if (!okPool) {
      hint.textContent = '⚠️ Seçili mod, zorluk veya kategoriler için yeterli kart yok. Lütfen seçimleri genişletin.';
      hint.classList.add('hint-warn');
    } else {
      hint.textContent = `✅ Hazır havuz: ${words.length} kelime · ${tasks.length} görev · ${scenes.length} sahne.`;
      hint.classList.remove('hint-warn');
    }
  };

  renderPlayers('blue');
  renderPlayers('red');
  refreshUI();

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
      persistTeams();
    });
  });

  view.querySelectorAll('[data-players]').forEach((ul) =>
    ul.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove]');
      if (!btn) return;
      const [key, idx] = btn.dataset.remove.split(':');
      teams[key].players.splice(Number(idx), 1);
      renderPlayers(key);
      persistTeams();
    }),
  );

  view.querySelectorAll('[data-team-name]').forEach((inp) => {
    inp.addEventListener('input', () => { teams[inp.dataset.teamName].name = inp.value; persistTeams(); });
    inp.addEventListener('blur', () => {
      const key = inp.dataset.teamName;
      if (!inp.value.trim()) {
        teams[key].name = DEFAULT_TEAMS[key].name;
        inp.value = teams[key].name;
        persistTeams();
      }
    });
  });

  view.querySelectorAll('[data-cs-mode]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.csMode;
      if (cs.modes.includes(id)) {
        if (cs.modes.length === 1) {
          toast('En az bir oynanış türü seçili olmalı.', 'error');
          return;
        }
        cs.modes = cs.modes.filter((m) => m !== id);
      } else {
        cs.modes = [...cs.modes, id];
      }
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-cs-diff]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.csDiff;
      if (cs.difficulties.includes(id)) {
        if (cs.difficulties.length === 1) {
          toast('En az bir zorluk seviyesi seçili olmalı.', 'error');
          return;
        }
        cs.difficulties = cs.difficulties.filter((d) => d !== id);
      } else {
        cs.difficulties = [...cs.difficulties, id];
      }
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-cs-cat]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.csCat;
      if (cs.categories.includes(id)) {
        if (cs.categories.length === 1) {
          toast('En az bir kategori seçili olmalı.', 'error');
          return;
        }
        cs.categories = cs.categories.filter((c) => c !== id);
      } else {
        cs.categories = [...cs.categories, id];
      }
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-cs-cats]').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.csCats === 'all') {
        cs.categories = CHARADES_CATEGORIES.map((c) => c.id);
      } else {
        cs.categories = [CHARADES_CATEGORIES[0].id];
        toast('En az 1 kategori bırakıldı.', 'info');
      }
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-cs-winmode]').forEach((b) =>
    b.addEventListener('click', () => { cs.winMode = b.dataset.csWinmode; persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-cs-passmode]').forEach((b) =>
    b.addEventListener('click', () => {
      cs.passMode = b.dataset.csPassmode;
      cs.unlimitedPasses = cs.passMode === 'unlimited';
      persistSettings();
      refreshUI();
    }),
  );
  view.querySelectorAll('[data-cs-foul]').forEach((b) =>
    b.addEventListener('click', () => { cs.foulPenalty = Number(b.dataset.csFoul); persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-cs-time]').forEach((b) =>
    b.addEventListener('click', () => { cs.turnTime = Number(b.dataset.csTime); persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-cs-bonus]').forEach((b) =>
    b.addEventListener('click', () => { cs.secretTaskBonus = Number(b.dataset.csBonus); persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-cs-scenep]').forEach((b) =>
    b.addEventListener('click', () => { cs.scenePoints = Number(b.dataset.csScenep); persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-cs-stepper]').forEach((st) => {
    const k = st.dataset.csStepper;
    st.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cs-step]');
      if (!btn) return;
      cs[k] = clamp(cs[k] + Number(btn.dataset.csStep), limits[k].min, limits[k].max);
      persistSettings();
      refreshUI();
    });
  });

  view.querySelector('[data-action="custom-cards"]').addEventListener('click', () =>
    navigate('charadeseditor', { from: 'charadessetup' }),
  );
  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('gameselect')),
  );

  view.querySelector('[data-action="start"]').addEventListener('click', async () => {
    const pending = [...view.querySelectorAll('.add-player input')].find((i) => i.value.trim());
    if (pending) {
      await alertDialog({
        title: 'Eklenmemiş oyuncu',
        message: `"${pending.value.trim()}" adı yazıldı ama eklenmedi. Lütfen "Ekle" butonuna basın veya alanı temizleyin.`,
      });
      pending.focus();
      return;
    }

    const bCount = teams.blue.players.length;
    const rCount = teams.red.players.length;
    if (bCount < CHARADES_MIN_PLAYERS_PER_TEAM || rCount < CHARADES_MIN_PLAYERS_PER_TEAM) {
      await alertDialog({
        title: 'Oyuncular eksik',
        message: `Sessiz Sinema için her iki takımda da en az ${CHARADES_MIN_PLAYERS_PER_TEAM} oyuncu olmalı.`,
      });
      return;
    }

    const { words, tasks, scenes } = buildPools();
    const needsWord = cs.modes.includes('classic') || cs.modes.includes('secret_task');
    if ((needsWord && !words.length) || (cs.modes.includes('secret_task') && !tasks.length) || (cs.modes.includes('scene') && !scenes.length)) {
      await alertDialog({
        title: 'Kart havuzu yetersiz',
        message: 'Seçili oynanış türü, zorluk veya kategoriler için kart bulunamadı. Lütfen en az bir kategori/zorluk daha seçin.',
      });
      return;
    }

    teams.blue.name = teams.blue.name.trim() || DEFAULT_TEAMS.blue.name;
    teams.red.name = teams.red.name.trim() || DEFAULT_TEAMS.red.name;
    persistTeams();
    persistSettings();

    const game = new CharadesGame({
      teams,
      settings: cs,
      words,
      tasks,
      scenes,
      seenIds: getSeenCharades(),
    });
    navigate('charadesintro', { game });
  });
}
