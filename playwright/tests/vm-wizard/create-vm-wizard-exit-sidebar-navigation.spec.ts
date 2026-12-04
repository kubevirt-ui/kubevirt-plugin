import { ADMIN_ONLY_TAG, T2, T2_TAG } from '@/data-models/allure-constants';
import { ROUTE_VM_WIZARD_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/create-vm-fixture';

const SUITE = 'VM Creation Wizard';
const EXIT_MODAL_JIRA_TAG = '@CNV-97287';

test.describe(
  'VM Creation Wizard — Exit modal on sidebar navigation',
  { tag: [ROUTE_VM_WIZARD_TAG, T2_TAG, '@catalog-wizard', ADMIN_ONLY_TAG] },
  () => {
    test('Sidebar leave shows exit modal and Continue creating keeps the wizard', async ({
      vmListPage,
      vmWizardNavigationPage,
      utils,
      testConfig,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_SHORT);
      await utils.withAllure({
        suite: SUITE,
        feature: T2,
        tags: [T2_TAG, EXIT_MODAL_JIRA_TAG],
      });

      const vmName = 'keep-after-sidebar';

      // Admin perspective: Bootable volumes lives under the Virtualization nav section.
      await vmListPage.navigateToProjectVirtualMachines(testConfig.testNamespace);
      await vmWizardNavigationPage.openWizardFromCreateDropdown();
      await vmWizardNavigationPage.fillVmName(vmName);

      await test.step('Click Bootable volumes in the sidebar while the wizard is dirty', async () => {
        await vmListPage.expandVirtualizationNavSection();
        await vmWizardNavigationPage.clickSidebarNavExpectingExitModal('bootablevolumes-nav-item');

        const modalVisible = await vmWizardNavigationPage.isExitModalVisible();
        expect(modalVisible, 'Exit modal should appear when leaving via sidebar').toBe(true);
      });

      await test.step('Continue creating keeps the wizard and name', async () => {
        await vmWizardNavigationPage.clickContinueCreating();

        const wizardVisible = await vmWizardNavigationPage.verifyWizardVisible();
        expect(wizardVisible, 'Wizard should remain open after continuing').toBe(true);

        const currentName = await vmWizardNavigationPage.getVmName();
        expect(currentName, 'VM name should be preserved after dismissing the modal').toBe(vmName);
      });
    });

    test('Sidebar leave Exit without saving navigates to Bootable volumes', async ({
      vmListPage,
      vmWizardNavigationPage,
      utils,
      testConfig,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_SHORT);
      await utils.withAllure({
        suite: SUITE,
        feature: T2,
        tags: [T2_TAG, EXIT_MODAL_JIRA_TAG],
      });

      await vmListPage.navigateToProjectVirtualMachines(testConfig.testNamespace);
      await vmWizardNavigationPage.openWizardFromCreateDropdown();
      await vmWizardNavigationPage.fillVmName('discard-via-sidebar');

      await test.step('Click Bootable volumes and confirm Exit without saving', async () => {
        await vmListPage.expandVirtualizationNavSection();
        await vmWizardNavigationPage.clickSidebarNavExpectingExitModal('bootablevolumes-nav-item');

        const modalVisible = await vmWizardNavigationPage.isExitModalVisible();
        expect(modalVisible, 'Exit modal should appear when leaving via sidebar').toBe(true);

        await vmWizardNavigationPage.clickExitWithoutSaving();
      });

      await test.step('Wizard closes and Bootable volumes is shown', async () => {
        const wizardClosed = await vmWizardNavigationPage.verifyWizardClosed();
        expect(wizardClosed, 'Wizard should close after confirming exit').toBe(true);

        const onBootableVolumes = await vmWizardNavigationPage.verifyRedirectedToBootableVolumes();
        expect(onBootableVolumes, 'Should navigate to Bootable volumes').toBe(true);
      });
    });
  },
);
