import { type NavigateFunction } from 'react-router';

import { navigateExitFromWizard, navigateReplaceExitFromWizard } from './navigateExitFromWizard';

const VM_LIST_URL = '/k8s/ns/default/kubevirt.io~v1~VirtualMachine';

describe('navigateReplaceExitFromWizard', () => {
  it('should replace-navigate to the destination', () => {
    const navigate = jest.fn() as jest.MockedFunction<NavigateFunction>;

    navigateReplaceExitFromWizard(navigate, VM_LIST_URL);

    expect(navigate).toHaveBeenCalledWith(VM_LIST_URL, { replace: true });
  });
});

describe('navigateExitFromWizard', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should pop once then replace-navigate after popstate', () => {
    window.history.pushState({}, '', '/vm-wizard');
    window.history.pushState({}, '', '/vm-wizard');

    const navigate = jest.fn() as jest.MockedFunction<NavigateFunction>;
    const goSpy = jest.spyOn(window.history, 'go').mockImplementation(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    navigateExitFromWizard(navigate, VM_LIST_URL);
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(goSpy).toHaveBeenCalledWith(-1);
    expect(navigate).toHaveBeenCalledWith(VM_LIST_URL, { replace: true });
    expect(navigate).toHaveBeenCalledTimes(1);

    goSpy.mockRestore();
  });

  it('should not navigate until popstate settles the pop', () => {
    window.history.pushState({}, '', '/vm-wizard');
    window.history.pushState({}, '', '/vm-wizard');

    const navigate = jest.fn() as jest.MockedFunction<NavigateFunction>;
    jest.spyOn(window.history, 'go').mockImplementation(() => {});

    navigateExitFromWizard(navigate, VM_LIST_URL);

    expect(navigate).not.toHaveBeenCalled();
  });

  it('should replace-navigate without popping when history has only one entry', () => {
    const lengthSpy = jest.spyOn(window.history, 'length', 'get').mockReturnValue(1);
    const navigate = jest.fn() as jest.MockedFunction<NavigateFunction>;
    const goSpy = jest.spyOn(window.history, 'go');

    navigateExitFromWizard(navigate, VM_LIST_URL);

    expect(goSpy).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(VM_LIST_URL, { replace: true });

    lengthSpy.mockRestore();
    goSpy.mockRestore();
  });
});
