# AGENTS.md

## Mission

DevSuite exists to enforce transparent, human-reviewed AI automation for developer workflow tasks. Agents may only take action after recording a pending decision in the shared Decision Ledger.

## Required operating rules

1. Every automation action must first create a Decision Ledger record.
2. Each record includes: agent, action, rationale, confidence, evidence, timestamp, and status.
3. A decision is never auto-applied beyond the configured confidence threshold without explicit human review.
4. Human approval or rejection must be visible in the ledger.
5. All agent tasks must be traceable to source evidence (PR diff, commit, issue text, or repository context).
6. Code changes must be small, intentional, and documented.
7. Repository changes must include verification through tests and CI.
8. No secrets or tokens may be committed to the repo.

## Agent constraints

- PR Reviewer Agent: evaluate changed lines and produce suggestions that map directly to evidence.
- Changelog Generator Agent: generate changelog lines only after merge-relevant commits are known.
- Bug Triage Agent: classify issues using evidence from the issue title/body, not assumptions.

## Human-in-the-loop requirement

The ledger is the control plane. A human may approve or reject each pending decision with one click. All actions remain auditable.
