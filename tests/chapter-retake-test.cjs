const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'); const base=path.join(__dirname,'..'),source=fs.readFileSync(path.join(base,'chapter-retake.js'),'utf8'),html=fs.readFileSync(path.join(base,'index.html'),'utf8');
function make(tag='div',cls='',text=''){
 const n={tag,children:[],parent:null,attrs:{},dataset:{},style:{},className:cls,textContent:text,value:'',checked:false,hidden:false,disabled:false,
 classList:{contains(c){return n.className.split(/\s+/).includes(c)},add(...cs){n.className=[...new Set([...n.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},toggle(c,b){if(b===undefined)b=!this.contains(c);if(b)this.add(c);else n.className=n.className.split(/\s+/).filter(x=>x!==c).join(' ');return b}},
 append(...xs){for(const x of xs){x.parent=n;n.children.push(x);if(n.tag==='select'&&n.children.length===1)n.value=x.value}},prepend(...xs){for(const x of xs)x.parent=n;n.children.unshift(...xs)},replaceChildren(...xs){n.children.forEach(x=>x.parent=null);n.children=[];n.append(...xs)},remove(){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=null},
 setAttribute(k,v){n.attrs[k]=v},addEventListener(){},get isConnected(){return n.tag==='content'||!!n.parent?.isConnected},
 querySelectorAll(s){return this.children.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(x=>s==='*'||s.split(',').some(raw=>{const q=raw.trim();return q.startsWith('.')?x.classList.contains(q.slice(1)):x.tag===q}))}
 };return n;
}



const content=make('content'),calls=[],questions=[{id:'q1',type:'single_choice',stem:'Synthetic single',choices:[{id:'a',label:'A',text:'A'},{id:'b',label:'B',text:'B'}]},{id:'q2',type:'multiple_select',stem:'Synthetic multi',choices:[{id:'c',label:'A',text:'C'},{id:'d',label:'B',text:'D'}]},{id:'q3',type:'matching',stem:'Synthetic pair',matching:{items:[{id:'i',text:'I'}],options:[{id:'o',text:'O'}]}}];
let user={id:'u'},answers={},finished=false,fail=false;const history=[{id:'old',finished_at:'2026-12-25T12:00:00Z',result:{total:3,correct:1,answered:2}}];
const state=()=>({id:'new',chapter_id:'c1',total:3,answered:Object.keys(answers).length,answers:{...answers},excluded:0,questions});
const sandbox={content,el:make,navigator:{onLine:true},setWelcomeVisible(){},leaveStudyArea(){},hideCurrentBookmark(){},addViewBack(){},showStudentLogin(){},getVerifiedStudent:async()=>user,window:{scrollTo(){}},confirm:()=>true,console,
db:{rpc:async(name,p)=>{assert.equal(name,'uroexpert_chapter_retake');calls.push(p.p_action);if(fail)return {error:{message:'network failure'}};if(p.p_action==='list')return {data:{history,active_id:null}};if(p.p_action==='answer'){if(p.p_response===null)delete answers[p.p_question];else answers[p.p_question]=p.p_response;return {data:state()}}if(p.p_action==='finish'){finished=true;return {data:{id:'new',finished_at:'2026-12-26T12:00:00Z',result:{total:3,answered:3,correct:2,incorrect:1,unanswered:0},baseline:{total:3,answered:1,correct:1},history}}}return {data:state()}},from(){return {select(){return this},eq(){return this},order(){return Promise.resolve({data:[]})}}}}};
vm.createContext(sandbox);vm.runInContext(source,sandbox);const run=s=>vm.runInContext(s,sandbox),all=s=>content.querySelectorAll(s),find=s=>all('*').find(x=>x.textContent===s),tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
 assert(html.includes('src="./chapter-retake.js"'));assert.equal(run('retakeComplete({type:"matching",matching:{items:[{id:"1"}]}},{})'),false);
 user=null;await run('showChapterRetake("c1","Test chapter",()=>{})');assert(find('Sign in to retake a chapter.'));assert.equal(calls.length,0);
 user={id:'u'};await run('showChapterRetake("c1","Test chapter",()=>{})');assert(find('Start retake'));await find('Start retake').onclick();assert(find('Synthetic single'));
 const a=all('input')[0];a.checked=true;await a.onchange();await tick();assert.equal(answers.q1,'a');find('Next').onclick();assert(find('Synthetic multi'));const cs=all('input');cs[0].checked=true;cs[1].checked=true;await cs[1].onchange();await tick();assert.equal(answers.q2.join(','),'c,d');
 find('Next').onclick();const sel=all('select')[0];sel.value='o';await sel.onchange();await tick();assert.equal(answers.q3.i,'o');await find('Finish retake').onclick();assert(finished);assert(find('Retake Result'));assert(find('2 / 3 (67%)'));assert(find('Original study score: 1 / 3 (33%)'));assert(find('+34 percentage points compared with previous retake.'));
 fail=true;await run('showChapterRetake("c1","Test chapter",()=>{})');assert(find('network failure'));assert(find('Retry'));assert(calls.includes('finish'));assert(calls.every(x=>['list','start','get','answer','finish'].includes(x)));
 console.log('PASS retake: sign-in, independent single/multi/matching input, autosave, finish, prior result comparison, retry.');
})().catch(e=>{console.error(e);process.exitCode=1});
