/** Oyun geçmişi: liste, ayrıntı ve temizleme. */
import { navigate } from '../router.js';
import { headerHTML, openModal, confirmDialog, toast } from '../ui.js';
import { getHistory, clearHistory } from '../storage.js';
import { SET_LABELS } from '../config.js';
import { esc, formatDate } from '../utils.js';

function winnerText(g) {
  if (g.winner === 'draw') return 'Berabere';
  return `${g.winner === 'blue' ? g.blueName : g.redName} kazandı`;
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
        <dt>Kazanan</dt><dd>${esc(winnerText(g))}</dd>
        <dt>Oynanan tur</dt><dd>${g.roundsPlayed}</dd>
        ${g.settings ? `<dt>Tur süresi</dt><dd>${g.settings.turnTime} sn</dd><dt>Pas hakkı</dt><dd>${g.settings.passes} / takım</dd>` : ''}
        ${g.wordSetLabel || g.wordSet ? `<dt>Kelime seti</dt><dd>${esc(g.wordSetLabel || SET_LABELS[g.wordSet] || g.wordSet)}</dd>` : ''}
        ${g.bluePlayers ? `<dt class="txt-blue">${esc(g.blueName)}</dt><dd>${g.bluePlayers.map(esc).join(', ')}</dd>` : ''}
        ${g.redPlayers ? `<dt class="txt-red">${esc(g.redName)}</dt><dd>${g.redPlayers.map(esc).join(', ')}</dd>` : ''}
      </dl>
      ${turns.length ? `
        <h4>Tur Ayrıntıları</h4>
        <div class="table-wrap">
          <table class="turn-table">
            <thead><tr><th>Tur</th><th>Anlatan</th><th>✔</th><th>✖</th><th>⏭</th><th>Puan</th></tr></thead>
            <tbody>
              ${turns.map((t) => `
                <tr class="row-${t.team}">
                  <td>${t.round}</td>
                  <td><span class="team-dot dot-${t.team}"></span>${esc(t.player)}</td>
                  <td>${t.correct}</td><td>${t.taboo}</td><td>${t.pass}</td>
                  <td><b>${t.correct - t.taboo > 0 ? '+' : ''}${t.correct - t.taboo}</b></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>` : ''}
    </div>`;
  openModal({ title: 'Oyun Ayrıntısı', body, actions: [{ label: 'Kapat', kind: 'btn-primary' }] });
}

export function renderHistory(view) {
  const history = getHistory();

  view.innerHTML = `
    ${headerHTML('Oyun Geçmişi')}
    <div class="container narrow">
      ${history.length ? `
        <p class="muted small">${history.length} tamamlanmış oyun. Ayrıntılar için bir oyuna dokunun.</p>
        <ul class="history-list">
          ${history.map((g, i) => `
            <li>
              <button class="card history-item win-${g.winner}" type="button" data-idx="${i}">
                <div class="history-top">
                  <span class="muted small">${esc(formatDate(g.date))}</span>
                  <span class="badge">${g.roundsPlayed} tur</span>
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
        </div>`}
      <div class="bottom-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">← Ana Menü</button>
        <button class="btn btn-danger" type="button" data-action="clear" ${history.length ? '' : 'disabled'}>Geçmişi Temizle</button>
      </div>
    </div>`;

  view.querySelectorAll('[data-idx]').forEach((b) =>
    b.addEventListener('click', () => showDetail(history[Number(b.dataset.idx)])),
  );
  view.querySelector('[data-action="play"]')?.addEventListener('click', () => navigate('setup'));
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
    navigate('history');
  });
}
