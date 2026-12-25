const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const filename=fs.existsSync(path.join(__dirname,'../index.html'))?path.join(__dirname,'../index.html'):path.join(__dirname,'index.html');
const source=fs.readFileSync(filename,'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].split('// Initialize offline storage and the app shell independently')[0];
function node(tag='div'){
 const n={tag,children:[],style:{setProperty(){}},dataset:{},attrs:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},append(...items){for(const x of items){x.parent=this;this.children.push(x)}},prepend(...items){items.forEach(x=>x.parent=this);this.children.unshift(...items)},replaceChildren(...items){this.children.forEach(x=>x.parent=null);this.children=[];this.append(...items)},setAttribute(k,v){this.attrs[k]=v},addEventListener(type,fn){this[type]=fn},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null},get isConnected(){return this.parent?.isConnected??this.tag==='content'},textContent:'',disabled:false,value:''};return n;
}
const nodes=new Map(),document={body:node('body'),getElementById(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)},querySelector(){return null},createElement:node,createTextNode:t=>({textContent:t}),addEventListener(){}};
const book={id:'b1',title:'Example review',author:'Test author'},chapters=[{id:'c1',chapter_number:1,title:'First chapter',part_number:'I',part_title:'Clinical'},{id:'c2',chapter_number:2,title:'Second chapter',part_number:'I',part_title:'Clinical'}];
let calls={},resolveQuestions,resolveResources;
const questionGate=new Promise(r=>resolveQuestions=r),resourceGate=new Promise(r=>resolveResources=r);
const db={auth:{getSession:async()=>({data:{session:null}}),getUser:async()=>({data:{user:null}})},from(table){
 const q={select(){return this},eq(){return this},order(){return this},in(){return this},is(){return this},range(){return this},then(resolve,reject){calls[table]=(calls[table]||0)+1;const value=table==='books'?Promise.resolve({data:[book]}):table==='chapters'?Promise.resolve({data:chapters}):table==='questions'?questionGate:table==='resources'?resourceGate:Promise.resolve({data:[]});return value.then(resolve,reject)}};return q;
}};
const sandbox={document,window:{supabase:{createClient:()=>db},addEventListener(){}},localStorage:{getItem:()=>null},navigator:{onLine:true},console,setTimeout,clearTimeout,AbortController,alert(){},Date};vm.createContext(sandbox);vm.runInContext(source,sandbox);
const run=s=>vm.runInContext(s,sandbox),content=()=>nodes.get('content'),walk=n=>[n,...(n.children||[]).flatMap(walk)],has=t=>walk(content()).some(n=>n.textContent===t);
(async()=>{
 const home=run('showHomeDashboard()');assert(has('Master urology, one question at a time.'));await home;assert(has('Example review'));
 await Promise.all([run('readPublishedBooks()'),run('readPublishedBooks()')]);assert.equal(calls.books,1);
 const pending=run('loadChapters("b1","Example review")');await new Promise(r=>setImmediate(r));
 assert(has('Loading question counts and progress…'));assert(has('2 of 2 chapters'));assert(!has('Chapter 1: First chapter'));
 let expand=walk(content()).find(n=>n.attrs?.['aria-label']==='Expand Part I — Clinical');assert(expand);expand.onclick();
 assert(has('Chapter 1: First chapter'));assert(has('Chapter 2: Second chapter'));
 resolveQuestions({data:[{id:'q1',chapter_id:'c1',topic:'General'},{id:'q2',chapter_id:'c2',topic:'General'}],count:2});resolveResources({data:[]});await pending;
 assert(has('Chapter 1: First chapter'));assert(walk(content()).some(n=>n.textContent?.includes('/2 MCQs completed')));
 await run('loadChapters("b1","Example review")');assert.equal(calls.chapters,1);assert.equal(calls.questions,1);
 const groupUI=run('renderChapterGroups([{id:"c5",chapter_number:5,title:"Core Principles of Perioperative Care",part_number:"II",part_title:"Basics of Urologic Surgery"}],()=>{},new Map([["c5",[{topic:"General",total:58,done:4}]]]),true)');
 const header=walk(groupUI.list).find(n=>n.attrs?.['aria-label']==='Expand Part II — Basics of Urologic Surgery');
 assert(header);assert(walk(header).some(n=>n.textContent==='4/58 MCQs completed'));
 header.onclick();
 const rows=walk(groupUI.list);
 assert(rows.some(n=>n.textContent==='Chapter 5: Core Principles of Perioperative Care'));
 assert(rows.some(n=>n.textContent==='4/58 MCQs'));assert(rows.some(n=>n.textContent==='7%'));
 groupUI.search.value='Perioperative';groupUI.search.input();assert(walk(groupUI.list).some(n=>n.textContent==='Chapter 5: Core Principles of Perioperative Care'));
 console.log('PASS: chapter card preserves title, counts, percentage, group totals and search.');
 console.log('PASS: immediate home shell; catalog deduplication; chapter list renders while progress/PDF requests pending; lazy collapsed groups; expanded state preserved; chapter and metadata cache.');
})().catch(e=>{console.error(e);process.exitCode=1});
