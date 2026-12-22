import { type FC } from 'react';
import { Link } from 'react-router';

import { VirtualMachineModel } from '@kubevirt-ui-ext/kubevirt-api/console';
import { AlertType, type SimplifiedAlert } from '@kubevirt-utils/components/AlertsCard/utils/types';
import { useCanViewAlerts } from '@kubevirt-utils/components/AlertsCard/utils/useCanViewAlerts';
import { alertIcon } from '@kubevirt-utils/components/AlertsCard/utils/utils';
import { getPanicAlertDisplayName } from '@kubevirt-utils/components/PanicDeviceDescriptionItem/utils/panicAlerts';
import Timestamp from '@kubevirt-utils/components/Timestamp/Timestamp';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';

import './AlertStatusItem.scss';

type AlertStatusItemProps = {
  alertDetails: SimplifiedAlert;
  alertType: AlertType;
};

const AlertStatusItem: FC<AlertStatusItemProps> = ({ alertDetails, alertType }) => {
  const { t } = useKubevirtTranslation();
  const canViewAlerts = useCanViewAlerts();
  const { alertName, description, isVMAlert, link, time } = alertDetails;
  const Icon = alertIcon[alertType];

  const linkText =
    alertType === AlertType.Critical ? t('View alert') : t('View {{alertType}}', { alertType });
  const displayName = getPanicAlertDisplayName(alertName, t);

  return (
    <div className="alert-item">
      <div className="alert-item__icon co-dashboard-icon">
        <Icon />
      </div>
      <div className="alert-item__text">
        <div className="alert-item__message">
          <div className="alert-item__header alert-item__text pf-v6-u-text-color-subtle">
            <span className="co-resource-item__resource-name">
              {isVMAlert && (
                <span className="co-m-resource-icon co-m-resource-icon--md alert-item__resource-icon">
                  {VirtualMachineModel.abbr}
                </span>
              )}
              <Timestamp className="alert-item__timestamp" hideIcon timestamp={time} />
            </span>
          </div>
          <div className="alert-name" title={alertName}>
            {displayName}
          </div>
          <span className="alert-item__text co-break-word">{description}</span>
          {canViewAlerts && (
            <div className="alert-item__more">
              <Link to={link}>{linkText}</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AlertStatusItem;
