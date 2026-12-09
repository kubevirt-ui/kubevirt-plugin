import { Template } from '@kubevirt-utils/resources/template';
import { kubevirtK8sCreate } from '@multicluster/k8sRequests';
import { renderHook } from '@testing-library/react';

import useVMTemplateGeneratedParams from './useVMTemplateGeneratedParams';

jest.mock('@multicluster/hooks/useClusterParam', () => jest.fn(() => undefined));
// kubevirtK8sCreate (used for server-side processing) issues the create request
jest.mock('@multicluster/k8sRequests', () => ({
  ...jest.requireActual('@multicluster/k8sRequests'),
  kubevirtK8sCreate: jest.fn(() => new Promise(() => undefined)),
}));

const mockCreate = jest.mocked(kubevirtK8sCreate);

const generatedParameter = { generate: 'expression', name: 'PASSWORD', required: true };
const requiredParameter = { name: 'DB_HOST', required: true, value: 'db.local' };

const vmTemplate = {
  apiVersion: 'template.kubevirt.io/v1alpha1',
  kind: 'VirtualMachineTemplate',
  metadata: { name: 'vmt', namespace: 'openshift' },
  spec: { parameters: [generatedParameter, requiredParameter] },
} as unknown as Template;

const openShiftTemplate = {
  apiVersion: 'template.openshift.io/v1',
  kind: 'Template',
  metadata: { name: 'ocp-template', namespace: 'openshift' },
  objects: [],
  parameters: [generatedParameter, requiredParameter],
} as unknown as Template;

describe('useVMTemplateGeneratedParams', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not call kubevirtK8sCreate for a VirtualMachineTemplate with generated parameters', () => {
    const { result } = renderHook(() => useVMTemplateGeneratedParams(vmTemplate, 'my-project'));

    expect(mockCreate).not.toHaveBeenCalled();

    const [template, loading, error] = result.current;
    expect(template).toBeDefined();
    expect(loading).toBe(false);
    expect(error).toBeNull();
  });

  it('keeps the generated parameter unprocessed on a VirtualMachineTemplate', () => {
    const { result } = renderHook(() => useVMTemplateGeneratedParams(vmTemplate, 'my-project'));

    const [template] = result.current;
    const parameters = (template as { spec: { parameters: { name: string }[] } }).spec.parameters;

    expect(parameters.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['PASSWORD', 'DB_HOST']),
    );
  });

  it('still processes an OpenShift Template with generated parameters', () => {
    renderHook(() => useVMTemplateGeneratedParams(openShiftTemplate, 'my-project'));

    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate.mock.calls[0][0].ns).toBe('my-project');
  });

  it('does not process an OpenShift Template without generated parameters', () => {
    const template = {
      ...openShiftTemplate,
      parameters: [requiredParameter],
    } as unknown as Template;

    const { result } = renderHook(() => useVMTemplateGeneratedParams(template, 'my-project'));

    expect(mockCreate).not.toHaveBeenCalled();
    expect(result.current[0]).toBeDefined();
    expect(result.current[1]).toBe(false);
  });

  it('returns nothing while no template is selected', () => {
    const { result } = renderHook(() => useVMTemplateGeneratedParams(undefined, 'my-project'));

    expect(result.current[0]).toBeUndefined();
    expect(mockCreate).not.toHaveBeenCalled();
  });
});
