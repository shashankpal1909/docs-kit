/* docs kit: vanilla JS, no dependencies. Works from file:// (no fetch). Data comes from manifest.js (window.DOCS). */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;

  /* ---------- helpers ---------- */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function el(tag, cls, html) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function slug(text, used) {
    var base = String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
    var s = base, i = 2;
    while (used[s]) { s = base + '-' + i++; }
    used[s] = true;
    return s;
  }
  function on(node, ev, fn, opts) { if (node) node.addEventListener(ev, fn, opts); }

  var ICON = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/></svg>',
    font: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 19 8 5l5.5 14M4.6 14h6.8"/><circle cx="18" cy="16.4" r="2.6"/><path d="M20.6 13.8V19"/></svg>',
    side: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>',
    check: '<svg class="mi-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5 4.5 8l6 5.5V2.5z"/></svg>',
    next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 2.5 11.5 8l-6 5.5V2.5z"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg>'
  };
  var IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  var MOD = IS_MAC ? '⌘' : 'Ctrl';

  /* ---------- locate the docs root from this script's own src ---------- */
  var kitSrc = '';
  $$('script[src]').forEach(function (s) {
    if (/_kit\/kit\.js(\?|#|$)/.test(s.src)) kitSrc = s.src;
  });
  var ROOT;
  try { ROOT = new URL('..', kitSrc || (doc.currentScript && doc.currentScript.src) || location.href); }
  catch (e) { ROOT = new URL('./', location.href); }
  var rootPath = safeDecode(ROOT.pathname);
  var here = safeDecode(location.pathname);
  var curPath = here.indexOf(rootPath) === 0 ? here.slice(rootPath.length) : here.replace(/^\//, '');
  if (curPath === '' || /\/$/.test(curPath)) curPath += 'index.html';

  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  /* relative URL from the current page to a root-relative path */
  function rel(to) {
    var from = curPath.split('/').slice(0, -1), t = to.split('/'), i = 0;
    while (i < from.length && i < t.length - 1 && from[i] === t[i]) i++;
    var out = [], k;
    for (k = i; k < from.length; k++) out.push('..');
    for (k = i; k < t.length; k++) out.push(encodeURIComponent(t[k]).replace(/%23/g, '#'));
    return out.join('/');
  }
  function hrefFor(path, hash) {
    return rel(path) + (hash ? '#' + encodeURIComponent(hash) : '');
  }

  var DOCS = Array.isArray(window.DOCS) ? window.DOCS : [];
  var currentDoc = null;
  DOCS.forEach(function (d) { if (d.path === curPath) currentDoc = d; });

  /* ---------- accent: resolution = reader override (docs-accent) > doc:accent meta > project.json default > yellow ---------- */
  var ACCENTS = [
    { id: 'yellow', label: 'Yellow' }, { id: 'orange', label: 'Orange' }, { id: 'red', label: 'Red' }, { id: 'blue', label: 'Blue' },
    { id: 'green', label: 'Green' }, { id: 'teal', label: 'Teal' }, { id: 'violet', label: 'Violet' }, { id: 'graphite', label: 'Graphite' }
  ];
  var PROJECTS = (window.DOCS_PROJECTS && typeof window.DOCS_PROJECTS === 'object') ? window.DOCS_PROJECTS : {};
  function validAccent(a) { return ACCENTS.filter(function (x) { return x.id === a; })[0] ? a : null; }
  function accentLabel(id) { return (ACCENTS.filter(function (x) { return x.id === id; })[0] || ACCENTS[0]).label; }
  function projAccent(name) { return validAccent((PROJECTS[name] || {}).accent) || 'yellow'; }
  function projTitle(name) { return (PROJECTS[name] || {}).title || name; }
  function overrideAccent() { return validAccent(store.get('docs-accent')); }
  function docAccent() {
    var m = $('meta[name="doc:accent"]');
    return validAccent(m && (m.getAttribute('content') || '').trim()) ||
      (currentDoc && validAccent(currentDoc.accent)) || (currentDoc ? projAccent(currentDoc.project) : 'yellow');
  }
  function accentId() { return overrideAccent() || docAccent(); }
  function swatch(id, cls) { return '<span class="swatch' + (cls ? ' ' + cls : '') + '" data-accent="' + id + '" aria-hidden="true"></span>'; }
  var accentBtn;
  function paintAccentBtn() {
    if (!accentBtn) return;
    var t = 'Accent: ' + accentLabel(accentId()) + (overrideAccent() ? '' : ' (doc default)');
    accentBtn.setAttribute('aria-label', t);
    accentBtn.title = t;
  }
  function applyAccent() { root.setAttribute('data-accent', accentId()); paintAccentBtn(); }
  function setAccent(id) {
    if (validAccent(id)) store.set('docs-accent', id); else store.del('docs-accent');
    applyAccent();
  }
  applyAccent();

  /* ---------- menus: one shared accessible component (theme + font) ---------- */
  var openMenu = null;
  function createMenu(btn, cfg) {
    var menu = el('div', 'kit-menu ' + (cfg.cls || ''));
    menu.id = cfg.id;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', cfg.label);
    menu.hidden = true;
    var items = cfg.items.map(function (it) {
      var b = el('button', 'menu-item');
      b.type = 'button';
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', 'false');
      b.tabIndex = -1;
      b.setAttribute('data-id', it.id);
      if (it.font) b.setAttribute('data-font', it.font);
      b.innerHTML = (it.icon || '') + '<span class="mi-text"><span class="mi-label">' + esc(it.label) + '</span>' +
        (it.sub ? '<span class="mi-sub">' + esc(it.sub) + '</span>' : '') + '</span>' + ICON.check;
      on(b, 'click', function () { cfg.onSelect(it.id); api.refresh(); api.close(true); });
      menu.appendChild(b);
      return b;
    });
    doc.body.appendChild(menu);
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', cfg.id);

    function place() {
      var r = btn.getBoundingClientRect(), vw = root.clientWidth;
      var w = Math.min(cfg.width || 240, vw - 16);
      menu.style.width = w + 'px';
      menu.style.left = Math.max(8, Math.min(r.right - w, vw - w - 8)) + 'px';
      menu.style.top = Math.round(r.bottom + 4) + 'px';
    }
    function focusItem(i) {
      if (!items.length) return;
      i = (i + items.length) % items.length;
      items[i].focus();
    }
    var api = {
      refresh: function () {
        var cur = cfg.current();
        items.forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-id') === cur ? 'true' : 'false'); });
      },
      open: function (where) {
        if (openMenu && openMenu !== api) openMenu.close(false);
        api.refresh();
        menu.hidden = false;
        place();
        btn.setAttribute('aria-expanded', 'true');
        openMenu = api;
        var cur = cfg.current(), idx = 0;
        items.forEach(function (b, i) { if (b.getAttribute('data-id') === cur) idx = i; });
        focusItem(where === 'last' ? items.length - 1 : where === 'first' ? 0 : idx);
      },
      close: function (returnFocus) {
        if (menu.hidden) return;
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        if (openMenu === api) openMenu = null;
        if (returnFocus) btn.focus();
      },
      place: place, menu: menu, btn: btn
    };
    on(btn, 'click', function () { menu.hidden ? api.open() : api.close(true); });
    on(btn, 'keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); api.open('first'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); api.open('last'); }
    });
    on(menu, 'keydown', function (e) {
      var i = items.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(i + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(i - 1); }
      else if (e.key === 'Home') { e.preventDefault(); focusItem(0); }
      else if (e.key === 'End') { e.preventDefault(); focusItem(items.length - 1); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); api.close(true); }
      else if (e.key === 'Tab') { api.close(false); }
    });
    return api;
  }
  on(doc, 'pointerdown', function (e) {
    if (openMenu && !openMenu.menu.contains(e.target) && !openMenu.btn.contains(e.target)) openMenu.close(false);
  });
  on(window, 'resize', function () { if (openMenu) openMenu.place(); });

  /* ---------- theme (Light / Dark / System) and font pairing ---------- */
  var themeBtn, fontBtn, themeMenu, fontMenu, accentMenu;
  var THEMES = [
    { id: 'light', label: 'Light', icon: ICON.sun },
    { id: 'dark', label: 'Dark', icon: ICON.moon },
    { id: 'system', label: 'System', icon: ICON.monitor }
  ];
  var PAIRS = [
    { id: 'm', label: 'Monograph', names: ['Hanken Grotesk', 'Hanken Grotesk', 'JetBrains Mono'] },
    { id: 'a', label: 'Editorial', names: ['Fraunces', 'Inter', 'JetBrains Mono'] },
    { id: 'b', label: 'Modern product', names: ['Instrument Serif', 'Geist', 'Geist Mono'] },
    { id: 'c', label: 'Engineering', names: ['IBM Plex Serif', 'IBM Plex Sans', 'IBM Plex Mono'] },
    { id: 'd', label: 'Calm reading', names: ['Newsreader', 'Manrope', 'Fira Code'] },
    { id: 'e', label: 'All-sans', names: ['Geist', 'Geist', 'Geist Mono'] },
    { id: 'f', label: 'Geometric', names: ['Space Grotesk', 'DM Sans', 'DM Mono'] },
    { id: 'g', label: 'Classic contrast', names: ['DM Serif Display', 'DM Sans', 'JetBrains Mono'] },
    { id: 'h', label: 'Newsroom', names: ['Schibsted Grotesk', 'Inter', 'IBM Plex Mono'] }
  ];
  function themeMode() {
    var t = root.getAttribute('data-theme');
    return t === 'light' || t === 'dark' ? t : 'system';
  }
  function fontId() {
    var f = root.getAttribute('data-font');
    return /^[a-hm]$/.test(f || '') ? f : 'm';
  }
  function pair(id) { return PAIRS.filter(function (p) { return p.id === id; })[0] || PAIRS[0]; }
  function paintThemeBtn() {
    if (!themeBtn) return;
    var m = themeMode(), th = THEMES.filter(function (x) { return x.id === m; })[0];
    themeBtn.innerHTML = th.icon;
    themeBtn.setAttribute('aria-label', 'Theme: ' + th.label);
    themeBtn.title = 'Theme: ' + th.label;
  }
  function paintFontBtn() {
    if (!fontBtn) return;
    var p = pair(fontId());
    fontBtn.setAttribute('aria-label', 'Font: ' + p.label);
    fontBtn.title = 'Font: ' + p.label;
  }
  function setTheme(m) {
    if (m === 'light' || m === 'dark') { root.setAttribute('data-theme', m); store.set('docs-theme', m); }
    else { root.removeAttribute('data-theme'); store.del('docs-theme'); }
    paintThemeBtn();
  }
  function setFont(id) {
    id = pair(id).id;
    root.setAttribute('data-font', id);
    store.set('docs-font', id);
    paintFontBtn();
  }
  function buildMenus(top) {
    themeBtn = $('.theme-btn', top);
    fontBtn = $('.font-btn', top);
    accentBtn = $('.accent-btn', top);
    paintThemeBtn();
    paintFontBtn();
    paintAccentBtn();
    themeMenu = createMenu(themeBtn, {
      id: 'menu-theme', label: 'Theme', cls: 'menu-theme', width: 176,
      items: THEMES, current: themeMode, onSelect: setTheme
    });
    fontMenu = createMenu(fontBtn, {
      id: 'menu-font', label: 'Font pairing', cls: 'menu-font', width: 340,
      items: PAIRS.map(function (p) {
        var n = p.names[0] === p.names[1] ? [p.names[0], p.names[2]] : p.names;
        return { id: p.id, label: p.label, font: p.id, sub: n.join(' / ') };
      }),
      current: fontId, onSelect: setFont
    });
    accentMenu = createMenu(accentBtn, {
      id: 'menu-accent', label: 'Accent colour', cls: 'menu-accent', width: 240,
      items: [{ id: 'auto', label: 'Doc default \u00b7 ' + accentLabel(docAccent()), icon: swatch(docAccent()) }].concat(
        ACCENTS.map(function (a) { return { id: a.id, label: a.label, icon: swatch(a.id) }; })),
      current: function () { return overrideAccent() || 'auto'; }, onSelect: setAccent
    });
  }

  /* ---------- chrome: top bar, sidebar, scrim, toc ---------- */
  var searchBtn, sideBtn, sidebar, tocAside;

  function buildChrome() {
    var body = doc.body;
    var main = $('main') || $('.kit-main');
    if (main) main.classList.add('kit-main');

    /* shared arrow markers so diagrams don't repeat <defs> */
    var defs = el('div');
    defs.innerHTML =
      '<svg class="d-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
      '<marker id="d-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path class="d-arrow" d="M1 1.8 9 5 1 8.2z"/></marker>' +
      '<marker id="d-arrow-accent" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path class="d-arrow accent" d="M1 1.2 9 5 1 8.8z"/></marker>' +
      '<marker id="d-dot" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="7" markerHeight="7"><circle class="d-arrow dot" cx="5" cy="5" r="3.2"/></marker>' +
      '</defs></svg>';
    body.insertBefore(defs.firstChild, body.firstChild);

    var top = el('header', 'topbar');
    var crumbs = currentDoc
      ? '<span class="crumbs"><b>' + esc(projTitle(currentDoc.project)) + '</b><i>/</i>' + esc(currentDoc.group) + '</span>' : '';
    top.innerHTML =
      '<button type="button" class="icon-btn side-btn" aria-label="Show sidebar" aria-expanded="false" aria-controls="kit-sidebar">' + ICON.side + '</button>' +
      '<a class="brand" href="' + rel('index.html') + '">Docs</a>' + crumbs +
      '<span class="topbar-spacer"></span>' +
      '<button type="button" class="search-trigger" data-search-open aria-label="Search docs">' + ICON.search +
      '<span>Search docs</span><kbd>' + MOD + ' K</kbd></button>' +
      '<button type="button" class="icon-btn theme-btn"></button>' +
      '<button type="button" class="icon-btn font-btn">' + ICON.font + '</button>' +
      '<button type="button" class="icon-btn accent-btn"><span class="swatch" aria-hidden="true"></span></button>';
    body.insertBefore(top, body.firstChild.nextSibling || null);
    /* order: svg defs first, then topbar */
    sideBtn = $('.side-btn', top);
    buildMenus(top);
    on(sideBtn, 'click', function () { toggleSidebar(); });

    sidebar = el('nav', 'kit-sidebar');
    sidebar.id = 'kit-sidebar';
    sidebar.setAttribute('aria-label', 'Documentation');
    sidebar.appendChild(buildTree());
    paintSidebar();
    var scrim = el('div', 'nav-scrim');
    on(scrim, 'click', function () { toggleNav(false); });
    top.insertAdjacentElement('afterend', sidebar);
    sidebar.insertAdjacentElement('afterend', scrim);

    tocAside = el('aside', 'kit-toc');
    tocAside.setAttribute('aria-label', 'On this page');
    if (main) main.insertAdjacentElement('afterend', tocAside); else body.appendChild(tocAside);

    var active = $('.nav-link[aria-current="page"]', sidebar) || $('.nav-home[aria-current="page"]', sidebar);
    if (active && active.scrollIntoView) {
      var r = active.getBoundingClientRect();
      if (r.top > window.innerHeight - 80 || r.top < 0) active.scrollIntoView({ block: 'center' });
    }
  }

  /* One button: <= 768px it opens the drawer; wider it collapses/expands the sidebar (docs-sidebar = collapsed|open) */
  var phoneMQ = window.matchMedia ? window.matchMedia('(max-width: 768px)') : { matches: false };
  function sidebarCollapsed() { return root.getAttribute('data-sidebar') === 'collapsed'; }
  function paintSidebar() {
    var phone = phoneMQ.matches, open = phone ? root.classList.contains('nav-open') : !sidebarCollapsed();
    if (sideBtn) {
      sideBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      sideBtn.setAttribute('aria-label', open ? 'Hide sidebar' : 'Show sidebar');
      sideBtn.title = (open ? 'Hide sidebar' : 'Show sidebar') + ' [';
    }
    if (sidebar) { if (!phone && sidebarCollapsed()) sidebar.setAttribute('inert', ''); else sidebar.removeAttribute('inert'); }
  }
  function toggleNav(force) {
    var open = typeof force === 'boolean' ? force : !root.classList.contains('nav-open');
    root.classList.toggle('nav-open', open);
    paintSidebar();
  }
  function toggleSidebar() {
    if (phoneMQ.matches) { toggleNav(); return; }
    var c = !sidebarCollapsed();
    if (c) root.setAttribute('data-sidebar', 'collapsed'); else root.removeAttribute('data-sidebar');
    store.set('docs-sidebar', c ? 'collapsed' : 'open');
    paintSidebar();
  }
  on(window, 'resize', function () { if (window.innerWidth > 768) toggleNav(false); paintSidebar(); });
  on(doc, 'keydown', function (e) {
    if (e.key === '[' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target) && !root.classList.contains('search-open')) {
      e.preventDefault(); toggleSidebar();
    }
  });

  /* ---------- sidebar tree ---------- */
  function buildTree() {
    var wrap = el('div');
    var navState = {};
    try { navState = JSON.parse(store.get('docs-nav') || '{}') || {}; } catch (e) { navState = {}; }
    function saveState() { store.set('docs-nav', JSON.stringify(navState)); }
    function isOpen(key, def) { return Object.prototype.hasOwnProperty.call(navState, key) ? !!navState[key] : def; }

    var home = el('a', 'nav-home', 'Home');
    home.href = rel('index.html');
    if (curPath === 'index.html') home.setAttribute('aria-current', 'page');
    wrap.appendChild(home);

    if (!DOCS.length) {
      wrap.appendChild(el('div', 'nav-empty', 'No docs indexed yet. Run build_index.py.'));
      return wrap;
    }

    var projects = [], pmap = {};
    DOCS.forEach(function (d) {
      var p = pmap[d.project];
      if (!p) { p = pmap[d.project] = { name: d.project, groups: [], gmap: {}, count: 0 }; projects.push(p); }
      var g = p.gmap[d.group];
      if (!g) { g = p.gmap[d.group] = { name: d.group, docs: [] }; p.groups.push(g); }
      g.docs.push(d); p.count++;
    });

    projects.forEach(function (p) {
      var isCurP = currentDoc && currentDoc.project === p.name;
      var pk = 'p:' + p.name;
      var pd = el('details', 'nav-project');
      pd.open = isOpen(pk, currentDoc ? !!isCurP : true);
      pd.innerHTML = '<summary>' + swatch(projAccent(p.name), 'sm') + esc(projTitle(p.name)) + '<span class="nav-count">' + p.count + '</span></summary>';
      on(pd, 'toggle', function () { navState[pk] = pd.open; saveState(); });
      p.groups.forEach(function (g) {
        var isCurG = isCurP && currentDoc.group === g.name;
        var gk = 'g:' + p.name + '/' + g.name;
        var gd = el('details', 'nav-group');
        gd.open = isOpen(gk, currentDoc ? !!isCurG : true);
        gd.innerHTML = '<summary>' + esc(g.name) + '</summary>';
        on(gd, 'toggle', function () { navState[gk] = gd.open; saveState(); });
        var ul = el('ul', 'nav-list');
        g.docs.forEach(function (d) {
          var li = el('li'), a = el('a', 'nav-link', esc(d.title));
          a.href = hrefFor(d.path);
          if (d.path === curPath) {
            a.setAttribute('aria-current', 'page');
            /* the current page must always be reachable */
            pd.open = true; gd.open = true;
          }
          li.appendChild(a); ul.appendChild(li);
        });
        gd.appendChild(ul); pd.appendChild(gd);
      });
      wrap.appendChild(pd);
    });
    return wrap;
  }

  /* ---------- headings, anchors, on-page TOC + scroll spy ---------- */
  function buildToc() {
    var scope = $('.doc') || $('main');
    if (!scope) return;
    var heads = $$('h2, h3', scope);
    var used = {};
    $$('[id]', scope).forEach(function (n) { used[n.id] = true; });
    var items = [];
    heads.forEach(function (h) {
      var text = h.textContent.trim();
      if (!h.id) h.id = slug(text, used);
      items.push({ h: h, text: text, level: h.tagName === 'H3' ? 3 : 2 });
      var a = el('a', 'h-anchor', '#');
      a.href = '#' + h.id; a.setAttribute('aria-label', 'Link to this section');
      h.appendChild(a);
    });
    if (items.length < 2 || !tocAside) { if (tocAside) tocAside.style.display = 'none'; return; }

    tocAside.innerHTML = '<p class="toc-title">On this page</p>';
    var ul = el('ul', 'toc-list'), links = [];
    items.forEach(function (it) {
      var li = el('li', 'toc-h' + it.level), a = el('a', null, esc(it.text));
      a.href = '#' + it.h.id;
      li.appendChild(a); ul.appendChild(li); links.push(a);
    });
    tocAside.appendChild(ul);

    var ticking = false;
    function spy() {
      ticking = false;
      var y = 56 + 40, idx = 0;
      for (var i = 0; i < items.length; i++) {
        if (items[i].h.getBoundingClientRect().top <= y) idx = i; else break;
      }
      if (window.innerHeight + window.scrollY >= doc.body.scrollHeight - 4) idx = items.length - 1;
      links.forEach(function (a, i) { a.classList.toggle('is-active', i === idx); });
    }
    function req() { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }
    on(window, 'scroll', req, { passive: true });
    on(window, 'resize', req);
    spy();
  }

  /* ---------- tables: make wide tables scroll inside their own box ---------- */
  function wrapTables() {
    $$('.doc table').forEach(function (t) {
      if (t.parentNode.classList.contains('table-wrap')) return;
      var w = el('div', 'table-wrap');
      w.tabIndex = 0;
      w.setAttribute('role', 'region');
      w.setAttribute('aria-label', 'Table');
      t.parentNode.insertBefore(w, t);
      w.appendChild(t);
    });
  }

  /* ---------- code blocks + copy ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = el('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      doc.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      doc.body.removeChild(ta);
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }
  function initCode() {
    $$('pre').forEach(function (pre) {
      if (pre.parentNode.classList.contains('code-block') || pre.classList.contains('no-copy')) return;
      var code = $('code', pre);
      var lang = pre.getAttribute('data-lang');
      if (!lang && code) {
        var m = /(?:^|\s)language-([\w+-]+)/.exec(code.className);
        if (m) lang = m[1];
      }
      var box = el('div', 'code-block');
      if (lang) { box.setAttribute('data-lang', lang); box.appendChild(el('span', 'code-lang', esc(lang))); }
      pre.parentNode.insertBefore(box, pre);
      box.appendChild(pre);
      var btn = el('button', 'code-copy', 'Copy');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Copy code to clipboard');
      var t;
      on(btn, 'click', function () {
        var text = (code || pre).textContent.replace(/\n$/, '');
        copyText(text).then(function () { btn.textContent = 'Copied'; btn.classList.add('is-copied'); },
          function () { btn.textContent = 'Press Ctrl+C'; });
        clearTimeout(t);
        t = setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('is-copied'); }, 1600);
      });
      box.appendChild(btn);
      pre.tabIndex = 0;
    });
  }

  /* ---------- tabs ---------- */
  function initTabs() {
    $$('.tabs').forEach(function (tabs, ti) {
      var panels = $$(':scope > .tab-panel', tabs);
      if (!panels.length || $(':scope > .tab-list', tabs)) return;
      var list = el('div', 'tab-list');
      list.setAttribute('role', 'tablist');
      var btns = [], sel = 0;
      panels.forEach(function (p, i) {
        var id = 'tab-' + ti + '-' + i;
        var b = el('button', 'tab-btn', esc(p.getAttribute('data-tab') || 'Tab ' + (i + 1)));
        b.type = 'button'; b.id = id; b.setAttribute('role', 'tab');
        b.setAttribute('aria-controls', id + '-p');
        p.id = id + '-p'; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', id);
        if (p.hasAttribute('data-active')) sel = i;
        on(b, 'click', function () { activate(i, false); });
        on(b, 'keydown', function (e) {
          var n = btns.length, j = -1;
          if (e.key === 'ArrowRight') j = (i + 1) % n;
          else if (e.key === 'ArrowLeft') j = (i - 1 + n) % n;
          else if (e.key === 'Home') j = 0;
          else if (e.key === 'End') j = n - 1;
          if (j > -1) { e.preventDefault(); activate(j, true); }
        });
        btns.push(b); list.appendChild(b);
      });
      function activate(i, focus) {
        btns.forEach(function (b, k) {
          b.setAttribute('aria-selected', k === i ? 'true' : 'false');
          b.tabIndex = k === i ? 0 : -1;
          panels[k].hidden = k !== i;
        });
        if (focus) btns[i].focus();
      }
      tabs.insertBefore(list, tabs.firstChild);
      activate(sel, false);
    });
  }

  /* ---------- stepper ---------- */
  function initStepper(fig) {
    var els = $$('[data-step]', fig);
    if (!els.length) return;
    var n = 0;
    els.forEach(function (e) { n = Math.max(n, parseInt(e.getAttribute('data-step'), 10) || 0); });
    if (!n) return;

    var cur = 1, timer = null;
    var interval = parseInt(fig.getAttribute('data-interval'), 10) || 2400;

    var ui = el('div', 'stepper-ui');
    ui.innerHTML =
      '<button type="button" class="step-btn" data-act="prev" aria-label="Previous step">' + ICON.prev + '</button>' +
      '<button type="button" class="step-btn step-play" data-act="play" aria-label="Play">' + ICON.play + '</button>' +
      '<button type="button" class="step-btn" data-act="next" aria-label="Next step">' + ICON.next + '</button>' +
      '<input class="step-range" type="range" min="1" max="' + n + '" value="1" step="1" aria-label="Step">' +
      '<span class="step-count" aria-hidden="true"></span>' +
      '<p class="stepper-caption" aria-live="polite"></p>';
    var fc = $(':scope > figcaption', fig);
    fig.insertBefore(ui, fc);

    var bPrev = $('[data-act=prev]', ui), bPlay = $('[data-act=play]', ui), bNext = $('[data-act=next]', ui);
    var range = $('.step-range', ui), count = $('.step-count', ui), cap = $('.stepper-caption', ui);

    fig.classList.add('is-ready');
    if (!fig.hasAttribute('tabindex')) fig.tabIndex = 0;
    fig.setAttribute('role', 'group');
    if (!fig.hasAttribute('aria-label')) fig.setAttribute('aria-label', 'Step-by-step diagram, use left and right arrow keys');

    function set(k) {
      cur = Math.max(1, Math.min(n, k));
      els.forEach(function (e) {
        var s = parseInt(e.getAttribute('data-step'), 10) || 0;
        e.classList.toggle('is-active', s <= cur);
        e.classList.toggle('is-current', s === cur);
      });
      range.value = cur;
      count.textContent = cur + ' / ' + n;
      bPrev.disabled = cur <= 1;
      bNext.disabled = cur >= n;
      var capEl = null;
      for (var i = 0; i < els.length; i++) {
        if ((parseInt(els[i].getAttribute('data-step'), 10) || 0) === cur && els[i].hasAttribute('data-caption')) { capEl = els[i]; break; }
      }
      cap.innerHTML = capEl ? '<b>Step ' + cur + '.</b>' + esc(capEl.getAttribute('data-caption')) : '';
    }
    function pause() {
      if (timer) { clearInterval(timer); timer = null; }
      bPlay.innerHTML = ICON.play; bPlay.setAttribute('aria-label', 'Play');
    }
    function play() {
      if (reduceMQ.matches) return;
      if (cur >= n) set(1);
      bPlay.innerHTML = ICON.pause; bPlay.setAttribute('aria-label', 'Pause');
      timer = setInterval(function () {
        if (cur >= n) { pause(); return; }
        set(cur + 1);
        if (cur >= n) pause();
      }, interval);
    }
    function syncMotion() {
      bPlay.hidden = reduceMQ.matches;
      if (reduceMQ.matches) pause();
    }

    on(bPrev, 'click', function () { pause(); set(cur - 1); });
    on(bNext, 'click', function () { pause(); set(cur + 1); });
    on(bPlay, 'click', function () { timer ? pause() : play(); });
    on(range, 'input', function () { pause(); set(parseInt(range.value, 10) || 1); });
    on(fig, 'keydown', function (e) {
      if (e.target === range || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); pause(); set(cur + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); pause(); set(cur - 1); }
      else if (e.key === 'Home') { e.preventDefault(); pause(); set(1); }
      else if (e.key === 'End') { e.preventDefault(); pause(); set(n); }
    });
    if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', syncMotion);
    else if (reduceMQ.addListener) reduceMQ.addListener(syncMotion);
    syncMotion();
    set(1);
    if (fig.hasAttribute('data-autoplay') && !reduceMQ.matches) play();
  }

  /* ---------- diagrams: flow underlays (faint ink line + ink dash outline beneath the yellow dashes) ---------- */
  function prepareFlows() {
    $$('.doc svg path.d-edge').forEach(function (p) {
      var inStepper = !!p.closest('.stepper');
      if (!(p.classList.contains('flow') || inStepper) || p.classList.contains('static') || p.classList.contains('dashed')) return;
      if (p.classList.contains('d-flow-under') || p.classList.contains('d-flow-outline')) return;
      ['d-flow-under', 'd-flow-outline'].forEach(function (cls) {
        var c = p.cloneNode(false);
        c.removeAttribute('marker-end'); c.removeAttribute('marker-start');
        c.removeAttribute('data-caption'); c.removeAttribute('id');
        c.setAttribute('aria-hidden', 'true');
        c.classList.add(cls);
        p.parentNode.insertBefore(c, p);
      });
    });
  }

  /* ---------- title block: project / group / updated, filled from the manifest ---------- */
  function buildMeta() {
    var head = $('.doc-header');
    if (!head || !currentDoc) return;
    var dl = $('.doc-meta', head);
    if (!dl) { dl = el('dl', 'doc-meta'); var h1 = $('h1', head); if (h1) h1.insertAdjacentElement('afterend', dl); else head.appendChild(dl); }
    if (dl.children.length) return;
    var rows = [['Project', currentDoc.project, true], ['Group', currentDoc.group], ['Updated', currentDoc.updated]];
    dl.innerHTML = rows.filter(function (r) { return r[1]; }).map(function (r) {
      return '<div><dt>' + r[0] + '</dt><dd>' + (r[2] ? swatch(projAccent(r[1]), 'xs') + esc(projTitle(r[1])) : esc(r[1])) + '</dd></div>';
    }).join('');
  }

  /* ---------- search ---------- */
  var overlay, input, resultsEl, hits = [], activeIdx = 0, lastFocus = null, prepared = false;

  function prepare() {
    if (prepared) return;
    prepared = true;
    DOCS.forEach(function (d) {
      d._t = (d.title || '').toLowerCase();
      d._h = (d.headings || []).map(function (h) { return (h.text || '').toLowerCase(); });
      d._g = (d.tags || []).join(' ').toLowerCase();
      d._s = (d.summary || '').toLowerCase();
      d._b = (d.body || '').toLowerCase();
      d._p = ((d.project || '') + ' ' + (d.group || '')).toLowerCase();
    });
  }
  function wordStart(s, i) { return i === 0 || /[^a-z0-9]/.test(s.charAt(i - 1)); }
  function subseq(term, s) {
    var j = 0;
    for (var i = 0; i < s.length && j < term.length; i++) if (s.charAt(i) === term.charAt(j)) j++;
    return j === term.length;
  }
  /* score of one term against one doc; also reports the best heading hit */
  function scoreTerm(d, term) {
    var best = 0, headIdx = -1, i, idx;
    idx = d._t.indexOf(term);
    if (idx > -1) best = idx === 0 ? 120 : wordStart(d._t, idx) ? 100 : 80;
    else if (term.length >= 3 && subseq(term, d._t)) best = 30;
    var hb = 0;
    for (i = 0; i < d._h.length; i++) {
      idx = d._h[i].indexOf(term);
      var s = idx === -1 ? 0 : (wordStart(d._h[i], idx) ? 55 : 45);
      if (!s && term.length >= 4 && subseq(term, d._h[i])) s = 18;
      if (s > hb) { hb = s; headIdx = i; }
    }
    if (hb > best) best = hb; else if (hb) best += 2;
    if (d._g.indexOf(term) > -1) best = Math.max(best, 32) + (best ? 1 : 0);
    if (d._s.indexOf(term) > -1) best = Math.max(best, 20) + (best ? 1 : 0);
    if (d._p.indexOf(term) > -1) best = Math.max(best, 15);
    if (d._b.indexOf(term) > -1) best = Math.max(best, 10) + (best > 10 ? 1 : 0);
    return { s: best, head: hb > 0 ? headIdx : -1, headScore: hb, titleHit: d._t.indexOf(term) > -1 };
  }
  function runSearch(q) {
    prepare();
    q = q.trim().toLowerCase();
    var terms = q.split(/\s+/).filter(Boolean);
    if (!terms.length) {
      return DOCS.slice(0, 8).map(function (d) { return { d: d, terms: [], head: -1 }; });
    }
    var out = [];
    DOCS.forEach(function (d) {
      var total = 0, ok = true, head = -1, headScore = 0, titleHit = false;
      for (var i = 0; i < terms.length; i++) {
        var r = scoreTerm(d, terms[i]);
        if (!r.s) { ok = false; break; }
        total += r.s;
        if (r.titleHit) titleHit = true;
        if (r.head > -1 && r.headScore > headScore) { head = r.head; headScore = r.headScore; }
      }
      if (!ok) return;
      if (d._t === q) total += 80;
      else if (d._t.indexOf(q) > -1) total += 30;
      out.push({ d: d, terms: terms, score: total, head: titleHit ? -1 : head });
    });
    out.sort(function (a, b) { return b.score - a.score || a.d.title.localeCompare(b.d.title); });
    return out.slice(0, 30);
  }
  function highlight(text, terms) {
    if (!terms.length) return esc(text);
    var low = text.toLowerCase(), ranges = [];
    terms.forEach(function (t) {
      var i = 0, j;
      while (t && (j = low.indexOf(t, i)) > -1) { ranges.push([j, j + t.length]); i = j + t.length; }
    });
    if (!ranges.length) return esc(text);
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [ranges[0]];
    for (var k = 1; k < ranges.length; k++) {
      var last = merged[merged.length - 1];
      if (ranges[k][0] <= last[1]) last[1] = Math.max(last[1], ranges[k][1]); else merged.push(ranges[k]);
    }
    var out = '', pos = 0;
    merged.forEach(function (r) {
      out += esc(text.slice(pos, r[0])) + '<mark>' + esc(text.slice(r[0], r[1])) + '</mark>';
      pos = r[1];
    });
    return out + esc(text.slice(pos));
  }
  function snippet(d, terms) {
    var body = d.body || '', low = body.toLowerCase(), pos = -1, i, j;
    for (i = 0; i < terms.length; i++) {
      j = low.indexOf(terms[i]);
      if (j > -1 && (pos < 0 || j < pos)) pos = j;
    }
    if (pos < 0) return d.summary ? highlight(d.summary, terms) : '';
    var s = Math.max(0, pos - 48), e = Math.min(body.length, pos + 120);
    if (s > 0) { var sp = body.indexOf(' ', s); if (sp > -1 && sp < pos) s = sp + 1; }
    return (s > 0 ? '…' : '') + highlight(body.slice(s, e).trim(), terms) + (e < body.length ? '…' : '');
  }
  function renderResults() {
    hits = runSearch(input.value);
    activeIdx = 0;
    if (!hits.length) {
      resultsEl.innerHTML = '<li class="search-empty">No results for “' + esc(input.value.trim()) + '”</li>';
      return;
    }
    resultsEl.innerHTML = '';
    hits.forEach(function (h, i) {
      var d = h.d, hd = h.head > -1 && d.headings ? d.headings[h.head] : null;
      var li = el('li'), a = el('a', 'search-result');
      a.href = hrefFor(d.path, hd && hd.id ? hd.id : '');
      a.id = 'sr-' + i;
      a.setAttribute('role', 'option');
      a.innerHTML =
        '<div class="sr-title">' + highlight(d.title, h.terms) + '</div>' +
        '<div class="sr-crumb">' + swatch(projAccent(d.project), 'xs') + esc(d.project) + ' / ' + esc(d.group) + (hd ? ' › ' + highlight(hd.text, h.terms) : '') + '</div>' +
        (snippet(d, h.terms) ? '<div class="sr-snippet">' + snippet(d, h.terms) + '</div>' : '');
      on(a, 'mousemove', function () { setActive(i, false); });
      li.appendChild(a); resultsEl.appendChild(li);
    });
    setActive(0, false);
  }
  function setActive(i, scroll) {
    var items = $$('.search-result', resultsEl);
    if (!items.length) return;
    activeIdx = (i + items.length) % items.length;
    items.forEach(function (a, k) {
      var is = k === activeIdx;
      a.classList.toggle('is-active', is);
      a.setAttribute('aria-selected', is ? 'true' : 'false');
    });
    input.setAttribute('aria-activedescendant', items[activeIdx].id);
    if (scroll !== false) items[activeIdx].scrollIntoView({ block: 'nearest' });
  }
  function buildSearch() {
    overlay = el('div', 'search-overlay');
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="search-panel" role="dialog" aria-modal="true" aria-label="Search docs">' +
      '<div class="search-input-row">' + ICON.search +
      '<input class="search-input" type="text" placeholder="Search all docs" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="search-results" aria-label="Search">' +
      '</div>' +
      '<ul class="search-results" id="search-results" role="listbox"></ul>' +
      '<div class="search-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>' +
      '</div>';
    doc.body.appendChild(overlay);
    input = $('.search-input', overlay);
    resultsEl = $('.search-results', overlay);
    on(overlay, 'mousedown', function (e) { if (e.target === overlay) closeSearch(); });
    on(input, 'input', renderResults);
    on(input, 'keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(activeIdx + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(activeIdx - 1); }
      else if (e.key === 'Enter') {
        var a = $$('.search-result', resultsEl)[activeIdx];
        if (a) { e.preventDefault(); closeSearch(true); location.href = a.getAttribute('href'); }
      } else if (e.key === 'Tab') { e.preventDefault(); }
    });
    $$('[data-search-open]').forEach(function (b) { on(b, 'click', function () { openSearch(); }); });
  }
  function openSearch() {
    if (!overlay.hidden) return;
    lastFocus = doc.activeElement;
    overlay.hidden = false;
    root.classList.add('search-open');
    input.value = '';
    renderResults();
    input.focus();
  }
  function closeSearch(skipFocus) {
    if (overlay.hidden) return;
    overlay.hidden = true;
    root.classList.remove('search-open');
    if (!skipFocus && lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function isTyping(t) {
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  }
  on(doc, 'keydown', function (e) {
    if (!overlay) return;
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      overlay.hidden ? openSearch() : closeSearch();
    } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target) && overlay.hidden) {
      e.preventDefault(); openSearch();
    } else if (e.key === 'Escape') {
      if (!overlay.hidden) closeSearch();
      else if (root.classList.contains('nav-open')) toggleNav(false);
    }
  });

  /* ---------- home page (index.html): site plan, recent list, all projects ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function trunc(s, px, charW) {
    var max = Math.max(3, Math.floor(px / (charW || 7.6)));
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }
  function projectModel() {
    var map = {}, list = [];
    DOCS.forEach(function (d) {
      var p = map[d.project];
      if (!p) { p = map[d.project] = { name: d.project, docs: [], groups: [], gmap: {} }; list.push(p); }
      p.docs.push(d);
      var g = p.gmap[d.group];
      if (!g) { g = p.gmap[d.group] = { name: d.group, docs: [] }; p.groups.push(g); }
      g.docs.push(d);
    });
    list.sort(function (a, b) { return b.docs.length - a.docs.length || a.name.localeCompare(b.name); });
    return list;
  }
  function drawPlan(host, projects, latest, docCount) {
    var W = Math.floor(host.clientWidth);
    if (W < 240) return;
    var stack = W < 520, PAD = 16, GAP = 12, HEAD = 40, BAND = 36;
    var H0 = Math.max(260, Math.min(460, Math.round(window.innerHeight * 0.4)));
    var tbW = stack ? 0 : Math.max(200, Math.min(280, Math.round(W * 0.26)));
    var areaW = W - tbW - 2 * PAD - (stack ? 0 : 0);
    if (stack) areaW = W - 2 * PAD;
    /* plot sizes: width grows with doc count, height with group count */
    var plots = projects.map(function (p) {
      var w = stack ? areaW : Math.min(areaW, Math.max(240, 120 + p.docs.length * 70));
      return { p: p, w: w, hMin: HEAD + p.groups.length * BAND };
    });
    /* flow into rows */
    var rows = [], row = null, cx = 0;
    plots.forEach(function (o) {
      if (!row || cx + o.w > areaW + 0.5) { row = { items: [], h: 0 }; rows.push(row); cx = 0; }
      o.x = PAD + cx; row.items.push(o); cx += o.w + GAP; row.h = Math.max(row.h, o.hMin);
    });
    var tbH = stack ? 72 : 0;
    var used = rows.reduce(function (s, r) { return s + r.h; }, 0) + (rows.length - 1) * GAP;
    var H = Math.max(stack ? 0 : H0, used + 2 * PAD + tbH + (stack ? GAP : 0));
    if (rows.length === 1 && !stack) rows[0].h = H - 2 * PAD;
    var y = PAD;
    rows.forEach(function (r) { r.y = y; y += r.h + GAP; });

    var s = '<defs><pattern id="sp-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path class="sp-grid-line" d="M32 0V32M0 32H32" fill="none"/></pattern></defs>';
    s += '<rect class="sp-frame" x=".5" y=".5" width="' + (W - 1) + '" height="' + (H - 1) + '"/>';
    var gridW = stack ? W - 1 : W - tbW - 1;
    s += '<rect x=".5" y=".5" width="' + gridW + '" height="' + (stack ? H - tbH - 1 : H - 1) + '" fill="url(#sp-grid)" opacity=".7"/>';

    rows.forEach(function (r) {
      r.items.forEach(function (o) {
        var p = o.p, x = o.x, w = o.w, h = r.h, py = r.y;
        var first = p.docs[0];
        s += '<g data-accent="' + projAccent(p.name) + '"><rect class="sp-plot" x="' + x + '" y="' + py + '" width="' + w + '" height="' + h + '"/>';
        s += '<a href="' + esc(hrefFor(first.path)) + '" aria-label="' + esc(p.name + ', ' + p.docs.length + ' docs') + '">' +
          '<rect class="sp-head" x="' + (x + .5) + '" y="' + (py + .5) + '" width="' + (w - 1) + '" height="' + (HEAD - 1) + '"/>' +
          '<rect class="sp-sw" x="' + (x + 12) + '" y="' + (py + HEAD / 2 - 4.5) + '" width="10" height="10"/>' +
          '<text class="sp-name" x="' + (x + 30) + '" y="' + (py + HEAD / 2 + 1) + '">' + esc(trunc(projTitle(p.name), w - 118, 9.5)) + '</text>' +
          '<text class="sp-mono sp-end" x="' + (x + w - 12) + '" y="' + (py + HEAD / 2 + 1) + '">' + p.docs.length + (p.docs.length === 1 ? ' doc' : ' docs') + '</text></a>';
        s += '<line class="sp-rule" x1="' + x + '" x2="' + (x + w) + '" y1="' + (py + HEAD) + '" y2="' + (py + HEAD) + '"/>';
        var bh = (h - HEAD) / p.groups.length;
        p.groups.forEach(function (g, gi) {
          var by = py + HEAD + gi * bh;
          var cap = Math.max(1, Math.floor((w - 24) * 0.5 / 17));
          var shown = Math.min(g.docs.length, cap), more = g.docs.length - shown;
          var lotsW = shown * 17 + (more ? 34 : 0);
          s += '<a href="' + esc(hrefFor(g.docs[0].path)) + '" aria-label="' + esc(p.name + ' / ' + g.name + ', ' + g.docs.length + ' docs') + '">' +
            '<rect class="sp-band" x="' + (x + .5) + '" y="' + (by + .5) + '" width="' + (w - 1) + '" height="' + (bh - 1) + '"/>' +
            '<text class="sp-lbl" x="' + (x + 12) + '" y="' + (by + bh / 2 + 1) + '">' + esc(trunc(g.name, w - 24 - lotsW - 8, 7.8)) + '</text></a>';
          if (gi < p.groups.length - 1) s += '<line class="sp-fine" x1="' + x + '" x2="' + (x + w) + '" y1="' + (by + bh) + '" y2="' + (by + bh) + '"/>';
          for (var k = 0; k < shown; k++) {
            var d = g.docs[k], lx = x + w - 12 - 12 - k * 17;
            s += '<a href="' + esc(hrefFor(d.path)) + '"><rect class="sp-lot' + (d === latest ? ' is-latest' : '') + '" x="' + lx + '" y="' + (by + bh / 2 - 6) + '" width="12" height="12"/><title>' + esc(d.title) + '</title></a>';
          }
          if (more) s += '<text class="sp-mono sp-end" x="' + (x + w - 12 - shown * 17 - 2) + '" y="' + (by + bh / 2 + 1) + '">+' + more + '</text>';
        });
        s += '</g>';
      });
    });

    /* title block */
    var legendKey = 'Most recent doc';
    if (!stack) {
      var tx = W - tbW;
      s += '<line class="sp-rule" x1="' + (tx + .5) + '" x2="' + (tx + .5) + '" y1="0" y2="' + H + '"/>';
      var ty = 0, kv = [['Sheet', 'Site plan'], ['Projects', String(projects.length)], ['Docs', String(docCount)], ['Updated', latest && latest.updated || '']];
      s += '<text class="sp-name" x="' + (tx + 16) + '" y="' + (ty + 32) + '">Docs</text>';
      ty = 56;
      s += '<line class="sp-rule" x1="' + tx + '" x2="' + W + '" y1="' + ty + '" y2="' + ty + '"/>';
      kv.forEach(function (r) {
        if (ty + 52 > H) return;
        s += '<text class="sp-key" x="' + (tx + 16) + '" y="' + (ty + 17) + '">' + r[0] + '</text><text class="sp-lbl" x="' + (tx + 16) + '" y="' + (ty + 37) + '">' + esc(r[1]) + '</text>';
        ty += 52;
        s += '<line class="sp-fine" x1="' + tx + '" x2="' + W + '" y1="' + ty + '" y2="' + ty + '"/>';
      });
      if (ty + 40 <= H) s += '<rect class="sp-lot is-latest" data-accent="' + projAccent(latest.project) + '" x="' + (tx + 16) + '" y="' + (ty + 14) + '" width="12" height="12"/><text class="sp-key" x="' + (tx + 38) + '" y="' + (ty + 21) + '">' + legendKey + '</text>';
    } else {
      var by2 = H - tbH;
      s += '<line class="sp-rule" x1="0" x2="' + W + '" y1="' + by2 + '" y2="' + by2 + '"/>';
      s += '<text class="sp-lbl" x="' + PAD + '" y="' + (by2 + 22) + '">Site plan: ' + projects.length + (projects.length === 1 ? ' project, ' : ' projects, ') + docCount + (docCount === 1 ? ' doc' : ' docs') + '</text>';
      s += '<rect class="sp-lot is-latest" data-accent="' + projAccent(latest.project) + '" x="' + PAD + '" y="' + (by2 + 42) + '" width="12" height="12"/><text class="sp-key" x="' + (PAD + 22) + '" y="' + (by2 + 49) + '">' + legendKey + '</text>';
    }
    host.innerHTML = '<svg class="site-plan" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="group" aria-label="Site plan of all docs, one plot per project">' + s + '</svg>';
  }

  function buildHome() {
    var plan = $('#home-plan'), recent = $('#home-recent'), all = $('#home-all');
    if (!plan && !recent && !all) return;
    if (!DOCS.length) {
      [plan, recent, all].forEach(function (n) {
        if (n) n.innerHTML = '<p class="muted">No docs indexed yet. Run <code>uv run ~/docs/_kit/build_index.py</code>.</p>';
      });
      return;
    }
    var projects = projectModel();
    var byDate = DOCS.slice().sort(function (a, b) { return (b.updated || '').localeCompare(a.updated || '') || a.title.localeCompare(b.title); });
    var latest = byDate[0];
    function row(d, where, sum) {
      return '<li><a href="' + hrefFor(d.path) + '"><span class="dl-title">' + esc(d.title) + '</span>' +
        (where ? '<span class="dl-where">' + esc(d.project) + ' / ' + esc(d.group) + '</span>' : '') +
        (d.updated ? '<time class="dl-date" datetime="' + esc(d.updated) + '">' + esc(d.updated) + '</time>' : '') +
        (sum && d.summary ? '<span class="dl-sum">' + esc(d.summary) + '</span>' : '') + '</a></li>';
    }
    if (plan) {
      var lastW = 0, raf = 0;
      var redraw = function () { raf = 0; var w = Math.floor(plan.clientWidth); if (w && w !== lastW) { lastW = w; drawPlan(plan, projects, latest, DOCS.length); } };
      redraw();
      if (window.ResizeObserver) new ResizeObserver(function () { if (!raf) raf = requestAnimationFrame(redraw); }).observe(plan);
      else on(window, 'resize', redraw);
    }
    if (recent) recent.innerHTML = byDate.slice(0, 8).map(function (d) { return row(d, true, false); }).join('');
    if (all) {
      all.innerHTML = projects.map(function (p) {
        return '<section class="proj-block"><h3>' + esc(projTitle(p.name)) + '<span class="proj-count">' + p.docs.length + (p.docs.length === 1 ? ' doc' : ' docs') + '</span></h3>' +
          p.groups.map(function (g) {
            return '<h4>' + esc(g.name) + '</h4><ul class="doc-list">' + g.docs.map(function (d) { return row(d, false, true); }).join('') + '</ul>';
          }).join('') + '</section>';
      }).join('');
    }
  }

  /* ---------- init ---------- */
  function init() {
    buildChrome();
    buildToc();
    wrapTables();
    initCode();
    initTabs();
    buildMeta();
    prepareFlows();
    $$('figure.stepper').forEach(initStepper);
    buildHome();
    buildSearch();
    /* jump to hash target again now that layout is final */
    if (location.hash.length > 1) {
      var t = doc.getElementById(safeDecode(location.hash.slice(1)));
      if (t) t.scrollIntoView();
    }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
