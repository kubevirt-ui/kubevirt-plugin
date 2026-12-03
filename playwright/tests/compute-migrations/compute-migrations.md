# Software Test Description (STD): Compute migrations

## 1. Project Overview

- **Project Name:** KubeVirt UI — Playwright E2E Tests
- **Feature Area:** Tier1 — Compute migrations
- **Latest version:** CNV 5.1.0
- **Latest update:** 2026-12-02
- **Document Status:** Approved

## 2. Introduction

### 2.1 Purpose

Verify that bulk compute migration of VirtualMachines created through the Kubernetes API opens the
failure modal on a second attempt, and that failed migrations on the Compute migrations page can be
re-run from the row kebab, the failed-status button, and the bulk re-run button.

### 2.2 Scope

- **In-Scope:** Bulk migration of 12 live-migratable VirtualMachines created through the Kubernetes
  API; a second bulk migration that opens the Bulk migration failure modal; closing that modal and
  opening Compute migrations; four mocked failed migrations on the Compute migrations page; re-run of
  one from the row kebab, one from the Failed status button, and the other two together with
  **Re-run migration (2)**.
- **Out-of-Scope:** Completing a live migration onto another node; choosing a target node by hand
  and the previously failed node label; changing live migration limit values. Migration creation
  from the browser is intercepted so the re-run and the second bulk attempt do not start a live
  migration.

## 3. Test Environment & Prerequisites

- **Environment:** OpenShift with CNV operator installed; Virtualization perspective and the Migration
  nav section enabled; Playwright `Tier1` project.
- **Configuration:** No special feature gates. Authenticated console session from the gating fixture.
- **Initial Setup:** Each test uses a dedicated namespace (created through the API) and deletes it
  afterwards. The bulk-migration test creates 12 Running, live-migratable VirtualMachines and
  intercepts migration creation: the first create succeeds and a second create returns 409. The rerun
  test mocks four Failed migrations and their live-migratable VirtualMachines for the console
  (list/get/watch/delete) and records re-run POST/DELETE; no cluster migrations are created for setup.

---

## 4. Test Case Definitions

**Spec file:** `tests/compute-migrations/compute-migrations-page-load.spec.ts`
**Describe:** `Compute migrations` — **Tags:** `@tier1`, `@route-compute-migrations`
**Allure:** suite `Virtualization pages`, feature `Tier 1`

---

### `001`: A second bulk migration shows the failure modal, then opens Compute migrations

- **Objective:** Bulk-migrate 12 VirtualMachines, migrate the same set again so the failure
  modal opens, close that modal, and open the Compute migrations page.
- **Target version:** CNV 5.1.0
- **Jira References:** CNV-96166
- **Pre-conditions:** Twelve Running VirtualMachines exist in a test namespace. Migration creates
  from the browser are intercepted. No VirtualMachine is live-migrated.
- **Tags:** `@tier1`, `@route-compute-migrations`

| Step | Action                                                                    | Expected Result                                                                                                                          |
| :--- | :------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Create 12 Running, live-migratable VirtualMachines and select all of them | The list contains those 12 VirtualMachines                                                                                               |
| 2    | Run bulk compute migration                                                | The confirm dialog offers to migrate 12 VirtualMachines, one migration is created per VirtualMachine, and the failure modal stays closed |
| 3    | Run bulk compute migration again                                          | The Bulk migration dialog reports that 12 out of 12 migrations have failed to start                                                      |
| 4    | Close the failure modal                                                   | The dialog is dismissed                                                                                                                  |
| 5    | Open Compute migrations from the Migration section                        | Heading is Compute migrations, the URL is the compute migrations route, and the breadcrumb links back to Virtualization                  |

---

**Spec file:** `tests/compute-migrations/compute-migrations-rerun.spec.ts`
**Describe:** `Compute migration rerun` — **Tags:** `@tier1`, `@route-compute-migrations`
**Allure:** suite `Virtualization pages`, feature `Tier 1`

---

### `002`: Failed migrations can be re-run from the kebab, the status button, and in bulk

- **Objective:** Show four failed migrations on Compute migrations. Re-run one from the row kebab,
  one from the Failed status button, and the other two together from the bulk re-run button.
- **Target version:** CNV 5.1.0
- **Jira References:** CNV-96166
- **Pre-conditions:** Four mocked Failed migrations and Running VirtualMachines. Migration
  create/delete from the browser is intercepted; no live migration runs.
- **Tags:** `@tier1`, `@route-compute-migrations`

| Step | Action                                                                             | Expected Result                                                                                                                                                                                      |
| :--- | :--------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Open Compute migrations with four failed migrations                                | The table lists those four VirtualMachines, each with status Failed                                                                                                                                  |
| 2    | Re-run the first from the row kebab and confirm Migrate VirtualMachine             | The compute migration dialog opens, then closes, and a new migration is created for that VirtualMachine                                                                                              |
| 3    | Re-run the second from the Failed status button and confirm Migrate VirtualMachine | The same compute migration dialog opens, then closes, and a new migration is created for that VirtualMachine                                                                                         |
| 4    | Select the other two and use Re-run migration (2)                                  | The confirm dialog names both VirtualMachines and says target nodes are assigned automatically. Confirming deletes the failed migrations and starts a new migration for each selected VirtualMachine |

---

## 5. Requirements Traceability Matrix

| Jira Ticket | Test Case ID | Coverage Type    | Status    |
| ----------- | ------------ | ---------------- | --------- |
| CNV-96166   | `001`        | Feature coverage | Automated |
| CNV-96166   | `002`        | Feature coverage | Automated |

## 6. Approvals

- **Prepared By:** Test automation / QE
- **Reviewed By:** Ido Ben Bassat
- **Approval Signature:** Ido Ben Bassat
