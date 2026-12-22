import db from '../database/db.js';
import { riskPolicy } from '../services/riskPolicy.js';
import { tirionService } from '../services/tirionService.js';
import { randomUUID } from 'node:crypto';

export const plannerAgent = {
  async run(findings) {
    const startTime = Date.now();
    const plans = [];
    let autoFixCount = 0;

    for (const finding of findings) {
      // 1. Apply Deterministic Policy
      const decisionResult = riskPolicy.getDecision(finding);

      let plan;

      if (decisionResult.decision === 'AUTO_FIX' && autoFixCount < 3) {
        plan = {
          decision: 'AUTO_FIX',
          reasoning: 'Policy allows auto-fix.',
          suggestedFix: 'Automated cleanup.',
          priority: 'LOW',
          requiresHumanApproval: false
        };
        autoFixCount++;
      } else {
        plan = {
          decision: decisionResult.decision,
          reasoning: 'Manual review required.',
          suggestedFix: 'Manual review required.',
          priority: decisionResult.decision === 'HUMAN_APPROVAL' ? 'CRITICAL' : 'MEDIUM',
          requiresHumanApproval: decisionResult.requiresHumanApproval === 1
        };
      }
      
      // 3. Persist Decision
      const stmt = db.prepare(`
        INSERT INTO maintenance_plans (scout_run_id, issue_key, decision, reasoning, suggested_fix, priority, requires_human_approval)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        finding.scout_run_id || 'manual',
        finding.key,
        plan.decision,
        plan.reasoning,
        plan.suggestedFix,
        plan.priority,
        plan.requiresHumanApproval ? 1 : 0
      );
      
      plans.push(plan);
    }

    return {
      success: true,
      processedCount: findings.length,
      duration: Date.now() - startTime
    };
  }
};
