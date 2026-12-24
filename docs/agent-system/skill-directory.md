# Skill Directory and Registry

Initialized 2026-12-24T17:46:55Z. Custom skills are installed under `.opencode/skills/` and auto-discovered by OpenCode V2.
Repos may also contain existing project/vendor skills in `.opencode/skills/` and `./skills/`; those files are
preserved and cataloged in `docs/OPENCODE_AUDIT.md` or `WEBSITE_SKILLS_REGISTRY.md` when present.

| Skill | Purpose | Source | Version | Department | Status |
|---|---|---|---|---|---|
| `website-master-prompt` | Full 2,254-line master prompt (§50–95) defining the mandatory multi-agent organization, roster, formats and checklist | Attached master prompt | 1.0 | Executive | Installed, discoverable skill |
| `website-cto-orchestration` | Parent intake, delegation, verification, reporting | Custom (master prompt §50–95) | 1.0 | Executive | Installed, validated by docs |
| `section-agent-assignment` | A/B/C/D/E role assignment and report format | Custom (§81, §86–87) | 1.0 | All | Installed, validated by docs |
| `independent-review-loop` | 11-step review/correction loop and severity scale | Custom (§88–89) | 1.0 | Department 28 | Installed, validated by docs |
| `task-register` | Central register schema and statuses | Custom (§83) | 1.0 | Executive | Installed, validated by docs |
| `skill-discovery` | Research → security review → integration | Custom (§53, §90) | 1.0 | Department 01 | Installed, validated by docs |
| `website-audit` | Multi-department coordinated audit | Custom (§92) | 1.0 | All | Installed, validated by docs |

## External skill candidates
No third-party skills are installed by default. Department 01 (`research-director`, `skill-security-reviewer`,
`skill-integration-engineer`) must discover, deduplicate, security-review, and obtain approval before installing any
external SKILL.md or executable script. Record approved additions here with name, purpose, source, version,
responsible department, compatible agents, trigger conditions, dependencies, validation status, limitations, and update procedure.
