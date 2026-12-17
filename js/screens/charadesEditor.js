/** Sessiz Sinema kart yöneticisi: tüm kelime, gizli görev ve sahne havuzunu görüntüleme, arama, ekleme, düzenleme ve silme. */
import { navigate } from '../router.js';
import { headerHTML, openModal, confirmDialog, toast } from '../ui.js';
import {
  getCharadesWords,
  saveCharadesWords,
  resetCharadesWords,
  getCharadesTasks,
  saveCharadesTasks,
  resetCharadesTasks,
  getCharadesScenes,
  saveCharadesScenes,
  resetCharadesScenes,
} from '../storage.js';
import {
  CHARADES_DIFFICULTIES,
  CHARADES_DIFFICULTY_MAP,
  CHARADES_CATEGORIES,
  CHARADES_CATEGORY_MAP,
  CHARADES_SCENE_POINT_OPTIONS,
} from '../config.js';
import { esc, norm, uid } from '../utils.js';

const PAGE_SIZE = 60;

export function renderCharadesEditor(view, { tab = 'words', from = 'wordsets' } = {}) {
  let words = getCharadesWords();
  let tasks = getCharadesTasks();
  let scenes = getCharadesScenes();
  let query = '';
  let diffFilter = 'all';
  let shownLimit = PAGE_SIZE;

  const diffOpts = (sel = 'easy') => CHARADES_DIFFICULTIES.map((d) =>
    `<option value="${d.id}" ${d.id === sel ? 'selected' : ''}>${d.label}</option>`).join('');
  const catOpts = (sel = CHARADES_CATEGORIES[0].id) => CHARADES_CATEGORIES.map((c) =>
    `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.label}</option>`).join('');

  const getFiltered = () => {
    const q = norm(query);
    if (tab === 'words') {
      return words.filter((w) =>
        (diffFilter === 'all' || w.difficulty === diffFilter)
        && (!q || norm(w.word).includes(q) || norm(CHARADES_CATEGORY_MAP[w.category]?.label || '').includes(q)));
    }
    if (tab === 'tasks') {
      return tasks.filter((t) =>
        (diffFilter === 'all' || t.difficulty === diffFilter)
        && (!q || norm(t.text).includes(q)));
    }
    return scenes.filter((s) =>
      (diffFilter === 'all' || s.difficulty === diffFilter)
      && (!q || norm(s.scene).includes(q) || norm(s.answer).includes(q)));
  };

  const renderList = () => {
    const listEl = view.querySelector('[data-ce-list]');
    const countEl = view.querySelector('[data-ce-count]');
    const moreWrap = view.querySelector('[data-ce-more-wrap]');
    const moreBtn = view.querySelector('[data-ce-more]');
    if (!listEl) return;

    const filtered = getFiltered();
    const visible = filtered.slice(0, shownLimit);
    countEl.textContent = `${filtered.length} kart`;

    if (!visible.length) {
      listEl.innerHTML = '<li class="muted small">Eşleşen kart bulunamadı.</li>';
      moreWrap.classList.add('hidden');
      return;
    }

    if (tab === 'words') {
      listEl.innerHTML = visible.map((w) => `
        <li class="word-item">
          <div class="word-item-main">
            <strong>${esc(w.word)}</strong>
            <span class="badge">${esc(CHARADES_CATEGORY_MAP[w.category]?.label || w.category)}</span>
            <span class="diff-badge diff-${w.difficulty}">${esc(CHARADES_DIFFICULTY_MAP[w.difficulty]?.label || w.difficulty)}</span>
          </div>
          <div class="word-item-actions">
            <button class="btn btn-ghost btn-sm" type="button" data-ce-edit="${w.id}">Düzenle</button>
            <button class="btn btn-ghost btn-sm txt-red" type="button" data-ce-del="${w.id}">Sil</button>
          </div>
        </li>`).join('');
    } else if (tab === 'tasks') {
      listEl.innerHTML = visible.map((t) => `
        <li class="word-item">
          <div class="word-item-main">
            <strong>${esc(t.text)}</strong>
            <span class="diff-badge diff-${t.difficulty}">${esc(CHARADES_DIFFICULTY_MAP[t.difficulty]?.label || t.difficulty)}</span>
          </div>
          <div class="word-item-actions">
            <button class="btn btn-ghost btn-sm" type="button" data-ce-edit="${t.id}">Düzenle</button>
            <button class="btn btn-ghost btn-sm txt-red" type="button" data-ce-del="${t.id}">Sil</button>
          </div>
        </li>`).join('');
    } else {
      listEl.innerHTML = visible.map((s) => `
        <li class="word-item">
          <div class="word-item-main">
            <strong>${esc(s.answer)}</strong>
            <span class="muted small">${esc(s.scene)}</span>
            <div class="row-actions">
              <span class="badge">${esc(CHARADES_CATEGORY_MAP[s.category]?.label || s.category)}</span>
              <span class="diff-badge diff-${s.difficulty}">${esc(CHARADES_DIFFICULTY_MAP[s.difficulty]?.label || s.difficulty)}</span>
              <span class="badge badge-ok">+${s.points} Puan</span>
            </div>
          </div>
          <div class="word-item-actions">
            <button class="btn btn-ghost btn-sm" type="button" data-ce-edit="${s.id}">Düzenle</button>
            <button class="btn btn-ghost btn-sm txt-red" type="button" data-ce-del="${s.id}">Sil</button>
          </div>
        </li>`).join('');
    }

    const remaining = filtered.length - visible.length;
    moreWrap.classList.toggle('hidden', remaining <= 0);
    if (remaining > 0) {
      moreBtn.textContent = `Daha Fazla Göster (${remaining} kart daha)`;
    }
  };

  const render = () => {
    view.innerHTML = `
      ${headerHTML('🎬 Sessiz Sinema Kartları', { back: true })}
      <div class="container narrow">
        <div class="tabs" role="tablist">
          <button class="tab ${tab === 'words' ? 'active' : ''}" role="tab" type="button" data-ce-tab="words">🎭 Kelimeler (${words.length})</button>
          <button class="tab ${tab === 'tasks' ? 'active' : ''}" role="tab" type="button" data-ce-tab="tasks">🕵️ Görevler (${tasks.length})</button>
          <button class="tab ${tab === 'scenes' ? 'active' : ''}" role="tab" type="button" data-ce-tab="scenes">📖 Sahneler (${scenes.length})</button>
        </div>

        <section class="card" data-ce-form-wrap></section>

        <section class="card">
          <div class="section-head-row">
            <h3 class="section-title">Kart Havuzu <span class="badge" data-ce-count>0</span></h3>
            <button class="btn btn-ghost btn-sm" type="button" data-ce-reset>↺ Varsayılanları Geri Yükle</button>
          </div>
          <input class="search" type="search" value="${esc(query)}" placeholder="Kartlarda ara..." data-ce-search />
          <div class="diff-filter-row" style="margin: 10px 0;">
            <button type="button" class="diff-chip ${diffFilter === 'all' ? 'active' : ''}" data-ce-df="all">Tümü</button>
            ${CHARADES_DIFFICULTIES.map((d) => `
              <button type="button" class="diff-chip diff-${d.id} ${diffFilter === d.id ? 'active' : ''}" data-ce-df="${d.id}">${d.label}</button>
            `).join('')}
          </div>
          <ul class="word-list" data-ce-list></ul>
          <div class="load-more-wrap hidden" data-ce-more-wrap>
            <button class="btn btn-secondary" type="button" data-ce-more>Daha Fazla Göster</button>
          </div>
        </section>
      </div>`;

    const formWrap = view.querySelector('[data-ce-form-wrap]');
    if (tab === 'words') {
      formWrap.innerHTML = `
        <h3 class="section-title">Yeni Kelime Kartı Ekle</h3>
        <form class="word-form" data-ce-add="words" autocomplete="off">
          <label class="field"><span>Ana Kelime</span><input name="word" maxlength="50" required placeholder="Örn: Penguen" /></label>
          <div class="row-2">
            <label class="field"><span>Kategori</span><select name="category">${catOpts()}</select></label>
            <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts()}</select></label>
          </div>
          <button class="btn btn-primary" type="submit">+ Kelime Ekle</button>
        </form>`;
    } else if (tab === 'tasks') {
      formWrap.innerHTML = `
        <h3 class="section-title">Yeni Gizli Görev Ekle</h3>
        <form class="word-form" data-ce-add="tasks" autocomplete="off">
          <label class="field"><span>Görev Açıklaması</span><input name="text" maxlength="120" required placeholder="Örn: Robot gibi hareket et." /></label>
          <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts()}</select></label>
          <button class="btn btn-primary" type="submit">+ Görev Ekle</button>
        </form>`;
    } else {
      formWrap.innerHTML = `
        <h3 class="section-title">Yeni Sahne / Hikâye Kartı Ekle</h3>
        <form class="word-form" data-ce-add="scenes" autocomplete="off">
          <label class="field"><span>Sahne Açıklaması</span><input name="scene" maxlength="200" required placeholder="Örn: Bir kişi buz üzerinde yürümeye çalışırken sürekli kayar." /></label>
          <label class="field"><span>Tahmin Edilecek Cevap</span><input name="answer" maxlength="80" required placeholder="Örn: Buzda kaymak" /></label>
          <div class="row-2">
            <label class="field"><span>Kategori</span><select name="category">${catOpts()}</select></label>
            <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts()}</select></label>
          </div>
          <label class="field"><span>Puan Değeri</span><select name="points">${CHARADES_SCENE_POINT_OPTIONS.map((p) => `<option value="${p}" ${p === 2 ? 'selected' : ''}>+${p} Puan</option>`).join('')}</select></label>
          <button class="btn btn-primary" type="submit">+ Sahne Ekle</button>
        </form>`;
    }

    renderList();

    view.querySelectorAll('[data-ce-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        tab = b.dataset.ceTab;
        query = '';
        diffFilter = 'all';
        shownLimit = PAGE_SIZE;
        render();
      }),
    );

    view.querySelector('[data-ce-search]').addEventListener('input', (e) => {
      query = e.target.value;
      shownLimit = PAGE_SIZE;
      renderList();
    });

    view.querySelectorAll('[data-ce-df]').forEach((b) =>
      b.addEventListener('click', () => {
        diffFilter = b.dataset.ceDf;
        shownLimit = PAGE_SIZE;
        view.querySelectorAll('[data-ce-df]').forEach((x) => x.classList.toggle('active', x.dataset.ceDf === diffFilter));
        renderList();
      }),
    );

    view.querySelector('[data-ce-more]').addEventListener('click', () => {
      shownLimit += PAGE_SIZE;
      renderList();
    });

    view.querySelector('[data-ce-reset]').addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Varsayılanları Geri Yükle',
        message: 'Bu sekmedeki tüm değişiklikler sıfırlanıp varsayılan kartlar geri yüklenecek. Emin misiniz?',
        confirmLabel: 'Geri Yükle',
        danger: true,
      });
      if (!ok) return;
      if (tab === 'words') words = resetCharadesWords();
      else if (tab === 'tasks') tasks = resetCharadesTasks();
      else scenes = resetCharadesScenes();
      toast('Varsayılan kartlar geri yüklendi.', 'success');
      render();
    });

    const addForm = view.querySelector('[data-ce-add]');
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (tab === 'words') {
        const word = addForm.word.value.trim();
        if (!word) return;
        words.unshift({ id: uid('cw_c'), word, category: addForm.category.value, difficulty: addForm.difficulty.value, source: 'custom' });
        saveCharadesWords(words);
      } else if (tab === 'tasks') {
        const text = addForm.text.value.trim();
        if (!text) return;
        tasks.unshift({ id: uid('ct_c'), text, difficulty: addForm.difficulty.value, safe: true, source: 'custom' });
        saveCharadesTasks(tasks);
      } else {
        const scene = addForm.scene.value.trim();
        const answer = addForm.answer.value.trim();
        if (!scene || !answer) return;
        scenes.unshift({
          id: uid('cs_c'),
          scene,
          answer,
          category: addForm.category.value,
          difficulty: addForm.difficulty.value,
          points: Number(addForm.points.value) || 2,
          source: 'custom',
        });
        saveCharadesScenes(scenes);
      }
      toast('Kart eklendi.', 'success');
      render();
    });

    const listEl = view.querySelector('[data-ce-list]');
    listEl.addEventListener('click', async (e) => {
      const delBtn = e.target.closest('[data-ce-del]');
      if (delBtn) {
        const id = delBtn.dataset.ceDel;
        const ok = await confirmDialog({ title: 'Kartı Sil', message: 'Bu kart silinecek. Emin misiniz?', confirmLabel: 'Sil', danger: true });
        if (!ok) return;
        if (tab === 'words') { words = words.filter((x) => x.id !== id); saveCharadesWords(words); }
        else if (tab === 'tasks') { tasks = tasks.filter((x) => x.id !== id); saveCharadesTasks(tasks); }
        else { scenes = scenes.filter((x) => x.id !== id); saveCharadesScenes(scenes); }
        toast('Kart silindi.', 'success');
        render();
        return;
      }

      const editBtn = e.target.closest('[data-ce-edit]');
      if (!editBtn) return;
      const id = editBtn.dataset.ceEdit;
      const body = document.createElement('form');
      body.className = 'word-form';

      if (tab === 'words') {
        const item = words.find((x) => x.id === id);
        if (!item) return;
        body.innerHTML = `
          <label class="field"><span>Ana Kelime</span><input name="word" value="${esc(item.word)}" maxlength="50" required /></label>
          <label class="field"><span>Kategori</span><select name="category">${catOpts(item.category)}</select></label>
          <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts(item.difficulty)}</select></label>`;
        const save = () => {
          const w = body.word.value.trim();
          if (!w) return;
          item.word = w;
          item.category = body.category.value;
          item.difficulty = body.difficulty.value;
          saveCharadesWords(words);
          toast('Güncellendi.', 'success');
          render();
        };
        const m = openModal({ title: 'Kelimeyi Düzenle', body, className: 'modal-sm', actions: [{ label: 'Vazgeç', kind: 'btn-secondary' }, { label: 'Kaydet', kind: 'btn-primary', onClick: save }] });
        body.addEventListener('submit', (ev) => { ev.preventDefault(); save(); m.close(); });
      } else if (tab === 'tasks') {
        const item = tasks.find((x) => x.id === id);
        if (!item) return;
        body.innerHTML = `
          <label class="field"><span>Görev Açıklaması</span><input name="text" value="${esc(item.text)}" maxlength="120" required /></label>
          <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts(item.difficulty)}</select></label>`;
        const save = () => {
          const t = body.text.value.trim();
          if (!t) return;
          item.text = t;
          item.difficulty = body.difficulty.value;
          saveCharadesTasks(tasks);
          toast('Güncellendi.', 'success');
          render();
        };
        const m = openModal({ title: 'Görevi Düzenle', body, className: 'modal-sm', actions: [{ label: 'Vazgeç', kind: 'btn-secondary' }, { label: 'Kaydet', kind: 'btn-primary', onClick: save }] });
        body.addEventListener('submit', (ev) => { ev.preventDefault(); save(); m.close(); });
      } else {
        const item = scenes.find((x) => x.id === id);
        if (!item) return;
        body.innerHTML = `
          <label class="field"><span>Sahne Açıklaması</span><input name="scene" value="${esc(item.scene)}" maxlength="200" required /></label>
          <label class="field"><span>Tahmin Edilecek Cevap</span><input name="answer" value="${esc(item.answer)}" maxlength="80" required /></label>
          <label class="field"><span>Kategori</span><select name="category">${catOpts(item.category)}</select></label>
          <label class="field"><span>Zorluk</span><select name="difficulty">${diffOpts(item.difficulty)}</select></label>
          <label class="field"><span>Puan</span><select name="points">${CHARADES_SCENE_POINT_OPTIONS.map((p) => `<option value="${p}" ${p === Number(item.points) ? 'selected' : ''}>+${p} Puan</option>`).join('')}</select></label>`;
        const save = () => {
          const sc = body.scene.value.trim();
          const ans = body.answer.value.trim();
          if (!sc || !ans) return;
          item.scene = sc;
          item.answer = ans;
          item.category = body.category.value;
          item.difficulty = body.difficulty.value;
          item.points = Number(body.points.value) || 2;
          saveCharadesScenes(scenes);
          toast('Güncellendi.', 'success');
          render();
        };
        const m = openModal({ title: 'Sahneyi Düzenle', body, className: 'modal-sm', actions: [{ label: 'Vazgeç', kind: 'btn-secondary' }, { label: 'Kaydet', kind: 'btn-primary', onClick: save }] });
        body.addEventListener('submit', (ev) => { ev.preventDefault(); save(); m.close(); });
      }
    });

    view.querySelector('[data-action="back"]').addEventListener('click', () => navigate(from));
  };

  render();
}
