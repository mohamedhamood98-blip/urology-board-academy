const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1].split('// Initialize offline storage and the app shell independently')[0];
const storage=new Map(),nodes=new Map();
function make(tag='div'){
 const n={tag,children:[],parent:null,attrs:{},dataset:{},style:{setProperty(k,v){this[k]=v}},className:'',textContent:'',checked:false,hidden:false,disabled:false,scrollTop:0,
 classList:{contains(c){return n.className.split(/\s+/).includes(c)},add(...cs){n.className=[...new Set([...n.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},remove(...cs){n.className=n.className.split(/\s+/).filter(x=>!cs.includes(x)).join(' ')},toggle(c,b){if(b===undefined)b=!this.contains(c);b?this.add(c):this.remove(c);return b}},
 append(...xs){for(const x of xs){x.parent=n;n.children.push(x)}},prepend(...xs){for(const x of xs)x.parent=n;n.children.unshift(...xs)},replaceChildren(...xs){n.children.forEach(x=>x.parent=null);n.children=[];n.append(...xs)},remove(){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=null},replaceWith(x){const p=n.parent;if(p){p.children[p.children.indexOf(n)]=x;x.parent=p;n.parent=null}},
 setAttribute(k,v){n.attrs[k]=v},addEventListener(){},scrollIntoView(){n.scrolled=true},get childElementCount(){return n.children.length},get firstChild(){return n.children[0]},get isConnected(){return n.tag==='content'||!!n.parent?.isConnected},
 querySelector(s){return this.querySelectorAll(s)[0]||null},querySelectorAll(s){return this.children.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(x=>s==='*'||s.split(',').some(raw=>{const q=raw.trim();if(q.startsWith('.'))return x.classList.contains(q.slice(1));if(q.startsWith('input'))return x.tag==='input'&&(!q.includes(':checked')||x.checked)&&(!q.includes('[value=')||q.includes('"'+x.value+'"'));return x.tag===q}))}};
 return n;
}
const document={body:make('body'),getElementById(id){if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)},createElement:make,createTextNode(t){const n=make('#text');n.textContent=t;return n},addEventListener(){},querySelector(s){return [...nodes.values()].map(n=>n.querySelector(s)).find(Boolean)||null},querySelectorAll(s){return [...nodes.values()].flatMap(n=>n.querySelectorAll(s))}};
const questions=[{id:'q1',question_text:'First question',chapter_id:'c1'},{id:'q2',question_text:'Second question',chapter_id:'c1'}];
const choices=Array.from({length:5},(_,i)=>({id:'choice'+i,choice_label:String.fromCharCode(65+i),choice_text:'Option '+i}));
let rpcCount=0, signedIn=true, reviewCount=0, reviewFail=false, emptyQuestions=false;
const reviewPoints=[{id:'rp1',chapter_id:'c1',point_number:1,review_text:'First original fact',source_reference:'PDF page 12'},{id:'rp2',chapter_id:'c1',point_number:2,review_text:'Second original fact',source_reference:'PDF page 13'}];
const db={auth:{getSession:async()=>({data:{session:signedIn?{user:{id:'u1'}}:null}}),getUser:async()=>({data:{user:signedIn?{id:'u1'}:null}})},from(table){return {select(){return this},eq(){return this},in(){return this},order(){return this},then(resolve,reject){if(table==='chapter_review_points'){reviewCount++;return Promise.resolve(reviewFail?{error:{message:'network failure'}}:{data:reviewPoints}).then(resolve,reject)}return Promise.resolve({data:table==='questions'?(emptyQuestions?[]:questions):table==='answer_choices'?choices:[]}).then(resolve,reject)}}},rpc:async()=>{rpcCount++;return {data:[{is_correct:true,correct_choice_label:'E',correct_choice_text:'Option 4',explanation:'Mock feedback'}]}}};
const sandbox={document,window:{supabase:{createClient:()=>db},addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{onLine:true},console,setTimeout,clearTimeout,AbortController,alert(){},Date};
vm.createContext(sandbox);vm.runInContext(source,sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'../chapter-review.js'),'utf8'),sandbox);
const find=s=>document.getElementById('content').querySelector(s);

const run=s=>vm.runInContext(s,sandbox);
const tick=()=>new Promise(r=>setImmediate(r));
const all=s=>document.getElementById('content').querySelectorAll(s);
const visibleText=()=>all('*').map(n=>n.textContent).join(' ');
(async()=>{
 await run('loadChapterQuestions("c1","Test chapter",null,()=>leaveStudyArea())');
 assert.equal(reviewCount,0);const nav=find('.mcq-navigation');nav.children[2].onclick();await tick();await tick();
 assert.equal(nav.children[2].textContent,'Chapter Review');assert.equal(nav.children[2].disabled,false);assert.equal(reviewCount,1);
 nav.children[2].onclick();await tick();assert(find('.chapter-review-page'));assert.equal(all('.chapter-review-point').length,2);assert(visibleText().includes('PDF page 12'));assert(visibleText().includes('First original fact'));assert.equal(rpcCount,0);
 all('button').find(n=>n.textContent==='Back to MCQs').onclick();await tick();await tick();assert.equal(find('.mcq-question').textContent,'Second question');assert.equal(rpcCount,0);
 signedIn=false;const count=reviewCount;await run('showChapterReview("c1","Test chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('Sign in to read Chapter Review'));assert.equal(reviewCount,count);
 signedIn=true;reviewFail=true;await run('showChapterReview("c1","Test chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('network failure'));reviewFail=false;await all('button').find(n=>n.textContent==='Retry').onclick();assert.equal(all('.chapter-review-point').length,2);
 emptyQuestions=true;await run('loadChapterQuestions("c1","Review-only chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('No published questions'));await all('button').find(n=>n.textContent==='Open Chapter Review').onclick();assert.equal(all('.chapter-review-point').length,2);
 assert.equal(rpcCount,0);assert(html.includes('src="./chapter-review.js"'));assert(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8').includes('"./chapter-review.js"'));
 console.log('PASS: final MCQ opens source-attributed review, back to last question, guest and error handling, review-only chapter, read-only progress, cache wiring.');
})().catch(e=>{console.error(e);process.exitCode=1});
