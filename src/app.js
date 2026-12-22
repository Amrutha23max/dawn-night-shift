import express from 'express';
import * as OmegaCore from '@future-agi/omega-core';
import * as OmegaSDK from '@future-agi/omega-sdk';
import * as OmegaMemory from '@future-agi/omega-memory';

const app = express();
app.disable('x-powered-by');

app.use(express.json());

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
