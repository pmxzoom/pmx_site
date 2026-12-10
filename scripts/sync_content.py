#!/usr/bin/env python3
"""
Zero-dependency content synchronizer for PMX Engineering Blog.
Reads content/site.json and content/posts/*.md to regenerate:
  - content/posts/index.json
  - rss.xml
  - sitemap.xml
"""

from __future__ import annotations

import datetime
import email.utils
import json
import math
import pathlib
import re
import xml.sax.saxutils as xml_utils

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE_JSON = ROOT / "content" / "site.json"
POSTS_DIR = ROOT / "content" / "posts"
INDEX_JSON = POSTS_DIR / "index.json"
RSS_XML = ROOT / "rss.xml"
SITEMAP_XML = ROOT / "sitemap.xml"


def parse_frontmatter(raw: str) -> tuple[dict, str]:
    text = raw.replace("\r\n", "\n")
    if not text.startswith("---\n"):
        return {}, text
    end = text.find("\n---\n", 4)
    if end == -1:
        return {}, text

    yaml_block = text[4:end]
    body = text[end + 5 :].strip()
    meta: dict = {}

    for line in yaml_block.split("\n"):
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or ":" not in stripped:
            continue
        key, val = stripped.split(":", 1)
        key = key.strip()
        val = val.strip()

        if val.startswith("[") and val.endswith("]"):
            items = [
                item.strip().strip("\"'")
                for item in val[1:-1].split(",")
                if item.strip()
            ]
            meta[key] = items
        elif val in ("true", "false"):
            meta[key] = val == "true"
        else:
            meta[key] = val.strip("\"'")

    return meta, body


def estimate_read_minutes(body: str) -> int:
    words = len(re.findall(r"\S+", body))
    return max(1, math.ceil(words / 210))


def load_posts() -> list[dict]:
    posts: list[dict] = []
    for md_path in sorted(POSTS_DIR.glob("*.md")):
        raw = md_path.read_text(encoding="utf-8")
        meta, body = parse_frontmatter(raw)
        slug = meta.get("slug") or md_path.stem
        read_minutes = int(meta.get("readMinutes") or estimate_read_minutes(body))
        posts.append(
            {
                "slug": slug,
                "title": meta.get("title", slug),
                "date": meta.get("date", "2026-01-01"),
                "category": meta.get("category", "General"),
                "tags": meta.get("tags", []),
                "featured": bool(meta.get("featured", False)),
                "readMinutes": read_minutes,
                "excerpt": meta.get("excerpt", ""),
                "highlights": meta.get("highlights", []),
                "file": f"/content/posts/{md_path.name}",
            }
        )
    posts.sort(key=lambda p: p["date"], reverse=True)
    return posts


def write_index(posts: list[dict]) -> None:
    payload = {
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "count": len(posts),
        "posts": posts,
    }
    INDEX_JSON.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def write_rss(site: dict, posts: list[dict]) -> None:
    base_url = site.get("baseUrl", "https://pmxzoom.pages.dev").rstrip("/")
    title = xml_utils.escape(site.get("title", "PMX Engineering"))
    desc = xml_utils.escape(site.get("tagline", ""))
    items_xml = []

    for post in posts:
        link = f"{base_url}/post/?slug={post['slug']}"
        dt = datetime.datetime.strptime(post["date"], "%Y-%m-%d").replace(
            tzinfo=datetime.timezone.utc
        )
        pub_date = email.utils.format_datetime(dt)
        items_xml.append(
            "    <item>\n"
            f"      <title>{xml_utils.escape(post['title'])}</title>\n"
            f"      <link>{xml_utils.escape(link)}</link>\n"
            f"      <guid isPermaLink=\"true\">{xml_utils.escape(link)}</guid>\n"
            f"      <pubDate>{pub_date}</pubDate>\n"
            f"      <category>{xml_utils.escape(post['category'])}</category>\n"
            f"      <description>{xml_utils.escape(post['excerpt'])}</description>\n"
            "    </item>"
        )

    rss = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0">\n'
        "  <channel>\n"
        f"    <title>{title}</title>\n"
        f"    <link>{xml_utils.escape(base_url)}/</link>\n"
        f"    <description>{desc}</description>\n"
        "    <language>en-us</language>\n"
        + "\n".join(items_xml)
        + "\n  </channel>\n</rss>\n"
    )
    RSS_XML.write_text(rss, encoding="utf-8")


def write_sitemap(site: dict, posts: list[dict]) -> None:
    base_url = site.get("baseUrl", "https://pmxzoom.pages.dev").rstrip("/")
    static_routes = ["/", "/posts/", "/patterns/", "/projects/", "/tags/", "/about/"]
    urls = []

    for route in static_routes:
        urls.append(
            "  <url>\n"
            f"    <loc>{xml_utils.escape(base_url + route)}</loc>\n"
            "    <changefreq>weekly</changefreq>\n"
            "  </url>"
        )

    for post in posts:
        loc = f"{base_url}/post/?slug={post['slug']}"
        urls.append(
            "  <url>\n"
            f"    <loc>{xml_utils.escape(loc)}</loc>\n"
            f"    <lastmod>{post['date']}</lastmod>\n"
            "    <changefreq>monthly</changefreq>\n"
            "  </url>"
        )

    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    SITEMAP_XML.write_text(sitemap, encoding="utf-8")


def main() -> None:
    site = json.loads(SITE_JSON.read_text(encoding="utf-8"))
    posts = load_posts()
    write_index(posts)
    write_rss(site, posts)
    write_sitemap(site, posts)
    print(f"Synced {len(posts)} posts -> index.json, rss.xml, sitemap.xml")


if __name__ == "__main__":
    main()
