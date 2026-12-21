// Pipewise: a fictional CRM used as a Clicktour recording sandbox. In-memory state only.
const deals = [
  {
    id: 1,
    name: 'Platform rollout',
    company: 'Northwind Traders',
    value: 48000,
    stage: 'Lead',
    contact: 'Maya Patel',
  },
  {
    id: 2,
    name: 'Support add-on',
    company: 'Bluefin Labs',
    value: 9600,
    stage: 'Lead',
    contact: 'Omar Haddad',
  },
  {
    id: 3,
    name: 'Team expansion',
    company: 'Lumen & Co',
    value: 22500,
    stage: 'Qualified',
    contact: 'Sofia Rossi',
  },
  {
    id: 4,
    name: 'Data migration',
    company: 'Atlas Freight',
    value: 31000,
    stage: 'Qualified',
    contact: 'Liam Becker',
  },
  {
    id: 5,
    name: 'Annual renewal',
    company: 'Greenleaf Foods',
    value: 64000,
    stage: 'Proposal',
    contact: 'Hana Sato',
  },
  {
    id: 6,
    name: 'Pilot to production',
    company: 'Kestrel AI',
    value: 38500,
    stage: 'Proposal',
    contact: 'Noah Williams',
  },
  {
    id: 7,
    name: 'Enterprise plan',
    company: 'Orbit Media',
    value: 92000,
    stage: 'Won',
    contact: 'Ava Nguyen',
  },
  {
    id: 8,
    name: 'Onboarding package',
    company: 'Cedar Health',
    value: 12400,
    stage: 'Won',
    contact: 'Ethan Clarke',
  },
];
const STAGES = ['Lead', 'Qualified', 'Proposal', 'Won'];
let lastAdded = null;
const $ = (s) => document.querySelector(s);
const money = (n) => `$${n.toLocaleString('en-US')}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const initials = (n) =>
  n
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
const slug = (n) =>
  n
    .toLowerCase()
    .replace(/[^a-z]+/g, '.')
    .replace(/^\.|\.$/g, '');

function chart() {
  const pts = [18, 24, 22, 31, 29, 38, 35, 44, 41, 52, 49, 58];
  const w = 600,
    h = 200,
    max = 64;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * w, h - (p / max) * h]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const grid = [0.25, 0.5, 0.75]
    .map((f) => `<line x1="0" x2="${w}" y1="${h * f}" y2="${h * f}" stroke="#eef0f4"/>`)
    .join('');
  return `<svg viewBox="0 0 ${w} ${h + 4}" preserveAspectRatio="none" role="img" aria-label="Revenue trend, rising over 12 weeks">
    <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f46e5" stop-opacity=".22"/><stop offset="1" stop-color="#4f46e5" stop-opacity="0"/></linearGradient></defs>
    ${grid}<path d="${line} L${w} ${h} L0 ${h} Z" fill="url(#fill)"/>
    <path d="${line}" fill="none" stroke="#4f46e5" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}

const views = {
  dashboard: () => {
    const won = deals.filter((d) => d.stage === 'Won');
    const open = deals.filter((d) => d.stage !== 'Won');
    return `<div class="head"><div><h1>Good morning, Jane</h1><p class="sub">Here's how your pipeline looks this quarter.</p></div>
      <a class="btn primary" href="#/deals">View deals →</a></div>
    <section class="kpis">
      <div class="card kpi"><span>Revenue</span><b>${money(won.reduce((s, d) => s + d.value, 0) + 180000)}</b><span class="up">▲ 14.2% vs last quarter</span></div>
      <div class="card kpi"><span>Deals won</span><b>${won.length + 21}</b><span class="up">▲ 6 this month</span></div>
      <div class="card kpi"><span>Win rate</span><b>32%</b><span class="up">▲ 3.1 pts</span></div>
      <div class="card kpi"><span>Pipeline</span><b>${money(open.reduce((s, d) => s + d.value, 0))}</b><span class="up">${open.length} open deals</span></div>
    </section>
    <section class="grid2">
      <div class="card panel chart"><h3>Revenue, last 12 weeks</h3>${chart()}</div>
      <div class="card panel"><h3>Recent activity</h3><ul class="activity">
        <li><span class="avatar">AN</span><div>Ava Nguyen signed <b>Enterprise plan</b><small>2 hours ago</small></div></li>
        <li><span class="avatar">HS</span><div>Proposal sent to <b>Greenleaf Foods</b><small>Yesterday</small></div></li>
        <li><span class="avatar">LB</span><div>Call booked with <b>Atlas Freight</b><small>Yesterday</small></div></li>
        <li><span class="avatar">MP</span><div>New lead: <b>Northwind Traders</b><small>2 days ago</small></div></li>
      </ul></div>
    </section>`;
  },
  deals:
    () => `<div class="head"><div><h1>Deals</h1><p class="sub">${deals.length} deals · ${money(deals.reduce((s, d) => s + d.value, 0))} total</p></div>
      <button class="btn primary" id="new-deal" type="button">+ New deal</button></div>
    <div class="board">${STAGES.map((st) => {
      const list = deals.filter((d) => d.stage === st);
      return `<section class="col"><h3>${st}<span>${list.length}</span></h3>${list
        .map(
          (d) => `
        <a class="deal${d.id === lastAdded ? ' new' : ''}" href="#/deal/${d.id}"><b>${esc(d.name)}</b><small>${esc(d.company)}</small><div class="val">${money(d.value)}</div></a>`,
        )
        .join('')}</section>`;
    }).join('')}</div>`,
  deal: (id) => {
    const d = deals.find((x) => x.id === Number(id));
    if (!d) return `<h1>Deal not found</h1><p><a href="#/deals">← Back to deals</a></p>`;
    const email = `${slug(d.contact)}@${slug(d.company).split('.')[0]}.example`;
    return `<p><a href="#/deals">← Deals</a></p>
    <div class="head"><div><h1>${esc(d.name)}</h1><p class="sub">${esc(d.company)} · <span class="stage">${d.stage}</span></p></div>
      <button class="btn" type="button" id="advance" ${d.stage === 'Won' ? 'disabled' : ''}>Move to next stage →</button></div>
    <div class="detail">
      <div class="card panel"><h3>Deal summary</h3>
        <div class="row"><span>Value</span><b>${money(d.value)}</b></div>
        <div class="row"><span>Owner</span><b>Jane Cooper</b></div>
        <div class="row"><span>Expected close</span><b>Mar 14, 2027</b></div>
        <div class="row"><span>Next step</span><b>Send security questionnaire</b></div></div>
      <div class="card contact"><div class="who"><span class="avatar">${initials(d.contact)}</span><div><b>${esc(d.contact)}</b><br><small class="sub">Head of Operations</small></div></div>
        <div class="row"><span>Email</span><b class="pii">${esc(email)}</b></div>
        <div class="row"><span>Phone</span><b class="pii">+1 (555) 01${String(d.id).padStart(2, '0')}-4${d.id}82</b></div>
        <div class="row"><span>Location</span><b>Austin, TX</b></div></div>
    </div>`;
  },
  settings: (
    tab = 'profile',
  ) => `<div class="head"><div><h1>Settings</h1><p class="sub">Manage your profile, team and billing.</p></div></div>
    <div class="tabs">${['profile', 'team', 'billing'].map((t) => `<a href="#/settings/${t}" class="${t === tab ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</a>`).join('')}</div>
    ${
      tab === 'billing'
        ? `<div class="card plan"><span class="stage">Current plan</span><h2>Growth</h2><div class="price">$49<small class="sub"> / seat / month</small></div>
        <ul><li>Unlimited deals and pipelines</li><li>Email sync and reminders</li><li>5 seats, renews Jan 1, 2027</li></ul>
        <button class="btn primary" type="button">Change plan</button> <button class="btn" type="button">Download invoices</button></div>`
        : tab === 'team'
          ? `<div class="card team">${[
              ['Jane Cooper', 'Admin'],
              ['Marcus Reid', 'Sales rep'],
              ['Priya Shah', 'Sales rep'],
              ['Tom Alvarez', 'Viewer'],
            ]
              .map(([n, r]) => `<div class="row"><b>${n}</b><span>${r}</span></div>`)
              .join('')}</div>`
          : `<form class="card form" id="profile"><div class="two"><label>First name <input value="Jane"></label><label>Last name <input value="Cooper"></label></div>
        <label>Work email <input type="email" class="pii" value="jane.cooper@pipewise.example"></label>
        <label>Phone <input class="pii" value="+1 (555) 014-2290"></label>
        <label>Time zone <select><option>America/Chicago (CST)</option><option>Europe/London (GMT)</option></select></label>
        <button type="submit" class="btn primary">Save changes</button></form>`
    }`,
};

function render() {
  const [, page = 'dashboard', arg] = location.hash.split('/');
  const view = views[page] ? page : 'dashboard';
  $('#view').innerHTML = views[view](arg);
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('on', a.dataset.nav === (view === 'deal' ? 'deals' : view));
  });
  document.title = `${view[0].toUpperCase() + view.slice(1)} · Pipewise`;
  window.scrollTo(0, 0);
}

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    t.hidden = true;
  }, 3500);
}

const modal = $('#modal');
const form = $('#deal-form');
document.addEventListener('click', (e) => {
  if (e.target.closest('#new-deal')) {
    form.reset();
    modal.hidden = false;
    form.name.focus();
  }
  if (e.target.closest('#cancel') || e.target === modal) modal.hidden = true;
  if (e.target.closest('#advance')) {
    const d = deals.find((x) => x.id === Number(location.hash.split('/')[2]));
    d.stage = STAGES[STAGES.indexOf(d.stage) + 1];
    render();
    toast(`✓ Moved to ${d.stage}`);
  }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'profile') return toast('✓ Profile saved');
  const f = new FormData(form);
  const d = {
    id: deals.length + 1,
    name: f.get('name'),
    company: f.get('company'),
    value: Number(f.get('value')),
    stage: f.get('stage'),
    contact: 'Alex Morgan',
  };
  deals.push(d);
  lastAdded = d.id;
  modal.hidden = true;
  render();
  toast(`✓ “${d.name}” added to ${d.stage}`);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') modal.hidden = true;
});
window.addEventListener('hashchange', render);
if (!location.hash) location.replace('#/dashboard');
render();
