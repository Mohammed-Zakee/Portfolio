/* Zakee Nowfal portfolio — interactions. No tracking, no stored visitor input. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- hero name: split letters, weight follows the cursor ---------- */
  const name = $('#heroName');
  const chars = [];
  if (name) {
    let i = 0;
    $$('.hero__word', name).forEach(word => {
      const text = word.textContent.trim();
      word.textContent = '';
      for (const c of text) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c;
        s.style.setProperty('--i', i++);
        word.appendChild(s);
        chars.push(s);
      }
    });
  }
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));
  setTimeout(() => root.classList.add('is-settled'), 2200);

  if (name && !reduce && matchMedia('(hover: hover)').matches) {
    let centers = [];
    const measure = () => { centers = chars.map(c => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY }; }); };
    let raf = 0, mx = -1e4, my = -1e4;
    const update = () => {
      raf = 0;
      if (centers.length !== chars.length) measure();
      const radius = Math.max(innerWidth * 0.16, 180);
      chars.forEach((c, k) => {
        const d = Math.hypot(centers[k].x - mx, centers[k].y - my);
        const t = Math.max(0, 1 - d / radius);
        const w = Math.round(700 - t * 500);
        c.style.setProperty('--w', w);
        c.classList.toggle('is-hot', t > 0.55);
      });
    };
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY + scrollY; if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    document.addEventListener('pointerleave', () => { mx = my = -1e4; update(); });
    addEventListener('resize', measure);
    document.fonts ? document.fonts.ready.then(() => setTimeout(measure, 1600)) : setTimeout(measure, 1600);
    setTimeout(measure, 2400);
  }

  /* ---------- nav: scrolled state, active section, clock, mobile menu ---------- */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const links = $$('.nav__links a');
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['work', 'about', 'experience', 'community', 'certificates', 'contact'].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });

  const clock = $('#clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' });
    const tick = () => { clock.textContent = 'Colombo ' + fmt.format(new Date()); };
    tick(); setInterval(tick, 20000);
  }

  const menuBtn = $('#menuBtn'), menu = $('#mobileMenu');
  const setMenu = open => {
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* ---------- Verity sentiment lab ---------- */
  const lab = window.PortfolioLab;
  const input = $('#labInput'), out = $('#labOut'), badge = $('#labLabel'), meter = $('#labMeter');
  const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const runLab = () => {
    if (!lab || !input) return;
    const text = input.value;
    const r = lab.sentiment(text);
    const lex = window.VERITY_LEXICON;
    // Re-walk tokens to mark them in place, mirroring PortfolioLab.sentiment.
    const tokens = [];
    text.replace(/\b[a-zA-Z']+\b/g, (m, idx) => { tokens.push({ m, idx }); return m; });
    let html = '', last = 0;
    tokens.forEach((t, k) => {
      const w = t.m.toLowerCase();
      let dir = lex.positive.includes(w) ? 1 : lex.negative.includes(w) ? -1 : 0;
      if (!dir) return;
      const flipped = k > 0 && lex.negation.includes(tokens[k - 1].m.toLowerCase());
      if (flipped) dir *= -1;
      html += escapeHtml(text.slice(last, t.idx)) + `<mark class="${dir > 0 ? 'pos' : 'neg'}${flipped ? ' flip' : ''}">${escapeHtml(t.m)}</mark>`;
      last = t.idx + t.m.length;
    });
    html += escapeHtml(text.slice(last));
    out.innerHTML = text.trim() ? html : 'Type a sentence, like a short restaurant review.';
    badge.textContent = r.label; badge.dataset.label = r.label;
    meter.style.left = (r.score * 100) + '%';
  };
  if (input) { input.addEventListener('input', runLab); runLab(); }

  /* ---------- Transaction Signals ---------- */
  const range = $('#threshold'), plot = $('#signalsPlot');
  if (lab && range && plot) {
    const ctx = plot.getContext('2d');
    const base = lab.evaluate(0).rows;
    const maxScore = 5;
    // Stable vertical jitter per record so the dots don't jump around.
    const jitter = base.map((_, i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1);
    const draw = th => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const W = plot.clientWidth, H = plot.clientHeight;
      plot.width = W * dpr; plot.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const x = s => 8 + Math.min(s, maxScore) / maxScore * (W - 16);
      ctx.fillStyle = 'rgba(195,180,255,0.08)';
      ctx.fillRect(x(th), 0, W - x(th), H);
      base.forEach((r, i) => {
        const flagged = r.score >= th;
        ctx.beginPath();
        ctx.arc(x(r.score), 10 + jitter[i] * (H - 20), r.anomaly ? 4 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = r.anomaly ? (flagged ? '#8ee3b4' : '#ff8f8f') : (flagged ? '#ffc46b' : 'rgba(160,164,198,0.45)');
        ctx.fill();
      });
      ctx.strokeStyle = '#c3b4ff'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(x(th), 0); ctx.lineTo(x(th), H); ctx.stroke(); ctx.setLineDash([]);
    };
    const pct = v => v == null ? 'n/a' : Math.round(v * 100) + '%';
    const update = () => {
      const th = parseFloat(range.value);
      const r = lab.evaluate(th);
      $('#thresholdOut').textContent = th.toFixed(1) + ' σ';
      $('#precisionOut').textContent = pct(r.precision);
      $('#recallOut').textContent = pct(r.recall);
      $('#flaggedOut').textContent = r.tp + r.fp;
      draw(th);
    };
    range.addEventListener('input', update);
    addEventListener('resize', update);
    update();
  }

  /* ---------- video dialog ---------- */
  const vModal = $('#videoModal'), video = $('#videoEl');
  $$('[data-video]').forEach(btn => btn.addEventListener('click', () => {
    video.innerHTML = `<source src="${btn.dataset.video}" type="video/mp4"><track kind="captions" src="${btn.dataset.captions}" srclang="en" label="English" default>`;
    $('#videoTitle').textContent = btn.dataset.title;
    video.load();
    vModal.showModal();
    video.play().catch(() => {});
  }));
  vModal.addEventListener('close', () => video.pause());

  $$('dialog').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });

  /* ---------- certificates: filter + viewer ---------- */
  const certItems = $$('#certs li');
  $$('.filter').forEach(f => f.addEventListener('click', () => {
    $$('.filter').forEach(b => { b.classList.toggle('is-active', b === f); b.setAttribute('aria-pressed', b === f); });
    const cat = f.dataset.filter;
    certItems.forEach(li => { li.hidden = cat !== 'all' && li.dataset.cat !== cat; });
  }));
  const cModal = $('#certModal');
  let current = 0;
  const visible = () => certItems.filter(li => !li.hidden);
  const showCert = li => {
    const b = $('button', li);
    current = visible().indexOf(li);
    $('#certTitle').textContent = b.dataset.title;
    $('#certMeta').textContent = `${b.dataset.issuer}, ${b.dataset.kind.toLowerCase()}`;
    const img = $('#certImg'); img.src = b.dataset.full; img.alt = `${b.dataset.title} certificate from ${b.dataset.issuer}`;
    const v = $('#certVerify');
    if (b.dataset.verify) { v.href = b.dataset.verify; v.hidden = false; } else v.hidden = true;
  };
  certItems.forEach(li => $('button', li).addEventListener('click', () => { showCert(li); cModal.showModal(); }));
  const step = n => { const v = visible(); showCert(v[(current + n + v.length) % v.length]); };
  $('#certPrev').addEventListener('click', () => step(-1));
  $('#certNext').addEventListener('click', () => step(1));
  cModal.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });

  /* ---------- contact ---------- */
  const copy = $('#copyEmail');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('mohammedzakee2006@gmail.com'); $('span', copy).textContent = 'Copied'; }
    catch { $('span', copy).textContent = 'Select and copy'; }
    setTimeout(() => { $('span', copy).textContent = 'Copy'; }, 2000);
  });

  const form = $('#contactForm'), status = $('#formStatus'), send = $('#sendBtn');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    send.disabled = true; status.className = 'form__status'; status.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error();
      form.reset(); status.classList.add('ok'); status.textContent = 'Message sent. I’ll reply by email.';
    } catch {
      status.classList.add('err'); status.textContent = 'That didn’t send. Email me directly at mohammedzakee2006@gmail.com.';
    } finally { send.disabled = false; }
  });
})();

/* ---------- Motion layer ---------- */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Stagger groups: give repeated items data-reveal and an index.
  const groups = ['.cards > .card', '.index__list li', '.timeline li', '.orgs > .org', '#certs li', '.hero__facts > div', '.socials li'];
  groups.forEach(sel => $$(sel).forEach((el, k) => { el.setAttribute('data-reveal', ''); el.style.setProperty('--k', k % 6); }));

  // Split headings into letters for the blur-stagger.
  $$('.split').forEach(h => {
    const text = h.textContent; h.setAttribute('aria-label', text); h.textContent = '';
    // Letters are grouped per word so a heading only wraps between words, never mid-word.
    let i = 0;
    text.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { h.appendChild(document.createTextNode(' ')); i += part.length; return; }
      const w = document.createElement('span'); w.className = 'word2'; w.setAttribute('aria-hidden', 'true');
      [...part].forEach(c => { const s = document.createElement('span'); s.className = 'ch2'; s.textContent = c; s.style.setProperty('--i', i++); w.appendChild(s); });
      h.appendChild(w);
    });
  });

  const reveal = $$('[data-reveal], .split');
  if (reduce || !('IntersectionObserver' in window)) { reveal.forEach(el => el.classList.add('in')); }
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveal.forEach(el => io.observe(el));
  }

  // Counter: hero numbers count up after the name lands.
  const counters = $$('[data-count]');
  const runCount = el => {
    const end = +el.dataset.count, suffix = el.dataset.suffix || '', dur = 1400, t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(end * e) + suffix; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if (!reduce) { counters.forEach(el => { el.textContent = '0' + (el.dataset.suffix || ''); }); setTimeout(() => counters.forEach(runCount), 1100); }

  // Scroll-linked: progress bar, portrait parallax, timeline draw.
  const root = document.documentElement, portrait = document.querySelector('.hero__portrait'), tl = document.querySelector('.timeline');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const max = root.scrollHeight - innerHeight;
    root.style.setProperty('--scroll', max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (reduce) return;
    if (portrait && scrollY < innerHeight * 1.5) portrait.style.setProperty('--py', (scrollY * 0.18).toFixed(1));
    if (tl) { const r = tl.getBoundingClientRect(); const p = (innerHeight * 0.7 - r.top) / r.height; tl.style.setProperty('--draw', Math.max(0, Math.min(1, p)).toFixed(3)); }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if (reduce || !fine) return;

  // Spring physics: magnetic buttons.
  $$('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.classList.add('is-pulling');
      b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.3).toFixed(1));
      b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.4).toFixed(1));
    });
    b.addEventListener('pointerleave', () => { b.classList.remove('is-pulling'); b.style.setProperty('--mx', 0); b.style.setProperty('--my', 0); });
  });

  // 3D tilt + glow spotlight.
  $$('.tilt').forEach(c => {
    const max = c.classList.contains('org--wide') ? 3 : 5;
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.classList.add('is-tilting');
      c.style.setProperty('--ry', ((x - 0.5) * max * 2).toFixed(2));
      c.style.setProperty('--rx', ((0.5 - y) * max * 2).toFixed(2));
      c.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('is-tilting'); c.style.setProperty('--rx', 0); c.style.setProperty('--ry', 0); });
  });
})();
