import { ConsoleRoutes } from '@/utils/console-routes';
import { TestTimeouts } from '@/utils/test-config';
import type { Page } from '@playwright/test';

import PageCommons from '../page-commons';

export type ComputeMigrationsOverviewKind = 'empty' | 'error' | 'populated';

export type ComputeMigrationsOverviewState = {
  bulkRerunVisible: boolean;
  kind: ComputeMigrationsOverviewKind;
  tableVisible: boolean;
};

export default class ComputeMigrationsPage extends PageCommons {
  private readonly _bulkRerun = this.testId('migrations-bulk-rerun');
  private readonly _card = this.testId('kv-monitoring-card');
  private readonly _emptyHint = this._card.getByText(
    'Migrate a VirtualMachine to a different Node or change the selected time range.',
  );
  private readonly _emptyState = this._card.getByText('No results found');
  private readonly _errorAlert = this._card.getByText('An error occurred');
  private readonly _header = this.locator('.migrations-page__sticky-header');
  private readonly _heading = this.page.getByRole('heading', {
    level: 1,
    name: 'Compute migrations',
  });
  // Header wins over aria-label, so the dialog name is "Live migration settings".
  private readonly _limitsDialog = this.page.getByRole('dialog', {
    name: 'Live migration settings',
  });
  private readonly _overviewBody = this._emptyState
    .or(this._card.getByText('Resources', { exact: true }))
    .or(this._errorAlert);
  private readonly _overviewToggle = this.page.getByRole('button', {
    name: 'Toggle compute migration overview',
  });
  private readonly _settingsHelp = this.testId('migrations-live-migration-settings-help');
  private readonly _settingsLink = this.testId('migrations-live-migration-settings-link');
  private readonly _table = this.testId('migrations-table');

  constructor(page: Page) {
    super(page);
  }

  async closeLiveMigrationLimitsPopover(): Promise<void> {
    if (!(await this._limitsDialog.isVisible().catch(() => false))) return;
    await this.page.keyboard.press('Escape');
    const hidden = await this._limitsDialog
      .waitFor({ state: 'hidden', timeout: TestTimeouts.SHORT_WAIT })
      .then(() => true)
      .catch(() => false);
    if (hidden) return;
    await this.robustClick(this._settingsHelp);
    await this._limitsDialog.waitFor({ state: 'hidden', timeout: TestTimeouts.SHORT_WAIT });
  }

  async collapseOverview(): Promise<void> {
    await this.setOverviewExpanded(false);
  }

  async expandOverview(): Promise<void> {
    await this.setOverviewExpanded(true);
  }

  async getDurationLabel(): Promise<string> {
    const toggle = this._header.getByRole('button', { name: /Last / });
    await toggle.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return ((await toggle.innerText()) ?? '').replace(/\s+/g, ' ').trim();
  }

  async getOverviewState(): Promise<ComputeMigrationsOverviewState> {
    await this._overviewBody.first().waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });

    const tableVisible = await this._table.isVisible().catch(() => false);
    const bulkRerunVisible = await this._bulkRerun.isVisible().catch(() => false);
    if (tableVisible) {
      return { bulkRerunVisible, kind: 'populated', tableVisible };
    }
    if (await this._emptyState.isVisible().catch(() => false)) {
      return { bulkRerunVisible, kind: 'empty', tableVisible: false };
    }
    if (await this._errorAlert.isVisible().catch(() => false)) {
      return { bulkRerunVisible, kind: 'error', tableVisible: false };
    }

    throw new Error('Compute migrations overview did not show charts, an empty state, or an error');
  }

  async isEmptyStateHintVisible(): Promise<boolean> {
    return this._emptyHint.isVisible().catch(() => false);
  }

  async isHeadingVisible(): Promise<boolean> {
    return this._heading.isVisible().catch(() => false);
  }

  async isOnComputeMigrationsRoute(): Promise<boolean> {
    return /\/virtualization-migrations(?:[/?#]|$)/i.test(this.page.url());
  }

  async isOnLiveMigrationSettings(): Promise<boolean> {
    return /virtualization-settings\/cluster#live-migration/.test(this.page.url());
  }

  async isOverviewBodyHidden(): Promise<boolean> {
    return this._overviewBody
      .first()
      .waitFor({ state: 'hidden', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .then(() => true)
      .catch(() => false);
  }

  async isOverviewBodyVisible(): Promise<boolean> {
    return this._overviewBody
      .first()
      .waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY })
      .then(() => true)
      .catch(() => false);
  }

  async isVirtualizationBreadcrumbVisible(): Promise<boolean> {
    return this._header
      .getByRole('link', { name: 'Virtualization' })
      .isVisible()
      .catch(() => false);
  }

  async isVmNameColumnVisible(): Promise<boolean> {
    return this.page
      .getByRole('columnheader', { name: 'VirtualMachine name' })
      .isVisible()
      .catch(() => false);
  }

  async navigateToComputeMigrationsViaUI(): Promise<void> {
    await this.navigateViaSidebarWithFallback(
      () => this.clickNavComputeMigrations(),
      () => this.goTo(ConsoleRoutes.virtualizationMigrations()),
    );
    await this.page.waitForLoadState('domcontentloaded');
    await this._heading.waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
  }

  async openLiveMigrationLimitsPopover(): Promise<string> {
    await this.robustClick(this._settingsHelp);
    await this._limitsDialog.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    await this._limitsDialog
      .getByText(/Max\. running migrations per cluster|Live migration limits are not available\./)
      .waitFor({ state: 'visible', timeout: TestTimeouts.UI_ELEMENT_VISIBILITY });
    return ((await this._limitsDialog.innerText()) ?? '').replace(/\s+/g, ' ').trim();
  }

  async openLiveMigrationSettings(): Promise<void> {
    await this.robustClick(this._settingsLink);
    await this.page.waitForURL(/virtualization-settings\/cluster#live-migration/, {
      timeout: TestTimeouts.UI_DELAY_LONG,
    });
  }

  /**
   * PatternFly's card toggle has an aria-label and no aria-expanded.
   * Expanded state is the `pf-m-expanded` class on the card.
   */
  private async isOverviewCardExpanded(): Promise<boolean> {
    const className = (await this._card.getAttribute('class')) ?? '';
    return className.split(/\s+/).includes('pf-m-expanded');
  }

  private async setOverviewExpanded(expanded: boolean): Promise<void> {
    await this._overviewToggle.waitFor({
      state: 'visible',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
    if ((await this.isOverviewCardExpanded()) === expanded) return;
    await this.robustClick(this._overviewToggle);

    const expandedCard = this.page.locator('[data-test="kv-monitoring-card"].pf-m-expanded');
    await expandedCard.waitFor({
      state: expanded ? 'visible' : 'hidden',
      timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
    });
  }
}
