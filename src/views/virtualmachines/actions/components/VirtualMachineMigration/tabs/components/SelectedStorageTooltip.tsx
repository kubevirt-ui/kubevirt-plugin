import type { FC, ReactNode } from 'react';
import { useState } from 'react';

import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { getVolumes } from '@kubevirt-utils/resources/vm';
import { Button, ButtonVariant, Tooltip } from '@patternfly/react-core';
import { Table, TableVariant, Td, Th, Thead, Tr } from '@patternfly/react-table';

import { MAX_ROWS_VIEW_MORE } from './constants';

import './selected-storage-tooltip.scss';
import '@kubevirt-utils/styles/tooltip.scss';

type SelectedStorageTooltipProps = {
  children?: ReactNode;
  vms: V1VirtualMachine[];
};

const SelectedStorageTooltip: FC<SelectedStorageTooltipProps> = ({ children, vms }) => {
  const [showMore, setShowMore] = useState(false);

  const { t } = useKubevirtTranslation();

  const rows = vms
    ?.map((vm) => {
      const vmVolumes = getVolumes(vm);

      return vmVolumes?.map((volume) => ({ diskName: volume.name, vmName: getName(vm) }));
    })
    .flat();

  const tooltipContent = (
    <div className="selected-storage-tooltip">
      <div className="selected-storage-tooltip__body">
        <Table borders={false} variant={TableVariant.compact}>
          <Thead>
            <Tr>
              <Th>{t('VirtualMachine')}</Th>
              <Th>{t('Volume name')}</Th>
            </Tr>
          </Thead>
          {rows.slice(0, showMore ? rows.length : MAX_ROWS_VIEW_MORE).map((row) => (
            <Tr key={`${row.vmName}-${row.diskName}`}>
              <Td>{row.vmName}</Td>
              <Td>{row.diskName}</Td>
            </Tr>
          ))}
        </Table>
      </div>

      {rows.length > MAX_ROWS_VIEW_MORE && (
        <Button
          className="pf-m-link--align-left"
          onClick={() => setShowMore((prev) => !prev)}
          variant={ButtonVariant.link}
        >
          {showMore ? t('Hide') : t('View more')}
        </Button>
      )}
    </div>
  );

  return (
    <Tooltip className="rich-tooltip" content={tooltipContent} isContentLeftAligned>
      <span>
        <Button disabled isInline variant={ButtonVariant.link}>
          {children}
        </Button>
      </span>
    </Tooltip>
  );
};

export default SelectedStorageTooltip;
