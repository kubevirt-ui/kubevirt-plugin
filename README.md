# Demo media for PR #5244 (CNV-102711)

This is an **isolated orphan branch** that only hosts demo media for
[kubevirt-ui/kubevirt-plugin#5244](https://github.com/kubevirt-ui/kubevirt-plugin/pull/5244)
(`CNV-102711` — create the `Service` (and other non-VM objects) defined in a custom VM Template when creating a VM,
release-5.0 backport).

It shares no history with any code branch and has **no impact on the PR diff**.

> **Delete this branch (`demo-pr-5244-cnv-102711`) once PR #5244 is merged or closed.**

## Contents

| File | Description |
| --- | --- |
| `walkthrough-pr-5244-cnv-102711.webm` | Full walkthrough, 1440×900, VP9 |
| `walkthrough-pr-5244-cnv-102711.gif` | Inline-friendly GIF version of the walkthrough |
| `01-template-with-service.png` | Flow A: custom template defines a `VirtualMachine` + a `Service`; Service kept as an additional object |
| `02-vm-and-service-created.png` | Flow A: `VirtualMachine` and template `Service` both created, no wizard error |
| `03-service-ownerref.png` | Flow A: created `Service` has `metadata.ownerReferences` → the created VM (uid matches) |
| `04-warning-fallback.png` | Flow B: Service create rejected (403) — VM still created, no error banner, non-blocking `console.warn` |

## How it was recorded

Headless Chromium (Playwright) at 1440×900, bundled with esbuild from PR branch `backport-cnv-97155-release-5.0`
@ `4c361654f00374676402658cfd0c84cdffd0576f`. The **real** PR code is executed:

- `useCreateVMFromTemplate` → `resolveVMFromTemplate` / `getVMObjectFromTemplate` (`TemplateStep/hooks/utils.ts`)
- `getTemplateAdditionalObjects` (`utils/resources/template/utils/selectors.ts`)
- `useCreateCustomizedVM` → `createTemplateAdditionalObjects` (`wizard/hooks/utils/templateAdditionalObjects.ts`)
  (`buildOwnerReference`, `kubevirtK8sCreate`, `kubevirtConsole.warn`, headless-service creation, etc.)
- real wizard form defaults/consts and the real `@kubevirt-ui-ext/kubevirt-api` models.

### What is stubbed (harness-only — there is no live cluster behind this demo)

- **OpenShift Console SDK / multicluster SDK** are no-op proxies, except: `k8sCreate`/`fleetK8sCreate` (routed to the fake API below),
  `useK8sModels` (models from `@kubevirt-ui-ext/kubevirt-api`), `getGroupVersionKindForResource`, access-review hooks.
- **Fake Kubernetes API server (in the browser)**: captures every `k8sCreate` payload verbatim and returns it with a
  synthesized `metadata.uid`. Server-side OpenShift template *processing* (`${NAME}` substitution via `processedtemplates`) is
  simulated by the harness. The Flow B "403 Forbidden" is injected by the harness (toggle in the UI).
- Page chrome (masthead, step panel, call table, YAML viewer, captions, fake cursor) and the on-screen console panel (captures
  `console.warn/log/error`) are harness-only. The wizard's "error banner" is a harness rendering of the hook's real `error` value.
- Telemetry, user-settings, IPv6/UDN lookups are SDK no-ops. The headless `Service` seen in the call table is created by the
  pre-existing `createHeadlessService` (not part of this PR).
