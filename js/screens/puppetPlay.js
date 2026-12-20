/** Kukla Modu oyun ekranları: rol/sıra ekranı ve aktif yönlendirme ekranı. */
import { navigate } from '../router.js';
import { confirmDialog, toast } from '../ui.js';
import { getSettings, getSeenPuppet, saveSeenPuppet } from '../storage.js';
import { PHASE } from '../game.js';
import { CountdownTimer } from '../timer.js';
import { WARNING_SECONDS, PUPPET_DIFFICULTY_MAP, PUPPET_CATEGORY_MAP } from '../config.js';
import { esc } from '../utils.js';
import { playWarning, playTimeUp, playCorrect, playTaboo, playPass, unlockAudio, vibrate } from '../sound.js';

function scoreboardHTML(game, activeIdx = null) {
  return `
    <div class="scoreboard">
      ${game.teams.map((t, i) => `
        <div class="score score-${t.key} ${activeIdx === i ? 'active' : ''}">
          <span class="score-name">${esc(t.name)}</span>
          <span class="score-value" data-score="${t.key}">${t.score}</span>
          ${game.passMode === 'turn'
            ? `<span class="score-pass">Tur Başına Pas: <b>${game.turnPasses}</b></span>`
            : `<span class="score-pass">Pas: <b data-pass="${t.key}">${game.unlimitedPasses ? '∞' : t.passesLeft}</b></span>`}
        </div>`).join('')}
    </div>`;
}

function recordSeenPuppet(game) {
  if (game._seenRecorded) return;
  game._seenRecorded = true;
  const used = game.getUsedWordIds();
  if (!used.length) return;
  const set = new Set(getSeenPuppet());
  used.forEach((id) => set.add(id));
  saveSeenPuppet([...set].slice(-2000));
}

async function confirmQuit(game) {
  const ok = await confirmDialog({
    title: 'Oyundan çık',
    message: 'Oyun henüz tamamlanmadı. Çıkarsanız bu oyun kaydedilmeyecek ve ana menüye döneceksiniz. Emin misiniz?',
    confirmLabel: 'Oyundan Çık',
    danger: true,
  });
  if (ok) {
    recordSeenPuppet(game);
    navigate('menu');
  }
  return ok;
}

export function renderPuppetIntro(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase === PHASE.GAME_OVER) return navigate('results', { game });
  const turn = game.prepareTurn();
  if (!turn) return navigate('results', { game });
  const team = game.teams[turn.teamIndex];

  const roundLabel = game.winMode === 'targetScore'
    ? `Tur ${turn.round} · Hedef ${game.targetScore}`
    : `Tur ${turn.round} / ${game.rounds}`;

  view.classList.add('turn-intro', `bg-${team.key}`);
  view.innerHTML = `
    <div class="intro-top">
      <button class="btn btn-ghost-light btn-sm" type="button" data-action="quit">✕ Oyundan Çık</button>
      <span class="round-pill">🪆 ${roundLabel}</span>
    </div>
    <div class="intro-center bomb-intro-center">
      <div class="intro-team">${esc(team.name)}</div>
      <div class="intro-msg">🪆 Kukla Sırası!</div>
      <div class="puppet-roles">
        <div class="puppet-role-card">
          <span class="puppet-role-label">🗣️ Yönlendirici (Ekranı Görür)</span>
          <b class="puppet-role-name">${esc(turn.narrator)}</b>
        </div>
        <div class="puppet-role-card">
          <span class="puppet-role-label">🪆 Kukla (Hareketi Yapar)</span>
          <b class="puppet-role-name">${esc(turn.actor)}</b>
        </div>
      </div>
      <div class="intro-info">
        ${game.winMode === 'targetScore'
          ? `<div><span>Hedef Puan</span><b>${game.targetScore}</b></div>`
          : `<div><span>Kalan Tur</span><b>${game.remainingRounds}</b></div>`}
        <div><span>Süre</span><b>${game.settings.turnTime} sn</b></div>
        <div><span>${game.passMode === 'turn' ? 'Tur Pas Hakkı' : 'Takım Pas Hakkı'}</span><b>${game.unlimitedPasses ? '∞' : (game.passMode === 'turn' ? game.turnPasses : team.passesLeft)}</b></div>
      </div>
      <div class="bomb-rules">
        <div class="bomb-box-title">📖 Nasıl Oynanır?</div>
        <ol>
          <li><b>🗣️ Yönlendirici</b> yalnızca fiziksel komutlar verir (<em>"elini kaldır, zıpla, tutuyormuş gibi yap"</em>).</li>
          <li>Nesne adı, yer veya dolaylı ipucu vermek yasaktır (<b>🚫 İhlal</b>).</li>
          <li><b>🪆 Kukla</b> hareketleri uygular; kukla ve takım arkadaşları ne yaptığını tahmin eder (<b>+1 puan</b>).</li>
        </ol>
      </div>
      <button class="btn btn-start" type="button" data-action="start">▶ Başlat</button>
      <p class="intro-note">Telefonu yalnızca <b>${esc(turn.narrator)}</b> görsün. Kukla (${esc(turn.actor)}) ve takım arkadaşları ekrana bakmasın!</p>
    </div>
    ${scoreboardHTML(game, turn.teamIndex)}`;

  view.querySelector('[data-action="start"]').addEventListener('click', () => {
    unlockAudio();
    navigate('puppetplay', { game });
  });
  view.querySelector('[data-action="quit"]').addEventListener('click', () => confirmQuit(game));
}

export function renderPuppetPlay(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase !== PHASE.READY) {
    if (game.phase === PHASE.GAME_OVER) return navigate('results', { game });
    return navigate('puppetintro', { game });
  }

  const settings = getSettings();
  const turn = game.current;
  const team = game.teams[turn.teamIndex];
  game.startTurn();

  const roundPill = game.winMode === 'targetScore'
    ? `Tur ${turn.round} · Hedef ${game.targetScore}`
    : `Tur ${turn.round}/${game.rounds}`;
  const foulSub = game.foulPenalty === 0 ? 'Ceza Yok' : `−${game.foulPenalty} Puan`;

  view.classList.add('play', `play-${team.key}`);
  view.innerHTML = `
    <div class="play-top">
      <button class="btn btn-ghost btn-sm" type="button" data-action="quit">✕ Çık</button>
      <div class="play-who"><span class="team-dot dot-${team.key}"></span><b>🗣️ ${esc(turn.narrator)} → 🪆 ${esc(turn.actor)}</b> · ${esc(team.name)}</div>
      <span class="round-pill dark">${roundPill}</span>
    </div>

    <div class="timer" data-timer role="timer" aria-live="off">
      <svg viewBox="0 0 100 100" class="timer-ring" aria-hidden="true">
        <circle cx="50" cy="50" r="45" class="ring-bg"></circle>
        <circle cx="50" cy="50" r="45" class="ring-fg" data-ring></circle>
      </svg>
      <span class="timer-value" data-time>${game.settings.turnTime}</span>
    </div>

    <div class="tabu-card charades-card card-${team.key}" data-card>
      <div class="tabu-card-top">
        <div class="tabu-card-badges">
          <span class="card-diff hidden" data-card-diff></span>
          <span class="card-cat hidden" data-card-cat></span>
        </div>
        <span class="card-mode-pill">🪆 Kukla</span>
      </div>
      <div class="tabu-word" data-word></div>
      <div class="minwords-hint">🚫 Bilgi/ipucu verme! Sadece fiziksel komut ver ('elini kaldır, eğil...').</div>
    </div>

    <div class="turn-stats">
      <span>✔ <b data-stat="correct">0</b></span>
      <span>🚫 <b data-stat="foul">0</b></span>
      <span>⏭ <b data-stat="pass">0</b></span>
    </div>

    <div class="answer-buttons charades-actions" data-answers>
      <button class="btn btn-taboo" type="button" data-answer="foul">İHLAL<small>${foulSub}</small></button>
      <button class="btn btn-pass" type="button" data-answer="pass">PAS<small data-pass-left></small></button>
      <button class="btn btn-correct" type="button" data-answer="correct">DOĞRU<small>+1 Puan</small></button>
    </div>

    ${scoreboardHTML(game, turn.teamIndex)}
    <div class="turn-over-root" data-turnover></div>`;

  const $ = (s) => view.querySelector(s);
  const ring = $('[data-ring]');
  const CIRC = 2 * Math.PI * 45;
  ring.style.strokeDasharray = `${CIRC}`;

  const showCard = (c) => {
    if (!c) return;
    const card = $('[data-card]');
    const diffEl = $('[data-card-diff]');
    const catEl = $('[data-card-cat]');

    const diffInfo = c.difficulty && PUPPET_DIFFICULTY_MAP[c.difficulty];
    if (diffInfo) {
      diffEl.textContent = diffInfo.label;
      diffEl.className = `card-diff diff-${diffInfo.id}`;
    } else {
      diffEl.className = 'card-diff hidden';
    }

    const catInfo = c.category && PUPPET_CATEGORY_MAP[c.category];
    if (catInfo) {
      catEl.textContent = catInfo.label;
      catEl.className = 'card-cat';
    } else {
      catEl.className = 'card-cat hidden';
    }

    $('[data-word]').textContent = c.word;

    card.classList.remove('flip');
    void card.offsetWidth;
    card.classList.add('flip');
  };

  const updateUI = () => {
    game.teams.forEach((t) => {
      $(`[data-score="${t.key}"]`).textContent = t.score;
      const passEl = $(`[data-pass="${t.key}"]`);
      if (passEl) passEl.textContent = game.unlimitedPasses ? '∞' : t.passesLeft;
    });
    $('[data-stat="correct"]').textContent = turn.correct;
    $('[data-stat="foul"]').textContent = turn.taboo;
    $('[data-stat="pass"]').textContent = turn.pass;
    $('[data-pass-left]').textContent = game.unlimitedPasses
      ? 'Sınırsız'
      : (game.passMode === 'turn' ? `Bu tur: ${turn.passesLeft}` : `Kalan: ${team.passesLeft}`);
    $('[data-answer="pass"]').disabled = !game.canPass();
  };

  showCard(game.currentCard);
  updateUI();

  let wakeLock = null;
  const requestWakeLock = async () => {
    try {
      if (navigator.wakeLock && game.phase === PHASE.PLAYING && !document.hidden) {
        wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch { /* yok say */ }
  };
  const releaseWakeLock = () => {
    try { wakeLock?.release?.(); } catch { /* yok say */ }
    wakeLock = null;
  };
  requestWakeLock();

  let finished = false;
  const finishTurn = (timedOut = true) => {
    if (finished || game.phase !== PHASE.PLAYING) return;
    finished = true;
    timer.stop();
    game.endTurn();
    releaseWakeLock();

    if (timedOut) {
      $('[data-time]').textContent = '0';
      ring.style.strokeDashoffset = `${CIRC}`;
      $('[data-timer]').classList.add('done');
      if (settings.endSound) playTimeUp();
      if (settings.vibration) vibrate([160, 80, 160]);
    }
    view.classList.remove('warning-edge');
    $('[data-answers]').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    updateUI();

    const last = game.phase === PHASE.GAME_OVER;
    const summaryHTML = turn.cards.length
      ? turn.cards.map((c) => {
          const cls = c.result === 'correct' ? 'pill-ok' : (c.result === 'foul' ? 'pill-bad' : 'pill-mid');
          const icon = c.result === 'correct' ? '✔' : (c.result === 'foul' ? '🚫' : '⏭');
          return `<span class="${cls}">${icon} ${esc(c.label)}</span>`;
        }).join('')
      : '<span class="muted">Bu turda kart tamamlanmadı.</span>';

    $('[data-turnover]').innerHTML = `
      <div class="turn-over">
        <div class="turn-over-box">
          <h2>${timedOut ? '⏰ Süre Doldu!' : '🏁 Tur Bitti!'}</h2>
          <p class="muted">🗣️ ${esc(turn.narrator)} → 🪆 ${esc(turn.actor)} bu turda <b>${turn.points} puan</b> topladı (${turn.correct} doğru${turn.taboo ? `, ${turn.taboo} ihlal` : ''}, ${turn.pass} pas).</p>
          <div class="turn-summary">${summaryHTML}</div>
          ${scoreboardHTML(game)}
          <div class="turn-over-actions">
            <button class="btn btn-secondary" type="button" data-action="exit">Çıkış</button>
            <button class="btn btn-primary btn-lg" type="button" data-action="continue">${last ? 'Sonuçları Gör' : 'Devam Et'}</button>
          </div>
        </div>
      </div>`;
    $('[data-action="continue"]').addEventListener('click', () =>
      navigate(last ? 'results' : 'puppetintro', { game }),
    );
    $('[data-action="exit"]').addEventListener('click', async () => {
      if (last) { navigate('results', { game }); return; }
      await confirmQuit(game);
    });
    $('[data-action="continue"]').focus();
  };

  const timer = new CountdownTimer({
    seconds: game.settings.turnTime,
    warningAt: WARNING_SECONDS,
    onTick: (rem) => {
      $('[data-time]').textContent = rem;
      ring.style.strokeDashoffset = `${CIRC * (1 - rem / game.settings.turnTime)}`;
    },
    onWarning: () => {
      $('[data-timer]').classList.add('warning');
      if (settings.visualWarning) view.classList.add('warning-edge');
      if (settings.soundAlerts) playWarning();
    },
    onEnd: () => finishTurn(true),
  });
  timer.start();

  $('[data-answers]').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-answer]');
    if (!btn || btn.disabled || game.phase !== PHASE.PLAYING) return;
    const kind = btn.dataset.answer;

    if (kind === 'foul') {
      const next = game.foul();
      if (!next) return;
      if (settings.actionSounds) playTaboo();
      if (settings.vibration) vibrate([35, 35, 35]);
      showCard(next);
      updateUI();
    } else if (kind === 'pass') {
      const next = game.pass();
      if (!next) {
        toast(game.passMode === 'turn' ? 'Bu tur için pas hakkınız kalmadı.' : 'Takımınızın pas hakkı kalmadı.', 'error');
        return;
      }
      if (settings.actionSounds) playPass();
      if (settings.vibration) vibrate(15);
      showCard(next);
      updateUI();
    } else if (kind === 'correct') {
      const next = game.correct();
      if (!next) return;
      if (settings.actionSounds) playCorrect();
      if (settings.vibration) vibrate(20);
      showCard(next);
      updateUI();
    }
  });

  $('[data-action="quit"]').addEventListener('click', () => {
    if (game.phase !== PHASE.PLAYING) return;
    confirmQuit(game);
  });

  return () => {
    timer.stop();
    releaseWakeLock();
  };
}
