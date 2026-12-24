
## Multi-Agent Organization (master prompt §50–95)

This project uses the OpenCode V2 multi-agent organization defined in the master prompt (sections 50–95):
- 281 discoverable agents in `.opencode/agents/` (`website-cto` primary, 28 department leads, 252 specialists).
- Reusable workflows in `.opencode/skills/`, with 27+ project/vendor skills already installed and preserved.
- Central task register in `.opencode/workflow/`; documentation in `docs/agent-system/`.
- `website-cto` is the default agent and sole final quality authority; it activates only relevant departments per request.
- For every substantial section assign researcher (A), implementer (B), independent reviewer (C), tester (D), and department lead (E).
- Follow the independent review loop; no success claim without evidence; preserve existing user files.
- Config changes apply live; `/reload` forces a full reload. See `docs/agent-system/verification-procedures.md`.
