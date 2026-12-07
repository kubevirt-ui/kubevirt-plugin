import type { FC } from 'react';
import { useMemo } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import {
  modelToGroupVersionKind,
  PersistentVolumeClaimModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import type { IoK8sApiCoreV1PersistentVolumeClaim } from '@kubevirt-ui-ext/kubevirt-api/kubernetes';
import type { V1DiskFormState } from '@kubevirt-utils/components/DiskModal/utils/types';
import InlineFilterSelect from '@kubevirt-utils/components/FilterSelect/InlineFilterSelect';
import FormGroupHelperText from '@kubevirt-utils/components/FormGroupHelperText/FormGroupHelperText';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import usePVCs from '@kubevirt-utils/hooks/usePVCs';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { FormGroup, ValidatedOptions } from '@patternfly/react-core';

import { PVC_CLAIMNAME_FIELD, VM_CLUSTER_FIELD } from '../../../utils/constants';
import { diskSourcePVCNameFieldID } from '../../utils/constants';
import PVCOwnerWarning from './PVCOwnerWarning';

type DiskSourcePVCSelectNameProps = {
  vmNamespace?: string;
};

const DiskSourcePVCSelectName: FC<DiskSourcePVCSelectNameProps> = ({ vmNamespace }) => {
  const { t } = useKubevirtTranslation();
  const {
    control,
    formState: { errors },
    watch,
  } = useFormContext<V1DiskFormState>();

  const vmCluster = watch(VM_CLUSTER_FIELD);
  const selectedPVCName = watch(PVC_CLAIMNAME_FIELD);

  const [pvcs, pvcsLoaded] = usePVCs(vmNamespace, vmCluster);

  const pvcNames = useMemo(() => pvcs?.map(getName), [pvcs]);

  const selectedPVC: IoK8sApiCoreV1PersistentVolumeClaim | undefined = useMemo(
    () => pvcs?.find((pvc) => getName(pvc) === selectedPVCName),
    [pvcs, selectedPVCName],
  );

  if (!pvcsLoaded) return <Loading />;

  const error = errors?.volume?.persistentVolumeClaim?.claimName;

  return (
    <>
      <Controller
        control={control}
        name={PVC_CLAIMNAME_FIELD}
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
              selected={value as string}
              setSelected={onChange}
              toggleProps={{
                isDisabled: isEmpty(vmNamespace),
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
        rules={{ required: t('PersistentVolumeClaim is required.') }}
      />
      {vmNamespace && selectedPVC && (
        <PVCOwnerWarning cluster={vmCluster} namespace={vmNamespace} pvc={selectedPVC} />
      )}
    </>
  );
};

export default DiskSourcePVCSelectName;
