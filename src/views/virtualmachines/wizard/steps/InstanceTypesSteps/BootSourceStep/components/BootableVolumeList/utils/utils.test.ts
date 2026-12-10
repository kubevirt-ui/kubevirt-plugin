import { ALL_PROJECTS } from '@kubevirt-utils/hooks/constants';
import { OS_IMAGES_NS } from '@kubevirt-utils/utils/utils';

import { getEffectiveVolumeNamespace } from './utils';

describe('getEffectiveVolumeNamespace', () => {
  it('uses all projects for admins when no namespace is selected', () => {
    expect(getEffectiveVolumeNamespace('', true)).toBe(ALL_PROJECTS);
  });

  it('keeps all projects selected for admins', () => {
    expect(getEffectiveVolumeNamespace(ALL_PROJECTS, true)).toBe(ALL_PROJECTS);
  });

  it('keeps non-admin volume lists scoped to OS images when namespace is unset or all projects', () => {
    expect(getEffectiveVolumeNamespace('', false)).toBe(OS_IMAGES_NS);
    expect(getEffectiveVolumeNamespace(ALL_PROJECTS, false)).toBe(OS_IMAGES_NS);
  });

  it('preserves an explicitly selected namespace', () => {
    expect(getEffectiveVolumeNamespace('my-project', true)).toBe('my-project');
    expect(getEffectiveVolumeNamespace('my-project', false)).toBe('my-project');
  });
});
