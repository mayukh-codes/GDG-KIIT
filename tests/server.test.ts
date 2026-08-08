import { describe, expect, it } from 'vitest';
import { createHttpServer } from '../src/server';

describe('local deployment server', () => {
  it('serves health and ledger endpoints', async () => {
    const server = createHttpServer(0);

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
    expect(ledger.length).toBeGreaterThan(0);

    const pageResponse = await fetch(`http://localhost:${port}/`);
    expect(pageResponse.status).toBe(200);
    const html = await pageResponse.text();
    expect(html).toContain("fetch('/api/ledger')");
    expect(html).toContain('mode-selector');

    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  });
});
