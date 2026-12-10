/* ==========================================================================
   404 Page Controller
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  if (!App) return;
  App.init();
  var btn = document.getElementById("notfound-search-btn");
  if (btn) btn.addEventListener("click", App.openSearchModal);
})();
