import type { Page, Route } from '@playwright/test';

/** Twelve VirtualMachines, selected and migrated together. */
export const MOCK_VM_COUNT = 12;

const VMIM_COLLECTION = /\/virtualmachineinstancemigrations(?:\?|#|$)/;

export type BulkComputeMigrationMock = {
  startedNames: () => string[];
};

const conflictBody = (vmiName: string) =>
  JSON.stringify({
    apiVersion: 'v1',
    kind: 'Status',
    status: 'Failure',
    message: `VirtualMachine ${vmiName} already has a migration in progress`,
    reason: 'Conflict',
    code: 409,
  });

/**
 * Intercepts only VirtualMachineInstanceMigration creation (HTTP POST).
 * The first create for a VirtualMachine returns 201. A later create returns 409.
 * Reads and deletes continue to the cluster.
 */
export const installBulkComputeMigrationMock = async (
  page: Page,
): Promise<BulkComputeMigrationMock> => {
  const started = new Set<string>();

  await page.route(VMIM_COLLECTION, async (route: Route) => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }

    const body = route.request().postDataJSON() as {
      metadata?: Record<string, unknown>;
      spec?: { vmiName?: string };
    };
    const vmiName = body?.spec?.vmiName ?? '';

    if (!vmiName || started.has(vmiName)) {
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: conflictBody(vmiName),
      });
      return;
    }

    started.add(vmiName);
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        ...body,
        metadata: {
          ...body.metadata,
          uid: `mig-${vmiName}`,
          creationTimestamp: new Date().toISOString(),
        },
      }),
    });
  });

  return { startedNames: () => [...started] };
};
