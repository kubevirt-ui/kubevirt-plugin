import type { FC } from 'react';

import {
  modelToGroupVersionKind,
  VirtualMachineInstancetypeModel,
  VirtualMachinePreferenceModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import type { V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import DescriptionItem from '@kubevirt-utils/components/DescriptionItem/DescriptionItem';
import MutedTextSpan from '@kubevirt-utils/components/MutedTextSpan/MutedTextSpan';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getInstanceTypeModelFromMatcher } from '@kubevirt-utils/resources/instancetype/helper';
import { getPreferenceModelFromMatcher } from '@kubevirt-utils/resources/preference/helper';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import {
  getInstanceTypeMatcher,
  getPreferenceMatcher,
} from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import MulticlusterResourceLink from '@multicluster/components/MulticlusterResourceLink/MulticlusterResourceLink';
import { getCluster } from '@multicluster/helpers/selectors';

type InstanceTypeDescriptionProps = {
  vm: V1VirtualMachine;
};

const InstanceTypeDescription: FC<InstanceTypeDescriptionProps> = ({ vm }) => {
  const { t } = useKubevirtTranslation();
  const None = <MutedTextSpan text={t('None')} />;

  const itMatcher = getInstanceTypeMatcher(vm);
  const preferenceMatcher = getPreferenceMatcher(vm);
  const instanceTypeModel = getInstanceTypeModelFromMatcher(itMatcher);
  const preferenceModel = getPreferenceModelFromMatcher(preferenceMatcher);
  const cluster = getCluster(vm);
  const namespace = getNamespace(vm);

  return (
    <>
      <DescriptionItem
        bodyContent={t(
          'An InstanceType defines a VirtualMachine’s compute resources, such as vCPU count and memory.',
        )}
        data-test="virtual-machine-overview-details-instance-type"
        descriptionData={
          itMatcher ? (
            <MulticlusterResourceLink
              cluster={cluster}
              groupVersionKind={modelToGroupVersionKind(instanceTypeModel)}
              name={itMatcher.name}
              namespace={
                instanceTypeModel === VirtualMachineInstancetypeModel ? namespace : undefined
              }
            />
          ) : (
            None
          )
        }
        descriptionHeader={t('InstanceType')}
        isPopover
      />
      <DescriptionItem
        bodyContent={t(
          'A Preference provides default VirtualMachine settings, such as device models and firmware options, for a guest operating system or workload.',
        )}
        descriptionData={
          preferenceMatcher ? (
            <MulticlusterResourceLink
              cluster={cluster}
              groupVersionKind={modelToGroupVersionKind(preferenceModel)}
              name={preferenceMatcher.name}
              namespace={preferenceModel === VirtualMachinePreferenceModel ? namespace : undefined}
            />
          ) : (
            None
          )
        }
        descriptionHeader={t('Preference')}
        isPopover
        olsObj={vm}
        promptType={OLSPromptType.PREFERENCE}
      />
    </>
  );
};

export default InstanceTypeDescription;
