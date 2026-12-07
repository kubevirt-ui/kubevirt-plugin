import { type FC, useState } from 'react';

import {
  type V1beta1VirtualMachineSnapshot,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import RestoreModal from '@kubevirt-utils/components/SnapshotModal/RestoreModal';
import { timestampFor } from '@kubevirt-utils/components/Timestamp/utils/datetime';
import KebabToggle from '@kubevirt-utils/components/toggles/KebabToggle';
import useCurrentTime from '@kubevirt-utils/hooks/useCurrentTime';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  DescriptionList,
  DescriptionListTermHelpTextButton,
  Dropdown,
  DropdownItem,
  DropdownList,
  Flex,
  Icon,
  Popover,
  PopoverPosition,
} from '@patternfly/react-core';

import { printableVMStatus } from '../../../../../utils/virtualMachineStatuses';
import IndicationLabelList from '../../../snapshots/components/IndicationLabel/IndicationLabelList';
import SnapshotDeleteModal from './component/SnapshotDeleteModal';
import { icon } from './utils/snapshotStatus';

type VirtualMachinesOverviewTabSnapshotsRowProps = {
  snapshot: V1beta1VirtualMachineSnapshot;
  vm: V1VirtualMachine;
};

const VirtualMachinesOverviewTabSnapshotsRow: FC<VirtualMachinesOverviewTabSnapshotsRowProps> = ({
  snapshot,
  vm,
}) => {
  const { t } = useKubevirtTranslation();
  const [isKebabOpen, setIsKebabOpen] = useState(false);
  const { createModal } = useModal();
  const currentTime = useCurrentTime();

  const timestampValue = timestampFor(
    new Date(snapshot?.metadata?.creationTimestamp),
    new Date(currentTime),
    false,
  );
  const timestamp = typeof timestampValue === 'string' ? timestampValue : timestampValue.time;

  const phase = snapshot?.status?.phase ?? '';
  const StatusIcon = icon[phase];

  const onToggle = (): void => setIsKebabOpen((prevIsOpen) => !prevIsOpen);

  return (
    <Flex flexWrap={{ default: 'nowrap' }}>
      <Flex
        alignItems={{ default: 'alignItemsCenter' }}
        flexWrap={{ default: 'nowrap' }}
        grow={{ default: 'grow' }}
        spaceItems={{ default: 'spaceItemsSm' }}
      >
        <Icon>
          <StatusIcon />
        </Icon>
        <DescriptionList>
          <Popover
            bodyContent={
              <DescriptionList isHorizontal>
                <DescriptionItem
                  descriptionData={
                    <>
                      <StatusIcon />
                      <span className="pf-v6-u-ml-xs">{phase}</span>
                    </>
                  }
                  descriptionHeader={t('Status')}
                />
                <DescriptionItem descriptionData={timestamp} descriptionHeader={t('Created')} />
                <DescriptionItem
                  descriptionData={<IndicationLabelList snapshot={snapshot} />}
                  descriptionHeader={t('Indications')}
                />
              </DescriptionList>
            }
            headerContent={snapshot?.metadata?.name}
            position={PopoverPosition.left}
          >
            <DescriptionListTermHelpTextButton>
              {snapshot?.metadata?.name}
            </DescriptionListTermHelpTextButton>
          </Popover>
        </DescriptionList>
        <span className="pf-v6-u-text-color-subtle">{`(${timestamp})`}</span>
      </Flex>
      <Dropdown
        isOpen={isKebabOpen}
        onOpenChange={setIsKebabOpen}
        onSelect={() => setIsKebabOpen(false)}
        popperProps={{ position: 'right' }}
        toggle={KebabToggle({ isExpanded: isKebabOpen, onClick: onToggle })}
      >
        <DropdownList>
          <DropdownItem
            isDisabled={vm?.status?.printableStatus !== printableVMStatus.Stopped}
            key="restore"
            onClick={() => createModal((props) => <RestoreModal snapshot={snapshot} {...props} />)}
          >
            {t('Restore')}
          </DropdownItem>
          <DropdownItem
            key="delete"
            onClick={() =>
              createModal((props) => <SnapshotDeleteModal snapshot={snapshot} {...props} />)
            }
          >
            {t('Delete')}
          </DropdownItem>
        </DropdownList>
      </Dropdown>
    </Flex>
  );
};

export default VirtualMachinesOverviewTabSnapshotsRow;
