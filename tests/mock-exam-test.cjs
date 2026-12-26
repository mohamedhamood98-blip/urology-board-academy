const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..'),html=fs.readFileSync(path.join(base,'index.html'),'utf8'),source=fs.readFileSync(path.join(base,'mock-exam.js'),'utf8'),sql=fs.readFileSync(path.join(base,'supabase/migrations/202612260003_uroexpert_mock_exams.sql'),'utf8'),sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
function make(tag='div',cls='',text=''){
 const n={tag,children:[],parent:null,attrs:{},dataset:{},style:{},className:cls,textContent:text,value:'',checked:false,hidden:false,disabled:false,
 classList:{contains(c){return n.className.split(/\s+/).includes(c)},add(...cs){n.className=[...new Set([...n.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},toggle(c,b){if(b===undefined)b=!this.contains(c);if(b)this.add(c);else n.className=n.className.split(/\s+/).filter(x=>x!==c).join(' ');return b}},
 append(...xs){for(const x of xs){x.parent=n;n.children.push(x);if(n.tag==='select'&&n.children.length===1)n.value=x.value}},prepend(...xs){for(const x of xs)x.parent=n;n.children.unshift(...xs)},replaceChildren(...xs){n.children.forEach(x=>x.parent=null);n.children=[];n.append(...xs)},remove(){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=null},
 setAttribute(k,v){n.attrs[k]=v},addEventListener(){},get isConnected(){return n.tag==='content'||!!n.parent?.isConnected},
 querySelectorAll(s){return this.children.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(x=>s==='*'||s.split(',').some(raw=>{const q=raw.trim();return q.startsWith('.')?x.classList.contains(q.slice(1)):x.tag===q}))}
 };return n;
}
const content=make('content'),calls=[],timers=new Map();let nextTimer=0,now=0,signedIn=true,fail=false,failFinish=false,active=null;
const questions=[{id:'q1',stem:'Question one',book:'Sample',chapter:'A',choices:[{id:'a',label:'A',text:'First'},{id:'b',label:'B',text:'Second'}],correct_choice_id:'a',explanation:'Explanation one'},{id:'q2',stem:'Question two',book:'Sample',chapter:'B',choices:[{id:'c',label:'A',text:'Third'},{id:'d',label:'B',text:'Fourth'}],correct_choice_id:'d',explanation:'Explanation two'}];
const strip=items=>items.map(({correct_choice_id,explanation,...rest})=>rest);
function payload(finished=false){return {id:'exam1',started_at:new Date(0).toISOString(),deadline:new Date(60000).toISOString(),finished_at:finished?new Date(60000).toISOString():null,remaining_seconds:finished?0:60,questions:finished?questions:strip(questions),answers:{...active.answers},flags:{...active.flags},correct:finished?questions.filter(q=>active.answers[q.id]===q.correct_choice_id).length:null}}
const db={from(){return {select(){return this},eq(){return this},order(){return Promise.resolve({data:[]})}}},rpc:async(name,params)=>{
 assert.equal(name,'uroexpert_mock_exam');calls.push(params);
 const action=params.p_action;if(action==='history')return{data:{history:active?[{id:'exam1',total:2,answered:Object.keys(active.answers).length,deadline:new Date(60000).toISOString(),finished_at:null}]:[]}};
 if(action==='start'){active={answers:{},flags:{}};return{data:payload()}}
 if(action==='get')return{data:payload(now>=60000)};
 if(action==='finish'){if(failFinish)return{error:{message:'Network lost'}};return{data:payload(true)}};
 if(fail)return{error:{message:'Network lost'}};
 if(action==='answer'){if(params.p_choice===null)delete active.answers[params.p_question];else active.answers[params.p_question]=params.p_choice}
 if(action==='flag'){if(params.p_flag)active.flags[params.p_question]=true;else delete active.flags[params.p_question]}
 return {data:{id:'exam1',remaining_seconds:60,finished_at:null,answers:{...active.answers},flags:{...active.flags}}}
}};
const sandbox={db,content,el:make,navigator:{onLine:true},performance:{now:()=>now},Date,console,window:{scrollTo(){}},setInterval(fn){timers.set(++nextTimer,fn);return nextTimer},clearInterval(id){timers.delete(id)},confirm:()=>true,setWelcomeVisible(){},leaveStudyArea(){},hideCurrentBookmark(){},showHomeDashboard(){},toggleTheme(){},showStudentLogin(){},getVerifiedStudent:async()=>signedIn?{id:'u1'}:null,readPublishedBooks:async()=>({data:[{id:'book1',title:'Book 1'},{id:'aua-2024',title:'AUA 2024'}]}),groupStudySources:books=>books,addViewBack(){},applyMcqFontSize(){},getMcqFontSize:()=>20,saveMcqFontSize(){},AUA_PDF_PAGE_BY_QUESTION:{}};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const run=s=>vm.runInContext(s,sandbox),find=(label,tag='button')=>content.querySelectorAll(tag).find(n=>n.textContent===label),all=tag=>content.querySelectorAll(tag),text=()=>all('*').map(n=>n.textContent).join(' ');
(async()=>{
 assert.equal(run('mockTime(3661)'),'01:01:01');assert.equal(run('mockTime(-1)'),'00:00');
 assert.equal(run('mockRemaining(mockClock(60,1000,500),11000,10500)'),50);
 assert.equal(run('mockRemaining(mockClock(60,1000,500),-9000,40500)'),20);
 signedIn=false;await run('showMockExam()');assert(find('Sign in'));assert.equal(calls.length,0);
 signedIn=true;await run('showMockExam()');assert(find('Start timed examination'));assert.equal(all('.mock-preset').length,4);
 all('.mock-preset')[0].onclick();assert.equal(all('input').find(n=>n.type==='number').value,'30');
 await find('Start timed examination').onclick();assert.equal(calls.at(-1).p_count,25);assert.equal(calls.at(-1).p_minutes,30);assert.equal(content.dataset.view,'mock-exam-session');assert(!text().includes('Explanation one'));
 let radios=all('input').filter(n=>n.type==='radio');await radios[0].onchange();assert.equal(active.answers.q1,'a');assert.equal(all('input').filter(n=>n.type==='radio')[0].checked,true);
 await find('⚐ Flag').onclick();assert.equal(active.flags.q1,true);assert(find('⚑ Flagged'));
 find('Next').onclick();assert(text().includes('Question two'));assert(find('Previous').disabled===false);
 fail=true;await all('input').filter(n=>n.type==='radio')[1].onchange();assert(!active.answers.q2);assert(text().includes('Not saved'));fail=false;
 await all('input').filter(n=>n.type==='radio')[1].onchange();assert.equal(active.answers.q2,'d');await find('Clear answer').onclick();assert(!active.answers.q2);
 await all('input').filter(n=>n.type==='radio')[0].onchange();assert.equal(active.answers.q2,'c');
 failFinish=true;await find('Finish exam').onclick();assert.equal(timers.size,1);assert(text().includes('Could not retrieve result'));failFinish=false;
 find('Save & exit').onclick();await new Promise(r=>setImmediate(r));assert(find('Resume examination'));assert.equal(timers.size,0);
 await find('Resume examination').onclick();assert(text().includes('1 flagged'));assert.equal(all('input').filter(n=>n.type==='radio')[0].checked,true);
 now=61000;for(const fn of [...timers.values()])fn();await new Promise(r=>setImmediate(r));assert.equal(content.dataset.view,'mock-exam-results');assert(text().includes('50%'));assert(text().includes('Explanation one'));assert.equal(timers.size,0);
 const filter=all('select')[0];filter.value='incorrect';filter.onchange();assert(text().includes('Question two'));assert(!text().includes('Question one'));
 assert(html.includes('src="./mock-exam.js"'));assert(html.includes('menuAction(showMockExam)'));assert(Number(sw.match(/"v(\d+)"/)[1])>=69);assert(sw.includes('"./mock-exam.js"'));assert(!sw.includes('cache.put("./index.html", "./mock-exam.js"'));
 assert(sql.includes('set search_path = \'\''));assert(sql.includes('s.user_id=v_uid'));assert(sql.includes('q-\'correct_choice_id\'-\'explanation\''));assert(sql.includes('finished_at=s.deadline'));assert(sql.includes('from public,anon'));assert(sql.includes('enable row level security'));assert(!/\b(insert into|update|delete from)\s+public\.daily_question_activity/i.test(sql));
 console.log('PASS: exam setup, source/preset controls, hidden keys, autosave, flag, navigation, network failure, clear answer, resume, server-relative timer, auto-submit, result filters, isolation and cache wiring (mock DOM/RPC).');
})().catch(e=>{console.error(e);process.exitCode=1});
