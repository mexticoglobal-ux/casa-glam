import fs from 'fs'; const r = f => fs.readFileSync(f, 'utf8').replace(/<\/script/gi, '<\\/script');
const logo = 'data:image/webp;base64,' + fs.readFileSync('public/logo.webp').toString('base64');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Club Glam, demostración</title><meta name="claude:search" content="Demostración interactiva del Club Glam, el sistema digital de lealtad de Casa Glam. Muestra dos celulares conectados: la tarjeta de corazones de la clienta y la caja del salón, con cobro por QR, premios, ofertas y rifas."><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@500;600;700;800&display=swap"><style>
body{margin:0;background:#ffd3dc;color:#3b1524;color-scheme:light;font:16px/1.5 Figtree,"Segoe UI",system-ui,sans-serif}*{box-sizing:border-box}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
header{max-width:900px;margin:auto;padding:22px 20px 6px;text-align:center}header h1{font-size:34px;line-height:1.05;margin:0 0 8px;font-weight:800;letter-spacing:-.02em}header p{margin:0 auto;max-width:60ch}
.sw{display:none;margin:14px 16px 0;background:#f3b5c3;border-radius:14px;padding:4px;grid-template-columns:1fr 1fr}.sw button{font:700 15px/1.2 inherit;font-family:inherit;color:#5c1230;border:0;background:none;min-height:46px;border-radius:11px}.sw button[aria-pressed=true]{background:#fff}
main{display:flex;justify-content:center;gap:44px;padding:20px 16px 30px}figure{margin:0;width:min(370px,100%)}figcaption{text-align:center;font-weight:700;margin-bottom:10px}.ph{height:720px;border-radius:44px;border:9px solid #2c0b19;overflow:hidden;background:#fff8f6}.ph>div{height:100%}
footer{text-align:center;padding:0 20px 34px}footer button{font:inherit;font-weight:700;color:#7a1f42;background:none;border:0;min-height:44px;text-decoration:underline;text-underline-offset:4px}footer p{margin:0;font-size:14px}
@media(max-width:760px){.sw{display:grid}main{padding:14px 12px 20px}figure:not(.on){display:none}figcaption{display:none}.ph{height:min(720px,calc(100dvh - 90px));min-height:560px;border-width:6px;border-radius:34px}}
</style><style>${r('public/ui.css')}</style></head><body>
<header><h1>Club Glam</h1><p>Escribe un monto en la caja, toca “Mostrar QR” y luego el QR. Los corazones llegan al celular de la clienta.</p></header>
<div class="sw"><button id="sw-caja" aria-pressed="true">Caja de Pamela</button><button id="sw-cli" aria-pressed="false">Celular de la clienta</button></div>
<main><figure id="fa" class="on"><figcaption>Caja de Pamela</figcaption><div class="ph"><div id="caja"></div></div></figure><figure id="fb"><figcaption>Celular de la clienta</figcaption><div class="ph"><div id="cli"></div></div></figure></main>
<footer><button id="nueva">Probar como clienta nueva</button><p>Personas, montos y rifas de ejemplo. Al recargar vuelve a empezar.</p></footer>
<script>${r('public/qr.js')}</script><script>${r('src/core.js').replace(/^export .*$/m, '')}\n${r('public/comun.js')}\n${r('public/clienta.js')}\n${r('public/caja.js')}
(async () => {
  const M = new Map(), cp = v => v === undefined ? v : structuredClone(v), db = { get: async k => cp(M.get(k)), put: async (k, v) => { M.set(k, cp(v)); }, del: async k => M.delete(k), list: async p => new Map([...M].filter(([k]) => k.startsWith(p)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, v]) => [k, cp(v)])) };
  let chain = Promise.resolve(); const run = (a, b, now) => { const p = chain.then(() => handle(db, a, b, { pin: '1234', ip: Math.random() + '', now })); chain = p.catch(() => {}); return p; };
  const D = 864e5, N = Date.now(), iso = t => day(t), A = (a, b, now) => run('a.' + a, { ...b, pin: '1234' }, now), mes = iso(N).slice(5, 7);
  await A('raffle', { title: 'Rifa de Año Nuevo', prize: 'Cambio de look completo', from: iso(N - 80 * D), to: iso(N), per: 10000 });
  await A('offer', { title: 'Hidratación con tu color', text: 'Tratamiento exprés de cortesía', from: iso(N - 5 * D), to: iso(N + 20 * D) });
  const P = [['Laura Vargas', '88010001', '05-12', [[32000, 75], [18000, 70]]], ['Sofía Mora', '88010002', mes + '-28', [[45000, 40], [28000, 12]]], ['Marcela Rojas', '88010003', '09-03', [[65000, 30], [52000, 3]]], ['Diego Solano', '88010004', '', [[8000, 60, 1], [8000, 45, 1], [8000, 30, 1], [8000, 15, 1], [8000, 2, 1]]], ['Ana Jiménez', '88010005', '03-19', [[27000, 20]]]];
  let tok; for (const [name, phone, bday, v] of P) { const t0 = N - (v[0][1] + 1) * D; tok = (await run('join', { name, phone, bday, ok: true }, t0)).token; for (const [amount, d, b] of v) { const t = N - d * D, s = await A('sale', { amount, barber: !!b }, t); await run('claim', { token: tok, claim: s.claim }, t); } }
  const mem = v => ({ get: () => v, set: x => { v = x; } }), $ = i => document.getElementById(i), side = c => { $('fa').classList.toggle('on', !c); $('fb').classList.toggle('on', c); $('sw-cli').setAttribute('aria-pressed', c); $('sw-caja').setAttribute('aria-pressed', !c); };
  const base = 'https://club.ejemplo', cli = mountClienta($('cli'), { api: run, store: mem(tok), base, logo: '${logo}', poll: 1200 });
  mountCaja($('caja'), { api: run, store: mem('1234'), base, demo: true, poll: 700, onQr: c => { cli.scan(c); if (innerWidth <= 760) side(true); } });
  $('sw-cli').onclick = () => side(true); $('sw-caja').onclick = () => side(false); $('nueva').onclick = () => { cli.reset(); side(true); scrollTo(0, 0); };
})();</script></body></html>`);
