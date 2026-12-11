import { Template } from '@kubevirt-utils/resources/template';
import { vmSignal } from '@kubevirt-utils/store/customizeInstanceType';
import { act, renderHook } from '@testing-library/react';
import useVMWizardStore from '@virtualmachines/creation-wizard/state/vm-wizard-store/useVMWizardStore';
import { resolveVMFromTemplate } from '@virtualmachines/creation-wizard/steps/TemplateStep/hooks/utils';

import useCreateVMFromTemplate from './useCreateVMFromTemplate';

jest.mock('@kubevirt-utils/extensions/telemetry/telemetry', () => ({
  logTemplateFlowEvent: jest.fn(),
}));
jest.mock('@kubevirt-utils/hooks/useKubevirtTranslation', () => {
  const translate = (key: string, options?: Record<string, string>) =>
    key.replace(/{{(\w+)}}/g, (_, name) => options?.[name] ?? '');
  return { t: translate, useKubevirtTranslation: () => ({ t: translate }) };
});
jest.mock('@kubevirt-utils/hooks/useKubevirtUserSettings/useKubevirtUserSettings', () => ({
  __esModule: true,
  default: jest.fn(() => [undefined]),
}));
jest.mock('@virtualmachines/creation-wizard/steps/TemplateStep/hooks/utils', () => ({
  resolveVMFromTemplate: jest.fn(),
}));

const mockResolveVMFromTemplate = jest.mocked(resolveVMFromTemplate);

const buildTemplate = (parameters: unknown[]): Template =>
  ({
    kind: 'Template',
    metadata: { name: 'my-template', namespace: 'openshift' },
    objects: [],
    parameters,
  } as unknown as Template);

const buildVM = () => ({
  apiVersion: 'kubevirt.io/v1',
  kind: 'VirtualMachine',
  metadata: { name: 'my-vm' },
  spec: { template: { spec: {} } },
});

const buildService = () => ({
  apiVersion: 'v1',
  kind: 'Service',
  metadata: { name: 'my-service' },
});

describe('useCreateVMFromTemplate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useVMWizardStore.getState().resetWizardState();
    useVMWizardStore.setState({ project: 'my-project' });
    vmSignal.value = null;
  });

  it('fails with a message and reopens the drawer when a required parameter is missing', async () => {
    useVMWizardStore.getState().setSelectedTemplate(
      buildTemplate([
        { name: 'DB_HOST', required: true },
        { name: 'OTHER', required: true },
      ]),
    );
    const { result } = renderHook(() => useCreateVMFromTemplate());

    let success: boolean;
    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(false);
    expect(mockResolveVMFromTemplate).not.toHaveBeenCalled();
    expect(useVMWizardStore.getState().templateProcessError).toBe(
      'DB_HOST must be filled in to continue.',
    );
    expect(useVMWizardStore.getState().templatesDrawerIsOpen).toBe(true);
    expect(useVMWizardStore.getState().lastProcessedTemplateKey).toBe('');
  });

  it('blocks a too-short required password, even when the parameter is generated', async () => {
    useVMWizardStore
      .getState()
      .setSelectedTemplate(
        buildTemplate([
          { generate: 'expression', name: 'CLOUD_USER_PASSWORD', required: true, value: 'abc' },
        ]),
      );
    const { result } = renderHook(() => useCreateVMFromTemplate());

    let success: boolean;
    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(false);
    expect(mockResolveVMFromTemplate).not.toHaveBeenCalled();
    expect(useVMWizardStore.getState().templateProcessError).toContain(
      'Minimum password length is',
    );
    expect(useVMWizardStore.getState().templatesDrawerIsOpen).toBe(true);
    expect(useVMWizardStore.getState().lastProcessedTemplateKey).toBe('');
  });

  it('does not block a required generated password with an empty value', async () => {
    useVMWizardStore
      .getState()
      .setSelectedTemplate(
        buildTemplate([
          { generate: 'expression', name: 'CLOUD_USER_PASSWORD', required: true, value: '' },
        ]),
      );
    mockResolveVMFromTemplate.mockResolvedValue({ additionalObjects: [], vm: buildVM() } as never);
    const { result } = renderHook(() => useCreateVMFromTemplate());

    let success: boolean;
    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(true);
    expect(mockResolveVMFromTemplate).toHaveBeenCalledTimes(1);
    expect(useVMWizardStore.getState().templateProcessError).toBeNull();
  });

  it('sets templateProcessError, reopens the drawer and returns false when processing fails', async () => {
    useVMWizardStore
      .getState()
      .setSelectedTemplate(buildTemplate([{ name: 'DB_HOST', required: true, value: 'db' }]));
    useVMWizardStore.getState().setTemplateAdditionalObjects([buildService()]);
    mockResolveVMFromTemplate.mockRejectedValue(new Error('processing exploded'));
    const { result } = renderHook(() => useCreateVMFromTemplate());

    let success: boolean;
    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(false);
    expect(useVMWizardStore.getState().templateProcessError).toBe('processing exploded');
    expect(useVMWizardStore.getState().templateAdditionalObjects).toEqual([]);
    expect(useVMWizardStore.getState().templatesDrawerIsOpen).toBe(true);
    expect(useVMWizardStore.getState().lastProcessedTemplateKey).toBe('');
    expect(result.current.isProcessing).toBe(false);
  });

  it('processes the template, stores the VM and clears the error on success', async () => {
    useVMWizardStore
      .getState()
      .setSelectedTemplate(buildTemplate([{ name: 'DB_HOST', required: true, value: 'db' }]));
    useVMWizardStore.getState().setTemplateProcessError('stale error');
    mockResolveVMFromTemplate.mockResolvedValue({
      additionalObjects: [buildService()],
      vm: buildVM(),
    } as never);
    const { result } = renderHook(() => useCreateVMFromTemplate());

    let success: boolean;
    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(true);
    expect(mockResolveVMFromTemplate).toHaveBeenCalledTimes(1);
    expect(useVMWizardStore.getState().templateProcessError).toBeNull();
    expect(useVMWizardStore.getState().lastProcessedTemplateKey).toBe(
      'Template//openshift/my-template',
    );
    expect(vmSignal.value?.metadata?.namespace).toBe('my-project');
    expect(useVMWizardStore.getState().templateAdditionalObjects).toEqual([buildService()]);
    expect(result.current.isProcessing).toBe(false);
  });

  it('returns true without reprocessing an already processed template', async () => {
    useVMWizardStore
      .getState()
      .setSelectedTemplate(buildTemplate([{ name: 'DB_HOST', required: true, value: 'db' }]));
    useVMWizardStore.getState().setLastProcessedTemplateKey('Template//openshift/my-template');
    useVMWizardStore.getState().setTemplateAdditionalObjects([buildService()]);
    const { result } = renderHook(() => useCreateVMFromTemplate());

    let success: boolean;
    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(true);
    expect(mockResolveVMFromTemplate).not.toHaveBeenCalled();
    expect(useVMWizardStore.getState().templateAdditionalObjects).toEqual([buildService()]);
  });

  it('reads the latest store state when the callback runs (fresh parameter edits)', async () => {
    useVMWizardStore
      .getState()
      .setSelectedTemplate(buildTemplate([{ name: 'DB_HOST', required: true }]));
    mockResolveVMFromTemplate.mockResolvedValue({
      additionalObjects: [],
      vm: buildVM(),
    } as never);
    const { result } = renderHook(() => useCreateVMFromTemplate());

    // edit committed after the hook rendered, without re-render
    useVMWizardStore
      .getState()
      .setSelectedTemplate(buildTemplate([{ name: 'DB_HOST', required: true, value: 'db' }]));

    let success: boolean;
    await act(async () => {
      success = await result.current.createVMFromTemplate();
    });

    expect(success).toBe(true);
    expect(mockResolveVMFromTemplate).toHaveBeenCalledTimes(1);
  });
});
