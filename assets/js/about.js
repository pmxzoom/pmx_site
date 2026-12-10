/* ==========================================================================
   About Page Controller (/about/)
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  if (!App) return;

  App.init().then(function (site) {
    return Promise.all([site, App.getAboutData()]);
  }).then(function (results) {
    var site = results[0];
    var about = results[1];
    renderAbout(site, about);
  });

  function renderAbout(site, about) {
    var host = document.getElementById("about-content");
    if (!host) return;

    var introHtml = (about.intro || []).map(function (p) {
      return '<p style="color:var(--text-secondary);font-size:1.02rem;margin-bottom:14px;">' + App.escapeHtml(p) + "</p>";
    }).join("");

    var principlesHtml = (about.principles || []).map(function (item) {
      return (
        '<div class="card">' +
          '<h3 style="font-size:1.05rem;font-weight:700;margin-bottom:8px;">' + App.escapeHtml(item.title) + "</h3>" +
          '<p style="color:var(--text-secondary);font-size:0.92rem;">' + App.escapeHtml(item.detail) + "</p>" +
        "</div>"
      );
    }).join("");

    var stackHtml = (about.stack || []).map(function (group) {
      return (
        '<div class="card">' +
          '<div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--accent);margin-bottom:12px;">' + App.escapeHtml(group.group) + "</div>" +
          '<div class="tag-list">' +
            (group.items || []).map(function (it) {
              return '<span class="tag-pill">' + App.escapeHtml(it) + "</span>";
            }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("");

    var timelineHtml = (about.timeline || []).map(function (ev) {
      return (
        '<div class="timeline-item">' +
          '<div class="timeline-year">' + App.escapeHtml(ev.year) + "</div>" +
          '<h3 style="font-size:1.05rem;font-weight:700;margin-bottom:4px;">' + App.escapeHtml(ev.title) + "</h3>" +
          '<p style="color:var(--text-secondary);font-size:0.92rem;">' + App.escapeHtml(ev.desc) + "</p>" +
        "</div>"
      );
    }).join("");

    var author = site.author || {};

    host.innerHTML =
      '<section class="card" style="margin-bottom:32px;padding:28px;">' +
        '<div style="display:flex;align-items:center;gap:18px;margin-bottom:18px;flex-wrap:wrap;">' +
          '<div class="avatar-circle">' + App.escapeHtml(author.initials || "PX") + "</div>" +
          "<div>" +
            '<h2 style="font-size:1.35rem;font-weight:700;">' + App.escapeHtml(author.name || "PMX") + "</h2>" +
            '<div style="color:var(--text-muted);font-size:0.9rem;">' + App.escapeHtml(author.role || "") + "</div>" +
          "</div>" +
        "</div>" +
        '<h3 style="font-size:1.25rem;font-weight:700;margin-bottom:14px;line-height:1.35;">' + App.escapeHtml(about.headline) + "</h3>" +
        introHtml +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;">' +
          '<a class="btn btn-primary btn-sm" href="/posts/">Read Articles</a>' +
          '<a class="btn btn-secondary btn-sm" href="/rss.xml">Subscribe via RSS</a>' +
          '<a class="btn btn-secondary btn-sm" href="https://github.com/pmxzoom/pmx_site" target="_blank" rel="noopener noreferrer">GitHub Repo</a>' +
        "</div>" +
      "</section>" +
      '<section class="section">' +
        '<div class="section-header"><div><h2 class="section-title">Engineering Principles</h2></div></div>' +
        '<div class="grid-3">' + principlesHtml + "</div>" +
      "</section>" +
      '<section class="section">' +
        '<div class="section-header"><div><h2 class="section-title">Core Stack & Focus</h2></div></div>' +
        '<div class="grid-3">' + stackHtml + "</div>" +
      "</section>" +
      '<section class="section">' +
        '<div class="section-header"><div><h2 class="section-title">Site Evolution</h2></div></div>' +
        '<div class="timeline">' + timelineHtml + "</div>" +
      "</section>";
  }
})();
