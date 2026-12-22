import { sonarService } from '../services/sonarService.js';
import db from '../database/db.js';
import { randomUUID } from 'node:crypto';

export const scoutAgent = {
  async run() {
    const startTime = Date.now();
    try {
      const issuesData = await sonarService.getUnresolvedIssues();
      const gateStatus = await sonarService.getQualityGateStatus();
      
      const stmt = db.prepare(`
        INSERT INTO issues (key, rule, severity, component, line, message, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET
          rule = excluded.rule,
          severity = excluded.severity,
          component = excluded.component,
          line = excluded.line,
          message = excluded.message,
          status = excluded.status
      `);

      const issues = issuesData.issues || [];
      db.transaction(() => {
        for (const issue of issues) {
          stmt.run(
            issue.key,
            issue.rule,
            issue.severity,
            issue.component,
            issue.line,
            issue.message,
            issue.status
          );
        }
      })();

      const duration = Date.now() - startTime;
      const runStmt = db.prepare(`
        INSERT INTO agent_runs (run_id, agent_name, status, issue_count, quality_gate_result, duration_ms)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const runId = randomUUID();
      runStmt.run(
        runId,
        'scout',
        'success',
        issues.length,
        gateStatus.projectStatus.status,
        duration
      );

      return { 
        success: true, 
        runId, 
        issues: issues.length, 
        gate: gateStatus.projectStatus.status,
        duration,
        findings: issues.map(i => ({ key: i.key, rule: i.rule, severity: i.severity, component: i.component, line: i.line, message: i.message }))
      };
    } catch (error) {
      console.error('Scout scan failed:', error);
      const duration = Date.now() - startTime;
      return { success: false, error: error.message, duration };
    }
  }
};
