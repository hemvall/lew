import {analyze} from './handler.mjs';
import {readFile} from 'node:fs/promises';
const assets=new Map();
for(const [path,file,type] of [
  ['/','site/index.html','text/html'],['/landing/style.css','site/style.css','text/css'],
  ['/landing/app.js','site/app.js','text/javascript'],['/inter.woff2','../public/fonts/InterVariable.woff2','font/woff2'],
  ['/license.txt','../public/fonts/INTER-LICENSE.txt','text/plain']
]) assets.set(path,[type,await readFile(new URL(file,import.meta.url))]);

export async function landing(req,res){
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader('X-Content-Type-Options','nosniff');
  const fail=code=>res.writeHead(code).end();
  if(req.method==='GET'){
    const asset=assets.get(req.url.split('?')[0]);
    if(!asset) return fail(404);
    return res.writeHead(200,{'Content-Type':asset[0]}).end(asset[1]);
  }
  if(req.url!=='/analyze') return fail(404);
  return analyze(req,res);
}
