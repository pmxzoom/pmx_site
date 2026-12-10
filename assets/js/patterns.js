/* ==========================================================================
   C++ GoF Design Patterns Reference Controller (/patterns/)
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  var Md = window.BlogMarkdown;
  if (!App || !Md) return;

  var catalog = { categories: [], patterns: [] };
  var state = {
    category: "All",
    query: ""
  };

  App.init().then(function () {
    return App.getPatternsData();
  }).then(function (data) {
    catalog = data;
    readUrlParams();
    renderCategoryTabs();
    bindSearch();
    renderPatterns();
  });

  function readUrlParams() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("cat")) state.category = params.get("cat");
    if (params.get("q")) {
      state.query = params.get("q");
      var input = document.getElementById("patterns-search-input");
      if (input) input.value = state.query;
    }
  }

  function renderCategoryTabs() {
    var host = document.getElementById("pattern-tabs");
    if (!host) return;
    var tabs = [{ name: "All", count: catalog.patterns.length }].concat(
      (catalog.categories || []).map(function (c) {
        return { name: c.name, count: c.count };
      })
    );

    host.innerHTML = tabs.map(function (t) {
      var active = state.category.toLowerCase() === t.name.toLowerCase() ? " active" : "";
      return (
        '<button type="button" class="filter-tab' + active + '" data-pat-cat="' + App.escapeHtml(t.name) + '">' +
          App.escapeHtml(t.name) + " (" + t.count + ")" +
        "</button>"
      );
    }).join("");

    host.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-pat-cat]");
      if (!btn) return;
      state.category = btn.getAttribute("data-pat-cat");
      host.querySelectorAll(".filter-tab").forEach(function (el) {
        el.classList.toggle("active", el === btn);
      });
      renderPatterns();
    });
  }

  function bindSearch() {
    var input = document.getElementById("patterns-search-input");
    if (!input) return;
    input.addEventListener("input", function () {
      state.query = input.value;
      renderPatterns();
    });
  }

  function renderPatterns() {
    var host = document.getElementById("patterns-grid");
    var counter = document.getElementById("patterns-count");
    if (!host) return;

    var q = state.query.trim().toLowerCase();
    var filtered = (catalog.patterns || []).filter(function (pat) {
      if (state.category !== "All" && pat.category.toLowerCase() !== state.category.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      var hay = (pat.name + " " + pat.category + " " + pat.intent + " " + pat.useCase + " " + pat.tradeoff + " " + pat.code).toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (counter) {
      counter.textContent = filtered.length + " / " + catalog.patterns.length + " patterns";
    }

    if (!filtered.length) {
      host.innerHTML =
        '<div class="empty-state" style="grid-column:1/-1;">' +
          '<p style="font-weight:600;margin-bottom:6px;">No design pattern matches your filter</p>' +
          '<p style="font-size:0.9rem;">Try searching by intent (e.g. "tree", "undo", "cache") or reset the category tab.</p>' +
        "</div>";
      return;
    }

    host.innerHTML = filtered.map(function (pat) {
      return (
        '<article class="pattern-card" id="' + App.escapeHtml(pat.id) + '">' +
          '<div class="pattern-head">' +
            '<div class="pattern-title-row">' +
              "<h3>" + App.escapeHtml(pat.name) + "</h3>" +
              '<span class="badge ' + App.categoryBadgeClass(pat.category) + '">' + App.escapeHtml(pat.category) + "</span>" +
            "</div>" +
            '<p class="pattern-intent">' + App.escapeHtml(pat.intent) + "</p>" +
          "</div>" +
          '<div class="pattern-note">' +
            "<div><strong>Use case:</strong> " + App.escapeHtml(pat.useCase) + "</div>" +
            '<div style="margin-top:4px;"><strong>Trade-off:</strong> ' + App.escapeHtml(pat.tradeoff) + "</div>" +
          "</div>" +
          Md.renderCodeBlock(pat.code, "cpp") +
        "</article>"
      );
    }).join("");
  }
})();
