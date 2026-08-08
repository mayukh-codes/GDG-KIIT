import fs from 'fs';
import path from 'path';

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
  metadata?: Record<string, string>;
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

export function readLedger(ledgerPath = 'data/decision-ledger.json'): DecisionEntry[] {
  const absolutePath = path.resolve(ledgerPath);

  if (!fs.existsSync(absolutePath)) {
    return [];
  }

  const raw = fs.readFileSync(absolutePath, 'utf8');

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeLedger(entries: DecisionEntry[], ledgerPath = 'data/decision-ledger.json'): DecisionEntry[] {
  const absolutePath = path.resolve(ledgerPath);
  const directory = path.dirname(absolutePath);

  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(absolutePath, JSON.stringify(entries, null, 2));

  return entries;
}

export function appendDecision(entry: DecisionEntry, ledgerPath = 'data/decision-ledger.json'): DecisionEntry[] {
  const ledger = readLedger(ledgerPath);
  return writeLedger([...ledger, entry], ledgerPath);
}
