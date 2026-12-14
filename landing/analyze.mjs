import {resolve4} from 'node:dns/promises';
import {get} from 'node:https';
import {isIPv4} from 'node:net';

export function publicIP(ip) {
  const [a,b,c] = ip.split('.').map(Number);
  return isIPv4(ip) && a>0 && a<224 && ![10,127].includes(a)
    && !(a===100 && b>=64 && b<=127) && !(a===169 && b===254)
    && !(a===172 && b>=16 && b<=31)
    && !(a===192 && (b===168 || b===0 || (b===88 && c===99)))
    && !(a===198 && (b===18 || b===19 || b===51 && c===100))
    && !(a===203 && b===0 && c===113);
}

export function homepage(value) {
  const url = new URL(value.includes('://') ? value : 'https://'+value);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || url.port ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(url.hostname)) throw Error('Invalid domain');
  return new URL('https://'+url.hostname);
}

export async function inspect(url, signal, hops=0,follow=true) {
  if(hops>3 || url.protocol!=='https:' || url.port || url.username || url.password) throw Error('Redirect');
  const ip=(await resolve4(url.hostname)).find(publicIP);
  if(!ip) throw Error('No public address');
  const response=await new Promise((resolve,reject)=>{
    get(url,{signal,agent:false,family:4,lookup:(_,opts,done)=>done(null,ip,4),
      headers:{Accept:'text/html','User-Agent':'LewPreview/1.0'}},resolve).on('error',reject);
  });
  if([301,302,303,307,308].includes(response.statusCode)){
    response.destroy();
    if(!follow)throw Error('Secondary redirect');
    return inspect(new URL(response.headers.location,url),signal,hops+1);
  }
  if(response.statusCode!==200 || !response.headers['content-type']?.includes('text/html')){
    response.destroy();
    throw Error('Unavailable');
  }
  let html='';
  response.setEncoding('utf8');
  for await(const chunk of response){
    html+=chunk;
    if(html.length>350000) break;
  }
  const result=summarize(html,url.hostname);
  result.pages=[url.pathname];
  if(follow){
    const urls=businessLinks(html,url);
    const extra=await Promise.allSettled(urls.map(link=>inspect(link,AbortSignal.any([signal,AbortSignal.timeout(3200)]),0,false)));
    for(const entry of extra){
      if(entry.status!=='fulfilled'||result.pages.includes(entry.value.pages[0]))continue;
      result.pages.push(entry.value.pages[0]);
      result.context=result.context.slice(0,result.pages.length===2?2100:3300)+' '+entry.value.context.slice(0,1199);
    }
  }
  return result;
}

export function summarize(html,host) {
  const clean=html.replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<!--[\s\S]*?-->/g,' ');
  const plain=s=>s.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
  const title=plain(clean.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').slice(0,100);
  const description=clean.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)/i)?.[1]||'';
  return {host,title,context:(title+' '+description+' '+plain(clean)).slice(0,4500)};
}

export function businessLinks(html,base){
  const paths=new Map();
  for(const [,href] of html.matchAll(/<a\b[^>]*?\shref\s*=\s*["']([^"'<>]{1,250})["']/gi)){
    let link;
    try{link=new URL(href,base);}catch{continue;}
    if(link.origin!==base.origin||link.username||link.password||link.search||link.pathname===base.pathname)continue;
    if(!/\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:nos-|our-)?(?:solutions?|services?|metiers?|activites?|offres?|produits?|products?|about|a-propos|expertises?|qui-sommes-nous|livraison|expedition)\/?$/i.test(link.pathname))continue;
    link.hash='';
    paths.set(link.pathname,link);
    if(paths.size===2)break;
  }
  return [...paths.values()];
}
