import { TFunction } from 'i18next';

import { TemplateParameter } from '@kubevirt-ui-ext/kubevirt-api/console';
import { NAME_INPUT_FIELD } from '@virtualmachines/creation-wizard/steps/TemplateStep/components/TemplatesCatalog/utils/consts';

import {
  getPasswordParameterValueError,
  getRequiredTemplateParameter,
  hasAnyParameterValidationError,
  hasInvalidPasswordParameter,
} from './utils';

const t = ((key: string) => key) as unknown as TFunction;

describe('getPasswordParameterValueError', () => {
  it('returns an error for values shorter than 5 characters', () => {
    expect(getPasswordParameterValueError(t, '1234')).toBeDefined();
    expect(getPasswordParameterValueError(t, '')).toBeDefined();
  });

  it('returns undefined for values of at least 5 characters', () => {
    expect(getPasswordParameterValueError(t, '12345')).toBeUndefined();
  });
});

describe('getRequiredTemplateParameter', () => {
  it('returns only required parameters excluding the name field', () => {
    const parameters: TemplateParameter[] = [
      { name: NAME_INPUT_FIELD, required: true },
      { name: 'A', required: true },
      { name: 'B', required: false },
    ];
    expect(getRequiredTemplateParameter(parameters).map((p) => p.name)).toEqual(['A']);
    expect(getRequiredTemplateParameter(undefined)).toEqual([]);
  });
});

describe('hasAnyParameterValidationError', () => {
  it('flags any parameter with a value shorter than 5 characters (password or not)', () => {
    expect(hasAnyParameterValidationError([{ name: 'CLOUD_USER_PASSWORD', value: 'abc' }], t)).toBe(
      true,
    );
    expect(hasAnyParameterValidationError([{ name: 'OTHER', value: 'abc' }], t)).toBe(true);
    expect(hasAnyParameterValidationError([{ name: 'OTHER' }], t)).toBe(true);
  });

  it('passes when every value is long enough', () => {
    expect(hasAnyParameterValidationError([{ name: 'OTHER', value: 'abcde' }], t)).toBe(false);
  });
});

describe('hasInvalidPasswordParameter', () => {
  it('is true for a short literal-value password parameter', () => {
    expect(hasInvalidPasswordParameter([{ name: 'CLOUD_USER_PASSWORD', value: 'abc' }], t)).toBe(
      true,
    );
  });

  it('ignores non-password parameters, generated and unset passwords', () => {
    expect(hasInvalidPasswordParameter([{ name: 'OTHER', value: 'a' }], t)).toBe(false);
    expect(hasInvalidPasswordParameter([{ generate: 'expression', name: 'PASSWORD' }], t)).toBe(
      false,
    );
    expect(hasInvalidPasswordParameter([{ name: 'PASSWORD' }], t)).toBe(false);
  });

  it('is false for a valid password', () => {
    expect(hasInvalidPasswordParameter([{ name: 'PASSWORD', value: 'abcdef' }], t)).toBe(false);
  });
});
