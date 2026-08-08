import { describe, expect, it } from 'vitest';
import { generateChangelog } from '../src/agents/changelog-generator';
import { triageIssue } from '../src/agents/bug-triage';
import { scaffoldTests } from '../src/agents/test-scaffolder';

describe('Agent flow', () => {
  it('generates a changelog decision from commit evidence', () => {
    const result = generateChangelog(['feat: add decision ledger', 'fix: guard null payloads']);

    expect(result.decision.status).toBe('pending');
    expect(result.changelogLine).toContain('bug fixes');
  });

  it('triages an issue and assigns severity and labels', () => {
    const result = triageIssue('Production outage caused by failed API token refresh during deployment');

    expect(result.classification.severity).toBe('critical');
    expect(result.classification.labels).toContain('critical');
    expect(result.decision.agent).toBe('Bug Triage Agent');
  });

  it('scaffolds a test plan and keeps the decision pending until review', () => {
    const result = scaffoldTests('Validate that safe user lookups do not throw when a payload is missing.');

    expect(result.decision.agent).toBe('Test Scaffolding Generator Agent');
    expect(result.decision.status).toBe('pending');
    expect(result.testFile).toContain('describe(');
    expect(result.testFile).toContain('missing');
  });
});
