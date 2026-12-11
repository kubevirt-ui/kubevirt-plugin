// Pure text helpers for the Cursor prompt: everything from the PR/Jira is untrusted.

export const FENCE = 'untrusted-data';

export const truncate = (text: string, max: number): string =>
  text.length > max ? `${text.slice(0, max)}\n...[truncated]` : text;

/** Drop HTML comments + control chars, neutralise the fence tag, bound the length. */
export const sanitize = (text: string, max: number): string =>
  truncate(
    text
      .replace(/<!--[\s\S]*?-->/g, '')
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(new RegExp(`</?${FENCE}>`, 'gi'), '[tag removed]')
      .trim(),
    max,
  );

/** Plain text of a Jira description: either a string or an Atlassian Document Format tree. */
export const adfToText = (node: unknown): string => {
  if (typeof node === 'string') {
    return node;
  }
  if (!node || typeof node !== 'object') {
    return '';
  }
  const { content, text, type } = node as { content?: unknown[]; text?: unknown; type?: unknown };
  if (type === 'hardBreak') {
    return '\n';
  }
  const inner = [typeof text === 'string' ? text : '', ...(content ?? []).map(adfToText)].join('');
  return type === 'doc' || !Array.isArray(content) ? inner : `${inner}\n`;
};
