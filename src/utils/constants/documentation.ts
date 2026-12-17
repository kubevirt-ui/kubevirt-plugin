import pluginMetadata from '../../../plugin-metadata';

export const PLUGIN_VERSION = pluginMetadata.version;

const REDHAT_BASE_URL = 'https://www.redhat.com';
const RH_ACCESS_URL = 'https://access.redhat.com';
const K8_DOC_OBJ_URL = 'https://kubernetes.io/docs/concepts/overview/working-with-objects';
const K8S_PERSISTENT_VOLUMES_URL =
  'https://kubernetes.io/docs/concepts/storage/persistent-volumes/';
const KV_UG_URL = 'https://kubevirt.io';
const RH_DOC_URL = 'https://docs.redhat.com/documentation';
const OCP_TOPIC_DOC_URL = `${RH_DOC_URL}/openshift_container_platform/latest`;
const RH_OPENSHIFT_DOC_URL = `${RH_DOC_URL}/red_hat_openshift/latest`;
const RHOSV_DOC_URL = `${RH_DOC_URL}/red_hat_openshift_virtualization/latest`;
const RHACM_DOC_URL = `${RH_DOC_URL}/red_hat_advanced_cluster_management_for_kubernetes`;

export const documentationURL = {
  AAQ_OPERATOR: `${RHOSV_DOC_URL}/configure-virt_about_aaq_operator`,
  ACCESS_MODE: `${K8S_PERSISTENT_VOLUMES_URL}/#access-modes`,
  ANNOTATIONS: `${K8_DOC_OBJ_URL}/annotations/`,
  AUTOCOMPUTE_CPU_LIMITS: `${KV_UG_URL}/user-guide/virtual_machines/resources_requests_and_limits/`,
  CDI_UPLOAD_SUPPORTED_TYPES: `${RHOSV_DOC_URL}/configure-virt_cdi_supported_operations_matrix`,
  CHECKUPS: `${RHOSV_DOC_URL}/observe-virt_establish_performance_baselines`,
  CLOUDINIT_INFO: 'https://cloudinit.readthedocs.io/en/latest/index.html',
  CREATING_VMS_FROM_TEMPLATES: `${RHOSV_DOC_URL}/administer-virt_create_vms_from_templates`,
  CRON_INFO: `${REDHAT_BASE_URL}/sysadmin/automate-linux-tasks-cron`,
  DATA_FOUNDATION_OPERATOR: `${RH_DOC_URL}/red_hat_openshift_data_foundation/latest/html-single/red_hat_openshift_data_foundation_architecture/index`,
  DATAVOLUME_PREALLOCATIONS: `${RHOSV_DOC_URL}/configure-virt_about_preallocation`,
  DECLARATIVE_HOTPLUG_VOLUMES: `${KV_UG_URL}/user-guide/storage/hotplug_volumes/#enabling-hotplug-volume-support`,
  DESCHEDULER: `${KV_UG_URL}/user-guide/operations/node_assignment/#node-balancing-with-descheduler`,
  DESCHEDULER_ENABLING: `${RHOSV_DOC_URL}/optimize-virt_configuring_descheduler_evictions`,
  DEV_PREVIEW: `${RH_ACCESS_URL}/support/offerings/devpreview`,
  DYNAMIC_SSH_KEY_INJECTION: `${RHOSV_DOC_URL}/administer-virt_about_static_and_dynamic_ssh_keys`,
  FREE_PAGE_REPORTING:
    'https://developers.redhat.com/articles/2024/03/13/save-memory-openshift-virtualization-using-free-page-reporting',
  HIGHLIGHTS: `${RHOSV_DOC_URL}/whats_new-virt_5_0_release_notes_content`,
  HUGEPAGES: `${OCP_TOPIC_DOC_URL}/optimize-what_huge_pages_do__understand_huge_pages_fundamentals__ocp_hugepages`,
  INSTANCE_TYPES_USER_GUIDE: `${KV_UG_URL}/user-guide/virtual_machines/instancetypes#virtualmachinepreference`,
  LABELS: `${K8_DOC_OBJ_URL}/labels/`,
  METADATA:
    'https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#metadata',
  MIGRATION_CONFIGURATION: `${KV_UG_URL}/api-reference/main/definitions.html#_v1_migrationconfiguration`,
  MIGRATION_POLICIES: `${RHOSV_DOC_URL}/migrate-virt_live_migration_policies`,
  MTV_OPERATOR: `${RH_DOC_URL}/migration_toolkit_for_virtualization/2.9/html/installing_and_using_the_migration_toolkit_for_virtualization/index`,
  NAME: `${K8_DOC_OBJ_URL}/names`,
  NAMESPACE_DOC: `${K8_DOC_OBJ_URL}/namespaces/`,
  NETWORKING: `${RHOSV_DOC_URL}/configure-virt_connect_vms_to_open_vswitch_bridge_network`,
  NMSTATE_OPERATOR: `${RH_OPENSHIFT_DOC_URL}/networking-k8s_nmstate_installing_the_kubernetes_nmstate_operator`,
  NODEPORTS: `${RHOSV_DOC_URL}/configure-conditional_virt_about_services`,
  NON_VCPU_LINK: `${RHOSV_DOC_URL}/observe-conditional_virt_querying_metrics`,
  OPERATIONS: `${OCP_TOPIC_DOC_URL}/html/operators/index`,
  OS_IMAGE_CENTOS: 'https://cloud.centos.org/centos/',
  OS_IMAGE_FEDORA: 'https://alt.fedoraproject.org/cloud/',
  OS_IMAGE_OTHER: 'https://alt.fedoraproject.org/cloud/',
  OS_IMAGE_RHEL: `${RH_ACCESS_URL}/downloads/content/479`,
  OS_IMAGE_WINDOWS: 'https://www.microsoft.com/en-us/software-download/windows10ISO',
  PASST: `${KV_UG_URL}/user-guide/network/net_binding_plugins/passt/#vm-passt-network-interface`,
  PIPELINES_INSTALL: `${RH_DOC_URL}/red_hat_openshift_pipelines/1.24/html/installing_and_configuring/installing-pipelines`,
  PROJECTS: `${OCP_TOPIC_DOC_URL}/develop-applications_projects_overview`,
  REDHAT_BLOG: `${REDHAT_BASE_URL}/blog/channel/red-hat-openshift`,
  RHACM: RHACM_DOC_URL,
  SNAPSHOT: `${OCP_TOPIC_DOC_URL}/storage-persistent_storage_csi_snapshots_overview`,
  STORAGE_PROFILES: `${RHOSV_DOC_URL}/configure-conditional_virt_configuring_storage_profiles_intro`,
  SUPPORT_URL: `${RH_ACCESS_URL}/articles/4234591`,
  SYSPREP: `${KV_UG_URL}/user-guide/user_workloads/startup_scripts/#sysprep`,
  TAINTS_TOLERATION: `${RHOSV_DOC_URL}/configure-virt_hyperconverged_object_node_placement_rules`,
  TECH_PREVIEW: `${RH_ACCESS_URL}/support/offerings/techpreview`,
  vCPU_LINK: `${RHOSV_DOC_URL}/observe-conditional_virt_querying_metrics`,
  VIRT_MANAGER_DOWNLOAD: 'https://virt-manager.org/download.html',
  VIRT_SECONDARY_NETWORK: `${RHOSV_DOC_URL}/configure-virt_connect_vms_to_linux_bridge_network`,
  VIRTCTL_CLI: `${RHOSV_DOC_URL}/administer-virt_installing_virtctl_binary`,
  VIRTIO_WIN_DRIVERS: `${RHOSV_DOC_URL}/administer-virt_apply_fleet_provisioning_standards`,
  VIRTUALIZATION_BLOG: `https://cloud.redhat.com/learn/topics/virtualization/`,
  VIRTUALIZATION_WHAT_YOU_CAN_DO: `${RHOSV_DOC_URL}/discover-conditional_virt_what_you_can_do_with_virt`,
  VM_MEMORY_RESOURCE_LIMITS: `${RHOSV_DOC_URL}/configure-virt_setting_resource_quota_limits_for_vms`,
  VOLUME_MODE: `${K8S_PERSISTENT_VOLUMES_URL}/#volume-mode`,
};
