(() => {
  const card = document.querySelector('[data-lew-actions]');
  const scene = document.querySelector('#lewScene');
  if (!scene) return;

  if (card) {
    const label = card.querySelector('[data-lew-action]');
    const progress = card.querySelector('.lew-progress span');
    const running = card.querySelector('.is-running');
    const tasks = [
      'Génération du rapport…',
      'Préparation des relances…',
      'Vérification des permissions…',
      'Synchronisation du CRM…'
    ];
    let index = 0;

    const restartProgress = () => {
      if (!progress) return;
      progress.style.animation = 'none';
      void progress.offsetWidth;
      progress.style.animation = '';
    };

    setInterval(() => {
      index = (index + 1) % tasks.length;
      if (label) label.textContent = tasks[index];
      if (running) {
        running.classList.remove('is-pop');
        void running.offsetWidth;
        running.classList.add('is-pop');
      }
      restartProgress();
    }, 3900);
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  scene.querySelectorAll('animateMotion').forEach(animation => animation.remove());

  const cards = [...scene.querySelectorAll('.lew-glass')];
  const paths = [...scene.querySelectorAll('.lew-link')];
  const nodes = [...scene.querySelectorAll('.lew-node')];
  const pairs = [[0,1],[1,2],[2,3],[3,0]];
  const hover = cards.map(() => ({active:0,target:0,x:0,y:0}));
  cards.forEach((el,i) => {
    el.addEventListener('pointerenter', () => { hover[i].target = 1; scene.dataset.activePanel = i; });
    el.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const box = el.getBoundingClientRect();
      hover[i].x = (event.clientX-box.left)/box.width-.5;
      hover[i].y = (event.clientY-box.top)/box.height-.5;
      el.style.setProperty('--shine-x', `${(hover[i].x+.5)*100}%`);
      el.style.setProperty('--shine-y', `${(hover[i].y+.5)*100}%`);
    });
    el.addEventListener('pointerleave', () => { hover[i].target = 0; hover[i].x = hover[i].y = 0; delete scene.dataset.activePanel; });
  });
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  scene.addEventListener('pointermove', (event) => {
    const box = scene.getBoundingClientRect();
    targetX = ((event.clientX - box.left) / box.width - .5);
    targetY = ((event.clientY - box.top) / box.height - .5);
  });

  scene.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
  });

  let frame;
  let previousTime;
  let visible = true;
  const tick = (time = 0) => {
    const elapsed = previousTime === undefined ? 16 : Math.min(time-previousTime,50);
    previousTime = time;
    const ease = 1-Math.exp(-elapsed/140);
    currentX += (targetX - currentX) * .055;
    currentY += (targetY - currentY) * .055;

    scene.style.setProperty('--scene-x', (-currentX * 4.2).toFixed(2) + 'px');
    scene.style.setProperty('--scene-y', (-currentY * 3.2).toFixed(2) + 'px');

    cards.forEach((el, i) => {
      const depth = 0;
      const state = hover[i];
      state.active += (state.target-state.active)*ease;
      const float = motion.matches ? 0 : Math.sin(time / (1450+i*150) + i*1.7)*4;
      el.style.setProperty('--ty', `${(float-(motion.matches ? 0 : state.active*1.5)).toFixed(2)}px`);
      el.style.setProperty('--lew-x', (currentX * depth).toFixed(2) + 'px');
      el.style.setProperty('--lew-y', (currentY * depth).toFixed(2) + 'px');
      el.style.setProperty('--rx', (motion.matches ? 0 : -state.y*state.active*1.2).toFixed(2) + 'deg');
      el.style.setProperty('--ry', (motion.matches ? 0 : state.x*state.active*1.2).toFixed(2) + 'deg');
      el.style.setProperty('--hover-scale', '1');
    });
    const bounds = scene.getBoundingClientRect();
    const boxes = cards.map(card => card.getBoundingClientRect());
    if (bounds.width && bounds.height) pairs.forEach(([a,b],i) => {
      const from = boxes[a], to = boxes[b];
      if (!from || !to || !paths[i]) return;
      const dx = to.left+to.width/2-from.left-from.width/2;
      const dy = to.top+to.height/2-from.top-from.height/2;
      const horizontal = Math.abs(dx) > Math.abs(dy);
      const direction = Math.sign(horizontal ? dx : dy) || 1;
      const sx = (from.left+from.width/2+(horizontal ? direction*from.width/2 : 0)-bounds.left)*1000/bounds.width;
      const sy = (from.top+from.height/2+(horizontal ? 0 : direction*from.height/2)-bounds.top)*640/bounds.height;
      const ex = (to.left+to.width/2-(horizontal ? direction*to.width/2 : 0)-bounds.left)*1000/bounds.width;
      const ey = (to.top+to.height/2-(horizontal ? 0 : direction*to.height/2)-bounds.top)*640/bounds.height;
      const bend = Math.max(36,Math.abs(horizontal ? ex-sx : ey-sy)*.45)*direction;
      // Route the lower connection around the character rather than through it.
      paths[i].setAttribute('d', i === 3
        ? `M${sx} ${sy} C${sx} 610 130 610 130 470 S${ex-40} ${ey} ${ex} ${ey}`
        : `M${sx} ${sy} C${sx+(horizontal?bend:0)} ${sy+(horizontal?0:bend)} ${ex-(horizontal?bend:0)} ${ey-(horizontal?0:bend)} ${ex} ${ey}`);
      paths[i].classList.toggle('is-connected',hover[a].target === 1 || hover[b].target === 1);
      const point = paths[i].getPointAtLength(paths[i].getTotalLength()*((time/(4200+i*600)+i*.23)%1));
      nodes[i]?.setAttribute('cx',point.x);
      nodes[i]?.setAttribute('cy',point.y);
      if(nodes[i]) nodes[i].style.display = motion.matches ? 'none' : '';
    });
    if(visible && !motion.matches) frame = requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    cancelAnimationFrame(frame);
    previousTime = undefined;
    if(visible) tick(performance.now());
  });
  observer.observe(scene);
  motion.addEventListener('change', () => { cancelAnimationFrame(frame); tick(performance.now()); });
  window.addEventListener('resize', () => { if(motion.matches) tick(performance.now()); });
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); observer.disconnect(); }, {once:true});
})();
