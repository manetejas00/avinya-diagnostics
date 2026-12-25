
## Multi-Agent Organization (master prompt §50–95)

This project uses the OpenCode V2 multi-agent organization defined in the master prompt (sections 50–95):
- 281 discoverable agents in `.opencode/agents/` (`website-cto` primary, 28 department leads, 252 specialists).
- 37 project/vendor skills installed: `.opencode/skills/` (OpenCode V2) with normalized Command Code mirrors in `.commandcode/skills/` — browse with `/skills`.
- Central task register in `.opencode/workflow/`; documentation in `docs/agent-system/`.
- `website-cto` is the default agent and sole final quality authority; it activates only relevant departments per request.
- For every substantial section assign researcher (A), implementer (B), independent reviewer (C), tester (D), and department lead (E).
- Follow the independent review loop; no success claim without evidence; preserve existing user files.
- Config changes apply live; `/reload` forces a full reload. See `docs/agent-system/verification-procedures.md`.

## Avinya Diagnostics brand rules (authoritative)

Read `docs/AVINYA_DIAGNOSTICS_MASTER_PROJECT.md` and load the `avinya-brand-governance` skill before writing any user-facing content.

- Brand: **Avinya Diagnostics**; slogan: **Precision in Every Diagnosis.**
- Confirmed contact only: **+91 88888 87536**; Instagram **@avinya.diagnostics** (https://www.instagram.com/avinya.diagnostics/); Facebook **Avinya Diagnostics** (https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr).
- Never invent or publish email, website, address, WhatsApp label, incorporation/registration, licences, accreditations, services, prices, ratings, testimonials, clinicians or statistics.
- Keep Avinya Diagnostics separate from Avinya Care Foundation; never use the Foundation's logo, registrations or donation links.
- Preserve MIT attribution to the upstream Doctor-Appointment project in `LICENSE` and `README.md`.
- Use only the exact approved Avinya Diagnostics logo when provided; do not redraw or substitute it.
