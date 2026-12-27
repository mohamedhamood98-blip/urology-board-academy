const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1].split('// Initialize offline storage and the app shell independently')[0];
const storage=new Map(),nodes=new Map();
function make(tag='div'){
 const n={tag,children:[],parent:null,attrs:{},dataset:{},style:{setProperty(k,v){this[k]=v}},className:'',textContent:'',checked:false,hidden:false,disabled:false,scrollTop:0,
 classList:{contains(c){return n.className.split(/\s+/).includes(c)},add(...cs){n.className=[...new Set([...n.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},remove(...cs){n.className=n.className.split(/\s+/).filter(x=>!cs.includes(x)).join(' ')},toggle(c,b){if(b===undefined)b=!this.contains(c);b?this.add(c):this.remove(c);return b}},
 append(...xs){for(const x of xs){x.parent=n;n.children.push(x)}},prepend(...xs){for(const x of xs)x.parent=n;n.children.unshift(...xs)},replaceChildren(...xs){n.children.forEach(x=>x.parent=null);n.children=[];n.append(...xs)},remove(){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=null},replaceWith(x){const p=n.parent;if(p){p.children[p.children.indexOf(n)]=x;x.parent=p;n.parent=null}},
 setAttribute(k,v){n.attrs[k]=v},addEventListener(type,fn){n[type+"Event"]=fn},showModal(){n.open=true},close(){n.open=false;n.closeEvent?.()},focus(){},select(){},scrollIntoView(){n.scrolled=true},get childElementCount(){return n.children.length},get firstChild(){return n.children[0]},get isConnected(){return n.tag==='content'||!!n.parent?.isConnected},
 querySelector(s){return this.querySelectorAll(s)[0]||null},querySelectorAll(s){return this.children.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(x=>s==='*'||s.split(',').some(raw=>{const q=raw.trim();if(q.startsWith('.'))return x.classList.contains(q.slice(1));if(q.startsWith('input'))return x.tag==='input'&&(!q.includes(':checked')||x.checked)&&(!q.includes('[value=')||q.includes('"'+x.value+'"'));return x.tag===q}))}};
 return n;
}
const document={body:make('body'),getElementById(id){if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id)},createElement:make,createTextNode(t){const n=make('#text');n.textContent=t;return n},addEventListener(){},querySelector(s){return [...nodes.values()].map(n=>n.querySelector(s)).find(Boolean)||null},querySelectorAll(s){return [...nodes.values()].flatMap(n=>n.querySelectorAll(s))}};
const questions=Array.from({length:20},(_,i)=>({id:"q"+(i+1),question_text:"Fixture question "+(i+1),chapter_id:"c1",source_question_number:i+1}));
const choices=Array.from({length:5},(_,i)=>({id:'choice'+i,choice_label:String.fromCharCode(65+i),choice_text:'Option '+i}));
let copied=null;let shared=null;let rpcCount=0;const calls=[];
const db={auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}}),getUser:async()=>({data:{user:{id:'u1'}}})},from(table){return {select(){return this},eq(){return this},in(){return this},not(){return this},like(){return this},order(){return this},range(){return Promise.resolve({data:[],error:null})},then(resolve,reject){return Promise.resolve({data:table==='questions'?questions:table==='answer_choices'?choices:[]}).then(resolve,reject)}}},rpc:async(name)=>{calls.push(name);rpcCount++;return {data:[{is_correct:true,correct_choice_label:'E',correct_choice_text:'Option 4',explanation:'Mock feedback'}]}}};
const sandbox={document,window:{supabase:{createClient:()=>db},addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{onLine:true,clipboard:{writeText:async text=>{copied=text}},share:async payload=>{shared=payload}},console,setTimeout,clearTimeout,AbortController,alert(){},Date};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const find=s=>document.getElementById('content').querySelector(s);
const btn=(n,label)=>n.querySelectorAll('button').find(b=>b.textContent===label);


(async()=>{
 const run=s=>vm.runInContext(s,sandbox);
 const home=html.slice(html.indexOf("async function showHomeDashboard()"),html.indexOf("async function loadPartExam("));assert(home.indexOf("root.append(homeResume)")<home.indexOf("home-daily-goal"),"Resume appears above Today’s Progress on Home");
 await run('loadChapterQuestions("c1","Demo Chapter 125","q15",()=>{}, {sourceTitle:"Demo Source",chapterNumber:125})');
 assert.equal(find('.mcq-question').textContent,'Fixture question 15');
 assert.equal(run('readStudyLocal("u1","resume",null).questionId'),'q15');
 assert.equal(run('readStudyLocal("u1","resume",null).position'),15);
 assert.equal(run('readStudyLocal("u2","resume",null)'),null);
 const ask=btn(document.getElementById('content'),'Ask ChatGPT');
 assert(ask);ask.onclick();
 const dialog=document.getElementById('content').querySelector('dialog');assert(dialog.open);
 const preview=dialog.querySelector('textarea');
 assert.match(preview.value,/Demo Source · Chapter 125 · Demo Chapter 125 · MCQ 15/);
 assert.match(preview.value,/Fixture question 15/);
 for(const l of "ABCDE")assert(preview.value.includes(l+' — '));
 assert(!preview.value.includes('Fixture question 14'));assert(!preview.value.includes('u1'));assert.equal(copied,null);assert.equal(shared,null);
 await btn(dialog,'Copy MCQ').onclick();assert.equal(copied,preview.value);
 await btn(dialog,'Share MCQ').onclick();assert.equal(shared.text,preview.value);
 assert.equal(dialog.querySelector('a').href,'https://chatgpt.com/');
 assert.equal(rpcCount,0); // no question is graded, no AI call
 await run('showStudyDashboard()');
 const root=document.getElementById('content'),resume=btn(root,'Resume Last MCQ');
 assert(resume);assert.match(find('.resume-mcq-card').children[1].textContent,/MCQ 15 \/ 20/);
 await resume.onclick();assert.equal(find('.mcq-question').textContent,'Fixture question 15');
 await run('loadChapterQuestions("c1","Demo Chapter 125","q7",()=>{}, {review:true})');
 assert.equal(run('readStudyLocal("u1","resume",null).questionId'),'q15');
 // Legacy saved record (pre-update) remains usable, and a stale target is not overwritten.
 run('writeStudyLocal("u1","resume",{chapterId:"c1",title:"Demo Chapter 125",questionId:"gone"})');
 await run('showStudyDashboard()');await btn(root,'Resume Last MCQ').onclick();
 assert.match(find('.status').textContent,/saved question is no longer available/);
 assert.equal(run('readStudyLocal("u1","resume",null).questionId'),'gone');
 console.log('PASS: resume exact question even unanswered; My Progress; account isolation; review mode preserves position; explicit copy/share with exact current choices; stale target protected.');
})().catch(e=>{console.error(e);process.exitCode=1});
