import {generate} from './scenario.mjs';
import {homepage,inspect} from './analyze.mjs';
let active=0, budget=40;
setInterval(()=>budget=40,60000).unref();
export async function analyze(req,res){
  const fail=code=>res.writeHead(code).end();
  if(req.method!=='POST'||req.headers['content-type']!=='application/json') return fail(400);
  if(active>=5 || budget<=0) return fail(429);
  active++;
  budget--;
  try {
    let body=req.body===undefined?'':JSON.stringify(req.body);
    if(body.length>1024) return fail(413);
    if(req.body===undefined) for await(const chunk of req){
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
