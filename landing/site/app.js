const $ = s=>document.querySelector(s);
if(/^#\/?(home|projects?|chats|activity|review|agents|missions|studio|workspaces?)([/?]|$)/.test(location.hash))
  location.replace('/workspace'+location.hash);

const cases=[
  ['Immobilier',/immobili|real estate|appartement|location de biens|property management/,
    'Préparer une visite dès le premier message',
    'Repérer le bien et les contraintes du visiteur.',
    'Croiser les disponibilités du bien et de l’agent.',
    'Vous confirmez le créneau avant l’envoi.',
    'Bonjour Léa, le T3 de Lille est disponible à la visite jeudi à 17 h ou vendredi à 12 h. Quel créneau vous conviendrait ?'],
  ['Transport',/colis|transport|livraison express|logistique|parcel|freight|logistics|expedition/,
    'Répondre aux demandes de suivi de colis',
    'Extraire la référence du message client.',
    'Vérifier le dernier événement chez le transporteur.',
    'Vous relisez la réponse ou ouvrez une enquête.',
    'Bonjour Camille, le colis 4521 est arrivé au dépôt de Lille ce matin. La date de livraison reste à confirmer.'],
  ['Artisanat',/artisan|travaux|renovation|plomb|menuiser|chantier|batiment|electricien|chauffag/,
    'Compléter les demandes avant de chiffrer un devis',
    'Identifier les travaux et les pièces jointes.',
    'Lister les mesures et photos manquantes.',
    'Vous validez les précisions à demander.',
    'Bonjour Maxime, pour chiffrer le remplacement de vos fenêtres, pourriez-vous préciser les dimensions et joindre une photo des cadres ?'],
  ['Recrutement',/recrutement|recruitment|staffing|interim|ressources humaines/,
    'Préparer le compte rendu d’un entretien',
    'Rassembler les notes et la fiche de poste.',
    'Distinguer faits documentés et questions ouvertes.',
    'Vous corrigez la synthèse avant le partage.',
    'Expérience évoquée en gestion de projet. À préciser au prochain échange — taille de l’équipe et date de disponibilité.'],
  ['E-commerce',/boutique|panier|e-commerce|retours|shopping|add to cart/,
    'Préparer les réponses aux demandes de retour',
    'Retrouver la commande et sa date de livraison.',
    'Consulter les conditions applicables au produit.',
    'Vous confirmez la procédure de retour.',
    'Bonjour Eva, pour votre commande 1542, pouvez-vous confirmer la référence de l’article à échanger et la taille souhaitée ?'],
  ['Comptabilité',/comptab|accounting|fiduciaire|factures/,
    'Préparer les relances de pièces manquantes',
    'Lire les mouvements non rapprochés.',
    'Chercher les justificatifs dans le dossier client.',
    'Vous vérifiez la liste avant la relance.',
    'Bonjour Jules, il manque le justificatif du règlement de 85 € du 4 mai. Pourriez-vous le déposer dans votre espace ?'],
  ['Services',/agence|conseil|logiciel|software|saas|services|consulting/,
    'Transformer une demande entrante en brief',
    'Relever le besoin et les échéances du message.',
    'Comparer avec les informations déjà dans le CRM.',
    'Vous validez les questions à poser au prospect.',
    'Bonjour Rose, vous souhaitez centraliser vos demandes avant septembre. Quels outils utilisez-vous et combien de personnes traitent ces demandes ?']
];

const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const statusLine=$('#status');
let pending;
function show(item,source,mode,focus=true){
  $('#result').hidden=false;
  const [name,,title,...steps]=item;
  $('#source').textContent=source;
  $('#mode').textContent=mode;
  $('#title').textContent=title;
  $('#draft').textContent=steps.pop();
  $('#result ol').replaceChildren(...steps.map(step=>{
    const li=document.createElement('li');
    li.textContent=step;
    return li;
  }));
  $('#handoff').href='mailto:pro.louis.serrano@gmail.com?subject='+encodeURIComponent('Projet IA — '+name)+'&body='+encodeURIComponent('Bonjour Louis,\n\nJe souhaite étudier ce scénario avec vous.\n'+source+'\n'+title+'\n'+steps.join('\n')+'\n\nNos outils et contraintes : ');
  for(const button of $('#choices').children) button.setAttribute('aria-pressed',String(button.textContent===name));
  const result=$('#result');
  if(focus){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('#result').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:320});
    if(matchMedia('(max-width:900px)').matches) result.focus();
  }
}
function reset(){
  pending?.abort();
  $('#go').disabled=false;
  $('#go').textContent='Essayer →';
}
for(const item of cases){
  const button=document.createElement('button');
  button.textContent=item[0];
  button.onclick=()=>{
    reset();
    $('#site').value='';
    statusLine.textContent='Exemple fictif, à adapter à vos outils.';
    show(item,item[0],'Exemple métier');
  };
  $('#choices').append(button);
}
show(cases[0],'Immobilier','Exemple métier',false);
const preview=$('#preview');
$('#dismiss').onclick=()=>preview.close();
preview.onclose=()=>reset();
$('#examples').onclick=()=>{
  statusLine.textContent='Choisissez un métier pour voir un exemple fictif.';
  show(cases[0],'Immobilier','Exemple métier',false);
  preview.showModal();
};
$('#lew-demo').onsubmit=async event=>{
  event.preventDefault();
  reset();
  $('#result').hidden=true;
  statusLine.textContent='Saisissez un site ou une activité.';
  preview.showModal();
  const value=$('#site').value.trim();
  let context=value,source=value;
  const web=/^https?:\/\/|^[^\s]+\.[a-z]{2,}(?:[/?#]|$)/i.test(value);
  if(value){
    pending=new AbortController();
    const {signal}=pending;
    $('#go').disabled=true;
    $('#go').textContent='Lecture…';
    statusLine.textContent=web?'Lecture de la page publique et recherche de votre activité…':'Recherche d’un scénario pour votre métier…';
    try{
      const response=await fetch('/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(web?{site:value}:{activity:value}),signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])});
      if(!response.ok) throw Error();
      const data=await response.json();
      context=data.context;
      if(web)source=[data.host,data.title].filter(Boolean).join(' · ');
      if(data.scenario){
        const [sector,...details]=data.scenario;
        statusLine.textContent='Suggestion IA à vérifier ensemble. Le brouillon est fictif.';
        show([sector,null,...details],source,'Suggestion IA · '+sector);
        return;
      }
    }catch{
      if(signal.aborted)return;
      if(web){
      statusLine.textContent='Page inaccessible. Saisissez votre métier ou choisissez un exemple ci-dessous.';
      return;
      }
    }finally{if(!signal.aborted)reset();}
  }
  const item=cases.find(c=>c[1].test(normalize(context)));
  if(!item){
    statusLine.textContent='Activité non reconnue. Choisissez le métier le plus proche ci-dessous.';
    return;
  }
  statusLine.textContent='Scénario indicatif pour votre secteur. Les données du brouillon sont fictives.';
  show(item,source,(web?'Secteur estimé · ':'Exemple · ')+item[0]);
};

$('#transport-example').onclick=()=>{
  reset();
  statusLine.textContent='Exemple fictif, à adapter à vos outils.';
  show(cases[1],'Transport','Exemple métier',false);
  preview.showModal();
};
