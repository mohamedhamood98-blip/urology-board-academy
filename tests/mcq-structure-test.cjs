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
let rpcCount=0;
const db={auth:{getSession:async()=>({data:{session:{user:{id:'u1'}}}}),getUser:async()=>({data:{user:{id:'u1'}}})},from(table){return {select(){return this},eq(){return this},in(){return this},order(){return this},then(resolve,reject){return Promise.resolve({data:table==='questions'?questions:table==='answer_choices'?choices:[]}).then(resolve,reject)}}},rpc:async()=>{rpcCount++;return {data:[{is_correct:true,correct_choice_label:'E',correct_choice_text:'Option 4',explanation:'Mock feedback'}]}}};
const sandbox={document,window:{supabase:{createClient:()=>db},addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{onLine:true},console,setTimeout,clearTimeout,AbortController,alert(){},Date};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const find=s=>document.getElementById('content').querySelector(s);
(async()=>{
 await vm.runInContext('loadChapterQuestions("c1","Test chapter",null,()=>leaveStudyArea())',sandbox);
 const root=find('.mcq-ready'),reading=find('.mcq-reading'),nav=find('.mcq-navigation');
 assert(root&&reading&&nav);assert.equal(reading.parent,root);assert.equal(nav.parent,root);assert.equal(root.children[2],reading);assert.equal(root.children[3],nav);assert.equal(reading.querySelectorAll('.mcq-option').length,5);
 assert.match(html,/\.mcq-ready\{height:100%;[^}]*grid-template-rows:auto auto minmax\(0,1fr\) auto/);assert.match(html,/\.mcq-ready \.mcq-navigation\{position:static/);
 assert.match(html,/\.mcq-ready \.mcq-tool\{width:100%;min-width:0;min-height:48px;[^}]*font-size:26px/);assert(find('.mcq-tool-search'));assert.match(html,/\.mcq-ready \.mcq-option\{align-items:flex-start;min-height:78px;gap:14px;padding:18px 16px/);assert.match(html,/min-height:76px;padding:16px 14px/);assert.equal(root.style['--mcq-question-size'],'22px');assert.equal(root.style['--mcq-option-size'],'20px');
 const font=find('.mcq-tool-font'),fontPanel=find('.mcq-inline-font'),slider=fontPanel.querySelector('input');
 font.onclick();assert.equal(fontPanel.hidden,false);slider.value='23';slider.oninput();assert.equal(root.style['--mcq-question-size'],'25px');assert.equal(storage.get('uba_mcq_font_size'),'23');
 const radios=reading.querySelectorAll('input');radios[4].checked=true;radios[4].onchange();const submit=nav.children[1];assert.equal(submit.disabled,false);await submit.onclick();assert.equal(rpcCount,1);assert.equal(find('.mcq-completion').attrs['aria-valuenow'],'1');assert(find('.answer-correct'));assert.equal(submit.textContent,'Submitted');
 reading.scrollTop=200;nav.children[2].onclick();await new Promise(r=>setImmediate(r));assert.equal(reading.scrollTop,0);assert.equal(find('.mcq-question').textContent,'Second question');
 nav.children[0].onclick();await new Promise(r=>setImmediate(r));assert.equal(find('.mcq-question').textContent,'First question');assert.equal(submit.textContent,'Submitted');
 assert.equal(vm.runInContext('getMcqFontSize()',sandbox),23);
 console.log('PASS: MCQ region and navigation hierarchy, five choices, font control and persistence, submit and feedback, progress, next/previous and saved answer restoration (mock DOM/DB).');
})().catch(e=>{console.error(e);process.exitCode=1});
