import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { createHttpServer } from '../src/server';

describe('local deployment server', () => {
  async function createTempLedger() {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devsuite-test-'));
    const ledgerPath = path.join(tempDir, 'decision-ledger.json');
    fs.writeFileSync(ledgerPath, JSON.stringify([], null, 2));
    return ledgerPath;
  }

  async function closeServer(server: any) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  }

  it('serves health and ledger endpoints', async () => {
    const ledgerPath = await createTempLedger();
    const server = createHttpServer({ ledgerPath, publicDir: path.join(__dirname, '..', 'public') });

    await new Promise<void>((resolve) => {
      server.listen(0, resolve);
    });

    const { port } = server.address() as { port: number };

    const healthResponse = await fetch(`http://localhost:${port}/health`);
    expect(healthResponse.status).toBe(200);
    expect(await healthResponse.text()).toContain('ok');

    const ledgerResponse = await fetch(`http://localhost:${port}/api/ledger`);
    expect(ledgerResponse.status).toBe(200);

    const ledger = await ledgerResponse.json();
    expect(Array.isArray(ledger)).toBe(true);
    expect(ledger.length).toBe(0);

    const pageResponse = await fetch(`http://localhost:${port}/`);
    expect(pageResponse.status).toBe(200);
    const html = await pageResponse.text();
    expect(html).toContain("fetch('/api/ledger')");
    expect(html).toContain('mode-selector');

    await closeServer(server);
  });

  it('supports changelog, bug triage, and test scaffold endpoints', async () => {
    const ledgerPath = await createTempLedger();
    const server = createHttpServer({ ledgerPath, publicDir: path.join(__dirname, '..', 'public') });

    await new Promise<void>((resolve) => {
      server.listen(0, resolve);
    });

    const { port } = server.address() as { port: number };

    const changelogResponse = await fetch(`http://localhost:${port}/api/changelog`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commits: ['feat: add widget', 'fix: resolve navigation crash'] }),
    });
    expect(changelogResponse.status).toBe(201);
    expect((await changelogResponse.json()).decision.agent).toBe('Changelog Generator Agent');

    const bugResponse = await fetch(`http://localhost:${port}/api/bug-triage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'App fails to save settings after latest deploy.' }),
    });
    expect(bugResponse.status).toBe(201);
    expect((await bugResponse.json()).decision.agent).toBe('Bug Triage Agent');

    const testResponse = await fetch(`http://localhost:${port}/api/test-scaffold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requirement: 'Verify login does not hang on timeout.' }),
    });
    expect(testResponse.status).toBe(201);
    expect((await testResponse.json()).decision.agent).toBe('Test Scaffolding Generator Agent');

    await closeServer(server);
  });
});
