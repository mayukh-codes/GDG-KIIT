import { describe, expect, it } from 'vitest';
import { generateChangelog } from '../src/agents/changelog-generator';
import { triageIssue } from '../src/agents/bug-triage';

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
});
