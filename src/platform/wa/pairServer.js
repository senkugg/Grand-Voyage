// The pairing page — the owner's requested flow, and the answer to "pairing could never work".
//
// WHAT IT IS: a tiny HTTP server on the same service as the bot. The owner opens one private URL in a
// browser on their PC, the page shows a QR code, and they scan it with the phone holding the number
// they want to link. The moment WhatsApp confirms, the page says LINKED and the bot is live. Nothing
// is installed on the PC, nothing is typed into a terminal, and there is no race against a code
// printed in a log that scrolls away.
//
// WHY IT MUST STREAM: the QR ROTATES. WhatsApp re-issues a fresh payload roughly every 20 seconds and
// the first one expires in about 60s, so a page that renders the QR once shows a dead image before the
// owner gets their phone. This page therefore pushes every new payload over Server-Sent Events and
// repaints, with a visible countdown so a stale code is never mistaken for a live one.
//
// WHY IT CARRIES BOTH ROUTES: the owner reports pairing codes have never worked for them. So the QR is
// primary and the 8-character code is a button on the same page, not a separate mechanism. Neither
// route is the only way in.
//
// SECURITY, because the QR is a credential — anyone who scans it links a device to this account:
//   - every endpoint except /health requires ?key=PAIR_KEY, compared in constant time
//   - a wrong key gets 404, not 403, so the endpoint is not even confirmed to exist
//   - the QR payload is never logged, never put in an error message, never leaves this process except
//     to the authenticated page
//   - once the session is linked the QR is withdrawn and the page stops offering it
//   - /health is unauthenticated on purpose: it is the pinger target that keeps a free Render service
//     from spinning down, and it must return 200 with no secrets and no work
//
// Leaf module: no src/index.js, no Discord.

import http from 'node:http';
import crypto from 'node:crypto';
import { URL } from 'node:url';
import QRCode from 'qrcode';

const PAGE_TITLE = 'Grand Voyage — link WhatsApp';

function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (ba.length !== bb.length) return false; // length is not secret here; the key length is fixed
  return crypto.timingSafeEqual(ba, bb);
}

/** Render a QR payload to a self-contained data URI. Inline, so the page needs no CDN and no JS libs. */
async function qrDataUri(payload) {
  const svg = await QRCode.toString(String(payload), { type: 'svg', margin: 1, width: 320, errorCorrectionLevel: 'M' });
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
}

const html = (bodyScript) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${PAGE_TITLE}</title>
<style>
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:#0e1116;color:#e6e6e6;font:16px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;padding:24px}
.wrap{max-width:640px;margin:0 auto}
h1{font-size:20px;margin:0 0 4px;letter-spacing:.2px}
.sub{color:#9aa4b2;font-size:14px;margin:0 0 20px}
.card{background:#161b22;border:1px solid #232a33;border-radius:14px;padding:20px;margin-bottom:16px}
.qrbox{background:#fff;border-radius:12px;padding:14px;width:288px;height:288px;margin:0 auto;display:flex;align-items:center;justify-content:center}
.qrbox img{width:260px;height:260px;display:block}
.status{margin-top:14px;text-align:center;font-weight:600;min-height:24px}
.ok{color:#3fb950}.wait{color:#d29922}.bad{color:#f85149}
.age{text-align:center;color:#9aa4b2;font-size:13px;margin-top:6px}
ol{margin:0;padding-left:20px}li{margin-bottom:7px}
code{background:#0e1116;border:1px solid #232a33;border-radius:5px;padding:1px 6px;font-size:14px}
button{background:#238636;color:#fff;border:0;border-radius:8px;padding:10px 16px;font-size:15px;font-weight:600;cursor:pointer}
button.sec{background:#21262d;border:1px solid #30363d}
button:disabled{opacity:.5;cursor:default}
input{background:#0e1116;border:1px solid #30363d;border-radius:8px;padding:10px 12px;color:#e6e6e6;font-size:16px;width:220px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px}
.code{font-size:30px;font-weight:700;letter-spacing:3px;text-align:center;margin:12px 0;color:#3fb950}
.demo{background:#4d2d00;border:1px solid #9e6a03;color:#ffd8a8;border-radius:10px;padding:10px 14px;font-size:14px;margin-bottom:16px}
.hide{display:none}
small{color:#9aa4b2}
</style></head><body><div class="wrap">
<h1>${PAGE_TITLE}</h1>
<p class="sub">Scan with the phone that holds the number you want the bot to use.</p>
<div id="demo" class="demo hide"><b>Demo mode.</b> No WhatsApp session is attached to this server, so the
code below is a placeholder and scanning it will not link anything. It exists to prove the page paints
and refreshes.</div>
<div class="card">
  <div class="qrbox"><img id="qr" alt="QR code"></div>
  <div id="status" class="status wait">Connecting…</div>
  <div id="age" class="age"></div>
</div>
<div class="card">
  <b>On the phone</b>
  <ol style="margin-top:10px">
    <li>Open <b>WhatsApp</b> &rarr; <b>Settings</b></li>
    <li><b>Linked Devices</b> &rarr; <b>Link a Device</b></li>
    <li>Point the camera at the code above</li>
    <li>Wait for this page to say <span class="ok">LINKED</span>. Leave it open — the code refreshes itself.</li>
  </ol>
</div>
<div class="card">
  <b>Camera not working?</b> <small>Use an 8-character code instead.</small>
  <div class="row">
    <input id="num" type="tel" inputmode="tel" placeholder="+234…" autocomplete="tel">
    <button id="getCode" class="sec">Get a code</button>
  </div>
  <div id="codeOut" class="code hide"></div>
  <div id="codeErr" class="status bad hide"></div>
  <small id="codeHelp" class="hide">WhatsApp &rarr; Settings &rarr; Linked Devices &rarr; Link a Device &rarr;
    <b>Link with phone number instead</b> &rarr; type the code.</small>
</div>
<p><small>Keep this page open until it says LINKED. Once linked, the session is stored and survives
restarts — this page is needed once, not every deploy.</small></p>
</div>
<script>${bodyScript}</script>
</body></html>`;

// Page script: subscribe to the stream, repaint the QR, count its age, and fetch a code on demand.
const client = `
var at=Date.now(), timer=null;
function setStatus(t,cls){var e=document.getElementById('status');e.textContent=t;e.className='status '+cls;}
function paint(uri,demo){
  var img=document.getElementById('qr'); img.src=uri;
  document.getElementById('demo').className = demo ? 'demo' : 'demo hide';
  at=Date.now();
  if(timer) clearInterval(timer);
  timer=setInterval(function(){
    var s=Math.round((Date.now()-at)/1000);
    document.getElementById('age').textContent = 'code age '+s+'s — it refreshes itself every ~20s';
  },1000);
}
var lastOk=Date.now();
function handle(d){
    if(d.state==='open'){ setStatus('LINKED — the bot is live','ok'); document.getElementById('age').textContent='';
      var img=document.getElementById('qr'); img.style.opacity=.25; return; }
    if(d.state==='fatal'){ setStatus('Cannot link: '+(d.fatal||'session rejected')+' — see the server log','bad'); return; }
    if(d.qr){ setStatus('Waiting for you to scan…','wait'); paint(d.qr, !!d.demo); }
    else setStatus('Connecting…','wait');
}
function tick(){
  fetch('/pair/snap'+location.search).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(d){ lastOk=Date.now(); handle(d); })
    .catch(function(){ if(Date.now()-lastOk>15000) setStatus('Lost the page connection — retrying…','bad'); });
}
function start(){ tick(); setInterval(tick,4000); }
document.getElementById('getCode').onclick=async function(){
  var n=document.getElementById('num').value.trim();
  var out=document.getElementById('codeOut'), err=document.getElementById('codeErr'), help=document.getElementById('codeHelp');
  out.className='code hide'; err.className='status bad hide';
  if(!n){ err.textContent='Type the phone number first, with its country code.'; err.className='status bad'; return; }
  this.disabled=true;
  try{
    var r=await fetch('/pair/code'+location.search,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({number:n})});
    var j=await r.json();
    if(!r.ok||j.error){ err.textContent=j.error||('request failed ('+r.status+')'); err.className='status bad'; }
    else { out.textContent=j.code; out.className='code'; help.className=''; }
  }catch(e){ err.textContent='could not reach the server'; err.className='status bad'; }
  this.disabled=false;
};
start();
`;

/**
 * @param {object} opts
 * @param {object|null} opts.session  The wrapper from openSession(). May be null for demo mode.
 * @param {string} opts.key           PAIR_KEY. Required unless opts.demo is set.
 * @param {boolean} [opts.demo]       Serve a placeholder QR with no session attached, to prove the page.
 * @param {function} [opts.log]
 */
export function createPairServer(opts = {}) {
  const log = opts.log || ((m) => console.log(m));
  // Mutable: src/wa.js starts the pairing server BEFORE openSession() resolves (so /health and /pair
  // are live while WhatsApp is connecting), then hands over the live session via attach().
  let session = opts.session || null;
  const KEY = String(opts.key || '');
  const healthExtra = typeof opts.healthExtra === 'function' ? opts.healthExtra : null;
  const demo = !!opts.demo;
  if (!KEY && !demo) throw new Error('PAIR_KEY is required (a pairing page with no key hands out your WhatsApp session)');
  if (KEY && KEY.length < 16) throw new Error('PAIR_KEY must be at least 16 characters; generate one with: node -e "console.log(require(\'crypto\').randomBytes(24).toString(\'base64url\'))"');

  const sseClients = new Set();
  let demoTick = null;

  const authed = (u) => demo ? true : timingSafeEqualStr(u.searchParams.get('key') || '', KEY);

  const snapPayload = async (extra) => {
    let qrUri = null;
    const payload = session ? session.qr : (demo ? demoPayload() : null);
    if (payload) { try { qrUri = await qrDataUri(payload); } catch (e) { log('[pair] QR render failed: ' + ((e && e.message) || e)); } }
    return {
      state: session ? session.state : (demo ? 'awaiting-pair' : 'connecting'),
      qr: qrUri,
      demo: demo && !session,
      fatal: session ? session.fatal : null,
      registered: session ? !!session.registered : false,
      ...(extra || {}),
    };
  };

  const broadcast = async (extra) => {
    const data = JSON.stringify(await snapPayload(extra));
    for (const res of sseClients) { try { res.write('data: ' + data + '\n\n'); } catch (e) { sseClients.delete(res); } }
  };

  // Demo mode rotates a placeholder every 20s, exactly like the real thing, so the repaint path is
  // genuinely exercised rather than merely asserted.
  const demoPayload = () => 'https://wa.me/settings/linked_devices#DEMO' + Math.floor(Date.now() / 20000) + ',placeholder,placeholder,placeholder,0';

  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost');
    const p = u.pathname.replace(/\/+$/, '') || '/';

    // Unauthenticated on purpose: this is the pinger target that keeps a free Render web service from
    // spinning down after 15 idle minutes. It must be cheap and secret-free.
    if (p === '/health' || p === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
      res.end('ok ' + new Date().toISOString() + ' state=' + (session ? session.state : (demo ? 'demo' : 'no-session'))
        + (session ? ' reg=' + (!!session.registered) + ' fatal=' + (session.fatal || 'none') : '')
        + ' build=' + String(process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7)
        + (healthExtra ? ' ' + healthExtra() : '') + '\n');
      return;
    }

    if (p === '/' ) {
      // In demo mode there is no key to protect, so land the visitor straight on the page — otherwise
      // a preview or a first click shows a text stub and the owner cannot see what was built.
      if (demo) { res.writeHead(302, { Location: '/pair' }); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('Grand Voyage is running. The pairing page is at /pair?key=YOUR_PAIR_KEY\n');
      return;
    }

    if (p !== '/pair' && p !== '/pair/stream' && p !== '/pair/snap' && p !== '/pair/code') { res.writeHead(404); res.end('not found\n'); return; }
    // 404 rather than 403 on a bad key: do not even confirm that a pairing endpoint exists.
    if (!authed(u)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('not found\n'); return; }

    if (p === '/pair' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html(client));
      return;
    }

    // Short-lived snapshot for the page's poll loop. A long-lived event stream is at the mercy of any
    // edge proxy that buffers response bodies: on the hosted path the entire stream arrived as ONE
    // LUMP at disconnect (proved with a timestamped capture — three 20s-apart heartbeats landing at
    // the same instant), so browsers sat on the first QR until WhatsApp expired it (~60s) and never
    // saw the LINKED state at all. A small JSON response completes instantly and cannot be held.
    if (p === '/pair/snap' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(await snapPayload()));
      return;
    }

    if (p === '/pair/stream' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 3000\n\n');
      sseClients.add(res);
      await broadcast();
      const beat = setInterval(() => { try { res.write(': beat\n\n'); } catch (e) { /* closed below */ } }, 20000);
      req.on('close', () => { clearInterval(beat); sseClients.delete(res); });
      return;
    }

    if (p === '/pair/code' && req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 2000) req.destroy(); });
      req.on('end', async () => {
        const json = (t) => { res.writeHead(t.code ? 200 : 400, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(t)); };
        if (!session) return json({ error: demo ? 'demo mode has no session to pair' : 'no session attached' });
        if (session.registered) return json({ error: 'a session is already linked' });
        if (session.fatal) return json({ error: 'the session is fatal (' + session.fatal + '); delete the session file and restart' });
        let number = '';
        try { number = JSON.parse(body || '{}').number; } catch (e) { return json({ error: 'malformed request' }); }
        try { json({ code: await session.requestPairing(number) }); }
        catch (e) { json({ error: String((e && e.message) || e) }); }
      });
      return;
    }

    res.writeHead(405); res.end('method not allowed\n');
  });

  return {
    server,
    /** Subscribe this server to the session so every QR rotation reaches the open pages. */
    attach(liveSession) {
      if (demoTick) { clearInterval(demoTick); demoTick = null; }
      // Re-point at the live session and push whatever it already holds.
      session = liveSession;
      broadcast();
    },
    listen(port, host = '0.0.0.0') {
      // Explicit 0 means "pick a free port" (used by tests); otherwise fall back to the host's env.
      const P = (port === undefined || port === null || port === '')
        ? Number(process.env.SERVER_PORT || process.env.PORT || 3000)
        : Number(port);
      return new Promise((resolve) => {
        server.listen(P, host, () => {
          log('[pair] listening on ' + host + ':' + P + (demo ? ' (DEMO MODE — placeholder QR)' : ''));
          log('[pair] open  /pair?key=<PAIR_KEY>  in a browser to link WhatsApp');
          if (demo && !session) demoTick = setInterval(() => broadcast(), 20000);
          resolve(server);
        });
      });
    },
    broadcast,
    async close() { if (demoTick) clearInterval(demoTick); for (const r of sseClients) { try { r.end(); } catch (e) {} } sseClients.clear(); server.close(); },
  };
}

/** Mint a strong PAIR_KEY. Printed so the owner never has to invent one. */
export const generatePairKey = () => crypto.randomBytes(24).toString('base64url');
