const $ = s=>document.querySelector(s);
if(/^#\/?(home|projects?|chats|activity|review|agents|missions|studio|workspaces?)([/?]|$)/.test(location.hash))
  location.replace('/workspace'+location.hash);

const relay=['Mondial Relay',null,
  'Répondre à un client dont le colis semble bloqué',
  'Repérer le numéro de colis et le code postal dans le message.',
  'Vérifier le dernier événement de suivi.',
  'Le conseiller valide la réponse ou demande une enquête.',
  'Bonjour Camille, votre colis a été scanné lundi à 8 h 45 au dépôt de Lille. Aucun nouveau passage n’apparaît depuis. Je vais demander une vérification au transporteur avant de vous confirmer la date de livraison.'];
const cases=[
  ['Immobilier',/immobili|real estate|appartement|location de biens|property management/,
    'Préparer une visite dès le premier message',
    'Repérer le bien et les contraintes du visiteur.',
    'Croiser les disponibilités du bien et de l’agent.',
    'Vous confirmez le créneau avant l’envoi.',
    'Bonjour Léa, le T3 de Lille est disponible à la visite jeudi à 17 h ou vendredi à 12 h. Quel créneau vous conviendrait ?'],
  ['Transport',/colis|transporteur|transport de |^transport$|livraison express|logistique|parcel|freight|mondial relay|inpost|logistics|expedition/,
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
import {project,searchCard} from '/project.js';
import {bubble,suggestions,scrollToLatest} from '/direction.js';
const preview=$('#preview'), composer=$('#composer'), input=$('#composer input');
let pending,current,brief='';
const sectors=()=>suggestions([relay,...cases].map(item=>item[0]),answer);
const followups=()=>suggestions(['Autre métier','En parler à Louis'],answer);
function present(item,source,generated=false){
  current=item;
  brief=source;
  const panel=project(item,source,generated);
  $('#thread').append(panel);
  followups();
  panel.scrollIntoView({block:'start'});

}

async function answer(raw){
  const value=raw.trim();
  if(!value)return;
  bubble(value,'outgoing');
  if(current){
    if(/^(voir les étapes|étapes|comment)/i.test(value))
      return bubble(current.slice(3,6).map((s,i)=>(i+1)+'. '+s).join('\n\n'));
    if(/^(voir le brouillon|brouillon)/i.test(value))return bubble(current[6],'draft');
    if(/^(en parler à louis|contact)/i.test(value)){
      const message=bubble('Je vous ai préparé un résumé à envoyer à Louis.');
      const link=document.createElement('a');
      link.textContent='Ouvrir mon e-mail ↗';
      link.href='mailto:pro.louis.serrano@gmail.com?subject='+encodeURIComponent('Projet IA — '+current[0])+'&body='+encodeURIComponent('Bonjour Louis,\n\nJe souhaite étudier ce scénario avec vous.\n'+brief+'\n'+current.slice(2,6).join('\n'));
      message.append(link);
      scrollToLatest();
      return;
    }
    if(value==='Autre métier'){
      current=null;
      bubble('Quel métier voulez-vous explorer ?');
      sectors();
      return;
    }
  }
  const exact=[relay,...cases].find(c=>normalize(c[0])===normalize(value));

  const web=/^https?:\/\/|^[^\s]+\.[a-z]{2,}(?:[/?#]|$)/i.test(value);
  let context=value,source=value;
  if(current&&!web) context=(brief+' — '+value).slice(-200);
  pending=new AbortController();
  const {signal}=pending;
  const search=searchCard(value,web);
  $('#thread').append(search.card);
  scrollToLatest();
  const pause=()=>new Promise(resolve=>setTimeout(resolve,1200));
  suggestions([]);
  composer.querySelector('button').disabled=true;
  let scenario;
  try{
    const first=pause();
    let data;
    if(!exact){
      try{
        const response=await fetch('/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(web?{site:value}:{activity:context}),signal:AbortSignal.any([signal,AbortSignal.timeout(20000)])});
        if(!response.ok)throw Error();
        data=await response.json();
      }catch{
        if(signal.aborted)return;
      }
    }
    await first;
    if(signal.aborted)return;
    if(web&&!data){
      bubble('Je n’ai pas pu lire cette page. Quel est votre métier ?');
      sectors();
      return;
    }
    if(data){
      context=data.context;
      source=web?[data.host,data.title].filter(Boolean).join(' · '):context;
      scenario=data.scenario;
    }
    const isRelay=exact===relay||/^(www\.)?mondialrelay\.fr$/i.test(data?.host||'');
    search.done(data||{},isRelay);
    await pause();
    if(signal.aborted)return;
    search.finish(isRelay);
    await pause();
    if(signal.aborted)return;
    search.card.remove();
    if(isRelay)return present(relay,'Mondial Relay');
    if(exact)return present(exact,value);
  }finally{
    search.card.remove();
    if(!signal.aborted){
      pending=null;
      composer.querySelector('button').disabled=false;
    }
  }
  if(signal.aborted)return;
  if(scenario)return present([scenario[0],null,...scenario.slice(1)],source,true);
  const item=(web&&cases.find(c=>c[1].test(normalize(source))))||cases.find(c=>c[1].test(normalize(web?context:value)));
  if(item)return present(item,source);
  if(current){
    bubble('Cette démo guidée peut détailler les étapes ou préparer un e-mail pour Louis. Pour un autre exemple, indiquez un métier.');
    followups();
  }else{
    bubble('Pouvez-vous préciser votre métier ou choisir un exemple ?');
    sectors();
  }
}

function openChat(value){
  current=null;
  input.value='';
  $('#thread').replaceChildren();
  preview.showModal();
  bubble('Bonjour, je suis Lew. Quel métier ou site souhaitez-vous explorer ?');
  if(value.trim())answer(value);
  else sectors();
}
$('#dismiss').onclick=()=>preview.close();
preview.onclose=()=>{
  pending?.abort();
  pending=null;
  composer.querySelector('button').disabled=false;
};
$('#examples').onclick=()=>openChat('');
$('#lew-demo').onsubmit=event=>{
  event.preventDefault();
  openChat($('#site').value);
};
composer.onsubmit=event=>{
  event.preventDefault();
  if(pending||!input.value.trim())return;
  answer(input.value);
  input.value='';
  input.focus();
};

$('#relay').onclick=()=>openChat('Mondial Relay');
