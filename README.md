# Demo media for PR #5243 (CNV-102713)

This is an **isolated orphan branch** that only hosts demo media for
[kubevirt-ui/kubevirt-plugin#5243](https://github.com/kubevirt-ui/kubevirt-plugin/pull/5243)
(`CNV-102713` — `CLOUD_USER_PASSWORD` parameter validation, release-5.0 backport).

It shares no history with any code branch and has **no impact on the PR diff**.

> **Delete this branch once PR #5243 is merged or closed.**

## Contents

| File | Description |
| --- | --- |
| `walkthrough-pr-5243-cnv-102713.webm` | Full walkthrough, 1440×900, VP9 |
| `walkthrough-pr-5243-cnv-102713.gif` | Inline-friendly GIF version of the walkthrough |
| `01-params-tab-invalid.png` | Template details → Parameters: < 5 chars, error shown, **Save** disabled |
| `02-params-tab-valid.png` | Template details → Parameters: ≥ 5 chars, error cleared, **Save** enabled |
| `03-drawer-invalid.png` | VM wizard → Templates Catalog Drawer: < 5 chars, error shown, button disabled |
| `04-drawer-valid.png` | VM wizard → Templates Catalog Drawer: ≥ 5 chars, error cleared, button enabled |

## How it was recorded

Headless Chromium (Playwright) at 1440×900 rendering the real PR components from
`backport-cnv-92165-release-5.0` @ `18f3bb874bfa7f90ef506e2cd04ae15b26444b21`
(`TemplateParametersPage`, `ParameterValueEditor`, `TemplatesCatalogDrawerPanel`, `ParametersSections`, `FieldGroup`
and their utils), bundled with PatternFly styles. Only the OpenShift Console SDK / Kubernetes hooks, the
page chrome, and the (unmodified) drawer "Details" tab are stubbed; there is no live cluster behind the demo.
