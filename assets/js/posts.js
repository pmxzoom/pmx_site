/* ==========================================================================
   Articles Index Controller (/posts/)
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  if (!App) return;

  var allPosts = [];
  var state = {
    category: "All",
    query: "",
    sort: "newest"
  };

  App.init().then(function () {
    return App.getPostsIndex();
  }).then(function (posts) {
    allPosts = posts;
    readUrlParams();
    renderCategoryTabs();
    bindControls();
    renderList();
  });

  function readUrlParams() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("cat")) state.category = params.get("cat");
    if (params.get("q")) {
      state.query = params.get("q");
      var input = document.getElementById("posts-search-input");
      if (input) input.value = state.query;
    }
  }

  function renderCategoryTabs() {
    var host = document.getElementById("category-tabs");
    if (!host) return;
    var cats = ["All"];
    allPosts.forEach(function (p) {
      if (p.category && cats.indexOf(p.category) === -1) cats.push(p.category);
    });
    cats.push("Saved");

    host.innerHTML = cats.map(function (cat) {
      var active = state.category === cat ? " active" : "";
      return '<button type="button" class="filter-tab' + active + '" data-cat="' + App.escapeHtml(cat) + '">' + App.escapeHtml(cat) + "</button>";
    }).join("");

    host.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.category = btn.getAttribute("data-cat");
      host.querySelectorAll(".filter-tab").forEach(function (t) {
        t.classList.toggle("active", t === btn);
      });
      renderList();
    });
  }

  function bindControls() {
    var input = document.getElementById("posts-search-input");
    var sortSelect = document.getElementById("posts-sort-select");

    if (input) {
      input.addEventListener("input", function () {
        state.query = input.value;
        renderList();
      });
    }
    if (sortSelect) {
      sortSelect.addEventListener("change", function () {
        state.sort = sortSelect.value;
        renderList();
      });
    }
  }

  function renderList() {
    var grid = document.getElementById("posts-grid");
    var counter = document.getElementById("posts-count");
    if (!grid) return;

    var bookmarks = App.getBookmarks();
    var q = state.query.trim().toLowerCase();

    var filtered = allPosts.filter(function (p) {
      if (state.category === "Saved") {
        if (bookmarks.indexOf(p.slug) === -1) return false;
      } else if (state.category !== "All" && p.category !== state.category) {
        return false;
      }
      if (!q) return true;
      var hay = (p.title + " " + p.excerpt + " " + p.category + " " + (p.tags || []).join(" ")).toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    filtered.sort(function (a, b) {
      if (state.sort === "oldest") return new Date(a.date) - new Date(b.date);
      if (state.sort === "shortest") return (a.readMinutes || 5) - (b.readMinutes || 5);
      if (state.sort === "longest") return (b.readMinutes || 5) - (a.readMinutes || 5);
      return new Date(b.date) - new Date(a.date);
    });

    if (counter) {
      counter.textContent = filtered.length + (filtered.length === 1 ? " article" : " articles");
    }

    if (!filtered.length) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column:1/-1;">' +
          '<p style="font-weight:600;margin-bottom:6px;">No matching articles found</p>' +
          '<p style="font-size:0.9rem;">Try clearing your search query or selecting another category.</p>' +
        "</div>";
      return;
    }

    grid.innerHTML = filtered.map(App.renderPostCard).join("");
  }
})();
