import { AgentWorkflowRunner, OmegaRuntime, ToolRegistry, tool, defineWorkflow,
  inputStep, toolStep, outputStep } from '@future-agi/omega-core';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile, appendFile } from 'node:fs/promises';
import { join } from 'node:path';

async function livePlan(findings) {
  const { plannerAgent } = await import('../agents/plannerAgent.js');
  return plannerAgent.run(findings);
}

export async function runPlannerWorkflow(findings, { plan = livePlan, root = '.', onSaved } = {}) {
  if (!Array.isArray(findings)) throw new TypeError('Expected an array of Scout findings');
  process.env.OMEGA_TOOL_JOURNAL_DIR ??= join(root, '.runtime', 'journal');
  const dir = join(root, '.runtime', 'checkpoints');
  const logs = join(root, 'runs');
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await mkdir(logs, { recursive: true });
  const file = join(dir, 'planner.json');
  let saved;
  try {
    saved = JSON.parse(await readFile(file, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const checkpoint = saved?.pending ? saved.checkpoint : undefined;
  const input = checkpoint?.state.input ?? { id: randomUUID(), findings };
  if (checkpoint && JSON.stringify(input.findings) !== JSON.stringify(findings)) {
    throw new Error('Pending Planner input differs. Resume with original findings before starting another batch.');
  }
  const started = Date.now();
  let workflowRunId = checkpoint ? saved.workflowRunId : undefined;
  const registry = new ToolRegistry();
  registry.register(tool({
    name: 'planner_run', description: 'Assess Scout findings and persist the plan.',
    inputSchema: { id: 'string' },
    execute: async () => {
      const result = await plan(input.findings);
      if (!result?.success) throw new Error('Planner plan failed');
      return result;
    }
  }));
  const workflow = defineWorkflow({
    id: 'dawn-planner', name: 'Dawn Planner',
    steps: [inputStep(), toolStep('plan', 'planner_run', { arguments: { id: '{{input.id}}' } }),
      outputStep('handoff', { inputFrom: 'nodes.plan.content' })]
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
      timestamp: new Date().toISOString(), agentName: 'planner', action: 'plan',
      resumed: Boolean(checkpoint), status: result?.success ? 'success' : 'failed',
      processedCount: result?.success ? input.findings.length : 0, inputCount: input.findings.length,
      durationMs: Date.now() - started };
    await appendFile(join(logs, 'planner.jsonl'), JSON.stringify(entry) + '\n');
  }
}
