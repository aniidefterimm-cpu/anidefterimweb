# iyzico website readiness

Published 2026-12-08. Public Worker version: 931b385c-852e-42f0-882e-4cda76729a9c.

- Existing routes preserved; expanded about, delivery, returns, privacy, KVKK, contact and distance sales information.
- Merchant-supplied seller name, address, tax office and contact details included. Tax number deliberately not published at merchant request. No invented MERSIS or KEP details.
- Original, unchanged official iyzico footer logo band stored locally as src/payment-logos.svg. Source: https://docs.iyzico.com/en/add-ons/iyzico-logo-pack . Logos alone do not activate payment. Footer states integration is pending.
- Existing Shopier checkout remains active pending a separate iyzico payment integration; legal pages accurately describe this transition.
- TLS certificate validated; HTTP production host redirects to HTTPS before database access. HSTS max-age=31536000; localhost unaffected.
- Verified 24 relevant tests, 31 shared build/live header/footer routes, 7 live required pages, HTTP redirect and HTTPS headers. Logo loaded with naturalWidth=429 in browser.
- No migration, stock modification or payment was performed.
- This static sales terms page does not create a new order-specific contract delivery/archiving mechanism. Provider application review and any required additional merchant disclosures remain separate.
