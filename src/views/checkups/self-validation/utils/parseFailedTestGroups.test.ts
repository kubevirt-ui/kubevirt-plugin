import { parseFailedTestGroups } from './parseFailedTestGroups';

describe('parseFailedTestGroups', () => {
  it.each([undefined, null, {}, []])('should return no groups for %p', (value) => {
    expect(parseFailedTestGroups(value)).toEqual([]);
  });

  it('should group tests by category, parse each name and keep the uncategorized group', () => {
    const result = parseFailedTestGroups({
      '': ['test_a'],
      network: ['test_b', 'test_c'],
      storage: ['[sig-storage] should clone'],
    });

    expect(result.map(({ category }) => category)).toEqual(['', 'network', 'storage']);
    expect(result[1].tests.map(({ key }) => key)).toEqual([
      'failed-network-test_b',
      'failed-network-test_c',
    ]);
    expect(result[2].tests[0]).toMatchObject({
      description: 'should clone',
      title: '[sig-storage]',
    });
  });

  it('should support flat string[] failed_tests as a single uncategorized group', () => {
    const result = parseFailedTestGroups(['test_a', '[sig-storage] should clone']);

    expect(result).toHaveLength(1);
    expect(result[0].category).toBe('');
    expect(result[0].tests).toEqual([
      { description: 'test_a', key: 'failed--test_a', title: '' },
      {
        description: 'should clone',
        key: 'failed--[sig-storage] should clone',
        title: '[sig-storage]',
      },
    ]);
  });

  it.each([
    ['a string', 'test_a'],
    ['a list of nulls', [null, undefined]],
    ['a null category value', { storage: null }],
  ])('should not throw and return no groups for %s', (_label, value) => {
    expect(() => parseFailedTestGroups(value as never)).not.toThrow();
    expect(parseFailedTestGroups(value as never)).toEqual([]);
  });

  it('should skip null entries inside an otherwise valid list', () => {
    const result = parseFailedTestGroups({ storage: ['test_a', null] as never });

    expect(result).toHaveLength(1);
    expect(result[0].tests.map(({ description }) => description)).toEqual(['test_a']);
  });
});
