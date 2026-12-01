# Demo media for PR #5245 (CNV-102712)

This is an **isolated orphan branch** that only hosts demo media for
[kubevirt-ui/kubevirt-plugin#5245](https://github.com/kubevirt-ui/kubevirt-plugin/pull/5245)
(`CNV-102712` — propagate `runStrategy` from the template to the VM in the VM creation wizard, release-5.0 backport).

It shares no history with any code branch and has **no impact on the PR diff**.

> **Delete this branch (`demo-pr-5245-cnv-102712`) once PR #5245 is merged or closed.**

## Contents

| File | Description |
| --- | --- |
| `walkthrough-pr-5245-cnv-102712.webm` | Full walkthrough, 1440×900, VP9 |
| `walkthrough-pr-5245-cnv-102712.gif` | Inline-friendly GIF version of the walkthrough |
| `01-template-halted.png` | Flow A: template with explicit non-default `spec.runStrategy: Halted` |
| `02-vm-preserves-halted.png` | Flow A: created VM keeps `spec.runStrategy: Halted` (not overwritten with the default) |
| `03-legacy-running-migrated.png` | Flow B: template with legacy `spec.running: false` → created VM has `runStrategy: Halted`, no `spec.running` |
| `04-vm-default-fallback.png` | Flow B: template with neither field → default `RerunOnFailure` |

Scenarios covered in the video (6 templates): `Halted`, `Manual` (Flow A); legacy `running: false` → `Halted`,
legacy `running: true` → `Always`, `running: true` + `runStrategy: Manual` → `Manual`, neither → `RerunOnFailure` (Flow B).

## How it was recorded

Headless Chromium (Playwright) at 1440×900, bundled with esbuild from PR branch `backport-cnv-98755-release-5.0`
@ `c51cd23ea75dbc591dfbffb3ffdca3ff831d0a79`. The **real** PR code is executed:

- `useCreateVMFromTemplate` → `resolveVMFromTemplate` → `getTemplateVirtualMachineObject` → `getVMObjectFromTemplate`
  (`wizard/steps/TemplateStep/hooks/utils.ts`)
- `initializeRunStrategyFromTemplateSpec` / `migrateRunningFieldToRunStrategy` / `getDefaultRunningStrategy`
  (`utils/components/RunStrategyModal/utils.ts`)
- `useCreateCustomizedVM` (VM payload sent to the API is what is displayed), real wizard form defaults/consts,
  real `@kubevirt-ui-ext/kubevirt-api` models.

### What is stubbed (harness-only — there is no live cluster behind this demo)

- **OpenShift Console SDK / multicluster SDK** are no-op proxies, except `k8sCreate`/`fleetK8sCreate` (routed to the fake API below),
  `useK8sModels`, `getGroupVersionKindForResource`, access-review hooks.
- **Fake Kubernetes API server (in the browser)**: captures each `k8sCreate` payload verbatim and returns it with a synthesized
  `metadata.uid`. Server-side OpenShift template *processing* (`${NAME}` substitution via `processedtemplates`) is simulated.
- The six templates are harness-authored minimal `Template` objects (one `VirtualMachine` each, differing only in `spec.running` /
  `spec.runStrategy`). The expected values in the green "✓" chip come from the PR's documented logic and are compared against the real output.
- Page chrome, result table, YAML viewer, captions and fake cursor are harness-only; telemetry/user-settings/IPv6/UDN lookups are SDK no-ops.
