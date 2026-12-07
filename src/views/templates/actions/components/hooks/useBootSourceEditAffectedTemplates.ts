import { useMemo } from 'react';

import {
  modelToGroupVersionKind,
  TemplateModel,
  type V1Template,
} from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  TEMPLATE_DATA_SOURCE_NAME_PARAMETER,
  TEMPLATE_DATA_SOURCE_NAMESPACE_PARAMETER,
} from '@kubevirt-utils/resources/template/utils/constants';
import { getTemplateParameterValue } from '@kubevirt-utils/resources/template/utils/selectors';
import { useK8sWatchResource } from '@openshift-console/dynamic-plugin-sdk';

const useBootSourceEditAffectedTemplates = (obj: V1Template): V1Template[] => {
  const [allTemplates] = useK8sWatchResource<V1Template[]>({
    groupVersionKind: modelToGroupVersionKind(TemplateModel),
    isList: true,
  });

  const affectedTemplates = useMemo(() => {
    if (!allTemplates) {
      return [];
    }
    return allTemplates.filter((template) => {
      const dataSourceName = getTemplateParameterValue(
        template,
        TEMPLATE_DATA_SOURCE_NAME_PARAMETER,
      );
      const dataSourceNamespace = getTemplateParameterValue(
        template,
        TEMPLATE_DATA_SOURCE_NAMESPACE_PARAMETER,
      );
      return (
        dataSourceName &&
        dataSourceNamespace &&
        getTemplateParameterValue(obj, TEMPLATE_DATA_SOURCE_NAME_PARAMETER) === dataSourceName &&
        getTemplateParameterValue(obj, TEMPLATE_DATA_SOURCE_NAMESPACE_PARAMETER) ===
          dataSourceNamespace
      );
    });
  }, [allTemplates, obj]);

  return affectedTemplates;
};

export default useBootSourceEditAffectedTemplates;
