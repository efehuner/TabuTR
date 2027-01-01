/** Oyun geçmişi ve tüm zamanların liderlik tablosu. */
import { navigate } from '../router.js';
import { headerHTML, openModal, confirmDialog, toast } from '../ui.js';
import { getHistory, clearHistory } from '../storage.js';
import { SET_LABELS } from '../config.js';
import { esc, formatDate } from '../utils.js';

function winnerText(g) {
  if (g.winner === 'draw') return 'Berabere';
  return `${g.winner === 'blue' ? g.blueName : g.redName} kazandı`;
}

function modeBadge(mode) {
  if (mode === 'charades') return '🎬 Sessiz Sinema';
  if (mode === 'puppet') return '🪆 Kukla';
  if (mode === 'bomb') return '💣 Bomba';
  if (mode === 'minwords') return '🗣️ Az Kelime';
  return '🎯 Tabu';
}

function showDetail(g) {
  const turns = Array.isArray(g.turns) ? g.turns : [];
  const body = `
    <div class="history-detail">
      <p class="muted">${esc(formatDate(g.date))}</p>
      <div class="final-scores compact">
        <div class="final final-blue ${g.winner === 'blue' ? 'winner' : ''}">
          <span class="final-name">${esc(g.blueName)}</span>
          <span class="final-score">${g.blueScore}</span>
        </div>
        <div class="final-vs">–</div>
        <div class="final final-red ${g.winner === 'red' ? 'winner' : ''}">
          <span class="final-name">${esc(g.redName)}</span>
          <span class="final-score">${g.redScore}</span>
        </div>
      </div>
      <dl class="detail-grid">
        <dt>Oyun türü</dt><dd>${modeBadge(g.mode)}</dd>
        <dt>Kazanan</dt><dd>${esc(winnerText(g))}</dd>
        <dt>Oynanan tur</dt><dd>${g.roundsPlayed}</dd>
        ${g.settings ? `${g.mode === 'bomb' && g.settings.bombRange ? `<dt>Bomba süresi</dt><dd>${esc(g.settings.bombRange)}</dd>` : (g.mode === 'minwords' ? `<dt>Pas cezası</dt><dd>+${g.settings.minWordsPassPenalty || 4} kelime</dd>` : `<dt>Tur süresi</dt><dd>${g.settings.turnTime} sn</dd>`)}<dt>Pas hakkı</dt><dd>${g.settings.unlimitedPasses || g.settings.passMode === 'unlimited' ? 'Sınırsız' : (g.settings.passMode === 'turn' ? `${g.settings.turnPasses} / tur` : `${g.settings.passes} / takım`)}</dd>` : ''}
        ${g.wordSetLabel || g.wordSet ? `<dt>Kelime seti</dt><dd>${esc(g.wordSetLabel || SET_LABELS[g.wordSet] || g.wordSet)}</dd>` : ''}
        ${g.bluePlayers ? `<dt class="txt-blue">${esc(g.blueName)}</dt><dd>${g.bluePlayers.map(esc).join(', ')}</dd>` : ''}
        ${g.redPlayers ? `<dt class="txt-red">${esc(g.redName)}</dt><dd>${g.redPlayers.map(esc).join(', ')}</dd>` : ''}
      </dl>
      ${turns.length ? `
        <h4>Tur Ayrıntıları</h4>
        <div class="table-wrap">
          <table class="turn-table">
            <thead><tr><th>Tur</th><th>Anlatan</th><th>✔</th><th>✖</th><th>⏭</th><th>${g.mode === 'minwords' ? 'Kelime' : 'Puan'}</th></tr></thead>
            <tbody>
              ${turns.map((t) => {
                const pts = Number.isFinite(t.points) ? t.points : (t.correct - t.taboo);
                return `
                <tr class="row-${t.team}">
                  <td>${t.round}</td>
                  <td><span class="team-dot dot-${t.team}"></span>${esc(t.player)}</td>
                  <td>${t.correct}</td><td>${t.taboo}</td><td>${t.pass}</td>
                  <td><b>${g.mode !== 'minwords' && pts > 0 ? '+' : ''}${pts}</b></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : ''}
    </div>`;
  openModal({ title: 'Oyun Ayrıntısı', body, actions: [{ label: 'Kapat', kind: 'btn-primary' }] });
}

function computeLeaderboard(history) {
  let totalCorrect = 0;
  let totalTaboo = 0;
  let totalPass = 0;
  const players = new Map();
  const teamScores = [];

  for (const g of history) {
    if (g.mode !== 'minwords') {
      teamScores.push({ team: g.blueName, score: g.blueScore, date: g.date, key: 'blue' });
      teamScores.push({ team: g.redName, score: g.redScore, date: g.date, key: 'red' });
    }

    for (const t of (g.turns || [])) {
      totalCorrect += t.correct || 0;
      totalTaboo += t.taboo || 0;
      totalPass += t.pass || 0;

      const cur = players.get(t.player) || { name: t.player, correct: 0, taboo: 0, pass: 0, points: 0, turns: 0 };
      cur.correct += t.correct || 0;
      cur.taboo += t.taboo || 0;
      cur.pass += t.pass || 0;
      cur.points += Number.isFinite(t.points) ? t.points : ((t.correct || 0) - (t.taboo || 0));
      cur.turns += 1;
      players.set(t.player, cur);
    }
  }

  const playerList = [...players.values()];
  const topExplainers = playerList
    .slice()
    .sort((a, b) => (b.correct - a.correct) || (b.points - a.points))
    .slice(0, 5);
  const topTaboos = playerList
    .filter((p) => p.taboo > 0)
    .sort((a, b) => (b.taboo - a.taboo) || (a.correct - b.correct))
    .slice(0, 5);
  const topTeams = teamScores
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return {
    totalGames: history.length,
    totalCorrect,
    totalTaboo,
    totalPass,
    topExplainers,
    topTaboos,
    topTeams,
  };
}

function renderLeaderboardHTML(history) {
  if (!history.length) {
    return `
      <div class="empty-state card">
        <div class="big-emoji">📊</div>
        <p>Liderlik tablosu için en az 1 tamamlanmış oyun gerekli.</p>
        <button class="btn btn-play" type="button" data-action="play">▶ Hemen Oyna</button>
      </div>`;
  }

  const stats = computeLeaderboard(history);
  const medals = ['🥇', '🥈', '🥉'];

  return `
    <div class="stats-grid">
      <div class="card stat-box"><span class="muted small">Toplam Oyun</span><b>${stats.totalGames}</b></div>
      <div class="card stat-box"><span class="muted small">Toplam Doğru</span><b class="txt-green">${stats.totalCorrect}</b></div>
      <div class="card stat-box"><span class="muted small">Toplam Tabu</span><b class="txt-red">${stats.totalTaboo}</b></div>
      <div class="card stat-box"><span class="muted small">Toplam Pas</span><b>${stats.totalPass}</b></div>
    </div>

    <div class="leader-grid">
      <section class="card">
        <h3 class="section-title">🥇 En Çok Doğru Bilenler</h3>
        ${stats.topExplainers.length ? `
          <ol class="leader-list">
            ${stats.topExplainers.map((p, i) => `
              <li class="leader-row">
                <span class="leader-rank">${medals[i] || `${i + 1}.`}</span>
                <div class="leader-info">
                  <strong>${esc(p.name)}</strong>
                  <small class="muted">${p.turns} tur · ${p.points >= 0 ? '+' : ''}${p.points} net puan</small>
                </div>
                <span class="badge badge-ok">${p.correct} doğru</span>
              </li>`).join('')}
          </ol>` : '<p class="muted small">Henüz tur verisi yok.</p>'}
      </section>

      <section class="card">
        <h3 class="section-title">🚨 En Çok Tabu Yapanlar</h3>
        ${stats.topTaboos.length ? `
          <ol class="leader-list">
            ${stats.topTaboos.map((p, i) => `
              <li class="leader-row">
                <span class="leader-rank">${medals[i] || `${i + 1}.`}</span>
                <div class="leader-info">
                  <strong>${esc(p.name)}</strong>
                  <small class="muted">${p.turns} tur · ${p.correct} doğru</small>
                </div>
                <span class="badge badge-warn">${p.taboo} tabu</span>
              </li>`).join('')}
          </ol>` : '<p class="muted small">Henüz kimse tabu yapmamış. 👏</p>'}
      </section>
    </div>

    <section class="card">
      <h3 class="section-title">🏅 En Yüksek Takım Skorları</h3>
      <ol class="leader-list">
        ${stats.topTeams.map((t, i) => `
          <li class="leader-row">
            <span class="leader-rank">${medals[i] || `${i + 1}.`}</span>
            <div class="leader-info">
              <strong><span class="team-dot dot-${t.key}"></span>${esc(t.team)}</strong>
              <small class="muted">${esc(formatDate(t.date))}</small>
            </div>
            <span class="badge">${t.score} puan</span>
          </li>`).join('')}
      </ol>
    </section>`;
}

export function renderHistory(view, { tab = 'games' } = {}) {
  const history = getHistory();

  view.innerHTML = `
    ${headerHTML('Oyun Geçmişi')}
    <div class="container narrow">
      <div class="tabs" role="tablist">
        <button class="tab ${tab === 'games' ? 'active' : ''}" role="tab" aria-selected="${tab === 'games'}" type="button" data-history-tab="games">🏆 Oyunlar (${history.length})</button>
        <button class="tab ${tab === 'leaderboard' ? 'active' : ''}" role="tab" aria-selected="${tab === 'leaderboard'}" type="button" data-history-tab="leaderboard">📊 Liderlik Tablosu</button>
      </div>

      ${tab === 'leaderboard' ? renderLeaderboardHTML(history) : (history.length ? `
        <p class="muted small">${history.length} tamamlanmış oyun. Ayrıntılar için bir oyuna dokunun.</p>
        <ul class="history-list">
          ${history.map((g, i) => `
            <li>
              <button class="card history-item win-${g.winner}" type="button" data-idx="${i}">
                <div class="history-top">
                  <span class="muted small">${esc(formatDate(g.date))}</span>
                  <div class="row-actions">
                    <span class="badge">${modeBadge(g.mode)}</span>
                    <span class="badge">${g.roundsPlayed} tur</span>
                  </div>
                </div>
                <div class="history-score">
                  <span class="txt-blue">${esc(g.blueName)}</span>
                  <b>${g.blueScore} – ${g.redScore}</b>
                  <span class="txt-red">${esc(g.redName)}</span>
                </div>
                <div class="history-winner">${g.winner === 'draw' ? '🤝' : '🏆'} ${esc(winnerText(g))}</div>
              </button>
            </li>`).join('')}
        </ul>` : `
        <div class="empty-state card">
          <div class="big-emoji">🗂️</div>
          <p>Henüz tamamlanmış oyun yok.</p>
          <button class="btn btn-play" type="button" data-action="play">▶ Hemen Oyna</button>
        </div>`)}
      <div class="bottom-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">← Ana Menü</button>
        <button class="btn btn-danger" type="button" data-action="clear" ${history.length ? '' : 'disabled'}>Geçmişi Temizle</button>
      </div>
    </div>`;

  view.querySelectorAll('[data-history-tab]').forEach((b) =>
    b.addEventListener('click', () => navigate('history', { tab: b.dataset.historyTab })),
  );
  view.querySelectorAll('[data-idx]').forEach((b) =>
    b.addEventListener('click', () => showDetail(history[Number(b.dataset.idx)])),
  );
  view.querySelector('[data-action="play"]')?.addEventListener('click', () => navigate('gameselect'));
  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('menu')),
  );
  view.querySelector('[data-action="clear"]').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Geçmişi temizle',
      message: 'Tüm oyun geçmişi kalıcı olarak silinecek. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?',
      confirmLabel: 'Evet, Temizle',
      danger: true,
    });
    if (!ok) return;
    clearHistory();
    toast('Oyun geçmişi temizlendi.', 'success');
    navigate('history', { tab });
  });
}
