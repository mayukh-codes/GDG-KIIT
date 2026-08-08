import { appendDecision, reviewDecision } from './decision-ledger';
import { reviewPullRequest } from './agents/pr-reviewer';
import { generateChangelog } from './agents/changelog-generator';
import { triageIssue } from './agents/bug-triage';

function printDemo() {
  const prReview = reviewPullRequest(`
    - const userId = payload.user.id
    + const userId = payload.user?.id
  `);

  const approvedPr = reviewDecision(prReview.decision, 'approved');
  const changelog = generateChangelog(['feat: add decision ledger', 'fix: guard null payloads']);
  const issue = triageIssue('Production outage caused by failed API token refresh during deployment');

  appendDecision(approvedPr);
  appendDecision(changelog.decision);
  appendDecision(issue.decision);

  console.log(JSON.stringify({
    prReview: { decision: approvedPr, suggestion: prReview.suggestion },
    changelog: { decision: changelog.decision, changelogLine: changelog.changelogLine },
    issue: {
      decision: issue.decision,
      classification: issue.classification,
    },
  }, null, 2));
}

if (require.main === module) {
  printDemo();
}
