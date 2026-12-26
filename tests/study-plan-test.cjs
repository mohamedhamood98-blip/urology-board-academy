const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..'),source=fs.readFileSync(path.join(base,'study-plan.js'),'utf8'),html=fs.readFileSync(path.join(base,'index.html'),'utf8'),sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
const chapter=(id,total,attempted,correct,source='Campbell')=>({chapter_id:id,chapter_title:id,book_title:source,source,total,attempted,correct});
const data={today:'2026-12-26',chapters:[chapter('Stones',100,10,3),chapter('Trauma',50,2,2),chapter('Annual',150,0,0,'AUA MCQ Review')],daily:[{day:'2026-12-26',attempts:5}],exams:[{total:50,correct:25,finished_at:'2026-12-10T10:00:00Z'}]};
const config={examDate:'2027-01-05',minutes:60,source:'all',days:[0,1,2,3,4,5,6]};
const context=vm.createContext({data,config,Date,Math,Number,String,Array,Set});
vm.runInContext(source,context);
const run=expr=>vm.runInContext(expr,context),build=()=>run('buildStudyPlan(config,data)');
assert.equal(run('planDayNumber("2026-02-30")'),null);
assert.equal(run('planDate(planDayNumber("2028-02-29")+1)'),"2028-03-01");
const p=build();assert.equal(p.days,10);assert.equal(p.studyDays,10);assert.equal(p.capacity,20);assert.equal(p.unattempted,288);assert.equal(p.incorrect,7);assert.equal(p.weak[0].chapter_id,'Stones');assert.equal(p.tasks[0].chapter_id,'Stones');assert.equal(p.mockAccuracy,50);assert.equal(p.todayAttempts,5);assert.equal(p.mockDue,true);assert.equal(p.schedule.length,7);assert(p.remainingAfter>0);assert(p.first.newQuestions+p.first.reviewQuestions<=p.capacity);
config.source='AUA MCQ Review';const annual=build();assert.equal(annual.total,150);assert.equal(annual.first.reviewQuestions,0);assert.equal(annual.tasks[0].chapter_id,'Annual');assert.equal(annual.remainingAfter,0);
config.days=[1];const rest=build();assert.equal(rest.first.active,false);assert.equal(rest.first.newQuestions,0);assert.equal(rest.studyDays,2);assert.equal(rest.tasks.length,0);
config.examDate='2026-12-27';assert.match(build().error,/No selected study days/);
config.days=[6];assert.equal(build().schedule.length,1);config.examDate=data.today;assert.match(build().error,/after today/);
config.examDate='2027-01-05';config.minutes=0;assert.match(build().error,/15–360/);
config.minutes=60;config.days=[];assert.match(build().error,/at least one/);
config.days=[0,1,2,3,4,5,6];config.source='not-published';assert.match(build().error,/available study source/);
config.source='all';data.chapters=[];const empty=build();assert.equal(empty.total,0);assert.equal(empty.tasks.length,0);
data.chapters=[chapter('Complete',100,100,100)];const done=build();assert.equal(done.first.newQuestions,0);assert.equal(done.first.reviewQuestions,0);assert.equal(done.remainingAfter,0);
data.chapters=[chapter('Tiny sample',20,1,0),chapter('Weak',20,5,2)];assert.deepEqual(Array.from(build().weak,c=>c.chapter_id),['Weak']);
assert(html.includes('src="./study-plan.js"'));assert(html.includes('menuAction(showStudyPlan)'));assert(html.includes('studyOptions.startUnanswered'));assert(sw.includes('"./study-plan.js"'));assert(!source.includes('db.from('));assert(source.includes('db.rpc("uroexpert_analytics",{p_days:0})'));
console.log('PASS: exam dates, selected study days, realistic capacity, source scope, rest days, weak-chapter priority, mock context, completed/empty sources, and cache wiring.');

function make(tag='div',cls='',text=''){
 const n={tag,children:[],parent:null,attrs:{},dataset:{},style:{},className:cls,textContent:text,value:'',checked:false,hidden:false,disabled:false,
 classList:{contains(c){return n.className.split(/\s+/).includes(c)},add(...cs){n.className=[...new Set([...n.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},toggle(c,b){if(b===undefined)b=!this.contains(c);if(b)this.add(c);else n.className=n.className.split(/\s+/).filter(x=>x!==c).join(' ');return b}},
 append(...xs){for(const x of xs){x.parent=n;n.children.push(x);if(n.tag==='select'&&n.children.length===1)n.value=x.value}},prepend(...xs){for(const x of xs)x.parent=n;n.children.unshift(...xs)},replaceChildren(...xs){n.children.forEach(x=>x.parent=null);n.children=[];n.append(...xs)},remove(){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=null},
 setAttribute(k,v){n.attrs[k]=v},addEventListener(){},get isConnected(){return n.tag==='content'||!!n.parent?.isConnected},
 querySelectorAll(s){return this.children.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(x=>s==='*'||s.split(',').some(raw=>{const q=raw.trim();return q.startsWith('.')?x.classList.contains(q.slice(1)):x.tag===q}))}
 };return n;
}

const content=make('content'),nav=[],local=new Map(),calls=[];
let user={id:'user1'},fail=false,saving=true;
const sample={today:'2026-12-26',chapters:[chapter('Stones',100,10,3),chapter('Annual',150,0,0,'AUA MCQ Review')],daily:[{day:'2026-12-26',attempts:5}],exams:[]};
const sandbox={content,el:make,navigator:{onLine:true},setWelcomeVisible(){},leaveStudyArea(){},hideCurrentBookmark(){},showHomeDashboard(){},addViewBack(){},showStudentLogin(){nav.push('login')},showQuestionBank(){nav.push('bank')},showSmartRevision(){nav.push('review')},showMockExam(){nav.push('mock')},loadChapterQuestions(...args){nav.push(args)},getVerifiedStudent:async()=>user,db:{rpc:async(name,args)=>{calls.push([name,args.p_days]);return fail?{error:{message:'Test failure'}}:{data:sample}}},readStudyLocal:(u,k,f)=>local.get(u+k)||f,writeStudyLocal:(u,k,v)=>{if(!saving)return false;local.set(u+k,v);return true}};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const open=()=>vm.runInContext('showStudyPlan()',sandbox),nodes=(s)=>content.querySelectorAll(s),find=(s)=>nodes('*').find(x=>x.textContent===s),input=id=>nodes('input,select').find(x=>x.id===id),submit=()=>nodes('form')[0].onsubmit({preventDefault(){}});
(async()=>{
 user=null;await open();assert(find('Sign in'));assert.equal(calls.length,0);
 user={id:'user1'};await open();assert.equal(calls[0][0],'uroexpert_analytics');assert.equal(calls[0][1],0);
 input('planExamDate').value='2027-01-05';input('planMinutes').value='60';submit();assert(find('Plan saved on this device.'));assert(find("Today's plan · 2026-12-26"));assert(find('Priority topics'));
 const practice=find('Start practice');assert(practice);practice.onclick();assert.equal(nav.at(-1)[0],'Stones');assert.equal(nav.at(-1)[4].startUnanswered,true);
 find('Smart Revision').onclick();assert.equal(nav.at(-1),'review');find('Open Mock Exams').onclick();assert.equal(nav.at(-1),'mock');
 await open();assert.equal(input('planExamDate').value,'2027-01-05');assert(find("Today's plan · 2026-12-26"));
 input('planSource').value='AUA MCQ Review';submit();assert(!find('Smart Revision'));assert(find('Start practice'));
 user={id:'user2'};await open();assert.equal(input('planExamDate').value,'');assert(!find("Today's plan · 2026-12-26"));
 input('planExamDate').value='2027-01-05';saving=false;submit();assert(find('Plan displayed but could not be saved on this device.'));assert(find("Today's plan · 2026-12-26"));
 fail=true;await open();assert(find('Study plan unavailable: Test failure'));fail=false;await find('Retry').onclick();assert(input('planExamDate'));
 sandbox.navigator.onLine=false;user=null;await open();assert(find('Connect to the internet to build your plan from current progress.'));
 console.log('PASS: plan form, input validation, save/reload, account isolation, source filtering, study navigation, storage error, sign-in and retry states (mock DOM/RPC).');
})().catch(e=>{console.error(e);process.exitCode=1});
