# Editorial design release — 13 December 2026

Published: https://aniidefterim.com
Worker version: b608730a-8229-4679-99be-edfd3525bbef
Rollback version: 2fa5832e-f562-48fe-b193-88df5d632f9a
Local backup: C:/Users/Ahmet/.codex/backups/ani-defterim-before-stitch-20261213-170419

32 customer routes use the approved Stitch layouts without breadcrumb strips. Production build regenerates canonical page names from design templates. Actual Google login, Shopier checkout, Mail Club purchase, analytics consent, category taxonomy and panel-controlled announcements/banners are retained. Staging guard, staging data, disabled tracking and purchase preview were not deployed.

Validation: 157 automated tests passed; local and remote 32-route verification passed. Live: 57 internal links and 22 static assets checked; actual product data and metadata; independent guest cart addition/totals/removal; paymentConfigured=true; Google enabled and button displayed; Mail Club actual purchase link; mobile category filter without horizontal overflow or browser console errors. Local browser checks include multi-photo uploads, product options, cart and guest-cart merge after registration. Existing payment/webhook/order lifecycle/email tests passed. No real purchase or charge was made.

Admin Worker deployment and Cloudflare Access protections unchanged. Original worker, checkout module, client and production bindings/configuration match the pre-release backup. No database migrations, stock changes or customer-data imports performed. Test cart item was removed. Production session and provider secrets preserved.

Reports: design-verification-local.json, design-verification-live.json; deployment snapshots before/after; design-live-products.jpg. Full test log: .design-test/final-tests.log.
