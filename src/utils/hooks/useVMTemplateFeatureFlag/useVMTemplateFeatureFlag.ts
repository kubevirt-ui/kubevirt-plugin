import { K8S_OPS } from '@kubevirt-utils/constants/constants';
import useCanPatchHyperConverged from '@kubevirt-utils/hooks/useCanPatchHyperConverged';
import useHyperConvergeConfiguration, {
  type HyperConverged,
} from '@kubevirt-utils/hooks/useHyperConvergeConfiguration';
import { getHyperConvergedModelFromResource } from '@kubevirt-utils/resources/hyperconverged/model';
import { getAnnotations } from '@kubevirt-utils/resources/shared/metadata';
import { escapeJsonPointerToken, isEmpty } from '@kubevirt-utils/utils/utils';
import useClusterParam from '@multicluster/hooks/useClusterParam';
import { kubevirtK8sPatch } from '@multicluster/k8sRequests';
import { type Patch } from '@openshift-console/dynamic-plugin-sdk';

import { ADD_TEMPLATE_FEATURE_GATE_PATCH, KUBEVIRT_JSONPATCH_ANNOTATION } from './constants';
import useIsVMTemplateFeatureEnabled from './useIsVMTemplateFeatureEnabled';
import { isTemplatePatch, parseJsonPatchAnnotation } from './utils';

type UseVMTemplateFeatureFlag = (clusterOverride?: string) => {
  canEdit: boolean;
  featureEnabled: boolean;
  loading: boolean;
  toggleFeature: (isChecked: boolean) => Promise<HyperConverged>;
};

const useVMTemplateFeatureFlag: UseVMTemplateFeatureFlag = (clusterOverride) => {
  const clusterParam = useClusterParam();
  const cluster = clusterOverride ?? clusterParam;

  const { featureEnabled, loading: featureEnabledLoading } = useIsVMTemplateFeatureEnabled(cluster);

  const [hyperConvergeConfiguration, hcConfigLoaded] = useHyperConvergeConfiguration(cluster);

  const [canPatchHyperConverged] = useCanPatchHyperConverged(cluster);

  return {
    canEdit: canPatchHyperConverged,
    featureEnabled,
    loading: featureEnabledLoading || !hcConfigLoaded,
    toggleFeature: (isChecked: boolean): Promise<HyperConverged> => {
      if (!hyperConvergeConfiguration) {
        return Promise.reject(new Error('HyperConverged configuration is not loaded'));
      }

      const annotations = getAnnotations(hyperConvergeConfiguration) ?? {};
      const currentValue = annotations[KUBEVIRT_JSONPATCH_ANNOTATION];
      let operations = parseJsonPatchAnnotation(currentValue);

      if (isChecked) {
        if (!operations.some(isTemplatePatch)) {
          operations.push(ADD_TEMPLATE_FEATURE_GATE_PATCH);
        }
      } else {
        operations = operations.filter((patch) => !isTemplatePatch(patch));
      }

      const hasAnnotations = !isEmpty(annotations);

      const patch: Patch[] = [
        ...(!hasAnnotations ? [{ op: K8S_OPS.ADD, path: '/metadata/annotations', value: {} }] : []),
        {
          op:
            hasAnnotations && KUBEVIRT_JSONPATCH_ANNOTATION in annotations
              ? K8S_OPS.REPLACE
              : K8S_OPS.ADD,
          path: `/metadata/annotations/${escapeJsonPointerToken(KUBEVIRT_JSONPATCH_ANNOTATION)}`,
          value: JSON.stringify(operations),
        },
      ];

      return kubevirtK8sPatch({
        cluster,
        data: patch,
        model: getHyperConvergedModelFromResource(hyperConvergeConfiguration),
        resource: hyperConvergeConfiguration,
      });
    },
  };
};

export default useVMTemplateFeatureFlag;
