import { DurableObject } from 'cloudflare:workers';
import { handle, Fail } from './core.js';
const H = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
export class Club extends DurableObject {
  run(action, body, ctx) {
    const s = this.ctx.storage;
    const db = { get: k => s.get(k), put: (k, v) => s.put(k, v), del: k => s.delete(k), list: prefix => s.list({ prefix }) };
    return this.ctx.blockConcurrencyWhile(async () => {
      try { return [200, await handle(db, action, body, { ...ctx, pin: this.env.ADMIN_PIN })]; }
      catch (e) { if (e instanceof Fail) return [e.status, { error: e.message }]; console.error(e); return [500, { error: 'Algo falló. Intenta de nuevo.' }]; }
    });
  }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname.startsWith('/api/')) {
      if (req.method !== 'POST') return new Response('{}', { status: 405, headers: H });
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== 'object') return new Response('{"error":"Solicitud inválida"}', { status: 400, headers: H });
      const [status, out] = await env.CLUB.get(env.CLUB.idFromName('casa-glam')).run(u.pathname.slice(5), body, { ip: req.headers.get('cf-connecting-ip') || 'x' });
      return new Response(JSON.stringify(out), { status, headers: H });
    }
    const m = u.pathname.match(/^\/m\/([0-9a-f]{32})\.json$/); // ícono en la pantalla de inicio que abre la tarjeta de cada clienta
    if (m) return new Response(JSON.stringify({ name: 'Club Glam', short_name: 'Club Glam', start_url: '/t/' + m[1], scope: '/', display: 'standalone', background_color: '#fff8f6', theme_color: '#7a1f42', icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }] }), { headers: { 'content-type': 'application/manifest+json' } });
    const a = await env.ASSETS.fetch(req), r = new Response(a.body, a);
    r.headers.set('referrer-policy', 'no-referrer'); r.headers.set('x-frame-options', 'DENY'); return r;
  }
};
