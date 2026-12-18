// Runs before the first paint (loaded from <head> as a local file so the server's CSP
// script-src 'self' allows it). Kept separate from app.js so the theme is applied before CSS paints.
//
// server.py / build-web may fill in the API token. Left as the placeholder (static hosting),
// app.js runs as the web version (STATIC): IndexedDB storage and no API server.
window.LEARN_TOKEN = "__TOKEN__";

(function () {
  try {
    var root = document.documentElement;
    var embedded = window.parent !== window;
    if (embedded) root.classList.add("zs-embedded");

    // Zstudy owns the theme when LearnPack is embedded: read the parent's choice (same origin)
    // before the first paint. Standalone ("Mở tab mới") follows Zstudy's saved choice too, then
    // LearnPack's own "theme" setting, so a dark Zstudy shell opens a dark LearnPack tab.
    var parentTheme = null;
    if (embedded) {
      try { parentTheme = window.parent.localStorage.getItem("zstudy.theme"); } catch (e) {}
      if (parentTheme !== "dark" && parentTheme !== "light") {
        try {
          var parentMode = window.parent.document.documentElement.dataset.theme;
          if (parentMode === "dark" || parentMode === "light") parentTheme = parentMode;
        } catch (e) {}
      }
    }

    var zstudyTheme = null;
    try { zstudyTheme = localStorage.getItem("zstudy.theme"); } catch (e) {}
    var own = null;
    try { own = localStorage.getItem("theme"); } catch (e) {}
    var theme = null;
    if (embedded) {
      // Zstudy defaults to light unless the parent says dark.
      theme = parentTheme === "dark" ? "dark" : "light";
    } else if (zstudyTheme === "dark" || zstudyTheme === "light") {
      theme = zstudyTheme;
    } else if (own === "dark" || own === "light" || own === "system") {
      theme = own;
    }

    if (theme === "dark" || theme === "light") {
      root.dataset.theme = theme;
      // Keep LearnPack's own theme storage in step so app.js's applyTheme() starts on the same value.
      if (own !== theme) { try { localStorage.setItem("theme", theme); } catch (e) {} }
    }
  } catch (e) {}
})();
