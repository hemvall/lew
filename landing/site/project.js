const format=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1});
const euros=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const estimates={'Mondial Relay':[400,6],Transport:[400,6],Immobilier:[120,8],Artisanat:[60,12],Recrutement:[80,15],'E-commerce':[300,5],Comptabilité:[200,6],Services:[100,10]};
export function gains([count,minutes,rate,initial,monthly]){
  const hours=count*minutes/60;
  const gross=hours*rate*12;
  const cost=initial+12*monthly;
  return {hours,gross,net:gross-cost,roi:cost?(gross-cost)/cost*100:null};
}

export function searchCard(value,web){
  const card=document.createElement('section');
  card.className='research';
  card.innerHTML='<small>LEW · ÉTUDE DE VOTRE ACTIVITÉ</small><h3></h3><div class="scan"></div><ol aria-live="polite"></ol>';
  card.querySelector('h3').textContent=value;
  const list=card.querySelector('ol');
  function step(label){
    const row=document.createElement('li');
    row.textContent=label;
    list.append(row);
    card.scrollIntoView({block:'nearest'});
  }
  step(web?'Lecture des pages publiques…':value.toLowerCase()==='mondial relay'?'Démo guidée · Suivi des colis…':'Analyse de votre activité…');
  return {card,done(data,relay){
    list.replaceChildren();
    if(web){
      for(const path of data.pages||['/']) step('Page lue · '+path);
    }else step('Activité reçue');
    step(relay?'Repérage des informations de suivi…':'Identification des tâches répétitives…');
  },finish(relay){
    list.lastChild.textContent=relay?'Numéro de colis et code postal':'Étude du besoin';
    step('Préparation du scénario et estimation des gains…');
  }};
}

export function project(item,source,generated){
  const [sector,,task,...steps]=item;
  const panel=document.createElement('section');
  panel.className='project';
  panel.innerHTML=`
    <div class="company"><b></b><small></small></div>
    <h3></h3>
    <div class="lew-process">
      <svg viewBox="0 0 600 115" preserveAspectRatio="none" aria-hidden="true"><path d="M75 26 C150 26 150 88 225 88 S300 26 375 26 S450 88 525 88"/></svg>
      <div><i><svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 6 9 7 9-7"/></svg></i><span></span></div>
      <div><i><img alt="Lew" src="/assets/lew-white.png"></i><span></span></div>
      <div><i><img alt="Lew" src="/assets/lew-white.png"></i><span>Préparer le brouillon.</span></div>
      <div><i><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></i><span></span></div>
    </div>
    <div class="impact">
      <div><small>Temps potentiellement libéré</small><strong class="hours"></strong></div>
      <div><small>Valeur brute du temps</small><strong class="gross"></strong></div>
    </div>
    <details class="estimate"><summary></summary>
      <div class="inputs"></div><output></output>
      <small>Projection sur 12 mois. Le temps libéré est valorisé au coût horaire indiqué. Les économies réelles dépendent de sa réutilisation.</small>
    </details>
    <details><summary>Voir le brouillon fictif</summary><div class="copy"></div></details>
    <a class="pitch">Étudier ce projet avec Louis ↗</a>`;
  const q=s=>panel.querySelector(s);
  q('.company b').textContent=source===sector?sector:source.slice(0,110);
  q('.company small').textContent=(source===sector?'':sector+' · ')+(generated?'Proposition IA':'Projet illustratif');
  q('h3').textContent=task;
  if(sector==='Mondial Relay'){
    q('.company small').textContent='Transport · Démo indépendante, données fictives';
    const example=document.createElement('div');
    example.className='relay-case';
    example.innerHTML='« Mon colis n° 12345678 pour le 59000 n’a pas bougé depuis lundi. Où en est-il ? » <a href="https://www.mondialrelay.fr/faq/application-mobile/comment-ajouter-un-colis-dans-mon-suivi/" target="_blank" rel="noopener noreferrer">Source · FAQ Mondial Relay ↗</a>';
    q('h3').after(example);
  }
  const labels=panel.querySelectorAll('.lew-process span');
  [labels[0],labels[1],labels[3]].forEach((el,i)=>el.textContent=steps[i]);
  q('.copy').textContent=steps[3];
  const defaults=[...(estimates[sector]||[120,5]),35,null,null];
  const fields=['Demandes / mois','Minutes gagnées / demande','Coût horaire (€)','Mise en place (€)','Coût mensuel (€)'].map((name,i)=>{
    const label=document.createElement('label');
    label.textContent=name;
    const field=document.createElement('input');
    field.type='number'; field.min=0; field.max=10000000;
    field.step=i===0?'1':'any';
    field.value=defaults[i]??'';
    field.placeholder='À renseigner';
    field.required=i<3;
    field.oninput=update;
    label.append(field);
    q('.inputs').append(label);
    return field;
  });
  function update(){
    const valid=fields.every(f=>f.validity.valid);
    const values=fields.map(f=>Number(f.value));
    const {hours,gross,net,roi}=gains(values);
    const priced=fields.slice(3).every(f=>f.value!=='');
    q('.hours').textContent=valid?format.format(hours)+' h / mois':'—';
    q('.gross').textContent=valid?euros.format(gross)+' / an':'—';
    q('summary').textContent=valid?'Simulation · '+values[0]+' × '+values[1]+' min à '+values[2]+' €/h · Ajuster le ROI':'Corrigez les hypothèses';
    const result=!valid?'Renseignez des valeurs positives ou nulles.':!priced?'Renseignez les deux coûts pour calculer le ROI.':'Gain net estimé sur un an · '+euros.format(net)+' · ROI '+(roi===null?'non défini (coûts nuls)':format.format(roi)+' %');
    q('output').textContent=result;
    q('.pitch').href='mailto:pro.louis.serrano@gmail.com?subject='+encodeURIComponent('Projet IA — '+sector)+'&body='+encodeURIComponent(['Bonjour Louis,','Je souhaite étudier ce projet avec vous.',source,task,...steps.slice(0,3),valid?q('summary').textContent.split(' · Ajuster')[0]:'',priced&&valid?result:''].join('\n'));
  }
  update();
  return panel;
}
