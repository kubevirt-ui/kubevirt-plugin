/**
 * Page object for the Bootable Volumes page.
 */

import type { CreateBootableVolumeFormOptions } from '@/components/create-vm/bootable-volumes-create-components';
import {
  BootableVolumesCreateFormsComponent,
  BootableVolumesRowActionsComponent,
} from '@/components/create-vm/bootable-volumes-create-components';
import UploadProgressToastComponent from '@/components/shared/upload-progress-toast-component';
import { TestTimeouts } from '@/utils/test-config';
import type { Page } from '@playwright/test';

import PageCommons from '../page-commons';

export type { CreateBootableVolumeFormOptions } from '@/components/create-vm/bootable-volumes-create-components';

export default class BootableVolumesPage extends PageCommons {
  private readonly _addVolumeDialog = this.testId('add-bootable-volume-wizard');
  private readonly _closeFilterLabelGroup = this.locator(
    '[aria-label="Close label group"]',
  ).first();

  private readonly _clusterFilterButton = this.locator('#filter-toolbar').locator('button', {
    hasText: 'Cluster',
  });

  private readonly _dataLabelCluster = this.locator('[data-label="Cluster"]');
  private readonly _dataLabelNamespace = this.locator('[data-label="Namespace"]');
  private readonly _projectFilterButton = this.locator('#filter-toolbar').locator('button', {
    hasText: 'Project',
  });
  private readonly _roleMenuitem = this.locator('[role="menuitem"]');
  protected override readonly _row = this.locator(
    '[data-test-rows="resource-row"], .kubevirt-table tbody tr, [class*="c-table__tr"]:not([class*="control-row"])',
  );
  readonly createForms: BootableVolumesCreateFormsComponent;
  readonly rowActions: BootableVolumesRowActionsComponent;
  private readonly uploadToast: UploadProgressToastComponent;

  constructor(page: Page) {
    super(page);
    this.createForms = new BootableVolumesCreateFormsComponent(page);
    this.rowActions = new BootableVolumesRowActionsComponent(page);
    this.uploadToast = new UploadProgressToastComponent(page);
  }

  async addAnnotationInEditAnnotationsModalAndSave(
    annotationKey: string,
    annotationValue: string,
  ): Promise<void> {
    return this.rowActions.addAnnotationInEditAnnotationsModalAndSave(
      annotationKey,
      annotationValue,
    );
  }

  async addLabelInEditLabelsModalAndSave(labelTag: string): Promise<void> {
    return this.rowActions.addLabelInEditLabelsModalAndSave(labelTag);
  }

  async applyRowFilter(filterValue: string): Promise<void> {
    await this.openRowFilterDropdown();
    await this.filterToolbar.toggleRowFilter(filterValue, true);
    await this.closeRowFilterDropdown();
    await this.filterToolbar.waitForFilterApplied();
  }

  async cancelManageSourceModal(): Promise<void> {
    return this.rowActions.cancelManageSourceModal();
  }

  async cancelUploadToRegistryModal(): Promise<void> {
    return this.rowActions.cancelUploadToRegistryModal();
  }

  async checkDeletePvcCheckbox(): Promise<void> {
    return this.rowActions.checkDeletePvcCheckbox();
  }

  async clearAllFilters(): Promise<void> {
    await this.filterToolbar.clearAllFilters();
  }

  async clickAbortUpload(fileName?: string): Promise<void> {
    return this.uploadToast.clickAbortUpload(fileName);
  }

  override async clickCreateAndSelectOption(option: 'With form' | 'With YAML') {
    const optionSelectors = {
      'With form': 'button[role="menuitem"]:has-text("With form")',
      'With YAML': 'button[role="menuitem"]:has-text("With YAML")',
    };
    await super.clickCreateAndSelectOption(this.testId('item-create'), optionSelectors[option]);
  }

  async clickManageColumnsAndVerifyNamespaceAndClusterInModal(): Promise<boolean> {
    try {
      const btn = this.testId('manage-columns');
      await btn.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
      await btn.click();
      const nsVis = await this.locator('#table-column-management-item-namespace')
        .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
        .catch(() => false);
      const clVis = await this.locator('#table-column-management-item-cluster')
        .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
        .catch(() => false);
      return nsVis && clVis;
    } catch {
      return false;
    }
  }

  async clickRowActionDelete(volumeName: string): Promise<void> {
    return this.rowActions.clickRowActionDelete(volumeName);
  }

  async clickRowActionEditAnnotations(volumeName: string): Promise<void> {
    return this.rowActions.clickRowActionEditAnnotations(volumeName);
  }

  async clickRowActionEditLabels(volumeName: string): Promise<void> {
    return this.rowActions.clickRowActionEditLabels(volumeName);
  }

  async clickRowActionManageSource(volumeName: string): Promise<void> {
    return this.rowActions.clickRowActionManageSource(volumeName);
  }

  async clickRowActionUploadToRegistry(volumeName: string): Promise<void> {
    return this.rowActions.clickRowActionUploadToRegistry(volumeName);
  }

  /** Clicks "Upload to registry" in an already-open kebab menu (see isUploadToRegistryActionDisabled). */
  async clickOpenUploadToRegistryAction(): Promise<void> {
    return this.rowActions.clickOpenUploadToRegistryAction();
  }

  async clickSaveInDeleteModal(): Promise<void> {
    return this.rowActions.clickSaveInDeleteModal();
  }

  async clickSaveInUploadToRegistryModal(): Promise<void> {
    return this.rowActions.clickSaveInUploadToRegistryModal();
  }

  async clickVolumeNameToGoToDetail(volumeName: string): Promise<void> {
    return this.rowActions.clickVolumeNameToGoToDetail(volumeName);
  }

  async clickVolumeNameToGoToDetailWithRetry(volumeName: string, namespace: string): Promise<void> {
    try {
      await this.clickVolumeNameToGoToDetail(volumeName);
    } catch {
      await this.navigateToBootableVolumesForNamespaceWithRetry(namespace);
      await this.ensureDataVolumeRowVisibleWithReNav(volumeName, namespace);
      await this.clickVolumeNameToGoToDetail(volumeName);
    }
  }

  async closeFilterLabelGroup(): Promise<void> {
    await this._closeFilterLabelGroup.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this._closeFilterLabelGroup.click();
  }

  async closeRowFilterDropdown(): Promise<void> {
    const toggle = this.testId('filter-dropdown-toggle');
    await toggle.click();
  }

  async ensureDataVolumeRowVisibleWithReNav(
    volumeName: string,
    namespace: string,
    rowTimeout: number = TestTimeouts.DEFAULT,
  ): Promise<boolean> {
    let visible = await this.verifyDataVolumeRowVisible(volumeName, rowTimeout);
    if (!visible) {
      await this.navigateToBootableVolumesForNamespaceWithRetry(namespace);
      visible = await this.verifyDataVolumeRowVisible(volumeName, rowTimeout);
    }
    return visible;
  }

  async executeRowActionWithRetry(
    namespace: string,
    volumeName: string,
    action: () => Promise<void>,
  ): Promise<void> {
    try {
      await action();
    } catch {
      await this.navigateToBootableVolumesForNamespaceWithRetry(namespace);
      await this.ensureDataVolumeRowVisibleWithReNav(volumeName, namespace);
      await action();
    }
  }

  async expectAbortedUploadToastVisible(fileName?: string, timeout?: number): Promise<void> {
    return this.uploadToast.expectAbortedToastVisible(fileName, timeout);
  }

  async expectSuccessUploadToastWithLink(linkLabel?: string, timeout?: number): Promise<void> {
    return this.uploadToast.expectSuccessToastWithLink(linkLabel, timeout);
  }

  async expectUploadingOrTerminalToastVisible(
    fileName?: string,
    timeout?: number,
  ): Promise<'uploading' | 'success' | 'error' | 'aborted'> {
    return this.uploadToast.expectUploadingOrTerminalToastVisible(fileName, timeout);
  }

  async expectUploadingToastVisible(fileName?: string, timeout?: number): Promise<void> {
    return this.uploadToast.expectUploadingToastVisible(fileName, timeout);
  }

  async expectErrorUploadToastVisible(fileName?: string, timeout?: number): Promise<void> {
    return this.uploadToast.expectErrorToastVisible(fileName, timeout);
  }

  async cancelAddVolumeWizard(): Promise<void> {
    const cancel = this._addVolumeDialog.getByTestId('cancel-button');
    await cancel.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(cancel);

    // Dirty form / filled volume name opens ExitWizardModal confirmation
    const exitWithoutSaving = this.page.getByRole('button', { name: 'Exit without saving' });
    if (
      await exitWithoutSaving
        .isVisible({ timeout: TestTimeouts.UI_DELAY_MEDIUM })
        .catch(() => false)
    ) {
      await this.robustClick(exitWithoutSaving);
    }

    await this._addVolumeDialog
      .waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ACTION_COMPLETE })
      .catch(() => undefined);
  }

  async clickWizardNext(): Promise<void> {
    const next = this._addVolumeDialog.getByTestId('wizard-next-button');
    await next.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await this.robustClick(next);
  }

  async isAddVolumeWizardVisible(timeout = TestTimeouts.UI_ELEMENT_VISIBILITY): Promise<boolean> {
    return this._addVolumeDialog
      .waitFor({ state: 'visible', timeout })
      .then(() => true)
      .catch(() => false);
  }

  async isWizardNextDisabled(): Promise<boolean> {
    const next = this._addVolumeDialog.getByTestId('wizard-next-button');
    await next.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return next.isDisabled();
  }

  async fillWizardVolumeName(volumeName: string): Promise<void> {
    const input = this._addVolumeDialog.getByTestId('volume-name');
    await input.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await input.fill(volumeName);
  }

  async fillCreateBootableVolumeFormAndSave(
    volumeName: string,
    imageFilePath: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    return this.createForms.fillCreateBootableVolumeFormAndSave(volumeName, imageFilePath, options);
  }

  async fillCreateBootableVolumeFormFromExistingAndSave(
    volumeName: string,
    existingVolumeName: string,
    projectNamespace: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    return this.createForms.fillCreateBootableVolumeFormFromExistingAndSave(
      volumeName,
      existingVolumeName,
      projectNamespace,
      options,
    );
  }

  async fillCreateBootableVolumeFormFromFirstSnapshotInNamespaceAndSave(
    volumeName: string,
    projectNamespace: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    return this.createForms.fillCreateBootableVolumeFormFromFirstSnapshotInNamespaceAndSave(
      volumeName,
      projectNamespace,
      options,
    );
  }

  async fillCreateBootableVolumeFormFromHttpAndSave(
    volumeName: string,
    imageUrl: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    return this.createForms.fillCreateBootableVolumeFormFromHttpAndSave(
      volumeName,
      imageUrl,
      options,
    );
  }

  async fillCreateBootableVolumeFormFromRegistryAndSave(
    volumeName: string,
    registryUrl: string,
    cronExpression: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    return this.createForms.fillCreateBootableVolumeFormFromRegistryAndSave(
      volumeName,
      registryUrl,
      cronExpression,
      options,
    );
  }

  async fillCreateBootableVolumeFormFromSnapshotAndSave(
    volumeName: string,
    snapshotName: string,
    projectNamespace: string,
    options: CreateBootableVolumeFormOptions = {},
  ): Promise<void> {
    return this.createForms.fillCreateBootableVolumeFormFromSnapshotAndSave(
      volumeName,
      snapshotName,
      projectNamespace,
      options,
    );
  }

  async fillManageSourceCronExpression(cron: string): Promise<void> {
    return this.rowActions.fillManageSourceCronExpression(cron);
  }

  async fillManageSourceRegistryUrl(url: string): Promise<void> {
    return this.rowActions.fillManageSourceRegistryUrl(url);
  }

  async fillUploadToRegistryForm(
    registryName: string,
    destination: string,
    username: string,
    password: string,
  ): Promise<void> {
    return this.rowActions.fillUploadToRegistryForm(registryName, destination, username, password);
  }

  async getColumnHeaders(): Promise<string[]> {
    const tableLocator = this.page.locator('.kubevirt-table, [class*="c-table"]').first();
    await tableLocator
      .waitFor({ state: 'visible', timeout: TestTimeouts.DEFAULT })
      .catch(() => undefined);
    const headerLocator = (await tableLocator.isVisible().catch(() => false))
      ? tableLocator.locator('th')
      : this.page.locator('th');
    await headerLocator.first().waitFor({ state: 'visible', timeout: TestTimeouts.DEFAULT });
    const count = await headerLocator.count();
    const texts: string[] = [];
    for (let i = 0; i < count; i++) {
      const text = (await headerLocator.nth(i).textContent())?.trim();
      if (text) texts.push(text);
    }
    return texts;
  }

  async getManageSourceRegistryUrl(): Promise<string> {
    return this.rowActions.getManageSourceRegistryUrl();
  }

  async getRowCountByText(text: RegExp | string): Promise<number> {
    const pattern = text instanceof RegExp ? text : new RegExp(text, 'i');
    return this._row.filter({ hasText: pattern }).count();
  }

  async getUploadToRegistryModalButtonText(): Promise<string> {
    return this.rowActions.getUploadToRegistryModalButtonText();
  }

  /** Tooltip text shown when hovering the disabled "Upload to registry" action. */
  async getUploadToRegistryActionTooltipText(): Promise<string> {
    return this.rowActions.getUploadToRegistryActionTooltipText();
  }
  async getVisibleRowCount(): Promise<number> {
    return this._row.count();
  }
  async isAbortUploadButtonVisible(timeout?: number, fileName?: string): Promise<boolean> {
    return this.uploadToast.isAbortButtonVisible(timeout, fileName);
  }

  async isAnyUploadToastVisible(timeout?: number): Promise<boolean> {
    return this.uploadToast.isAnyUploadToastVisible(timeout);
  }

  async isClusterFilterButtonVisible(
    timeout: number = TestTimeouts.UI_VISIBILITY_QUICK,
  ): Promise<boolean> {
    try {
      await this._clusterFilterButton.waitFor({ state: 'visible', timeout });
      return true;
    } catch {
      return false;
    }
  }
  async isManageSourceModalVisible(timeout?: number): Promise<boolean> {
    return this.rowActions.isManageSourceModalVisible(timeout);
  }
  async isProjectFilterButtonVisible(timeout: number = TestTimeouts.DEFAULT): Promise<boolean> {
    try {
      await this._projectFilterButton.waitFor({ state: 'visible', timeout });
      return true;
    } catch {
      return false;
    }
  }
  async isUploadToRegistryModalButtonDisabled(): Promise<boolean> {
    return this.rowActions.isUploadToRegistryModalButtonDisabled();
  }

  /**
   * Opens the row kebab for the given volume and returns whether the
   * "Upload to registry" action is disabled (lacking export permissions).
   * Leaves the kebab open — call closeKebabMenu() or clickOpenUploadToRegistryAction() next.
   */
  async isUploadToRegistryActionDisabled(volumeName: string): Promise<boolean> {
    return this.rowActions.isUploadToRegistryActionDisabled(volumeName);
  }
  async navigateToBootableVolumesForNamespaceWithRetry(
    namespace: string,
    maxAttempts = 3,
  ): Promise<boolean> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        await this.navigateToNamespaceBootableVolumesViaUI(namespace);
        if (await this.verifyPageLoaded()) return true;
      } catch {
        /* retry */
      }
    }
    return false;
  }
  async navigateToNamespaceBootableVolumesViaUI(namespace: string): Promise<void> {
    await this.clickNavBootableVolumes();
    await this.page.waitForLoadState('domcontentloaded');
    if (!this.page.url().includes(`/ns/${namespace}/`)) {
      await this.switchToNamespace(namespace);
    }
    await this.verifyPageLoaded([], true, TestTimeouts.UI_ELEMENT_VISIBILITY);
  }
  async openClusterFilter(): Promise<void> {
    await this._clusterFilterButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this._clusterFilterButton.click();
  }
  async openProjectFilter(): Promise<void> {
    await this._projectFilterButton.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this._projectFilterButton.click();
  }
  async openRowFilterDropdown(): Promise<void> {
    const toggle = this.testId('filter-dropdown-toggle');
    await toggle.waitFor({ state: 'visible', timeout: TestTimeouts.NAVIGATION });
    await this.robustClick(toggle);
    await this.locator('[data-test-row-filter]').first().waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }
  async reloadAndWaitForTable(timeout = TestTimeouts.NAVIGATION): Promise<boolean> {
    await this.reloadPage();
    return this.waitForTableData(timeout);
  }
  async saveManageSourceModal(): Promise<void> {
    return this.rowActions.saveManageSourceModal();
  }
  async selectClusterInFilterMenu(clusterName: string): Promise<void> {
    const menuitem = this._roleMenuitem.filter({ hasText: clusterName }).first();
    await menuitem.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await menuitem.click();
  }
  async selectNamespaceInFilterMenu(
    namespaceName: string,
    options?: { force?: boolean },
  ): Promise<void> {
    const menuitem = this._roleMenuitem.filter({ hasText: namespaceName }).first();
    if (options?.force) {
      await menuitem.click({ force: true });
    } else {
      await menuitem.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
      await menuitem.click();
    }
  }
  async selectRowFilter(filterValue: string): Promise<void> {
    const option = this.locator(`[data-test-row-filter="${filterValue}"]`);
    await option.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    await option.click();
  }
  async selectSourceTypeInAddVolumeModal(
    sourceType: 'URL' | 'Registry' | 'Volume' | 'Volume snapshot' | 'Upload',
  ): Promise<void> {
    await this._addVolumeDialog.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    // Source type lives on the Image source step — advance from Project & volume if needed.
    const sourceTypeSelect = this._addVolumeDialog.getByTestId('source-type-select');
    if (!(await sourceTypeSelect.isVisible().catch(() => false))) {
      const next = this._addVolumeDialog.getByTestId('wizard-next-button');
      await next.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
      await this.robustClick(next);
      await sourceTypeSelect.waitFor({
        state: 'visible',
        timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
      });
    }
    await this.robustClick(sourceTypeSelect);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
    const sourceTypeLocatorMap: Record<string, ReturnType<typeof this.locator>> = {
      Upload: this.testId('use-upload-volume'),
      URL: this.testId('use-http'),
      Registry: this.testId('use-registry'),
      Volume: this.testId('use-existing-volume'),
      'Volume snapshot': this.testId('use-snapshot'),
    };
    const opt = sourceTypeLocatorMap[sourceType];
    await opt.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ACTION_COMPLETE });
    await this.robustClick(opt);
    await this.page.waitForTimeout(TestTimeouts.UI_DELAY_MEDIUM);
  }
  async setManageSourceAllowAutoUpdate(enable: boolean): Promise<void> {
    return this.rowActions.setManageSourceAllowAutoUpdate(enable);
  }
  async verifyAnnotationsCountTextOnDetailPage(expectedText: string): Promise<boolean> {
    return this.rowActions.verifyAnnotationsCountTextOnDetailPage(expectedText);
  }
  async verifyAtLeastOneClusterIdentifierVisible(clusterNames: string[]): Promise<boolean> {
    if (clusterNames.length === 0) return true;
    const t = TestTimeouts.UI_DELAY_MEDIUM;
    try {
      if (
        await this.testId('local-cluster')
          .isVisible({ timeout: t })
          .catch(() => false)
      )
        return true;
      for (const name of clusterNames) {
        if (
          await this._dataLabelCluster
            .filter({ hasText: name })
            .first()
            .isVisible({ timeout: t })
            .catch(() => false)
        )
          return true;
        const byId = this.testId(name);
        if (
          (await byId.count()) > 0 &&
          (await byId
            .first()
            .isVisible({ timeout: t })
            .catch(() => false))
        )
          return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async verifyAtLeastOneNamespaceIdentifierVisible(namespaceNames: string[]): Promise<boolean> {
    if (namespaceNames.length === 0) return true;
    const t = TestTimeouts.UI_DELAY_MEDIUM;
    try {
      if (
        await this.testId('openshift-virtualization-os-images')
          .isVisible({ timeout: t })
          .catch(() => false)
      )
        return true;
      for (const name of namespaceNames) {
        if (
          await this._dataLabelNamespace
            .filter({ hasText: name })
            .first()
            .isVisible({ timeout: t })
            .catch(() => false)
        )
          return true;
        const byId = this.testId(name);
        if (
          (await byId.count()) > 0 &&
          (await byId
            .first()
            .isVisible({ timeout: t })
            .catch(() => false))
        )
          return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async verifyBootableVolumeDoesNotExist(volumeName: string, timeout = 60000): Promise<boolean> {
    if (!(await this.waitForTableData(timeout))) return false;

    const volumeRow = this.locator('tbody tr').filter({ hasText: volumeName }).first();
    return volumeRow
      .waitFor({ state: 'hidden', timeout })
      .then(() => true)
      .catch(() => false);
  }

  async verifyBootableVolumeExistsInList(volumeName: string, timeout = 10000): Promise<boolean> {
    try {
      const row = this.locator(`tr:has-text("${volumeName}")`);
      await row.waitFor({ state: 'visible', timeout });
      return await row.isVisible();
    } catch {
      return false;
    }
  }

  async verifyClusterAndProjectFilterButtonsVisible(): Promise<boolean> {
    try {
      await this.locator('#filter-toolbar').waitFor({
        state: 'visible',
        timeout: TestTimeouts.DEFAULT,
      });
      await this._projectFilterButton.waitFor({ state: 'visible', timeout: TestTimeouts.DEFAULT });
      await this._clusterFilterButton.waitFor({ state: 'visible', timeout: TestTimeouts.DEFAULT });
      return true;
    } catch {
      return false;
    }
  }

  async verifyClusterColumnHeaderVisible(): Promise<boolean> {
    try {
      await this._dataLabelCluster.waitFor({ state: 'visible', timeout: TestTimeouts.DEFAULT });
      return true;
    } catch {
      return false;
    }
  }

  async verifyDataVolumeRowVisible(
    volumeName: string,
    timeout = TestTimeouts.DEFAULT,
  ): Promise<boolean> {
    try {
      const byTestId = this.testId(volumeName);
      const byLink = this.locator(`table tbody tr`).filter({
        has: this.page.locator(`a:has-text("${volumeName}")`),
      });
      const row = byTestId.or(byLink).first();
      await row.waitFor({ state: 'visible', timeout });
      return await row.isVisible();
    } catch {
      return false;
    }
  }

  async verifyFormCreatedVolumeRowVisible(timeout = 10000): Promise<boolean> {
    try {
      const row = this.locator(
        '[data-test^="pw-bv-form-"], [data-test^="pw-bv-registry-"], [data-test^="pw-bv-http-"]',
      );
      await row.first().waitFor({ state: 'visible', timeout });
      return await row.first().isVisible();
    } catch {
      return false;
    }
  }

  async verifyLabelVisibleOnDetailPage(expectedLabelText: string): Promise<boolean> {
    return this.rowActions.verifyLabelVisibleOnDetailPage(expectedLabelText);
  }

  async verifyNamespaceColumnHeaderVisible(): Promise<boolean> {
    try {
      await this._dataLabelNamespace.waitFor({ state: 'visible', timeout: TestTimeouts.DEFAULT });
      return true;
    } catch {
      return false;
    }
  }

  override async verifyPageLoaded(
    indicatorSelectors: string[] = [],
    _includeCreateButton = true,
    timeout = 10000,
  ): Promise<boolean> {
    try {
      await this.waitForLoadingComplete(Math.min(timeout / 2, TestTimeouts.UI_DELAY_MEDIUM));
      const tableLocator = this.locator('.kubevirt-table, [class*="c-table"]').first();
      const createButton = this.testId('item-create');
      let pageIndicator = tableLocator.or(createButton);
      if (indicatorSelectors.length > 0) {
        for (const name of indicatorSelectors) {
          pageIndicator = pageIndicator.or(this.locator(`td, tr`, { hasText: name }));
        }
      }
      await pageIndicator.first().waitFor({ state: 'visible', timeout });
      return await pageIndicator
        .first()
        .isVisible()
        .catch(() => false);
    } catch {
      return false;
    }
  }

  async verifySearchFilterVisible(): Promise<boolean> {
    try {
      await this.testId('item-filter').waitFor({
        state: 'visible',
        timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
      });
      return true;
    } catch {
      return false;
    }
  }

  async verifyUploadToRegistryFormFieldsVisible(): Promise<boolean> {
    return this.rowActions.verifyUploadToRegistryFormFieldsVisible();
  }

  async waitForClusterFilterApplied(): Promise<void> {
    await this._closeFilterLabelGroup.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this.page.waitForTimeout(3000);
  }

  async waitForTableData(timeout = TestTimeouts.NAVIGATION): Promise<boolean> {
    await this.waitForLoadingComplete(timeout);

    const loadedTableState = this.page
      .getByRole('table', { name: 'Bootable volumes table' })
      .or(this.page.getByText("You don't have any bootable volumes yet", { exact: true }))
      .or(this.page.getByText('No results match the current filters', { exact: true }));

    return loadedTableState
      .first()
      .waitFor({ state: 'visible', timeout })
      .then(() => true)
      .catch(() => false);
  }
}
