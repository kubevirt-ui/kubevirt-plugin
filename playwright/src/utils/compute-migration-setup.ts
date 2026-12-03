// playwright/src/utils/compute-migration-setup.ts
import type RequestContextClient from '@/clients/request-context-client';
import type { KubernetesResource } from '@/data-models/kubernetes-types';
import { TestTimeouts } from '@/utils/test-config';

const CONTAINER_DISK_IMAGE = 'quay.io/kubevirt/cirros-container-disk-demo';

const isLiveMigratable = (vm: KubernetesResource | null): boolean => {
  if (vm?.status?.printableStatus !== 'Running') return false;
  const conditions = vm.status.conditions;
  if (!Array.isArray(conditions)) return false;
  return conditions.some((condition) => {
    if (typeof condition !== 'object' || condition === null) return false;
    const entry = condition as { status?: string; type?: string };
    return entry.type === 'LiveMigratable' && entry.status === 'True';
  });
};

/** Creates a Running container-disk VirtualMachine and waits until it is live migratable. */
export const createRunningLiveMigratableVm = async (
  client: RequestContextClient,
  namespace: string,
  vmName: string,
): Promise<void> => {
  await client.createVirtualMachine(namespace, {
    apiVersion: 'kubevirt.io/v1',
    kind: 'VirtualMachine',
    metadata: { name: vmName, namespace },
    spec: {
      runStrategy: 'Always',
      template: {
        spec: {
          domain: {
            cpu: { cores: 1 },
            devices: {
              disks: [{ disk: { bus: 'virtio' }, name: 'rootdisk' }],
              interfaces: [{ masquerade: {}, name: 'default' }],
            },
            memory: { guest: '128Mi' },
          },
          networks: [{ name: 'default', pod: {} }],
          terminationGracePeriodSeconds: 0,
          volumes: [{ containerDisk: { image: CONTAINER_DISK_IMAGE }, name: 'rootdisk' }],
        },
      },
    },
  });
  client.trackResource('VirtualMachine', vmName, namespace);

  const deadline = Date.now() + TestTimeouts.VM_BOOTUP;
  while (Date.now() < deadline) {
    if (isLiveMigratable(await client.getVirtualMachine(namespace, vmName))) return;
    await new Promise((resolve) => setTimeout(resolve, TestTimeouts.POLLING_INTERVAL));
  }
  throw new Error(`VirtualMachine ${vmName} did not become Running and live migratable`);
};