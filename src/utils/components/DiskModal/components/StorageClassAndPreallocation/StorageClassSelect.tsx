import type { Dispatch, FC, SetStateAction } from 'react';
import { useCallback, useEffect, useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import InlineFilterSelect from '@kubevirt-utils/components/FilterSelect/InlineFilterSelect';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import useDefaultStorageClass from '@kubevirt-utils/hooks/useDefaultStorage/useDefaultStorageClass';
import { getPreferredDefaultStorageClass } from '@kubevirt-utils/hooks/useDefaultStorage/utils';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useReadyStorageClasses from '@kubevirt-utils/hooks/useReadyStorageClasses/useReadyStorageClasses';
import { StorageClassModel } from '@kubevirt-utils/models';
import { convertResourceArrayToMap } from '@kubevirt-utils/resources/shared/maps';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { FormGroup } from '@patternfly/react-core';

import type { V1DiskFormState } from '../../utils/types';
import {
  STORAGE_CLASS_FIELD,
  STORAGE_CLASS_PROVIDER_FIELD,
  STORAGE_SOURCE_BLANK,
  STORAGECLASS_SELECT_FIELDID,
  VM_CLUSTER_FIELD,
} from '../utils/constants';
import { getSCSelectOptions } from './utils/helpers';

type StorageClassSelectProps = {
  checkSC?: (selectedSC: string) => boolean;
  setShowSCAlert: Dispatch<SetStateAction<boolean>>;
};

const StorageClassSelect: FC<StorageClassSelectProps> = ({ checkSC, setShowSCAlert }) => {
  const { t } = useKubevirtTranslation();
  const { control, setValue, watch } = useFormContext<V1DiskFormState>();

  const [storageClass, blankSource, vmCluster] = watch([
    STORAGE_CLASS_FIELD,
    STORAGE_SOURCE_BLANK,
    VM_CLUSTER_FIELD,
  ]);

  const [defaultStorageClasses, defaultSCLoaded] = useDefaultStorageClass(vmCluster);
  const [{ readyStorageClasses }, readySCLoaded] = useReadyStorageClasses(vmCluster);

  const loaded = defaultSCLoaded && readySCLoaded;
  const defaultSC = useMemo(
    () => getPreferredDefaultStorageClass(defaultStorageClasses),
    [defaultStorageClasses],
  );

  const checkAndShowAlerts = useCallback(
    (selection: string) => !blankSource && setShowSCAlert(checkSC ? checkSC(selection) : false),
    [blankSource, setShowSCAlert, checkSC],
  );

  const scMapper = useMemo(
    () => convertResourceArrayToMap(readyStorageClasses),
    [readyStorageClasses],
  );
  const onSelect = useCallback(
    (selection: string) => {
      checkAndShowAlerts(selection);
      setValue(STORAGE_CLASS_FIELD, selection);

      setValue(STORAGE_CLASS_PROVIDER_FIELD, scMapper[selection]?.provisioner);
    },
    [scMapper, setValue, checkAndShowAlerts],
  );

  useEffect(() => {
    if (isEmpty(storageClass) && loaded && !isEmpty(defaultSC)) {
      setValue(STORAGE_CLASS_FIELD, getName(defaultSC));
      setValue(STORAGE_CLASS_PROVIDER_FIELD, defaultSC?.provisioner);
    }
  }, [defaultSC, storageClass, loaded, setValue]);

  if (!loaded) return <Loading />;

  return (
    <FormGroup fieldId={STORAGECLASS_SELECT_FIELDID} label={t('StorageClass')}>
      <div data-test={STORAGECLASS_SELECT_FIELDID}>
        <Controller
          control={control}
          name={STORAGE_CLASS_FIELD}
          render={({ field: { value } }) => (
            <InlineFilterSelect
              options={getSCSelectOptions(readyStorageClasses)}
              placeholder={t('Select {{label}}', { label: StorageClassModel.label })}
              popperProps={{ enableFlip: true }}
              selected={value}
              setSelected={onSelect}
              toggleProps={{
                isFullWidth: true,
              }}
            />
          )}
        />
      </div>
    </FormGroup>
  );
};

export default StorageClassSelect;
