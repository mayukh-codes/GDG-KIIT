import { createDecisionEntry, type DecisionEntry } from '../decision-ledger';
import { extractEvidenceFromText } from '../skills/evidence-extractor';

export type ReviewResult = {
  decision: DecisionEntry;
  suggestion: string;
};

export function reviewPullRequest(diffText: string): ReviewResult {
  const evidence = extractEvidenceFromText(diffText);
  const suggestion = extractLikelyIssue(diffText);

  const decision = createDecisionEntry({
    agent: 'PR Reviewer Agent',
    action: 'post_review_comment',
    reasoning: suggestion,
    confidence: 0.9,
    evidence,
  });

  return {
    decision,
    suggestion,
  };
}

function extractLikelyIssue(diffText: string): string {
  const lower = diffText.toLowerCase();

  if (lower.includes('null') || lower.includes('undefined') || lower.includes('?.') || lower.includes('body.user')) {
    return 'Potential null access or unsafe payload handling detected in the changed code.';
  }

  if (lower.includes('token') || lower.includes('secret') || lower.includes('api key')) {
    return 'Sensitive value handling should be reviewed for exposure or insecure storage.';
  }

  if (lower.includes('fetch(') || lower.includes('axios') || lower.includes('http')) {
    return 'External API call should be validated for errors, retries, and response handling.';
  }

  return 'Changed code should be checked for correctness, maintainability, and edge-case handling.';
}
