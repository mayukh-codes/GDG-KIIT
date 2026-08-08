import http from 'http';
import fs from 'fs';
import path from 'path';
import { createDecisionEntry, readLedger, writeLedger, appendDecision, reviewDecision, type DecisionEntry } from './decision-ledger';
import { fetchPullRequestDiff, postPullRequestComment } from './core/github';
import { summarizeDiff } from './core/llm';
import { generateChangelog } from './agents/changelog-generator';
import { triageIssue } from './agents/bug-triage';
import { scaffoldTests } from './agents/test-scaffolder';

function parseJsonBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];

    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }

      try {
        const body = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });

    req.on('error', reject);
  });
}

async function sendJson(res: http.ServerResponse, status: number, payload: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

async function sendError(res: http.ServerResponse, status: number, message: string) {
  sendJson(res, status, { error: message });
}

export interface ServerOptions {
  ledgerPath?: string;
  publicDir?: string;
}

export function createHttpServer(options: ServerOptions = {}) {
  const rootDir = path.resolve(__dirname, '..');
  const ledgerPath = options.ledgerPath
    ? path.resolve(options.ledgerPath)
    : path.join(rootDir, 'data', 'decision-ledger.json');
  const publicDir = options.publicDir
    ? path.resolve(options.publicDir)
    : path.join(rootDir, 'public');

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');

    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'devsuite' }));
      return;
    }

    if (url.pathname === '/api/ledger' && req.method === 'GET') {
      const ledger = fs.existsSync(ledgerPath)
        ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8'))
        : [];

      await sendJson(res, 200, ledger);
      return;
    }

    if (url.pathname === '/api/pr-review' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const repo = String(body.repo || '').trim();
        const pullNumber = Number(body.pullNumber);

        if (!repo || !repo.includes('/') || Number.isNaN(pullNumber) || pullNumber <= 0) {
          await sendError(res, 400, 'Invalid repository or PR number. Use owner/repo and a numeric PR number.');
          return;
        }

        const [owner, repoName] = repo.split('/');
        const diffText = await fetchPullRequestDiff(owner, repoName, pullNumber);
        const reasoning = await summarizeDiff(diffText);
        const evidence = diffText
          .split('\n')
          .filter((line) => line.startsWith('+') || line.startsWith('-'))
          .slice(0, 6)
          .map((line) => line.trim());

        const decision = createDecisionEntry({
          agent: 'PR Reviewer Agent',
          action: 'post_review_comment',
          reasoning,
          confidence: 0.9,
          evidence: evidence.length ? evidence : ['diff: unable to extract evidence'],
        }) as DecisionEntry & { metadata: Record<string, string> };

        decision.metadata = {
          owner,
          repo: repoName,
          pullNumber: String(pullNumber),
        };

        appendDecision(decision, ledgerPath);
        await sendJson(res, 201, decision);
      } catch (error: unknown) {
        await sendError(res, 500, (error as Error).message || 'Unable to process PR review.');
      }

      return;
    }

    if (url.pathname === '/api/changelog' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const commits = Array.isArray(body.commits) ? body.commits.map(String).filter(Boolean) : [];

        if (!commits.length) {
          await sendError(res, 400, 'Please provide an array of commit messages.');
          return;
        }

        const result = generateChangelog(commits);
        appendDecision(result.decision, ledgerPath);
        await sendJson(res, 201, result);
      } catch (error: unknown) {
        await sendError(res, 500, (error as Error).message || 'Unable to generate changelog decision.');
      }

      return;
    }

    if (url.pathname === '/api/bug-triage' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const description = String(body.description || '').trim();

        if (!description) {
          await sendError(res, 400, 'Please provide a bug description.');
          return;
        }

        const result = triageIssue(description);
        appendDecision(result.decision, ledgerPath);
        await sendJson(res, 201, result);
      } catch (error: unknown) {
        await sendError(res, 500, (error as Error).message || 'Unable to triage bug.');
      }

      return;
    }

    if (url.pathname === '/api/test-scaffold' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const requirement = String(body.requirement || '').trim();

        if (!requirement) {
          await sendError(res, 400, 'Please provide a test requirement.');
          return;
        }

        const result = scaffoldTests(requirement);
        appendDecision(result.decision, ledgerPath);
        await sendJson(res, 201, result);
      } catch (error: unknown) {
        await sendError(res, 500, (error as Error).message || 'Unable to generate test scaffold decision.');
      }

      return;
    }

    if (url.pathname.startsWith('/api/ledger/') && url.pathname.endsWith('/review') && req.method === 'POST') {
      try {
        const id = url.pathname.replace('/api/ledger/', '').replace('/review', '');
        const body = await parseJsonBody(req);
        const status = String(body.status || '').toLowerCase();

        if (status !== 'approved' && status !== 'rejected') {
          await sendError(res, 400, 'Review status must be approved or rejected.');
          return;
        }

        const ledger = readLedger(ledgerPath);
        const index = ledger.findIndex((entry) => entry.id === id);
        if (index === -1) {
          await sendError(res, 404, 'Decision entry not found.');
          return;
        }

        const existingEntry = ledger[index];
        const updatedEntry = reviewDecision(existingEntry, status as 'approved' | 'rejected');
        ledger[index] = updatedEntry;

        if (status === 'approved' && existingEntry.agent === 'PR Reviewer Agent' && existingEntry.action === 'post_review_comment') {
          const metadata = (existingEntry as any).metadata as Record<string, string> | undefined;
          if (!metadata?.owner || !metadata?.repo || !metadata?.pullNumber) {
            await sendError(res, 400, 'Missing PR metadata for approval action.');
            return;
          }

          await postPullRequestComment(
            metadata.owner,
            metadata.repo,
            Number(metadata.pullNumber),
            `AI PR review suggestion:\n\n${existingEntry.reasoning}\n\nEvidence:\n${existingEntry.evidence.join('\n')}`,
          );
        }

        writeLedger(ledger, ledgerPath);
        await sendJson(res, 200, updatedEntry);
      } catch (error: unknown) {
        await sendError(res, 500, (error as Error).message || 'Unable to update review status.');
      }

      return;
    }

    const requestedFile = url.pathname === '/' ? 'ledger-viewer.html' : url.pathname.replace(/^\//, '');
    const filePath = path.join(publicDir, requestedFile);

    if (!filePath.startsWith(publicDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }

    const extension = path.extname(filePath);
    const mimeTypes: Record<string, string> = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
    };

    res.writeHead(200, { 'Content-Type': mimeTypes[extension] || 'text/plain; charset=utf-8' });
    res.end(fs.readFileSync(filePath));
  });

  return server;
}

export function startServer(port = 3000) {
  let currentPort = port;

  const listenOnPort = () => {
      const server = createHttpServer();

      server.once('error', (error: Error & { code?: string }) => {
        if (error.code === 'EADDRINUSE') {
          const fallbackPort = currentPort + 1;
          console.warn(`Port ${currentPort} is already in use. Retrying on http://localhost:${fallbackPort}`);
          currentPort = fallbackPort;
          setTimeout(listenOnPort, 0);
      }

      console.error('DevSuite server error:', error.message);
    });

    return server.listen(currentPort, () => {
      console.log(`DevSuite local deployment is running on http://localhost:${currentPort}`);
    });
  };

  return listenOnPort();
}

if (require.main === module) {
  startServer(3000);
}
