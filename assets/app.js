/* BA Compass: one script for every page. Data lives in /data/*.json. */
(function () {
  'use strict';

  // ---------- small helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  const cache = {};
  const load = name => cache[name] || (cache[name] = fetch('data/' + name + '.json').then(r => {
    if (!r.ok) throw new Error(name + ' ' + r.status);
    return r.json();
  }));
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const today = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); })();
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const days = s => Math.round((parse(s) - today) / 864e5);
  const isExternal = u => /^https?:/.test(u);
  const ext = u => isExternal(u) ? ' target="_blank" rel="noopener"' : '';

  // ---------- icons (stroke = currentColor) ----------
  const P = {
    business: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>',
    buildings: '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6M8 10h.01M16 10h.01"/>',
    grounds: '<path d="M12 3l6 8h-3l4 5H5l4-5H6z"/><path d="M12 16v5"/>',
    security: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    technology: '<rect x="4" y="4" width="16" height="6" rx="1"/><rect x="4" y="14" width="16" height="6" rx="1"/><path d="M8 7h.01M8 17h.01"/>',
    transport: '<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M8 17v3M16 17v3"/>',
    risk: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    insurance: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6a2 2 0 0 0 4 0"/>',
    law: '<path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M2 10h20L12 3z"/>',
    lounge: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1a3 3 0 0 1 0 6h-1"/><path d="M8 3v3M12 3v3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    out: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h4"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    hash: '<path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18"/>'
  };
  const icon = (k, size = 18) => '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[k] || '') + '</svg>';

  // ---------- theme: one switch, remembered on this device, used by every page ----------
  function currentTheme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function paintThemeButton() {
    const b = $('#theme'); if (!b) return;
    const dark = currentTheme() === 'dark';
    b.innerHTML = icon(dark ? 'sun' : 'moon', 20);
    b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    b.title = b.getAttribute('aria-label');
  }
  function initTheme() {
    const b = $('#theme'); if (!b) return;
    paintThemeButton();
    b.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      store.set('bac-theme', next);
      paintThemeButton();
    });
  }

  // ---------- shared renderers ----------
  function badgeFor(m) {
    if (m === 'njasbo') return '<span class="tag soft">NJASBO login may be needed</span>';
    if (m === 'homeroom') return '<span class="tag soft">Homeroom sign-in</span>';
    return '';
  }
  function eventHTML(e, B, showBuilding = true) {
    const d = parse(e.dt);
    const links = [];
    if (e.h) links.push('<a class="lk hr" href="' + esc(e.h.u) + '"' + ext(e.h.u) + '>' + icon('key', 13) + esc(e.h.n) + '</a>');
    (e.l || []).forEach(l => links.push('<a class="lk" href="' + esc(l.u) + '"' + ext(l.u) + '>' + esc(l.n) + '</a>'));
    const n = days(e.dt);
    const when = n === 0 ? '<span class="soon">Today</span>' : (n > 0 && n <= 30 ? '<span class="soon">In ' + n + ' day' + (n === 1 ? '' : 's') + '</span>' : '');
    const bld = B[e.b];
    const sub = [when, showBuilding && bld ? '<a href="building.html?b=' + e.b + '#remember">' + esc(bld.n) + '</a>' : '', e.r ? esc(e.r) : '', e.v ? '<span class="tag">Confirm the year</span>' : ''].filter(Boolean).join(' · ');
    return '<li class="ev"><div class="date" aria-hidden="true"><div class="m">' + MON[d.getMonth()] + '</div><div class="d">' + d.getDate() + '</div></div>' +
      '<div class="body"><span class="sr">' + MONTH[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() + ': </span><span class="tt">' + esc(e.t) + '</span>' +
      (sub ? '<span class="small">' + sub + '</span>' : '') + (links.length ? '<div class="links">' + links.join('') + '</div>' : '') + '</div></li>';
  }
  const byKey = list => Object.fromEntries(list.map(b => [b.k, b]));

  // ---------- home ----------
  async function home() {
    const m = today.getMonth();
    const season = m === 11 || m <= 1 ? 'Winter' : m <= 4 ? 'Spring' : m <= 7 ? 'Summer' : 'Fall';
    const focus = (m >= 10 || m <= 2) ? 'budget season' : (m >= 6 && m <= 8) ? 'year-end close and audit season' : 'a busy stretch';
    $('#kicker').textContent = season + ' · ' + focus;

    const [buildings, cal] = await Promise.all([load('buildings'), load('calendar')]);
    const B = byKey(buildings);
    const soon = cal.filter(e => { const n = days(e.dt); return n >= 0 && n <= 30; });
    const counts = {};
    soon.forEach(e => { counts[e.b] = (counts[e.b] || 0) + 1; });

    // tiles
    $('#tiles').innerHTML = buildings.map(b =>
      '<a class="tile" href="building.html?b=' + b.k + '"><span class="ico" style="background:' + b.c + '">' + icon(b.k) + '</span><span class="nm">' + esc(b.n) + '</span>' +
      (counts[b.k] ? '<span class="badge" aria-label="' + counts[b.k] + ' due in the next 30 days">' + counts[b.k] + '</span>' : '') + '</a>').join('');

    // coming up
    const next = cal.filter(e => days(e.dt) >= 0).slice(0, 8);
    $('#coming').innerHTML = next.length ? next.map(e => eventHTML(e, B)).join('') : '<li class="empty">Nothing on the calendar yet for the coming weeks.</li>';

    // map
    try {
      const [l, d] = await Promise.all(['campus-light', 'campus-dark'].map(n => fetch('assets/' + n + '.svg').then(r => r.text())));
      const inner = $('#map-inner');
      inner.innerHTML = l + d;
      inner.querySelectorAll('.pin').forEach(a => {
        const k = a.getAttribute('data-b'), n = counts[k];
        if (n) { const g = a.querySelector('.pin-n'); g.style.display = ''; g.querySelector('text').textContent = n; }
      });
      const sc = $('#map-scroll');
      if (sc.scrollWidth > sc.clientWidth) sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2;
      setTimeout(() => sc.addEventListener('scroll', () => $('#swipe').classList.add('gone'), { once: true }), 300);
    } catch (e) { $('#map-inner').innerHTML = '<p class="empty pad">The campus picture did not load. Use the list below.</p>'; }

    initSearch(buildings);
  }

  // ---------- search across resources, calendar and accounts ----------
  async function initSearch(buildings) {
    const input = $('#q'), out = $('#results');
    if (!input) return;
    const B = byKey(buildings);
    let res = [], cal = [];
    input.addEventListener('focus', async () => { if (!res.length) [res, cal] = await Promise.all([load('resources'), load('calendar')]); }, { once: true });
    let t;
    input.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(async () => {
        if (!res.length) [res, cal] = await Promise.all([load('resources'), load('calendar')]);
        const q = input.value.trim().toLowerCase();
        if (q.length < 2) { out.classList.remove('on'); out.innerHTML = ''; return; }
        const words = q.split(/\s+/);
        const hit = s => words.every(w => s.includes(w));
        const r1 = res.filter(r => hit((r.t + ' ' + r.c).toLowerCase())).slice(0, 8);
        const r2 = cal.filter(e => hit(e.t.toLowerCase())).slice(0, 4);
        const items = r1.map(r => '<li><a href="' + esc(r.u) + '"' + ext(r.u) + '><div class="t">' + esc(r.t) + '</div><div class="s">' + esc((B[r.b] || {}).n || '') + ' · ' + esc(r.c) + '</div></a></li>')
          .concat(r2.map(e => { const d = parse(e.dt); return '<li><a href="building.html?b=' + e.b + '#remember"><div class="t">' + esc(e.t) + '</div><div class="s">Due ' + MONTH[d.getMonth()] + ' ' + d.getDate() + ' · ' + esc((B[e.b] || {}).n || '') + '</div></a></li>'; }));
        items.push('<li><a href="accounts.html?q=' + encodeURIComponent(input.value.trim()) + '"><div class="t">Search the chart of accounts for “' + esc(input.value.trim()) + '”</div><div class="s">2026-27 Uniform Minimum Chart of Accounts</div></a></li>');
        out.innerHTML = '<ul>' + items.join('') + '</ul>';
        out.classList.add('on');
      }, 150);
    });
  }

  // ---------- building page ----------
  async function building() {
    const key = new URLSearchParams(location.search).get('b') || 'business';
    const [buildings, res, cal] = await Promise.all([load('buildings'), load('resources'), load('calendar')]);
    const B = byKey(buildings), b = B[key] || buildings[0];
    document.title = b.n + ' · BA Compass';
    $('#band').style.background = b.c;
    $('#band').innerHTML = '<span class="ico">' + icon(b.k, 28) + '</span><div><h1>' + esc(b.n) + '</h1><p>' + esc(b.d) + '</p></div>';

    // Use
    const mine = res.filter(r => r.b === b.k);
    const drawUse = q => {
      const words = (q || '').toLowerCase().split(/\s+/).filter(Boolean);
      const list = mine.filter(r => words.every(w => (r.t + ' ' + r.c).toLowerCase().includes(w)));
      const groups = {};
      list.forEach(r => { (groups[r.c] = groups[r.c] || []).push(r); });
      const names = Object.keys(groups).sort((a, z) => groups[z].length - groups[a].length || a.localeCompare(z));
      $('#use-list').innerHTML = list.length ? names.map(g => '<div class="group"><h3>' + esc(g) + '</h3>' + groups[g].map(r =>
        '<div class="res"><a href="' + esc(r.u) + '"' + ext(r.u) + '>' + esc(r.t) + '</a><div class="meta">' + esc(r.ty) + (r.d ? ' · ' + esc(r.d) : '') + ' ' + badgeFor(r.m) +
        (r.s === 'check' ? ' <span class="tag">Checking for a newer version</span>' : '') + '</div></div>').join('') + '</div>').join('')
        : '<p class="empty">' + (mine.length ? 'Nothing matches that. Try another word.' : 'Resources for this building are on the way.') + '</p>';
    };
    drawUse('');
    $('#use-filter').addEventListener('input', e => drawUse(e.target.value));
    $('#use-count').textContent = mine.length + ' item' + (mine.length === 1 ? '' : 's');

    // Remember
    const evs = cal.filter(e => e.b === b.k);
    const up = evs.filter(e => days(e.dt) >= 0), past = evs.filter(e => days(e.dt) < 0);
    $('#rem-list').innerHTML = (up.length ? '<ul class="list">' + up.map(e => eventHTML(e, B, false)).join('') + '</ul>' : '<p class="empty">No upcoming deadlines on the calendar for this building.</p>') +
      (past.length ? '<details><summary>Earlier this school year (' + past.length + ')</summary><ul class="list">' + past.slice().reverse().map(e => eventHTML(e, B, false)).join('') + '</ul></details>' : '');

    // Solve
    $('#solve-list').innerHTML = b.s.length ? b.s.map(c => '<div class="solve"><h3>' + esc(c.q) + '</h3><p>' + esc(c.a) + '</p><div class="links">' +
      c.l.map(l => '<a class="lk" href="' + esc(l.u) + '"' + ext(l.u) + '>' + esc(l.n) + '</a>').join('') + '</div></div>').join('') : '<p class="empty pad">Answers for this building are on the way.</p>';

    // tabs, with the choice kept in the address so it can be shared
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const show = id => {
      tabs.forEach(t => { const on = t.dataset.p === id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; });
      history.replaceState(null, '', '#' + id);
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(t.dataset.p));
      t.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); show(n.dataset.p);
      });
    });
    const h = location.hash.slice(1);
    show(['use', 'remember', 'solve'].includes(h) ? h : 'use');
  }

  // ---------- chart of accounts ----------
  // Searches each account's name and number first, then NJDOE's written definitions of its
  // object code (e.g. 731 Instructional Equipment) and function code (e.g. 262), so a word like
  // "furniture" finds the equipment lines even though no account name says "furniture".
  async function accounts() {
    const [coa, defs] = await Promise.all([load('coa'), load('coa-defs').catch(() => ({ f: {}, o: {} }))]);
    const input = $('#aq'), all = $('#all'), out = $('#alist'), count = $('#acount');
    const q0 = new URLSearchParams(location.search).get('q');
    if (q0) input.value = q0;
    const codeKeys = (code, table) => [code, code.slice(0, 2) + '0', code[0] + '00'].filter((k, i, a) => table[k] && a.indexOf(k) === i);
    const label = t => t.split('. ')[0];
    // Build each account's search text once.
    coa.forEach(c => {
      const p = c.a.split('-');
      c._t = (c.a + ' ' + c.d + ' ' + c.g).toLowerCase();
      c._o = p[3] ? codeKeys(p[3], defs.o).slice(0, 1) : [];
      c._f = p[2] ? codeKeys(p[2], defs.f).slice(0, 2) : [];
    });
    const lower = {};
    const low = (tbl, k) => (lower[tbl + k] || (lower[tbl + k] = defs[tbl][k].toLowerCase()));
    const stem = w => (w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
    // Account names and numbers match any part of a word (handy while typing); NJDOE's long
    // definitions match whole words only, plus plurals, so "chair" does not find "chairperson".
    const rx = {};
    const wordRx = w => rx[w] || (rx[w] = new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s|es)?(?![a-z0-9])'));
    const has = (text, w) => wordRx(w).test(text);
    const hl = (text, words) => {
      let h = esc(text);
      words.forEach(w => { if (w.length > 1) h = h.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>'); });
      return h;
    };
    const snippet = (text, words) => {
      const t = text.toLowerCase();
      let i = -1;
      for (const w of words) { i = t.indexOf(w); if (i >= 0) break; }
      if (i < 0) return '';
      let a = Math.max(0, t.lastIndexOf('. ', i) + 2);
      if (i - a > 140) a = t.indexOf(' ', i - 120) + 1;
      let b = t.indexOf('. ', i); b = b < 0 ? text.length : b + 1;
      if (b - i > 180) b = t.indexOf(' ', i + 160);
      return (a > 0 ? '…' : '') + hl(text.slice(a, b), words) + (b < text.length ? ' …' : '');
    };
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      const pool = all.checked ? coa : coa.filter(c => c.r);
      if (q.length < 2) { out.innerHTML = '<p class="empty">Type a word like <em>furniture</em>, <em>legal</em> or <em>natural gas</em>, or part of a number like <em>11-000-262</em>. Searches account names and NJDOE\'s definitions.</p>'; count.textContent = ''; return; }
      const words = q.split(/\s+/).map(stem);
      const hits = [];
      pool.forEach(c => {
        // Where does each word appear? 0 = account name/number, 1 = object definition, 2 = function definition
        let tier = 0, why = null, inName = 0;
        for (const w of words) {
          if (c._t.includes(w)) { inName++; continue; }
          const o = c._o.find(k => has(low('o', k), w));
          if (o) { tier = Math.max(tier, 1); why = why || { t: 'o', k: o }; continue; }
          const f = c._f.find(k => has(low('f', k), w));
          if (f) { tier = Math.max(tier, 2); if (!why || why.t !== 'o') why = { t: 'f', k: f }; continue; }
          return;
        }
        hits.push({ c, tier, why, inName });
      });
      hits.sort((x, y) => (x.tier === 0) - (y.tier === 0) ? (y.tier === 0) - (x.tier === 0) : (y.inName - x.inName) || (x.tier - y.tier));
      const byName = hits.filter(h => h.tier === 0).length, byDef = hits.length - byName;
      count.textContent = hits.length ? (byName + ' by name' + (byDef ? ', ' + byDef + ' by NJDOE definition' : '') + (hits.length > 150 ? ' · showing 150' : '')) : '';
      let shownDivider = false;
      out.innerHTML = hits.length ? hits.slice(0, 150).map(({ c, tier, why }) => {
        let pre = '';
        if (tier > 0 && !shownDivider) { shownDivider = true; pre = '<p class="acct-div">' + (byName ? 'Also matches NJDOE\'s definition of the account\'s code' : 'No account name has that word. These match NJDOE\'s definition of the account\'s code') + '</p>'; }
        const defsHTML = c._o.concat([]).map(k => '<p><b>Object ' + k + ' · ' + esc(label(defs.o[k])) + '.</b> ' + hl(defs.o[k].slice(label(defs.o[k]).length + 1).trim(), words) + '</p>').join('') +
          c._f.map(k => '<p><b>Function ' + k + ' · ' + esc(label(defs.f[k])) + '.</b> ' + hl(defs.f[k].slice(label(defs.f[k]).length + 1).trim(), words) + '</p>').join('');
        const whyHTML = why ? '<span class="why">Found in ' + (why.t === 'o' ? 'object ' : 'function ') + why.k + ' (' + esc(label(defs[why.t][why.k])) + '): ' + snippet(defs[why.t][why.k], words) + '</span>' : '';
        return pre + '<div class="acct"><span class="num">' + esc(c.a) + '</span><button class="copy" type="button" data-a="' + esc(c.a) + '">Copy</button>' +
          '<span class="ds">' + hl(c.d, words) + '</span><span class="gp">' + esc(c.g) + (c.l ? ' · Budget line ' + esc(c.l) : '') + '</span>' + whyHTML +
          (defsHTML ? '<details class="defs"><summary>NJDOE definitions</summary>' + defsHTML + '</details>' : '') + '</div>';
      }).join('')
        : '<p class="empty">Nothing in the account names or NJDOE\'s definitions has that. Try a shorter word' + (all.checked ? '.' : ', or include all district types.') + '</p>';
    };
    let t;
    input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(draw, 150); });
    all.addEventListener('change', draw);
    out.addEventListener('click', async e => {
      const b = e.target.closest('.copy'); if (!b) return;
      try { await navigator.clipboard.writeText(b.dataset.a); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1400); } catch (err) { b.textContent = 'Select it'; }
    });
    draw();
  }

  // ---------- full calendar ----------
  async function calendar() {
    const [buildings, cal] = await Promise.all([load('buildings'), load('calendar')]);
    const B = byKey(buildings);
    let pick = 'all', showPast = false;
    const used = buildings.filter(b => cal.some(e => e.b === b.k));
    $('#chips').innerHTML = '<button type="button" data-k="all" aria-pressed="true">Everything</button>' + used.map(b => '<button type="button" data-k="' + b.k + '" aria-pressed="false">' + esc(b.n) + '</button>').join('');
    const draw = () => {
      const list = cal.filter(e => (pick === 'all' || e.b === pick) && (showPast || days(e.dt) >= 0));
      let html = '', month = '';
      list.forEach(e => {
        const d = parse(e.dt), mk = MONTH[d.getMonth()] + ' ' + d.getFullYear();
        if (mk !== month) { if (month) html += '</ul>'; html += '<h2 class="month">' + mk + '</h2><ul class="list">'; month = mk; }
        html += eventHTML(e, B, pick === 'all');
      });
      $('#clist').innerHTML = html ? html + '</ul>' : '<p class="empty">Nothing here.</p>';
    };
    $('#chips').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      pick = b.dataset.k;
      document.querySelectorAll('#chips button').forEach(x => x.setAttribute('aria-pressed', x === b));
      draw();
    });
    $('#past').addEventListener('change', e => { showPast = e.target.checked; draw(); });
    draw();
  }

  // ---------- start ----------
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    const page = document.body.dataset.page;
    const run = { home, building, accounts, calendar }[page];
    if (run) run().catch(err => {
      console.error(err);
      const m = $('main');
      if (m) m.insertAdjacentHTML('afterbegin', '<p class="card pad">Something did not load. Check your connection and refresh.</p>');
    });
  });
})();
