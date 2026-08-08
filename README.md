# DevSuite

DevSuite is an Agent-Driven Lifecycle (ADLC) developer productivity toolkit built for the Deploy or Die hackathon, Track B: Developer Productivity Tools.

## Why this project exists

This repo demonstrates the core ADLC principle: AI agents do not act silently. Each agent writes its intended action to a shared, auditable Decision Ledger before a human reviewer can approve or reject it. The ledger captures the agent's rationale, confidence, and evidence, which makes the lifecycle transparent and reviewable.

## Core concept

The app focuses on three agents:

1. PR Reviewer Agent
2. Changelog Generator Agent
3. Bug Triage Agent

All agents publish pending decisions to a shared Decision Ledger. Human approval is required for risky changes, and low-risk actions may still be auto-approved with a clear audit trail.

## Repository structure

- `src/` — TypeScript source for the agent logic and ledger
- `data/` — ledger JSON artifacts and audit logs
- `public/` — optional viewer for the ledger
- `tests/` — verification tests
- `.github/workflows/ci.yml` — CI pipeline
- `AGENTS.md` — project agent operating rules
- `ARCHITECTURE.md` — stack and design rationale
- `AGENTS_AND_SKILLS.md` — custom agent and skill inventory

## Quick start

```bash
npm install
npm run build
npm run demo
npm run serve
```

Then open http://localhost:3000 to view the ledger in the browser.

## Local deployment

This project can run as a local deployment with a built-in HTTP server and browser-ready ledger viewer. It does not require Azure or any paid subscription.

```bash
npm run build
npm run serve
```

## How to inspect the Decision Ledger

The ledger is stored in `data/decision-ledger.json`. To view it in a browser, open `public/ledger-viewer.html` or serve the folder and inspect the generated entries.

## Hackathon relevance

This project is intentionally structured to satisfy the hard gates for the ADLC challenge:

- Architecture document exists
- Agent rules file exists
- Working code builds and runs
- Custom agent and custom skill are committed and documented
- GitHub Actions CI pipeline is present and passing

## Decision Ledger

The Decision Ledger is a lightweight JSON log that stores entries like:

- agent name
- action requested
- reasoning
- confidence score
- evidence
- status (`pending`, `approved`, or `rejected`)
- timestamp

This makes human-in-the-loop governance visible and auditable in the repo itself.
