import { useWatch } from 'react-hook-form';

import { getResourceKey } from '@kubevirt-utils/resources/shared';
import { act, renderHook } from '@testing-library/react';
import { useVMWizard } from '@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext';
import {
  CREATE_VM_FORM_FIELDS_UI_STATE,
  CREATE_VM_FORM_FIELDS_VM_DATA,
} from '@virtualmachines/wizard/state/vm-wizard-form/consts';
import {
  getVMObjectFromTemplate,
  resolveVMFromTemplate,
} from '@virtualmachines/wizard/steps/TemplateStep/hooks/utils';
import { VMCreationMethod } from '@virtualmachines/wizard/utils/constants';
import { publishGeneratedVM } from '@virtualmachines/wizard/utils/publishGeneratedVM';

import useCreateVMFromTemplate from './useCreateVMFromTemplate';

jest.mock('react-hook-form', () => ({ useWatch: jest.fn() }));
jest.mock('@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext', () => ({
  useVMWizard: jest.fn(),
}));
jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => ({
  useKubevirtTranslation: jest.fn(() => ({ t: (key: string) => key })),
}));
jest.mock('@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings', () => ({
  __esModule: true,
  default: jest.fn(() => [undefined]),
}));
jest.mock('@kubevirt-utils/extensions/telemetry/telemetry', () => ({
  logTemplateFlowEvent: jest.fn(),
}));
jest.mock('@kubevirt-utils/extensions/telemetry/vm-creation', () => ({
  logVMCreationFailedFromTemplate: jest.fn(),
}));
jest.mock(
  '@virtualmachines/wizard/steps/TemplateStep/components/TemplatesCatalogDrawer/utils/utils',
  () => ({ getFirstUnfulfilledRequiredParameter: jest.fn(() => undefined) }),
);
jest.mock('@virtualmachines/wizard/steps/TemplateStep/hooks/utils', () => ({
  getVMObjectFromTemplate: jest.fn(),
  resolveVMFromTemplate: jest.fn(),
}));
jest.mock('@virtualmachines/wizard/utils/publishGeneratedVM', () => ({
  publishGeneratedVM: jest.fn(),
}));

const mockUseWatch = jest.mocked(useWatch);
const mockUseVMWizard = jest.mocked(useVMWizard);
const mockGetVMObjectFromTemplate = jest.mocked(getVMObjectFromTemplate);
const mockResolveVMFromTemplate = jest.mocked(resolveVMFromTemplate);
const mockPublishGeneratedVM = jest.mocked(publishGeneratedVM);

const CLUSTER = 'local-cluster';
const PROJECT = 'test-namespace';
const SELECTED_TEMPLATE = {
  kind: 'Template',
  metadata: { name: 'rhel9-server-small', namespace: 'openshift' },
};
const SELECTED_KEY = getResourceKey(SELECTED_TEMPLATE);
const VM_DATA = {
  creationMethod: VMCreationMethod.TEMPLATE,
  description: 'user description',
  folder: 'folder',
  name: 'test-vm',
  project: PROJECT,
  selectedTemplate: SELECTED_TEMPLATE,
};
const RESOLVED_VM = { metadata: { name: 'resolved-vm' } };
const GENERATED_VM = { metadata: { name: 'generated-vm' } };

describe('useCreateVMFromTemplate (CNV-103382)', () => {
  const setValue = jest.fn();
  let lastProcessedTemplateKey: string | undefined;

  const renderCreateVMFromTemplate = () => renderHook(() => useCreateVMFromTemplate());

  beforeEach(() => {
    jest.clearAllMocks();
    lastProcessedTemplateKey = undefined;
    mockUseWatch.mockReturnValue(CLUSTER as never);
    mockUseVMWizard.mockReturnValue({
      control: {},
      getValues: jest.fn((path: string) => {
        if (path === CREATE_VM_FORM_FIELDS_VM_DATA.ROOT) return VM_DATA;
        if (path === CREATE_VM_FORM_FIELDS_UI_STATE.LAST_PROCESSED_TEMPLATE_KEY) {
          return lastProcessedTemplateKey;
        }
        return undefined;
      }),
      setValue,
    } as unknown as ReturnType<typeof useVMWizard>);
    mockResolveVMFromTemplate.mockResolvedValue({
      additionalObjects: [],
      vm: RESOLVED_VM,
    } as unknown as Awaited<ReturnType<typeof resolveVMFromTemplate>>);
    mockGetVMObjectFromTemplate.mockReturnValue(
      GENERATED_VM as unknown as ReturnType<typeof getVMObjectFromTemplate>,
    );
  });

  it('publishes the resolved VM with the wizard scope on a template switch', async () => {
    const { result } = renderCreateVMFromTemplate();
    let success = false;

    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(true);
    expect(mockGetVMObjectFromTemplate).toHaveBeenCalledWith(
      expect.objectContaining({
        description: VM_DATA.description,
        folder: VM_DATA.folder,
        namespace: PROJECT,
        selectedTemplate: SELECTED_TEMPLATE,
        vm: RESOLVED_VM,
      }),
    );
    expect(mockPublishGeneratedVM).toHaveBeenCalledTimes(1);
    expect(mockPublishGeneratedVM).toHaveBeenCalledWith(GENERATED_VM, {
      cluster: CLUSTER,
      creationMethod: VMCreationMethod.TEMPLATE,
      project: PROJECT,
    });
    expect(setValue).toHaveBeenCalledWith(
      CREATE_VM_FORM_FIELDS_UI_STATE.LAST_PROCESSED_TEMPLATE_KEY,
      SELECTED_KEY,
    );
  });

  it('skips resolving and publishing when the template was already processed', async () => {
    lastProcessedTemplateKey = SELECTED_KEY;
    const { result } = renderCreateVMFromTemplate();
    let success = false;

    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(true);
    expect(mockResolveVMFromTemplate).not.toHaveBeenCalled();
    expect(mockPublishGeneratedVM).not.toHaveBeenCalled();
  });

  it('does not publish and reports a failure when the template cannot be resolved', async () => {
    mockResolveVMFromTemplate.mockRejectedValue(new Error('resolve failed'));
    const { result } = renderCreateVMFromTemplate();
    let success = false;

    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(false);
    expect(mockPublishGeneratedVM).not.toHaveBeenCalled();
    expect(setValue).toHaveBeenCalledWith(
      CREATE_VM_FORM_FIELDS_UI_STATE.TEMPLATE_PROCESS_ERROR,
      'resolve failed',
    );
  });
});
