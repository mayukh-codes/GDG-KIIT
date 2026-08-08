import { describe, expect, it } from 'vitest';
import { createDecisionEntry, reviewDecision } from '../src/decision-ledger';

describe('Decision Ledger', () => {
  it('creates a pending decision with a confidence score and evidence', () => {
    const entry = createDecisionEntry({
      agent: 'PR Reviewer Agent',
      action: 'post_review_comment',
      reasoning: 'Possible null dereference in request parsing.',
      confidence: 0.87,
      evidence: ['diff: - const id = request.body.id', 'diff: + const id = request.body?.id'],
    });

    expect(entry.status).toBe('pending');
    expect(entry.confidence).toBeGreaterThanOrEqual(0.8);
    expect(entry.evidence).toHaveLength(2);
    expect(entry.agent).toBe('PR Reviewer Agent');
  });

  it('approves a low-risk decision and reflects the update', () => {
    const entry = createDecisionEntry({
      agent: 'Changelog Generator Agent',
      action: 'write_changelog',
      reasoning: 'Docs update and test fix are user-visible improvements.',
      confidence: 0.96,
      evidence: ['commit: fix(user): update error copy'],
    });

    const approved = reviewDecision(entry, 'approved');
    expect(approved.status).toBe('approved');
    expect(approved.reviewedBy).toBe('human');
  });
});
