import { USER_SETTINGS_KEYS } from './const';
import { type UserSettingsState } from './userSettingsInitialState';

/**
 * The legacy `kubevirt-user-settings` ConfigMap is shared by all users, so every entry read from it
 * is untrusted input. Before anything is copied into the current user's preferences it is reduced
 * to the known setting keys, shape checked and size bounded. Invalid parts are dropped (never
 * repaired), valid parts are kept as is.
 */

export type LegacyUserSettings = Partial<UserSettingsState>;

type Sanitizer = (value: unknown) => unknown;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const MAX_KEY_LENGTH = 253;
const MAX_STRING_LENGTH = 16 * 1024;
const MAX_ENTRIES = 1000;
const MAX_ARRAY_LENGTH = 1000;
const MAX_JSON_DEPTH = 5;
const MAX_SETTING_JSON_LENGTH = 256 * 1024;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isSafeKey = (key: string): boolean =>
  !FORBIDDEN_KEYS.has(key) && key.length > 0 && key.length <= MAX_KEY_LENGTH;

const isBoundedString = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_STRING_LENGTH;

/**
 * Legacy values went through a recursive JSON parse, so a string such as `"123"` or `"true"` may
 * have turned into a number / boolean. For string typed settings, turn those back into strings
 * instead of silently dropping them.
 */
const toBoundedString = (value: unknown): string | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return String(value);
  return isBoundedString(value) ? value : undefined;
};

const safeEntries = (value: unknown): [string, unknown][] =>
  isPlainObject(value)
    ? Object.entries(value)
        .filter(([key]) => isSafeKey(key))
        .slice(0, MAX_ENTRIES)
    : [];

const sanitizeRecord =
  (sanitizeEntry: Sanitizer): Sanitizer =>
  (value) => {
    if (!isPlainObject(value)) return undefined;

    const result: Record<string, unknown> = {};
    for (const [key, entry] of safeEntries(value)) {
      const sanitized = sanitizeEntry(entry);
      if (sanitized !== undefined) result[key] = sanitized;
    }
    return result;
  };

const sanitizeStringArray: Sanitizer = (value) =>
  Array.isArray(value) && value.length <= MAX_ARRAY_LENGTH && value.every(isBoundedString)
    ? [...value]
    : undefined;

const sanitizeBoolean: Sanitizer = (value) => (typeof value === 'boolean' ? value : undefined);

const sanitizeFiniteNumber: Sanitizer = (value) =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

const sanitizeNumberArray: Sanitizer = (value) =>
  Array.isArray(value) &&
  value.length <= MAX_ARRAY_LENGTH &&
  value.every((item) => typeof item === 'number' && Number.isFinite(item))
    ? [...(value as number[])]
    : undefined;

const sanitizeSavedSearch: Sanitizer = (value) => {
  if (!isPlainObject(value)) return undefined;

  const { description, isFavorited, query } = value;
  if (
    !isBoundedString(description) ||
    !isBoundedString(query) ||
    typeof isFavorited !== 'boolean'
  ) {
    return undefined;
  }

  return { description, isFavorited, query };
};

/**
 * Arbitrary JSON, restricted to safe keys, bounded depth / size and JSON types only.
 * Returns undefined for anything that can not be represented safely.
 */
const sanitizeJSONArray = (value: unknown[], depth: number): unknown[] | undefined =>
  value.length > MAX_ARRAY_LENGTH
    ? undefined
    : value.map((item) => sanitizeJSON(item, depth + 1)).filter((item) => item !== undefined);

const sanitizeJSONObject = (
  value: Record<string, unknown>,
  depth: number,
): Record<string, unknown> => {
  const result: Record<string, unknown> = {};
  for (const [key, entry] of safeEntries(value)) {
    const sanitized = sanitizeJSON(entry, depth + 1);
    if (sanitized !== undefined) result[key] = sanitized;
  }
  return result;
};

function sanitizeJSON(value: unknown, depth = 0): unknown {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') return isBoundedString(value) ? value : undefined;
  if (depth >= MAX_JSON_DEPTH) return undefined;
  if (Array.isArray(value)) return sanitizeJSONArray(value, depth);
  if (isPlainObject(value)) return sanitizeJSONObject(value, depth);

  return undefined;
}

/**
 * quickStart is also written by the console quick start code (e.g. `activeQuickStartID`), spread
 * next to `dontShowWelcomeModal` and `tourStepsSeen`. The known members are type checked, every
 * other safe JSON member is preserved.
 */
const sanitizeQuickStartMember = (key: string, entry: unknown): unknown => {
  if (key === 'dontShowWelcomeModal') return sanitizeBoolean(entry);
  if (key === 'tourStepsSeen') return sanitizeNumberArray(entry);
  return sanitizeJSON(entry);
};

const sanitizeQuickStart: Sanitizer = (value) => {
  if (!isPlainObject(value)) return undefined;

  const result: Record<string, unknown> = {};
  for (const [key, entry] of safeEntries(value)) {
    const sanitized = sanitizeQuickStartMember(key, entry);
    if (sanitized !== undefined) result[key] = sanitized;
  }
  return result;
};

const sanitizeNavigation: Sanitizer = (value) => {
  if (!isPlainObject(value)) return undefined;

  const autoHideNav = sanitizeBoolean(value.autoHideNav);
  return autoHideNav === undefined ? {} : { autoHideNav };
};

const SETTING_SANITIZERS: { [K in keyof UserSettingsState]: Sanitizer } = {
  [USER_SETTINGS_KEYS.columns]: sanitizeRecord(sanitizeStringArray),
  [USER_SETTINGS_KEYS.columnWidths]: sanitizeRecord(sanitizeRecord(sanitizeFiniteNumber)),
  [USER_SETTINGS_KEYS.defaultVMLabels]: sanitizeRecord(toBoundedString),
  [USER_SETTINGS_KEYS.navigation]: sanitizeNavigation,
  [USER_SETTINGS_KEYS.onboardingPopoversHidden]: sanitizeRecord(sanitizeBoolean),
  [USER_SETTINGS_KEYS.quickStart]: sanitizeQuickStart,
  [USER_SETTINGS_KEYS.recentSearches]: sanitizeStringArray,
  [USER_SETTINGS_KEYS.savedSearches]: sanitizeRecord(sanitizeSavedSearch),
  [USER_SETTINGS_KEYS.ssh]: sanitizeRecord(toBoundedString),
};

const isWithinSizeLimit = (value: unknown): boolean => {
  try {
    return JSON.stringify(value).length <= MAX_SETTING_JSON_LENGTH;
  } catch {
    return false;
  }
};

/**
 * Keeps only the whitelisted kubevirt user setting keys of an untrusted legacy settings object, with
 * valid, bounded and prototype pollution free values.
 */
export const sanitizeLegacyUserSettings = (raw: unknown): LegacyUserSettings => {
  if (!isPlainObject(raw)) return {};

  const result: Record<string, unknown> = {};

  for (const settingKey of Object.keys(SETTING_SANITIZERS) as (keyof UserSettingsState)[]) {
    if (!Object.prototype.hasOwnProperty.call(raw, settingKey)) continue;

    const sanitized = SETTING_SANITIZERS[settingKey](raw[settingKey]);
    if (sanitized !== undefined && isWithinSizeLimit(sanitized)) result[settingKey] = sanitized;
  }

  return result as LegacyUserSettings;
};
