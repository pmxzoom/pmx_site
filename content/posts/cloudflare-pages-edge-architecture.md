---
title: "Cloudflare Pages Edge Architecture: Headers, Caching, and Strict CSP"
slug: "cloudflare-pages-edge-architecture"
date: "2026-11-24"
category: "Edge"
tags: [cloudflare, security, csp, architecture]
featured: false
readMinutes: 5
excerpt: "How to harden a static GitHub + Cloudflare Pages deployment with strict Content-Security-Policy headers, immutable asset caching, and zero-origin latency."
---

Deploying static sites directly from GitHub to Cloudflare Pages removes servers, origin scaling headaches, and TLS renewal chores. Yet many static sites leave performance and browser security on the table by relying solely on default headers.

## Why `_headers` Matters on Cloudflare Pages

Cloudflare Pages reads a root `_headers` file to attach HTTP response headers at the edge without writing a single Worker function. That gives us two major wins:

1. **Defense-in-depth browser security** via Content-Security-Policy (CSP), `X-Frame-Options`, and `Referrer-Policy`.
2. **Instant repeat visits** by tuning `Cache-Control` per path prefix.

## Crafting a Strict, Self-Contained CSP

When your JavaScript, CSS, and content JSON live on the same origin (`'self'`), you do not need broad third-party script allowlists. A clean `_headers` rule looks like this:

```text
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
```

> [!NOTE]
> Keeping `script-src` free of `'unsafe-inline'` prevents injected inline scripts from executing, even if untrusted markdown content were ever misrendered.

## Separating HTML Freshness from Asset Caching

HTML shells and `/content/*` manifests change whenever you publish a new article. Meanwhile, stylesheets and icons change infrequently. Splitting cache policies keeps updates snappy:

- **HTML routes (`/`, `/posts/*`)**: short edge/browser revalidation (`public, max-age=0, must-revalidate`) so readers see new articles immediately after a Git push.
- **Static assets (`/assets/*`)**: longer cache lifetimes (`public, max-age=86400`) when unhashed, or `immutable` when fingerprinted.

## Clean URLs Without a Framework

Cloudflare Pages automatically serves `/posts/index.html` at `/posts/`, strips `.html` extensions cleanly, and serves `/404.html` on missing paths. Pairing directory-based entry points with decoupled `/content/*.json` files gives you multi-page SEO hygiene with static-edge reliability.
