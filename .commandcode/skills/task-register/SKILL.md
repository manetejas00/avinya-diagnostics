---
name: "task-register"
description: "Maintain the central task register and workflow state"
---

# Central Task Register

Only `website-cto` or its designated coordinator edits `.opencode/workflow/tasks.json`.
Statuses: BACKLOG, RESEARCHING, READY, IN_PROGRESS, WAITING_FOR_DEPENDENCY, IMPLEMENTED, UNDER_REVIEW,
TESTING, CHANGES_REQUESTED, BLOCKED, VERIFIED, APPROVED, NOT_APPLICABLE.
Record for each task: task ID, title, parent requirement, department, assigned agent, reviewing agent, priority,
dependencies, status, deliverables, acceptance criteria, assigned files, start/completion times, verification evidence,
identified problems, corrective actions, final approval status.

