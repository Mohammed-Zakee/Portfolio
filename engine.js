// Niyama rules engine. Plain functions, no network, no AI: every decision here can be explained.
// Rule numbers: DNFBP (Customer Due Diligence) Rules, No. 2 of 2026, Gazette Extraordinary 2511/55.
(function (root) {
  const THRESHOLD_USD = 15000;

  // Sri Lankan NIC -> birth date and sex. Old: YYDDDSSSSV/X, new: YYYYDDDSSSSS.
  // Day numbers always count 29 February, and women have 500 added.
  function decodeNIC(raw) {
    const s = String(raw || '').replace(/[\s-]/g, '').toUpperCase();
    let y, d;
    if (/^\d{9}[VX]$/.test(s)) { y = 1900 + +s.slice(0, 2); d = +s.slice(2, 5); }
    else if (/^\d{12}$/.test(s)) { y = +s.slice(0, 4); d = +s.slice(4, 7); }
    else return { ok: false, reason: 'format' };
    const sex = d > 500 ? 'F' : 'M';
    if (d > 500) d -= 500;
    if (d < 1 || d > 366 || y < 1900 || y > new Date().getFullYear()) return { ok: false, reason: 'date' };
    const len = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let m = 0; while (d > len[m]) d -= len[m++];
    if (m === 1 && d === 29 && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) return { ok: false, reason: 'date' };
    const p = n => String(n).padStart(2, '0');
    return { ok: true, dob: `${y}-${p(m + 1)}-${p(d)}`, sex };
  }

  // Is a customer file needed? Rule 21.
  function fileNeeded(f) {
    if (f.suspicious) return { needed: true, why: 'suspicion', rule: '21(h)' };
    if (f.trade === 'property') return { needed: true, why: 'property', rule: '21' };
    const amt = +f.amount || 0, linked = +f.linked || 0, rate = +f.rate || 0;
    if (!amt || (f.currency === 'LKR' && !rate)) return { needed: null, why: 'unknown', rule: '21' };
    const usd = f.currency === 'LKR' ? (amt + linked) / rate : amt + linked;
    if (f.pay !== 'cash') return { needed: false, why: 'notcash', rule: '21', usd };
    return usd >= THRESHOLD_USD ? { needed: true, why: 'cash', rule: '21', usd } : { needed: false, why: 'below', rule: '21', usd };
  }

  // A suggestion only: the compliance officer can always raise it.
  function risk(f) {
    const high = [], med = [];
    if (f.pep === 'yes') high.push('pep');
    if (f.country === 'yes') high.push('country');
    if (f.suspicious) high.push('suspicious');
    if (f.remote === 'yes') med.push('remote');
    if (f.third === 'yes') med.push('third');
    if (f.odd === 'yes') med.push('odd');
    const level = high.length || med.length >= 2 ? 'high' : med.length ? 'medium' : 'low';
    return { level, reasons: high.concat(med) };
  }

  const REQUIRED = ['name', 'nic', 'dob', 'nationality', 'address', 'phone', 'job', 'purpose', 'funds'];
  const ASK = ['pep', 'country', 'remote', 'third', 'odd'];

  function missing(f) {
    const m = REQUIRED.filter(k => !String(f[k] || '').trim());
    if (!f.idseen) m.push('idseen');
    if (!f.screen) m.push('screen');
    ASK.forEach(k => { if (!f[k]) m.push(k); });
    if (risk(f).level === 'high' && !String(f.wealth || '').trim()) m.push('wealth');
    return m;
  }

  function status(f) {
    if (f.screen === 'match') return 'stop';
    const n = fileNeeded(f);
    if (n.needed === false) return 'notneeded';
    if (missing(f).length || n.needed === null || dobClash(f)) return 'open';
    return f.approver && f.approvedOn ? 'approved' : 'ready';
  }

  function dobClash(f) {
    const n = decodeNIC(f.nic);
    return !!(n.ok && f.dob && n.dob !== f.dob);
  }

  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };

  // Two working days for a suspicious transaction report (FTRA s.7). Pass public holidays as ISO dates.
  function reportBy(from, holidays = [], days = 2) {
    const d = day(from);
    while (days > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6 !== 0 && !holidays.includes(iso(d))) days--; }
    return iso(d);
  }
  // Keep records for at least six years (rule 55).
  function keepUntil(from) { const d = day(from); d.setFullYear(d.getFullYear() + 6); return iso(d); }

  // Reads the obvious parts of a pasted message without sending it anywhere.
  function readMessage(t) {
    const out = {}; t = String(t || '');
    const nic = t.match(/\b(\d{12}|\d{9}\s?[VvXx])\b/); if (nic) out.nic = nic[1].replace(/\s/g, '').toUpperCase();
    const ph = t.match(/(?:\+94|\b0)[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/); if (ph) out.phone = ph[0].trim();
    const keys = { name: 'name|නම|பெயர்', address: 'address|ලිපිනය|முகவரி', job: 'job|occupation|work|රැකියාව|தொழில்', purpose: 'purpose|reason|අරමුණ|நோக்கம்', funds: 'source of funds|funds|money from|මුදල් ලැබුණු ආකාරය|பணம் வந்த வழி', nationality: 'nationality|ජාතිකත්වය|குடியுரிமை' };
    for (const k in keys) { const m = t.match(new RegExp('^\\s*(?:' + keys[k] + ')\\s*[:\\-]\\s*(.+)$', 'im')); if (m) out[k] = m[1].trim(); }
    const n = decodeNIC(out.nic); if (n.ok) out.dob = n.dob;
    return out;
  }

  const api = { THRESHOLD_USD, REQUIRED, ASK, decodeNIC, fileNeeded, risk, missing, status, dobClash, reportBy, keepUntil, readMessage, iso };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Niyama = api;
})(typeof self !== 'undefined' ? self : this);
