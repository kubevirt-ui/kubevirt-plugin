import { load as yamlLoad } from 'js-yaml';

import { T1, T1_TAG, VM_ACTIONS_TAG } from '@/data-models/allure-constants';
import type { KubernetesResource } from '@/data-models/kubernetes-types';
import { ROUTE_VIRTUAL_MACHINES_ACTIONS_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/vm-actions-fixture';

const SUITE = 'VM Edit labels modal';

const createHaltedVm = async (
  apiClient: {
    createVirtualMachine: (namespace: string, payload: KubernetesResource) => Promise<unknown>;
    waitForVmExists: (name: string, namespace: string) => Promise<boolean>;
  },
  utils: {
    VirtualMachineFactory: { create: (options: Record<string, unknown>) => string };
    generateRandomVmName: (prefix: string) => string;
  },
  namespace: string,
  namePrefix: string,
): Promise<string> => {
  const vmName = utils.generateRandomVmName(namePrefix);
  const yaml = utils.VirtualMachineFactory.create({
    name: vmName,
    namespace,
    runStrategy: 'Halted',
    cpuCores: 1,
    memory: '256Mi',
  });
  const payload = yamlLoad(yaml) as KubernetesResource;
  await apiClient.createVirtualMachine(namespace, payload);
  const exists = await apiClient.waitForVmExists(vmName, namespace);
  if (!exists) {
    throw new Error(`VM ${vmName} was not created in ${namespace}`);
  }
  return vmName;
};

const getVmLabel = (vm: KubernetesResource, key: string): string | undefined =>
  vm.metadata?.labels?.[key];

test.describe(
  'Tier1 VM Edit labels',
  { tag: [ROUTE_VIRTUAL_MACHINES_ACTIONS_TAG, T1_TAG, '@tier1-vm-actions', '@CNV-102329'] },
  () => {
    test(
      'Bulk Edit labels opens the row-based modal and applies a label to selected VMs',
      { tag: [ROUTE_VIRTUAL_MACHINES_ACTIONS_TAG, '@nonpriv', '@CNV-102329'] },
      async ({ vmListPage, apiClient, utils }) => {
        await utils.withAllure({
          suite: SUITE,
          feature: T1,
          tags: [T1_TAG, VM_ACTIONS_TAG, '@CNV-102329'],
        });

        const ns = utils.generateTestNamespace('edit-labels-bulk');
        await apiClient.createNamespace(ns);
        await apiClient.waitForNamespaceReady(ns);
        apiClient.trackResource('Namespace', ns);

        const vmOne = await createHaltedVm(apiClient, utils, ns, 'lbl-bulk-a');
        const vmTwo = await createHaltedVm(apiClient, utils, ns, 'lbl-bulk-b');
        apiClient.trackResource('VirtualMachine', vmOne, ns);
        apiClient.trackResource('VirtualMachine', vmTwo, ns);

        const labelKey = utils.generateRandomName('e2e-bulk');
        const labelValue = 'shared';

        await test.step('Navigate to VM list and select both VMs', async () => {
          await vmListPage.navigateToNamespaceVirtualMachinesViaUI(ns);
          await vmListPage.clickVmListTab();
          await vmListPage.waitForVmRowVisible(vmOne);
          await vmListPage.waitForVmRowVisible(vmTwo);
          await vmListPage.selectVmByCheckbox(vmOne);
          await vmListPage.selectVmByCheckbox(vmTwo);
        });

        await test.step('Open bulk Edit labels and assert row-based modal', async () => {
          await vmListPage.clickVmAction('edit-labels');
          await vmListPage.labelsModal.waitForOpen();
          expect(
            await vmListPage.labelsModal.isRowModalVisible(),
            'Bulk Edit labels should open the row-based modal, not the classic tags input',
          ).toBe(true);
        });

        await test.step('Add a shared label and save', async () => {
          await vmListPage.labelsModal.addLabelAndSave(labelKey, labelValue);
        });

        await test.step('Both VMs have the new label via API', async () => {
          await expect
            .poll(
              async () => {
                const first = await apiClient.getVirtualMachine(ns, vmOne);
                const second = await apiClient.getVirtualMachine(ns, vmTwo);
                return (
                  getVmLabel(first as KubernetesResource, labelKey) === labelValue &&
                  getVmLabel(second as KubernetesResource, labelKey) === labelValue
                );
              },
              {
                message: `Both VMs should have label ${labelKey}=${labelValue}`,
                timeout: utils.TestTimeouts.UI_ACTION_COMPLETE,
              },
            )
            .toBe(true);
        });
      },
    );

    test(
      'Single VM kebab Edit labels opens the row-based modal and persists a label',
      { tag: [ROUTE_VIRTUAL_MACHINES_ACTIONS_TAG, '@nonpriv', '@CNV-102329'] },
      async ({ vmListPage, apiClient, utils }) => {
        await utils.withAllure({
          suite: SUITE,
          feature: T1,
          tags: [T1_TAG, VM_ACTIONS_TAG, '@CNV-102329'],
        });

        const ns = utils.generateTestNamespace('edit-labels-row');
        await apiClient.createNamespace(ns);
        await apiClient.waitForNamespaceReady(ns);
        apiClient.trackResource('Namespace', ns);

        const vmName = await createHaltedVm(apiClient, utils, ns, 'lbl-row');
        apiClient.trackResource('VirtualMachine', vmName, ns);

        const labelKey = utils.generateRandomName('e2e-row');
        const labelValue = 'single';

        await test.step('Navigate to VM list', async () => {
          await vmListPage.navigateToNamespaceVirtualMachinesViaUI(ns);
          await vmListPage.clickVmListTab();
          await vmListPage.waitForVmRowVisible(vmName);
        });

        await test.step('Open kebab Edit labels and assert row-based modal', async () => {
          await vmListPage.clickVmRowAction(vmName, 'edit-labels');
          await vmListPage.labelsModal.waitForOpen();
          expect(
            await vmListPage.labelsModal.isRowModalVisible(),
            'Row kebab Edit labels should open the row-based modal, not the classic tags input',
          ).toBe(true);
        });

        await test.step('Add a label and save', async () => {
          await vmListPage.labelsModal.addLabelAndSave(labelKey, labelValue);
        });

        await test.step('VM has the new label via API', async () => {
          await expect
            .poll(
              async () => {
                const vm = await apiClient.getVirtualMachine(ns, vmName);
                return getVmLabel(vm as KubernetesResource, labelKey) === labelValue;
              },
              {
                message: `VM should have label ${labelKey}=${labelValue}`,
                timeout: utils.TestTimeouts.UI_ACTION_COMPLETE,
              },
            )
            .toBe(true);
        });
      },
    );
  },
);
