import { useMemo } from 'react';

import { type V1beta1DataSource } from '@kubevirt-ui-ext/kubevirt-api/containerized-data-importer';
import { getUID } from '@kubevirt-utils/resources/shared/metadata';
import { useSingleClusterAvailableSources } from '@kubevirt-utils/resources/template/hooks/useSingleClusterAvailableSources';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { getAvailableTemplates } from '@virtualmachines/wizard/steps/TemplateStep/components/TemplatesCatalog/utils/getAvailableTemplates';

import useTemplates from './useTemplates';

type UseTemplatesWithAvailableSource = (args: { clusterOverride?: string; namespace?: string }) => {
  availableDataSources: Record<string, V1beta1DataSource>;
  availableTemplatesUID: Set<string>;
  bootSourcesLoaded: boolean;
  error: unknown;
  loaded: boolean;
  templates: Template[];
};

const useTemplatesWithAvailableSource: UseTemplatesWithAvailableSource = ({
  clusterOverride,
  namespace,
}) => {
  const {
    allTemplates: templates,
    error: loadError,
    loaded,
  } = useTemplates(namespace, clusterOverride);

  const {
    availableDataSources,
    availablePVCs,
    loaded: bootSourcesLoaded,
  } = useSingleClusterAvailableSources(templates, loaded);

  const availableTemplatesUID = useMemo(() => {
    const availableTemplates = getAvailableTemplates(
      availableDataSources,
      availablePVCs,
      templates,
      loaded,
    );
    return new Set(availableTemplates.map((template) => getUID(template)));
  }, [availableDataSources, availablePVCs, templates, loaded]);

  return {
    availableDataSources,
    availableTemplatesUID,
    bootSourcesLoaded,
    error: loadError,
    loaded,
    templates,
  };
};

export default useTemplatesWithAvailableSource;
