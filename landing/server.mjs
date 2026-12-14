import {generate} from './scenario.mjs';
import {readFile} from 'node:fs/promises';
import {homepage,inspect} from './analyze.mjs';

const assets=new Map();
for(const [path,file,type] of [
  ['/','site/index.html','text/html'],['/landing/style.css','site/style.css','text/css'],
  ['/landing/app.js','site/app.js','text/javascript'],['/inter.woff2','../public/fonts/InterVariable.woff2','font/woff2'],
  ['/license.txt','../public/fonts/INTER-LICENSE.txt','text/plain']
]) assets.set(path,[type,await readFile(new URL(file,import.meta.url))]);

let active=0, budget=40;
setInterval(()=>budget=40,60000).unref();
export async function landing(req,res){
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader('X-Content-Type-Options','nosniff');
  const fail=code=>res.writeHead(code).end();
  if(req.method==='GET'){
    const asset=assets.get(req.url.split('?')[0]);
    if(!asset) return fail(404);
    return res.writeHead(200,{'Content-Type':asset[0]}).end(asset[1]);
  }
  if(req.method!=='POST'||req.url!=='/analyze'||req.headers['content-type']!=='application/json') return fail(400);
  if(active>=5 || budget<=0) return fail(429);
  active++;
  budget--;
  try {
    let body='';
    for await(const chunk of req){
      body+=chunk;
      if(body.length>1024) return fail(413);
    }
    const {site,activity}=JSON.parse(body);
    const result=typeof activity==='string' && activity.length<=200
      ? {context:activity} : await inspect(homepage(site),AbortSignal.timeout(8000));
    result.scenario=await generate(result.context);
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(result));
  }catch{fail(422);}
  finally{active--;}
}
