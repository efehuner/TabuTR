/** Kelime setleri: genel bakış, çoklu set yönetimi, toplu ekleme ve düzenleyici. */
import { navigate } from '../router.js';
import { headerHTML, openModal, confirmDialog, toast } from '../ui.js';
import {
  getWords,
  saveWords,
  getCustomSets,
  getCustomSet,
  createCustomSet,
  updateCustomSet,
  deleteCustomSet,
  getReports,
  clearReports,
  getCharadesWords,
  getCharadesTasks,
  getCharadesScenes,
  getPuppetCards,
} from '../storage.js';
import { getBuiltInWords } from '../data/defaultWords.js';
import { MIN_WORDS, TABOO_COUNT, DIFFICULTIES, DIFFICULTY_MAP, SET_COLORS, REPORT_REASONS } from '../config.js';
import { esc, norm, uid, formatDate, deepClone } from '../utils.js';
import { parseBulkText, parseImportJSON } from '../bulkParser.js';
import {
  encodeSetToCode,
  decodeSetFromCode,
  buildShareUrl,
  formatShareMessage,
  copyToClipboard,
  shareSetNative,
} from '../share.js';

const PAGE_SIZE = 80;

const SAMPLE_BULK_TEXT = [
  'Kütüphane: Kitap, Sessiz, Okumak, Raf, Ödünç [kolay]',
  'Barış Manço: Şarkıcı, Gülpembe, Uzun Saç, Bıyık, Adam Olacak Çocuk [orta]',
  'Spotify: Müzik, Dinlemek, Çalma Listesi, Podcast, Yeşil [orta]',
  'Paradoks: Çelişki, Mantık, İmkansız, Döngü, Bulmaca [zor]',
].join('\n');

function countByDifficulty(list) {
  const counts = { all: list.length, easy: 0, medium: 0, hard: 0, very_hard: 0, none: 0 };
  for (const w of list) {
    if (w.difficulty && w.difficulty in counts) counts[w.difficulty]++;
    else counts.none++;
  }
  return counts;
}

function difficultyBadgeHTML(diffId) {
  const d = diffId && DIFFICULTY_MAP[diffId];
  if (!d) return '';
  return `<span class="diff-badge diff-${d.id}">${esc(d.label)}</span>`;
}

function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

/* ═════════════ Özel Set Oluştur / Düzenle Modalı ═════════════ */
function openSetMetaModal({ title, initial = null, existingSets = [], onSave }) {
  const initColor = initial?.color || SET_COLORS[existingSets.length % SET_COLORS.length];
  let selectedColor = initColor;

  const form = document.createElement('form');
  form.className = 'word-form';
  form.noValidate = true;
  form.innerHTML = `
    <label class="field">
      <span>Set Adı</span>
      <input name="name" maxlength="40" autocomplete="off" placeholder="Örn: Yeşilçam Klasikleri, Yazılım Terimleri..." value="${esc(initial?.name || '')}" />
    </label>
    <label class="field">
      <span>Açıklama (isteğe bağlı)</span>
      <input name="description" maxlength="100" autocomplete="off" placeholder="Örn: Arkadaş grubumuz için film ve dizi kartları" value="${esc(initial?.description || '')}" />
    </label>
    <div class="field">
      <span>Set Rengi</span>
      <div class="color-swatches" role="radiogroup" aria-label="Set rengi">
        ${SET_COLORS.map((c) => `
          <button type="button" class="swatch ${c === selectedColor ? 'active' : ''}" data-color="${c}" style="--swatch:${c}" aria-label="Renk ${c}" aria-checked="${c === selectedColor}"></button>
        `).join('')}
      </div>
    </div>
    <p class="form-error" role="alert"></p>
    <button type="submit" hidden></button>`;

  form.querySelectorAll('.swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedColor = btn.dataset.color;
      form.querySelectorAll('.swatch').forEach((b) => {
        const on = b.dataset.color === selectedColor;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', String(on));
      });
    });
  });

  const errEl = form.querySelector('.form-error');
  const submit = () => {
    const name = form.name.value.trim().replace(/\s+/g, ' ');
    const description = form.description.value.trim().replace(/\s+/g, ' ');
    form.name.classList.remove('invalid');
    if (!name) {
      errEl.textContent = 'Set adı boş bırakılamaz.';
      form.name.classList.add('invalid');
      return false;
    }
    if (norm(name) === norm('Varsayılan Kelimeler')) {
      errEl.textContent = 'Bu isim yerleşik set için ayrılmıştır.';
      form.name.classList.add('invalid');
      return false;
    }
    if (existingSets.some((s) => norm(s.name) === norm(name) && s.id !== initial?.id)) {
      errEl.textContent = `"${name}" adında bir set zaten mevcut.`;
      form.name.classList.add('invalid');
      return false;
    }
    onSave({ name, description, color: selectedColor });
    return true;
  };

  const modal = openModal({
    title,
    body: form,
    className: 'modal-sm',
    actions: [
      { label: 'Vazgeç', kind: 'btn-secondary' },
      { label: initial ? 'Güncelle' : 'Seti Oluştur', kind: 'btn-primary', id: 'set-meta-submit', onClick: () => submit() },
    ],
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (submit()) modal.close();
  });
}

/* ═════════════ Genel bakış ═════════════ */
export function renderWordSets(view) {
  const def = getWords('default');
  const defCounts = countByDifficulty(def);
  const customSets = getCustomSets();
  const reports = getReports();
  const totalReports = reports.default.length + reports.custom.length;
  const defOk = def.length >= MIN_WORDS.default;
  const cwCount = getCharadesWords().length;
  const ctCount = getCharadesTasks().length;
  const csCount = getCharadesScenes().length;
  const puppetCount = getPuppetCards().length;

  view.innerHTML = `
    ${headerHTML('Kelime Setleri')}
    <div class="container">
      <section class="card set-card set-default set-hero-card">
        <div class="set-card-head">
          <div>
            <span class="set-kicker">YERLEŞİK ARŞİV</span>
            <h3>Varsayılan Kelimeler</h3>
          </div>
          <span class="badge ${defOk ? 'badge-ok' : 'badge-warn'}">${def.length} kelime</span>
        </div>
        <p class="muted">Nesneler, ünlüler, şirketler, tarih, bilim ve daha fazlasıyla 4 zorluk seviyesinde hazır Türkçe Tabu kartları.</p>
        <div class="diff-pills-row">
          ${DIFFICULTIES.map((d) => `<span class="diff-badge diff-${d.id}">${d.label}: <b>${defCounts[d.id]}</b></span>`).join('')}
        </div>
        <div class="set-card-footer">
          <span class="set-meta">Minimum: <b>${MIN_WORDS.default}</b> · ${defOk ? '✅ Oynamaya hazır' : `⚠️ ${MIN_WORDS.default - def.length} kelime daha gerekli`}</span>
          <button class="btn btn-primary btn-sm" type="button" data-open="default">Görüntüle ve Düzenle →</button>
        </div>
      </section>

      <section class="custom-sets-section">
        <div class="section-bar">
          <div>
            <h2 class="section-heading">Özel Kelime Setlerim <span class="badge">${customSets.length}</span></h2>
            <p class="muted small">İstediğiniz kadar özel kelime seti oluşturabilir, oyun kurulumunda birden fazlasını birlikte seçebilirsiniz.</p>
          </div>
          <div class="section-bar-actions">
            <button class="btn btn-secondary btn-sm" type="button" data-action="import-set-modal">📥 Set Al</button>
            <button class="btn btn-primary btn-sm" type="button" data-action="new-set">＋ Yeni Set Oluştur</button>
          </div>
        </div>

        ${customSets.length ? `
          <div class="grid-2">
            ${customSets.map((s) => {
              const ok = s.words.length >= MIN_WORDS.custom;
              return `
                <article class="card set-card set-custom-card" style="--set-accent:${esc(s.color)}" data-open-set="${esc(s.id)}">
                  <div class="set-card-head">
                    <div class="set-title-wrap">
                      <span class="set-color-dot" style="background:${esc(s.color)}"></span>
                      <h3>${esc(s.name)}</h3>
                    </div>
                    <span class="badge ${ok ? 'badge-ok' : 'badge-warn'}">${s.words.length} kelime</span>
                  </div>
                  ${s.description ? `<p class="muted small">${esc(s.description)}</p>` : '<p class="muted small">Özel kelime seti</p>'}
                  <p class="set-meta">Minimum: <b>${MIN_WORDS.custom}</b> · ${ok ? '✅ Oynamaya hazır' : `⚠️ ${MIN_WORDS.custom - s.words.length} kelime daha gerekli`}</p>
                  <div class="set-card-actions">
                    <button class="btn btn-ghost btn-sm" type="button" data-open-set="${esc(s.id)}">Düzenle →</button>
                    <div class="set-icon-actions">
                      <button class="btn btn-secondary btn-sm set-share-btn" type="button" data-share-set="${esc(s.id)}" aria-label="${esc(s.name)} paylaş">📤 Paylaş</button>
                      <button class="icon-btn" type="button" data-edit-meta="${esc(s.id)}" title="Set adını ve rengini düzenle" aria-label="${esc(s.name)} düzenle">✏️</button>
                      <button class="icon-btn danger" type="button" data-delete-set="${esc(s.id)}" title="Seti sil" aria-label="${esc(s.name)} sil">🗑️</button>
                    </div>
                  </div>
                </article>`;
            }).join('')}
          </div>
        ` : `
          <div class="card empty-state">
            <div class="big-emoji">✨</div>
            <h3>Henüz özel kelime setiniz yok</h3>
            <p class="muted">Arkadaş grubunuza, bir diziye, mesleğe veya istediğiniz herhangi bir temaya özel setler oluşturabilirsiniz.</p>
            <button class="btn btn-primary" type="button" data-action="new-set-empty">＋ İlk Özel Setini Oluştur</button>
          </div>
        `}
      </section>

      <button class="card report-card" type="button" data-open="charadeseditor">
        <div class="set-card-head">
          <h3>🎬 Sessiz Sinema Kartları</h3>
          <span class="badge badge-ok">${cwCount + ctCount + csCount} kart</span>
        </div>
        <p class="muted">${cwCount} kelime · ${ctCount} görev · ${csCount} sahne — görüntüle, ekle veya düzenle.</p>
      </button>

      <button class="card report-card" type="button" data-open="puppeteditor">
        <div class="set-card-head">
          <h3>🪆 Kukla Kartları</h3>
          <span class="badge badge-ok">${puppetCount} kart</span>
        </div>
        <p class="muted">Eylem ve olay kartlarını görüntüle, ekle veya düzenle.</p>
      </button>

      <button class="card report-card" type="button" data-open-reports>
        <div class="set-card-head">
          <h3>🚩 Bildirilen Hatalı Kartlar</h3>
          <span class="badge ${totalReports ? 'badge-warn' : 'badge-ok'}">${totalReports}</span>
        </div>
        <p class="muted">Varsayılan: ${reports.default.length} · Özel setler: ${reports.custom.length}</p>
      </button>

      <div class="bottom-actions">
        <button class="btn btn-secondary" type="button" data-action="back2">← Ana Menü</button>
      </div>
    </div>`;

  const openCreateSet = () => {
    openSetMetaModal({
      title: 'Yeni Kelime Seti Oluştur',
      existingSets: customSets,
      onSave: ({ name, description, color }) => {
        const created = createCustomSet({ name, description, color, words: [] });
        toast(`"${created.name}" seti oluşturuldu. Şimdi tekli veya toplu kelime ekleyebilirsiniz.`, 'success');
        navigate('wordeditor', { setId: created.id });
      },
    });
  };

  view.querySelector('[data-open="default"]').addEventListener('click', () => navigate('wordeditor', { setId: 'default' }));
  view.querySelector('[data-open="charadeseditor"]').addEventListener('click', () => navigate('charadeseditor', { from: 'wordsets' }));
  view.querySelector('[data-open="puppeteditor"]').addEventListener('click', () => navigate('puppeteditor', { from: 'wordsets' }));
  view.querySelector('[data-action="new-set"]').addEventListener('click', openCreateSet);
  view.querySelector('[data-action="new-set-empty"]')?.addEventListener('click', openCreateSet);

  view.querySelectorAll('[data-open-set]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-share-set], [data-edit-meta], [data-delete-set]')) return;
      navigate('wordeditor', { setId: el.dataset.openSet });
    });
  });

  const exportSetAsJSON = (target) => {
    downloadJSON(`${target.name.toLowerCase().replace(/\s+/g, '-')}.json`, {
      name: target.name,
      description: target.description,
      color: target.color,
      words: target.words.map((w) => ({ word: w.word, taboo: w.taboo, ...(w.difficulty ? { difficulty: w.difficulty } : {}) })),
    });
    toast(`"${target.name}" JSON olarak indirildi.`, 'success');
  };

  view.querySelectorAll('[data-share-set]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const target = getCustomSet(btn.dataset.shareSet);
      if (!target) return;
      if (!target.words.length) {
        toast('Paylaşmak için sette en az 1 kelime olmalı.', 'error');
        return;
      }
      const code = await encodeSetToCode(target);
      const url = buildShareUrl(code);
      const message = formatShareMessage(target, code, url);

      const body = document.createElement('div');
      body.className = 'share-modal-body';
      body.innerHTML = `
        <div class="share-steps">
          <div><b>${esc(target.name)}</b> · ${target.words.length} kelime</div>
          <p class="muted small">1) Aşağıdan WhatsApp ile gönderin veya mesajı kopyalayın.<br>2) Arkadaşınız <b>Kelime Setleri → 📥 Set Al</b> ekranına yapıştırsın.</p>
        </div>

        <div class="share-primary-actions">
          <button type="button" class="btn btn-primary" data-native-share>📤 WhatsApp / Uygulama ile Paylaş</button>
          <button type="button" class="btn btn-secondary" data-copy-message>📋 Paylaşım Mesajını Kopyala</button>
        </div>

        <details class="share-more">
          <summary>Diğer Seçenekler (Sadece Kod / Dosya)</summary>
          <div class="share-more-inner">
            <div class="share-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-copy-code>Kodu Kopyala</button>
              ${url ? '<button type="button" class="btn btn-secondary btn-sm" data-copy-url>Bağlantıyı Kopyala</button>' : ''}
              <button type="button" class="btn btn-secondary btn-sm" data-download-json>📄 .json İndir</button>
            </div>
            <label class="field">
              <span>Paylaşım Kodu</span>
              <textarea class="bulk-textarea share-code-box" rows="3" readonly data-share-code>${esc(code)}</textarea>
            </label>
          </div>
        </details>`;

      const doCopy = async (txt, okMsg) => {
        const ok = await copyToClipboard(txt);
        if (ok) toast(okMsg, 'success');
        else toast('Otomatik kopyalanamadı; alttaki kod kutusundan seçip kopyalayabilirsiniz.', 'error');
      };

      body.querySelector('[data-native-share]').addEventListener('click', async () => {
        const shared = await shareSetNative({
          title: `TabuTR Seti: ${target.name}`,
          text: message,
          ...(url ? { url } : {}),
        });
        if (!shared) {
          // Masaüstü / Web Share desteklenmeyen ortamlarda WhatsApp Web veya pano kopyalamaya düş
          const copied = await copyToClipboard(message);
          if (copied) toast('Paylaşım mesajı kopyalandı! WhatsApp veya mesajlaşma uygulamasına yapıştırabilirsiniz.', 'success');
          if (/^https?:$/.test(window.location.protocol)) {
            window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
          }
        }
      });

      body.querySelector('[data-copy-message]').addEventListener('click', () =>
        doCopy(message, 'Paylaşım mesajı kopyalandı! Arkadaşınıza gönderebilirsiniz.'),
      );
      body.querySelector('[data-copy-code]').addEventListener('click', () =>
        doCopy(code, 'Paylaşım kodu kopyalandı!'),
      );
      body.querySelector('[data-copy-url]')?.addEventListener('click', () =>
        doCopy(url, 'Paylaşım bağlantısı kopyalandı!'),
      );
      body.querySelector('[data-download-json]').addEventListener('click', () => exportSetAsJSON(target));

      openModal({
        title: 'Seti Paylaş',
        body,
        actions: [{ label: 'Kapat', kind: 'btn-primary' }],
      });
    });
  });

  const addImportedSet = (decoded) => {
    let finalName = decoded.name || 'Paylaşılan Set';
    let i = 2;
    while (customSets.some((s) => norm(s.name) === norm(finalName))) {
      finalName = `${decoded.name || 'Paylaşılan Set'} (${i++})`;
    }
    const created = createCustomSet({
      name: finalName,
      description: decoded.description || '',
      color: SET_COLORS.includes(decoded.color) ? decoded.color : SET_COLORS[customSets.length % SET_COLORS.length],
      words: decoded.words.map((w) => ({ id: uid('c'), ...w })),
    });
    toast(`"${created.name}" eklendi (${created.words.length} kart).`, 'success');
    navigate('wordsets');
  };

  view.querySelector('[data-action="import-set-modal"]').addEventListener('click', () => {
    const body = document.createElement('div');
    body.className = 'bulk-modal';
    body.innerHTML = `
      <p class="muted small">Arkadaşının gönderdiği <b>tüm mesajı</b>, bağlantıyı veya kodu yapıştır — gerisini TabuTR otomatik ayıklar.</p>
      <button type="button" class="btn btn-secondary paste-btn" data-paste-clipboard>📋 Panodan Yapıştır</button>
      <textarea class="bulk-textarea" rows="4" placeholder="Veya buraya basılı tutup Yapıştır'a dokunun..." data-code-input></textarea>
      <div class="bulk-feedback" data-code-preview></div>
      <div class="import-file-row">
        <label class="btn btn-ghost btn-sm file-import-btn">
          📁 Veya cihazdan .json dosyası seç
          <input type="file" accept=".json,application/json" data-action="import-set" hidden />
        </label>
      </div>`;

    const input = body.querySelector('[data-code-input]');
    const preview = body.querySelector('[data-code-preview]');
    let decodedSet = null;
    let confirmBtn = null;

    const refreshPreview = async () => {
      const val = input.value.trim();
      decodedSet = null;
      if (!val) {
        preview.innerHTML = '';
        if (confirmBtn) confirmBtn.disabled = true;
        return;
      }
      try {
        decodedSet = await decodeSetFromCode(val);
        preview.innerHTML = `<div class="bulk-box bulk-box-ok">✅ <b>${esc(decodedSet.name)}</b> · ${decodedSet.words.length} geçerli kart hazır!</div>`;
        if (confirmBtn) confirmBtn.disabled = false;
      } catch (err) {
        preview.innerHTML = `<div class="bulk-box bulk-box-err">❌ ${esc(err.message)}</div>`;
        if (confirmBtn) confirmBtn.disabled = true;
      }
    };

    input.addEventListener('input', refreshPreview);

    body.querySelector('[data-paste-clipboard]').addEventListener('click', async () => {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
          const clipText = await navigator.clipboard.readText();
          if (clipText && clipText.trim()) {
            input.value = clipText;
            await refreshPreview();
            return;
          }
          toast('Pano şu an boş görünüyor.', 'error');
          return;
        }
      } catch { /* izin verilmezse manuel yapıştırmaya yönlendir */ }
      input.focus();
      toast('Kutucuğa basılı tutup "Yapıştır"a dokunun.');
    });

    const modal = openModal({
      title: 'Arkadaştan Set Al',
      body,
      actions: [
        { label: 'Vazgeç', kind: 'btn-secondary' },
        {
          label: 'Seti Ekle',
          kind: 'btn-primary',
          id: 'import-code-submit',
          onClick: () => {
            if (!decodedSet) return false;
            addImportedSet(decodedSet);
            return true;
          },
        },
      ],
    });
    confirmBtn = modal.el.querySelector('#import-code-submit');
    confirmBtn.disabled = true;

    body.querySelector('[data-action="import-set"]').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = parseImportJSON(String(reader.result || ''));
        if (!res.valid.length) {
          toast(res.errors[0]?.reason || 'Dosyadan geçerli kart okunamadı.', 'error');
          return;
        }
        modal.close();
        addImportedSet({
          name: res.setName || file.name.replace(/\.json$/i, '') || 'İçe Aktarılan Set',
          description: res.description || '',
          color: res.color,
          words: res.valid,
        });
      };
      reader.readAsText(file, 'utf-8');
    });
  });

  view.querySelectorAll('[data-edit-meta]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = getCustomSet(btn.dataset.editMeta);
      if (!target) return;
      openSetMetaModal({
        title: 'Set Bilgilerini Düzenle',
        initial: target,
        existingSets: customSets,
        onSave: ({ name, description, color }) => {
          updateCustomSet(target.id, { name, description, color });
          toast('Set güncellendi.', 'success');
          navigate('wordsets');
        },
      });
    });
  });

  view.querySelectorAll('[data-delete-set]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const target = getCustomSet(btn.dataset.deleteSet);
      if (!target) return;
      const ok = await confirmDialog({
        title: 'Seti sil',
        message: `"${target.name}" seti (${target.words.length} kelime) kalıcı olarak silinecek. Emin misiniz?`,
        confirmLabel: 'Evet, Sil',
        danger: true,
      });
      if (!ok) return;
      deleteCustomSet(target.id);
      toast(`"${target.name}" silindi.`, 'success');
      navigate('wordsets');
    });
  });

  view.querySelector('[data-open-reports]').addEventListener('click', () => navigate('reports'));
  view.querySelectorAll('[data-action="back"], [data-action="back2"]').forEach((b) =>
    b.addEventListener('click', () => navigate('menu')),
  );
}

/* ═════════════ Tekli kelime formu ═════════════ */
function openWordForm({ title, initial, existing, onSubmit }) {
  const w = initial || { word: '', taboo: Array(TABOO_COUNT).fill(''), difficulty: null };
  const form = document.createElement('form');
  form.className = 'word-form';
  form.noValidate = true;
  form.innerHTML = `
    <label class="field">
      <span>Ana Kelime</span>
      <input name="word" maxlength="40" autocomplete="off" placeholder="Örn: Deniz" value="${esc(w.word)}" />
    </label>
    <label class="field">
      <span>Zorluk Seviyesi</span>
      <select name="difficulty">
        <option value="" ${!w.difficulty ? 'selected' : ''}>Belirtilmedi (Tüm zorluklarda çıkar)</option>
        ${DIFFICULTIES.map((d) => `<option value="${d.id}" ${w.difficulty === d.id ? 'selected' : ''}>${d.label}</option>`).join('')}
      </select>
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
    const difficulty = form.difficulty.value || null;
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
    onSubmit({ word, taboo, difficulty });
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

/* ═════════════ Toplu Kelime Ekleme Modalı ═════════════ */
function openBulkAddModal({ existing, onAdd }) {
  let activeTab = 'paste';
  let parsed = { valid: [], duplicates: [], errors: [] };
  let fileRawText = '';
  let fileIsJson = false;

  const wrap = document.createElement('div');
  wrap.className = 'bulk-modal';
  wrap.innerHTML = `
    <div class="tabs bulk-tabs" role="tablist">
      <button type="button" class="tab active" role="tab" data-bulk-tab="paste">📋 Metin Yapıştır</button>
      <button type="button" class="tab" role="tab" data-bulk-tab="file">📁 Dosya Yükle</button>
    </div>

    <label class="field">
      <span>Varsayılan Zorluk (satırda belirtilmezse)</span>
      <select data-bulk-diff>
        <option value="">Belirtilmedi (Her zaman dahil)</option>
        ${DIFFICULTIES.map((d) => `<option value="${d.id}">${d.label}</option>`).join('')}
      </select>
    </label>

    <div class="bulk-pane" data-pane="paste">
      <div class="bulk-help">
        <div class="bulk-help-head">
          <span>Her satıra 1 kart yazın. Desteklenen biçimler:</span>
          <button type="button" class="btn btn-ghost btn-sm" data-bulk-sample>✨ Örnek Doldur</button>
        </div>
        <code>Ana Kelime: yasak1, yasak2, yasak3, yasak4, yasak5 [zor]</code>
        <code>Ana Kelime; yasak1; yasak2; yasak3; yasak4; yasak5; orta</code>
        <code>Excel / E-Tablolardan 6-7 sütun kopyalayıp yapıştırabilirsiniz.</code>
      </div>
      <textarea class="bulk-textarea" rows="8" placeholder="Örn:&#10;Kütüphane: Kitap, Sessiz, Okumak, Raf, Ödünç [kolay]&#10;Spotify: Müzik, Çalma Listesi, Podcast, Dinlemek, Yeşil [orta]" data-bulk-input></textarea>
    </div>

    <div class="bulk-pane hidden" data-pane="file">
      <label class="file-drop">
        <input type="file" accept=".txt,.csv,.tsv,.json,text/plain,text/csv,application/json" data-bulk-file />
        <span class="file-drop-title">📄 .txt, .csv veya .json dosyası seçin</span>
        <span class="muted small" data-file-name>Henüz dosya seçilmedi</span>
      </label>
      <div class="row-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-bulk-template>⬇ Örnek .txt Şablon İndir</button>
      </div>
    </div>

    <div class="bulk-summary" data-bulk-summary>
      <span class="pill-ok">✅ 0 eklenecek</span>
      <span class="pill-mid">⚠️ 0 tekrar</span>
      <span class="pill-bad">❌ 0 hatalı</span>
    </div>
    <div class="bulk-feedback" data-bulk-feedback></div>
  `;

  const diffSelect = wrap.querySelector('[data-bulk-diff]');
  const textarea = wrap.querySelector('[data-bulk-input]');
  const summaryEl = wrap.querySelector('[data-bulk-summary]');
  const feedbackEl = wrap.querySelector('[data-bulk-feedback]');
  const fileNameEl = wrap.querySelector('[data-file-name]');

  let confirmBtn = null;

  const recompute = () => {
    const defaultDifficulty = diffSelect.value || null;
    if (activeTab === 'paste') {
      parsed = parseBulkText(textarea.value, { existingWords: existing, defaultDifficulty });
    } else if (fileRawText) {
      parsed = fileIsJson
        ? parseImportJSON(fileRawText, { existingWords: existing, defaultDifficulty })
        : parseBulkText(fileRawText, { existingWords: existing, defaultDifficulty });
    } else {
      parsed = { valid: [], duplicates: [], errors: [] };
    }

    summaryEl.innerHTML = `
      <span class="pill-ok">✅ ${parsed.valid.length} eklenecek</span>
      <span class="pill-mid">⚠️ ${parsed.duplicates.length} tekrar</span>
      <span class="pill-bad">❌ ${parsed.errors.length} hatalı</span>
    `;

    const parts = [];
    if (parsed.errors.length) {
      parts.push(`
        <div class="bulk-box bulk-box-err">
          <b>Hatalı satırlar (ilk ${Math.min(5, parsed.errors.length)}):</b>
          <ul>${parsed.errors.slice(0, 5).map((e) => `<li>Satır ${e.line}: ${esc(e.reason)}</li>`).join('')}</ul>
        </div>`);
    }
    if (parsed.valid.length) {
      parts.push(`
        <div class="bulk-box bulk-box-ok">
          <b>Önizleme (ilk ${Math.min(4, parsed.valid.length)} kart):</b>
          <ul>${parsed.valid.slice(0, 4).map((c) => `<li><b>${esc(c.word)}</b> → ${c.taboo.map(esc).join(', ')} ${difficultyBadgeHTML(c.difficulty)}</li>`).join('')}</ul>
        </div>`);
    }
    feedbackEl.innerHTML = parts.join('');

    if (confirmBtn) {
      confirmBtn.disabled = parsed.valid.length === 0;
      confirmBtn.textContent = parsed.valid.length ? `${parsed.valid.length} Kartı Ekle` : 'Kart Ekle';
    }
  };

  wrap.querySelectorAll('[data-bulk-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.bulkTab;
      wrap.querySelectorAll('[data-bulk-tab]').forEach((b) => b.classList.toggle('active', b === btn));
      wrap.querySelectorAll('[data-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== activeTab));
      recompute();
    });
  });

  textarea.addEventListener('input', recompute);
  diffSelect.addEventListener('change', recompute);

  wrap.querySelector('[data-bulk-sample]').addEventListener('click', () => {
    textarea.value = textarea.value.trim() ? `${textarea.value.trim()}\n${SAMPLE_BULK_TEXT}` : SAMPLE_BULK_TEXT;
    recompute();
  });

  wrap.querySelector('[data-bulk-template]').addEventListener('click', () => {
    downloadText('tabutr-ornek-kelimeler.txt', `# TabuTR Toplu Kelime Şablonu\n${SAMPLE_BULK_TEXT}\n`);
    toast('Örnek şablon indirildi.', 'success');
  });

  wrap.querySelector('[data-bulk-file]').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    fileNameEl.textContent = file.name;
    fileIsJson = file.name.toLowerCase().endsWith('.json');
    const reader = new FileReader();
    reader.onload = () => {
      fileRawText = String(reader.result || '');
      recompute();
    };
    reader.readAsText(file, 'utf-8');
  });

  const modal = openModal({
    title: 'Toplu Kelime Ekle',
    body: wrap,
    actions: [
      { label: 'Vazgeç', kind: 'btn-secondary' },
      {
        label: 'Kart Ekle',
        kind: 'btn-primary',
        id: 'bulk-add-submit',
        onClick: () => {
          if (!parsed.valid.length) return false;
          onAdd(parsed.valid);
          return true;
        },
      },
    ],
  });

  confirmBtn = modal.el.querySelector('#bulk-add-submit');
  recompute();
}

/* ═════════════ Düzenleyici ═════════════ */
export function renderWordEditor(view, { setId, type } = {}) {
  const resolvedId = setId || (type === 'custom' ? (getCustomSets()[0]?.id || 'default') : 'default');
  const isDefault = resolvedId === 'default';
  const customSet = isDefault ? null : getCustomSet(resolvedId);

  if (!isDefault && !customSet) {
    toast('Kelime seti bulunamadı.', 'error');
    return navigate('wordsets');
  }

  const setTitle = isDefault ? 'Varsayılan Kelimeler' : customSet.name;
  const min = isDefault ? MIN_WORDS.default : MIN_WORDS.custom;
  const original = isDefault ? getWords('default') : customSet.words;
  let draft = deepClone(original);
  let dirty = false;
  let query = '';
  let diffFilter = 'all';
  let shownLimit = PAGE_SIZE;

  view.innerHTML = `
    ${headerHTML(setTitle, { backLabel: 'Setler' })}
    <div class="container">
      <div class="editor-toolbar card">
        <div class="editor-stats">
          <span class="badge" data-count></span>
          <span class="muted small">Minimum ${min} kelime</span>
          <span class="dirty-flag hidden" data-dirty>● Kaydedilmemiş değişiklik</span>
        </div>
        <div class="editor-controls">
          <input type="search" class="search" placeholder="Kelime veya yasaklı kelime ara…" aria-label="Kelime ara" />
          <button class="btn btn-primary btn-sm" type="button" data-action="add">＋ Tekli Ekle</button>
          <button class="btn btn-secondary btn-sm" type="button" data-action="bulk">📋 Toplu Ekle</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="export">📤 Dışa Aktar</button>
          ${isDefault ? '<button class="btn btn-ghost btn-sm" type="button" data-action="restore">↺ Orijinali Geri Yükle</button>' : ''}
        </div>
        <div class="diff-filter-row" data-diff-filters role="tablist" aria-label="Zorluk filtresi"></div>
        <p class="hint" data-hint></p>
      </div>
      <ul class="word-list" data-list></ul>
      <div class="load-more-wrap hidden" data-more-wrap>
        <button class="btn btn-secondary" type="button" data-action="more"></button>
      </div>
      <div class="bottom-actions sticky-actions">
        <button class="btn btn-secondary" type="button" data-action="back-menu">Geri</button>
        <button class="btn btn-primary" type="button" data-action="save">Kaydet</button>
      </div>
    </div>`;

  const listEl = view.querySelector('[data-list]');
  const countEl = view.querySelector('[data-count]');
  const hintEl = view.querySelector('[data-hint]');
  const dirtyEl = view.querySelector('[data-dirty]');
  const diffRowEl = view.querySelector('[data-diff-filters]');
  const moreWrapEl = view.querySelector('[data-more-wrap]');
  const moreBtnEl = view.querySelector('[data-action="more"]');

  const renderFilters = () => {
    const counts = countByDifficulty(draft);
    const tabs = [
      { id: 'all', label: 'Tümü', count: counts.all },
      ...DIFFICULTIES.map((d) => ({ id: d.id, label: d.label, count: counts[d.id] })),
    ];
    diffRowEl.innerHTML = tabs.map((t) => `
      <button type="button" class="diff-chip ${t.id !== 'all' ? `diff-${t.id}` : ''} ${diffFilter === t.id ? 'active' : ''}" data-filter-diff="${t.id}">
        ${esc(t.label)} <small>(${t.count})</small>
      </button>
    `).join('');
  };

  const render = () => {
    countEl.textContent = `${draft.length} kelime`;
    countEl.className = `badge ${draft.length >= min ? 'badge-ok' : 'badge-warn'}`;
    dirtyEl.classList.toggle('hidden', !dirty);
    hintEl.textContent = draft.length < min
      ? `⚠️ Bu set ile oynamak için en az ${min} kelime gerekli (${min - draft.length} kelime daha ekleyin).`
      : '';

    renderFilters();

    const q = norm(query);
    const items = draft.filter((w) => {
      if (diffFilter !== 'all' && w.difficulty !== diffFilter) return false;
      if (!q) return true;
      return norm(w.word).includes(q) || w.taboo.some((t) => norm(t).includes(q));
    });

    if (!draft.length) {
      listEl.innerHTML = `<li class="empty">Henüz kelime yok. "＋ Tekli Ekle" veya "📋 Toplu Ekle" ile kartlarınızı ekleyin.</li>`;
      moreWrapEl.classList.add('hidden');
      return;
    }
    if (!items.length) {
      listEl.innerHTML = `<li class="empty">Seçili filtre veya "${esc(query)}" için sonuç bulunamadı.</li>`;
      moreWrapEl.classList.add('hidden');
      return;
    }

    const visible = items.slice(0, shownLimit);
    listEl.innerHTML = visible.map((w) => `
      <li class="word-item" data-id="${esc(w.id)}">
        <div class="word-item-main">
          <div class="word-item-title">
            <strong>${esc(w.word)}</strong>
            ${difficultyBadgeHTML(w.difficulty)}
          </div>
          <div class="taboo-tags">${w.taboo.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
        </div>
        <div class="word-item-actions">
          <button class="icon-btn" type="button" data-edit="${esc(w.id)}" aria-label="${esc(w.word)} düzenle" title="Düzenle">✏️</button>
          <button class="icon-btn danger" type="button" data-del="${esc(w.id)}" aria-label="${esc(w.word)} sil" title="Sil">🗑️</button>
        </div>
      </li>`).join('');

    const remaining = items.length - visible.length;
    if (remaining > 0) {
      moreWrapEl.classList.remove('hidden');
      moreBtnEl.textContent = `Daha Fazla Göster (${visible.length} / ${items.length})`;
    } else {
      moreWrapEl.classList.add('hidden');
    }
  };
  render();

  view.querySelector('.search').addEventListener('input', (e) => {
    query = e.target.value;
    shownLimit = PAGE_SIZE;
    render();
  });

  diffRowEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter-diff]');
    if (!btn) return;
    diffFilter = btn.dataset.filterDiff;
    shownLimit = PAGE_SIZE;
    render();
  });

  moreBtnEl.addEventListener('click', () => {
    shownLimit += PAGE_SIZE;
    render();
  });

  view.querySelector('[data-action="add"]').addEventListener('click', () => {
    openWordForm({
      title: 'Yeni Kelime Ekle',
      existing: draft,
      onSubmit: ({ word, taboo, difficulty }) => {
        draft.unshift({ id: uid(isDefault ? 'd' : 'c'), word, taboo, difficulty });
        dirty = true;
        render();
        toast(`"${word}" eklendi. Kalıcı olması için Kaydet'e basın.`, 'success');
      },
    });
  });

  view.querySelector('[data-action="bulk"]').addEventListener('click', () => {
    openBulkAddModal({
      existing: draft,
      onAdd: (cards) => {
        const prefix = isDefault ? 'd' : 'c';
        const newItems = cards.map((c) => ({ id: uid(prefix), ...c }));
        draft = [...newItems, ...draft];
        dirty = true;
        render();
        toast(`${newItems.length} yeni kart eklendi. Kalıcı olması için Kaydet'e basın.`, 'success');
      },
    });
  });

  view.querySelector('[data-action="export"]').addEventListener('click', () => {
    downloadJSON(`${setTitle.toLowerCase().replace(/\s+/g, '-')}.json`, {
      name: setTitle,
      words: draft.map((w) => ({ word: w.word, taboo: w.taboo, ...(w.difficulty ? { difficulty: w.difficulty } : {}) })),
    });
    toast('Set JSON olarak indirildi.', 'success');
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
        onSubmit: ({ word, taboo, difficulty }) => {
          item.word = word;
          item.taboo = taboo;
          item.difficulty = difficulty;
          dirty = true;
          render();
          toast('Kelime güncellendi.', 'success');
        },
      });
    } else if (delId) {
      const item = draft.find((w) => w.id === delId);
      if (!item) return;
      const ok = await confirmDialog({
        title: 'Kelimeyi sil',
        message: `"${item.word}" kartını silmek istediğinize emin misiniz?`,
        confirmLabel: 'Sil',
        danger: true,
      });
      if (!ok) return;
      draft = draft.filter((w) => w.id !== delId);
      dirty = true;
      render();
    }
  });

  view.querySelector('[data-action="restore"]')?.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Orijinal listeyi geri yükle',
      message: 'Varsayılan kelimelerde yaptığınız tüm değişiklikler silinecek ve 5.000 kartlık orijinal liste yüklenecek. Değişikliği kalıcı yapmak için ardından Kaydet\'e basmanız gerekir.',
      confirmLabel: 'Geri Yükle',
      danger: true,
    });
    if (!ok) return;
    draft = getBuiltInWords();
    dirty = true;
    query = '';
    diffFilter = 'all';
    shownLimit = PAGE_SIZE;
    view.querySelector('.search').value = '';
    render();
  });

  view.querySelector('[data-action="save"]').addEventListener('click', () => {
    if (isDefault) saveWords('default', draft);
    else updateCustomSet(resolvedId, { words: draft });
    dirty = false;
    toast('Değişiklikler kaydedildi.', 'success');
    navigate('wordsets');
  });

  const leave = async (target) => {
    if (dirty) {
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
        <button class="tab ${tab === 'custom' ? 'active' : ''}" role="tab" type="button" data-tab="custom">Özel Setler (${reports.custom.length})</button>
      </div>
      <ul class="report-list">
        ${list.length ? list.map((r) => `
          <li class="card report-item">
            <div class="report-head">
              <strong>${esc(r.word)}</strong>
              <span class="badge badge-warn">${esc(reasonLabel(r.reason))}</span>
            </div>
            ${r.setName ? `<div class="muted small">Set: ${esc(r.setName)}</div>` : ''}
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
      message: `${tab === 'default' ? 'Varsayılan kelimeler' : 'Özel setler'} için yapılan tüm bildirimler silinecek. Emin misiniz?`,
      confirmLabel: 'Temizle',
      danger: true,
    });
    if (!ok) return;
    clearReports(tab);
    toast('Bildirimler temizlendi.', 'success');
    navigate('reports', { tab });
  });
}
