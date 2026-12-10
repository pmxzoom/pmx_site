/* ==========================================================================
   Projects Showcase Controller (/projects/)
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  if (!App) return;

  var allProjects = [];
  var activeCategory = "All";

  App.init().then(function () {
    return App.getProjectsData();
  }).then(function (data) {
    allProjects = data.projects || [];
    renderTabs();
    renderProjects();
  });

  function renderTabs() {
    var host = document.getElementById("projects-tabs");
    if (!host) return;
    var cats = ["All"];
    allProjects.forEach(function (p) {
      if (p.category && cats.indexOf(p.category) === -1) cats.push(p.category);
    });

    host.innerHTML = cats.map(function (c) {
      return '<button type="button" class="filter-tab' + (c === activeCategory ? " active" : "") + '" data-proj-cat="' + App.escapeHtml(c) + '">' + App.escapeHtml(c) + "</button>";
    }).join("");

    host.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-proj-cat]");
      if (!btn) return;
      activeCategory = btn.getAttribute("data-proj-cat");
      host.querySelectorAll(".filter-tab").forEach(function (t) {
        t.classList.toggle("active", t === btn);
      });
      renderProjects();
    });
  }

  function renderProjects() {
    var grid = document.getElementById("projects-grid");
    if (!grid) return;

    var list = activeCategory === "All"
      ? allProjects
      : allProjects.filter(function (p) { return p.category === activeCategory; });

    grid.innerHTML = list.map(function (proj) {
      var statusCls = proj.status === "Active" ? "badge-green" : (proj.status === "Stable" ? "badge-accent" : "badge-amber");
      var highlights = (proj.highlights || []).map(function (h) {
        return '<li style="margin-bottom:4px;">' + App.escapeHtml(h) + "</li>";
      }).join("");
      var links = (proj.links || []).map(function (l) {
        var ext = /^https?:\/\//i.test(l.href) ? ' target="_blank" rel="noopener noreferrer"' : "";
        return '<a class="btn btn-secondary btn-sm" href="' + App.escapeHtml(l.href) + '"' + ext + ">" + App.escapeHtml(l.label) + "</a>";
      }).join("");

      return (
        '<article class="card">' +
          '<div class="post-card-top">' +
            '<span class="badge ' + statusCls + '">' + App.escapeHtml(proj.status) + "</span>" +
            '<span style="font-size:0.8rem;color:var(--text-muted);">' + App.escapeHtml(proj.category) + "</span>" +
          "</div>" +
          '<h2 class="post-card-title" style="font-size:1.25rem;">' + App.escapeHtml(proj.name) + "</h2>" +
          '<p class="post-card-excerpt">' + App.escapeHtml(proj.summary) + "</p>" +
          '<ul style="padding-left:1.2em;color:var(--text-secondary);font-size:0.88rem;margin-bottom:18px;">' + highlights + "</ul>" +
          '<div class="tag-list" style="margin-bottom:18px;">' +
            (proj.stack || []).map(function (s) {
              return '<span class="tag-pill">' + App.escapeHtml(s) + "</span>";
            }).join("") +
          "</div>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:auto;">' + links + "</div>" +
        "</article>"
      );
    }).join("");
  }
})();
