import type {
  AddAction,
  ContextProvider,
  DashboardsOverviewHealthPrometheusSubsystem,
  FeatureFlag,
  FeatureFlagHookProvider,
  RoutePage,
  StandaloneRoutePage,
} from '@openshift-console/dynamic-plugin-sdk';
import type {
  ConsolePluginBuildMetadata,
  EncodedExtension,
} from '@openshift-console/dynamic-plugin-sdk-webpack';

export const exposedModules: ConsolePluginBuildMetadata['exposedModules'] = {
  ConsoleStandAlone: './utils/components/Consoles/ConsoleStandAlone.tsx',
  dashboardExtensions: './utils/extensions/dashboard/index.ts',
  enableKubevirtDynamicFlag: './utils/flags/enableKubevirtDynamicFlag.ts',
  HardwareDevicesPage: './utils/components/HardwareDevices/HardwareDevicesPage.tsx',
  icons: './utils/icons.tsx',
  modalProvider: './utils/components/ModalProvider/ModalProvider.tsx',
  useEnableKubevirtMenuFlags: './utils/flags/useEnableKubevirtMenuFlags.ts',
  useShowMigrationSectionFLag: './utils/flags/useShowMigrationSectionFlag.ts',
  useShowResourceSeparatorFlag: './utils/flags/useShowResourceSeparatorFlag.ts',
  useVirtualizationNavVisibilityFlag: './utils/flags/useVirtualizationNavVisibilityFlag.ts',
};

export const extensions: EncodedExtension[] = [
  {
    properties: {
      provider: { $codeRef: 'modalProvider.ModalProvider' },
      useValueHook: { $codeRef: 'modalProvider.useModalValue' },
    },
    type: 'console.context-provider',
  } as EncodedExtension<ContextProvider>,
  {
    properties: {
      handler: { $codeRef: 'enableKubevirtDynamicFlag.enableKubevirtDynamicFlag' },
    },
    type: 'console.flag',
  } as EncodedExtension<FeatureFlag>,
  {
    properties: {
      handler: { $codeRef: 'useEnableKubevirtMenuFlags.useEnableKubevirtMenuFlags' },
    },
    type: 'console.flag/hookProvider',
  } as EncodedExtension<FeatureFlagHookProvider>,
  {
    properties: {
      handler: {
        $codeRef: 'useVirtualizationNavVisibilityFlag.useVirtualizationNavVisibilityFlag',
      },
    },
    type: 'console.flag/hookProvider',
  } as EncodedExtension<FeatureFlagHookProvider>,
  {
    properties: {
      handler: { $codeRef: 'useShowResourceSeparatorFlag.useShowResourceSeparatorFlag' },
    },
    type: 'console.flag/hookProvider',
  } as EncodedExtension<FeatureFlagHookProvider>,
  {
    properties: {
      description: '%plugin__kubevirt-plugin~Create a VirtualMachine from a template%',
      groupId: 'developer-catalog',
      href: '/vm-wizard',
      icon: { $codeRef: 'icons.vmIconElement' },
      id: 'dev-catalog-virtualization',
      label: '%plugin__kubevirt-plugin~VirtualMachines%',
    },
    type: 'dev-console.add/action',
  } as EncodedExtension<AddAction>,

  {
    properties: {
      component: {
        $codeRef: 'HardwareDevicesPage',
      },
      path: ['/hardwaredevices'],
    },
    type: 'console.page/route',
  } as EncodedExtension<RoutePage>,

  {
    properties: {
      healthHandler: {
        $codeRef: 'dashboardExtensions.getKubevirtHealthState',
      },
      name: '%plugin__kubevirt-plugin~OpenShift Virtualization%',
      popupComponent: { $codeRef: 'dashboardStatus.default' },
      popupTitle: '%plugin__kubevirt-plugin~OpenShift Virtualization%',
      queries: ['kubevirt_hyperconverged_operator_health_status'],
      title: '%plugin__kubevirt-plugin~OpenShift Virtualization%',
    },
    type: 'console.dashboards/overview/health/prometheus',
  } as EncodedExtension<DashboardsOverviewHealthPrometheusSubsystem>,
  {
    properties: {
      component: { $codeRef: 'ConsoleStandAlone' },
      exact: false,
      path: ['/k8s/ns/:ns/kubevirt.io~v1~VirtualMachine/:name/console/standalone'],
    },
    type: 'console.page/route/standalone',
  } as EncodedExtension<StandaloneRoutePage>,
];
