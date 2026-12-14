/** Ayarlar ekranı. */
import { navigate } from '../router.js';
import { headerHTML, toast, confirmDialog } from '../ui.js';
import { getSettings, saveSettings } from '../storage.js';
import {
  TIME_OPTIONS,
  ROUND_LIMITS,
  TARGET_SCORE_LIMITS,
  PASS_LIMITS,
  TURN_PASS_LIMITS,
  TABOO_PENALTIES,
  BOMB_TIME_RANGES,
  MIN_WORDS_PASS_PENALTIES,
  MIN_WORDS_PER_TURN_LIMITS,
  DEFAULT_SETTINGS,
} from '../config.js';
import { clamp } from '../utils.js';
import { playWarning, playTimeUp, playCorrect, playTaboo, playPass, unlockAudio } from '../sound.js';
import { applyTheme } from '../theme.js';

export function renderSettings(view) {
  const saved = getSettings();
  const s = { ...saved };

  const stepper = (key, label, hint, stepSize = 1) => `
    <div class="setting" data-setting-row="${key}">
      <div class="setting-text">
        <label>${label}</label>
        <small>${hint}</small>
      </div>
      <div class="stepper" data-key="${key}" data-step-size="${stepSize}">
        <button class="btn btn-step" type="button" data-step="-${stepSize}" aria-label="${label} azalt">−</button>
        <output data-out="${key}">${s[key]}</output>
        <button class="btn btn-step" type="button" data-step="${stepSize}" aria-label="${label} artır">+</button>
      </div>
    </div>`;

  const toggle = (key, label, hint) => `
    <div class="setting">
      <div class="setting-text">
        <label for="t-${key}">${label}</label>
        <small>${hint}</small>
      </div>
      <label class="switch">
        <input type="checkbox" id="t-${key}" data-toggle="${key}" ${s[key] ? 'checked' : ''} />
        <span class="slider"></span>
      </label>
    </div>`;

  view.innerHTML = `
    ${headerHTML('Ayarlar')}
    <div class="container narrow">
      <section class="card">
        <h3 class="section-title">Oyun Kuralları</h3>

        <div class="setting setting-col">
          <div class="setting-text">
            <label>Oyun Modu</label>
            <small>Oyunun tur sayısına göre mi yoksa hedef puana ulaşınca mı biteceğini seçin.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Oyun modu">
            <button type="button" role="radio" class="seg" data-winmode="rounds">🔄 Tur Sayısı</button>
            <button type="button" role="radio" class="seg" data-winmode="targetScore">🎯 Hedef Puan</button>
          </div>
        </div>

        <div class="setting setting-col">
          <div class="setting-text">
            <label>Tur Süresi</label>
            <small>Her oyuncunun anlatma süresi. Varsayılan: 60 saniye.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Tur süresi">
            ${TIME_OPTIONS.map((t) => `<button type="button" role="radio" class="seg" data-time="${t}">${t} sn</button>`).join('')}
          </div>
        </div>

        ${stepper('rounds', 'Tur Sayısı', `1 tur = Mavi ve Kırmızı takımın birer kez anlatması. (${ROUND_LIMITS.min}–${ROUND_LIMITS.max}, varsayılan: 5)`, 1)}
        ${stepper('targetScore', 'Hedef Puan', `Bu puana ulaşan takım tam tur sonunda öndeyse kazanır. (${TARGET_SCORE_LIMITS.min}–${TARGET_SCORE_LIMITS.max}, varsayılan: 30)`, 5)}

        <div class="setting setting-col">
          <div class="setting-text">
            <label>Pas Sistemi</label>
            <small>Pas hakkının oyun boyunca mı yoksa her turda mı geçerli olacağını seçin.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Pas sistemi">
            <button type="button" role="radio" class="seg" data-passmode="game">Oyun Boyunca</button>
            <button type="button" role="radio" class="seg" data-passmode="turn">Tur Başına</button>
            <button type="button" role="radio" class="seg" data-passmode="unlimited">Sınırsız</button>
          </div>
        </div>

        ${stepper('passes', 'Toplam Pas Hakkı', `Her takımın oyun boyunca toplam pas hakkı. (${PASS_LIMITS.min}–${PASS_LIMITS.max}, varsayılan: 5)`, 1)}
        ${stepper('turnPasses', 'Tur Başına Pas Hakkı', `Her anlatıcının bir turda kullanabileceği pas hakkı. (${TURN_PASS_LIMITS.min}–${TURN_PASS_LIMITS.max}, varsayılan: 3)`, 1)}

        <div class="setting setting-col">
          <div class="setting-text">
            <label>Tabu Cezası</label>
            <small>Yasaklı kelime kullanıldığında düşülecek puan.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Tabu cezası">
            ${TABOO_PENALTIES.map((p) => `<button type="button" role="radio" class="seg" data-penalty="${p}">${p === 0 ? 'Ceza Yok (0)' : `−${p} Puan`}</button>`).join('')}
          </div>
        </div>

        ${toggle('goldenCards', 'Altın Kartlar (+2 Puan)', 'Oyun sırasında rastgele çıkan altın kartlar bilindiğinde +2 puan kazandırır.')}

        <div class="setting setting-col">
          <div class="setting-text">
            <label>💣 Bomba Modu Süre Aralığı</label>
            <small>Her el gizli bomba fitili seçtiğiniz aralıktan rastgele belirlenir.</small>
          </div>
          <div class="segmented wrap" role="radiogroup" aria-label="Bomba süre aralığı">
            ${BOMB_TIME_RANGES.map((r) => `<button type="button" role="radio" class="seg" data-bombrange="${r.id}">${r.label}</button>`).join('')}
          </div>
        </div>

        <div class="setting setting-col">
          <div class="setting-text">
            <label>🗣️ Az Kelime Modu Pas Cezası</label>
            <small>Az Kelime modunda pas hakkı sınırsızdır; her pas toplam kelime sayısına bu cezayı ekler.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Az kelime pas cezası">
            ${MIN_WORDS_PASS_PENALTIES.map((p) => `<button type="button" role="radio" class="seg" data-mwpass="${p}">+${p} Kelime</button>`).join('')}
          </div>
        </div>

        ${stepper('minWordsPerTurn', '🗣️ Az Kelime: Tur Başına Kelime', `Her turda anlatılması gereken kelime sayısı. (${MIN_WORDS_PER_TURN_LIMITS.min}–${MIN_WORDS_PER_TURN_LIMITS.max}, varsayılan: 3)`, 1)}
      </section>

      <section class="card">
        <h3 class="section-title">Görünüm, Uyarılar ve Sesler</h3>

        <div class="setting setting-col">
          <div class="setting-text">
            <label>Tema</label>
            <small>Gece veya loş ortamlar için koyu temayı seçebilirsiniz.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Tema">
            <button type="button" role="radio" class="seg" data-theme-opt="light">☀️ Açık</button>
            <button type="button" role="radio" class="seg" data-theme-opt="dark">🌙 Koyu</button>
            <button type="button" role="radio" class="seg" data-theme-opt="system">💻 Sistem</button>
          </div>
        </div>

        ${toggle('actionSounds', 'Buton Ses Efektleri', 'Doğru, Tabu ve Pas butonlarına basıldığında kısa ses geri bildirimi.')}
        ${toggle('soundAlerts', 'Son 10 Saniye Uyarı Sesi', 'Son 10 saniyede tek seferlik, hafif bir bildirim sesi.')}
        ${toggle('visualWarning', 'Son 10 Saniye Görsel Uyarısı', 'Süre azaldığında sayaç ve ekran kenarı kırmızıya döner.')}
        ${toggle('endSound', 'Oyun Sonu Bildirim Sesi', 'Süre dolduğunda ve oyun bittiğinde kısa bir bitiş sesi.')}
        ${toggle('vibration', 'Titreşim Geri Bildirimi', 'Android cihazlarda butonlara basınca ve süre bitince hafif titreşim.')}
        <div class="row-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-test="correct">✨ Doğru sesi</button>
          <button class="btn btn-ghost btn-sm" type="button" data-test="taboo">🚨 Tabu sesi</button>
          <button class="btn btn-ghost btn-sm" type="button" data-test="pass">⏭ Pas sesi</button>
          <button class="btn btn-ghost btn-sm" type="button" data-test="warning">🔔 Uyarı sesi</button>
          <button class="btn btn-ghost btn-sm" type="button" data-test="end">🔔 Bitiş sesi</button>
        </div>
      </section>

      <div class="bottom-actions">
        <button class="btn btn-secondary" type="button" data-action="reset">Varsayılanlara Dön</button>
        <button class="btn btn-primary" type="button" data-action="save">Kaydet</button>
      </div>
    </div>`;

  const limits = {
    rounds: ROUND_LIMITS,
    targetScore: TARGET_SCORE_LIMITS,
    passes: PASS_LIMITS,
    turnPasses: TURN_PASS_LIMITS,
    minWordsPerTurn: MIN_WORDS_PER_TURN_LIMITS,
  };

  const refresh = () => {
    view.querySelectorAll('[data-winmode]').forEach((b) => {
      const on = b.dataset.winmode === s.winMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelector('[data-setting-row="rounds"]').classList.toggle('hidden', s.winMode !== 'rounds');
    view.querySelector('[data-setting-row="targetScore"]').classList.toggle('hidden', s.winMode !== 'targetScore');

    view.querySelectorAll('[data-passmode]').forEach((b) => {
      const on = b.dataset.passmode === s.passMode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelector('[data-setting-row="passes"]').classList.toggle('hidden', s.passMode !== 'game');
    view.querySelector('[data-setting-row="turnPasses"]').classList.toggle('hidden', s.passMode !== 'turn');

    view.querySelectorAll('[data-time]').forEach((b) => {
      const on = Number(b.dataset.time) === s.turnTime;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-penalty]').forEach((b) => {
      const on = Number(b.dataset.penalty) === s.tabooPenalty;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-bombrange]').forEach((b) => {
      const on = b.dataset.bombrange === s.bombRange;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-mwpass]').forEach((b) => {
      const on = Number(b.dataset.mwpass) === s.minWordsPassPenalty;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    view.querySelectorAll('[data-theme-opt]').forEach((b) => {
      const on = b.dataset.themeOpt === s.theme;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });

    for (const k of ['rounds', 'targetScore', 'passes', 'turnPasses', 'minWordsPerTurn']) {
      view.querySelector(`[data-out="${k}"]`).textContent = s[k];
      const st = view.querySelector(`.stepper[data-key="${k}"]`);
      st.querySelector('[data-step^="-"]').disabled = s[k] <= limits[k].min;
      st.querySelector('[data-step]:not([data-step^="-"])').disabled = s[k] >= limits[k].max;
    }

    view.querySelectorAll('[data-toggle]').forEach((i) => { i.checked = s[i.dataset.toggle]; });
  };
  refresh();

  view.querySelectorAll('[data-winmode]').forEach((b) =>
    b.addEventListener('click', () => { s.winMode = b.dataset.winmode; refresh(); }),
  );
  view.querySelectorAll('[data-passmode]').forEach((b) =>
    b.addEventListener('click', () => {
      s.passMode = b.dataset.passmode;
      s.unlimitedPasses = s.passMode === 'unlimited';
      refresh();
    }),
  );
  view.querySelectorAll('[data-time]').forEach((b) =>
    b.addEventListener('click', () => { s.turnTime = Number(b.dataset.time); refresh(); }),
  );
  view.querySelectorAll('[data-penalty]').forEach((b) =>
    b.addEventListener('click', () => { s.tabooPenalty = Number(b.dataset.penalty); refresh(); }),
  );
  view.querySelectorAll('[data-bombrange]').forEach((b) =>
    b.addEventListener('click', () => { s.bombRange = b.dataset.bombrange; refresh(); }),
  );
  view.querySelectorAll('[data-mwpass]').forEach((b) =>
    b.addEventListener('click', () => { s.minWordsPassPenalty = Number(b.dataset.mwpass); refresh(); }),
  );
  view.querySelectorAll('[data-theme-opt]').forEach((b) =>
    b.addEventListener('click', () => {
      s.theme = b.dataset.themeOpt;
      applyTheme(s.theme);
      refresh();
    }),
  );
  view.querySelectorAll('.stepper').forEach((st) => {
    const k = st.dataset.key;
    st.querySelectorAll('[data-step]').forEach((b) =>
      b.addEventListener('click', () => {
        s[k] = clamp(s[k] + Number(b.dataset.step), limits[k].min, limits[k].max);
        refresh();
      }),
    );
  });
  view.querySelectorAll('[data-toggle]').forEach((i) =>
    i.addEventListener('change', () => {
      s[i.dataset.toggle] = i.checked;
    }),
  );
  view.querySelector('[data-test="correct"]').addEventListener('click', () => { unlockAudio(); playCorrect(); });
  view.querySelector('[data-test="taboo"]').addEventListener('click', () => { unlockAudio(); playTaboo(); });
  view.querySelector('[data-test="pass"]').addEventListener('click', () => { unlockAudio(); playPass(); });
  view.querySelector('[data-test="warning"]').addEventListener('click', () => { unlockAudio(); playWarning(); });
  view.querySelector('[data-test="end"]').addEventListener('click', () => { unlockAudio(); playTimeUp(); });

  const isDirty = () => JSON.stringify(s) !== JSON.stringify(saved);

  view.querySelector('[data-action="reset"]').addEventListener('click', () => {
    Object.assign(s, DEFAULT_SETTINGS);
    applyTheme(s.theme);
    refresh();
    toast('Varsayılan değerler yüklendi. Kalıcı olması için Kaydet\'e basın.');
  });
  view.querySelector('[data-action="save"]').addEventListener('click', () => {
    saveSettings(s);
    applyTheme(s.theme);
    toast('Ayarlar kaydedildi.', 'success');
    navigate('menu');
  });
  view.querySelector('[data-action="back"]').addEventListener('click', async () => {
    if (isDirty()) {
      const ok = await confirmDialog({
        title: 'Kaydedilmemiş değişiklikler',
        message: 'Yaptığınız değişiklikler kaydedilmedi. Kaydetmeden çıkmak istiyor musunuz?',
        confirmLabel: 'Kaydetmeden Çık',
        danger: true,
      });
      if (!ok) return;
      applyTheme(saved.theme);
    }
    navigate('menu');
  });
}
