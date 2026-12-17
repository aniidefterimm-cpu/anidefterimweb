# Meta Purchase — live 13 December 2026

Pixel: 1831786084724845. Event: Purchase. Transport: Conversions API v25.0.
Production Worker version: d3f9e34c-9c54-4ff7-82ea-6298ea74662b.

META_CAPI_TOKEN is stored as a Cloudflare secret; META_CAPI_ENABLED=1. The token was never printed or stored in plaintext project files. One-time encrypted transfer files and keys were deleted.

161 automated tests passed. Live Meta test accepted one event and Events Manager displayed Purchase / Processed / Server, value 1 TRY, test_event_code TEST41958. This was a labelled synthetic setup test, not a real purchase or charge. Screenshots and sanitized API response are in this directory.

The site checkout records explicit Meta marketing permission and a hashed opaque account identifier, optional fbp/fbc and request IP/UA. Backend amounts and provider-verified paid transitions generate a durable D1 outbox entry with a unique event/order key. Same-ID retries, concurrent claims and consent revocation are protected. Names, emails, phones, addresses, photos and customization are excluded. Existing orders are not backfilled. No-consent, failed or mismatched payments do not create events. Meta errors cannot invalidate a paid order.

Migration 0020 applied: new tables/index/trigger only. Old migration history was incomplete, so the new migration was executed and recorded separately. Live 32 routes and 62 links passed checks; health and existing payment configuration remain healthy.

Ad set 120251962467980005 (500 adet indirim) was changed from Initiate checkout to Purchase. UI confirmed Event Purchase and All edits saved; ad remains In draft. No Publish action was taken.

Scope: website cart orders verified by the existing Shopier webhook/API flow. Mail Club direct external product purchases bypass the site's checkout context; anonymous offsite purchases cannot be linked to measurement permission by this integration.

Evidence: meta-purchase-test-response.json, meta-purchase-processed.txt/.jpg, meta-ad-purchase-saved.txt, meta-purchase-setup.json. Full automated test log: .design-test/purchase-full-tests.log.
