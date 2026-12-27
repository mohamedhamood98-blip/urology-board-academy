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
const questions=Array.from({length:6},(_,i)=>({id:"q"+(i+1),question_text:"Fixture question "+(i+1),chapter_id:"c1",source_question_number:i+1,question_type:i===5?"multiple_select":"single_choice"}));
const choices=Array.from({length:5},(_,i)=>({id:"choice"+i,choice_label:String.fromCharCode(65+i),choice_text:"Option "+i}));
const rows=[
 {id:10,question_id:"q2",selected_choice_id:"choice0",is_correct:false},
 {id:9,question_id:"q3",selected_choice_id:"choice4",is_correct:true},
 {id:8,question_id:"q1",selected_choice_id:"choice4",is_correct:true},
 {id:7,question_id:"q5",selected_choice_id:"choice1",is_correct:false},
 {id:6,question_id:"q6",selected_choice_id:"choice2",is_correct:false},
 {id:5,question_id:"q3",selected_choice_id:"choice0",is_correct:false},
 {id:4,question_id:"q2",selected_choice_id:"choice4",is_correct:true},
 {id:3,question_id:"outside",selected_choice_id:"choice0",is_correct:false}
]; // q4 unanswered; q6 unsupported. Latest q3 correct; earlier wrong must not enter queue.
let fixtureRows=rows.slice(),rpcCalls=[],selectionChecks=[],analyticsIncorrect=3;
const db={auth:{getSession:async()=>({data:{session:{user:{id:"u1"}}}}),getUser:async()=>({data:{user:{id:"u1"}}})},
 from(table){let result=table==="questions"?questions:table==="answer_choices"?choices:table==="daily_question_activity"?fixtureRows:[];return {
 select(){return this},eq(k,v){if(table==="daily_question_activity"&&k==="user_id")selectionChecks.push(v);return this},in(k,v){if(table==="daily_question_activity")result=result.filter(a=>v.includes(a[k]));return this},not(){return this},like(){return this},lte(){return this},order(){return this},range(from,to){return Promise.resolve({data:result.slice(from,to+1),error:null})},then(resolve,reject){return Promise.resolve({data:result,error:null}).then(resolve,reject)}
 }},rpc:async(name,args)=>{rpcCalls.push({name,args});if(name==="uroexpert_analytics")return {data:{chapters:[{chapter_id:"c1",total:6,attempted:5,correct:5-analyticsIncorrect}]}};assert.equal(name,"uroexpert_review_answer","Wrong-only review must use read-only grading");return {data:[{is_correct:args.p_choice_id==="choice4",correct_choice_label:"E",correct_choice_text:"Option 4",explanation:"Original explanation"}]}}};
const sandbox={document,window:{supabase:{createClient:()=>db},addEventListener(){},scrollTo(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},navigator:{onLine:true},console,setTimeout,clearTimeout,AbortController,alert(){},Date,Intl};
vm.createContext(sandbox);vm.runInContext(source,sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,"../chapter-review.js"),"utf8"),sandbox);
const run=s=>vm.runInContext(s,sandbox),root=()=>document.getElementById("content"),find=s=>root().querySelector(s),button=text=>root().querySelectorAll("button").find(b=>b.textContent===text),visible=()=>root().querySelectorAll("*").map(n=>n.textContent).join(" "),tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 run('writeStudyLocal("u1","resume",{chapterId:"c1",questionId:"q4",title:"Original study"})');
 await run('showChapterResults("c1","Test Chapter",null,()=>{})');
 assert(button("Review Incorrect MCQs (3)"));const before=rpcCalls.length;await button("Review Incorrect MCQs (3)").onclick();
 assert.equal(find(".mcq-question").textContent,"Fixture question 2");assert.equal(find(".mcq-index-grid").children.length,2);assert.match(visible(),/1 unsupported saved mistake\(s\) excluded/);
 assert.equal(rpcCalls.length,before);assert(selectionChecks.every(id=>id==="u1"));
 await button("Show my previous answer & explanation").onclick();assert.match(visible(),/Original explanation/);assert.equal(rpcCalls.at(-1).args.p_question_id,"q2");assert.equal(rpcCalls.at(-1).args.p_choice_id,"choice0");
 button("Next").onclick();await tick();await tick();assert.equal(find(".mcq-question").textContent,"Fixture question 5");assert.match(visible(),/Chapter MCQ 5/);assert(button("Finish Review"));
 const radios=find(".mcq-reading").querySelectorAll("input");radios[4].checked=true;radios[4].onchange();await button("Submit answer").onclick();assert.equal(rpcCalls.at(-1).args.p_question_id,"q5");assert.equal(rpcCalls.at(-1).args.p_choice_id,"choice4");assert.match(visible(),/Original explanation/);
 assert.equal(run('readStudyLocal("u1","resume",null).questionId'),"q4");
 assert.equal(run('Object.keys(readStudyLocal("u1","revision",{})).length'),0);
 await button("Finish Review").onclick();assert.equal(find(".chapter-score-value").textContent,"2 / 6");
 assert(rpcCalls.every(c=>["uroexpert_review_answer","uroexpert_analytics"].includes(c.name)));
 await run('showChapterReview("c1","Test Chapter",null,()=>{},[])');assert(button("Review Incorrect MCQs"));
 fixtureRows=[];analyticsIncorrect=0;await run('showChapterResults("c1","Test Chapter",null,()=>{})');assert(button("Review Incorrect MCQs (0)").disabled);
 await run('openChapterMistakeReview("c1","Test Chapter",()=>{})');assert.match(visible(),/No incorrectly answered MCQs/);assert(!find(".mcq-question"));
 console.log("PASS: latest wrong only, unsupported excluded, correct and unanswered excluded, read-only review, original selected answer and explanation, independent resume/score, finish and empty state.");
})().catch(e=>{console.error(e);process.exitCode=1});
