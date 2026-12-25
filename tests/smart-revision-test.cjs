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
let rpcCount=0;const calls=[];
const db={auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}}),getUser:async()=>({data:{user:{id:'u1'}}})},from(table){return {select(){return this},eq(){return this},in(){return this},order(){return this},then(resolve,reject){return Promise.resolve({data:table==='questions'?questions:table==='answer_choices'?choices:[]}).then(resolve,reject)}}},rpc:async(name)=>{calls.push(name);rpcCount++;return {data:[{is_correct:true,correct_choice_label:'E',correct_choice_text:'Option 4',explanation:'Mock feedback'}]}}};
const sandbox={document,window:{supabase:{createClient:()=>db},addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{onLine:true},console,setTimeout,clearTimeout,AbortController,alert(){},Date};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const find=s=>document.getElementById('content').querySelector(s);

(async()=>{
 const run=s=>vm.runInContext(s,sandbox);
 const day=86400000,now=Date.parse('2026-12-26T00:00:00Z');
 sandbox.attempts=[{question_id:'q1',is_correct:false,answered_at:'2026-12-25T00:00:00Z'},{question_id:'q2',is_correct:true,answered_at:'2026-12-25T00:00:00Z'},{question_id:'q2',is_correct:false,answered_at:'2026-12-24T00:00:00Z'}];sandbox.now=now;
 assert.deepEqual(Array.from(run('dueRevisionItems(attempts,{},now)'),x=>x.id),['q1']);
 run('recordSmartReview("u1","q1",true,now,0)');
 assert.equal(run('readStudyLocal("u1","revision",{}).q1.due'),now+day);
 assert.equal(run('dueRevisionItems(attempts,readStudyLocal("u1","revision",{}),now).length'),0);
 run('recordSmartReview("u1","q1",true,now+86400000,1)');assert.equal(run('readStudyLocal("u1","revision",{}).q1.due'),now+4*day);
 run('recordSmartReview("u1","q1",false,now+86400000,2)');assert.equal(run('readStudyLocal("u1","revision",{}).q1.stage'),0);assert.equal(run('readStudyLocal("u2","revision",{}).q1'),undefined);
 await run('loadChapterQuestions("c1","Test chapter","q1",()=>{}, {review:true,stage:0})');
 assert.equal(find('.mcq-question').textContent,'First question');assert.equal(find('.mcq-navigation').children[2].disabled,true);
 const note=find('textarea');note.value='My note';note.oninput();assert.equal(run('readStudyLocal("u1","note_q1","")'),'My note');
 const radios=find('.mcq-reading').querySelectorAll('input');radios[4].checked=true;radios[4].onchange();await find('.mcq-navigation').children[1].onclick();assert.deepEqual(calls,['uroexpert_review_answer']);assert.equal(find('.mcq-navigation').children[1].textContent,'Submitted');
 assert.match(html,/\.mcq-ready \.mcq-navigation button\{min-height:58px;font-size:17px/);
 const sql=fs.readFileSync(path.join(__dirname,'../supabase/migrations/202612260002_uroexpert_readonly_review.sql'),'utf8');assert.match(sql,/a.user_id=v_user_id/);assert.match(sql,/q.is_published/);assert.match(sql,/from public,anon/);assert(!/\b(?:insert into|update public|delete from)\b/i.test(sql));
 console.log('PASS: latest incorrect queue, 1/3-day scheduling, mistakes reset, account-local notes, isolated review mode, larger controls and read-only RPC safeguards.');
})().catch(e=>{console.error(e);process.exitCode=1});
