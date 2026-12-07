import type { FC } from 'react';
import { useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import {
  modelToGroupVersionKind,
  PersistentVolumeClaimModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import type { V1DiskFormState } from '@kubevirt-utils/components/DiskModal/utils/types';
import InlineFilterSelect from '@kubevirt-utils/components/FilterSelect/InlineFilterSelect';
import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import usePVCs from '@kubevirt-utils/hooks/usePVCs';
import { getPVCSize } from '@kubevirt-utils/resources/bootableresources/selectors';
import { convertResourceArrayToMap } from '@kubevirt-utils/resources/shared/maps';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { formatQuantityString } from '@kubevirt-utils/utils/units';
import { FormGroup, ValidatedOptions } from '@patternfly/react-core';

import {
  DATAVOLUME_PVC_NAME,
  DATAVOLUME_PVC_NAMESPACE,
  DISK_SIZE_FIELD,
  VM_CLUSTER_FIELD,
} from '../../../utils/constants';
import { getErrorPVCName } from '../../../utils/selectors';
import { diskSourcePVCNameFieldID } from '../../utils/constants';

const DiskSourceClonePVCSelectName: FC = () => {
  const { t } = useKubevirtTranslation();
  const {
    control,
    formState: { errors },
    setValue,
    watch,
  } = useFormContext<V1DiskFormState>();

  const vmCluster = watch(VM_CLUSTER_FIELD);
  const namespace = watch(DATAVOLUME_PVC_NAMESPACE);

  const [pvcs, pvcsLoaded] = usePVCs(namespace, vmCluster);

  const pvcNames = useMemo(() => pvcs?.map(getName), [pvcs]);

  const pvcMapper = convertResourceArrayToMap(pvcs);
  if (!pvcsLoaded) return <Loading />;

  const error = getErrorPVCName(errors);

  return (
    <Controller
      control={control}
      name={DATAVOLUME_PVC_NAME}
      render={({ field: { onChange, value } }) => (
        <FormGroup
          fieldId={diskSourcePVCNameFieldID}
          id={diskSourcePVCNameFieldID}
          isRequired
          label={t('PersistentVolumeClaim name')}
        >
          <InlineFilterSelect
            options={pvcNames?.map((name) => ({
              children: name,
              groupVersionKind: modelToGroupVersionKind(PersistentVolumeClaimModel),
              value: name,
            }))}
            placeholder={t('Select PersistentVolumeClaim')}
            selected={value}
            setSelected={(pvcName) => {
              onChange(pvcName);
              const selectedPVC = pvcMapper[pvcName];
              setValue(DISK_SIZE_FIELD, formatQuantityString(getPVCSize(selectedPVC)));
            }}
            toggleProps={{
              isDisabled: isEmpty(namespace),
              isFullWidth: true,
            }}
          />
          {error && (
            <FormGroupHelperText validated={ValidatedOptions.error}>
              {error?.message}
            </FormGroupHelperText>
          )}
        </FormGroup>
      )}
      rules={{
        required: t('PersistentVolumeClaim is required.'),
      }}
    />
  );
};

export default DiskSourceClonePVCSelectName;
