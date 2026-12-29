import { DEFAULT_PREFERENCE_LABEL } from '@kubevirt-utils/constants/instancetypes-and-preferences';
import { renderHook } from '@testing-library/react';

import { DROPDOWN_FORM_SELECTION, initialBootableVolumeState } from '../consts';
import type { AddBootableVolumeState } from '../types';

import { useAddBootableVolumeFormValidation } from './useAddBootableVolumeFormValidation';

const createBootableVolume = (
  overrides: Partial<AddBootableVolumeState> = {},
): AddBootableVolumeState => ({
  ...initialBootableVolumeState,
  bootableVolumeName: 'windows-server-2022-iso',
  labels: { [DEFAULT_PREFERENCE_LABEL]: 'centos.stream9' },
  pvcName: 'existing-pvc',
  pvcNamespace: 'default',
  ...overrides,
});

describe('useAddBootableVolumeFormValidation', () => {
  it('should accept a valid DNS-1123 volume name', () => {
    const { result } = renderHook(() =>
      useAddBootableVolumeFormValidation({
        bootableVolume: createBootableVolume(),
        sourceType: DROPDOWN_FORM_SELECTION.USE_EXISTING_PVC,
      }),
    );

    expect(result.current).toBe(true);
  });

  it('should reject an empty volume name', () => {
    const { result } = renderHook(() =>
      useAddBootableVolumeFormValidation({
        bootableVolume: createBootableVolume({ bootableVolumeName: '' }),
        sourceType: DROPDOWN_FORM_SELECTION.USE_EXISTING_PVC,
      }),
    );

    expect(result.current).toBe(false);
  });

  it('should reject a volume name that is not a DNS-1123 label', () => {
    const { result } = renderHook(() =>
      useAddBootableVolumeFormValidation({
        bootableVolume: createBootableVolume({
          bootableVolumeName: 'Windows Server 2022 ISO',
        }),
        sourceType: DROPDOWN_FORM_SELECTION.USE_EXISTING_PVC,
      }),
    );

    expect(result.current).toBe(false);
  });
});
