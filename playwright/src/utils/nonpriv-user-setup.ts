/**
 * Non-priv test user provisioning (kubevirt-ui 5.0 `ensureNonPrivUserExists`).
 * Creates/updates htpasswd secret + `test-users` HTPasswd IDP on the cluster OAuth CR.
 */

import { createHash } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { setTimeout as sleep } from 'node:timers/promises';

import { runOcArgv } from '@/utils/cluster-oc';
import {
  assertValidOpenShiftIdentityName,
  assertValidOpenShiftUsername,
} from '@/utils/k8s-resource-names';
import { logger } from '@/utils/logger';
import { MINUTE } from '@/utils/test-config';

export const NONPRIV_IDP_NAME = 'test-users';
const HTPASSWD_SECRET = 'htpasswd-secret';
const OPENSHIFT_CONFIG_NS = 'openshift-config';
const OAUTH_AUTH_NS = 'openshift-authentication';

function htpasswdLine(username: string, password: string): string {
  const sha1Hash = createHash('sha1').update(password).digest('base64');
  return `${username}:{SHA}${sha1Hash}`;
}

function readHtpasswdFile(kubeconfig: string): string | undefined {
  try {
    const b64 = runOcArgv(
      [
        'get',
        'secret',
        HTPASSWD_SECRET,
        '-n',
        OPENSHIFT_CONFIG_NS,
        '-o',
        'jsonpath={.data.htpasswd}',
      ],
      kubeconfig,
    ).trim();
    if (!b64) {
      return undefined;
    }
    return Buffer.from(b64, 'base64').toString('utf8');
  } catch {
    return undefined;
  }
}

function writeHtpasswdSecret(content: string, kubeconfig: string): void {
  const tmp = path.join(os.tmpdir(), `pw-htpasswd-${Date.now()}`);
  const manifest = path.join(os.tmpdir(), `pw-htpasswd-secret-${Date.now()}.yaml`);
  fs.writeFileSync(tmp, content.endsWith('\n') ? content : `${content}\n`, 'utf8');
  try {
    const yaml = runOcArgv(
      [
        'create',
        'secret',
        'generic',
        HTPASSWD_SECRET,
        '-n',
        OPENSHIFT_CONFIG_NS,
        '--from-file',
        `htpasswd=${tmp}`,
        '--dry-run=client',
        '-o',
        'yaml',
      ],
      kubeconfig,
    );
    fs.writeFileSync(manifest, yaml, 'utf8');
    runOcArgv(['apply', '-f', manifest], kubeconfig, 2 * MINUTE);
  } finally {
    fs.unlinkSync(tmp);
    if (fs.existsSync(manifest)) {
      fs.unlinkSync(manifest);
    }
  }
}

function oauthHasTestUsersIdp(kubeconfig: string): boolean {
  try {
    const raw = runOcArgv(['get', 'oauth', 'cluster', '-o', 'json'], kubeconfig);
    const oauth = JSON.parse(raw) as {
      spec?: { identityProviders?: Array<{ name?: string; type?: string }> };
    };
    return (oauth.spec?.identityProviders ?? []).some(
      (idp) => idp.name === NONPRIV_IDP_NAME && idp.type === 'HTPasswd',
    );
  } catch {
    return false;
  }
}

function addTestUsersIdpToOAuth(kubeconfig: string): boolean {
  if (oauthHasTestUsersIdp(kubeconfig)) {
    return false;
  }
  const raw = runOcArgv(['get', 'oauth', 'cluster', '-o', 'json'], kubeconfig);
  const oauth = JSON.parse(raw) as {
    spec?: { identityProviders?: Array<Record<string, unknown>> };
  };
  const idps = [...(oauth.spec?.identityProviders ?? [])];
  idps.push({
    htpasswd: { fileData: { name: HTPASSWD_SECRET } },
    name: NONPRIV_IDP_NAME,
    type: 'HTPasswd',
  });

  const hadProviders = oauth.spec?.identityProviders !== undefined;
  const patch = [
    { op: hadProviders ? 'replace' : 'add', path: '/spec/identityProviders', value: idps },
  ];
  const patchFile = path.join(os.tmpdir(), `pw-oauth-idp-${Date.now()}.json`);
  fs.writeFileSync(patchFile, JSON.stringify(patch), 'utf8');
  try {
    runOcArgv(
      ['patch', 'oauth', 'cluster', '--type=json', '--patch-file', patchFile],
      kubeconfig,
      2 * MINUTE,
    );
  } finally {
    fs.unlinkSync(patchFile);
  }
  return true;
}

function removeStaleIdentities(username: string, kubeconfig: string): void {
  const expected = `${NONPRIV_IDP_NAME}:${username}`;
  try {
    const raw = runOcArgv(['get', 'identities.user.openshift.io', '-o', 'json'], kubeconfig);
    const list = JSON.parse(raw) as {
      items?: Array<{ metadata?: { name?: string }; user?: { name?: string } }>;
    };
    for (const id of list.items ?? []) {
      const rawIdName = id.metadata?.name;
      if (!rawIdName || id.user?.name !== username || rawIdName === expected) {
        continue;
      }
      const idName = assertValidOpenShiftIdentityName(rawIdName);
      const user = assertValidOpenShiftUsername(username);
      runOcArgv(['delete', 'identity.user.openshift.io', idName, '--ignore-not-found'], kubeconfig);
      runOcArgv(['delete', 'user', user, '--ignore-not-found'], kubeconfig);
      logger.info(`Removed stale identity ${idName} for user ${username}`);
    }
  } catch {
    // Best-effort — login will surface mapping errors if cleanup fails.
  }
}

/**
 * Ensures `test-users` htpasswd IDP exists and `username` is in the htpasswd secret.
 * @returns true when OAuth or htpasswd secret was changed (OAuth rollout may be required).
 */
export function ensureNonPrivUserExists(
  username: string,
  password: string,
  kubeconfig: string,
): boolean {
  const safeUser = assertValidOpenShiftUsername(username);
  let changed = false;
  const newLine = htpasswdLine(safeUser, password);

  const existing = readHtpasswdFile(kubeconfig);
  if (existing === undefined) {
    writeHtpasswdSecret(`${newLine}\n`, kubeconfig);
    changed = true;
  } else {
    const lines = existing.split('\n');
    const idx = lines.findIndex((line) => line.startsWith(`${safeUser}:`));
    let updated: string;
    if (idx === -1) {
      updated = `${existing.trimEnd()}\n${newLine}\n`;
      changed = true;
    } else if (lines[idx] !== newLine) {
      lines[idx] = newLine;
      updated = `${lines.join('\n').trimEnd()}\n`;
      changed = true;
    } else {
      updated = existing.endsWith('\n') ? existing : `${existing}\n`;
    }
    if (changed) {
      writeHtpasswdSecret(updated, kubeconfig);
    }
  }

  if (addTestUsersIdpToOAuth(kubeconfig)) {
    changed = true;
  }

  removeStaleIdentities(safeUser, kubeconfig);
  return changed;
}

interface AuthOperatorStatus {
  available: boolean;
  degraded: boolean;
  progressing: boolean;
}

function readAuthenticationOperatorStatus(kubeconfig: string): AuthOperatorStatus | undefined {
  try {
    const raw = runOcArgv(
      ['get', 'clusteroperator', 'authentication', '-o', 'json'],
      kubeconfig,
      30_000,
    );
    const co = JSON.parse(raw) as {
      status?: { conditions?: Array<{ status?: string; type?: string }> };
    };
    const conditions = co.status?.conditions ?? [];
    const statusOf = (type: string): string | undefined =>
      conditions.find((c) => c.type === type)?.status;
    return {
      available: statusOf('Available') === 'True',
      degraded: statusOf('Degraded') === 'True',
      progressing: statusOf('Progressing') === 'True',
    };
  } catch {
    return undefined;
  }
}

/** Wait for OAuth server deployment and authentication operator after IDP/htpasswd changes. */
export async function waitForOAuthRollout(
  kubeconfig: string,
  timeoutMs = 3 * MINUTE,
  expectNewRollout = false,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  const pollMs = timeoutMs <= 20_000 ? 300 : 2_000;
  const timeoutSec = Math.max(30, Math.floor(timeoutMs / 1000));
  logger.info(`Waiting for OAuth rollout in ${OAUTH_AUTH_NS} (up to ${timeoutSec}s)...`);

  // When OAuth/htpasswd was just patched, cluster-authentication-operator reconciles asynchronously;
  // an immediate `oc rollout status` can return prematurely on the old Deployment generation.
  let coSupported = false;
  if (expectNewRollout) {
    const startObserveWindow = Math.min(20_000, Math.floor(timeoutMs / 3));
    const observeDeadline = Date.now() + startObserveWindow;
    while (Date.now() < observeDeadline) {
      const co = readAuthenticationOperatorStatus(kubeconfig);
      if (!co) {
        break;
      }
      coSupported = true;
      if (co.progressing) {
        break;
      }
      await sleep(pollMs);
    }
  } else {
    coSupported = readAuthenticationOperatorStatus(kubeconfig) !== undefined;
  }

  if (coSupported) {
    while (Date.now() < deadline) {
      const co = readAuthenticationOperatorStatus(kubeconfig);
      if (!co) {
        break;
      }
      if (co.available && !co.progressing && !co.degraded) {
        break;
      }
      await sleep(pollMs);
    }
  }

  const remainingMs = Math.max(30_000, deadline - Date.now());
  const remainingSec = Math.max(30, Math.floor(remainingMs / 1000));
  try {
    runOcArgv(
      [
        'rollout',
        'status',
        'deployment/oauth-openshift',
        '-n',
        OAUTH_AUTH_NS,
        `--timeout=${remainingSec}s`,
      ],
      kubeconfig,
      remainingMs + 15_000,
    );
    logger.success('OAuth deployment rollout complete');
    return;
  } catch {
    // Some clusters use a different deployment name — poll Ready pods.
  }

  while (Date.now() < deadline) {
    try {
      const raw = runOcArgv(
        ['get', 'pods', '-n', OAUTH_AUTH_NS, '-l', 'app=oauth-openshift', '-o', 'json'],
        kubeconfig,
      );
      const pods = JSON.parse(raw) as {
        items?: Array<{
          status?: { conditions?: Array<{ status?: string; type?: string }>; phase?: string };
        }>;
      };
      const ready = (pods.items ?? []).some((pod) => {
        if (pod.status?.phase !== 'Running') {
          return false;
        }
        const cond = (pod.status?.conditions ?? []).find((c) => c.type === 'Ready');
        return cond?.status === 'True';
      });
      if (ready) {
        logger.success('OAuth pod(s) are Ready');
        return;
      }
    } catch {
      // keep polling
    }
    await sleep(pollMs);
  }
  logger.warn('OAuth rollout did not complete in time — login may fail until pods stabilize');
}
