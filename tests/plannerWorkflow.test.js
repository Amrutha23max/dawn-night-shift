import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const workflow = new URL('../src/workflows/plannerWorkflow.js', import.meta.url).href;
function execute(cwd, mode) {
  return spawnSync(process.execPath, ['--input-type=module','-e',`
    import { appendFileSync } from 'node:fs';
    import { runPlannerWorkflow } from '${workflow}';
    delete process.env.OMEGA_TOOL_JOURNAL_DIR;
    const result = await runPlannerWorkflow([{ key: "fixture" }], {
      plan: async (items) => {
        if (items[0].key !== "fixture") throw new Error("Missing handoff");
        appendFileSync('calls','x');
        return { success: process.env.MODE !== 'fail', gate:'OK', issues:0 };
      },
      onSaved(cp) {
        if (process.env.MODE === 'stop' && cp.nextNodeIds.includes('handoff'))
          process.kill(process.pid, 'SIGKILL');
      }
    });
    console.log(JSON.stringify(result));
  `], { cwd, timeout: 30000, encoding: 'utf8', env: { ...process.env,
    MODE: mode } });
}
function log(dir) {
  return JSON.parse(readFileSync(join(dir,'runs/planner.jsonl'),'utf8').trim().split('\n').at(-1));
}
test('Omega resumes at handoff after SIGKILL and runs a fresh plan next time', () => {
  const dir = mkdtempSync(join(tmpdir(),'planner-'));
  const killed = execute(dir,'stop');
  assert.equal(killed.signal,'SIGKILL',killed.stderr);
  const resumed = execute(dir,'resume');
  assert.doesNotMatch(resumed.stderr,/JOURNAL_ABSENT/);
  assert.equal(resumed.status,0,resumed.stderr);
  assert.equal(log(dir).resumed,true);
  assert.equal(log(dir).processedCount,1);
  assert.ok(log(dir).workflowRunId);
  assert.ok(Number.isFinite(log(dir).durationMs));
  assert.equal(readFileSync(join(dir,'calls'),'utf8'),'x');
  const next = execute(dir,'fresh');
  assert.equal(next.status,0,next.stderr);
  assert.equal(readFileSync(join(dir,'calls'),'utf8'),'xx');
});
test('a failed plan logs failure and exits nonzero', () => {
  const dir = mkdtempSync(join(tmpdir(),'planner-'));
  assert.equal(execute(dir,'fail').status,1);
  assert.equal(log(dir).status,'failed');
});
