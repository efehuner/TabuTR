/** Ayarlar ekranı. */
import { navigate } from '../router.js';
import { headerHTML, toast, confirmDialog } from '../ui.js';
import { getSettings, saveSettings } from '../storage.js';
import { TIME_OPTIONS, ROUND_LIMITS, PASS_LIMITS, DEFAULT_SETTINGS } from '../config.js';
import { clamp } from '../utils.js';
import { playWarning, playTimeUp, unlockAudio } from '../sound.js';

export function renderSettings(view) {
  const saved = getSettings();
  const s = { ...saved };

  const stepper = (key, label, hint, limits) => `
    <div class="setting">
      <div class="setting-text">
        <label>${label}</label>
        <small>${hint}</small>
      </div>
      <div class="stepper" data-key="${key}">
        <button class="btn btn-step" type="button" data-step="-1" aria-label="${label} azalt">−</button>
        <output data-out="${key}">${s[key]}</output>
        <button class="btn btn-step" type="button" data-step="1" aria-label="${label} artır">+</button>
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
            <label>Tur Süresi</label>
            <small>Her oyuncunun anlatma süresi. Varsayılan: 60 saniye.</small>
          </div>
          <div class="segmented" role="radiogroup" aria-label="Tur süresi">
            ${TIME_OPTIONS.map((t) => `<button type="button" role="radio" class="seg ${s.turnTime === t ? 'active' : ''}" data-time="${t}" aria-checked="${s.turnTime === t}">${t} sn</button>`).join('')}
          </div>
        </div>
        ${stepper('rounds', 'Tur Sayısı', `1 tur = Mavi ve Kırmızı takımın birer kez anlatması. (${ROUND_LIMITS.min}–${ROUND_LIMITS.max}, varsayılan: 5)`, ROUND_LIMITS)}
        ${stepper('passes', 'Pas Hakkı', `Her takımın oyun boyunca toplam pas hakkı. (${PASS_LIMITS.min}–${PASS_LIMITS.max}, varsayılan: 5)`, PASS_LIMITS)}
      </section>

      <section class="card">
        <h3 class="section-title">Uyarılar ve Sesler</h3>
        ${toggle('soundAlerts', 'Sesli Uyarılar', 'Son 10 saniyede tek seferlik, hafif bir bildirim sesi.')}
        ${toggle('visualWarning', 'Son 10 Saniye Görsel Uyarısı', 'Süre azaldığında sayaç ve ekran kenarı kırmızıya döner.')}
        ${toggle('endSound', 'Oyun Sonu Bildirim Sesi', 'Süre dolduğunda ve oyun bittiğinde kısa bir bitiş sesi.')}
        ${toggle('vibration', 'Titreşim Geri Bildirimi', 'Android cihazlarda butonlara basınca ve süre bitince hafif titreşim.')}
        <div class="row-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-test="warning">🔔 Uyarı sesini dene</button>
          <button class="btn btn-ghost btn-sm" type="button" data-test="end">🔔 Bitiş sesini dene</button>
        </div>
      </section>

      <div class="bottom-actions">
        <button class="btn btn-secondary" type="button" data-action="reset">Varsayılanlara Dön</button>
        <button class="btn btn-primary" type="button" data-action="save">Kaydet</button>
      </div>
    </div>`;

  const limits = { rounds: ROUND_LIMITS, passes: PASS_LIMITS };
  const refresh = () => {
    view.querySelectorAll('[data-time]').forEach((b) => {
      const on = Number(b.dataset.time) === s.turnTime;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    for (const k of ['rounds', 'passes']) {
      view.querySelector(`[data-out="${k}"]`).textContent = s[k];
      const st = view.querySelector(`.stepper[data-key="${k}"]`);
      st.querySelector('[data-step="-1"]').disabled = s[k] <= limits[k].min;
      st.querySelector('[data-step="1"]').disabled = s[k] >= limits[k].max;
    }
    view.querySelectorAll('[data-toggle]').forEach((i) => { i.checked = s[i.dataset.toggle]; });
  };
  refresh();

  view.querySelectorAll('[data-time]').forEach((b) =>
    b.addEventListener('click', () => { s.turnTime = Number(b.dataset.time); refresh(); }),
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
    i.addEventListener('change', () => { s[i.dataset.toggle] = i.checked; }),
  );
  view.querySelector('[data-test="warning"]').addEventListener('click', () => { unlockAudio(); playWarning(); });
  view.querySelector('[data-test="end"]').addEventListener('click', () => { unlockAudio(); playTimeUp(); });

  const isDirty = () => JSON.stringify(s) !== JSON.stringify(saved);

  view.querySelector('[data-action="reset"]').addEventListener('click', () => {
    Object.assign(s, DEFAULT_SETTINGS);
    refresh();
    toast('Varsayılan değerler yüklendi. Kalıcı olması için Kaydet\'e basın.');
  });
  view.querySelector('[data-action="save"]').addEventListener('click', () => {
    saveSettings(s);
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
    }
    navigate('menu');
  });
}
