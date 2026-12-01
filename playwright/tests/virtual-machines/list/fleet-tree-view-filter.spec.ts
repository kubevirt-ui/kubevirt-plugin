import {
  ACM_FEATURE,
  ACM_TAG,
  ADMIN_ONLY_TAG,
  GATING_TAG,
  VM_SEARCH_TAG,
} from '@/data-models/allure-constants';
import { ROUTE_VIRTUAL_MACHINES_LIST_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/vm-search-fixture';
import type VirtualMachinesPage from '@/page-objects/vm/virtual-machines-page';
import { EnvVariables } from '@/utils/env-variables';
import { TestTimeouts } from '@/utils/test-config';

const SUITE = 'Fleet tree view filter';

const clusterParams = (url: string): string[] => new URL(url).searchParams.getAll('cluster');

type ClusterParamCountAssertion = 'toBe' | 'toBeGreaterThanOrEqual';

const expectClusterParamsInUrl = async (
  vmListPage: VirtualMachinesPage,
  expectedCount: number,
  assertion: ClusterParamCountAssertion,
): Promise<string[]> => {
  const poll = expect.poll(() => clusterParams(vmListPage.page.url()).length, {
    timeout: TestTimeouts.UI_ELEMENT_VISIBILITY,
  });

  await poll[assertion](expectedCount);

  const clustersInUrl = clusterParams(vmListPage.page.url());
  const message = `cluster= count in URL (got: ${clustersInUrl?.join(', ') || 'none'})`;
  expect.soft(clustersInUrl?.length, message)[assertion](expectedCount);

  return clustersInUrl;
};

const expectClustersMatchFilterChips = async (
  vmListPage: VirtualMachinesPage,
  clustersInUrl: string[],
  expectedCount: number,
  assertion: ClusterParamCountAssertion,
): Promise<void> => {
  const chips = await vmListPage.getFilterChipTexts();
  const clustersInChips = clustersInUrl.filter((cluster) =>
    chips.some((chip) => chip.includes(cluster)),
  );
  const message = `Cluster chips should match URL clusters (URL: ${clustersInUrl.join(', ')}; chips: ${chips.join(', ')})`;

  expect.soft(clustersInChips.length, message)[assertion](expectedCount);
};

test.describe(
  SUITE,
  { tag: [ROUTE_VIRTUAL_MACHINES_LIST_TAG, GATING_TAG, ACM_TAG, VM_SEARCH_TAG] },
  () => {
    test.beforeEach(async ({ vmListPage }) => {
      test.skip(!EnvVariables.onAcm, 'Requires ON_ACM=1 and a fleet (ACM) test cluster');
      await vmListPage.navigateToFleetVirtualizationVmList();
    });

    test('clicking a cluster set in the tree applies multiple Cluster filters', async ({
      vmListPage,
      utils,
    }) => {
      await utils.withAllure({
        suite: SUITE,
        feature: ACM_FEATURE,
        tags: [GATING_TAG, ACM_TAG, VM_SEARCH_TAG, ADMIN_ONLY_TAG],
      });

      test.skip(
        !(await vmListPage.hasClusterSetInTree()),
        'Requires at least one cluster set in the fleet tree',
      );

      await test.step('Click cluster set and verify multiple Cluster filters in URL and chips', async () => {
        await vmListPage.clickClusterSetInTree();

        const clustersInUrl = await expectClusterParamsInUrl(
          vmListPage,
          1,
          'toBeGreaterThanOrEqual',
        );
        await expectClustersMatchFilterChips(
          vmListPage,
          clustersInUrl,
          1,
          'toBeGreaterThanOrEqual',
        );
      });

      await test.step('Click Local cluster and verify a single Cluster scope in the toolbar', async () => {
        await vmListPage.clickLocalClusterInTree();
        await vmListPage.waitForTreeViewReady();

        const clustersInUrl = await expectClusterParamsInUrl(vmListPage, 1, 'toBe');
        await expectClustersMatchFilterChips(vmListPage, clustersInUrl, 1, 'toBe');

        const chips = await vmListPage.getFilterChipTexts();
        expect
          .soft(
            chips.some((chip) => chip.includes(clustersInUrl[0])),
            `Cluster chip should include "${clustersInUrl[0]}" (chips: ${chips.join(', ')})`,
          )
          .toBe(true);
      });
    });
  },
);
