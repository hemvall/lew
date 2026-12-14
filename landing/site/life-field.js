(() => {
  const canvas = document.getElementById('lifeField');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = 8;
  let cols = 0, rows = 0, cells, glow, last = 0, frame = 0;
  const at = (x, y) => ((y + rows) % rows) * cols + (x + cols) % cols;

  function seed() {
    cells = new Uint8Array(cols * rows);
    glow = new Float32Array(cells.length);
    for (let i = 0; i < cells.length; i++) cells[i] = Math.random() < .28 ? 1 : 0;
  }

  function resize() {
    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.querySelector('.site-nav__inner').offsetHeight + 64;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    cols = Math.ceil(width / step);
    rows = Math.ceil(height / step);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    seed();
    draw();
  }

  function evolve() {
    const next = new Uint8Array(cells.length);
    let alive = 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (dx || dy) neighbors += cells[at(x + dx, y + dy)];
      }
      const i = at(x, y);
      next[i] = cells[i] ? +(neighbors === 2 || neighbors === 3) : +(neighbors === 3);
      alive += next[i];
    }
    cells = next;
    if (alive < cells.length * .09) seed();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = at(x, y);
      glow[i] += ((cells[i] ? 1 : 0) - glow[i]) * (cells[i] ? .18 : .09);
      if (glow[i] < .04) continue;
      ctx.fillStyle = `rgba(82, 88, 84, ${Math.min(.24, glow[i] * .22)})`;
      ctx.fillRect(x * step + 2, y * step + 2, 3, 3);
    }
  }

  function tick(time) {
    if (time - last > 330) { evolve(); last = time; }
    draw();
    frame = requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    if (!document.hidden && !reduced) frame = requestAnimationFrame(tick);
  });
  addEventListener('resize', resize);
  resize();
  if (!reduced) frame = requestAnimationFrame(tick);
})();
