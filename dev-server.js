// Servidor local: archivos estáticos + /api/mayorista (lee .env y .env.local). Uso: node dev-server.js  (puerto 5501)
const http = require('http'), fs = require('fs'), path = require('path');
for (const f of ['.env', '.env.local']) try { for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); } } catch {}
const handler = require('./api/mayorista.js'), configHandler = require('./api/config.js'), eventoHandler = require('./api/evento.js');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/mayorista' || u.pathname === '/api/config') {
    res.status = c => { res.statusCode = c; return res; }; res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    const send = res.send; res.send = t => res.end(t);
    req.query = Object.fromEntries(u.searchParams); return (u.pathname === '/api/config' ? configHandler : handler)(req, res);
  }
  if (u.pathname === '/api/evento') return eventoHandler(req, res);
  let p = path.join(__dirname, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!path.extname(p) && fs.existsSync(p + '.html')) p += '.html';
  if (!p.startsWith(__dirname) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end('404'); }
  res.setHeader('Content-Type', tipos[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(res);
}).listen(5501, () => console.log('http://localhost:5501'));
