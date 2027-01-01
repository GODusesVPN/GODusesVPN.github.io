(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ───────── terminator ───────── */
  const hero = document.getElementById('hero');
  const term = document.getElementById('terminator');
  const vert = matchMedia('(max-width:700px)');
  let split = vert.matches ? 56 : 62;
  const setSplit = v => {
    split = Math.max(2, Math.min(98, v));
    root.style.setProperty('--split', split + '%');
    term.setAttribute('aria-valuenow', Math.round(split));
  };
  // opening gesture: night sweeps in from the right
  if (reduce) setSplit(split);
  else {
    const t0 = performance.now(), from = 100, to = split;
    const ease = t => 1 - Math.pow(1 - t, 3);
    const step = now => {
      const t = Math.min(1, (now - t0) / 1400);
      setSplit(from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(step);
    };
    setSplit(100); requestAnimationFrame(step);
  }
  let dragging = false;
  const pointTo = (x, y) => { const r = hero.getBoundingClientRect(); setSplit(vert.matches ? (y - r.top) / r.height * 100 : (x - r.left) / r.width * 100); };
  term.addEventListener('pointerdown', e => { dragging = true; term.setPointerCapture(e.pointerId); });
  term.addEventListener('pointermove', e => { if (dragging) pointTo(e.clientX, e.clientY); });
  term.addEventListener('pointerup', () => dragging = false);
  term.addEventListener('pointercancel', () => dragging = false);
  hero.addEventListener('click', e => { if (e.target === term || term.contains(e.target)) return; pointTo(e.clientX, e.clientY); });
  term.addEventListener('keydown', e => {
    const k = e.key, d = e.shiftKey ? 10 : 2;
    if (k === 'ArrowLeft' || k === 'ArrowUp') { setSplit(split - d); e.preventDefault(); }
    if (k === 'ArrowRight' || k === 'ArrowDown') { setSplit(split + d); e.preventDefault(); }
    if (k === 'Home') setSplit(2);
    if (k === 'End') setSplit(98);
  });

  /* ───────── Rule 30 on the night side ───────── */
  const cv = document.getElementById('automaton');
  const ctx = cv.getContext('2d');
  const CELL = 5;
  let cols, rows, grid, row = 0, raf;
  const rule = 30;
  const init = () => {
    cols = Math.ceil(hero.clientWidth / CELL);
    rows = Math.ceil(hero.clientHeight / CELL);
    cv.width = cols; cv.height = rows;
    cv.style.width = '100%'; cv.style.height = '100%';
    grid = new Uint8Array(cols); grid[Math.floor(cols * .78)] = 1;
    row = 0;
    ctx.fillStyle = '#0c0c0a'; ctx.fillRect(0, 0, cols, rows);
    for (let i = 0; i < rows * 1.4; i++) drawRow();
  };
  const img = () => ctx.createImageData(cols, 1);
  const drawRow = () => {
    const line = img();
    for (let x = 0; x < cols; x++) {
      const o = x * 4;
      if (grid[x]) { line.data[o] = 242; line.data[o+1] = 183; line.data[o+2] = 5; line.data[o+3] = 255; }
      else { line.data[o] = 12; line.data[o+1] = 12; line.data[o+2] = 10; line.data[o+3] = 255; }
    }
    if (row < rows) { ctx.putImageData(line, 0, row); row++; }
    else { // scroll up one pixel
      ctx.drawImage(cv, 0, 1, cols, rows - 1, 0, 0, cols, rows - 1);
      ctx.putImageData(line, 0, rows - 1);
    }
    const next = new Uint8Array(cols);
    for (let x = 0; x < cols; x++) {
      const l = grid[(x - 1 + cols) % cols], c = grid[x], r = grid[(x + 1) % cols];
      next[x] = (rule >> ((l << 2) | (c << 1) | r)) & 1;
    }
    grid = next;
  };
  let last = 0;
  const loop = now => {
    if (now - last > 40) { drawRow(); last = now; }
    raf = requestAnimationFrame(loop);
  };
  init();
  if (!reduce) {
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); }
      else { cancelAnimationFrame(raf); raf = null; }
    });
    io.observe(hero);
  }
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(init, 200); });

  /* ───────── ledger + map ───────── */
  const A = window.ARTEFACTS, K = window.KINDS, S = window.STATUS;
  const svg = document.getElementById('map');
  const cap = document.getElementById('map-cap');
  const list = document.getElementById('rows');
  const filters = document.getElementById('filters');
  const NS = 'http://www.w3.org/2000/svg';
  const M = 48, W = 600;
  const px = v => M + v * (W - 2 * M);
  const py = v => W - M - v * (W - 2 * M);
  const kindColor = { machine: '#f2b705', institution: '#e9e4d6', satire: '#e2482a', text: '#c9a46a', field: '#8fb8a8' };

  const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  // axes
  svg.append(el('line', { x1: px(0), y1: py(.5), x2: px(1), y2: py(.5), class: 'axis' }));
  svg.append(el('line', { x1: px(.5), y1: py(0), x2: px(.5), y2: py(1), class: 'axis' }));
  svg.append(el('rect', { x: px(.5), y: M, width: px(1) - px(.5), height: W - 2 * M, fill: 'rgba(242,183,5,.025)' }));
  const lab = (t, x, y, anchor = 'middle', rot = 0) => {
    const e = el('text', { x, y, class: 'axis-label', 'text-anchor': anchor });
    if (rot) e.setAttribute('transform', `rotate(${rot} ${x} ${y})`);
    e.textContent = t; svg.append(e);
  };
  lab('structure · lux', px(0), W - 18, 'start');
  lab('intuition · nox', px(1), W - 18, 'end');
  lab('cosmos', 18, py(1), 'end', -90);
  lab('institution', 18, py(0), 'start', -90);

  const pts = {}, rowsById = {};
  A.forEach(a => {
    const g = el('g', { class: 'pt', 'data-id': a.id, tabindex: '-1' });
    const live = a.status === 'live';
    if (live) g.append(el('circle', { cx: px(a.x), cy: py(a.y), r: 10, fill: 'none', stroke: kindColor[a.kind], 'stroke-opacity': .35 }));
    const d = el('circle', { cx: px(a.x), cy: py(a.y), r: 5, fill: kindColor[a.kind], class: 'dot' });
    const t = el('text', { x: px(a.x) + 9, y: py(a.y) + 3.5, class: 'dot-label' });
    if (a.x > .82) { t.setAttribute('x', px(a.x) - 9); t.setAttribute('text-anchor', 'end'); }
    t.textContent = a.id;
    g.append(d, t);
    g.addEventListener('mouseenter', () => focus(a.id));
    g.addEventListener('mouseleave', () => focus(null));
    g.addEventListener('click', () => { toggle(a.id, true); rowsById[a.id].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); });
    svg.append(g); pts[a.id] = g;

    const li = document.createElement('li');
    li.className = 'row'; li.dataset.id = a.id; li.dataset.kind = a.kind;
    const bodyId = 'b' + a.id;
    li.innerHTML = `
      <button class="head" aria-expanded="false" aria-controls="${bodyId}">
        <span class="no">${a.id}</span>
        <span><span class="t">${a.title}</span><span class="m">${a.medium}${a.year ? ' · ' + a.year : ''}</span></span>
        <span class="badge ${a.status}">${S[a.status]}</span>
      </button>
      <div class="body" id="${bodyId}"><div>
        <p>${a.text}</p>
        ${a.url ? `<a class="open-link" href="${a.url}" target="_blank" rel="noopener">${a.label || 'open ' + a.url.replace('https://', '')} ↗</a>`
                : `<span class="no-link">${a.status === 'internal' ? '— in service, not public —' : a.status === 'workshop' ? '— still on the workbench —' : a.status === 'file' ? '— runs offline, as a single file —' : '— available on request —'}</span>`}
      </div></div>`;
    li.querySelector('.head').addEventListener('click', () => toggle(a.id));
    li.addEventListener('mouseenter', () => focus(a.id));
    li.addEventListener('mouseleave', () => focus(null));
    list.append(li); rowsById[a.id] = li;
  });

  function focus(id) {
    A.forEach(a => {
      pts[a.id].classList.toggle('on', a.id === id);
      rowsById[a.id].classList.toggle('on', a.id === id);
    });
    const a = A.find(x => x.id === id);
    cap.textContent = a ? `${a.id} — ${a.title} · ${K[a.kind]}` : '— hover a point —';
  }
  function toggle(id, force) {
    const li = rowsById[id], open = force ?? !li.classList.contains('open');
    li.classList.toggle('open', open);
    li.querySelector('.head').setAttribute('aria-expanded', open);
  }

  // filters
  const kinds = ['all', ...Object.keys(K)];
  kinds.forEach(k => {
    const b = document.createElement('button');
    const n = k === 'all' ? A.length : A.filter(a => a.kind === k).length;
    b.innerHTML = `${k === 'all' ? 'Everything' : K[k]}<span class="count">${n}</span>`;
    b.setAttribute('aria-pressed', k === 'all');
    b.addEventListener('click', () => {
      filters.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      A.forEach(a => {
        const show = k === 'all' || a.kind === k;
        rowsById[a.id].classList.toggle('hidden', !show);
        pts[a.id].classList.toggle('dim', !show);
      });
    });
    filters.append(b);
  });
})();
