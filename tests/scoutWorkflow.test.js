import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const workflow = new URL('../src/workflows/scoutWorkflow.js', import.meta.url).href;
function execute(cwd, mode) {
  return spawnSync(process.execPath, ['--input-type=module','-e',`
    import { appendFileSync } from 'node:fs';
    import { runScoutWorkflow } from '${workflow}';
    const result = await runScoutWorkflow({
      scan: async () => {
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
    MODE: mode, OMEGA_TOOL_JOURNAL_DIR: join(cwd,'.runtime','journal') } });
}
function log(dir) {
  return JSON.parse(readFileSync(join(dir,'runs/scout.jsonl'),'utf8').trim().split('\n').at(-1));
}
test('Omega resumes at handoff after SIGKILL and runs a fresh scan next time', () => {
  const dir = mkdtempSync(join(tmpdir(),'scout-'));
  const killed = execute(dir,'stop');
  assert.equal(killed.signal,'SIGKILL',killed.stderr);
  const resumed = execute(dir,'resume');
  assert.equal(resumed.status,0,resumed.stderr);
  assert.equal(log(dir).resumed,true);
  assert.equal(log(dir).issueCount,0);
  assert.ok(log(dir).workflowRunId);
  assert.ok(Number.isFinite(log(dir).durationMs));
  assert.equal(readFileSync(join(dir,'calls'),'utf8'),'x');
  const next = execute(dir,'fresh');
  assert.equal(next.status,0,next.stderr);
  assert.equal(readFileSync(join(dir,'calls'),'utf8'),'xx');
});
test('a failed scan logs failure and exits nonzero', () => {
  const dir = mkdtempSync(join(tmpdir(),'scout-'));
  assert.equal(execute(dir,'fail').status,1);
  assert.equal(log(dir).status,'failed');
});
