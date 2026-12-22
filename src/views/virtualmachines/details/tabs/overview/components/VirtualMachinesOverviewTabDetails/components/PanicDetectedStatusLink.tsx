import type { FC } from 'react';
import { Link } from 'react-router';

import type { SimplifiedAlert } from '@kubevirt-utils/components/AlertsCard/utils/types';
import { useCanViewAlerts } from '@kubevirt-utils/components/AlertsCard/utils/useCanViewAlerts';
import { isPanicAlertName } from '@kubevirt-utils/components/PanicDeviceDescriptionItem/utils/panicAlerts';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';

type PanicDetectedStatusLinkProps = {
  alerts: SimplifiedAlert[];
};

const PanicDetectedStatusLink: FC<PanicDetectedStatusLinkProps> = ({ alerts }) => {
  const { t } = useKubevirtTranslation();
  const canViewAlerts = useCanViewAlerts();

  const panicAlert = alerts.find((alert) => isPanicAlertName(alert.alertName));
  if (!panicAlert?.link) {
    return null;
  }

  return (
    <div data-test="panic-detected-status-link">
      {canViewAlerts ? (
        <Link to={panicAlert.link}>{t('Panic detected in guest OS')}</Link>
      ) : (
        <span>{t('Panic detected in guest OS')}</span>
      )}
    </div>
  );
};

export default PanicDetectedStatusLink;
