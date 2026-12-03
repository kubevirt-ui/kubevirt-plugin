/**
 * Early MF flag expose: keep this module free of shared barrels and cross-expose imports.
 * Side effects that need heavy deps must use dynamic import() only.
 */
import { useEffect, useMemo } from 'react';
import useMultipleAccessReviews from 'src/views/cdi-upload-provider/hooks/useMultipleAccessReviews';

import {
  modelToGroupVersionKind,
  ProjectModel,
  VirtualMachineModel,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import useKubevirtHyperconvergeConfiguration from '@kubevirt-utils/hooks/useKubevirtHyperconvergeConfiguration';
import { getHyperconvergedRoleAggregationStrategy } from '@kubevirt-utils/resources/hyperconverged/selectors';
import { getName } from '@kubevirt-utils/resources/shared/metadata';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import {
  type K8sResourceCommon,
  type K8sVerb,
  type SetFeatureFlag,
  useK8sWatchResource,
} from '@openshift-console/dynamic-plugin-sdk';

import { FLAG_KUBEVIRT_VIRTUALIZATION_NAV, HCO_MANUAL_ROLE_AGGREGATION_STRATEGY } from './consts';

export const useVirtualizationNavVisibilityFlag = (setFeatureFlag: SetFeatureFlag): void => {
  const hcConfiguration = useKubevirtHyperconvergeConfiguration();
  const { hcConfig, hcError, hcLoaded } = hcConfiguration;

  const [projects, projectsLoaded] = useK8sWatchResource<K8sResourceCommon[]>({
    groupVersionKind: modelToGroupVersionKind(ProjectModel),
    isList: true,
    namespaced: false,
  });

  const strategy = getHyperconvergedRoleAggregationStrategy(hcConfig);

  const isManualRoleAggregation = useMemo(
    () => strategy === HCO_MANUAL_ROLE_AGGREGATION_STRATEGY,
    [strategy],
  );

  const fetchAccessReview = hcLoaded && projectsLoaded && isManualRoleAggregation;

  const projectNames = useMemo(
    () =>
      (projects ?? [])
        .map((project) => getName(project))
        .filter((projectName): projectName is string => !isEmpty(projectName))
        .sort((a, b) => a.localeCompare(b)),
    [projects],
  );

  const accessReviewAttributes = useMemo(
    () =>
      fetchAccessReview
        ? projectNames.map((name) => ({
            group: VirtualMachineModel.apiGroup,
            namespace: name,
            resource: VirtualMachineModel.plural,
            verb: 'list' as K8sVerb,
          }))
        : [],
    [fetchAccessReview, projectNames],
  );

  const [allowed, accessReviewsLoading] = useMultipleAccessReviews(accessReviewAttributes);

  const isAllowed = useMemo(() => allowed.some((accessReview) => accessReview.allowed), [allowed]);

  useEffect(() => {
    if (hcError) {
      setFeatureFlag(FLAG_KUBEVIRT_VIRTUALIZATION_NAV, false);
      return;
    }

    if (!hcLoaded) return;

    // CNV is not installed — hide local Virtualization nav and perspective.
    if (isEmpty(hcConfig)) {
      setFeatureFlag(FLAG_KUBEVIRT_VIRTUALIZATION_NAV, false);
      return;
    }

    if (!isManualRoleAggregation) {
      setFeatureFlag(FLAG_KUBEVIRT_VIRTUALIZATION_NAV, true);
      return;
    }

    if (isAllowed) {
      setFeatureFlag(FLAG_KUBEVIRT_VIRTUALIZATION_NAV, true);
      return;
    }

    if (accessReviewsLoading && !isAllowed) {
      setFeatureFlag(FLAG_KUBEVIRT_VIRTUALIZATION_NAV, false);
      return;
    }

    setFeatureFlag(FLAG_KUBEVIRT_VIRTUALIZATION_NAV, false);
  }, [
    setFeatureFlag,
    isAllowed,
    hcConfig,
    isManualRoleAggregation,
    hcLoaded,
    hcError,
    accessReviewsLoading,
  ]);
};
