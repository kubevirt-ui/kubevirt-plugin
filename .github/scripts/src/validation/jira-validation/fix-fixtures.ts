/** Shared test fixtures (no tests here): a fake Jira that applies PUTs like the real one would. */

import type { JiraClient } from '../../jira-client';
import type {
  DiscoveredFields,
  JiraEditMeta,
  JiraIssue,
  JiraUpdateIssuePayload,
  JiraVersion,
} from '../../types/index';

export const FIELD_IDS: DiscoveredFields = {
  activityTypeFieldId: 'customfield_10464',
  severityFieldId: 'customfield_10840',
  storyPointsFieldId: 'customfield_10028',
};

export const VERSIONS: JiraVersion[] = [
  { archived: false, id: '11', name: 'CNV v5.1.0', released: false },
  { archived: false, id: '12', name: 'CNV v4.21.z', released: false },
  { archived: false, id: '13', name: 'CNV v5.0.0', released: true },
  { archived: true, id: '14', name: 'CNV v4.19.z', released: true },
];

/** Full editmeta, as Jira returns for a Bug. */
export const BUG_EDITMETA: JiraEditMeta = {
  components: { name: 'Component/s' },
  customfield_10028: { name: 'Story Points' },
  customfield_10464: {
    allowedValues: [
      { id: '201', value: 'Product / Portfolio Work' },
      { id: '202', value: 'Quality / Stability / Reliability' },
    ],
  },
  customfield_10840: {
    allowedValues: [
      { id: '101', value: 'Critical' },
      { id: '102', value: 'Important' },
      { id: '103', value: 'Moderate' },
      { id: '104', value: 'Low' },
    ],
  },
  fixVersions: { allowedValues: VERSIONS.map(({ id, name }) => ({ id, name })) },
  priority: {
    allowedValues: [
      { id: '1', name: 'Blocker' },
      { id: '3', name: 'Major' },
      { id: '5', name: 'Undefined' },
    ],
  },
  versions: { allowedValues: VERSIONS.map(({ id, name }) => ({ id, name })) },
};

/** Epic screen: no Severity, no Affects Version/s. */
export const EPIC_EDITMETA: JiraEditMeta = Object.fromEntries(
  Object.entries(BUG_EDITMETA).filter(([id]) => id !== 'customfield_10840' && id !== 'versions'),
);

export const makeIssue = (
  key: string,
  type: string,
  fields: Partial<JiraIssue['fields']> = {},
): JiraIssue =>
  ({
    fields: {
      assignee: null,
      components: [],
      description: 'Some ticket description',
      fixVersions: [],
      issuelinks: [],
      issuetype: { id: '1', name: type, subtask: false },
      labels: [],
      priority: null,
      reporter: null,
      status: { id: '1', name: 'New', statusCategory: { key: 'new', name: 'To Do' } },
      summary: `${key} summary`,
      versions: [],
      ...fields,
    },
    id: key,
    key,
    self: '',
  }) as JiraIssue;

type Option = { id?: string; name?: string; value?: string };
const OPTION_FIELDS = ['customfield_10464', 'customfield_10840', 'priority'];

export class FakeJira {
  editMetaCalls: string[] = [];
  updates: Array<{ key: string; payload: JiraUpdateIssuePayload }> = [];
  versionCalls = 0;
  failUpdateFor = new Set<string>();

  constructor(
    public issues: Map<string, JiraIssue>,
    public editMeta: Record<string, JiraEditMeta>,
  ) {}

  discoverCustomFields = async (): Promise<DiscoveredFields> => FIELD_IDS;
  getIssue = async (key: string): Promise<JiraIssue> => {
    const issue = this.issues.get(key);
    if (!issue) throw new Error('Jira API GET failed with status 404');
    return structuredClone(issue);
  };
  getEditMeta = async (key: string): Promise<JiraEditMeta> => {
    this.editMetaCalls.push(key);
    return this.editMeta[key] ?? {};
  };
  getProjectVersions = async (): Promise<JiraVersion[]> => {
    this.versionCalls += 1;
    return VERSIONS;
  };
  updateIssue = async (key: string, payload: JiraUpdateIssuePayload): Promise<void> => {
    if (this.failUpdateFor.has(key)) throw new Error('Jira API PUT failed with status 400');
    this.updates.push({ key, payload });
    const issue = this.issues.get(key) as JiraIssue;
    const fields = issue.fields as unknown as Record<string, unknown>;
    for (const [id, value] of Object.entries(payload.fields ?? {})) {
      fields[id] = this.resolve(key, id, value);
    }
    for (const op of payload.update?.components ?? []) {
      issue.fields.components.push({ id: 'c1', name: op.add.name });
    }
  };

  /** Turn `{ id }` into the full option object Jira would return on a later GET. */
  private resolve(key: string, id: string, value: unknown): unknown {
    const allowed = (this.editMeta[key]?.[id]?.allowedValues ?? []) as Option[];
    const full = (v: { id: string }): unknown => allowed.find((o) => o.id === v.id) ?? v;
    if (Array.isArray(value)) return value.map((v) => full(v) as unknown);
    if (OPTION_FIELDS.includes(id)) return full(value as { id: string });
    return value;
  }

  asClient = (): JiraClient => this as unknown as JiraClient;
}

const FIELDS = [
  { id: 'customfield_10028', name: 'Story Points' },
  { id: 'customfield_10464', name: 'Activity Type' },
  { id: 'customfield_10840', name: 'Severity' },
].map((f) => ({ ...f, custom: true, key: f.id }));

/** Serve the Jira GETs that executeJiraValidation makes from a FakeJira. Returns a restore function. */
export const mockJiraFetch = (jira: FakeJira): (() => void) => {
  const original = globalThis.fetch;
  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' }, status });
  globalThis.fetch = (async (url: string | URL | Request) => {
    const path = new URL(String(url)).pathname.replace('/rest/api/3', '');
    if (path === '/field') return json(FIELDS);
    if (path === '/project/CNV/versions') return json(VERSIONS);
    const issue = jira.issues.get(path.replace('/issue/', ''));
    return issue ? json(issue) : json({}, 404);
  }) as typeof fetch;
  return () => {
    globalThis.fetch = original;
  };
};
