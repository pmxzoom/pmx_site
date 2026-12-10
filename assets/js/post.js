/* ==========================================================================
   Single Article Reader Controller (/post/?slug=...)
   ========================================================================== */

(function () {
  var App = window.BlogApp;
  var Md = window.BlogMarkdown;
  if (!App || !Md) return;

  var siteData = null;

  App.init().then(function (site) {
    siteData = site;
    return App.getPostsIndex();
  }).then(function (posts) {
    var params = new URLSearchParams(window.location.search);
    var slug = params.get("slug");
    var idx = -1;

    if (slug) {
      idx = posts.findIndex(function (p) { return p.slug === slug; });
    } else if (posts.length) {
      idx = 0;
    }

    if (idx === -1) {
      renderNotFound();
      return;
    }

    var post = posts[idx];
    return App.fetchText(post.file).then(function (rawMd) {
      renderArticle(post, rawMd, posts, idx);
    });
  }).catch(function (err) {
    console.error(err);
    renderNotFound();
  });

  function renderNotFound() {
    var root = document.getElementById("article-root");
    if (!root) return;
    root.innerHTML =
      '<div class="empty-state" style="margin:64px 0;">' +
        '<h1 style="font-size:1.6rem;margin-bottom:10px;">Article Not Found</h1>' +
        '<p style="margin-bottom:20px;">The requested post slug does not exist or has moved.</p>' +
        '<a class="btn btn-primary btn-sm" href="/posts/">Browse All Articles</a>' +
      "</div>";
  }

  function renderArticle(post, rawMd, posts, idx) {
    var parsed = Md.parseFrontmatter(rawMd);
    var rendered = Md.renderMarkdown(parsed.body);
    var stats = Md.estimateReadingTime(parsed.body);
    var readMins = post.readMinutes || stats.minutes;

    document.title = post.title + " · " + (siteData ? siteData.title : "PMX Engineering");
    var descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute("content", post.excerpt || "");

    var root = document.getElementById("article-root");
    if (!root) return;

    var saved = App.isBookmarked(post.slug);
    var tagsHtml = (post.tags || []).map(function (t) {
      return '<a class="tag-pill" href="/tags/?tag=' + encodeURIComponent(t) + '">#' + App.escapeHtml(t) + "</a>";
    }).join("");

    var tocHtml = rendered.toc.length
      ? '<aside class="toc-sidebar" aria-label="Table of contents">' +
          '<div class="toc-title">On This Page</div>' +
          '<ul class="toc-list">' +
            rendered.toc.map(function (h) {
              return '<li><a class="toc-link depth-' + h.depth + '" href="#' + App.escapeHtml(h.id) + '">' + App.escapeHtml(h.text) + "</a></li>";
            }).join("") +
          "</ul>" +
        "</aside>"
      : "";

    var prevPost = idx + 1 < posts.length ? posts[idx + 1] : null;
    var nextPost = idx - 1 >= 0 ? posts[idx - 1] : null;

    var related = posts.filter(function (p) {
      if (p.slug === post.slug) return false;
      if (p.category === post.category) return true;
      return (p.tags || []).some(function (t) {
        return (post.tags || []).indexOf(t) !== -1;
      });
    }).slice(0, 2);

    var author = (siteData && siteData.author) || { name: "PMX", initials: "PX", role: "Engineer", bio: "" };

    root.innerHTML =
      '<div class="article-shell">' +
        "<article>" +
          '<header class="article-header">' +
            '<div class="breadcrumb">' +
              '<a href="/">Home</a><span>/</span>' +
              '<a href="/posts/">Articles</a><span>/</span>' +
              '<a href="/posts/?cat=' + encodeURIComponent(post.category) + '">' + App.escapeHtml(post.category) + "</a>" +
            "</div>" +
            '<h1 class="article-title">' + App.escapeHtml(post.title) + "</h1>" +
            '<p class="article-subtitle">' + App.escapeHtml(post.excerpt) + "</p>" +
            '<div class="article-meta-bar">' +
              '<div class="post-meta-row">' +
                '<span class="badge ' + App.categoryBadgeClass(post.category) + '">' + App.escapeHtml(post.category) + "</span>" +
                "<span>Published " + App.escapeHtml(App.formatDate(post.date)) + "</span>" +
                "<span>·</span>" +
                "<span>" + App.escapeHtml(String(readMins)) + " min read</span>" +
                "<span>·</span>" +
                "<span>" + App.escapeHtml(String(stats.words)) + " words</span>" +
              "</div>" +
              '<div class="article-actions">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="share-url-btn">Copy Link</button>' +
                '<button type="button" class="bookmark-btn' + (saved ? " saved" : "") + '" data-bookmark-slug="' + App.escapeHtml(post.slug) + '" title="Save to reading list">' +
                  App.bookmarkSvg(saved) +
                "</button>" +
              "</div>" +
            "</div>" +
            '<div class="tag-list" style="margin-top:16px;">' + tagsHtml + "</div>" +
          "</header>" +
          '<div class="prose" id="article-prose">' + rendered.html + "</div>" +
          '<section class="author-box">' +
            '<div class="avatar-circle">' + App.escapeHtml(author.initials || "PX") + "</div>" +
            "<div>" +
              '<div style="font-weight:700;font-size:1rem;">' + App.escapeHtml(author.name) + ' <span style="font-weight:500;font-size:0.85rem;color:var(--text-muted);">· ' + App.escapeHtml(author.role) + "</span></div>" +
              '<p style="color:var(--text-secondary);font-size:0.9rem;margin-top:4px;">' + App.escapeHtml(author.bio) + "</p>" +
            "</div>" +
          "</section>" +
          renderPrevNext(prevPost, nextPost) +
          renderRelated(related) +
        "</article>" +
        tocHtml +
      "</div>";

    bindReadingProgress();
    bindTocScrollSpy();

    var shareBtn = document.getElementById("share-url-btn");
    if (shareBtn && navigator.clipboard) {
      shareBtn.addEventListener("click", function () {
        navigator.clipboard.writeText(window.location.href).then(function () {
          App.showToast("Article URL copied to clipboard");
        });
      });
    }
  }

  function renderPrevNext(prevPost, nextPost) {
    if (!prevPost && !nextPost) return "";
    return (
      '<nav class="prev-next-nav" aria-label="Article navigation">' +
        (prevPost
          ? '<a class="prev-next-card" href="/post/?slug=' + encodeURIComponent(prevPost.slug) + '">' +
              '<div class="prev-next-label">← Older Article</div>' +
              '<div class="prev-next-title">' + App.escapeHtml(prevPost.title) + "</div>" +
            "</a>"
          : "<div></div>") +
        (nextPost
          ? '<a class="prev-next-card" style="text-align:right;" href="/post/?slug=' + encodeURIComponent(nextPost.slug) + '">' +
              '<div class="prev-next-label">Newer Article →</div>' +
              '<div class="prev-next-title">' + App.escapeHtml(nextPost.title) + "</div>" +
            "</a>"
          : "<div></div>") +
      "</nav>"
    );
  }

  function renderRelated(related) {
    if (!related.length) return "";
    return (
      '<section style="margin-top:44px;">' +
        '<h2 style="font-size:1.25rem;font-weight:700;margin-bottom:16px;">Related Reading</h2>' +
        '<div class="grid-2">' + related.map(App.renderPostCard).join("") + "</div>" +
      "</section>"
    );
  }

  function bindReadingProgress() {
    var bar = document.getElementById("reading-progress");
    if (!bar) return;
    function update() {
      var doc = document.documentElement;
      var scrollTop = doc.scrollTop || document.body.scrollTop;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? Math.min(100, (scrollTop / max) * 100) : 0;
      bar.style.width = pct.toFixed(1) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  function bindTocScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll(".toc-link"));
    if (!links.length || !("IntersectionObserver" in window)) return;
    var headings = links
      .map(function (l) {
        return document.getElementById(l.getAttribute("href").slice(1));
      })
      .filter(Boolean);

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          links.forEach(function (l) {
            l.classList.toggle("active", l.getAttribute("href") === "#" + entry.target.id);
          });
        }
      });
    }, { rootMargin: "-80px 0px -65% 0px" });

    headings.forEach(function (h) { observer.observe(h); });
  }
})();
