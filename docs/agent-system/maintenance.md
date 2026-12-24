# Maintenance

Initialized 2026-12-24T17:46:55Z.

## Updating agents and skills
1. Edit the relevant `.opencode/agents/<name>.md` or `.opencode/skills/<skill-id>/SKILL.md`.
2. Keep frontmatter V2-compliant (`description`, `mode`, `permissions`, `color`); avoid deprecated V1 top-level fields.
3. Reload with `/reload` if needed (config changes otherwise apply live).
4. Sync `docs/agent-system/agent-directory.md`, `skill-directory.md`, and `organization.md` with actual files.
5. Log significant decisions in `.opencode/workflow/decisions.md` and progress in `.opencode/workflow/progress.md`.

## Source of truth
- Master prompt: `/Users/tejasmane/Downloads/Untitled.txt` (sections 50–95).
- OpenCode V2 docs: https://opencode.ai/docs/agents/, /config/, /skills/.
- Never claim a configuration is active in the current session if a reload is required; state the activation step explicitly.
