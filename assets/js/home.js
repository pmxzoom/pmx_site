/* ==========================================================================
   Home Page Controller
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  if (!App) return;

  App.init().then(function (site) {
    renderHero(site);
    return Promise.all([
      App.getPostsIndex(),
      App.getPatternsData(),
      App.getProjectsData()
    ]);
  }).then(function (results) {
    var posts = results[0];
    var patternsData = results[1];
    var projectsData = results[2];

    renderMetrics(posts, patternsData, projectsData);
    renderSpotlight(posts);
    renderRecentPosts(posts);
    renderPatternCategories(patternsData);
    renderFeaturedProjects(projectsData);
    renderPopularTags(posts);
  }).catch(function (err) {
    console.error(err);
  });

  function renderHero(site) {
    var host = document.getElementById("hero-section");
    if (!host || !site.hero) return;
    var h = site.hero;

    host.innerHTML =
      '<div class="hero-eyebrow"><span class="pulse-dot"></span><span>' + App.escapeHtml(h.eyebrow) + "</span></div>" +
      '<h1 class="hero-title">' + App.escapeHtml(h.titlePrefix) + '<span class="gradient-text">' + App.escapeHtml(h.titleHighlight) + "</span></h1>" +
      '<p class="hero-subtitle">' + App.escapeHtml(h.subtitle) + "</p>" +
      '<div class="hero-cta">' +
        '<a class="btn btn-primary" href="' + App.escapeHtml(h.primaryCta.href) + '">' + App.escapeHtml(h.primaryCta.label) + "</a>" +
        '<a class="btn btn-secondary" href="' + App.escapeHtml(h.secondaryCta.href) + '">' + App.escapeHtml(h.secondaryCta.label) + "</a>" +
        '<button type="button" class="btn btn-secondary" id="hero-search-trigger">Quick Search (⌘K)</button>' +
      "</div>" +
      '<div class="hero-metrics" id="hero-metrics"></div>';

    var btn = document.getElementById("hero-search-trigger");
    if (btn) btn.addEventListener("click", App.openSearchModal);
  }

  function renderMetrics(posts, patternsData, projectsData) {
    var host = document.getElementById("hero-metrics");
    if (!host) return;
    var tagSet = new Set();
    posts.forEach(function (p) { (p.tags || []).forEach(function (t) { tagSet.add(t); }); });

    var items = [
      { val: posts.length, label: "Technical Articles" },
      { val: (patternsData.patterns || []).length, label: "C++ GoF Patterns" },
      { val: (projectsData.projects || []).length, label: "Featured Projects" },
      { val: tagSet.size, label: "Topic Tags" }
    ];

    host.innerHTML = items.map(function (m) {
      return (
        '<div class="metric-box">' +
          '<div class="metric-val">' + App.escapeHtml(String(m.val)) + "</div>" +
          '<div class="metric-label">' + App.escapeHtml(m.label) + "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderSpotlight(posts) {
    var host = document.getElementById("spotlight-container");
    if (!host || !posts.length) return;
    var featured = posts.find(function (p) { return p.featured; }) || posts[0];
    var url = "/post/?slug=" + encodeURIComponent(featured.slug);
    var highlights = (featured.highlights && featured.highlights.length)
      ? featured.highlights
      : [
          "Decoupled Markdown source rendered with TOC and syntax highlighting",
          "Practical systems patterns and production trade-offs",
          "Zero external dependencies and fast edge delivery"
        ];

    host.innerHTML =
      '<article class="spotlight-card">' +
        "<div>" +
          '<div class="spotlight-meta">' +
            '<span class="badge ' + App.categoryBadgeClass(featured.category) + '">Featured · ' + App.escapeHtml(featured.category) + "</span>" +
            "<span>" + App.escapeHtml(App.formatDate(featured.date)) + "</span>" +
            "<span>·</span>" +
            "<span>" + App.escapeHtml(String(featured.readMinutes || 5)) + " min read</span>" +
          "</div>" +
          '<h2 class="spotlight-title"><a href="' + url + '">' + App.escapeHtml(featured.title) + "</a></h2>" +
          '<p class="spotlight-excerpt">' + App.escapeHtml(featured.excerpt) + "</p>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">' +
            '<a class="btn btn-primary btn-sm" href="' + url + '">Read Article →</a>' +
            '<div class="tag-list">' +
              (featured.tags || []).map(function (t) {
                return '<a class="tag-pill" href="/tags/?tag=' + encodeURIComponent(t) + '">#' + App.escapeHtml(t) + "</a>";
              }).join("") +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="spotlight-aside">' +
          '<div>' +
            '<div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--accent);margin-bottom:12px;">Key Takeaways</div>' +
            '<ul class="spotlight-highlights">' +
              highlights.map(function (item) {
                return "<li><span>" + App.escapeHtml(item) + "</span></li>";
              }).join("") +
            "</ul>" +
          "</div>" +
          '<div style="margin-top:18px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.16);font-size:0.8rem;color:#94a3b8;">' +
            "Updated & verified for modern C++20/23 and edge workflows." +
          "</div>" +
        "</div>" +
      "</article>";
  }

  function renderRecentPosts(posts) {
    var host = document.getElementById("recent-posts-grid");
    if (!host) return;
    host.innerHTML = posts.slice(0, 4).map(App.renderPostCard).join("");
  }

  function renderPatternCategories(patternsData) {
    var host = document.getElementById("pattern-categories-grid");
    if (!host) return;
    var cats = patternsData.categories || [];
    host.innerHTML = cats.map(function (cat) {
      return (
        '<a class="card" href="/patterns/?cat=' + encodeURIComponent(cat.name) + '">' +
          '<div class="post-card-top">' +
            '<span class="badge ' + App.categoryBadgeClass(cat.name) + '">' + App.escapeHtml(cat.name) + "</span>" +
            '<span style="font-family:var(--font-mono);font-size:0.82rem;color:var(--text-muted);">' + App.escapeHtml(String(cat.count)) + " patterns</span>" +
          "</div>" +
          '<h3 class="post-card-title">' + App.escapeHtml(cat.name) + " Patterns</h3>" +
          '<p class="post-card-excerpt" style="margin-bottom:0;">' + App.escapeHtml(cat.description) + "</p>" +
        "</a>"
      );
    }).join("");
  }

  function renderFeaturedProjects(projectsData) {
    var host = document.getElementById("featured-projects-grid");
    if (!host) return;
    var projects = (projectsData.projects || []).slice(0, 2);
    host.innerHTML = projects.map(function (proj) {
      return (
        '<article class="card">' +
          '<div class="post-card-top">' +
            '<span class="badge badge-green">' + App.escapeHtml(proj.status) + "</span>" +
            '<span style="font-size:0.8rem;color:var(--text-muted);">' + App.escapeHtml(proj.category) + "</span>" +
          "</div>" +
          '<h3 class="post-card-title">' + App.escapeHtml(proj.name) + "</h3>" +
          '<p class="post-card-excerpt">' + App.escapeHtml(proj.summary) + "</p>" +
          '<div class="post-card-footer">' +
            '<div class="tag-list">' +
              (proj.stack || []).map(function (s) {
                return '<span class="tag-pill">' + App.escapeHtml(s) + "</span>";
              }).join("") +
            "</div>" +
            (proj.links && proj.links[0]
              ? '<a class="section-link" href="' + App.escapeHtml(proj.links[0].href) + '">Details →</a>'
              : "") +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function renderPopularTags(posts) {
    var host = document.getElementById("home-tags-cloud");
    if (!host) return;
    var counts = {};
    posts.forEach(function (p) {
      (p.tags || []).forEach(function (t) {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    var sorted = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a] || a.localeCompare(b);
    });
    host.innerHTML = sorted.map(function (tag) {
      return '<a class="tag-pill" href="/tags/?tag=' + encodeURIComponent(tag) + '">#' + App.escapeHtml(tag) + ' <span style="opacity:0.65;">(' + counts[tag] + ")</span></a>";
    }).join("");
  }
})();
