// The Markdown of a release's notes, as HTML for an email. Only what release notes use: headings,
// paragraphs, lists, quotes, code, rules, bold, italic and links.
//
// All text is escaped before any markup is added, so the notes cannot bring HTML of their own, and
// only https links become links.

import { COLORS, escapeHtml } from "./email.ts";

const CODE_BLOCK =
  "background: #0d0d0f; border-radius: 6px; padding: 12px; font-size: 13px; white-space: pre-wrap; word-break: break-all;";
const CODE = "background: #313131; border-radius: 4px; padding: 1px 4px; font-size: 14px;";
const QUOTE = "margin: 16px 0; padding: 4px 16px; border-left: 4px solid #9333ea; background: #2a2a2a;";

function emphasis(escaped: string): string {
  return escaped
    .replace(/\*\*(?=\S)(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*(?=\S)([^*]+?)\*(?![*\w])/g, "$1<em>$2</em>");
}

function inline(text: string): string {
  // Code spans and links are taken out first, so that nothing inside them is read as emphasis.
  return text
    .split(/(`[^`]+`|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g)
    .map((part, index) => {
      if (index % 2 === 0) return emphasis(escapeHtml(part));
      if (part.startsWith("`")) return `<code style="${CODE}">${escapeHtml(part.slice(1, -1))}</code>`;
      const split = part.indexOf("](");
      const label = part.slice(1, split);
      const url = part.slice(split + 2, -1);
      return `<a href="${escapeHtml(url)}">${emphasis(escapeHtml(label))}</a>`;
    })
    .join("");
}

const FENCE = /^\s*```/;
const QUOTED = /^\s*>/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const ITEM = /^\s*(?:([-*+])|\d{1,3}[.)])\s+(.*)$/;

function startsBlock(line: string): boolean {
  return FENCE.test(line) || QUOTED.test(line) || HEADING.test(line) || RULE.test(line) || ITEM.test(line);
}

export function markdownToHtml(markdown: string, depth = 0): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let at = 0;
  // The lines that carry on a paragraph or list item that was wrapped in the source.
  const continuation = () => {
    const more: string[] = [];
    while (at < lines.length && lines[at].trim() && !startsBlock(lines[at])) more.push(lines[at++].trim());
    return more;
  };

  while (at < lines.length) {
    const line = lines[at];
    if (!line.trim()) {
      at++;
    } else if (FENCE.test(line)) {
      const code: string[] = [];
      at++;
      while (at < lines.length && !FENCE.test(lines[at])) code.push(lines[at++]);
      at++;
      out.push(`<pre style="${CODE_BLOCK}">${escapeHtml(code.join("\n").trim())}</pre>`);
    } else if (QUOTED.test(line) && depth < 3) {
      const quoted: string[] = [];
      while (at < lines.length && QUOTED.test(lines[at])) quoted.push(lines[at++].replace(/^\s*> ?/, ""));
      out.push(`<blockquote style="${QUOTE}">${markdownToHtml(quoted.join("\n"), depth + 1)}</blockquote>`);
    } else if (HEADING.test(line)) {
      out.push(`<h3 style="color: ${COLORS.heading};">${inline(HEADING.exec(line)![1])}</h3>`);
      at++;
    } else if (RULE.test(line)) {
      out.push('<hr style="border: none; border-top: 1px solid #3a3a3a; margin: 24px 0;" />');
      at++;
    } else if (ITEM.test(line)) {
      const ordered = !ITEM.exec(line)![1];
      const items: string[] = [];
      while (at < lines.length) {
        const item = ITEM.exec(lines[at]);
        if (item && !item[1] === ordered) {
          at++;
          items.push([item[2], ...continuation()].join(" "));
        } else if (!lines[at].trim() && ITEM.test(lines[at + 1] ?? "")) {
          at++;
        } else {
          break;
        }
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((item) => `<li style="margin-bottom: 4px;">${inline(item)}</li>`).join("")}</${tag}>`);
    } else {
      at++;
      out.push(`<p>${inline([line.trim(), ...continuation()].join(" "))}</p>`);
    }
  }
  return out.join("\n");
}
