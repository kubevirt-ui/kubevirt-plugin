import { T1, T1_TAG } from '@/data-models/allure-constants';
import { expect, test } from '@/fixtures/bootable-volumes-fixture';
import { setupTestNamespace } from '@/utils/test-setup-helpers';
import { ROUTE_BOOTABLE_VOLUMES_TAG } from '@/data-models/route-tags';

const SUITE = 'Test Virtualization Bootable volumes page';

test.describe(
  'Tier1 Bootable Volumes - Add volume wizard',
  { tag: [ROUTE_BOOTABLE_VOLUMES_TAG, T1_TAG] },
  () => {
    test(
      'Opens the Add volume wizard, validates Project step, and cancels',
      { tag: [ROUTE_BOOTABLE_VOLUMES_TAG, '@nonpriv'] },
      async ({ bootableVolumesPage, apiClient, utils }) => {
        await utils.withAllure({ suite: SUITE, feature: T1, tags: [T1_TAG] });

        const ns = await setupTestNamespace(apiClient, 'bv-wizard-nav');
        await bootableVolumesPage.navigateToNamespaceBootableVolumesViaUI(ns);

        await test.step('Open Add volume wizard via With form', async () => {
          await bootableVolumesPage.clickCreateAndSelectOption('With form');
          const visible = await bootableVolumesPage.isAddVolumeWizardVisible();
          expect(visible, 'Add bootable volume wizard should open').toBe(true);
        });

        await test.step('Next is disabled until volume name is filled', async () => {
          expect(
            await bootableVolumesPage.isWizardNextDisabled(),
            'Next should be disabled with empty volume name',
          ).toBe(true);

          await bootableVolumesPage.fillWizardVolumeName(
            utils.generateRandomDataVolumeName('bv-wiz'),
          );
          expect(
            await bootableVolumesPage.isWizardNextDisabled(),
            'Next should be enabled after volume name is filled',
          ).toBe(false);
        });

        await test.step('Advance to Image source and Cancel closes the wizard', async () => {
          await bootableVolumesPage.clickWizardNext();
          await expect(
            bootableVolumesPage.page.getByTestId('source-type-select'),
            'Image source step should show source type select',
          ).toBeVisible({ timeout: utils.TestTimeouts.UI_ELEMENT_VISIBILITY });

          await bootableVolumesPage.cancelAddVolumeWizard();
          const closed = !(await bootableVolumesPage.isAddVolumeWizardVisible(
            utils.TestTimeouts.UI_DELAY_MEDIUM,
          ));
          expect(closed, 'Wizard should close after Cancel').toBe(true);
        });
      },
    );
  },
);
