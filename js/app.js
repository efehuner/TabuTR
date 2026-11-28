/** TabuTR – Uygulama giriş noktası. */
import { registerScreen, navigate, handleBack } from './router.js';
import { renderMenu, renderGoodbye, confirmExit } from './screens/menu.js';
import { renderSettings } from './screens/settings.js';
import { renderWordSets, renderWordEditor, renderReports } from './screens/wordsets.js';
import { renderSetup } from './screens/setup.js';
import { renderTurnIntro, renderPlay, renderResults } from './screens/play.js';
import { renderHistory } from './screens/history.js';
import { initPWA } from './pwa.js';

registerScreen('menu', renderMenu);
registerScreen('goodbye', renderGoodbye);
registerScreen('settings', renderSettings);
registerScreen('wordsets', renderWordSets);
registerScreen('wordeditor', renderWordEditor);
registerScreen('reports', renderReports);
registerScreen('setup', renderSetup);
registerScreen('turnintro', renderTurnIntro);
registerScreen('play', renderPlay);
registerScreen('results', renderResults);
registerScreen('history', renderHistory);

initPWA();
navigate('menu');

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
