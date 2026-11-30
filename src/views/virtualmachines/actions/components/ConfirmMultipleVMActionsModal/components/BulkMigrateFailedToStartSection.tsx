import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import {
  Button,
  ButtonVariant,
  Popover,
  PopoverPosition,
  Stack,
  StackItem,
} from '@patternfly/react-core';

import VMsByNamespacePopover from './VMsByNamespacePopover';

type BulkMigrateFailedToStartSectionProps = {
  failedToStartCount: number;
  failedToStartVmsByNamespace: Record<string, string[]>;
  totalCount: number;
};

const BulkMigrateFailedToStartSection: FC<BulkMigrateFailedToStartSectionProps> = ({
  failedToStartCount,
  failedToStartVmsByNamespace,
  totalCount,
}) => {
  const { t } = useKubevirtTranslation();

  const failureMessage =
    failedToStartCount === 1
      ? t('{{failedCount}} out of {{totalCount}} migrations has failed to start', {
          failedCount: failedToStartCount,
          totalCount,
        })
      : t('{{failedCount}} out of {{totalCount}} migrations have failed to start', {
          failedCount: failedToStartCount,
          totalCount,
        });

  return (
    <Stack hasGutter>
      <StackItem>
        {failureMessage}{' '}
        <Popover
          aria-label={t('VirtualMachines that failed to start migration')}
          bodyContent={<VMsByNamespacePopover vmsByNamespace={failedToStartVmsByNamespace} />}
          className="confirm-multiple-vm-actions-modal__popover"
          data-test="bulk-migrate-failed-to-start-vms-popover"
          position={PopoverPosition.right}
        >
          <Button isInline variant={ButtonVariant.link}>
            {t('View VirtualMachines')}
          </Button>
        </Popover>
      </StackItem>
    </Stack>
  );
};

export default BulkMigrateFailedToStartSection;
