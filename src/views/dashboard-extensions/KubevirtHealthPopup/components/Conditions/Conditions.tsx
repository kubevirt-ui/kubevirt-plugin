import { type FC } from 'react';
import { Link } from 'react-router';

import { AlertType } from '@kubevirt-utils/components/AlertsCard/utils/types';
import useHyperConvergeConfiguration from '@kubevirt-utils/hooks/useHyperConvergeConfiguration';
import useInfrastructureAlerts from '@kubevirt-utils/hooks/useInfrastructureAlerts/useInfrastructureAlerts';
import { useKubevirtTranslation } from '@kubevirt-utils/hooks/useKubevirtTranslation';
import { getHyperConvergedModelFromResource } from '@kubevirt-utils/resources/hyperconverged/model';
import { getResourceUrl } from '@kubevirt-utils/resources/shared/resourceAccess';
import { Skeleton, StackItem } from '@patternfly/react-core';

import ConditionIcon from './ConditionIcon';
import { SEVERITY_TO_CONDITION_VALUE, VALUE_TO_LABEL } from './constants';

const Conditions: FC = () => {
  const { t } = useKubevirtTranslation();
  const [hyperConverge, hyperLoaded] = useHyperConvergeConfiguration();
  const { alerts, loaded } = useInfrastructureAlerts();

  if (!loaded || !hyperLoaded)
    return (
      <StackItem>
        <Skeleton screenreaderText={t('Loading contents')} />
      </StackItem>
    );

  const getConditionValue = (): number => {
    if (alerts?.[AlertType.Critical]?.length)
      return SEVERITY_TO_CONDITION_VALUE[AlertType.Critical];
    if (alerts?.[AlertType.Warning]?.length) return SEVERITY_TO_CONDITION_VALUE[AlertType.Warning];
    return SEVERITY_TO_CONDITION_VALUE.none;
  };

  const condition = getConditionValue();

  const label = t(VALUE_TO_LABEL[condition]);

  return (
    <>
      <StackItem>
        <div className="kv-health-popup__title">{t('Conditions')}</div>
      </StackItem>
      <StackItem className="kv-health-popup__alerts-count">
        <ConditionIcon conditionValue={condition} />
        <Link
          to={getResourceUrl({
            model: getHyperConvergedModelFromResource(hyperConverge),
            resource: hyperConverge,
          })}
        >
          {label}
        </Link>
      </StackItem>
    </>
  );
};

export default Conditions;
