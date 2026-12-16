import { setCustomizeWizardVMSignal } from '@kubevirt-utils/signals/customizeWizardVMSignal';
import { type WizardStepType } from '@patternfly/react-core';
import { act, renderHook } from '@testing-library/react';
import { useVMWizard } from '@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext';
import useCreateVMFromTemplate from '@virtualmachines/wizard/steps/TemplateStep/hooks/useCreateVMFromTemplate';
import { VMCreationMethod, VMWizardStep } from '@virtualmachines/wizard/utils/constants';
import {
  publishGeneratedVM,
  resetGeneratedVMBaseline,
} from '@virtualmachines/wizard/utils/publishGeneratedVM';

import useGenerateVM from '../steps/InstanceTypesSteps/hooks/useGenerateVM/useGenerateVM';
import useVMGenerationNavClick from './useVMGenerationNavClick';

jest.mock('@virtualmachines/wizard/state/vm-wizard-context/VMWizardContext', () => ({
  useVMWizard: jest.fn(),
}));
jest.mock('../steps/InstanceTypesSteps/hooks/useGenerateVM/useGenerateVM', () => jest.fn());
jest.mock('@virtualmachines/wizard/steps/TemplateStep/hooks/useCreateVMFromTemplate', () =>
  jest.fn(),
);
jest.mock('@virtualmachines/wizard/utils/publishGeneratedVM', () => ({
  publishGeneratedVM: jest.fn(),
  resetGeneratedVMBaseline: jest.fn(),
}));
jest.mock('@kubevirt-utils/signals/customizeWizardVMSignal', () => ({
  ...jest.requireActual('@kubevirt-utils/signals/customizeWizardVMSignal'),
  setCustomizeWizardVMSignal: jest.fn(),
}));

const mockUseVMWizard = jest.mocked(useVMWizard);
const mockUseGenerateVM = jest.mocked(useGenerateVM);
const mockUseCreateVMFromTemplate = jest.mocked(useCreateVMFromTemplate);
const mockPublishGeneratedVM = jest.mocked(publishGeneratedVM);
const mockResetGeneratedVMBaseline = jest.mocked(resetGeneratedVMBaseline);
const mockSetCustomizeWizardVMSignal = jest.mocked(setCustomizeWizardVMSignal);

const GENERATED_VM = { metadata: { name: 'generated-vm' } };
const CLUSTER = 'local-cluster';
const PROJECT = 'test-namespace';

const createStep = (id: VMWizardStep, index: number): WizardStepType =>
  ({ id, index }) as WizardStepType;

const CUSTOMIZATION_STEP = createStep(VMWizardStep.CUSTOMIZATION, 5);
const REVIEW_STEP = createStep(VMWizardStep.REVIEW_AND_CREATE, 6);

describe('useVMGenerationNavClick (CNV-103382)', () => {
  const createVMFromTemplate = jest.fn();
  const goToStepByIndex = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseVMWizard.mockReturnValue({
      getValues: jest.fn(() => ({ cluster: CLUSTER, project: PROJECT })),
    } as unknown as ReturnType<typeof useVMWizard>);
    mockUseGenerateVM.mockReturnValue({
      generatedVM: GENERATED_VM,
      loaded: true,
    } as unknown as ReturnType<typeof useGenerateVM>);
    createVMFromTemplate.mockResolvedValue(true);
    mockUseCreateVMFromTemplate.mockReturnValue({
      createVMFromTemplate,
      isProcessing: false,
    });
  });

  describe('InstanceType', () => {
    it.each([
      VMWizardStep.DEPLOYMENT_DETAILS,
      VMWizardStep.GUEST_OS,
      VMWizardStep.BOOT_SOURCE,
      VMWizardStep.COMPUTE_RESOURCES,
    ])('publishes the regenerated VM when jumping from %s to Customization', async (stepId) => {
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.INSTANCE_TYPE));

      await act(async () => {
        await result.current.handleNavItemClick(
          CUSTOMIZATION_STEP,
          createStep(stepId, 0),
          goToStepByIndex,
        );
      });

      expect(mockPublishGeneratedVM).toHaveBeenCalledTimes(1);
      expect(mockPublishGeneratedVM).toHaveBeenCalledWith(GENERATED_VM, {
        cluster: CLUSTER,
        creationMethod: VMCreationMethod.INSTANCE_TYPE,
        project: PROJECT,
      });
      expect(goToStepByIndex).toHaveBeenCalledWith(CUSTOMIZATION_STEP.index);
      expect(mockPublishGeneratedVM.mock.invocationCallOrder[0]).toBeLessThan(
        goToStepByIndex.mock.invocationCallOrder[0],
      );
    });

    it.each([
      ['Customization -> Review', CUSTOMIZATION_STEP, REVIEW_STEP],
      ['Review -> Customization', REVIEW_STEP, CUSTOMIZATION_STEP],
    ])('does not publish on %s', async (_, activeStep, targetStep) => {
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.INSTANCE_TYPE));

      await act(async () => {
        await result.current.handleNavItemClick(targetStep, activeStep, goToStepByIndex);
      });

      expect(mockPublishGeneratedVM).not.toHaveBeenCalled();
      expect(goToStepByIndex).toHaveBeenCalledWith(targetStep.index);
    });
  });

  describe('InstanceType publish failure', () => {
    beforeEach(() => {
      mockPublishGeneratedVM.mockImplementation(() => {
        throw new Error('malformed draft');
      });
    });

    afterEach(() => {
      mockPublishGeneratedVM.mockReset();
    });

    it('falls back to the generated VM and still navigates when publishing throws', async () => {
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.INSTANCE_TYPE));

      await act(async () => {
        await result.current.handleNavItemClick(
          CUSTOMIZATION_STEP,
          createStep(VMWizardStep.COMPUTE_RESOURCES, 0),
          goToStepByIndex,
        );
      });

      expect(mockResetGeneratedVMBaseline).toHaveBeenCalledTimes(1);
      expect(mockSetCustomizeWizardVMSignal).toHaveBeenCalledWith(GENERATED_VM);
      expect(goToStepByIndex).toHaveBeenCalledWith(CUSTOMIZATION_STEP.index);
    });

    it('does not throw from publishInstanceTypeDraft when publishing throws', () => {
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.INSTANCE_TYPE));

      expect(() => result.current.publishInstanceTypeDraft()).not.toThrow();
      expect(mockResetGeneratedVMBaseline).toHaveBeenCalledTimes(1);
      expect(mockSetCustomizeWizardVMSignal).toHaveBeenCalledWith(GENERATED_VM);
    });

    it('leaves the draft and baseline alone when publishing succeeds', () => {
      mockPublishGeneratedVM.mockImplementation(() => undefined);
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.INSTANCE_TYPE));

      result.current.publishInstanceTypeDraft();

      expect(mockResetGeneratedVMBaseline).not.toHaveBeenCalled();
      expect(mockSetCustomizeWizardVMSignal).not.toHaveBeenCalled();
    });
  });

  describe('Template', () => {
    const TEMPLATE_STEP = createStep(VMWizardStep.TEMPLATE, 1);

    it('creates the VM from the template before navigating', async () => {
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.TEMPLATE));

      await act(async () => {
        await result.current.handleNavItemClick(CUSTOMIZATION_STEP, TEMPLATE_STEP, goToStepByIndex);
      });

      expect(createVMFromTemplate).toHaveBeenCalledTimes(1);
      expect(mockPublishGeneratedVM).not.toHaveBeenCalled();
      expect(goToStepByIndex).toHaveBeenCalledWith(CUSTOMIZATION_STEP.index);
    });

    it('stays on the current step when creating the VM from the template fails', async () => {
      createVMFromTemplate.mockResolvedValue(false);
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.TEMPLATE));

      await act(async () => {
        await result.current.handleNavItemClick(CUSTOMIZATION_STEP, TEMPLATE_STEP, goToStepByIndex);
      });

      expect(createVMFromTemplate).toHaveBeenCalledTimes(1);
      expect(goToStepByIndex).not.toHaveBeenCalled();
    });

    it('does not create the VM from the template on Customization -> Review', async () => {
      const { result } = renderHook(() => useVMGenerationNavClick(VMCreationMethod.TEMPLATE));

      await act(async () => {
        await result.current.handleNavItemClick(REVIEW_STEP, CUSTOMIZATION_STEP, goToStepByIndex);
      });

      expect(createVMFromTemplate).not.toHaveBeenCalled();
      expect(goToStepByIndex).toHaveBeenCalledWith(REVIEW_STEP.index);
    });
  });
});
