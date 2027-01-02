/** TabuTR – Uygulama giriş noktası. */
import { registerScreen, navigate, handleBack } from './router.js';
import { renderMenu, renderGoodbye, confirmExit } from './screens/menu.js';
import { renderSettings } from './screens/settings.js';
import { renderWordSets, renderWordEditor, renderReports } from './screens/wordsets.js';
import { renderSetup } from './screens/setup.js';
import { renderTurnIntro, renderPlay, renderResults, renderBombIntro, renderBombPlay, renderMinWordsIntro, renderMinWordsPlay } from './screens/play.js';
import { renderHistory } from './screens/history.js';
import { renderFeedback } from './screens/feedback.js';
import { renderHowToPlay } from './screens/howtoplay.js';
import { renderGameSelect } from './screens/gameselect.js';
import { renderCharadesSetup } from './screens/charadesSetup.js';
import { renderCharadesIntro, renderCharadesPlay } from './screens/charadesPlay.js';
import { renderCharadesEditor } from './screens/charadesEditor.js';
import { renderPuppetSetup } from './screens/puppetSetup.js';
import { renderPuppetIntro, renderPuppetPlay } from './screens/puppetPlay.js';
import { renderPuppetEditor } from './screens/puppetEditor.js';
import { renderTraitorSetup } from './screens/traitorSetup.js';
import { renderTraitorPlay } from './screens/traitorPlay.js';
import { renderKimyaparSetup } from './screens/kimyaparSetup.js';
import { renderKimyaparPlay } from './screens/kimyaparPlay.js';
import { initPWA } from './pwa.js';
import { initTheme } from './theme.js';
import {
  getSettings,
  getCustomSets,
  createCustomSet,
  getActiveTraitorSession,
  clearActiveTraitorSession,
  getActiveKimyaparSession,
  clearActiveKimyaparSession,
} from './storage.js';
import { TraitorGame, TRAITOR_PHASE } from './traitorGame.js';
import { KimyaparGame, KIMYAPAR_PHASE } from './kimyaparGame.js';
import { SET_COLORS } from './config.js';
import { decodeSetFromCode } from './share.js';
import { confirmDialog, toast } from './ui.js';
import { norm, uid } from './utils.js';

registerScreen('menu', renderMenu);
registerScreen('goodbye', renderGoodbye);
registerScreen('settings', renderSettings);
registerScreen('wordsets', renderWordSets);
registerScreen('wordeditor', renderWordEditor);
registerScreen('reports', renderReports);
registerScreen('setup', renderSetup);
registerScreen('turnintro', renderTurnIntro);
registerScreen('play', renderPlay);
registerScreen('bombintro', renderBombIntro);
registerScreen('bombplay', renderBombPlay);
registerScreen('minwordsintro', renderMinWordsIntro);
registerScreen('minwordsplay', renderMinWordsPlay);
registerScreen('results', renderResults);
registerScreen('history', renderHistory);
registerScreen('feedback', renderFeedback);
registerScreen('howtoplay', renderHowToPlay);
registerScreen('gameselect', renderGameSelect);
registerScreen('charadessetup', renderCharadesSetup);
registerScreen('charadesintro', renderCharadesIntro);
registerScreen('charadesplay', renderCharadesPlay);
registerScreen('charadeseditor', renderCharadesEditor);
registerScreen('puppetsetup', renderPuppetSetup);
registerScreen('puppetintro', renderPuppetIntro);
registerScreen('puppetplay', renderPuppetPlay);
registerScreen('puppeteditor', renderPuppetEditor);
registerScreen('traitorsetup', renderTraitorSetup);
registerScreen('traitorplay', renderTraitorPlay);
registerScreen('kimyaparsetup', renderKimyaparSetup);
registerScreen('kimyaparplay', renderKimyaparPlay);

initTheme(() => getSettings().theme);
initPWA();

function startInitialScreen() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#import=')) {
    const traitorSnap = getActiveTraitorSession();
    const kimyaparSnap = getActiveKimyaparSession();

    const traitorActive = Boolean(traitorSnap && traitorSnap.phase && traitorSnap.phase !== TRAITOR_PHASE.FINISHED);
    const kimyaparActive = Boolean(kimyaparSnap && kimyaparSnap.phase && kimyaparSnap.phase !== KIMYAPAR_PHASE.FINISHED);

    const candidates = [];
    if (traitorActive) candidates.push({ type: 'traitor', snap: traitorSnap, ts: Number(traitorSnap.createdAt) || 0 });
    if (kimyaparActive) candidates.push({ type: 'kimyapar', snap: kimyaparSnap, ts: Number(kimyaparSnap.createdAt) || 0 });
    candidates.sort((a, b) => b.ts - a.ts);

    for (const c of candidates) {
      if (c.type === 'traitor') {
        try {
          const game = TraitorGame.fromJSON(c.snap);
          navigate('traitorplay', { game });
          return;
        } catch {
          clearActiveTraitorSession();
        }
      } else if (c.type === 'kimyapar') {
        try {
          const game = KimyaparGame.fromJSON(c.snap);
          navigate('kimyaparplay', { game });
          return;
        } catch {
          clearActiveKimyaparSession();
        }
      }
    }
  }
  navigate('menu');
}

startInitialScreen();

async function handleShareHash() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#import=')) return;
  const code = hash.slice('#import='.length);
  try {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch { /* yok say */ }
  if (!code) return;

  try {
    const decoded = await decodeSetFromCode(code);
    const ok = await confirmDialog({
      title: 'Paylaşılan Kelime Seti',
      message: `"${decoded.name}" setini (${decoded.words.length} kart) kendi özel setlerinize eklemek ister misiniz?`,
      confirmLabel: 'Seti İçe Aktar',
    });
    if (!ok) return;

    const existing = getCustomSets();
    let finalName = decoded.name;
    let i = 2;
    while (existing.some((s) => norm(s.name) === norm(finalName))) {
      finalName = `${decoded.name} (${i++})`;
    }
    const created = createCustomSet({
      name: finalName,
      description: decoded.description || '',
      color: SET_COLORS.includes(decoded.color) ? decoded.color : SET_COLORS[existing.length % SET_COLORS.length],
      words: decoded.words.map((w) => ({ id: uid('c'), ...w })),
    });
    toast(`"${created.name}" seti eklendi (${created.words.length} kart).`, 'success');
    navigate('wordsets');
  } catch (err) {
    toast(err?.message || 'Paylaşılan set içe aktarılamadı.', 'error');
  }
}

handleShareHash();
window.addEventListener('hashchange', handleShareHash);

// Android geri tuşu: Capacitor APK ve Web/PWA desteği
const capApp = window.Capacitor?.Plugins?.App;
if (capApp && typeof capApp.addListener === 'function') {
  capApp.addListener('backButton', () => handleBack(confirmExit));
} else if (window.history && typeof window.history.pushState === 'function') {
  window.history.replaceState({ tabutrGuard: true }, '');
  window.history.pushState({ tabutrSentinel: true }, '');
  window.addEventListener('popstate', () => {
    window.history.pushState({ tabutrSentinel: true }, '');
    handleBack(confirmExit);
  });
}
