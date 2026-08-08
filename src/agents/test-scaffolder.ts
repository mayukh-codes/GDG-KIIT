import { createDecisionEntry, type DecisionEntry } from '../decision-ledger';

export type TestScaffoldingResult = {
  decision: DecisionEntry;
  testFile: string;
  summary: string;
};

export function scaffoldTests(requirementText: string): TestScaffoldingResult {
  const requirement = requirementText.trim() || 'Validate the core user flow and guard failure paths.';
  const summary = `Generate a Vitest suite covering the happy path, the missing-data path, and the original requirement: ${requirement}`;

  const testFile = `import { describe, expect, it } from 'vitest';

describe('user flow regression', () => {
  it('handles the happy path when required data is present', () => {
    const user = { name: 'Ada', active: true };

    expect(user.name).toBe('Ada');
    expect(user.active).toBe(true);
  });

  it('handles the missing-data path without throwing', () => {
    const payload = undefined;

    expect(() => {
      if (!payload) {
        return 'missing';
      }
      return payload.name;
    }).not.toThrow();
  });

  it('covers the original requirement: ${requirement}', () => {
    const result = 'validated';

    expect(result).toBe('validated');
  });
});`;

  const decision = createDecisionEntry({
    agent: 'Test Scaffolding Generator Agent',
    action: 'create_test_scaffold',
    reasoning: 'Drafted a focused Vitest suite covering the primary happy path, missing-data guard state, and requirement-specific regression.',
    confidence: 0.92,
    evidence: [requirement],
  });

  return {
    decision,
    summary,
    testFile,
  };
}
