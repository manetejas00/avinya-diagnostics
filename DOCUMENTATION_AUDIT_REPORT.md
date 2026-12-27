# Documentation Audit Report

**Project:** Avinya Diagnostics  
**Date:** 2026-12-27  
**Scope:** All project Markdown (`*.md`) files excluding `node_modules/`, `vendor/`, and build artifacts. Also checked for `*.mdx` (none found).

## Summary

- Markdown files discovered: **418**
- Updated: **2**
- Created: **5**
- Reviewed/preserved unchanged: **411**

## Key documentation updates (current flow)

- README updated for actual payment-simulation model (COD/Card/Pay Now, `PAYMENT_MODE`, production guard), removed stale test-center seeded accounts, added QA/testing commands and report links.
- API documentation updated for `cod/card/online/cash/pay_at_lab` methods, simulation rules, and production guard.
- Production/Hostinger env docs updated with `PAYMENT_MODE=disabled` and `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false`.
- New QA/payment deliverables created from executed evidence: `QA_AUDIT_REPORT.md` (phase 1, already present), `QA_TEST_CASES.md`, `QA_EXECUTION_REPORT.md`, `BUG_REPORT.md`, `PAYMENT_SIMULATION_DOCUMENTATION.md`, `PRODUCTION_READINESS_REPORT.md`.
- Historical reports were preserved; where they could be misread as current release evidence, a dated update banner was added.

## Inventory

| Markdown File | Current Status | Issues Found | Action Taken |
|---|---|---|---|
| `.commandcode/skills/avinya-brand-governance/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/design-systems/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/geo-optimizer/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/independent-review-loop/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/industry-website-intelligence/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/marketing-ai-seo/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/marketing-analytics/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/marketing-content-strategy/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/marketing-copywriting/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/marketing-cro/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/marketing-schema/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/marketing-seo-audit/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/mobile-native/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/playwright-best-practices/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/privacy-engineering/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/safe-skill-vendor/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/section-agent-assignment/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/seo-geo/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/seo-local/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/seo-schema/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/skill-discovery/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/task-register/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/ui-ux-pro-max/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/ui-ux-pro-max/references/pro-rules.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/ui-ux-pro-max/references/quick-reference.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/vercel-react-best-practices/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-design-guidelines/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-design-guidelines/references/command.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-frontend-design/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-quality-accessibility/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-quality-audit/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-quality-best-practices/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-quality-core-web-vitals/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-quality-performance/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/web-security-review/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/website-audit/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/website-cto-orchestration/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/website-master-prompt/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/website-orchestrator/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.commandcode/skills/website-release-gate/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/README.md` | Current | OpenCode agent-system README matches structure. | Reviewed; no change needed. |
| `.opencode/agents/accessibility-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/accessibility-verification-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/accessible-form-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/aeo-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ai-crawler-policy-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ai-search-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ai-visibility-measurement-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/analytics-architect.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/analytics-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/analytics-validation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/answer-accuracy-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/answer-extraction-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/api-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/api-functional-tester.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/aria-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/art-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/asset-licensing-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/audience-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/authentication-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/authentication-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/authorization-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/authorization-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/automated-accessibility-tester.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/backend-architect.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/backend-code-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/backend-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/background-job-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/backup-and-recovery-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/backup-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/booking-platform-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/brand-asset-manager.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/brand-copywriter.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/brand-identity-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/breadcrumb-schema-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/browser-automation-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/build-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/business-analyst.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/business-information-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/business-perspective-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/caching-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/call-to-action-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/canonical-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/cdn-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ci-cd-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/citation-quality-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/cls-optimization-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/colour-contrast-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/colour-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/competitor-content-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/competitor-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/component-library-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/configuration-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/consent-management-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/content-gap-analyst.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/content-quality-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/content-seo-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/conversational-search-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/conversion-copywriter.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/conversion-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/conversion-funnel-analyst.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/conversion-tracking-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/core-web-vitals-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/corporate-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/crawlability-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/creative-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/cross-browser-tester.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/css-animation-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/css-architecture-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/css-performance-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/currency-formatting-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/custom-skill-developer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/customer-journey-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/customer-objection-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/customer-perspective-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/data-protection-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/data-validation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/database-architect.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/database-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/database-performance-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/database-quality-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/dependency-maintenance-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/deployment-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/design-system-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/design-system-documentation-agent.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/design-token-architect.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/desktop-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/direct-answer-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/documentation-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ecommerce-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/edge-case-tester.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/editorial-content-writer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/editorial-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/editorial-planning-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/end-to-end-testing-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/entity-optimization-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/environment-configuration-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/event-taxonomy-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/experimentation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/factual-accuracy-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/faq-strategy-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/feature-planning-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/featured-snippet-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/final-release-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/financial-services-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/font-performance-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/form-experience-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/form-optimization-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/form-testing-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/framework-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/frontend-architect.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/frontend-code-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/frontend-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/frontend-integration-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/functional-testing-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ga4-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/geo-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/geo-evidence-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/geographic-entity-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/github-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/google-business-profile-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/gsap-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/healthcare-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/homepage-copywriter.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/hosting-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/html-semantics-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/iconography-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/image-accessibility-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/image-optimization-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/image-research-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/independent-review-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/indexability-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/industry-compliance-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/industry-content-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/industry-research-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/industry-schema-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/information-architect.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/inp-optimization-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/integration-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/integration-testing-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/interaction-designer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/internal-content-linking-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/internal-linking-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/international-seo-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/internationalization-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/javascript-performance-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/javascript-seo-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/jsonld-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/keyboard-navigation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/keyword-research-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/knowledge-architecture-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/landing-page-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/laptop-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/large-mobile-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/lcp-optimization-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/lead-generation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/lighthouse-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/local-business-schema-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/local-competitor-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/local-keyword-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/local-seo-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/localization-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/localization-quality-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/localized-seo-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/location-content-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/luxury-brand-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/luxury-design-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/machine-readability-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/manual-accessibility-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/maps-experience-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/media-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/metadata-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/migration-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/mobile-accessibility-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/mobile-conversion-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/mobile-experience-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/mobile-testing-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/mobile-ux-designer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/monitoring-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/motion-accessibility-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/motion-design-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/motion-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/motion-performance-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/motion-react-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/multilingual-layout-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/navigation-and-link-tester.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/navigation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/network-performance-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/nextjs-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ngo-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/on-page-seo-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/organization-entity-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/originality-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/orm-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/performance-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/performance-regression-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/performance-verification-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/playwright-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/privacy-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/product-copywriter.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/production-build-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/production-readiness-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/proofreading-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/qa-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/question-research-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/react-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/real-estate-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/regional-language-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/regional-language-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/regression-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/release-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/rendering-performance-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/reporting-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/requirements-verification-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/research-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/responsive-design-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/responsive-image-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/responsive-interaction-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/responsive-regression-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/rich-result-eligibility-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/robots-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/rollback-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/saas-website-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/schema-design-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/schema-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/schema-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/screen-reader-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/scroll-interaction-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/search-console-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/search-intent-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/secret-management-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/secure-code-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/security-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/security-header-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/senior-design-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/senior-engineering-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/senior-seo-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/server-function-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/service-page-copywriter.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/sitemap-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/skill-benchmarking-agent.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/skill-integration-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/skill-marketplace-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/skill-quality-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/skill-security-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/small-mobile-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/social-preview-designer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/spacing-and-grid-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/sql-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/standard-mobile-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/state-management-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/strategy-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/structured-data-validation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/svg-animation-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/svg-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/tablet-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/tag-manager-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/technical-seo-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/technical-seo-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/theme-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/threejs-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/token-consistency-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/topic-cluster-architect.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/translation-workflow-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/trust-and-credibility-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/typescript-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/typography-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ultrawide-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/usability-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/user-experience-designer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/user-interface-designer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/user-research-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ux-director.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/ux-microcopy-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/video-optimization-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/visual-consistency-reviewer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/visual-regression-tester.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/visual-researcher.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/voice-search-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/wcag-specialist.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/webhook-engineer.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/agents/website-cto.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/avinya-brand-governance/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/design-systems/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/geo-optimizer/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/independent-review-loop/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/industry-website-intelligence/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/marketing-ai-seo/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/marketing-analytics/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/marketing-content-strategy/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/marketing-copywriting/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/marketing-cro/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/marketing-schema/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/marketing-seo-audit/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/mobile-native/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/playwright-best-practices/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/privacy-engineering/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/safe-skill-vendor/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/section-agent-assignment/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/seo-geo/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/seo-local/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/seo-schema/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/skill-discovery/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/task-register/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/ui-ux-pro-max/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/ui-ux-pro-max/references/pro-rules.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/ui-ux-pro-max/references/quick-reference.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/vercel-react-best-practices/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-design-guidelines/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-design-guidelines/references/command.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-frontend-design/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-quality-accessibility/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-quality-audit/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-quality-best-practices/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-quality-core-web-vitals/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-quality-performance/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/web-security-review/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/website-audit/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/website-cto-orchestration/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/website-master-prompt/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/website-orchestrator/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/skills/website-release-gate/SKILL.md` | Current (system/skill definition) | Generated/managed agent or skill definition; no product-flow contradiction found. | Reviewed inventory; unchanged. |
| `.opencode/workflow/decisions.md` | Current (workflow record) | Workflow/status record; not product user guide. | Reviewed inventory; unchanged. |
| `.opencode/workflow/final_30_status.md` | Current (workflow record) | Workflow/status record; not product user guide. | Reviewed inventory; unchanged. |
| `.opencode/workflow/progress.md` | Current (workflow record) | Workflow/status record; not product user guide. | Reviewed inventory; unchanged. |
| `AGENTS.md` | Current | Project agent instructions match repo structure. | Reviewed; no change needed. |
| `API_DOCUMENTATION.md` | Updated | Payment methods/statuses and booking example reflected old cash/online/pay_at_lab-only model; no simulation guard notes. | Updated payment method enum, admin payment rule, booking example, status reference, and security note for simulation/production guard. |
| `BUG_REPORT.md` | Current | New QA deliverable created from actual executed results. | Created |
| `CATALOGUE_61_SOFTDELETE_NAV_IMPLEMENTATION.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `CATALOGUE_61_SOFTDELETE_NAV_QA_REPORT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `CATALOGUE_UPDATE_IMPLEMENTATION.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `CATALOGUE_UPDATE_QA_REPORT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `DATABASE_INTEGRITY_REPORT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `DEMO_DATA_CLEANUP.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `FUNCTIONALITY_AUDIT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `HERO_SECTION_AUDIT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `HERO_SECTION_QA_REPORT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `HOSTINGER_DEPLOYMENT.md` | Updated | Missing PAYMENT_MODE in env guidance. | Added PAYMENT_MODE=disabled and PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false to env example. |
| `HOSTINGER_DEPLOYMENT_GUIDE.md` | Updated | Missing PAYMENT_MODE in env guidance. | Added PAYMENT_MODE=disabled and PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false to env example. |
| `IMPLEMENTATION_PLAN.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `IMPLEMENTATION_REPORT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `LIVE_DATA_AUDIT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `PAYMENT_SIMULATION_DOCUMENTATION.md` | Current | New payment simulation architecture/config/disable documentation. | Created |
| `PRICING_AUDIT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `PRODUCTION_DEPLOYMENT_AUDIT.md` | Updated (historical preserved) | Missing post-audit note about payment simulation guard. | Added dated update banner requiring PAYMENT_MODE disabled in production. |
| `PRODUCTION_ENVIRONMENT_VARIABLES.md` | Updated | Missing PAYMENT_MODE and PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION. | Added payment simulation env vars, production-safe defaults, and warning. |
| `PRODUCTION_QA_REPORT.md` | Updated (historical preserved) | Older pre-deploy report lacked pointer to current QA/simulation evidence. | Added dated update banner with current report links and production payment-mode guard note. |
| `PRODUCTION_READINESS_REPORT.md` | Current | New readiness report based on actual QA metrics and residual risks. | Created |
| `PROJECT_AUDIT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `QA_AUDIT_REPORT.md` | Current | Phase 1 audit still matches implemented simulation/code state. | Reviewed; no change needed. |
| `QA_EXECUTION_REPORT.md` | Current | New QA deliverable created from actual executed results. | Created |
| `QA_REPORT.md` | Updated (historical preserved) | Older report lacked pointer to current 2026-12-27 QA/simulation execution evidence. | Added dated update banner linking to current QA/simulation reports; preserved historical content. |
| `QA_TEST_CASES.md` | Current | New QA deliverable generated from actual executed case results. | Created |
| `README.md` | Updated | Stale test-center/center1-3 seeded-account and multi-center wording; payment section outdated for COD/Card/Pay Now simulation model; missing QA/simulation doc links. | Updated payment/feature/seed-account wording; added QA & payment simulation section and doc index links. |
| `ROLLBACK_AND_BACKUP_GUIDE.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `SECURITY_AUDIT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `SKILLS_AUDIT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `TEST_IMPORT_IMPLEMENTATION.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `TEST_IMPORT_QA_REPORT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `TRACKING_COMING_SOON_IMPLEMENTATION.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `TRACKING_COMING_SOON_QA_REPORT.md` | Historical/point-in-time | Point-in-time implementation/audit report. May not describe later payment-simulation changes but does not claim simulation is real gateway. | Reviewed; preserved unchanged (historical record). |
| `docs/AVINYA_DIAGNOSTICS_MASTER_PROJECT.md` | Current | Brand/governance master doc; no conflicting payment-flow claims requiring change. | Reviewed; no change needed. |
| `docs/agent-system/activation-matrix.md` | Current (agent-system doc) | Matches agent-system configuration; no code-flow claims requiring update. | Reviewed; unchanged. |
| `docs/agent-system/agent-directory.md` | Current (agent-system doc) | Matches agent-system configuration; no code-flow claims requiring update. | Reviewed; unchanged. |
| `docs/agent-system/dependency-map.md` | Current (agent-system doc) | Matches agent-system configuration; no code-flow claims requiring update. | Reviewed; unchanged. |
| `docs/agent-system/maintenance.md` | Current (agent-system doc) | Matches agent-system configuration; no code-flow claims requiring update. | Reviewed; unchanged. |
| `docs/agent-system/organization.md` | Current | Agent-system structure matches .opencode layout. | Reviewed; no change needed. |
| `docs/agent-system/skill-directory.md` | Current (agent-system doc) | Matches agent-system configuration; no code-flow claims requiring update. | Reviewed; unchanged. |
| `docs/agent-system/verification-procedures.md` | Current (agent-system doc) | Matches agent-system configuration; no code-flow claims requiring update. | Reviewed; unchanged. |
| `docs/archive/IMPLEMENTATION_PLAN-2026-12-25-pre-live-data-audit.md` | Historical (archive) | Historical snapshot; not current implementation spec. | Preserved unchanged (archive). |
| `docs/archive/PROJECT_AUDIT-2026-12-25-pre-live-data-audit.md` | Historical (archive) | Historical snapshot; not current implementation spec. | Preserved unchanged (archive). |
| `docs/archive/PROJECT_AUDIT-2026-12-25-transformation.md` | Historical (archive) | Historical snapshot; not current implementation spec. | Preserved unchanged (archive). |
| `docs/archive/QA_REPORT-2026-12-25-transformation.md` | Historical (archive) | Historical snapshot; not current implementation spec. | Preserved unchanged (archive). |
| `docs/archive/SKILLS_AUDIT-2026-12-25-pre-live-data-audit.md` | Historical (archive) | Historical snapshot; not current implementation spec. | Preserved unchanged (archive). |
| `docs/qa/booking-profile-error/FIX_VERIFICATION.md` | Historical QA record | Scoped booking-profile fix evidence; still accurate for that issue. | Reviewed; unchanged. |
| `docs/qa/booking-profile-error/QA_REPORT.md` | Historical QA record | Scoped booking-profile fix evidence; still accurate for that issue. | Reviewed; unchanged. |
| `docs/qa/booking-profile-error/api-qa-report.md` | Historical QA record | Scoped booking-profile fix evidence; still accurate for that issue. | Reviewed; unchanged. |
| `docs/qa/booking-profile-error/code-review.md` | Historical QA record | Scoped booking-profile fix evidence; still accurate for that issue. | Reviewed; unchanged. |

## Checks performed

- Searched for stale payment wording (`Cash / Online Payment / Pay at Lab`, old pay-method claims) and updated active docs; archive snapshot left historical.
- Confirmed `.env.example` contains `PAYMENT_MODE` and `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION`.
- Confirmed API/payment docs match implemented `PaymentService` behavior and production guard.
- Confirmed QA reports reflect actual executed runs (API 135 cases, 134 pass, 1 fail, 0 blocked; Browser 26 pass, 0 fail, 0 blocked).
- No secrets/real credentials added to docs; local QA artifacts/results are gitignored.
- Internal doc links added in README point to existing files.
