import type { Page, Route, WebSocketRoute } from '@playwright/test';

const NAMESPACE = 'ido';
const VMI_NAME_LABEL = 'kubevirt.io/vmi-name';

const VM_RESOURCE = /\/virtualmachines\/[^/?#]+/;
const VMIM_RESOURCE = /\/virtualmachineinstancemigrations(?:\/|\?|#|$)/;

export type FailedMigrationFixture = {
  uid: string;
  vmimName: string;
  vmName: string;
};

export const FAILED_MIGRATIONS: FailedMigrationFixture[] = [1, 2, 3, 4].map((index) => {
  const vmName = `failed-mig-vm-0${index}`;
  return {
    uid: `failed-vmim-0${index}`,
    vmimName: `mig-${vmName}`,
    vmName,
  };
});

export type FailedComputeMigrationsMock = {
  createdVmNames: () => string[];
  deletedVmimNames: () => string[];
};

const vmResource = (vmName: string) => ({
  apiVersion: 'kubevirt.io/v1',
  kind: 'VirtualMachine',
  metadata: {
    name: vmName,
    namespace: NAMESPACE,
    uid: `uid-${vmName}`,
    resourceVersion: '1',
  },
  spec: { running: true, template: { spec: { domain: { devices: {} } } } },
  status: {
    printableStatus: 'Running',
    conditions: [{ type: 'LiveMigratable', status: 'True' }],
  },
});

const vmimResource = (migration: FailedMigrationFixture) => ({
  apiVersion: 'kubevirt.io/v1',
  kind: 'VirtualMachineInstanceMigration',
  metadata: {
    name: migration.vmimName,
    namespace: NAMESPACE,
    uid: migration.uid,
    resourceVersion: '1',
    creationTimestamp: new Date().toISOString(),
    labels: { [VMI_NAME_LABEL]: migration.vmName },
  },
  spec: { vmiName: migration.vmName },
  status: {
    phase: 'Failed',
    migrationState: {
      failureReason: `${migration.vmName} failed to migrate`,
      targetNode: 'failed-node',
    },
  },
});

const vmims = FAILED_MIGRATIONS.map(vmimResource);
const vms = FAILED_MIGRATIONS.map((migration) => vmResource(migration.vmName));

const isWatch = (url: string): boolean => new URL(url).searchParams.has('watch');

const selectedVmiName = (url: string): string | undefined => {
  const selector = new URL(url).searchParams.get('labelSelector') ?? '';
  const match = selector
    .split(',')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${VMI_NAME_LABEL}=`));
  return match?.slice(VMI_NAME_LABEL.length + 1);
};

const vmimsFor = (url: string) => {
  const vmiName = selectedVmiName(url);
  return vmiName ? vmims.filter((vmim) => vmim.spec.vmiName === vmiName) : vmims;
};

const vmFor = (url: string) => {
  const parsed = new URL(url);
  const fromPath = parsed.pathname.match(/\/virtualmachines\/([^/?#]+)\/?$/)?.[1];
  if (fromPath) return vms.find((vm) => vm.metadata.name === fromPath);
  const field = parsed.searchParams.get('fieldSelector') ?? '';
  const name = field
    .split(',')
    .map((part) => part.trim())
    .find((part) => part.startsWith('metadata.name='))
    ?.slice('metadata.name='.length);
  return vms.find((vm) => vm.metadata.name === name);
};

const listBody = (items: unknown[], kind: string) =>
  JSON.stringify({
    apiVersion: 'kubevirt.io/v1',
    kind,
    metadata: { resourceVersion: '1' },
    items,
  });

const watchBody = (items: unknown[]) =>
  items.map((item) => JSON.stringify({ type: 'ADDED', object: item })).join('\n');

const publish = (ws: WebSocketRoute, items: unknown[]) => {
  for (const item of items) {
    try {
      ws.send(JSON.stringify({ type: 'ADDED', object: item }));
    } catch {
      return;
    }
  }
};

const json = (route: Route, status: number, body: string) =>
  route.fulfill({ status, contentType: 'application/json', body });

/**
 * Serves four Failed migrations and the Running VirtualMachines they belong to.
 * Re-run deletes the failed migration, then creates a new one.
 */
export const installFailedComputeMigrationsMock = async (
  page: Page,
): Promise<FailedComputeMigrationsMock> => {
  const createdVmNames: string[] = [];
  const deletedVmimNames: string[] = [];

  await page.route(VM_RESOURCE, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }
    const vm = vmFor(route.request().url());
    if (!vm) {
      await route.fallback();
      return;
    }
    const body = isWatch(route.request().url())
      ? watchBody([vm])
      : JSON.stringify(vm);
    await json(route, 200, body);
  });

  await page.routeWebSocket(VM_RESOURCE, (ws) => {
    const vm = vmFor(ws.url());
    const items = vm ? [vm] : [];
    publish(ws, items);
    setTimeout(() => publish(ws, items), 300);
  });

  await page.route(VMIM_RESOURCE, async (route) => {
    const url = route.request().url();
    const method = route.request().method();
    const name = new URL(url).pathname.match(
      /\/virtualmachineinstancemigrations\/([^/?#]+)\/?$/,
    )?.[1];

    if (method === 'DELETE' && name) {
      deletedVmimNames.push(name);
      const vmim = vmims.find((item) => item.metadata.name === name);
      await json(route, 200, JSON.stringify(vmim ?? { kind: 'Status', code: 200 }));
      return;
    }

    if (method === 'POST') {
      const body = route.request().postDataJSON() as { spec?: { vmiName?: string } };
      const vmiName = body?.spec?.vmiName ?? '';
      if (vmiName) createdVmNames.push(vmiName);
      await json(
        route,
        201,
        JSON.stringify({
          ...body,
          metadata: {
            ...(body as { metadata?: Record<string, unknown> }).metadata,
            uid: `created-${vmiName}`,
            creationTimestamp: new Date().toISOString(),
          },
        }),
      );
      return;
    }

    if (method !== 'GET') {
      await route.continue();
      return;
    }

    const items = vmimsFor(url);
    if (name) {
      const vmim = items.find((item) => item.metadata.name === name);
      await json(route, vmim ? 200 : 404, JSON.stringify(vmim ?? { kind: 'Status', code: 404 }));
      return;
    }

    await json(
      route,
      200,
      isWatch(url) ? watchBody(items) : listBody(items, 'VirtualMachineInstanceMigrationList'),
    );
  });

  await page.routeWebSocket(VMIM_RESOURCE, (ws) => {
    const items = vmimsFor(ws.url());
    publish(ws, items);
    setTimeout(() => publish(ws, items), 300);
  });

  return {
    createdVmNames: () => [...createdVmNames],
    deletedVmimNames: () => [...deletedVmimNames],
  };
};
