import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';

import { useModal } from '@kubevirt-utils/components/ModalProvider/ModalProvider';
import {
  resetInFlightToastStore,
  useInFlightToastStore,
} from '@kubevirt-utils/hooks/useInFlightToast/inFlightToastStore';
import { getBootableVolumeUploadKey } from '@kubevirt-utils/hooks/useInFlightToast/keys/uploadKeys';
import { act, renderHook } from '@testing-library/react';

import ExitWizardModal from '../components/ExitWizardModal';
import PendingBootableVolumeUploadsModal from '../components/PendingBootableVolumeUploadsModal/PendingBootableVolumeUploadsModal';
import { useVMWizardForm } from '../form/VMWizardFormProvider';
import useWizardExitURL from '../hooks/useWizardExitURL';
import { useWizardNavigationGuard } from './useWizardNavigationGuard';
import WizardNavigationGuardProvider from './WizardNavigationGuardProvider';

jest.mock('@kubevirt-utils/components/ModalProvider/ModalProvider', () => ({
  useModal: jest.fn(),
}));

jest.mock('react-hook-form', () => ({
  useWatch: jest.fn(),
}));

jest.mock('../form/VMWizardFormProvider', () => ({
  useVMWizardForm: jest.fn(),
}));

jest.mock('react-router', () => ({
  useNavigate: jest.fn(),
}));

jest.mock('../hooks/useWizardBeforeUnload', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../hooks/useWizardExitURL', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('../hooks/utils/navigateExitFromWizard', () => ({
  navigateExitFromWizard: jest.fn((navigate, destination: string) =>
    navigate(destination, { replace: true }),
  ),
  navigateReplaceExitFromWizard: jest.fn((navigate, destination: string) =>
    navigate(destination, { replace: true }),
  ),
}));

const mockUseModal = useModal as jest.Mock;
const mockUseVMWizardForm = useVMWizardForm as jest.Mock;
const mockUseNavigate = useNavigate as jest.Mock;
const mockUseWatch = useWatch as jest.Mock;
const mockUseWizardExitURL = useWizardExitURL as jest.Mock;

const OFF_WIZARD_PATH = '/k8s/ns/ns/virtualmachines';
const VM_LIST_EXIT_URL = '/k8s/ns/test-ns/kubevirt.io~v1~VirtualMachine';

type GuardMocks = {
  createModal: jest.Mock;
  getValues: jest.Mock;
  navigate: jest.Mock;
  setValue: jest.Mock;
};

const installMocks = ({
  isDirty = true,
  isHistoryEntry = true,
  pendingUploadKeys = [],
}: {
  isDirty?: boolean;
  isHistoryEntry?: boolean;
  pendingUploadKeys?: string[];
} = {}): GuardMocks => {
  const createModal = jest.fn();
  const navigate = jest.fn();
  let currentPendingUploadKeys = pendingUploadKeys;
  const getValues = jest.fn(() => currentPendingUploadKeys);
  const setValue = jest.fn((_field, uploadKeys: string[]) => {
    currentPendingUploadKeys = uploadKeys;
  });

  mockUseVMWizardForm.mockReturnValue({ control: {}, formState: { isDirty }, getValues, setValue });
  mockUseWatch.mockImplementation(() => currentPendingUploadKeys);
  mockUseWizardExitURL.mockReturnValue({ isHistoryEntry, url: VM_LIST_EXIT_URL });
  mockUseModal.mockReturnValue({ createModal });
  mockUseNavigate.mockReturnValue(navigate);

  return { createModal, getValues, navigate, setValue };
};

const renderGuard = () =>
  renderHook(() => useWizardNavigationGuard(), { wrapper: WizardNavigationGuardProvider });

describe('WizardNavigationGuardProvider', () => {
  const originalPushState = window.history.pushState;
  const originalReplaceState = window.history.replaceState;

  beforeEach(() => {
    window.history.pushState = originalPushState;
    window.history.replaceState = originalReplaceState;
    originalPushState.call(window.history, {}, '', '/vm-wizard');
    resetInFlightToastStore();
    jest.clearAllMocks();
  });

  afterEach(() => {
    window.history.pushState = originalPushState;
    window.history.replaceState = originalReplaceState;
  });

  it('should patch pushState and replaceState, then restore them on unmount', () => {
    installMocks();

    const { unmount } = renderGuard();

    expect(window.history.pushState).not.toBe(originalPushState);
    expect(window.history.replaceState).not.toBe(originalReplaceState);

    unmount();

    expect(window.history.pushState).toBe(originalPushState);
    expect(window.history.replaceState).toBe(originalReplaceState);
  });

  it('should not restore History methods when another wrapper owns the slot', () => {
    installMocks();

    const { unmount } = renderGuard();

    const laterPush: History['pushState'] = jest.fn();
    const laterReplace: History['pushState'] = jest.fn();
    window.history.pushState = laterPush;
    window.history.replaceState = laterReplace;

    unmount();

    expect(window.history.pushState).toBe(laterPush);
    expect(window.history.replaceState).toBe(laterReplace);
  });

  it('should block a dirty replaceState away from the wizard', () => {
    const { createModal } = installMocks({ isDirty: true });

    renderGuard();

    act(() => {
      window.history.replaceState({}, '', OFF_WIZARD_PATH);
    });

    expect(createModal).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe('/vm-wizard');

    const modal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    expect(modal.type).toBe(ExitWizardModal);
  });

  it('should allow replaceState that stays on a wizard url', () => {
    const { createModal, navigate } = installMocks({ isDirty: true });

    renderGuard();

    act(() => {
      window.history.replaceState({}, '', '/vm-wizard?perspective=admin');
    });

    expect(createModal).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe('/vm-wizard');
  });

  it('should leave on browser Back without confirmation when the form is clean', () => {
    const { createModal, navigate } = installMocks({ isDirty: false });
    const goSpy = jest.spyOn(window.history, 'go');

    renderGuard();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(createModal).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(goSpy).toHaveBeenCalledWith(-1);

    goSpy.mockRestore();
  });

  it('should re-arm the sentinel and confirm before leaving on dirty Back', () => {
    const { createModal } = installMocks({ isDirty: true });
    const goSpy = jest.spyOn(window.history, 'go');

    renderGuard();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(createModal).toHaveBeenCalledTimes(1);
    expect(goSpy).not.toHaveBeenCalled();

    goSpy.mockRestore();
  });

  it('should reuse the opening history entry when confirming browser Back exit', () => {
    const { createModal, navigate } = installMocks({ isDirty: true });
    const goSpy = jest.spyOn(window.history, 'go');

    renderGuard();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    const exitModal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    act(() => {
      exitModal.props.onExit();
    });

    expect(navigate).not.toHaveBeenCalled();
    expect(goSpy).toHaveBeenCalledWith(-2);

    goSpy.mockRestore();
  });

  it('should reuse the opening history entry when Cancel is confirmed', () => {
    const { createModal, navigate } = installMocks({ isDirty: true });
    const goSpy = jest.spyOn(window.history, 'go');

    renderGuard();

    act(() => {
      window.history.pushState({}, '', VM_LIST_EXIT_URL);
    });

    const exitModal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    act(() => {
      exitModal.props.onExit();
    });

    expect(navigate).not.toHaveBeenCalled();
    expect(goSpy).toHaveBeenCalledWith(-2);

    goSpy.mockRestore();
  });

  it('should reuse the opening history entry when Cancel does not need confirmation', () => {
    const { createModal, navigate } = installMocks({ isDirty: false });
    const goSpy = jest.spyOn(window.history, 'go');

    renderGuard();

    act(() => {
      window.history.pushState({}, '', VM_LIST_EXIT_URL);
    });

    expect(createModal).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(goSpy).toHaveBeenCalledWith(-2);

    goSpy.mockRestore();
  });

  it('should use the generated VM list fallback when no opening history entry is known', () => {
    const { createModal, navigate } = installMocks({ isDirty: true, isHistoryEntry: false });

    renderGuard();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    const exitModal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    act(() => {
      exitModal.props.onExit();
    });

    expect(navigate).toHaveBeenCalledWith(VM_LIST_EXIT_URL, { replace: true });
  });

  it('should confirm before leaving when an upload is active even if the form is clean', () => {
    const uploadKey = getBootableVolumeUploadKey('namespace', 'volume', 'cluster');
    useInFlightToastStore.getState().uploads.actions.startUpload(uploadKey, {
      fileName: 'volume.img',
    });
    const { createModal } = installMocks({
      isDirty: false,
      pendingUploadKeys: [uploadKey],
    });

    renderGuard();

    act(() => {
      window.history.replaceState({}, '', OFF_WIZARD_PATH);
    });

    expect(createModal).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe('/vm-wizard');

    const modal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    expect(modal.type).toBe(ExitWizardModal);
    expect(modal.props.pendingBootableVolumeUploads.uploadKeys).toEqual([uploadKey]);
  });

  it('should release the guard and navigate in one call via completeWizardAndNavigate', () => {
    const { createModal, navigate } = installMocks({ isDirty: true });

    const { result } = renderGuard();

    act(() => {
      result.current.completeWizardAndNavigate('/k8s/ns/ns/virtualmachines/my-vm');
    });

    expect(navigate).toHaveBeenCalledWith('/k8s/ns/ns/virtualmachines/my-vm', { replace: true });

    // The guard is released, so History writes are no longer intercepted.
    act(() => {
      window.history.replaceState({}, '', OFF_WIZARD_PATH);
    });

    expect(createModal).not.toHaveBeenCalled();
  });

  it('should ask whether to keep an unused bootable volume upload before completing the wizard', () => {
    const uploadKey = getBootableVolumeUploadKey('namespace', 'volume', 'cluster');
    const diskUploadKey = 'vm-disk/cluster/namespace/vm/disk';
    useInFlightToastStore.getState().uploads.actions.startUpload(uploadKey, {
      fileName: 'volume.img',
    });
    const { createModal, navigate, setValue } = installMocks({
      pendingUploadKeys: [uploadKey, diskUploadKey],
    });
    const { result } = renderGuard();

    act(() => {
      result.current.completeWizardAndNavigate('/k8s/ns/ns/virtualmachines/my-vm');
    });

    expect(navigate).not.toHaveBeenCalled();
    expect(createModal).toHaveBeenCalledTimes(1);

    const modal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    expect(modal.type).toBe(PendingBootableVolumeUploadsModal);

    act(() => {
      modal.props.onKeepUploads();
    });

    expect(setValue).toHaveBeenCalledWith('customization.pendingUploadKeys', [diskUploadKey]);
    expect(navigate).toHaveBeenCalledWith('/k8s/ns/ns/virtualmachines/my-vm', { replace: true });
  });

  it('should continue without prompting when the pending upload has already finished', () => {
    const uploadKey = getBootableVolumeUploadKey('namespace', 'volume', 'cluster');
    const uploadActions = useInFlightToastStore.getState().uploads.actions;
    uploadActions.startUpload(uploadKey, { fileName: 'volume.img' });
    uploadActions.completeUpload(uploadKey);
    const { createModal, navigate, setValue } = installMocks({
      pendingUploadKeys: [uploadKey],
    });
    const { result } = renderGuard();

    act(() => {
      result.current.completeWizardAndNavigate('/k8s/ns/ns/virtualmachines/my-vm');
    });

    expect(createModal).not.toHaveBeenCalled();
    expect(setValue).toHaveBeenCalledWith('customization.pendingUploadKeys', []);
    expect(navigate).toHaveBeenCalledWith('/k8s/ns/ns/virtualmachines/my-vm', { replace: true });
  });

  it('should cancel pending bootable volume uploads before completing navigation', async () => {
    const uploadKey = getBootableVolumeUploadKey('namespace', 'volume', 'cluster');
    const cancelUpload = jest.fn().mockResolvedValue(undefined);
    useInFlightToastStore.getState().uploads.actions.startUpload(uploadKey, {
      cancelUpload,
      fileName: 'volume.img',
    });
    const { createModal, navigate, setValue } = installMocks({
      pendingUploadKeys: [uploadKey],
    });
    const { result } = renderGuard();

    act(() => {
      result.current.completeWizardAndNavigate('/k8s/ns/ns/virtualmachines/my-vm');
    });

    const modal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    await act(async () => {
      await modal.props.onCancelUploads();
    });

    act(() => {
      modal.props.onContinue();
    });

    expect(cancelUpload).toHaveBeenCalledTimes(1);
    expect(setValue).toHaveBeenCalledWith('customization.pendingUploadKeys', []);
    expect(navigate).toHaveBeenCalledWith('/k8s/ns/ns/virtualmachines/my-vm', { replace: true });
  });

  it('should include pending bootable volume uploads in the exit confirmation', () => {
    const uploadKey = getBootableVolumeUploadKey('namespace', 'volume', 'cluster');
    useInFlightToastStore.getState().uploads.actions.startUpload(uploadKey, {
      fileName: 'volume.img',
    });
    const { createModal, navigate } = installMocks({ pendingUploadKeys: [uploadKey] });
    renderGuard();

    act(() => {
      window.history.replaceState({}, '', OFF_WIZARD_PATH);
    });

    const exitModal = createModal.mock.calls[0][0]({
      appendTo: () => document.body,
      isOpen: true,
      onClose: jest.fn(),
    });

    expect(createModal).toHaveBeenCalledTimes(1);
    expect(exitModal.type).toBe(ExitWizardModal);
    expect(exitModal.props.pendingBootableVolumeUploads.uploadKeys).toEqual([uploadKey]);
    expect(navigate).not.toHaveBeenCalled();

    act(() => {
      exitModal.props.pendingBootableVolumeUploads.onKeepUploads();
    });

    expect(navigate).toHaveBeenCalledWith(OFF_WIZARD_PATH, { replace: true });
  });
});
