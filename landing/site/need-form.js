/* Dialogue de contact partagé par toutes les pages. */
(() => {
  const action = 'https://formsubmit.co/pro.louis.serrano@gmail.com';
  const choices = [
    'Une tâche répétitive nous coûte du temps',
    'Nous voulons retrouver plus vite nos informations',
    'Nous cherchons à connecter nos outils',
    'Je ne sais pas encore par où commencer',
    'Autre besoin'
  ];

  const dialog = document.createElement('dialog');
  dialog.className = 'contact-dialog';
  dialog.setAttribute('aria-labelledby', 'contactDialogTitle');
  dialog.innerHTML = `
    <button class="contact-dialog__close" type="button" aria-label="Fermer le formulaire">&times;</button>
    <div class="contact-dialog__body">
      <div class="contact-dialog__intro">
        <img src="/assets/louis-serrano.png" width="56" height="56" alt="">
        <div><h2 id="contactDialogTitle">Parlons de votre projet</h2><p>Expliquez-moi votre besoin. Je vous répondrai personnellement.</p></div>
      </div>
      <form class="need-form" id="needForm" action="${action}" method="post">
        <input type="hidden" name="_subject" value="Nouveau besoin — Site freelance">
        <input type="hidden" name="_template" value="table">
        <input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
        <section class="contact-step is-active" data-step="0">
          <button class="contact-step__heading" type="button" data-open-step="0" aria-expanded="true">
            <span class="contact-step__number">1</span><span><strong>Ce qui vous amène</strong><small>Choisissez la situation la plus proche</small></span>
          </button>
          <div class="contact-step__content" data-step-content="0">
            <fieldset class="contact-choices"><legend class="sr-only">Votre situation</legend>
              ${choices.map((choice, i) => `<div class="contact-choice"><input id="needSituation${i}" type="radio" name="Situation" value="${choice}" required><label for="needSituation${i}">${choice}<span aria-hidden="true">✓</span></label></div>`).join('')}
            </fieldset>
          </div>
        </section>
        <section class="contact-step" data-step="1">
          <button class="contact-step__heading" type="button" data-open-step="1" aria-expanded="false" disabled>
            <span class="contact-step__number">2</span><span><strong>Vos coordonnées et votre besoin</strong><small>Juste assez pour comprendre votre contexte</small></span>
          </button>
          <div class="contact-step__content" data-step-content="1" hidden>
            <div class="form-grid">
              <label class="field" for="needName">Votre nom<input id="needName" name="Nom" autocomplete="name" required maxlength="100" placeholder="Camille Martin"></label>
              <label class="field" for="needEmail">Email professionnel<input id="needEmail" name="email" type="email" autocomplete="email" required maxlength="200" placeholder="camille@entreprise.fr"></label>
            </div>
            <label class="field" for="needCompany">Entreprise <small>(facultatif)</small><input id="needCompany" name="Entreprise" autocomplete="organization" maxlength="120" placeholder="Votre entreprise"></label>
            <label class="field" for="needDescription">Quelques mots sur votre besoin<textarea id="needDescription" name="Besoin" required rows="4" maxlength="3000" placeholder="La tâche qui prend trop de temps, les outils concernés, le résultat attendu…"></textarea></label>
            <button class="btn btn--dark contact-step__next" type="button" data-next="2">Vérifier ma demande <span aria-hidden="true">→</span></button>
          </div>
        </section>
        <section class="contact-step" data-step="2">
          <button class="contact-step__heading" type="button" data-open-step="2" aria-expanded="false" disabled>
            <span class="contact-step__number">3</span><span><strong>Vérification</strong><small>Relisez avant de m’envoyer votre demande</small></span>
          </button>
          <div class="contact-step__content" data-step-content="2" hidden>
            <dl class="contact-summary">
              <div><dt>Votre situation</dt><dd data-summary="Situation"></dd></div>
              <div><dt>Votre nom</dt><dd data-summary="Nom"></dd></div>
              <div><dt>Votre email</dt><dd data-summary="email"></dd></div>
              <div><dt>Votre besoin</dt><dd data-summary="Besoin"></dd></div>
            </dl>
            <button class="btn btn--dark contact-step__next" type="submit"><span>Envoyer ma demande</span><span aria-hidden="true">↗</span></button>
            <p class="need-status" role="status"></p>
          </div>
        </section>
      </form>
    </div>`;
  document.body.append(dialog);

  const form = dialog.querySelector('form');
  const steps = [...dialog.querySelectorAll('.contact-step')];
  let current = 0;
  let reached = 0;
  let previousFocus;
  let returnScroll = { x: 0, y: 0 };
  let choiceTimer = 0;
  let stepAnimations = [];
  let transitionVersion = 0;

  function showStep(index) {
    if (index === current) return;
    stepAnimations.forEach(animation => animation.cancel());
    stepAnimations = [];
    steps.forEach((step, i) => {
      step.querySelector('.contact-step__content').hidden = i !== current;
    });
    const version = ++transitionVersion;
    const outgoing = steps[current].querySelector('.contact-step__content');
    const incoming = steps[index].querySelector('.contact-step__content');
    const outgoingHeight = outgoing.getBoundingClientRect().height;
    incoming.hidden = false;
    const incomingHeight = incoming.scrollHeight;
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;

    current = index;
    reached = Math.max(reached, index);
    steps.forEach((step, i) => {
      const active = i === index;
      step.classList.toggle('is-active', active);
      step.classList.toggle('is-complete', i < reached);
      step.querySelector('.contact-step__heading').disabled = i > reached;
      step.querySelector('.contact-step__heading').setAttribute('aria-expanded', String(active));
      if (i !== index && step.querySelector('.contact-step__content') !== outgoing) {
        step.querySelector('.contact-step__content').hidden = true;
      }
    });
    if (animate) {
      const timing = { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)' };
      const leaving = outgoing.animate([
        { height: `${outgoingHeight}px`, paddingTop: '6px', paddingBottom: '12px', opacity: 1 },
        { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }
      ], timing);
      const entering = incoming.animate([
        { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0, transform: 'translateY(-8px)' },
        { height: `${incomingHeight}px`, paddingTop: '6px', paddingBottom: '12px', opacity: 1, transform: 'translateY(0)' }
      ], timing);
      leaving.onfinish = () => { if (version === transitionVersion) outgoing.hidden = true; };
      stepAnimations = [leaving, entering];
    } else {
      outgoing.hidden = true;
    }
    steps[index].querySelector('.contact-step__heading').focus({ preventScroll: true });
  }

  function validateStep(index) {
    if (index === 0) {
      const selected = form.querySelector('input[name="Situation"]:checked');
      return Boolean(selected);
    }
    for (const name of ['Nom', 'email', 'Besoin']) {
      const field = form.elements.namedItem(name);
      field.setCustomValidity(field.value.trim() ? '' : 'Veuillez renseigner ce champ.');
      if (!field.reportValidity()) return false;
    }
    return true;
  }

  function updateSummary() {
    for (const name of ['Situation', 'Nom', 'email', 'Besoin']) {
      const value = name === 'Situation' ? form.querySelector('input[name="Situation"]:checked')?.value : form.elements.namedItem(name).value.trim();
      form.querySelector(`[data-summary="${name}"]`).textContent = value || '—';
    }
  }

  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.contact-dialog__close')) { dialog.close(); return; }
    const heading = event.target.closest('[data-open-step]');
    if (heading && !heading.disabled) {
      const index = Number(heading.dataset.openStep);
      if (index === 2 && current === 1 && !validateStep(1)) return;
      if (index === 2) updateSummary();
      showStep(index);
      return;
    }
    const next = event.target.closest('[data-next]');
    if (next && validateStep(current)) {
      const index = Number(next.dataset.next);
      if (index === 2) updateSummary();
      showStep(index);
    }
  });

  form.addEventListener('change', event => {
    if (event.target.name !== 'Situation') return;
    clearTimeout(choiceTimer);
    const choice = event.target;
    choiceTimer = setTimeout(() => {
      if (dialog.open && current === 0 && choice.checked) showStep(1);
    }, 180);
  });
  form.addEventListener('input', event => {
    if (event.target.matches('[required]')) event.target.setCustomValidity('');
  });
  form.addEventListener('submit', event => {
    if (['Nom', 'email', 'Besoin'].some(name => !form.elements.namedItem(name).checkValidity())) {
      event.preventDefault();
      showStep(1);
      validateStep(1);
      return;
    }
    const button = form.querySelector('[type="submit"]');
    button.querySelector('span').textContent = 'Envoi en cours…';
    button.disabled = true;
    form.querySelector('.need-status').textContent = 'Vous allez être redirigé pour confirmer l’envoi.';
  });

  function open() {
    if (dialog.open) return;
    previousFocus = document.activeElement;
    returnScroll = { x: scrollX, y: scrollY };
    dialog.showModal();
    steps[current].querySelector('.contact-step__heading').focus({ preventScroll: true });
    scrollTo({ left: returnScroll.x, top: returnScroll.y, behavior: 'instant' });
    requestAnimationFrame(() => {
      if (dialog.open) scrollTo({ left: returnScroll.x, top: returnScroll.y, behavior: 'instant' });
    });
  }
  dialog.addEventListener('close', () => {
    clearTimeout(choiceTimer);
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    scrollTo({ left: returnScroll.x, top: returnScroll.y, behavior: 'instant' });
  });
  window.openContactDialog = open;
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-contact], a[href="#contact"], a[href="/#contact"]');
    if (!link) return;
    event.preventDefault();
    open();
  });
  if (location.hash === '#contact') requestAnimationFrame(open);
})();
