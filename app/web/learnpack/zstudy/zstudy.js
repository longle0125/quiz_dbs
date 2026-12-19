"use strict";
// Zstudy overlay for the embedded LearnPack app. Loaded from index.html right after app.js.
//
// It does four things:
//   1. keeps the iframe theme in step with the Zstudy parent ("zstudy.theme" + zstudy-theme messages);
//   2. tells the parent which page is open (zstudy-ready / zstudy-route);
//   3. hands /pdf/ links to the parent's PDF reader (zstudy-open-doc), or opens them in a new tab
//      when LearnPack runs standalone;
//   4. sends zstudy-home when the "Về Zstudy" link is clicked inside the iframe.
// The bridge only talks to the same-origin parent window.
(function () {
  const EMBEDDED = window.parent !== window;
  const root = document.documentElement;
  const THEME_KEY = "zstudy.theme";
  if (EMBEDDED) root.classList.add("zs-embedded");

  // ---------- bridge plumbing ----------
  function post(msg) {
    if (!EMBEDDED) return;
    try { window.parent.postMessage(msg, location.origin); } catch (e) {}
  }

  // ---------- theme: Zstudy owns light/dark while embedded ----------
  function readParentTheme() {
    if (!EMBEDDED) return null;
    try {
      const stored = window.parent.localStorage.getItem(THEME_KEY);
      if (stored === "dark" || stored === "light") return stored;
    } catch (e) {}
    try {
      const mode = window.parent.document.documentElement.dataset.theme;
      if (mode === "dark" || mode === "light") return mode;
    } catch (e) {}
    return null;
  }

  // Applies the theme through LearnPack's own applyTheme() and "theme" store so the whole UI,
  // including the code-highlighting stylesheets, follows along.
  function applyZstudyTheme(theme) {
    if (theme !== "light" && theme !== "dark") return;
    try { localStorage.setItem("theme", theme); } catch (e) {}
    try {
      if (typeof applyTheme === "function") applyTheme(theme);
      else root.dataset.theme = theme;
    } catch (e) {
      root.dataset.theme = theme;
    }
  }

  if (EMBEDDED) {
    const initial = readParentTheme();
    if (initial) applyZstudyTheme(initial);
  }

  // Parent -> iframe messages. Only the same-origin parent window is trusted.
  window.addEventListener("message", (event) => {
    if (!EMBEDDED || event.source !== window.parent || event.origin !== location.origin) return;
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "zstudy-theme" && (data.theme === "light" || data.theme === "dark")) applyZstudyTheme(data.theme);
  });

  // Fallback for the parent's own theme switch: same-origin windows receive storage events too.
  window.addEventListener("storage", (event) => {
    if (!EMBEDDED || event.key !== THEME_KEY) return;
    if (event.newValue === "light" || event.newValue === "dark") applyZstudyTheme(event.newValue);
  });

  // Standalone ("Mở tab mới"): LearnPack's own theme control is the only one on screen. Mirror a
  // light/dark choice into Zstudy's "zstudy.theme" (and drop it for "system") so the Zstudy shell
  // and the next standalone tab open on the same theme that is visible here.
  if (!EMBEDDED) {
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || !target.closest("#theme-btn, [data-theme-set]")) return;
      setTimeout(() => {
        let mode = null;
        try { mode = localStorage.getItem("theme"); } catch (e) {}
        try {
          if (mode === "light" || mode === "dark") localStorage.setItem(THEME_KEY, mode);
          else if (mode === "system") { localStorage.removeItem(THEME_KEY); localStorage.removeItem("dbstudy.theme"); }
        } catch (e) {}
      }, 0);
    });
  }

  // ---------- route announcements ----------
  function decode(part) {
    try { return decodeURIComponent(part); } catch (e) { return part; }
  }

  function currentRoute() {
    const raw = location.hash || "";
    const parts = raw.split("?")[0].replace(/^#\/?/, "").split("/").filter(Boolean).map(decode);
    const cid = parts[0], kind = parts[1], id = parts[2];
    const course = (typeof S !== "undefined" && S && S.course) || null;
    const known = (typeof S !== "undefined" && S && S.cid) || (course && course.id) || cid;
    const base = { type: "zstudy-route", hash: raw };

    if (!cid || cid !== known) return Object.assign(base, { view: "other", lessonId: null, title: document.title || "" });
    if (kind === "l" && id) {
      let title = "";
      if (course) {
        try { title = (allLessons().find((lesson) => lesson.id === id) || {}).title || ""; } catch (e) {}
      }
      return Object.assign(base, { view: "lesson", lessonId: id, title: title || document.title || "" });
    }
    if (kind === "review") {
      const enabled = !course || !course.features || course.features.review !== false;
      if (enabled) return Object.assign(base, { view: "review", lessonId: null, title: "Ôn lại" });
    }
    if (!kind) return Object.assign(base, { view: "dashboard", lessonId: null, title: (course && course.title) || document.title || "" });
    return Object.assign(base, { view: "other", lessonId: null, title: document.title || "" });
  }

  let readySent = false, lastRouteKey = "";
  function sqlShortcut(cid, home) {
    const nav = document.querySelector(".zs-lesson-nav");
    if (cid !== "co2013" || !nav) return;
    const id = currentRoute().lessonId;
    import("../../sql-links.js").then(({sqlLink}) => {
      const link = sqlLink(id);
      if (!link || !nav.isConnected || nav.querySelector("#lp-sql")) return;
      const a = document.createElement("a");
      a.id = "lp-sql"; a.className = "cd-tab"; a.href = home.split("#")[0] + link.hash;
      a.target = "_top"; a.textContent = link.label; a.title = link.name;
      nav.append(a);
    });
  }

  function announce() {
    const state = typeof S !== "undefined" && S;
    const cid = state && state.cid;
    const home = cid && state.courses?.[0]?.id!==cid ? '/s/'+encodeURIComponent(cid)+'/#home' : '/#home';
    for (const link of document.querySelectorAll('[data-zs-home]')) link.href=home;
    sqlShortcut(cid,home);
    if (!EMBEDDED) return;
    if (!readySent) {
      readySent = true;
      post({ type: "zstudy-ready" });
    }
    // The same page can be announced from the initial script run, the load event and route();
    // only pass a message on when something actually changed.
    const message = currentRoute();
    const key = JSON.stringify(message);
    if (key === lastRouteKey) return;
    lastRouteKey = key;
    post(message);
  }

  // app.js calls ZstudyBridge.announce() from route()'s finally block, i.e. after every page render.
  window.ZstudyBridge = { announce, currentRoute, isEmbedded: EMBEDDED };
  announce();  // the first route may already have rendered before this file was evaluated
  window.addEventListener("load", announce);
  window.addEventListener("pageshow", (event) => { if (event.persisted) announce(); });

  // ---------- PDF links and the back-to-Zstudy control ----------
  // Matches /pdf/<doc>[#page=<n>] links, whether the pack wrote a relative path or the absolute
  // http://127.0.0.1:2013/pdf/... URL. Returns the <doc>:<page> ref the Zstudy reader expects.
  function pdfLink(anchor) {
    const raw = anchor.getAttribute("href") || "";
    if (!raw || raw.charAt(0) === "#") return null;
    let url;
    try { url = new URL(raw, location.href); } catch (e) { return null; }
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const match = url.pathname.match(/^\/pdf\/([^/]+)\/?$/);
    if (!match) return null;
    const localHost = /^(127\.0\.0\.1|localhost|\[::1\])$/.test(url.hostname);
    if (url.origin !== location.origin && !localHost) return null;
    let doc = decode(match[1]).replace(/\.pdf$/i, "");
    if (!doc) return null;
    const pageMatch = url.hash.match(/(?:^#|&)page=(\d+)/) || url.search.match(/[?&]page=(\d+)/);
    const page = pageMatch ? Math.max(1, parseInt(pageMatch[1], 10) || 1) : 1;
    // Pack resources are built as http://127.0.0.1:2013/pdf/...; when Zstudy runs on another port
    // (or localhost instead of 127.0.0.1), point the standalone/new-tab fallback at this origin.
    // The parent ignores the origin and uses the <doc>:<page> ref, so the embedded hand-off is unchanged.
    const href = url.origin === location.origin ? url.href : new URL(url.pathname + url.search + url.hash, location.origin).href;
    return { href, doc, page, ref: doc + ":" + page };
  }

  // Capture phase: hand the click to Zstudy before LearnPack's own link handlers (in-app browser,
  // markdown links, etc.) see it.
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    // "Về Zstudy": ask the parent to go home; in a standalone tab the link navigates to /#home.
    if (EMBEDDED && target.closest(".zs-subject-list")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      post({type:"zstudy-select"});
      return;
    }
    if (EMBEDDED && target.closest("[data-zs-home]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      post({ type: "zstudy-home" });
      return;
    }

    const anchor = target.closest("a[href]");
    if (!anchor) return;
    const info = pdfLink(anchor);
    if (!info) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (EMBEDDED) post({ type: "zstudy-open-doc", href: info.href, ref: info.ref });
    else window.open(info.href, "_blank", "noopener");
  }, true);
})();
