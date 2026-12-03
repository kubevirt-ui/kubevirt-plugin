import type { Page } from '@playwright/test';

import { T1, T1_TAG } from '@/data-models/allure-constants';
import { ROUTE_COMPUTE_MIGRATIONS_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/gating-fixture';
import {
  installBulkComputeMigrationMock,
  MOCK_VM_COUNT,
  type BulkComputeMigrationMock,
} from '@/mocks/bulk-compute-migration-mock';
import { createRunningLiveMigratableVm } from '@/utils/compute-migration-setup';
import { setupTestNamespace } from '@/utils/test-setup-helpers';

const SUITE = 'Virtualization pages';
const FAILURE_TEXT = `${MOCK_VM_COUNT} out of ${MOCK_VM_COUNT} migrations have failed to start`;
const VM_NAMES = Array.from(
  { length: MOCK_VM_COUNT },
  (_, index) => `bulk-mig-${String(index + 1).padStart(2, '0')}`,
);

test.describe(
  'Compute migrations',
  { tag: [ROUTE_COMPUTE_MIGRATIONS_TAG, T1_TAG] },
  () => {
    test('A second bulk migration shows the failure modal, then opens Compute migrations', async ({
      apiClient,
      computeMigrationsPage,
      page,
      utils,
      vmListPage,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_EXTENDED);
      let mock: BulkComputeMigrationMock;
      await utils.withAllure({ suite: SUITE, feature: T1, tags: [T1_TAG] });

      await test.step(`Create ${MOCK_VM_COUNT} live-migratable VirtualMachines`, async () => {
        const namespace = await setupTestNamespace(apiClient, 'bulk-mig');
        await Promise.all(
          VM_NAMES.map((name) => createRunningLiveMigratableVm(apiClient, namespace, name)),
        );

        mock = await installBulkComputeMigrationMock(page);
        await vmListPage.navigateToProjectViaTreeView(namespace);
        await vmListPage.clickVmListTab();

        const rows = page.locator('[data-test^="select-vm-"]');
        await expect(
          rows,
          `The list should show the ${MOCK_VM_COUNT} created VirtualMachines`,
        ).toHaveCount(MOCK_VM_COUNT);
        const names = await rows.evaluateAll((elements) =>
          elements.map((element) => element.getAttribute('data-test') ?? ''),
        );
        expect(
          names.every((name) => name.startsWith('select-vm-bulk-mig-')),
          'Every listed VirtualMachine should be one created for this test',
        ).toBe(true);

        await page.getByRole('button', { name: 'Bulk select toggle' }).click();
        await page.getByRole('menuitem', { name: /Select all/ }).click();
      });

      await test.step('Migrate the selected VirtualMachines', async () => {
        await startBulkComputeMigration(page, vmListPage);
        await expect
          .poll(() => mock.startedNames().length, {
            message: 'The first bulk migration should create one migration per VirtualMachine',
          })
          .toBe(MOCK_VM_COUNT);
        await expect(
          page.getByRole('dialog', { name: 'Bulk migration' }),
          'The first bulk migration should start without the failure modal',
        ).toBeHidden();
      });

      await test.step('Migrate them again and close the failure modal', async () => {
        await startBulkComputeMigration(page, vmListPage);
        const failure = page.getByRole('dialog', { name: 'Bulk migration' });
        await expect(
          failure,
          'The second bulk migration should open the failure modal',
        ).toBeVisible();
        await expect(failure, `Failure modal should say "${FAILURE_TEXT}"`).toContainText(
          FAILURE_TEXT,
        );
        await failure.getByTestId('bulk-migrate-failures-close').click();
        await expect(failure, 'Closing the failure modal should dismiss it').toBeHidden();
      });

      await test.step('Open Compute migrations', async () => {
        await computeMigrationsPage.navigateToComputeMigrationsViaUI();
        expect(
          await computeMigrationsPage.isHeadingVisible(),
          'Page heading should be Compute migrations',
        ).toBe(true);
        expect(
          await computeMigrationsPage.isOnComputeMigrationsRoute(),
          'URL should be the compute migrations route',
        ).toBe(true);
        expect(
          await computeMigrationsPage.isVirtualizationBreadcrumbVisible(),
          'Breadcrumb should link back to Virtualization',
        ).toBe(true);
      });
    });
  },
);

const startBulkComputeMigration = async (
  page: Page,
  vmListPage: { openBulkActionsDropdown: () => Promise<void> },
): Promise<void> => {
  await vmListPage.openBulkActionsDropdown();
  await page.getByTestId('bulk-migration-actions').hover();
  const compute = page.getByTestId('selected-vms-action-migrate-compute');
  await expect(
    compute,
    'Compute should be enabled for the selected VirtualMachines',
  ).toBeEnabled();
  await compute.click();

  const confirm = page.getByRole('dialog', {
    name: new RegExp(`Migrate ${MOCK_VM_COUNT} VirtualMachines`),
  });
  await expect(
    confirm,
    `Confirm dialog should offer to migrate all ${MOCK_VM_COUNT} VirtualMachines`,
  ).toBeVisible();
  await confirm.getByRole('button', { name: 'Migrate', exact: true }).click();
};
