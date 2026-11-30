/**
 * VirtualMachine detail — Migrations tab (compute migration history).
 */

import BaseComponent from '@/components/shared/base-component';
import { TestTimeouts } from '@/utils/test-config';
import { waitForCondition } from '@/utils/wait-helpers';
import type { Page } from '@playwright/test';

export default class VirtualMachineDetailMigrationComponent extends BaseComponent {
  private readonly _emptyState = this.page.getByText(
    'No compute migrations found for this VirtualMachine.',
  );
  private readonly _horizontalLinkMigrations = this.testId('horizontal-link-Migrations');
  // ListPageHeader can duplicate the title in the DOM (favorite control); take the first match.
  private readonly _pageTitle = this.page.getByText('Compute migrations', { exact: true }).first();
  private readonly _table = this.page.getByRole('table', {
    name: 'Compute migrations history table',
  });

  constructor(page: Page) {
    super(page);
  }

  async getHistoryStatusText(migrationName: string): Promise<string> {
    return (
      (await this.testId(`migration-history-status-${migrationName}`).innerText())?.trim() ?? ''
    );
  }

  async getHistoryTriggerText(migrationName: string): Promise<string> {
    return (
      (await this.testId(`migration-history-trigger-${migrationName}`).innerText())?.trim() ?? ''
    );
  }

  async isEmptyStateVisible(timeout = TestTimeouts.UI_ELEMENT_VISIBILITY): Promise<boolean> {
    return this._emptyState.isVisible({ timeout }).catch(() => false);
  }

  async isHistoryRowVisible(
    migrationName: string,
    timeout = TestTimeouts.UI_ELEMENT_VISIBILITY,
  ): Promise<boolean> {
    return this.testId(`migration-history-status-${migrationName}`)
      .isVisible({ timeout })
      .catch(() => false);
  }

  async isPageTitleVisible(timeout = TestTimeouts.UI_ELEMENT_VISIBILITY): Promise<boolean> {
    return this._pageTitle.isVisible({ timeout }).catch(() => false);
  }

  async isTableVisible(timeout = TestTimeouts.UI_ELEMENT_VISIBILITY): Promise<boolean> {
    return this._table.isVisible({ timeout }).catch(() => false);
  }

  async navigateToMigration(): Promise<void> {
    const byTestId = this._horizontalLinkMigrations;
    const byHref = this.locator('a[href*="/migration"]').filter({ hasText: 'Migrations' });
    await this.navigateToTab(byTestId.or(byHref).first());
    await this.waitForLoadingComplete(TestTimeouts.UI_DELAY_MEDIUM);
  }

  async waitForEmptyState(timeout = TestTimeouts.ELEMENT_WAIT): Promise<boolean> {
    return waitForCondition(
      () => this.isEmptyStateVisible(TestTimeouts.UI_DELAY_SHORT),
      timeout,
      TestTimeouts.UI_DELAY_MEDIUM,
    );
  }

  async waitForHistoryRow(
    migrationName: string,
    timeout = TestTimeouts.CLUSTER_OPERATION,
  ): Promise<boolean> {
    return waitForCondition(
      () => this.isHistoryRowVisible(migrationName, TestTimeouts.UI_DELAY_SHORT),
      timeout,
      TestTimeouts.UI_DELAY_MEDIUM,
    );
  }

  async waitForHistoryStatus(
    migrationName: string,
    expectedStatus: string,
    timeout = TestTimeouts.CLUSTER_OPERATION,
  ): Promise<boolean> {
    return waitForCondition(
      async () => {
        const visible = await this.isHistoryRowVisible(migrationName, TestTimeouts.UI_DELAY_SHORT);
        if (!visible) {
          return false;
        }
        const text = await this.getHistoryStatusText(migrationName);
        return text.toLowerCase().includes(expectedStatus.toLowerCase());
      },
      timeout,
      TestTimeouts.UI_DELAY_MEDIUM,
    );
  }
}
