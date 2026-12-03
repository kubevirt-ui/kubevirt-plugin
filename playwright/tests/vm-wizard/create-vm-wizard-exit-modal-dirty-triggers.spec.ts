import { ADMIN_ONLY_TAG, T1, T1_TAG } from '@/data-models/allure-constants';
import { ROUTE_VM_WIZARD_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/create-vm-fixture';
import { TEMPLATE_METADATA_NAMES } from '@/utils/template-constants';

const SUITE = 'VM Creation Wizard';
const EXIT_MODAL_JIRA_TAG = '@CNV-97287';
const FOLDER_LABEL_KEY = 'vm.openshift.io/folder';

test.describe(
  'VM Creation Wizard — Exit modal dirty triggers',
  { tag: [ROUTE_VM_WIZARD_TAG, T1_TAG, '@catalog-wizard', ADMIN_ONLY_TAG] },
  () => {
    test('Exit modal appears after generating a VM name', async ({
      vmListPage,
      vmWizardNavigationPage,
      utils,
      testConfig,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_SHORT);
      await utils.withAllure({
        suite: SUITE,
        feature: T1,
        tags: [T1_TAG, EXIT_MODAL_JIRA_TAG],
      });

      await vmListPage.navigateToProjectVirtualMachines(testConfig.testNamespace);
      await vmWizardNavigationPage.openWizardFromCreateDropdown();

      await test.step('Generate a VM name to mark the form dirty', async () => {
        await vmWizardNavigationPage.generateVmName();
        const name = await vmWizardNavigationPage.getVmName();
        expect(name.length, 'Generated VM name should be non-empty').toBeGreaterThan(0);
      });

      await test.step('Cancel and verify the exit modal appears', async () => {
        await vmWizardNavigationPage.clickCancelButton();
        const modalVisible = await vmWizardNavigationPage.isExitModalVisible();
        expect(modalVisible, 'Exit modal should appear after generating a VM name').toBe(true);
      });
    });

    test('Exit modal appears after selecting a clone source VM', async ({
      apiClient,
      vmListPage,
      vmWizardNavigationPage,
      utils,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_MEDIUM);
      await utils.withAllure({
        suite: SUITE,
        feature: T1,
        tags: [T1_TAG, EXIT_MODAL_JIRA_TAG],
      });

      const cloneNs = await utils.setupTestNamespace(apiClient, 'wizard-exit-clone');
      const sourceVmName = utils.generateRandomVmName('exit-clone-src');

      await test.step('Precondition: create a halted source VM', async () => {
        await apiClient.createVmFromTemplate(
          TEMPLATE_METADATA_NAMES.RHEL9,
          sourceVmName,
          cloneNs,
          'openshift',
          false,
        );
        apiClient.trackResource('VirtualMachine', sourceVmName, cloneNs);
      });

      await vmListPage.switchToVirtualizationPerspective();
      await vmListPage.navigateToProjectVmListViaUI(cloneNs);
      await vmWizardNavigationPage.openWizardFromCreateDropdown();

      await test.step('Select Clone and pick the source VM', async () => {
        await vmWizardNavigationPage.selectCreationMethod('cloneVm');
        await vmWizardNavigationPage.clickNext();

        const sourceStepVisible = await vmWizardNavigationPage.verifyCloneSourceStepVisible();
        expect(sourceStepVisible, 'Clone source step should be visible').toBe(true);

        await vmWizardNavigationPage.searchCloneSourceByName(sourceVmName);
        await vmWizardNavigationPage.selectCloneSourceVm(sourceVmName);
      });

      await test.step('Cancel and verify the exit modal appears', async () => {
        await vmWizardNavigationPage.clickCancelButton();
        const modalVisible = await vmWizardNavigationPage.isExitModalVisible();
        expect(modalVisible, 'Exit modal should appear after selecting a clone source').toBe(true);
      });
    });

    test('Continue creating preserves customization folder label after exit modal', async ({
      apiClient,
      vmListPage,
      vmWizardNavigationPage,
      vmWizardBootSourcePage,
      vmWizardComputePage,
      utils,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_MEDIUM);
      await utils.withAllure({
        suite: SUITE,
        feature: T1,
        tags: [T1_TAG, EXIT_MODAL_JIRA_TAG],
      });

      const wizardNs = await utils.setupTestNamespace(apiClient, 'wizard-exit-meta');
      const folderValue = 'exit-modal-folder';

      await vmListPage.switchToVirtualizationPerspective();
      await vmListPage.navigateToProjectVmListViaUI(wizardNs);
      await vmWizardNavigationPage.openWizardFromCreateDropdown();

      await test.step('Advance custom configuration to Customization', async () => {
        await vmWizardNavigationPage.generateVmName();
        await vmWizardNavigationPage.clickNext();

        await expect
          .poll(() => vmWizardNavigationPage.isNextButtonDisabled(), {
            message: 'Next should enable once the guest OS type list finishes loading',
            timeout: utils.TestTimeouts.UI_ACTION_COMPLETE,
          })
          .toBe(false);
        await vmWizardNavigationPage.clickNext();

        await vmWizardBootSourcePage.selectNoBootSource();
        await vmWizardNavigationPage.clickNext();

        await vmWizardComputePage.selectInstanceTypeSeries('u');
        await vmWizardComputePage.selectComputeSize('medium');
        await vmWizardNavigationPage.clickNext();

        const custVisible = await vmWizardComputePage.verifyCustomizationStepVisible();
        expect(custVisible, 'Customization step should be visible').toBe(true);
      });

      await test.step('Add folder label via Labels and annotations (shouldDirty path)', async () => {
        await vmWizardComputePage.addLabelInModalAndSave(FOLDER_LABEL_KEY, folderValue);

        const labelValue = await vmWizardComputePage.getLabelValueFromTable(FOLDER_LABEL_KEY);
        expect(
          labelValue,
          `Folder label ${FOLDER_LABEL_KEY}=${folderValue} should appear in the table`,
        ).toBe(folderValue);
      });

      await test.step('Cancel → Continue creating keeps the wizard and label', async () => {
        await vmWizardNavigationPage.clickCancelButton();

        const modalVisible = await vmWizardNavigationPage.isExitModalVisible();
        expect(modalVisible, 'Exit modal should appear from customization').toBe(true);

        await vmWizardNavigationPage.clickContinueCreating();

        const wizardVisible = await vmWizardNavigationPage.verifyWizardVisible();
        expect(wizardVisible, 'Wizard should remain open after continuing').toBe(true);

        const labelValue = await vmWizardComputePage.getLabelValueFromTable(FOLDER_LABEL_KEY);
        expect(
          labelValue,
          `Folder label ${FOLDER_LABEL_KEY}=${folderValue} should be unchanged after Continue creating`,
        ).toBe(folderValue);
      });
    });
  },
);
