/**
 * Bootable volumes list row actions, modals, and detail assertions.
 */

import BaseComponent from '@/components/shared/base-component';
import { TestTimeouts } from '@/utils/test-config';
import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

/** Options for the Add volume (create Bootable Volume) form. */
export interface CreateBootableVolumeFormOptions {
  /** Preference name to select (e.g. 'alpine'). Default 'alpine'. */
  preference?: string;
  /** Instance type to select (e.g. 'nano'). Default 'nano'. */
  instanceType?: string;
}

type RegistrySelectHost = {
  page: Page;
  testId: (id: string) => Locator;
  robustClick: (locator: Locator) => Promise<unknown>;
};

async function selectRegistrySourceTypeInAddVolumeModal(
  host: RegistrySelectHost,
  dialog: Locator,
): Promise<void> {
  const sourceTypeSelect = dialog.getByTestId('source-type-select');
  await sourceTypeSelect.waitFor({
    state: 'visible',
    timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
  });

  const containerImageInput = dialog.getByTestId('volume-registry-container-source-input');

  await expect
    .poll(
      async () => {
        await host.robustClick(sourceTypeSelect);
        const useRegistry = host.testId('use-registry');
        await useRegistry.waitFor({
          state: 'visible',
          timeout: TestTimeouts.UI_ACTION_COMPLETE,
        });
        if (await useRegistry.isDisabled().catch(() => false)) {
          throw new Error(
            'Registry source option is disabled (likely missing DataSource create permission)',
          );
        }
        await host.robustClick(useRegistry);
        return containerImageInput.isVisible();
      },
      {
        timeout: TestTimeouts.UI_ACTION_COMPLETE,
        intervals: [TestTimeouts.UI_DELAY_SHORT],
        message: 'Failed to select Registry source type in Add volume modal',
      },
    )
    .toBe(true);
}

export class BootableVolumesRowActionsComponent extends BaseComponent {
  private readonly _dialogModal = this.testId('dialog-modal');

  private readonly _uploadToRegistryActionSelector =
    '[data-test="bootablevolume-action-upload-to-registry"], ' +
    '[data-test="datasource-action-upload-to-registry"]';

  constructor(page: Page) {
    super(page);
  }

  /** Clicks a menu item by its exact visible text label. */
  private async clickMenuItemByText(label: string): Promise<void> {
    const item = this.locator('[role="menuitem"]')
      .filter({
        has: this.locator('.pf-v6-c-menu__item-text', { hasText: label }),
      })
      .first();
    await item.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(item);
  }

  /**
   * Opens the kebab menu for a volume row and waits for the dropdown to be visible.
   * The kebab toggle is the only <button> in each row (the name is an <a> link).
   * Most menu items are plain PF6 .pf-v6-c-menu__item buttons with no data-test
   * attribute, except "Upload to registry" which carries
   * `data-test="bootablevolume-action-upload-to-registry"` (see
   * _uploadToRegistryActionTestId) via ActionDropdownItem/useBootableVolumesActions.
   */
  private async openRowKebabMenu(volumeName: string): Promise<void> {
    const byTestId = this.locator('tbody tr').filter({
      has: this.testId(volumeName),
    });
    const byLink = this.locator('tbody tr').filter({
      has: this.locator(`a:has-text("${volumeName}")`),
    });
    const byText = this.locator('tbody tr').filter({ hasText: volumeName });
    const row = byTestId.or(byLink).or(byText).first();
    await row.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const kebabButton = row
      .locator('button.pf-v6-c-menu-toggle.pf-m-plain, button.pf-v6-c-menu-toggle')
      .first();
    await kebabButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(kebabButton);
    await this.locator('[role="menuitem"]')
      .first()
      .waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
  }

  /**
   * In the Edit annotations modal ([data-test="dialog-modal"]): clicks "Add more", fills
   * annotation key and value placeholders, and saves with [data-test="save-button"].
   * Call after clickRowActionEditAnnotations(volumeName) when the modal is open.
   */
  async addAnnotationInEditAnnotationsModalAndSave(
    annotationKey: string,
    annotationValue: string,
  ): Promise<void> {
    const dialog = this._dialogModal;
    await dialog.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const addMoreButton = dialog.locator('button:has-text("Add more")');
    await addMoreButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.robustClick(addMoreButton);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);

    const keyInput = dialog.locator('[placeholder="annotation key"]').last();
    const valueInput = dialog.locator('[placeholder="annotation value"]').last();
    await keyInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await keyInput.fill(annotationKey);
    await valueInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await valueInput.fill(annotationValue);

    const saveButton = dialog.locator('[data-test="save-button"]');
    await saveButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.robustClick(saveButton);
  }

  /**
   * In the Edit labels modal: fills the tags input with the given label (e.g. "key=value")
   * and saves with [data-test="save-button"].
   * Call after clickRowActionEditLabels(volumeName) when the modal is open.
   */
  async addLabelInEditLabelsModalAndSave(labelTag: string): Promise<void> {
    const tagsInput = this.testId('tags-input');
    await tagsInput.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await tagsInput.fill(labelTag);
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
    const saveButton = this.testId('save-button');
    await saveButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.robustClick(saveButton);
  }

  /**
   * Clicks Cancel in the Manage source modal.
   */
  async cancelManageSourceModal(): Promise<void> {
    await this.cancelOpenDialogModal();
  }

  /**
   * Clicks Cancel in the Upload to registry modal.
   */
  async cancelUploadToRegistryModal(): Promise<void> {
    await this.cancelOpenDialogModal();
  }

  private async cancelOpenDialogModal(): Promise<void> {
    const cancelButton = this._dialogModal.locator('button', { hasText: 'Cancel' });
    await cancelButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(cancelButton);
    await this._dialogModal
      .waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .catch(() => undefined);
  }

  /**
   * In the Delete confirmation modal: checks the "delete PVC" checkbox (#delete-pvc-checkbox).
   * Call after clickRowActionDelete(volumeName) when the modal is open.
   */
  async checkDeletePvcCheckbox(): Promise<void> {
    const dialog = this._dialogModal;
    await dialog.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const checkbox = dialog.locator('#delete-pvc-checkbox');
    await checkbox.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const isChecked = await checkbox.isChecked();
    if (!isChecked) {
      await checkbox.click({ force: true });
    }
  }

  async clickRowActionDelete(volumeName: string): Promise<void> {
    await this.openRowKebabMenu(volumeName);
    await this.clickMenuItemByText('Delete');
  }

  async clickRowActionEditAnnotations(volumeName: string): Promise<void> {
    await this.openRowKebabMenu(volumeName);
    await this.clickMenuItemByText('Edit annotations');
  }

  async clickRowActionEditLabels(volumeName: string): Promise<void> {
    await this.openRowKebabMenu(volumeName);
    await this.clickMenuItemByText('Edit labels');
  }

  /** Opens the kebab menu for the given volume row and clicks the "Manage source" action. */
  async clickRowActionManageSource(volumeName: string): Promise<void> {
    await this.openRowKebabMenu(volumeName);
    await this.clickMenuItemByText('Manage source');
  }

  async clickRowActionUploadToRegistry(volumeName: string): Promise<void> {
    await this.openRowKebabMenu(volumeName);
    await this.clickMenuItemByText('Upload to registry');
  }

  /**
   * Clicks the "Upload to registry" action in an already-open kebab menu
   * (e.g. after isUploadToRegistryActionDisabled()). Does not re-open the kebab.
   */
  async clickOpenUploadToRegistryAction(): Promise<void> {
    const actionControl = this.locator(this._uploadToRegistryActionSelector)
      .first()
      .getByRole('menuitem');
    await this.robustClick(actionControl);
  }

  /**
   * Returns the "no permission" tooltip text shown when hovering the disabled
   * "Upload to registry" action. Call after isUploadToRegistryActionDisabled()
   * returns true, while the kebab menu is still open.
   */
  async getUploadToRegistryActionTooltipText(): Promise<string> {
    const action = this.locator(this._uploadToRegistryActionSelector).first();
    await action.hover();
    const tooltip = this.locator('.pf-v6-c-tooltip__content');
    await tooltip.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return (await tooltip.textContent())?.trim() ?? '';
  }

  /**
   * Opens the kebab menu for the given volume row and returns whether the
   * "Upload to registry" action is disabled (aria-disabled="true", driven by
   * `disabled: !canExport` in useBootableVolumesActions.tsx / useDataSourceActions.tsx).
   * Leaves the kebab open so callers can inspect the tooltip or click the action next.
   */
  async isUploadToRegistryActionDisabled(volumeName: string): Promise<boolean> {
    await this.openRowKebabMenu(volumeName);
    const action = this.locator(this._uploadToRegistryActionSelector).first();
    const actionControl = action.getByRole('menuitem');
    await actionControl.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    return (await actionControl.getAttribute('aria-disabled')) === 'true';
  }

  /**
   * In the Delete confirmation modal: clicks [data-test="save-button"] to confirm deletion.
   * Call after checkDeletePvcCheckbox() when the modal is open.
   */
  async clickSaveInDeleteModal(): Promise<void> {
    const dialog = this._dialogModal;
    const saveButton = dialog.locator('[data-test="save-button"]');
    await saveButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.robustClick(saveButton);
    await dialog.waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
  }

  /**
   * In the Upload to registry modal: clicks [data-test="save-button"].
   * Call after fillUploadToRegistryForm() when the modal is open.
   */
  async clickSaveInUploadToRegistryModal(): Promise<void> {
    const dialog = this._dialogModal;
    const saveButton = dialog.locator('[data-test="save-button"]');
    await saveButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.robustClick(saveButton);
  }

  /**
   * Clicks the bootable volume name link in the list row to navigate to its detail page.
   */
  async clickVolumeNameToGoToDetail(volumeName: string): Promise<void> {
    const row = this.locator('tbody tr').filter({
      has: this.testId(volumeName),
    });
    const nameLink = row.locator('a').filter({ hasText: volumeName }).first();
    await nameLink.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(nameLink);
  }

  /**
   * Fills the Cron expression field in the Manage source modal.
   */
  async fillManageSourceCronExpression(cron: string): Promise<void> {
    const cronInput = this._dialogModal.locator('#dataimportcron-manage-source-cron');
    await cronInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await cronInput.clear();
    await cronInput.fill(cron);
  }

  /**
   * Fills the Registry URL field in the Manage source modal.
   * Call after isManageSourceModalVisible() returns true.
   */
  async fillManageSourceRegistryUrl(url: string): Promise<void> {
    const urlInput = this._dialogModal.locator('#dataimportcron-manage-source-url');
    await urlInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await urlInput.clear();
    await urlInput.fill(url);
  }

  /**
   * In the Upload to registry modal ([data-test="dialog-modal"]): fills Registry Name,
   * Destination, Username, and Password. Does not click Save/Upload.
   * Call after clickRowActionUploadToRegistry(volumeName) when the modal is open.
   */
  async fillUploadToRegistryForm(
    registryName: string,
    destination: string,
    username: string,
    password: string,
  ): Promise<void> {
    const dialog = this._dialogModal;
    await dialog.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    await dialog.locator('#registryName').fill(registryName);
    await dialog.locator('#destination').fill(destination);
    await dialog.locator('#username').fill(username);
    await dialog.locator('#password').fill(password);
  }

  /**
   * Returns the current value of the Registry URL field in the Manage source modal.
   */
  async getManageSourceRegistryUrl(): Promise<string> {
    const urlInput = this._dialogModal.locator('#dataimportcron-manage-source-url');
    await urlInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return (await urlInput.inputValue()) ?? '';
  }

  /**
   * Returns the text label of the submit button in the Upload to registry modal (CNV-82501).
   */
  async getUploadToRegistryModalButtonText(): Promise<string> {
    const dialog = this._dialogModal;
    const saveButton = dialog.locator('[data-test="save-button"]');
    await saveButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    return (await saveButton.textContent())?.trim() ?? '';
  }

  /**
   * Returns true when the Manage source modal is open (dialog with [data-test="dialog-modal"]
   * containing a heading that includes "source" or "Source").
   */
  async isManageSourceModalVisible(timeout = TestTimeouts.UI_ELEMENT_VISIBILITY): Promise<boolean> {
    return this._dialogModal
      .waitFor({ state: 'visible', timeout })
      .then(() => true)
      .catch(() => false);
  }

  /**
   * Returns whether the submit button is disabled in the Upload to registry modal (CNV-82501).
   */
  async isUploadToRegistryModalButtonDisabled(): Promise<boolean> {
    const dialog = this._dialogModal;
    const saveButton = dialog.locator('[data-test="save-button"]');
    await saveButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    return await saveButton.isDisabled();
  }

  /**
   * Clicks Save in the Manage source modal (type="submit" button).
   * Waits for the modal to close.
   */
  async saveManageSourceModal(): Promise<void> {
    const saveButton = this._dialogModal.locator('button[type="submit"]');
    await saveButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(saveButton);
    await this._dialogModal
      .waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .catch(() => undefined);
  }

  /**
   * Sets the "Allow automatic update" checkbox in the Manage source modal.
   * Pass true to enable, false to disable.
   */
  async setManageSourceAllowAutoUpdate(enable: boolean): Promise<void> {
    const checkbox = this._dialogModal.locator('#dataimportcron-manage-allow-checkbox');
    await checkbox.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const isChecked = await checkbox.isChecked();
    if (isChecked !== enable) {
      await checkbox.click();
    }
  }

  /**
   * On the bootable volume detail page: verifies that the annotations count text is visible
   * (e.g. "1 Annotations").
   */
  async verifyAnnotationsCountTextOnDetailPage(expectedText: string): Promise<boolean> {
    await this.page.waitForLoadState('load', {
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_EXTRA);

    return await this.page
      .getByText(expectedText)
      .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .catch(() => false);
  }

  /**
   * On the bootable volume detail page: verifies the labels section shows the expected label text.
   * Finds the labels control via [data-test^="pw-bv-"][data-test$="-labels"] (clicks it if
   * it is a button to expand), then checks that the expected label text is visible on the page.
   */
  async verifyLabelVisibleOnDetailPage(expectedLabelText: string): Promise<boolean> {
    const labelsControl = this.locator('[data-test^="pw-bv-"][data-test$="-labels"]').first();
    await labelsControl.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    const isButton = (await labelsControl.evaluate((el) => el.tagName === 'BUTTON')) ?? false;
    if (isButton) {
      await this.robustClick(labelsControl);
      await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
    }
    return await this.locator(`text=${expectedLabelText}`)
      .isVisible()
      .catch(() => false);
  }

  /**
   * Verifies that the Upload to registry modal has rendered its form fields
   * (Name, Destination, Username, Password). Call after
   * clickRowActionUploadToRegistry(volumeName).
   */
  async verifyUploadToRegistryFormFieldsVisible(): Promise<boolean> {
    const dialog = this._dialogModal;
    await dialog.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const requiredFields = [
      dialog.locator('#registryName'),
      dialog.locator('#destination'),
      dialog.locator('#username'),
      dialog.locator('#password'),
    ];

    for (const field of requiredFields) {
      const visible = await field
        .waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
        .then(() => true)
        .catch(() => false);
      if (!visible) return false;
    }

    return true;
  }
}

/**
 * Add-volume (create bootable volume) wizard interactions —
 * Project & volume → Image source → Operating system → Review.
 */
export class BootableVolumesCreateFormsComponent extends BaseComponent {
  /** Add bootable volume wizard modal */
  protected readonly _wizard = this.testId('add-bootable-volume-wizard');

  /** Volume name input on Project & volume step */
  protected readonly _volumeNameInput = this._wizard.getByTestId('volume-name');

  /** Next button in wizard footer */
  protected readonly _nextButton = this._wizard.getByTestId('wizard-next-button');

  /** Save button on Review step */
  protected readonly _saveButton = this._wizard.getByTestId('save-button');

  protected readonly _selectInlineFilterInput = this.locator('#select-inline-filter input');

  constructor(page: Page) {
    super(page);
  }

  protected async waitForWizard(): Promise<void> {
    await this._wizard.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  protected async clickWizardNext(): Promise<void> {
    await this._nextButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await expect(
      this._nextButton,
      'Wizard Next button should be enabled before advancing',
    ).toBeEnabled({ timeout: TestTimeouts.UI_ACTION_COMPLETE });
    await this.robustClick(this._nextButton);
  }

  protected async clickWizardSave(): Promise<void> {
    await this._saveButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await expect(
      this._saveButton,
      'Wizard Save button should be enabled on Review',
    ).toBeEnabled({
      timeout: TestTimeouts.FILE_UPLOAD,
    });
    await this.robustClick(this._saveButton);
    await this._wizard
      .waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ACTION_COMPLETE })
      .catch(() => undefined);
  }

  protected async fillProjectAndVolumeStep(volumeName: string): Promise<void> {
    await this._volumeNameInput.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this._volumeNameInput.fill(volumeName);
  }

  protected async selectSourceType(
    sourceTestId:
      | 'use-upload-volume'
      | 'use-existing-volume'
      | 'use-snapshot'
      | 'use-registry'
      | 'use-http',
  ): Promise<void> {
    const sourceTypeSelect = this._wizard.getByTestId('source-type-select');
    await sourceTypeSelect.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });

    if (sourceTestId === 'use-registry') {
      await selectRegistrySourceTypeInAddVolumeModal(
        this as unknown as RegistrySelectHost,
        this._wizard,
      );
      return;
    }

    await this.robustClick(sourceTypeSelect);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);

    const option = this.testId(sourceTestId);
    await option.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    if (await option.isDisabled().catch(() => false)) {
      throw new Error(`Source option ${sourceTestId} is disabled`);
    }
    await this.robustClick(option);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
  }

  private async readArchitectureToggleText(
    archToggle: Locator,
  ): Promise<string> {
    return ((await archToggle.textContent()) ?? '').trim();
  }

  private parseSelectedArchitectures(toggleText: string): string[] {
    return toggleText
      .split(',')
      .map((part) => part.trim())
      .filter((part) => /^(amd64|arm64|s390x)$/i.test(part));
  }

  private async deselectArchitectures(
    archToggle: Locator,
    selectedArches: string[],
  ): Promise<void> {
    if (selectedArches.length === 0) {
      return;
    }

    await this.robustClick(archToggle);

    for (let i = 0; i < selectedArches.length; i++) {
      const arch = selectedArches[i];
      // Select options portal outside the wizard modal.
      const option = this.page
        .locator('[role="option"], button.pf-v6-c-select__menu-item, .pf-v6-c-menu__item')
        .filter({ hasText: new RegExp(`^${arch}$`, 'i') })
        .first();
      await option.waitFor({
        state: 'visible',
        timeout: TestTimeouts.UI_ACTION_COMPLETE,
      });
      await this.robustClick(option);
      // ArchitectureSelect closes on each select; reopen if more remain.
      if (i < selectedArches.length - 1) {
        await this.robustClick(archToggle);
      }
    }
  }

  /**
   * Clears Architecture selections so create keeps the entered volume name
   * (selected arches append `-{arch}` via setDataSourceMetadata).
   *
   * Waits for HCO workload-architecture defaults to settle before clearing —
   * otherwise defaults can re-apply after an early return on "Select architecture".
   */
  protected async clearArchitectureSelections(): Promise<void> {
    const archToggle = this._wizard
      .locator('button.pf-v6-c-menu-toggle')
      .filter({ hasText: /amd64|arm64|s390x|Select architecture/i })
      .first();

    const toggleVisible = await archToggle
      .isVisible({ timeout: TestTimeouts.UI_ACTION_COMPLETE })
      .catch(() => false);
    if (!toggleVisible) {
      return;
    }

    // Wait until defaults have either applied (arch labels) or settled empty.
    await expect
      .poll(
        async () => {
          const text = await this.readArchitectureToggleText(archToggle);
          if (this.parseSelectedArchitectures(text).length > 0) {
            return 'selected';
          }
          if (/^select architecture$/i.test(text)) {
            return 'empty';
          }
          return 'pending';
        },
        {
          timeout: TestTimeouts.UI_ACTION_COMPLETE,
          intervals: [TestTimeouts.UI_DELAY_SHORT],
          message: 'Architecture toggle did not settle after HCO defaults',
        },
      )
      .not.toBe('pending');

    let selectedArches = this.parseSelectedArchitectures(
      await this.readArchitectureToggleText(archToggle),
    );
    await this.deselectArchitectures(archToggle, selectedArches);

    // Defaults can race in after the first clear — clear once more if they reappear.
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
    selectedArches = this.parseSelectedArchitectures(
      await this.readArchitectureToggleText(archToggle),
    );
    await this.deselectArchitectures(archToggle, selectedArches);
  }

  protected async selectPreferenceAndOptionalInstanceType(
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    const { preference = 'alpine', instanceType = 'nano' } = options;

    const preferenceToggle = this._wizard.getByTestId('preference-select');
    await preferenceToggle.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });

    const locked = await preferenceToggle.isDisabled().catch(() => false);
    if (!locked) {
      await this.robustClick(preferenceToggle);
      const searchPreferenceInput = this._selectInlineFilterInput;
      await searchPreferenceInput.waitFor({
        state: 'visible',
        timeout: TestTimeouts.UI_ACTION_COMPLETE,
      });
      await searchPreferenceInput.fill(preference);

      const preferenceOption = this.locator(
        `#select-inline-filter-VirtualMachineClusterPreference-${preference}`,
      );
      await this.robustClick(preferenceOption);
    }

    // Defaults from HCO would suffix the volume name with -amd64 / -arm64, etc.
    await this.clearArchitectureSelections();

    // Instance type is optional under Advanced
    const advancedToggle = this._wizard.getByRole('button', { name: /Advanced \(optional\)/i });
    if (await advancedToggle.isVisible().catch(() => false)) {
      const expanded = (await advancedToggle.getAttribute('aria-expanded')) === 'true';
      if (!expanded) {
        await this.robustClick(advancedToggle);
      }
    }

    const selectInstanceButton = this._wizard.locator(
      'button:has-text("Select InstanceType")',
    );
    const instanceVisible = await selectInstanceButton
      .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
      .catch(() => false);
    if (!instanceVisible) {
      return;
    }

    await this.robustClick(selectInstanceButton);

    // InstanceType drilldown menus append to #tab-modal or document.body — outside the
    // wizard modal — so query the page, not _wizard.
    const redHatProvided = this.page.locator('button:has-text("Red Hat provided")').first();
    await this.robustClick(redHatProvided);

    const uSeries = this.page.locator('button:has-text("U series")').first();
    await this.robustClick(uSeries);

    const instanceTypeOption = this.page.locator(`#u1 button:has-text("${instanceType}:")`).first();
    await this.robustClick(instanceTypeOption);
  }

  protected async completeOperatingSystemAndSave(
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    await this.selectPreferenceAndOptionalInstanceType(options);
    await this.clickWizardNext(); // → Review
    await this.clickWizardSave();
  }

  protected async selectPvcProjectAndName(
    projectNamespace: string,
    existingVolumeName: string,
  ): Promise<void> {
    const volumeProjectToggle = this._wizard.locator('#pvc-project-select button');
    await volumeProjectToggle.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await this.robustClick(volumeProjectToggle);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);

    const projectFilterInput = this._selectInlineFilterInput;
    if (await projectFilterInput.isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM }).catch(() => false)) {
      await projectFilterInput.fill(projectNamespace);
      await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
    }

    const projectOption = this.testId(`select-option-${projectNamespace}`);
    await projectOption.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ACTION_COMPLETE });
    await this.robustClick(projectOption);

    const volumeNameToggle = this._wizard.locator('#pvc-name-select button');
    await volumeNameToggle.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await this.robustClick(volumeNameToggle);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);

    const volumeNameFilterInput = this._selectInlineFilterInput;
    if (
      await volumeNameFilterInput
        .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
        .catch(() => false)
    ) {
      await volumeNameFilterInput.fill(existingVolumeName);
      await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
    }

    const existingVolumeOption = this.locator('[role="listbox"]').getByTestId(existingVolumeName);
    await existingVolumeOption.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await this.robustClick(existingVolumeOption);
  }

  protected async selectSnapshotProjectAndName(
    projectNamespace: string,
    snapshotName?: string,
  ): Promise<void> {
    const snapshotProjectToggle = this._wizard.locator(
      'button.pf-v6-c-menu-toggle:has-text("Select VolumeSnapshot project")',
    );
    await snapshotProjectToggle.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await this.robustClick(snapshotProjectToggle);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);

    const snapshotProjectFilterInput = this._selectInlineFilterInput;
    if (
      await snapshotProjectFilterInput
        .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
        .catch(() => false)
    ) {
      await snapshotProjectFilterInput.fill(projectNamespace);
      await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
    }

    const snapshotProjectOption = this.locator(`#select-inline-filter-${projectNamespace}`);
    await snapshotProjectOption.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await this.robustClick(snapshotProjectOption);

    const snapshotNameToggle = this._wizard.locator(
      'button.pf-v6-c-menu-toggle:has-text("Select VolumeSnapshot name")',
    );
    await snapshotNameToggle.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await this.robustClick(snapshotNameToggle);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);

    if (snapshotName) {
      const snapshotNameFilterInput = this._selectInlineFilterInput;
      if (
        await snapshotNameFilterInput
          .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
          .catch(() => false)
      ) {
        await snapshotNameFilterInput.fill(snapshotName);
        await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
      }

      const snapshotOption = this.locator(
        `[id^="select-inline-filter-${snapshotName}"], button:has-text("${snapshotName}")`,
      ).first();
      await snapshotOption.waitFor({
        state: 'visible',
        timeout: TestTimeouts.UI_ACTION_COMPLETE,
      });
      await this.robustClick(snapshotOption);
    } else {
      // Prefer VolumeSnapshot option ids; never match SelectList (#select-inline-filter-listbox).
      const byId = this.locator('[id^="select-inline-filter-vmsnapshot-"]').first();
      const byRole = this.page.locator('[role="listbox"] [role="option"]').first();
      const option = (await byId.count()) > 0 ? byId : byRole;
      await option.waitFor({
        state: 'visible',
        timeout: TestTimeouts.UI_ACTION_COMPLETE,
      });
      await this.robustClick(option);
    }

    const sizeCannotBeZero = this._wizard.getByText('Size cannot be zero');
    await sizeCannotBeZero
      .waitFor({
        state: 'hidden',
        timeout: TestTimeouts.DATA_VOLUME_STATUS,
      })
      .catch(() => undefined);
  }

  /**
   * Upload source: Project → Source (upload) → OS → Review → Save.
   * Call after clickCreateAndSelectOption('With form').
   */
  async fillCreateBootableVolumeFormAndSave(
    volumeName: string,
    imageFilePath: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    await this.waitForWizard();
    await this.fillProjectAndVolumeStep(volumeName);
    await this.clickWizardNext();

    // Default source is Upload
    const createFormFileInput = this._wizard.locator('input[type="file"]');
    await createFormFileInput.waitFor({
      state: 'attached',
      timeout: TestTimeouts.FILE_UPLOAD,
    });
    await createFormFileInput.setInputFiles(imageFilePath);
    await this.clickWizardNext();

    await this.completeOperatingSystemAndSave(options);
  }

  /**
   * Existing PVC source wizard flow.
   */
  async fillCreateBootableVolumeFormFromExistingAndSave(
    volumeName: string,
    existingVolumeName: string,
    projectNamespace: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    await this.waitForWizard();
    await this.fillProjectAndVolumeStep(volumeName);
    await this.clickWizardNext();

    await this.selectSourceType('use-existing-volume');
    await this.selectPvcProjectAndName(projectNamespace, existingVolumeName);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
    await this.clickWizardNext();

    await this.completeOperatingSystemAndSave(options);
  }

  /**
   * First snapshot in namespace wizard flow.
   */
  async fillCreateBootableVolumeFormFromFirstSnapshotInNamespaceAndSave(
    volumeName: string,
    projectNamespace: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    await this.waitForWizard();
    await this.fillProjectAndVolumeStep(volumeName);
    await this.clickWizardNext();

    await this.selectSourceType('use-snapshot');
    await this.selectSnapshotProjectAndName(projectNamespace);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
    await this.clickWizardNext();

    await this.completeOperatingSystemAndSave(options);
  }

  /**
   * HTTP/URL source wizard flow.
   */
  async fillCreateBootableVolumeFormFromHttpAndSave(
    volumeName: string,
    imageUrl: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    await this.waitForWizard();
    await this.fillProjectAndVolumeStep(volumeName);
    await this.clickWizardNext();

    await this.selectSourceType('use-http');
    const imageUrlInput = this._wizard
      .getByTestId('image-url')
      .or(this._wizard.locator('#image-url'));
    await imageUrlInput.first().waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await imageUrlInput.first().fill(imageUrl);
    await this.clickWizardNext();

    await this.completeOperatingSystemAndSave(options);
  }

  /**
   * Registry source wizard flow.
   */
  async fillCreateBootableVolumeFormFromRegistryAndSave(
    volumeName: string,
    registryUrl: string,
    cronExpression: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    await this.waitForWizard();
    await this.fillProjectAndVolumeStep(volumeName);
    await this.clickWizardNext();

    await this.selectSourceType('use-registry');

    const containerImageInput = this._wizard.getByTestId(
      'volume-registry-container-source-input',
    );
    await containerImageInput.fill(registryUrl);

    const cronExpInput = this._wizard
      .locator('[data-test="volume-registry-retain-cron-expression"]')
      .or(this._wizard.locator('#volume-registry-retain-cron-expression'));
    await cronExpInput.scrollIntoViewIfNeeded();
    await cronExpInput.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
    await cronExpInput.clear();
    await cronExpInput.fill(cronExpression);

    await this.clickWizardNext();
    await this.completeOperatingSystemAndSave(options);
  }

  /**
   * Named snapshot source wizard flow.
   */
  async fillCreateBootableVolumeFormFromSnapshotAndSave(
    volumeName: string,
    snapshotName: string,
    projectNamespace: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    await this.waitForWizard();
    await this.fillProjectAndVolumeStep(volumeName);
    await this.clickWizardNext();

    await this.selectSourceType('use-snapshot');
    await this.selectSnapshotProjectAndName(projectNamespace, snapshotName);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
    await this.clickWizardNext();

    await this.completeOperatingSystemAndSave(options);
  }
}

/**
 * Create page helpers — extends wizard create forms with open/select utilities.
 */
export class BootableVolumesCreateComponent extends BootableVolumesCreateFormsComponent {
  override async clickCreateAndSelectOption(option: 'With form' | 'With YAML') {
    const optionSelectors = {
      'With form': 'button[role="menuitem"]:has-text("With form")',
      'With YAML': 'button[role="menuitem"]:has-text("With YAML")',
    };
    await super.clickCreateAndSelectOption(this.testId('item-create'), optionSelectors[option]);
  }

  async selectSourceTypeInAddVolumeModal(
    sourceType: 'URL' | 'Registry' | 'Volume' | 'Volume snapshot' | 'Upload',
  ): Promise<void> {
    await this.waitForWizard();

    const sourceTestIdByLabel: Record<string, Parameters<BootableVolumesCreateFormsComponent['selectSourceType']>[0]> = {
      Upload: 'use-upload-volume',
      URL: 'use-http',
      Registry: 'use-registry',
      Volume: 'use-existing-volume',
      'Volume snapshot': 'use-snapshot',
    };

    await this.selectSourceType(sourceTestIdByLabel[sourceType]);
  }
}
