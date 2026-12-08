# Reader image layout implementation plan

**Goal:** Keep morning images focused on findings without hiding material limits; avoid nearly empty trailing image pages.

**Scope:** User-authorized morning coverage/time presentation and bounded pagination. No producer, scheduler, lock, historical send or production configuration changes in this repository.

- [x] Inspect the December 7 frozen morning/evening inputs and existing sent PNGs; retain before/after artifacts outside Git.
- [x] Add regressions for full website diagnostics retained as disclosures, no diagnostic coverage table in morning SVGs, compact dated/time-zoned news footer, adjacent market limitations in both locales, and absent optional metadata.
- [x] Implement morning presentation with existing disclosures/notes; preserve source identities, timestamps, evidence bindings and full website details.
- [x] Tighten panel spacing modestly and balance complete panels within unchanged 8000px/2MB/32-page constraints. Test long documents, row fragments, content order and source preservation.
- [x] Run Node regressions, Astro checks, production build and browser regressions; render and inspect actual frozen morning/evening plus genuinely long fixtures.
- [ ] Review, commit, push and merge through required checks. Record immutable source, PR, validation and artifacts; do not claim production renderer activation without separate deployment evidence.

## Validation and review

2026-12-08: full Node suite342passed (serial run avoids shared Astro prerender cache races); browser80passed; Astro check168files/zero diagnostics; actual frozen-input build passed. Real morning zh2452→1963px/en2517→1985px; real evening zh7901+421→7972px single/en7985+421→4233+4142px; 69-panel long fixture balances three7350px pages. Fonts and content retained; limits unchanged. Full website coverage/time disclosures opened and captured with browser. Independent review resolved timezone-offset conversion and independent BTC spot missing-table coverage; no remaining blockers.

Retained actual input/render/validation evidence lives in the owner data task `quant/quant-intel-pages/tasks/reader-image-layout-20261208`, outside Git. Production adoption is recorded there separately and does not imply changes to scheduling or historical deliveries.
