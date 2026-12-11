import { ADMIN_ONLY_TAG, T1, T1_TAG } from '@/data-models/allure-constants';
import { ROUTE_VM_WIZARD_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/create-vm-fixture';
import { ConsoleRoutes } from '@/utils/console-routes';

test.describe(
  'VM Creation Wizard — Customization search',
  { tag: [ROUTE_VM_WIZARD_TAG, T1_TAG, '@catalog-wizard', ADMIN_ONLY_TAG] },
  () => {
    test('Template customization search opens the matching tab and keeps the setting hash', async ({
      page,
      utils,
      vmWizardComputePage,
      vmWizardNavigationPage,
    }) => {
      await utils.withAllure({ suite: 'VM Creation Wizard', feature: T1, tags: [T1_TAG] });

      await page.goto(ConsoleRoutes.vmWizard());
      await vmWizardNavigationPage.selectCreationMethod('fromTemplate');
      await vmWizardNavigationPage.generateVmName();
      await vmWizardNavigationPage.clickNext();
      await vmWizardNavigationPage.selectTemplateByTestId('rhel9-server-small');
      await vmWizardNavigationPage.closeTemplateDrawer();
      await vmWizardNavigationPage.clickNext();

      await vmWizardComputePage.selectCustomizationTab('Storage');
      await expect(page.getByRole('tab', { name: 'Storage', selected: true })).toBeVisible();
      await page.getByPlaceholder('Find settings').fill('CPU | Memory');
      await page.getByRole('menuitem', { name: 'CPU | Memory', exact: true }).click();

      await expect(page.getByRole('tab', { name: 'Details', selected: true })).toBeVisible();
      await expect(page.locator('.isHighlighted').getByText('CPU | Memory')).toBeVisible();
      await expect(page).toHaveURL(/#details:cpu-memory$/);
    });
  },
);
