import { useEffect, useState } from 'react';
import { useWatch } from 'react-hook-form';

import { type V1Template } from '@kubevirt-ui-ext/kubevirt-api/console';
import {
  createTemplateDraft,
  generateParamsWithPrettyName,
  replaceTemplateParameters,
} from '@kubevirt-utils/resources/template/utils/helpers';
import { processOpenShiftTemplate } from '@kubevirt-utils/resources/template/utils/processOpenShiftTemplate';
import { getParameters } from '@kubevirt-utils/resources/template/utils/selectors';
import {
  isVirtualMachineTemplate,
  type Template,
} from '@kubevirt-utils/resources/template/utils/types';
import { isEmpty } from '@kubevirt-utils/utils/isEmpty';
import { useVMWizardForm } from '@virtualmachines/wizard/form/VMWizardFormProvider';

const useVMTemplateGeneratedParams = (
  template: Template,
  namespaceOverride?: string,
): [template: Template, loading: boolean, error: Error] => {
  const { control } = useVMWizardForm();
  const [cluster, project] = useWatch({
    control,
    name: ['deployment.cluster', 'deployment.project'],
  });
  const [error, setError] = useState<Error>();
  const namespace = [namespaceOverride, project].find((ns) => Boolean(ns)) ?? '';
  const [templateWithGeneratedValues, setTemplateWithGeneratedValues] = useState<Template>();
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!template) return;
    const parameters = generateParamsWithPrettyName(template);
    const { excludedParameters, parametersToGenerate } = parameters.reduce(
      (acc, parameter) => {
        if (parameter?.generate) {
          acc.parametersToGenerate.push(parameter);
          return acc;
        }

        acc.excludedParameters.push(parameter);
        return acc;
      },
      { excludedParameters: [], parametersToGenerate: [] },
    );

    // VirtualMachineTemplates are processed on Next, not on selection.
    if (isEmpty(parametersToGenerate) || isVirtualMachineTemplate(template)) {
      setError(null);
      setLoading(false);
      setTemplateWithGeneratedValues(replaceTemplateParameters(template, parameters));
      return;
    }

    if (!namespace) {
      setError(null);
      setLoading(false);
      setTemplateWithGeneratedValues(replaceTemplateParameters(template, parameters));
      return;
    }

    setLoading(true);
    const templateDraft = createTemplateDraft(template, namespace, parametersToGenerate);

    processOpenShiftTemplate(templateDraft as V1Template, namespace, cluster)
      .then((processedTemplate) => {
        const mergedParameters = [
          ...(getParameters(processedTemplate) ?? []),
          ...excludedParameters,
        ];

        setTemplateWithGeneratedValues(replaceTemplateParameters(templateDraft, mergedParameters));
        setError(null);
        setLoading(false);
      })
      .catch((apiError: Error) => {
        setTemplateWithGeneratedValues(templateDraft);
        setError(apiError);
        setLoading(false);
      });
  }, [namespace, template, cluster]);

  return [templateWithGeneratedValues, loading, error];
};

export default useVMTemplateGeneratedParams;
