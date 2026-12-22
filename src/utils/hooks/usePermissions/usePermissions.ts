import { NetworkAttachmentDefinitionModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { VirtualMachineCloneModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { UploadTokenRequestModel } from '@kubevirt-utils/models';
import { isEmpty } from '@kubevirt-utils/utils/utils';
import { useAccessReview, useActiveNamespace } from '@openshift-console/dynamic-plugin-sdk';

import { ALL_NAMESPACES_SESSION_KEY } from '../constants';

type Key = 'attacheNetworks' | 'clone' | 'uploadImage';

export type UsePermissions = (namespace?: string) => {
  capabilitiesData: { [key in Key]: { allowed: boolean; isLoading: boolean; taskName: string } };
  isLoading: boolean;
};

const resolveNamespaceForAccessReview = (
  namespaceOverride: string | undefined,
  activeNamespace: string,
): string | undefined => {
  const candidate = !isEmpty(namespaceOverride) ? namespaceOverride : activeNamespace;
  return candidate !== ALL_NAMESPACES_SESSION_KEY ? candidate : undefined;
};

const usePermissions: UsePermissions = (namespace) => {
  const { t } = useKubevirtTranslation();
  const [activeNamespace] = useActiveNamespace();
  const namespaceToVerifyAccess = resolveNamespaceForAccessReview(namespace, activeNamespace);

  const [canReadNads, canReadNadsLoading] = useAccessReview({
    group: NetworkAttachmentDefinitionModel.apiGroup,
    ...(namespaceToVerifyAccess && { namespace: namespaceToVerifyAccess }),
    resource: NetworkAttachmentDefinitionModel.plural,
    verb: 'get',
  });

  const [canCloneVM, canCloneVMLoading] = useAccessReview({
    group: VirtualMachineCloneModel.apiGroup,
    ...(namespaceToVerifyAccess && { namespace: namespaceToVerifyAccess }),
    resource: VirtualMachineCloneModel.plural,
    verb: 'create',
  });

  const [canCreateUploadToken, canCreateUploadTokenLoading] = useAccessReview({
    group: UploadTokenRequestModel.apiGroup,
    ...(namespaceToVerifyAccess && { namespace: namespaceToVerifyAccess }),
    resource: UploadTokenRequestModel.plural,
    verb: 'create',
  });

  const capabilitiesData = {
    attacheNetworks: {
      allowed: canReadNads,
      isLoading: canReadNadsLoading,
      taskName: t('Attach VirtualMachine to multiple networks'),
    },
    clone: {
      allowed: canCloneVM,
      isLoading: canCloneVMLoading,
      taskName: t('Clone a VirtualMachine'),
    },
    uploadImage: {
      allowed: canCreateUploadToken,
      isLoading: canCreateUploadTokenLoading,
      taskName: t('Upload a base image from local disk'),
    },
  };

  const isLoading = !isEmpty(
    Object.values(capabilitiesData)?.filter((task) => task.isLoading === true),
  );

  return {
    capabilitiesData,
    isLoading,
  };
};

export default usePermissions;
