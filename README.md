# DAWN - Autonomous Night Shift

DAWN is an autonomous overnight AI software maintenance system.

## Purpose
Identify code quality issues, generate fixes, and produce a morning report.

## Architecture
DAWN consists of two main agents:
1. **Scout Agent:** Monitors code quality using SonarQube, identifies issues and persists them.
2. **Planner Agent:** Analyzes scout findings against a deterministic safety policy, classifies issues (AUTO_FIX, REVIEW_REQUIRED, HUMAN_APPROVAL), and plans maintenance work.

AI Integration is managed by Tirion, providing structured maintenance planning while strictly adhering to safety constraints.

## Technology Stack
- **AI Framework:** Future AGI Omega
- **Quality Verification:** SonarQube Cloud
- **Repository:** GitHub
- **Coding Agent:** Tirion

## Setup
1. Copy `.env.example` to `.env` and fill in credentials.
2. Run `npm install`.
3. Run `npm start`.

## Pipeline Execution
- Run scan: `npm run scout`
- Run planner: `npm run planner`
- Run full pipeline: `npm run pipeline`

## API Endpoints
- `GET /api/health`
- `GET /api/scout/status`
- `GET /api/issues`
- `GET /api/activity`
- `GET /api/planner/status`
- `GET /api/plans`
