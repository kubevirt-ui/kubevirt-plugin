import type { JiraFixResult, TicketFixResult } from './fix';

/** Marker for the autofix PR comment (distinct from the jira-validation table comment). */
export const FIX_COMMENT_MARKER = '<!-- jira-autofix -->';

/**
 * Model/Jira text is untrusted and rendered in a PR comment: flatten it, bound it, and defuse
 * @mentions and HTML so it cannot ping people or inject markup.
 */
export const safeText = (text: string, max = 300): string =>
  text
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .replace(/[<>]/g, (c) => (c === '<' ? '&lt;' : '&gt;'))
    .replace(/@/g, '@\u200b');

const evaluationLines = (ticket: TicketFixResult): string[] => {
  const { evaluation } = ticket;
  if (!evaluation) {
    return [
      `- :grey_question: **Ticket evaluation:** unavailable (${safeText(ticket.cursorError ?? 'not run')})`,
    ];
  }
  const verdict = evaluation.matchesPr
    ? ':white_check_mark: matches the PR'
    : ':warning: does NOT match the PR';
  return [
    `- **Ticket evaluation:** ${verdict}${evaluation.summary ? ` — ${safeText(evaluation.summary)}` : ''}`,
    ...evaluation.concerns.map((concern) => `  - Concern: ${safeText(concern)}`),
  ];
};

const ticketLines = (ticket: TicketFixResult): string[] => [
  `**${ticket.key} (${ticket.issueType})**`,
  ...evaluationLines(ticket),
  ...(ticket.mismatch
    ? [
        '- :no_entry: **Jira was not updated:** this ticket does not appear to match the PR. Link the correct ticket in the PR title (or fix the ticket yourself), then comment `/recheck-jira`.',
      ]
    : []),
  ...ticket.applied.map(
    (field) =>
      `- :white_check_mark: **${field.field}** set to \`${field.value}\` — ${safeText(field.reason, 200)}`,
  ),
  ...(ticket.error ? [`- :x: Could not update Jira: ${safeText(ticket.error)}`] : []),
  ...ticket.manual.map((item) => `- :raising_hand: Needs you: ${safeText(item, 400)}`),
  '',
];

/** Report for every failing ticket: evaluation, fields updated, and what remains. null if none failed. */
export const formatFixComment = (result: JiraFixResult): null | string => {
  if (result.tickets.length === 0) {
    return null;
  }
  return [
    `:wrench: **Jira Autofix** (model: \`${safeText(result.model || 'n/a', 60)}\`)`,
    '',
    ...result.tickets.flatMap(ticketLines),
    '> Only fields that failed validation and are editable on the ticket are written, and only with values',
    '> Jira allows. Fix the rest in Jira, then comment `/recheck-jira`.',
  ].join('\n');
};
