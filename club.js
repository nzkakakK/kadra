/* Herb i barwy klubu z Wikipedii. Telefon pyta tylko o nazwę klubu; herb zostaje potem w pamięci telefonu. */
import { fold } from './core.js';

export class ClubError extends Error {}
const API = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&action=query';
async function get(url, as) {
  for (let i = 0; ; i++) {
    let r = null; try { r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) }); } catch { /* zerwane albo odmowa bez nagłówków */ }
    if (r?.ok) return r[as]();
    if (!navigator.onLine) throw new ClubError('Nie ma internetu.');
    if (i > 2 || r && r.status !== 429 && r.status < 500) throw new ClubError(r?.status === 429 ? 'Wikipedia prosi o chwilę przerwy. Spróbuj za minutę.' : 'Wikipedia nie odpowiada. Spróbuj za chwilę.');
    // Przy tłoku Wikipedia sama mówi, ile odczekać
    await new Promise(ok => setTimeout(ok, Math.min(30, +r?.headers.get('retry-after') || 3) * 1000 + 500));
  }
}
/** Polskie nazwy miast na te, których używa angielska Wikipedia. */
const CITY = { monachium: 'munich', mediolan: 'milan', turyn: 'turin', madryt: 'madrid', rzym: 'roma', neapol: 'napoli', lizbona: 'lisbon', sewilla: 'sevilla', walencja: 'valencia', marsylia: 'marseille', paryz: 'paris', praga: 'prague', wieden: 'wien', kopenhaga: 'copenhagen', stambul: 'istanbul', kolonia: 'koln', lipsk: 'leipzig', brema: 'bremen', moguncja: 'mainz', norymberga: 'nurnberg', hanower: 'hannover', genua: 'genoa', bolonia: 'bologna', kijow: 'kyiv', donieck: 'donetsk', zagrzeb: 'zagreb', belgrad: 'belgrade', saloniki: 'thessaloniki', brugia: 'brugge', gandawa: 'gent', nicea: 'nice', werona: 'verona', bazylea: 'basel', zurych: 'zurich', berno: 'bern', warszawa: 'warsaw', ateny: 'athens', bukareszt: 'bucharest', budapeszt: 'budapest', gdansk: 'gdansk' };
const cities = s => s.replace(/\p{L}+/gu, w => CITY[fold(w)] || w);
const bare = s => fold(cities(s)).replace(/\b(f\.?\s?c\.?|c\.?\s?f\.?|a\.?\s?f\.?\s?c\.?|s\.?\s?c\.?|s\.?\s?s\.?|a\.?\s?c\.?|k\.?\s?s\.?|m?ks|fk|sk|sv|vfb|vfl|tsg|as|ssc|afc|club|klub|football)(?=\s|$)/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
/** Czy to ten sam klub mimo „FC” i podobnych dopisków. */
export function sameClub(a, b) { const x = bare(a), y = bare(b); return !!x && !!y && (x === y || ` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `)); }

export async function searchClubs(name) {
  const d = await get(`${API}&generator=search&gsrlimit=15&gsrsearch=${encodeURIComponent(cities(name) + ' football club')}&prop=pageimages|description&piprop=thumbnail&pithumbsize=250&pilicense=any&pilimit=15`, 'json');
  const ok = p => /\b(football|soccer|sports?|multi-?sport)\b.*\bclub\b|\bclub\b.*\b(football|soccer)\b/i.test(p.description || '') && !/season|museum|stadium|player|supporters|academy|rivalry|list of|history of|records|in (international|european) football/i.test(`${p.title} ${p.description}`);
  const minor = p => /wom[ae]n|femen|w\.f\.c|\b[BC]$|\bII\b|reserve|under-|youth|former|defunct|futsal|basketball/i.test(`${p.title} ${p.description}`);
  return (d.query?.pages || []).filter(ok).sort((a, b) => minor(a) - minor(b) || a.index - b.index).slice(0, 8)
    .map(p => ({ title: p.title, about: p.description, minor: minor(p), img: p.thumbnail?.source?.replace(/\?.*$/, '').replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/') || null }));
}

/* ---------- Kolory ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export function light(h) { const [r, g, b] = rgb(h).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
/** Czytelny napis na danym tle: biały albo prawie czarny. */
export const ink = h => light(h) > 0.24 ? '#171612' : '#ffffff';
const sat = h => { const c = rgb(h); return Math.max(...c) - Math.min(...c); };
export const far = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** Główne kolory herbu, od najważniejszego. Żywe liczą się bardziej niż biel, czerń i szarość. */
export function palette(data) {
  const box = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const k = (data[i] >> 5) << 6 | (data[i + 1] >> 5) << 3 | data[i + 2] >> 5, b = box.get(k) || [0, 0, 0, 0];
    b[0] += data[i]; b[1] += data[i + 1]; b[2] += data[i + 2]; b[3]++; box.set(k, b);
  }
  const all = [...box.values()], n = all.reduce((a, b) => a + b[3], 0), out = [];
  for (const { c } of all.filter(b => b[3] > n * 0.015).map(b => { const c = hex(b.slice(0, 3).map(v => v / b[3])); return { c, w: b[3] / n * (0.15 + sat(c) / 160) }; }).sort((a, b) => b.w - a.w)) if (out.every(o => far(o, c) > 80)) out.push(c);
  return out.slice(0, 5);
}
/** Kolory podstawowego stroju z tabelki artykułu. */
export function kit(text) {
  const v = k => { const m = text.match(new RegExp(`\\|\\s*${k}\\s*=\\s*#?([0-9a-fA-F]{6})\\b`)); return m ? '#' + m[1].toLowerCase() : null; };
  return { body: v('body1'), sleeves: v('leftarm1'), shorts: v('shorts1') };
}
/** Jaskrawe barwy z herbu lekko przygaszone, żeby nie raziły na całym pasku. Żółte zostają. */
const calm = c => c && Math.max(...rgb(c)) > 215 && light(c) < 0.35 ? hex(rgb(c).map(v => v * 0.84)) : c;
/** Motyw: color to pasek i przyciski, second dodatki, shirt koszulki na boisku. */
export function theme(pal, k = {}) {
  const vivid = c => c && sat(c) > 60, body = k.body, pool = [...(vivid(body) ? [body] : []), ...pal.filter(vivid), ...[k.sleeves, k.shorts].filter(vivid), ...pal];
  let color = pool[0] || (body && light(body) < 0.6 ? body : null) || '#33363b';
  if (light(color) > 0.8) color = pool.find(c => light(c) < 0.6) || '#33363b';
  const second = [k.sleeves, body, ...pal, k.shorts, '#f4efe2'].find(c => c && far(c, color) > 130) || '#f4efe2';
  const list = []; for (const c of [color, second, body, ...pal].filter(Boolean).map(calm)) if (list.every(o => far(o, c) > 55)) list.push(c);
  return { color: calm(color), second: calm(second), shirt: calm(body || color), pal: list.slice(0, 5) };
}

/** Herb zmniejszony do zapisu w telefonie i jego kolory. */
export async function crestFrom(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new ClubError('Nie udało się otworzyć tego obrazka.')); img.src = url; });
    const w = img.naturalWidth || 250, h = img.naturalHeight || 250, k = Math.min(1, 160 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    const webp = c.toDataURL('image/webp', 0.9), pal = palette(x.getImageData(0, 0, c.width, c.height).data);
    return { crest: webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png'), pal };
  } finally { URL.revokeObjectURL(url); }
}
/** Komplet dla wybranego klubu: herb i dopasowany motyw. */
export async function dress(club) {
  const [img, art] = await Promise.all([
    club.img ? get(club.img, 'blob').then(crestFrom) : { crest: null, pal: [] },
    get(`${API}&prop=revisions&rvprop=content&rvslots=main&rvsection=0&titles=${encodeURIComponent(club.title)}`, 'json').then(d => d.query.pages[0].revisions[0].slots.main.content).catch(() => '')
  ]);
  return { crest: img.crest, ...theme(img.pal, kit(art)) };
}
/** Pewne dopasowanie po samej nazwie albo null. */
export async function autoClub(name) { const l = await searchClubs(name); const c = l.find(x => !x.minor && x.img && sameClub(x.title, name)); return c ? dress(c) : null; }
