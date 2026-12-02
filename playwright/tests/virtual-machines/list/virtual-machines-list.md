# Software Test Description (STD): Virtual Machines — List

## 1. Project Overview

- **Project Name:** KubeVirt UI — Playwright E2E Tests
- **Route folder:** `tests/virtual-machines/list/`
- **Feature Area:** Gating / Tier1 / Tier2 — VirtualMachines list route
- **Latest version:** CNV 4.21.0
- **Latest update:** 2026-10-26
- **Document Status:** Approved

## 2. Introduction

### 2.1 Purpose

List read/empty state, UI create/update/delete, and column management.

### 2.2 Scope

- **In-Scope:** `vm-list.spec.ts`, `vm-list-ui.spec.ts`, `vm-list-ui.crud.suite.ts`, `vm-list-tree-view-management.spec.ts` (import `@/fixtures/vm-list-fixture`).
- **Out-of-Scope:** Catalog tile flows (`tests/catalog/`). Tree create-project and list column-management E2E dropped as too flaky.

## 3. Test Environment & Prerequisites

- Per-test namespace from fixture; E2E label on namespace for empty-state test.

---

## 4. Test Case Definitions

### Module: `vm-list.spec.ts`

**Tags:** `@route-virtual-machines-list` `@gating` — API-seeded VM visible in project list; all-namespaces tree search by namespace → VM → detail heading; empty namespace UX.

### Module: `vm-list-ui.spec.ts`

**Tags:** `@route-virtual-machines-list` — imports tier1 UI update/delete suite (`vm-list-ui.crud.suite.ts`).

### Module: `vm-list-ui.crud.suite.ts`

**Tags:** `@route-virtual-machines-list` `@tier1` — VM label update on detail, delete VM from list UI.

### Module: `vm-list-tree-view-management.spec.ts`

**Tags:** `@route-virtual-machines-list` `@tier2` `@admin-only` — Tree **management** with API-seeded VMs: VM visible under project in tree; delete via project tree context menu (bulk delete in isolated namespace).
