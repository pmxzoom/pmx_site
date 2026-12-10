# PMX Engineering Blog

A zero-dependency, content-decoupled technical blog and C++ reference built for direct deployment from GitHub to **Cloudflare Pages**.

## Architecture

All site content is cleanly separated from layout and styling:

- `content/site.json` — Brand metadata, hero copy, navigation, author card, and social links.
- `content/posts/*.md` — Standalone Markdown articles with YAML frontmatter.
- `content/posts/index.json` — Generated article manifest consumed by listing, search, and reader pages.
- `content/patterns/gof.json` — Structured catalog of all 23 classic C++ Gang of Four design patterns.
- `content/projects.json` — Engineering projects showcase.
- `content/about.json` — About page bio, principles, technical stack, and timeline.
- `assets/css/main.css` — Themeable design system (dark & light modes).
- `assets/js/` — Modular vanilla ES6 controllers, Markdown parser, syntax highlighter, and `Cmd/Ctrl + K` global search.

## Pages

- `/` — Home (hero, featured spotlight, latest articles, GoF preview, projects, topics)
- `/posts/` — Filterable and sortable articles index + saved reading list
- `/post/?slug=<slug>` — Full Markdown article reader with reading progress bar, sticky TOC scroll-spy, code copy, and related posts
- `/patterns/` — Interactive C++ GoF Design Patterns reference
- `/projects/` — Projects showcase
- `/tags/` — Topic tag explorer and chronological archive
- `/about/` — Author profile and site colophon
- `/404.html` — Custom error page

## Publishing a New Article

1. Add a new `.md` file under `content/posts/` with frontmatter (`title`, `slug`, `date`, `category`, `tags`, `excerpt`).
2. Run the zero-dependency sync script:
   ```bash
   python3 scripts/sync_content.py
   ```
3. Commit and push to `main`. Cloudflare Pages deploys immediately with zero build steps (and `.github/workflows/sync-content.yml` can also keep manifests synced automatically).

## Local Preview

```bash
python3 -m http.server 8080
```
Open `http://localhost:8080/` in your browser.
