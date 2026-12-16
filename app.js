import { firebaseConfig } from './firebase-config.js';

/* ---------- tiny helpers ---------- */
const app = document.getElementById('app');
const h = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'value') e.value = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  kids.flat(9).forEach(x => { if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(String(x))); });
  return e;
};
const ICON = {
  cup: '<path d="M17 8h1a4 4 0 010 8h-1M3 8h14v9a4 4 0 01-4 4H7a4 4 0 01-4-4V8zM6 1v3M10 1v3M14 1v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/>',
  check: '<path d="M20 6L9 17l-5-5"/>', up: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>', scan: '<path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2M7 12h10"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>'
};
const ic = (n, s = 18) => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('width', s); v.setAttribute('height', s); v.setAttribute('fill', 'none'); v.setAttribute('stroke', 'currentColor'); v.setAttribute('stroke-width', '2'); v.setAttribute('stroke-linecap', 'round'); v.setAttribute('stroke-linejoin', 'round'); v.setAttribute('aria-hidden', 'true'); v.innerHTML = ICON[n]; return v; };
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join(''); };
const genCode = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return [...a].map(x => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x % 31]).join(''); };
const money = (c, cur) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: cur || 'CAD' }).format(c / 100); } catch { return (c / 100).toFixed(2); } };
const fmtWhen = b => { const d = new Date(`${b.date}T${b.time || '00:00'}`); if (isNaN(d)) return `${b.date || ''} ${b.time || ''}`; return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) + (b.time ? ' · ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : ''); };
const sumBy = (map) => Object.entries(map).filter(([, v]) => v > 0).map(([cur, v]) => money(v, cur)).join(' + ') || money(0, 'CAD');
const avatar = (name, cls) => { let x = 0; for (const ch of name || '?') x = (x * 31 + ch.charCodeAt(0)) % 360; return h('div', { class: 'av' + (cls ? ' ' + cls : ''), style: `background:hsl(${x} 38% 38%)`, 'aria-hidden': 'true' }, (name || '?').trim().charAt(0).toUpperCase()); };
const chip = (t, k) => h('span', { class: 'chip' + (k ? ' ' + k : '') }, t);
const sid = (code, uid) => code + '_' + String(uid).replace(/[^A-Za-z0-9_-]/g, '-');
let toastT;
const toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 4500); };
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });

/* ---------- backend: Firebase (real) or demo (local) ---------- */
function demoApi() {
  const KEY = 'beansplit_demo_v1', L = new Set();
  let uid = sessionStorage.getItem('bs_uid'); if (!uid) { uid = 'u' + rnd(8); sessionStorage.setItem('bs_uid', uid); }
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const fire = () => L.forEach(f => f());
  const write = (p, v) => { const o = load(); if (v === undefined) delete o[p]; else o[p] = v; localStorage.setItem(KEY, JSON.stringify(o)); fire(); };
  const merge = (p, v) => { const o = load(); o[p] = { ...o[p], ...v }; localStorage.setItem(KEY, JSON.stringify(o)); fire(); };
  addEventListener('storage', e => { if (e.key === KEY) fire(); });
  const sub = fn => { L.add(fn); setTimeout(fn); return () => L.delete(fn); };
  return {
    demo: true, uid,
    getBill: async c => load()['bills/' + c] || null,
    onBill: (c, cb) => sub(() => cb(load()['bills/' + c] || null)),
    onSplits: (f, v, cb) => sub(() => cb(Object.entries(load()).filter(([p, d]) => p.startsWith('splits/') && d[f] === v).map(([p, d]) => ({ ...d, _id: p.slice(7) })))),
    setBill: async (c, d) => write('bills/' + c, d), updateBill: async (c, d) => merge('bills/' + c, d),
    setSplit: async (i, d) => write('splits/' + i, d), updateSplit: async (i, d) => merge('splits/' + i, d), deleteSplit: async i => write('splits/' + i, undefined),
    deleteBill: async c => write('bills/' + c, undefined)
  };
}
async function firebaseApi() {
  const V = '10.12.2', base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [A, Au, F] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
  const fapp = A.initializeApp(firebaseConfig), auth = Au.getAuth(fapp), db = F.getFirestore(fapp);
  const user = await new Promise((res, rej) => { const un = Au.onAuthStateChanged(auth, u => { if (u) { un(); res(u); } }); Au.signInAnonymously(auth).catch(rej); });
  const err = e => { console.error(e); toast('Cannot read shared data. Check Firestore rules and your connection.'); };
  return {
    demo: false, uid: user.uid,
    getBill: async c => { const s = await F.getDoc(F.doc(db, 'bills', c)); return s.exists() ? s.data() : null; },
    onBill: (c, cb) => F.onSnapshot(F.doc(db, 'bills', c), s => cb(s.exists() ? s.data() : null), err),
    onSplits: (f, v, cb) => F.onSnapshot(F.query(F.collection(db, 'splits'), F.where(f, '==', v)), s => cb(s.docs.map(d => ({ ...d.data(), _id: d.id }))), err),
    setBill: (c, d) => F.setDoc(F.doc(db, 'bills', c), d), updateBill: (c, d) => F.updateDoc(F.doc(db, 'bills', c), d),
    setSplit: (i, d) => F.setDoc(F.doc(db, 'splits', i), d), updateSplit: (i, d) => F.updateDoc(F.doc(db, 'splits', i), d), deleteSplit: i => F.deleteDoc(F.doc(db, 'splits', i)),
    deleteBill: c => F.deleteDoc(F.doc(db, 'bills', c))
  };
}

/* ---------- state ---------- */
const S = { me: { id: '', name: '' }, bills: new Map(), splits: new Map(), loaded: new Set(), mine: new Set(), watch: new Map(), lookup: {}, route: 'home', sk: null, seen: null, myStatus: new Map(), pendingJoin: null,
  draft: { shop: '', location: '', date: '', time: '', total: '', currency: 'CAD', friends: [] } };
let api, stopCam = null;

function calc(id) {
  const bill = S.bills.get(id); if (!bill || !S.splits.has(id)) return null;
  const list = S.splits.get(id).slice().sort((a, b) => (b.role === 'payer') - (a.role === 'payer') || (a.joinedAt || 0) - (b.joinedAt || 0) || a._id.localeCompare(b._id));
  const n = list.length || 1, base = Math.floor(bill.totalCents / n), rem = bill.totalCents - base * n;
  const members = list.map((s, i) => ({ s, share: base + (i < rem ? 1 : 0) }));
  const guests = members.filter(m => m.s.role !== 'payer');
  return { bill, members, guests, settled: guests.filter(m => m.s.status === 'settled'), requests: guests.filter(m => m.s.status === 'requested'),
    outstanding: guests.filter(m => m.s.status !== 'settled').reduce((t, m) => t + m.share, 0), base };
}
const payerName = c => c.members.find(m => m.s.role === 'payer')?.s.name || c.bill.payerName || 'The payer';

/* ---------- watching data ---------- */
function ensureWatch(code) {
  if (S.watch.has(code)) return;
  const u1 = api.onBill(code, b => { b ? S.bills.set(code, b) : S.bills.delete(code); changed(); });
  const u2 = api.onSplits('billId', code, l => { S.splits.set(code, l); S.loaded.add(code); changed(); });
  S.watch.set(code, [u1, u2]);
}
function lookup(code) {
  if (S.lookup[code]) return;
  S.lookup[code] = 'pending';
  api.getBill(code).then(b => { S.lookup[code] = b ? 'found' : 'missing'; changed(); }).catch(() => { S.lookup[code] = 'missing'; changed(); });
}
let raf = 0;
function changed() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; notifyDiff(); render(false); }); }

function notifyDiff() {
  if (!S.me.name) return;
  const cur = new Set(), my = new Map();
  for (const id of S.mine) {
    const c = calc(id); if (!c) continue;
    if (c.bill.payerId === S.me.id) c.requests.forEach(m => cur.add(m.s._id));
    const m = c.members.find(x => x.s.uid === S.me.id); if (m && m.s.role !== 'payer') my.set(m.s._id, { st: m.s.status, shop: c.bill.shop, payer: payerName(c), declined: m.s.declinedAt });
  }
  if (S.seen) {
    c: for (const k of cur) if (!S.seen.has(k)) { const [code] = k.split('_'); const cc = calc(code); const m = cc?.members.find(x => x.s._id === k); toast(`${m?.s.name || 'A friend'} says they settled up. Confirm it on your dashboard.`); break c; }
    for (const [k, v] of my) { const o = S.myStatus.get(k); if (o && o.st === 'requested' && v.st === 'settled') toast(`${v.payer} confirmed your payment for ${v.shop}.`); else if (o && o.st === 'requested' && v.st === 'owes' && v.declined) toast(`${v.payer} didn't confirm your payment for ${v.shop}.`); }
  }
  S.seen = cur; S.myStatus = my;
  const n = cur.size; document.title = (n ? `(${n}) ` : '') + 'Bean Split';
  const b = document.getElementById('badge'); if (b) { b.textContent = n; b.hidden = !n; }
}

/* ---------- actions ---------- */
const safe = async (fn, msg) => { try { await fn(); return true; } catch (e) { console.error(e); toast(msg || 'Could not save that. Check your connection and try again.'); return false; } };
const A = {
  async create(d) {
    let code; for (let i = 0; i < 5 && !code; i++) { const c = genCode(); if (!(await api.getBill(c))) code = c; }
    if (!code) throw new Error('no code');
    const now = Date.now();
    await api.setBill(code, { code, shop: d.shop, location: d.location, date: d.date, time: d.time, totalCents: d.totalCents, currency: d.currency, payerId: S.me.id, payerName: S.me.name, locked: false, createdAt: now });
    await api.setSplit(sid(code, S.me.id), { billId: code, uid: S.me.id, name: S.me.name, role: 'payer', status: 'payer', manual: false, joinedAt: now });
    for (const [i, n] of d.friends.entries()) { const u = 'm_' + rnd(6); await api.setSplit(sid(code, u), { billId: code, uid: u, name: n, role: 'member', status: 'owes', manual: true, joinedAt: now + i + 1 }); }
    return code;
  },
  addManual: (code, name) => safe(() => { const u = 'm_' + rnd(6); return api.setSplit(sid(code, u), { billId: code, uid: u, name, role: 'member', status: 'owes', manual: true, joinedAt: Date.now() }); }),
  remove: s => safe(() => api.deleteSplit(s._id)),
  lock: (code, v) => safe(() => api.updateBill(code, { locked: v })),
  join: async code => { S.pendingJoin = code; const ok = await safe(() => api.setSplit(sid(code, S.me.id), { billId: code, uid: S.me.id, name: S.me.name, role: 'member', status: 'owes', manual: false, joinedAt: Date.now(), requestedAt: 0, declinedAt: 0 }), "Couldn't join. The split may have been finalized."); if (ok) go('bill-' + code); },
  request: s => safe(() => api.updateSplit(s._id, { status: 'requested', requestedAt: Date.now(), declinedAt: 0 })),
  undo: s => safe(() => api.updateSplit(s._id, { status: 'owes', requestedAt: 0 })),
  confirm: s => safe(() => api.updateSplit(s._id, { status: 'settled', settledAt: Date.now() })),
  decline: s => safe(() => api.updateSplit(s._id, { status: 'owes', declinedAt: Date.now(), requestedAt: 0 })),
  reopenPay: s => safe(() => api.updateSplit(s._id, { status: 'owes', requestedAt: 0, declinedAt: 0 })),
  async del(code) { await safe(async () => { for (const s of S.splits.get(code) || []) await api.deleteSplit(s._id); await api.deleteBill(code); }); go('home'); }
};

/* ---------- routing ---------- */
function go(r) { S.route = r; try { if (location.hash.slice(1) !== r) location.hash = r; } catch { } render(true); scrollTo(0, 0); }
addEventListener('hashchange', () => { const r = location.hash.slice(1) || 'home'; if (r !== S.route) { S.route = r; render(true); } });

function render(nav) {
  renderTop();
  if (!S.me.name) return viewWelcome();
  const m = /^(home|new|join|bill)(?:-([A-Za-z0-9]+))?$/.exec(S.route) || [0, 'home'];
  const view = m[1], arg = (m[2] || '').toUpperCase();
  if (nav) { stopScan(); S.sk = null; }
  if (!nav && (view === 'new' || (view === 'join' && !arg))) return;
  if (view === 'home') app.replaceChildren(viewHome());
  else if (view === 'new') app.replaceChildren(viewNew());
  else if (view === 'join') { if (arg) { ensureWatch(arg); lookup(arg); } app.replaceChildren(viewJoin(arg)); }
  else { ensureWatch(arg); lookup(arg); if (!S.sk || S.sk.code !== arg) app.replaceChildren(buildBill(arg)); patchBill(); }
}
function renderTop() {
  const t = document.getElementById('topbar'); if (t.dataset.on === '1') return; t.dataset.on = '1';
  t.append(h('button', { class: 'brand', onclick: () => go('home') }, ic('cup', 22), 'Bean Split'), h('div', { class: 'spacer' }),
    h('button', { class: 'icon-btn', title: 'Settle-up requests', 'aria-label': 'Settle-up requests', onclick: () => go('home') }, ic('bell', 22), h('span', { class: 'badge', id: 'badge', hidden: true }, '0')),
    h('button', { class: 'btn sm primary', onclick: () => go('new') }, ic('plus', 16), 'New split'));
}

/* ---------- views ---------- */
function viewWelcome() {
  const inp = h('input', { id: 'nm', placeholder: 'e.g. Sam', maxlength: 30, autocomplete: 'given-name' });
  const submit = e => { e.preventDefault(); const n = inp.value.trim(); if (!n) return; (api.demo ? sessionStorage : localStorage).setItem('bs_name', n); S.me.name = n; start(); };
  app.replaceChildren(h('form', { class: 'card stack', onsubmit: submit }, h('h1', {}, 'Welcome to Bean Split'), h('p', { class: 'muted' }, 'Split coffee shop bills equally and settle up with friends. What should your friends call you?'),
    h('div', {}, h('label', { class: 'lbl', for: 'nm' }, 'Your name'), inp), h('button', { class: 'btn primary block', type: 'submit' }, 'Continue')));
  inp.focus();
}

function viewHome() {
  const me = S.me.id, ids = [...S.mine].filter(id => calc(id)).sort((a, b) => S.bills.get(b).createdAt - S.bills.get(a).createdAt);
  const owe = {}, owed = {}, todo = [];
  ids.forEach(id => { const c = calc(id), cur = c.bill.currency;
    if (c.bill.payerId === me) { owed[cur] = (owed[cur] || 0) + c.outstanding; c.requests.forEach(m => todo.push({ c, m })); }
    else { const m = c.members.find(x => x.s.uid === me); if (m && m.s.status !== 'settled') owe[cur] = (owe[cur] || 0) + m.share; } });
  const root = h('div', {});
  root.append(h('div', { class: 'row' }, h('div', { class: 'tile' }, h('span', { class: 'muted small' }, 'You owe'), h('b', {}, sumBy(owe))), h('div', { class: 'tile' }, h('span', { class: 'muted small' }, 'Owed to you'), h('b', {}, sumBy(owed)))));
  if (todo.length) { root.append(h('h2', {}, 'NEEDS YOUR ACTION'));
    todo.forEach(({ c, m }) => root.append(h('div', { class: 'card', style: 'margin-bottom:8px' }, h('div', { class: 'row' }, avatar(m.s.name), h('div', { class: 'grow' }, h('b', {}, m.s.name), ' says they paid you ', h('b', {}, money(m.share, c.bill.currency)), h('div', { class: 'muted small' }, c.bill.shop + ' · ' + fmtWhen(c.bill)))),
      h('div', { class: 'row', style: 'margin-top:10px' }, h('button', { class: 'btn sm primary grow', onclick: () => A.confirm(m.s) }, ic('check', 16), 'Accept'), h('button', { class: 'btn sm grow', onclick: () => A.decline(m.s) }, 'Not received'), h('button', { class: 'btn sm', onclick: () => go('bill-' + c.bill.code) }, 'Open'))))); }
  root.append(h('div', { class: 'row between' }, h('h2', {}, 'YOUR SPLITS'), h('button', { class: 'btn sm', onclick: () => go('join') }, ic('scan', 16), 'Join with code')));
  if (!ids.length) root.append(h('div', { class: 'card stack', style: 'text-align:center;padding:28px 16px' }, h('b', {}, 'No splits yet'), h('div', { class: 'muted' }, 'Start one after you pay at the counter, or join a friend\'s split with their QR code.'), h('button', { class: 'btn primary', onclick: () => go('new') }, ic('plus', 16), 'New split')));
  ids.forEach(id => { const c = calc(id), b = c.bill, isP = b.payerId === me, mm = c.members.find(x => x.s.uid === me);
    let foot; if (isP) foot = `You paid · ${c.settled.length} of ${c.guests.length} friends settled`; else foot = mm?.s.status === 'settled' ? `Settled with ${payerName(c)}` : `${payerName(c)} paid · You owe ${money(mm?.share || 0, b.currency)}`;
    const k = isP ? (c.guests.length && c.settled.length === c.guests.length ? ['All settled', 'ok'] : [b.locked ? 'Collecting' : 'Open', 'warn']) : mm?.s.status === 'settled' ? ['Settled', 'ok'] : mm?.s.status === 'requested' ? ['Awaiting confirm', 'warn'] : b.locked ? ['You owe', 'bad'] : ['Open', ''];
    root.append(h('button', { class: 'card billcard', style: 'display:block;margin-bottom:10px', onclick: () => go('bill-' + id) },
      h('div', { class: 'row between' }, h('b', {}, b.shop), chip(k[0], k[1])), h('div', { class: 'muted small' }, [b.location, fmtWhen(b)].filter(Boolean).join(' · ')),
      h('div', { class: 'row between', style: 'margin-top:10px' }, h('div', { class: 'avs' }, c.members.slice(0, 5).map(m => avatar(m.s.name)), c.members.length > 5 && h('div', { class: 'av', style: 'background:var(--chip);color:var(--ink)' }, '+' + (c.members.length - 5))), h('b', {}, money(b.totalCents, b.currency))),
      h('div', { class: 'muted small', style: 'margin-top:8px' }, foot))); });
  return root;
}

/* receipt reading: runs fully in the browser, the image is never uploaded or stored */
function parseReceipt(text) {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean), out = {};
  out.shop = (lines.find(l => /[A-Za-z]{3,}/.test(l) && !/receipt|invoice|tel|phone|www\.|http|order|server/i.test(l)) || '').replace(/[^\w &'.-]/g, '').trim();
  out.location = lines.find(l => /\d+\s+[\w. ]+\b(st|street|ave|avenue|rd|road|blvd|dr|drive|way|ln|lane|hwy|cres|ct|pl|sq)\b/i.test(l) || /[A-Z]\d[A-Z]\s?\d[A-Z]\d/.test(l) || /\b\d{5}(-\d{4})?\b/.test(l)) || '';
  const pad = n => String(n).padStart(2, '0'); let m;
  if ((m = text.match(/\b(20\d{2})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/))) out.date = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  else if ((m = text.match(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/))) { let [a, b, y] = [+m[1], +m[2], +m[3]]; if (y < 100) y += 2000; const [mo, d] = a > 12 ? [b, a] : [a, b]; out.date = `${y}-${pad(mo)}-${pad(d)}`; }
  else if ((m = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(20\d{2})\b/i))) out.date = `${m[3]}-${pad('JanFebMarAprMayJunJulAugSepOctNovDec'.toLowerCase().indexOf(m[1].toLowerCase()) / 3 + 1)}-${pad(m[2])}`;
  if ((m = text.match(/\b(\d{1,2}):([0-5]\d)(?::[0-5]\d)?\s*([AaPp])\.?[Mm]?\b/))) { let hr = +m[1] % 12; if (/p/i.test(m[3])) hr += 12; out.time = `${pad(hr)}:${m[2]}`; }
  else if ((m = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/))) out.time = `${pad(m[1])}:${m[2]}`;
  const amts = l => [...l.matchAll(/(\d{1,3}(?:,\d{3})+|\d+)[.,](\d{2})\b/g)].map(x => parseFloat(x[1].replace(/,/g, '') + '.' + x[2]));
  const tl = lines.filter(l => /total|amount due|balance|amount paid|you paid/i.test(l) && !/sub\s*-?\s*total/i.test(l)).flatMap(amts);
  const all = lines.flatMap(amts); out.total = tl.length ? Math.max(...tl) : all.length ? Math.max(...all) : 0;
  if (/€/.test(text)) out.currency = 'EUR'; else if (/£/.test(text)) out.currency = 'GBP'; else if (/₹|\bINR\b/.test(text)) out.currency = 'INR';
  return out;
}
async function readReceipt(file, setMsg, apply) {
  let url;
  try {
    setMsg('Reading the receipt on your device…');
    url = URL.createObjectURL(file); const img = new Image(); img.src = url; await img.decode();
    const sc = Math.min(1, 1800 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = img.width * sc; cv.height = img.height * sc;
    const g = cv.getContext('2d'); g.filter = 'grayscale(1) contrast(1.4)'; g.drawImage(img, 0, 0, cv.width, cv.height);
    if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
    const w = await Tesseract.createWorker('eng'); const { data } = await w.recognize(cv); await w.terminate();
    cv.width = cv.height = 0; const r = parseReceipt(data.text || '');
    const got = [r.shop, r.location, r.date, r.time, r.total].filter(Boolean).length;
    apply(r); setMsg(got ? 'Receipt read and photo discarded. Please check the details below.' : 'Could not read that photo. Please type the details.');
  } catch (e) { console.error(e); setMsg('Could not read that photo. Please type the details.'); }
  finally { if (url) URL.revokeObjectURL(url); }
}

function viewNew() {
  const d = S.draft, now = new Date(), pad = n => String(n).padStart(2, '0');
  if (!d.date) { d.date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`; d.time = `${pad(now.getHours())}:${pad(now.getMinutes())}`; }
  const f = (id, label, type, key, extra) => h('div', {}, h('label', { class: 'lbl', for: id }, label), h('input', { id, type, value: d[key], oninput: e => { d[key] = e.target.value; }, ...extra }));
  const msg = h('div', { class: 'muted small', style: 'margin-top:8px', 'aria-live': 'polite' }, 'Optional. The photo is read on your device and thrown away. It is never uploaded.');
  const fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; await readReceipt(file, t => msg.textContent = t, r => {
    if (r.shop) d.shop = r.shop; if (r.location) d.location = r.location; if (r.date) d.date = r.date; if (r.time) d.time = r.time; if (r.total) d.total = r.total.toFixed(2); if (r.currency) d.currency = r.currency;
    for (const [k, v] of Object.entries({ shop: d.shop, loc: d.location, date: d.date, time: d.time, total: d.total, cur: d.currency })) { const el = root.querySelector('#f-' + k); if (el) el.value = v; } }); } });
  const chips = h('div', { class: 'chips' }); const drawChips = () => chips.replaceChildren(...d.friends.map((n, i) => h('span', { class: 'chip' }, n, h('button', { type: 'button', 'aria-label': 'Remove ' + n, onclick: () => { d.friends.splice(i, 1); drawChips(); } }, ic('x', 14)))));
  const fin = h('input', { id: 'f-friend', placeholder: "Friend's name", maxlength: 30, autocomplete: 'off' });
  const addF = () => { const n = fin.value.trim(); if (n) { d.friends.push(n); fin.value = ''; drawChips(); } fin.focus(); };
  fin.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addF(); } });
  const create = h('button', { class: 'btn primary block', type: 'button', onclick: async () => {
    const cents = Math.round(parseFloat(String(d.total).replace(/[^0-9.]/g, '')) * 100);
    if (!(cents > 0)) return toast('Enter the bill total.');
    create.disabled = true;
    try { const code = await A.create({ shop: d.shop.trim() || 'Coffee shop', location: d.location.trim(), date: d.date, time: d.time, totalCents: cents, currency: d.currency, friends: d.friends });
      S.draft = { shop: '', location: '', date: '', time: '', total: '', currency: d.currency, friends: [] }; S.mine.add(code); go('bill-' + code);
    } catch (e) { console.error(e); toast('Could not create the split. Check your connection and try again.'); create.disabled = false; } } }, 'Create split');
  const cur = h('select', { id: 'f-cur', onchange: e => d.currency = e.target.value }, ['CAD', 'USD', 'EUR', 'GBP', 'INR', 'AUD'].map(c => h('option', { value: c, selected: c === d.currency }, c)));
  const root = h('div', { class: 'stack' }, h('h1', {}, 'New split'),
    h('label', { class: 'drop' }, fileIn, ic('up', 22), h('div', {}, h('b', {}, 'Scan or upload the bill photo')), msg),
    h('div', { class: 'card stack' }, f('f-shop', 'Coffee shop', 'text', 'shop', { placeholder: 'e.g. Blue Bottle' }), f('f-loc', 'Location', 'text', 'location', { placeholder: 'Street or area' }),
      h('div', { class: 'grid2' }, f('f-date', 'Date', 'date', 'date'), f('f-time', 'Time', 'time', 'time')),
      h('div', { class: 'grid2' }, f('f-total', 'Bill total', 'text', 'total', { inputmode: 'decimal', placeholder: '0.00' }), h('div', {}, h('label', { class: 'lbl', for: 'f-cur' }, 'Currency'), cur))),
    h('div', { class: 'card' }, h('label', { class: 'lbl', for: 'f-friend' }, 'Friends with you (optional)'), h('div', { class: 'row' }, fin, h('button', { class: 'btn', type: 'button', onclick: addF }, 'Add')), chips,
      h('div', { class: 'muted small', style: 'margin-top:8px' }, "You can also let friends scan a QR code after you create the split. You're counted automatically.")),
    create);
  drawChips(); return root;
}

function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let p = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c + 4} ${r + 4}h1v1h-1z`;
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', `0 0 ${n + 8} ${n + 8}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'QR code to join this split');
  const bg = document.createElementNS(ns, 'rect'); bg.setAttribute('width', n + 8); bg.setAttribute('height', n + 8); bg.setAttribute('fill', '#fff'); const pa = document.createElementNS(ns, 'path'); pa.setAttribute('d', p); pa.setAttribute('fill', '#2a1f19'); s.append(bg, pa); return s;
}
const inviteLink = code => location.origin.startsWith('http') ? location.origin + location.pathname + '#join-' + code : 'BEANSPLIT:' + code;

function buildBill(code) {
  const sk = { code, head: h('div'), qr: h('div'), mem: h('div'), adm: h('div') };
  const nameIn = h('input', { id: 'fname', placeholder: "Friend's name", maxlength: 30, autocomplete: 'off' });
  sk.add = h('form', { class: 'card', hidden: true, onsubmit: e => { e.preventDefault(); const n = nameIn.value.trim(); if (!n) return; nameIn.value = ''; A.addManual(code, n); } },
    h('label', { class: 'lbl', for: 'fname' }, 'Add a friend manually'), h('div', { class: 'row' }, nameIn, h('button', { class: 'btn', type: 'submit' }, 'Add')));
  sk.root = h('div', { class: 'stack' }, h('button', { class: 'btn sm', style: 'align-self:flex-start', onclick: () => go('home') }, ic('back', 16), 'All splits'), sk.head, sk.qr, sk.mem, sk.add, sk.adm);
  S.sk = sk; return sk.root;
}
let delArm = false;
function patchBill() {
  const sk = S.sk, code = sk.code, me = S.me.id, c = calc(code);
  if (!c) { sk.head.replaceChildren(h('div', { class: 'card muted' }, S.lookup[code] === 'missing' ? 'This split does not exist (any more). Check the code.' : 'Loading…')); sk.qr.replaceChildren(); sk.mem.replaceChildren(); sk.adm.replaceChildren(); sk.add.hidden = true; return; }
  const b = c.bill, isP = b.payerId === me, mine = c.members.find(m => m.s.uid === me);
  if (!isP && !mine && S.loaded.has(code) && S.pendingJoin !== code) { go('join-' + code); return; }
  const pct = c.guests.length ? Math.round(100 * c.settled.length / c.guests.length) : 0, minShare = Math.min(...c.members.map(m => m.share));
  sk.head.replaceChildren(h('div', { class: 'card' }, h('div', { class: 'row between' }, h('h1', {}, b.shop), chip(b.locked ? 'Split final' : 'Open', b.locked ? 'ok' : 'warn')),
    b.location && h('div', { class: 'muted row', style: 'gap:4px;margin-top:4px' }, ic('pin', 14), b.location), h('div', { class: 'muted' }, fmtWhen(b)), h('div', { class: 'total' }, money(b.totalCents, b.currency)),
    h('div', { class: 'muted' }, 'Paid by ', h('b', { style: 'color:var(--ink)' }, payerName(c)), ` · ${c.members.length} ${c.members.length === 1 ? 'person' : 'people'} · each ${c.members.some(m => m.share !== minShare) ? '≈ ' : ''}${money(minShare, b.currency)}`),
    c.guests.length > 0 && h('div', {}, h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` })), h('div', { class: 'muted small', style: 'margin-top:6px' }, `${c.settled.length} of ${c.guests.length} friends settled · ${money(c.outstanding, b.currency)} still owed`))));
  if (isP && !b.locked) { const link = inviteLink(code);
    sk.qr.replaceChildren(h('div', { class: 'card' }, h('div', { class: 'qrbox' }, qrSvg(link)), h('div', { class: 'code' }, code),
      h('div', { class: 'muted small', style: 'text-align:center;margin:6px 0 10px' }, 'Friends scan this QR (phone camera or the Join screen), then tap Accept.'),
      h('button', { class: 'btn sm block', onclick: async e => { try { await navigator.clipboard.writeText(link); toast('Invite link copied.'); } catch { toast(link); } } }, ic('copy', 16), 'Copy invite link'))); }
  else sk.qr.replaceChildren();
  sk.mem.replaceChildren(h('h2', {}, 'WHO ATTENDED'), h('div', { class: 'card', style: 'padding:4px 16px' }, c.members.map(m => memberRow(c, m, isP, me))));
  sk.add.hidden = !(isP && !b.locked);
  sk.adm.replaceChildren(...(isP ? [
    !b.locked ? h('div', { class: 'card stack' }, h('div', { class: 'muted small' }, 'When everyone who was there has joined, finalize the split. The amounts lock and friends can settle up.'), h('button', { class: 'btn primary block', onclick: () => A.lock(code, true) }, 'Finalize split'))
      : h('button', { class: 'btn block', disabled: c.guests.some(m => m.s.status !== 'owes'), onclick: () => A.lock(code, false) }, 'Reopen split (add or remove people)'),
    h('button', { class: 'btn block danger', onclick: e => { if (!delArm) { delArm = true; e.target.textContent = 'Tap again to delete for everyone'; setTimeout(() => { delArm = false; if (e.target.isConnected) e.target.textContent = 'Delete this split'; }, 3500); } else { delArm = false; A.del(code); } } }, 'Delete this split')] : []));
}
function memberRow(c, m, isP, me) {
  const s = m.s, b = c.bill, isMe = s.uid === me, acts = [];
  let st;
  if (s.role === 'payer') st = chip('Paid the bill', '');
  else if (s.status === 'settled') st = chip('Settled', 'ok');
  else if (s.status === 'requested') st = chip(isP ? 'Says paid' : 'Awaiting confirm', 'warn');
  else if (s.declinedAt) st = chip('Not confirmed', 'bad'); else st = chip(b.locked ? 'Owes' : 'Joined', '');
  if (s.role !== 'payer') {
    if (isMe) { if (!b.locked) acts.push(h('span', { class: 'muted small' }, 'Waiting for the payer to finalize'));
      else if (s.status === 'owes') acts.push(h('button', { class: 'btn sm primary', onclick: () => A.request(s) }, ic('check', 16), 'Settled up'));
      else if (s.status === 'requested') acts.push(h('button', { class: 'btn sm', onclick: () => A.undo(s) }, 'Undo')); }
    else if (isP) {
      if (s.status === 'requested') acts.push(h('button', { class: 'btn sm primary', onclick: () => A.confirm(s) }, 'Accept'), h('button', { class: 'btn sm', onclick: () => A.decline(s) }, 'Decline'));
      else if (s.status === 'owes' && b.locked) acts.push(h('button', { class: 'btn sm', onclick: () => A.confirm(s) }, 'Mark paid'));
      else if (s.status === 'settled') acts.push(h('button', { class: 'btn sm', onclick: () => A.reopenPay(s) }, 'Undo'));
      if (!b.locked) acts.push(h('button', { class: 'icon-btn', style: 'width:36px;height:36px', 'aria-label': 'Remove ' + s.name, onclick: () => A.remove(s) }, ic('x', 18))); } }
  return h('div', { class: 'mem', style: 'flex-wrap:wrap' }, avatar(s.name), h('div', { class: 'grow' }, h('div', {}, h('b', {}, s.name), isMe && h('span', { class: 'muted' }, ' (you)')), h('div', { class: 'muted small' }, s.role === 'payer' ? 'Organizer' : s.manual ? 'Added by payer' : 'Joined by QR')),
    h('div', { style: 'text-align:right' }, h('b', {}, money(m.share, b.currency)), h('div', {}, st)), acts.length > 0 && h('div', { class: 'row wrapf', style: 'width:100%;justify-content:flex-end;gap:8px' }, acts));
}

/* ---------- join ---------- */
const parseCode = t => { const m = /(?:join-|BEANSPLIT:)([A-Z0-9]{6})/i.exec(t || '') || /^\s*([A-Z0-9]{6})\s*$/i.exec(t || ''); return m ? m[1].toUpperCase() : null; };
function stopScan() { if (stopCam) { stopCam(); stopCam = null; } }
function viewJoin(code) {
  if (code) {
    const c = calc(code), root = h('div', { class: 'stack' }, h('h1', {}, 'Join a split'));
    if (!c) { root.append(h('div', { class: 'card muted' }, S.lookup[code] === 'missing' ? 'No split found for code ' + code + '.' : 'Looking up ' + code + '…'), h('button', { class: 'btn', onclick: () => { delete S.lookup[code]; go('join'); } }, 'Try another code')); return root; }
    const b = c.bill, joined = c.members.find(m => m.s.uid === S.me.id);
    if (joined) { queueMicrotask(() => go('bill-' + code)); return root; }
    const after = Math.floor(b.totalCents / (c.members.length + 1));
    root.append(h('div', { class: 'card' }, h('b', { style: 'font-size:20px' }, b.shop), b.location && h('div', { class: 'muted' }, b.location), h('div', { class: 'muted' }, fmtWhen(b)), h('div', { class: 'total' }, money(b.totalCents, b.currency)),
      h('div', { class: 'muted' }, `Paid by ${payerName(c)}. Currently ${c.members.length} people; if you join, each pays about `, h('b', { style: 'color:var(--ink)' }, money(after, b.currency)), '.')),
      b.locked ? h('div', { class: 'card muted' }, 'This split is already finalized. Ask ' + payerName(c) + ' to reopen it.') : h('button', { class: 'btn primary block', onclick: () => A.join(code) }, 'Accept split'));
    return root;
  }
  const inp = h('input', { id: 'jc', placeholder: 'ABC123', maxlength: 40, autocapitalize: 'characters', autocomplete: 'off', style: 'text-transform:uppercase;letter-spacing:.15em;font-weight:700' });
  const find = c => { c = parseCode(c); if (!c) return toast("That doesn't look like a Bean Split code or QR."); delete S.lookup[c]; go('join-' + c); };
  const video = h('video', { playsinline: true, muted: true, hidden: true }), vmsg = h('div', { class: 'muted small' });
  const camBtn = h('button', { class: 'btn block', type: 'button', onclick: async () => {
    if (stopCam) return stopScan();
    try { const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); video.srcObject = st; video.hidden = false; await video.play(); vmsg.textContent = 'Point the camera at the QR code.'; camBtn.lastChild.textContent = 'Stop camera';
      const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); let on = true;
      stopCam = () => { on = false; st.getTracks().forEach(t => t.stop()); video.hidden = true; vmsg.textContent = ''; camBtn.lastChild.textContent = 'Scan QR with camera'; };
      const tick = () => { if (!on) return; if (video.videoWidth) { cv.width = video.videoWidth; cv.height = video.videoHeight; g.drawImage(video, 0, 0); const r = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); const c = r && parseCode(r.data); if (c) { stopScan(); return find(c); } } requestAnimationFrame(tick); }; tick();
    } catch { vmsg.textContent = 'Camera not available. Upload a photo of the QR code instead, or type the code.'; } } }, ic('scan', 16), h('span', {}, 'Scan QR with camera'));
  const up = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const u = URL.createObjectURL(f); try { const im = new Image(); im.src = u; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const r = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height); r ? find(r.data) : toast('No QR code found in that photo.'); } catch { toast('Could not read that image.'); } finally { URL.revokeObjectURL(u); } } });
  return h('div', { class: 'stack' }, h('h1', {}, 'Join a split'), h('div', { class: 'card stack' }, camBtn, video, vmsg, h('label', { class: 'btn block' }, up, ic('up', 16), 'Upload a photo of the QR')),
    h('form', { class: 'card', onsubmit: e => { e.preventDefault(); find(inp.value); } }, h('label', { class: 'lbl', for: 'jc' }, 'Or type the 6-character code'), h('div', { class: 'row' }, inp, h('button', { class: 'btn primary', type: 'submit' }, 'Find'))));
}

/* ---------- start ---------- */
function start() {
  const b = document.getElementById('banner');
  if (api.demo) { b.hidden = false; b.textContent = 'Demo mode: add your Firebase config to share between phones. Data stays in this browser.'; }
  S.me.id = api.uid; S.route = location.hash.slice(1) || 'home';
  api.onSplits('uid', S.me.id, l => { S.mine = new Set(l.map(s => s.billId)); S.mine.forEach(ensureWatch); changed(); });
  render(true);
}
(async function boot() {
  const configured = firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('YOUR_');
  app.replaceChildren(h('div', { class: 'muted' }, 'Loading…'));
  try { api = configured ? await firebaseApi() : demoApi(); }
  catch (e) { console.error(e); api = demoApi(); toast('Could not connect to Firebase. Check firebase-config.js and that Anonymous sign-in is enabled. Using demo mode.'); }
  S.me.name = (api.demo ? sessionStorage : localStorage).getItem('bs_name') || '';
  S.me.id = api.uid;
  if (!S.me.name) { S.route = location.hash.slice(1) || 'home'; return render(true); }
  start();
})();
