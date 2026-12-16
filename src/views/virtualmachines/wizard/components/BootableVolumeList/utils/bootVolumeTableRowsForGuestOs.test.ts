import type { BootVolumeTableRow } from '@virtualmachines/wizard/utils/types';

import { pickDefaultBootVolumeTableRow } from './bootVolumeTableRowsForGuestOs';

const rows = [
  { rowKey: 'default', variant: 'default', volume: { metadata: { name: 'win' } } },
  { rowKey: 'virtio', variant: 'virtio', volume: { metadata: { name: 'win' } } },
] as BootVolumeTableRow[];

describe('pickDefaultBootVolumeTableRow', () => {
  it('selects virtio row for Windows guest OS', () => {
    expect(pickDefaultBootVolumeTableRow(rows, { name: 'windows.2k25.64-bit' })).toMatchObject({
      rowKey: 'virtio',
    });
  });

  it('selects first row when virtio is unavailable on Windows', () => {
    expect(pickDefaultBootVolumeTableRow([rows[0]], { name: 'windows.2k25.64-bit' })).toMatchObject(
      { rowKey: 'default' },
    );
  });

  it('selects first row for non-Windows guest OS', () => {
    expect(pickDefaultBootVolumeTableRow(rows, { name: 'rhel.9.64-bit' })).toMatchObject({
      rowKey: 'default',
    });
  });
});
