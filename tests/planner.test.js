import test from 'node:test';
import assert from 'node:assert';
import { plannerAgent } from '../src/agents/plannerAgent.js';
import db from '../src/database/db.js';

test('Planner Agent classifies low-risk finding', async (t) => {
  const finding = { key: '1', rule: 'rule-unused-variable', component: 'src/utils/test.js', line: 1 };
  
  const result = await plannerAgent.run([finding]);
  
  assert.strictEqual(result.success, true);
  
  const plan = db.prepare('SELECT * FROM maintenance_plans WHERE issue_key = ?').get('1');
  assert.ok(plan);
  assert.strictEqual(plan.decision, 'AUTO_FIX');
});

test('Planner Agent classifies critical component as human approval', async (t) => {
  const finding = { key: '2', rule: 'rule-unknown', component: 'src/auth/login.js', line: 1 };
  
  const result = await plannerAgent.run([finding]);
  
  const plans = db.prepare('SELECT * FROM maintenance_plans WHERE issue_key = ? ORDER BY id DESC').all('2');
  const plan = plans[0];
  assert.ok(plan);
  assert.strictEqual(plan.decision, 'HUMAN_APPROVAL');
});
