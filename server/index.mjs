// MAKTECH office tour - tiny dependency-free backend: employee roster (admin editable) + visitor enquiries.
//   node server/index.mjs          (API on :8787, also serves ./dist and /admin if built)
// Admin password: env ADMIN_PASSWORD, otherwise generated once into server/data/admin-password.txt
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(ROOT, 'data');
const DIST = path.join(ROOT, '..', 'dist');
const ADMIN_DIR = path.join(ROOT, 'admin');
const PORT = Number(process.env.PORT || 8787);
fs.mkdirSync(DATA, { recursive: true });

const file = (n) => path.join(DATA, n);
const load = (n, d) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return d; } };
const save = (n, v) => { fs.writeFileSync(file(n) + '.tmp', JSON.stringify(v, null, 2)); fs.renameSync(file(n) + '.tmp', file(n)); };

let password = process.env.ADMIN_PASSWORD;
if (!password) {
  try { password = fs.readFileSync(file('admin-password.txt'), 'utf8').trim(); } catch { /* first run */ }
  if (!password) { password = crypto.randomBytes(9).toString('base64url'); fs.writeFileSync(file('admin-password.txt'), password); }
}
const sessions = new Map(); // token -> expiry
const same = (a, b) => { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const authed = (req) => {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  const exp = sessions.get(t);
  if (!exp || exp < Date.now()) { sessions.delete(t); return false; }
  return true;
};

const clip = (v, n) => String(v ?? '').trim().slice(0, n);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const readBody = (req) => new Promise((ok, no) => {
  let s = ''; req.on('data', (c) => { s += c; if (s.length > 20000) { no(new Error('too large')); req.destroy(); } });
  req.on('end', () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { no(e); } });
});

const rate = new Map(); // ip -> [timestamps] (visitor form + login throttling)
const limited = (ip, key, max, windowMs) => {
  const k = `${key}:${ip}`; const now = Date.now();
  const a = (rate.get(k) || []).filter((t) => now - t < windowMs);
  a.push(now); rate.set(k, a);
  return a.length > max;
};

const employeeOut = (e, pub) => (pub
  ? { id: e.id, seat: e.seat ?? null, name: e.name, title: e.title, department: e.department, roleId: e.roleId, bio: e.bio, bioBn: e.bioBn }
  : e);

async function api(req, res, url) {
  // Behind a reverse proxy (TRUST_PROXY=1) use the client IP the proxy appended (last X-Forwarded-For entry).
  const fwd = process.env.TRUST_PROXY ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() : '';
  const ip = fwd || req.socket.remoteAddress || '';
  const p = url.pathname;
  const m = req.method;

  if (p === '/api/employees' && m === 'GET') {
    return send(res, 200, load('employees.json', []).filter((e) => e.published).map((e) => employeeOut(e, true)));
  }
  if (p === '/api/visitors' && m === 'POST') {
    if (limited(ip, 'visit', 5, 10 * 60 * 1000)) return send(res, 429, { error: 'Too many submissions, please try later.' });
    const b = await readBody(req);
    if (b.consent !== true) return send(res, 400, { error: 'Consent is required.' });
    const rec = { id: crypto.randomUUID(), at: new Date().toISOString(), name: clip(b.name, 120), email: clip(b.email, 160), phone: clip(b.phone, 40), company: clip(b.company, 160), message: clip(b.message, 1500), interest: clip(b.interest, 120), lang: b.lang === 'bn' ? 'bn' : 'en', consent: true, status: 'new' };
    if (!rec.name || (!rec.email && !rec.phone)) return send(res, 400, { error: 'Name and an email or phone are required.' });
    if (rec.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec.email)) return send(res, 400, { error: 'Invalid email.' });
    const all = load('visitors.json', []); all.unshift(rec); save('visitors.json', all);
    return send(res, 201, { ok: true });
  }

  if (p === '/api/admin/login' && m === 'POST') {
    if (limited(ip, 'login', 8, 10 * 60 * 1000)) return send(res, 429, { error: 'Too many attempts.' });
    const b = await readBody(req);
    if (!same(String(b.password ?? ''), password)) return send(res, 401, { error: 'Wrong password.' });
    const token = crypto.randomBytes(24).toString('base64url');
    sessions.set(token, Date.now() + 12 * 3600 * 1000);
    return send(res, 200, { token });
  }

  if (!p.startsWith('/api/admin/')) return send(res, 404, { error: 'Not found' });
  if (!authed(req)) return send(res, 401, { error: 'Unauthorised' });

  if (p === '/api/admin/employees' && m === 'GET') return send(res, 200, load('employees.json', []));
  if (p === '/api/admin/employees' && m === 'POST') {
    const b = await readBody(req);
    const all = load('employees.json', []);
    const e = {
      id: b.id || crypto.randomUUID(), name: clip(b.name, 120), title: clip(b.title, 120), department: clip(b.department, 120),
      roleId: clip(b.roleId, 60), seat: Number.isInteger(b.seat) && b.seat >= 0 ? b.seat : null,
      bio: clip(b.bio, 600), bioBn: clip(b.bioBn, 600), published: b.published === true, updatedAt: new Date().toISOString(),
    };
    if (!e.name) return send(res, 400, { error: 'Name is required.' });
    const i = all.findIndex((x) => x.id === e.id);
    if (i >= 0) all[i] = e; else all.push(e);
    save('employees.json', all);
    return send(res, 200, e);
  }
  const del = p.match(/^\/api\/admin\/(employees|visitors)\/([\w-]+)$/);
  if (del && m === 'DELETE') {
    const f = `${del[1]}.json`; const all = load(f, []);
    save(f, all.filter((x) => x.id !== del[2]));
    return send(res, 200, { ok: true });
  }
  if (p === '/api/admin/visitors' && m === 'GET') return send(res, 200, load('visitors.json', []));
  const st = p.match(/^\/api\/admin\/visitors\/([\w-]+)$/);
  if (st && m === 'PATCH') {
    const b = await readBody(req); const all = load('visitors.json', []);
    const v = all.find((x) => x.id === st[1]); if (!v) return send(res, 404, { error: 'Not found' });
    v.status = ['new', 'contacted', 'closed'].includes(b.status) ? b.status : v.status; save('visitors.json', all);
    return send(res, 200, v);
  }
  if (p === '/api/admin/visitors.csv' && m === 'GET') {
    const q = (s) => `"${String(s ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
    const rows = load('visitors.json', []);
    const csv = ['at,name,email,phone,company,interest,message,lang,status', ...rows.map((r) => [r.at, r.name, r.email, r.phone, r.company, r.interest, r.message, r.lang, r.status].map(q).join(','))].join('\n');
    return send(res, 200, csv, 'text/csv; charset=utf-8');
  }
  return send(res, 404, { error: 'Not found' });
}

function serveStatic(res, base, rel) {
  const full = path.normalize(path.join(base, rel));
  if (!full.startsWith(base)) return send(res, 403, 'Forbidden', 'text/plain');
  let f = full;
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch { return false; }
  if (!fs.existsSync(f)) return false;
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
  return true;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
      if (serveStatic(res, ADMIN_DIR, url.pathname.replace(/^\/admin\/?/, '') || 'index.html')) return;
    }
    if (fs.existsSync(DIST) && serveStatic(res, DIST, url.pathname.slice(1) || 'index.html')) return;
    send(res, 404, 'Not found', 'text/plain');
  } catch (e) {
    send(res, 400, { error: String(e.message || e) });
  }
}).listen(PORT, () => {
  console.log(`MAKTECH API on http://localhost:${PORT}   admin: http://localhost:${PORT}/admin/`);
  console.log(`Admin password: ${process.env.ADMIN_PASSWORD ? '(from ADMIN_PASSWORD)' : `see server/data/admin-password.txt`}`);
});
