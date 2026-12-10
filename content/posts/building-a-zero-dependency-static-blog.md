---
title: "Building a Zero-Dependency, Content-Decoupled Static Blog"
slug: "building-a-zero-dependency-static-blog"
date: "2026-09-05"
category: "Architecture"
tags: [architecture, markdown, cloudflare, static-site]
featured: false
readMinutes: 5
excerpt: "Why separating content into plain Markdown and JSON lets your site outlive frameworks, CI churn, and npm dependency rot."
---

Every few years, web frameworks reinvent routing, bundlers, and configuration formats. Meanwhile, plain **Markdown** files and **JSON** manifests from ten years ago remain effortless to read, diff in Git, and migrate anywhere.

## The Case for Content Decoupling

When blog articles are embedded directly inside HTML files, even changing a navigation link or updating the color palette requires editing dozens of pages. Decoupling solves this cleanly:

```text
content/
  site.json           # Brand, navigation, author, hero copy
  projects.json       # Engineering showcase entries
  patterns/gof.json   # 23 C++ GoF design patterns catalog
  posts/
    index.json        # Article manifest for listing & search
    *.md              # Individual articles with YAML frontmatter
```

## Benefits in Day-to-Day Publishing

- **Zero build lock-in**: GitHub pushes deploy straight to Cloudflare Pages without waiting for `node_modules` installs.
- **Clean Git diffs**: Editing prose touches a single `.md` file; styling tweaks live purely in `/assets/css/main.css`.
- **Portable knowledge base**: Every article can be indexed by local editors, converted to PDF, or ingested by a static generator later with zero refactoring.

## Automating Manifests & Feeds

Adding an article is as simple as creating a Markdown file in `content/posts/` and running the lightweight Python sync script (`python3 scripts/sync_content.py`)—or letting the included GitHub Actions workflow rebuild `index.json`, `rss.xml`, and `sitemap.xml` automatically on every push.
