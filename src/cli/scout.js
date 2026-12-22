import { resolve } from 'node:path';
export async function run() {
  process.env.OMEGA_TOOL_JOURNAL_DIR ??= resolve('.runtime', 'journal');
  const { runScoutWorkflow } = await import('../workflows/scoutWorkflow.js');
  const result = await runScoutWorkflow();
  console.log('Scout completed. Issues:', result.issues, 'Quality gate:', result.gate);
}
