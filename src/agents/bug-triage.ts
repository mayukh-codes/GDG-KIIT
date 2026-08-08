import { createDecisionEntry, type DecisionEntry } from '../decision-ledger';

export type TriageResult = {
  decision: DecisionEntry;
  classification: {
    severity: 'low' | 'medium' | 'high' | 'critical';
    labels: string[];
    suggestedOwner: string;
  };
};

export function triageIssue(issueText: string): TriageResult {
  const lower = issueText.toLowerCase();
  const isCritical = lower.includes('data loss') || lower.includes('security') || lower.includes('prod') || lower.includes('outage');
  const isHigh = lower.includes('failed') || lower.includes('error') || lower.includes('deploy') || lower.includes('crash');

  const severity: 'low' | 'medium' | 'high' | 'critical' = isCritical
    ? 'critical'
    : isHigh
      ? 'high'
      : lower.includes('warning')
        ? 'medium'
        : 'low';

  const labels = ['needs-triage'];
  if (severity === 'critical') labels.push('critical', 'security');
  if (severity === 'high') labels.push('priority', 'bug');
  if (lower.includes('ui')) labels.push('frontend');
  if (lower.includes('api')) labels.push('backend');

  const decision = createDecisionEntry({
    agent: 'Bug Triage Agent',
    action: 'apply_issue_labels',
    reasoning: `Issue classified as ${severity} severity based on issue text and operational impact.`,
    confidence: 0.88,
    evidence: [issueText],
  });

  return {
    decision,
    classification: {
      severity,
      labels: Array.from(new Set(labels)),
      suggestedOwner: severity === 'critical' ? 'platform-lead' : severity === 'high' ? 'engineering-lead' : 'team-owner',
    },
  };
}
