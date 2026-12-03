import { type FC, type ReactElement } from 'react';

import { modelToGroupVersionKind } from '@kubevirt-ui-ext/kubevirt-api/console';
import { VirtualMachineSnapshotContentModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  type V1beta1VirtualMachineSnapshot,
  type V1beta1VirtualMachineSnapshotContent,
  type V1VirtualMachine,
} from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import Loading from '@kubevirt-utils/components/Loading/Loading';
import { DEFAULT_NAMESPACE } from '@kubevirt-utils/constants/constants';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getCluster } from '@multicluster/helpers/selectors';
import useK8sWatchData from '@multicluster/hooks/useK8sWatchData';
import { Alert, AlertVariant } from '@patternfly/react-core';

import CloneVMModalConfigSection from './CloneVMModalConfigSection';

type SnapshotContentConfigurationSummaryProps = {
  snapshot: V1beta1VirtualMachineSnapshot;
};

const SnapshotContentConfigurationSummary: FC<SnapshotContentConfigurationSummaryProps> = ({
  snapshot,
}): ReactElement => {
  const { t } = useKubevirtTranslation();

  const [snapshotContent, loaded, error] = useK8sWatchData<V1beta1VirtualMachineSnapshotContent>(
    snapshot && {
      cluster: getCluster(snapshot),
      groupVersionKind: modelToGroupVersionKind(VirtualMachineSnapshotContentModel),
      name: snapshot.status.virtualMachineSnapshotContentName,
      namespace: getNamespace(snapshot) ?? DEFAULT_NAMESPACE,
    },
  );

  if (!loaded) return <Loading />;

  if (error) {
    return (
      <Alert
        isInline
        title={t('Error loading the VirtualMachineSnapshotContent')}
        variant={AlertVariant.danger}
      >
        {error?.message}
      </Alert>
    );
  }

  return (
    <CloneVMModalConfigSection
      vm={snapshotContent?.spec?.source?.virtualMachine as V1VirtualMachine}
    />
  );
};

export default SnapshotContentConfigurationSummary;
