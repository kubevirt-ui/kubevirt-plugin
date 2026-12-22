import { type K8sVerb, useAccessReview } from '@openshift-console/dynamic-plugin-sdk';

export const useCanViewAlerts = (): boolean => {
  const [canViewPrometheusRules] = useAccessReview({
    group: 'monitoring.coreos.com',
    resource: 'prometheusrules',
    verb: 'get' as K8sVerb,
  });

  return canViewPrometheusRules;
};
