import { createReadStream, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};

function parsePort(argv: string[]): number {
  const idx = argv.indexOf('--port');
  if (idx === -1) return 8080;
  const candidate = Number(argv[idx + 1]);
  return Number.isInteger(candidate) && candidate > 0 && candidate <= 65535 ? candidate : 8080;
}

function resolveSafePath(gameRoot: string, rawUrl: string): string | null {
  const parsed = new URL(rawUrl, 'http://127.0.0.1');
  let pathname = decodeURIComponent(parsed.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const relativePath = pathname.replace(/^\/+/, '');
  const fullPath = resolve(join(gameRoot, normalize(relativePath)));
  if (fullPath !== gameRoot && !fullPath.startsWith(gameRoot + sep)) {
    return null;
  }
  return fullPath;
}

function handleRequest(gameRoot: string, req: IncomingMessage, res: ServerResponse): void {
  let targetPath: string | null;
  try {
    targetPath = resolveSafePath(gameRoot, req.url ?? '/');
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' }).end('Bad request');
    return;
  }

  if (targetPath === null) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' }).end('Forbidden');
    return;
  }

  let fileSize: number;
  try {
    const info = statSync(targetPath);
    if (!info.isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }
    fileSize = info.size;
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }

  const contentType = MIME_TYPES[extname(targetPath).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, {
    'content-type': contentType,
    'content-length': fileSize,
    'cache-control': 'no-store',
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(targetPath).pipe(res);
}

const gameRoot = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const port = parsePort(process.argv.slice(2));

createServer((req, res) => handleRequest(gameRoot, req, res)).listen(port, '127.0.0.1', () => {
  console.log(`Serving game/ at http://127.0.0.1:${port}`);
});
