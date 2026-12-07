import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useLocation } from 'react-router';

import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { createServiceAccount } from '@kubevirt-utils/components/CloudIdentity/utils/createServiceAccount';
import useIsIPv6SingleStackCluster from '@kubevirt-utils/hooks/useIPStackType/useIsIPv6SingleStackCluster';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import useLocalStorage from '@kubevirt-utils/hooks/useLocalStorage';
import { fetchProjectNetworkSettings } from '@kubevirt-utils/resources/namespace/fetchProjectNetworkSettings';
import { applyProjectPodNetworkPolicy } from '@kubevirt-utils/resources/namespace/podNetworkPolicy';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import useNamespaceUDN from '@kubevirt-utils/resources/udn/hooks/useNamespaceUDN';
import { getErrorMessage, kubevirtConsole } from '@kubevirt-utils/utils/utils';
import { kubevirtK8sCreate } from '@multicluster/k8sRequests';
import { isACMPath } from '@multicluster/urls/pathPredicates';
import { getVMURL } from '@multicluster/urls/vmUrls';
import { useK8sModels } from '@openshift-console/dynamic-plugin-sdk';
import { mapWizardValuesToFinalVM } from '@virtualmachines/wizard/form/mapWizardValuesToFinalVM';
import { type VMWizardFormValues } from '@virtualmachines/wizard/form/types';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';
import { useWizardNavigationGuard } from '@virtualmachines/wizard/state/useWizardNavigationGuard';

import { SELECTED_CLUSTER } from '../utils/constants';
import { releaseWizardPendingUploadsForVolume } from '../utils/pendingUploads';
import { isTemplateCreationMethod } from '../utils/utils';
import { createTemplateAdditionalObjects } from './utils/templateAdditionalObjects';
import {
  createHeadlessServiceSafely,
  logFailedVMCreation,
  logSuccessfulVMCreation,
} from './utils/utils';

type UseCreateCustomizedVM = () => {
  createCustomizedVM: (values: VMWizardFormValues) => Promise<void>;
  error: unknown;
  isSubmitting: boolean;
};

const useCreateCustomizedVM: UseCreateCustomizedVM = () => {
  const { t } = useKubevirtTranslation();
  const { pathname } = useLocation();
  const { control, getValues, setValue } = useVMWizardForm();
  const { completeWizardAndNavigate } = useWizardNavigationGuard();
  const [cluster, vmNamespaceTarget] = useWatch({
    control,
    name: ['deployment.cluster', 'deployment.project'],
  });
  const isIPv6SingleStack = useIsIPv6SingleStackCluster(cluster);
  const [isUDNManagedNamespace] = useNamespaceUDN(vmNamespaceTarget, cluster);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [models] = useK8sModels();
  const [_clusterFromLocalStorage, setClusterInLocalStorage] = useLocalStorage(
    SELECTED_CLUSTER.LOCAL_STORAGE_KEY,
  );

  const createCustomizedVM = async (values: VMWizardFormValues): Promise<void> => {
    const { creationMethod, customization, deployment, template } = values;
    const storeVM = mapWizardValuesToFinalVM(values, { isIPv6SingleStack });

    if (!storeVM) {
      const emptyPayloadError = new Error(t('Cannot create VM: customized VM payload is empty'));
      setError(emptyPayloadError);
      kubevirtConsole.error('Error: ', emptyPayloadError.message);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const { isPodNetworkAllowed } = await fetchProjectNetworkSettings({
        cluster: deployment.cluster,
        namespaceName: deployment.project,
      });
      const vmToCreate = applyProjectPodNetworkPolicy(storeVM, isPodNetworkAllowed);
      const cloudIdentity = customization.pendingCloudIdentity;

      if (cloudIdentity) {
        await createServiceAccount({
          cluster: deployment.cluster,
          namespace: deployment.project,
          provider: cloudIdentity.provider,
          values: cloudIdentity.values,
        });
        setValue('customization.pendingCloudIdentity', null);
      }

      const createdVM = await kubevirtK8sCreate({
        cluster: deployment.cluster,
        data: vmToCreate,
        model: VirtualMachineModel,
      });

      const selectedBootableVolume = values.instanceType.bootVolume?.volume;

      if (selectedBootableVolume) {
        releaseWizardPendingUploadsForVolume(
          getValues,
          setValue,
          selectedBootableVolume,
          deployment.cluster,
        );
      }

      logSuccessfulVMCreation(createdVM, creationMethod, template.selectedTemplate);

      if (
        isTemplateCreationMethod(creationMethod) &&
        customization.templateAdditionalObjects.length > 0
      ) {
        await createTemplateAdditionalObjects(
          customization.templateAdditionalObjects,
          createdVM,
          models,
          t,
        );
      }

      if (deployment.cluster && isACMPath(pathname)) {
        setClusterInLocalStorage(deployment.cluster);
      }

      if (!isUDNManagedNamespace) {
        await createHeadlessServiceSafely(createdVM, t);
      }

      completeWizardAndNavigate(
        getVMURL(deployment.cluster, deployment.project, getName(createdVM)),
      );
    } catch (err) {
      setError(err);

      kubevirtConsole.error('Error: ', getErrorMessage(err));

      logFailedVMCreation(storeVM, creationMethod, err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    createCustomizedVM,
    error,
    isSubmitting,
  };
};

export default useCreateCustomizedVM;
