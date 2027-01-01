/** Oyun ekranları: oyuncu sırası, Tabu kartı, tur sonu ve oyun sonu. */
import { navigate } from '../router.js';
import { openModal, confirmDialog, toast } from '../ui.js';
import { getSettings, addReport, addHistory, getSeenWords, saveSeenWords, getSeenCharades, saveSeenCharades, getSeenPuppet, saveSeenPuppet } from '../storage.js';
import { PHASE } from '../game.js';
import { CountdownTimer } from '../timer.js';
import { WARNING_SECONDS, REPORT_REASONS, DIFFICULTY_MAP } from '../config.js';
import { esc, uid } from '../utils.js';
import { playWarning, playTimeUp, playGameOver, playCorrect, playGolden, playTaboo, playPass, playTick, playPassHandoff, playExplosion, unlockAudio, vibrate } from '../sound.js';
import { launchConfetti } from '../confetti.js';

/* ——— Ortak yardımcılar ——— */

function scoreboardHTML(game, activeIdx = null) {
  const isMinWords = game.mode === 'minwords';
  const isCharades = game.mode === 'charades';
  const isPuppet = game.mode === 'puppet';
  return `
    <div class="scoreboard">
      ${game.teams.map((t, i) => `
        <div class="score score-${t.key} ${activeIdx === i ? 'active' : ''}">
          <span class="score-name">${esc(t.name)}</span>
          <span class="score-value" data-score="${t.key}">${t.score}</span>
          ${isMinWords ? '<span class="score-unit">kelime</span>' : ''}
          ${game.passMode === 'turn'
            ? `<span class="score-pass">Tur Başına Pas: <b>${game.turnPasses}</b></span>`
            : `<span class="score-pass">Pas: <b data-pass="${t.key}">${game.unlimitedPasses ? '∞' : t.passesLeft}</b></span>`}
        </div>`).join('')}
    </div>`;
}

/** Görülen kelimeleri kaydeder; sonraki oyunlarda farklı kelimelere öncelik verilir. */
function recordSeen(game) {
  if (game._seenRecorded) return;
  game._seenRecorded = true;
  const used = game.getUsedWordIds();
  if (!used.length) return;
  if (game.mode === 'charades') {
    const set = new Set(getSeenCharades());
    used.forEach((id) => set.add(id));
    saveSeenCharades([...set].slice(-2000));
    return;
  }
  if (game.mode === 'puppet') {
    const set = new Set(getSeenPuppet());
    used.forEach((id) => set.add(id));
    saveSeenPuppet([...set].slice(-2000));
    return;
  }
  const set = new Set(getSeenWords());
  used.forEach((id) => set.add(id));
  // Havuzdaki bütün kelimeler görüldüyse döngüyü sıfırla (yalnızca bu oyununkiler kalsın)
  const poolIds = game.words.map((w) => w.id);
  if (poolIds.every((id) => set.has(id))) {
    poolIds.forEach((id) => set.delete(id));
    used.forEach((id) => set.add(id));
  }
  saveSeenWords([...set].slice(-7000));
}

async function confirmQuit(game) {
  const ok = await confirmDialog({
    title: 'Oyundan çık',
    message: 'Oyun henüz tamamlanmadı. Çıkarsanız bu oyun kaydedilmeyecek ve ana menüye döneceksiniz. Emin misiniz?',
    confirmLabel: 'Oyundan Çık',
    danger: true,
  });
  if (ok) {
    recordSeen(game);
    navigate('menu');
  }
  return ok;
}

/* ═════════════ Oyuncu sırası ekranı ═════════════ */
export function renderTurnIntro(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase === PHASE.GAME_OVER) {
    return navigate('results', { game });
  }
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
      <span class="round-pill">${roundLabel}</span>
    </div>
    <div class="intro-center">
      <div class="intro-team">${esc(team.name)}</div>
      <div class="intro-player">${esc(turn.player)}</div>
      <div class="intro-msg">Anlatma Sırası Sende!</div>
      <div class="intro-info">
        ${game.winMode === 'targetScore'
          ? `<div><span>Hedef Puan</span><b>${game.targetScore}</b></div>`
          : `<div><span>Kalan Tur</span><b>${game.remainingRounds}</b></div>`}
        <div><span>Süre</span><b>${game.settings.turnTime} sn</b></div>
        <div><span>${game.passMode === 'turn' ? 'Tur Pas Hakkı' : 'Takım Pas Hakkı'}</span><b>${game.unlimitedPasses ? '∞' : (game.passMode === 'turn' ? game.turnPasses : team.passesLeft)}</b></div>
      </div>
      <button class="btn btn-start" type="button" data-action="start">▶ Başlat</button>
      <p class="intro-note">Telefonu anlatıcıya ver. Takım arkadaşların kartı görmesin!</p>
    </div>
    ${scoreboardHTML(game, turn.teamIndex)}`;

  view.querySelector('[data-action="start"]').addEventListener('click', () => {
    unlockAudio();
    navigate('play', { game });
  });
  view.querySelector('[data-action="quit"]').addEventListener('click', () => confirmQuit(game));
}

/* ═════════════ Tabu kartı ekranı ═════════════ */
export function renderPlay(view, { game }) {
  if (!game) return navigate('menu');
  // Süresi dolmuş bir tur kesinlikle yeniden başlatılamaz
  if (game.phase !== PHASE.READY) {
    if (game.phase === PHASE.GAME_OVER) return navigate('results', { game });
    return navigate('turnintro', { game });
  }

  const settings = getSettings();
  const turn = game.current;
  const team = game.teams[turn.teamIndex];
  game.startTurn();

  const roundPill = game.winMode === 'targetScore'
    ? `Tur ${turn.round} · Hedef ${game.targetScore}`
    : `Tur ${turn.round}/${game.rounds}`;
  const tabooSub = game.tabooPenalty === 0 ? 'Ceza Yok' : `−${game.tabooPenalty} Puan`;

  view.classList.add('play', `play-${team.key}`);
  view.innerHTML = `
    <div class="play-top">
      <button class="btn btn-ghost btn-sm" type="button" data-action="quit">✕ Çık</button>
      <div class="play-who"><span class="team-dot dot-${team.key}"></span><b>${esc(turn.player)}</b> · ${esc(team.name)}</div>
      <span class="round-pill dark">${roundPill}</span>
    </div>

    <div class="timer" data-timer role="timer" aria-live="off">
      <svg viewBox="0 0 100 100" class="timer-ring" aria-hidden="true">
        <circle cx="50" cy="50" r="45" class="ring-bg"></circle>
        <circle cx="50" cy="50" r="45" class="ring-fg" data-ring></circle>
      </svg>
      <span class="timer-value" data-time>${game.settings.turnTime}</span>
    </div>

    <div class="tabu-card card-${team.key}" data-card>
      <div class="tabu-card-top">
        <div class="tabu-card-badges">
          <span class="card-diff hidden" data-card-diff></span>
          <span class="golden-badge hidden" data-golden-badge>⭐ ALTIN KART (+2)</span>
        </div>
        <button class="report-btn" type="button" data-action="report" title="Hatalı Kelime Bildir" aria-label="Hatalı Kelime Bildir">🚩 Bildir</button>
      </div>
      <div class="tabu-word" data-word></div>
      <ul class="tabu-list" data-taboo></ul>
    </div>

    <div class="turn-stats">
      <span>✔ <b data-stat="correct">0</b></span>
      <span>✖ <b data-stat="taboo">0</b></span>
      <span>⏭ <b data-stat="pass">0</b></span>
    </div>

    <div class="answer-buttons" data-answers>
      <button class="btn btn-taboo" type="button" data-answer="taboo">TABU<small>${tabooSub}</small></button>
      <button class="btn btn-pass" type="button" data-answer="pass">PAS<small data-pass-left></small></button>
      <button class="btn btn-correct" type="button" data-answer="correct">DOĞRU<small data-correct-pts>+1 Puan</small></button>
    </div>

    ${scoreboardHTML(game, turn.teamIndex)}
    <div class="turn-over-root" data-turnover></div>`;

  const $ = (s) => view.querySelector(s);
  const ring = $('[data-ring]');
  const CIRC = 2 * Math.PI * 45;
  ring.style.strokeDasharray = `${CIRC}`;

  const showWord = (w) => {
    if (!w) return;
    const card = $('[data-card]');
    const diffEl = $('[data-card-diff]');
    const goldEl = $('[data-golden-badge]');
    const diffInfo = w.difficulty && DIFFICULTY_MAP[w.difficulty];
    if (diffInfo) {
      diffEl.textContent = diffInfo.label;
      diffEl.className = `card-diff diff-${diffInfo.id}`;
    } else {
      diffEl.textContent = '';
      diffEl.className = 'card-diff hidden';
    }
    card.classList.toggle('golden', Boolean(w.isGolden));
    goldEl.classList.toggle('hidden', !w.isGolden);
    $('[data-correct-pts]').textContent = w.isGolden ? '+2 Puan' : '+1 Puan';
    $('[data-word]').textContent = w.word;
    $('[data-taboo]').innerHTML = w.taboo.map((t) => `<li>${esc(t)}</li>`).join('');
    card.classList.remove('flip');
    void card.offsetWidth; // animasyonu yeniden tetikle
    card.classList.add('flip');
  };

  const updateUI = () => {
    game.teams.forEach((t) => {
      $(`[data-score="${t.key}"]`).textContent = t.score;
      const passEl = $(`[data-pass="${t.key}"]`);
      if (passEl) passEl.textContent = game.unlimitedPasses ? '∞' : t.passesLeft;
    });
    $('[data-stat="correct"]').textContent = turn.correct;
    $('[data-stat="taboo"]').textContent = turn.taboo;
    $('[data-stat="pass"]').textContent = turn.pass;
    $('[data-pass-left]').textContent = game.unlimitedPasses
      ? 'Sınırsız'
      : (game.passMode === 'turn' ? `Bu tur: ${turn.passesLeft}` : `Kalan: ${team.passesLeft}`);
    $('[data-answer="pass"]').disabled = !game.canPass();
  };

  showWord(game.currentWord);
  updateUI();

  const answers = $('[data-answers]');
  answers.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-answer]');
    if (!btn || btn.disabled || game.phase !== PHASE.PLAYING) return;
    const kind = btn.dataset.answer;
    const wasGolden = Boolean(game.currentWord?.isGolden);
    const next = game[kind]();
    if (!next) {
      if (kind === 'pass') toast('Takımınızın pas hakkı kalmadı.', 'error');
      return;
    }
    if (settings.actionSounds) {
      if (kind === 'correct') (wasGolden ? playGolden : playCorrect)();
      else if (kind === 'taboo') playTaboo();
      else playPass();
    }
    if (settings.vibration) {
      if (kind === 'correct') vibrate(wasGolden ? [25, 25, 25] : 20);
      else if (kind === 'taboo') vibrate([35, 35, 35]);
      else vibrate(15);
    }
    showWord(next);
    updateUI();
  });

  /* — Hatalı kelime bildirme (süre, puan ve pas hakkını etkilemez) — */
  $('[data-action="report"]').addEventListener('click', () => {
    const w = game.currentWord;
    if (!w) return;
    const body = document.createElement('form');
    body.className = 'report-form';
    const setLabel = w.setName || (w.source === 'custom' ? 'Özel Set' : 'Varsayılan Kelimeler');
    body.innerHTML = `
      <p class="muted small">Kart: <b>${esc(w.word)}</b> (${esc(setLabel)}). Bildirim oyunu ve süreyi etkilemez.</p>
      ${REPORT_REASONS.map((r, i) => `
        <label class="radio">
          <input type="radio" name="reason" value="${r.id}" ${i === 0 ? 'checked' : ''} />
          <span>${r.label}</span>
        </label>`).join('')}
      <label class="field">
        <span>Not (isteğe bağlı)</span>
        <input name="note" maxlength="140" autocomplete="off" placeholder="Kısa açıklama" />
      </label>`;
    const submit = () => {
      const reason = body.querySelector('input[name="reason"]:checked')?.value || 'other';
      addReport(w.source, {
        id: uid('r'),
        wordId: w.id,
        word: w.word,
        taboo: w.taboo.slice(),
        setName: setLabel,
        reason,
        note: body.note.value.trim(),
        date: Date.now(),
      });
      toast('Bildiriminiz kaydedildi. Teşekkürler!', 'success');
    };
    const m = openModal({
      title: 'Hatalı Kelime Bildir',
      body,
      className: 'modal-sm',
      actions: [
        { label: 'Vazgeç', kind: 'btn-secondary' },
        { label: 'Bildir', kind: 'btn-primary', onClick: submit },
      ],
    });
    body.addEventListener('submit', (e) => { e.preventDefault(); submit(); m.close(); });
  });

  /* — Ekranı açık tutma (Android/mobil uyku kilidini önler) — */
  let wakeLock = null;
  const requestWakeLock = async () => {
    try {
      if (navigator.wakeLock && game.phase === PHASE.PLAYING && !document.hidden) {
        wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch { /* desteklenmiyorsa veya izin verilmezse sessizce devam et */ }
  };
  const releaseWakeLock = () => {
    try { wakeLock?.release?.(); } catch { /* yok say */ }
    wakeLock = null;
  };
  const onVisibility = () => {
    if (!document.hidden && game.phase === PHASE.PLAYING && !wakeLock) requestWakeLock();
  };
  document.addEventListener('visibilitychange', onVisibility);
  requestWakeLock();

  /* — Zamanlayıcı — */
  const timer = new CountdownTimer({
    seconds: game.settings.turnTime,
    warningAt: WARNING_SECONDS,
    onTick: (left) => {
      $('[data-time]').textContent = left;
      ring.style.strokeDashoffset = `${CIRC * (1 - left / game.settings.turnTime)}`;
      if (left <= WARNING_SECONDS && left > 0 && settings.visualWarning) {
        $('[data-timer]').classList.add('warning');
        view.classList.add('warning-edge');
      }
    },
    onWarning: () => {
      if (settings.soundAlerts) playWarning();
    },
    onEnd: () => finishTurn(),
  });

  const finishTurn = () => {
    const phase = game.endTurn();
    if (phase !== PHASE.TURN_OVER && phase !== PHASE.GAME_OVER) return;
    releaseWakeLock();
    if (settings.endSound) playTimeUp();
    if (settings.vibration) vibrate([120, 60, 120]);
    // Cevap butonlarını kalıcı olarak devre dışı bırak
    answers.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    $('[data-action="report"]').disabled = true;
    view.classList.remove('warning-edge');
    $('[data-timer]').classList.remove('warning');
    $('[data-timer]').classList.add('done');
    $('[data-time]').textContent = '0';

    const last = phase === PHASE.GAME_OVER;
    const nextTeam = game.teams[game.activeTeamIndex];
    const nextMsg = last
      ? 'Oyun tamamlandı! Sonuçları görmek için devam edin.'
      : (game.winMode === 'targetScore'
        ? `Sıradaki: <b class="txt-${nextTeam.key}">${esc(nextTeam.name)}</b> · Hedef: ${game.targetScore} puan`
        : `Sıradaki: <b class="txt-${nextTeam.key}">${esc(nextTeam.name)}</b> · Kalan tur: ${game.remainingRounds}`);
    $('[data-turnover]').innerHTML = `
      <div class="turn-over">
        <div class="turn-over-box">
          <h2>⏰ Süre Doldu!</h2>
          <p class="muted"><b>${esc(turn.player)}</b> (${esc(team.name)}) bu turda:
            <span class="pill-ok">${turn.correct} doğru</span>
            <span class="pill-bad">${turn.taboo} tabu</span>
            <span class="pill-mid">${turn.pass} pas</span>
          </p>
          ${scoreboardHTML(game)}
          <p class="next-info">${nextMsg}</p>
          <div class="turn-over-actions">
            <button class="btn btn-secondary" type="button" data-action="exit">Çıkış</button>
            <button class="btn btn-primary btn-lg" type="button" data-action="continue">${last ? 'Sonuçları Gör' : 'Devam Et'}</button>
          </div>
        </div>
      </div>`;
    $('[data-action="continue"]').addEventListener('click', () =>
      navigate(last ? 'results' : 'turnintro', { game }),
    );
    $('[data-action="exit"]').addEventListener('click', async () => {
      if (last) { navigate('results', { game }); return; }
      await confirmQuit(game);
    });
    $('[data-action="continue"]').focus();
  };

  $('[data-action="quit"]').addEventListener('click', () => {
    if (game.phase !== PHASE.PLAYING) return;
    confirmQuit(game);
  });

  timer.start();
  return () => {
    timer.cancel();
    document.removeEventListener('visibilitychange', onVisibility);
    releaseWakeLock();
  };
}

/* ═════════════ Oyun sonu ═════════════ */
export function renderResults(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase !== PHASE.GAME_OVER) return navigate('turnintro', { game });

  const r = game.getResult();
  const settings = getSettings();

  if (!game._historySaved) {
    game._historySaved = true;
    addHistory({
      id: uid('g'),
      date: Date.now(),
      blueName: r.blue.name,
      redName: r.red.name,
      blueScore: r.blue.score,
      redScore: r.red.score,
      winner: r.winner,
      winnerName: r.winnerName,
      roundsPlayed: r.roundsPlayed,
      roundsPlanned: r.roundsPlanned,
      bluePlayers: r.blue.players,
      redPlayers: r.red.players,
      wordSet: game.mode === 'charades' ? 'charades' : (game.mode === 'puppet' ? 'puppet' : (game.wordSet || 'default')),
      mode: game.mode || 'classic',
      scoreUnit: r.scoreUnit || 'puan',
      wordSetLabel: game.mode === 'charades' ? 'Sessiz Sinema' : (game.mode === 'puppet' ? 'Kukla' : (game.wordSetLabel || '')),
      settings: (game.mode === 'charades' || game.mode === 'puppet')
        ? {
            turnTime: game.settings.turnTime,
            passMode: game.passMode,
            passes: game.passesPerTeam,
            turnPasses: game.turnPasses,
            unlimitedPasses: game.unlimitedPasses,
            winMode: game.winMode,
            targetScore: game.targetScore,
          }
        : {
            turnTime: game.settings.turnTime,
            passMode: game.passMode,
            passes: game.settings.passes,
            turnPasses: game.turnPasses,
            unlimitedPasses: game.unlimitedPasses,
            winMode: game.winMode,
            targetScore: game.targetScore,
            bombRange: game.bombRangeLabel || null,
            minWordsPassPenalty: game.passPenalty || null,
          },
      bluePassesLeft: game.teams[0].passesLeft,
      redPassesLeft: game.teams[1].passesLeft,
      turns: game.log.map((t) => ({
        round: t.round,
        team: t.teamKey,
        player: t.player,
        correct: t.correct,
        taboo: t.taboo,
        pass: t.pass,
        points: t.points,
      })),
    });
    recordSeen(game);
    if (settings.endSound) playGameOver();
  }

  const winnerKey = r.winner;
  const totals = game.log.reduce((acc, t) => {
    acc.correct += t.correct;
    acc.taboo += t.taboo;
    acc.pass += t.pass;
    return acc;
  }, { correct: 0, taboo: 0, pass: 0 });
  const playerStats = new Map();
  for (const t of game.log) {
    const prev = playerStats.get(t.player) || { name: t.player, team: t.teamKey, correct: 0, taboo: 0, net: 0 };
    prev.correct += t.correct;
    prev.taboo += t.taboo;
    prev.net += Number.isFinite(t.points) ? t.points : (t.correct - t.taboo);
    playerStats.set(t.player, prev);
  }
  const isMinWords = game.mode === 'minwords';
  const isCharades = game.mode === 'charades';
  const isPuppet = game.mode === 'puppet';
  const unitLabel = r.scoreUnit || 'puan';
  const mvp = isMinWords
    ? [...playerStats.values()].filter((p) => p.correct > 0).sort((a, b) => (a.net - b.net) || (b.correct - a.correct))[0]
    : [...playerStats.values()].sort((a, b) => (b.net - a.net) || (b.correct - a.correct))[0];
  const drawSub = isMinWords
    ? 'İki takım da eşit kelime sayısıyla oyunu tamamladı.'
    : 'İki takım da eşit puanla oyunu tamamladı.';
  const winSub = isMinWords ? 'En az kelimeyle harika anlatım!' : 'Tebrikler! Harika bir oyundu.';

  view.classList.add('results', `bg-${winnerKey === 'draw' ? 'draw' : winnerKey}`);
  view.innerHTML = `
    <div class="results-wrap">
      <div class="trophy">${winnerKey === 'draw' ? '🤝' : '🏆'}</div>
      <h1 class="results-title">${winnerKey === 'draw' ? 'Berabere!' : `${esc(r.winnerName)} Kazandı!`}</h1>
      <p class="results-sub">${winnerKey === 'draw' ? drawSub : winSub}</p>

      <div class="final-scores">
        <div class="final final-blue ${winnerKey === 'blue' ? 'winner' : ''}">
          <span class="final-name">${esc(r.blue.name)}</span>
          <span class="final-score">${r.blue.score}</span>
          <span class="final-label">${unitLabel}</span>
        </div>
        <div class="final-vs">–</div>
        <div class="final final-red ${winnerKey === 'red' ? 'winner' : ''}">
          <span class="final-name">${esc(r.red.name)}</span>
          <span class="final-score">${r.red.score}</span>
          <span class="final-label">${unitLabel}</span>
        </div>
      </div>

      <p class="results-meta">Oynanan toplam tur: <b>${r.roundsPlayed}</b></p>

      <div class="results-highlights">
        ${isMinWords
          ? `${mvp ? `<div class="mvp-line">⭐ En Az Kelime: <b>${esc(mvp.name)}</b> (${mvp.net} kelime)</div>` : ''}
             <div class="totals-row">
               <span>✔ ${totals.correct} Kart</span>
               <span>⏭ ${totals.pass} Pas</span>
               <span>💬 ${r.blue.score + r.red.score} Toplam Kelime</span>
             </div>`
          : `${mvp && (mvp.correct > 0 || mvp.net > 0) ? `<div class="mvp-line">⭐ Günün Yıldızı: <b>${esc(mvp.name)}</b> (${mvp.correct} doğru${!isCharades && mvp.taboo ? `, ${mvp.taboo} ${isPuppet ? 'ihlal' : 'tabu'}` : ''})</div>` : ''}
             <div class="totals-row">
               <span>✔ ${totals.correct} Doğru</span>
               ${isCharades ? '' : (isPuppet ? `<span>🚫 ${totals.taboo} İhlal</span>` : `<span>✖ ${totals.taboo} Tabu</span>`)}
               <span>⏭ ${totals.pass} Pas</span>
             </div>`}
      </div>

      <div class="results-actions">
        <button class="btn btn-secondary btn-lg" type="button" data-action="menu">Ana Menü</button>
        <button class="btn btn-play btn-lg" type="button" data-action="again">↻ Yeniden Oyna</button>
      </div>
    </div>`;

  view.querySelector('[data-action="menu"]').addEventListener('click', () => navigate('menu'));
  view.querySelector('[data-action="again"]').addEventListener('click', () => navigate(isCharades ? 'charadessetup' : (isPuppet ? 'puppetsetup' : 'setup')));

  if (winnerKey !== 'draw') {
    return launchConfetti(view);
  }
}

function openReportDialog(w) {
  if (!w) return;
  const body = document.createElement('form');
  body.className = 'report-form';
  const setLabel = w.setName || (w.source === 'custom' ? 'Özel Set' : 'Varsayılan Kelimeler');
  body.innerHTML = `
    <p class="muted small">Kart: <b>${esc(w.word)}</b> (${esc(setLabel)}). Bildirim oyunu ve süreyi etkilemez.</p>
    ${REPORT_REASONS.map((r, i) => `
      <label class="radio">
        <input type="radio" name="reason" value="${r.id}" ${i === 0 ? 'checked' : ''} />
        <span>${r.label}</span>
      </label>`).join('')}
    <label class="field">
      <span>Not (isteğe bağlı)</span>
      <input name="note" maxlength="140" autocomplete="off" placeholder="Kısa açıklama" />
    </label>`;
  const submit = () => {
    const reason = body.querySelector('input[name="reason"]:checked')?.value || 'other';
    addReport(w.source, {
      id: uid('r'),
      wordId: w.id,
      word: w.word,
      taboo: w.taboo.slice(),
      setName: setLabel,
      reason,
      note: body.note.value.trim(),
      date: Date.now(),
    });
    toast('Bildiriminiz kaydedildi. Teşekkürler!', 'success');
  };
  const m = openModal({
    title: 'Hatalı Kelime Bildir',
    body,
    className: 'modal-sm',
    actions: [
      { label: 'Vazgeç', kind: 'btn-secondary' },
      { label: 'Bildir', kind: 'btn-primary', onClick: submit },
    ],
  });
  body.addEventListener('submit', (e) => { e.preventDefault(); submit(); m.close(); });
}

/* ═════════════ Bomba Modu (Sıcak Patates) ═════════════ */
export function renderBombIntro(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase === PHASE.GAME_OVER) return navigate('results', { game });

  const bomb = game.prepareBomb();
  if (!bomb) return navigate('results', { game });
  const team = game.teams[bomb.teamIndex];
  const roundLabel = game.winMode === 'targetScore'
    ? `Bomba ${bomb.bombNumber} · Hedef ${game.targetScore}`
    : `Bomba ${bomb.bombNumber} / ${game.rounds}`;

  view.classList.add('turn-intro', `bg-${team.key}`);
  view.innerHTML = `
    <div class="intro-top">
      <button class="btn btn-ghost-light btn-sm" type="button" data-action="quit">✕ Oyundan Çık</button>
      <span class="round-pill">💣 ${roundLabel}</span>
    </div>
    <div class="intro-center bomb-intro-center">
      <div class="intro-team">${esc(team.name)}</div>
      <div class="intro-player">${esc(bomb.player)}</div>
      <div class="intro-msg">💣 Bomba Sende Başlıyor!</div>

      <div class="bomb-seating">
        <div class="bomb-box-title">🪑 Sabit Oturma Sırası (Oyun Boyunca Değişmez)</div>
        ${game.teams[0].players.length === game.teams[1].players.length
          ? `<div class="seat-chips">
              ${game.circleOrder.map((s, idx) => `
                <span class="seat-chip seat-${s.teamKey} ${idx === bomb.seatIndex ? 'seat-start' : ''}">
                  <b>${idx + 1}.</b> ${esc(s.player)}
                </span>
              `).join('<span class="seat-arrow" aria-hidden="true">→</span>')}
            </div>`
          : game.teams.map((t) => `
            <div class="seat-chips" style="margin-top: 6px;">
              <span class="small" style="opacity:0.85;min-width:68px;">${esc(t.name)}:</span>
              ${t.seatOrder.map((p, idx) => `
                <span class="seat-chip seat-${t.key} ${bomb.teamKey === t.key && idx === bomb.teamSeatIndex ? 'seat-start' : ''}">
                  <b>${idx + 1}.</b> ${esc(p)}
                </span>
              `).join('<span class="seat-arrow" aria-hidden="true">→</span>')}
            </div>`).join('')}
      </div>

      <div class="bomb-rules">
        <div class="bomb-box-title">📖 Nasıl Oynanır?</div>
        <ol>
          <li><b>Sıraya Dizilin:</b> Telefonu elden ele verirken kelimeyi görmemek için yukarıdaki sırayla yan yana oturun.</li>
          <li><b>Anlat ve Devret:</b> Süre ${esc(game.bombRangeLabel || '30–60 sn')} arası gizlidir. Takımın bilince <b>DOĞRU</b>'ya basıp telefonu yanındaki rakibe ver.</li>
          <li><b>Tabu Cezası:</b> Yasaklı kelime söylersen <b>TABU</b>'ya basılır; bomba sende kalır ve süreden <b>4 sn yanar</b>.</li>
          <li><b>Patlayan Kaybeder:</b> Sayaç rastgele bir anda hızlanıp kızarır. Elinde patlarsa <b>rakip +1 puan</b> alır!</li>
        </ol>
      </div>

      <button class="btn btn-start" type="button" data-action="start">▶ Bombayı Başlat</button>
    </div>
    ${scoreboardHTML(game, bomb.teamIndex)}`;

  view.querySelector('[data-action="start"]').addEventListener('click', () => {
    unlockAudio();
    navigate('bombplay', { game });
  });
  view.querySelector('[data-action="quit"]').addEventListener('click', () => confirmQuit(game));
}

export function renderBombPlay(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase !== PHASE.READY) {
    if (game.phase === PHASE.GAME_OVER) return navigate('results', { game });
    return navigate('bombintro', { game });
  }

  const settings = getSettings();
  const bomb = game.current;
  const started = game.startBomb();
  let team = game.teams[bomb.teamIndex];
  let fuseMs = started.fuseSeconds * 1000;
  let lastTickAt = performance.now();
  let tickAccum = 0;

  const roundPill = game.winMode === 'targetScore'
    ? `Bomba ${bomb.bombNumber} · Hedef ${game.targetScore}`
    : `Bomba ${bomb.bombNumber}/${game.rounds}`;

  view.classList.add('play', `play-${team.key}`);
  view.innerHTML = `
    <div class="play-top">
      <button class="btn btn-ghost btn-sm" type="button" data-action="quit">✕ Çık</button>
      <div class="play-who" data-who><span class="team-dot dot-${team.key}"></span><b>${esc(bomb.player)}</b> · ${esc(team.name)}</div>
      <span class="round-pill dark">${roundPill}</span>
    </div>

    <div class="bomb-badge" data-bomb-badge>
      <span class="bomb-emoji">💣</span>
      <span class="bomb-status" data-bomb-status>TİK-TAK...</span>
    </div>

    <div class="bomb-banner hidden" data-bomb-banner></div>

    <div class="tabu-card card-${team.key}" data-card>
      <div class="tabu-card-top">
        <div class="tabu-card-badges">
          <span class="card-diff hidden" data-card-diff></span>
        </div>
        <button class="report-btn" type="button" data-action="report" title="Hatalı Kelime Bildir" aria-label="Hatalı Kelime Bildir">🚩 Bildir</button>
      </div>
      <div class="tabu-word" data-word></div>
      <ul class="tabu-list" data-taboo></ul>
    </div>

    <div class="turn-stats">
      <span>🔄 Devir: <b data-handoffs>0</b></span>
    </div>

    <div class="answer-buttons" data-answers>
      <button class="btn btn-taboo" type="button" data-answer="taboo">TABU<small>−4 Saniye</small></button>
      <button class="btn btn-pass" type="button" data-answer="pass">PAS<small data-pass-left></small></button>
      <button class="btn btn-correct" type="button" data-answer="correct">DOĞRU<small>Rakibe Ver →</small></button>
    </div>

    ${scoreboardHTML(game, bomb.teamIndex)}
    <div class="turn-over-root" data-turnover></div>`;

  const $ = (s) => view.querySelector(s);
  let bannerTimer = null;

  const flashBanner = (msg, kind = 'handoff') => {
    const el = $('[data-bomb-banner]');
    if (!el) return;
    clearTimeout(bannerTimer);
    el.textContent = msg;
    el.className = `bomb-banner ${kind === 'penalty' ? 'bomb-banner-bad' : 'bomb-banner-ok'}`;
    bannerTimer = setTimeout(() => el.classList.add('hidden'), 1400);
  };

  const showWord = (w) => {
    if (!w) return;
    const card = $('[data-card]');
    const diffEl = $('[data-card-diff]');
    const diffInfo = w.difficulty && DIFFICULTY_MAP[w.difficulty];
    if (diffInfo) {
      diffEl.textContent = diffInfo.label;
      diffEl.className = `card-diff diff-${diffInfo.id}`;
    } else {
      diffEl.textContent = '';
      diffEl.className = 'card-diff hidden';
    }
    $('[data-word]').textContent = w.word;
    $('[data-taboo]').innerHTML = w.taboo.map((t) => `<li>${esc(t)}</li>`).join('');
    card.classList.remove('flip');
    void card.offsetWidth;
    card.classList.add('flip');
  };

  const syncTeamUI = () => {
    team = game.teams[bomb.teamIndex];
    view.classList.remove('play-blue', 'play-red');
    view.classList.add(`play-${team.key}`);
    const card = $('[data-card]');
    card.classList.remove('card-blue', 'card-red');
    card.classList.add(`card-${team.key}`);
    $('[data-who]').innerHTML = `<span class="team-dot dot-${team.key}"></span><b>${esc(bomb.player)}</b> · ${esc(team.name)}`;

    game.teams.forEach((t, idx) => {
      $(`[data-score="${t.key}"]`).textContent = t.score;
      const passEl = $(`[data-pass="${t.key}"]`);
      if (passEl) passEl.textContent = game.unlimitedPasses ? '∞' : t.passesLeft;
      const scoreBox = $(`.score-${t.key}`);
      if (scoreBox) scoreBox.classList.toggle('active', idx === bomb.teamIndex);
    });

    $('[data-handoffs]').textContent = bomb.handoffs;
    $('[data-pass-left]').textContent = game.unlimitedPasses
      ? 'Sınırsız'
      : (game.passMode === 'turn' ? `Bu el: ${bomb.passesLeft}` : `Kalan: ${team.passesLeft}`);
    $('[data-answer="pass"]').disabled = !game.canPass();
  };

  showWord(started.word);
  syncTeamUI();

  const answers = $('[data-answers]');
  answers.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-answer]');
    if (!btn || btn.disabled || game.phase !== PHASE.PLAYING) return;
    const kind = btn.dataset.answer;

    if (kind === 'correct') {
      const res = game.correct();
      if (!res) return;
      if (settings.actionSounds) playPassHandoff();
      if (settings.vibration) vibrate(25);
      showWord(res.word);
      syncTeamUI();
      flashBanner(`⚡ TELEFONU ${res.team.name.toLocaleUpperCase('tr-TR')}A VER! (${res.player})`, 'handoff');
    } else if (kind === 'taboo') {
      const res = game.taboo();
      if (!res) return;
      fuseMs = Math.max(0, fuseMs - res.fusePenalty * 1000);
      if (settings.actionSounds) playTaboo();
      if (settings.vibration) vibrate([40, 30, 40]);
      showWord(res.word);
      syncTeamUI();
      flashBanner('💥 TABU! −4 SANİYE!', 'penalty');
      if (fuseMs <= 0) triggerExplosion();
    } else if (kind === 'pass') {
      const res = game.pass();
      if (!res) {
        toast('Pas hakkınız kalmadı.', 'error');
        return;
      }
      if (settings.actionSounds) playPass();
      if (settings.vibration) vibrate(15);
      showWord(res.word);
      syncTeamUI();
    }
  });

  $('[data-action="report"]').addEventListener('click', () => openReportDialog(game.currentWord));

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

  let loopId = 0;
  const triggerExplosion = () => {
    clearInterval(loopId);
    const res = game.explode();
    if (!res) return;
    releaseWakeLock();
    if (settings.endSound || settings.actionSounds) playExplosion();
    if (settings.vibration) vibrate([180, 70, 220]);

    answers.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    $('[data-action="report"]').disabled = true;
    view.classList.remove('warning-edge');
    $('[data-bomb-badge]').classList.remove('bomb-urgent', 'bomb-critical');
    $('[data-bomb-status]').textContent = '💥 PATLADI!';

    const last = game.phase === PHASE.GAME_OVER;
    $('[data-turnover]').innerHTML = `
      <div class="turn-over">
        <div class="turn-over-box">
          <h2>💥 Bomba Patladı!</h2>
          <p class="muted">Bomba <b class="txt-${res.explodedTeam.key}">${esc(res.explodedTeam.name)}</b> (${esc(res.explodedPlayer)}) elinde patladı!<br><b class="txt-${res.winnerTeam.key}">${esc(res.winnerTeam.name)} +1 puan</b> kazandı.</p>
          <p class="small muted">Toplam devir: <b>${res.handoffs}</b> kez</p>
          ${scoreboardHTML(game)}
          <div class="turn-over-actions">
            <button class="btn btn-secondary" type="button" data-action="exit">Çıkış</button>
            <button class="btn btn-primary btn-lg" type="button" data-action="continue">${last ? 'Sonuçları Gör' : 'Sonraki Bomba'}</button>
          </div>
        </div>
      </div>`;
    $('[data-action="continue"]').addEventListener('click', () =>
      navigate(last ? 'results' : 'bombintro', { game }),
    );
    $('[data-action="exit"]').addEventListener('click', async () => {
      if (last) { navigate('results', { game }); return; }
      await confirmQuit(game);
    });
    $('[data-action="continue"]').focus();
  };

  loopId = setInterval(() => {
    if (game.phase !== PHASE.PLAYING) return;
    const now = performance.now();
    const dt = now - lastTickAt;
    lastTickAt = now;
    fuseMs -= dt;
    if (fuseMs <= 0) {
      triggerExplosion();
      return;
    }

    const secLeft = fuseMs / 1000;
    const urgency = secLeft <= started.criticalAt ? 2 : (secLeft <= started.warnAt ? 1 : 0);
    const interval = urgency === 2 ? 280 : (urgency === 1 ? 520 : 950);
    tickAccum += dt;
    if (tickAccum >= interval) {
      tickAccum %= interval;
      if (settings.soundAlerts || settings.actionSounds) playTick(urgency);
    }

    const badge = $('[data-bomb-badge]');
    badge.classList.toggle('bomb-urgent', urgency >= 1);
    badge.classList.toggle('bomb-critical', urgency === 2);
    $('[data-bomb-status]').textContent = urgency === 2
      ? 'PATLAMAK ÜZERE!'
      : (urgency === 1 ? 'HIZLANIYOR!' : 'TİK-TAK...');
    if (settings.visualWarning && urgency === 2) view.classList.add('warning-edge');
  }, 80);

  $('[data-action="quit"]').addEventListener('click', () => {
    if (game.phase !== PHASE.PLAYING) return;
    confirmQuit(game);
  });

  return () => {
    clearInterval(loopId);
    clearTimeout(bannerTimer);
    releaseWakeLock();
  };
}

/* ═════════════ Az Kelime Modu ═════════════ */
export function renderMinWordsIntro(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase === PHASE.GAME_OVER) return navigate('results', { game });
  const turn = game.prepareTurn();
  if (!turn) return navigate('results', { game });
  const team = game.teams[turn.teamIndex];

  view.classList.add('turn-intro', `bg-${team.key}`);
  view.innerHTML = `
    <div class="intro-top">
      <button class="btn btn-ghost-light btn-sm" type="button" data-action="quit">✕ Oyundan Çık</button>
      <span class="round-pill">Tur ${turn.round} / ${game.rounds}</span>
    </div>
    <div class="intro-center">
      <div class="intro-team">${esc(team.name)}</div>
      <div class="intro-player">${esc(turn.player)}</div>
      <div class="intro-msg">🗣️ Az Kelimeyle Anlat!</div>
      <div class="intro-info">
        <div><span>Anlatılacak</span><b>${game.wordsPerTurn} Kelime</b></div>
        <div><span>Pas Cezası</span><b>+${game.passPenalty} Kelime</b></div>
        <div><span>Pas Hakkı</span><b>∞ Sınırsız</b></div>
      </div>
      <button class="btn btn-start" type="button" data-action="start">▶ Başlat</button>
      <p class="intro-note">Yasaklı kelime yok, pas sınırsız! Bu turda <b>${game.wordsPerTurn} kelimeyi</b> en az kelimeyle anlat. Oyun sonunda toplam en az kelime kullanan takım kazanır.</p>
    </div>
    ${scoreboardHTML(game, turn.teamIndex)}`;

  view.querySelector('[data-action="start"]').addEventListener('click', () => {
    unlockAudio();
    navigate('minwordsplay', { game });
  });
  view.querySelector('[data-action="quit"]').addEventListener('click', () => confirmQuit(game));
}

export function renderMinWordsPlay(view, { game }) {
  if (!game) return navigate('menu');
  if (game.phase !== PHASE.READY) {
    if (game.phase === PHASE.GAME_OVER) return navigate('results', { game });
    return navigate('minwordsintro', { game });
  }

  const settings = getSettings();
  const turn = game.current;
  const team = game.teams[turn.teamIndex];
  game.startTurn();

  view.classList.add('play', `play-${team.key}`);
  view.innerHTML = `
    <div class="play-top">
      <button class="btn btn-ghost btn-sm" type="button" data-action="quit">✕ Çık</button>
      <div class="play-who"><span class="team-dot dot-${team.key}"></span><b>${esc(turn.player)}</b> · ${esc(team.name)}</div>
      <span class="round-pill dark">Tur ${turn.round}/${game.rounds}</span>
    </div>

    <div class="minwords-counter">
      <div class="minwords-count-main">
        <span class="minwords-num" data-mw-turn>0</span>
        <span class="minwords-label">Tur Kelimesi</span>
      </div>
      <div class="minwords-count-side">
        <span class="small muted">Bu kart: <b data-mw-card>0</b> kelime</span>
        <button class="btn btn-secondary btn-sm" type="button" data-action="undo" disabled>−1 Geri Al</button>
      </div>
    </div>

    <div class="tabu-card no-taboo card-${team.key}" data-card>
      <div class="tabu-card-top">
        <div class="tabu-card-badges">
          <span class="card-diff hidden" data-card-diff></span>
        </div>
        <button class="report-btn" type="button" data-action="report" title="Hatalı Kelime Bildir" aria-label="Hatalı Kelime Bildir">🚩 Bildir</button>
      </div>
      <div class="tabu-word" data-word></div>
      <div class="minwords-hint">🗣️ Yasaklı kelime yok! Söylediğin her kelime için <b>+1 Kelime</b>'ye bas.</div>
    </div>

    <div class="turn-stats">
      <span>✔ Kart: <b data-stat="solved">0/${game.wordsPerTurn}</b></span>
      <span>💬 Bu Kart: <b data-stat="cardWords">0</b></span>
      <span>⏭ Pas: <b data-stat="pass">0</b></span>
    </div>

    <div class="answer-buttons minwords-actions" data-answers>
      <button class="btn btn-pass" type="button" data-answer="pass">PAS<small>+${game.passPenalty} · Sınırsız</small></button>
      <button class="btn btn-word-plus" type="button" data-action="add-word">+1 KELİME<small>Sayaç Artır</small></button>
      <button class="btn btn-correct" type="button" data-answer="correct">DOĞRU<small data-mw-correct-sub>${game.wordsPerTurn > 1 ? 'Sonraki Kelime' : 'Turu Bitir'}</small></button>
    </div>

    ${scoreboardHTML(game, turn.teamIndex)}
    <div class="turn-over-root" data-turnover></div>`;

  const $ = (s) => view.querySelector(s);

  const showWord = (w) => {
    if (!w) return;
    const card = $('[data-card]');
    const diffEl = $('[data-card-diff]');
    const diffInfo = w.difficulty && DIFFICULTY_MAP[w.difficulty];
    if (diffInfo) {
      diffEl.textContent = diffInfo.label;
      diffEl.className = `card-diff diff-${diffInfo.id}`;
    } else {
      diffEl.textContent = '';
      diffEl.className = 'card-diff hidden';
    }
    $('[data-word]').textContent = w.word;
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
    $('[data-mw-turn]').textContent = turn.turnWords;
    $('[data-mw-card]').textContent = turn.cardWords;
    $('[data-stat="solved"]').textContent = `${turn.solvedCount}/${game.wordsPerTurn}`;
    $('[data-stat="cardWords"]').textContent = turn.cardWords;
    $('[data-stat="pass"]').textContent = turn.pass;
    $('[data-action="undo"]').disabled = turn.cardWords <= 0 || game.phase !== PHASE.PLAYING;
    const correctSub = $('[data-mw-correct-sub]');
    if (correctSub) {
      correctSub.textContent = (turn.solvedCount + 1) < game.wordsPerTurn ? 'Sonraki Kelime' : 'Turu Bitir';
    }
    $('[data-answer="pass"]').disabled = !game.canPass();
  };

  showWord(game.currentWord);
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

  const finishTurn = () => {
    releaseWakeLock();
    $('[data-answers]').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    $('[data-action="undo"]').disabled = true;
    $('[data-action="report"]').disabled = true;
    updateUI();

    const last = game.phase === PHASE.GAME_OVER;
    const passText = turn.pass > 0 ? ` (${turn.pass} pas × +${game.passPenalty})` : '';
    $('[data-turnover]').innerHTML = `
      <div class="turn-over">
        <div class="turn-over-box">
          <h2>✔ Tur Tamamlandı!</h2>
          <p class="muted"><b>${turn.solvedCount} kelime</b> toplam <b>${turn.turnWords} kelime</b> ile anlatıldı${passText}.</p>
          ${scoreboardHTML(game)}
          <div class="turn-over-actions">
            <button class="btn btn-secondary" type="button" data-action="exit">Çıkış</button>
            <button class="btn btn-primary btn-lg" type="button" data-action="continue">${last ? 'Sonuçları Gör' : 'Sonraki Sıra'}</button>
          </div>
        </div>
      </div>`;
    $('[data-action="continue"]').addEventListener('click', () =>
      navigate(last ? 'results' : 'minwordsintro', { game }),
    );
    $('[data-action="exit"]').addEventListener('click', async () => {
      if (last) { navigate('results', { game }); return; }
      await confirmQuit(game);
    });
    $('[data-action="continue"]').focus();
  };

  $('[data-action="undo"]').addEventListener('click', () => {
    if (game.phase !== PHASE.PLAYING) return;
    game.undoWord();
    updateUI();
  });

  $('[data-answers]').addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-action="add-word"]');
    if (addBtn && !addBtn.disabled && game.phase === PHASE.PLAYING) {
      game.addWord();
      if (settings.actionSounds) playTick(0);
      if (settings.vibration) vibrate(10);
      updateUI();
      return;
    }
    const btn = e.target.closest('[data-answer]');
    if (!btn || btn.disabled || game.phase !== PHASE.PLAYING) return;
    const kind = btn.dataset.answer;
    if (kind === 'pass') {
      const next = game.pass();
      if (!next) {
        toast('Pas hakkınız kalmadı.', 'error');
        return;
      }
      if (settings.actionSounds) playPass();
      if (settings.vibration) vibrate(15);
      showWord(next);
      updateUI();
    } else if (kind === 'correct') {
      const res = game.correct();
      if (!res) return;
      if (settings.actionSounds) playCorrect();
      if (settings.vibration) vibrate(20);
      if (res.finished) {
        finishTurn();
      } else {
        showWord(res.word);
        updateUI();
      }
    }
  });

  $('[data-action="report"]').addEventListener('click', () => openReportDialog(game.currentWord));
  $('[data-action="quit"]').addEventListener('click', () => {
    if (game.phase !== PHASE.PLAYING) return;
    confirmQuit(game);
  });

  return () => {
    releaseWakeLock();
  };
}
