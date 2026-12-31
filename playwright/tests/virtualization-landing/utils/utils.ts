import RequestContextClient from '@/clients/request-context-client';
import NavigationComponent from '@/components/shared/navigation-component';
import { USER_PREFERENCES_URL_FRAGMENT } from '@/utils/kubevirt-user-preferences';
import { getKubevirtUserPreference, setKubevirtUserPreference } from '@/utils/test-setup-helpers';
import { SECOND, TestTimeouts } from '@/utils/test-config';
import { expect, Page } from '@playwright/test';

export const SUITE = 'Welcome Modal';
const WELCOME_MODAL_LOCATOR = '[data-test="welcome-modal"]';
const WELCOME_MODAL_CHECKBOX_LOCATOR = '[id="welcome-modal-checkbox"]';
export const CLOSE_BUTTON_LOCATOR = '[aria-label="Welcome modal"] .pf-v6-c-modal-box__close button';
export const ONBOARDING_POPOVER_LOCATOR = '[data-test="onboarding-popover"]';
const TOUR_STEP_COUNTER_LOCATOR = '[data-test="tour-step-counter"]';
const TOUR_HEADER_LOCATOR = '[data-test="tour-popover-header"]';
const TOUR_NEXT_BUTTON_LOCATOR = '[data-test="tour-next-btn"]';
const TOUR_STEPS_COUNT = 8;
const TOUR_GUIDE_VM_NAME = 'rhel9-tour-guide';

export const verifyWelcomeModalVisibility = async (
  page: Page,
  expectVisible: boolean,
  timeout = SECOND,
) => {
  const modal = page.locator(WELCOME_MODAL_LOCATOR);
  if (expectVisible) {
    await modal.waitFor({ state: 'visible', timeout });
    expect(await modal.isVisible(), 'Welcome modal should be visible').toBe(true);
    return;
  }

  // Give the page time to open the modal if the session gate failed.
  await page.waitForTimeout(timeout);
  expect(await modal.isVisible(), 'Welcome modal should stay hidden').toBe(false);
};

export const resetUserSettings = async (apiClient: RequestContextClient) => {
  const quickStart = await getKubevirtUserPreference<{ dontShowWelcomeModal?: boolean }>(
    apiClient,
    'quickStart',
  );

  // Nothing stored yet: the plugin defaults (welcome modal visible) already apply
  if (quickStart === undefined) return;

  await setKubevirtUserPreference(apiClient, 'quickStart', {
    ...quickStart,
    dontShowWelcomeModal: false,
    tourStepsSeen: [],
  });
};

export const getTourTotalSteps = async (page: Page): Promise<number> => {
  const stepCounter = page.locator(TOUR_STEP_COUNTER_LOCATOR);
  await stepCounter.waitFor({ state: 'visible', timeout: SECOND });
  const text = (await stepCounter.textContent()) ?? '';
  const match = text.match(/\/(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
};

export const enterVirtualMachinesPage = async (
  page: Page,
  nav: NavigationComponent,
  expectVisible: boolean,
) => {
  await nav.clickNavVirtualMachines();
  await page.waitForLoadState('load');
  await verifyWelcomeModalVisibility(page, expectVisible, TestTimeouts.DEFAULT);
};

export const checkIfModalIsVisibleAfterCheckboxClick = async (page: Page) => {
  const patchPromise = page.waitForResponse(
    (resp) =>
      resp.url().includes(USER_PREFERENCES_URL_FRAGMENT) &&
      (resp.request().method() === 'PATCH' || resp.request().method() === 'PUT') &&
      resp.status() >= 200 &&
      resp.status() < 300,
    { timeout: TestTimeouts.SHORT_WAIT },
  );

  await page.locator(WELCOME_MODAL_CHECKBOX_LOCATOR).click({ force: true });

  const patchResponse = await patchPromise.catch(() => null);
  expect(
    patchResponse,
    'User settings should be patched with dontShowWelcomeModal: true',
  ).not.toBeNull();

  await verifyWelcomeModalVisibility(page, true);
};

export const assertVirtualMachinesUsableDuringTour = async (page: Page) => {
  await page
    .locator('[data-test="tour-popover"]')
    .waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });

  const crashed = await page
    .getByTestId('error-boundary')
    .or(page.locator('text=Something wrong happened'))
    .first()
    .isVisible({ timeout: TestTimeouts.UI_STABILIZE })
    .catch(() => false);
  expect(
    crashed,
    'VirtualMachines should not show an error boundary while the tour is running',
  ).toBe(false);

  expect(
    await page.locator('.pf-v6-c-tree-view').isVisible(),
    'VM tree should be visible during the tour',
  ).toBe(true);

  await expect
    .poll(
      () =>
        page
          .locator('.pf-v6-c-tree-view__node')
          .filter({ hasText: TOUR_GUIDE_VM_NAME })
          .isVisible()
          .catch(() => false),
      {
        message: `Tour guide VM ${TOUR_GUIDE_VM_NAME} should appear in the tree`,
        timeout: TestTimeouts.ELEMENT_WAIT,
      },
    )
    .toBe(true);

  expect(
    await page.getByTestId('overview-tab').isVisible(),
    'Overview tab should be present during the tour',
  ).toBe(true);
  expect(
    await page.getByTestId('vm-list-tab').isVisible(),
    'Virtual machines tab should be present during the tour',
  ).toBe(true);
};

export const tourStepsTest = async (page: Page) => {
  // Wait for the tour popover to appear (Joyride needs target elements to be in DOM)
  await page
    .locator('[data-test="tour-popover"]')
    .waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });

  const totalSteps = await getTourTotalSteps(page);
  expect(totalSteps, 'Tour should report step count').toBe(TOUR_STEPS_COUNT);

  const tourHeader = page.locator(TOUR_HEADER_LOCATOR);
  const nextButton = page.locator(TOUR_NEXT_BUTTON_LOCATOR);
  const stepTitles: string[] = [];

  for (let i = 0; i < totalSteps; i++) {
    await tourHeader.waitFor({ state: 'visible', timeout: TestTimeouts.SHORT_WAIT });
    const title = (await tourHeader.textContent())?.trim() ?? '';
    stepTitles.push(title);

    const hasNext = await nextButton.isVisible().catch(() => false);
    if (hasNext) {
      await nextButton.click();
      await page.waitForTimeout(SECOND);
    }
  }

  expect(stepTitles.length, `Tour should have ${totalSteps} steps`).toBe(totalSteps);

  const okayButton = page.locator('[data-test="tour-next-btn"]:has-text("Okay, got it!")');
  if (await okayButton.isVisible().catch(() => false)) {
    await okayButton.click();
    await page.waitForTimeout(SECOND);
  }
};

export const expendSidebarIfCollapsed = async (page: Page) => {
  const sidebar = page.locator('.pf-v6-c-page__sidebar');
  const isCollapsed = await sidebar
    .evaluate((el) => el.classList.contains('pf-m-collapsed'))
    .catch(() => false);
  if (isCollapsed) {
    const navToggle = page.locator(
      '#nav-toggle, button.pf-v6-c-masthead__toggle, .pf-v6-c-masthead__toggle button',
    );
    await navToggle.first().click();
    await page.waitForTimeout(500);
  }
};
