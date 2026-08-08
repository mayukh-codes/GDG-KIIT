import http from 'http';
import fs from 'fs';
import path from 'path';

export function createHttpServer(port = 3000) {
  void port;

  const rootDir = path.resolve(__dirname, '..');
  const ledgerPath = path.join(rootDir, 'data', 'decision-ledger.json');
  const publicDir = path.join(rootDir, 'public');

  const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');

    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', service: 'devsuite' }));
      return;
    }

    if (url.pathname === '/api/ledger') {
      const ledger = fs.existsSync(ledgerPath)
        ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8'))
        : [];

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(ledger));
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
    const server = createHttpServer(currentPort);

    server.once('error', (error: Error & { code?: string }) => {
      if (error.code === 'EADDRINUSE') {
        const fallbackPort = currentPort + 1;
        console.warn(`Port ${currentPort} is already in use. Retrying on http://localhost:${fallbackPort}`);
        currentPort = fallbackPort;
        globalThis.setImmediate(listenOnPort);
        return;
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
