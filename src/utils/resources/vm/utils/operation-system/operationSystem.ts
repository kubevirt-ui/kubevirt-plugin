import { type V1VirtualMachine } from '@kubevirt-ui-ext/kubevirt-api/kubevirt';
import { getAnnotation } from '@kubevirt-utils/resources/shared/metadata';
import { ANNOTATIONS } from '@kubevirt-utils/resources/template/utils/annotations';
import { OS_NAME_LABELS } from '@kubevirt-utils/resources/template/utils/constants';
import {
  NAME_OS_TEMPLATE_ANNOTATION,
  OS_TEMPLATE_LABEL,
  VM_OS_ANNOTATION,
} from '@kubevirt-utils/resources/vm/utils/annotations';
import { getPreferenceMatcher } from '@kubevirt-utils/resources/vm/utils/selectors/domainSelectors';
import { type K8sResourceCommon } from '@openshift-console/dynamic-plugin-sdk';

/**
 * @date 3/16/2022 - 10:08:55 AM
 *
 * @typedef {LabelsOrAnnotationsMap}
 */
type LabelsOrAnnotationsMap = {
  [key: string]: string;
};

/**
 * @date 3/16/2022 - 10:08:55 AM
 * Get a key form object that start with {keyPrefix} prefix
 * @param {LabelsOrAnnotationsMap} obj - object to search
 * @param {string} keyPrefix - prefix to search
 * @returns {*}
 */
const getPrefixedKey = (
  obj: LabelsOrAnnotationsMap | undefined,
  keyPrefix: string,
): string | undefined =>
  obj ? Object.keys(obj).find((key) => key.startsWith(keyPrefix)) : undefined;

/**
 * @date 3/16/2022 - 10:08:55 AM
 * Get a value after '/' from a {key}
 * @param {string} key - key to search
 * @returns {*}
 */
const getSuffixValue = (key: string | undefined): string | undefined => {
  if (!key) return undefined;
  const index = key.lastIndexOf('/');
  return index > 0 ? key.substring(index + 1) : undefined;
};

/**
 * @date 3/16/2022 - 10:08:55 AM
 * Find in a {LabelsOrAnnotationsMap} object a key that start with {keyPrefix} prefix and return the value after '/' in the key
 * @param {LabelsOrAnnotationsMap} obj - object to search
 * @param {string} keyPrefix - prefix to search
 * @returns {*}
 */
export const findKeySuffixValue = (
  obj: LabelsOrAnnotationsMap | undefined,
  keyPrefix: string,
): string | undefined => getSuffixValue(getPrefixedKey(obj, keyPrefix));

/**
 * @date 3/16/2022 - 10:08:55 AM
 * Find in a {LabelsOrAnnotationsMap} object a label that start with {keyPrefix}, return its value
 * @param {LabelsOrAnnotationsMap} obj - object to search
 * @param {string} keyPrefix - prefix to search
 * @returns {string}
 */
const getValueByPrefix = (
  obj: LabelsOrAnnotationsMap | undefined,
  keyPrefix: string,
): string | undefined => {
  if (!obj) return undefined;
  const objectKey = getPrefixedKey(obj, keyPrefix);
  return objectKey ? obj[objectKey] : undefined;
};

/**
 * @date 3/16/2022 - 10:08:55 AM
 * Get os from {obj}
 * @param {K8sResourceCommon} obj - object to search
 * @returns {string}
 */
export const getOperatingSystem = (obj: K8sResourceCommon): string | undefined =>
  findKeySuffixValue(obj?.metadata?.labels, OS_TEMPLATE_LABEL) ??
  obj?.metadata?.annotations?.[VM_OS_ANNOTATION];

/**
 * @date 3/16/2022 - 10:08:55 AM
 * Get os name from {obj}
 * @param {K8sResourceCommon} obj - object to search
 * @returns {string}
 */
export const getOperatingSystemName = (obj: K8sResourceCommon): string | undefined =>
  getValueByPrefix(
    obj?.metadata?.annotations,
    `${NAME_OS_TEMPLATE_ANNOTATION}/${getOperatingSystem(obj)}`,
  );

/**
 * Windows os prefix
 * @date 4/20/2022 - 1:58:24 PM
 *
 * @type {"win"}
 */
export const OS_WINDOWS_PREFIX = 'win';

/**
 * Check if a vm/vmi is running windows
 * @date 4/20/2022 - 1:58:24 PM
 *
 * @param {K8sResourceCommon} obj - object to search
 * @returns {boolean}
 */

export const isWindows = (obj: K8sResourceCommon): boolean =>
  (getOperatingSystem(obj) ?? '').startsWith(OS_WINDOWS_PREFIX);

/**
 * Match one or more raw OS terms (annotation value, label, preference name)
 * against OS_NAME_LABELS. Returns the matching label (e.g. "RHEL", "Windows")
 * or undefined when no known OS matches.
 *
 * Handles the special case where Windows annotations use the "win" prefix.
 */
export const getMatchingOSLabel = (...terms: (string | undefined)[]): string | undefined =>
  Object.values(OS_NAME_LABELS).find((osNameLabel) => {
    const prefix = osNameLabel === OS_NAME_LABELS.windows ? OS_WINDOWS_PREFIX : osNameLabel;
    return terms.some((term) => term?.toLowerCase()?.startsWith(prefix.toLowerCase()));
  });

/**
 * Get the OS label for a virtual machine. Combines the OS annotation, OS label, and preference name.
 * @param {V1VirtualMachine} obj - The virtual machine object.
 * @returns {string | undefined} The OS label or undefined if no matching OS label is found.
 */
export const getOSLabel = (obj: V1VirtualMachine): string | undefined => {
  const osAnnotation = getAnnotation(obj?.spec?.template as K8sResourceCommon, ANNOTATIONS.os);
  const osLabel =
    getOperatingSystemName(obj as K8sResourceCommon) ??
    getOperatingSystem(obj as K8sResourceCommon);
  const osPreference = getPreferenceMatcher(obj)?.name;

  return getMatchingOSLabel(osAnnotation, osLabel, osPreference);
};
