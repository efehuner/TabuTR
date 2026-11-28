/** Oyun kurulumu: takımlar, oyuncular ve kelime seti seçimi. */
import { navigate } from '../router.js';
import { headerHTML, toast, alertDialog } from '../ui.js';
import { getLastTeams, saveLastTeams, getSettings, getWords, getLastWordSet, saveLastWordSet, getSeenWords } from '../storage.js';
import { MIN_WORDS, MIN_PLAYERS_PER_TEAM, SET_LABELS, DEFAULT_TEAMS } from '../config.js';
import { esc, norm } from '../utils.js';
import { TabuGame } from '../game.js';

const MAX_NAME = 24;

export function renderSetup(view) {
  const teams = getLastTeams();
  const settings = getSettings();
  let wordSet = getLastWordSet();
  const counts = { default: getWords('default').length, custom: getWords('custom').length };
  counts.mixed = counts.default + counts.custom;
  const minFor = (s) => (s === 'custom' ? MIN_WORDS.custom : MIN_WORDS.default);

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

  view.innerHTML = `
    ${headerHTML('Oyun Kurulumu', { backLabel: 'Ana Menü' })}
    <div class="container">
      <div class="teams-grid">
        ${teamPanel('blue')}
        ${teamPanel('red')}
      </div>

      <section class="card">
        <h3 class="section-title">Kelime Seti</h3>
        <div class="segmented wrap" role="radiogroup" aria-label="Kelime seti">
          ${['default', 'custom', 'mixed'].map((s) => `
            <button type="button" role="radio" class="seg" data-set="${s}">
              ${SET_LABELS[s]} <small>(${counts[s]})</small>
            </button>`).join('')}
        </div>
        <p class="hint" data-set-hint></p>
      </section>

      <section class="card summary">
        <div><span class="muted">Tur Süresi</span><b>${settings.turnTime} sn</b></div>
        <div><span class="muted">Tur Sayısı</span><b>${settings.rounds}</b></div>
        <div><span class="muted">Pas Hakkı</span><b>${settings.passes} / takım</b></div>
        <button class="btn btn-ghost btn-sm" type="button" data-action="settings">Ayarları değiştir</button>
      </section>

      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">Geri</button>
        <button class="btn btn-play btn-lg" type="button" data-action="start">▶ Başlat</button>
      </div>
    </div>`;

  const persist = () => saveLastTeams(teams);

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

  const renderSet = () => {
    view.querySelectorAll('[data-set]').forEach((b) => {
      const on = b.dataset.set === wordSet;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    const need = minFor(wordSet);
    const hint = view.querySelector('[data-set-hint]');
    hint.textContent = counts[wordSet] < need
      ? `⚠️ Bu sette ${counts[wordSet]} kelime var. Oynamak için en az ${need} kelime gerekli.`
      : `✅ ${counts[wordSet]} kelime kullanılacak. Kelimeler her oyunda yeniden karıştırılır.`;
    hint.classList.toggle('hint-warn', counts[wordSet] < need);
  };

  renderPlayers('blue');
  renderPlayers('red');
  renderSet();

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

  view.querySelectorAll('[data-set]').forEach((b) =>
    b.addEventListener('click', () => { wordSet = b.dataset.set; saveLastWordSet(wordSet); renderSet(); }),
  );

  view.querySelector('[data-action="settings"]').addEventListener('click', () => navigate('settings'));
  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('menu')),
  );

  view.querySelector('[data-action="start"]').addEventListener('click', async () => {
    // Bekleyen (eklenmemiş) oyuncu adı varsa uyar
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
    const need = minFor(wordSet);
    if (counts[wordSet] < need) {
      await alertDialog({
        title: 'Yetersiz kelime',
        message: `"${SET_LABELS[wordSet]}" setinde ${counts[wordSet]} kelime var. Oyunu başlatmak için en az ${need} kelime gerekli. Kelime Setleri bölümünden kelime ekleyebilir veya başka bir set seçebilirsiniz.`,
      });
      return;
    }

    teams.blue.name = blueName;
    teams.red.name = redName;
    persist();

    const words = [];
    if (wordSet === 'default' || wordSet === 'mixed') words.push(...getWords('default').map((w) => ({ ...w, source: 'default' })));
    if (wordSet === 'custom' || wordSet === 'mixed') words.push(...getWords('custom').map((w) => ({ ...w, source: 'custom' })));

    const game = new TabuGame({ teams, settings, words, seenIds: getSeenWords() });
    game.wordSet = wordSet;
    navigate('turnintro', { game });
  });
}
