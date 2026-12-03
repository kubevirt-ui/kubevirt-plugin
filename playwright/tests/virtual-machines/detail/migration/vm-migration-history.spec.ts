import type { KubernetesResource } from '@/data-models/kubernetes-types';
import { ADMIN_ONLY_TAG, T2, T2_TAG, VM_TABS_TAG } from '@/data-models/allure-constants';
import { ROUTE_VIRTUAL_MACHINES_DETAIL_MIGRATION_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/vm-tabs-fixture';
import { setupTestNamespace } from '@/utils/test-setup-helpers';
import { waitForCondition } from '@/utils/wait-helpers';

const SUITE = 'VM Migrations tab history';

const getVmimPhase = (vmim: KubernetesResource | null): string =>
  String((vmim?.status as { phase?: string } | undefined)?.phase ?? '');

// kubevirt_vmi_migration_info (and related migration history metrics) ship in CNV 5.1+.
test.describe.skip(
  SUITE,
  {
    tag: [
      ROUTE_VIRTUAL_MACHINES_DETAIL_MIGRATION_TAG,
      T2_TAG,
      '@tier2-migration-history',
      ADMIN_ONLY_TAG,
    ],
    annotation: {
      type: 'skip',
      description: 'Requires CNV 5.1 for kubevirt_vmi_migration_info metric',
    },
  },
  () => {
    test('Migrations tab shows empty state when VM has no compute migrations', async ({
      apiClient,
      vmListPage,
      vmDetailPage,
      utils,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_EXTENDED);
      await utils.withAllure({
        suite: SUITE,
        feature: T2,
        tags: [T2_TAG, VM_TABS_TAG, 'cnv-88931'],
      });

      const ns = await setupTestNamespace(apiClient, 'mig-hist-empty');
      const vmName = utils.generateRandomVmName('mig-hist-empty');

      await apiClient.createVmFromTemplate(
        utils.TEMPLATE_METADATA_NAMES.FEDORA,
        vmName,
        ns,
        'openshift',
        true,
      );
      apiClient.trackResource('VirtualMachine', vmName, ns);
      await apiClient.waitForVmRunning(vmName, ns, utils.TestTimeouts.VM_BOOTUP);

      await vmListPage.navigateToProjectViaTreeView(ns);
      await vmListPage.clickVmListTab();
      await vmListPage.clickVmByTestId(vmName);

      await test.step('Open Migrations tab', async () => {
        await vmDetailPage.navigateToMigration();
      });

      await test.step('Empty state is shown', async () => {
        const emptyVisible = await vmDetailPage.waitForMigrationHistoryEmptyState(
          utils.TestTimeouts.ELEMENT_WAIT,
        );
        expect(
          emptyVisible,
          'Empty state should say no compute migrations found for this VirtualMachine',
        ).toBe(true);
      });
    });

    test('Migrations tab shows history after a compute migration completes', async ({
      apiClient,
      vmListPage,
      vmDetailPage,
      utils,
    }) => {
      test.setTimeout(utils.TestTimeouts.TEST_EXTENDED);
      await utils.withAllure({
        suite: SUITE,
        feature: T2,
        tags: [T2_TAG, VM_TABS_TAG, 'cnv-88931'],
      });

      const ns = await setupTestNamespace(apiClient, 'mig-hist-row');
      const vmName = utils.generateRandomVmName('mig-hist-row');
      const vmimName = utils.generateRandomName('mig-hist');

      await apiClient.createVmFromTemplate(
        utils.TEMPLATE_METADATA_NAMES.FEDORA,
        vmName,
        ns,
        'openshift',
        true,
      );
      apiClient.trackResource('VirtualMachine', vmName, ns);
      await apiClient.waitForVmRunning(vmName, ns, utils.TestTimeouts.VM_BOOTUP);

      await test.step('Trigger compute migration via VMIM', async () => {
        const created = await apiClient.createVirtualMachineInstanceMigration(ns, {
          apiVersion: 'kubevirt.io/v1',
          kind: 'VirtualMachineInstanceMigration',
          metadata: { name: vmimName, namespace: ns },
          spec: { vmiName: vmName },
        });
        expect(created?.metadata?.name, 'VMIM should be created').toBe(vmimName);
      });

      let terminalPhase = '';
      let migrationCompleted = false;
      await test.step('Wait for VMIM to reach a terminal phase', async () => {
        migrationCompleted = await waitForCondition(
          async () => {
            const vmim = await apiClient.getVirtualMachineInstanceMigration(ns, vmimName);
            const phase = getVmimPhase(vmim);
            if (phase === 'Succeeded' || phase === 'Failed') {
              terminalPhase = phase;
              return true;
            }
            return false;
          },
          utils.TestTimeouts.VM_BOOTUP,
          utils.TestTimeouts.UI_DELAY_MEDIUM,
        );

        test.info().annotations.push({
          type: 'migration-history-phase',
          description: migrationCompleted
            ? `VMIM ${vmimName} finished as ${terminalPhase}`
            : `VMIM ${vmimName} did not reach a terminal phase; asserting history row only`,
        });
      });

      await vmListPage.navigateToProjectViaTreeView(ns);
      await vmListPage.clickVmListTab();
      await vmListPage.clickVmByTestId(vmName);
      await vmDetailPage.navigateToMigration();

      await test.step('History row appears for the migration', async () => {
        const rowVisible = await vmDetailPage.waitForMigrationHistoryRow(
          vmimName,
          utils.TestTimeouts.CLUSTER_OPERATION,
        );
        expect(
          rowVisible,
          `Migration history row for ${vmimName} should appear after Prometheus scrapes kubevirt_vmi_migration_info`,
        ).toBe(true);
      });

      if (migrationCompleted) {
        await test.step('Status and trigger cells match the completed migration', async () => {
          const statusSeen = await vmDetailPage.waitForMigrationHistoryStatus(
            vmimName,
            terminalPhase,
            utils.TestTimeouts.ELEMENT_WAIT,
          );
          expect(statusSeen, `Status cell should show ${terminalPhase}`).toBe(true);

          const statusText = await vmDetailPage.getMigrationHistoryStatusText(vmimName);
          expect.soft(statusText.toLowerCase()).toContain(terminalPhase.toLowerCase());

          const triggerText = await vmDetailPage.getMigrationHistoryTriggerText(vmimName);
          expect.soft(triggerText.toLowerCase()).toContain('user');
        });
      }
    });
  },
);
