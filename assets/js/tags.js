/* ==========================================================================
   Tags & Archive Explorer Controller (/tags/)
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  if (!App) return;

  var allPosts = [];
  var selectedTag = "";

  App.init().then(function () {
    return App.getPostsIndex();
  }).then(function (posts) {
    allPosts = posts;
    var params = new URLSearchParams(window.location.search);
    selectedTag = params.get("tag") || "";
    renderTagCloud();
    renderFilteredByTag();
    renderArchive();
  });

  function renderTagCloud() {
    var host = document.getElementById("tags-cloud");
    if (!host) return;
    var counts = {};
    allPosts.forEach(function (p) {
      (p.tags || []).forEach(function (t) {
        counts[t] = (counts[t] || 0) + 1;
      });
    });

    var tags = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b);
    });

    var allBtn = '<button type="button" class="tag-pill' + (!selectedTag ? " active" : "") + '" data-tag-select="">All Topics (' + allPosts.length + ")</button>";
    var tagBtns = tags.map(function (tag) {
      var active = selectedTag === tag ? " active" : "";
      return '<button type="button" class="tag-pill' + active + '" data-tag-select="' + App.escapeHtml(tag) + '">#' + App.escapeHtml(tag) + " (" + counts[tag] + ")</button>";
    }).join("");

    host.innerHTML = allBtn + tagBtns;

    host.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tag-select]");
      if (!btn) return;
      selectedTag = btn.getAttribute("data-tag-select");
      host.querySelectorAll(".tag-pill").forEach(function (el) {
        el.classList.toggle("active", el === btn);
      });
      renderFilteredByTag();
    });
  }

  function renderFilteredByTag() {
    var section = document.getElementById("tag-filtered-section");
    var heading = document.getElementById("tag-filtered-heading");
    var grid = document.getElementById("tag-filtered-grid");
    if (!section || !grid) return;

    if (!selectedTag) {
      section.style.display = "none";
      return;
    }

    var matches = allPosts.filter(function (p) {
      return (p.tags || []).indexOf(selectedTag) !== -1;
    });

    section.style.display = "block";
    if (heading) {
      heading.textContent = "#" + selectedTag + " (" + matches.length + (matches.length === 1 ? " article" : " articles") + ")";
    }
    grid.innerHTML = matches.map(App.renderPostCard).join("");
  }

  function renderArchive() {
    var host = document.getElementById("archive-timeline");
    if (!host) return;

    var byYear = {};
    allPosts.forEach(function (p) {
      var yr = (p.date || "2026").slice(0, 4);
      if (!byYear[yr]) byYear[yr] = [];
      byYear[yr].push(p);
    });

    var years = Object.keys(byYear).sort(function (a, b) { return b.localeCompare(a); });
    host.innerHTML = years.map(function (yr) {
      var rows = byYear[yr].map(function (p) {
        return (
          '<a class="archive-row" href="/post/?slug=' + encodeURIComponent(p.slug) + '">' +
            '<div style="display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;">' +
              '<span class="archive-date">' + App.escapeHtml(p.date) + "</span>" +
              '<span style="font-weight:600;">' + App.escapeHtml(p.title) + "</span>" +
            "</div>" +
            '<span class="badge ' + App.categoryBadgeClass(p.category) + '">' + App.escapeHtml(p.category) + "</span>" +
          "</a>"
        );
      }).join("");
      return '<div class="archive-year"><h2>' + App.escapeHtml(yr) + "</h2>" + rows + "</div>";
    }).join("");
  }
})();
