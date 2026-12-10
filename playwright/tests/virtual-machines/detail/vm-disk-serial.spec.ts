import { NON_PRIV_TAG, T1_TAG } from '@/data-models/allure-constants';
import { ROUTE_VIRTUAL_MACHINES_DETAIL_TAG } from '@/data-models/route-tags';
import { expect, test } from '@/fixtures/vm-detail-fixture';
import { TestTimeouts } from '@/utils/test-config';
import { withExampleVm } from '@/utils/with-example-vm';

test.describe(`VM disk serial number ${ROUTE_VIRTUAL_MACHINES_DETAIL_TAG} ${T1_TAG} ${NON_PRIV_TAG}`, () => {
  test('add blank disk with serial, verify in table, then edit serial', async ({
    apiClient,
    testNamespace,
    vmDetailPage,
    vmDetailTabsPage: tabs,
  }) => {
    test.setTimeout(TestTimeouts.TEST_VM_CREATION);

    await withExampleVm(apiClient, testNamespace, async (vmName) => {
      await vmDetailPage.openVm(testNamespace, vmName);
      await tabs.openDisksTab(vmDetailPage);

      test.skip(
        !(await tabs.hasDiskSerialInput()),
        'Disk serial UI not in cluster console plugin (needs CNV-103506 build)',
      );

      const serial = 'TEST-SERIAL-01';
      const diskName = await tabs.addBlankDiskWithSerial(serial, '1');
      expect(diskName, 'Blank disk with serial should be added').toBeTruthy();

      await expect
        .poll(() => tabs.getDiskSerialValue(diskName!), {
          message: `Serial column should show ${serial}`,
          timeout: TestTimeouts.LONG_OPERATION,
        })
        .toBe(serial);

      const updatedSerial = 'UPDATED-SN-02';
      const edited = await tabs.editDiskSerial(diskName!, updatedSerial);
      expect.soft(edited, `Disk ${diskName} serial should be edited`).toBe(true);

      await expect
        .poll(() => tabs.getDiskSerialValue(diskName!), {
          message: `Serial column should show ${updatedSerial}`,
          timeout: TestTimeouts.LONG_OPERATION,
        })
        .toBe(updatedSerial);
    });
  });
});
