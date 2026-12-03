import { type FC, useCallback, useEffect, useMemo } from 'react';

import {
  modelToGroupVersionKind,
  NamespaceModel,
  VolumeSnapshotModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getVolumeSnapshotSize } from '@kubevirt-utils/resources/bootableresources/selectors';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { Content, FormGroup } from '@patternfly/react-core';

import { initialBootableVolumeState } from '../AddBootableVolumeModal/consts';
import ErrorAlert from '../ErrorAlert/ErrorAlert';
import InlineFilterSelect from '../FilterSelect/InlineFilterSelect';
import Loading from '../Loading/Loading';
import useClearInvalidSnapshotSelection from './useClearInvalidSnapshotSelection';
import useSnapshots from './useSnapshots';

import './select-snapshot.scss';

type SelectSnapshotProps = {
  allowedPreferenceNames?: string[];
  cluster?: string;
  selectSnapshotName: (value: string) => void;
  selectSnapshotNamespace?: (value: string) => void;
  setDiskSize?: (size: string) => void;
  snapshotNameSelected: string;
  snapshotNamespaceSelected: string;
};

const SelectSnapshot: FC<SelectSnapshotProps> = ({
  allowedPreferenceNames,
  cluster,
  selectSnapshotName,
  selectSnapshotNamespace,
  setDiskSize,
  snapshotNameSelected,
  snapshotNamespaceSelected,
}) => {
  const { t } = useKubevirtTranslation();
  const { error, projectsLoaded, projectsWithSnapshots, snapshots, snapshotsLoaded } = useSnapshots(
    snapshotNamespaceSelected,
    cluster,
    allowedPreferenceNames,
  );

  const onSelectProject = useCallback(
    (newProject) => {
      selectSnapshotNamespace?.(newProject);
      selectSnapshotName(undefined);
      setDiskSize?.(initialBootableVolumeState.size);
    },
    [selectSnapshotNamespace, selectSnapshotName, setDiskSize],
  );

  const getSnapshotSize = useCallback(
    (snapshotName: string) =>
      getVolumeSnapshotSize(snapshots.find((snapshot) => getName(snapshot) === snapshotName)),
    [snapshots],
  );

  useEffect(() => {
    if (snapshotNameSelected && snapshotsLoaded) {
      setDiskSize?.(getSnapshotSize(snapshotNameSelected));
    }
  }, [snapshotNameSelected, snapshotsLoaded, getSnapshotSize, setDiskSize]);

  const snapshotNames = useMemo(
    () =>
      snapshots
        .map((snapshot) => getName(snapshot))
        .filter((name): name is string => Boolean(name))
        .sort((a, b) => a.localeCompare(b)),
    [snapshots],
  );

  useClearInvalidSnapshotSelection({
    projectsLoaded,
    projectsWithSnapshots,
    selectSnapshotName,
    selectSnapshotNamespace,
    snapshotNames,
    snapshotNameSelected,
    snapshotNamespaceSelected,
    snapshotsLoaded,
  });

  if (error) {
    return (
      <div>
        <ErrorAlert error={error} />
      </div>
    );
  }

  return (
    <div>
      {!projectsLoaded && <Loading />}
      {projectsLoaded && projectsWithSnapshots.length === 0 && (
        <Content component="p">{t('No VolumeSnapshots found in the cluster.')}</Content>
      )}
      {projectsLoaded && projectsWithSnapshots.length > 0 && (
        <FormGroup
          className="snapshot-selection-formgroup"
          fieldId="snapshot-project-select"
          isRequired
          label={t('VolumeSnapshot project')}
        >
          <InlineFilterSelect
            options={projectsWithSnapshots.map(({ count, name }) => ({
              children: `${name} (${count})`,
              groupVersionKind: modelToGroupVersionKind(NamespaceModel),
              label: `${name} (${count})`,
              value: name,
              valueForFilter: `${name} (${count})`,
            }))}
            placeholder={t('Select VolumeSnapshot project')}
            selected={snapshotNamespaceSelected}
            setSelected={onSelectProject}
            toggleProps={{
              isDisabled: !selectSnapshotNamespace,
              isFullWidth: true,
            }}
          />
        </FormGroup>
      )}

      {snapshotsLoaded ? (
        <FormGroup fieldId="snapshot-name-select" isRequired label={t('VolumeSnapshot name')}>
          <InlineFilterSelect
            options={snapshotNames.map((name) => ({
              children: name,
              groupVersionKind: modelToGroupVersionKind(VolumeSnapshotModel),
              value: name,
            }))}
            placeholder={t('Select VolumeSnapshot name')}
            selected={snapshotNameSelected}
            setSelected={selectSnapshotName}
            toggleProps={{
              isDisabled: !snapshotNamespaceSelected,
              isFullWidth: true,
            }}
          />
        </FormGroup>
      ) : (
        <Loading />
      )}
    </div>
  );
};

export default SelectSnapshot;
