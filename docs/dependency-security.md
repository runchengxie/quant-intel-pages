# Dependency security review

[简体中文](dependency-security.zh-CN.md)

Run `node tools/dependency-audit.mts /tmp/npm-audit.json` for the same npm check as CI. The command runs the full `npm audit --json` and saves the original response. An unreviewed finding, a network error, invalid JSON or an inconsistent exit status blocks publication.

## Historical picomatch review

The [GitHub advisory for picomatch](https://github.com/advisories/GHSA-fc5q-39xc-vjpf) was withdrawn on November 18, 2026. The original review that day covered versions through 4.0.7. The 14 npm findings included downstream effects of one advisory. The reviewed build used repository-controlled patterns and treated report files as data. The deployed site serves static HTML.

As of December 26, 2026, the lockfile differs from the one recorded in `config/security-applicability.json`. The old review cannot authorize an exception for this build. The local audit found no advisories in the current npm dependency graph. Future results depend on the lockfile and the advisory database.

## What the checker enforces

An exception requires the exact advisory URL, package, range and severity. Every transitive finding must trace exclusively to that advisory. Mixed chains, unresolved references and cycles block publication. The checker compares the SHA-256 hashes of the lockfile and the reviewed scope. It never rewrites them.

The scope covers `src/`, `scripts/`, `tools/`, `.github/`, `config/`, `public/` when present and the root build, dependency and runtime files listed in `scopeDigest`. The binding itself and generated Python and Astro caches are excluded. Links and special files fail the check. Documentation and report data under `artifacts/` are outside this scope.

A changed file invalidates the corresponding exception. A changed scope alone does not fail a clean audit. The November 25, 2026 maintenance deadline only produces an overdue warning when the checker actually accepts a matching finding. Do not change the hashes to clear a failure. Check upstream patches first. Reassess the full scope, including the source of glob patterns, before recording any new decision. Keep all dependency classes in the audit.

## CI and alerts

The daily `Dependency security review` workflow also supports manual dispatch. It runs npm and strict Python audits, retains the evidence and reconciles the `[public-site-alert:security-review:main]` issue. Blocking findings, overdue reviews and missing or invalid evidence keep the issue open. A complete current review closes it. The workflow does not publish reports.

Chromium caches use the exact Playwright version, operating system and architecture. Installation still runs after cache hits to verify availability and install system dependencies. The step allows eight minutes and the install command allows seven. Browser checks remain required for the source build and the exact content output.
