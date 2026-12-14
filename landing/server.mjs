import {analyze} from './handler.mjs';
import {readFile} from 'node:fs/promises';
import {readdir} from 'node:fs/promises';
const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',ttf:'font/ttf'};
const assets=new Map();
const dir=new URL('./site/',import.meta.url);
for(const file of await readdir(dir,{recursive:true})){
  const type=types[file.split('.').pop()];
  if(!type)continue;
  const path=file==='index.html'?'/':['style.css','app.js'].includes(file)?'/landing/'+file:'/'+file;
  assets.set(path,[type,new URL(file,dir)]);
}
export const isAsset=path=>assets.has(path);

export async function landing(req,res){
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader('X-Content-Type-Options','nosniff');
  const fail=code=>res.writeHead(code).end();
  if(req.method==='GET'){
    const asset=assets.get(req.url.split('?')[0]);
    if(!asset) return fail(404);
    return res.writeHead(200,{'Content-Type':asset[0]}).end(await readFile(asset[1]));
  }
  if(req.url!=='/analyze') return fail(404);
  return analyze(req,res);
}
