// Serves the static export (dist/) and api/ the way Vercel does: clean URLs plus vercel.json's redirects and rewrites.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { dispatch } from '../api/_lib/router';

type Rule = { source: string; destination: string; has?: unknown };
const { redirects, rewrites } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { redirects: Rule[]; rewrites: Rule[] };
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.pdf': 'application/pdf' };
const file = (path: string) => ['', '.html', '/index.html'].map((end) => join('dist', normalize(path) + end)).find((f) => existsSync(f) && statSync(f).isFile());
const matches = (source: string, path: string) => new RegExp(`^${source.replace(/:\w+/g, '[^/]+')}$`).test(path);
const body = async (req: IncomingMessage) => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return Buffer.concat(chunks);
};

createServer(async (req, res) => {
  const { pathname, search, searchParams } = new URL(req.url!, 'http://localhost:3000');
  if (pathname.startsWith('/api/')) {
    searchParams.set('__path', pathname.slice(5));
    const headers = Object.entries(req.headers).map(([k, v]): [string, string] => [k, String(v)]);
    const answer = await dispatch(new Request(`http://localhost:3000/api?${searchParams}`, { method: req.method, headers, body: req.method === 'GET' ? undefined : await body(req) }));
    return res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
  }
  const path = decodeURIComponent(pathname);
  const redirect = redirects.find((r) => !r.has && r.source === path);
  if (redirect) return res.writeHead(307, { Location: redirect.destination + search }).end();
  const found = file(path) ?? file(rewrites.find((r) => matches(r.source, path))?.destination ?? '/missing');
  if (!found) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[extname(found)] ?? 'application/octet-stream' });
  createReadStream(found).pipe(res);
}).listen(3000);
