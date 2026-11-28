/** TabuTR – Uygulama giriş noktası. */
import { registerScreen, navigate } from './router.js';
import { renderMenu, renderGoodbye } from './screens/menu.js';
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
