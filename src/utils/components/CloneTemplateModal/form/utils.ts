import { getDisplayName, getName } from '@kubevirt-utils/resources/shared/metadata';
import type { Template } from '@kubevirt-utils/resources/template/utils/types';
import { getRandomChars } from '@kubevirt-utils/utils/nameGenerators';

import { getTemplateBootSourcePVC } from '../utils';

import { type CloneTemplateFormValues } from './types';

const getInitialPVCName = (template: Template): string => {
  const pvc = getTemplateBootSourcePVC(template);
  return pvc ? `${pvc.name}-clone` : '';
};

const generateTemplateName = (template: Template): string => {
  return template ? `${getName(template)}-${getRandomChars(9)}` : '';
};

export const getInitialFormValues = (
  template: Template | undefined,
  sourceProject: string,
  targetProject: string,
): CloneTemplateFormValues => {
  return {
    isCloneStorageEnabled: false,
    pvcName: getInitialPVCName(template),
    sourceProject,
    targetProject,
    template,
    templateDisplayName: getDisplayName(template) ?? '',
    templateName: generateTemplateName(template),
    templateProvider: '',
  };
};
