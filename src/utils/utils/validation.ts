import { TFunction } from 'i18next';

// follow the backend validations
// https://github.com/kubernetes/kubernetes/blob/8d7d7a5e0d4d7e75f5a860574346944b8cc0fc43/staging/src/k8s.io/apimachinery/pkg/util/validation/validation.go#L107-L124
const dns1123LabelRegexp = /^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/;

const dns1123LabelErrMsg = (t: TFunction) =>
  t(
    "a lowercase RFC 1123 label must consist of lower case alphanumeric characters or '-', and must start and end with an alphanumeric character",
  );

// DNS1123LabelMaxLength is a label's max length in DNS (RFC 1123)
export const DNS1123LabelMaxLength = 63;

export const getMaxNameLengthErrorMsg = (t: TFunction, maxNameLength: number): string =>
  t('Maximum name length is {{ maxNameLength }} characters', { maxNameLength });

const maxNameLengthErrorMsg = (t: TFunction): string =>
  getMaxNameLengthErrorMsg(t, DNS1123LabelMaxLength);

// IsDNS1123Label tests for a string that conforms to the definition of a label in
// DNS (RFC 1123).
export const isDNS1123Label = (value: string): boolean => !getDNS1123LabelError(value);

export const getDNS1123LabelError = (value: string): ((t: TFunction) => string) => {
  if (value?.length > DNS1123LabelMaxLength) {
    return maxNameLengthErrorMsg;
  }
  if (!dns1123LabelRegexp.test(value ?? '')) {
    return dns1123LabelErrMsg;
  }
  return undefined;
};

// Tolerates a trailing '-' since the user is likely still typing (e.g. "my-vm-").
// A leading '-' is still rejected because it's never valid.
export const getDNS1123LabelErrorLenient = (value: string): ((t: TFunction) => string) => {
  const error = getDNS1123LabelError(value);
  if (
    error &&
    !value?.startsWith('-') &&
    value?.length <= DNS1123LabelMaxLength &&
    value?.endsWith('-')
  ) {
    return undefined;
  }
  return error;
};

export const isDNS1123LabelLenient = (value: string): boolean =>
  !getDNS1123LabelErrorLenient(value);

export const isDigitsOnly = (value: string): boolean => /^\d+$/.test(value);

type UrlValidationOptions = {
  /** Empty/whitespace value is considered valid (for optional fields). Default: false. */
  allowEmpty?: boolean;
  /** Paths like /foo/bar are considered valid, in addition to absolute http(s) URLs. Default: false. */
  allowRelative?: boolean;
  /** If set, values longer than this are rejected. */
  maxLength?: number;
};

const canParseUrl = (url: string): boolean => {
  if (URL?.canParse) {
    return URL.canParse(url);
  }
  try {
    // eslint-disable-next-line no-new
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const isValidUrl = (url: string, options: UrlValidationOptions = {}): boolean => {
  const { allowEmpty, allowRelative, maxLength } = options;
  const trimmed = url?.trim() ?? '';

  if (!trimmed) return !!allowEmpty;
  if (maxLength && trimmed.length > maxLength) return false;
  if (allowRelative && /^\/[^/]/.test(trimmed)) return true;

  if (!canParseUrl(trimmed)) return false;

  try {
    return ['http:', 'https:'].includes(new URL(trimmed).protocol);
  } catch {
    return false;
  }
};
