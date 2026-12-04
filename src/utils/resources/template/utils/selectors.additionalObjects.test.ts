import { getTemplateAdditionalObjects } from './selectors';
import { Template } from './types';

describe('getTemplateAdditionalObjects', () => {
  it('returns non-VM objects of an OpenShift template', () => {
    const template = {
      apiVersion: 'template.openshift.io/v1',
      kind: 'Template',
      objects: [
        { apiVersion: 'kubevirt.io/v1', kind: 'VirtualMachine', metadata: { name: 'vm' } },
        { apiVersion: 'v1', kind: 'Service', metadata: { name: 'svc' } },
      ],
    } as unknown as Template;

    expect(getTemplateAdditionalObjects(template)).toEqual([
      { apiVersion: 'v1', kind: 'Service', metadata: { name: 'svc' } },
    ]);
  });

  it('returns an empty array when there are no objects', () => {
    const template = { apiVersion: 'template.openshift.io/v1', kind: 'Template' } as Template;

    expect(getTemplateAdditionalObjects(template)).toEqual([]);
  });

  it('returns an empty array for a VirtualMachineTemplate', () => {
    const template = {
      apiVersion: 'template.kubevirt.io/v1alpha1',
      kind: 'VirtualMachineTemplate',
      spec: { virtualMachine: {} },
    } as unknown as Template;

    expect(getTemplateAdditionalObjects(template)).toEqual([]);
  });
});
