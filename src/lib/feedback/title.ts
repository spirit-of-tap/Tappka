const FALLBACK_TITLE = 'Zpětná vazba z Tappky';

export const ISSUE_TITLE_MAX_LENGTH = 72;

const MARKDOWN_PREFIXES = [/^#{1,6}\s+/, /^>\s?/, /^[-*+]\s+/, /^\d+[.)]\s+/];
const MARKDOWN_INLINE = /[*_`~]/g;
const WHITESPACE = /\s+/g;

/**
 * Issue title from the first non-empty line: markdown markers stripped,
 * whitespace collapsed, cut at a word boundary.
 */
export function buildIssueTitle(body: string): string {
  const firstLine = body
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  if (!firstLine) return FALLBACK_TITLE;

  let title = firstLine;
  for (const prefix of MARKDOWN_PREFIXES) {
    title = title.replace(prefix, '');
  }
  title = title.replace(MARKDOWN_INLINE, '').replace(WHITESPACE, ' ').trim();
  if (!title) return FALLBACK_TITLE;

  const characters = [...title];
  if (characters.length <= ISSUE_TITLE_MAX_LENGTH) return title;

  const clipped = characters.slice(0, ISSUE_TITLE_MAX_LENGTH - 1).join('');
  const lastSpace = clipped.lastIndexOf(' ');
  const shortened = lastSpace > 0 ? clipped.slice(0, lastSpace) : clipped;
  return `${shortened.trimEnd()}…`;
}
