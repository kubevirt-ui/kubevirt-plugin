import { kubevirtK8sCreate } from '@multicluster/k8sRequests';

import { createTemplateAdditionalObjects } from './templateAdditionalObjects';

jest.mock('@multicluster/k8sRequests', () => ({ kubevirtK8sCreate: jest.fn() }));
jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => ({
  t: (key: string) => key,
}));
jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  getGroupVersionKindForResource: ({ apiVersion, kind }: any) => ({
    group: apiVersion.includes('/') ? apiVersion.split('/')[0] : undefined,
    kind,
    version: apiVersion.split('/').pop(),
  }),
}));

const createMock = kubevirtK8sCreate as jest.Mock;

const vm: any = {
  apiVersion: 'kubevirt.io/v1',
  kind: 'VirtualMachine',
  metadata: { name: 'vm', namespace: 'ns', uid: 'uid-1' },
};
const models: any = { 'core~v1~Service': { kind: 'Service', namespaced: true } };
const service = { apiVersion: 'v1', kind: 'Service', metadata: { name: 'svc' } };

describe('createTemplateAdditionalObjects', () => {
  beforeEach(() => {
    createMock.mockReset();
    createMock.mockResolvedValue({});
  });

  it('does nothing for an empty list', async () => {
    await createTemplateAdditionalObjects([], vm, models);

    expect(createMock).not.toHaveBeenCalled();
  });

  it('sets the VM namespace and a non-blocking owner reference', async () => {
    await createTemplateAdditionalObjects([service], vm, models);

    const { data } = createMock.mock.calls[0][0];

    expect(data.metadata.namespace).toBe('ns');
    expect(data.metadata.ownerReferences[0]).toMatchObject({
      blockOwnerDeletion: false,
      kind: 'VirtualMachine',
      name: 'vm',
      uid: 'uid-1',
    });
  });

  it('does not add an owner reference for resources in another namespace', async () => {
    const other = { ...service, metadata: { name: 'svc', namespace: 'other' } };
    await createTemplateAdditionalObjects([other], vm, models);

    expect(createMock.mock.calls[0][0].data.metadata.ownerReferences).toBeUndefined();
  });

  it('does not throw and logs when a creation fails', async () => {
    createMock.mockRejectedValueOnce(new Error('boom'));

    await expect(createTemplateAdditionalObjects([service], vm, models)).resolves.toBeUndefined();
  });
});
