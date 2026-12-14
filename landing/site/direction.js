const direction = new URLSearchParams(location.search).get('version');
document.documentElement.dataset.direction = ['demo','immersion'].includes(direction) ? direction : 'studio';
document.addEventListener('DOMContentLoaded',()=>{
  const title=document.querySelector('#heroTitle');
  const lead=document.querySelector('.hero__lead');
  if(direction==='demo'){
    title.innerHTML='Une demande client.<br><span class="soft">Une réponse prête.</span>';
    lead.textContent='Lew consulte vos outils et prépare une réponse pour votre équipe. Découvrez comment je peux adapter ce fonctionnement à votre métier.';
  }
  if(direction==='immersion'){
    title.innerHTML='Mettez l’IA au travail.<br><span class="soft">Gardez la main.</span>';
    lead.textContent='Je conçois des agents IA qui lisent vos demandes, consultent vos données et préparent les prochaines actions dans vos outils.';
  }
});
