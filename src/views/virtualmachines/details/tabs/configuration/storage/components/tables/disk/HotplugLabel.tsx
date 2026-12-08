import type { FC } from 'react';
import { useMemo } from 'react';

import type {
  V1VirtualMachine,
  V1VirtualMachineInstance,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getDisks, getVolumes } from '@kubevirt-utils/resources/vm/utils/selectors/deviceSelectors';
import { Label } from '@patternfly/react-core';

type HotplugLabelProps = {
  diskName: string;
  vm: V1VirtualMachine;
  vmi?: V1VirtualMachineInstance;
};

export const HotplugLabel: FC<HotplugLabelProps> = ({ diskName, vm, vmi }) => {
  const { t } = useKubevirtTranslation();

  const hotplugText = useMemo(() => {
    const volumeStatus = vmi?.status?.volumeStatus?.find(
      (volStatus) => volStatus.name === diskName,
    );
    const vmDisk = getDisks(vm)?.find((vol) => vol?.name === diskName);
    const vmVolume = getVolumes(vm)?.find((vol) => vol?.name === diskName);
    if (!(vmVolume || vmDisk) && vmi) {
      return t('AutoDetach hotplug');
    }
    if (
      volumeStatus?.hotplugVolume ||
      vmVolume?.dataVolume?.hotpluggable ||
      vmVolume?.persistentVolumeClaim?.hotpluggable
    ) {
      return t('Persistent hotplug');
    }
    return null;
  }, [diskName, t, vm, vmi]);

  if (!hotplugText) {
    return null;
  }

  return (
    <Label color="purple" variant="filled">
      {hotplugText}
    </Label>
  );
};
