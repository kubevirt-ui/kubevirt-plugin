import type { FC } from 'react';

import ExternalLink from '@kubevirt-utils/components/ExternalLink/ExternalLink';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Label, Tooltip, TooltipPosition } from '@patternfly/react-core';

import '@kubevirt-utils/styles/tooltip.scss';
import './NUMABadge.scss';

const NUMABadge: FC = () => {
  const { t } = useKubevirtTranslation();

  const tooltipContent = (
    <div>
      <div>{t('Virtual NUMA topology is configured for this virtual machine.')}</div>
      <ExternalLink
        href="https://kubevirt.io/user-guide/virtual_machines/numa/"
        text={t('Learn more')}
      />
    </div>
  );

  return (
    <Tooltip
      className="rich-tooltip numa-badge-tooltip"
      content={tooltipContent}
      isContentLeftAligned
      position={TooltipPosition.right}
    >
      <Label className="numa-badge" color="grey" isCompact>
        {t('vNUMA')}
      </Label>
    </Tooltip>
  );
};

export default NUMABadge;
