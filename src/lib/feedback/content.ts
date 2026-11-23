/** Footer our form appends to every issue; never shown back on the board. */
export const FEEDBACK_ISSUE_FOOTER = '_Zasláno přes zpětnou vazbu v Tappce._';

const HTML_IMAGE = /<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const EXTRA_BLANK_LINES = /\n{3,}/g;
const QUOTE_PREFIX = /^>\s?/;

/** Our issues quote the note; unquote only when every non-empty line is quoted. */
function unquoteWhenFullyQuoted(text: string): string {
  const lines = text.split('\n');
  const contentLines = lines.filter((line) => line.trim().length > 0);
  if (contentLines.length === 0 || !contentLines.every((line) => QUOTE_PREFIX.test(line.trim()))) {
    return text;
  }
  return lines.map((line) => line.trim().replace(QUOTE_PREFIX, '')).join('\n');
}

/**
 * Prepares a GitHub issue/comment body (or a stored note) for the markdown
 * renderer: drops HTML comments and our footer, turns GitHub's `<img>` tags
 * into markdown images (other raw HTML is skipped at render time), unquotes our
 * own issues, and removes a first line that only repeats the title.
 */
export function normalizeFeedbackMarkdown(markdown: string, title?: string): string {
  let text = markdown
    .replace(/\r\n/g, '\n')
    .replace(HTML_COMMENT, '')
    .replace(HTML_IMAGE, (_match, url: string) => `![](${url.trim()})`)
    .split('\n')
    .filter((line) => line.trim() !== FEEDBACK_ISSUE_FOOTER)
    .join('\n');
  text = unquoteWhenFullyQuoted(text).trim();

  if (title) {
    const [first, ...rest] = text.split('\n');
    if (first?.trim() === title.trim()) text = rest.join('\n');
  }

  return text.replace(EXTRA_BLANK_LINES, '\n\n').trim();
}

/** Markdown appended to a note/issue for each uploaded screenshot. */
export function buildImageMarkdown(urls: readonly string[]): string {
  return urls.map((url, index) => `![Snímek ${index + 1}](${url})`).join('\n');
}

/** Stored note body: the title line, the details, then the screenshots. */
export function composeFeedbackBody(title: string, details: string, imageUrls: readonly string[]): string {
  return [title.trim(), details.trim(), buildImageMarkdown(imageUrls)]
    .filter((part) => part.length > 0)
    .join('\n\n');
}
