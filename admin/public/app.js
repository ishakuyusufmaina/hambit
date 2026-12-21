import { initializeApp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";
import { getFirestore, doc, getDoc, collection, onSnapshot, setDoc, updateDoc, writeBatch, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";
import { STEPS, STARTS, PLAN, seed } from "./data.js";

const app = initializeApp({
  apiKey: "AIzaSyDqZUr0DPpIc745cdG_mnFi4mvIYQRi-Pk",
  authDomain: "hambit-british-academy.firebaseapp.com",
  projectId: "hambit-british-academy",
  storageBucket: "hambit-british-academy.firebasestorage.app",
  messagingSenderId: "622314502602",
  appId: "1:622314502602:web:2b76085d2d25f47978b733",
  measurementId: "G-EWJCQKC799"
});
const auth = getAuth(app), db = getFirestore(app);
const root = document.getElementById('app');

const TABS = ['Overview','Tasks','School items','Decisions','Changes','Launch checks','Plan'];
const TYPE = { 'Tasks':'task', 'School items':'need', 'Decisions':'decision', 'Changes':'change', 'Launch checks':'check' };
const WORK = ['To do','In progress','Waiting on school','Done','Blocked'];
const OPTS = { task: WORK, need: WORK, decision: ['Open','Decided'], change: ['Proposed','Approved','Declined','Done'], check: ['To do','Done'] };

let user, role, items = [], meta = { overall: 'On track' }, tab = 'Overview', filter = 'All', unsubs = [], ready = false, saved = false;

const $ = s => root.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => iso(new Date());
const fmt = s => s ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
const isDone = i => ['Done','Decided','Approved','Declined'].includes(i.status);
const late = i => i.due && !isDone(i) && i.due < today();
const byDue = (a, b) => (a.due || '9').localeCompare(b.due || '9') || a.order - b.order;
const options = (list, value) => list.map(o => `<option${o === value ? ' selected' : ''}>${o}</option>`).join('');
const fail = e => alert('Could not complete that: ' + e.message);
const itemRef = id => doc(db, 'items', id);
const projectRef = doc(db, 'meta', 'project');
const longDate = s => s ? new Date(s + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'date to be set';
const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return iso(d); };
const when = k => meta.dates?.[k] ?? (k.startsWith('from') ? STARTS[k.slice(4) - 1] : '');
const due = id => items.find(i => i.id === id)?.due;
const unsaved = () => [...root.querySelectorAll('#dates input')].filter(el => el.value !== el.defaultValue);
const KEY = { 'task-5.1': 'Stage 1: main website live', 'task-6.7': 'Stage 2 goes live', 'task-7.1': 'Four-week review' };

// Mirrors firestore.rules, which is what actually enforces access.
const can = i => role === 'mainafly'
  || (role === 'director' && (i.type === 'change' || i.who !== 'Mainafly'))
  || (role === 'school' && !i.approval && ['School','Both'].includes(i.who));

function card(i) {
  const off = can(i) ? '' : 'disabled';
  const key = f => `data-id="${esc(i.id)}" data-f="${f}"`;
  return `<article class="item${late(i) ? ' late' : ''}">
    <small>${esc(i.no)}, ${esc(i.who)}${i.due ? `, due ${fmt(i.due)}` : ''}${late(i) ? ' <b>Overdue</b>' : ''}</small>
    <p>${esc(i.title)}</p>
    <div class="row">
      <select aria-label="Status" ${key('status')} ${off}>${options(OPTS[i.type], i.status)}</select>
      
      <input class="grow" aria-label="Note" placeholder="Note" maxlength="500" ${key('note')} value="${esc(i.note)}" ${off}>
    </div></article>`;
}

function weekly() {
  const work = items.filter(i => i.type === 'task' || i.type === 'need');
  const list = a => a.slice(0, 6).map(i => `• ${i.title}${i.due ? ` (${fmt(i.due)})` : ''}`).join('\n') || '• None';
  const recent = work.filter(i => isDone(i) && i.updatedAt?.toMillis() > Date.now() - 7 * 864e5);
  const pending = work.filter(i => !isDone(i)).sort(byDue);
  return `Hambit website update, ${fmt(today())}\nStatus: ${meta.overall}\n\nDone this week:\n${list(recent)}\n\nNext:\n${list(pending.filter(i => i.type === 'task'))}\n\nNeeded from the school:\n${list(pending.filter(i => i.type === 'need'))}\n\nRisks to dates:\n${list(pending.filter(i => late(i) || i.status === 'Blocked'))}`;
}

function overview() {
  const launch = items.find(i => i.id === 'task-5.1')?.due;
  const days = Math.round((new Date(launch + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
  const soon = iso(new Date(Date.now() + 7 * 864e5));
  const next = items.filter(i => i.due && !isDone(i) && i.due <= soon).sort(byDue);
  const steps = STEPS.map((name, n) => {
    const t = items.filter(i => i.type === 'task' && i.no.startsWith(`${n + 1}.`));
    const dates = t.map(i => i.due).filter(Boolean).sort();
    const done = t.filter(isDone).length;
    const range = [...new Set([fmt(when(`from${n + 1}`)), fmt(when(`to${n + 1}`) || dates.at(-1))])].filter(Boolean).join(' to ');
    return `<div class="step"><span>${n + 1}. ${name}<br><small>${range}</small></span>
      <span>${done} of ${t.length}</span><progress aria-label="${name}" max="${t.length || 1}" value="${done}"></progress></div>`;
  }).join('');
  return `<p class="lead">${days > 0 ? `${days} days until the main website goes live on ${fmt(launch)}.` : `Main website launch date: ${fmt(launch) || 'not set'}.`}</p>
    <label>Overall status <select id="overall" ${role === 'mainafly' ? '' : 'disabled'}>${options(['On track','At risk','Delayed'], meta.overall)}</select></label>
    <h2>Progress</h2>${steps}
    <h2>Overdue and due within 7 days</h2>${next.map(card).join('') || '<p>Nothing due.</p>'}
    <h2>Thursday update</h2><textarea id="msg" rows="10" aria-label="Weekly update">${esc(weekly())}</textarea>
    <div class="row"><button data-a="copy">Copy update</button><button data-a="wa">Send on WhatsApp</button></div>`;
}

function listView() {
  const type = TYPE[tab];
  const shown = items.filter(i => i.type === type && (filter === 'All' || i.status === filter)).sort((a, b) => a.order - b.order);
  let body = type === 'task'
    ? STEPS.map((name, n) => {
        const g = shown.filter(i => i.no.startsWith(`${n + 1}.`));
        return g.length ? `<h2>${n + 1}. ${name}</h2>${g.map(card).join('')}` : '';
      }).join('')
    : shown.map(card).join('');
  const tip = type === 'need' ? '<p>Send photos on WhatsApp as a “Document” so they keep full quality.</p>' : '';
  const add = type === 'change' && role === 'mainafly' ? `<h2>New change request</h2><form id="change" class="box">
    <input name="title" placeholder="What is the change?" required>
    <input name="cost" placeholder="Cost in naira" required>
    <input name="impact" placeholder="Effect on dates" required>
    <button>Add request</button></form>` : '';
  return `<label>Show <select id="filter">${options(['All', ...OPTS[type]], filter)}</select></label>${tip}
    ${body || '<p>Nothing to show.</p>'}${add}`;
}

function datesView() {
  const box = (label, attr, value) => `<label class="date"><span>${label}</span><input type="date" ${attr} value="${esc(value)}"></label>`;
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const item = i => box(KEY[i.id] ?? `${esc(i.no)}. ${esc(i.title)}`, `data-item="${esc(i.id)}"`, i.due);
  const group = (id, title, body, open) => body ? `<details id="${id}"${open ? ' open' : ''}><summary>${title}</summary>${body}</details>` : '';
  const steps = STEPS.map((name, n) => `<h3>${n + 1}. ${name}</h3>${box('Starts', `data-meta="from${n + 1}"`, when(`from${n + 1}`))}${box('Ends (blank follows the last task)', `data-meta="to${n + 1}"`, when(`to${n + 1}`))}`).join('');
  const groups = [['task', 'Task dates'], ['need', 'School item dates'], ['decision', 'Decision dates'], ['check', 'Launch check dates'], ['change', 'Change request dates']]
    .map(([type, title]) => group(`g-${type}`, title, sorted.filter(i => i.type === type && !KEY[i.id]).map(item).join(''))).join('');
  return `<form id="dates">${group('g-key', 'Key dates', sorted.filter(i => KEY[i.id]).map(item).join(''), true)}
    ${group('g-steps', 'Step dates', steps)}${groups}<button class="save">${saved ? 'Saved' : 'Save dates'}</button></form>
    <h2>Move dates after a delay</h2><div class="row">
    <label>From <input type="date" id="from" value="${today()}"></label>
    <label>Days <input type="number" id="days" min="1" value="1"></label>
    <button data-a="shift">Move dates</button></div>`;
}

function render() {
  if (!user) {
    root.innerHTML = `<form id="login" class="login"><h1>Hambit British Academy</h1><p>Website project tracker</p>
      <input name="email" type="email" aria-label="Email" placeholder="Email" autocomplete="username" required>
      <input name="password" type="password" aria-label="Password" placeholder="Password" autocomplete="current-password" required>
      <button>Sign in</button><button type="button" class="link" data-a="reset">Reset password</button>
      <p id="err" role="alert"></p></form>`;
    return;
  }
  if (!role) {
    root.innerHTML = `<main><h1>No project access yet</h1><p>Send this user ID to Mainafly to be added:</p>
      <code>${esc(user.uid)}</code><p><button data-a="out">Sign out</button></p></main>`;
    return;
  }
  if (tab === 'Dates' && unsaved().length) return;
  const sections = Object.fromEntries([...root.querySelectorAll('details')].map(d => [d.id, d.open]));
  const focused = { ...document.activeElement?.dataset };
  let view;
  if (tab === 'Plan') {
    const launch = due('task-5.1') ?? '2027-01-21';
    view = PLAN(longDate(launch), longDate(due('task-6.7') ?? '2027-02-25'), longDate(launch && addDays(launch, 30)));
  }
  else if (!ready) view = '<p>Loading…</p>';
  else if (!items.length) view = role === 'mainafly'
    ? '<p>The database is empty.</p><button data-a="seed">Load the project plan</button>'
    : '<p>Mainafly has not loaded the plan yet.</p>';
  else view = tab === 'Overview' ? overview() : tab === 'Dates' ? datesView() : listView();
  root.innerHTML = `<header><h1>Hambit British Academy</h1><button data-a="out">Sign out</button><p>Website project tracker, signed in as ${esc(role)}</p></header>
    <nav>${(role === 'mainafly' ? [TABS[0], 'Dates', ...TABS.slice(1)] : TABS).map(t => `<button data-tab="${t}"${t === tab ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</nav><main>${view}</main>`;
  root.querySelectorAll('details').forEach(d => { if (d.id in sections) d.open = sections[d.id]; });
  if (focused.id) $(`[data-id="${focused.id}"][data-f="${focused.f}"]`)?.focus();
}

root.addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target, f = Object.fromEntries(new FormData(form));
  if (form.getAttribute('id') === 'login') {
    signInWithEmailAndPassword(auth, f.email, f.password)
      .catch(() => $('#err').textContent = 'Sign-in failed. Check your email, password and connection.');
    return;
  }
  if (form.getAttribute('id') === 'dates') {
    const batch = writeBatch(db), dates = {};
    unsaved().forEach(el => {
      if (el.dataset.item) batch.update(itemRef(el.dataset.item), { due: el.value });
      else dates[el.dataset.meta] = el.value;
      el.defaultValue = el.value;
    });
    if (Object.keys(dates).length) batch.set(projectRef, { dates }, { merge: true });
    saved = true;
    form.querySelector('button').textContent = 'Saved';
    batch.commit().catch(fail);
    return;
  }
  const order = Date.now();
  setDoc(itemRef(`change-${order}`), { type: 'change', no: 'Change', who: 'Director', due: '', note: '', status: 'Proposed', approval: true, order,
    title: `${f.title}. Cost: ₦${f.cost}. Effect on dates: ${f.impact}` }).catch(fail);
  form.reset();
});

root.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'filter') { filter = el.value; render(); }
  else if (el.id === 'overall') setDoc(projectRef, { overall: el.value }, { merge: true }).catch(fail);
  else if (el.dataset.f) updateDoc(itemRef(el.dataset.id), { [el.dataset.f]: el.value, updatedAt: serverTimestamp(), updatedBy: user.uid }).catch(fail);
});

root.addEventListener('input', e => {
  if (e.target.closest('#dates')) { saved = false; $('#dates button').textContent = 'Save dates'; }
});

root.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { a, tab: t } = b.dataset;
  if (t && t !== tab) {
    if (tab === 'Dates' && unsaved().length && !confirm('Discard unsaved date changes?')) return;
    tab = t; filter = 'All'; saved = false; render();
  }
  if (a === 'out') signOut(auth);
  if (a === 'reset') {
    const email = $('[name=email]').value;
    if (!email) { $('#err').textContent = 'Enter your email first.'; return; }
    sendPasswordResetEmail(auth, email).then(() => $('#err').textContent = 'If that account exists, a reset email is on its way.').catch(fail);
  }
  if (a === 'copy') navigator.clipboard.writeText($('#msg').value).then(() => b.textContent = 'Copied').catch(fail);
  if (a === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent($('#msg').value), '_blank', 'noopener');
  if (a === 'seed') {
    const batch = writeBatch(db);
    seed().forEach(({ id, ...data }) => batch.set(itemRef(id), data));
    batch.set(projectRef, { overall: 'On track' }, { merge: true });
    batch.commit().catch(fail);
  }
  if (a === 'shift') {
    const from = $('#from').value, n = Number($('#days').value);
    if (!from || !Number.isInteger(n) || n < 1) return alert('Enter a date and a whole number of days.');
    if (unsaved().length) return alert('Save your date changes first.');
    const moving = items.filter(i => i.due && i.due >= from && !isDone(i));
    if (!confirm(`Move ${moving.length} unfinished dates, and later step dates, by ${n} day(s)?`)) return;
    const batch = writeBatch(db), dates = {};
    moving.forEach(i => batch.update(itemRef(i.id), { due: addDays(i.due, n) }));
    STEPS.forEach((_, s) => [`from${s + 1}`, `to${s + 1}`].forEach(k => {
      if (when(k) && when(k) >= from) dates[k] = addDays(when(k), n);
    }));
    if (Object.keys(dates).length) batch.set(projectRef, { dates }, { merge: true });
    batch.commit().catch(fail);
  }
});

onAuthStateChanged(auth, async u => {
  unsubs.forEach(stop => stop());
  unsubs = []; user = u; role = null; items = []; ready = false; tab = 'Overview'; meta = { overall: 'On track' };
  if (u) {
    root.innerHTML = '<main>Loading…</main>';
    try { role = (await getDoc(doc(db, 'members', u.uid))).data()?.role; } catch (e) { fail(e); }
  }
  if (role) unsubs = [
    onSnapshot(collection(db, 'items'), s => {
      items = s.docs.map(d => ({ id: d.id, ...d.data() }));
      ready = !(s.empty && s.metadata.fromCache);
      render();
    }, fail),
    onSnapshot(projectRef, s => { if (s.exists()) meta = { overall: 'On track', ...s.data() }; render(); }, fail)
  ];
  render();
});
