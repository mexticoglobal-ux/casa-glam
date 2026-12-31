const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const col = n => '₡' + String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fecha = s => +s.slice(8, 10) + ' de ' + MES[+s.slice(5, 7) - 1];
const fechaT = t => fecha(new Date(t - 6 * 36e5).toISOString());
const wa = (tel, msg) => 'https://wa.me/' + (tel.length === 8 ? '506' + tel : tel) + '?text=' + encodeURIComponent(msg);
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
function http(path, body) {
  return fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }).then(async r => {
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(d.error || 'No hay conexión. Intenta de nuevo.'), { status: r.status }); return d;
  }, () => { throw new Error('No hay conexión. Intenta de nuevo.'); });
}
