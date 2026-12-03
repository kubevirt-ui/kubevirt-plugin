import type { Page } from '@playwright/test';

import { T1, T1_TAG } from '@/data-models/allure-constants';
import { ROUTE_COMPUTE_MIGRATIONS_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/gating-fixture';
import {
  FAILED_MIGRATIONS,
  installFailedComputeMigrationsMock,
  type FailedComputeMigrationsMock,
} from '@/mocks/failed-compute-migrations-mock';

const SUITE = 'Virtualization pages';
const MIGRATION_DIALOG = 'Migrate VirtualMachine to a different Node';

const [kebabVm, statusVm, ...bulkVms] = FAILED_MIGRATIONS;

test.describe(
  'Compute migration rerun',
  { tag: [ROUTE_COMPUTE_MIGRATIONS_TAG, T1_TAG] },
  () => {
    test('Failed migrations can be re-run from the kebab, the status button, and in bulk', async ({
      computeMigrationsPage,
      page,
      utils,
    }) => {
      let mock: FailedComputeMigrationsMock;
      await utils.withAllure({ suite: SUITE, feature: T1, tags: [T1_TAG] });

      await test.step('Open Compute migrations with four failed migrations', async () => {
        mock = await installFailedComputeMigrationsMock(page);
        await computeMigrationsPage.navigateToComputeMigrationsViaUI();

        const names = page.locator('[data-test^="migration-vm-name-"]');
        await expect(names, 'The table should list the four mocked failed migrations').toHaveCount(
          FAILED_MIGRATIONS.length,
        );
        for (const migration of FAILED_MIGRATIONS) {
          await expect(
            page.getByTestId(`migration-vm-name-${migration.vmName}`),
            `${migration.vmName} should be listed`,
          ).toBeVisible();
          await expect(
            page.getByTestId(`migration-status-${migration.vmimName}`),
            `${migration.vmName} should be Failed`,
          ).toContainText('Failed');
        }
      });

      await test.step('Re-run one migration from the row kebab', async () => {
        const row = page.getByRole('row', { name: new RegExp(kebabVm.vmName) });
        await row.getByTestId('kebab-button').click();
        const rerun = page.getByRole('menuitem', { name: 'Re-run migration' });
        await expect(
          rerun,
          'Kebab re-run should be enabled for a live-migratable VirtualMachine',
        ).toBeEnabled();
        await rerun.click();
        await confirmSingleRerun(page);
        await expect
          .poll(() => mock.createdVmNames(), {
            message: `${kebabVm.vmName} should be re-run from the kebab`,
          })
          .toContain(kebabVm.vmName);
      });

      await test.step('Re-run one migration from the failed status button', async () => {
        await page.getByTestId(`migration-status-${statusVm.vmimName}`).click();
        const rerun = page.getByTestId('migrations-failed-rerun-migration');
        await expect(
          rerun,
          'Status re-run should be enabled for a live-migratable VirtualMachine',
        ).toBeEnabled();
        await rerun.click();
        await confirmSingleRerun(page);
        await expect
          .poll(() => mock.createdVmNames(), {
            message: `${statusVm.vmName} should be re-run from the status button`,
          })
          .toContain(statusVm.vmName);
      });

      await test.step('Re-run the other two migrations with the bulk button', async () => {
        for (const migration of bulkVms) {
          await page.getByRole('checkbox', { name: `Select row ${migration.uid}` }).click();
        }
        const bulk = page.getByRole('button', { name: 'Re-run migration (2)' });
        await expect(
          bulk,
          'The bulk re-run button should include both selected migrations',
        ).toBeEnabled();
        await bulk.click();

        const confirm = page.getByRole('dialog', {
          name: /Re-run migration for 2 VirtualMachine/,
        });
        await expect(
          confirm,
          'Bulk re-run should confirm both selected VirtualMachines',
        ).toBeVisible();
        await expect(
          confirm.getByTestId('migrations-bulk-rerun-auto-node-message'),
          'Bulk re-run should assign target nodes automatically',
        ).toBeVisible();
        await confirm.getByRole('button', { name: 'Re-run migration', exact: true }).click();
        await expect(confirm, 'Confirming bulk re-run should close the dialog').toBeHidden();

        await expect
          .poll(() => mock.createdVmNames(), {
            message: 'Bulk re-run should start a migration for each selected VirtualMachine',
          })
          .toEqual(expect.arrayContaining(bulkVms.map((migration) => migration.vmName)));
        await expect
          .poll(() => mock.deletedVmimNames(), {
            message: 'Re-run should delete the failed migration before starting a new one',
          })
          .toEqual(expect.arrayContaining(FAILED_MIGRATIONS.map((migration) => migration.vmimName)));
      });
    });
  },
);

const confirmSingleRerun = async (page: Page): Promise<void> => {
  const dialog = page.getByRole('dialog', { name: MIGRATION_DIALOG });
  await expect(dialog, 'Re-run should open the compute migration dialog').toBeVisible();
  await dialog.getByRole('button', { name: 'Migrate VirtualMachine' }).click();
  await expect(dialog, 'The compute migration dialog should close after migrate').toBeHidden();
};
