/** Kukla Modu kart yöneticisi: tüm eylem ve olay kartlarını görüntüleme, arama, ekleme, düzenleme ve silme. */
import { navigate } from '../router.js';
import { headerHTML, openModal, confirmDialog, toast } from '../ui.js';
import {
  getPuppetCards,
  savePuppetCards,
  resetPuppetCards,
} from '../storage.js';
import {
  PUPPET_DIFFICULTIES,
  PUPPET_DIFFICULTY_MAP,
  PUPPET_CATEGORIES,
  PUPPET_CATEGORY_MAP,
} from '../config.js';
import { esc, norm, uid } from '../utils.js';

const PAGE_SIZE = 60;

export function renderPuppetEditor(view, { from = 'wordsets' } = {}) {
  let cards = getPuppetCards();
  let query = '';
  let diffFilter = 'all';
  let shownLimit = PAGE_SIZE;

  const diffOpts = (sel = 'easy') => PUPPET_DIFFICULTIES.map((d) =>
    `<option value="${d.id}" ${d.id === sel ? 'selected' : ''}>${d.label}</option>`).join('');
  const catOpts = (sel = PUPPET_CATEGORIES[0].id) => PUPPET_CATEGORIES.map((c) =>
    `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.label}</option>`).join('');

  const getFiltered = () => {
    const q = norm(query);
    return cards.filter((c) =>
      (diffFilter === 'all' || c.difficulty === diffFilter)
      && (!q || norm(c.word).includes(q) || norm(PUPPET_CATEGORY_MAP[c.category]?.label || '').includes(q)));
  };

  const renderList = () => {
    const listEl = view.querySelector('[data-pe-list]');
    const countEl = view.querySelector('[data-pe-count]');
    const moreWrap = view.querySelector('[data-pe-more-wrap]');
    const moreBtn = view.querySelector('[data-pe-more]');
    if (!listEl) return;

    const filtered = getFiltered();
    const visible = filtered.slice(0, shownLimit);
    countEl.textContent = `${filtered.length} kart`;

    if (!visible.length) {
      listEl.innerHTML = '<li class="muted small">Eşleşen kart bulunamadı.</li>';
      moreWrap.classList.add('hidden');
      return;
    }

    listEl.innerHTML = visible.map((c) => `
      <li class="word-item">
        <div class="word-item-main">
          <strong>${esc(c.word)}</strong>
          <span class="badge">${esc(PUPPET_CATEGORY_MAP[c.category]?.label || c.category)}</span>
          <span class="diff-badge diff-${c.difficulty}">${esc(PUPPET_DIFFICULTY_MAP[c.difficulty]?.label || c.difficulty)}</span>
        </div>
        <div class="word-item-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-pe-edit="${c.id}">Düzenle</button>
          <button class="btn btn-ghost btn-sm txt-red" type="button" data-pe-del="${c.id}">Sil</button>
        </div>
      </li>`).join('');

    const remaining = filtered.length - visible.length;
    moreWrap.classList.toggle('hidden', remaining <= 0);
    if (remaining > 0) {
      moreBtn.textContent = `Daha Fazla Göster (${remaining} kart daha)`;
    }
  };

  const render = () => {
    view.innerHTML = `
      ${headerHTML('🪆 Kukla Kartları', { back: true })}
      <div class="container narrow">
        <section class="card">
          <h3 class="section-title">Yeni Kukla Kartı Ekle</h3>
          <form class="word-form" data-pe-add autocomplete="off">
            <label class="field"><span>Eylem / Olay</span><input name="word" maxlength="60" required placeholder="Örn: Araba Sürmek" /></label>
            <div class="row-2">
              <label class="field"><span>Kategori</span><select name="category">${catOpts()}</select></label>
              <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts()}</select></label>
            </div>
            <button class="btn btn-primary" type="submit">+ Kart Ekle</button>
          </form>
        </section>

        <section class="card">
          <div class="section-head-row">
            <h3 class="section-title">Kart Havuzu <span class="badge" data-pe-count>0</span></h3>
            <button class="btn btn-ghost btn-sm" type="button" data-pe-reset>↺ Varsayılanları Geri Yükle</button>
          </div>
          <input class="search" type="search" value="${esc(query)}" placeholder="Kartlarda ara..." data-pe-search />
          <div class="diff-filter-row" style="margin: 10px 0;">
            <button type="button" class="diff-chip ${diffFilter === 'all' ? 'active' : ''}" data-pe-df="all">Tümü</button>
            ${PUPPET_DIFFICULTIES.map((d) => `
              <button type="button" class="diff-chip diff-${d.id} ${diffFilter === d.id ? 'active' : ''}" data-pe-df="${d.id}">${d.label}</button>
            `).join('')}
          </div>
          <ul class="word-list" data-pe-list></ul>
          <div class="load-more-wrap hidden" data-pe-more-wrap>
            <button class="btn btn-secondary" type="button" data-pe-more>Daha Fazla Göster</button>
          </div>
        </section>
      </div>`;

    renderList();

    view.querySelector('[data-pe-search]').addEventListener('input', (e) => {
      query = e.target.value;
      shownLimit = PAGE_SIZE;
      renderList();
    });

    view.querySelectorAll('[data-pe-df]').forEach((b) =>
      b.addEventListener('click', () => {
        diffFilter = b.dataset.peDf;
        shownLimit = PAGE_SIZE;
        view.querySelectorAll('[data-pe-df]').forEach((x) => x.classList.toggle('active', x.dataset.peDf === diffFilter));
        renderList();
      }),
    );

    view.querySelector('[data-pe-more]').addEventListener('click', () => {
      shownLimit += PAGE_SIZE;
      renderList();
    });

    view.querySelector('[data-pe-reset]').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Varsayılanları Geri Yükle',
        message: 'Tüm değişiklikler sıfırlanıp varsayılan Kukla kartları geri yüklenecek. Emin misiniz?',
        confirmLabel: 'Geri Yükle',
        danger: true,
      });
      if (!ok) return;
      cards = resetPuppetCards();
      query = '';
      diffFilter = 'all';
      shownLimit = PAGE_SIZE;
      toast('Varsayılan kartlar geri yüklendi.', 'success');
      render();
    });

    const addForm = view.querySelector('[data-pe-add]');
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const word = addForm.word.value.trim();
      if (!word) return;
      if (cards.some((c) => norm(c.word) === norm(word))) {
        toast('Bu kart zaten mevcut.', 'error');
        return;
      }
      cards.unshift({
        id: uid('pw_c'),
        word,
        category: addForm.category.value,
        difficulty: addForm.difficulty.value,
        source: 'custom',
      });
      savePuppetCards(cards);
      toast('Kart eklendi.', 'success');
      render();
    });

    const listEl = view.querySelector('[data-pe-list]');
    listEl.addEventListener('click', async (e) => {
      const delBtn = e.target.closest('[data-pe-del]');
      if (delBtn) {
        const id = delBtn.dataset.peDel;
        const ok = await confirmDialog({
          title: 'Kartı Sil',
          message: 'Bu kart silinecek. Emin misiniz?',
          confirmLabel: 'Sil',
          danger: true,
        });
        if (!ok) return;
        cards = cards.filter((x) => x.id !== id);
        savePuppetCards(cards);
        toast('Kart silindi.', 'success');
        render();
        return;
      }

      const editBtn = e.target.closest('[data-pe-edit]');
      if (!editBtn) return;
      const id = editBtn.dataset.peEdit;
      const item = cards.find((x) => x.id === id);
      if (!item) return;

      const body = document.createElement('form');
      body.className = 'word-form';
      body.innerHTML = `
        <label class="field"><span>Eylem / Olay</span><input name="word" value="${esc(item.word)}" maxlength="60" required /></label>
        <label class="field"><span>Kategori</span><select name="category">${catOpts(item.category)}</select></label>
        <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts(item.difficulty)}</select></label>`;

      const save = () => {
        const w = body.word.value.trim();
        if (!w) return;
        if (cards.some((c) => c.id !== item.id && norm(c.word) === norm(w))) {
          toast('Bu kart zaten mevcut.', 'error');
          return;
        }
        item.word = w;
        item.category = body.category.value;
        item.difficulty = body.difficulty.value;
        savePuppetCards(cards);
        toast('Güncellendi.', 'success');
        render();
      };

      const m = openModal({
        title: 'Kartı Düzenle',
        body,
        className: 'modal-sm',
        actions: [
          { label: 'Vazgeç', kind: 'btn-secondary' },
          { label: 'Kaydet', kind: 'btn-primary', onClick: save },
        ],
      });
      body.addEventListener('submit', (ev) => { ev.preventDefault(); save(); m.close(); });
    });

    view.querySelector('[data-action="back"]').addEventListener('click', () => navigate(from));
  };

  render();
}
