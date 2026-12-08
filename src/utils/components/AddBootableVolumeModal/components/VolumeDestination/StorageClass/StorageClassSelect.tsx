import {
  type Dispatch,
  type FC,
  type ReactElement,
  type SetStateAction,
  useCallback,
  useEffect,
} from 'react';

import { getSCSelectOptions } from '@kubevirt-utils/components/DiskModal/components/StorageClassAndPreallocation/utils/helpers';
import InlineFilterSelect from '@kubevirt-utils/components/FilterSelect/InlineFilterSelect';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import useDefaultStorageClass from '@kubevirt-utils/hooks/useDefaultStorage/useDefaultStorageClass';
import { getPreferredDefaultStorageClass } from '@kubevirt-utils/hooks/useDefaultStorage/utils';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useReadyStorageClasses from '@kubevirt-utils/hooks/useReadyStorageClasses/useReadyStorageClasses';
import { StorageClassModel } from '@kubevirt-utils/models';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { FormGroup } from '@patternfly/react-core';

type StorageClassSelectProps = {
  checkSC?: (selectedSC: string) => boolean;
  cluster?: string;
  isDisabled?: boolean;
  labelHelp?: ReactElement;
  setShowSCAlert: Dispatch<SetStateAction<boolean>>;
  setStorageClassName: (value: string) => void;
  setStorageClassProvisioner?: Dispatch<SetStateAction<string>>;
  storageClass: string;
};

const StorageClassSelect: FC<StorageClassSelectProps> = ({
  checkSC,
  cluster,
  isDisabled,
  labelHelp,
  setShowSCAlert,
  setStorageClassName,
  setStorageClassProvisioner,
  storageClass,
}) => {
  const { t } = useKubevirtTranslation();

  const [defaultStorageClasses, defaultSCLoaded] = useDefaultStorageClass(cluster);
  const [{ readyStorageClasses }, readySCLoaded] = useReadyStorageClasses(cluster);

  const loaded = defaultSCLoaded && readySCLoaded;
  const defaultSC = getPreferredDefaultStorageClass(defaultStorageClasses);

  const onSelect = useCallback(
    (selection: string) => {
      setShowSCAlert(checkSC ? checkSC(selection) : false);
      setStorageClassName(selection);
      setStorageClassProvisioner?.(
        (readyStorageClasses || []).find((scItem) => getName(scItem) === selection)?.provisioner,
      );
    },

    [checkSC, readyStorageClasses, setShowSCAlert, setStorageClassName, setStorageClassProvisioner],
  );

  useEffect(() => {
    if (!storageClass && loaded && !isEmpty(defaultSC)) {
      setStorageClassName(getName(defaultSC));
      setStorageClassProvisioner?.(defaultSC?.provisioner);
    }
  }, [defaultSC, setStorageClassName, setStorageClassProvisioner, storageClass, loaded]);

  return (
    <FormGroup fieldId="storage-class" label={t('StorageClass')} labelHelp={labelHelp}>
      <div data-test="storage-class-select">
        {loaded ? (
          <InlineFilterSelect
            options={getSCSelectOptions(readyStorageClasses)}
            placeholder={t('Select {{label}}', { label: StorageClassModel.label })}
            popperProps={{ enableFlip: true }}
            selected={storageClass || getName(defaultSC)}
            setSelected={onSelect}
            toggleProps={{
              isDisabled,
              isFullWidth: true,
            }}
          />
        ) : (
          <Loading />
        )}
      </div>
    </FormGroup>
  );
};

export default StorageClassSelect;
