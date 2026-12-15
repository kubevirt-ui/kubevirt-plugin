import type { TFunction } from 'i18next';

import { createDNS1123LabelSchema } from '@kubevirt-utils/utils/createDNS1123LabelSchema';
import { DNS1123LabelMaxLength, isDNS1123Label } from '@kubevirt-utils/utils/validation';
import * as yup from '@kubevirt-utils/yup';

import type { BootableVolumeWizardProjectAndVolumeValues } from '../types';

import { requiredString } from './shared/utils';

export const volumeNameInputSchema = yup
  .string()
  .defined()
  .test(
    'volume-name-input',
    (value) =>
      Boolean(value?.trim()) && value.length <= DNS1123LabelMaxLength && isDNS1123Label(value),
  );

export const createProjectAndVolumeSchema = (
  t: TFunction,
): yup.ObjectSchema<BootableVolumeWizardProjectAndVolumeValues> =>
  yup.object({
    description: yup.string().defined(),
    destinationProject: requiredString().defined(),
    volumeName: createDNS1123LabelSchema(t),
  });
