const flushPromises = async () => {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
};

jest.mock('@openshift-console/dynamic-plugin-sdk', () => ({
  k8sList: jest
    .fn()
    .mockResolvedValue([{ metadata: { name: 'openshift-virtualization-os-images' } }]),
}));

const mockStartMigration = jest.fn();
let mockMigrationModuleFails = false;

jest.mock(
  '@kubevirt-utils/hooks/useKubevirtUserSettings/utils/migrateLegacyKubevirtUserSettings',
  () => ({
    get startLegacyKubevirtUserSettingsMigration() {
      if (mockMigrationModuleFails) throw new Error('Loading chunk failed');
      return mockStartMigration;
    },
  }),
);

beforeEach(() => {
  jest.resetModules();
  jest.clearAllMocks();
  mockMigrationModuleFails = false;
});

describe('operatorNamespace', () => {
  it('starts the legacy migration lazily with the resolved operator namespace', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { operatorNamespaceSignal } = require('./operatorNamespace');
    await flushPromises();

    expect(operatorNamespaceSignal.value).toBe('openshift-cnv');
    expect(mockStartMigration).toHaveBeenCalledWith('openshift-cnv');
  });

  it('settles the legacy migration when loading the migration module fails', async () => {
    mockMigrationModuleFails = true;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { operatorNamespaceSignal } = require('./operatorNamespace');
    await flushPromises();

    expect(operatorNamespaceSignal.value).toBe('openshift-cnv');
    expect(mockStartMigration).not.toHaveBeenCalled();
    // Same module registry as operatorNamespace (modules are reset for every test)
    const { isLegacyMigrationSettled } =
      await import('@kubevirt-utils/hooks/useKubevirtUserSettings/legacyMigrationState');
    expect(isLegacyMigrationSettled()).toBe(true);
  });
});
