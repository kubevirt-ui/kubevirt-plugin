export const VM_ACTION_PERFORMED = 'VM Action Performed';
export const VM_BULK_ACTION_PERFORMED = 'VM Bulk Action Performed';

export const VIEW_YAML_AND_CLI_CLICKED = 'View YAML & CLI button clicked';

export const BOOTABLE_VOLUME_SELECTED = 'Bootable volume selected';
export const INSTANCETYPE_SELECTED = 'InstanceType selected';
export const TEMPLATE_SELECTED = 'Template selected';

// Legacy VM creation flow events — fired only from the Catalog flow.
// The current creation wizard uses the VM_CREATION_* events below instead.
export const CREATE_VM_BUTTON_CLICKED = 'Create VirtualMachine button clicked';
export const CANCEL_CREATE_VM_BUTTON_CLICKED = 'Cancel Create VirtualMachine button clicked';
export const CREATE_VM_SUCCEEDED = 'Create VirtualMachine succeeded';
export const CREATE_VM_FAILED = 'Create VirtualMachine failed';

export const CUSTOMIZE_VM_BUTTON_CLICKED = 'Customize VirtualMachine button clicked';
export const CANCEL_CUSTOMIZE_VM_BUTTON_CLICKED = 'Cancel Customize VirtualMachine button clicked';
export const CUSTOMIZE_PAGE_CREATE_VM_BUTTON_CLICKED = 'Customize VirtualMachine button clicked';
export const CUSTOMIZE_VM_SUCCEEDED = 'Customize VirtualMachine succeeded';
export const CUSTOMIZE_VM_FAILED = 'Customize InstanceTypes VirtualMachine flow failed';

export const createVMFlowTypes = {
  InstanceTypes: 'InstanceTypes',
  Template: 'Template',
};

// VM Creation — fired from the current creation wizard (replaces the legacy CREATE_VM_* events).
export const VM_CREATION_STARTED = 'VM Creation Started';
export const VM_CREATED = 'VM Created';
export const VM_CREATION_FAILED = 'VM Creation Failed';

export const VM_NETWORK_CREATION_STARTED = 'VM Network creation started';
export const VM_NETWORK_CREATED = 'VM Network created';
export const VM_NETWORK_CREATION_FAILED = 'VM Network creation failed';
export const VM_NETWORK_VLAN_ENABLED = 'VM Network VLAN enabled';
export const VM_NETWORK_MTU_CHANGED = 'VM Network MTU changed';
export const VM_NETWORK_ABANDONED = 'VM Network abandoned';
