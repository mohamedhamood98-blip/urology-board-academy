const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].split('// Initialize offline storage and the app shell independently')[0];
function node(tag='div'){
 return {tag,children:[],style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},append(...items){this.children.push(...items)},prepend(...items){this.children.unshift(...items)},replaceChildren(...items){this.children=items},setAttribute(){},addEventListener(type,fn){this[type]=fn},remove(){},isConnected:true,textContent:'',disabled:false};
}
const nodes=new Map();const document={body:node('body'),getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},querySelector(){return null},createElement:node,createTextNode:text=>({textContent:text}),addEventListener(){}};
let user=null,fail=false,registerCount=0;
const db={auth:{getUser:async()=>({data:{user}})},from(table){
 const mock={select(){return this},eq(){return this},order(){return this},limit(){return this},abortSignal(){return Promise.resolve(fail?{error:{message:'test failure'}}:{data:[{id:1}]})},range(){return Promise.resolve({data:table==='daily_question_activity'?[{question_id:'q1',is_correct:true,answered_at:'2026-01-01'},{question_id:'q1',is_correct:false},{question_id:'q2',is_correct:true}]:[]})}};return mock;
}};
const sandbox={document,window:{supabase:{createClient:()=>db},addEventListener(){}},localStorage:{getItem:()=>null},navigator:{onLine:true,serviceWorker:{register:async()=>{registerCount++}}},console,setTimeout,clearTimeout,AbortController,alert(){},Date};vm.createContext(sandbox);vm.runInContext(source,sandbox);
const run=code=>vm.runInContext(code,sandbox),all=node=>[node.textContent,...(node.children||[]).flatMap(all)].join(' ');
(async()=>{
 await run('testConnection()');assert.match(nodes.get('connection').textContent,/Connected:/);assert.equal(nodes.get('connectionTestButton').disabled,false);
 fail=true;await run('testConnection()');assert.match(nodes.get('connection').textContent,/test failure/);fail=false;
 sandbox.navigator.onLine=false;await run('testConnection()');assert.match(nodes.get('connection').textContent,/offline/);sandbox.navigator.onLine=true;
 await run('showStudyDashboard()');assert.match(all(nodes.get('content')),/Sign in to view your personal progress/);
 user={id:'user-1'};await run('showStudyDashboard()');assert.match(all(nodes.get('content')),/Unique questions attempted 2/);assert.match(all(nodes.get('content')),/Recorded attempts 3/);assert.match(all(nodes.get('content')),/Answer accuracy 67%/);
 run('getOfflinePackage=async()=>null');await run('initOfflineSupport()');assert.match(nodes.get('offlineStatus').textContent,/not downloaded yet/);assert.equal(registerCount,1);
 run('getOfflinePackage=async()=>({books:[{}],questions:[{},{}]})');await run('showOfflineStatus()');assert.match(nodes.get('offlineStatus').textContent,/1 books · 2 questions/);
 run('getOfflinePackage=async()=>{throw Error("blocked")}');await run('showOfflineStatus()');assert.match(nodes.get('offlineStatus').textContent,/unavailable: blocked/);
 console.log('PASS: database success/failure/offline; dashboard guest/signed-in; activity totals; offline status incomplete/ready/error; service worker registration');
})().catch(e=>{console.error(e);process.exitCode=1});
