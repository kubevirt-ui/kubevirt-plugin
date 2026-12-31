#!/usr/bin/env node
/**
 * Check that package-lock.json is hermetic-complete.
 *
 * Every non-link, non-bundled packages["node_modules/*"] entry must have
 * both `resolved` and `integrity` for offline (Konflux/Hermeto) builds.
 *
 * Requires Node >=22.18 (native type-strip for .mts) or run via `npx tsx`.
 * Exit 0 if complete, 2 if missing — do not generate artifact on failure.
 */

import { readFileSync } from 'node:fs';

type PackageEntry = {
  link?: boolean;
  inBundle?: boolean;
  resolved?: string;
  integrity?: string;
};

type Lockfile = {
  packages?: Record<string, PackageEntry>;
};

function check(path: string): { total: number; missing: number; offenders: string[] } {
  const raw = readFileSync(path, 'utf8');
  const data = JSON.parse(raw) as Lockfile;
  const rawPackages = (data as unknown as Record<string, unknown>).packages;
  if (
    rawPackages === undefined ||
    rawPackages === null ||
    typeof rawPackages !== 'object' ||
    Array.isArray(rawPackages)
  ) {
    console.error(`Invalid package-lock.json: missing or malformed "packages" in ${path}`);
    process.exit(2);
  }
  const packages = rawPackages as Record<string, PackageEntry>;
  let total = 0;
  let missing = 0;
  const offenders: string[] = [];

  for (const [key, entry] of Object.entries(packages)) {
    if (!key.startsWith('node_modules/')) continue;
    if (entry.link) continue;
    if (entry.inBundle) continue;
    total += 1;
    if (!entry.resolved || !entry.integrity) {
      missing += 1;
      offenders.push(key);
    }
  }

  return { total, missing, offenders };
}

function main(): void {
  const target = process.argv[2] ?? 'package-lock.json';

  let total: number;
  let missing: number;
  let offenders: string[];

  try {
    ({ total, missing, offenders } = check(target));
  } catch (e: unknown) {
    if (e instanceof SyntaxError) {
      console.error(`Invalid JSON in ${target}: ${e.message}`);
      process.exit(2);
    }
    if (
      e !== null &&
      typeof e === 'object' &&
      'code' in e &&
      (e as NodeJS.ErrnoException).code === 'ENOENT'
    ) {
      console.error(`File not found: ${target}`);
      process.exit(2);
    }
    // Fallback: treat any read/parse error as failure without artifact
    const message = e instanceof Error ? e.message : String(e);
    // ENOENT-like messages should still surface as "File not found"
    if (message.includes('ENOENT')) {
      console.error(`File not found: ${target}`);
    } else {
      console.error(message);
    }
    process.exit(2);
  }

  const result = { total, missing, offenders: offenders.slice(0, 20) };
  console.log(JSON.stringify(result, null, 2));

  if (missing > 0) {
    console.error(`\nHermetic check FAILED: ${missing}/${total} packages missing resolved/integrity`);
    for (const o of offenders.slice(0, 20)) {
      console.error(`  - ${o}`);
    }
    if (offenders.length > 20) {
      console.error(`  ... and ${offenders.length - 20} more`);
    }
    process.exit(2);
  } else {
    console.log(`Hermetic check PASSED: ${total}/${total} packages have resolved+integrity`);
  }
}

main();
