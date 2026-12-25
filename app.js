import { POS, KEYS, FORMATIONS, MAXN, used, fold, parsePos, posText, num, apps, total, strength, options, assign, arrange, settle, findPlayer, absorb } from './core.js';
import { searchClubs, dress, autoClub, crestFrom, theme, sameClub, ink, light, ClubError } from './club.js';
import { scan, checkKey, ReadError } from './read.js';

/** Numer zgodny z CACHE w sw.js. */
const VERSION = 4;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const view = $('#view'), top = $('#top'), tabs = $('#tabs'), sheet = $('#sheet'), toastEl = $('#toast');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const icon = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;
const I = {
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', pitch: 'M5 3h14v18H5zM5 12h14M9 3v3h6V3M9 21v-3h6v3M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  swap: 'M4 8h14l-4-4M20 16H6l4 4', camera: 'M3.500 7.500h4L9 5h6l1.500 2.500h4V19h-17zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15 9h.01', pen: 'M4 20l1-4L16 5l3 3L8 19z',
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', close: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', check: 'M5 12.500l4.500 4.500L19 7.500'
};

/* ---------- Oznaczenia ---------- */
const MARKS = {
  sell: { t: 'Spr', name: 'Na sprzedaż', leaves: true }, loan: { t: 'Wyp', name: 'Na wypożyczenie', leaves: true }, renew: { t: 'Kon', name: 'Nowy kontrakt' },
  key: { t: 'Klu', name: 'Kluczowy' }, talent: { t: 'Tal', name: 'Talent' }
};
const KIND = { buy: 'Kupno', loan: 'Wypożyczenie', free: 'Wolny transfer' }, STAGE = { idea: 'Cel', watch: 'Obserwowany', bid: 'Oferta złożona', done: 'Dogadany' }, WHEN = { next: 'Najbliższe okno', winter: 'Zima', summer: 'Lato', later: 'Kolejny sezon' };
const COLORS = { '#b3121d': 'Czerwony', '#7a1330': 'Bordowy', '#c2560c': 'Pomarańczowy', '#a87f00': 'Złoty', '#0d6b3a': 'Zielony', '#0b6a78': 'Morski', '#1c5aa8': 'Niebieski', '#1b2f63': 'Granatowy', '#5b2a86': 'Fioletowy', '#33363b': 'Czarny' };

/* ---------- Dane (tylko w tym telefonie) ---------- */
const KEY = 'kadra.dane';
const blank = () => ({ id: uid(), team: { name: '', color: '#b3121d', second: '#f4efe2', shirt: '#b3121d', pal: [], crest: null, theme: 'paper', lang: 'pl', cur: '€' }, formation: '4-3-3 z DP', shape: { ...FORMATIONS['4-3-3 z DP'] }, players: [], depth: {}, off: {}, old: null, touched: false, layout: 2 });
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v ? localStorage.setItem(k, v) : localStorage.removeItem(k); return true; } catch { return null; } };
/** Wszystkie kluby; S to ten, który jest teraz na ekranie. */
let D = { v: 2, at: '', clubs: [blank()] }, S = D.clubs[0];
const point = () => { S = D.clubs.find(c => c.id === D.at) || D.clubs[0]; D.at = S.id; };
/** Przyjmuje zapis z kilkoma klubami i ten z wersji 1, z jednym. */
function saneAll(d) { const l = (Array.isArray(d.clubs) ? d.clubs : [d]).filter(c => Array.isArray(c?.players)).map(sane); return l.length ? { v: 2, at: String(d.at ?? ''), clubs: l } : null; }
try { D = saneAll(JSON.parse(store(KEY))) || D; } catch { /* pierwszy start */ }
point();
/** Dane z pliku albo pamięci sprowadzone do znanego kształtu. */
function sane(d) {
  const b = blank(), arr = v => Array.isArray(v) ? v : [], n = v => typeof v === 'number' && isFinite(v) ? v : null, t = (v, m = 60) => v == null ? null : String(v).slice(0, m);
  const hx = (v, o) => /^#[0-9a-f]{6}$/i.test(v) ? v : o, color = hx(d.team?.color, b.team.color);
  const team = { name: t(d.team?.name) || '', color, second: hx(d.team?.second, b.team.second), shirt: hx(d.team?.shirt, color), pal: arr(d.team?.pal).filter(c => hx(c)).slice(0, 6), crest: /^data:image\/(webp|png|jpeg);base64,[\w+/=]+$/.test(d.team?.crest) ? d.team.crest : null, tried: t(d.team?.tried), theme: d.team?.theme === 'dark' ? 'dark' : 'paper', lang: d.team?.lang === 'en' ? 'en' : 'pl', cur: t(d.team?.cur, 4) || '€' };
  const shape = Object.fromEntries(KEYS.map(k => [k, Math.min(MAXN(k), Math.max(0, n(d.shape?.[k]) || 0))]).filter(x => x[1]));
  const players = arr(d.players).filter(p => p && p.name && p.id).map(p => ({
    id: String(p.id).replace(/[^\w-]/g, ''), name: t(p.name), pos: KEYS.filter(k => arr(p.pos).includes(k)), picked: POS[p.picked] ? p.picked : null,
    ...Object.fromEntries(['num', 'age', 'apps', 'subs', 'goals', 'assists', 'rating', 'minutes', 'ability', 'potential', 'price'].map(k => [k, n(p[k])])),
    ...Object.fromEntries(['contract', 'value', 'wage', 'role', 'club'].map(k => [k, t(p[k])])), note: t(p.note, 1000), extra: arr(p.extra).filter(e => e?.n).slice(0, 20).map(e => ({ n: t(e.n, 24), v: t(e.v, 16) })),
    mark: MARKS[p.mark] ? p.mark : null, ...(p.target && { target: true, prio: !!p.prio, kind: KIND[p.kind] ? p.kind : 'buy', stage: STAGE[p.stage] ? p.stage : 'idea', when: WHEN[p.when] ? p.when : 'next' })
  }));
  const ids = new Set(players.map(p => p.id));
  const lists = v => Object.fromEntries(KEYS.map(k => [k, [...new Set(arr(v?.[k]))].filter(i => ids.has(i))]));
  return { touched: !!d.touched, layout: d.layout === 2 ? 2 : 1, off: lists(d.off), old: d.old ? lists(d.old) : null, id: String(d.id ?? '').replace(/[^\w-]/g, '') || uid(), team, formation: t(d.formation) || b.formation, shape: Object.keys(shape).length ? shape : b.shape, players, depth: lists(d.depth) };
}
function save() { if (!store(KEY, JSON.stringify(D))) toast('Telefon nie pozwolił zapisać danych. Zwolnij miejsce i spróbuj ponownie.'); navigator.storage?.persist?.(); }
/** Zmiana z możliwością cofnięcia. */
let undo = null;
function change(fn, msg) { const old = JSON.stringify(D); fn(); save(); render(); redraw(); if (msg) { undo = old; toast(typeof msg === 'function' ? msg() : msg, true); } }
const get = id => S.players.find(p => p.id === id);
const squad = () => S.players.filter(p => !p.target), targets = () => S.players.filter(p => p.target);
const shared = () => store('kadra.gemini') || '';

/* ---------- Drobne części ---------- */
let tab = 'plan', after = false, planView = 'pitch', sort = 'pos', desc = false, filter = 'all', q = '';
const lab = k => POS[k][S.team.lang];
const tag = (k, x = '') => `<span class="pos ${POS[k].c} ${x}">${lab(k)}</span>`;
const pt = p => posText(p.pos, S.team.lang) || 'Brak pozycji';
const last = n => { const w = n.trim().split(/\s+/); let i = w.length - 1; if (i > 1 && /^(jr\.?|j[uú]nior|filho|neto|ii|iii)$/i.test(w[i])) i--; while (i > 1 && /^(van|von|de|den|der|dos|da|di|ter|el|al)$/i.test(w[i - 1])) i--; return i > 0 ? w.slice(i).join(' ') : n; };
const stars = v => v ? `<span class="stars" style="--v:${v * 20}%" role="img" aria-label="${v} z 5 gwiazdek"></span>` : '';
const rate = v => v ? `<b class="rate ${v >= 7 ? 'hi' : v >= 6.7 ? 'mid' : 'lo'}">${v.toFixed(2)}</b>` : '';
const money = v => v == null ? '–' : `${v.toLocaleString('pl', { maximumFractionDigits: 2 })} mln ${S.team.cur}`;
const mark = p => p.target ? `<span class="mk target">${p.prio ? 'Prio' : 'Cel'}</span>` : p.mark ? `<span class="mk ${p.mark}">${MARKS[p.mark].t}</span>` : '';
const tone = p => p.target ? 'target' : p.mark || '';
const played = p => p.apps == null ? null : p.apps + (p.subs ? `<small> (${p.subs})</small>` : '');
const shirt = (p, cls = '') => `<svg class="shirt ${cls} ${p.target ? 'new' : ''}" viewBox="0 0 40 38" aria-hidden="true"><path d="M13 3L3 8l3 9 5-2v20h18V15l5 2 3-9-10-5c-1.500 3-3.500 4-7 4s-5.500-1-7-4z"/><text x="20" y="25">${p.target ? '+' : p.num ?? ''}</text></svg>`;
const plural = (n, a, b, c) => `${n} ${n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`;
const people = n => plural(n, 'zawodnik', 'zawodników', 'zawodników');

function toast(msg, canUndo) {
  toastEl.innerHTML = `<span>${esc(msg)}</span>${canUndo ? '<button data-act="undo">Cofnij</button>' : ''}`;
  toast.on = true; place(); clearTimeout(toast.t);
  toast.t = setTimeout(() => { toast.on = false; try { toastEl.hidePopover(); } catch { /* już schowany */ } }, canUndo ? 6000 : 4000);
}
/** Otwarte okno blokuje dotyk poza sobą, więc komunikat z przyciskiem musi leżeć w nim. */
function place() {
  if (!toast.on) return;
  (sheet.open ? sheet : document.body).append(toastEl);
  try { toastEl.hidePopover(); } catch { /* był schowany */ }
  toastEl.showPopover?.();
}

/* ---------- Hierarchia ---------- */
/** Kto liczy się na pozycji: „Teraz” bez planowanych, „Po zmianach” bez odchodzących. */
const counts = p => after ? !MARKS[p.mark]?.leaves : !p.target;
const depth = k => (S.depth[k] || []).map(get).filter(Boolean);
const active = k => depth(k).filter(counts);

/* ---------- Ekrany ---------- */
function render() {
  document.documentElement.dataset.theme = S.team.theme;
  paint();
  top.innerHTML = `<button class="team" data-act="clubs" aria-label="${esc(title(S))}, zmień klub">${crest(S)}<h1>${esc(title(S))}</h1>${icon(I.down)}</button><button class="ib" data-act="settings" aria-label="Ustawienia">${icon(I.gear)}</button>`;
  tabs.innerHTML = [['plan', 'Plan', I.pitch], ['squad', 'Kadra', I.list], ['scan', 'Skanuj', I.camera], ['moves', 'Transfery', I.swap]].map(([k, n, i]) => `<button data-act="${k === 'scan' ? 'scan' : 'tab'}" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}>${icon(i)}<span>${n}</span></button>`).join('');
  view.innerHTML = !S.players.length ? empty() : { plan, squad: squadView, moves }[tab]();
}
const title = c => c.team.name || 'Kadra';
const crest = c => `<span class="crest ${c.team.crest ? 'pic' : ''}" style="--club:${c.team.color}">${c.team.crest ? `<img src="${c.team.crest}" alt="">` : esc(title(c).trim()[0].toUpperCase())}</span>`;
/** Cały ekran w barwach klubu. */
function paint() {
  const t = S.team, e = document.documentElement.style;
  for (const [k, v] of Object.entries({ club: t.color, on: ink(t.color), second: t.second, shirt: t.shirt, number: ink(t.shirt) })) e.setProperty('--' + k, v);
  // Zakreślacz bierze kolor klubu, a gdy ten jest prawie czarny lub biały, drugi kolor
  e.setProperty('--mix', light(t.color) < 0.03 && light(t.second) > 0.05 && light(t.second) < 0.8 ? t.second : t.color);
  $('meta[name=theme-color]').content = t.color;
}
const empty = () => `<section class="panel hello"><h2 class="brush">Zacznij od zdjęcia</h2>
  <p>Otwórz w grze listę kadry z kolumnami występów, goli, asyst i średniej oceny. Zrób zdjęcie ekranu, a zawodnicy trafią na swoje pozycje razem ze statystykami.</p>
  <button class="btn main" data-act="shot">${icon(I.camera)}Zrób zdjęcie ekranu</button>
  <button class="btn" data-act="pick">${icon(I.image)}Wybierz z galerii</button>
  <button class="btn" data-act="new">${icon(I.pen)}Wpisz zawodnika ręcznie</button>
  ${shared() ? '' : keyHint()}</section>`;
const keyHint = () => `<p class="soft">Zdjęcia monitora dużo dokładniej czyta darmowy Gemini od Google. <button class="link" data-act="settings">${store('przepisy.gemini') ? 'Włącz kluczem z apki Przepisy' : 'Włącz dokładny odczyt'}</button></p>`;
const seg = (act, cur, list) => `<div class="seg">${list.map(([v, n]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;

function plan() {
  const xi = used(S.shape).flatMap(k => active(k).slice(0, S.shape[k])), ages = xi.filter(p => p.age), rs = xi.filter(p => p.rating);
  const weak = used(S.shape).filter(k => active(k).length < S.shape[k] * 2), avg = (l, f, d) => l.length ? (l.reduce((a, p) => a + f(p), 0) / l.length).toFixed(d).replace('.', ',') : '–';
  const lost = squad().filter(p => !KEYS.some(k => S.shape[k] && (S.depth[k] || []).includes(p.id)));
  return `<div class="folder">${[[0, 'Teraz'], [1, 'Po zmianach']].map(([v, n]) => `<button data-act="after" data-v="${v}" aria-pressed="${after === !!v}">${n}</button>`).join('')}</div>
  <section class="panel plan"><div class="row"><button class="select" data-act="formation"><b>${esc(S.formation)}</b>${icon(I.down)}</button>${seg('pview', planView, [['pitch', 'Boisko'], ['depth', 'Lista']])}</div>
  <dl class="facts"><div><dt>Śr. wieku</dt><dd>${avg(ages, p => p.age, 1)}</dd></div><div><dt>Śr. ocena</dt><dd>${avg(rs, p => p.rating, 2)}</dd></div><div><dt>Bez zmiennika</dt><dd class="${weak.length ? 'bad' : ''}">${weak.length}</dd></div></dl>
  ${planView === 'pitch' ? pitch() : `<div class="depth">${used(S.shape).map(k => `<button class="dl" data-act="pos" data-v="${k}"><span class="dh">${tag(k)}<b>${POS[k].name}</b></span>${active(k).map((p, i) => `<span class="dp ${tone(p)} ${i < S.shape[k] ? 'xi' : ''}"><i>${i + 1}</i><span>${esc(p.name)}</span>${mark(p)}${rate(p.rating)}</span>`).join('') || '<span class="dp none">Nikogo na tej pozycji</span>'}</button>`).join('')}</div>`}
  <button class="btn" data-act="auto">Ułóż automatycznie</button>${S.old ? '<button class="btn" data-act="old">Przywróć poprzednią kolejność</button>' : ''}
  ${lost.length ? `<button class="note" data-act="lost">${people(lost.length)} poza ustawieniem<span>Pokaż</span></button>` : ''}
  <p class="legend">${Object.entries(MARKS).map(([k, m]) => `<span><i class="${k}"></i>${m.name}</span>`).join('')}<span><i class="target"></i>Planowany transfer</span></p></section>`;
}
function pitch() {
  const lines = [5, 4, 3, 2, 1, 0].filter(l => used(S.shape).some(k => POS[k].line === l)), at = [6]; let h = 6;
  for (const l of lines) { const most = Math.max(...KEYS.filter(k => POS[k].line === l && S.shape[k]).map(k => Math.ceil(active(k).length / S.shape[k]))); h += 98 + Math.max(0, most - 1) * 17; at.push(h); }
  h += 2;
  const seen = {}; used(S.shape).forEach(k => active(k).slice(0, S.shape[k]).forEach(p => { seen[p.id] = (seen[p.id] || 0) + 1; }));
  const cards = lines.flatMap((l, row) => {
    const ks = KEYS.filter(k => POS[k].line === l && S.shape[k]), C = ks.find(k => POS[k].side === 'C'), n = C ? S.shape[C] : 0, L = ks.find(k => POS[k].side === 'L'), R = ks.find(k => POS[k].side === 'R'), wide = !!(L || R);
    const xs = n === 1 ? [50] : n === 2 ? (wide ? [37.5, 62.5] : [32, 68]) : wide ? [30, 50, 70] : [20, 50, 80], w = wide && n === 3 ? 19.6 : 24.2;
    return [...(L ? [[L, 0, w / 2 + .4]] : []), ...xs.slice(0, n).map((x, i) => [C, i, x]), ...(R ? [[R, 0, 100 - w / 2 - .4]] : [])].map(([k, i, x]) => card(k, i, x, at[row], w, seen));
  });
  return `<div class="pitch" style="height:${h}px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M2 1h96v98H2zM2 50h96M24 1v13h52V1M24 99V86h52v13M38 1v5h24V1M38 99v-5h24v5"/><ellipse cx="50" cy="50" rx="14" ry="8"/></svg>${cards.join('')}</div>`;
}
function card(k, i, x, y, w, seen) {
  const l = active(k), n = S.shape[k], p = l[i], at = `style="left:${x}%;top:${y}px;width:${w}%"`;
  if (!p) return `<button class="card empty" data-act="pos" data-v="${k}" aria-label="${POS[k].name}: wolne miejsce" ${at}><span class="gap">+</span><span class="nm">Wolne</span>${tag(k)}</button>`;
  // Przy dwóch miejscach na pozycji lista dzieli się między karty: 1, 3, 5 i 2, 4, 6
  const rest = l.map((b, r) => [b, r]).filter(([, r]) => r >= n && r % n === i);
  return `<button class="card" data-act="pos" data-v="${k}" ${at}>${seen[p.id] > 1 ? `<em>${seen[p.id]}×</em>` : ''}${shirt(p)}<span class="plate ${tone(p)}"><span class="nm">${esc(last(p.name))}</span><span class="st">${p.rating ? rate(p.rating) : ''}${p.ability ? stars(p.ability) : p.apps != null ? `<small>${total(p)} wyst.</small>` : p.target ? '<small>transfer</small>' : ''}</span>${rest.map(([b, r]) => `<span class="bk ${tone(b)} ${seen[b.id] ? 'else' : ''}"><i>${r + 1}</i>${esc(last(b.name))}</span>`).join('') || '<span class="bk none">brak zmiennika</span>'}</span>${tag(k)}</button>`;
}

const GROUPS = { all: ['Wszyscy', () => true], gk: ['Bramkarze', p => p.pos.includes('GK')], d: ['Obrona', p => p.pos.some(k => [1].includes(POS[k].line) || /^WB/.test(k))], m: ['Pomoc', p => p.pos.some(k => /^(DM|M|AMC)/.test(k))], a: ['Atak', p => p.pos.some(k => /^(AM[LR]|ST)/.test(k))], leave: ['Odchodzą', p => MARKS[p.mark]?.leaves], marked: ['Oznaczeni', p => p.mark] };
const SORTS = { pos: p => p.pos.length ? KEYS.indexOf(p.pos[0]) : 99, name: p => fold(last(p.name)), age: p => p.age, apps: total, goals: p => p.goals, assists: p => p.assists, rating: p => p.rating };
function squadView() {
  const v = SORTS[sort], list = squad().filter(GROUPS[filter][1]).filter(p => fold(p.name).includes(fold(q))).sort((a, b) => { const x = v(a), y = v(b); return x == null ? (y == null ? 0 : 1) : y == null ? -1 : (x < y ? -1 : x > y ? 1 : strength(b) - strength(a)) * (desc && x !== y ? -1 : 1); });
  const th = (k, n, t) => `<button data-act="sort" data-v="${k}" title="${t}" aria-label="Sortuj: ${t}" aria-pressed="${sort === k}">${n}${sort === k ? (desc ? ' ▾' : ' ▴') : ''}</button>`;
  return `<section class="panel"><div class="row"><h2 class="brush">Kadra</h2><span class="count">${people(squad().length)}</span></div>
  <input id="q" type="search" placeholder="Szukaj zawodnika" aria-label="Szukaj zawodnika" value="${esc(q)}" autocomplete="off">
  <div class="chips">${Object.entries(GROUPS).map(([k, g]) => `<button data-act="filter" data-v="${k}" aria-pressed="${filter === k}">${g[0]}</button>`).join('')}</div>
  <div class="tr th"><span>${th('pos', 'Poz', 'pozycja')}${th('name', 'Nazwisko', 'nazwisko')}${th('age', 'Wiek', 'wiek')}</span>${th('apps', 'Wys', 'występy')}${th('goals', 'G', 'gole')}${th('assists', 'A', 'asysty')}${th('rating', 'Oc', 'średnia ocena')}</div>
  ${list.map(p => `<button class="tr ${tone(p)}" data-act="player" data-v="${p.id}"><span class="who"><b>${mark(p)}<span>${esc(p.name)}</span></b><small>${esc(pt(p))}${p.age ? `, ${p.age} l.` : ''}${stars(p.ability)}</small></span><span>${total(p) ?? '–'}</span><span>${p.goals ?? '–'}</span><span>${p.assists ?? '–'}</span><span>${rate(p.rating) || '–'}</span></button>`).join('') || '<p class="soft pad">Nikt tu nie pasuje.</p>'}
  <button class="btn" data-act="new">${icon(I.plus)}Dodaj zawodnika</button></section>`;
}

function moves() {
  const t = targets(), out = squad().filter(p => MARKS[p.mark]?.leaves), sum = l => l.reduce((a, p) => a + (p.price || 0), 0), spend = sum(t.filter(p => p.kind !== 'free')), earn = sum(out), bal = earn - spend;
  const line = (p, sub) => `<button class="mv ${tone(p)}" data-act="player" data-v="${p.id}">${shirt(p)}<span class="who"><b>${mark(p)}<span>${esc(p.name)}</span></b><small>${sub}</small></span><strong>${p.kind === 'free' ? 'Za darmo' : money(p.price)}</strong></button>`;
  const order = Object.keys(STAGE);
  return `<section class="panel"><h2 class="brush">Bilans okna</h2><dl class="facts big"><div><dt>Wydatki</dt><dd>${money(spend)}</dd></div><div><dt>Wpływy</dt><dd>${money(earn)}</dd></div><div><dt>Bilans</dt><dd class="${bal < 0 ? 'bad' : 'good'}">${bal > 0 ? '+' : ''}${money(bal)}</dd></div></dl></section>
  <section class="panel"><div class="row"><h2 class="brush">Przychodzą</h2><button class="btn small" data-act="target">${icon(I.plus)}Transfer</button></div>
  ${t.sort((a, b) => (b.prio || 0) - (a.prio || 0) || order.indexOf(b.stage) - order.indexOf(a.stage)).map(p => line(p, `${p.pos.map(k => tag(k)).join('')} ${esc([STAGE[p.stage], KIND[p.kind], WHEN[p.when], p.club].filter(Boolean).join(', '))}`)).join('') || '<p class="soft pad">Zaplanuj transfer, a zobaczysz go w hierarchii na boisku w widoku „Po zmianach”.</p>'}</section>
  <section class="panel"><h2 class="brush">Odchodzą</h2>${out.map(p => line(p, `${MARKS[p.mark].name}, ${esc(pt(p))}`)).join('') || '<p class="soft pad">Otwórz zawodnika i oznacz go na sprzedaż albo na wypożyczenie.</p>'}</section>`;
}

/* ---------- Okna od dołu ---------- */
let stack = [];
const open = fn => { stack.push(fn); redraw(true); };
const back = () => { stack.pop(); stack.length ? redraw(true) : sheet.close(); };
const shut = () => { stack = []; sheet.close(); };
function redraw(fresh) {
  if (!stack.length) return;
  const html = stack.at(-1)(); if (html == null) return back();
  const y = $('.body', sheet)?.scrollTop;
  const [title, body, foot] = html;
  sheet.innerHTML = `<div class="head">${stack.length > 1 ? `<button class="ib" data-act="back" aria-label="Wstecz">${icon(I.back)}</button>` : ''}<h2>${title}</h2><button class="ib" data-act="shut" aria-label="Zamknij">${icon(I.close)}</button></div><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`;
  if (!sheet.open) sheet.showModal();
  $('.body', sheet).scrollTop = fresh ? 0 : y; place();
}
sheet.addEventListener('close', () => { stack = []; place(); });
sheet.addEventListener('click', e => { if (e.target === sheet && !busy && !stack.locked) shut(); });

const posSheet = k => () => {
  const list = depth(k), n = S.shape[k] || 1; let i = 0;
  const home = p => used(S.shape).find(x => x !== k && active(x).slice(0, S.shape[x]).includes(p));
  return [`${tag(k)} ${POS[k].name}`, `<p class="soft">Na tej pozycji: ${people(list.length)}, w pierwszym składzie ${n}. Kolejność ustawiasz strzałkami.${after ? ' Widok po zmianach.' : ''}</p>
  ${list.map((p, at) => { const on = counts(p), nr = on ? ++i : 0; return `${nr === n + 1 ? '<h3>Rotacja i zmiennicy</h3>' : nr === 1 && on ? '<h3>Pierwszy skład</h3>' : ''}<div class="hr ${tone(p)} ${on ? '' : 'off'}"><i>${nr || '–'}</i><button class="grow" data-act="player" data-v="${p.id}">${shirt(p)}<span class="who"><b>${mark(p)}<span>${esc(p.name)}</span></b><small>${p.target ? esc([STAGE[p.stage], p.price != null && p.kind !== 'free' ? money(p.price) : KIND[p.kind]].join(', ')) : [p.age && `${p.age} l.`, p.apps != null && `${total(p)} wyst.`, p.goals != null && `${p.goals} G`, p.assists != null && `${p.assists} A`].filter(Boolean).join('  ')}${stars(p.ability)}${home(p) ? `<span class="home">Podstawowy na ${tag(home(p))}</span>` : ''}</small></span>${rate(p.rating)}</button>
    <button class="ib" data-act="move" data-k="${k}" data-v="${p.id}" data-d="-1" aria-label="${esc(p.name)}: wyżej" ${at ? '' : 'disabled'}>${icon(I.up)}</button><button class="ib" data-act="move" data-k="${k}" data-v="${p.id}" data-d="1" aria-label="${esc(p.name)}: niżej" ${at < list.length - 1 ? '' : 'disabled'}>${icon(I.down)}</button><button class="ib" data-act="unplace" data-k="${k}" data-v="${p.id}" aria-label="${esc(p.name)}: usuń z pozycji">${icon(I.close)}</button></div>`; }).join('') || '<p class="soft pad">Nikogo tu jeszcze nie ma.</p>'}`,
  `<button class="btn" data-act="addto" data-v="${k}">${icon(I.plus)}Zawodnik</button><button class="btn blue" data-act="target" data-v="${k}">${icon(I.plus)}Transfer</button>`];
};
const addSheet = k => () => {
  const inn = new Set(S.depth[k] || []), all = S.players.filter(p => !inn.has(p.id)).sort((a, b) => b.pos.includes(k) - a.pos.includes(k) || strength(b) - strength(a)), row = p => `<button class="mv ${tone(p)}" data-act="place" data-k="${k}" data-v="${p.id}">${shirt(p)}<span class="who"><b>${mark(p)}<span>${esc(p.name)}</span></b><small>${esc(pt(p))}</small></span>${rate(p.rating)}${icon(I.plus)}</button>`;
  const fit = all.filter(p => p.pos.includes(k)), rest = all.filter(p => !p.pos.includes(k));
  return [`Dodaj na ${tag(k)}`, `${fit.length ? `<h3>Grają na tej pozycji</h3>${fit.map(row).join('')}` : ''}${rest.length ? `<h3>Pozostali</h3>${rest.map(row).join('')}` : ''}${all.length ? '' : '<p class="soft pad">Wszyscy zawodnicy już tu są.</p>'}`];
};
const lostSheet = () => {
  const l = squad().filter(p => !KEYS.some(k => S.shape[k] && (S.depth[k] || []).includes(p.id)));
  return ['Poza ustawieniem', `<p class="soft">To ustawienie nie ma ich pozycji albo pozycja nie została odczytana. Otwórz zawodnika, żeby ją uzupełnić.</p>${l.map(p => `<button class="mv" data-act="player" data-v="${p.id}">${shirt(p)}<span class="who"><b>${mark(p)}<span>${esc(p.name)}</span></b><small>${esc(pt(p))}</small></span>${rate(p.rating)}${icon(I.next)}</button>`).join('') || '<p class="soft pad">Wszyscy mają swoje miejsce.</p>'}`];
};
const playerSheet = id => () => {
  const p = get(id); if (!p) return null;
  const tile = (n, v) => v == null || v === '' ? '' : `<div><dt>${n}</dt><dd>${v}</dd></div>`, w = p.name.trim().split(/\s+/), sur = last(p.name), first = p.name.slice(0, p.name.length - sur.length).trim();
  const places = used(S.shape).map(k => [k, active(k).indexOf(p)]).filter(x => (S.depth[x[0]] || []).includes(id));
  return [p.target ? 'Planowany transfer' : 'Zawodnik', `<div class="hero">${shirt(p, 'xl')}<div>${w.length > 1 && first ? `<small>${esc(first)}</small>` : ''}<strong>${esc(sur)}</strong><span>${esc(pt(p))}${p.age ? `, ${p.age} l.` : ''}</span></div>${rate(p.rating)}</div>
  ${p.target ? `<div class="chips wrap">${Object.entries(STAGE).map(([k, n]) => `<button data-act="stage" data-id="${id}" data-v="${k}" aria-pressed="${p.stage === k}">${n}</button>`).join('')}</div>
    <dl class="info">${tile('Rodzaj', KIND[p.kind])}${tile('Kiedy', WHEN[p.when])}${tile('Klub', esc(p.club))}${p.kind === 'free' ? '' : tile('Cena', money(p.price))}${tile('Pensja', esc(p.wage))}</dl>`
    : `<h3>Oznacz</h3><div class="marks">${Object.entries(MARKS).map(([k, m]) => `<button class="${k}" data-act="mark" data-id="${id}" data-v="${k}" aria-pressed="${p.mark === k}">${m.name}</button>`).join('')}</div>
    ${MARKS[p.mark]?.leaves ? `<label class="price">${p.mark === 'sell' ? 'Oczekiwana kwota' : 'Opłata za wypożyczenie'}, mln ${esc(S.team.cur)}<input data-price="${id}" inputmode="decimal" value="${p.price ?? ''}" placeholder="0"></label>` : ''}`}
  ${p.target ? '' : `<h3>Ten sezon</h3><dl class="tiles">${tile('Występy', played(p) ?? '–')}${tile('Gole', p.goals ?? '–')}${tile('Asysty', p.assists ?? '–')}${tile('Śr. ocena', rate(p.rating) || '–')}${tile('Minuty', p.minutes)}${(p.extra || []).map(e => tile(esc(e.n), esc(e.v))).join('')}</dl>`}
  ${p.ability || p.potential || p.contract || p.value || p.role || p.wage && !p.target ? `<h3>Informacje</h3><dl class="info">${tile('Umiejętności', stars(p.ability))}${tile('Potencjał', stars(p.potential))}${tile('Kontrakt do', esc(p.contract))}${tile('Wartość', esc(p.value))}${p.target ? '' : tile('Pensja', esc(p.wage))}${tile('Rola', esc(p.role))}</dl>` : ''}
  <h3>Miejsce w hierarchii</h3><div class="places">${places.map(([k, i]) => `<button data-act="pos" data-v="${k}">${tag(k)}<b>${i < 0 ? (after ? 'odchodzi' : 'po transferze') : `${i + 1}.`}</b></button>`).join('')}<button data-act="toplace" data-v="${id}">${icon(I.plus)}Pozycja</button></div>
  ${p.note ? `<h3>Notatka</h3><p class="pre">${esc(p.note)}</p>` : ''}`,
  `<button class="btn" data-act="edit" data-v="${id}">${icon(I.pen)}Edytuj</button>${p.target ? `<button class="btn green" data-act="signed" data-v="${id}">${icon(I.check)}Już w klubie</button>` : p.mark === 'sell' || p.mark === 'loan' ? `<button class="btn red" data-act="gone" data-v="${id}">${icon(I.check)}Już odszedł</button>` : ''}`];
};
const placeSheet = id => () => { const p = get(id); return p && ['Dodaj na pozycję', `<div class="grid2">${used(S.shape).filter(k => !(S.depth[k] || []).includes(id)).sort((a, b) => p.pos.includes(b) - p.pos.includes(a)).map(k => `<button class="mv" data-act="place" data-k="${k}" data-v="${id}">${tag(k)}<span class="who"><b>${POS[k].name}</b>${p.pos.includes(k) ? '<small>Jego pozycja</small>' : ''}</span></button>`).join('')}</div>`]; };
const field = (n, k, v, x = '') => `<label>${n}<input name="${k}" value="${esc(v ?? '')}" autocomplete="off" ${x}></label>`;
const pick = (n, k, v, o) => `<label>${n}<select name="${k}">${(Array.isArray(o) ? o : Object.entries(o)).map(([a, b]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
const posBoxes = list => `<fieldset class="pick"><legend>Pozycje</legend>${KEYS.map(k => `<label><input type="checkbox" name="pos" value="${k}" ${list?.includes(k) ? 'checked' : ''}><span class="pos ${POS[k].c}">${lab(k)}</span></label>`).join('')}</fieldset>`;
const editSheet = (id, target, k) => () => {
  const p = id ? get(id) : { pos: k ? [k] : [], target, kind: 'buy', stage: 'idea', when: 'next' }; if (!p) return null;
  const n = 'inputmode="numeric"', d = 'inputmode="decimal"';
  return [id ? 'Edytuj' : target ? 'Nowy transfer' : 'Nowy zawodnik', `<form id="edit" data-id="${id || ''}" data-target="${p.target ? 1 : ''}" data-k="${k || ''}">
  ${field(p.target ? 'Zawodnik (puste, gdy szukasz kogokolwiek)' : 'Imię i nazwisko', 'name', p.name, 'autocapitalize="words" maxlength="50"' + (p.target ? '' : ' required'))}${posBoxes(p.pos)}
  ${p.target ? `<div class="two">${field('Klub', 'club', p.club)}${field('Wiek', 'age', p.age, n)}${field(`Cena, mln ${esc(S.team.cur)}`, 'price', p.price, d)}${field('Pensja', 'wage', p.wage)}${pick('Rodzaj', 'kind', p.kind, KIND)}${pick('Kiedy', 'when', p.when, WHEN)}${pick('Etap', 'stage', p.stage, STAGE)}${pick('Umiejętności', 'ability', String(p.ability ?? ''), STARS)}</div><label class="tick"><input type="checkbox" name="prio" ${p.prio ? 'checked' : ''}>Priorytet</label>`
    : `<div class="two">${field('Numer', 'num', p.num, n)}${field('Wiek', 'age', p.age, n)}${field('Występy, np. 22 (5)', 'apps', p.apps == null ? '' : p.apps + (p.subs ? ` (${p.subs})` : ''))}${field('Śr. ocena', 'rating', p.rating, d)}${field('Gole', 'goals', p.goals, n)}${field('Asysty', 'assists', p.assists, n)}${pick('Umiejętności', 'ability', String(p.ability ?? ''), STARS)}${pick('Potencjał', 'potential', String(p.potential ?? ''), STARS)}${field('Kontrakt do', 'contract', p.contract)}${field('Wartość', 'value', p.value)}${field('Pensja', 'wage', p.wage)}${field('Rola', 'role', p.role)}</div>`}
  <label>Notatka<textarea name="note" rows="3">${esc(p.note)}</textarea></label></form>`,
  `${id ? `<button class="btn red" data-act="del" data-v="${id}">Usuń</button>` : ''}<button class="btn main" form="edit">Zapisz</button>`];
};
const STARS = [['', '–'], ...[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map(v => [String(v), `${v} ★`.replace('.', ',')])];

const formSheet = () => ['Ustawienie', `<div class="forms">${Object.entries(FORMATIONS).map(([n, s]) => `<button data-act="setform" data-v="${n}" aria-pressed="${S.formation === n}">${mini(s)}<span>${n}</span></button>`).join('')}</div>
  <h3>Własne</h3><p class="soft">Razem ${Object.values(S.shape).reduce((a, b) => a + b, 0)} z 11 zawodników.</p><div class="steps">${KEYS.filter(k => k !== 'GK').map(k => `<div>${tag(k)}<button class="ib" data-act="step" data-k="${k}" data-d="-1" aria-label="Mniej: ${POS[k].name}" ${S.shape[k] ? '' : 'disabled'}>−</button><b>${S.shape[k] || 0}</b><button class="ib" data-act="step" data-k="${k}" data-d="1" aria-label="Więcej: ${POS[k].name}" ${(S.shape[k] || 0) < MAXN(k) ? '' : 'disabled'}>+</button></div>`).join('')}</div>`];
const mini = s => `<svg viewBox="0 0 40 46" aria-hidden="true">${KEYS.filter(k => s[k]).flatMap(k => { const p = POS[k], y = 42 - p.line * 7.600, n = s[k]; return (p.side === 'L' ? [6] : p.side === 'R' ? [34] : n === 1 ? [20] : n === 2 ? [15, 25] : [12, 20, 28]).map(x => `<circle cx="${x}" cy="${y}" r="2.600" class="${p.c}"/>`); }).join('')}</svg>`;

/* ---------- Kluby ---------- */
let hunt = {};
const fresh = () => { after = false; q = ''; filter = 'all'; };
const clubsSheet = () => ['Kluby', `${D.clubs.map(c => `<button class="mv club ${c === S ? 'now' : ''}" data-act="club" data-v="${c.id}">${crest(c)}<span class="who"><b><span>${esc(title(c))}</span></b><small>${people(c.players.filter(p => !p.target).length)}, ${esc(c.formation)}</small></span>${c === S ? icon(I.check) : ''}</button>`).join('')}`, `<button class="btn main" data-act="newclub">${icon(I.plus)}Dodaj klub</button>`];
const huntSheet = () => [hunt.add ? 'Dodaj klub' : 'Herb i barwy', `<form id="hunt" class="find"><input name="q" type="search" value="${esc(hunt.q)}" placeholder="Nazwa klubu, np. Legia Warszawa" aria-label="Nazwa klubu" autocomplete="off" maxlength="40"><button class="btn main">Szukaj</button></form>
  ${hunt.busy ? `<p class="soft pad" role="status">${hunt.busy}</p>` : hunt.err ? `<p class="warn gap2">${esc(hunt.err)}</p>` : hunt.list ? hunt.list.map((c, i) => `<button class="mv club" data-act="choose" data-v="${i}"><span class="crest pic">${c.img ? `<img src="${esc(c.img)}" alt="" referrerpolicy="no-referrer">` : ''}</span><span class="who"><b><span>${esc(c.title)}</span></b><small>${esc(c.about)}</small></span></button>`).join('') || '<p class="soft pad">Nie znalazłem takiego klubu. Spróbuj nazwy angielskiej albo oryginalnej.</p>' : '<p class="soft pad">Herb i kolory pobiorę z Wikipedii, a wygląd aplikacji dopasuje się sam.</p>'}
  ${hunt.add && hunt.q && !hunt.busy ? `<button class="btn" data-act="plain">Dodaj „${esc(hunt.q)}” bez herbu</button>` : ''}`];
async function seek() {
  const h = hunt; h.busy = 'Szukam klubu…'; h.err = h.list = null; redraw();
  setTimeout(() => { if (h.busy === 'Szukam klubu…') { h.busy = 'Wikipedia jest zajęta, czekam na odpowiedź…'; if (hunt === h && stack.at(-1) === huntSheet) redraw(); } }, 6000);
  try { h.list = await searchClubs(h.q); } catch (e) { h.err = e instanceof ClubError ? e.message : 'Nie udało się wyszukać klubu.'; }
  h.busy = null; if (hunt === h && stack.at(-1) === huntSheet) redraw();
}
async function take(c) {
  const h = hunt; let look = {};
  if (c) {
    h.busy = 'Dopasowuję barwy…'; redraw();
    try { look = await dress(c); } catch (e) { h.busy = null; h.err = e instanceof ClubError ? e.message : 'Nie udało się pobrać herbu.'; if (stack.at(-1) === huntSheet) redraw(); return; }
    h.busy = null; if (hunt !== h || stack.at(-1) !== huntSheet) return;
  }
  const name = h.add ? (c ? c.title.replace(/\s*\(.*\)$/, '') : h.q) : S.team.name || c.title;
  shut();
  change(() => {
    if (h.add) {
      const n = blank(); n.team = { ...n.team, theme: S.team.theme, lang: S.team.lang, cur: S.team.cur };
      // Pusty klub z pierwszego uruchomienia nie zostaje na liście
      if (!S.players.length && !S.team.name) D.clubs = D.clubs.filter(x => x !== S);
      D.clubs.push(n); D.at = n.id; point(); fresh();
    }
    Object.assign(S.team, look, { name, tried: name });
  }, h.add ? `Dodano klub: ${name}` : 'Barwy dopasowane');
  scrollTo(0, 0);
}
/** Klub z nazwą, ale bez herbu: jedna cicha próba. Niepewnego wyniku nie wstawia. */
async function auto() {
  const c = S, n = c.team.name; if (!n || c.team.crest || c.team.tried === n || !navigator.onLine) return;
  try { const look = await autoClub(n); const now = D.clubs.find(x => x.id === c.id); if (!now || now.team.name !== n || now.team.crest) return; now.team.tried = n; if (look) Object.assign(now.team, look); save(); render(); if (stack.at(-1) !== reviewSheet) redraw(); } catch { /* następnym razem */ }
}

const scanSheet = () => ['Skanuj ekran', `<button class="btn main" data-act="shot">${icon(I.camera)}Zrób zdjęcie</button><button class="btn" data-act="pick">${icon(I.image)}Wybierz z galerii</button><button class="btn" data-act="new">${icon(I.pen)}Wpisz ręcznie</button>
  <h3>Żeby odczyt był dokładny</h3><ul class="tips"><li>Otwórz kadrę lub taktykę z kolumnami: pozycja, wiek, występy, gole, asysty, średnia ocena.</li><li>Fotografuj na wprost, tak żeby tabela wypełniła kadr.</li><li>Długą listę przewiń i sfotografuj w częściach. Z galerii wybierzesz kilka zdjęć naraz.</li><li>Kolejny skan odświeża statystyki. Hierarchia i oznaczenia zostają.</li></ul>${shared() ? '<p class="soft">Czyta Gemini. Zdjęcie trafia do Google tylko na czas odczytu, na zasadach darmowego konta.</p>' : keyHint()}`];

/* ---------- Skanowanie ---------- */
let busy = false, found = null;
async function read(files) {
  if (!files.length || busy) return;
  busy = true; const say = t => { const e = $('.reading p', sheet); if (e) e.textContent = t; };
  stack = [() => ['Czytam ekran', '<div class="reading"><div class="ball"></div><p role="status">Otwieram zdjęcie…</p></div>']]; redraw(true); $('.head .ib', sheet)?.remove();
  try {
    found = await scan(files, shared(), say);
    found.players.forEach(p => { p.on = true; const o = p.name && findPlayer(squad(), p.name); p.known = o?.id; if (!p.pos.length && o) p.pos = o.pos; });
    stack = [reviewSheet]; stack.locked = true; redraw(true);
  } catch (e) {
    if (!(e instanceof ReadError)) console.error(e);
    const msg = e instanceof ReadError ? e.message : 'Coś poszło nie tak przy odczycie. Spróbuj jeszcze raz.';
    stack = [() => ['Nie udało się', `<p>${esc(msg)}</p>${shared() ? '' : keyHint()}`, `<button class="btn" data-act="pick">Inne zdjęcie</button><button class="btn main" data-act="shot">Zrób nowe</button>`]]; redraw(true);
  } finally { busy = false; }
}
const reviewSheet = () => {
  const ok = found.players.filter(p => p.on && p.name.trim()), n = ok.length, fresh = ok.filter(p => !p.known).length, nopos = found.players.filter(p => p.on && !p.pos.length).length;
  return ['Sprawdź odczyt', `${found.team && S.team.name && !sameClub(found.team, S.team.name) ? `<p class="warn">Na ekranie jest ${esc(found.team)}, a dodajesz do klubu ${esc(S.team.name)}.</p><button class="btn gap3" data-act="split">Utwórz klub ${esc(found.team)}</button>` : ''}${found.info ? `<p class="warn">${esc(found.info)}</p>` : ''}${found.basic ? '<p class="warn">Zwykły czytnik myli się częściej. Popraw nazwiska i liczby, zanim dodasz.</p>' : ''}<p class="soft">Odczytano: ${people(found.players.length)}. Nowi: ${fresh}, do odświeżenia: ${n - fresh}.${nopos ? ` Bez pozycji: ${nopos}.` : ''} Dotknij pola, żeby poprawić.</p>
  ${found.players.map((p, i) => `<div class="rv ${p.on ? '' : 'off'}"><label class="tick"><input type="checkbox" data-rv="${i}" data-f="on" ${p.on ? 'checked' : ''} aria-label="Dodaj: ${esc(p.name)}"></label><input class="n ${p.name.trim() ? '' : 'miss'}" placeholder="Nazwisko?" data-rv="${i}" data-f="name" value="${esc(p.name)}" aria-label="Nazwisko"><input class="p ${p.pos.length ? '' : 'miss'}" data-rv="${i}" data-f="pos" value="${esc(p.pos.length ? posText(p.pos, S.team.lang) : '')}" placeholder="Pozycja" aria-label="Pozycja">
  <div class="nums">${[['age', 'Wiek'], ['apps', 'Wyst.'], ['goals', 'Gole'], ['assists', 'Asysty'], ['rating', 'Ocena']].map(([k, l]) => `<label>${l}<input data-rv="${i}" data-f="${k}" inputmode="${k === 'apps' ? 'text' : 'decimal'}" value="${k === 'apps' && p.apps != null && p.subs ? `${p.apps} (${p.subs})` : k === 'rating' && p.rating ? p.rating.toFixed(2) : p[k] ?? ''}"></label>`).join('')}</div></div>`).join('')}`,
  `<button class="btn main" data-act="accept" ${n ? '' : 'disabled'}>Dodaj do kadry (${n})</button>`];
};
function accept() {
  const list = found.players.filter(p => p.on && p.name.trim()), firstTime = !S.players.length; let fresh = 0;
  change(() => {
    if (firstTime) {
      S.team.lang = found.english ? 'en' : 'pl'; if (!S.team.name && found.team) S.team.name = found.team;
      const f = found.formation?.match(/\d(-\d)+/)?.[0], dm = list.some(p => p.picked === 'DM'), k = f && [f + (dm ? ' z DP' : ''), f, f + ' z DP'].find(x => FORMATIONS[x]);
      if (k) { S.formation = k; S.shape = { ...FORMATIONS[k] }; }
    }
    for (const r of list) {
      const { on, known, raw, ...d } = r; let p = findPlayer(squad(), d.name);
      if (!p && (p = findPlayer(targets(), d.name))) { join(p); fresh++; } // planowany transfer pojawił się w kadrze
      if (!p) { fresh++; p = { id: uid(), name: d.name, pos: [], extra: [] }; S.players.push(p); }
      const was = String(p.pos); absorb(p, d); if (String(p.pos) !== was) settle(S, p);
    }
    assign(S);
  }, () => `Nowi: ${fresh}, odświeżeni: ${list.length - fresh}`);
  found = null; shut(); tab = 'plan'; render(); scrollTo(0, 0); auto();
}

/* ---------- Ustawienia ---------- */
const swatch = (c, n) => `<button data-act="color" data-v="${c}" style="--c:${c}" aria-label="${n}" aria-pressed="${S.team.color === c}"></button>`;
const settings = () => ['Ustawienia', `<label>Nazwa drużyny<input data-team="name" value="${esc(S.team.name)}" maxlength="40" placeholder="Kadra"></label>
  <h3>Herb i barwy</h3><div class="hero2">${crest(S)}<div><button class="btn" data-act="dress">Znajdź klub</button><button class="btn" data-act="crestpic">Herb z galerii</button></div></div>
  ${S.team.pal.length ? `<div class="colors">${S.team.pal.map((c, i) => swatch(c, `Kolor klubu ${i + 1}`)).join('')}</div><p class="soft">Kolory klubu. Niżej pozostałe.</p>` : ''}<div class="colors">${Object.entries(COLORS).map(([c, n]) => swatch(c, n)).join('')}</div>
  <h3>Wygląd</h3>${seg('theme', S.team.theme, [['paper', 'Papier'], ['dark', 'Ciemny']])}
  <h3>Nazwy pozycji</h3>${seg('lang', S.team.lang, [['pl', 'O (Ś), DP, N'], ['en', 'D (C), DM, ST']])}
  <h3>Waluta</h3>${seg('cur', S.team.cur, [['€', '€'], ['£', '£'], ['$', '$'], ['zł', 'zł']])}
  <h3>Dokładny odczyt zdjęć</h3>${shared() ? '<p class="soft">Gemini jest włączony. Gdy skończy się darmowy limit albo nie ma internetu, zdjęcie przeczyta zwykły czytnik.</p><button class="btn" data-act="delkey">Wyłącz i usuń klucz</button>'
    : `<p class="soft">Darmowy Gemini od Google radzi sobie ze zdjęciami monitora, gwiazdkami i skośnym ujęciem. Zdjęcia, które skanujesz, trafiają wtedy do Google. Przy darmowym koncie Google może ich użyć do ulepszania usług.</p>${store('przepisy.gemini') ? '<button class="btn main" data-act="borrow">Użyj klucza z apki Przepisy</button>' : ''}
    <a class="btn" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Otwórz stronę Google po klucz</a><form id="key"><label>Klucz<input name="key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Wklej klucz"></label><button class="btn main">Włącz</button></form>`}
  <h3>Kopia zapasowa</h3><p class="soft">Dane są tylko w tym telefonie. Zapisz kopię, zanim go zmienisz.</p><div class="two"><button class="btn" data-act="export">Zapisz kopię</button><button class="btn" data-act="import">Wczytaj kopię</button></div>
  <p class="soft gap2">Kopia obejmuje wszystkie kluby.</p><h3>Usuwanie</h3><button class="btn red" data-act="wipe">Usuń klub: ${esc(title(S))}</button><p class="soft">Wersja ${VERSION}. Wygląd inspirowany skórką Jonukas do Football Managera.</p>`];
async function share(file) {
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
async function useKey(k) {
  toast('Sprawdzam klucz…'); const err = await checkKey(k);
  if (err) return toast(err);
  store('kadra.gemini', k); toast('Dokładny odczyt włączony.'); render(); redraw();
}

/* ---------- Zdarzenia ---------- */
const drop = id => { for (const k of KEYS) if (S.off[k]) S.off[k] = S.off[k].filter(i => i !== id); S.players = S.players.filter(p => p.id !== id); for (const k of KEYS) if (S.depth[k]) S.depth[k] = S.depth[k].filter(i => i !== id); };
const join = p => { for (const k of ['target', 'stage', 'kind', 'when', 'prio', 'club', 'price']) delete p[k]; };
const reshape = () => assign(S);
/** Od pierwszej ręcznej zmiany kolejność należy do użytkownika. */
const mine = () => { S.touched = true; };
const ACT = {
  tab: v => { tab = v; render(); scrollTo(0, 0); }, after: v => { after = v === '1'; render(); }, pview: v => { planView = v; render(); },
  scan: () => open(scanSheet), shot: () => $('#shot').click(), pick: () => $('#pick').click(), settings: () => open(settings), formation: () => open(formSheet), lost: () => open(lostSheet),
  back, shut: () => { if (!busy) shut(); }, undo: () => { if (undo) { D = JSON.parse(undo); point(); undo = null; save(); render(); redraw(); toast('Cofnięte'); } },
  filter: v => { filter = v; const x = $('.chips').scrollLeft; render(); $('.chips').scrollLeft = x; }, sort: v => { if (sort === v) desc = !desc; else { sort = v; desc = !['pos', 'name', 'age'].includes(v); } render(); },
  pos: v => open(posSheet(v)), player: v => open(playerSheet(v)), addto: v => open(addSheet(v)), toplace: v => open(placeSheet(v)),
  new: () => open(editSheet(null, false)), target: v => open(editSheet(null, true, v)), edit: v => open(editSheet(v)),
  move: (v, d) => change(() => { mine(); const l = S.depth[d.k], i = l.indexOf(v), j = i + +d.d; if (l[j] != null) [l[i], l[j]] = [l[j], l[i]]; }),
  unplace: (v, d) => change(() => { mine(); (S.off[d.k] ||= []).push(v); S.depth[d.k] = S.depth[d.k].filter(i => i !== v); }, 'Zdjęty z pozycji'),
  place: (v, d) => { stack.pop(); change(() => { mine(); S.off[d.k] = (S.off[d.k] || []).filter(i => i !== v); (S.depth[d.k] ||= []).push(v); }, `${get(v).name}: ${POS[d.k].name.toLowerCase()}`); },
  mark: (v, d) => change(() => { const p = get(d.id); p.mark = p.mark === v ? null : v; }), stage: (v, d) => change(() => { get(d.id).stage = v; }),
  signed: v => change(() => { join(get(v)); mine(); assign(S); }, 'Dołączył do kadry'),
  gone: v => { const n = get(v).name; stack.pop(); change(() => drop(v), `${n} odszedł z kadry`); },
  del: v => { const n = get(v).name; change(() => drop(v), `Usunięto: ${n}`); },
  auto: () => { change(() => { S.old = S.depth; S.depth = { ...S.depth }; S.touched = false; arrange(S); }, 'Zawodnicy ułożeni od nowa'); }, old: () => change(() => { [S.depth, S.old] = [S.old, S.depth]; S.touched = true; }, 'Przywrócona poprzednia kolejność'),
  setform: v => change(() => { S.formation = v; S.shape = { ...FORMATIONS[v] }; reshape(); }),
  step: (v, d) => change(() => { const n = (S.shape[d.k] || 0) + +d.d; if (n > 0) S.shape[d.k] = n; else delete S.shape[d.k]; const same = Object.entries(FORMATIONS).find(([, s]) => KEYS.every(k => (s[k] || 0) === (S.shape[k] || 0))); S.formation = same ? same[0] : 'Własne'; reshape(); }),
  accept, color: v => change(() => { S.team.color = S.team.shirt = v; if (S.team.second === v) S.team.second = '#f4efe2'; }), theme: v => change(() => { S.team.theme = v; }), lang: v => change(() => { S.team.lang = v; }), cur: v => change(() => { S.team.cur = v; }),
  borrow: () => useKey(store('przepisy.gemini')), delkey: () => { store('kadra.gemini', ''); render(); redraw(); toast('Klucz usunięty z tej apki.'); },
  export: async () => { if (await share(new File([JSON.stringify({ app: 'kadra', ...D })], `kadra-${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' }))) toast('Kopia gotowa'); }, import: () => $('#load').click(),
  wipe: () => { const n = title(S); shut(); change(() => { D.clubs = D.clubs.filter(c => c !== S); if (!D.clubs.length) D.clubs.push(blank()); point(); fresh(); }, `Usunięto klub: ${n}`); },
  clubs: () => open(clubsSheet), club: v => { shut(); D.at = v; point(); fresh(); save(); render(); scrollTo(0, 0); auto(); }, newclub: () => { hunt = { q: '', add: true }; open(huntSheet); }, dress: () => { hunt = { q: S.team.name }; open(huntSheet); if (S.team.name) seek(); },
  choose: v => take(hunt.list[v]), plain: () => take(null), crestpic: () => $('#crest').click(), split: () => { const c = blank(); c.team = { ...c.team, theme: S.team.theme, cur: S.team.cur, name: found.team }; D.clubs.push(c); D.at = c.id; point(); fresh(); found.players.forEach(p => { p.known = null; }); save(); render(); redraw(); auto(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act](b.dataset.v, b.dataset); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { q = t.value; const at = t.selectionStart; render(); const n = $('#q'); n.focus(); n.setSelectionRange(at, at); }
  else if (t.dataset.rv && t.dataset.f !== 'on') {
    const p = found.players[t.dataset.rv], k = t.dataset.f, v = t.value;
    if (k === 'name') { p.name = v; t.classList.toggle('miss', !v.trim()); $('[data-act=accept]', sheet).disabled = !found.players.some(p => p.on && p.name.trim()); } else if (k === 'pos') { p.pos = parsePos(v); t.classList.toggle('miss', !p.pos.length); } else if (k === 'apps') [p.apps, p.subs] = apps(v); else p[k] = num(v);
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.rv && d.f === 'on') { found.players[d.rv].on = t.checked; redraw(); }
  else if (d.rv && d.f === 'name') { const p = found.players[d.rv]; p.known = p.name.trim() && findPlayer(squad(), p.name)?.id; const y = $('.body', sheet).scrollTop; setTimeout(() => { if (found && !$('.rv input:focus', sheet)) { redraw(); $('.body', sheet).scrollTop = y; } }, 50); }
  else if (d.team) { S.team[d.team] = t.value.trim(); save(); render(); auto(); }
  else if (t.id === 'crest' && t.files[0]) { const f = t.files[0]; t.value = ''; crestFrom(f).then(({ crest, pal }) => change(() => Object.assign(S.team, { crest }, theme(pal)), 'Herb ustawiony')).catch(e => toast(e.message)); }
  else if (d.price) { get(d.price).price = num(t.value); save(); render(); }
  else if (t.id === 'shot' || t.id === 'pick') { const f = [...t.files]; t.value = ''; read(f); }
  else if (t.id === 'load' && t.files[0]) {
    const f = t.files[0]; t.value = '';
    f.text().then(x => { const d = JSON.parse(x); if (d.app !== 'kadra') throw 0; const n = saneAll(d); if (!n) throw 0; shut(); change(() => {
      if (Array.isArray(d.clubs)) D = n; else { n.clubs[0].id = uid(); D.clubs.push(n.clubs[0]); D.at = n.clubs[0].id; } point(); fresh(); }, 'Kopia wczytana'); }).catch(() => toast('To nie jest kopia z tej aplikacji.'));
  }
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, d = new FormData(f);
  if (f.id === 'key') { const k = d.get('key').replace(/\s+/g, ''); return k.length < 20 ? toast('To nie wygląda na cały klucz. Skopiuj go jeszcze raz.') : useKey(k); }
  if (f.id === 'hunt') { hunt.q = d.get('q').trim(); return hunt.q ? seek() : toast('Wpisz nazwę klubu.'); }
  if (f.id !== 'edit') return;
  const target = !!f.dataset.target, id = f.dataset.id, pos = d.getAll('pos'), name = d.get('name').trim() || (target && pos[0] ? `Nowy ${POS[pos[0]].name.toLowerCase()}` : '');
  if (!name) return toast(target ? 'Podaj nazwisko albo zaznacz pozycję.' : 'Podaj imię i nazwisko.');
  const t = k => String(d.get(k) ?? '').trim() || null, v = { name, pos, age: num(d.get('age')), ability: num(d.get('ability')), wage: t('wage'), note: t('note') };
  if (target) Object.assign(v, { club: t('club'), price: num(d.get('price')), kind: t('kind'), when: t('when'), stage: t('stage'), prio: !!d.get('prio') });
  else { const [a, s] = apps(d.get('apps')); Object.assign(v, { apps: a, subs: s, num: num(d.get('num')), rating: num(d.get('rating')), goals: num(d.get('goals')), assists: num(d.get('assists')), potential: num(d.get('potential')), contract: t('contract'), value: t('value'), role: t('role') }); }
  stack.pop(); if (!id && stack.at(-1) === scanSheet) stack.pop();
  if (!stack.length) sheet.close();
  if (target && !id) after = true;
  change(() => {
    if (id) { const p = get(id), was = String(p.pos); Object.assign(p, v); if (String(p.pos) !== was) { settle(S, p); if (p.target) for (const k of options(p, S.shape).slice(0, 1)) if (!KEYS.some(x => (S.depth[x] || []).includes(id))) (S.depth[k] ||= []).push(id); } assign(S); return; }
    const p = { id: uid(), extra: [], ...v, ...(target && { target: true }) }; S.players.push(p);
    if (!target) return assign(S);
    // Transfer trafia zaraz za pierwszy skład, priorytet na czoło; dalej decydują strzałki
    const k = pos.includes(f.dataset.k) ? f.dataset.k : options(p, S.shape)[0];
    if (k) { const l = S.depth[k] ||= []; l.splice(p.prio ? 0 : Math.min(l.length, S.shape[k] || 1), 0, p.id); }
  }, id ? 'Zapisane' : target ? 'Transfer dodany do planu' : 'Zawodnik dodany');
});

// Układ sprzed wersji 4 był błędny: układamy raz od nowa, a poprzedni zostaje pod przyciskiem
const stale = D.clubs.filter(c => c.layout !== 2);
for (const c of stale) { c.layout = 2; if (c.players.length) { c.old = c.depth; c.depth = { ...c.depth }; arrange(c); } }
if (stale.length) save();
render(); auto();
if (stale.some(c => c.players.length)) toast('Zawodnicy ułożeni od nowa według swoich pozycji.');
if ('serviceWorker' in navigator) {
  // Nowa wersja włącza się sama, o ile nic akurat nie jest otwarte
  const had = !!navigator.serviceWorker.controller; let waiting = false;
  const go = () => { if (!sheet.open && !busy) location.reload(); else waiting = true; };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) go(); });
  sheet.addEventListener('close', () => { if (waiting) setTimeout(go, 300); });
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
}
