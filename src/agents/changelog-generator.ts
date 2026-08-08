import { createDecisionEntry, type DecisionEntry } from '../decision-ledger';

export type ChangelogEntry = {
  decision: DecisionEntry;
  changelogLine: string;
};

export function generateChangelog(commits: string[]): ChangelogEntry {
  const summary = commits.join(' ');
  const line = `- Added ${detectFeature(summary)} and improved reliability for developer workflows.`;

  const decision = createDecisionEntry({
    agent: 'Changelog Generator Agent',
    action: 'write_changelog',
    reasoning: 'Generated changelog summary from merged commit activity and project context.',
    confidence: 0.95,
    evidence: commits.length > 0 ? commits : ['commit: chore: initial release scaffolding'],
  });

  return { decision, changelogLine: line };
}

function detectFeature(summary: string): string {
  const lowercase = summary.toLowerCase();

  if (lowercase.includes('fix')) return 'bug fixes';
  if (lowercase.includes('docs')) return 'documentation improvements';
  if (lowercase.includes('feat')) return 'new productivity workflows';
  if (lowercase.includes('security')) return 'security hardening';

  return 'developer experience improvements';
}
