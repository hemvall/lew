import {cp,copyFile,mkdir} from 'node:fs/promises';
await mkdir('dist/landing',{recursive:true});
await cp('landing/site','dist',{recursive:true,filter:file=>!['landing/site/app.js','landing/site/style.css'].includes(file)});
for(const name of ['app.js','style.css']) await copyFile('landing/site/'+name,'dist/landing/'+name);
