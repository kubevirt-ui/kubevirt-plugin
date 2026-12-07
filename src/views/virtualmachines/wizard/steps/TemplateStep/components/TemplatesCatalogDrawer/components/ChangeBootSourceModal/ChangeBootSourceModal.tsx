import { type FC, useMemo } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Modal, ModalBody, ModalHeader, ModalVariant } from '@patternfly/react-core';
import BootableVolumeList from '@virtualmachines/wizard/components/BootableVolumeList/BootableVolumeList';
import { createTableRowFromSelection } from '@virtualmachines/wizard/components/BootableVolumeList/utils/tableRowUtils';

import AddBootableVolumeButton from './components/AddBootableVolumeButton';
import ChangeBootSourceModalFooter from './components/ChangeBootSourceModalFooter';
import useChangeBootSourceModal from './hooks/useChangeBootSourceModal';
import { CHANGE_BOOT_SOURCE_TITLE_ID } from './utils/consts';
import { type ChangeBootSourceModalProps } from './utils/types';

const ChangeBootSourceModal: FC<ChangeBootSourceModalProps> = (props) => {
  const { isOpen, onClose } = props;
  const { t } = useKubevirtTranslation();

  const {
    addVolumeNamespace,
    bootableVolumesData,
    canCreate,
    cluster,
    instanceTypesAndPreferencesData,
    lockedPreference,
    onConfirm,
    onCreateVolume,
    onDeleteVolume,
    onSelectBootableVolume,
    preferenceName,
    selectedBootableVolume,
    selectedPreference,
    setVolumeListNamespace,
    volumeListNamespace,
  } = useChangeBootSourceModal(props);

  const selectedTableRow = useMemo(
    () => createTableRowFromSelection(selectedBootableVolume, selectedPreference),
    [selectedBootableVolume, selectedPreference],
  );

  const guestOperatingSystem =
    lockedPreference ?? (preferenceName ? { name: preferenceName } : undefined);

  return (
    <Modal
      aria-labelledby={CHANGE_BOOT_SOURCE_TITLE_ID}
      isOpen={isOpen}
      onClose={onClose}
      variant={ModalVariant.large}
    >
      <ModalHeader labelId={CHANGE_BOOT_SOURCE_TITLE_ID} title={t('Change boot source')} />
      <ModalBody>
        <AddBootableVolumeButton
          canCreate={canCreate}
          cluster={cluster}
          lockedPreference={lockedPreference}
          namespace={addVolumeNamespace}
          onCreateVolume={onCreateVolume}
          onDeleteVolume={onDeleteVolume}
        />
        <BootableVolumeList
          addVolumeNamespace={addVolumeNamespace}
          bootableVolumesData={bootableVolumesData}
          canCreateVolume={canCreate}
          cluster={cluster}
          guestOperatingSystem={guestOperatingSystem}
          instanceTypesAndPreferencesData={instanceTypesAndPreferencesData}
          loadError={instanceTypesAndPreferencesData?.loadError}
          lockedPreference={lockedPreference}
          onCreateVolume={onCreateVolume}
          onDeleteVolume={onDeleteVolume}
          onSelectBootableVolume={onSelectBootableVolume}
          onVolumeListNamespaceChange={setVolumeListNamespace}
          selectedTableRow={selectedTableRow}
          showNoBootSourceHint={false}
          syncFiltersWithURL={false}
          volumeListNamespace={volumeListNamespace}
        />
      </ModalBody>
      <ChangeBootSourceModalFooter
        hasSelection={Boolean(selectedBootableVolume)}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    </Modal>
  );
};

export default ChangeBootSourceModal;
