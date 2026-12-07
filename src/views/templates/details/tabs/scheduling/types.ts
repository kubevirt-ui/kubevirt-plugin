import type { Template } from '@kubevirt-utils/resources/template/utils/types';

export type TemplateSchedulingGridProps = {
  editable: boolean;
  template: Template;
};

export type TemplateSchedulingGridDetailsProps = TemplateSchedulingGridProps & {
  onSubmit: (updatedTemplate: Template) => Promise<Template | void>;
};
