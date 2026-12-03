/**
 * TabuTR – Sunucusuz özel set paylaşım kodlayıcısı / çözücüsü.
 * Desteklenen biçimler:
 *  - T2:<base64url(gzip(json))>
 *  - T1:<base64url(utf8(json))>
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
    throw new Error('Bu tarayıcı sıkıştırılmış paylaşım kodunu çözemiyor.');
  }
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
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

/** Paylaşım bağlantısı veya kodundan kelime setini çözer ve doğrular. */
export async function decodeSetFromCode(rawInput) {
  let text = String(rawInput ?? '').trim();
  const hashIdx = text.indexOf('#import=');
  if (hashIdx !== -1) {
    text = text.slice(hashIdx + '#import='.length);
  }
  text = text.replace(/\s+/g, '');

  let jsonStr = '';
  try {
    if (text.startsWith('T2:')) {
      const bytes = await gunzipBytes(fromBase64Url(text.slice(3)));
      jsonStr = new TextDecoder().decode(bytes);
    } else if (text.startsWith('T1:')) {
      const bytes = fromBase64Url(text.slice(3));
      jsonStr = new TextDecoder().decode(bytes);
    } else {
      throw new Error('Geçersiz paylaşım kodu (T1: veya T2: ile başlamalı).');
    }
  } catch (err) {
    throw new Error(err?.message || 'Paylaşım kodu okunamadı.');
  }

  let data;
  try {
    data = JSON.parse(jsonStr);
  } catch {
    throw new Error('Paylaşım kodu bozuk veya eksik.');
  }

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

/** Web ortamında paylaşım URL'si üretir; yerel/Capacitor ortamında null döner. */
export function buildShareUrl(code) {
  if (typeof window === 'undefined') return null;
  if (!/^https?:$/.test(window.location.protocol)) return null;
  return `${window.location.origin}${window.location.pathname}#import=${code}`;
}
