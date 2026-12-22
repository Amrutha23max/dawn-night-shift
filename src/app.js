import express from 'express';
import db from './database/db.js';
import * as OmegaCore from '@future-agi/omega-core';
import * as OmegaSDK from '@future-agi/omega-sdk';
import * as OmegaMemory from '@future-agi/omega-memory';

const app = express();
app.disable('x-powered-by');

app.use(express.json());

app.get('/api/scout/status', (req, res) => {
  const row = db.prepare('SELECT * FROM agent_runs ORDER BY timestamp DESC LIMIT 1').get();
  res.json(row || {});
});

app.get('/api/issues', (req, res) => {
  const rows = db.prepare('SELECT * FROM issues').all();
  res.json(rows);
});

app.get('/api/activity', (req, res) => {
  const rows = db.prepare('SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 20').all();
  res.json(rows);
});

app.get('/api/planner/status', (req, res) => {
  const row = db.prepare('SELECT * FROM maintenance_plans ORDER BY timestamp DESC LIMIT 1').get();
  res.json(row || {});
});

app.get('/api/plans', (req, res) => {
  const rows = db.prepare('SELECT * FROM maintenance_plans').all();
  res.json(rows);
});

app.get('/api/health', (req, res) => {
  res.json({
    name: 'dawn-night-shift',
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

export { app };
