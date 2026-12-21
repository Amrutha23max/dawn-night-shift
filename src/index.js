import { app } from './app.js';

const port = process.env.PORT || 3000;

const server = app.listen(port, () => {
  console.log(`DAWN - Autonomous Night Shift Initialized on port ${port}`);
});
