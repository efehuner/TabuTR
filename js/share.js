/**
 * TabuTR – Sunucusuz özel set paylaşım kodlayıcısı / çözücüsü ve mobil paylaşım yardımcıları.
 * Desteklenen biçimler:
 *  - T2:<base64url(gzip(json))>
 *  - T1:<base64url(utf8(json))>
 *  - Tam WhatsApp/SMS mesajı içindeki #import=... bağlantısı veya T1:/T2: kodu
 *  - Ham JSON seti
 */
import { parseImportJSON } from './bulkParser.js';

function toBase64Url(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function gzipBytes(bytes) {
  if (typeof CompressionStream === 'undefined') return null;
  const cs = new CompressionStream('gzip');
  const writer = cs.writable.getWriter();
  writer.write(bytes);
  writer.close();
  return new Uint8Array(await new Response(cs.readable).arrayBuffer());
}

async function gunzipBytes(bytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Bu cihaz sıkıştırılmış paylaşım kodunu çözemiyor.');
  }
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}

function isLocalOrPrivateHost(hostname = '') {
  const h = String(hostname).toLowerCase();
  if (!h || h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]') return true;
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return true;
  return false;
}

/** Özel kelime setini paylaşılabilir koda dönüştürür. */
export async function encodeSetToCode(set) {
  const payload = {
    n: set.name,
    d: set.description || '',
    c: set.color || '',
    w: (set.words || []).map((w) => (
      w.difficulty ? [w.word, ...w.taboo, w.difficulty] : [w.word, ...w.taboo]
    )),
  };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  try {
    const gz = await gzipBytes(jsonBytes);
    if (gz && gz.length < jsonBytes.length) {
      return `T2:${toBase64Url(gz)}`;
    }
  } catch { /* T1 fallback */ }
  return `T1:${toBase64Url(jsonBytes)}`;
}

async function tryDecodeToken(token) {
  let jsonStr = '';
  if (token.startsWith('T2:')) {
    const bytes = await gunzipBytes(fromBase64Url(token.slice(3)));
    jsonStr = new TextDecoder().decode(bytes);
  } else if (token.startsWith('T1:')) {
    const bytes = fromBase64Url(token.slice(3));
    jsonStr = new TextDecoder().decode(bytes);
  } else {
    throw new Error('Geçersiz kod biçimi.');
  }

  const data = JSON.parse(jsonStr);
  const normalized = {
    name: data.n || data.name || 'Paylaşılan Set',
    description: data.d || data.description || '',
    color: data.c || data.color || null,
    words: Array.isArray(data.w) ? data.w : (Array.isArray(data.words) ? data.words : []),
  };
  const parsed = parseImportJSON(JSON.stringify(normalized));
  if (!parsed.valid.length) {
    throw new Error(parsed.errors[0]?.reason || 'Paylaşılan sette geçerli kelime bulunamadı.');
  }
  return {
    name: parsed.setName || 'Paylaşılan Set',
    description: parsed.description || '',
    color: parsed.color,
    words: parsed.valid,
  };
}

/**
 * Paylaşım mesajı, bağlantısı, kodu veya ham JSON'dan kelime setini akıllıca ayıklar ve çözer.
 * WhatsApp/SMS'ten kopyalanan tam mesajlar da (başta/sonda metin ve emoji olsa bile) otomatik tanınır.
 */
export async function decodeSetFromCode(rawInput) {
  const text = String(rawInput ?? '').trim();
  if (!text) throw new Error('Lütfen bir paylaşım mesajı veya kodu yapıştırın.');

  const candidates = [];

  // 1. Bağlantı içindeki #import= parametresi
  const hashMatch = text.match(/#import=(T[12]:[A-Za-z0-9_-]+)/);
  if (hashMatch) candidates.push(hashMatch[1]);

  // 2. Mesaj içindeki tüm kesintisiz T1:/T2: kodları (uzun olandan kısaya)
  const tokenMatches = text.match(/T[12]:[A-Za-z0-9_-]{8,}/g);
  if (tokenMatches) {
    const sorted = [...new Set(tokenMatches)].sort((a, b) => b.length - a.length);
    candidates.push(...sorted);
  }

  // 3. Satırlara bölünmüş/boşluklu yapıştırılmış kod ihtimali
  const firstTokenIdx = text.search(/T[12]:/);
  if (firstTokenIdx !== -1) {
    const tail = text.slice(firstTokenIdx);
    const cleaned = tail.replace(/[^A-Za-z0-9_:-]/g, '');
    const m = cleaned.match(/^(T[12]:[A-Za-z0-9_-]+)/);
    if (m) candidates.push(m[1]);
  }

  for (const cand of [...new Set(candidates)]) {
    try {
      return await tryDecodeToken(cand);
    } catch { /* sonraki adayı dene */ }
  }

  // 4. Ham JSON yapıştırıldıysa doğrudan ayrıştır
  if (text.startsWith('{') || text.startsWith('[')) {
    const parsed = parseImportJSON(text);
    if (parsed.valid.length) {
      return {
        name: parsed.setName || 'Paylaşılan Set',
        description: parsed.description || '',
        color: parsed.color,
        words: parsed.valid,
      };
    }
  }

  if (firstTokenIdx !== -1 || text.includes('#import=')) {
    throw new Error('Paylaşım kodu eksik veya bozuk görünüyor. Mesajın tamamını kopyaladığınızdan emin olun.');
  }
  throw new Error('Paylaşım kodu bulunamadı. Arkadaşınızın gönderdiği TabuTR mesajını veya kodunu yapıştırın.');
}

/** Herkese açık web ortamında paylaşım URL'si üretir; APK (localhost) ve yerel sunucularda null döner. */
export function buildShareUrl(code, loc = typeof window !== 'undefined' ? window.location : null) {
  if (!loc || !/^https?:$/.test(loc.protocol || '')) return null;
  if (isLocalOrPrivateHost(loc.hostname)) return null;
  return `${loc.origin}${loc.pathname}#import=${code}`;
}

/** WhatsApp / SMS / Telegram ile gönderilmeye hazır anlaşılır paylaşım mesajı oluşturur. */
export function formatShareMessage(set, code, url = null) {
  const count = set?.words?.length || 0;
  const lines = [
    `🎯 TabuTR Kelime Seti: ${set?.name || 'Özel Set'} (${count} kart)`,
    '',
    'Nasıl eklenir?',
    '1) Bu mesajı kopyala',
    '2) TabuTR → Kelime Setleri → "📥 Set Al" butonuna dokun',
    '3) "📋 Panodan Yapıştır" butonuna bas!',
  ];
  if (url) {
    lines.push('', `🔗 Hızlı Bağlantı: ${url}`);
  }
  lines.push('', code);
  return lines.join('\n');
}

/** Android WebView ve tüm tarayıcılarda çalışan güvenilir pano kopyalama yardımcısı. */
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fallback'e düş */ }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

/** Capacitor Android Share eklentisi veya tarayıcı Web Share API üzerinden paylaşır. */
export async function shareSetNative({ title, text, url = null }) {
  try {
    const capShare = window.Capacitor?.Plugins?.Share;
    if (capShare && typeof capShare.share === 'function') {
      await capShare.share({
        title,
        text,
        ...(url ? { url } : {}),
        dialogTitle: title,
      });
      return true;
    }
  } catch (err) {
    if (err?.name === 'AbortError' || /cancel/i.test(err?.message || '')) return true;
  }

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title,
        text,
        ...(url ? { url } : {}),
      });
      return true;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return true;
  }

  return false;
}
