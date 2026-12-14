/* Accueil — démonstrations interactives. Aucune dépendance.
   Les animations automatiques s’arrêtent hors écran, onglet caché ou sous prefers-reduced-motion. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const safe = (name, fn) => { try { fn(); } catch (error) { console.warn('[home] ' + name, error); } };

  /* Boucle temporisée qui ne tourne que si l’élément est visible et l’onglet actif. */
  function visibleLoop(el, delay, step, canRun = () => true) {
    let visible = false, timer = 0;
    const schedule = () => {
      clearTimeout(timer);
      if (reduced || !visible || document.hidden) return;
      timer = setTimeout(() => { if (canRun()) step(); schedule(); }, delay);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].isIntersecting;
        el.classList.toggle('is-paused', !visible);
        schedule();
      }, { threshold: .25 }).observe(el);
    } else { visible = true; schedule(); }
    document.addEventListener('visibilitychange', schedule);
    return { reset: schedule };
  }

  const setSwap = (box, index) => $$(':scope > .swap__item', box).forEach((item, i) => {
    item.classList.toggle('is-on', i === index);
    item.setAttribute('aria-hidden', String(i !== index));
  });
  const initSwaps = () => $$('[data-swap]').forEach(box => setSwap(box, 0));

  /* ---------- Hero : question → réponse sourcée ---------- */
  function hero() {
    const stage = $('#heroStage');
    if (!stage) return;
    const [qBox, aBox] = $$('[data-swap]', stage);
    const answer = $('#heroAnswer');
    const button = $('#heroSourcesBtn');
    const label = button.querySelector('span');
    const steps = $$('.stage__steps li', stage);
    const dots = $$('.stage__dots button', stage);
    const total = $$(':scope > .swap__item', qBox).length;
    let index = 0, timers = [];

    const setStep = n => steps.forEach((li, i) => li.classList.toggle('is-on', i <= n));
    const setSources = open => {
      answer.classList.toggle('is-sources', open);
      button.setAttribute('aria-expanded', String(open));
      label.textContent = open ? 'Masquer les passages sources' : 'Consulter les passages sources';
    };
    const clear = () => { timers.forEach(clearTimeout); timers = []; };

    function go(next) {
      clear();
      index = (next + total) % total;
      const counter = $('[data-example-count]', stage);
      if (counter) counter.textContent = `${index + 1} / ${total}`;
      dots.forEach((dot, i) => { dot.classList.toggle('is-on', i === index); dot.setAttribute('aria-pressed', String(i === index)); });
      setSources(false);
      setSwap(qBox, index);
      if (reduced) { setSwap(aBox, index); setStep(2); return; }
      setStep(0);
      answer.classList.add('is-thinking');
      timers.push(setTimeout(() => setStep(1), 650));
      timers.push(setTimeout(() => {
        setSwap(aBox, index);
        answer.classList.remove('is-thinking');
        setStep(2);
      }, 1500));
    }

    setStep(2);
    const loop = visibleLoop(stage, 7000, () => go(index + 1), () => !answer.classList.contains('is-sources'));
    button.addEventListener('click', () => {
      setSources(button.getAttribute('aria-expanded') !== 'true');
      loop.reset();
    });
    dots.forEach((dot, i) => dot.addEventListener('click', () => { if (i !== index) go(i); loop.reset(); }));
    $('[data-example-prev]', stage)?.addEventListener('click', () => { go(index - 1); loop.reset(); });
    $('[data-example-next]', stage)?.addEventListener('click', () => { go(index + 1); loop.reset(); });
    $('.stage__controls', stage)?.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      go(index + (event.key === 'ArrowRight' ? 1 : -1));
      loop.reset();
    });
  }

  /* ---------- Bandeau de logos ---------- */
  function marquee() {
    const box = $('.marquee');
    if (!box || reduced) return;
    const track = $('.marquee__track', box);
    const list = $('.marquee__list', track);
    const clone = list.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.append(clone);
    box.classList.add('is-ready');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => box.classList.toggle('is-paused', !entries[0].isIntersecting)).observe(box);
    }
  }

  /* ---------- Onglets accessibles (←/→, ↑/↓, Début/Fin) ---------- */
  function tablist(list, onSelect) {
    const tabs = $$('[role="tab"]', list);
    const select = (tab, focus) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tab.focus();
      onSelect(tab, tabs.indexOf(tab));
    };
    tabs.forEach(tab => tab.addEventListener('click', () => select(tab, false)));
    list.addEventListener('keydown', event => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const keys = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in keys)) return;
      event.preventDefault();
      select(tabs[(keys[event.key] + tabs.length) % tabs.length], true);
    });
  }

  function useCases() {
    const list = $('.uc__tabs');
    if (!list) return;
    tablist(list, tab => {
      $$('.uc__panel').forEach(panel => { panel.hidden = panel.id !== tab.getAttribute('aria-controls'); });
      if (matchMedia('(max-width: 900px)').matches && list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left: tab.offsetLeft - parseFloat(getComputedStyle(list).paddingLeft || 0), behavior: reduced ? 'auto' : 'smooth' });
      }
    });
  }

  /* ---------- Assistant documentaire (onglet 1) ---------- */
  function ragDemo() {
    const demo = $('#ragDemo');
    if (!demo) return;
    const rag = $('.rag', demo);
    const box = $('[data-swap]', demo);
    const total = $$(':scope > .swap__item', box).length;
    let index = 0;
    visibleLoop(demo, 6500, () => {
      index = (index + 1) % total;
      rag.classList.add('is-typing');
      setSwap(box, index);
      setTimeout(() => rag.classList.remove('is-typing'), 1300);
    });
    const values = { quality: ['91 %', '92 %', '93 %', '92 %'], speed: ['1,6 s', '1,3 s', '1,4 s', '1,2 s'], requests: ['245', '246', '247', '248'] };
    const cells = $$('[data-metric]', demo);
    let step = 3;
    visibleLoop($('.rag__metrics', demo), 2200, () => {
      step = (step + 1) % 4;
      cells.forEach(cell => {
        cell.textContent = values[cell.dataset.metric][step].replace(' ', '\u00a0');
        cell.classList.add('is-tick');
        setTimeout(() => cell.classList.remove('is-tick'), 320);
      });
    });
  }

  /* ---------- Support client (onglet 3) ---------- */
  function supportDemo() {
    const demo = $('#supportDemo');
    if (!demo) return;
    const boxes = $$('[data-swap]', demo);
    const total = $$(':scope > .swap__item', boxes[0]).length;
    let index = 0;
    visibleLoop(demo, 6500, () => {
      index = (index + 1) % total;
      setSwap(boxes[0], index);
      setTimeout(() => setSwap(boxes[1], index), reduced ? 0 : 450);
    });
  }

  /* ---------- Cas finance : rôles + fils SVG ---------- */
  function finance() {
    const fin = $('#finance');
    if (!fin) return;
    const diagram = $('.fin__diagram', fin);
    const svg = $('.fin__wires', diagram);
    const paths = $$('path', svg);
    const nodes = $$('.fin__node', diagram);
    const core = $('.fin__core', diagram);
    const answerCard = $('.fin__answer', diagram);
    const text = {
      finance: { identity: 'Nadia · rôle Finance', invoice: '2 réglées · 1 en attente', context: 'Vérifie les droits et relie les données autorisées.', label: 'Réponse à Nadia', answer: '3 deals signés pour 84\u00a0000\u00a0€. Deux factures réglées (52\u00a0000\u00a0€)\u202f; une facture de 32\u00a0000\u00a0€ reste en attente.', sources: 'Sources\u202f: CRM · outil de facturation', access: 'Vue Finance' },
      sales: { identity: 'Léa · rôle Commercial', invoice: 'Accès non autorisé', context: 'Vérifie les droits et transmet uniquement les données du CRM.', label: 'Réponse à Léa', answer: '3 deals signés pour 84\u00a0000\u00a0€. La facturation est masquée pour le rôle Commercial.', sources: 'Source\u202f: CRM uniquement', access: 'Facturation masquée' }
    };
    const ids = { identity: '#finIdentity', invoice: '#finInvoice', context: '#finContext', label: '#finAnswerLabel', answer: '#finAnswerText', sources: '#finSources', access: '#finAccess' };
    const roles = $$('.seg button', fin);
    roles.forEach(button => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      const role = button.dataset.role;
      roles.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      Object.entries(ids).forEach(([key, sel]) => { const el = $(sel, fin); if (el) el.textContent = text[role][key]; });
      fin.classList.toggle('is-sales', role === 'sales');
      fin.classList.remove('is-switching');
      void fin.offsetWidth;
      fin.classList.add('is-switching');
      schedule();
    }));

    let frame = 0;
    function draw() {
      if (getComputedStyle(svg).display === 'none') return;
      const b = diagram.getBoundingClientRect();
      if (!b.width || !b.height) return;
      svg.setAttribute('viewBox', `0 0 ${b.width} ${b.height}`);
      const pt = (el, side) => {
        const r = el.getBoundingClientRect();
        return { x: (side === 'right' ? r.right : r.left) - b.left, y: r.top + r.height / 2 - b.top };
      };
      const connect = (path, a, z) => {
        const mid = (a.x + z.x) / 2;
        path.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${mid.toFixed(1)} ${a.y.toFixed(1)} ${mid.toFixed(1)} ${z.y.toFixed(1)} ${z.x.toFixed(1)} ${z.y.toFixed(1)}`);
      };
      const coreIn = pt(core, 'left');
      nodes.forEach((node, i) => paths[i] && connect(paths[i], pt(node, 'right'), coreIn));
      connect(paths[3], pt(core, 'right'), pt(answerCard, 'left'));
    }
    function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); }
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(schedule);
      [diagram, answerCard, ...nodes].forEach(el => ro.observe(el));
    }
    addEventListener('resize', schedule, { passive: true });
    fin.addEventListener('transitionend', schedule);
    document.fonts?.ready.then(schedule);
    schedule();
  }

  /* ---------- Accordéons <details> avec ouverture animée ---------- */
  function accordions() {
    $$('details.acc__item, details.faq__item').forEach(details => {
      const summary = $('summary', details);
      const panel = $('.acc__panel, .faq__a', details);
      if (!summary || !panel) return;
      let anim = null;
      summary.addEventListener('click', event => {
        if (reduced || !panel.animate) return;
        event.preventDefault();
        if (anim) anim.cancel();
        const opening = !details.open;
        if (opening) details.open = true;
        const from = opening ? 0 : panel.offsetHeight;
        const to = opening ? panel.scrollHeight : 0;
        anim = panel.animate([
          { height: from + 'px', opacity: opening ? 0 : 1 },
          { height: to + 'px', opacity: opening ? 1 : 0 }
        ], { duration: opening ? 380 : 260, easing: 'cubic-bezier(.22,1,.36,1)' });
        anim.onfinish = () => { if (!opening) details.open = false; anim = null; };
        anim.oncancel = () => { anim = null; };
      });
    });
  }

  /* ---------- Sous le capot : pipeline RAG + RAG en pratique ---------- */
  function ragTech() {
    const detail = $('#pipeDetail');
    const stepsText = [
      ['Préparer les connaissances.', 'Les documents sont nettoyés, découpés en passages cohérents puis indexés pour pouvoir être retrouvés rapidement.'],
      ['Rechercher les passages utiles.', 'La question est comparée à l’index afin de classer les extraits les plus pertinents, avec une recherche sémantique et des filtres métier.'],
      ['Contrôler le contexte.', 'Les droits d’accès, la fraîcheur des documents et la qualité des sources sont vérifiés avant que les passages ne soient transmis au modèle.'],
      ['Répondre avec des preuves.', 'Le modèle formule sa réponse uniquement à partir du contexte retrouvé et peut citer les documents utilisés pour rendre le résultat vérifiable.']
    ];
    const pipe = $$('.pipe__step');
    pipe.forEach(button => button.addEventListener('click', () => {
      pipe.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      const [title, body] = stepsText[Number(button.dataset.step)];
      if (detail) detail.innerHTML = `<b>${title}</b> ${body}`;
    }));

    const sets = [
      { q: 'Je dois signer un devis fournisseur de 12\u00a0000\u00a0€. Qui doit valider\u202f?', rows: [['Politique achats · §\u00a03.2', 96], ['Délégations · p.\u00a08', 89], ['Guide fournisseurs · p.\u00a04', 61]], ctx: 'À partir de 10\u00a0000\u00a0€, le responsable achats valide le devis. La direction financière réalise ensuite la signature électronique.', out: 'Pour un devis de 12\u00a0000\u00a0€, demandez d’abord la validation du responsable achats, puis la signature de la direction financière.' },
      { q: 'Combien de jours puis-je télétravailler chaque semaine\u202f?', rows: [['Accord télétravail · art.\u00a04', 97], ['Règlement interne · p.\u00a012', 84], ['Guide RH · p.\u00a06', 56]], ctx: 'Le télétravail est limité à 2\u00a0jours par semaine après validation du manager. Le mardi reste un jour de présence obligatoire.', out: 'Vous pouvez télétravailler jusqu’à 2\u00a0jours par semaine avec l’accord de votre manager. Le mardi doit être effectué sur site.' },
      { q: 'Que faire si je perds mon ordinateur pendant un déplacement\u202f?', rows: [['Procédure sécurité · §\u00a06', 94], ['Guide déplacements · p.\u00a019', 87], ['Inventaire IT · p.\u00a03', 49]], ctx: 'Le support doit être alerté immédiatement. Une déclaration d’incident est requise sous 24\u00a0heures afin de déclencher le verrouillage à distance.', out: 'Prévenez immédiatement le support, puis déclarez l’incident dans les 24\u00a0heures. Le support pourra verrouiller l’ordinateur à distance.' }
    ];
    const list = $('.qtabs');
    const panel = $('#retrieval');
    if (!list || !panel) return;
    tablist(list, (tab, i) => {
      const set = sets[i];
      panel.setAttribute('aria-labelledby', tab.id);
      $('#rq').textContent = set.q;
      $('#rscores').innerHTML = set.rows.map(([name, score]) => `<div class="score"><span>${name}</span><i style="--s:${score}%"></i><b>${score}\u00a0%</b></div>`).join('');
      $('#rctx').textContent = set.ctx;
      $('#rout').textContent = set.out;
    });
  }

  initSwaps();
  [['hero', hero], ['marquee', marquee], ['useCases', useCases], ['ragDemo', ragDemo], ['supportDemo', supportDemo], ['finance', finance], ['accordions', accordions], ['ragTech', ragTech]]
    .forEach(([name, fn]) => safe(name, fn));
})();
