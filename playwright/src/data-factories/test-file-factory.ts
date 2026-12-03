import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as http from 'http';
import * as https from 'https';
import * as path from 'path';

import { TEST_FILE_SIZES } from '@/data-models/constants';

/**
 * Data factory for creating test files in the .test-data directory.
 *
 * Provides utilities for creating test files (ISO, images, etc.) used in tests.
 * The generated files are stored in the .test-data directory and can be
 * automatically cleaned up during global teardown.
 */
export class TestFileFactory {
  private static readonly TEST_DATA_DIR = '.test-data';

  /**
   * Creates an empty ISO file in the .test-data directory.
   *
   * @param filename - The filename for the ISO file (e.g., 'vm-test-file.iso')
   * @returns The absolute file path to the created ISO file
   *
   * @example
   * ```typescript
   * const isoPath = TestFileFactory.createEmptyIsoFile('vm-test-file.iso');
   * // Returns: '/path/to/project/.test-data/vm-test-file.iso'
   * ```
   */
  static createEmptyIsoFile(filename: string): string {
    const filePath = this.resolveSafeFilePath(filename);
    fs.writeFileSync(filePath, '');
    return filePath;
  }

  /**
   * Creates a non-empty ISO-like file large enough that CDI uploads stay in
   * progress long enough for abort/toast assertions (default 5 MiB).
   */
  static createSizedIsoFile(
    filename: string,
    sizeBytes = TEST_FILE_SIZES.DEFAULT_ISO_SIZE_BYTES,
  ): string {
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes <= 0) {
      throw new Error(`Invalid sizeBytes (must be a positive safe integer): ${sizeBytes}`);
    }
    const filePath = this.resolveSafeFilePath(filename);
    const chunk = Buffer.alloc(TEST_FILE_SIZES.ISO_WRITE_CHUNK_SIZE_BYTES, 0);
    const fd = fs.openSync(filePath, 'w');
    try {
      let written = 0;
      while (written < sizeBytes) {
        const toWrite = Math.min(chunk.length, sizeBytes - written);
        fs.writeSync(fd, chunk, 0, toWrite);
        written += toWrite;
      }
    } finally {
      fs.closeSync(fd);
    }
    return filePath;
  }

  /**
   * Downloads the CirrOS image and saves it with the specified filename.
   *
   * Downloads from: https://download.cirros-cloud.net/0.3.0/cirros-0.3.0-x86_64-disk.img
   *
   * @param filename - The filename for the image file (e.g., 'vm-test-file.img')
   * @returns A Promise that resolves to the absolute file path of the downloaded image
   *
   * @example
   * ```typescript
   * const imgPath = await TestFileFactory.downloadCirrosImage('vm-test-file.img');
   * // Returns: '/path/to/project/.test-data/vm-test-file.img'
   * ```
   */
  static async downloadCirrosImage(filename: string, url?: string): Promise<string> {
    const filePath = this.resolveSafeFilePath(filename);
    const cirrosUrl = url || 'https://download.cirros-cloud.net/0.3.0/cirros-0.3.0-x86_64-disk.img';
    return this.downloadUrlToFile(filePath, cirrosUrl, 'CirrOS image');
  }

  /**
   * Downloads an ISO file and saves it with the specified filename.
   *
   * Downloads from a default URL or a custom URL if provided.
   * Common ISO sources: CirrOS, Fedora, etc.
   *
   * @param filename - The filename for the ISO file (e.g., 'test.iso')
   * @param url - Optional URL to download from (default: CirrOS ISO)
   * @returns A Promise that resolves to the absolute file path of the downloaded ISO
   *
   * @example
   * ```typescript
   * const isoPath = await TestFileFactory.downloadIsoFile('test.iso');
   * // Returns: '/path/to/project/.test-data/test.iso'
   * ```
   */
  static async downloadIsoFile(filename: string, url?: string): Promise<string> {
    const filePath = this.resolveSafeFilePath(filename);
    // Default to CirrOS ISO - a small, commonly used test ISO
    const isoUrl = url || 'https://download.cirros-cloud.net/0.3.0/cirros-0.3.0-x86_64-disk.iso';
    return this.downloadUrlToFile(filePath, isoUrl, 'ISO file');
  }

  /** True when path exists and has non-zero size (partial downloads must not be reused). */
  private static isUsableExistingFile(filePath: string): boolean {
    try {
      return fs.statSync(filePath).size > 0;
    } catch {
      return false;
    }
  }

  private static safeUnlink(filePath: string): void {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      /* ignore */
    }
  }

  /**
   * Downloads `url` to `filePath` via a unique `*.part` temp file, then renames.
   * Avoids the existsSync + in-place unlink race that drops files under parallel workers.
   */
  private static async downloadUrlToFile(
    filePath: string,
    url: string,
    label: string,
  ): Promise<string> {
    if (this.isUsableExistingFile(filePath)) {
      return filePath;
    }

    const partPath = `${filePath}.${randomUUID()}.part`;

    return new Promise((resolve, reject) => {
      const file = fs.createWriteStream(partPath);
      const protocol = url.startsWith('https') ? https : http;

      const fail = (err: Error): void => {
        file.close();
        this.safeUnlink(partPath);
        reject(err);
      };

      const req = protocol
        .get(url, (response) => {
          if (
            response.statusCode === 301 ||
            response.statusCode === 302 ||
            response.statusCode === 307 ||
            response.statusCode === 308
          ) {
            if (response.headers.location) {
              file.close();
              this.safeUnlink(partPath);
              const redirectUrl = response.headers.location.startsWith('http')
                ? response.headers.location
                : new URL(response.headers.location, url).toString();
              void this.downloadUrlToFile(filePath, redirectUrl, label).then(resolve).catch(reject);
              return;
            }
          }

          if (response.statusCode !== 200) {
            fail(
              new Error(
                `Failed to download ${label}: ${response.statusCode} ${response.statusMessage}`,
              ),
            );
            return;
          }

          response.pipe(file);

          file.on('finish', () => {
            file.close(() => {
              try {
                if (!this.isUsableExistingFile(partPath)) {
                  this.safeUnlink(partPath);
                  reject(new Error(`Downloaded ${label} is empty: ${partPath}`));
                  return;
                }
                // Another worker may have finished first — prefer a usable final file.
                if (this.isUsableExistingFile(filePath)) {
                  this.safeUnlink(partPath);
                  resolve(filePath);
                  return;
                }
                fs.renameSync(partPath, filePath);
                resolve(filePath);
              } catch (err) {
                this.safeUnlink(partPath);
                reject(err instanceof Error ? err : new Error(String(err)));
              }
            });
          });
        })
        .on('error', (err) => {
          fail(err);
        });

      req.setTimeout(30_000, () => {
        req.destroy();
        fail(new Error(`${label} download timed out after 30 seconds`));
      });
    });
  }

  /**
   * Ensures the .test-data directory exists
   * @returns The absolute path to the .test-data directory
   */
  private static ensureTestDataDirectory(): string {
    const projectRoot = process.cwd();
    const testDataDir = path.join(projectRoot, this.TEST_DATA_DIR);

    if (!fs.existsSync(testDataDir)) {
      fs.mkdirSync(testDataDir, { recursive: true });
    }

    return testDataDir;
  }

  /**
   * Gets the test data directory path
   * @returns The absolute path to the .test-data directory
   */
  static getTestDataDirectory(): string {
    const projectRoot = process.cwd();
    return path.join(projectRoot, this.TEST_DATA_DIR);
  }

  /** Resolves a basename-only filename under `.test-data`, rejecting path traversal. */
  private static resolveSafeFilePath(filename: string): string {
    const base = path.basename(filename);
    if (!filename || filename === '.' || base !== filename || filename.includes('..') || path.isAbsolute(filename)) {
      throw new Error(`Invalid test filename (basename only required): ${filename}`);
    }
    const testDataDir = this.ensureTestDataDirectory();
    return path.join(testDataDir, base);
  }
}

