"""Incremental dispatch separates read-only materialization and trusted persistence."""

from pathlib import Path


def test_incremental_write_permission_is_only_persistence():
    text = Path(".github/workflows/publish-content.yml").read_text()
    assert "transfer_mode:" in text
    assert "base_asset_id:" in text
    assert "base_sha256:" in text
    materialize = text.split("  materialize:")[1].split("  persist:")[0]
    persist = text.split("  persist:")[1].split("  build:")[0]
    assert "contents: read" in materialize
    assert "contents: write" in persist
    assert "scripts/content_base.py" in persist
    assert "market-materialize" not in persist
    assert "needs: [preflight, persist]" in text
    assert "needs.persist.outputs.sha256" in text
    assert "needs.persist.outputs.asset_id" in text
    assert "Live publication parent changed" in text


def test_incremental_mode_disables_committed_source_deployment():
    text = Path(".github/workflows/public-site.yml").read_text()
    assert "vars.CONTENT_PUBLICATION_MODE != 'artifact-v1'" in text


def test_dispatch_history_controls_permission_to_create():
    import json
    import subprocess

    text = Path(".github/workflows/publish-content.yml").read_text()
    block = text.split("      - name: Require successful merged main source checks\n", 1)[1]
    script = "\n".join(
        line.removeprefix("            ")
        for line in block.split("          script: |\n", 1)[1].split("\n      - ", 1)[0].splitlines()
    )
    harness = """
const script = JSON.parse(process.argv[1]);
const scenario = process.argv[2];
const repo = {owner:'runchengxie',repo:'quant-intel-pages'};
const context = {repo,sha:'a'.repeat(40),runId:1,runAttempt:scenario==='rerun'?2:1};
process.env.CANDIDATE_ID = 'candidate';
process.env.GITHUB_RUN_ATTEMPT = scenario==='rerun'?'2':'1';
const github = {
 paginate:async()=>{
   if(scenario==='unknown') throw new Error('history unavailable');
   return scenario==='prior'?[{id:2,display_title:'Publish content candidate'}]:[];
 },
 rest:{actions:{listWorkflowRuns:async args=>({data:args.workflow_id==='public-site.yml'
   ? {workflow_runs:[{head_sha:context.sha,head_branch:'main',event:'push',conclusion:'success',
                     head_repository:{full_name:'runchengxie/quant-intel-pages'}}]}
   : {total_count:0}})},
 repos:{listPullRequestsAssociatedWithCommit:async()=>({data:[{state:'closed',merged_at:'yes',
   merge_commit_sha:context.sha,base:{ref:'main',repo:{full_name:'runchengxie/quant-intel-pages'}}}]})}}
};
const core = {setOutput:(key,value)=>{if(key==='allow_create')process.stdout.write(value)}};
new (Object.getPrototypeOf(async function(){}).constructor)('github','context','core',script)(github,context,core)
.catch(()=>{process.exitCode=1});
"""
    for scenario, expected in [("first", "true"), ("prior", "false"), ("rerun", "false"), ("unknown", "")]:
        result = subprocess.run(
            ["node", "-e", harness, json.dumps(script), scenario], capture_output=True, text=True
        )
        assert result.stdout == expected
        assert (result.returncode == 0) == (scenario != "unknown")


def test_materialization_uses_locked_installed_owner():
    text = Path(".github/workflows/publish-content.yml").read_text()
    materialize = text.split("  materialize:")[1].split("  persist:")[0]
    assert "uv sync --project platform-cli --locked --no-dev" in materialize
    assert "uv pip install --python platform-cli/.venv/bin/python" in materialize
    assert "persist-credentials: false" in materialize
