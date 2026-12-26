# 依赖安全复核

[English](dependency-security.md)

运行 `node tools/dependency-audit.mts /tmp/npm-audit.json` 可复现 CI 的 npm 检查。脚本执行完整的 `npm audit --json` 并保存原始响应。未经复核的告警、网络错误、无效 JSON 或退出状态不一致都会阻止发布。

## picomatch 历史复核

[GitHub 上的 picomatch 公告](https://github.com/advisories/GHSA-fc5q-39xc-vjpf) 已于 2026 年 11 月 18 日撤回。当天复核的范围包括 4.0.7 及更早版本。当时 npm 列出的 14 项告警包含同一公告沿依赖链产生的影响。受审构建使用仓库配置中的匹配规则，把报告文件作为数据读取。线上站点提供静态 HTML。

截至 2026 年 12 月 26 日，锁文件已与 `config/security-applicability.json` 中的记录不同。本次构建无法沿用旧例外。本地 npm 审计未发现告警。以后复查时，结果取决于当时的锁文件和公告库。

## 检查规则

只有公告链接、包名、版本范围和严重程度完全相符，检查器才会考虑例外。每条传递依赖链都必须只指向该公告。混合来源、无法解析的引用和循环引用都会阻止发布。检查器比对锁文件与复核范围的 SHA-256 摘要，不会自行改写记录。

复核范围包括 `src/`、`scripts/`、`tools/`、`.github/`、`config/`、存在时的 `public/`，以及 `scopeDigest` 列出的根目录构建、依赖和运行配置。检查器排除复核记录本身及 Python 和 Astro 生成的缓存。遇到符号链接或特殊文件时，检查失败。文档和 `artifacts/` 下的报告数据不在复核范围内。

受审文件变化后，原例外失效。审计没有告警时，仅复核范围变化不会导致失败。只有实际采用匹配的例外，检查器才会根据 2026 年 11 月 25 日的维护期限提示逾期。不要为通过检查而改写摘要。先检查上游补丁，重新核实整个范围和 glob 规则来源，再记录新决定。审计须覆盖全部依赖类别。

## CI 与告警

`Dependency security review` 每天运行，也可以手动触发。工作流执行 npm 审计和严格的 Python 审计，保存证据，并更新 `[public-site-alert:security-review:main]` 对应的 Issue。存在阻塞告警、复核逾期、证据缺失或无效时，Issue 保持打开。完整复核通过且没有逾期项后，工作流才会关闭它。这个工作流不发布报告。

Chromium 缓存按 Playwright 精确版本、操作系统和架构区分。命中缓存后仍执行安装步骤，核实浏览器可用并安装系统依赖。步骤限时八分钟，安装命令限时七分钟。源码构建和实际内容产物都要通过浏览器检查。
