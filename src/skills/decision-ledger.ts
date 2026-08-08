export type DecisionStatus = 'pending' | 'approved' | 'rejected';

export type DecisionEntry = {
  id: string;
  agent: string;
  action: string;
  reasoning: string;
  confidence: number;
  evidence: string[];
  status: DecisionStatus;
  timestamp: string;
  reviewedBy?: string;
};

export type CreateDecisionInput = {
  agent: string;
  action: string;
  reasoning: string;
  confidence: number;
  evidence: string[];
};

export function createDecisionEntry(input: CreateDecisionInput): DecisionEntry {
  return {
    id: `decision-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    agent: input.agent,
    action: input.action,
    reasoning: input.reasoning,
    confidence: Number(input.confidence.toFixed(2)),
    evidence: input.evidence,
    status: 'pending',
    timestamp: new Date().toISOString(),
  };
}

export function reviewDecision(entry: DecisionEntry, decision: 'approved' | 'rejected'): DecisionEntry {
  return {
    ...entry,
    status: decision,
    reviewedBy: 'human',
    timestamp: new Date().toISOString(),
  };
}
