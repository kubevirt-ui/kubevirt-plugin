import { dismissConsoleObstructions } from '@/utils/console-modals';
import { ConsoleRoutes } from '@/utils/console-routes';
import { ensureConsoleShellReady } from '@/utils/console-session';
import { EnvVariables } from '@/utils/env-variables';
import { TestTimeouts } from '@/utils/test-config';
import type { Locator, Page } from '@playwright/test';

function perspectiveToggle(page: Page): Locator {
  return page.locator('[data-test-id="perspective-switcher-toggle"]');
}

/** Administrator (pre-4.21) or Core platform (4.21+). */
function isAdminPerspective(label: string): boolean {
  return /administrator|core platform/i.test(label);
}

async function perspectiveToggleLabel(page: Page): Promise<string> {
  return (
    (await perspectiveToggle(page).textContent({ timeout: TestTimeouts.ELEMENT_WAIT })) ?? ''
  ).trim();
}

async function ensureSidebarExpanded(page: Page): Promise<void> {
  const collapsed = page.locator('#page-sidebar.pf-m-collapsed');
  if ((await collapsed.count().catch(() => 0)) > 0) {
    await page
      .getByRole('button', { name: 'Side navigation toggle' })
      .or(page.locator('#nav-toggle, [data-test-id="nav-toggle"]'))
      .first()
      .click({ timeout: TestTimeouts.SHORT_WAIT })
      .catch(() => undefined);
  }
}

async function settlePerspectivePreference(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle', { timeout: TestTimeouts.SHORT_WAIT }).catch(() => {
    // Best-effort wait for debounced user-settings ConfigMap sync
  });
}

function administratorPerspectiveOption(page: Page): Locator {
  return page
    .locator('[data-test-id="perspective-switcher-menu-option"]')
    .filter({ hasText: /Administrator|Core platform/i })
    .or(page.getByRole('menuitem', { name: /^(Administrator|Core platform)$/i }))
    .or(page.getByRole('option', { name: /^(Administrator|Core platform)$/i }))
    .first();
}

async function tryMenuSwitchToAdministrator(page: Page): Promise<boolean> {
  const toggle = perspectiveToggle(page);
  await toggle.click({ force: true, timeout: TestTimeouts.ELEMENT_WAIT });
  const adminOption = administratorPerspectiveOption(page);
  const visible = await adminOption
    .waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT })
    .then(() => true)
    .catch(() => false);
  if (!visible) {
    await page.keyboard.press('Escape').catch(() => undefined);
    return false;
  }
  await adminOption.click({ timeout: TestTimeouts.ELEMENT_WAIT });
  await page
    .waitForFunction(
      () => {
        const el = document.querySelector('[data-test-id="perspective-switcher-toggle"]');
        const text = (el?.textContent ?? '').trim();
        return /administrator|core platform/i.test(text);
      },
      undefined,
      { timeout: TestTimeouts.ELEMENT_WAIT },
    )
    .catch(() => undefined);
  await page.keyboard.press('Escape').catch(() => undefined);
  return isAdminPerspective(await perspectiveToggleLabel(page));
}

/**
 * Console 4.16+ opens htpasswd users in Developer perspective; Virtualization/catalog routes need Administrator.
 */
export async function ensureNonPrivAdministratorPerspective(page: Page): Promise<void> {
  if (!EnvVariables.isNonPrivUser || EnvVariables.isLocalMode) {
    return;
  }

  await dismissConsoleObstructions(page);
  await ensureSidebarExpanded(page);
  const toggle = perspectiveToggle(page);
  await toggle.waitFor({ state: 'visible', timeout: TestTimeouts.CONSOLE_LOGIN });
  if (isAdminPerspective(await perspectiveToggleLabel(page))) {
    return;
  }

  // Prefer in-page menu switch while the console SPA is already loaded (avoids full-page reload).
  if (await tryMenuSwitchToAdministrator(page)) {
    await settlePerspectivePreference(page);
    return;
  }

  const origin = new URL(page.url()).origin;
  // Fallback to URL-driven switch and wait for the console shell to mount again.
  await page.goto(`${origin}${ConsoleRoutes.clusterProjects()}?perspective=admin`, {
    timeout: TestTimeouts.CONSOLE_LOGIN,
    waitUntil: 'domcontentloaded',
  });
  await ensureConsoleShellReady(page, origin);
  await ensureSidebarExpanded(page);
  if (isAdminPerspective(await perspectiveToggleLabel(page))) {
    await settlePerspectivePreference(page);
    return;
  }

  if (await tryMenuSwitchToAdministrator(page)) {
    await settlePerspectivePreference(page);
    return;
  }

  throw new Error(
    `Non-priv console needs Administrator perspective; toggle shows "${await perspectiveToggleLabel(
      page,
    )}"`,
  );
}
