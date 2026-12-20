# V1.2 framework upgrade and release QA

2026-12-20. V1.2 is stacked on the V1.1 scanner reliability branch; do not merge into production until release checks are satisfied.

- Next.js 14.2.5 was unsupported; updated to 16.5.3.
- React and React DOM updated to 19.3.1; React types updated to 19.
- Next.js 16 requires explicit linting, so use the ESLint flat configuration and `npm run lint`. ESLint 9 is retained for compatibility: Next's React, import and accessibility plugins do not yet declare ESLint 10 support. ESLint 9 itself is end-of-support; revisit when those plugins support ESLint 10.
- Updated vulnerable transitive packages with `npm audit fix` without forcing major changes. The final audit reported zero known vulnerabilities at test time; this is not a security certification.
- Adapted client state initialization for saved consent, history and spots, and simplified result mascot animation to comply with the newer React hooks lint rules.
- Build remains static; no backend or production deployment configuration changes.

## Verification

- 31 automated ingredient/barcode/database regression tests passed.
- ESLint, TypeScript and static production build passed on Node 24.
- Browser smoke tests on local static build using headless Chromium at a mobile-sized viewport: 12 scanner checks passed (English/French/precautionary/neutral text, text editing, valid/invalid barcode, missing data, delayed lookup cancellation, photo barcode, simulated camera, viewport). Database requests were mocked; barcode input was a generated valid EAN-13 image/video fixture.
- On upgraded build, the same 12 checks passed plus saved-history, personal bookmark and consent/history persistence checks (15 total).
- Ingredient-label OCR did not complete in the local restricted network because Tesseract's external worker script could not load. A fallback message appeared, with no verdict. Production OCR functionality and actual phone cameras remain unverified.

Follow-up and release gates: [issue #4](https://github.com/pranavsuresh829-stack/Glutify/issues/4). Screen real packages and seek qualified celiac/allergen review; automated tests do not establish clinical reliability.
