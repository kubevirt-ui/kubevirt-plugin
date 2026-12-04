export type ValidationCommand =
  | 'ai-approved'
  | 'approve-cancel'
  | 'approve'
  | 'ci-approved'
  | 'hold-cancel'
  | 'hold'
  | 'i18n-approved'
  | 'lgtm-cancel'
  | 'lgtm'
  | 'recheck-jira'
  | 'skip-jira-check';

const COMMANDS_IN_ORDER: readonly ValidationCommand[] = [
  'recheck-jira',
  'skip-jira-check',
  'ai-approved',
  'ci-approved',
  'i18n-approved',
  'lgtm',
  'lgtm-cancel',
  'approve',
  'approve-cancel',
  'hold',
  'hold-cancel',
];

// lgtm/approve/hold additionally accept an optional trailing "cancel"
// argument (e.g. "/lgtm cancel"), mapped to "<word>-cancel" below.
// Word-boundary lookaheads reject suffixes/prefixes/paths/URLs the same
// way the single-word commands do -- e.g. "/hold-e2e" never matches "hold".
const COMMAND_TOKEN =
  /(?:^|\s)\/(recheck-jira|skip-jira-check|ai-approved|ci-approved|i18n-approved|lgtm|approve|hold)(?:\s+(cancel)(?!\S))?(?!\S)/gm;

/** Returns every matched command, in a fixed order -- a comment can contain more than one, e.g. "/ai-approved /ci-approved". */
export const parseCommand = (commentBody: string): ValidationCommand[] => {
  const found = new Set<ValidationCommand>();
  for (const match of commentBody.matchAll(COMMAND_TOKEN)) {
    const command = match[2] ? `${match[1]}-cancel` : match[1];
    found.add(command as ValidationCommand);
  }
  return COMMANDS_IN_ORDER.filter((command) => found.has(command));
};
