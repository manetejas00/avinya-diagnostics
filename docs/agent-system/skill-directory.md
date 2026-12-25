# Skill Directory and Registry

Installed 2026-12-25. The full 37-skill project/vendor library is available in two places so both agent runtimes can use it:

- `.opencode/skills/<name>/SKILL.md` — OpenCode V2 discovery (original frontmatter preserved; 35 shared skills copied from the sibling Avinya projects + `avinya-brand-governance` and `website-master-prompt`)
- `.commandcode/skills/<name>/SKILL.md` — Command Code project-level discovery (frontmatter normalized: lowercase hyphenated `name` matching the directory and single-line `description`, as required by the Agent Skills spec). Command Code reads `.commandcode/skills/` first, then `.agents/skills/`, before user/global skills.

Use `/skills` in Command Code to browse, `/skill:<name>` to invoke a skill explicitly, or `/name`. In OpenCode V2, skills are auto-discovered from `.opencode/skills/`. Some vendors ship supporting `references/`, `scripts/` or `assets/` alongside `SKILL.md`; these are copied with the skill.

## Installed skills (37)

| Skill | Purpose | Source | Status |
|---|---|---|---|
| `avinya-brand-governance` | Confirmed Avinya Diagnostics brand facts, approved slogan, contact strings, colour palette and healthcare content safeguards | project | Installed |
| `design-systems` | Builds and maintains design systems and shared component libraries, covering design tokens, theming and dark mode, component API design, loading, empt… | vendor · developer-agent-skills | Installed |
| `geo-optimizer` | Audit and fix a website for AI search visibility (Generative Engine Optimization). Use when asked to check whether a site or page can be found and cit… | vendor · geo-optimizer-skill | Installed |
| `independent-review-loop` | Run the 11-step independent review and correction loop | project | Installed |
| `industry-website-intelligence` | Activate only the relevant industry-specific website requirements for real estate, financial services, healthcare, NGO, e-commerce and SaaS while veri… | project | Installed |
| `marketing-ai-seo` | When the user wants to get cited and recommended in AI answers (ChatGPT, Perplexity, AI Overviews), or asks why AI cites a competitor, which content g… | vendor · marketingskills | Installed |
| `marketing-analytics` | When the user wants to set up or audit analytics, or asks whether a metric or number is calculated right, what to track, or how to name events: tracki… | vendor · marketingskills | Installed |
| `marketing-content-strategy` | When the user wants to plan content, or asks which topic or piece to prioritize, what to write about, or why posts bring no customers: topic clusters,… | vendor · marketingskills | Installed |
| `marketing-copywriting` | When the user wants to write or rewrite page copy (homepage, landing, pricing, feature), or asks which headline, promise, or message to lead with. Dia… | vendor · marketingskills | Installed |
| `marketing-cro` | When the user wants more conversions from a page or form, or asks why a page isn't converting, what to change first, or whether to add or remove a fie… | vendor · marketingskills | Installed |
| `marketing-schema` | When the user wants to add, fix, or validate schema markup (JSON-LD), or asks which type fits a page or whether some markup is allowed: product, revie… | vendor · marketingskills | Installed |
| `marketing-seo-audit` | When the user wants to audit or diagnose SEO, or asks why traffic dropped, a page won't rank, or whether a setup like canonicals, hreflang, or redirec… | vendor · marketingskills | Installed |
| `mobile-native` | Make a web app feel native on a phone — the small CSS and meta-tag fixes that separate "a website in a browser" from something that feels installed. C… | vendor · skills | Installed |
| `playwright-best-practices` | Use when writing Playwright tests, fixing flaky tests, debugging failures, implementing Page Object Model, configuring CI/CD, optimizing performance, … | vendor · playwright-best-practices-skill | Installed |
| `privacy-engineering` | Implement and audit privacy controls in product and infrastructure — GDPR, CCPA / CPRA, LGPD, PIPEDA. Covers data minimization, lawful basis, consent … | vendor · cybersecurity-skills | Installed |
| `safe-skill-vendor` | Research, score, security-review and safely vendor third-party OpenCode skills from GitHub and skill marketplaces without running untrusted installers… | project | Installed |
| `section-agent-assignment` | Assign A/B/C/D/E specialist roles to a substantial task | project | Installed |
| `seo-geo` | Audit and improve content for AI Overviews and answer engines, including citability, entity clarity, crawler access, brand signals, and passage struct… | vendor · claude-seo | Installed |
| `seo-local` | Audit local SEO, including Google Business Profile, NAP consistency, citations, reviews, local schema, location pages, and multi-location structure. U… | vendor · claude-seo | Installed |
| `seo-schema` | Detect, validate, or generate Schema.org JSON-LD for a supplied page or entity. Use only when structured data or rich-result markup is requested. | vendor · claude-seo | Installed |
| `skill-discovery` | Research, security-review and integrate website development skills | project | Installed |
| `task-register` | Maintain the central task register and workflow state | project | Installed |
| `ui-ux-pro-max` | UI/UX design intelligence for web, mobile, and desktop. This skill should be used when designing, building, reviewing, or fixing interfaces, including… | project | Installed |
| `vercel-react-best-practices` | React and Next.js performance optimization guidelines from Vercel Engineering. This skill should be used when writing, reviewing, or refactoring React… | vendor · agent-skills | Installed |
| `web-design-guidelines` | Review UI code for Web Interface Guidelines compliance. Use when asked to "review my UI", "check accessibility", "audit design", "review UX", or "chec… | vendor · agent-skills | Installed |
| `web-frontend-design` | Guidance for distinctive, intentional visual design when building new UI or reshaping an existing one. Helps with aesthetic direction, typography, and… | vendor · skills | Installed |
| `web-quality-accessibility` | Audit and improve web accessibility following WCAG 2.2 guidelines. Use when asked to "improve accessibility", "a11y audit", "WCAG compliance", "screen… | vendor · web-quality-skills | Installed |
| `web-quality-audit` | Run an evidence-led web quality audit covering performance, accessibility, SEO, best practices, and agentic browsing. Use when asked to "audit my sit… | vendor · web-quality-skills | Installed |
| `web-quality-best-practices` | Apply modern web development best practices for security, compatibility, and code quality. Use when asked to "apply best practices", "security audit",… | vendor · web-quality-skills | Installed |
| `web-quality-core-web-vitals` | Optimize Core Web Vitals (LCP, INP, CLS) for better page experience using field and lab evidence. Use when asked to "improve Core Web Vitals", "fix LC… | vendor · web-quality-skills | Installed |
| `web-quality-performance` | Optimize web performance for faster loading and better user experience. Use when asked to "speed up my site", "optimize performance", "reduce load tim… | vendor · web-quality-skills | Installed |
| `web-security-review` | Review web applications against the OWASP Top 10 for Web Applications (2021). Use when auditing web apps, reviewing server-side code, or assessing web… | vendor · secure-agent-playbook | Installed |
| `website-audit` | Coordinate multi-department website audits | project | Installed |
| `website-cto-orchestration` | Orchestrate a website task as website-cto across departments | project | Installed |
| `website-master-prompt` | Full master prompt (sections 50-95) defining the mandatory three-layer multi-agent website development organization, department roster, assignment/rep… | project | Installed |
| `website-orchestrator` | Route website planning, design, development, SEO/AEO/GEO, performance, accessibility, QA, security and release work through the multi-agent organizati… | project | Installed |
| `website-release-gate` | Apply the evidence-based website quality scorecard and final multi-agent acceptance checklist before declaring any website production-ready | project | Installed |

## External skill candidates

Any additional third-party skill must first be discovered, deduplicated, security-reviewed and approved through
Department 01 (`research-director`, `skill-security-reviewer`, `skill-integration-engineer`) before installation.
Record approved additions above with name, purpose, source, version, responsible department, compatible agents,
trigger conditions, dependencies, validation status, limitations and update procedure.

## Notes

- Vendor provenance/commit metadata is embedded in each vendored `SKILL.md` frontmatter.
- The `.commandcode/skills/` copy is generated from `.opencode/skills/` with normalized `name`/`description`
  frontmatter; if a skill is updated, update both copies (or re-run the mirror) to keep discovery valid.
- `ui-ux-pro-max` includes its own `scripts/` and `references/`; `web-design-guidelines` includes `references/command.md`.
- The original project skill `website-master-prompt` and brand skill `avinya-brand-governance` are preserved unchanged
  under `.opencode/skills/` (and mirrored under `.commandcode/skills/`).
- Skipped/held vendor candidates remain documented in the sibling project reports; only the 37 verified skills above
  are installed here.
