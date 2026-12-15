import { sanitizeLegacyUserSettings } from './legacyUserSettingsValidation';

describe('sanitizeLegacyUserSettings', () => {
  it('returns an empty object for non objects', () => {
    for (const raw of [undefined, null, 'str', 1, true, [], ['columns']]) {
      expect(sanitizeLegacyUserSettings(raw)).toEqual({});
    }
  });

  it('keeps valid values of every whitelisted setting', () => {
    const valid = {
      columns: { vms: ['name', 'status'] },
      columnWidths: { vms: { name: 120 } },
      defaultVMLabels: { team: 'a' },
      navigation: { autoHideNav: true },
      onboardingPopoversHidden: { catalog: true, vmsTab: false },
      quickStart: { dontShowWelcomeModal: true, tourStepsSeen: [1, 2] },
      recentSearches: ['a', 'b'],
      savedSearches: { s1: { description: 'd', isFavorited: true, query: 'q' } },
      ssh: { ns1: 'secret1' },
    };

    expect(sanitizeLegacyUserSettings(valid)).toEqual(valid);
  });

  it('drops keys that are not whitelisted kubevirt user settings', () => {
    expect(
      sanitizeLegacyUserSettings({ columns: { vms: ['name'] }, other: { a: 1 }, toString: 'x' }),
    ).toEqual({ columns: { vms: ['name'] } });
  });

  it('ignores inherited properties', () => {
    const raw = Object.create({ columns: { vms: ['name'] } });
    expect(sanitizeLegacyUserSettings(raw)).toEqual({});
  });

  it.each(['__proto__', 'constructor', 'prototype'])(
    'rejects the prototype pollution key %s at every level',
    (forbidden) => {
      const raw = JSON.parse(
        `{"columns":{"${forbidden}":["x"],"vms":["name"]},` +
          `"ssh":{"${forbidden}":"x","ns1":"s"},` +
          `"quickStart":{"${forbidden}":{"polluted":true},"nested":{"${forbidden}":1,"ok":1}}}`,
      );

      const result = sanitizeLegacyUserSettings(raw) as Record<string, Record<string, unknown>>;

      expect(Object.keys(result.columns)).toEqual(['vms']);
      expect(Object.keys(result.ssh)).toEqual(['ns1']);
      expect(Object.keys(result.quickStart)).toEqual(['nested']);
      expect(result.quickStart.nested).toEqual({ ok: 1 });
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      expect(Object.getPrototypeOf(result.columns)).toBe(Object.prototype);
    },
  );

  it('drops invalid settings but keeps the valid ones', () => {
    expect(
      sanitizeLegacyUserSettings({
        columns: 'nope',
        navigation: { autoHideNav: 'yes' },
        recentSearches: ['ok', 1],
        ssh: { ns1: 'secret1' },
      }),
    ).toEqual({ navigation: {}, ssh: { ns1: 'secret1' } });
  });

  it('drops invalid entries of a record without dropping the valid ones', () => {
    expect(
      sanitizeLegacyUserSettings({
        columns: { bad: 'name', good: ['name'], worse: [1] },
        columnWidths: { bad: { name: 'wide' }, good: { name: 10 } },
        savedSearches: {
          bad: { description: 1, isFavorited: true, query: 'q' },
          good: { description: 'd', isFavorited: false, query: 'q' },
        },
      }),
    ).toEqual({
      columns: { good: ['name'] },
      columnWidths: { bad: {}, good: { name: 10 } },
      savedSearches: { good: { description: 'd', isFavorited: false, query: 'q' } },
    });
  });

  it('restores string values that were turned into numbers / booleans by the nested JSON parse', () => {
    expect(
      sanitizeLegacyUserSettings({
        defaultVMLabels: { count: 1, enabled: true, nested: { a: 1 } },
        ssh: { ns1: 123 },
      }),
    ).toEqual({ defaultVMLabels: { count: '1', enabled: 'true' }, ssh: { ns1: '123' } });
  });

  it('drops oversized settings and values', () => {
    const huge = 'x'.repeat(20 * 1024);
    const manyColumns = Object.fromEntries(
      Array.from({ length: 900 }, (_, index) => [`table-${index}`, Array(200).fill('c'.repeat(8))]),
    );

    expect(
      sanitizeLegacyUserSettings({
        columns: manyColumns,
        recentSearches: Array(1001).fill('a'),
        ssh: { ns1: huge, ns2: 'ok' },
      }),
    ).toEqual({ ssh: { ns2: 'ok' } });
  });

  describe('quickStart', () => {
    it('preserves activeQuickStartID and the other safe JSON members', () => {
      const quickStart = {
        activeQuickStartID: 'cnv-quickstart',
        dontShowWelcomeModal: true,
        extra: { list: [1, 'a', null, false], nested: { deep: 'value' } },
        tourStepsSeen: [1, 2, 3],
      };

      expect(sanitizeLegacyUserSettings({ quickStart })).toEqual({ quickStart });
    });

    it('preserves an empty activeQuickStartID as seeded by Playwright', () => {
      const quickStart = { activeQuickStartID: '', dontShowWelcomeModal: true };

      expect(sanitizeLegacyUserSettings({ quickStart })).toEqual({ quickStart });
    });

    it('type checks the known members only', () => {
      expect(
        sanitizeLegacyUserSettings({
          quickStart: {
            activeQuickStartID: 'id',
            dontShowWelcomeModal: 'true',
            tourStepsSeen: [1, 'two'],
          },
        }),
      ).toEqual({ quickStart: { activeQuickStartID: 'id' } });
    });

    it('bounds the depth of unknown members', () => {
      const deep = { a: { b: { c: { d: { e: { f: 1 } } } } } };

      expect(sanitizeLegacyUserSettings({ quickStart: { deep, ok: true } })).toEqual({
        quickStart: { deep: { a: { b: { c: { d: {} } } } }, ok: true },
      });
    });

    it('rejects a non object quickStart', () => {
      expect(sanitizeLegacyUserSettings({ quickStart: ['a'] })).toEqual({});
      expect(sanitizeLegacyUserSettings({ quickStart: 'a' })).toEqual({});
    });
  });
});
