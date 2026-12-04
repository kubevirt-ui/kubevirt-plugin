// @ai-rules:
// 1. [Constraint]: The ONLY file that runs Cursor. The subprocess gets an ALLOWLISTED env (PATH, HOME, TMPDIR,
//    CURSOR_API_KEY) and an empty temp cwd. NEVER forward JIRA_TOKEN / JIRA_EMAIL / GITHUB_TOKEN / BOT_TOKEN.
// 2. [Constraint]: Never throw: a missing key, CLI outage, timeout or malformed output becomes a status the
//    caller reports; deterministic fixes still run.
// 3. [Gotcha]: Model output is untrusted. Only shape is checked here; values are validated in fix-plan-fields.ts.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { safeErrorMessage } from '../../utils';
import type { FieldSuggestions } from './fix-plan-types';

/** Cursor CLI model id (`agent --list-models`). Override with repo variable `AUTOFIX_MODEL`. */
export const DEFAULT_AUTOFIX_MODEL = 'composer-2.5';
export const resolveAutofixModel = (): string =>
  process.env.AUTOFIX_MODEL?.trim() || DEFAULT_AUTOFIX_MODEL;

const TIMEOUT_MS = 5 * 60 * 1000;
const BINARIES = ['agent', 'cursor-agent'];

export type TicketEvaluation = { concerns: string[]; matchesPr: boolean; summary: string };

export type CursorEvaluation = {
  fieldUpdates: FieldSuggestions;
  reasoning: Record<string, string>;
  ticketEvaluation: TicketEvaluation;
};

export type CursorOutcome =
  | { evaluation: CursorEvaluation; model: string; status: 'ok' }
  | {
      detail: string;
      model: string;
      status: 'failed' | 'invalid-output' | 'no-cli' | 'no-key' | 'timeout';
    };

export type SpawnResult = {
  error?: (Error & { code?: string }) | undefined;
  signal?: null | string;
  status: null | number;
  stdout?: string;
};
export type Runner = (
  bin: string,
  args: string[],
  opts: { cwd: string; env: NodeJS.ProcessEnv; timeoutMs: number },
) => SpawnResult;

const defaultRunner: Runner = (bin, args, { cwd, env, timeoutMs }) =>
  spawnSync(bin, args, { cwd, encoding: 'utf8', env, killSignal: 'SIGKILL', timeout: timeoutMs });

/** Minimal subprocess env: no Jira/GitHub credentials, only what the CLI needs plus its own key. */
export const buildCursorEnv = (
  apiKey: string,
  base: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv => {
  const home = base.HOME ?? '';
  return {
    CURSOR_API_KEY: apiKey,
    HOME: home,
    PATH: [`${home}/.local/bin`, `${home}/.cursor/bin`, base.PATH ?? ''].join(':'),
    TMPDIR: base.TMPDIR ?? tmpdir(),
  };
};

const strings = (value: unknown, max: number): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string').slice(0, max) : [];

const asObject = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

/** Parse the model reply: raw JSON, a fenced block, or the outermost {...}. Throws on bad shape. */
export const parseCursorEvaluation = (text: string): CursorEvaluation => {
  const candidates = [
    text.trim(),
    /```(?:json)?\s*([\s\S]*?)```/i.exec(text)?.[1] ?? '',
    text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1),
  ];
  const parsed = candidates
    .map((c) => {
      try {
        return asObject(JSON.parse(c));
      } catch {
        return null;
      }
    })
    .find((obj) => obj?.ticketEvaluation);
  const evaluation = asObject(parsed?.ticketEvaluation);
  if (!parsed || !evaluation || typeof evaluation.matchesPr !== 'boolean') {
    throw new Error('output is not JSON with a valid ticketEvaluation');
  }
  const updates = asObject(parsed.fieldUpdates) ?? {};
  const reasoning = asObject(parsed.reasoning) ?? {};
  return {
    fieldUpdates: {
      activityType: updates.activityType,
      affectsVersions: updates.affectsVersions,
      priority: updates.priority,
      severity: updates.severity,
      storyPoints: updates.storyPoints,
    },
    reasoning: Object.fromEntries(
      Object.entries(reasoning).filter((e): e is [string, string] => typeof e[1] === 'string'),
    ),
    ticketEvaluation: {
      concerns: strings(evaluation.concerns, 10),
      matchesPr: evaluation.matchesPr,
      summary: typeof evaluation.summary === 'string' ? evaluation.summary : '',
    },
  };
};

/** Run Cursor on the prompt in a fresh empty dir with the isolated env. Never throws. */
export const evaluateWithCursor = async (
  prompt: string,
  run: Runner = defaultRunner,
): Promise<CursorOutcome> => {
  const model = resolveAutofixModel();
  const apiKey = process.env.AUTOFIX_API_KEY;
  if (!apiKey) {
    return { detail: 'AUTOFIX_API_KEY is not set', model, status: 'no-key' };
  }
  const cwd = mkdtempSync(join(tmpdir(), 'jira-autofix-'));
  try {
    const args = ['-p', '--model', model, prompt];
    const env = buildCursorEnv(apiKey);
    let result: SpawnResult = { status: null };
    for (const bin of BINARIES) {
      result = run(bin, args, { cwd, env, timeoutMs: TIMEOUT_MS });
      if (result.error?.code !== 'ENOENT') {
        break;
      }
    }
    if (result.error?.code === 'ENOENT') {
      return { detail: 'Cursor CLI is not installed', model, status: 'no-cli' };
    }
    if (result.error?.code === 'ETIMEDOUT' || result.signal === 'SIGKILL') {
      return { detail: `timed out after ${TIMEOUT_MS / 60000} minutes`, model, status: 'timeout' };
    }
    if (result.status !== 0) {
      return {
        detail: result.error?.message ?? `exit code ${result.status}`,
        model,
        status: 'failed',
      };
    }
    return { evaluation: parseCursorEvaluation(result.stdout ?? ''), model, status: 'ok' };
  } catch (err) {
    return { detail: safeErrorMessage(err), model, status: 'invalid-output' };
  } finally {
    rmSync(cwd, { force: true, recursive: true });
  }
};
