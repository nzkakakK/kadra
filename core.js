/* Logika bez interfejsu: pozycje, ustawienia, przydział zawodników, łączenie odczytów, rozbiór tabeli z OCR. */

/** Kolejność od bramki do ataku; line: rząd na boisku, side: L, C albo R. */
export const POS = {
  GK: { pl: 'BR', en: 'GK', name: 'Bramkarz', line: 0, side: 'C', c: 'gk' },
  DL: { pl: 'O (L)', en: 'D (L)', name: 'Lewy obrońca', line: 1, side: 'L', c: 'd' },
  DC: { pl: 'O (Ś)', en: 'D (C)', name: 'Środkowy obrońca', line: 1, side: 'C', c: 'd' },
  DR: { pl: 'O (P)', en: 'D (R)', name: 'Prawy obrońca', line: 1, side: 'R', c: 'd' },
  WBL: { pl: 'WO (L)', en: 'WB (L)', name: 'Lewy wahadłowy', line: 2, side: 'L', c: 'd' },
  DM: { pl: 'DP', en: 'DM', name: 'Defensywny pomocnik', line: 2, side: 'C', c: 'dm' },
  WBR: { pl: 'WO (P)', en: 'WB (R)', name: 'Prawy wahadłowy', line: 2, side: 'R', c: 'd' },
  ML: { pl: 'P (L)', en: 'M (L)', name: 'Lewy pomocnik', line: 3, side: 'L', c: 'm' },
  MC: { pl: 'P (Ś)', en: 'M (C)', name: 'Środkowy pomocnik', line: 3, side: 'C', c: 'm' },
  MR: { pl: 'P (P)', en: 'M (R)', name: 'Prawy pomocnik', line: 3, side: 'R', c: 'm' },
  AML: { pl: 'OP (L)', en: 'AM (L)', name: 'Lewy skrzydłowy', line: 4, side: 'L', c: 'am' },
  AMC: { pl: 'OP (Ś)', en: 'AM (C)', name: 'Ofensywny pomocnik', line: 4, side: 'C', c: 'am' },
  AMR: { pl: 'OP (P)', en: 'AM (R)', name: 'Prawy skrzydłowy', line: 4, side: 'R', c: 'am' },
  ST: { pl: 'N (Ś)', en: 'ST (C)', name: 'Napastnik', line: 5, side: 'C', c: 'st' }
};
export const KEYS = Object.keys(POS);

const f = s => { const o = { GK: 1 }; for (const p of s.split(' ')) { const [k, n] = p.split('*'); o[k] = +(n || 1); } return o; };
export const FORMATIONS = {
  '4-3-3 z DP': f('DL DC*2 DR DM MC*2 AML AMR ST'),
  '4-2-3-1': f('DL DC*2 DR MC*2 AML AMC AMR ST'),
  '4-2-3-1 z DP': f('DL DC*2 DR DM*2 AML AMC AMR ST'),
  '4-4-2': f('DL DC*2 DR ML MC*2 MR ST*2'),
  '4-3-3': f('DL DC*2 DR MC*3 AML AMR ST'),
  '4-1-4-1': f('DL DC*2 DR DM ML MC*2 MR ST'),
  '4-4-1-1': f('DL DC*2 DR ML MC*2 MR AMC ST'),
  '4-3-1-2': f('DL DC*2 DR MC*3 AMC ST*2'),
  '4-1-2-1-2': f('DL DC*2 DR DM MC*2 AMC ST*2'),
  '4-2-4': f('DL DC*2 DR MC*2 AML AMR ST*2'),
  '3-5-2': f('DC*3 WBL WBR DM MC*2 ST*2'),
  '3-4-3': f('DC*3 ML MC*2 MR AML AMR ST'),
  '3-4-2-1': f('DC*3 WBL WBR MC*2 AMC*2 ST'),
  '5-3-2': f('DL DC*3 DR MC*3 ST*2'),
  '5-2-3': f('DL DC*3 DR MC*2 AML AMR ST')
};
export const MAXN = k => POS[k].side === 'C' && k !== 'GK' ? 3 : 1;
/** Pozycje użyte w ustawieniu, od ataku do bramki. */
export const used = shape => KEYS.filter(k => shape[k]).reverse();

export const fold = s => String(s ?? '').toLowerCase().replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ß/g, 'ss').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ---------- Pozycje zapisane tak jak w grze: „O (PŚ), DP”, „M/AM (RL)”, „GK” ---------- */
const LINES = { GK: 'GK', BR: 'GK', D: 'D', O: 'D', WB: 'WB', WO: 'WB', CO: 'WB', DM: 'DM', DP: 'DM', M: 'M', P: 'M', AM: 'AM', OP: 'AM', ST: 'ST', S: 'ST', N: 'ST', NA: 'ST' };
const WORDS = {
  GK: 'bramkarz goalkeeper keeper torwart', DC: 'so cb dc srodkowy obronca|stoper|central defender|centre back|center back|defender (centre)', DL: 'lo lb lewy obronca|left back|defender (left)', DR: 'po rb prawy obronca|right back|defender (right)',
  WBL: 'lwb lwo lcbs lewy wahadlowy|lewy cofniety skrzydlowy|left wing back|wing back (left)', WBR: 'rwb pwo pcbs prawy wahadlowy|prawy cofniety skrzydlowy|right wing back|wing back (right)', DM: 'dsp cdm dmc spd defensywny pomocnik|defensive midfielder',
  MC: 'sp cm mc srodkowy pomocnik|central midfielder|midfielder (centre)', ML: 'lp lm lewy pomocnik|left midfielder|midfielder (left)', MR: 'pp rm prawy pomocnik|right midfielder|midfielder (right)',
  AMC: 'spo osp cam amc ofensywny pomocnik|attacking midfielder|attacking midfielder (centre)', AML: 'ls lw lsk aml lewy skrzydlowy|lewy napastnik|left winger|attacking midfielder (left)', AMR: 'ps rw psk amr prawy skrzydlowy|prawy napastnik|right winger|attacking midfielder (right)',
  ST: 'sn cf fw st n napastnik|srodkowy napastnik|striker|forward|centre forward|center forward'
};
const NAMES = {};
for (const [k, v] of Object.entries(WORDS)) for (const [i, part] of v.split('|').entries()) {
  // Przed pierwszą kreską stoją skróty, a po nich pierwsza pełna nazwa
  if (i) { NAMES[part] = k; continue; }
  const w = part.split(' '), full = w.findIndex(x => x.length > 4); (full < 0 ? w : w.slice(0, full)).forEach(x => { NAMES[x] = k; }); if (full >= 0) { NAMES[w.slice(full).join(' ')] = k; if (k === 'GK') w.forEach(x => { NAMES[x] = k; }); }
}
/** Rozumie „O (PŚ), DP”, „O PŚ”, „D/WB (L)”, „AM RL”, „ŚO”, „CB/RB” i pełne nazwy. */
export function parsePos(s) {
  const out = new Set();
  const t = String(s ?? '').replace(/[\[{]/g, '(').replace(/[\]}]/g, ')').replace(/\+\s*\d+/g, ' ').replace(/\)(?=\s*\p{L})/gu, '),');
  const line = new RegExp('^(' + Object.keys(LINES).sort((a, b) => b.length - a.length).join('|') + ')$');
  const one = x => {
    const f = fold(x).replace(/\./g, '').replace(/\s+/g, ' ').trim(); if (!f) return true;
    // „PŚ” i „ŚO” bez ogonków byłyby niejednoznaczne, dlatego nazwy sprawdzamy przed zapisem z gry
    if (NAMES[f] && !/^(N|ST)\s*\(/.test(x)) { out.add(NAMES[f]); return true; }
    const m = x.toUpperCase().trim().match(/^([A-Z]{1,2}(?:\s*\/\s*[A-Z]{1,2})*)(?:\s*\(\s*([RLCPŚS\s\/,]+)\s*\)|\s+([RLCPŚS]{1,3}))?$/); if (!m) return false;
    const names = m[1].split('/').map(n => n.trim()); if (!names.every(n => line.test(n))) return false;
    const sides = (m[2] || m[3] || '').replace(/[ŚS]/g, 'C').replace(/P/g, 'R').replace(/[^RLC]/g, '');
    for (const n of names) { const l = LINES[n]; if (/^(GK|DM|ST)$/.test(l)) out.add(l); else for (const y of sides || (l === 'WB' ? 'LR' : 'C')) if (POS[l + y]) out.add(l + y); }
    return true;
  };
  // Przecinek w nawiasie nie dzieli pozycji
  for (const c of t.split(/[,;|\n](?![^(]*\))/)) if (!one(c)) c.split('/').forEach(one);
  return KEYS.filter(k => out.has(k));
}
export const isEnglish = s => /\b(GK|ST|AM|WB|DM)\b|\bD\s*\(|\bM\s*\(/.test(s);
/** Zapis zwarty jak w grze: „O (PŚ), DP”. */
export function posText(list, lang = 'pl') {
  const groups = {};
  for (const k of KEYS) if (list?.includes(k)) { const l = /^(GK|DM|ST)$/.test(k) ? k : k.slice(0, -1); (groups[l] ||= []).push(k); }
  return Object.entries(groups).map(([l, ks]) => {
    const lab = POS[ks[0]][lang].split(' ')[0];
    if (/^(GK|DM)$/.test(l)) return lab;
    const s = ['R', 'L', 'C'].filter(x => ks.some(k => POS[k].side === x)).map(x => lang === 'pl' ? { R: 'P', L: 'L', C: 'Ś' }[x] : x).join('');
    return `${lab} (${s})`;
  }).join(', ');
}

/* ---------- Liczby ---------- */
export const num = v => { if (v == null || v === '') return null; const m = String(v).replace(/\s/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
/** Występy „22 (5)”: 22 od początku i 5 z ławki. */
export function apps(v) { const m = String(v ?? '').match(/(\d+)\s*(?:\((\d+)\))?/); return m ? [+m[1], m[2] ? +m[2] : 0] : [null, 0]; }
export const total = p => p.apps == null ? null : p.apps + (p.subs || 0);

/** Ocena przydatności do pierwszego ułożenia hierarchii. */
export const strength = p => (p.ability ?? 2.5) + ((p.rating || 6.6) - 6.8) * 1.2 + Math.min(total(p) || 0, 30) / 30 * 0.8;

/* ---------- Hierarchia ---------- */
/** Pozycje zawodnika, które są w tym ustawieniu. Tylko te, na których naprawdę umie grać. */
export const options = (p, shape) => (p.pos || []).filter(k => shape[k]);

/** Najlepsza jedenastka: cały skład naraz, żeby nikt nie zajął miejsca komuś, kto umie grać tylko tam. Zwraca Map id → pozycja. */
export function eleven(players, shape) {
  const slots = used(shape).flatMap(k => Array(shape[k]).fill(k)), n = slots.length, m = Math.max(players.length, 0) + n, BIG = 1000, res = new Map();
  if (!n) return res;
  // Koszt: im lepszy zawodnik, tym mniejszy; miejsce bez pasującego zostaje puste
  const cost = (i, j) => { const p = players[j]; if (!p) return BIG; if (!p.pos.includes(slots[i])) return BIG * 10; return 50 - strength(p) * 4 - (p.picked === slots[i] ? 30 : 0) + p.pos.length * 0.1; };
  const u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), at = Array(m + 1).fill(0), way = Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    at[0] = i; let j0 = 0; const min = Array(m + 1).fill(Infinity), done = Array(m + 1).fill(false);
    do {
      done[j0] = true; const i0 = at[j0]; let d = Infinity, j1 = 0;
      for (let j = 1; j <= m; j++) if (!done[j]) { const c = cost(i0 - 1, j - 1) - u[i0] - v[j]; if (c < min[j]) { min[j] = c; way[j] = j0; } if (min[j] < d) { d = min[j]; j1 = j; } }
      for (let j = 0; j <= m; j++) if (done[j]) { u[at[j]] += d; v[j] -= d; } else min[j] -= d;
      j0 = j1;
    } while (at[j0]);
    do { const j1 = way[j0]; at[j0] = at[j1]; j0 = j1; } while (j0);
  }
  for (let j = 1; j <= players.length; j++) if (at[j] && players[j - 1].pos.includes(slots[at[j] - 1])) res.set(players[j - 1].id, slots[at[j] - 1]);
  return res;
}
const allowed = (s, p, k) => p.pos.includes(k) && !(s.off?.[k] || []).includes(p.id);
/** Kolejność na pozycji: pierwszy skład, zmiennicy, na końcu ci, którzy grają w pierwszym składzie gdzie indziej. */
function order(s, k, xi) {
  const rank = p => xi.get(p.id) === k ? 0 : xi.has(p.id) ? 2 : 1;
  return s.players.filter(p => !p.target && allowed(s, p, k)).sort((a, b) => rank(a) - rank(b) || strength(b) - strength(a)).map(p => p.id);
}
/** Układa wszystko od nowa. Planowane transfery zostają na swoich miejscach w kolejce. */
export function arrange(s) {
  const goal = new Set(s.players.filter(p => p.target).map(p => p.id)), xi = eleven(s.players.filter(p => !p.target), s.shape);
  for (const k of KEYS) {
    const was = s.depth[k] || [], now = s.shape[k] ? order(s, k, xi) : [];
    was.forEach((id, i) => { if (goal.has(id)) now.splice(Math.min(i, now.length), 0, id); });
    s.depth[k] = now;
  }
}
/** Dopisuje brakujących na wszystkie ich pozycje. Ręcznej kolejności nie rusza. */
export function assign(s) {
  if (!s.touched) return arrange(s);
  const xi = new Map(); for (const k of used(s.shape)) for (const id of (s.depth[k] || []).slice(0, s.shape[k])) xi.set(id, k);
  const empty = used(s.shape).filter(k => !(s.depth[k] || []).length);
  if (empty.length) { const free = s.players.filter(p => !p.target && !xi.has(p.id)); for (const [id, k] of eleven(free, Object.fromEntries(empty.map(k => [k, s.shape[k]])))) xi.set(id, k); }
  for (const k of used(s.shape)) { const l = s.depth[k] ||= [], has = new Set(l); l.push(...order(s, k, xi).filter(id => !has.has(id))); }
}
/** Po zmianie pozycji zawodnika zdejmuje go stamtąd, gdzie już nie pasuje. */
export function settle(s, p) { for (const k of KEYS) if (s.depth[k] && !p.pos.includes(k)) s.depth[k] = s.depth[k].filter(id => id !== p.id); }

/* ---------- Łączenie z tym, co już jest ---------- */
const parts = n => fold(n).replace(/[^a-z\s.'-]/g, '').replace(/\./g, '. ').split(/\s+/).filter(Boolean);
export function sameName(a, b) {
  const x = parts(a), y = parts(b);
  if (!x.length || !y.length) return false;
  if (x.join(' ') === y.join(' ')) return true;
  if (x.at(-1) !== y.at(-1)) return false;
  if (x.length === 1 || y.length === 1) return true;
  const i = x[0].replace('.', ''), j = y[0].replace('.', '');
  return (x[0].endsWith('.') || y[0].endsWith('.')) && (i.startsWith(j) || j.startsWith(i));
}
export function findPlayer(list, name) {
  const exact = list.filter(p => fold(p.name) === fold(name)); if (exact.length) return exact[0];
  const m = list.filter(p => sameName(p.name, name)); return m.length === 1 ? m[0] : null;
}
export const FIELDS = ['num', 'age', 'apps', 'subs', 'goals', 'assists', 'rating', 'minutes', 'ability', 'potential', 'contract', 'value', 'wage', 'role', 'picked'];
/** Dopisuje do zawodnika to, co udało się odczytać; pustych pól nie nadpisuje. */
export function absorb(p, r) {
  if (r.name && r.name.length > (p.name || '').length && sameName(r.name, p.name || r.name)) p.name = r.name;
  for (const k of FIELDS) if (r[k] != null && r[k] !== '') p[k] = r[k];
  if (r.pos?.length) p.pos = r.pos;
  for (const e of r.extra || []) { p.extra ||= []; const o = p.extra.find(x => fold(x.n) === fold(e.n)); if (o) o.v = e.v; else p.extra.push(e); }
  return p;
}
/** Kilka zdjęć tej samej kadry: jeden wpis na zawodnika. */
export function dedupe(list) {
  const out = [];
  for (const r of list) { const same = r.name && findPlayer(out, r.name); if (same) absorb(same, r); else out.push({ ...r }); }
  return out;
}

/* ---------- Tabela z OCR ----------
   Słowa z ramkami → wiersze → kolumny według nagłówków. */
const HEAD = [
  ['apps', /^(ap{1,2}s?|ap+\W*|wyst\w*|wys|mecze|spotk\w*|m)$/], ['goals', /^(g[li1]s|gl|goals?|gole|bramki|br|bra?m|g)$/], ['assists', /^(ast|assists?|asysty|asy|as)$/],
  ['rating', /^(rat|rating|avrat|ocena|sr\W?oc\w*|oc|srocena)$/], ['age', /^(age|wiek)$/], ['minutes', /^(mins?|minutes|minuty)$/]
];
const POSRE = /(?:^|[\s|])((?:GK|BR)(?=$|[\s,|])|(?:D|O|WB|WO|CO|DM|DP|M|P|AM|OP|ST|N)(?:\s*[\/,]\s*(?:D|O|WB|WO|CO|DM|DP|M|P|AM|OP|ST|N))*\s*[({\[]\s*[RLCPŚS]{1,3}\s*[)}\]]|(?:DM|DP)(?=$|[\s,|]))/;
const NOISE = /^(wnt|agn|spt|inj|unh|bid|set|ftt|int|yth|lst|loa|loan|trn|sus|kon|zai|nie|wyp|of|pr|star|player|squad|regular|starter|important)$/i;

export function rows(words) {
  const list = words.filter(w => w.t.trim() && w.c > 20).sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1)), out = [];
  for (const w of list) {
    const mid = (w.y0 + w.y1) / 2, h = w.y1 - w.y0, r = out.findLast(r => Math.abs(r.mid - mid) < Math.max(6, Math.min(r.h, h) * 0.55));
    if (r) { r.w.push(w); r.mid += (mid - r.mid) / r.w.length; r.h = Math.max(r.h, h); } else out.push({ w: [w], mid, h });
  }
  for (const r of out) r.w.sort((a, b) => a.x0 - b.x0);
  return out;
}
function cleanName(ws) {
  // Ostatnia zwarta grupa wyrazów z wielką literą; odrzuca plakietki i ikonki
  const g = [[]];
  for (const w of ws) {
    const t = w.t.replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, ''), prev = g.at(-1).at(-1), h = w.y1 - w.y0;
    if (prev && w.x0 - prev.x1 > h * 1.6) g.push([]);
    if (!t || NOISE.test(t) || (t.length === 1 && !/^\p{Lu}\.?$/u.test(w.t))) continue;
    if (!/^(\p{Lu}|(van|von|de|den|der|da|dos|di|el|al|le|la|ter|bin)$)/u.test(t)) continue;
    g.at(-1).push({ ...w, t });
  }
  const best = g.filter(x => x.some(w => w.t.replace(/\./g, '').length > 2)).at(-1);
  if (!best) { // nazwisko zaczęte od źle odczytanej litery, np. „ddegaard”
    const t = ws.map(w => w.t.replace(/[^\p{L}'-]/gu, '')).filter(t => t.length > 4 && !NOISE.test(t)).at(-1);
    return t ? t[0].toUpperCase() + t.slice(1) : '';
  }
  while (best.length > 1 && best[0].t.length === 1) best.shift();
  return best.map(w => w.t).join(' ').replace(/\s+/g, ' ').slice(0, 40);
}
export function table(words) {
  const rs = rows(words); let head = null; const found = [];
  for (const r of rs) {
    const cols = [];
    r.w.forEach((w, i) => {
      const t = fold(w.t).replace(/[^a-z.]/g, '').replace(/\.+$/, '');
      const hit = HEAD.find(([, re]) => re.test(t)); if (!hit) return;
      cols.push({ k: hit[0], x: (w.x0 + w.x1) / 2 });
    });
    if (new Set(cols.map(c => c.k)).size >= 2 && !r.w.some(w => /\d\d/.test(w.t))) {
      const xs = r.w.filter(w => /\p{L}{2}|^[GA]$/u.test(w.t)).map(w => (w.x0 + w.x1) / 2);
      head = cols.map(c => { const half = 0.55 * Math.min(...xs.map(x => Math.abs(x - c.x)).filter(d => d > r.h * 2.2), 130); return { ...c, a: c.x - half, b: c.x + half }; }); found.length = 0; found.head = head; found.top = r.mid + r.h; continue;
    }
    // Pozycja: bierzemy ostatni zapis w wierszu przed statystykami, bo z lewej bywa etykieta „ustawiony na”
    let text = ''; const at = r.w.map(w => { const s = text.length ? text.length + 1 : 0; text += (text ? ' ' : '') + w.t.replace(/^s[tT](?=\W|$)/, 'ST'); return s; });
    const hits = []; for (let i = 0; i < text.length;) { const m = text.slice(i).match(POSRE); if (!m) break; const s = i + m.index + m[0].indexOf(m[1]); hits.push([s, s + m[1].length, m[1]]); i = s + m[1].length; }
    const idx = c => { let i = at.length - 1; while (i > 0 && at[i] > c) i--; return i; };
    const p = { pos: [], extra: [] }; let name = '', from = 0;
    // Zapisy obok siebie to jedna lista pozycji; oddalone to osobne kolumny
    const cells = []; for (const h of hits) { const a = r.w[idx(h[0])], last = cells.at(-1); if (last && a.x0 - r.w[idx(last.end - 1)].x1 < (a.y1 - a.y0) * 1.6) { last.end = h[1]; last.t += ', ' + h[2]; } else cells.push({ s: h[0], end: h[1], t: h[2] }); }
    for (const c of [...cells].reverse()) {
      const i = idx(c.s), left = cells.filter(x => x.end <= c.s).at(-1);
      name = cleanName(r.w.slice(left ? idx(left.end - 1) + 1 : 0, i));
      if (!name && !(head && left)) continue;
      p.pos = parsePos(c.t); p.raw = c.t; if (left) p.picked = parsePos(left.t)[0]; from = idx(c.end - 1) + 1; break;
    }
    const right = r.w.slice(from);
    if (!name && head) { const first = r.w.findIndex(w => /^\d/.test(w.t) && cleanName(r.w.slice(0, r.w.indexOf(w)))); if (first > 0) { name = cleanName(r.w.slice(0, first)); from = first; } }
    if (!name && !p.pos.length) continue;
    const nums = right.map(w => ({ t: w.t.replace(/[Oo](?=\d|$)/g, '0').replace(/,/g, '.'), x: (w.x0 + w.x1) / 2, w })).filter(n => /^\(?\d+(\.\d+)?\)?$/.test(n.t));
    for (const n of nums) {
      if (/^\d\.\d\d$/.test(n.t) && +n.t >= 5 && +n.t <= 10) { p.rating = +n.t; continue; }
      const near = head?.reduce((a, c) => Math.abs(c.x - n.x) < Math.abs(a.x - n.x) ? c : a), h = n.w.y1 - n.w.y0;
      if (!near || Math.abs(near.x - n.x) > h * 2.6) continue;
      const v = +n.t.replace(/[()]/g, ''), k = near.k;
      if (/^\(/.test(n.t) && k === 'apps') { p.subs = v; continue; }
      if (k === 'rating') { if (v >= 500 && v <= 1000) p.rating = v / 100; continue; }
      if (k === 'age' && (v < 14 || v > 46)) continue;
      if (k === 'apps' && v > 80 || p[k] != null) continue;
      p[k] = v;
    }
    if (p.rating == null) for (const n of nums) if (/^[5-9]\d\d$/.test(n.t) && head?.some(c => c.k === 'rating' && Math.abs(c.x - n.x) < 60)) p.rating = +n.t / 100;
    const until = right.map(w => w.t.match(/\d{1,2}[\/.]\d{1,2}[\/.]20\d\d/)?.[0]).find(Boolean); if (until) p.contract = until;
    const stats = ['apps', 'goals', 'assists', 'rating', 'age'].filter(k => p[k] != null).length;
    if (!p.pos.length && stats < 2 || !name && !stats) continue;
    found.push({ name: name.replace(/\.(?=\p{Lu})/u, '. ').replace(/(\p{Ll})(?=\p{Lu})/gu, (m, a, i, t) => /(^|\s)(Mc|Mac|De|Di|Le|La)$/.test(t.slice(0, i + 1)) ? a : a + ' '), ...p, y: r.mid, h: r.h });
  }
  return found;
}

/** Liczby z powiększonego paska jednej kolumny, dopasowane do wierszy po wysokości. */
export function column(list, k, words) {
  for (const r of rows(words)) {
    const p = list.reduce((a, b) => Math.abs(b.y - r.mid) < Math.abs(a.y - r.mid) ? b : a); if (Math.abs(p.y - r.mid) > p.h * 0.8) continue;
    const t = r.w.map(w => w.t).join(' ').replace(/,/g, '.');
    if (k === 'rating') { const m = t.match(/([5-9])\s?\.\s?(\d\d)/) || t.match(/([5-9])(\d\d)(?!\d)/); if (m && p.rating == null) p.rating = +`${m[1]}.${m[2]}`; continue; }
    const m = t.match(/(\d{1,4})\s*(?:\((\d{1,2})\))?/); if (!m) continue;
    const v = +m[1], max = { age: 46, apps: 80, goals: 99, assists: 99, minutes: 7000 }[k];
    if (v > max || k === 'age' && v < 14) continue;
    if (p[k] != null && String(p[k]).length >= m[1].length) continue; // pierwszy odczyt też widział tę liczbę
    p[k] = v; if (k === 'apps' && m[2]) p.subs = +m[2];
  }
}
