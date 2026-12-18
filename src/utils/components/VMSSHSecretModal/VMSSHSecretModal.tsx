import { type FC, useCallback, useMemo } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { createSSHSecret, getInitialSSHDetails } from '@kubevirt-utils/resources/secret/utils';
import { getNamespace } from '@kubevirt-utils/resources/shared/metadata';
import { getVMSSHSecretName } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { isEqualObject } from '@kubevirt-utils/utils/isEqualObject';
import { useDynamicSSHInjection } from '@virtualmachines/details/tabs/configuration/ssh/hooks/useDynamicSSHInjection';

import SSHSecretModal from '../SSHSecretModal/SSHSecretModal';
import { SecretSelectionOption, type SSHSecretDetails } from '../SSHSecretModal/utils/types';
import { addSecretToVM, removeSecretFromVM } from '../SSHSecretModal/utils/utils';

type VMSSHSecretModalProps = {
  authorizedSSHKeys: { [namespace: string]: string };
  isOpen: boolean;
  onClose: () => void;
  updateAuthorizedSSHKeys: (val: { [namespace: string]: string }) => void;
  updateVM: (updatedVM: V1VirtualMachine) => Promise<V1VirtualMachine | void>;
  vm: V1VirtualMachine;
};

const VMSSHSecretModal: FC<VMSSHSecretModalProps> = ({
  authorizedSSHKeys,
  isOpen,
  onClose,
  updateAuthorizedSSHKeys,
  updateVM,
  vm,
}) => {
  const [namespace, secretName] = useMemo(() => [getNamespace(vm), getVMSSHSecretName(vm)], [vm]);
  const shouldUseDynamicSSH = useDynamicSSHInjection(vm);

  const initialSSHDetails = useMemo(
    () =>
      getInitialSSHDetails({
        applyKeyToProject: !isEmpty(secretName) && authorizedSSHKeys?.[namespace] === secretName,
        sshSecretName: secretName,
        sshSecretNamespace: secretName ? namespace : '',
      }),
    [authorizedSSHKeys, namespace, secretName],
  );

  const onSubmit = useCallback(
    (sshDetails: SSHSecretDetails) => {
      const { applyKeyToProject, secretOption, sshPubKey, sshSecretName } = sshDetails;

      if (isEqualObject(sshDetails, initialSSHDetails)) {
        return Promise.resolve();
      }

      if (applyKeyToProject && authorizedSSHKeys?.[namespace] !== sshSecretName) {
        updateAuthorizedSSHKeys({ ...authorizedSSHKeys, [namespace]: sshSecretName });
      }

      if (
        secretOption === SecretSelectionOption.None &&
        initialSSHDetails.secretOption !== SecretSelectionOption.None
      ) {
        return updateVM(removeSecretFromVM(vm, secretName));
      }

      if (
        secretOption === SecretSelectionOption.UseExisting &&
        initialSSHDetails.sshSecretName !== sshSecretName &&
        !isEmpty(sshSecretName)
      ) {
        return updateVM(addSecretToVM(vm, sshSecretName, shouldUseDynamicSSH));
      }

      if (
        secretOption === SecretSelectionOption.AddNew &&
        !isEmpty(sshPubKey) &&
        !isEmpty(sshSecretName)
      ) {
        return createSSHSecret(sshPubKey, sshSecretName, getNamespace(vm)).then(() =>
          updateVM(addSecretToVM(vm, sshSecretName, shouldUseDynamicSSH)),
        );
      }

      return Promise.resolve();
    },
    [
      authorizedSSHKeys,
      initialSSHDetails,
      namespace,
      secretName,
      shouldUseDynamicSSH,
      updateAuthorizedSSHKeys,
      updateVM,
      vm,
    ],
  );

  return (
    <SSHSecretModal
      initialSSHSecretDetails={initialSSHDetails}
      isOpen={isOpen}
      namespace={namespace}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
};

export default VMSSHSecretModal;
