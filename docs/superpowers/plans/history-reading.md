# Site layout and navigation · Implementation history

Follow the first pages through chart integration and changes to image placement.

These are historical proposals. Task marks record the plan at the time. Check the current code and test results before relying on a step. Each filename links to the original revision.

<details>
<summary>2026-09-15 · MiniMax 每日简评实施记录</summary>

[2026-09-15-quant-market-intel-minimax.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-09-15-quant-market-intel-minimax.md)

# MiniMax 每日简评实施记录

原计划日期：2026-09-15。状态核对：2026-09-19。

MiniMax 简评入口及 Pages 集成已随 PR #5 合并，合并提交为 `6dc8bb2`。本文保留这一路生成的设计和实施范围。当前默认的结构化市场解读使用 Gemini，两者分别维护简评与解读数据，配置见 [README](../../../README.md#模型生成)。

## 已实现的流程

1. 从报告索引中选出最新有效晨报，以及目标日期不晚于晨报、生成时间早于晨报的最近一份晚报。
2. 将配对报告和 `prompts/daily-commentary-v1.md` 交给 MiniMax 文本接口。
3. 校验生成文本，写入简评日期、来源 ID、生成时间、模型、提示词版本和源内容哈希。
4. 合并仓库与已发布网站的近期简评，保留当前公开窗口内有效的记录。
5. 模型未配置、材料不足或调用失败时保留已有记录，并继续发布报告。

对应代码为 `scripts/generate_daily_summary.py`，测试位于 `tests/test_generate_daily_summary.py`。生成内容单独写入构建产物，不要求把每次云端输出自动提交回仓库。

## 输入与输出约束

配对同时使用报告目标日期和原报告生成时间，支持跨周末与休市日选择晚报。发送给 MiniMax 的事实材料限于所选两份报告。

提示词要求生成一段自然、简短的中文，建议约 40 至 80 字。校验器去除 `<think>` 内容、归一化空白，拒绝空文本、标题、列表和超过 120 个字符的输出。

短简评校验主要约束输出格式及来源身份。逐条引用、数字检查和观察条件核验由后来新增的结构化解读入口负责，不能仅凭短简评通过校验就认定其全部判断有据可查。

## 配置与失败处理

API 入口为 `https://api.minimaxi.com/v1/chat/completions`。密钥通过 `MINIMAX_API_KEY` 提供，模型由 `MINIMAX_MODEL` 指定，默认值为 `MiniMax-M2.7`。请求中的密钥只放在认证头中。

同一来源和配置的简评可复用缓存，`--force` 用于重新生成。工作流的 `force_summary` 输入对应这一选项。调用失败时，已有简评保留其原始日期，未生成的新日期保持空状态。

本地入口示例：

```bash
python3 scripts/generate_daily_summary.py \
  --reports data/reports.json \
  --summaries data/daily_summaries.json \
  --output /tmp/quant-market-intel-daily-summaries.json
```

## 运行状态与验证范围

截至状态核对日，仓库的原有短简评是人工审核样例，模型标记为 `chatgpt-reviewed`。MiniMax 的实际在线效果仍需真实调用记录支持。

09-19 验证成功的是 `gemini-3.8-flash` 结构化解读，首条输出使用 09-14 材料并标为历史回放。这条运行记录不验证 MiniMax 短简评入口。

已有测试覆盖配对选择、缺少一侧材料、晚于晨报的晚报排除、HTTP 响应、格式检查、缓存、历史保留，以及无密钥或调用失败时继续发布。当前完整检查命令见 [README](../../../README.md#检查与维护)。

接口依据见 [MiniMax Chat Completions 文档](https://platform.minimax.cn/docs/api-reference/text-chat-openai)。模型可用性仍以所用账户的真实调用结果为准。

</details>

<details>
<summary>2026-09-15 · Quant Market Intel 网站实施记录</summary>

[2026-09-15-quant-market-intel-pages.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-09-15-quant-market-intel-pages.md)

# Quant Market Intel 网站实施记录

原计划日期：2026-09-15。状态核对：2026-09-19。

原计划中的网站功能已通过 PR #5、#6 合并。本文改为记录完成范围和保留的约束，具体命令见 [README](../../../README.md)。早期逐步测试指令和伪代码可从 Git 历史查阅。

## 完成范围

| 原任务 | 实施结果 | 主要文件 |
|---|---|---|
| 每日简评数据与审核样例 | 已建立数据契约，保存 09-14 人工审核样例及来源标识 | `data/daily_summaries.json` |
| 完整归档与公开窗口 | 先归档和核对 Markdown，再保留最近五个报告日期 | `scripts/sync_public_snapshot.py` |
| 简评展示与品牌名称 | 页面使用 Quant Market Intel，支持近期简评、日期切换和晨晚报筛选 | `index.html`、`app.js`、`summary-utils.js`、`styles.css` |
| Pages 构建 | 使用单一构建入口，产物仅包含快照引用的 Markdown | `scripts/build_site.py`、`.github/workflows/deploy-pages.yml` |
| 构建目录修正 | 构建产物放在仓库外，Actions 使用临时目录 | PR #6，提交 `f53025a` |
| GitHub 仓库改名 | 未执行，现有仓库名和站点地址继续使用 | `runchengxie/market-intel-pages` |

PR #5 的合并提交为 `6dc8bb2`。PR #7 至 #9 增加的解读、核验、导入与健康状态功能由当前维护文档说明。

## 归档和构建约束

报告按 ID 合并，简评按晨晚报来源组合合并。全量数据写入仓库外的归档目录，核对完整后再缩小公开窗口。报告修订的不可覆盖记录由后来加入的导入器负责保存。

公开窗口按五个不同的报告日期计算。构建时检查简评来源是否存在、报告类型是否匹配，以及简评日期是否与晨报目标日期一致。未被索引引用的 Markdown 不进入 Pages 产物。

构建输出使用专用目录，每次重新创建。完整私有归档与构建产物分别保存。

## 页面约束

- 日期筛选只提供公开窗口内的日期。
- 简评与其来源日期绑定，某日缺少简评时展示相应空状态。
- 报告类型筛选、正文展开和 Markdown 原文入口继续可用。
- 报告及模型正文使用文本节点渲染。

## 验证记录

原计划要求覆盖归档合并、重复输入、五日期裁剪、简评来源校验，以及构建产物排除未引用 Markdown。页面检查覆盖默认视图、日期切换、暂无简评、晨晚报筛选和文本渲染。

这些约束已进入现有 Python 与 Node.js 测试。维护时以 [README 的检查命令](../../../README.md#检查与维护)运行当前测试集，测试数量和最新运行结果记录在当次变更中。

## 保留的部署决定

页面品牌已更新，仓库改名提议保留为历史背景。当前仓库地址与 Pages 地址有效，不需要为了完成这份旧计划再次执行改名。

设计依据见[网站设计记录](../specs/2026-09-15-quant-market-intel-pages-design.md)。

</details>

<details>
<summary>2026-09-25 · Astro Daily Chart Consumer</summary>

[2026-09-25-astro-daily-chart-consumer.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-09-25-astro-daily-chart-consumer.md)

# Astro Daily Chart Consumer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在公开日报站按报告身份安全导入经过独立审核的六图数据，并以 Astro 静态页和按需互动图呈现。

**Architecture:** 保留现有 Python 报告生产、五交易日窗口及 Markdown URL；新增严格的 public 图表清单验证、预览/应用/归档及构建期显式复制。Astro 从已审核公开快照生成首页与逐期页，正文和数值表先静态可读，图形组件仅在用户展开后按期加载 JSON 与 ECharts。旧页面构建仅在对照测试通过后退役，生产切换留给部署仓库。

**Tech Stack:** Python 3、pytest、Astro、React、ECharts、Node 测试、Ruff、ty。

**Spec:** `docs/superpowers/specs/2026-09-24-astro-daily-charts-design.md`。

## Global Constraints

- 遵守本仓 `AGENTS.md`：独立 worktree、PR 审核、公开窗口最多五个日期、只导入 `publication: public`、私有归档在仓库外。
- 上游已合并的 schema 固定为 `market_intel.a_share_charts.v1`；六键顺序为 `dashboard,moneyflow,topic,sentiment,us_overnight,weekly_chart`；ID 必须为 `<date>-<morning|evening>`。
- `content_sha256` 按去掉该字段后的 JSON 对象以 `sort_keys=True,separators=(",", ":"),ensure_ascii=False` 序列化重算。`candidate` 不可因字段改名或改状态被视为 public。
- 导入输入只能是审核后、显式 `publication: public` 的新清单；来源 URL、逐点 ISO 观测日、有限数值、状态、路径均重新校验。普通 `missing/skipped` 不得带点。
- 不发布私有 PNG、原始明细、聊天 ID 或凭据；数据文件按 `data/charts/<report_id>.json` 一期一份。既有美股日报文本/Markdown下载链接不变。
- Astro `site` 与 `base` 必须保持 GitHub Pages `/market-intel-pages/` 子路径；互动代码不进入首页初始资源，不用颜色作为唯一涨跌指示。
- 构建输出在仓库外专用临时目录验证；不向生产发布、不更改定时器。当前无已审核 public 六图时必须显示缺项，不用测试值填充。

## Review Focus

- 有人把 `publication: candidate` 的原始 provider JSON传给导入器：必须拒绝，不能自动改成 public；Task 1 负例。
- 已公开图表文件与报告索引不同日、同名晨晚报路径互换：必须拒绝或缺项，不能串期；Task 1/2 负例。
- SHA 正确但点内 URL 指向内网、值为 `NaN`、日期非法或附带私有字段：必须拒绝；Task 1 负例。
- 浏览器禁用 JavaScript或未展开图表：报告正文和数值表仍可读，首页不请求六张 PNG/ECharts；Task 3/4 构建与浏览器检查。
- 图表数据缺失、降级或部分美股点集：页面应保留六卡与真实日期/限制，切换日期后不显示上期点；Task 3/4 测试。

---

### Task 1: 公开六图契约验证及预览导入

**Files:**
- Create: `scripts/chart_contract.py`（纯校验、哈希、身份和隐私边界）
- Create: `scripts/import_charts.py`（预览、原子应用、外部归档）
- Test: `tests/test_chart_contract.py`、`tests/test_import_charts.py`

**Interfaces:**
- Consumes: provider `market_intel.a_share_charts.v1` 字段；报告索引 `data/reports.json`。
- Produces: `validate_public_chart(payload: object, *, expected_id: str | None = None) -> dict`；`import_charts(root: Path, source: Path, archive: Path, *, apply: bool = False) -> dict`。

- ☐ **Step 1: 写失败测试。** 以固定六卡构造 `publication: public` 的小型合成清单和正确 SHA；断言 `candidate`、多余字段、错误 hash、非有限数、内网 URL、缺项带值、错误 `report_id` 拒绝。导入测试构造报告索引，预览不得写入，应用只写 `data/charts/<id>.json` 并归档先前版本；重复应用无变化。

```python
def test_candidate_cannot_be_imported(valid_public_chart):
    valid_public_chart["publication"] = "candidate"
    with pytest.raises(ValueError, match="public"):
        validate_public_chart(valid_public_chart)

def test_preview_does_not_write(site_root, public_chart_path, archive_root):
    result = import_charts(site_root, public_chart_path, archive_root)
    assert result == {"changed": 1, "report_id": "2026-09-18-morning", "applied": False}
    assert not (site_root / "data/charts/2026-09-18-morning.json").exists()
```
- ☐ **Step 2: 运行 `python3 -m pytest tests/test_chart_contract.py tests/test_import_charts.py -q`，确认缺接口失败。**
- ☐ **Step 3: 实现验证与导入。** 解析 `date.fromisoformat`、`datetime.fromisoformat`（生成时间须带时区）、`math.isfinite`；`urlsplit` 要求公开 HTTPS 主机；按六键与白名单重建对象并重算 SHA；校验 ID 日期/类型和报告索引存在。预览返回 `changed/report_id/applied`；应用先验证，外部归档旧版本，再同目录临时文件 `replace`；不得直接改写源输入。

```python
canonical = json.dumps({k: v for k, v in payload.items() if k != "content_sha256"}, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode()
if hashlib.sha256(canonical).hexdigest() != payload.get("content_sha256"):
    raise ValueError("chart content hash mismatch")
if payload.get("publication") != "public":
    raise ValueError("only reviewed public charts may be imported")
destination = root / "data" / "charts" / f"{report_id}.json"
with NamedTemporaryFile(dir=destination.parent, delete=False) as staged:
    staged.write(json.dumps(validated, ensure_ascii=False, indent=2).encode())
Path(staged.name).replace(destination)
```
- ☐ **Step 4: 运行新增测试、`ruff check scripts/chart_contract.py scripts/import_charts.py tests/test_chart_contract.py tests/test_import_charts.py`、`ty check`，确认通过。**
- ☐ **Step 5: 提交 `feat: validate and import reviewed public charts`。**

### Task 2: 公开构建白名单与产物审核

**Files:**
- Modify: `scripts/build_site.py`
- Create: `scripts/audit_chart_artifact.py`
- Test: `tests/test_build_site.py`、`tests/test_audit_chart_artifact.py`

**Interfaces:**
- Consumes: Task 1 的 `validate_public_chart`，`data/charts/<id>.json`。
- Produces: `copy_public_charts(root: Path, output: Path, report_ids: set[str]) -> list[str]`；`audit_chart_artifact(output: Path) -> dict`。

- ☐ **Step 1: 写失败测试。** 构建一个五日期窗口的合成站点，放入有效图表、窗口外图表、candidate、同名另一 kind 图表；仅当期且 public 图表能复制到站点。无图表时正常构建。审计扫描构建产物中的 `data/charts`，再次核对哈希/身份与私有路径、凭据样式文本。

```python
def test_build_copies_only_indexed_public_charts(site_root, tmp_path, valid_public_chart):
    chart = site_root / "data/charts/2026-09-18-morning.json"
    chart.parent.mkdir(parents=True)
    chart.write_text(json.dumps(valid_public_chart), encoding="utf-8")
    build_site(site_root, tmp_path / "site")
    assert (tmp_path / "site/data/charts/2026-09-18-morning.json").is_file()
    assert not (tmp_path / "site/data/charts/2026-09-11-morning.json").exists()
```
- ☐ **Step 2: 运行 `python3 -m pytest tests/test_build_site.py tests/test_audit_chart_artifact.py -q`，确认新增断言失败。**
- ☐ **Step 3: 在既有 `build_site` 的报告窗口校验后仅复制白名单图表，存在不合法当期图表则构建失败；窗口外文件不复制。审计函数返回文件数/报告 ID，发现不匹配以 `ValueError` 失败。**

```python
for report_id in report_ids:
    source = root / "data" / "charts" / f"{report_id}.json"
    if source.is_file():
        payload = validate_public_chart(json.loads(source.read_text(encoding="utf-8")), expected_id=report_id)
        write_json(output / "data" / "charts" / f"{report_id}.json", payload)
```
- ☐ **Step 4: 运行定向测试与 `python3 scripts/build_site.py --output /tmp/market-intel-chart-build-check`，对真实无图表快照检查原报告 URL 未变化。**
- ☐ **Step 5: 提交 `feat: include only reviewed chart data in public builds`。**

### Task 3: Astro 首页和逐期静态正文

**Files:**
- Create: `package.json`、`package-lock.json`、`astro.config.mjs`、`src/pages/index.astro`、`src/pages/reports/[id].astro`、`src/components/ChartCards.astro`、`src/lib/reports.mjs`、`src/lib/markdown.mjs`
- Modify: `scripts/build_site.py`、`README.md`
- Test: `tests/astro-pages.test.cjs`、`tests/test_build_site.py`

**Interfaces:**
- Consumes: Task 2 构建的公开报告/六图数据和原 `reports/*.md`；既有 `data/market_daily_report.json`、`data/insights.json`、`data/daily_summaries.json`。
- Produces: GitHub Pages base-aware Astro 静态首页与每个报告的 `/reports/<id>/` 页；正文 HTML、六卡状态与数值表在 HTML 初始产物中可读。

- ☐ **Step 1: 写失败测试。** `node --test tests/astro-pages.test.cjs` 断言 package 脚本、Astro base、构建出的 `index.html` 和报告页有报告正文、Markdown GFM 表格、六个状态卡、零 JS 时可见的数值表、原始 Markdown 链接；当图表缺项时不出现测试值。Python 构建测试断言 Astro 产物保留 `/market-intel-pages/` 子路径与美股下载文件。

```js
test('static report is readable without JavaScript', async () => {
  const html = await readFile('dist/reports/2026-09-18-morning/index.html', 'utf8');
  assert.match(html, /<table/);
  assert.match(html, /data-chart-key="dashboard"/);
  assert.match(html, /\/market-intel-pages\/reports\/2026-09-18-morning\.md/);
});
```
- ☐ **Step 2: 运行新增测试确认失败。**
- ☐ **Step 3: 添加锁定依赖并构建 Astro 页面。** 首页由构建期读取五交易日报告、简评、美股日报和解读生成静态 HTML；报告页按 ID `getStaticPaths` 单期生成。Markdown 以 GFM 渲染后严格消毒原始 HTML；链接加 base，外链保留 `rel=noopener`。`ChartCards.astro` 先静态六卡/表/来源，状态缺项不展示虚构值。旧静态文件保留作回退，`build_site.py` 的 Astro 调用先在暂存目录产出且全部验证成功后再替换目标。

```astro
---
import { loadReports } from '../../lib/reports.mjs';
export async function getStaticPaths() {
  return loadReports().map((report) => ({ params: { id: report.id }, props: { report } }));
}
const { report } = Astro.props;
---
<main><h1>{report.title}</h1><ChartCards reportId={report.id} /></main>
```

`astro.config.mjs` 使用 `defineConfig({site:'https://runchengxie.github.io',base:'/market-intel-pages',integrations:[react()]})`；`src/lib/markdown.mjs` 使用 GFM parser 后经 `sanitize-html` 允许表格、段落、标题、列表、链接，不允许 raw script/iframe。
- ☐ **Step 4: 运行 `npm ci`、`npm run build`、Node/Python 定向测试，并对比旧站首页、五日期窗口、Markdown 与下载链接。**
- ☐ **Step 5: 提交 `feat: render daily reports with Astro`。**

### Task 4: 按需交互图及完整门禁

**Files:**
- Create: `src/components/ChartIsland.jsx`、`src/lib/chart-data.mjs`
- Modify: `astro.config.mjs`、`src/components/ChartCards.astro`、`src/pages/reports/[id].astro`、`styles.css`、`docs/daily-generation-options.md`
- Test: `tests/chart-data.test.cjs`、`tests/astro-pages.test.cjs`

**Interfaces:**
- Consumes: `data/charts/<id>.json` 的已审核六卡；单期 URL 仅该报告。
- Produces: 用户展开后动态加载单期 JSON/ECharts 的客户端岛，悬停值、图例切换、数值表和来源；无图数据只展示缺项。

- ☐ **Step 1: 写失败测试。** 校验日期/类型切换后只请求当前 `report_id`，展开前首页/逐期页不含 ECharts 与六 PNG 请求；图表轴有单位、正负同时带符号及颜色，缺项/降级保留原因和原始观测日；静态表与动态数据逐点一致。

```js
test('chart loader requests only selected report', async () => {
  const urls = [];
  await loadChart('2026-09-18-morning', (url) => { urls.push(url); return fixtureResponse; });
  assert.deepEqual(urls, ['/market-intel-pages/data/charts/2026-09-18-morning.json']);
});
```
- ☐ **Step 2: 运行 `node --test tests/chart-data.test.cjs tests/astro-pages.test.cjs`，确认失败。**
- ☐ **Step 3: 实现 React/ECharts island（或同等按需 Astro 客户端组件）。** 仅交互时 `import('echarts')`，`fetch` 只指向当前期 JSON；图例、缩放与键盘焦点可用。静态表由 Astro 生成，不依赖 hydration；暖色变量复用现有 CSS，涨跌有 `+`/`−` 标签和零线。

```jsx
async function openChart(reportId, key) {
  const report = await loadChart(reportId, fetch);
  const card = report.charts.find((item) => item.key === key);
  if (!card || !['ok', 'degraded'].includes(card.status)) return;
  const echarts = await import('echarts');
  return echarts.init(container).setOption(toOption(card));
}
```
- ☐ **Step 4: 执行本仓 `AGENTS.md` 的完整 Python/Node/构建/结构/pip-audit 门禁、浏览器桌面/窄屏/无脚本与网络检查，记录真实产物大小和与旧版差异；`git diff --check`。**
- ☐ **Step 5: 更新 README 与运行记录，提交、推送、PR；独立整分支复核和远端检查通过后合并。没有真实逐点审核时不得把候选强行发布。**

## Handoff

本计划只负责 Pages consumer 与静态站；生产定时器和发布白名单在 `quant-intel-deploy` 单独计划/PR。导入器仍只接受明示 public 的经审清单，provider candidate 必须另有逐点核验与许可结论。

</details>

<details>
<summary>2026-10-24 · Unified navigation</summary>

[2026-10-24-site-navigation.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-10-24-site-navigation.md)

# Unified navigation implementation plan

> **For agentic workers:** Use superpowers:executing-plans; implement inline with a final independent review.

**Goal:** Unify bilingual navigation and themes; open the weekly landing page on the latest report with older reports below.
**Architecture:** Shared Astro header and pre-paint theme initialization; locale catalog for navigation and About; existing WeeklyPage renders latest or dated content.
**Tech Stack:** Astro, TypeScript, CSS, Playwright.
**Spec:** docs/superpowers/specs/2026-10-24-site-navigation-design.md

## Global constraints

Preserve report dates, hashes, PNGs, language-neutral data, English-default entry,
explicit Chinese routes, stable dated URLs and existing lazy charts. No new
dependencies or scheduler/production configuration/delivery changes.

## Review focus

Storage denied/system theme changes; language switches retain dated routes and
home section hashes; phone header fits both languages; empty/single/multiple
weekly windows; newest report and archive never duplicate the current report.

### Task 1: Shared navigation, theme, About and weekly landing

Files: src/components/SiteHeader.astro, ThemeInit.astro, AboutPage.astro;
src/lib/site-locale.ts; src/styles/site-header.css; existing home/report/weekly
pages and weekly styles; new bilingual about routes.
Interfaces: SiteHeader(locale:'en'|'zh', active?:'us'|'asia'|'weekly'|'about',
switchHref:string, home?:boolean). ThemeInit has no props. WeeklyPage accepts
existing report plus landing?:boolean; landing chooses loadWeeklyRecaps()[0].

- ☑ Add browser regression tests: exact navigation order and links, shared
  themes across page navigation, mobile layout, latest report above archive,
  historical selection and locale preservation, About and no-JS report reading.
- ☑ Run focused new browser tests; expect failure before implementation.
- ☑ Implement catalog, shared components and wiring. Remove duplicate theme
  scripts; migrate source-dependent tests to shared theme sources. Add a second
  synthetic historical report only in isolated browser input.
- ☑ Run complete repository gates and inspect mobile/desktop screenshots.
- ☑ Independent whole-branch review; correct material findings and verify.
- ☐ Commit, push normal PR, require green checks on exact source revision,
  merge, wait for Pages deployment, verify live behavior and identities.
- ☐ Preserve validation outside repository, fast-forward clean primary and
  clean only this task branch/worktree.

Validation (2026-10-24): baseline Node207 passed; new landing test failed before
implementation. Final Node208, Python34 (85.38% branch coverage), Playwright44
passed. Astro96 files without diagnostics; lint/type/unused-code, npm and locked
Python dependency audits, structure audit and real provider snapshot build passed.
Independent review found a landing redirect issue; fixed with regression coverage,
reviewed again without blockers. Browser tests also exposed phone spacing and
detail-date regressions, both fixed. Real-content screenshots checked at390/1280
in both languages/themes. No published report inputs or delivery settings changed.

</details>

<details>
<summary>2026-10-25 · Editorial Layout</summary>

[2026-10-25-editorial-layout.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-10-25-editorial-layout.md)

# Editorial Layout Implementation Plan

**Goal:** Restore the approved editorial reading hierarchy and explain supplemental chart availability accurately.
**Architecture:** Keep ReportDocument as the content authority. Give native panels semantic layout classes and responsive grids independent of the image compositor. Track optional chart-bundle availability separately from individual metric status.
**Tech Stack:** Astro, TypeScript, CSS, Node tests, Playwright.
**Spec:** ../specs/2026-10-25-editorial-layout-design.md

## Constraints and review focus

Preserve source dates, hashes, safety validation, publishers and original PNGs.
Check mobile overflow, long English labels, missing values, absent supplemental
bundles, published degradation, history-only charts and no-JavaScript reading.

## Tasks

- ☑ Reproduce the five missing cards from the latest actual input; add failing
  availability regressions, implement accurate collapsed status, verify focused tests.
- ☑ Add browser regression for desktop paired figures and primary metric grids,
  phone stacking, no duplicate rows, localized disclosure and dark/no-JS support.
- ☑ Restore native layout in ReportDocumentView.astro and report-editorial.css;
  keep image composition independent and shared content intact.
- ☐ Run full repository gates and inspect desktop/mobile screenshots. Verify
  actual consumer SVG-to-PNG conversion without sending.
- ☐ Independent whole-branch review; resolve blockers, commit/push/PR and merge
  after checks; verify live deployment and clean only this task's worktree.

## Progress

2026-10-25: User approved the proposed direction. Main 1c395ed inspected clean;
task worktree created from current origin/main. Latest Oct23 supplemental chart
JSON absent; Oct19–22 bundles present. Root owns layout/integration/Git;
asia_chart_availability owns adapter availability and focused tests.

Diagnosis: Oct23 publisher success records candidate status `private chart
manifest identity mismatch`, automatic audit unavailable, and no expected chart
files. Publication completed 19:15:12; the shared evening manifest was generated
19:56:04 and its reviewed version written 20:02:22. The publisher reads the mutable
shared manifest and skips already-successful report dates. Therefore late chart
readiness does not backfill a published edition. Date validation correctly failed
closed. This task corrects the reader-facing status and layout; an immutable dated
candidate contract and chart-only backfill transaction remain upstream follow-up,
not a change to data or production publishing in this frontend task.

Validation: 60 browser checks passed, including a RED→GREEN check for stray zero text from empty notes; 34 Python tests, 85.38% coverage; Astro reports no errors/warnings/hints. Desktop/mobile screenshots inspected in both locales and themes. Independent review found no blockers. Final Node and publisher render checks recorded with task evidence outside the repository.

</details>

<details>
<summary>2026-12-08 · Reader image layout</summary>

[2026-12-08-reader-image-layout.md](https://github.com/runchengxie/quant-intel-pages/blob/f79b34430a34cebf3d0e216fc5ef0f4d666159a8/docs/superpowers/plans/2026-12-08-reader-image-layout.md)

# Reader image layout implementation plan

**Goal:** Keep morning images focused on findings without hiding material limits; avoid nearly empty trailing image pages.

**Scope:** User-authorized morning coverage/time presentation and bounded pagination. No producer, scheduler, lock, historical send or production configuration changes in this repository.

- ☑ Inspect the December 7 frozen morning/evening inputs and existing sent PNGs; retain before/after artifacts outside Git.
- ☑ Add regressions for full website diagnostics retained as disclosures, no diagnostic coverage table in morning SVGs, compact dated/time-zoned news footer, adjacent market limitations in both locales, and absent optional metadata.
- ☑ Implement morning presentation with existing disclosures/notes; preserve source identities, timestamps, evidence bindings and full website details.
- ☑ Tighten panel spacing modestly and balance complete panels within unchanged 8000px/2MB/32-page constraints. Test long documents, row fragments, content order and source preservation.
- ☑ Run Node regressions, Astro checks, production build and browser regressions; render and inspect actual frozen morning/evening plus genuinely long fixtures.
- ☐ Review, commit, push and merge through required checks. Record immutable source, PR, validation and artifacts; do not claim production renderer activation without separate deployment evidence.

## Validation and review

2026-12-08: full Node suite342passed (serial run avoids shared Astro prerender cache races); browser80passed; Astro check168files/zero diagnostics; actual frozen-input build passed. Real morning zh2452→1963px/en2517→1985px; real evening zh7901+421→7972px single/en7985+421→4233+4142px; 69-panel long fixture balances three7350px pages. Fonts and content retained; limits unchanged. Full website coverage/time disclosures opened and captured with browser. Independent review resolved timezone-offset conversion and independent BTC spot missing-table coverage; no remaining blockers.

Retained actual input/render/validation evidence lives in the owner data task `quant/quant-intel-pages/tasks/reader-image-layout-20261208`, outside Git. Production adoption is recorded there separately and does not imply changes to scheduling or historical deliveries.

</details>
