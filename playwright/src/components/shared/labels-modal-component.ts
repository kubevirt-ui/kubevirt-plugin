/**
 * Shared helpers for the row-based Edit labels modal (LabelsModal default / RowLabelsModal).
 */

import BaseComponent from '@/components/shared/base-component';
import { TestTimeouts } from '@/utils/test-config';
import { expect, type Locator, type Page } from '@playwright/test';

export default class LabelsModalComponent extends BaseComponent {
  constructor(page: Page) {
    super(page);
  }

  private dialog(): Locator {
    return this.page.getByRole('dialog', { name: /Edit labels/i });
  }

  private newKeyInput(): Locator {
    return this.dialog().getByTestId('label-key-input').last().locator('input');
  }

  private newValueInput(): Locator {
    return this.dialog().getByLabel('label value').last();
  }

  private getSaveButton(): Locator {
    return this.dialog().getByTestId('save-button');
  }

  async waitForOpen(): Promise<void> {
    await this.dialog().waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  async waitForClosed(): Promise<void> {
    await this.dialog().waitFor({
      state: 'hidden',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  /** True when the row-based modal is open (Key/Value + Add label), not the classic tags input. */
  async isRowModalVisible(): Promise<boolean> {
    const dialog = this.dialog();
    const isDialogVisible = await dialog
      .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .catch(() => false);
    if (!isDialogVisible) return false;

    const hasAddLabel = await dialog
      .getByRole('button', { exact: true, name: 'Add label' })
      .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
      .catch(() => false);
    const hasTagsInput = await dialog
      .getByTestId('tags-input')
      .isVisible({ timeout: TestTimeouts.UI_DELAY_SHORT })
      .catch(() => false);

    return hasAddLabel && !hasTagsInput;
  }

  async addLabelRow(): Promise<void> {
    await this.robustClick(this.dialog().getByRole('button', { exact: true, name: 'Add label' }));
  }

  async fillNewLabelKey(key: string): Promise<void> {
    const input = this.newKeyInput();
    await input.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await input.fill(key);
  }

  async fillNewLabelValue(value: string): Promise<void> {
    const input = this.newValueInput();
    await input.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await input.fill(value);
  }

  /**
   * Fills the empty row (or adds one), then saves.
   * Reuses the last row only when its key is empty; otherwise adds a new row.
   */
  async addLabelAndSave(key: string, value: string): Promise<void> {
    await this.waitForOpen();

    let keyInput = this.newKeyInput();
    const keyInputVisible = await keyInput
      .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
      .catch(() => false);
    const keyIsEmpty =
      keyInputVisible && (await keyInput.inputValue().catch(() => '')).trim() === '';
    if (!keyInputVisible || !keyIsEmpty) {
      await this.addLabelRow();
      keyInput = this.newKeyInput();
    }

    await keyInput.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await keyInput.fill(key);
    await this.fillNewLabelValue(value);

    const saveButton = this.getSaveButton();
    await expect
      .poll(async () => !(await saveButton.isDisabled()), {
        message: 'Labels modal Save should enable after filling key and value',
        timeout: TestTimeouts.UI_ACTION_COMPLETE,
      })
      .toBe(true);

    await this.robustClick(saveButton);
    await this.waitForClosed();
  }

  async isNewLabelKeyEnabled(): Promise<boolean> {
    const input = this.newKeyInput();
    const isVisible = await input
      .isVisible({ timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .catch(() => false);
    if (!isVisible) return false;
    return input.isEnabled();
  }

  async isSaveDisabled(): Promise<boolean> {
    const saveButton = this.getSaveButton();
    await saveButton.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return saveButton.isDisabled();
  }

  async getSaveButtonTooltipText(): Promise<string | null> {
    const btn = this.getSaveButton();
    await btn.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return this.getAriaDisabledTooltipText(btn);
  }

  async waitForValidationError(): Promise<void> {
    await this.dialog()
      .getByTestId('label-row-error')
      .last()
      .waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
  }

  async waitForValidationErrorHidden(): Promise<void> {
    await expect(this.dialog().getByTestId('label-row-error')).toHaveCount(0, {
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }

  async close(): Promise<void> {
    const dialog = this.dialog();
    await this.page.keyboard.press('Escape');
    if (await dialog.isVisible().catch(() => false)) {
      const cancelButton = dialog.getByTestId('cancel-button');
      if (await cancelButton.isVisible().catch(() => false)) {
        await this.robustClick(cancelButton);
      } else {
        await this.page.keyboard.press('Escape');
      }
    }
    await dialog.waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
  }
}
