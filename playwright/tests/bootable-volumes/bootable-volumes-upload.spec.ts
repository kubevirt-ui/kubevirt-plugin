import { randomUUID } from 'crypto';

import { T1, T1_TAG } from '@/data-models/allure-constants';
import { expect, test } from '@/fixtures/bootable-volumes-fixture';
import { setupTestNamespace } from '@/utils/test-setup-helpers';
import { ROUTE_BOOTABLE_VOLUMES_TAG } from '@/data-models/route-tags';

const SUITE = 'Test Virtualization Bootable volumes page';
const ADD_VOLUME_WIZARD = '[data-test="add-bootable-volume-wizard"]';

/** Unique Cirros basename per test invocation to avoid parallel download races. */
const cirrosUploadFilename = (): string => `bv-upload-cirros-${randomUUID()}.img`;

test.describe('Tier1 Bootable Volumes - Upload experience', { tag: [ROUTE_BOOTABLE_VOLUMES_TAG, T1_TAG] }, () => {
  test(
    'Uploads a bootable volume from a local file and completes successfully',
    { tag: [ROUTE_BOOTABLE_VOLUMES_TAG, '@nonpriv'] },
    async ({ bootableVolumesPage, apiClient, utils }) => {
      await utils.withAllure({ suite: SUITE, feature: T1, tags: [T1_TAG] });

      const uploadImageFilename = cirrosUploadFilename();
      const ns = await setupTestNamespace(apiClient, 'bv-upload-ok');
      const volumeName = utils.generateRandomDataVolumeName('bv-upload');
      const imagePath = await utils.TestFileFactory.downloadCirrosImage(uploadImageFilename);
      apiClient.trackResource('DataVolume', volumeName, ns);

      await bootableVolumesPage.navigateToNamespaceBootableVolumesViaUI(ns);

      await test.step('Open the "Add volume" form and upload a local image', async () => {
        await bootableVolumesPage.clickCreateAndSelectOption('With form');
        await bootableVolumesPage.fillCreateBootableVolumeFormAndSave(volumeName, imagePath);
      });

      await test.step('Uploading toast appears', async () => {
        await bootableVolumesPage.expectUploadingToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );
      });

      await test.step('Upload completes and the DataVolume succeeds', async () => {
        const succeeded = await apiClient.waitForDataVolumeSucceeded(
          volumeName,
          ns,
          utils.TestTimeouts.FILE_UPLOAD,
        );
        expect(succeeded, 'DataVolume should reach the Succeeded phase').toBe(true);
      });

      await test.step('Success toast with a link to the new volume is shown', async () => {
        await bootableVolumesPage.expectSuccessUploadToastWithLink(
          `View bootable volume ${volumeName}`,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );
      });

      await test.step('Volume row appears in the list', async () => {
        await bootableVolumesPage.navigateToNamespaceBootableVolumesViaUI(ns);
        const rowVisible = await bootableVolumesPage.ensureDataVolumeRowVisibleWithReNav(
          volumeName,
          ns,
          utils.TestTimeouts.DEFAULT,
        );
        expect(rowVisible, 'Uploaded bootable volume row should be visible in the list').toBe(
          true,
        );
      });
    },
  );

  test(
    'Closing the Add volume modal keeps the upload running in the background',
    { tag: [ROUTE_BOOTABLE_VOLUMES_TAG, '@nonpriv'] },
    async ({ bootableVolumesPage, apiClient, utils }) => {
      await utils.withAllure({ suite: SUITE, feature: T1, tags: [T1_TAG] });

      const uploadImageFilename = cirrosUploadFilename();
      const ns = await setupTestNamespace(apiClient, 'bv-upload-bg');
      const volumeName = utils.generateRandomDataVolumeName('bv-upload-bg');
      const imagePath = await utils.TestFileFactory.downloadCirrosImage(uploadImageFilename);
      apiClient.trackResource('DataVolume', volumeName, ns);

      await bootableVolumesPage.navigateToNamespaceBootableVolumesViaUI(ns);

      await test.step('Submit the upload form (modal closes immediately on submit)', async () => {
        await bootableVolumesPage.clickCreateAndSelectOption('With form');
        await bootableVolumesPage.fillCreateBootableVolumeFormAndSave(volumeName, imagePath);
      });

      await test.step('Modal is closed while the upload continues in the background', async () => {
        const modalClosed = await bootableVolumesPage.waitForElementHidden(
          ADD_VOLUME_WIZARD,
          utils.TestTimeouts.ELEMENT_WAIT,
        );
        expect(modalClosed, 'Add volume modal should close on submit').toBe(true);

        await bootableVolumesPage.expectUploadingToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );
      });

      await test.step('Abort the upload to clean up', async () => {
        await bootableVolumesPage.clickAbortUpload(uploadImageFilename);
        await bootableVolumesPage.expectAbortedUploadToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );

        const dvGone = await apiClient.waitForDataVolumeGone(
          volumeName,
          ns,
          utils.TestTimeouts.ELEMENT_WAIT,
        );
        expect(dvGone, 'DataVolume should be deleted after abort').toBe(true);
      });
    },
  );

  test(
    'Aborting an in-progress upload from the toast cancels it',
    { tag: [ROUTE_BOOTABLE_VOLUMES_TAG, '@nonpriv'] },
    async ({ bootableVolumesPage, apiClient, utils }) => {
      await utils.withAllure({ suite: SUITE, feature: T1, tags: [T1_TAG] });

      const uploadImageFilename = cirrosUploadFilename();
      const ns = await setupTestNamespace(apiClient, 'bv-upload-abort');
      const volumeName = utils.generateRandomDataVolumeName('bv-upload-abort');
      const imagePath = await utils.TestFileFactory.downloadCirrosImage(uploadImageFilename);
      apiClient.trackResource('DataVolume', volumeName, ns);

      await bootableVolumesPage.navigateToNamespaceBootableVolumesViaUI(ns);

      await test.step('Start the upload', async () => {
        await bootableVolumesPage.clickCreateAndSelectOption('With form');
        await bootableVolumesPage.fillCreateBootableVolumeFormAndSave(volumeName, imagePath);
        await bootableVolumesPage.expectUploadingToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );
      });

      await test.step('Click "Cancel upload" in the toast', async () => {
        const abortButtonVisible = await bootableVolumesPage.isAbortUploadButtonVisible(
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
          uploadImageFilename,
        );
        expect(abortButtonVisible, 'Abort button should be visible while uploading').toBe(true);
        await bootableVolumesPage.clickAbortUpload(uploadImageFilename);
      });

      await test.step('Aborted toast is shown and the upload stops', async () => {
        await bootableVolumesPage.expectAbortedUploadToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );

        const stillAbortable = await bootableVolumesPage.isAbortUploadButtonVisible(
          utils.TestTimeouts.UI_DELAY_MEDIUM,
          uploadImageFilename,
        );
        expect(stillAbortable, 'Abort button should no longer be visible once aborted').toBe(
          false,
        );

        const dvGone = await apiClient.waitForDataVolumeGone(
          volumeName,
          ns,
          utils.TestTimeouts.ELEMENT_WAIT,
        );
        expect(dvGone, 'DataVolume should be deleted after abort').toBe(true);
      });
    },
  );

  test(
    'Closing the VM creation wizard does not cancel an unrelated bootable volume upload',
    { tag: [ROUTE_BOOTABLE_VOLUMES_TAG, '@nonpriv'] },
    async ({ bootableVolumesPage, vmListPage, vmWizardNavigationPage, apiClient, utils }) => {
      await utils.withAllure({ suite: SUITE, feature: T1, tags: [T1_TAG] });

      const uploadImageFilename = cirrosUploadFilename();
      const ns = await setupTestNamespace(apiClient, 'bv-upload-wizard-isolation');
      const volumeName = utils.generateRandomDataVolumeName('bv-wizard-iso');
      const imagePath = await utils.TestFileFactory.downloadCirrosImage(uploadImageFilename);
      apiClient.trackResource('DataVolume', volumeName, ns);

      await bootableVolumesPage.navigateToNamespaceBootableVolumesViaUI(ns);

      await test.step('Start a bootable volume upload from the Bootable Volumes page', async () => {
        await bootableVolumesPage.clickCreateAndSelectOption('With form');
        await bootableVolumesPage.fillCreateBootableVolumeFormAndSave(volumeName, imagePath);
        await bootableVolumesPage.expectUploadingToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );
      });

      await test.step('Open and cancel the VM creation wizard', async () => {
        // item-create on Bootable volumes is "Add volume"; open Create VM from the VM list.
        await vmListPage.switchToVirtualizationPerspective();
        await vmListPage.navigateToVirtualMachinesViaUI();
        await expect(vmListPage.page).toHaveURL(/VirtualMachine/, {
          timeout: utils.TestTimeouts.NAVIGATION,
        });
        await vmWizardNavigationPage.openWizardFromCreateDropdown();

        const wizardVisible = await vmWizardNavigationPage.verifyWizardVisible();
        expect(wizardVisible, 'Wizard should open').toBe(true);

        await vmWizardNavigationPage.cancelWizard();
      });

      await test.step('Bootable volume upload is still active after closing the wizard', async () => {
        const state = await bootableVolumesPage.expectUploadingOrTerminalToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );
        expect(
          state === 'uploading' || state === 'success',
          `Expected uploading or success toast after closing wizard, got ${state}`,
        ).toBe(true);
      });

      await test.step('Abort the upload to clean up when still in progress', async () => {
        const abortVisible = await bootableVolumesPage.isAbortUploadButtonVisible(
          utils.TestTimeouts.UI_DELAY_MEDIUM,
          uploadImageFilename,
        );
        if (!abortVisible) {
          return;
        }
        await bootableVolumesPage.clickAbortUpload(uploadImageFilename);
        await bootableVolumesPage.expectAbortedUploadToastVisible(
          uploadImageFilename,
          utils.TestTimeouts.UI_ELEMENT_VISIBILITY,
        );
      });
    },
  );
});
