import BaseComponent from '@/components/shared/base-component';
import {
  isVsockSwitchEnabled,
  isVsockSwitchVisible,
  setVsockSwitchEnabled,
} from '@/utils/vsock-switch';
import { TestTimeouts } from '@/utils/test-config';
import { expect, type Locator, type Page } from '@playwright/test';

type VirtIORecommendationKind = 'disk' | 'network';

export default class VmWizardComputeCustomizationComponent extends BaseComponent {
  private static readonly strategyLabels: Record<string, string> = {
    Always: 'Always',
    Halted: 'Halted',
    Manual: 'Manual',
    RerunOnFailure: 'Rerun on failure',
  };

  private readonly _inputTypeText = this.locator('input[type="text"]');
  private readonly _pfV6CMenuToggle = this.locator('.pf-v6-c-menu-toggle');
  // Not filtered by label text: this button reads "Clone VirtualMachine" for the Clone flow
  // and "Create VirtualMachine" otherwise (see getCreateButtonText/ReviewAndCreateStepFooter),
  // but it's the same single button in both cases.
  private readonly _wizardFooterCreateButton = this.page.getByTestId('wizard-create-button');
  private readonly _pfV6CWizardInputPlaceholderFindSettings = this.locator(
    '.pf-v6-c-wizard input[placeholder="Find settings"]',
  );
  private readonly _pfV6CWizardInputTypeText = this.locator('.pf-v6-c-wizard input[type="text"]');
  private readonly _roleTabpanel = this.locator('[role="tabpanel"]');
  private readonly _hostnameModal = this.testId('dialog-modal').filter({
    has: this.page.getByRole('heading', { name: 'Edit hostname' }),
  });
  private readonly _hostnameModalInput = this._hostnameModal.getByRole('textbox', {
    name: 'Hostname',
  });
  private readonly _hostnameModalSaveButton = this._hostnameModal.getByTestId('save-button');
  private readonly _descriptionModal = this.testId('dialog-modal').filter({
    has: this.page.getByRole('heading', { name: 'Description', exact: true }),
  });
  private readonly _descriptionModalTextarea = this._descriptionModal.getByRole('textbox', {
    name: 'description text area',
  });
  private readonly _bootOrderModal = this.testId('dialog-modal').filter({
    has: this.page.getByRole('heading', { name: 'VirtualMachine boot order' }),
  });
  private readonly _bootOrderModalListItems = this._bootOrderModal.locator(
    '[aria-label="draggable data list example"] .pf-v6-c-data-list__item',
  );
  private readonly _startAfterCreateCheckbox = this.locator('#start-after-create-checkbox');
  private readonly _startThisVirtualMachineAfterCreation = this.locator(
    'text=Start this VirtualMachine after creation',
  );

  constructor(page: Page) {
    super(page);
  }

  private metadataDialog(): Locator {
    return this.page.getByRole('dialog', { name: /Edit (labels|annotations)/i });
  }

  private async dismissSeriesTooltip(): Promise<void> {
    await this.page.keyboard.press('Escape');
    const nextButton = this.page.getByTestId('wizard-next-button');
    if (await nextButton.isVisible().catch(() => false)) {
      await nextButton.hover().catch(() => undefined);
    }
    await this.page
      .locator('.pf-v6-c-tooltip, [role="tooltip"]')
      .first()
      .waitFor({ state: 'hidden', timeout: TestTimeouts.SHORT_WAIT })
      .catch(() => undefined);
  }

  private async dismissOverlayIfPresent(): Promise<void> {
    const backdrop = this.page.locator('.pf-v6-c-backdrop');
    if (await backdrop.isVisible({ timeout: 1000 }).catch(() => false)) {
      const closeBtn = this.page.locator('.pf-v6-c-backdrop [aria-label="Close"]');
      if (await closeBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
        await closeBtn.click();
        await this.page.waitForTimeout(500);
      } else {
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(500);
      }
    }
  }

  private networkInterfaceModal() {
    return this.page
      .locator('[role="dialog"]')
      .filter({ hasText: /network interface/i })
      .first();
  }

  private async toggleSwitch(switchId: string): Promise<void> {
    await this.dismissOverlayIfPresent();
    const label = this.page.locator(`label:has(#${switchId})`);
    await label.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await label.click();
    await this.page.waitForTimeout(300);
  }

  async cancelNetworkInterfaceModal(): Promise<void> {
    const modal = this.networkInterfaceModal();
    const cancelButton = modal.getByTestId('cancel-button');
    if (
      await cancelButton.isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM }).catch(() => false)
    ) {
      await this.robustClick(cancelButton);
    } else {
      await this.page.keyboard.press('Escape');
    }
    await modal
      .waitFor({ state: 'hidden', timeout: TestTimeouts.ELEMENT_WAIT })
      .catch(() => undefined);
  }

  async clearReviewVmName(): Promise<void> {
    const nameInput = this._pfV6CWizardInputTypeText.first();
    await nameInput.clear();
    await this.page.waitForTimeout(300);
  }

  async editSchedulingRunStrategy(strategy: string): Promise<boolean> {
    try {
      const editButton = this.testId('run-strategy');
      await editButton.waitFor({
        state: 'visible',
        timeout: TestTimeouts.UI_VISIBILITY_QUICK,
      });
      await this.robustClick(editButton);

      const modal = this.page.locator('[role="dialog"]').filter({ hasText: 'Edit run strategy' });
      await modal.waitFor({
        state: 'visible',
        timeout: TestTimeouts.INSTANCE_TYPE_VERIFICATION,
      });

      const selectToggle = modal.locator('.pf-v6-c-menu-toggle');
      await selectToggle.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      await this.robustClick(selectToggle);

      const label = VmWizardComputeCustomizationComponent.strategyLabels[strategy] || strategy;
      const option = this.page
        .locator('button[role="option"]')
        .filter({ has: this.page.locator('.pf-v6-c-menu__item-text', { hasText: label }) });
      await option.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      await this.robustClick(option);

      const saveButton = modal.locator('button').filter({ hasText: 'Save' }).first();
      await this.robustClick(saveButton);
      await modal.waitFor({
        state: 'hidden',
        timeout: TestTimeouts.ELEMENT_WAIT,
      });

      await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
      return true;
    } catch {
      return false;
    }
  }

  async fillReviewDescription(text: string): Promise<void> {
    const descInput = this._pfV6CWizardInputTypeText.nth(1);
    await descInput.clear();
    await descInput.fill(text);
  }

  async fillReviewVmName(name: string): Promise<void> {
    const nameInput = this._inputTypeText.first();
    await nameInput.clear();
    await nameInput.fill(name);
    await nameInput.press('Tab');
  }

  async getActiveComputeTab(): Promise<string> {
    try {
      const activeTab = this.locator('button[role="tab"][aria-selected="true"]');
      const text = await activeTab.first().textContent({ timeout: TestTimeouts.SHORT_WAIT });
      return text?.trim() || '';
    } catch {
      return '';
    }
  }

  /** Selected Network typeahead display value in the Add/Edit network interface modal. */
  async getAddNetworkInterfaceSelectedNetwork(): Promise<string> {
    const modal = this.networkInterfaceModal();
    const selectRoot = modal.getByTestId('network-attachment-definition-select');
    await selectRoot.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const input = selectRoot.locator('input[role="combobox"]').first();
    await input.waitFor({ state: 'visible', timeout: TestTimeouts.UI_DELAY_MEDIUM });
    return ((await input.inputValue()) ?? '').trim();
  }

  async getComputeSizeDropdownText(): Promise<string> {
    try {
      const sizeBtn = this._pfV6CMenuToggle.filter({
        hasText: /CPUs.*Memory/,
      });
      return (
        (await sizeBtn.first().textContent({ timeout: TestTimeouts.SHORT_WAIT }))?.trim() || ''
      );
    } catch {
      return '';
    }
  }

  async getComputeSizeOptions(): Promise<string[]> {
    const sizeBtn = this._pfV6CMenuToggle.filter({
      hasText: /CPUs.*Memory/,
    });
    await this.robustClick(sizeBtn.first());
    await this.page.waitForTimeout(500);

    const options: string[] = [];
    const menuItems = this.page.getByRole('menuitem');
    const count = await menuItems.count();
    for (let i = 0; i < count; i++) {
      const text = await menuItems.nth(i).textContent();
      if (text?.trim()) options.push(text.trim());
    }

    await this.page.keyboard.press('Escape');
    return options;
  }

  async getCreateButtonText(): Promise<string> {
    try {
      const createBtn = this._wizardFooterCreateButton;
      return (await createBtn.textContent({ timeout: TestTimeouts.SHORT_WAIT }))?.trim() || '';
    } catch {
      return '';
    }
  }

  async getDefaultNetworkErrorText(): Promise<string | null> {
    const alert = this.page.getByTestId('default-network-error-alert');
    await alert.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return (await alert.textContent())?.trim() ?? null;
  }

  async getWizardNextButtonState(): Promise<{
    isAriaDisabled: boolean;
    tooltipText: string | null;
  }> {
    const nextButton = this.page.getByTestId('wizard-next-button');
    await nextButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    return {
      isAriaDisabled: (await nextButton.getAttribute('aria-disabled')) === 'true',
      tooltipText: await this.getAriaDisabledTooltipText(nextButton),
    };
  }

  async getCustomizationVmName(): Promise<string> {
    try {
      const hostname = this.locator('button').filter({ hasText: /^[a-z0-9-]+$/ });
      const detailsRegion = this._roleTabpanel;
      const hostnameValue = detailsRegion.locator('dt:has-text("Hostname") + dd button');
      const text = await hostnameValue.first().textContent({ timeout: TestTimeouts.SHORT_WAIT });
      return text?.trim() || (await hostname.first().textContent()) || '';
    } catch {
      return '';
    }
  }

  async fillHostnameModal(value: string): Promise<void> {
    await this._hostnameModalInput.fill(value);
  }

  async isHostnameModalOpen(): Promise<boolean> {
    return this._hostnameModal.isVisible();
  }

  async isHostnameModalSaveEnabled(): Promise<boolean> {
    return this._hostnameModalSaveButton.isEnabled();
  }

  async isHostnameModalValidationErrorVisible(expected: RegExp | string): Promise<boolean> {
    return this._hostnameModal.getByText(expected).isVisible();
  }

  async openHostnameModal(hostname: string): Promise<void> {
    const hostnameValue = this._roleTabpanel.getByRole('button', { exact: true, name: hostname });
    await this.robustClick(hostnameValue);
    await this._hostnameModal.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  async saveHostnameModal(): Promise<void> {
    await this.robustClick(this._hostnameModalSaveButton);
    await this._hostnameModal.waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
  }

  async submitHostnameModalWithEnter(): Promise<void> {
    await this._hostnameModalInput.press('Enter');
  }

  /** Opens the Description edit modal from the Customization > Details tab. */
  async openCustomizationDescriptionModal(vmName: string): Promise<void> {
    const editButton = this.testId(`${vmName}-description`);
    await editButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(editButton);
    await this._descriptionModal.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  async fillCustomizationDescriptionModal(text: string): Promise<void> {
    const textarea = this._descriptionModalTextarea;
    await textarea.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
    await textarea.fill(text);
  }

  async saveCustomizationDescriptionModal(): Promise<void> {
    const saveButton = this._descriptionModal.getByTestId('save-button');
    await this.robustClick(saveButton);
    await this._descriptionModal.waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
  }

  /** Reads the description value as displayed on the Customization > Details tab (post-save). */
  async getCustomizationDescription(vmName: string): Promise<string> {
    const editButton = this.testId(`${vmName}-description`);
    return (await editButton.textContent({ timeout: TestTimeouts.SHORT_WAIT }))?.trim() ?? '';
  }

  /** Expands the "Boot management" section on the Customization > Details tab, if collapsed. */
  async expandBootManagementSection(): Promise<void> {
    const toggle = this._roleTabpanel.locator('button').filter({ hasText: 'Boot management' });
    await toggle.first().waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const isExpanded = await toggle.first().getAttribute('aria-expanded');
    if (isExpanded !== 'true') {
      await this.robustClick(toggle.first());
      await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
    }
  }

  /** Opens the boot order edit modal from the Customization > Details tab (expands the section first). */
  async openBootOrderModal(vmName: string): Promise<void> {
    await this.expandBootManagementSection();
    const editButton = this.testId(`${vmName}-boot-order`);
    await editButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    for (let attempt = 0; attempt < 2; attempt++) {
      await this.robustClick(editButton);

      const modalOpened = await this._bootOrderModal
        .waitFor({ state: 'visible', timeout: TestTimeouts.UI_DELAY_LONG })
        .then(() => true)
        .catch(() => false);

      if (modalOpened) return;
    }

    throw new Error('Boot order modal did not open after 2 attempts');
  }

  /** Device names in their current order, as listed inside the open boot order modal. */
  async getBootOrderModalDeviceNames(): Promise<string[]> {
    const items = this._bootOrderModalListItems;
    await items.first().waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const count = await items.count();
    const names: string[] = [];
    for (let i = 0; i < count; i++) {
      const text = (await items.nth(i).locator('span[id]').first().textContent())?.trim();
      if (text) names.push(text);
    }
    return names;
  }

  /**
   * Reorders a boot device within the open modal by dragging its drag handle with real mouse
   * events.
   *
   * Note: the underlying list (PatternFly's deprecated DragDrop/Draggable/Droppable) is
   * implemented purely with native mouse events — `dragstart` is intercepted and
   * `preventDefault()`-ed, then the rest of the interaction is tracked via `mousemove`/`mouseup`
   * listeners (see `@patternfly/react-core/deprecated` `Draggable.js`). Despite the drag
   * button's `aria-describedby` text mentioning Space/Arrow keys/Enter, no keyboard handling is
   * actually registered, so keyboard-only interaction cannot reorder anything here.
   */
  async reorderBootDeviceInModal(
    deviceName: string,
    direction: 'up' | 'down',
    steps = 1,
  ): Promise<void> {
    const items = this._bootOrderModalListItems;
    await items.first().waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const count = await items.count();
    let sourceIndex = -1;
    for (let i = 0; i < count; i++) {
      const text = (await items.nth(i).locator('span[id]').first().textContent())?.trim();
      if (text === deviceName) {
        sourceIndex = i;
        break;
      }
    }
    if (sourceIndex === -1) {
      throw new Error(`Could not find boot device "${deviceName}" in the boot order modal`);
    }

    const targetIndex =
      direction === 'down'
        ? Math.min(sourceIndex + steps, count - 1)
        : Math.max(sourceIndex - steps, 0);
    if (targetIndex === sourceIndex) return;

    const dragButton = items.nth(sourceIndex).locator('button[aria-label="Reorder"]');
    const [dragButtonBox, targetBox] = await Promise.all([
      dragButton.boundingBox(),
      items.nth(targetIndex).boundingBox(),
    ]);
    if (!dragButtonBox || !targetBox) {
      throw new Error(`Could not compute bounding boxes to reorder boot device "${deviceName}"`);
    }

    const startX = dragButtonBox.x + dragButtonBox.width / 2;
    const startY = dragButtonBox.y + dragButtonBox.height / 2;
    // Land past the target row's midpoint so the drag crosses the halfway threshold the
    // component uses to compute the new index.
    const endX = startX;
    const endY =
      direction === 'down'
        ? targetBox.y + targetBox.height * 0.75
        : targetBox.y + targetBox.height * 0.25;

    await this.page.mouse.move(startX, startY);
    await this.page.mouse.down();
    const moveSteps = Math.max(5, Math.abs(targetIndex - sourceIndex) * 5);
    await this.page.mouse.move(endX, endY, { steps: moveSteps });
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MICRO);
    await this.page.mouse.up();
  }

  async saveBootOrderModal(): Promise<void> {
    const saveButton = this._bootOrderModal.getByTestId('save-button');
    await this.robustClick(saveButton);
    await this._bootOrderModal.waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
  }

  /** Reads the boot order device names as displayed on the Customization > Details tab (post-save). */
  async getDisplayedBootOrder(vmName: string): Promise<string[]> {
    const container = this.testId(`${vmName}-boot-order`);
    await container.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const items = container.locator('li');
    const count = await items.count();
    const names: string[] = [];
    for (let i = 0; i < count; i++) {
      const text = (await items.nth(i).textContent())?.trim();
      if (text) names.push(text);
    }
    return names;
  }

  async getReviewDescription(): Promise<string> {
    try {
      const descInput = this.locator('#vm-description');
      return (await descInput.inputValue()) || '';
    } catch {
      return '';
    }
  }

  async getReviewDescriptionText(): Promise<string> {
    try {
      const region = this.locator(
        '.pf-v6-c-wizard [class*="review"] strong:has-text("Create VirtualMachine")',
      )
        .locator('..')
        .first();
      return (await region.textContent({ timeout: TestTimeouts.SHORT_WAIT }))?.trim() || '';
    } catch {
      return '';
    }
  }

  async getReviewNameValidationError(): Promise<string> {
    try {
      const error = this.locator('.pf-v6-c-helper-text__item.pf-m-error');
      await error.first().waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      return (await error.first().textContent())?.trim() || '';
    } catch {
      return '';
    }
  }

  /** Reads the VM name from the Review step's editable name input — Clone flow only (see
   * CloneNameInput.tsx). For Custom configuration / Create from Template flows, the Review
   * step's Name field is static read-only text; use getReviewVmNameFromDetails() instead. */
  async getReviewVmName(): Promise<string> {
    try {
      const nameInput = this._inputTypeText.first();
      return (await nameInput.inputValue()) || '';
    } catch {
      return '';
    }
  }

  /** Reads the VM name from the Review step's read-only "Name" field — Custom configuration /
   * Create from Template flows only (see ReviewGridLeftColumn.tsx, non-clone branch). */
  async getReviewVmNameFromDetails(): Promise<string> {
    const group = this.locator('.pf-v6-c-wizard .pf-v6-c-description-list__group').filter({
      has: this.page.locator('.pf-v6-c-description-list__term', { hasText: 'Name' }),
    });
    const dd = group.locator('.pf-v6-c-description-list__description, dd');
    try {
      await dd.first().waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
      return (await dd.first().textContent())?.trim() ?? '';
    } catch {
      return '';
    }
  }

  async getSchedulingRunStrategy(): Promise<string> {
    try {
      const panel = this._roleTabpanel;
      const dd = panel.getByTestId('run-strategy').first();
      return (await dd.textContent({ timeout: TestTimeouts.SHORT_WAIT }))?.trim() || '';
    } catch {
      return '';
    }
  }

  async getSelectedInstanceTypeSeries(): Promise<string> {
    try {
      const pressed = this.locator(
        '.instance-type-series-menu-card__toggle-card[aria-pressed="true"]',
      );
      const text = await pressed.first().textContent({ timeout: TestTimeouts.SHORT_WAIT });
      return text?.trim() || '';
    } catch {
      return '';
    }
  }

  async getStartAfterCreationLabel(): Promise<string> {
    try {
      const checkbox = this._startAfterCreateCheckbox;
      const label = checkbox.locator('..').locator('label, .pf-v6-c-check__label').first();
      return (await label.textContent({ timeout: TestTimeouts.SHORT_WAIT }))?.trim() || '';
    } catch {
      return '';
    }
  }

  async getStorageTabDisks(): Promise<string[]> {
    const panel = this._roleTabpanel;
    const diskList = panel.getByTestId('vm-disk-list');
    await diskList.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const firstDisk = diskList.locator('[data-test^="disk-"]').first();
    await firstDisk.waitFor({ state: 'attached', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const allDiskEls = diskList.locator('[data-test]');
    const count = await allDiskEls.count();
    const disks: string[] = [];
    for (let i = 0; i < count; i++) {
      const testId = await allDiskEls.nth(i).getAttribute('data-test');
      if (
        testId &&
        testId.startsWith('disk-') &&
        !testId.includes('-source-') &&
        !testId.includes('-size-') &&
        !testId.includes('-drive-') &&
        !testId.includes('-interface-') &&
        !testId.includes('-storage-class-')
      ) {
        const text = await allDiskEls.nth(i).textContent();
        if (text?.trim()) disks.push(text.trim());
      }
    }
    return disks;
  }

  /** Returns the Network column text for a NIC row on the customization Network tab. */
  async getWizardNetworkInterfaceNetworkName(nicName: string): Promise<string> {
    await this.selectCustomizationTab('Network');
    const table = this.page.getByTestId('wizard-network-interfaces-table');
    await table.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const networkCell = table.getByTestId(`nic-network-${nicName}`);
    await networkCell.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return ((await networkCell.textContent()) ?? '').trim();
  }

  async isCreateButtonDisabled(): Promise<boolean> {
    try {
      const createBtn = this._wizardFooterCreateButton;
      await createBtn.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      return createBtn.isDisabled();
    } catch {
      return true;
    }
  }

  async isDeletionProtectionEnabled(): Promise<boolean> {
    return await this.locator('#deletion-protection').isChecked();
  }

  async isGuestSystemLogAccessEnabled(): Promise<boolean> {
    return await this.locator('#guest-system-log-access').isChecked();
  }

  async isHeadlessModeEnabled(): Promise<boolean> {
    return await this.locator('#headless-mode').isChecked();
  }

  async isVsockEnabled(): Promise<boolean> {
    return isVsockSwitchEnabled(this.page);
  }

  async isVsockToggleVisible(): Promise<boolean> {
    return isVsockSwitchVisible(this.page);
  }

  async isPodNetworkingOptionVisibleInAddNetworkModal(): Promise<boolean> {
    const modal = this.networkInterfaceModal();
    const selectRoot = modal.getByTestId('network-attachment-definition-select');
    await selectRoot.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    // Opening via the typeahead input avoids PF MenuToggle class selectors.
    const input = selectRoot.locator('input[role="combobox"]').first();
    await input.waitFor({ state: 'visible', timeout: TestTimeouts.UI_DELAY_MEDIUM });
    await this.robustClick(input);

    const podOption = this.page.getByTestId('network-option-pod-networking');
    const visible = await podOption
      .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
      .catch(() => false);

    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_SHORT);
    return visible;
  }

  async isStartAfterCreationChecked(): Promise<boolean> {
    try {
      const checkbox = this._startAfterCreateCheckbox;
      await checkbox.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      return checkbox.isChecked();
    } catch {
      return false;
    }
  }

  async openAddNetworkInterfaceModal(): Promise<void> {
    await this.selectCustomizationTab('Network');
    const addButton = this._roleTabpanel
      .locator('[data-test="item-create"], button:has-text("Add network interface")')
      .first();
    await addButton.waitFor({ state: 'visible', timeout: TestTimeouts.RESOURCE_CREATION });
    await this.robustClick(addButton);

    await this.page
      .locator('[role="dialog"]')
      .filter({ hasText: /network interface/i })
      .first()
      .waitFor({ state: 'visible', timeout: TestTimeouts.INSTANCE_TYPE_VERIFICATION });
  }

  async searchCustomizationSettings(query: string): Promise<void> {
    const searchInput = this._pfV6CWizardInputPlaceholderFindSettings;
    await searchInput.clear();
    await searchInput.fill(query);
    await this.page.waitForTimeout(500);
  }

  async selectComputeSize(sizeName: string): Promise<void> {
    const sizeToggle = this.locator('button.pf-v6-c-menu-toggle').filter({
      hasText: /Select size|CPUs.*Memory/,
    });
    await this.robustClick(sizeToggle.first());

    const menu = this.page
      .locator('[role="menu"], .pf-v6-c-menu')
      .filter({ hasText: /CPUs/ })
      .first();
    await menu.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const sizeOption = menu.getByRole('menuitem').filter({ hasText: sizeName });
    await this.robustClick(sizeOption.first());

    await menu
      .waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .catch(async () => {
        await this.page.keyboard.press('Escape');
      });

    await this.dismissSeriesTooltip();
  }

  async selectComputeTab(tab: 'redhat' | 'user'): Promise<void> {
    const tabText = tab === 'redhat' ? 'Red Hat provided' : 'User provided';
    const tabButton = this.locator(`button[role="tab"]:has-text("${tabText}")`);
    await this.robustClick(tabButton.first());
  }

  async selectCustomizationTab(
    tabName:
      | 'Details'
      | 'Storage'
      | 'Network'
      | 'Scheduling'
      | 'SSH'
      | 'Initial run'
      | 'Labels and annotations',
  ): Promise<void> {
    const tab = this.locator(`button[role="tab"]:has-text("${tabName}")`);
    await this.robustClick(tab.first());
  }

  async selectLargestComputeSize(): Promise<string> {
    const sizeBtn = this._pfV6CMenuToggle.filter({
      hasText: /CPUs.*Memory/,
    });
    await this.robustClick(sizeBtn.first());

    const menu = this.page
      .locator('[role="menu"], .pf-v6-c-menu')
      .filter({ hasText: /CPUs/ })
      .first();
    await menu.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const menuItems = menu.getByRole('menuitem');
    const largestSize = (await menuItems.last().textContent())?.trim() ?? '';
    await this.robustClick(menuItems.last());

    await menu
      .waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .catch(async () => {
        await this.page.keyboard.press('Escape');
      });

    await this.dismissSeriesTooltip();
    return largestSize;
  }

  async selectInstanceTypeSeries(series: 'cx' | 'd' | 'u' | 'm' | 'n' | 'o' | 'rt'): Promise<void> {
    const seriesLabels: Record<typeof series, string> = {
      cx: 'Compute Exclusive',
      d: 'Dedicated vCPU',
      u: 'General Purpose',
      m: 'Memory Intensive',
      n: 'Network',
      o: 'Overcommitted',
      rt: 'Realtime',
    };

    await this.locator('.pf-v6-c-wizard h1:has-text("Compute resources")').waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.selectComputeTab('redhat').catch(() => undefined);
    const galleryCard = this.locator('.instance-type-series-menu-card__toggle-card');
    await galleryCard.first().waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });

    const byTestId = this.testId(`instance-type-series-${series}1`);
    const byLabel = galleryCard.filter({ hasText: seriesLabels[series] });
    const card = byTestId.or(byLabel.first());
    await card.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(card);
    await this.dismissSeriesTooltip();
  }

  async selectUserProvidedInstanceTypeByName(name: string): Promise<void> {
    const row = this.locator('tbody tr.pf-m-clickable').filter({
      has: this.testId(name),
    });
    await row.first().waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(row.first());
  }

  async toggleDeletionProtection(): Promise<void> {
    await this.toggleSwitch('deletion-protection');
    const modal = this.page.locator('.deletion-protection-modal');
    if (await modal.isVisible({ timeout: 2000 }).catch(() => false)) {
      const confirmBtn = modal.locator('button:has-text("Enable"), button:has-text("Disable")');
      await confirmBtn.first().click();
      await modal
        .waitFor({ state: 'hidden', timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => undefined);
    }
  }

  async toggleGuestSystemLogAccess(): Promise<void> {
    await this.toggleSwitch('guest-system-log-access');
  }

  async toggleHeadlessMode(): Promise<void> {
    await this.toggleSwitch('headless-mode');
  }

  async setVsockEnabled(enabled: boolean): Promise<void> {
    await setVsockSwitchEnabled(this.page, enabled);
  }

  async toggleStartAfterCreation(): Promise<void> {
    const checkbox = this.locator('input[type="checkbox"]').or(
      this._startThisVirtualMachineAfterCreation,
    );
    await this.robustClick(checkbox.first());
  }

  async typeReviewVmName(name: string): Promise<void> {
    const nameInput = this._pfV6CWizardInputTypeText.first();
    await nameInput.clear();
    await nameInput.fill(name);
    await this.page.waitForTimeout(200);
  }

  async verifyAllInstanceTypeSeriesVisible(): Promise<string[]> {
    const expectedSeries = [
      'Compute Exclusive',
      'Dedicated vCPU',
      'General Purpose',
      'Memory Intensive',
      'Network',
      'Overcommitted',
      'Realtime',
    ];
    const found: string[] = [];
    for (const series of expectedSeries) {
      const card = this.locator(
        `.instance-type-series-menu-card__toggle-card:has-text("${series}")`,
      );
      if (
        await card
          .first()
          .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
          .catch(() => false)
      ) {
        found.push(series);
      }
    }
    return found;
  }

  async verifyComputeResourcesStepVisible(): Promise<boolean> {
    try {
      const heading = this.locator('.pf-v6-c-wizard h1:has-text("Compute resources")');
      await heading.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
      return true;
    } catch {
      return false;
    }
  }

  async verifyComputeTabsVisible(): Promise<boolean> {
    try {
      const rhProvided = this.locator('button[role="tab"]:has-text("Red Hat provided")');
      const userProvided = this.locator('button[role="tab"]:has-text("User provided")');
      await rhProvided.first().waitFor({
        state: 'visible',
        timeout: TestTimeouts.SHORT_WAIT,
      });
      await userProvided.first().waitFor({
        state: 'visible',
        timeout: TestTimeouts.SHORT_WAIT,
      });
      return true;
    } catch {
      return false;
    }
  }

  async verifyCustomizationDetailsFields(): Promise<string[]> {
    const expectedFields = [
      'Description',
      'Group',
      'Hostname',
      'Headless mode',
      'Guest system log access',
      'Deletion protection',
    ];
    const found: string[] = [];
    const panel = this._roleTabpanel;
    for (const field of expectedFields) {
      const term = panel.locator(`text=${field}`).first();
      if (await term.isVisible({ timeout: TestTimeouts.SHORT_WAIT }).catch(() => false)) {
        found.push(field);
      }
    }
    return found;
  }

  async verifyCustomizationExpandableSections(): Promise<string[]> {
    const expectedSections = ['Hardware devices', 'Boot management'];
    const found: string[] = [];
    for (const section of expectedSections) {
      const btn = this.locator(`.pf-v6-c-wizard button:has-text("${section}")`);
      if (
        await btn
          .first()
          .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
          .catch(() => false)
      ) {
        found.push(section);
      }
    }
    return found;
  }

  async verifyCustomizationSearchInputVisible(): Promise<boolean> {
    try {
      const input = this._pfV6CWizardInputPlaceholderFindSettings;
      return await input.isVisible({ timeout: TestTimeouts.SHORT_WAIT }).catch(() => false);
    } catch {
      return false;
    }
  }

  async verifyCustomizationStepVisible(): Promise<boolean> {
    try {
      const heading = this.locator('.pf-v6-c-wizard h1:has-text("Customization")');
      await heading.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
      return true;
    } catch {
      return false;
    }
  }

  async verifyCustomizationTabsVisible(): Promise<boolean> {
    const expectedTabs = [
      'Details',
      'Storage',
      'Network',
      'Scheduling',
      'SSH',
      'Initial run',
      'Labels and annotations',
    ];
    try {
      const tablist = this.locator('[role="tablist"]');
      await tablist.first().waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      for (const tabName of expectedTabs) {
        const tab = tablist.getByRole('tab', { name: tabName });
        await tab.first().waitFor({
          state: 'visible',
          timeout: TestTimeouts.SHORT_WAIT,
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  async verifyInitialRunTabContent(): Promise<{
    cloudInitEditButton: boolean;
    sysprepSection: boolean;
  }> {
    await this.selectCustomizationTab('Initial run');
    await this.page.waitForTimeout(1000);
    const panel = this._roleTabpanel;
    await panel.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return {
      cloudInitEditButton: await panel
        .locator('button:has-text("Edit")')
        .first()
        .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
        .catch(() => false),
      sysprepSection: await panel
        .getByTestId('sysprep-button')
        .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
        .catch(() => false),
    };
  }

  async verifyInstanceTypeSeriesVisible(): Promise<boolean> {
    try {
      const uSeries = this.locator('.instance-type-series-menu-card__toggle-card');
      await uSeries.first().waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      return true;
    } catch {
      return false;
    }
  }

  async isInstanceTypeSeriesCardVisible(
    series: 'cx' | 'd' | 'u' | 'm' | 'n' | 'o' | 'rt',
  ): Promise<boolean> {
    const card = this.testId(`instance-type-series-${series}1`);
    return card.isVisible({ timeout: TestTimeouts.SHORT_WAIT }).catch(() => false);
  }

  async clickAddMoreInAnnotationsModal(): Promise<void> {
    const addMoreButton = this.metadataDialog().locator('button:has-text("Add more")');
    await addMoreButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(addMoreButton);
  }

  async closeAnnotationsModal(): Promise<void> {
    const dialog = this.metadataDialog();
    await dialog.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const cancelButton = dialog.getByTestId('cancel-button');
    if (
      await cancelButton
        .first()
        .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
        .catch(() => false)
    ) {
      await this.robustClick(cancelButton.first());
    } else {
      const closeButton = dialog.locator('button[aria-label="Close"]');
      if (await closeButton.isVisible().catch(() => false)) {
        await this.robustClick(closeButton);
      } else {
        await this.page.keyboard.press('Escape');
      }
    }

    if (await dialog.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape');
    }

    await dialog.waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  async closeLabelsModal(): Promise<void> {
    await this.closeAnnotationsModal();
  }

  async isAnnotationDeleteDisabledInModal(key: string): Promise<boolean> {
    const deleteButton = this.metadataDialog().getByTestId(`delete-annotation-row-${key}`);
    await deleteButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return deleteButton.isDisabled();
  }

  async isAnnotationPresentInTable(key: string): Promise<boolean> {
    const table = this._roleTabpanel.getByTestId('annotations-card-table');
    return table
      .locator('td')
      .filter({ hasText: key })
      .first()
      .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
      .catch(() => false);
  }

  async isAnnotationTableDeleteDisabled(key: string): Promise<boolean> {
    const deleteButton = this._roleTabpanel.getByTestId(`delete-annotations-${key}`);
    await deleteButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return deleteButton.isDisabled();
  }

  async isAnnotationsModalSaveDisabled(): Promise<boolean> {
    const saveButton = this.metadataDialog().getByTestId('save-button');
    await saveButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return saveButton.isDisabled();
  }

  async isLabelDeleteDisabledInModal(key: string): Promise<boolean> {
    const deleteButton = this.metadataDialog().getByTestId(`delete-label-row-${key}`);
    await deleteButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return deleteButton.isDisabled();
  }

  async isLabelPresentInTable(key: string): Promise<boolean> {
    const table = this._roleTabpanel.getByTestId('labels-card-table');
    return table
      .locator('td')
      .filter({ hasText: key })
      .first()
      .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
      .catch(() => false);
  }

  /** Returns the value cell text for a labels-table row keyed by `key`, or null if missing. */
  async getLabelValueFromTable(key: string): Promise<string | null> {
    const table = this._roleTabpanel.getByTestId('labels-card-table');
    await table.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });

    const row = table.locator('tbody tr').filter({
      has: this.page.locator('td').filter({ hasText: key }).first(),
    });
    const visible = await row
      .first()
      .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
      .catch(() => false);
    if (!visible) return null;

    const value = await row.first().locator('td').nth(1).textContent();
    return value?.trim() ?? null;
  }

  async isLabelTableDeleteDisabled(key: string): Promise<boolean> {
    const deleteButton = this._roleTabpanel.getByTestId(`delete-labels-${key}`);
    await deleteButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return deleteButton.isDisabled();
  }

  async openAnnotationsModal(): Promise<void> {
    const addButton = this._roleTabpanel.getByTestId('annotations-card-add-btn');
    await addButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(addButton);
    await this.metadataDialog().waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  async openLabelsModal(): Promise<void> {
    const addButton = this._roleTabpanel.getByTestId('labels-card-add-btn');
    await addButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(addButton);
    await this.metadataDialog().waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  /** Opens Labels modal, fills the empty row (or adds one), and saves. */
  async addLabelInModalAndSave(key: string, value: string): Promise<void> {
    await this.selectCustomizationTab('Labels and annotations');
    await this.openLabelsModal();

    const dialog = this.metadataDialog();
    // Modal opens with one empty row when there are no labels — do not add another
    // empty row or Save stays disabled (hasEmptyKeys).
    let keyInput = dialog.getByTestId('label-key-input').last().locator('input');
    const keyInputVisible = await keyInput
      .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
      .catch(() => false);
    if (!keyInputVisible) {
      await this.robustClick(dialog.getByRole('button', { exact: true, name: 'Add label' }));
      keyInput = dialog.getByTestId('label-key-input').last().locator('input');
    }

    await keyInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await keyInput.fill(key);

    const valueInput = dialog.getByLabel('label value').last();
    await valueInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await valueInput.fill(value);

    const saveButton = dialog.getByTestId('save-button');
    await expect
      .poll(async () => !(await saveButton.isDisabled()), {
        message: 'Labels modal Save should enable after filling key and value',
        timeout: TestTimeouts.UI_ACTION_COMPLETE,
      })
      .toBe(true);

    await this.robustClick(saveButton);
    await dialog.waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  async verifyMetadataTabContent(): Promise<{
    labelsEditButton: boolean;
    annotationsButton: boolean;
  }> {
    await this.selectCustomizationTab('Labels and annotations');
    await this.page.waitForTimeout(1000);
    const panel = this._roleTabpanel;
    await panel.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return {
      labelsEditButton: await panel
        .locator('[data-test$="-labels-edit"]')
        .first()
        .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
        .catch(() => false),
      annotationsButton: await panel
        .locator('button:has-text("Annotations")')
        .first()
        .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
        .catch(() => false),
    };
  }

  async verifyNetworkTabContent(): Promise<{
    interfaceTable: boolean;
    addButton: boolean;
    filterToolbar: boolean;
  }> {
    await this.selectCustomizationTab('Network');
    await this.page.waitForTimeout(500);
    const panel = this._roleTabpanel;
    return {
      interfaceTable: await panel
        .getByTestId('wizard-network-interfaces-table')
        .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => false),
      addButton: await panel
        .locator('[data-test="item-create"]')
        .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => false),
      filterToolbar: await panel
        .locator('[data-test="filter-toolbar"]')
        .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => false),
    };
  }

  async verifyReviewNameEditable(): Promise<boolean> {
    try {
      const nameInput = this._pfV6CWizardInputTypeText.first();
      const isEditable = await nameInput.isEditable({ timeout: TestTimeouts.SHORT_WAIT });
      return isEditable;
    } catch {
      return false;
    }
  }

  async verifyReviewDescriptionEditable(): Promise<boolean> {
    try {
      return await this.locator('#vm-description').isEditable({ timeout: TestTimeouts.SHORT_WAIT });
    } catch {
      return false;
    }
  }

  async verifyReviewNameLabelRequired(): Promise<boolean> {
    try {
      const nameFormGroup = this.locator('.pf-v6-c-wizard .pf-v6-c-form__group').first();
      const requiredIndicator = nameFormGroup.locator('.pf-v6-c-form__label-required');
      await requiredIndicator.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      return true;
    } catch {
      return false;
    }
  }

  async verifyReviewSectionsVisible(): Promise<boolean> {
    const sections = ['Details', 'Storage', 'Network', 'Hardware devices'];
    try {
      for (const section of sections) {
        const btn = this.locator(`.pf-v6-c-wizard button:has-text("${section}")`);
        await btn.first().waitFor({
          state: 'visible',
          timeout: TestTimeouts.SHORT_WAIT,
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  async verifyReviewStepVisible(): Promise<boolean> {
    try {
      const heading = this.locator('.pf-v6-c-wizard h1:has-text("Review and create")');
      await heading.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
      return true;
    } catch {
      return false;
    }
  }

  async verifySchedulingTabContent(): Promise<string[]> {
    await this.selectCustomizationTab('Scheduling');
    await this.page.waitForTimeout(500);
    const panel = this._roleTabpanel;
    const expectedFields = [
      'Node selector',
      'Tolerations',
      'Affinity rules',
      'Descheduler',
      'Dedicated resources',
      'Eviction strategy',
      'Run strategy',
    ];
    const found: string[] = [];
    for (const field of expectedFields) {
      const el = panel.locator(`text=${field}`).first();
      if (await el.isVisible({ timeout: TestTimeouts.SHORT_WAIT }).catch(() => false)) {
        found.push(field);
      }
    }
    return found;
  }

  async verifySSHTabContent(): Promise<{
    sshAccessField: boolean;
    publicKeyEditButton: boolean;
  }> {
    await this.selectCustomizationTab('SSH');
    await this.page.waitForTimeout(1000);
    const panel = this._roleTabpanel;
    await panel.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return {
      sshAccessField: await panel
        .getByTestId('ssh-access')
        .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
        .catch(() => false),
      publicKeyEditButton: await panel
        .getByTestId('public-ssh-key-edit')
        .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
        .catch(() => false),
    };
  }

  async verifyStartAfterCreationCheckbox(): Promise<boolean> {
    try {
      const checkbox = this._startThisVirtualMachineAfterCreation;
      await checkbox.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      return true;
    } catch {
      return false;
    }
  }

  async verifyStorageTabContent(): Promise<{
    diskList: boolean;
    addButton: boolean;
    environmentSection: boolean;
    windowsDriversCheckbox: boolean;
  }> {
    await this.selectCustomizationTab('Storage');
    await this.page.waitForTimeout(500);
    const panel = this._roleTabpanel;
    return {
      diskList: await panel
        .getByTestId('vm-disk-list')
        .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => false),
      addButton: await panel
        .locator('button:has-text("Add")')
        .first()
        .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => false),
      environmentSection: await panel
        .locator('h2:has-text("Environment")')
        .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => false),
      windowsDriversCheckbox: await panel
        .locator('[data-test="cdrom-drivers"]')
        .isVisible({ timeout: TestTimeouts.SHORT_WAIT })
        .catch(() => false),
    };
  }

  private virtioRecommendationAlertTitle(kind: VirtIORecommendationKind): string {
    return kind === 'disk'
      ? 'Non-VirtIO disk interfaces detected'
      : 'Non-VirtIO network interfaces detected';
  }

  private reviewVirtioAlertActionLabel(kind: VirtIORecommendationKind): string {
    return kind === 'disk' ? 'Review storage' : 'Review network';
  }

  virtioRecommendationAlert(kind: VirtIORecommendationKind) {
    return this._roleTabpanel
      .locator('.pf-v6-c-alert.pf-m-info')
      .filter({ hasText: this.virtioRecommendationAlertTitle(kind) });
  }

  /** Review-step alerts use "Review storage/network" actions (not Switch all to VirtIO). */
  reviewVirtioRecommendationAlert(kind: VirtIORecommendationKind) {
    return this.locator('.pf-v6-c-wizard .pf-v6-c-alert.pf-m-info')
      .filter({ hasText: this.virtioRecommendationAlertTitle(kind) })
      .filter({
        has: this.page.getByRole('button', { name: this.reviewVirtioAlertActionLabel(kind) }),
      });
  }

  async isVirtioRecommendationAlertVisible(kind: VirtIORecommendationKind): Promise<boolean> {
    try {
      await this.virtioRecommendationAlert(kind).waitFor({
        state: 'visible',
        timeout: TestTimeouts.SHORT_WAIT,
      });
      return true;
    } catch {
      return false;
    }
  }

  async isReviewVirtioRecommendationAlertVisible(
    kind: VirtIORecommendationKind,
  ): Promise<boolean> {
    try {
      await this.reviewVirtioRecommendationAlert(kind).waitFor({
        state: 'visible',
        timeout: TestTimeouts.SHORT_WAIT,
      });
      return true;
    } catch {
      return false;
    }
  }

  async clickSwitchAllToVirtio(kind: VirtIORecommendationKind): Promise<void> {
    const alert = this.virtioRecommendationAlert(kind);
    await alert.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const switchButton = alert.locator('button:has-text("Switch all to VirtIO")');
    await this.robustClick(switchButton);
  }

  async clickReviewVirtioAlertLink(kind: VirtIORecommendationKind): Promise<void> {
    const alert = this.reviewVirtioRecommendationAlert(kind);
    await alert.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    const link = alert.getByRole('button', { name: this.reviewVirtioAlertActionLabel(kind) });
    await this.robustClick(link);
  }

  async waitForVirtioAlertToDisappear(kind: VirtIORecommendationKind): Promise<void> {
    await this.virtioRecommendationAlert(kind).waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
  }

  async waitForReviewVirtioAlertToDisappear(kind: VirtIORecommendationKind): Promise<void> {
    await this.reviewVirtioRecommendationAlert(kind).waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ACTION_COMPLETE,
    });
  }

  async isCustomizationTabSelected(
    tabName:
      | 'Details'
      | 'Storage'
      | 'Network'
      | 'Scheduling'
      | 'SSH'
      | 'Initial run'
      | 'Labels and annotations',
  ): Promise<boolean> {
    try {
      const tab = this.page.getByRole('tab', { name: tabName, selected: true });
      await tab.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
      return true;
    } catch {
      return false;
    }
  }

  async getDiskInterfaceValueInWizard(diskName: string): Promise<string> {
    const panel = this._roleTabpanel;
    const cell = panel.getByTestId(`disk-interface-${diskName}`);
    await cell.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return ((await cell.textContent()) ?? '').trim();
  }

  async getNetworkInterfaceModelInWizard(nicName: string): Promise<string> {
    const panel = this._roleTabpanel;
    const cell = panel.getByTestId(`nic-model-${nicName}`);
    await cell.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return ((await cell.textContent()) ?? '').trim();
  }
}
