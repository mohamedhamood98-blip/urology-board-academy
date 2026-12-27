const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const src=html.slice(html.indexOf('let auaPdfUrlPromise='),html.indexOf('async function renderAuaOriginalPdfPage'));
let signs=0,loads=0;const pdf={};
const sandbox={window:{pdfjsLib:{GlobalWorkerOptions:{},getDocument(options){assert.equal(options.url,'https://example.test/ordinary.pdf');assert.equal(options.isEvalSupported,false);loads++;return{promise:Promise.resolve(pdf)}}}},db:{storage:{from(bucket){assert.equal(bucket,'academy-resources');return{async createSignedUrl(key,life){assert(life===3600);signs++;return{data:{signedUrl:'https://example.test/ordinary.pdf'}}}}}}}};
vm.createContext(sandbox);vm.runInContext(src,sandbox);
(async()=>{assert.equal(await vm.runInContext('loadAuaPdfDocument()',sandbox),pdf);assert.equal(await vm.runInContext('loadAuaPdfDocument()',sandbox),pdf);assert.equal(signs,1);assert.equal(loads,1);
const calls=html.match(/pdfjsLib\.getDocument\(\{[^}]+\}\)/g);assert.equal(calls.length,2);assert(calls.every(call=>call.includes('isEvalSupported:false')));
assert(Number(fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/CACHE_PREFIX \+ "v(\d+)"/)[1])>=80);console.log('PASS: both private PDF document loaders disable evaluation; AUA 2026 document caching and new service worker version verified.');})().catch(e=>{console.error(e);process.exitCode=1});
