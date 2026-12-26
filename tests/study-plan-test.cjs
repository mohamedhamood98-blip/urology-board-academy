const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..'),source=fs.readFileSync(path.join(base,'study-plan.js'),'utf8'),html=fs.readFileSync(path.join(base,'index.html'),'utf8'),sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
function make(tag='div',cls='',text=''){
 const n={tag,children:[],parent:null,attrs:{},dataset:{},style:{},className:cls,textContent:text,value:'',checked:false,hidden:false,disabled:false,
 classList:{contains(c){return n.className.split(/\s+/).includes(c)},add(...cs){n.className=[...new Set([...n.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},toggle(c,b){if(b===undefined)b=!this.contains(c);if(b)this.add(c);else n.className=n.className.split(/\s+/).filter(x=>x!==c).join(' ');return b}},
 append(...xs){for(const x of xs){x.parent=n;n.children.push(x);if(n.tag==='select'&&n.children.length===1)n.value=x.value}},prepend(...xs){for(const x of xs)x.parent=n;n.children.unshift(...xs)},replaceChildren(...xs){n.children.forEach(x=>x.parent=null);n.children=[];n.append(...xs)},remove(){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=null},
 setAttribute(k,v){n.attrs[k]=v},addEventListener(){},get isConnected(){return n.tag==='content'||!!n.parent?.isConnected},
 querySelectorAll(s){return this.children.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(x=>s==='*'||s.split(',').some(raw=>{const q=raw.trim();return q.startsWith('.')?x.classList.contains(q.slice(1)):x.tag===q}))}
 };return n;
}


const content=make('content'),local=new Map(),calls=[];
let user={id:'user1'},fail=false,saving=true;
const sample={today:'2026-12-26',daily:[{day:'2026-12-25',attempts:40},{day:'2026-12-26',attempts:60}]};
local.set('user1board_plan_v1',{examDate:'2027-01-05',minutes:90,source:'Campbell'});
const sandbox={content,el:make,navigator:{onLine:true},setWelcomeVisible(){},leaveStudyArea(){},hideCurrentBookmark(){},showHomeDashboard(){},addViewBack(){},showStudentLogin(){},getVerifiedStudent:async()=>user,db:{rpc:async(name)=>{calls.push(name);return fail?{error:{message:'Test failure'}}:{data:sample}}},readStudyLocal:(u,k,f)=>local.get(u+k)||f,writeStudyLocal:(u,k,v)=>{if(!saving)return false;local.set(u+k,v);return true}};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const run=expr=>vm.runInContext(expr,sandbox),nodes=s=>content.querySelectorAll(s),find=s=>nodes('*').find(x=>x.textContent===s),input=id=>nodes('input').find(x=>x.id===id),submit=()=>nodes('form')[0].onsubmit({preventDefault(){}});
(async()=>{
 assert.equal(run('dailyGoalMetrics(90,60).remaining'),30);assert.equal(run('dailyGoalMetrics(90,90).achieved'),true);assert.equal(run('dailyGoalMetrics(90,105).percent'),100);assert.equal(run('dailyGoalMetrics(90,0).remaining'),90);assert.throws(()=>run('dailyGoalMetrics(0,8)'));
 user=null;await run('showStudyPlan()');assert(find('Sign in'));assert.equal(calls.length,0);
 user={id:'user1'};await run('showStudyPlan()');assert.equal(input('planTarget').value,'90');assert.equal(input('planExamDate').value,'2027-01-05');assert(find('60'));assert(find('30 MCQs remaining today.'));assert(!find('Start practice'));assert(!input('planMinutes'));assert(!input('planSource'));assert.equal(calls[0],'uroexpert_daily_goal');
 input('planTarget').value='90';await submit();assert(find('Daily goal saved.'));assert.equal(local.get('user1board_plan_v2').target,90);
 sample.daily.at(-1).attempts=90;await run('showStudyPlan()');assert(find('✓ Daily goal achieved!'));
 const card=make('section');content.replaceChildren(card);sandbox.card=card;await run('showDailyGoalCard(card)');assert(find('✓ Daily goal achieved!'));
 user={id:'user2'};await run('showStudyPlan()');assert.equal(input('planExamDate').value,'');input('planTarget').value='0';await submit();assert(find('Enter a daily goal between 1 and 1000 MCQs.'));
 fail=true;await run('showStudyPlan()');assert(find('Study plan unavailable: Test failure'));fail=false;await find('Retry').onclick();assert(input('planTarget'));
 assert(html.includes('showDailyGoalCard(daily)'));assert(sw.includes('"./study-plan.js"'));assert(!source.includes('Start practice'));assert(!source.includes('Study minutes per day'));
 console.log('PASS: 90 MCQ goal, migrated settings, all-source daily progress, target achieved/remaining, home card, account scoping, validation and retry.');
})().catch(e=>{console.error(e);process.exitCode=1});
