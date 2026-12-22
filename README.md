# DAWN - Autonomous Night Shift

DAWN is an autonomous overnight AI software maintenance system.

## Purpose
Identify code quality issues, generate fixes, and produce a morning report.

## Technology Stack
- **AI Framework:** Future AGI Omega
- **Quality Verification:** SonarQube Cloud
- **Repository:** GitHub
- **Coding Agent:** Tirion

## Setup
1. Copy `.env.example` to `.env` and fill in credentials.
2. Run `npm install`.
3. Run `npm start`.
4. Run scan: `npm run scout`.

## API Endpoints
- `GET /api/health`
- `GET /api/scout/status`
- `GET /api/issues`
- `GET /api/activity`
