/** Kukla Modu kurulum ekranı: takımlar, zorluk/kategori filtreleri ve oyun ayarları. */
import { navigate } from '../router.js';
import { headerHTML, toast, alertDialog } from '../ui.js';
import {
  getLastTeams,
  saveLastTeams,
  getPuppetSettings,
  savePuppetSettings,
  getPuppetCards,
  getSeenPuppet,
} from '../storage.js';
import {
  PUPPET_MIN_PLAYERS_PER_TEAM,
  DEFAULT_TEAMS,
  TIME_OPTIONS,
  ROUND_LIMITS,
  TARGET_SCORE_LIMITS,
  PASS_LIMITS,
  TURN_PASS_LIMITS,
  TABOO_PENALTIES,
  PUPPET_DIFFICULTIES,
  PUPPET_CATEGORIES,
} from '../config.js';
import { PuppetGame } from '../puppetGame.js';
import { esc, norm, clamp } from '../utils.js';

const MAX_NAME = 24;

export function renderPuppetSetup(view) {
  const teams = getLastTeams();
  const ps = getPuppetSettings();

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
      <p class="empty-players muted small" data-empty="${key}">Henüz oyuncu eklenmedi (en az ${PUPPET_MIN_PLAYERS_PER_TEAM} kişi).</p>
    </section>`;

  const stepper = (key, label, min, max, stepSize = 1) => `
    <div class="setting" data-ps-row="${key}">
      <div class="setting-text"><label>${label}</label></div>
      <div class="stepper" data-ps-stepper="${key}">
        <button class="btn btn-step" type="button" data-ps-step="-${stepSize}" aria-label="${label} azalt">−</button>
        <output data-ps-out="${key}">${ps[key]}</output>
        <button class="btn btn-step" type="button" data-ps-step="${stepSize}" aria-label="${label} artır">+</button>
      </div>
    </div>`;

  view.innerHTML = `
    ${headerHTML('🪆 Kukla Modu', { back: true })}
    <div class="container">
      <div class="teams-grid">
        ${teamCard('blue', 'Mavi Takım')}
        ${teamCard('red', 'Kırmızı Takım')}
      </div>

      <section class="card">
        <h3 class="section-title">📖 Nasıl Oynanır?</h3>
        <p class="hint" style="margin-top: 0;">
          🗣️ <b>Yönlendirici</b> ekrandaki eylemi görür ve yalnızca fiziksel komutlar verir (<em>"elini kaldır, zıpla, tutuyormuş gibi yap"</em>).
          Bilgi veya dolaylı ipucu vermek yasaktır! 🪆 <b>Kukla</b> hareketleri uygular; kukla ve takım arkadaşları ne yaptığını tahmin eder.
        </p>
      </section>

      <section class="card">
        <div class="section-head-row">
          <h3 class="section-title">Zorluk ve Kategoriler</h3>
          <button class="btn btn-ghost btn-sm" type="button" data-action="puppet-cards">📚 Kartları Yönet</button>
        </div>
        <div class="diff-filter-row" role="group" aria-label="Zorluk seviyesi">
          ${PUPPET_DIFFICULTIES.map((d) => `
            <button type="button" role="checkbox" class="diff-chip diff-${d.id}" data-ps-diff="${d.id}" aria-checked="false">${d.label}</button>
          `).join('')}
        </div>

        <div class="section-head-row" style="margin-top: 12px;">
          <span class="subconfig-label">Kategoriler</span>
          <div class="row-actions">
            <button type="button" class="btn btn-ghost btn-sm" data-ps-cats="all">Tümü</button>
            <button type="button" class="btn btn-ghost btn-sm" data-ps-cats="none">Temizle</button>
          </div>
        </div>
        <div class="diff-filter-row" role="group" aria-label="Kategoriler">
          ${PUPPET_CATEGORIES.map((c) => `
            <button type="button" role="checkbox" class="diff-chip" data-ps-cat="${c.id}" aria-checked="false">${c.label}</button>
          `).join('')}
        </div>
        <p class="hint" data-ps-hint></p>
      </section>

      <section class="card">
        <h3 class="section-title">Oyun Ayarları</h3>

        <div class="setting setting-col">
          <div class="setting-text"><label>Oyun Bitiş Modu</label></div>
          <div class="segmented" role="radiogroup" aria-label="Oyun bitiş modu">
            <button type="button" role="radio" class="seg" data-ps-winmode="rounds">Tur Sayısı</button>
            <button type="button" role="radio" class="seg" data-ps-winmode="targetScore">Hedef Puan</button>
          </div>
        </div>

        ${stepper('rounds', `Tur Sayısı (${ROUND_LIMITS.min}–${ROUND_LIMITS.max})`, ROUND_LIMITS.min, ROUND_LIMITS.max, 1)}
        ${stepper('targetScore', `Hedef Puan (${TARGET_SCORE_LIMITS.min}–${TARGET_SCORE_LIMITS.max})`, TARGET_SCORE_LIMITS.min, TARGET_SCORE_LIMITS.max, 5)}

        <div class="setting setting-col">
          <div class="setting-text"><label>Tur Süresi</label></div>
          <div class="segmented" role="radiogroup" aria-label="Tur süresi">
            ${TIME_OPTIONS.map((t) => `<button type="button" role="radio" class="seg" data-ps-time="${t}">${t} sn</button>`).join('')}
          </div>
        </div>

        <div class="setting setting-col">
          <div class="setting-text"><label>Pas Sistemi</label></div>
          <div class="segmented" role="radiogroup" aria-label="Pas sistemi">
            <button type="button" role="radio" class="seg" data-ps-passmode="game">Oyun Boyunca</button>
            <button type="button" role="radio" class="seg" data-ps-passmode="turn">Tur Başına</button>
            <button type="button" role="radio" class="seg" data-ps-passmode="unlimited">Sınırsız</button>
          </div>
        </div>

        ${stepper('passes', `Toplam Pas Hakkı (${PASS_LIMITS.min}–${PASS_LIMITS.max})`, PASS_LIMITS.min, PASS_LIMITS.max, 1)}
        ${stepper('turnPasses', `Tur Başına Pas Hakkı (${TURN_PASS_LIMITS.min}–${TURN_PASS_LIMITS.max})`, TURN_PASS_LIMITS.min, TURN_PASS_LIMITS.max, 1)}

        <div class="setting setting-col">
          <div class="setting-text"><label>🚫 İhlal (İpucu) Cezası</label></div>
          <div class="segmented" role="radiogroup" aria-label="İhlal cezası">
            ${TABOO_PENALTIES.map((p) => `<button type="button" role="radio" class="seg" data-ps-foul="${p}">${p === 0 ? 'Ceza Yok (0)' : `−${p} Puan`}</button>`).join('')}
          </div>
        </div>
      </section>

      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">Geri</button>
        <button class="btn btn-play btn-lg" type="button" data-action="start">▶ Başlat</button>
      </div>
    </div>`;

  const persistTeams = () => saveLastTeams(teams);
  const persistSettings = () => savePuppetSettings(ps);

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

  const buildPool = () => {
    const diffSet = new Set(ps.difficulties);
    const catSet = new Set(ps.categories);
    return getPuppetCards().filter((c) => diffSet.has(c.difficulty) && catSet.has(c.category));
  };

  const limits = {
    rounds: ROUND_LIMITS,
    targetScore: TARGET_SCORE_LIMITS,
    passes: PASS_LIMITS,
    turnPasses: TURN_PASS_LIMITS,
  };

  const refreshUI = () => {
    view.querySelectorAll('[data-ps-winmode]').forEach((b) => {
      const on = b.dataset.psWinmode === ps.winMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelector('[data-ps-row="rounds"]').classList.toggle('hidden', ps.winMode !== 'rounds');
    view.querySelector('[data-ps-row="targetScore"]').classList.toggle('hidden', ps.winMode !== 'targetScore');

    view.querySelectorAll('[data-ps-passmode]').forEach((b) => {
      const on = b.dataset.psPassmode === ps.passMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelector('[data-ps-row="passes"]').classList.toggle('hidden', ps.passMode !== 'game');
    view.querySelector('[data-ps-row="turnPasses"]').classList.toggle('hidden', ps.passMode !== 'turn');

    view.querySelectorAll('[data-ps-foul]').forEach((b) => {
      const on = Number(b.dataset.psFoul) === ps.foulPenalty;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-ps-diff]').forEach((b) => {
      const on = ps.difficulties.includes(b.dataset.psDiff);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-ps-cat]').forEach((b) => {
      const on = ps.categories.includes(b.dataset.psCat);
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-ps-time]').forEach((b) => {
      const on = Number(b.dataset.psTime) === ps.turnTime;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });

    for (const k of ['rounds', 'targetScore', 'passes', 'turnPasses']) {
      view.querySelector(`[data-ps-out="${k}"]`).textContent = ps[k];
      const st = view.querySelector(`[data-ps-stepper="${k}"]`);
      st.querySelector('[data-ps-step^="-"]').disabled = ps[k] <= limits[k].min;
      st.querySelector('[data-ps-step]:not([data-ps-step^="-"])').disabled = ps[k] >= limits[k].max;
    }

    const cards = buildPool();
    const hint = view.querySelector('[data-ps-hint]');
    if (!cards.length) {
      hint.textContent = '⚠️ Seçili zorluk veya kategoriler için yeterli kart yok. Lütfen seçimleri genişletin.';
      hint.classList.add('hint-warn');
    } else {
      hint.textContent = `✅ Hazır havuz: ${cards.length} kart.`;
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

  view.querySelectorAll('[data-ps-diff]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.psDiff;
      if (ps.difficulties.includes(id)) {
        if (ps.difficulties.length === 1) {
          toast('En az bir zorluk seviyesi seçili olmalı.', 'error');
          return;
        }
        ps.difficulties = ps.difficulties.filter((d) => d !== id);
      } else {
        ps.difficulties = [...ps.difficulties, id];
      }
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-ps-cat]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.psCat;
      if (ps.categories.includes(id)) {
        if (ps.categories.length === 1) {
          toast('En az bir kategori seçili olmalı.', 'error');
          return;
        }
        ps.categories = ps.categories.filter((c) => c !== id);
      } else {
        ps.categories = [...ps.categories, id];
      }
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-ps-cats]').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.psCats === 'all') {
        ps.categories = PUPPET_CATEGORIES.map((c) => c.id);
      } else {
        ps.categories = [PUPPET_CATEGORIES[0].id];
        toast('En az 1 kategori bırakıldı.', 'info');
      }
      persistSettings();
      refreshUI();
    }),
  );

  view.querySelectorAll('[data-ps-winmode]').forEach((b) =>
    b.addEventListener('click', () => { ps.winMode = b.dataset.psWinmode; persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-ps-passmode]').forEach((b) =>
    b.addEventListener('click', () => {
      ps.passMode = b.dataset.psPassmode;
      ps.unlimitedPasses = ps.passMode === 'unlimited';
      persistSettings();
      refreshUI();
    }),
  );
  view.querySelectorAll('[data-ps-foul]').forEach((b) =>
    b.addEventListener('click', () => { ps.foulPenalty = Number(b.dataset.psFoul); persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-ps-time]').forEach((b) =>
    b.addEventListener('click', () => { ps.turnTime = Number(b.dataset.psTime); persistSettings(); refreshUI(); }),
  );
  view.querySelectorAll('[data-ps-stepper]').forEach((st) => {
    const k = st.dataset.psStepper;
    st.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ps-step]');
      if (!btn) return;
      ps[k] = clamp(ps[k] + Number(btn.dataset.psStep), limits[k].min, limits[k].max);
      persistSettings();
      refreshUI();
    });
  });

  view.querySelector('[data-action="puppet-cards"]').addEventListener('click', () =>
    navigate('puppeteditor', { from: 'puppetsetup' }),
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
    if (bCount < PUPPET_MIN_PLAYERS_PER_TEAM || rCount < PUPPET_MIN_PLAYERS_PER_TEAM) {
      await alertDialog({
        title: 'Oyuncular eksik',
        message: 'Kukla Modu için her iki takımda da en az 2 oyuncu olmalı (1 Yönlendirici + 1 Kukla).',
      });
      return;
    }

    const cards = buildPool();
    if (!cards.length) {
      await alertDialog({
        title: 'Kart havuzu yetersiz',
        message: 'Seçili zorluk veya kategoriler için kart bulunamadı. Lütfen en az bir kategori/zorluk daha seçin.',
      });
      return;
    }

    teams.blue.name = teams.blue.name.trim() || DEFAULT_TEAMS.blue.name;
    teams.red.name = teams.red.name.trim() || DEFAULT_TEAMS.red.name;
    persistTeams();
    persistSettings();

    const game = new PuppetGame({
      teams,
      settings: ps,
      cards,
      seenIds: getSeenPuppet(),
    });
    navigate('puppetintro', { game });
  });
}
