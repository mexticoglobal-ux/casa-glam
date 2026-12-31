function mountClienta(root, o) { // o: {api, store, base, logo, claim, ref, onToken}
  root.classList.add('cg'); root.innerHTML = '<div class="scr"></div>';
  const scr = root.firstChild, api = o.api; let token = o.store.get(), card = null, claim = o.claim, busy = false, sig = '';
  const ov = html => { root.querySelector('.ov')?.remove(); if (html) scr.insertAdjacentHTML('afterend', `<div class="ov" role="dialog" aria-modal="true">${html}</div>`); };
  const heart = (n, f) => `<div class="heart" role="img" aria-label="${n} corazones"><svg viewBox="0 0 100 92"><defs><clipPath id="cgc"><path d="M50 91C20 68 1 50 1 27 1 12 12 1 26 1c10 0 19 6 24 15C55 7 64 1 74 1c14 0 25 11 25 26 0 23-19 41-49 64Z"/></clipPath></defs><g clip-path="url(#cgc)"><rect width="100" height="92" fill="#5c1230"/><g class="lv" style="transform:translateY(${92 - 90 * f}px)"><path class="wv" fill="#e0708f" d="M0 4Q25-4 50 4T100 4T150 4T200 4V100H0Z"/></g></g></svg><strong>${n}</strong></div>`;
  async function join(info, err) {
    const c = info.claim, h = c && !c.bad;
    scr.innerHTML = `<div class="top"><img src="${o.logo}" alt="Casa Glam" style="width:170px;border-radius:20px;display:block;margin:0 auto 16px"><h1>${h ? (c.barber ? 'Tu corte ya cuenta' : `Tienes ${c.hearts} ♡ esperándote`) : 'Cada visita te premia'}</h1><p class="hi" style="margin-top:8px">${h ? `Regístrate una sola vez y te regalamos ${info.welcome} ♡ más.` : `Empiezas con ${info.welcome} ♡ de regalo.`}</p></div>
    <div class="pad"><form data-f="join"><label>Nombre<input name="name" autocomplete="name" required maxlength="60"></label><label>WhatsApp<input name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="8888 8888"></label>
    <label>Cumpleaños (opcional)<span class="two"><select name="d" aria-label="Día"><option value="">Día</option>${Array.from({ length: 31 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select><select name="m" aria-label="Mes"><option value="">Mes</option>${MES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></span></label>
    <label class="chk"><input type="checkbox" name="ok" required><span>Acepto que Casa Glam use mis datos para el club y me escriba por WhatsApp. Puedo pedir que los borren cuando quiera.</span></label><p class="err" role="alert">${esc(err || (c?.bad ? 'Ese QR ya se usó o venció, pero igual puedes unirte.' : ''))}</p><button class="b">Crear mi tarjeta</button></form>
    <p class="g" style="margin-top:16px;font-size:14px">${col(info.per)} pagados = 1 ♡. Con ${info.prize.h} ♡ tienes ${col(info.prize.c)} para tu próxima visita.</p></div>`;
  }
  function draw() {
    const c = card, nx = c.prizes.find(p => p.h > c.hearts), f = nx ? c.hearts / nx.h : 1, best = c.prizes.filter(p => p.h <= c.hearts).pop(); sig = JSON.stringify(c);
    scr.innerHTML = `<div class="top"><p class="hi">Hola, ${esc(c.name)}</p>${heart(c.hearts, Math.max(.06, f))}<p class="next">${best ? `Ya tienes ${col(best.c)} para usar` : `Te faltan ${nx.h - c.hearts} ♡ para ${col(nx.c)}`}</p>${best && nx ? `<p class="hi" style="font-size:15px">o junta ${nx.h - c.hearts} ♡ más y llévate ${col(nx.c)}</p>` : ''}</div><div class="pad">
    ${c.won ? `<div class="raf"><div><h2>¡Ganaste la rifa!</h2><p>${esc(c.won.prize)}. Escríbenos por WhatsApp para coordinarlo.</p></div></div>` : ''}
    <div class="sec" style="margin-top:8px"><h2>Mis premios</h2>${c.prizes.map(p => { const ok = c.hearts >= p.h; return `<div class="row"><div><b>${col(p.c)} de crédito</b>${ok ? `<small>${p.h} ♡</small>` : `<small>${c.hearts} de ${p.h} ♡</small><div class="bar"><i style="width:${c.hearts / p.h * 100}%"></i></div>`}</div>${ok ? `<button class="b m" data-a="redeem" data-v="${p.h}">Usar</button>` : ''}</div>`; }).join('')}</div>
    ${c.cuts ? `<div class="sec"><h2>Barbería</h2><p>${c.cuts >= c.cutGoal ? 'Tu próximo corte es gratis.' : `Llevas ${pl(c.cuts, 'corte', 'cortes')}. Al completar ${c.cutGoal}, el siguiente es gratis.`}</p><div class="dots">${Array.from({ length: c.cutGoal }, (_, i) => `<i class="${i < c.cuts ? 'on' : ''}"></i>`).join('')}</div>${c.cuts >= c.cutGoal ? '<button class="b" data-a="redeem" data-v="cut">Usar mi corte gratis</button>' : ''}</div>` : ''}
    ${c.raffle ? `<div class="raf"><p class="big">${c.raffle.mine}<small>${c.raffle.mine === 1 ? 'número' : 'números'}</small></p><div><h2>${esc(c.raffle.prize)}</h2><p>${esc(c.raffle.title)}. Sorteo el ${fecha(c.raffle.to)}.</p><details><summary>Cómo participo</summary>Recibes 1 número gratis por cada ${col(c.raffle.per)} pagados del ${fecha(c.raffle.from)} al ${fecha(c.raffle.to)}. Participan mayores de 18 años; no participa el personal del salón ni su familia directa. Hay 1 premio y 1 persona ganadora, elegida al azar por el sistema. Se publica aquí y se avisa por WhatsApp. El premio no se cambia por efectivo. Organiza Casa Glam Beauty Salon, Pozos de Santa Ana.</details></div></div>` : ''}
    ${c.last ? `<p class="g" style="margin-top:12px;font-size:14px">Última rifa: ${esc(c.last.name)} ganó ${esc(c.last.prize)}.</p>` : ''}
    ${c.offers.length ? `<div class="sec"><h2>Ofertas de hoy</h2>${c.offers.map(x => `<div class="row"><div><b>${esc(x.title)}</b><small>${esc(x.text)}${x.double ? ` ${x.text ? '· ' : ''}Doble ♡${x.days.length ? ' ' + x.days.map(d => DIA[d]).join(', ') : ''}` : ''}. Hasta el ${fecha(x.to)}.</small></div></div>`).join('')}</div>` : ''}
    <div class="sec"><h2>Trae a una amiga</h2><p>Cuando pague su primera visita, las dos ganan ${c.referral} ♡.</p><div class="stk"><a class="b" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Te invito al Club Glam de Casa Glam ♡ Entra aquí y en tu primera visita las dos ganamos corazones: ${o.base}/?r=${c.invite}`)}">Invitar por WhatsApp</a><a class="b s" target="_blank" rel="noopener" href="https://casa-glam.pages.dev/#reservar">Reservar mi cita</a></div></div>
    <div class="sec"><h2>Movimientos</h2>${c.log.map(m => `<div class="row"><div><b>${esc(m.x)}</b><small>${fechaT(m.t)}</small></div><span class="n">${m.h ? (m.h > 0 ? '+' : '−') + Math.abs(m.h) + ' ♡' : ''}</span></div>`).join('')}</div>
    <p class="g" style="margin:22px 0 8px;font-size:14px">Los corazones vencen tras 12 meses sin visitas y no se cambian por efectivo. Se usa un premio por visita. Para tenerla a mano, abre el menú de tu navegador y elige “Agregar a pantalla de inicio”.</p></div>`;
    if (c.code) codeView();
  }
  function codeView() { const k = card.code, m = Math.max(0, Math.ceil((k.exp - Date.now()) / 6e4)); ov(`<p class="g">Dile este código a Pamela</p><p class="huge code">${k.code}</p><h2>${esc(k.label)}</h2><p class="g">Vence en ${m} min. Se descuenta cuando ella lo confirme.</p><button class="b" data-a="unredeem">Cancelar</button>`); }
  function won(g) {
    const l = []; if (g.double) l.push('Hoy valió doble'); if (g.gift) l.push(`Incluye ${g.gift} ♡ por venir invitada`); if (g.nums) l.push(`Y ${pl(g.nums, 'número', 'números')} para la rifa`);
    ov(`<p class="huge pop">${g.cut ? 'Corte ' + g.cuts : '+' + (g.hearts + g.gift) + ' ♡'}</p><h2>${g.cut ? 'Quedó anotado' : 'Ya son tuyos'}</h2><p class="g">${l.join('. ')}</p><button class="b" data-a="close">Ver mi tarjeta</button>`);
  }
  async function start(c) {
    claim = c ?? claim;
    try {
      if (token) {
        if (claim) { const id = claim; claim = null; try { const r = await api('claim', { token, claim: id }); card = r.card; draw(); won(r.got); return; } catch (e) { if (e.status === 404 && /tarjeta/.test(e.message)) { token = null; claim = id; o.store.set(''); return start(); } card = (await api('card', { token })).card; draw(); ov(`<h1>${esc(e.message)}</h1><button class="b" data-a="close">Ver mi tarjeta</button>`); return; } }
        card = (await api('card', { token })).card; draw(); return;
      }
      await join(await api('hello', { claim }));
    } catch (e) {
      if (e.status === 404) { token = null; o.store.set(''); return start(); }
      scr.innerHTML = `<div class="pad ctr" style="padding-top:35%"><h2>${esc(e.message)}</h2><div class="stk"><button class="b" data-a="retry">Reintentar</button></div></div>`;
    }
  }
  async function refresh() {
    if (!token || !card || busy || document.hidden) return;
    try { const n = (await api('card', { token })).card; if (busy || JSON.stringify(n) === sig) return; const had = card.code, less = n.hearts < card.hearts || n.cuts < card.cuts, y = scr.scrollTop; card = n; draw(); scr.scrollTop = y; if (had && !n.code) { ov(less ? `<p class="huge pop">♡</p><h1>¡Disfrútalo!</h1><p class="g">Usaste ${esc(had.label)}</p><button class="b" data-a="close">Ver mi tarjeta</button>` : ''); } } catch { }
  }
  const timer = setInterval(refresh, o.poll || 5000);
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b || busy) return; const a = b.dataset.a;
    if (a === 'close') return ov(''); if (a === 'retry') return start();
    busy = true; b.disabled = true;
    try { card = (await api(a, { token, prize: b.dataset.v === 'cut' ? 'cut' : +b.dataset.v })).card; ov(''); draw(); } catch (x) { ov(`<h2>${esc(x.message)}</h2><button class="b" data-a="close">Cerrar</button>`); } finally { busy = false; b.disabled = false; }
  });
  root.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return; const f = e.target, d = new FormData(f), er = f.querySelector('.err'), bt = f.querySelector('button'); er.textContent = '';
    const dd = d.get('d'), mm = d.get('m'); if (!dd !== !mm) return er.textContent = 'Completa el día y el mes, o deja los dos vacíos.';
    busy = true; bt.disabled = true;
    try {
      const r = await api('join', { name: d.get('name'), phone: d.get('phone'), bday: dd ? mm.padStart(2, 0) + '-' + dd.padStart(2, 0) : '', ok: d.get('ok') === 'on', claim, ref: o.ref }); claim = null;
      if (r.exists) { scr.innerHTML = `<div class="top"><h1>Ya eres del club</h1></div><div class="pad ctr"><p>${r.got ? (r.got.cut ? 'Tu corte quedó anotado.' : `Sumamos ${r.got.hearts + r.got.gift} ♡ a tu cuenta.`) : ''} Para abrir tu tarjeta en este celular, pídele a Pamela tu enlace. Te llega por WhatsApp.</p><div class="stk"><a class="b" target="_blank" rel="noopener" href="${wa('71286540', 'Hola Casa Glam, ¿me envían el enlace de mi tarjeta del Club Glam?')}">Pedir mi enlace</a></div></div>`; return; }
      token = r.token; o.store.set(token); o.onToken?.(token); card = r.card; draw(); scr.scrollTop = 0; if (r.got) won(r.got); else ov(`<p class="huge pop">+${card.hearts} ♡</p><h1>Bienvenida al club</h1><p class="g">${esc(r.warn || 'Tu tarjeta ya está lista en este celular.')}</p><button class="b" data-a="close">Ver mi tarjeta</button>`);
    } catch (x) { er.textContent = x.message; } finally { busy = false; bt.disabled = false; }
  });
  start(); return { scan: c => { ov(''); start(c); }, refresh, reset: () => { token = card = claim = null; o.store.set(''); ov(''); start(); } };
}
