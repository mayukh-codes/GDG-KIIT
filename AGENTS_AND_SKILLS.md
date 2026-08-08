# AGENTS_AND_SKILLS.md

## Custom Agent: PR Reviewer Agent

Location: `src/agents/pr-reviewer.ts`

Purpose: review a pull request diff, identify likely bugs or quality issues, and propose a human-approved review comment.

## Custom Agent: Changelog Generator Agent

Location: `src/agents/changelog-generator.ts`

Purpose: summarize merge commits into a changelog entry and record the planned change in the Decision Ledger.

## Custom Agent: Bug Triage Agent

Location: `src/agents/bug-triage.ts`

Purpose: classify GitHub issue reports, estimate severity, and suggest owners/labels with evidence-backed reasoning.

## Custom Agent: Test Scaffolding Generator Agent

Location: `src/agents/test-scaffolder.ts`

Purpose: draft a focused Vitest suite from a requirement statement, covering the happy path, failure handling, and regression coverage before human approval.

## Custom Skill: Decision Ledger Skill

Location: `src/skills/decision-ledger.ts`

Purpose: centralize the logic for creating and approving ledger entries, a reusable tool for all agents.

## Custom Skill: Evidence Extractor Skill

Location: `src/skills/evidence-extractor.ts`

Purpose: extract exact snippets from diffs, commit messages, or issue text that support agent decisions.
