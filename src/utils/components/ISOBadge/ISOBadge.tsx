import { type FC } from 'react';

import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { Badge, Tooltip } from '@patternfly/react-core';

import '@kubevirt-utils/styles/tooltip.scss';

type ISOBadgeProps = {
  name: string;
};

const ISOBadge: FC<ISOBadgeProps> = ({ name }) => {
  const { t } = useKubevirtTranslation();

  return (
    <Tooltip className="rich-tooltip" content={name}>
      <Badge isRead>{t('ISO')}</Badge>
    </Tooltip>
  );
};

export default ISOBadge;
