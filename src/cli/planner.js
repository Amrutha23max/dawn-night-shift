import { runPlannerWorkflow } from '../workflows/plannerWorkflow.js';
import db from '../database/db.js';

export async function run() {
  const findings = db.prepare('SELECT * FROM issues').all();
  if (findings.length === 0) {
    console.log('No findings to plan.');
    return;
  }
  
  console.log(`Processing ${findings.length} findings...`);
  const result = await runPlannerWorkflow(findings);
  console.log(`Planner completed. Status: ${result?.success || 'failed'}`);
}
