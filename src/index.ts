import { createDecisionEntry, reviewDecision } from './decision-ledger';

function printDemo() {
  const entry = createDecisionEntry({
    agent: 'PR Reviewer Agent',
    action: 'post_review_comment',
    reasoning: 'Potential bug: null access on request payload.',
    confidence: 0.91,
    evidence: [
      'diff: - const userId = payload.user.id',
      'diff: + const userId = payload.user?.id',
    ],
  });

  const approved = reviewDecision(entry, 'approved');
  console.log(JSON.stringify({ entry, approved }, null, 2));
}

if (require.main === module) {
  printDemo();
}
