import { type FC, type ReactElement } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getCloudInitCredentials } from '@kubevirt-utils/resources/vmi/utils/cloud-init';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { Flex } from '@patternfly/react-core';

import CloudInitCredentialsItem from './CloudInitCredentialsItem';

type CloudInitCredentialsContentProps = {
  vm: V1VirtualMachine;
};

const CloudInitCredentialsContent: FC<CloudInitCredentialsContentProps> = ({
  vm,
}): ReactElement => {
  const { t } = useKubevirtTranslation();
  const { users } = getCloudInitCredentials(vm);

  if (!Array.isArray(users) || isEmpty(users)) {
    return (
      <div className="pf-v6-u-ml-md">
        {t('No credentials, see operating system documentation for the default username.')}
      </div>
    );
  }

  return (
    <>
      {users.map((user) => (
        <Flex className="cloud-init-credentials-user-pass" key={user.name}>
          <CloudInitCredentialsItem
            credentials={user?.name ?? ''}
            credentialTitle={t('User name')}
            hideCredentialText={t('Hide username')}
            showCredentialText={t('Show username')}
          />
          <CloudInitCredentialsItem
            credentials={user?.password ?? ''}
            credentialTitle={t('Password')}
            hideCredentialText={t('Hide password')}
            showCredentialText={t('Show password')}
          />
        </Flex>
      ))}
    </>
  );
};

export default CloudInitCredentialsContent;
