/* ==========================================================================
   Shared Site Shell, Theme, Bookmarks, Global Search (Cmd+K), and Helpers
   ========================================================================== */

window.BlogApp = (function () {
  var cache = {};
  var BOOKMARKS_KEY = "pmx_site_bookmarks";
  var THEME_KEY = "pmx_site_theme";

  function fetchJson(url) {
    if (cache[url]) return cache[url];
    cache[url] = fetch(url).then(function (res) {
      if (!res.ok) throw new Error("Failed to load " + url + " (" + res.status + ")");
      return res.json();
    });
    return cache[url];
  }

  function fetchText(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("Failed to load " + url + " (" + res.status + ")");
      return res.text();
    });
  }

  function getSiteConfig() {
    return fetchJson("/content/site.json");
  }

  function getPostsIndex() {
    return fetchJson("/content/posts/index.json").then(function (data) {
      return (data.posts || []).slice().sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
      });
    });
  }

  function getPatternsData() {
    return fetchJson("/content/patterns/gof.json");
  }

  function getProjectsData() {
    return fetchJson("/content/projects.json");
  }

  function getAboutData() {
    return fetchJson("/content/about.json");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDate(iso) {
    if (!iso) return "";
    var d = new Date(iso + "T00:00:00Z");
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC"
    });
  }

  function getBookmarks() {
    try {
      return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
    } catch (_) {
      return [];
    }
  }

  function isBookmarked(slug) {
    return getBookmarks().indexOf(slug) !== -1;
  }

  function toggleBookmark(slug) {
    var list = getBookmarks();
    var idx = list.indexOf(slug);
    var saved;
    if (idx === -1) {
      list.push(slug);
      saved = true;
    } else {
      list.splice(idx, 1);
      saved = false;
    }
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list));
    showToast(saved ? "Saved to reading list" : "Removed from reading list");
    return saved;
  }

  function showToast(msg) {
    var el = document.getElementById("site-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "site-toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () {
      el.classList.remove("show");
    }, 2200);
  }

  function initTheme() {
    var saved = localStorage.getItem(THEME_KEY);
    if (!saved) {
      saved = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    document.documentElement.setAttribute("data-theme", saved);
    return saved;
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute("data-theme") || "dark";
    var next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    updateThemeIcons(next);
  }

  function updateThemeIcons(theme) {
    document.querySelectorAll("[data-theme-icon]").forEach(function (el) {
      el.innerHTML = theme === "dark" ? sunSvg() : moonSvg();
    });
  }

  function sunSvg() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  }

  function moonSvg() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  }

  function searchSvg() {
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
  }

  function bookmarkSvg(filled) {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="' + (filled ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>';
  }

  function isActiveRoute(href) {
    var path = window.location.pathname.replace(/index\.html$/, "");
    if (href === "/") return path === "/" || path === "";
    return path.startsWith(href);
  }

  function renderHeader(site) {
    var headerHost = document.getElementById("site-header");
    if (!headerHost) return;

    var navHtml = (site.nav || []).map(function (item) {
      var active = isActiveRoute(item.href) ? " active" : "";
      return '<a class="nav-link' + active + '" href="' + escapeHtml(item.href) + '">' + escapeHtml(item.label) + "</a>";
    }).join("");

    headerHost.innerHTML =
      '<div class="site-header">' +
        '<div class="container header-inner">' +
          '<a class="brand" href="/">' +
            '<span class="brand-mark">' + escapeHtml(site.brandMark || "&lt;/&gt;") + "</span>" +
            "<span>" + escapeHtml(site.title) + "</span>" +
          "</a>" +
          '<nav class="nav-links desktop-nav" aria-label="Primary">' + navHtml + "</nav>" +
          '<div class="header-actions">' +
            '<button type="button" class="icon-btn search-trigger" id="open-search-btn" aria-label="Search site">' +
              '<span class="search-trigger-left">' + searchSvg() + "<span>Search...</span></span>" +
              '<span class="kbd">⌘K</span>' +
            "</button>" +
            '<button type="button" class="icon-btn" id="theme-toggle-btn" aria-label="Toggle color theme" title="Toggle theme">' +
              '<span data-theme-icon></span>' +
            "</button>" +
            '<button type="button" class="icon-btn mobile-menu-btn" id="mobile-menu-btn" aria-label="Toggle navigation menu">' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>' +
            "</button>" +
          "</div>" +
        "</div>" +
        '<div class="mobile-drawer" id="mobile-drawer">' +
          '<nav class="nav-links" aria-label="Mobile">' + navHtml +
            '<button type="button" class="nav-link" id="mobile-search-btn" style="text-align:left;background:none;border:0;cursor:pointer;">Search Articles & Patterns</button>' +
          "</nav>" +
        "</div>" +
      "</div>";

    updateThemeIcons(document.documentElement.getAttribute("data-theme") || "dark");

    var themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

    var menuBtn = document.getElementById("mobile-menu-btn");
    var drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", function () {
        drawer.classList.toggle("open");
      });
    }

    var searchBtn = document.getElementById("open-search-btn");
    if (searchBtn) searchBtn.addEventListener("click", openSearchModal);
    var mobileSearchBtn = document.getElementById("mobile-search-btn");
    if (mobileSearchBtn) {
      mobileSearchBtn.addEventListener("click", function () {
        if (drawer) drawer.classList.remove("open");
        openSearchModal();
      });
    }
  }

  function renderFooter(site) {
    var footerHost = document.getElementById("site-footer");
    if (!footerHost) return;

    var navLinks = (site.nav || []).map(function (item) {
      return '<li><a href="' + escapeHtml(item.href) + '">' + escapeHtml(item.label) + "</a></li>";
    }).join("");

    var socialLinks = (site.social || []).map(function (s) {
      var ext = /^https?:\/\//i.test(s.url) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<li><a href="' + escapeHtml(s.url) + '"' + ext + ">" + escapeHtml(s.label) + "</a></li>";
    }).join("");

    footerHost.innerHTML =
      '<footer class="site-footer">' +
        '<div class="container">' +
          '<div class="footer-grid">' +
            "<div>" +
              '<a class="brand" href="/" style="margin-bottom:10px;display:inline-flex;">' +
                '<span class="brand-mark">' + escapeHtml(site.brandMark || "&lt;/&gt;") + "</span>" +
                "<span>" + escapeHtml(site.title) + "</span>" +
              "</a>" +
              '<p style="color:var(--text-secondary);font-size:0.9rem;max-width:340px;">' + escapeHtml(site.tagline) + "</p>" +
            "</div>" +
            "<div>" +
              '<div class="footer-heading">Explore</div>' +
              '<ul class="footer-links">' + navLinks + "</ul>" +
            "</div>" +
            "<div>" +
              '<div class="footer-heading">Connect & Feeds</div>' +
              '<ul class="footer-links">' +
                socialLinks +
                '<li><a href="/rss.xml">RSS 2.0 Feed</a></li>' +
                '<li><a href="/sitemap.xml">XML Sitemap</a></li>' +
              "</ul>" +
            "</div>" +
          "</div>" +
          '<div class="footer-bottom">' +
            "<span>" + escapeHtml(site.copyright) + "</span>" +
            "<span>Decoupled Markdown & JSON · Hosted on Cloudflare Pages</span>" +
          "</div>" +
        "</div>" +
      "</footer>";
  }

  function ensureSearchModal() {
    var existing = document.getElementById("global-search-modal");
    if (existing) return existing;

    var backdrop = document.createElement("div");
    backdrop.id = "global-search-modal";
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML =
      '<div class="search-modal" role="dialog" aria-modal="true" aria-label="Search blog">' +
        '<div class="search-modal-input-row">' +
          searchSvg() +
          '<input id="global-search-input" type="text" placeholder="Search articles, tags, C++ GoF patterns..." autocomplete="off">' +
          '<button type="button" class="kbd" id="close-search-btn" style="cursor:pointer;">ESC</button>' +
        "</div>" +
        '<div class="search-results" id="global-search-results"></div>' +
      "</div>";

    document.body.appendChild(backdrop);

    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeSearchModal();
    });
    document.getElementById("close-search-btn").addEventListener("click", closeSearchModal);

    var input = document.getElementById("global-search-input");
    input.addEventListener("input", function () {
      runGlobalSearch(input.value);
    });

    return backdrop;
  }

  function openSearchModal() {
    var modal = ensureSearchModal();
    modal.classList.add("open");
    var input = document.getElementById("global-search-input");
    input.value = "";
    input.focus();
    runGlobalSearch("");
  }

  function closeSearchModal() {
    var modal = document.getElementById("global-search-modal");
    if (modal) modal.classList.remove("open");
  }

  function runGlobalSearch(query) {
    var container = document.getElementById("global-search-results");
    if (!container) return;
    var q = (query || "").trim().toLowerCase();

    Promise.all([getPostsIndex(), getPatternsData()]).then(function (results) {
      var posts = results[0];
      var patterns = (results[1].patterns || []);

      var matchedPosts = posts.filter(function (p) {
        if (!q) return true;
        var hay = (p.title + " " + p.excerpt + " " + p.category + " " + (p.tags || []).join(" ")).toLowerCase();
        return hay.indexOf(q) !== -1;
      }).slice(0, q ? 8 : 5);

      var matchedPatterns = q
        ? patterns.filter(function (pat) {
            var hay = (pat.name + " " + pat.category + " " + pat.intent + " " + (pat.useCase || "")).toLowerCase();
            return hay.indexOf(q) !== -1;
          }).slice(0, 5)
        : [];

      if (!matchedPosts.length && !matchedPatterns.length) {
        container.innerHTML = '<div style="padding:28px;text-align:center;color:var(--text-muted);font-size:0.9rem;">No matching articles or patterns found.</div>';
        return;
      }

      var html = "";
      if (matchedPosts.length) {
        html += '<div style="padding:6px 12px;font-size:0.72rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);">Articles</div>';
        html += matchedPosts.map(function (p) {
          return (
            '<a class="search-result-item" href="/post/?slug=' + encodeURIComponent(p.slug) + '">' +
              "<div>" +
                '<div class="search-result-title">' + escapeHtml(p.title) + "</div>" +
                '<div class="search-result-desc">' + escapeHtml(p.excerpt) + "</div>" +
              "</div>" +
              '<span class="badge badge-accent">' + escapeHtml(p.category) + "</span>" +
            "</a>"
          );
        }).join("");
      }

      if (matchedPatterns.length) {
        html += '<div style="padding:10px 12px 6px;font-size:0.72rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);">C++ Design Patterns</div>';
        html += matchedPatterns.map(function (pat) {
          return (
            '<a class="search-result-item" href="/patterns/?q=' + encodeURIComponent(pat.name) + '">' +
              "<div>" +
                '<div class="search-result-title">' + escapeHtml(pat.name) + "</div>" +
                '<div class="search-result-desc">' + escapeHtml(pat.intent) + "</div>" +
              "</div>" +
              '<span class="badge badge-purple">' + escapeHtml(pat.category) + "</span>" +
            "</a>"
          );
        }).join("");
      }

      container.innerHTML = html;
    });
  }

  function categoryBadgeClass(category) {
    var c = (category || "").toLowerCase();
    if (c.includes("systems") || c.includes("c++") || c.includes("creational")) return "badge-accent";
    if (c.includes("architecture") || c.includes("edge") || c.includes("structural")) return "badge-purple";
    if (c.includes("performance") || c.includes("behavioral")) return "badge-green";
    return "badge-amber";
  }

  function renderPostCard(post) {
    var saved = isBookmarked(post.slug);
    var postUrl = "/post/?slug=" + encodeURIComponent(post.slug);
    var tagsHtml = (post.tags || []).slice(0, 3).map(function (t) {
      return '<a class="tag-pill" href="/tags/?tag=' + encodeURIComponent(t) + '">#' + escapeHtml(t) + "</a>";
    }).join("");

    return (
      '<article class="card">' +
        '<div class="post-card-top">' +
          '<span class="badge ' + categoryBadgeClass(post.category) + '">' + escapeHtml(post.category) + "</span>" +
          '<button type="button" class="bookmark-btn' + (saved ? " saved" : "") + '" data-bookmark-slug="' + escapeHtml(post.slug) + '" aria-label="Bookmark article" title="Save to reading list">' +
            bookmarkSvg(saved) +
          "</button>" +
        "</div>" +
        '<h3 class="post-card-title"><a href="' + postUrl + '">' + escapeHtml(post.title) + "</a></h3>" +
        '<p class="post-card-excerpt">' + escapeHtml(post.excerpt) + "</p>" +
        '<div class="post-card-footer">' +
          '<div class="tag-list">' + tagsHtml + "</div>" +
          '<div class="post-meta-row">' +
            "<span>" + escapeHtml(formatDate(post.date)) + "</span>" +
            "<span>·</span>" +
            "<span>" + escapeHtml(String(post.readMinutes || 5)) + " min read</span>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function bindGlobalEvents() {
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearchModal();
      } else if (e.key === "Escape") {
        closeSearchModal();
      }
    });

    document.addEventListener("click", function (e) {
      var copyBtn = e.target.closest("[data-copy-code]");
      if (copyBtn) {
        var block = copyBtn.closest(".code-block");
        var code = block ? block.querySelector("pre code") : null;
        if (code && navigator.clipboard) {
          navigator.clipboard.writeText(code.textContent).then(function () {
            copyBtn.textContent = "Copied";
            showToast("Code snippet copied");
            setTimeout(function () {
              copyBtn.textContent = "Copy";
            }, 1600);
          });
        }
        return;
      }

      var bmBtn = e.target.closest("[data-bookmark-slug]");
      if (bmBtn) {
        var slug = bmBtn.getAttribute("data-bookmark-slug");
        var saved = toggleBookmark(slug);
        document.querySelectorAll('[data-bookmark-slug="' + slug + '"]').forEach(function (btn) {
          btn.classList.toggle("saved", saved);
          btn.innerHTML = bookmarkSvg(saved);
        });
      }
    });
  }

  function init() {
    initTheme();
    bindGlobalEvents();
    return getSiteConfig().then(function (site) {
      renderHeader(site);
      renderFooter(site);
      return site;
    });
  }

  return {
    init: init,
    getSiteConfig: getSiteConfig,
    getPostsIndex: getPostsIndex,
    getPatternsData: getPatternsData,
    getProjectsData: getProjectsData,
    getAboutData: getAboutData,
    fetchText: fetchText,
    escapeHtml: escapeHtml,
    formatDate: formatDate,
    getBookmarks: getBookmarks,
    isBookmarked: isBookmarked,
    toggleBookmark: toggleBookmark,
    bookmarkSvg: bookmarkSvg,
    categoryBadgeClass: categoryBadgeClass,
    renderPostCard: renderPostCard,
    openSearchModal: openSearchModal,
    showToast: showToast
  };
})();
