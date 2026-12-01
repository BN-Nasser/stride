# Phase P1 shared-logic backlog

Scope: shared-logic items in the coding agent's lane (packages/shared, pure
logic + tests, docs/scripts). Status values: LANDED (on the line), PATCH SENT
(landing unverified from this side), PARKED (stage rule: current stage first),
BLOCKED (needs a named decision). Sources: relayed parent messages (relayed),
the parity roadmap v5 (external plan doc, inventory only).

## Done in the current stage
- quickCapture (Z15): draft state, target picker, save routing. LANDED.
- captureQueue (C-C): mobile quick-capture queue + apply, device-local key
  `stride_capture_queue_v1` (outside sync/extras/backups per the fields rule).
  PATCH SENT (z26).
- editorToolbar (Z14): mobile notes toolbar logic. LANDED.
- editorFonts (Z24): font id -> CSS map, resolveFontId, legacy key map.
  LANDED (line head b57e23be, shared tests 233/233 at the time).
- notificationPlan (Z22): local notification planning. PATCH SENT (z22).
- selectiveSync extras/gate/merge: PATCHES SENT (phase A series).
- NLP quick-add parser (quickAdd.ts) + custom repeat model (repeat.ts):
  pure modules with tests. DONE as modules; wiring is PARKED (below).

## Parked by the stage rule (work when the stage rule allows)
1. Quick-add parser spec (the item this backlog was asked to hold):
   full spec for enabling smart quick-add - parse coverage (today/tomorrow,
   weekday names, "in N days/weeks/months", month names, ISO dates, dmy slash
   dates only when unambiguous), matched-span model, cancel per phrase, and
   the gate. STANDING RULE: smart quick-add stays gated until the owner
   enables it. Spec only, no enablement.
2. Repeat model wiring: completion-based repeat advance in toggleTask
   (next occurrence from the repeatRule; month-end clamped; catch-up = next
   after the old due date). BLOCKED on stored fields: `repeatRule` is a new
   stored field and the current rule is no new stored fields beyond Z5b.
   Legacy `repeat` stays the only written value until approved. Overdue
   carry-over stays untouched.
3. Roadmap P1 rows, shared-logic parts (external inventory, unassigned):
   T03 task defaults, T18 multi-select/batch edit logic, V06 Eisenhower
   read-only rules. Start only when the stage rule reaches them.
4. C2 kanban/timeline drag logic (board.ts, kanbanSections.ts, dragActions.ts
   exist in shared): verify test coverage at the current head before wiring.

## Watch items
- Backlog (a): web pending-gate copy fix - PATCH SENT
  (backlogA-gate-copy-retry.patch), landing unverified.
- Backlog (b): mobile react-native index.js typeof build issue - PATCH SENT
  (backlogB-mobile-harness-rn-stub.patch), landing unverified.
- Backlog (c): provider stub aliases shared - SKIPPED per parent (the heavier
  provider-harness-with-real-engine is deferred).
- Known limitation (noted for patch 4): the neutral sync baseline hardcodes
  local {} for absent extras; real host reset defaults may serialize
  differently. Comment-only for now; to be bundled with a later sync.ts
  commit (parent decision).
