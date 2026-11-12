import sanitizeHtml from "sanitize-html";

const colorValue = [/^#[0-9a-f]{3,8}$/i, /^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\)$/i];

// Only the formatting the editor can produce is allowed; everything else
// (scripts, event handlers, odd styles) is stripped before saving and before showing.
export function sanitizeRich(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "h1", "h2", "h3", "h4", "blockquote", "mark", "span", "a", "code", "hr",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td", "colgroup", "col", "sup", "sub",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      p: ["style"],
      h1: ["style"],
      h2: ["style"],
      h3: ["style"],
      h4: ["style"],
      td: ["colspan", "rowspan", "colwidth"],
      th: ["colspan", "rowspan", "colwidth"],
      table: ["style"],
      col: ["style", "span"],
      colgroup: ["span"],
      span: ["style"],
      mark: ["style", "data-color"],
    },
    allowedStyles: {
      "*": {
        color: colorValue,
        "background-color": colorValue,
        "margin-left": [/^\d{1,3}px$/],
        width: [/^\d{1,4}(\.\d+)?px$/],
        "min-width": [/^\d{1,4}(\.\d+)?px$/],
        "font-size": [/^\d{1,3}(\.\d+)?(px|em|rem|%)$/],
      },
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer", target: "_blank" }),
    },
  });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Stored takeaways are HTML. Older plain-text ones (no tags) are turned into paragraphs.
export function storedToHtml(raw: string | null): string {
  if (!raw || !raw.trim()) return "";
  if (/^\s*</.test(raw)) return sanitizeRich(raw);
  return raw
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

// True when the HTML has any real content (text, a list or a divider).
export function hasContent(html: string): boolean {
  return html.replace(/<[^>]*>/g, "").trim().length > 0 || /<(ul|ol|hr)\b/.test(html);
}
