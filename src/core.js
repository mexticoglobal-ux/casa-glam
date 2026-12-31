// Reglas del Club Glam. db = {get,put,del,list(prefijo)->Map}
const DEF = { per: 1000, welcome: 10, referral: 40, refMin: 10000, cuts: 9,
  prizes: [{ h: 50, c: 2500 }, { h: 100, c: 5000 }, { h: 200, c: 11000 }, { h: 300, c: 18000 }] };
const MIN = 60000, DAY = 864e5;
class Fail extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const rnd = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
function rint(max) { const lim = Math.floor(4294967296 / max) * max, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % max; }
const day = t => new Date(t - 6 * 36e5).toISOString().slice(0, 10); // hora de Costa Rica
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const int = (v, lo, hi, m) => { const n = Number(v); if (!Number.isInteger(n) || n < lo || n > hi) throw new Fail(m); return n; };
const phoneOf = v => { let p = String(v ?? '').replace(/\D/g, ''); if (p.length === 11 && p.startsWith('506')) p = p.slice(3); if (p.length < 8 || p.length > 15) throw new Fail('Revisa el número de WhatsApp'); return p; };
const short = n => { const p = n.split(/\s+/); return p[0] + (p[1] ? ' ' + p[1][0] + '.' : ''); };
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));

async function handle(db, action, b = {}, ctx = {}) {
  const now = ctx.now || Date.now(), today = day(now), ip = ctx.ip || 'x';
  const cfg = { ...DEF, ...(await db.get('cfg')) };
  const all = async p => [...(await db.list(p)).values()];
  const limit = async (k, max, win) => { const key = 'lim:' + k; let l = await db.get(key); if (!l || l.t < now - win) l = { t: now, n: 0 }; if (l.n >= max) throw new Fail('Demasiados intentos. Espera unos minutos.', 429); return async () => { l.n++; await db.put(key, l); }; };
  const byToken = async t => { const id = await db.get('tok:' + str(t, 64)); const c = id && await db.get('cli:' + id); if (!c) throw new Fail('No encontramos tu tarjeta', 404); return expire(c); };
  const byPhone = async p => { const id = await db.get('tel:' + p); const c = id && await db.get('cli:' + id); return c ? expire(c) : null; };
  const save = c => db.put('cli:' + c.id, c);
  const expire = c => { if (c.hearts > 0 && (c.last || c.created) < now - 365 * DAY) c.hearts = 0; return c; };
  const raffleNow = async () => (await all('rif:')).filter(r => !r.winner && r.from <= today && today <= r.to).sort((a, z) => a.to < z.to ? -1 : 1)[0];
  const offersNow = async () => (await all('ofe:')).filter(o => o.from <= today && today <= o.to);
  const tix = async (r, id) => Math.floor(((await db.get(`num:${r.id}:${id}`)) || 0) / r.per);
  const log = (c, m) => { c.log = [{ id: rnd(4), t: now, ...m }, ...(c.log || [])].slice(0, 25); return c.log[0].id; };
  const liveCode = async c => { const k = c.code && await db.get('cod:' + c.code); return k && k.cli === c.id && k.exp > now ? k : null; };

  // Suma una venta a una clienta. Devuelve lo que ganó.
  async function credit(c, s) {
    const wd = new Date(today + 'T12:00:00Z').getUTCDay();
    const promo = (await offersNow()).some(o => o.double && (!o.days.length || o.days.includes(wd)));
    const year = today.slice(0, 4), bday = !s.barber && c.bday && c.bday.slice(0, 2) === today.slice(5, 7) && c.bdayYear !== year;
    let hearts = s.barber ? 0 : Math.floor(s.amount / cfg.per);
    const double = hearts > 0 && (promo || bday);
    if (double) { hearts *= 2; if (bday && !promo) c.bdayYear = year; }
    let gift = 0;
    if (c.ref && !c.refPaid && s.amount >= cfg.refMin) {
      const r = await db.get('cli:' + c.ref); c.refPaid = true;
      if (r) { gift = cfg.referral; r.hearts += gift; log(r, { x: `${short(c.name)} vino por ti`, h: gift }); await save(r); }
    }
    c.hearts += hearts + gift; c.last = now; c.visits = (c.visits || 0) + 1; c.spent = (c.spent || 0) + s.amount;
    if (s.barber) c.cuts = (c.cuts || 0) + 1;
    const r = await raffleNow(); let nums = 0;
    if (r) { const k = `num:${r.id}:${c.id}`, a = (await db.get(k)) || 0; nums = Math.floor((a + s.amount) / r.per) - Math.floor(a / r.per); await db.put(k, a + s.amount); }
    const mov = log(c, { x: s.barber ? 'Corte de barbería' : 'Visita', h: hearts, amount: s.amount, cut: s.barber ? 1 : 0, raf: r?.id });
    if (gift) log(c, { x: 'Regalo por venir invitada', h: gift });
    await save(c);
    return { id: c.id, name: short(c.name), hearts, gift, double, nums, cut: !!s.barber, cuts: c.cuts || 0, mov };
  }
  async function claimSale(id, c) {
    const s = await db.get('ven:' + str(id, 40));
    if (!s) throw new Fail('Este QR no es válido', 404);
    if (s.done) throw new Fail('Este QR ya se usó', 409);
    if (s.exp < now) throw new Fail('Este QR venció. Pide uno nuevo.', 410);
    s.done = await credit(c, s); await db.put('ven:' + s.id, s); return s.done;
  }
  async function cardOf(c) {
    const r = await raffleNow(), code = await liveCode(c);
    const won = (await all('rif:')).filter(x => x.winner?.id === c.id && x.winner.t > now - 30 * DAY)[0];
    return { name: c.name.split(/\s+/)[0], hearts: c.hearts, cuts: c.cuts || 0, cutGoal: cfg.cuts, prizes: cfg.prizes, code: code && { code: c.code, label: code.label, exp: code.exp },
      invite: c.inv, referral: cfg.referral, per: cfg.per, log: (c.log || []).slice(0, 8).map(({ t, x, h }) => ({ t, x, h })),
      raffle: r && { title: r.title, prize: r.prize, from: r.from, to: r.to, per: r.per, mine: await tix(r, c.id) }, won: won && { prize: won.prize },
      last: await lastWinner(), offers: (await offersNow()).map(o => ({ title: o.title, text: o.text, to: o.to, double: o.double, days: o.days })) };
  }
  const lastWinner = async () => { const r = (await all('rif:')).filter(x => x.winner).sort((a, z) => z.winner.t - a.winner.t)[0]; return r && { name: r.winner.name, prize: r.prize, title: r.title }; };

  switch (action) {
    case 'hello': {
      const s = b.claim && await db.get('ven:' + str(b.claim, 40));
      return { welcome: cfg.welcome, per: cfg.per, prize: cfg.prizes[0], raffle: (r => r && { prize: r.prize, to: r.to })(await raffleNow()),
        claim: b.claim ? (s && !s.done && s.exp > now ? { hearts: s.barber ? 0 : Math.floor(s.amount / cfg.per), barber: s.barber } : { bad: true }) : null };
    }
    case 'join': {
      const name = str(b.name, 60), phone = phoneOf(b.phone);
      if (name.length < 2) throw new Fail('Escribe tu nombre');
      if (b.ok !== true) throw new Fail('Falta aceptar el uso de tus datos');
      const bday = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(b.bday || '') ? b.bday : '';
      await (await limit('join:' + ip, 60, 60 * MIN))();
      const old = await byPhone(phone);
      if (old) return { exists: true, got: b.claim ? await claimSale(b.claim, old) : null }; // no entrega la tarjeta: solo Pamela puede reenviarla
      const inv = rnd(4), c = { id: rnd(8), token: rnd(), inv, name, phone, bday, hearts: cfg.welcome, cuts: 0, created: now, consent: now };
      const ref = b.ref && await db.get('inv:' + str(b.ref, 16)); if (ref) c.ref = ref;
      log(c, { x: 'Bienvenida', h: cfg.welcome });
      await db.put('tel:' + phone, c.id); await db.put('tok:' + c.token, c.id); await db.put('inv:' + inv, c.id); await save(c);
      let got = null, warn = null; if (b.claim) try { got = await claimSale(b.claim, c); } catch (e) { warn = e.message; }
      return { token: c.token, got, warn, card: await cardOf(c) };
    }
    case 'card': return { card: await cardOf(await byToken(b.token)) };
    case 'claim': { const c = await byToken(b.token), got = await claimSale(b.claim, c); return { got, card: await cardOf(c) }; }
    case 'redeem': {
      const c = await byToken(b.token); let need = 0, cuts = 0, label;
      if (b.prize === 'cut') { cuts = cfg.cuts; label = 'Corte de barbería gratis'; if ((c.cuts || 0) < cuts) throw new Fail('Todavía no completas tus cortes'); }
      else { const p = cfg.prizes.find(p => p.h === b.prize); if (!p) throw new Fail('Ese premio ya no existe'); need = p.h; label = '₡' + String(p.c).replace(/\B(?=(\d{3})+$)/g, '.') + ' de crédito'; if (c.hearts < need) throw new Fail('Te faltan corazones para este premio'); }
      if (c.code) await db.del('cod:' + c.code);
      let code; do { code = String(rint(10000)).padStart(4, '0'); } while (((await db.get('cod:' + code))?.exp || 0) > now);
      await db.put('cod:' + code, { cli: c.id, need, cuts, label, exp: now + 15 * MIN }); c.code = code; await save(c);
      return { card: await cardOf(c) };
    }
    case 'unredeem': { const c = await byToken(b.token); if (await liveCode(c)) await db.del('cod:' + c.code); c.code = null; await save(c); return { card: await cardOf(c) }; }
  }

  // ---- Caja (solo con PIN) ----
  if (!action.startsWith('a.')) throw new Fail('No existe', 404);
  const hit = await limit('pin:' + ip, 8, 15 * MIN);
  if (!ctx.pin || String(b.pin || '') !== String(ctx.pin)) { await hit(); throw new Fail('PIN incorrecto', 401); }
  const sale = () => ({ id: rnd(8), amount: int(b.amount, 1, 5e6, 'Revisa el monto'), barber: b.barber === true, exp: now + 20 * MIN });
  const codeOf = async () => { const k = await db.get('cod:' + str(b.code, 4)); if (!k || k.exp < now) throw new Fail('Código vencido o incorrecto', 404); const c = await db.get('cli:' + k.cli); if (!c) throw new Fail('Código incorrecto', 404); return { k, c: expire(c) }; };
  switch (action) {
    case 'a.login': return { ok: true };
    case 'a.sale': {
      for (const s of await all('ven:')) if (s.exp < now - DAY) await db.del('ven:' + s.id);
      const s = sale(); await db.put('ven:' + s.id, s); return { claim: s.id, hearts: s.barber ? 0 : Math.floor(s.amount / cfg.per) };
    }
    case 'a.status': { const s = await db.get('ven:' + str(b.claim, 40)); return { done: s?.done || null, expired: !s || s.exp < now }; }
    case 'a.cancel': { const s = await db.get('ven:' + str(b.claim, 40)); if (s?.done) return { done: s.done }; await db.del('ven:' + str(b.claim, 40)); return {}; }
    case 'a.phone': {
      const c = await byPhone(phoneOf(b.phone)); if (!c) throw new Fail('Ese número no está en el club', 404);
      return { done: await claimSale(b.claim, c) };
    }
    case 'a.undo': {
      const c = await db.get('cli:' + str(b.id, 40)), m = c?.log?.find(x => x.id === b.mov && x.amount && !x.void); if (!m) throw new Fail('No se puede anular');
      if (c.hearts < m.h) throw new Fail('No se puede anular: la clienta ya usó esos corazones');
      c.hearts -= m.h; c.cuts = Math.max(0, (c.cuts || 0) - (m.cut || 0)); c.spent -= m.amount; c.visits--; m.void = true; m.x += ' (anulada)'; m.h = 0;
      if (m.raf) { const k = `num:${m.raf}:${c.id}`; await db.put(k, Math.max(0, ((await db.get(k)) || 0) - m.amount)); }
      await save(c); return { ok: true };
    }
    case 'a.code': { const { k, c } = await codeOf(); return { name: c.name, label: k.label }; }
    case 'a.use': {
      const { k, c } = await codeOf(); if (c.hearts < k.need || (c.cuts || 0) < k.cuts) throw new Fail('Ya no tiene saldo para este premio');
      c.hearts -= k.need; c.cuts = (c.cuts || 0) - k.cuts; c.code = null; c.last = now; log(c, { x: 'Premio: ' + k.label, h: -k.need });
      await db.del('cod:' + b.code); await save(c); await db.put('canjes', ((await db.get('canjes')) || 0) + 1); return { name: short(c.name), label: k.label };
    }
    case 'a.home': {
      const cl = (await all('cli:')).map(expire), raf = await all('rif:'), out = [];
      for (const r of raf) { let nums = 0, ppl = 0; for (const [, v] of await db.list(`num:${r.id}:`)) { const n = Math.floor(v / r.per); if (n) { nums += n; ppl++; } } out.push({ ...r, nums, ppl, canDraw: today >= r.to }); }
      return { today, cfg, redeemed: (await db.get('canjes')) || 0, offers: (await all('ofe:')).sort((a, z) => a.from < z.from ? -1 : 1), raffles: out.sort((a, z) => a.to < z.to ? 1 : -1),
        clients: cl.map(c => ({ id: c.id, name: c.name, phone: c.phone, hearts: c.hearts, cuts: c.cuts || 0, bday: c.bday, last: c.last || 0, created: c.created, visits: c.visits || 0 })).sort((a, z) => (z.last || z.created) - (a.last || a.created)) };
    }
    case 'a.link': { const c = await db.get('cli:' + str(b.id, 40)); if (!c) throw new Fail('No existe', 404); return { token: c.token }; }
    case 'a.delete': {
      const c = await db.get('cli:' + str(b.id, 40)); if (!c) throw new Fail('No existe', 404);
      for (const k of ['cli:' + c.id, 'tel:' + c.phone, 'tok:' + c.token, 'inv:' + c.inv, ...(c.code ? ['cod:' + c.code] : [])]) await db.del(k);
      for (const r of await all('rif:')) if (!r.winner) await db.del(`num:${r.id}:${c.id}`); return { ok: true };
    }
    case 'a.offer': {
      if (b.del) { await db.del('ofe:' + str(b.del, 40)); return { ok: true }; }
      const o = { id: rnd(6), title: str(b.title, 60), text: str(b.text, 160), from: b.from, to: b.to, double: b.double === true, days: (Array.isArray(b.days) ? b.days : []).filter(d => Number.isInteger(d) && d >= 0 && d < 7) };
      if (!o.title) throw new Fail('Escribe la oferta'); if (!isDate(o.from) || !isDate(o.to) || o.to < o.from) throw new Fail('Revisa las fechas');
      await db.put('ofe:' + o.id, o); return { ok: true };
    }
    case 'a.raffle': {
      if (b.del) { const r = await db.get('rif:' + str(b.del, 40)); if (r?.winner) throw new Fail('Una rifa ya sorteada queda en el historial'); await db.del('rif:' + str(b.del, 40)); return { ok: true }; }
      const r = { id: rnd(6), title: str(b.title, 60), prize: str(b.prize, 100), from: b.from, to: b.to, per: int(b.per, 1000, 1e6, 'Revisa el monto por número'), out: [] };
      if (!r.title || !r.prize) throw new Fail('Falta el nombre o el premio'); if (!isDate(r.from) || !isDate(r.to) || r.to < r.from) throw new Fail('Revisa las fechas');
      if ((await all('rif:')).some(x => !x.winner && x.from <= r.to && r.from <= x.to)) throw new Fail('Ya hay una rifa en esas fechas');
      await db.put('rif:' + r.id, r); return { ok: true };
    }
    case 'a.draw': {
      const r = await db.get('rif:' + str(b.id, 40)); if (!r) throw new Fail('No existe', 404);
      if (today < r.to) throw new Fail('El sorteo se puede hacer desde el ' + r.to.split('-').reverse().join('/'));
      if (r.winner && !b.again) throw new Fail('Esta rifa ya tiene ganadora');
      if (r.winner) { r.out.push(r.winner.id); }
      const pool = []; for (const [k, v] of await db.list(`num:${r.id}:`)) { const id = k.split(':')[2], n = Math.floor(v / r.per); if (n && !r.out.includes(id)) { const c = await db.get('cli:' + id); if (c) pool.push([c, n]); } }
      const total = pool.reduce((a, p) => a + p[1], 0); if (!total) throw new Fail('No hay participantes con números');
      let pickN = rint(total); const num = pickN + 1; let c; for (const p of pool) { if (pickN < p[1]) { c = p[0]; break; } pickN -= p[1]; }
      r.winner = { id: c.id, name: short(c.name), phone: c.phone, t: now, num, total }; await db.put('rif:' + r.id, r); return { winner: r.winner, prize: r.prize };
    }
    case 'a.cfg': {
      const prizes = (Array.isArray(b.prizes) ? b.prizes : []).filter(p => p.h || p.c).map(p => ({ h: int(p.h, 1, 1e5, 'Revisa los premios'), c: int(p.c, 1, 1e7, 'Revisa los premios') })).sort((a, z) => a.h - z.h);
      if (!prizes.length) throw new Fail('Deja al menos un premio'); if (new Set(prizes.map(p => p.h)).size < prizes.length) throw new Fail('Hay dos premios con los mismos corazones');
      await db.put('cfg', { prizes, per: int(b.per, 100, 1e5, 'Revisa los montos'), welcome: int(b.welcome, 0, 1e3, 'Revisa los montos'), referral: int(b.referral, 0, 1e3, 'Revisa los montos'), refMin: int(b.refMin, 0, 1e6, 'Revisa los montos'), cuts: int(b.cuts, 1, 50, 'Revisa los montos') }); return { ok: true };
    }
  }
  throw new Fail('No existe', 404);
}
export { handle, Fail };
