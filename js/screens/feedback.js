/** Geri bildirim ekranı: istek, hata, teşekkür ve kelime bildirimi gönderimi. */
import { navigate } from '../router.js';
import { headerHTML, toast } from '../ui.js';
import { FEEDBACK_EMAIL, FEEDBACK_ENDPOINT, FEEDBACK_CATEGORIES } from '../config.js';
import { esc } from '../utils.js';

export function renderFeedback(view) {
  let activeCatId = FEEDBACK_CATEGORIES[0].id;
  const getCat = () => FEEDBACK_CATEGORIES.find((c) => c.id === activeCatId) || FEEDBACK_CATEGORIES[0];

  view.innerHTML = `
    ${headerHTML('💬 Geri Bildirim', { back: true })}
    <div class="container">
      <section class="card">
        <h3 class="section-title">Bize Ulaşın</h3>
        <p class="muted small">İstek, öneri, hata bildirimi, teşekkür veya hatalı kelime bildirimlerinizi doğrudan <b>${esc(FEEDBACK_EMAIL)}</b> adresine iletebilirsiniz.</p>

        <div class="feedback-cats" role="radiogroup" aria-label="Geri bildirim türü">
          ${FEEDBACK_CATEGORIES.map((c) => `
            <button type="button" role="radio" class="fb-cat-btn ${c.id === activeCatId ? 'active' : ''}" data-fb-cat="${c.id}" aria-checked="${c.id === activeCatId}">
              ${esc(c.label)}
            </button>
          `).join('')}
        </div>

        <form class="feedback-form" data-fb-form novalidate>
          <label class="field">
            <span>Mesajınız</span>
            <textarea name="message" rows="5" maxlength="1500" placeholder="${esc(getCat().placeholder)}"></textarea>
            <div class="char-count"><span data-fb-count>0</span> / 1500</div>
          </label>

          <label class="field">
            <span>Adınız (isteğe bağlı)</span>
            <input name="name" maxlength="60" autocomplete="name" placeholder="Adınız (isteğe bağlı)" />
          </label>

          <label class="field">
            <span>E-posta adresiniz (isteğe bağlı)</span>
            <input name="email" type="email" maxlength="100" autocomplete="email" placeholder="E-posta adresiniz (yanıt isterseniz)" />
          </label>

          <div class="feedback-status hidden" data-fb-status></div>

          <button class="btn btn-primary btn-lg" type="submit" data-fb-submit>📤 Gönder</button>
        </form>
      </section>
    </div>`;

  const form = view.querySelector('[data-fb-form]');
  const msgEl = form.elements.message;
  const countEl = view.querySelector('[data-fb-count]');
  const statusEl = view.querySelector('[data-fb-status]');
  const submitBtn = view.querySelector('[data-fb-submit]');

  const updateCatUI = () => {
    const cat = getCat();
    view.querySelectorAll('[data-fb-cat]').forEach((b) => {
      const on = b.dataset.fbCat === activeCatId;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', String(on));
    });
    msgEl.placeholder = cat.placeholder;
  };

  view.querySelectorAll('[data-fb-cat]').forEach((b) =>
    b.addEventListener('click', () => {
      activeCatId = b.dataset.fbCat;
      updateCatUI();
    }),
  );

  msgEl.addEventListener('input', () => {
    countEl.textContent = String(msgEl.value.length);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = msgEl.value.trim();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();

    if (message.length < 5) {
      toast('Lütfen en az 5 karakterlik bir mesaj yazın.', 'error');
      msgEl.focus();
      return;
    }

    const cat = getCat();
    statusEl.className = 'feedback-status hidden';
    statusEl.innerHTML = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Gönderiliyor...';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const fd = new FormData();
      fd.append('_subject', `[TabuTR] ${cat.label}`);
      fd.append('_template', 'table');
      fd.append('_captcha', 'false');
      fd.append('Kategori', cat.label);
      fd.append('Gonderen', name || 'Anonim');
      fd.append('Yanit_Eposta', email || '-');
      fd.append('Mesaj', message);
      fd.append('Platform', (navigator.userAgent || '').slice(0, 120));

      const res = await fetch(FEEDBACK_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: fd,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.success === 'true' || data.success === true)) {
        msgEl.value = '';
        countEl.textContent = '0';
        statusEl.className = 'feedback-status status-ok';
        statusEl.textContent = '✅ Geri bildiriminiz iletildi! Teşekkür ederiz.';
        toast('Geri bildiriminiz gönderildi!', 'success');
      } else {
        throw new Error(data.message || 'Sunucu yanıtı başarısız.');
      }
    } catch {
      const mailSubject = encodeURIComponent(`[TabuTR] ${cat.label}`);
      const mailBody = encodeURIComponent(
        `Kategori: ${cat.label}\nGönderen: ${name || 'Anonim'}\nYanıt E-posta: ${email || '-'}\n\nMesaj:\n${message}`,
      );
      const mailHref = `mailto:${FEEDBACK_EMAIL}?subject=${mailSubject}&body=${mailBody}`;
      statusEl.className = 'feedback-status status-err';
      statusEl.innerHTML = `
        <span>Gönderilemedi. İnternet bağlantınızı kontrol edin veya e-posta uygulamasıyla gönderin:</span>
        <a class="btn btn-secondary btn-sm" href="${mailHref}">📧 E-posta Uygulamasıyla Gönder</a>`;
      toast('Gönderilemedi. İnternet bağlantınızı kontrol edin.', 'error');
    } finally {
      clearTimeout(timeoutId);
      submitBtn.disabled = false;
      submitBtn.textContent = '📤 Gönder';
    }
  });

  view.querySelector('[data-action="back"]').addEventListener('click', () => navigate('menu'));
}
