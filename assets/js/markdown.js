/* ==========================================================================
   Zero-dependency Frontmatter, Markdown Parser & Syntax Highlighter
   ========================================================================== */

window.BlogMarkdown = (function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(text) {
    return String(text)
      .toLowerCase()
      .replace(/<[^>]+>/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }

  function parseFrontmatter(raw) {
    var text = raw.replace(/\r\n/g, "\n");
    if (!text.startsWith("---\n")) {
      return { meta: {}, body: text };
    }
    var endIdx = text.indexOf("\n---\n", 4);
    if (endIdx === -1) {
      return { meta: {}, body: text };
    }
    var yamlBlock = text.slice(4, endIdx);
    var body = text.slice(endIdx + 5).trim();
    var meta = {};

    yamlBlock.split("\n").forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) return;
      var colon = trimmed.indexOf(":");
      if (colon === -1) return;
      var key = trimmed.slice(0, colon).trim();
      var val = trimmed.slice(colon + 1).trim();

      if (val.startsWith("[") && val.endsWith("]")) {
        meta[key] = val
          .slice(1, -1)
          .split(",")
          .map(function (item) {
            return item.trim().replace(/^["']|["']$/g, "");
          })
          .filter(Boolean);
      } else if (val === "true" || val === "false") {
        meta[key] = val === "true";
      } else {
        meta[key] = val.replace(/^["']|["']$/g, "");
      }
    });

    return { meta: meta, body: body };
  }

  function highlightCode(code, lang) {
    var l = (lang || "").toLowerCase();
    var tokens = [];

    function stash(cls, text) {
      var id = "\u0000TOK" + tokens.length + "\u0000";
      tokens.push('<span class="' + cls + '">' + escapeHtml(text) + "</span>");
      return id;
    }

    var work = code;

    // Extract comments and strings first so keywords inside them are not touched.
    if (l === "python" || l === "py" || l === "bash" || l === "sh" || l === "yaml") {
      work = work.replace(/(#[^\n]*)/g, function (m) {
        return stash("tok-cm", m);
      });
    } else {
      work = work.replace(/(\/\*[\s\S]*?\*\/|\/\/[^\n]*)/g, function (m) {
        return stash("tok-cm", m);
      });
    }

    work = work.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)/g, function (m) {
      return stash("tok-str", m);
    });

    // Escape remaining raw code
    work = escapeHtml(work);

    // Language keywords
    var kwPattern = /\b(class|struct|enum|public|private|protected|virtual|override|final|const|constexpr|static|inline|explicit|template|typename|namespace|using|typedef|return|if|else|for|while|do|switch|case|break|continue|default|new|delete|nullptr|true|false|auto|void|bool|int|long|size_t|uint32_t|uint64_t|double|float|char|noexcept|co_await|co_return|function|const|let|var|async|await|export|import|from|try|catch|throw|def|self|None|True|False|in|not|and|or|elif|with|as|pass|yield)\b/g;

    if (l !== "json" && l !== "text" && l !== "txt") {
      work = work.replace(kwPattern, '<span class="tok-kw">$1</span>');
      work = work.replace(/\b(std|string|string_view|vector|unique_ptr|shared_ptr|weak_ptr|unordered_map|map|optional|variant|span|atomic|mutex|lock_guard|make_unique|make_shared|Promise|Array|Map|Set|Response|Request|Headers|URL)\b/g, '<span class="tok-ty">$1</span>');
      work = work.replace(/\b([A-Z][A-Za-z0-9_]*)\b/g, '<span class="tok-ty">$1</span>');
      work = work.replace(/\b([a-z_][A-Za-z0-9_]*)(?=\s*\()/g, '<span class="tok-fn">$1</span>');
      work = work.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    } else if (l === "json") {
      work = work.replace(/\b(true|false|null)\b/g, '<span class="tok-kw">$1</span>');
      work = work.replace(/\b(-?\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    }

    // Restore stashed comments and strings
    work = work.replace(/\u0000TOK(\d+)\u0000/g, function (_, idx) {
      return tokens[Number(idx)];
    });

    return work;
  }

  function renderCodeBlock(code, lang) {
    var label = (lang || "text").toUpperCase();
    var highlighted = highlightCode(code.replace(/\n$/, ""), lang);
    return (
      '<div class="code-block">' +
      '<div class="code-header">' +
      "<span>" + escapeHtml(label) + "</span>" +
      '<button type="button" class="copy-code-btn" data-copy-code>Copy</button>' +
      "</div>" +
      "<pre><code>" + highlighted + "</code></pre>" +
      "</div>"
    );
  }

  function renderInline(text) {
    var placeholders = [];
    function hold(html) {
      var id = "\u0001INL" + placeholders.length + "\u0001";
      placeholders.push(html);
      return id;
    }

    var s = text.replace(/`([^`]+)`/g, function (_, code) {
      return hold("<code>" + escapeHtml(code) + "</code>");
    });

    s = escapeHtml(s);

    // Links [label](url)
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, url) {
      var safeUrl = url.trim();
      var ext = /^https?:\/\//i.test(safeUrl) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a href="' + safeUrl + '"' + ext + ">" + label + "</a>";
    });

    // Bold & Italic
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");

    s = s.replace(/\u0001INL(\d+)\u0001/g, function (_, idx) {
      return placeholders[Number(idx)];
    });

    return s;
  }

  function renderMarkdown(markdown) {
    var lines = markdown.replace(/\r\n/g, "\n").split("\n");
    var html = [];
    var toc = [];
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];

      // Fenced code blocks
      var fence = line.match(/^```([A-Za-z0-9_-]*)\s*$/);
      if (fence) {
        var lang = fence[1] || "text";
        var codeLines = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        html.push(renderCodeBlock(codeLines.join("\n"), lang));
        continue;
      }

      // Blank lines
      if (!line.trim()) {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(line.trim())) {
        html.push("<hr>");
        i++;
        continue;
      }

      // Headings
      var heading = line.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        var level = heading[1].length;
        var rawText = heading[2].trim();
        var id = slugify(rawText);
        if (level >= 2 && level <= 3) {
          toc.push({ id: id, text: rawText, depth: level });
        }
        html.push("<h" + level + ' id="' + id + '">' + renderInline(rawText) + "</h" + level + ">");
        i++;
        continue;
      }

      // Blockquotes / Callouts
      if (line.trim().startsWith(">")) {
        var bqLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          bqLines.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        var bqText = bqLines.join(" ");
        var cls = "";
        if (bqText.startsWith("[!TIP]")) {
          cls = ' class="callout-tip"';
          bqText = "<strong>Tip:</strong> " + renderInline(bqText.slice(6).trim());
        } else if (bqText.startsWith("[!WARNING]")) {
          cls = ' class="callout-warn"';
          bqText = "<strong>Warning:</strong> " + renderInline(bqText.slice(10).trim());
        } else if (bqText.startsWith("[!NOTE]")) {
          bqText = "<strong>Note:</strong> " + renderInline(bqText.slice(7).trim());
        } else {
          bqText = renderInline(bqText);
        }
        html.push("<blockquote" + cls + "><p>" + bqText + "</p></blockquote>");
        continue;
      }

      // Tables
      if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        var headerCells = line.split("|").map(function (c) { return c.trim(); }).filter(Boolean);
        i += 2;
        var rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
          var rowCells = lines[i].split("|").map(function (c) { return c.trim(); }).filter(Boolean);
          rows.push(rowCells);
          i++;
        }
        var tableHtml = "<table><thead><tr>" +
          headerCells.map(function (c) { return "<th>" + renderInline(c) + "</th>"; }).join("") +
          "</tr></thead><tbody>" +
          rows.map(function (r) {
            return "<tr>" + r.map(function (c) { return "<td>" + renderInline(c) + "</td>"; }).join("") + "</tr>";
          }).join("") +
          "</tbody></table>";
        html.push(tableHtml);
        continue;
      }

      // Unordered lists
      if (/^\s*[-*]\s+/.test(line)) {
        var ulItems = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          ulItems.push(lines[i].replace(/^\s*[-*]\s+/, ""));
          i++;
        }
        html.push("<ul>" + ulItems.map(function (it) { return "<li>" + renderInline(it) + "</li>"; }).join("") + "</ul>");
        continue;
      }

      // Ordered lists
      if (/^\s*\d+\.\s+/.test(line)) {
        var olItems = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          olItems.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
          i++;
        }
        html.push("<ol>" + olItems.map(function (it) { return "<li>" + renderInline(it) + "</li>"; }).join("") + "</ol>");
        continue;
      }

      // Paragraphs
      var pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^```/.test(lines[i]) &&
        !/^#{1,4}\s+/.test(lines[i]) &&
        !lines[i].trim().startsWith(">") &&
        !/^\s*[-*]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !/^---+$/.test(lines[i].trim())
      ) {
        pLines.push(lines[i].trim());
        i++;
      }
      html.push("<p>" + renderInline(pLines.join(" ")) + "</p>");
    }

    return { html: html.join("\n"), toc: toc };
  }

  function estimateReadingTime(text) {
    var words = text.trim().split(/\s+/).filter(Boolean).length;
    return {
      words: words,
      minutes: Math.max(1, Math.round(words / 210))
    };
  }

  return {
    escapeHtml: escapeHtml,
    parseFrontmatter: parseFrontmatter,
    highlightCode: highlightCode,
    renderCodeBlock: renderCodeBlock,
    renderMarkdown: renderMarkdown,
    estimateReadingTime: estimateReadingTime
  };
})();
