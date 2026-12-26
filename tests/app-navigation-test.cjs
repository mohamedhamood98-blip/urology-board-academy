const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),source=fs.readFileSync(path.join(__dirname,'../app-navigation.js'),'utf8');
let state={},pushes=0,handler,opened=false,modal=false,screen='home';
const history={get state(){return state},pushState(s){state=s;pushes++}};
const sandbox={window:{history,addEventListener(n,fn){if(n==='popstate')handler=fn}},document:{getElementById(){return {classList:{contains(){return opened}}}},querySelector(){return modal?{close(){modal=false}}:null}},closeAppMenu(){opened=false},console,screen};
vm.createContext(sandbox);vm.runInContext(source,sandbox);const run=s=>vm.runInContext(s,sandbox);const tick=()=>new Promise(r=>setImmediate(r));async function back(){state={};handler();await tick()}
(async()=>{
 run('registerAppBack(null)');assert.equal(pushes,0);
 run('function home(){screen="home";registerAppBack(null)} function sources(){screen="sources";registerAppBack(home)} function years(){screen="years";registerAppBack(sources)} function questions(){screen="question";registerAppBack(years)} sources();years();questions()');
 assert.equal(pushes,1);await back();assert.equal(sandbox.screen,'years');await back();assert.equal(sandbox.screen,'sources');await back();assert.equal(sandbox.screen,'home');const last=pushes;await back();assert.equal(pushes,last);
 run('questions()');opened=true;await back();assert(!opened);assert.equal(sandbox.screen,'question');modal=true;await back();assert(!modal);assert.equal(sandbox.screen,'question');await back();assert.equal(sandbox.screen,'years');
 assert(html.includes('registerAppBack(action)'));assert(html.includes('registerAppBack(null)'));console.log('PASS: Android/browser back walks question → years → sources → home, closes menu/modal, permits exit at Home.');
})().catch(e=>{console.error(e);process.exitCode=1});
