/** Kelime setleri: genel bakış, düzenleyici ve hatalı kelime bildirimleri. */
import { navigate } from '../router.js';
import { headerHTML, openModal, confirmDialog, alertDialog, toast } from '../ui.js';
import { getWords, saveWords, getReports, clearReports } from '../storage.js';
import { getBuiltInWords } from '../data/defaultWords.js';
import { MIN_WORDS, TABOO_COUNT, SET_LABELS, REPORT_REASONS } from '../config.js';
import { esc, norm, uid, formatDate, deepClone } from '../utils.js';

/* ═════════════ Genel bakış ═════════════ */
export function renderWordSets(view) {
  const def = getWords('default');
  const cus = getWords('custom');
  const reports = getReports();
  const totalReports = reports.default.length + reports.custom.length;

  const setCard = (type, list, desc) => {
    const min = MIN_WORDS[type];
    const ok = list.length >= min;
    return `
      <button class="card set-card set-${type}" type="button" data-open="${type}">
        <div class="set-card-head">
          <h3>${SET_LABELS[type]}</h3>
          <span class="badge ${ok ? 'badge-ok' : 'badge-warn'}">${list.length} kelime</span>
        </div>
        <p class="muted">${desc}</p>
        <p class="set-meta">Minimum: <b>${min}</b> kelime · ${ok ? '✅ Oynamaya hazır' : `⚠️ Oynamak için ${min - list.length} kelime daha gerekli`}</p>
        <span class="set-cta">Görüntüle ve Düzenle →</span>
      </button>`;
  };

  view.innerHTML = `
    ${headerHTML('Kelime Setleri')}
    <div class="container">
      <div class="grid-2">
        ${setCard('default', def, 'Oyunla birlikte gelen hazır Türkçe Tabu kartları. Ekleyebilir, düzenleyebilir veya silebilirsiniz.')}
        ${setCard('custom', cus, 'Size özel kelime setiniz. Kendi kartlarınızı oluşturun, arkadaşlarınızla oynayın.')}
      </div>
      <button class="card report-card" type="button" data-open-reports>
        <div class="set-card-head">
          <h3>🚩 Bildirilen Hatalı Kartlar</h3>
          <span class="badge ${totalReports ? 'badge-warn' : 'badge-ok'}">${totalReports}</span>
        </div>
        <p class="muted">Varsayılan: ${reports.default.length} · Kendi kelimelerim: ${reports.custom.length}</p>
      </button>
      <div class="bottom-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">← Ana Menü</button>
      </div>
    </div>`;

  view.querySelectorAll('[data-open]').forEach((b) =>
    b.addEventListener('click', () => navigate('wordeditor', { type: b.dataset.open })),
  );
  view.querySelector('[data-open-reports]').addEventListener('click', () => navigate('reports'));
  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('menu')),
  );
}

/* ═════════════ Kelime formu ═════════════ */
function openWordForm({ title, initial, existing, onSubmit }) {
  const w = initial || { word: '', taboo: Array(TABOO_COUNT).fill('') };
  const form = document.createElement('form');
  form.className = 'word-form';
  form.noValidate = true;
  form.innerHTML = `
    <label class="field">
      <span>Ana Kelime</span>
      <input name="word" maxlength="40" autocomplete="off" placeholder="Örn: Deniz" value="${esc(w.word)}" />
    </label>
    <fieldset class="taboo-fields">
      <legend>Yasaklı Kelimeler (${TABOO_COUNT} adet)</legend>
      ${Array.from({ length: TABOO_COUNT }, (_, i) => `
        <label class="field field-inline">
          <span class="num">${i + 1}</span>
          <input name="t${i}" maxlength="40" autocomplete="off" placeholder="Yasaklı kelime ${i + 1}" value="${esc(w.taboo[i] || '')}" />
        </label>`).join('')}
    </fieldset>
    <p class="form-error" role="alert"></p>
    <button type="submit" hidden></button>`;

  const errEl = form.querySelector('.form-error');
  const submit = () => {
    const word = form.word.value.trim().replace(/\s+/g, ' ');
    const taboo = Array.from({ length: TABOO_COUNT }, (_, i) => form[`t${i}`].value.trim().replace(/\s+/g, ' '));
    form.querySelectorAll('input').forEach((i) => i.classList.remove('invalid'));

    let err = '';
    if (!word) { err = 'Ana kelime boş bırakılamaz.'; form.word.classList.add('invalid'); }
    else if (taboo.some((t) => !t)) {
      err = `Lütfen ${TABOO_COUNT} yasaklı kelimenin hepsini doldurun.`;
      taboo.forEach((t, i) => { if (!t) form[`t${i}`].classList.add('invalid'); });
    } else if (new Set(taboo.map(norm)).size !== TABOO_COUNT) {
      err = 'Yasaklı kelimeler birbirinden farklı olmalı.';
    } else if (taboo.some((t) => norm(t) === norm(word))) {
      err = 'Yasaklı kelimeler ana kelimeyle aynı olamaz.';
    } else if (existing.some((e) => norm(e.word) === norm(word) && e.id !== initial?.id)) {
      err = `"${word}" bu sette zaten mevcut.`;
      form.word.classList.add('invalid');
    }
    if (err) { errEl.textContent = err; return false; }
    onSubmit({ word, taboo });
    return true;
  };

  const modal = openModal({
    title,
    body: form,
    actions: [
      { label: 'Vazgeç', kind: 'btn-secondary' },
      { label: initial ? 'Güncelle' : 'Ekle', kind: 'btn-primary', id: 'word-form-submit', onClick: () => submit() },
    ],
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (submit()) modal.close();
  });
}

/* ═════════════ Düzenleyici ═════════════ */
export function renderWordEditor(view, { type = 'default' } = {}) {
  const min = MIN_WORDS[type];
  const original = getWords(type);
  let draft = deepClone(original);
  let query = '';

  const isDirty = () => JSON.stringify(draft) !== JSON.stringify(original);

  view.innerHTML = `
    ${headerHTML(SET_LABELS[type], { backLabel: 'Setler' })}
    <div class="container">
      <div class="editor-toolbar card">
        <div class="editor-stats">
          <span class="badge" data-count></span>
          <span class="muted small">Minimum ${min} kelime</span>
          <span class="dirty-flag hidden" data-dirty>● Kaydedilmemiş değişiklik</span>
        </div>
        <div class="editor-controls">
          <input type="search" class="search" placeholder="Kelime ara…" aria-label="Kelime ara" />
          <button class="btn btn-primary" type="button" data-action="add">＋ Yeni Kelime</button>
          ${type === 'default' ? '<button class="btn btn-ghost btn-sm" type="button" data-action="restore">↺ Orijinal listeyi geri yükle</button>' : ''}
        </div>
        <p class="hint" data-hint></p>
      </div>
      <ul class="word-list" data-list></ul>
      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back-menu">Geri</button>
        <button class="btn btn-primary" type="button" data-action="save">Kaydet</button>
      </div>
    </div>`;

  const listEl = view.querySelector('[data-list]');
  const countEl = view.querySelector('[data-count]');
  const hintEl = view.querySelector('[data-hint]');
  const dirtyEl = view.querySelector('[data-dirty]');

  const render = () => {
    countEl.textContent = `${draft.length} kelime`;
    countEl.className = `badge ${draft.length >= min ? 'badge-ok' : 'badge-warn'}`;
    dirtyEl.classList.toggle('hidden', !isDirty());
    hintEl.textContent = draft.length < min
      ? `⚠️ Bu set ile oynamak için en az ${min} kelime gerekli (${min - draft.length} kelime daha ekleyin).`
      : draft.length === min
        ? `ℹ️ Minimum kelime sayısındasınız; silme yapabilmek için önce yeni kelime ekleyin.`
        : '';

    const q = norm(query);
    const items = draft
      .map((w, i) => ({ w, i }))
      .filter(({ w }) => !q || norm(w.word).includes(q) || w.taboo.some((t) => norm(t).includes(q)));

    if (!draft.length) {
      listEl.innerHTML = `<li class="empty">Henüz kelime yok. "＋ Yeni Kelime" ile ilk kartınızı oluşturun.</li>`;
      return;
    }
    if (!items.length) {
      listEl.innerHTML = `<li class="empty">"${esc(query)}" için sonuç bulunamadı.</li>`;
      return;
    }
    listEl.innerHTML = items.map(({ w }) => `
      <li class="word-item" data-id="${esc(w.id)}">
        <div class="word-item-main">
          <strong>${esc(w.word)}</strong>
          <div class="taboo-tags">${w.taboo.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        </div>
        <div class="word-item-actions">
          <button class="icon-btn" type="button" data-edit="${esc(w.id)}" aria-label="${esc(w.word)} düzenle" title="Düzenle">✏️</button>
          <button class="icon-btn danger" type="button" data-del="${esc(w.id)}" aria-label="${esc(w.word)} sil" title="Sil">🗑️</button>
        </div>
      </li>`).join('');
  };
  render();

  view.querySelector('.search').addEventListener('input', (e) => { query = e.target.value; render(); });

  view.querySelector('[data-action="add"]').addEventListener('click', () => {
    openWordForm({
      title: 'Yeni Kelime Ekle',
      existing: draft,
      onSubmit: ({ word, taboo }) => {
        draft.unshift({ id: uid(type === 'default' ? 'd' : 'c'), word, taboo });
        render();
        toast(`"${word}" eklendi. Kalıcı olması için Kaydet'e basın.`, 'success');
      },
    });
  });

  listEl.addEventListener('click', async (e) => {
    const editId = e.target.closest('[data-edit]')?.dataset.edit;
    const delId = e.target.closest('[data-del]')?.dataset.del;
    if (editId) {
      const item = draft.find((w) => w.id === editId);
      if (!item) return;
      openWordForm({
        title: 'Kelimeyi Düzenle',
        initial: item,
        existing: draft,
        onSubmit: ({ word, taboo }) => {
          item.word = word;
          item.taboo = taboo;
          render();
          toast('Kelime güncellendi.', 'success');
        },
      });
    } else if (delId) {
      const item = draft.find((w) => w.id === delId);
      if (!item) return;
      if (draft.length <= min) {
        await alertDialog({
          title: 'Silme işlemi yapılamaz',
          message: `Bu sette en az ${min} kelime bulunmalıdır. Şu anda ${draft.length} kelime var. Bir kelimeyi silmeden önce yeni bir kelime ekleyin veya mevcut kelimeyi düzenleyin.`,
        });
        return;
      }
      const ok = await confirmDialog({
        title: 'Kelimeyi sil',
        message: `"${item.word}" kartını silmek istediğinize emin misiniz?`,
        confirmLabel: 'Sil',
        danger: true,
      });
      if (!ok) return;
      draft = draft.filter((w) => w.id !== delId);
      render();
    }
  });

  view.querySelector('[data-action="restore"]')?.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Orijinal listeyi geri yükle',
      message: 'Varsayılan kelimelerde yaptığınız tüm değişiklikler silinecek ve oyunla gelen orijinal liste yüklenecek. Değişikliği kalıcı yapmak için ardından Kaydet\'e basmanız gerekir.',
      confirmLabel: 'Geri Yükle',
      danger: true,
    });
    if (!ok) return;
    draft = getBuiltInWords();
    query = '';
    view.querySelector('.search').value = '';
    render();
  });

  view.querySelector('[data-action="save"]').addEventListener('click', () => {
    saveWords(type, draft);
    toast('Değişiklikler kaydedildi.', 'success');
    navigate('wordsets');
  });

  const leave = async (target) => {
    if (isDirty()) {
      const ok = await confirmDialog({
        title: 'Kaydedilmemiş değişiklikler',
        message: 'Yaptığınız değişiklikler kaydedilmedi. Kaydetmeden çıkmak istiyor musunuz?',
        confirmLabel: 'Kaydetmeden Çık',
        danger: true,
      });
      if (!ok) return;
    }
    navigate(target);
  };
  view.querySelector('[data-action="back"]').addEventListener('click', () => leave('wordsets'));
  view.querySelector('[data-action="back-menu"]').addEventListener('click', () => leave('menu'));
}

/* ═════════════ Bildirimler ═════════════ */
export function renderReports(view, { tab = 'default' } = {}) {
  const reports = getReports();
  const reasonLabel = (id) => REPORT_REASONS.find((r) => r.id === id)?.label || id;
  const list = reports[tab];

  view.innerHTML = `
    ${headerHTML('Hatalı Kart Bildirimleri', { backLabel: 'Setler' })}
    <div class="container narrow">
      <div class="tabs" role="tablist">
        <button class="tab ${tab === 'default' ? 'active' : ''}" role="tab" type="button" data-tab="default">Varsayılan (${reports.default.length})</button>
        <button class="tab ${tab === 'custom' ? 'active' : ''}" role="tab" type="button" data-tab="custom">Kendi Kelimelerim (${reports.custom.length})</button>
      </div>
      <ul class="report-list">
        ${list.length ? list.map((r) => `
          <li class="card report-item">
            <div class="report-head">
              <strong>${esc(r.word)}</strong>
              <span class="badge badge-warn">${esc(reasonLabel(r.reason))}</span>
            </div>
            <div class="taboo-tags">${(r.taboo || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
            ${r.note ? `<p class="report-note">“${esc(r.note)}”</p>` : ''}
            <small class="muted">${esc(formatDate(r.date))}</small>
          </li>`).join('') : '<li class="empty">Bu sette bildirilen kart yok. 🎉</li>'}
      </ul>
      <div class="bottom-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">← Setler</button>
        <button class="btn btn-danger" type="button" data-action="clear" ${list.length ? '' : 'disabled'}>Bildirimleri Temizle</button>
      </div>
    </div>`;

  view.querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => navigate('reports', { tab: b.dataset.tab })),
  );
  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('wordsets')),
  );
  view.querySelector('[data-action="clear"]').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Bildirimleri temizle',
      message: `${tab === 'default' ? 'Varsayılan kelimeler' : 'Kendi kelimeleriniz'} için yapılan tüm bildirimler silinecek. Emin misiniz?`,
      confirmLabel: 'Temizle',
      danger: true,
    });
    if (!ok) return;
    clearReports(tab);
    toast('Bildirimler temizlendi.', 'success');
    navigate('reports', { tab });
  });
}
