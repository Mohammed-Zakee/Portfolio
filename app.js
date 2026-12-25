(() => {
const $ = i => document.getElementById(i), T = window.L, R = document.documentElement, N = window.Niyama;
const save = (k, v) => { try { localStorage.setItem(k, v) } catch {} };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Theme: the four copies of the bill book
function setTheme(t, keep) {
  R.dataset.theme = t;
  document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(R).getPropertyValue('--bg').trim();
  if (keep) save('niyama-theme', t);
}
setTheme(R.dataset.theme || 'yellow');
document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTheme(b.dataset.t, true));
document.querySelectorAll('.lang a').forEach(a => a.addEventListener('click', () => { if (location.hash) a.hash = location.hash }));

// Opening choice
const lines = [...document.querySelectorAll('.ln b')], stamp = $('stamp'), book = $('book');
let run = 0;
function slam(text, bad) {
  stamp.className = 'stamp d' + (bad ? ' bad' : ''); stamp.textContent = text; void stamp.offsetWidth; stamp.classList.add('go');
  book.classList.remove('shake'); void book.offsetWidth; book.classList.add('shake');
}
const fill = n => lines.forEach((l, i) => l.classList.toggle('on', i < n));
const near = () => { if (book.getBoundingClientRect().top > innerHeight * .6) book.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }) };
fill(2);
function choose(k) {
  const me = ++run;
  stamp.className = 'stamp d'; $('ra').hidden = k !== 'a'; $('rb').hidden = true; fill(2);
  $('ba').setAttribute('aria-pressed', k === 'a'); $('bb').setAttribute('aria-pressed', k === 'b');
  if (k === 'a') return slam(T.stop, true);
  near();
  let i = 2;
  const step = () => {
    if (me !== run) return;
    if (i < lines.length) { lines[i++].classList.add('on'); setTimeout(step, calm ? 0 : 330) }
    else setTimeout(() => { if (me === run) { slam(T.signed); $('rb').hidden = false } }, calm ? 0 : 380);
  };
  setTimeout(step, calm ? 0 : 250);
}
$('ba').onclick = () => choose('a');
$('bb').onclick = $('again').onclick = () => choose('b');

// Does this sale need a file?
const F = $('sale'), sym = { en: 'Rs ', si: 'රු. ', ta: 'ரூ. ' }[T.code], fmt = n => sym + Math.round(n).toLocaleString('en-US'), MAX = 1e7;
let last = '';
function sale() {
  const d = new FormData(F), amount = +$('amt').value.replace(/[^\d]/g, ''), rate = +$('rate').value, prop = d.get('trade') === 'property';
  const r = N.fileNeeded({ trade: d.get('trade'), pay: d.get('pay') || 'cash', amount, currency: 'LKR', rate });
  $('payf').hidden = $('ratef').hidden = prop;
  const v = $('ver'); v.className = 'ver ' + (r.needed ? 'yes' : 'no');
  $('vd').hidden = r.needed === null; $('vd').textContent = r.needed ? T.yes : T.no; $('vw').textContent = T.why[r.why];
  const lim = rate * N.THRESHOLD_USD, cash = !prop && d.get('pay') === 'cash' && rate > 0;
  $('meter').hidden = !cash;
  if (cash) { $('mf').style.width = Math.min(100, amount / MAX * 100) + '%'; $('ml').style.left = Math.min(99.5, lim / MAX * 100) + '%'; $('mt').textContent = T.line + ': ' + fmt(lim) }
  const k = r.needed + r.why; if (last && k !== last) { void v.offsetWidth; v.classList.add('hit') } last = k;
}
$('rng').oninput = () => { $('amt').value = (+$('rng').value).toLocaleString('en-US'); sale() };
$('amt').oninput = () => { const n = +$('amt').value.replace(/[^\d]/g, ''); $('amt').value = n ? n.toLocaleString('en-US') : ''; $('rng').value = n; sale() };
F.addEventListener('input', e => { if (!['amt', 'rng'].includes(e.target.id)) sale() });
F.onsubmit = e => e.preventDefault();
sale();

// ID number. Runs here only; nothing is sent or stored.
const nic = $('nicin');
function read() {
  const s = nic.value.replace(/[^\dVvXx]/g, '').toUpperCase(), r = N.decodeNIC(s);
  $('nout').hidden = !r.ok; $('nerr').hidden = r.ok || !s; $('nw').hidden = !(r.ok && r.sex === 'F');
  if (!r.ok) { $('nerr').textContent = r.reason === 'date' ? T.nd : T.nf; return }
  const old = s.length === 10, [Y, M, D] = r.dob.split('-').map(Number), m = T.months[M - 1];
  $('ny').textContent = old ? s.slice(0, 2) : s.slice(0, 4); $('nd').textContent = old ? s.slice(2, 5) : s.slice(4, 7);
  $('nb').textContent = T.code === 'en' ? `${D} ${m} ${Y}` : `${Y} ${m} ${D}`;
}
nic.oninput = read; read();
$('share').onclick = async () => {
  const u = location.origin + T.path + '#nic';
  try { await navigator.clipboard.writeText(u); $('share').textContent = T.copied; setTimeout(() => $('share').textContent = T.nshare, 2200) } catch { prompt(T.nshare, u) }
};

$('play').onclick = () => { const v = $('vid'); v.controls = true; v.play(); $('play').hidden = true };

// Pilot message: copied for the visitor to paste into Instagram
$('pf').onsubmit = e => {
  e.preventDefault();
  const n = $('f1').value.trim(), s = $('f2').value.trim();
  $('fe').hidden = !!(n && s);
  if (!n || !s) return (n ? $('f2') : $('f1')).focus();
  const text = T.msg.replace('{n}', () => n).replace('{s}', () => s).replace('{q}', () => $('f3').value.trim()).trim();
  const ok = () => { $('fo').hidden = false }, bad = () => { $('fo').hidden = false; $('fd').hidden = true; $('ft').hidden = false; $('ft').value = text; $('ft').select() };
  navigator.clipboard ? navigator.clipboard.writeText(text).then(ok, bad) : bad();
  window.open('https://ig.me/m/niyama.app', '_blank', 'noopener');
};

// Public email, only when the owner has set one
if (window.CONTACT) ['em', 'em2'].forEach(i => { $(i).href = 'mailto:' + window.CONTACT; $(i).hidden = false });

const left = Math.ceil((new Date('2027-03-01T00:00:00+05:30') - Date.now()) / 864e5);
$('days').textContent = left > 0 ? T.dl.replace('{d}', left) : T.dz;
})();
