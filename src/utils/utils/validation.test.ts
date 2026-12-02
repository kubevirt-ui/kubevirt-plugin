import { isValidUrl } from './validation';

describe('isValidUrl', () => {
  it('should reject empty or whitespace-only values by default', () => {
    expect(isValidUrl('')).toBe(false);
    expect(isValidUrl('   ')).toBe(false);
  });

  it('should allow empty values when allowEmpty is set', () => {
    expect(isValidUrl('', { allowEmpty: true })).toBe(true);
    expect(isValidUrl('   ', { allowEmpty: true })).toBe(true);
  });

  it('should accept absolute http and https URLs', () => {
    expect(isValidUrl('https://example.com/windows.iso')).toBe(true);
    expect(isValidUrl('http://mirror.local/win.iso')).toBe(true);
  });

  it('should reject non-http(s) protocols', () => {
    expect(isValidUrl('file:///tmp/windows.iso')).toBe(false);
    expect(isValidUrl('javascript:alert(1)')).toBe(false);
    expect(isValidUrl('ftp://example.com/windows.iso')).toBe(false);
  });

  it('should reject malformed URLs', () => {
    expect(isValidUrl('not-a-url')).toBe(false);
  });

  it('should reject relative paths by default', () => {
    expect(isValidUrl('/relative/path.iso')).toBe(false);
  });

  it('should accept relative paths when allowRelative is set', () => {
    expect(isValidUrl('/relative/path.iso', { allowRelative: true })).toBe(true);
    expect(isValidUrl('//not-a-single-slash-path', { allowRelative: true })).toBe(false);
  });

  it('should reject values longer than maxLength', () => {
    const tooLong = `https://example.com/${'a'.repeat(2048)}`;
    expect(isValidUrl(tooLong, { maxLength: 2048 })).toBe(false);
  });

  it('should accept values within maxLength', () => {
    expect(isValidUrl('https://example.com', { maxLength: 2048 })).toBe(true);
  });
});
