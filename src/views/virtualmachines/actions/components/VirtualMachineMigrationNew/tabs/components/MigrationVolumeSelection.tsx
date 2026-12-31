import { type Dispatch, type FC, type SetStateAction } from 'react';
import { type Updater } from 'use-immer';

import { type IoK8sApiCoreV1PersistentVolumeClaim } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { Radio, StackItem } from '@patternfly/react-core';

import { type SelectedMigration } from '../../utils/constants';
import { getAllSelectedMigrations } from '../../utils/utils';
import SelectMigrationDisksTable from './SelectMigrationDisksTable';

type MigrationVolumeSelectionProps = {
  migrateEntireVm: boolean;
  pvcs: IoK8sApiCoreV1PersistentVolumeClaim[];
  selectedPVCs: IoK8sApiCoreV1PersistentVolumeClaim[];
  setMigrateEntireVm: Dispatch<SetStateAction<boolean>>;
  setSelectedMigrations: Updater<SelectedMigration[]>;
  vms: V1VirtualMachine[];
};

const MigrationVolumeSelection: FC<MigrationVolumeSelectionProps> = ({
  migrateEntireVm,
  pvcs,
  selectedPVCs,
  setMigrateEntireVm,
  setSelectedMigrations,
  vms,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <>
      <StackItem>
        <Radio
          id="all-volumes"
          isChecked={migrateEntireVm}
          isDisabled={isEmpty(pvcs)}
          label={t('The entire VirtualMachine')}
          name="volumes"
          onChange={(): void => {
            setMigrateEntireVm(true);
            setSelectedMigrations(getAllSelectedMigrations(vms, pvcs));
          }}
        />
        <Radio
          id="selected-volumes"
          isChecked={!migrateEntireVm}
          isDisabled={isEmpty(pvcs)}
          label={t('Selected volumes')}
          name="volumes"
          onChange={(): void => {
            setMigrateEntireVm(false);
            setSelectedMigrations([]);
          }}
        />
      </StackItem>
      {!migrateEntireVm && (
        <StackItem>
          <SelectMigrationDisksTable
            pvcs={pvcs}
            selectedPVCs={selectedPVCs}
            setSelectedMigrations={setSelectedMigrations}
            vms={vms}
          />
        </StackItem>
      )}
    </>
  );
};

export default MigrationVolumeSelection;
