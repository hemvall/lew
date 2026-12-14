import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homepage,publicIP,summarize} from '../landing/analyze.mjs';

test('only public HTTPS homepages are eligible',()=>{
  assert.equal(homepage('example.com/path?token=abc').href,'https://example.com/');
  for(const input of ['localhost','http://127.0.0.1','ftp://example.com','https://user@example.com','example.com:8888'])
    assert.throws(()=>homepage(input));
  for(const address of ['127.1.1.1','169.254.169.254','10.0.0.1','172.31.0.1','192.168.1.1','::1','100.65.0.1'])
    assert.equal(publicIP(address),false);
  assert.equal(publicIP('1.1.1.1'),true);
});
test('extract bounded text without script and styling noise',()=>{
  const data=summarize('<title>Parcels</title><script>hidden</script><style>hidden</style><p>Delivery</p>'+'x'.repeat(5000),'example.com');
  assert.equal(data.title,'Parcels');
  assert.match(data.context,/Delivery/);
  assert.doesNotMatch(data.context,/hidden/);
  assert.equal(data.context.length,4500);
});

import {generate} from '../landing/scenario.mjs';
test('optional scenario generation validates output and degrades gracefully',async t=>{
  const env={...process.env};
  t.after(()=>{process.env=env;});
  process.env.LEW_DEMO_ENDPOINT='https://example.com/model';
  process.env.LEW_DEMO_MODEL='demo';
  const values={sector:'École',task:'Préparer un dossier',input:'Lire',action:'Classer',approval:'Vérifier',draft:'Dossier incomplet'};
  const mock=async()=>Response.json({choices:[{message:{content:JSON.stringify(values)}}]});
  assert.deepEqual(await generate('École',mock),Object.values(values));
  values.draft='https://example.com';
  assert.equal(await generate('École',mock),null);
  assert.equal(await generate('École',async()=>{throw Error();}),null);
});

import {businessLinks} from '../landing/analyze.mjs';
import {gains} from '../landing/site/project.js';
test('site discovery limits business pages to two unique local links',()=>{
  const html=['/login','https://other.example/services','/services?delete=true','/services','/services#top','/fr/solutions','/about'].map(h=>'<a href="'+h+'">').join('');
  assert.deepEqual(businessLinks(html,new URL('https://example.com')).map(u=>u.pathname),['/services','/fr/solutions']);
});
test('annual ROI accounts for deployment and operating costs',()=>{
  assert.deepEqual(gains([400,6,35,3000,100]),{hours:40,gross:16800,net:12600,roi:300});
  assert.equal(gains([300,4,35,0,0]).roi,null);
});
