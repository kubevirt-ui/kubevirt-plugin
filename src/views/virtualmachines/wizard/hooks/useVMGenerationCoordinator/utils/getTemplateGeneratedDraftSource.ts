import { getResourceKey } from '@kubevirt-utils/resources/shared/metadata';

import { type TemplateGenerationSource } from './getTemplateGenerationSource';

export type TemplateGeneratedDraftSource = Omit<
  TemplateGenerationSource,
  'description' | 'folder' | 'selectedTemplate'
> & {
  templateKey: string;
};

export const getTemplateGeneratedDraftSource = (
  source: TemplateGenerationSource,
): TemplateGeneratedDraftSource => {
  const {
    description: _description,
    folder: _folder,
    selectedTemplate,
    ...generationInputs
  } = source;

  return {
    ...generationInputs,
    templateKey: getResourceKey(selectedTemplate),
  };
};
