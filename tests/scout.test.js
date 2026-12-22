import test from 'node:test';
import assert from 'node:assert';
import { scoutAgent } from '../src/agents/scoutAgent.js';
import { sonarService } from '../src/services/sonarService.js';
import db from '../src/database/db.js';

test('Scout Agent successful scan', async (t) => {
  t.mock.method(sonarService, 'getUnresolvedIssues', () => ({
    issues: [{ key: '1', rule: 'r', severity: 'MAJOR', component: 'c', line: 1, message: 'm', status: 'OPEN' }]
  }));
  t.mock.method(sonarService, 'getQualityGateStatus', () => ({
    projectStatus: { status: 'OK' }
  }));

  const result = await scoutAgent.run();
  assert.strictEqual(result.success, true);
  assert.strictEqual(result.issues, 1);
});
