import { mountWinDriversToVM } from '@kubevirt-utils/resources/vm/utils/disk/drivers';

import { replaceTemplateVM } from './helpers';
import { getTemplateVirtualMachineObject } from './selectors';
import { type Template } from './types';

export const mountWinDriversToTemplate = async (template: Template): Promise<Template> => {
  const virtualMachine = getTemplateVirtualMachineObject(template);

  const newVM = await mountWinDriversToVM(virtualMachine);

  return replaceTemplateVM(template, newVM);
};
