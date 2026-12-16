import { type FC } from 'react';

import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import ExternalLink from '@kubevirt-utils/components/ExternalLink/ExternalLink';
import { documentationURL } from '@kubevirt-utils/constants/documentation';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import usePreference from '@kubevirt-utils/resources/preference/hooks/usePreference';
import { Alert, AlertActionLink } from '@patternfly/react-core';

import { getVirtIORecommendations, type VirtIORecommendationKind } from './virtioUtils';

type VirtIORecommendationPrimaryAction = {
  label: string;
  onClick: () => void;
};

type VirtIORecommendationAlertProps = {
  kind: VirtIORecommendationKind;
  onSwitchToVirtio?: (updatedVM: V1VirtualMachine) => void;
  primaryAction?: VirtIORecommendationPrimaryAction;
  titleHeadingLevel?: 'h2' | 'h3';
  vm: V1VirtualMachine;
};

const VirtIORecommendationAlert: FC<VirtIORecommendationAlertProps> = ({
  kind,
  onSwitchToVirtio,
  primaryAction,
  titleHeadingLevel = 'h3',
  vm,
}) => {
  const { t } = useKubevirtTranslation();
  const [preference, preferenceLoading] = usePreference(vm);
  const recommendation = getVirtIORecommendations(
    t,
    vm,
    preferenceLoading ? undefined : preference,
  )[kind];

  if (!recommendation.shouldShow) {
    return null;
  }

  const handlePrimaryAction = (): void => {
    if (primaryAction) {
      primaryAction.onClick();
      return;
    }

    onSwitchToVirtio?.(recommendation.switchToVirtio(vm));
  };

  return (
    <Alert
      actionLinks={
        <>
          <AlertActionLink onClick={handlePrimaryAction}>
            {primaryAction?.label ?? t('Switch all to VirtIO')}
          </AlertActionLink>
          <ExternalLink
            ariaLabel={t('Learn more about VirtIO drivers (opens in a new tab)')}
            href={documentationURL.VIRTIO_WIN_DRIVERS}
            text={t('Learn more')}
          />
        </>
      }
      className="pf-v6-u-mb-md"
      component={titleHeadingLevel}
      isInline
      isLiveRegion
      title={recommendation.title}
      variant="info"
    >
      {recommendation.description}
    </Alert>
  );
};

export default VirtIORecommendationAlert;
