import { runScoutWorkflow } from '../workflows/scoutWorkflow.js';
import { runPlannerWorkflow } from '../workflows/plannerWorkflow.js';
import db from '../database/db.js';

export async function run() {
  console.log('Running Pipeline...');
  const scoutResult = await runScoutWorkflow();
  if (!scoutResult.success) {
    console.error('Scout failed, pipeline aborted.');
    return;
  }
  
  const findings = db.prepare('SELECT * FROM issues').all();
  await runPlannerWorkflow(findings);
  console.log('Pipeline completed.');
}
