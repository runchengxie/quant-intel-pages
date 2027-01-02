# Reports and publication checks · Implementation history

Compare planned report coverage with the later checks for build identity and recovery.

These are historical proposals. Task marks record the plan at the time. Check the current code and test results before relying on a step. Each filename links to the original revision.

<details>
<summary>2026-10-24 · Editorial reports</summary>

[2026-10-24-editorial-reports.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-10-24-editorial-reports.md)

# Editorial reports implementation plan

> **For agentic workers:** Use parallel focused tasks for the independent U.S./Asia components; root integrates and verifies, with final independent review.

**Goal:** Ship the approved editorial design as responsive native reading for all three report families.
**Architecture:** Shared editorial tokens/layout; native daily components consume existing validated summaries and sanitized report text. Existing SVG export remains in a collapsed image view.
**Tech Stack:** Astro, TypeScript, CSS, existing report parsers/validators and Playwright.
**Spec:** docs/superpowers/specs/2026-10-24-editorial-reports-design.md

## Constraints and review focus

No report/public-data mutations or image identity changes; no sending/schedule changes.
English-default and explicit Chinese routes, all dated/history links remain stable.
No-JS reading, storage-denied themes, mobile native width, partial/missing data,
independent market dates, provisional scoring, translation fallback, full evidence,
and existing PNG downloads must remain correct. Preserve image-renderer assertions
while adapting visibility tests to the explicitly expanded export view.

### Task 1: Native U.S. report

Files: components/UsNativeReport.astro, lib/us-native-report.ts, lib/us-native-locale.ts,
new meaningful unit tests. Interface: summary: MarketDailySummary; locale:'en'|'zh'.
- ☑ Test admitted data selection, unpaired/missing returns, units/dates, safe sources,
  no invented claims; watch fail, implement, pass.
- ☑ Render all admitted summary facts/claims, not only visual-study excerpt.

### Task 2: Native Asia report

Files: components/AsiaNativeReport.astro, lib/asia-native-report.ts,
lib/asia-native-locale.ts and meaningful unit tests.
Interface: report:{id,date,kind,...}; markdown:string; locale:'en'|'zh'.
- ☑ Test holiday/open-market distinction, missing values, table/score preservation,
  sanitization and translations; watch fail, implement, pass.
- ☑ Native complete report plus honest numeric previews; no source-image dependency.

### Task 3: Shared layout and integration

Root owns styles/report-editorial.css, existing home/daily detail/weekly routes,
weekly styles/locale, documentation and browser tests. Shared component classes:
report-native, report-stats/report-metric, report-section, report-layout/report-aside,
native-return, native-table-wrap, report-caption/report-caveat, native-chart.
- ☑ Add failing browser coverage for native daily text/no whole SVG dependency,
  bounded phone figures, shared theme tokens, no-JS and explicit image export.
- ☑ Wire both home locales, Asia dated and U.S. history. Native view first, old
  image view collapsed; preserve export IDs/download attributes and exact SVGs.
- ☑ Apply editorial type/grid/tokens to weekly/About/header; reduce first-screen
  administrative chrome without hiding material caveats or source records.
- ☑ Full local gates sequentially where Astro cache is shared; real provider
  snapshot build and 390/768/1280 screenshots in both locales/themes.
- ☐ Independent review, corrections, normal commit/push/PR/checks/merge/deploy.
- ☐ Verify public routes, native width, no-JS, dates/hashes and PNG outputs; save
  evidence under project data and clean only this task branch/worktree.

Validation (2026-10-24): baseline208; final218 Node tests passed; Python34 passed
with85.38% branch coverage; Playwright53 passed. Astro106 files without
diagnostics; lint/type/unused-code, dependency and structure audits passed. Actual
provider export/build passed; real-report visual review24 combinations covered
en/zh, light/dark,390/1280 widths without overflow or script errors. Independent
review found no blockers. Stable Deploy image extractor returned byte-identical
SVGs and matching source identities for both report families before/after the
presentation change. See task evidence for provider release/renderer hashes.

</details>

<details>
<summary>2026-10-24 · Report content parity plan</summary>

[2026-10-24-report-content-parity.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-10-24-report-content-parity.md)

# Report content parity plan

**Goal:** Content/chart parity with image baseline, deduplication and shared editorial web/export presentation.
**Spec:** docs/superpowers/specs/2026-10-24-report-content-parity-design.md
**Architecture:** Source-derived typed ReportDocument panels; shared native panel component, SVG renderer and theme. US and Asia adapters are independent; root owns common infrastructure/integration. Installed delivery contracts audited read-only before publication.

- ☐ Define shared types/theme/geometry with meaningful tests; write regression cases that expose duplicate US rows and missing Asia panels.
- ☐ US adapter: same paired value/change tables as image, full reviewed prose/evidence, one visible row per security. New native view consumes same document as SVG.
- ☐ Asia adapter: all image modules, validation and fallback preservation; default native chart panels, original in details. Match lower-chart exact-date/value/unit dedup rules.
- ☐ Shared native rendering, SVG export and canonical typography/colors; integrate latest/history/dated routes and enforce source identity.
- ☐ Audit weekly/image publication immutability and sender idempotency; implement compatible shared styled image route without replacing existing published assets or resending.
- ☐ Verify image-versus-web section/row/chart parity, incomplete inputs, noJS, mobile, both locales/themes, source precision and full repository gates.
- ☐ Independent review, normal task PR/checks/merge/deployment, live validation and task-only cleanup; evidence retained outside repository.

</details>

<details>
<summary>2026-10-24 · Native bilingual weekly report</summary>

[2026-10-24-weekly-native.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-10-24-weekly-native.md)

# Native bilingual weekly report

User approved moving the PNG-led weekly report to responsive Astro HTML/CSS and
SVG, keeping Feishu image-only and preserving the same public data/source identity.

Design: display localized summary cards, four server-rendered SVG trend panels
(12-week value return, wealth index, relative size strength, crowding), and native
localized report text. Static plots are readable without JavaScript and use HTML
labels/ticks that remain legible on small screens. Retain the lazy interactive
charts as progressive disclosure, source tables and original Chinese report in
folded sections. PNG remains an explicit download only and is not eagerly loaded.

English is deterministic translation of the producer's fixed report phrases,
preserving every number, date, sample scope and limitation. Unknown paragraphs
must be flagged and remain available in original text; never invent an inference.
All UI/translation copy belongs in locale catalogs. No changes to publication
contracts, research calculations, message destinations or delivery receipts.

- ☑ Add presentation translation and numeric-preservation/fallback tests.
- ☑ Add bounded SVG plot geometry and zero/flat/single-point/date tests.
- ☑ Refactor WeeklyPage into mobile single-column and desktop grid, preserve
  report hash/date, exact PNG download URL/filename and language/date navigation.
- ☑ Test no eager PNG request, no-JS SVG/text, both languages at 390/768/1280,
  working lazy charts and exact image download. Inspect screenshots.
- ☐ Complete repository gates and independent review, normal PR/checks/merge.
- ☐ Verify live pages and data/image identity; retain existing send receipts.
  Clean only this task branch/worktree and record validation under project data.

Ownership: translator agent owns new weekly-report-text/translation catalog and
its unit tests. View agent owns WeeklyPage.astro, weekly-native.css and new browser
tests. Root owns WeeklyTrend.astro, weekly-trend.ts/tests, weekly-locale catalog,
Git operations, final integration/gates, publication and cleanup. No shared file
writes without coordinating. Existing browser weekly expectations may be updated
by root after the view agent adds the new native tests.

Interfaces: weeklyReportPresentation(markdown, locale) -> {markdown, untranslated:string[]}.
WeeklyTrend Props: title, rows (date + numeric fields), fields ({key,label,color}[]),
locale ('en'|'zh'), unit (localized unit text), includeZero? and domain?:[number,number].
The SVG component receives already admitted public rows; it only computes geometry.
Root extends weeklyLabels with native report/summary state labels for the view.

Validation (2026-10-24): Node 207 tests, Python 34 tests (85.38% coverage),
Playwright 34 tests, Astro 88 files without diagnostics, actual provider export/build,
linters, dependency audits and structure audit passed. Independent review found no
blocking issues. Publication and live verification follow via the normal PR workflow.

</details>

<details>
<summary>2026-10-30 · Report delivery checks</summary>

[2026-10-30-report-delivery-checks.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-10-30-report-delivery-checks.md)

# Report delivery checks

The user approved the previously described improvements to publication checks, section images, timestamp transport and legacy isolation. This plan covers the Pages-owned publication check. The other changes have separate task branches and owners.

The checker reads a frozen, already admitted public snapshot through Pages readers. It compares English and Chinese structured facts, checks admitted ranking counts, observation dates and placeholder handling, and renders the same images used by readers. A whole-image budget failure is allowed only when the actual section exporter succeeds. Other render failures block publication. The result describes presentation checks and input hashes; research approval remains with the research owner.

- Add failing tests for dropped rankings, future observations, missing image values and locale fact drift.
- Implement focused report checks and a read-only CLI. Candidate Markdown inputs require a caller-supplied SHA-256 and a matching dated report identity.
- Reuse the section exporter once its owner PR is merged. Keep current whole-image limits and explicit degraded export mode.
- Run the checker in the existing build before output replacement. Retain the previous site when validation fails. Record a machine-readable receipt as a CI artifact.
- Validate actual installed owner output with its public wrapper, the complete retained public window and both languages. Keep all generated outputs outside the repository.
- Complete scoped tests, full relevant checks and independent review. Merge provider changes before consumers, verify the prospective combined tree and keep production release pins explicit.

</details>

<details>
<summary>2026-11-07 · Pages Build Identity</summary>

[2026-11-07-build-identity.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-11-07-build-identity.md)

# Pages Build Identity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans task by task. This record describes the approved isolated development scope; it does not authorize deployment.

**Goal:** Bind formal build artifacts to observed source, generator, inputs and quality evidence.

**Architecture:** External identity plus independent upload verifier; frozen original inputs and exported snapshot are distinct from final output. Preserve both receipts in the existing ledger.

**Tech Stack:** Python standard library/pytest, existing Node/Astro and Actions.

**Spec:** [Completed website build identity](../specs/2026-11-07-build-identity.md).

## Global constraints

Use `market_intel_pages.build_identity.v1`; reference existing `market_intel.report_quality.v1`. Keep receipts private and outside website output. Require clean source and immutable installed VCS exporter for formal mode; ordinary builder callers remain compatible. No production, hooks, credentials or historical identity rewriting.

## Review focus

Input additions/removals during render; identity finalization/rollback failure; symlink and overlapping paths; launcher provenance differing from installed metadata; stale quality or browser-fixture evidence used for formal output.

### Task 1: Identity checks and verifier

Files: `scripts/build_identity.py`, `tests/test_build_identity.py`.

- ☑ Write failing tests for safe hashing, quality snapshot matching, installed exporter provenance and independent output verification.
- ☑ Implement `FileRecord`, `IdentityOptions`, `hash_tree`, `validate_quality`, `exporter_provenance`, `verify_identity` and verification CLI.
- ☑ Require immutable VCS metadata and verify launcher against installed distribution RECORD; avoid exporting credential-bearing URLs.
- ☑ Run targeted tests, Ruff/type checks; commit.

### Task 2: Frozen input and recoverable promotion

Files: `scripts/build_site.py`, `tests/test_build_site.py`, `tests/test_build_identity_integration.py`.

- ☑ Watch formal identity, mutation, stale evidence and finalization failure tests fail.
- ☑ Add optional `IdentityOptions` and four required-together CLI options, freeze original public inputs and overrides, preserve separate exported snapshot/rendered tree.
- ☑ Recheck original/snapshot/source evidence, stage external identity and exclusively publish it after output promotion; restore previous output or retain recovery material on rollback failure.
- ☑ Run builder and full Python tests; commit.

### Task 3: Workflow upload gate and ledger

Files: `.github/workflows/public-site.yml`, `tests/test_build_identity_workflow.py`.

- ☑ Execute a failing workflow-gate behavior test before adding the gate.
- ☑ Retain locked exporter dependencies and reinstall only the project from the immutable pinned VCS commit for observed provenance.
- ☑ Generate identity with run/attempt task ID, verify before uploads, preserve both receipts in existing ledger without exposing them publicly.
- ☑ Execute workflow shell gate against matching/corrupt output and verify existing ledger hashing compatibility; commit.

### Task 4: Documentation and whole-branch checks

Files: `docs/daily-generation-options.md`, matching Chinese document, this plan and its spec.

- ☑ Document local opt-in, actual provenance and build-vs-publication distinction, ledger retention and historical unknowns.
- ☑ Run all checks required in AGENTS, including >=85% Python branch coverage, real pinned-exporter build and browser checks with isolated output/port.
- ☑ Record exact source/producer revisions and results; request fresh branch review. Address the three Important review findings in one regression-tested fix pass; repeat affected checks before handoff. No push/merge/deploy in the implementation handoff.

## Implementation rulings

Freeze original inputs before invoking exporter, rather than only freezing its output. Replace the old substring-based import prohibition with an AST import boundary check because schema names are legitimate strings. Test upload gate by running its shell commands rather than comparing workflow source text. Inspect installed launcher RECORD as well as immutable distribution commit: matching metadata alone would accept a replaced launcher. Preserve the existing ledger artifact suffix for consumer compatibility while recording true attempt in task identity.

Review fixes preserve validated snapshot bytes in final output and verify that relationship independently; reject summaries overrides within replaced output; execute the exporter with the same isolated interpreter as its provenance probe and verify owner package RECORD/import origins before and after building. The build remains an observed provenance record, not protection against hostile administrators, mutate-and-restore races or filesystem/power failure.

</details>

<details>
<summary>2026-11-09 · Report Content Publication</summary>

[2026-11-09-content-publication-implementation.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-11-09-content-publication-implementation.md)

# Report Content Publication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development, one fresh implementer and an independent spec/quality review per task. The owner explicitly requested implementation of the discussed flow. Preserve the established execution method and standing integration authorization; do not ask again for a generic method or approach choice.

**Goal:** Publish validated daily/weekly website content without periodic report commits, preserving independent owners, recoverable publication and existing URLs.
**Architecture:** Platform packages and validates public snapshots; Pages renders verified external inputs and provides one opt-in production workflow; Deploy coordinates complete snapshots, immutable assets, live verification and archives across all families.
**Tech Stack:** Existing Python 3.11–3.13 owner package, standard-library ZIP/hash codecs, Astro/TypeScript/Playwright, GitHub Release assets and Actions Pages deployment, existing Deploy CLIs/state/locks.
**Spec:** [English design](../specs/2026-11-09-content-publication-design.md) · [中文设计](../specs/2026-11-09-content-publication-design.zh-CN.md), reviewed for builder readiness at design commit 0362868. Owner implementation request precedes this execution record.

## Global Constraints

- Keep Astro and GitHub Pages.
- Code changes retain reviewed PRs and full source quality gates.
- Content changes retain owner validation, rendering, publication receipts, permanent private archives, and online date/hash verification.
- Platform owns generation, public projection, report contracts and the installed snapshot CLI.
- Pages owns Astro, its quality validator, static downloads and Pages workflows.
- Deploy calls installed pinned owner CLIs, never sibling Python sources.
- Merge Platform's provider first, Pages' consumer second, then Deploy's consumer.
- A package contains a canonical manifest and only the Platform-exported data/ and reports/ payload.
- It never contains source code, private raw inputs, credentials, build caches or executable workflow files.
- Legacy source-input builds retain their existing identity schema and behavior.
- Code source and report inputs must not be conflated.
- Do not put a bundle digest in legacy merge_sha or invent a commit.
- Content mode therefore has one explicit production workflow and one shared publication coordinator.
- In content mode, source PR/push workflows run full source checks and previews but do not independently deploy committed report inputs.
- Asia, U.S. and weekly publishers use one configured content state root and one cross-process repository-level lock in content mode.
- Existing report freshness monitoring remains Deploy-owned.
- No historical report/Git history/receipt is rewritten or deleted.
- Existing production files/timers/current links, repository mode variable and live publication require separate authorization under repository instructions.
- Development tests never send messages.

## Review Focus

1. A package can have correct hashes but contain private/unknown fields: public projection must precede upload and both consumers validate eligibility (Task 1).
2. A renderer update or interleaved family update can erase newer reports: only one production path, shared complete parent snapshot and source-only preservation (Tasks 3–5).
3. Deployment may succeed before a response or local admission is saved: reconcile actual asset/run/live identity, retain pending state and never bootstrap stale Git inputs (Tasks 4–6).
4. External input can invalidate a clean-source provenance receipt or overwrite prior output: isolate roots, preserve v1, bind v2 to actual input/producer/renderer bytes and rollback (Task 2).
5. A legacy pending run or rollback can overwrite new content: explicit mode preflight, drain checks, preserved old receipts and a verified recovery snapshot rather than stale inputs (Task 6).

## Execution and validation

P=quant-intel-platform; W=quant-intel-pages; D=quant-intel-deploy. Initial fetched clean bases: P357613b2efa30446ee05bc9acf47c981b6ddef4f; W8c584da7e463aabeab4d21eb0a7ffe19e7ceed93; De00e1bee3748e6111642806e2a8548526585ac58. Re-fetch at integration and validate the current combined result. Preserve production/other worktrees.

Each repository gets its own task branch/worktree under CODE_ROOT/.worktrees and its own outputs under DATA_ROOT/quant/<repo>/tasks/content-publication-20261109. Resolve roots from machine settings. Put environments, caches, builds, coverage, browser profiles, servers and receipts outside source and /tmp. No new shared latest pointers or production databases. CI Node tooling may need a task-local source-side node_modules under its existing contract; preserve only that normal ignored dependency directory and keep retained results external.

Controller owns remote writes and provider-first integration. Inspect push URL/account/outgoing commits; public noreply identity, no force/hooks bypass. Task reviews use recorded BASE..HEAD packages. Whole-branch review precedes each owner merge. No separate human PR review is required by standing authorization; enforced repository controls still apply.

P gates: locked sync, Ruff check/format, ty, full pytest/contract checks, CLI help regeneration check and project_tools/check_all.py --scope all; installed immutable-VCS CLI acceptance from an external working directory. W gates: all AGENTS Python lint/format/types/vulture/coverage>=85%, Node tests/checks, dependency audits, source and synthetic external-content builds, structure audit, complete existing browser suite and real isolated external-content browser checks, sequential builds. D gates: scripts/dev/check_local.sh and documented smoke coverage>=80%, Ruff/format/ty/maintainability/boundary/shellcheck/audit; no private Actions merely to obtain a green status. Follow actual per-repository locked versions and hooks.

Every task has meaningful RED/GREEN, paired EN/ZH reader docs and current capability limits. No full passed-suite repetitions without source changes or concrete unanswered doubts. A skip is not successful installed/browser acceptance. Source merge and legacy automatic site deployment are separate from activating the new production mode.

## Task 1: Platform public content package and installed CLI provider

**Files:** Create P/src/market_intel_publication/site_content_{contract,codec,validation,cli}.py, P/schemas/public/site_content_bundle.v1.schema.json, P/tests/test_site_content_bundle.py and P/docs/publication/site-content-bundles{,.zh-CN}.md. Modify P/pyproject.toml CLI entries, CLI help inventory and relevant existing public projection helpers/export_site_snapshot.py only when required to reuse a real eligibility boundary; update README/doc navigation. Preserve current numerical dependencies/package namespace; identify actual source by immutable revision/hash rather than version alone.

**Interfaces:** Frozen ContentBundleReceipt with schema_version=market_intel.site_content_receipt.v1, bundle_id, archive_sha256, producer_revision, created_at_utc and ordered file records. Each file record has path, sha256 and bytes. pack_site_content(root: Path, output: Path, *, created_at_utc: str, producer_revision: str) -> ContentBundleReceipt. verify_site_content(bundle: Path, expected_sha256: str, output: Path, *, expected_producer_revision: str) -> ContentBundleReceipt. CLI market-pack-site-content --root DIR --output ZIP --created-at UTC --producer-revision SHA --receipt JSON; market-verify-site-content --bundle ZIP --sha256 SHA --output DIR --expected-producer-revision SHA --receipt JSON. JSON receipts are external and do not grant publication by themselves.

Manifest exact fields: schema_version=market_intel.site_content_bundle.v1, publication=public, bundle_id, created_at_utc, producer and files. Producer has owner=quant-intel-platform, distribution=market-intel, source_revision and source_sha256 measured from the installed producer closure. Files sorted by path; logical bundle_id is SHA256 of canonical UTF-8 sorted compact JSON manifest excluding bundle_id. ZIP manifest.json plus payload/<path>; fixed entry timestamps/modes and stable compression settings. Actual archive digest is independent. Creation time is supplied once and reused, not regenerated during retries.

Limit archive64MiB, expanded256MiB, single file16MiB, file count4096, manifest2MiB. New output only or atomic replacement of an explicitly owned prior output with rollback; never overwrite input/archive/receipt. Materialized output contains artifacts/public/data and reports for the existing exporter. Only fixed exported public file families are permitted. Unknown producer provenance fails formal packaging; do not fabricate a Git SHA from caller input or editable metadata.

- ☐ Add test_deterministic_bundle_roundtrip_all_families: identical inputs/time/producer yield identical archive bytes; output files match bytes; all supported Asia/U.S./weekly content and five-date windows survive re-export.
- ☐ Add tests rejecting private/unknown public fields, unindexed extra files, missing public markers, changed source/digest/size, duplicate JSON/ZIP names, traversal/backslash/drive/link/device members, unknown keys, limit overflows and input/output overlap. Assert no partial output/receipt promotion.
- ☐ Run focused tests RED for missing owner codec, not a missing test dependency.
- ☐ Implement using existing export/projection/contract functions. Where existing snapshot copying does not enforce eligibility, add a reusable owner-side public-snapshot validator. Do not copy projection logic into consumers or silently strip private fields after upload. Retain all historical legacy allowlists and source-hash meanings.
- ☐ Validate installed committed-VCS CLI outside repositories, full P gates, paired docs and synthetic examples. Record actual source and archive/receipt hashes.
- ☐ Commit, independent task/whole-P review, merge provider and verify merged installed CLI. Record merged SHA as P_CONTENT_REV before Task 2 or D source changes.

## Task 2: Pages external inputs and additive build identity

**Files:** Modify W/scripts/build_site.py, build_identity.py and existing split identity helpers/tests; add W/tests/test_external_content_build.py, W/docs/content-publication{,.zh-CN}.md; update W/docs/daily-generation-options{,.zh-CN}.md and relevant navigation. Pin the installed Platform exporter/provider to actual merged P_CONTENT_REV in build workflows before using the new CLI.

**Interfaces:** Extend build_site(root,output,summaries_path=None,*,identity_options=None,public_inputs:Path|None=None,content_receipt:Path|None=None). Add --public-inputs DIR --content-receipt JSON CLI options. External mode requires formal identity and the matching verified receipt; reject summaries override in external mode. Old calls remain unchanged. Input directory is a new external staging root containing artifacts/public. New external builds use market_intel_pages.build_identity.v2; v1 remains strict and readable. v2 adds content fields bundle_id/archive_sha256/producer_revision and records source root, original public inputs and normalized exported snapshot separately. Do not relabel a content digest as source revision.

- ☐ Add tests proving external input selection, no fallback to stale repo data, source cleanliness and observed command/provenance, paired input/receipt requirement, wrong producer/hash rejection, input mutation detection, root/symlink/receipt/output overlap rejection and failed promotion preserving old output.
- ☐ Add v1 unchanged/golden verification and v2 strict field/hash checks; preserve isolated installed exporter and exact served-download checks. RED then minimum implementation.
- ☐ Build a real synthetic all-family bundle with the merged installed CLI and use it for a formal external render. Execute EN/ZH/date/download checks and record code/producer/input/output/quality identities.
- ☐ Run affected/full W checks; commit and independent task review before Task 3.

## Task 3: One opt-in workflow, shared build machinery and browser acceptance

**Files:** Refactor W/.github/workflows/public-site.yml to shared .github/workflows/site-build.yml using workflow_call; add .github/workflows/publish-content.yml; update public-site-monitor.yml, W/scripts/content_asset.py, W/scripts/content_publication_marker.py, corresponding Python/workflow tests, W/tests/browser/content-publication.spec.ts and browser server configuration as needed. Update EN/ZH setup/publication docs and README.

**Interfaces:** Repository variable CONTENT_PUBLICATION_MODE is unset/legacy by default; artifact-v1 opts in. Unknown nonempty values fail validation. In artifact-v1, public-site source PR/push builds/checks previews but has no production deployment. publish-content workflow_dispatch requires candidate_id, content_asset_id, content_sha256, producer_revision, renderer_revision and expected_parent_publication_id. Fixed owner/repository API, bounded asset download, no arbitrary URL/commands. renderer_revision must equal the actual main head selected for this workflow_dispatch run (github.sha) and be a reviewed green merged revision; reject mismatches before executing owner code. A main advance before dispatch is reconciled into a new renderer candidate, not an arbitrary checkout. Standard deployment keeps protected github-pages environment.

Shared build workflow has source/full and content profiles. Source profile keeps complete existing checks; content profile validates the bundle with the pinned installed provider, builds external inputs and runs quality/page smoke checks. Source CI also exercises the synthetic content profile without deploying. No verbatim duplicate pipeline or disabled required source gate. Production workflows share quant-intel-pages-production concurrency, cancel-in-progress=false. Pending replacement is recoverable by D; do not assume FIFO.

Publication marker schema market_intel_pages.site_publication.v1 at data/site-publication.json has publication_id=candidate_id, bundle_id, archive_sha256, producer_revision, renderer_revision, workflow_run_id and workflow_run_attempt. Trusted workflow context supplies run fields. Add the marker to staging after report quality checks and before final output hashing/identity promotion; bundle inputs cannot supply or replace this Pages-owned marker. Extend build_site with an optional trusted --publication-context JSON file in this task, preserving Task 2 calls. Persist original content plus marker/output hashes in the existing publication ledger family; no private details/public identity JSON. The workflow checks expected parent, with explicit bootstrap sentinel only for a validated first deployment, and treats an already matching candidate idempotently.

- ☐ RED tests for legacy defaults, invalid mode, artifact source-push no deploy, merged-ref restriction, fixed asset repository, exact byte/hash/size checks, wrong parent, marker/run mismatch and ledger preservation.
- ☐ Download only the fixed public repository asset. Check API asset identity/size and stream with a cap; release redirects may use the explicitly allowed GitHub asset hosts. Do not forward Authorization or other secrets across redirects and never log signed URLs.
- ☐ Implement shared build/deploy wiring without report commits. Source-only changes become D coordinator requests, not a second production writer. Update monitor for the new workflow's website-build failures while leaving freshness in Deploy.
- ☐ Real isolated browser acceptance on the built synthetic external-content site: EN/ZH switch, latest and dated Asia/U.S./weekly views, actual downloads matching receipt bytes, no-JS content and marker identity. Browser profiles/ports/results task-owned. Existing browser suite also passes.
- ☐ Run complete W gates and combined provider acceptance. Commit, independent task and whole-W review, merge and verify main/legacy deployment. Record W_CONTENT_REV. New mode remains off; do not dispatch production merely to test it.

## Task 4: Deploy durable shared coordinator and remote transport

**Files:** Create D/scripts/site_content/{__init__,config,state,transport,coordinator,verification}.py and D/tests/smoke/test_site_content_{state,transport,recovery}.py. Add only required public installed CLI pins to existing owner dependency configuration after provider merges. Keep secrets out of source and tests.

**Interfaces:** SiteContentConfig holds fixed repository/pages_url, shared state_root/archive_root, trusted installed owner Python/CLI, renderer revision selection and explicit legacy_state_roots for read-only preflight. Environment CONTENT_PUBLICATION_MODE uses the same unset/legacy/artifact-v1 values as the repository variable; SITE_CONTENT_STATE_ROOT, SITE_CONTENT_ARCHIVE_ROOT and SITE_CONTENT_OWNER_PYTHON are trusted private configuration. load_mode returns legacy or artifact-v1 and rejects other values. Frozen ContentRequest has family (asia/us/weekly/renderer), report_id, input_sha256, renderer_revision and created_at_utc. PreparedReport has family, report_id, content_hash and expected_files mapping relative paths to exact SHA256. prepare_inputs(root:Path)->PreparedReport is a trusted family callback, never a manifest command. ContentPublisher.prepare(request,prepare_inputs), advance()->PublicationResult and publish_renderer_update()->PublicationResult share one repository lock. PublicationResult has status (pending/verified/archived/admitted/failed/busy), publication_id, receipt_path and original error; no fake merge_sha. Renderer requests use the admitted bundle identity as input identity and preserve all report bytes.

Durable records schema site-content-publication.v1, active.json plus candidate-specific immutable inputs/package/receipts. Candidate identity hashes bundle identity, renderer revision and expected parent publication id. Phases prepared→asset_uploaded→dispatched→deployed→verified→archived→admitted; archive before success/pointer promotion. Admission CASes expected parent and is idempotent only for identical candidate. All state writes follow existing private-file/symlink and atomic fsync/rename discipline.

Release tag site-content-<bundle_id>, prerelease=true, make_latest=false. Never clobber an asset. Download/hash existing same-tag assets before accepting them after uncertain writes. Dispatch fixed publish-content.yml on main with exact fields; correlate run title/candidate, actual renderer and returned ledger. Query after response loss before retry. No production API write in tests.

- ☐ RED fault injection after each remote/durable boundary, ambiguous existing release/run, mismatched bytes, canceled/pending runs, stale CAS, lock contention, missing archive and crash after deployment before admission.
- ☐ Implement fake peer/local HTTP or command-protocol tests with retained actual byte receipts, not only method-call assertions. Live verification reads fixed HTTPS site marker and selected report/download bytes with limits and host checks.
- ☐ Prove retries reuse archive bytes, no duplicate accepted publication, no success on wrong live data, and original errors/pending/recovery material survive. Preserve every legacy state file/golden receipt.
- ☐ Run focused D gates, commit and independent task review before family integration.

## Task 5: Integrate all family publishers and renderer-only updates

**Files:** Modify D/scripts/publish_market_pages.py, publish_us_daily_pages.py, publish_weekly_pages.py and their source/config modules only as needed; add D/scripts/site_content/sources/{__init__,asia,us,weekly}.py and D/tests/smoke/test_site_content_{families,renderer,compatibility}.py. Extract reusable report preparation from legacy phases rather than copying entire state machines or faking Git commands. Update paired owner/publication docs.

**Interfaces:** Each family adapter validates/captures its original input and calls the existing installed public importer into a supplied external staging root. Existing legacy default paths/methods remain compatible. Artifact mode uses separate family input settings plus SiteContentConfig; it must not require a bot Git branch or mutate source. All families use the same full active snapshot and parent; renderer-only requests reuse identical admitted report bytes and select the latest approved green merged W renderer. Every publisher poll can advance an existing shared candidate or notice a renderer update even if its own family has no new report.

- ☐ RED tests for U.S.→Asia→weekly and alternate interleavings, concurrent starts, same-date revisions/news-parent validation, five-date windows, source update with no new report, wrong renderer CI identity and all legacy constructor/receipt behavior.
- ☐ Implement artifact-mode entry routing before legacy bot-clone requirements. Keep original public markers/hash/date constraints, chart review, report generation ownership and no-model-call publication boundary.
- ☐ Use publication_id/renderer_revision in new verification and delivery adapters. Weekly delivery still requires a matching verified weekly receipt and existing per-target policy; no tests send. Do not force old archive/monitor consumers to reinterpret merge_sha.
- ☐ Run full affected old/new family suites, synthetic installed-provider/coordinator→workflow-shaped input→real local build/browser→receipt/archive acceptance, and D local gates. Commit and independent task review.

## Task 6: Preflight, cutover/rollback documentation and owner integration

**Files:** Add D/scripts/site_content/preflight.py, D/scripts/publish_site_content.py, matching smoke tests and configuration examples; update D/docs/{content-publication,production-migration,boundary-contract} and existing family runbooks with EN/ZH reader counterparts, W docs and P consumer examples if final interface corrections require them. Do not edit real configuration or units.

**Interfaces:** python -m scripts.publish_site_content preflight|bootstrap|advance|reconcile has explicit trusted paths/config and --dry-run. bootstrap requires empty new state plus reviewed renderer/snapshot identity. preflight checks consistent mode/shared root across families, legacy pending and in-flight deployment drain, installed provider/renderer versions, archives, live marker and rollback readiness without remote writes. It returns structured readiness/error evidence, never deletes pending/production files.

- ☐ RED tests for inconsistent modes/roots, old pending, legacy in-flight jobs, nonempty bootstrap, lost-local-state reconciliation, temporary task worktrees or mutable branch paths as production releases, missing rollback snapshot and uncertain active remote publication.
- ☐ Implement dry-run/preflight/reconciliation and prove code-only publication preserves current report identity. Document canceled Actions retry policy and bounded querying.
- ☐ Write concrete activation: reviewed provider and consumer stable releases, no-send checks, retain rollback state, stop old writers/drain, enable shared coordinator/mode atomically, verify first deployment and all families, resume. Actual activation remains a separate authorized operation.
- ☐ Write rollback preserving latest verified content: stop/drain, materialize validated archived public snapshot into a reviewed one-time legacy recovery PR if needed, validate/match it, restore legacy mode/release, publish/verify, resume. Do not simply serve stale Git inputs.
- ☐ Run complete D local gates and final three-owner installed/synthetic/browser combination. Independent task and whole-D review, merge provider-pinned code, verify clean main and preserve production untouched. No private Actions for an empty green status.
- ☐ Verify merged P/W/D revisions, actual existing Pages deployment and source/content availability distinction. Cleanup only confirmed merged task branches/worktrees without unique content; retain DATA receipts and historical archives. Present a concrete separately gated activation proposal with exact release revisions, rollback target and remaining live-only checks, quoting/linking the applicable repository production authorization rule if permission is still needed.

## Self-review receipt

Controller self-review additionally pinned all shared configuration/request/result field names, actual dispatch-head matching, token-free bounded public asset redirects, marker creation before final identity hashing, and rejection of temporary task worktrees while allowing recorded immutable production worktrees. These resolve interface/security/provenance ambiguities without expanding the requested product.


All spec sections map to Tasks1–6; the public eligibility/upload order, source-only deployment protection, cross-family snapshot lock, response-loss recovery, legacy identity compatibility and cutover/rollback failure classes have named owner tests. CLI/schema/marker/mode identifiers above are single definitions, not inferred names. Plan execution records actual merged revisions rather than placeholder source pins. Builder-settleable source extraction details stay within the named ownership boundaries.

</details>

<details>
<summary>2026-11-18 · Publication audit recovery</summary>

[2026-11-18-publication-audit-recovery.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-11-18-publication-audit-recovery.md)

# Publication audit recovery

Goal: restore the blocked US daily publication without suppressing unrelated audit failures.

- ☑ Add fail-closed audit policy tests for the sole unpatched, non-applicable advisory.
- ☑ Implement exact advisory review bound to the reviewed lockfile, expiring 2026-11-25 UTC; retain raw npm output.
- ☐ Run local quality gates and independently review the change; merge through required CI.
- ☐ Refresh the pending daily PR against the repaired main, verify deployment and live report hash.
- ☐ Resume authorized image delivery and verify both receipts without duplicate sends.

The exception is an applicability decision for trusted build-time glob patterns, not an upstream vulnerability fix. New advisories, dependency changes, expired review and registry errors must fail closed. No runtime or scheduler configuration changes are planned.

</details>
