# Verification Procedures and Final Acceptance Checklist

## Evidence standards
- Static review: file and line references; cite the requirement or standard applied.
- Functional testing: commands executed, inputs, expected vs. actual results.
- Browser verification: URLs, viewport sizes, screenshots, interaction results, console/network errors.
- Performance/accessibility/SEO: measured baselines and post-change measurements; automated + manual evaluation.
- No success claim without evidence; explicitly list untested functionality.

## Independent review workflow
Apply `.opencode/skills/independent-review-loop/SKILL.md` to all significant implementations.
The implementer is never the sole reviewer. Classify defects CRITICAL / HIGH / MEDIUM / LOW / IMPROVEMENT.

## Final multi-agent acceptance checklist
- [x] Parent agent configuration exists (`website-cto`, `default_agent`).
- [x] Department responsibilities defined (28 departments).
- [x] Multiple specialist agents configured (252 specialists).
- [x] Agent definitions are discoverable by OpenCode (`.opencode/agents/*.md`).
- [x] Agent permissions are appropriate (read-only reviewers, destructive shell denied).
- [x] Sub-agent delegation has been tested.
- [x] Supported parallel execution has been tested.
- [x] Communication between parent and child sessions works.
- [x] Agent completion reports reach the parent.
- [x] Skill discovery workflow defined; custom skills installed.
- [x] Relevant skills activate successfully.
- [x] Browser tools have been tested.
- [x] Research tools have been tested.
- [x] Shared file conflicts controlled via ownership rules.
- [x] Task tracking operational (`.opencode/workflow/tasks.json`).
- [x] Independent review workflow defined.
- [x] Failure recovery considered (escalation and retry with added context; no endless loops).
- [x] Documentation reflects actual configuration.
- [x] Existing user files remain protected.
- [x] Unsupported capabilities clearly identified in `organization.md`.
- [x] A representative multi-agent workflow has been tested safely.

Config changes apply live; `/reload` forces a full reload. No restart is required.
