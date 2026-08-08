# Architecture

## Stack

- Node.js + TypeScript
- Vitest for test verification
- GitHub Actions for CI
- Lightweight JSON Decision Ledger stored in `data/decision-ledger.json`
- Simple local web dashboard with a mode selector for agent workflows
- CLI and local web demo entrypoints to simulate agent workflow

## Design intent

The project centers on a shared Decision Ledger instead of isolated automation. Each agent produces a pending decision before it takes any action. The ledger stores evidence and reasoning so that a human reviewer can approve or reject the action.

## Data model

```json
{
  "id": "decision-2026-08-08-01",
  "agent": "PR Reviewer Agent",
  "action": "post_review_comment",
  "reasoning": "Potential null dereference in changed code",
  "confidence": 0.89,
  "evidence": [
    "diff: - const x = data.user.name",
    "diff: + const x = data.user?.name"
  ],
  "status": "pending",
  "timestamp": "2026-08-08T00:00:00.000Z"
}
```

## High-level flow

1. An agent ingests relevant source evidence such as a PR diff, issue, commit history, or a test requirement.
2. The agent analyzes the evidence and drafts a pending decision.
3. The decision is appended to the shared Decision Ledger with confidence and evidence.
4. A human reviews the ledger entry and approves or rejects the action.
5. Approved actions may be executed by a downstream workflow; rejected ones are marked and ignored.
6. The dashboard exposes a mode selector so a reviewer can switch between the PR review, changelog, bug triage, and test scaffolding workflows while inspecting the same ledger.

## Why the Decision Ledger matters

This project is intentionally designed to make the human approval loop visible and auditable. Rather than an agent silently acting, the system records exactly what was proposed, why, and on what evidence. That matches the ADLC requirement for transparent, traceable automation.
