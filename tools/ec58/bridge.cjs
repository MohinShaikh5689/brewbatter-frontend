const http = require('node:http');
const { execFile } = require('node:child_process');
const path = require('node:path');
const origins = new Set(['http://localhost:5173', 'http://127.0.0.1:5173']);
let busy = false;
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  const reply = status => { res.writeHead(status); res.end(); };
  if (req.headers.host !== '127.0.0.1:17858' || !origins.has(origin) || req.url !== '/receipt') return reply(403);
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return reply(204);
  if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') return reply(400);
  let text;
  try {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 65536) return reply(413);
    }
    text = JSON.parse(body).text;
    if (typeof text !== 'string' || !text || text.length > 32000 || /[^ -~\n]/.test(text)) return reply(400);
  } catch { return reply(400); }
  if (busy) return reply(409);
  busy = true;
  const writer = execFile(path.join(__dirname, 'ReceiptWriter.exe'), [], { windowsHide: true, timeout: 15000 }, error => {
    busy = false;
    console.log(new Date().toLocaleTimeString(), error ? 'USB write failed' : 'Sent to EC58');
    reply(error ? 502 : 204);
  });
  writer.stdin.on('error', () => writer.kill());
  writer.stdin.end(text);
});
server.on('error', err => { console.error(err.code === 'EADDRINUSE' ? 'Printer bridge is already running or port is busy.' : err.message); process.exitCode = 1; });
server.listen(17858, '127.0.0.1', () => console.log('BrewBatter EC58 ready. Keep this window open while taking orders.'));
