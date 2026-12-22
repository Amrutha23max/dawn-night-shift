import { AgentWorkflowRunner, OmegaRuntime, ToolRegistry, tool, defineWorkflow,
  inputStep, toolStep, outputStep } from '@future-agi/omega-core';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile, appendFile } from 'node:fs/promises';
import { join } from 'node:path';

async function liveScan() {
  const { scoutAgent } = await import('../agents/scoutAgent.js');
  return scoutAgent.run();
}

export async function runScoutWorkflow({ scan = liveScan, root = '.', onSaved } = {}) {
  const dir = join(root, '.runtime', 'checkpoints');
  const logs = join(root, 'runs');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await mkdir(logs, { recursive: true });
  const file = join(dir, 'scout.json');
  let saved;
  try {
    saved = JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const checkpoint = saved?.pending ? saved.checkpoint : undefined;
  const input = checkpoint?.state.input ?? { id: randomUUID() };
  const started = Date.now();
  let workflowRunId = checkpoint ? saved.workflowRunId : undefined;
  const registry = new ToolRegistry();
  registry.register(tool({
    name: 'scan_sonar', description: 'Collect SonarQube findings and persist the scan.',
    inputSchema: { id: 'string' },
    execute: async () => {
      const result = await scan();
      if (!result?.success) throw new Error('Scout scan failed');
      return result;
    }
  }));
  const workflow = defineWorkflow({
    id: 'dawn-scout', name: 'Dawn Scout',
    steps: [inputStep(), toolStep('scan', 'scan_sonar', { arguments: { id: '{{input.id}}' } }),
      outputStep('handoff', { inputFrom: 'nodes.scan.content' })]
  }).workflow;
  async function persist(state) {
    const tmp = file + '.' + randomUUID();
    await writeFile(tmp, JSON.stringify(state), { mode: 0o600 });
    await rename(tmp, file);
  }
  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools: registry }),
    async onEvent(event) {
      if (event.kind !== 'workflow.checkpointed') return;
      workflowRunId = event.workflowRunId;
      if (!event.checkpoint.nextNodeIds.length) return;
      await persist({ pending: true, workflowRunId, checkpoint: event.checkpoint });
      await onSaved?.(event.checkpoint);
    }
  });
  let result;
  try {
    const execution = checkpoint
      ? await runner.resume(workflow, { input }, { checkpoint })
      : await runner.run(workflow, { input });
    result = execution.output;
    if (!result?.success) throw new Error('Omega returned ' + execution.status);
    await persist({ pending: false, workflowRunId, id: input.id });
    return result;
  } finally {
    const entry = { runId: result?.runId ?? input.id, workflowRunId, attemptId: randomUUID(),
      timestamp: new Date().toISOString(), agentName: 'scout', action: 'scan',
      resumed: Boolean(checkpoint), status: result?.success ? 'success' : 'failed',
      issueCount: result?.issues ?? null, qualityGateResult: result?.gate ?? null,
      durationMs: Date.now() - started };
    await appendFile(join(logs, 'scout.jsonl'), JSON.stringify(entry) + '\n');
  }
}
