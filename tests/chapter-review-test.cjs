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
let rpcCount=0, analyticsCount=0, signedIn=true, reviewCount=0, reviewFail=false, emptyQuestions=false, emptyReview=false, analyticsFail=false, analyticsRows=[{chapter_id:"c1",total:35,attempted:29,correct:20}];
const reviewPoints=[{id:'rp1',chapter_id:'c1',point_number:1,review_text:'First original fact',source_reference:'PDF page 12'},{id:'rp2',chapter_id:'c1',point_number:2,review_text:'Second original fact',source_reference:'PDF page 13'}];
const db={auth:{getSession:async()=>({data:{session:signedIn?{user:{id:'u1'}}:null}}),getUser:async()=>({data:{user:signedIn?{id:'u1'}:null}})},from(table){return {select(){return this},eq(){return this},in(){return this},order(){return this},then(resolve,reject){if(table==='chapter_review_points'){reviewCount++;return Promise.resolve(reviewFail?{error:{message:'network failure'}}:{data:emptyReview?[]:reviewPoints}).then(resolve,reject)}return Promise.resolve({data:table==='questions'?(emptyQuestions?[]:questions):table==='answer_choices'?choices:[]}).then(resolve,reject)}}},rpc:async(name,args)=>{if(name==="uroexpert_analytics"){analyticsCount++;assert.equal(args.p_days,0);return analyticsFail?{error:{message:"analytics failed"}}:{data:{chapters:analyticsRows}}}rpcCount++;return {data:[{is_correct:true,correct_choice_label:'E',correct_choice_text:'Option 4',explanation:'Mock feedback'}]}}};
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
 await all('button').find(n=>n.textContent==='Finish').onclick();assert(find('.chapter-results-page'));assert.equal(find('.chapter-score-value').textContent,'20 / 35');assert.equal(find('.chapter-score-percent').textContent,'57%');assert.deepEqual(all('.chapter-result-stat').map(n=>n.children[1].textContent),['20','9','6','69%']);assert.equal(analyticsCount,1);assert.equal(rpcCount,0);
 await all('button').find(n=>n.textContent==='Back to Chapter Review').onclick();assert.equal(all('.chapter-review-point').length,2);
 all('button').find(n=>n.textContent==='Back to MCQs').onclick();await tick();await tick();assert.equal(find('.mcq-question').textContent,'Second question');assert.equal(rpcCount,0);
 signedIn=false;const count=reviewCount;await run('showChapterReview("c1","Test chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('Sign in to read Chapter Review'));assert.equal(reviewCount,count);
 signedIn=true;reviewFail=true;await run('showChapterReview("c1","Test chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('network failure'));reviewFail=false;await all('button').find(n=>n.textContent==='Retry').onclick();assert.equal(all('.chapter-review-point').length,2);
 emptyQuestions=true;await run('loadChapterQuestions("c1","Review-only chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('No published questions'));await all('button').find(n=>n.textContent==='Open Chapter Review').onclick();assert.equal(all('.chapter-review-point').length,2);
 analyticsRows=[];await all('button').find(n=>n.textContent==='Finish').onclick();assert(visibleText().includes('no published MCQs to score'));
 emptyQuestions=false;emptyReview=true;analyticsRows=[{chapter_id:'c1',total:2,attempted:0,correct:0}];await run('loadChapterQuestions("c1","Without Review","q2",()=>leaveStudyArea())');await tick();await tick();assert.equal(find('.mcq-navigation').children[2].textContent,'Finish');await find('.mcq-navigation').children[2].onclick();assert.equal(find('.chapter-score-value').textContent,'0 / 2');assert.deepEqual(all('.chapter-result-stat').map(n=>n.children[1].textContent),['0','0','2','—']);
 analyticsFail=true;await run('showChapterResults("c1","Test chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('analytics failed'));analyticsFail=false;await all('button').find(n=>n.textContent==='Retry').onclick();assert(find('.chapter-score-card'));
 signedIn=false;const prior=analyticsCount;await run('showChapterResults("c1","Test chapter",null,()=>leaveStudyArea())');assert(visibleText().includes('Sign in to see your chapter result'));assert.equal(analyticsCount,prior);
 signedIn=true;
 const cid="850dbfde-200c-58a2-8921-fea9f8745588";
 const original=Array.from({length:31},(_,i)=>({id:"rp"+i,chapter_id:cid,point_number:i+1,review_text:"Original point "+(i+1),source_reference:"PDF page "+(i<13?1196:1197)}));
 sandbox.organizedFixture=original;
 await run('showChapterReview(CHAPTER_125_REVIEW_ID,"Trauma",null,()=>leaveStudyArea(),organizedFixture)');
 assert.equal(all(".chapter-review-group").length,6);
 assert.deepEqual(all(".chapter-review-list").map(x=>x.children.length),[6,5,6,8,2,4]);
 assert.deepEqual(all(".chapter-review-text").map(x=>x.textContent),original.map(x=>x.review_text));
 assert.deepEqual(all(".chapter-review-number").map(x=>x.textContent),original.map(x=>String(x.point_number)));
 assert(visibleText().includes("Study headings added for organization"));
 assert.equal(all(".chapter-review-source").length,0);
 assert(visibleText().includes("Points 1–13: PDF page 1196"));assert(visibleText().includes("Points 14–31: PDF page 1197"));
 assert.equal(run('chapterReviewStudyGroups(CHAPTER_125_REVIEW_ID,organizedFixture.slice(1))'),null);
 assert.equal(run('chapterReviewStudyGroups("other",organizedFixture)'),null);
 assert.equal(rpcCount,0);
 assert.throws(()=>run('chapterResultMetrics({total:3,attempted:2,correct:3})'),/Invalid chapter statistics/);
 assert(html.includes('--reading-soft:#c5c9cd'));assert(html.includes('body.dark .mcq-shell .mcq-question'));assert(html.includes('body.dark .mcq-shell .mcq-feedback.incorrect .mcq-feedback-explanation'));
 function luminance(hex){const a=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]}
 function contrast(fg,bg){return (Math.max(luminance(fg),luminance(bg))+.05)/(Math.min(luminance(fg),luminance(bg))+.05)}
 for(const bg of ['0a1822','102532','173d30','4a2b16','202a33'])assert(contrast('c5c9cd',bg)>=4.5);
 assert(contrast('d5a19c','202a33')>=4.5);
 assert(contrast('a6cdb8','123b2c')>=4.5);
 assert.equal(rpcCount,0);assert(html.includes('src="./chapter-review.js"'));assert(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8').includes('"./chapter-review.js"'));
 console.log('PASS: final review, Finish and chapter score, no review/no questions/guest/error cases, read-only metrics, comfortable dark-text contrast, cache wiring.');
})().catch(e=>{console.error(e);process.exitCode=1});
