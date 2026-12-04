import { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getDefaultRunningStrategy } from '@kubevirt-utils/resources/vm';

import { initializeRunStrategyFromTemplateSpec } from './utils';

jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  k8sCreate: jest.fn().mockResolvedValue({}),
}));

describe('initializeRunStrategyFromTemplateSpec', () => {
  it('preserves an existing runStrategy', () => {
    const spec = { runStrategy: 'Manual' } as V1VirtualMachine['spec'];
    initializeRunStrategyFromTemplateSpec(spec);
    expect(spec.runStrategy).toBe('Manual');
  });

  it('derives runStrategy from the deprecated running field', () => {
    const spec = { running: false } as V1VirtualMachine['spec'];
    initializeRunStrategyFromTemplateSpec(spec);
    expect(spec.runStrategy).toBe('Halted');
    expect(spec.running).toBeUndefined();
  });

  it('falls back to the default strategy when none is set', () => {
    const spec = {} as V1VirtualMachine['spec'];
    initializeRunStrategyFromTemplateSpec(spec);
    expect(spec.runStrategy).toBe(getDefaultRunningStrategy());
  });

  it('does not throw for an undefined spec', () => {
    expect(() => initializeRunStrategyFromTemplateSpec(undefined)).not.toThrow();
  });
});
