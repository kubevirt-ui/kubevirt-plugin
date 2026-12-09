import { Template } from '@kubevirt-utils/resources/template';

import {
  allRequiredParametersAreFulfilled,
  getFirstUnfulfilledRequiredParameter,
  isRequiredParameterUnfulfilled,
} from './utils';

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
