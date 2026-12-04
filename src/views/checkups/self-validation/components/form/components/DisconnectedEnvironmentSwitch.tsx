import type { FC } from 'react';

import HelpTextIcon from '@kubevirt-utils/components/HelpTextIcon/HelpTextIcon';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { PopoverPosition, StackItem, Switch } from '@patternfly/react-core';

type DisconnectedEnvironmentSwitchProps = {
  isDisconnectedEnvironment: boolean;
  setIsDisconnectedEnvironment: (checked: boolean) => void;
};

const DisconnectedEnvironmentSwitch: FC<DisconnectedEnvironmentSwitchProps> = ({
  isDisconnectedEnvironment,
  setIsDisconnectedEnvironment,
}) => {
  const { t } = useKubevirtTranslation();

  return (
    <StackItem className="pf-v6-u-pl-lg">
      <Switch
        className="pf-v6-u-mb-sm"
        data-test="disconnected-environment-switch"
        id="disconnected-environment"
        isChecked={isDisconnectedEnvironment}
        isReversed={true}
        label={
          <>
            <span className="pf-v6-c-form__label-text">{t('Disconnected environment')}</span>
            <HelpTextIcon
              bodyContent={t(
                'Use this when the cluster cannot reach Microsoft and you provide your own Windows image or DataSource.',
              )}
              helpIconClassName="pf-v6-u-ml-sm"
              position={PopoverPosition.right}
            />
          </>
        }
        onChange={(_event, checked) => setIsDisconnectedEnvironment(checked)}
      />
    </StackItem>
  );
};

export default DisconnectedEnvironmentSwitch;
