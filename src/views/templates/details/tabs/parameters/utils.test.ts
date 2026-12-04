import { PARAMETER_VALUE_TYPES } from './constants';
import { getTemplateParameterByValueType, isPasswordParameter } from './utils';

describe('isPasswordParameter', () => {
  it('matches names containing "password" case-insensitively', () => {
    expect(isPasswordParameter('CLOUD_USER_PASSWORD')).toBe(true);
    expect(isPasswordParameter('password')).toBe(true);
    expect(isPasswordParameter('NAME')).toBe(false);
  });
});

describe('getTemplateParameterByValueType', () => {
  const parameter = {
    description: 'desc',
    from: '[a-z]{5}',
    generate: 'expression',
    name: 'P',
    required: true,
    value: 'x',
  };
  const result = getTemplateParameterByValueType(parameter);

  it('builds a generated parameter without a value', () => {
    expect(result[PARAMETER_VALUE_TYPES.GENERATED]).toEqual({
      description: 'desc',
      from: '[a-z]{5}',
      generate: 'expression',
      name: 'P',
    });
  });

  it('builds a value parameter with an empty value and no generate/from', () => {
    expect(result[PARAMETER_VALUE_TYPES.VALUE]).toEqual({
      description: 'desc',
      from: '[a-z]{5}',
      name: 'P',
      value: '',
    });
  });

  it('builds a none parameter without value or generate', () => {
    const none = result[PARAMETER_VALUE_TYPES.NONE];
    expect(none.value).toBeUndefined();
    expect(none.generate).toBeUndefined();
  });
});
