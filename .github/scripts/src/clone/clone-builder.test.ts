import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DiscoveredFields, JiraIssue } from '../types/index';
import { buildClonePayload } from './clone-builder';

const cloneDescription = {
  content: [{ content: [{ text: 'Test description', type: 'text' }], type: 'paragraph' }],
  type: 'doc',
  version: 1,
};

const baseOriginal = (): JiraIssue => ({
  fields: {
    assignee: null,
    components: [{ id: '10', name: 'CNV User Interface' }],
    description: cloneDescription,
    fixVersions: [{ archived: false, id: '1', name: 'CNV v5.1.0', released: false }],
    issuelinks: [],
    issuetype: { id: '10001', name: 'Bug', subtask: false },
    labels: [],
    priority: { id: '3', name: 'Normal' },
    reporter: null,
    status: {
      id: '1',
      name: 'New',
      statusCategory: { key: 'new', name: 'To Do' },
    },
    summary: 'Original bug',
    versions: [{ archived: false, id: '20', name: 'CNV v5.0.0', released: true }],
    customfield_10464: { id: '500', value: 'Product / Portfolio Work' },
    customfield_10840: { id: '600', value: 'Moderate' },
  },
  id: '1',
  key: 'CNV-100',
  self: 'https://example.test/CNV-100',
});

const discovered: DiscoveredFields = {
  activityTypeFieldId: 'customfield_10464',
  severityFieldId: 'customfield_10840',
  storyPointsFieldId: null,
};

const targetFixVersion = { archived: false, id: '99', name: 'CNV v4.20.0', released: false };

describe('buildClonePayload', () => {
  it('copies severity and affects versions from the original ticket', () => {
    const payload = buildClonePayload(baseOriginal(), targetFixVersion, discovered);

    assert.deepEqual(payload.fields.customfield_10840, { id: '600' });
    assert.deepEqual(payload.fields.versions, [{ id: '20' }]);
  });

  it('omits severity when the field is not discoverable', () => {
    const payload = buildClonePayload(baseOriginal(), targetFixVersion, {
      ...discovered,
      severityFieldId: null,
    });

    assert.equal('customfield_10840' in payload.fields, false);
    assert.deepEqual(payload.fields.versions, [{ id: '20' }]);
  });

  it('omits affects versions when the original has none', () => {
    const original = baseOriginal();
    original.fields.versions = [];
    const payload = buildClonePayload(original, targetFixVersion, discovered);

    assert.equal(payload.fields.versions, undefined);
  });
});