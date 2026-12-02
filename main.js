// Charles Ongchangco — page script. Everything here is progressive: without it the page reads complete.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- entrances: reveal once, staggered inside groups ---------- */
(() => {
  document.querySelectorAll('.tiles, .frames__row, .rows').forEach((g) => {
    [...g.children].forEach((el, i) => el.style.setProperty('--k', i % 6));
  });
  // groups reveal their children together (a sideways row's hidden modules never cross the viewport)
  const groups = document.querySelectorAll('.tiles, .frames__row, .rows');
  const singles = document.querySelectorAll('[data-reveal]');
  const all = [...singles, ...document.querySelectorAll('.tile, .mod, .row')];
  if (!('IntersectionObserver' in window)) { all.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const t = e.target;
      if (t.matches('.tiles, .frames__row, .rows')) [...t.children].forEach((c) => c.classList.add('is-in'));
      else t.classList.add('is-in');
      io.unobserve(t);
    }
  }, { rootMargin: '0px 0px 40% 0px', threshold: 0 });
  singles.forEach((el) => io.observe(el));
  groups.forEach((el) => io.observe(el));
  // safety net: anything above the bottom of the screen after load is shown
  const sweep = () => all.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-in'); });
  addEventListener('load', () => setTimeout(sweep, 2500));
  addEventListener('scroll', () => { clearTimeout(sweep.t); sweep.t = setTimeout(sweep, 400); }, { passive: true });
})();

/* ---------- the viewer: crossfade from the clip to the portrait as the letter arrives ---------- */
(() => {
  const views = document.querySelectorAll('.viewer');
  const letter = document.querySelector('#about');
  const video = document.querySelector('.viewer video');
  if (!letter || !views.length) return;
  const set = (name) => views.forEach((v) => v.classList.toggle('is-on', v.dataset.view === name));
  new IntersectionObserver(([e]) => {
    set(e.isIntersecting ? 'about' : 'top');
    if (video) e.isIntersecting ? video.pause() : (!reduce && video.play().catch(() => {}));
  }, { rootMargin: '-45% 0px -45% 0px' }).observe(letter);
  if (video && reduce) { video.removeAttribute('autoplay'); video.pause(); }
  document.addEventListener('visibilitychange', () => { if (video && document.hidden) video.pause(); });
})();

/* ---------- films: one pinned stage; each title tears at the seam and closes when its project is centred ---------- */
(() => {
  const track = document.querySelector('.tear');
  const projs = [...document.querySelectorAll('.proj')];
  if (!track || !projs.length) return;
  const N = projs.length;
  const parts = projs.map((p) => ({ p, panes: p.querySelectorAll('.tear__pane'), halves: p.querySelectorAll('.tear__half') }));
  let ticking = false;
  const phone = matchMedia('(max-width: 720px)'); // phones get a plain stack, no pinned stage
  const update = () => {
    ticking = false;
    if (phone.matches) {
      parts.forEach(({ p, panes, halves }) => {
        ['opacity', 'visibility', 'z-index', 'pointer-events'].forEach((k) => p.style.removeProperty(k)); p.removeAttribute('aria-hidden');
        [...panes, ...halves].forEach((el) => el.style.removeProperty('transform'));
      });
      return;
    }
    const vh = innerHeight, r = track.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 2) return;
    const prog = Math.min(1, Math.max(0, -r.top / (r.height - vh))) * N; // 0 … N
    parts.forEach(({ p, panes, halves }, i) => {
      const o = (prog - i - 0.5) * 2;          // -1 entering, 0 centred, +1 leaving
      // a hard cut between projects, made where the frame is most torn
      const vis = i === Math.min(N - 1, Math.floor(prog)) ? 1 : 0;
      p.style.opacity = vis;
      p.style.visibility = vis > 0.02 ? 'visible' : 'hidden';
      p.style.zIndex = vis > 0.5 ? 2 : 1;
      p.style.pointerEvents = vis > 0.5 ? 'auto' : 'none';
      p.setAttribute('aria-hidden', vis > 0.5 ? 'false' : 'true');
      if (reduce) return;
      const c = Math.max(-1, Math.min(i === N - 1 ? 0 : 1, o)); // the last frame stays whole as it leaves
      const pane = c * vh * 0.12, title = c * vh * 0.16;
      panes[0].style.transform = `translate3d(0, ${-pane}px, 0)`;
      panes[1].style.transform = `translate3d(0, ${pane}px, 0)`;
      halves[0].style.transform = `translate3d(0, ${-title}px, 0)`;
      halves[1].style.transform = `translate3d(0, ${title}px, 0)`;
    });
  };
  projs[0].classList.add('is-first');
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  phone.addEventListener('change', update);
  update();
})();

/* ---------- the grade: a vectorscope and palette read from the frame's own pixels ---------- */
(() => {
  const canvas = document.querySelector('.grade__scope');
  const data = window.SCOPE_DATA || {};
  if (!canvas || !canvas.getContext) { document.documentElement.classList.add('no-canvas'); return; }
  const ctx = canvas.getContext('2d');
  const tabs = [...document.querySelectorAll('.grade__tabs [data-frame]')];
  const frameImg = document.querySelector('.grade__frame img');
  const outHue = document.querySelector('[data-out="hue"]');
  const outSkin = document.querySelector('[data-out="skin"]');
  const watch = document.querySelector('[data-out="watch"]');
  const swatches = document.querySelector('.grade__swatches');
  const frames = {
    'altitude':   { src: 'media/altitude.jpg',   alt: 'Frame from Altitude: a flight attendant walks towards a plane in a hangar at sunset', href: 'https://drive.google.com/file/d/1N9NCkPz1npHo7orwd9v3PE0eshfbOZoa/view' },
    'taralets-1': { src: 'media/taralets-1.jpg', alt: 'Frame from Taralets Pinas: a man in a checked shirt on a boat at sea', href: 'https://www.youtube.com/watch?v=kxjVaNgMomo' },
    'makisig-1':  { src: 'media/makisig-1.jpg',  alt: 'Frame from Makisig: a fighter in green under the gym lights', href: 'https://www.youtube.com/watch?v=qX4X4L1CY_8' },
    'lastgame-1': { src: 'media/lastgame-1.jpg', alt: 'Frame from Last Game: two girls smiling on a lawn', href: 'https://www.youtube.com/watch?v=lD5yPhEjUHE' },
  };
  const S = canvas.width, C = S / 2, R = S * 0.46;
  const ZOOM = 2.2; // most graded frames sit near the centre; zoom like a colorist does
  const SKIN = 123 * Math.PI / 180;
  let current = 0, anim = 0;

  const graticule = () => {
    ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(237,235,230,.22)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(C, C, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(237,235,230,.10)';
    ctx.beginPath(); ctx.arc(C, C, R * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C - R, C); ctx.lineTo(C + R, C); ctx.moveTo(C, C - R); ctx.lineTo(C, C + R); ctx.stroke();
    // skin-tone line
    ctx.strokeStyle = 'rgba(212,42,32,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(C, C); ctx.lineTo(C + Math.cos(SKIN) * R, C - Math.sin(SKIN) * R); ctx.stroke();
    // colour targets at 75%
    const targets = [['R',[191,0,0]],['Mg',[191,0,191]],['B',[0,0,191]],['Cy',[0,191,191]],['G',[0,191,0]],['Yl',[191,191,0]]];
    ctx.font = '500 22px Switzer, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [lab, rgb] of targets) {
      const [x, y] = toScope(...rgb, 1.12 / ZOOM);
      ctx.fillStyle = 'rgba(237,235,230,.55)'; ctx.fillText(lab, x, y);
    }
  };
  // BT.709 Cb/Cr, scaled so a 75% bar lands near the outer ring
  function toScope(r, g, b, k = 1) {
    r /= 255; g /= 255; b /= 255;
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const cb = (b - y) / 1.8556, cr = (r - y) / 1.5748;
    const s = R * 1.75 * k * ZOOM;
    return [C + cb * s, C - cr * s];
  }
  function analyse(img) {
    const w = 200, h = Math.round(200 * img.naturalHeight / img.naturalWidth);
    const off = document.createElement('canvas'); off.width = w; off.height = h;
    const o = off.getContext('2d'); o.drawImage(img, 0, 0, w, h);
    const px = o.getImageData(0, 0, w, h).data;
    const pts = [], buckets = new Map(); let skin = 0, chroma = 0, hx = 0, hy = 0;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const [x, y] = toScope(r, g, b);
      pts.push(x, y, r, g, b);
      const dx = x - C, dy = C - y, mag = Math.hypot(dx, dy);
      if (mag > R * 0.06) {
        const a = Math.atan2(dy, dx); let d = Math.abs(a - SKIN); if (d > Math.PI) d = 2 * Math.PI - d;
        if (d < 0.17) skin++;
        chroma++; hx += dx; hy += dy;
      }
      const key = (r >> 5) << 6 | (g >> 5) << 3 | (b >> 5);
      const bk = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 }; bk.n++; bk.r += r; bk.g += g; bk.b += b; buckets.set(key, bk);
    }
    const n = px.length / 4;
    // dominant hue: hue of the mean of the chroma vectors, in the RGB hue sense
    const mean = [...buckets.values()].sort((a, b) => b.n - a.n);
    const picks = [];
    for (const bk of mean) {
      const c = [bk.r / bk.n, bk.g / bk.n, bk.b / bk.n];
      if (picks.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 48)) picks.push(c);
      if (picks.length === 5) break;
    }
    picks.sort((a, b) => (a[0] * .2126 + a[1] * .7152 + a[2] * .0722) - (b[0] * .2126 + b[1] * .7152 + b[2] * .0722));
    // the frame's overall cast: the mean chroma vector, named by its angle on the scope
    const ang = (Math.atan2(hy, hx) * 180 / Math.PI + 360) % 360, strength = Math.hypot(hx, hy) / Math.max(1, chroma);
    return { pts, skin: Math.round(skin / n * 100), hue: strength < R * 0.03 ? 'neutral' : scopeName(ang), picks };
  }
  // angles of the colours on a BT.709 vectorscope (degrees, counter-clockwise from +B-Y)
  const NAMES = [[103,'red'],[128,'orange'],[150,'amber'],[167,'yellow'],[204,'yellow-green'],[241,'green'],[262,'teal'],[283,'cyan'],[315,'sky blue'],[347,'blue'],[24,'violet'],[61,'magenta'],[82,'pink']];
  function scopeName(a) { let best = NAMES[0], d0 = 999; for (const nm of NAMES) { let d = Math.abs(a - nm[0]); if (d > 180) d = 360 - d; if (d < d0) { d0 = d; best = nm; } } return best[1]; }
  function draw(res, t) {
    graticule();
    const { pts } = res; const total = pts.length / 5; const upto = Math.floor(total * t);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < upto; i++) {
      const j = i * 5;
      ctx.fillStyle = `rgba(${pts[j + 2]},${pts[j + 3]},${pts[j + 4]},0.16)`;
      ctx.fillRect(pts[j] - 1.5, pts[j + 1] - 1.5, 3, 3);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  const hex = (c) => '#' + c.map((v) => (256 + Math.round(v)).toString(16).slice(1)).join(''); // colour code, not a label
  const lum = (c) => (c[0] * .2126 + c[1] * .7152 + c[2] * .0722) / 255;

  function show(i) {
    current = (i + tabs.length) % tabs.length;
    const key = tabs[current].dataset.frame, f = frames[key];
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === current)); t.tabIndex = k === current ? 0 : -1; });
    frameImg.style.opacity = 0;
    setTimeout(() => { frameImg.src = f.src; frameImg.alt = f.alt; frameImg.style.opacity = 1; }, 160);
    watch.href = f.href;
    const img = new Image();
    img.onload = () => {
      let res;
      try { res = analyse(img); } catch { document.documentElement.classList.add('no-canvas'); return; }
      outHue.textContent = res.hue; outSkin.textContent = res.skin + '%';
      swatches.innerHTML = res.picks.map((c) => `<li style="background:${hex(c)};color:${lum(c) > 0.5 ? '#111' : '#fff'}">${hex(c)}</li>`).join('');
      cancelAnimationFrame(anim);
      if (reduce) { draw(res, 1); return; }
      const t0 = performance.now();
      const step = (now) => { const t = Math.min(1, (now - t0) / 900); draw(res, 1 - Math.pow(1 - t, 3)); if (t < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step);
    };
    img.src = data[key] || f.src;
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => show(k)));
  document.querySelector('.grade__tabs').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(current + (e.key === 'ArrowRight' ? 1 : -1)); tabs[current].focus(); }
  });
  document.querySelector('[data-next]').addEventListener('click', () => show(current + 1));
  graticule();
  // draw the first frame when the section comes near
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { show(0); ob.disconnect(); } }, { rootMargin: '200px' }).observe(canvas);
})();

/* ---------- spots: the row in the middle of the screen is active, its frame takes the plate ---------- */
(() => {
  const rows = [...document.querySelectorAll('.row')];
  const pics = [...document.querySelectorAll('.spots__pic img')];
  if (!rows.length) return;
  const activate = (i) => {
    rows.forEach((r, k) => r.classList.toggle('is-on', k === i));
    pics.forEach((p) => p.classList.toggle('is-on', +p.dataset.for === i));
  };
  rows.forEach((r, i) => {
    r.addEventListener('mouseenter', () => activate(i));
    r.addEventListener('focusin', () => activate(i));
  });
  const phone = matchMedia('(max-width: 720px)');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) activate(rows.indexOf(e.target));
  }, { rootMargin: phone.matches ? '-45% 0px -50% 0px' : '-48% 0px -48% 0px' });
  rows.forEach((r) => io.observe(r));
})();

/* ---------- frames: drag the row sideways with a mouse ---------- */
(() => {
  const row = document.querySelector('.frames__row');
  if (!row) return;
  let down = false, x0 = 0, s0 = 0, moved = 0;
  row.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; x0 = e.clientX; s0 = row.scrollLeft; row.classList.add('is-dragging'); });
  addEventListener('pointermove', (e) => { if (!down) return; moved = e.clientX - x0; row.scrollLeft = s0 - moved; });
  addEventListener('pointerup', () => { if (!down) return; down = false; row.classList.remove('is-dragging'); });
  row.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); row.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * row.clientWidth * 0.6, behavior: reduce ? 'auto' : 'smooth' }); }
  });
})();

/* ---------- the bar: shown once the card's links leave the screen; the section under it is marked ---------- */
(() => {
  const bar = document.getElementById('bar');
  const cardNav = document.querySelector('.card__nav');
  if (!bar || !cardNav || !('IntersectionObserver' in window)) { if (bar) { bar.classList.add('is-on'); bar.removeAttribute('inert'); } return; }
  new IntersectionObserver(([e]) => {
    const on = !e.isIntersecting && e.boundingClientRect.top < 0;
    bar.classList.toggle('is-on', on);
    on ? bar.removeAttribute('inert') : bar.setAttribute('inert', '');
  }).observe(cardNav);
  const links = [...bar.querySelectorAll('[data-sec]')];
  const secs = links.map((a) => document.getElementById(a.dataset.sec)).filter(Boolean);
  const mark = (id) => links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.sec === id)));
  // the current section is the last one whose top has passed the middle of the screen;
  // Frames counts as Spots, and nothing is marked over the card or at Contact
  const contact = document.getElementById('contact');
  let t = false;
  const update = () => {
    t = false;
    const mid = innerHeight * 0.5;
    let cur = '';
    for (const el of secs) if (el.getBoundingClientRect().top <= mid) cur = el.id;
    if (contact.getBoundingClientRect().top <= mid) cur = '';
    mark(cur);
  };
  addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();
