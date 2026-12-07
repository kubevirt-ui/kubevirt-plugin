import { type FC, useEffect, useState } from 'react';

import SectionWithSwitch from '@kubevirt-utils/components/SectionWithSwitch/SectionWithSwitch';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getHyperConvergedModelFromResource } from '@kubevirt-utils/resources/hyperconverged/model';
import {
  buildHyperConvergedPatch,
  getKsmConfigurationPatchPath,
} from '@kubevirt-utils/resources/hyperconverged/patchUtils';
import { getKsmConfiguration } from '@kubevirt-utils/resources/hyperconverged/selectors';
import type { HyperConverged } from '@kubevirt-utils/resources/hyperconverged/types';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { OLSPromptType } from '@lightspeed/utils/promptTypes';
import { kubevirtK8sPatch } from '@multicluster/k8sRequests';
import { Alert, AlertVariant } from '@patternfly/react-core';
import { useSettingsCluster } from '@settings/context/SettingsClusterContext';

import './KernelSamepageMerging.scss';

type KernelSamepageMergingProps = {
  hyperConvergeConfiguration: [hyperConvergeConfig: HyperConverged, loaded: boolean, error: Error];
  newBadge?: boolean;
};
const KernelSamepageMerging: FC<KernelSamepageMergingProps> = ({
  hyperConvergeConfiguration,
  newBadge = false,
}) => {
  const { t } = useKubevirtTranslation();
  const cluster = useSettingsCluster();
  const [hyperConverge, hyperLoaded] = hyperConvergeConfiguration;
  const ksmConfiguration = getKsmConfiguration(hyperConverge);
  const [isEnabled, setIsEnabled] = useState<boolean>();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<null | string>(null);
  useEffect(() => {
    if (hyperLoaded) {
      setIsEnabled(
        !!(
          ksmConfiguration?.hasOwnProperty('nodeLabelSelector') &&
          // Empty nodeLabelSelector will enable KSM on every node.
          isEmpty(ksmConfiguration?.nodeLabelSelector)
        ),
      );
    }
  }, [ksmConfiguration, hyperLoaded]);

  const onKSMchange = (value: boolean): void => {
    setError(null);
    setIsLoading(true);
    kubevirtK8sPatch<HyperConverged>({
      cluster,
      data: buildHyperConvergedPatch(hyperConverge, {
        op: !ksmConfiguration ? 'add' : 'replace',
        path: getKsmConfigurationPatchPath(hyperConverge),
        value: value ? { nodeLabelSelector: {} } : {},
      }),
      model: getHyperConvergedModelFromResource(hyperConverge),
      resource: hyperConverge,
    })
      .then(() => setIsEnabled(value))
      .catch((err) => setError(err.message))
      .finally(() => setIsLoading(false));
  };

  return (
    <>
      <SectionWithSwitch
        dataTestID="kernel-samepage-merging"
        helpTextIconContent={t(
          'KSM is a memory-saving deduplication feature designed to fit more VirtualMachines into physical memory by sharing the data common between them. It is specifically effective for similar VirtualMachines. KSM should only be used with trusted workloads. Turning this feature on enables it for all nodes in the cluster.',
        )}
        isDisabled={!hyperLoaded}
        isLoading={isLoading}
        newBadge={newBadge}
        olsObj={hyperConvergeConfiguration?.[0]}
        olsPromptType={OLSPromptType.KERNEL_SAMEPAGE_MERGING}
        popoverClassName="KernelSamepageMerging__HelpTextIcon"
        switchIsOn={isEnabled}
        title={t('Kernel Samepage Merging (KSM)')}
        turnOnSwitch={onKSMchange}
      />
      {error && (
        <Alert
          className="KernelSamepageMerging__Alert"
          isInline
          title={t('An error occurred')}
          variant={AlertVariant.danger}
        >
          {error}
        </Alert>
      )}
    </>
  );
};

export default KernelSamepageMerging;
