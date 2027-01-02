# Dynamic WhatsApp enquiry flow

Updated: 2 January 2027 · Branch: `feature/dynamic-whatsapp-enquiry-flow`

## Architecture

The public Diagnostics site has no checkout, cart, order, payment or customer-registration flow. Test, package, service, imaging, insurance, eye-care, consultation and general enquiry CTAs use the shared utility in `lib/whatsapp.ts` and the `components/site/EnquiryButton.tsx` component.

- `buildEnquiryMessage(context, pageUrl?)` creates the standard editable message.
- `enquiryLink(context, pageUrl?)` returns either a `https://wa.me/...` deep link or the approved `tel:` fallback.
- `NEXT_PUBLIC_WHATSAPP_NUMBER` enables WhatsApp. It must contain digits with country code, for example `917447441116`.
- GitHub Actions production/staging builds receive the value from the public `NEXT_PUBLIC_WHATSAPP_NUMBER` Actions variable.
- Until the Diagnostics WhatsApp number is verified, the UI honestly labels the fallback **Call to enquire**; it does not label the phone number as WhatsApp.

## Supported enquiry contexts

| Context | Automatically populated fields |
| --- | --- |
| Single test | Test name, category, current page URL |
| Multiple selected tests | “Multiple selected diagnostic tests (N)”, every selected test in **Included Tests**, category, page URL |
| Package | Package name, included package tests, category, page URL |
| Healthcare service | Service name, category, page URL |
| Cancer screening, eye care, insurance, consultation, imaging, coverage, FAQ and general enquiries | Service-specific name/category and page URL |

The catalogue browser (`components/catalogue/CatalogueBrowser.tsx`) provides checkboxes and a sticky “Enquire N selected” action for multiple tests. Package detail and package cards pass the package's included test names.

## Message contract

The generated message follows the owner-supplied template:

```text
Hello, I would like to enquire about the following:

Enquiry Details (Automatically Filled)

* Test/Package/Service Name:
* Included Tests:
* Service Category:
* Website Page Link:

Patient Details (User Can Fill)

* Name:
* Age:
* Gender:
* Location:
* Preferred Appointment Date:
* Home Collection Required:
* Additional Requirements:

Please share availability and further details.
```

Fields without relevant data are omitted. The message opens in WhatsApp with the text prefilled, and the sender can edit every line before sending.

## Privacy and commercial rules

- No prices, discounts, payment amounts, UTRs, card details or payment links are inserted into WhatsApp messages.
- No medical reports, government IDs or private patient records are inserted.
- Patient fields are blank for the user to complete; the website does not collect them in a form.
- Public price display remains on catalogue pages because it is useful information, but prices are not copied into enquiry messages.
- Internal admin payment/invoice tools are staff-only operational records, not a public checkout.

## Verification

- `npm run test:unit`: 19/19 passed, including runtime template assertions for single tests, packages, multiple selected tests and services.
- `npm run test:contract`: 4/4 passed.
- `npm run build`: passed; 236 static routes generated.
- A temporary local production build with `NEXT_PUBLIC_WHATSAPP_NUMBER=917447441116` was served from ignored `out/`. At 390px, selecting two catalogue tests produced the expected `wa.me` URL containing `Multiple selected diagnostic tests (2)`, both test names under **Included Tests**, category, page link and all editable patient fields. No WhatsApp message was sent. The temporary environment value was not written to source or CI configuration.

## Remaining owner configuration

1. Verify the WhatsApp-enabled Diagnostics number and set `NEXT_PUBLIC_WHATSAPP_NUMBER` as a GitHub Actions variable and local build environment value.
2. Supply the approved NANA logo and any approved Foundation logo asset separately; they are not fabricated or copied without authorization.
3. Production deployment still requires valid `PROD_SSH_*` GitHub secrets and `PROD_PATH`.
