# Report presentation checks

[简体中文](report-validation.zh-CN.md)

Every `npm run build` first runs `npm run verify:reports`. A failed check stops the website build before publication. The shared GitHub Actions build saves `report-validation.json` in the artifact for its profile:

- `report-validation-source-false`: source build.
- `report-validation-content-false`: opt-in production content build (implemented, not activated).
- `report-validation-content-true-<omit>`: synthetic content checks, where `<omit>` is `none`, `weekly`, `us` or `asia`. The `none` case covers all families; the others exercise admitted absence.

The formal build alone receives its receipt path; independent unit and browser checks create their own receipts. A missing optional family is tested through its empty state, while present-but-empty weekly indexes remain invalid. An all-absent snapshot still fails the unchanged quality gate with `no_reports`. See the [handoff](daily-generation-options.md#publication-records) for ledger names, actual run attempts and archival compatibility.

The checker reads the admitted public snapshot and renders evening reports, US reports and weekly recaps in English and Chinese. It checks ranking counts against admitted source tables, numeric formatting in image rows, dates, placeholder-only financing panels, locale fact parity, whole-image budgets and section-image coverage. Section images must also pass when a whole image fits.

These checks cover presentation of admitted inputs. They do not approve research, establish point-in-time availability or establish source completeness. A partial source table is compared with its actual row count. Asia reports that exceed one image are automatically split into ordered pages without dropping visible panels or rows. Section downloads use the same pagination. Each page stays within 8,000 pixels high and 2 MB of SVG; exports reject PNG files over 10 MB. At most 32 pages are admitted. A single row or chart that cannot fit safely blocks the build with the report and panel identity.

## Run locally

```bash
npm run verify:reports -- --snapshot /path/to/frozen/public --receipt /path/outside/inputs/receipt.json
```

Receipts are created once and must stay outside the input directory. Inputs must be a frozen tree of regular files without symbolic links. The checker compares hashes before and after validation. This detects observed changes; callers must prevent concurrent writers. It does not provide a filesystem lock.

## Validate an owner candidate

Pass `--candidate /path/to/candidate.json` together with the snapshot options. The manifest must be canonical JSON on one line, with exactly these fields. Use the actual revisions and SHA-256 of the owner-produced Markdown.

```json
{"schema_version":"market_intel.asia_report_candidate.v1","report_id":"2026-10-30-evening","markdown_path":"report.md","markdown_sha256":"<64 lowercase hexadecimal characters>","producer_revision":"<40 lowercase hexadecimal characters>","consumer_revision":"<40 lowercase hexadecimal characters>"}
```

The Markdown must use the owner's dated public wrapper. The candidate replaces the matching report only for this validation process. It is never copied into the public snapshot. Revision fields are caller declarations recorded in the receipt, not attestations. The receipt also records the running validator revision and entrypoint hash. Keep the source checkout clean when collecting release evidence.

The preflight receipt records every complete image page with its index, page count, height, SVG byte count and SHA-256. A failed complete export blocks publication even if section images render. The Asia home and report routes expose one download per page; page 1 keeps the historical button/container IDs. Buttons and containers bind `data-report-date`, `data-report-content-hash`, `data-report-page-index` (1-based) and `data-report-page-count`. Multi-page PNG filenames include `page-N-of-M`. Publication delivery must download and validate all pages before its due time.
