/* MED GARAGE v5 — app.js (المحرك المشترك) */

/* 1. قاعدة البيانات المحلية (localStorage) */
const DB = {
  get: (k, d = []) => {
    try { return JSON.parse(localStorage.getItem('mg_' + k)) ?? d; }
    catch { return d; }
  },
  set: (k, v) => {
    try { localStorage.setItem('mg_' + k, JSON.stringify(v)); return 1; }
    catch { toast('⚠️ الذاكرة ممتلئة', 1); return 0; }
  }
};

/* 2. حماية من XSS */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/* 3. إشعارات (مع clearTimeout باش ما يتداخلوش) */
let _tt;
function toast(m, bad) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = m;
  t.className = 'toast on' + (bad ? ' bad' : '');
  clearTimeout(_tt);
  _tt = setTimeout(() => t.classList.remove('on'), 3000);
}

/* 4. الثيمات (3: داكن / فاتح / OLED) */
function applyTheme(t) {
  const r = document.documentElement;
  if (t === 'light') r.dataset.theme = 'light';
  else if (t === 'oled') r.dataset.theme = 'oled';
  else r.removeAttribute('data-theme');
  const m = document.querySelector('meta[name=theme-color]');
  if (m) m.content = t === 'light' ? '#f1f5f9' : t === 'oled' ? '#000000' : '#1a1d21';
}
function setTheme(t) {
  localStorage.setItem('medgarage_theme', t);
  applyTheme(t);
}
applyTheme(localStorage.getItem('medgarage_theme') || 'dark');

/* 5. الجلسة والحماية (checkSession) */
const ses = () => {
  try { return (JSON.parse(localStorage.getItem('mg_session') || 'null')?.exp || 0) > Date.now(); }
  catch { return false; }
};
function guard() {
  if (!ses()) { location.href = 'dashboard.html'; return false; }
  return true;
}
function login(pin) {
  if (pin !== localStorage.getItem('mg_pin')) return false;
  localStorage.setItem('mg_session', JSON.stringify({ exp: Date.now() + 7 * 864e5 }));
  return true;
}
function logout() {
  localStorage.removeItem('mg_session');
  location.reload();
}

/* 6. أدوات مساعدة */
const today = () => new Date().toISOString().split('T')[0];
const fmt = n => (+n || 0).toLocaleString('fr-DZ');
const dmy = s => s ? String(s).split('-').reverse().join('/') : '';

/* 7. الحسابات المالية (Partiel = paidAmount) */
function money() {
  const inv = DB.get('invoices').filter(i => !i.deleted && i.status !== 'devis');
  const exp = DB.get('expenses').filter(e => !e.deleted).reduce((s, e) => s + (+e.amount || 0), 0);
  let inc = 0, pend = 0;
  inv.forEach(i => {
    const tot = +i.total || 0;
    if (i.paymentStatus === 'Payée') inc += tot;
    else if (i.paymentStatus === 'Partiel') {
      const p = +i.paidAmount || 0;
      inc += p;
      pend += tot - p;
    } else pend += tot;
  });
  return { inc, exp, profit: inc - exp, pend };
}

/* 8. توليد رقم فاتورة/Devis */
function nextCode(devis) {
  const a = DB.get('invoices');
  const p = devis ? 'M-G D' : 'M-G';
  let m = 0;
  a.forEach(i => {
    const x = String(i.code || '').match(new RegExp('^' + p + ' (\\d+)$'));
    if (x) m = Math.max(m, +x[1]);
  });
  return p + ' ' + String(m + 1).padStart(5, '0');
}

/* 9. حماية تلقائية للصفحات الإدارية */
document.addEventListener('DOMContentLoaded', () => {
  if (document.body.dataset.admin && !guard()) return;
});