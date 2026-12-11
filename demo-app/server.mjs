// A tiny server for the demo app: static files plus two JSON endpoints. No dependencies.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };

const BOOKS = [
  { id: 'b1', title: 'The Moon Fox', age: '3-5', color: '#f4b860' },
  { id: 'b2', title: 'Rain on the Roof', age: '3-5', color: '#7fb7d8' },
  { id: 'b3', title: 'The Lighthouse Keeper', age: '6-8', color: '#e0776b' },
  { id: 'b4', title: 'A Map of Small Things', age: '6-8', color: '#9bc59d' },
  { id: 'b5', title: 'Secrets of the Old Library', age: '9-12', color: '#a38bd6' },
  { id: 'b6', title: 'The Clockmaker’s Apprentice', age: '9-12', color: '#d6a66b' },
];

// The only demo account. Fake on purpose.
const USER = { email: 'reader@example.com', password: 'correct-horse', name: 'Sam' };

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname === '/api/books' && req.method === 'GET') return send(res, 200, BOOKS);

  if (url.pathname === '/api/login' && req.method === 'POST') {
    const { email, password } = await readJson(req);
    if (email === USER.email && password === USER.password) return send(res, 200, { name: USER.name });
    return send(res, 401, { error: 'Email or password is incorrect.' });
  }

  const path = normalize(url.pathname === '/' ? '/index.html' : url.pathname);
  if (path.includes('..')) return send(res, 400, 'Bad path', 'text/plain');
  try {
    const file = await readFile(join(ROOT, path));
    return send(res, 200, file, TYPES[extname(path)] ?? 'application/octet-stream');
  } catch {
    return send(res, 404, 'Not found', 'text/plain');
  }
});

server.listen(PORT, () => console.log(`Story Shelf on http://localhost:${PORT}`));
