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

  // ---------- state aid estimator ----------
  // Same math as the "Elmwood Park State Aid Model FY24-FY28" sheet (Belleville FY28 tab):
  // SFRA adequacy budget minus local fair share, plus special ed, security and transportation
  // categorical aid, then the +6% / -3% aid limit against last year's K-12 aid.
  async function stateaid() {
    const C = await load('stateaid');
    const KEY = 'bac-stateaid';
    const SECTIONS = [
      { id: 'notice', n: 1, t: 'Your 2026-27 state aid notice', src: 'The projected state aid notice NJDOE posted in March 2026', link: [C.links.notice, 'School Aid notices in Homeroom'],
        groups: [
          { h: 'District', f: [
            ['dist', 'District name', 'Optional. Shows on your results.', 'text', false],
            ['gca', 'Geographic cost adjustment', 'Your county\'s factor, printed on the notice (Bergen 1.0051, Essex 1.0237).', 'dec', true] ] },
          { h: 'October resident enrollment (page ENR)', note: 'The notice lists six October counts, newest first. Enter the five newest (October 2025 back to October 2021).', f: [
            ['oct25', 'October 2025', 'Line A on the notice', 'num', true],
            ['oct24', 'October 2024', 'Line B', 'num', true],
            ['oct23', 'October 2023', 'Line C', 'num', true],
            ['oct22', 'October 2022', 'Line D', 'num', true],
            ['oct21', 'October 2021', 'Line E', 'num', true] ] },
          { h: 'Wealth (page EQA)', note: 'The notice shows three years of each. Enter the two most recent.', f: [
            ['ev24', 'Equalized valuation, 2024', 'Middle year on the notice', 'money', true],
            ['ev25', 'Equalized valuation, 2025', 'Most recent year on the notice', 'money', true],
            ['inc22', 'District income, 2022', 'Middle year on the notice', 'money', true],
            ['inc23', 'District income, 2023', 'Most recent year on the notice', 'money', true] ] },
          { h: 'Transportation (page TRN)', note: 'Held at this year\'s counts.', f: [
            ['trR', 'Regular pupils eligible', '', 'num', true],
            ['trRd', 'Regular average distance (miles)', '', 'dec', true],
            ['trS', 'Special ed pupils eligible', '', 'num', true],
            ['trSd', 'Special ed average distance (miles)', '', 'dec', true] ] },
          { h: 'Aid this year', f: [
            ['prior', '2026-27 K-12 formula aid', 'Total K-12 aid on the notice: equalization + special ed + security + transportation, after the limit. Next year\'s +6% / -3% limit is measured from this.', 'money', true],
            ['pea', 'Preschool education aid', 'Optional. Held flat.', 'money', false],
            ['sda', 'SDA debt service assessment', 'Optional. Held flat and subtracted.', 'money', false],
            ['dsa', 'Debt service aid', 'Optional. Held flat.', 'money', false] ] }
        ] },
      { id: 'assa', n: 2, t: 'Your October 15, 2026 ASSA', src: 'The ASSA summary printout (resident counts, not received or sent)', link: [C.links.assa, 'ASSA in Homeroom'],
        groups: [
          { h: 'Resident enrollment', f: [
            ['oct26', 'Total resident enrollment', 'The October count the notice uses: K-12 regular plus special ed. Leave out pre-K.', 'num', true],
            ['k5', 'K-5 residents', 'K + grades 1-5 + SP ED ELEMENTARY', 'num', true],
            ['m68', '6-8 residents', 'Grades 6-8 + SP ED MIDDLE', 'num', true],
            ['h912', '9-12 residents', 'Grades 9-12 + SP ED HIGH', 'num', true] ] },
          { h: 'Low income (Resident Low INC column)', note: 'This column already includes English learners who are low income.', f: [
            ['li5', 'K-5 low income', '', 'num', true],
            ['li68', '6-8 low income', '', 'num', true],
            ['li912', '9-12 low income', '', 'num', true],
            ['liTot', 'Total resident low income', 'The total of the column', 'num', true] ] },
          { h: 'English learners who are low income (RES LIEP LOW INC)', f: [
            ['ll5', 'K-5', '', 'num', true], ['ll68', '6-8', '', 'num', true], ['ll912', '9-12', '', 'num', true] ] },
          { h: 'English learners who are not low income (RES LIEP NOT LOW)', f: [
            ['ln5', 'K-5', '', 'num', true], ['ln68', '6-8', '', 'num', true], ['ln912', '9-12', '', 'num', true] ] },
          { h: 'Special education', f: [
            ['sped', 'Special ed residents', 'Special ed resident subtotal', 'num', true],
            ['speech', 'Speech-only residents', 'Speech only line', 'num', true] ] }
        ] },
      { id: 'tax', n: 3, t: 'One number from the state', src: 'NJ Division of Taxation, Table of Equalized Valuations 2026', link: [C.links.tev, 'Open the 2026 table (PDF)'],
        groups: [ { h: 'Equalized valuation', note: 'Find your municipality (or add up your sending municipalities for a regional district).', f: [
          ['ev26', 'Equalized valuation, 2026', '', 'money', true] ] } ] },
      { id: 'assume', n: 4, t: 'Assumptions', src: 'Filled in for you. Change them to try a what-if.', open: false,
        groups: [ { h: 'For 2027-28', f: [
          ['costGrowth', 'Cost growth on all per-pupil rates (%)', '2026-27 rates rose 3.6%.', 'pct', true],
          ['incGrowth', 'Growth in district income, 2023 to 2024 (%)', '2024 income is not published yet.', 'pct', true],
          ['lfsGrowth', 'Growth in the statewide local fair share (%)', 'The state resets its wealth multipliers each year. This is the biggest unknown: higher means less aid. 0.3% repeats last year.', 'pct', true],
          ['maxInc', 'Maximum aid increase (%)', '2025-26 and 2026-27 both used 6%.', 'pct', true],
          ['maxRed', 'Maximum aid reduction (%)', '2025-26 and 2026-27 both used 3%.', 'pct', true] ] } ] }
    ];
    const FIELDS = {};
    SECTIONS.forEach(s => s.groups.forEach(g => g.f.forEach(f => { FIELDS[f[0]] = { key: f[0], label: f[1], help: f[2], type: f[3], req: f[4], sec: s.id }; })));

    let vals = {};
    try { vals = JSON.parse(store.get(KEY) || '{}') || {}; } catch (e) { vals = {}; }
    Object.keys(C.defaults).forEach(k => { if (vals[k] == null || vals[k] === '') vals[k] = String(C.defaults[k]); });
    const save = () => store.set(KEY, JSON.stringify(vals));
    const num = v => { if (v == null) return NaN; const t = String(v).replace(/[$,%\s]/g, ''); return t === '' ? NaN : Number(t); };
    const money = n => (n < 0 ? '(' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US') + (n < 0 ? ')' : '');
    const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
    const pct = (n, d = 1) => (n * 100).toFixed(d) + '%';
    const int = n => Math.round(n).toLocaleString('en-US');
    const R = Math.round;
    const show = (k, v) => {
      const f = FIELDS[k]; const n = num(v);
      if (v == null || v === '') return '';
      if (f.type === 'text' || isNaN(n)) return v;
      if (f.type === 'money') return n.toLocaleString('en-US', { maximumFractionDigits: 0 });
      if (f.type === 'num') return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
      return String(n);
    };

    // ----- render the form -----
    const form = $('#saform');
    form.innerHTML = SECTIONS.map(s => '<details class="card sa-sec" id="sec-' + s.id + '"' + (s.open === false ? '' : ' open') + '>' +
      '<summary><span class="sa-n">' + s.n + '</span><span class="sa-st"><span class="sa-t">' + esc(s.t) + '</span><span class="sa-src">' + esc(s.src) + '</span></span><span class="sa-done" data-sec="' + s.id + '"></span></summary>' +
      '<div class="sa-body">' + (s.link ? '<a class="lk" href="' + esc(s.link[0]) + '" target="_blank" rel="noopener">' + esc(s.link[1]) + '</a>' : '') +
      s.groups.map(g => '<fieldset class="sa-g"><legend>' + esc(g.h) + '</legend>' + (g.note ? '<p class="small sa-note">' + esc(g.note) + '</p>' : '') +
        '<div class="sa-grid' + (g.f.length === 3 ? ' three' : '') + '">' + g.f.map(f => {
          const k = f[0], t = f[3];
          const mode = t === 'text' ? 'text' : (t === 'num' || t === 'money') ? 'decimal' : 'decimal';
          return '<label class="sa-f' + (t === 'text' || f[2].length > 60 ? ' wide' : '') + '" for="f-' + k + '"><span class="sa-l">' + esc(f[1]) + (f[4] ? '' : ' <span class="opt">optional</span>') + '</span>' +
            '<span class="sa-in' + (t === 'money' ? ' cur' : t === 'pct' ? ' per' : '') + '"><input id="f-' + k + '" name="' + k + '" inputmode="' + mode + '" value="' + esc(show(k, vals[k])) + '"' + (t === 'text' ? '' : ' enterkeyhint="next"') + '></span>' +
            (f[2] ? '<span class="sa-h">' + esc(f[2].replace(/^Optional\. ?/, '')) + '</span>' : '') + '</label>';
        }).join('') + '</div></fieldset>').join('') +
      (s.id === 'assume' ? '<button type="button" class="sa-btn ghost" id="sareset">Put the assumptions back</button>' : '') +
      '</div></details>').join('');

    // ----- the formula -----
    function compute(v) {
      const g = k => num(v[k]);
      const missing = Object.values(FIELDS).filter(f => f.req && isNaN(g(f.key)));
      const r = { missing };
      if (missing.length) return r;
      const cg = g('costGrowth') / 100, up = x => x * (1 + cg);
      const gca = g('gca');
      const rate = { base: R(up(C.fy27.base)), sped: R(up(C.fy27.sped)), speech: R(up(C.fy27.speech)), secPP: R(up(C.fy27.secPP)), secLI: R(up(C.fy27.secLI) * 100) / 100,
        trRegPP: R(up(C.fy27.trRegPP) * 100) / 100, trRegMile: R(up(C.fy27.trRegMile) * 100) / 100, trSpPP: R(up(C.fy27.trSpPP) * 100) / 100, trSpMile: R(up(C.fy27.trSpMile) * 100) / 100 };
      const adj = (1 + g('lfsGrowth') / 100) / (1 + C.defaults.lfsGrowth / 100);
      const propMult = C.fy28.propMult * adj, incMult = C.fy28.incMult * adj;
      // enrollment growth: newest three Octobers vs the three before, cube root
      const growth = Math.pow((g('oct26') + g('oct25') + g('oct24')) / (g('oct23') + g('oct22') + g('oct21')), 1 / 3) - 1;
      const G = x => R(x * (1 + growth));
      const fte = G(g('oct26'));
      const Q = [G(g('k5')), G(g('m68')), G(g('h912'))];
      const T = [G(g('li5') - g('ll5')), G(g('li68') - g('ll68')), G(g('li912') - g('ll912'))];
      const U = [G(g('ln5')), G(g('ln68')), G(g('ln912'))];
      const V = [G(g('ll5')), G(g('ll68')), G(g('ll912'))];
      const conc = R(g('liTot') / g('oct26') * 1e6) / 1e6;
      const arw = R((conc <= 0.2 ? 0.47 : conc >= 0.6 ? 0.57 : 0.47 + (conc - 0.2) / 0.4 * 0.1) * 1e5) / 1e5;
      const GW = [1, 1.04, 1.15];
      const S = R(Q[0]) + R(Q[1] * 1.04) + R(Q[2] * 1.15);
      const W = GW.reduce((a, w, i) => a + R(T[i] * w * arw), 0);
      const X = GW.reduce((a, w, i) => a + R(U[i] * w * 0.5), 0);
      const Y = GW.reduce((a, w, i) => a + R(V[i] * w * (arw + 0.125)), 0);
      const Z = S + W + X + Y;
      const sped = G(g('sped')), speech = G(g('speech'));
      const bg = rate.base * gca;
      const adeq = { base: R(bg * S), atrisk: R(bg * W), lep: R(bg * X), combo: R(bg * Y), sped: R(rate.sped * gca * sped * 2 / 3), speech: R(rate.speech * gca * speech) };
      const M = adeq.base + adeq.atrisk + adeq.lep + adeq.combo + adeq.sped + adeq.speech;
      const inc24 = R(g('inc23') * (1 + g('incGrowth') / 100));
      const N = R((g('ev24') + g('ev25') + g('ev26')) / 3);
      const O = R((g('inc22') + g('inc23') + inc24) / 3);
      const P1 = R(N * propMult / 2), P2 = R(O * incMult / 2), P = P1 + P2;
      const eq = Math.max(0, M - P);
      const spedCat = R(rate.sped * gca * sped / 3);
      const lowCount = T[0] + T[1] + T[2] + V[0] + V[1] + V[2];
      const secLIused = conc >= 0.4 ? rate.secLI : rate.secLI * conc / 0.4;
      const security = R((R(rate.secPP * fte) + R(lowCount * secLIused)) * gca);
      const transport = R(rate.trRegPP * g('trR')) + R(rate.trRegMile * g('trR') * g('trRd')) + R(rate.trSpPP * g('trS')) + R(rate.trSpMile * g('trS') * g('trSd'));
      const uncapped = eq + spedCat + security + transport;
      const prior = g('prior'), maxInc = g('maxInc') / 100, maxRed = g('maxRed') / 100;
      const change = uncapped - prior;
      const idx = uncapped > 0 ? (change > 0 ? 1 + Math.min(0, prior * maxInc - change) / uncapped : 1 + Math.max(0, -prior * maxRed - change) / uncapped) : 1;
      const k12 = R(uncapped * idx);
      const limit = change > prior * maxInc ? 'cap' : change < -prior * maxRed ? 'floor' : 'none';
      const opt = k => (isNaN(g(k)) ? 0 : g(k));
      const total = k12 + opt('pea') - opt('sda') + opt('dsa');
      const priorTotal = prior + opt('pea') - opt('sda') + opt('dsa');
      Object.assign(r, { rate, gca, propMult, incMult, growth, fte, Q, T, U, V, conc, arw, S, W, X, Y, Z, sped, speech, adeq, M, inc24, N, O, P1, P2, P, eq, spedCat, lowCount, secLIused, security, transport,
        uncapped, prior, change, idx, k12, limit, total, priorTotal, maxInc, maxRed, ceiling: R(prior * (1 + maxInc)), floor: R(prior * (1 - maxRed)), pea: opt('pea'), sda: opt('sda'), dsa: opt('dsa') });
      return r;
    }

    // ----- results -----
    const steps = $('#sasteps'), out = $('#saresult');
    function progress(res) {
      const bySec = {};
      Object.values(FIELDS).forEach(f => { if (!f.req) return; const b = bySec[f.sec] || (bySec[f.sec] = { n: 0, ok: 0 }); b.n++; if (!isNaN(num(vals[f.key]))) b.ok++; });
      steps.innerHTML = SECTIONS.map(s => { const b = bySec[s.id] || { n: 0, ok: 0 }; const done = b.ok === b.n;
        return '<a class="sa-step' + (done ? ' done' : '') + '" href="#sec-' + s.id + '"><span class="sa-n">' + (done ? '✓' : s.n) + '</span><span>' + esc(s.t.replace('Your ', '').replace('One number from the state', 'State table')) + '<br><span class="small">' + b.ok + ' of ' + b.n + '</span></span></a>'; }).join('') +
        '<a class="sa-step res' + (res.missing.length ? '' : ' done') + '" href="#saresult"><span class="sa-n">$</span><span>Estimate<br><span class="small">' + (res.missing.length ? res.missing.length + ' to go' : 'Ready') + '</span></span></a>';
      document.querySelectorAll('.sa-done').forEach(el => { const b = bySec[el.dataset.sec] || { n: 0, ok: 0 }; el.textContent = b.ok === b.n ? 'Done' : b.ok + '/' + b.n; el.classList.toggle('ok', b.ok === b.n); });
    }
    function line(label, value, sub, cls) { return '<div class="sa-line' + (cls ? ' ' + cls : '') + '"><span>' + label + (sub ? '<span class="small"> ' + sub + '</span>' : '') + '</span><span class="v">' + value + '</span></div>'; }
    function render() {
      const r = compute(vals);
      progress(r);
      if (r.missing.length) {
        const next = r.missing.slice(0, 4).map(f => '<a href="#f-' + f.key + '" data-go="' + f.key + '">' + esc(f.label) + '</a>').join(', ');
        out.innerHTML = '<div class="row-head"><h2>Your 2027-28 estimate</h2></div><p class="empty" style="margin:0">' + r.missing.length + ' more number' + (r.missing.length === 1 ? '' : 's') + ' to go. Next: ' + next + (r.missing.length > 4 ? ' …' : '') + '</p>';
        return;
      }
      const name = vals.dist ? esc(vals.dist) : 'Your district';
      const chg = r.k12 - r.prior, chgP = r.prior ? chg / r.prior : 0;
      const lim = r.limit === 'cap' ? '<span class="tag">Capped at +' + pct(r.maxInc, 0) + '</span> The formula says ' + money(r.uncapped) + ', but the cap holds you to ' + money(r.k12) + '.'
        : r.limit === 'floor' ? '<span class="tag">Held up by the −' + pct(r.maxRed, 0) + ' floor</span> The formula says ' + money(r.uncapped) + ', but the most you can lose is ' + pct(r.maxRed, 0) + '.'
        : '<span class="tag soft">Within the limits</span> You get the full formula amount.';
      out.innerHTML =
        '<div class="row-head"><h2>' + name + ', 2027-28 estimate</h2><button type="button" class="copy" id="sacopy">Copy</button></div>' +
        '<div class="sa-big"><span class="small">K-12 formula aid</span><span class="amt">' + money(r.k12) + '</span><span class="chg ' + (chg >= 0 ? 'up' : 'down') + '">' + signed(chg) + ' (' + (chgP >= 0 ? '+' : '') + pct(chgP) + ') vs 2026-27</span></div>' +
        '<p class="sa-lim">' + lim + '</p>' +
        '<div class="sa-lines">' +
        line('Equalization aid', money(r.eq), 'adequacy budget minus local fair share') +
        line('Special education categorical', money(r.spedCat)) +
        line('Security aid', money(r.security)) +
        line('Transportation aid', money(r.transport)) +
        line('Formula aid before the limit', money(r.uncapped), '', 'sum') +
        line(r.limit === 'cap' ? 'Withheld by the cap' : r.limit === 'floor' ? 'Added by the floor' : 'Limit adjustment', signed(r.k12 - r.uncapped)) +
        line('K-12 formula aid', money(r.k12), '', 'sum') +
        (r.pea || r.sda || r.dsa ? line('Preschool education aid', money(r.pea), 'held flat') + line('SDA assessment', money(-r.sda), 'held flat') + line('Debt service aid', money(r.dsa), 'held flat') + line('Total aid', money(r.total), signed(r.total - r.priorTotal) + ' vs 2026-27', 'sum') : '') +
        '</div>' +
        '<p class="small" style="margin:10px 0 0">Range the limits allow: ' + money(r.floor) + ' to ' + money(r.ceiling) + '.</p>' +
        '<details class="sa-math"><summary>Show the math</summary>' +
        '<h3>Enrollment</h3>' +
        line('Growth rate', pct(r.growth, 4), 'cube root of (Oct 2024-26 ÷ Oct 2021-23), minus 1') +
        line('Projected resident enrollment', int(r.fte), 'Oct 2026 × (1 + growth)') +
        line('Projected K-5 / 6-8 / 9-12', r.Q.map(int).join(' / ')) +
        line('At-risk only', r.T.map(int).join(' / '), 'low income minus LEP low income, grown') +
        line('LEP only', r.U.map(int).join(' / ')) +
        line('LEP and low income', r.V.map(int).join(' / ')) +
        line('Low-income concentration', pct(r.conc, 4), 'total low income ÷ Oct 2026') +
        line('At-risk weight', r.arw.toFixed(5), '0.47 at 20% or less, 0.57 at 60% or more') +
        line('Weighted enrollment', int(r.Z), 'base ' + int(r.S) + ' + at-risk ' + int(r.W) + ' + LEP ' + int(r.X) + ' + LEP & low income ' + int(r.Y)) +
        line('Special ed / speech used', int(r.sped) + ' / ' + int(r.speech)) +
        '<h3>2027-28 rates</h3>' +
        line('Base per pupil', money(r.rate.base), '2026-27 ' + money(C.fy27.base) + ' + ' + num(vals.costGrowth) + '%') +
        line('Special ed / speech per pupil', money(r.rate.sped) + ' / ' + money(r.rate.speech)) +
        line('Geographic cost adjustment', r.gca.toFixed(4)) +
        '<h3>Adequacy budget</h3>' +
        line('Base', money(r.adeq.base)) + line('At-risk', money(r.adeq.atrisk)) + line('LEP only', money(r.adeq.lep)) + line('LEP and low income', money(r.adeq.combo)) +
        line('Special ed (2/3 share)', money(r.adeq.sped)) + line('Speech only', money(r.adeq.speech)) + line('Adequacy budget', money(r.M), '', 'sum') +
        '<h3>Local fair share</h3>' +
        line('Equalized valuation, 2024-26 average', money(r.N)) +
        line('District income, 2022-24 average', money(r.O), '2024 estimated at ' + money(r.inc24)) +
        line('Property multiplier', r.propMult.toFixed(9), 'projected') + line('Income multiplier', r.incMult.toFixed(9), 'projected') +
        line('Property share', money(r.P1), 'valuation × multiplier ÷ 2') + line('Income share', money(r.P2), 'income × multiplier ÷ 2') +
        line('Local fair share', money(r.P), '', 'sum') +
        line('Equalization aid', money(r.eq), 'adequacy minus local fair share, not below zero', 'sum') +
        '<h3>Categorical aid</h3>' +
        line('Special ed (1/3 share)', money(r.spedCat)) +
        line('Security', money(r.security), money(r.rate.secPP) + ' × ' + int(r.fte) + ' + $' + r.secLIused.toFixed(2) + ' × ' + int(r.lowCount) + ' low income, × GCA') +
        line('Transportation', money(r.transport)) +
        '<h3>Aid limit</h3>' +
        line('2026-27 K-12 aid', money(r.prior)) + line('Change before the limit', signed(r.change)) + line('Aid limit index', pct(r.idx, 4)) +
        '<p class="small">' + esc(C.fy28.multNote) + '</p></details>';
    }

    function setAll(obj) {
      vals = Object.assign({}, obj);
      Object.keys(C.defaults).forEach(k => { if (vals[k] == null || vals[k] === '') vals[k] = String(C.defaults[k]); });
      Object.keys(FIELDS).forEach(k => { const el = $('#f-' + k); if (el) el.value = show(k, vals[k]); });
      save(); render();
    }
    form.addEventListener('input', e => { const el = e.target; if (!el.name) return; vals[el.name] = el.value; save(); clearTimeout(form._t); form._t = setTimeout(render, 200); });
    form.addEventListener('focusout', e => { const el = e.target; if (el.name && FIELDS[el.name]) el.value = show(el.name, vals[el.name]); });
    form.addEventListener('click', e => { if (e.target.id === 'sareset') { Object.keys(C.defaults).forEach(k => { vals[k] = String(C.defaults[k]); const el = $('#f-' + k); if (el) el.value = vals[k]; }); save(); render(); } });
    $('#sasample').addEventListener('click', () => {
      const has = Object.keys(FIELDS).some(k => !(k in C.defaults) && vals[k]);
      if (has && !confirm('Replace your numbers with the sample district?')) return;
      setAll(C.sample);
      $('#saresult').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#saclear').addEventListener('click', () => { if (confirm('Clear every number you entered on this device?')) setAll({}); });
    out.addEventListener('click', async e => {
      const go = e.target.closest('[data-go]');
      if (go) { e.preventDefault(); const el = $('#f-' + go.dataset.go); el.closest('details').open = true; el.focus(); el.scrollIntoView({ block: 'center' }); return; }
      if (e.target.id === 'sacopy') {
        const r = compute(vals);
        const text = (vals.dist || 'District') + ' – 2027-28 state aid estimate (BA Compass)\n' +
          'K-12 formula aid: ' + money(r.k12) + ' (' + signed(r.k12 - r.prior) + ' vs 2026-27)\n' +
          'Equalization ' + money(r.eq) + ', special ed ' + money(r.spedCat) + ', security ' + money(r.security) + ', transportation ' + money(r.transport) + '\n' +
          'Formula aid before the limit: ' + money(r.uncapped) + '\n' +
          (r.pea || r.sda || r.dsa ? 'Total aid incl. preschool, debt service, less SDA: ' + money(r.total) + '\n' : '') +
          'Assumes ' + num(vals.costGrowth) + '% rate growth, ' + num(vals.lfsGrowth) + '% statewide local fair share growth, +' + num(vals.maxInc) + '% / -' + num(vals.maxRed) + '% limits.';
        try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1400); } catch (err) { e.target.textContent = 'Not allowed'; }
      }
    });
    steps.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const d = document.querySelector(a.getAttribute('href')); if (d && d.tagName === 'DETAILS') d.open = true; });
    render();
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
    const run = { home, building, accounts, calendar, stateaid }[page];
    if (run) run().catch(err => {
      console.error(err);
      const m = $('main');
      if (m) m.insertAdjacentHTML('afterbegin', '<p class="card pad">Something did not load. Check your connection and refresh.</p>');
    });
  });
})();
