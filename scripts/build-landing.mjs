import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';

// The private desktop and its worker are only available on the standalone server.
await mkdir('dist/landing', {recursive:true});
const html = await readFile('landing/site/index.html','utf8');
await writeFile('dist/index.html',html.replace('<a href="/workspace">Espace de travail</a>', ''));
for (const file of ['app.js','style.css']) {
  await copyFile('landing/site/'+file,'dist/landing/'+file);
}
await copyFile('public/fonts/InterVariable.woff2','dist/inter.woff2');
await copyFile('public/fonts/INTER-LICENSE.txt','dist/license.txt');
