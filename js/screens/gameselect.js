/** Oyun seçimi ekranı: Tabu, Sessiz Sinema, Kukla, Aramızdaki Hain veya Kim Yapar?. */
import { navigate } from '../router.js';
import { headerHTML } from '../ui.js';

export function renderGameSelect(view) {
  view.innerHTML = `
    ${headerHTML('Oyun Seç', { back: true })}
    <div class="container narrow">
      <section class="card">
        <h3 class="section-title">Oynamak istediğiniz oyunu seçin.</h3>

        <div class="gameselect-grid">
          <button type="button" class="gameselect-card game-tabu" data-select-game="tabu">
            <span class="gameselect-icon">🎯</span>
            <div class="gameselect-body">
              <b>Tabu</b>
              <small>Yasaklı kelimeleri kullanmadan anlat.</small>
            </div>
            <span class="gameselect-arrow" aria-hidden="true">→</span>
          </button>

          <button type="button" class="gameselect-card game-charades" data-select-game="charades">
            <span class="gameselect-icon">🎬</span>
            <div class="gameselect-body">
              <b>Sessiz Sinema</b>
              <small>Konuşmadan, hareketlerle anlat.</small>
            </div>
            <span class="gameselect-arrow" aria-hidden="true">→</span>
          </button>

          <button type="button" class="gameselect-card game-puppet" data-select-game="puppet">
            <span class="gameselect-icon">🪆</span>
            <div class="gameselect-body">
              <b>Kukla</b>
              <small>Fiziksel komutlarla yönlendir; kukla ve takım arkadaşları tahmin etsin.</small>
            </div>
            <span class="gameselect-arrow" aria-hidden="true">→</span>
          </button>

          <button type="button" class="gameselect-card game-traitor" data-select-game="traitor">
            <span class="gameselect-icon">🕵️</span>
            <div class="gameselect-body">
              <b>Aramızdaki Hain</b>
              <small>Gizli kelimeyle aranızdaki hainleri bulun.</small>
            </div>
            <span class="gameselect-arrow" aria-hidden="true">→</span>
          </button>

          <button type="button" class="gameselect-card game-kimyapar" data-select-game="kimyapar">
            <span class="gameselect-icon">👉</span>
            <div class="gameselect-body">
              <b>Kim Yapar?</b>
              <small>Komik durumlar için sırayla oyla; en çok oy alanı gör.</small>
            </div>
            <span class="gameselect-arrow" aria-hidden="true">→</span>
          </button>
        </div>
      </section>
    </div>`;

  view.querySelector('[data-select-game="tabu"]').addEventListener('click', () => navigate('setup'));
  view.querySelector('[data-select-game="charades"]').addEventListener('click', () => navigate('charadessetup'));
  view.querySelector('[data-select-game="puppet"]').addEventListener('click', () => navigate('puppetsetup'));
  view.querySelector('[data-select-game="traitor"]').addEventListener('click', () => navigate('traitorsetup'));
  view.querySelector('[data-select-game="kimyapar"]').addEventListener('click', () => navigate('kimyaparsetup'));
  view.querySelector('[data-action="back"]').addEventListener('click', () => navigate('menu'));
}
