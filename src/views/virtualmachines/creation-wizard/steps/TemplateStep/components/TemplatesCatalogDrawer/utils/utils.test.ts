import { TFunction } from 'i18next';

import { Template } from '@kubevirt-utils/resources/template';

import {
  allRequiredParametersAreFulfilled,
  getFirstInvalidRequiredPasswordParameter,
  getFirstUnfulfilledRequiredParameter,
  getPasswordParameterValueError,
  hasInvalidPasswordParameter,
  isPasswordParameterValueInvalid,
  isRequiredParameterUnfulfilled,
} from './utils';

const t = ((key: string) => key) as unknown as TFunction;

const openShiftTemplate = (parameters: unknown[]): Template =>
  ({ kind: 'Template', metadata: { name: 't' }, parameters } as unknown as Template);

const vmTemplate = (parameters: unknown[]): Template =>
  ({
    kind: 'VirtualMachineTemplate',
    metadata: { name: 't' },
    spec: { parameters },
  } as unknown as Template);

describe('isRequiredParameterUnfulfilled', () => {
  it('is false for optional parameters', () => {
    expect(isRequiredParameterUnfulfilled({ name: 'OPT', required: false })).toBe(false);
  });

  it('is false for the NAME parameter even when empty', () => {
    expect(isRequiredParameterUnfulfilled({ name: 'NAME', required: true })).toBe(false);
  });

  it('is false when the required parameter has a value', () => {
    expect(isRequiredParameterUnfulfilled({ name: 'P', required: true, value: 'x' })).toBe(false);
  });

  it('is false when the required parameter is generated', () => {
    expect(
      isRequiredParameterUnfulfilled({ generate: 'expression', name: 'P', required: true }),
    ).toBe(false);
  });

  it('is true when the required parameter is empty or whitespace only', () => {
    expect(isRequiredParameterUnfulfilled({ name: 'P', required: true })).toBe(true);
    expect(isRequiredParameterUnfulfilled({ name: 'P', required: true, value: '   ' })).toBe(true);
  });
});

describe('getFirstUnfulfilledRequiredParameter', () => {
  it('returns the first unfulfilled required parameter of an OpenShift template', () => {
    const template = openShiftTemplate([
      { name: 'A', required: true, value: 'ok' },
      { name: 'B', required: true },
      { name: 'C', required: true },
    ]);

    expect(getFirstUnfulfilledRequiredParameter(template)?.name).toBe('B');
  });

  it('returns the first unfulfilled required parameter of a VirtualMachineTemplate', () => {
    const template = vmTemplate([{ name: 'A', required: true, value: '' }]);

    expect(getFirstUnfulfilledRequiredParameter(template)?.name).toBe('A');
  });

  it('returns undefined when everything is fulfilled or there are no parameters', () => {
    expect(
      getFirstUnfulfilledRequiredParameter(
        openShiftTemplate([{ name: 'A', required: true, value: 'v' }]),
      ),
    ).toBeUndefined();
    expect(getFirstUnfulfilledRequiredParameter(openShiftTemplate(undefined))).toBeUndefined();
    expect(getFirstUnfulfilledRequiredParameter(undefined)).toBeUndefined();
  });
});

describe('allRequiredParametersAreFulfilled', () => {
  it('works for OpenShift templates', () => {
    expect(
      allRequiredParametersAreFulfilled(openShiftTemplate([{ name: 'A', required: true }])),
    ).toBe(false);
    expect(
      allRequiredParametersAreFulfilled(
        openShiftTemplate([{ name: 'A', required: true, value: 'v' }]),
      ),
    ).toBe(true);
  });

  it('works for VirtualMachineTemplates', () => {
    expect(allRequiredParametersAreFulfilled(vmTemplate([{ name: 'A', required: true }]))).toBe(
      false,
    );
    expect(
      allRequiredParametersAreFulfilled(vmTemplate([{ name: 'A', required: true, value: 'v' }])),
    ).toBe(true);
  });

  it('is true for a template without parameters', () => {
    expect(allRequiredParametersAreFulfilled(openShiftTemplate(undefined))).toBe(true);
  });
});

describe('getPasswordParameterValueError', () => {
  it('returns an error for values shorter than 5 characters', () => {
    expect(getPasswordParameterValueError(t, '1234')).toBeDefined();
    expect(getPasswordParameterValueError(t, '')).toBeDefined();
  });

  it('returns undefined for values of at least 5 characters', () => {
    expect(getPasswordParameterValueError(t, '12345')).toBeUndefined();
  });
});

describe('isPasswordParameterValueInvalid', () => {
  it('is true for a short password value', () => {
    expect(isPasswordParameterValueInvalid({ name: 'CLOUD_USER_PASSWORD', value: 'abc' }, t)).toBe(
      true,
    );
    expect(isPasswordParameterValueInvalid({ name: 'PASSWORD', value: '' }, t)).toBe(true);
  });

  it('is true for a short password value even when the parameter is generated', () => {
    expect(
      isPasswordParameterValueInvalid(
        { generate: 'expression', name: 'PASSWORD', value: 'abc' },
        t,
      ),
    ).toBe(true);
  });

  it('is false for a valid password value', () => {
    expect(isPasswordParameterValueInvalid({ name: 'PASSWORD', value: 'abcde' }, t)).toBe(false);
  });

  it('is false for unset or generated-and-empty passwords', () => {
    expect(isPasswordParameterValueInvalid({ name: 'PASSWORD' }, t)).toBe(false);
    expect(isPasswordParameterValueInvalid({ generate: 'expression', name: 'PASSWORD' }, t)).toBe(
      false,
    );
    expect(
      isPasswordParameterValueInvalid({ generate: 'expression', name: 'PASSWORD', value: '' }, t),
    ).toBe(false);
  });

  it('ignores non-password parameters', () => {
    expect(isPasswordParameterValueInvalid({ name: 'OTHER', value: 'a' }, t)).toBe(false);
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

  it('is false when there are no parameters', () => {
    expect(hasInvalidPasswordParameter(undefined, t)).toBe(false);
  });
});

describe('getFirstInvalidRequiredPasswordParameter', () => {
  it('returns the first required password parameter with a too-short value', () => {
    const template = openShiftTemplate([
      { name: 'NAME', required: true, value: 'a' },
      { name: 'OTHER', required: true, value: 'a' },
      { name: 'PASSWORD', required: false, value: 'a' },
      { name: 'ADMIN_PASSWORD', required: true, value: 'abc' },
      { name: 'USER_PASSWORD', required: true, value: 'b' },
    ]);

    expect(getFirstInvalidRequiredPasswordParameter(template, t)?.name).toBe('ADMIN_PASSWORD');
  });

  it('works for VirtualMachineTemplates', () => {
    const template = vmTemplate([{ name: 'PASSWORD', required: true, value: 'abc' }]);

    expect(getFirstInvalidRequiredPasswordParameter(template, t)?.name).toBe('PASSWORD');
  });

  it('returns undefined when required passwords are valid, unset or generated', () => {
    const template = openShiftTemplate([
      { name: 'A_PASSWORD', required: true, value: 'abcde' },
      { generate: 'expression', name: 'B_PASSWORD', required: true },
    ]);

    expect(getFirstInvalidRequiredPasswordParameter(template, t)).toBeUndefined();
    expect(
      getFirstInvalidRequiredPasswordParameter(openShiftTemplate(undefined), t),
    ).toBeUndefined();
    expect(getFirstInvalidRequiredPasswordParameter(undefined, t)).toBeUndefined();
  });
});
