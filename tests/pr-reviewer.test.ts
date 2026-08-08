import { describe, expect, it } from 'vitest';
import { reviewPullRequest } from '../src/agents/pr-reviewer';

describe('PR Reviewer Agent', () => {
  it('creates a pending decision and a concrete reviewer suggestion from a diff', () => {
    const diff = `
      - const userId = payload.user.id
      + const userId = payload.user?.id
    `;

    const result = reviewPullRequest(diff);

    expect(result.decision.status).toBe('pending');
    expect(result.decision.agent).toBe('PR Reviewer Agent');
    expect(result.suggestion.toLowerCase()).toContain('null');
  });
});
