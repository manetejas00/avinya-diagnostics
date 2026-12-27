# Partner Integration Audit

**Date:** 2026-12-27
**Scope:** Existing code plus official websites supplied by the project owner and the owner's 27 December 2026 authorization to publicly identify the listed companies as Avinya Diagnostics partners. This does not independently verify operational service scope or asset-specific logo terms.

## Existing implementation

- The homepage now has an “Our partners” logo carousel linking to the listed companies. The owner authorized public partner identification on 27 December 2026.
- No partner registry, partner admin module, partner IDs on catalog items, provider snapshots on bookings, insurance pages, or partner-specific enquiry APIs were found in the existing app. The eye-procedure workflow was subsequently removed at the owner's request; Dr Agarwal's Eye Hospital remains a partner link, not an Avinya eye-care offering.
- Current diagnostic booking and payments are Avinya-branded app flows. Existing booking rows have no checked-in provider attribution field.
- Current project brand governance says Diagnostics and the Foundation are separate. Partner identification is owner-authorized; it does not establish service availability or a particular referral/booking workflow.

## Official-source review

| Organization | Official source reviewed | What the source itself supports | Not verified by source / do not imply |
|---|---|---|---|
| Suburban Diagnostics | https://www.suburbandiagnostics.com/ | Official homepage describes diagnostic services, health check-ups, home healthcare and a center locator / test booking. It displays its own contact channels and accreditation statements. | No Avinya agreement, specific Avinya collection site, complete test availability, Avinya pricing, referral arrangement or permission for arbitrary logo use was verified. Accreditation claims belong to Suburban, not Avinya. |
| Dr Agarwal's Eye Hospital (Virar) | https://www.dragarwal.com/eye-hospital/virar/ | Official Virar page identifies an eye hospital in Virar, lists a range of eye services, contact/location details, and says appointments depend on specialist/service availability. | No Avinya agreement, Avinya enquiry routing, guaranteed appointment, service slots/prices, or permission for local logo reuse was verified. Use an official external link; do not imply Avinya operates the hospital. |
| AVC Dhanam Solutions Pvt. Ltd. | https://avcdhanam.com/ | The supplied URL returned no usable page content in this review. | Insurance products, company details, licenses, contacts, services, relationship with Avinya and form-routing endpoint remain unverified. Keep product and regulatory claims unpublished pending owner/partner evidence. |
| Avinya Care Foundation | https://avinyacarefoundation.org/ | Website describes awareness, care-navigation and community-support initiatives and says availability/funding/provider details require confirmation in several areas. | No formal affiliation/operating agreement with Avinya Diagnostics, payment integration, guaranteed patient support, approved funding or permission to use NGO identity for Diagnostics was verified. Donations must not be mixed with diagnostic payments. |

## Owner-provided mapping vs. verified operational relationship

The project owner has authorized these companies to be identified as partners:

- Laboratory/pathology → Suburban Diagnostics.
- Dr Agarwal's Eye Hospital (Virar) — partner website link only; no Avinya eye-care feature is present.
- AVC Dhanam Solutions Pvt. Ltd.

Partner identity may be shown as authorized by the owner. Do not infer particular service, booking, price, referral, or availability arrangements. Avinya Care Foundation remains excluded under the existing brand-separation rule.

## Verified vs. approval-gated services

- Existing diagnostic catalogue data must remain unchanged. No test/package should be added or marked available based solely on the master prompt's proposed template lists.
- Cancer package templates are explicitly proposed, not medically approved. Do not publish as purchasable products or recommendations without clinician review, partner confirmation, price, service-location and preparation information.
- The Dr Agarwal partner link does not itself advertise an Avinya eye service; its local service/availability details remain on the partner's official site.
- AVC insurance services should not be enumerated as products until an official service list and appropriate licensing/consultant scope are verified.
- Foundation initiatives may be described only as the Foundation's own website describes them; eligibility, funding and availability require Foundation confirmation.

## Assets and permissions

- Official-site logo source URLs and local asset provenance are documented in `public/images/partners/README.md`. Do not synthesize or redraw logos. Asset-specific reuse terms are not independently verified.
- Official third-party facility photographs should not be copied into the site without license/permission. Prefer outgoing links or original non-branded illustrative imagery clearly described as illustrative.

## Required confirmations before full partner workflows

1. Confirm partner scope and asset-specific logo-use terms before adding additional services or distributing logos beyond this website.
2. Who actually receives and responds to each enquiry; secure contact/API destination.
3. Services offered at the exact Virar/location and current availability.
4. Approved, current price and preparation/turnaround content for each published test/package.
5. AVC Dhanam official company/service identifiers and current product/disclaimer content.
6. Foundation association wording, logo permission and strict donation-vs-commerce separation.
7. Data-sharing, privacy, retention, consent and access agreements for cross-organization patient data.

## Status

**Audit updated after owner authorization.** Partner identification is implemented in the homepage carousel. Operational claims, service availability, and cross-partner data sharing remain approval-gated; no booking/enquiry integration is implemented.
