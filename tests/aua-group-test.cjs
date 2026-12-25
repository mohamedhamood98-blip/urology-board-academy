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
 const run=s=>vm.runInContext(s,sandbox);
 const books=[{id:'b1',title:'Campbell-Walsh Urology'},{id:'a23',title:'AUA 2023 MCQ Review',edition:'2023'},{id:'a26',title:'AUA 2026 MCQ Review',edition:'2026'},{id:'a24',title:'AUA 2024 MCQ Review',edition:'2024'},{id:'a25',title:'AUA 2025 MCQ Review',edition:'2025'}];
 sandbox.books=books;
 const grouped=run('groupStudySources(books)');assert.equal(grouped.length,2);assert.equal(grouped[0].id,'b1');assert.equal(grouped[1].title,'AUA MCQ Review');assert.deepEqual(Array.from(grouped[1].auaBooks,b=>b.id),['a26','a25','a24','a23']);assert.equal(books[1].year,undefined);
 run('readPublishedChapters=async id=>({data:[{id:"chapter-"+id,title:"Original "+id,chapter_number:1}]});loadTopicProgress=async chapters=>({tracking:true,progress:new Map(chapters.map(c=>[c.id,[{total:150,done:15}]]))});cachedPublicQuery=async()=>({data:[]});loadChapterQuestions=async(id,title,focus,back)=>{window.opened={id,title,back}}');
 await run('showAuaYears(groupStudySources(books)[1].auaBooks,()=>{})');
 const cards=document.getElementById('content').querySelectorAll('.aua-year-card');assert.equal(cards.length,4);
 assert.deepEqual(cards.map(c=>c.attrs['aria-label']),['Open AUA 2026','Open AUA 2025','Open AUA 2024','Open AUA 2023']);
 const flattened=c=>[c.textContent,...c.children.flatMap(flattened)].join(' ');
 assert.match(flattened(cards[0]),/15\/150 MCQs/);assert.match(flattened(cards[0]),/10%/);
 cards[0].onclick();assert.equal(sandbox.window.opened.id,'chapter-a26');assert.equal(sandbox.window.opened.title,'Original a26');assert.equal(typeof sandbox.window.opened.back,'function');
 assert.match(html,/groupStudySources\(books\)\.forEach\(book/);assert.match(html,/groupStudySources\(data\)\.forEach\(b/);
 assert.match(html,/\.source-card \.source-name\{font-size:23px/);assert.match(html,/\.chapter-list \.chapter-row-clickable \.chapter-title\{font-size:20px!important/);
 console.log('PASS: one AUA source, all four years sorted, original chapter IDs and titles preserved, progress for each year, navigation and larger typography (mock DB/DOM).');
})().catch(e=>{console.error(e);process.exitCode=1});
