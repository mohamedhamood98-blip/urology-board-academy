const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=path.join(__dirname,'..'),html=fs.readFileSync(path.join(base,'index.html'),'utf8'),source=fs.readFileSync(path.join(base,'analytics.js'),'utf8'),sql=fs.readFileSync(path.join(base,'supabase/migrations/202612260004_uroexpert_analytics.sql'),'utf8'),sw=fs.readFileSync(path.join(base,'sw.js'),'utf8');
function make(tag='div',cls='',text=''){
 const n={tag,children:[],parent:null,attrs:{},dataset:{},style:{},className:cls,textContent:text,value:'',checked:false,hidden:false,disabled:false,
 classList:{contains(c){return n.className.split(/\s+/).includes(c)},add(...cs){n.className=[...new Set([...n.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},toggle(c,b){if(b===undefined)b=!this.contains(c);if(b)this.add(c);else n.className=n.className.split(/\s+/).filter(x=>x!==c).join(' ');return b}},
 append(...xs){for(const x of xs){x.parent=n;n.children.push(x);if(n.tag==='select'&&n.children.length===1)n.value=x.value}},prepend(...xs){for(const x of xs)x.parent=n;n.children.unshift(...xs)},replaceChildren(...xs){n.children.forEach(x=>x.parent=null);n.children=[];n.append(...xs)},remove(){if(n.parent)n.parent.children=n.parent.children.filter(x=>x!==n);n.parent=null},
 setAttribute(k,v){n.attrs[k]=v},addEventListener(){},get isConnected(){return n.tag==='content'||!!n.parent?.isConnected},
 querySelectorAll(s){return this.children.flatMap(x=>[x,...x.querySelectorAll('*')]).filter(x=>s==='*'||s.split(',').some(raw=>{const q=raw.trim();return q.startsWith('.')?x.classList.contains(q.slice(1)):x.tag===q}))}
 };return n;
}
const content=make('content'),calls=[],navigation=[];
let signedIn=true,fail=false,waiting=null;
const chapters=[
 {chapter_id:'c1',source:'Campbell',book_title:'Campbell',chapter_title:'Oncology',chapter_number:1,total:50,attempted:10,correct:3},
 {chapter_id:'c2',source:'Campbell',book_title:'Campbell',chapter_title:'Stones',chapter_number:2,total:50,attempted:20,correct:18},
 {chapter_id:'c3',source:'Campbell',book_title:'Campbell',chapter_title:'Trauma',chapter_number:3,total:50,attempted:2,correct:0},
 {chapter_id:'a1',source:'AUA MCQ Review',book_title:'AUA 2026',chapter_title:'Annual Review',chapter_number:1,total:150,attempted:0,correct:0}
];
const fixture={period_days:30,today:'2026-12-26',from:'2026-11-27',summary:{total:300,attempted:32,correct:21,attempts:48,active_days:5},sources:[{source:'Campbell',total:150,attempted:32,correct:21},{source:'AUA MCQ Review',total:150,attempted:0,correct:0}],chapters,daily:[{day:'2026-12-25',attempts:15,correct:10}],exams:[{id:'e1',finished_at:'2026-12-25T09:00:00Z',correct:40,total:50,answered:48},{id:'e2',finished_at:'2026-12-21T09:00:00Z',correct:50,total:100,answered:90}]};
const empty={...fixture,summary:{total:300,attempted:0,correct:0,attempts:0,active_days:0},chapters:chapters.map(c=>({...c,attempted:0,correct:0})),sources:fixture.sources.map(c=>({...c,attempted:0,correct:0})),daily:[],exams:[]};
const db={rpc:async(name,p)=>{assert.equal(name,'uroexpert_analytics');calls.push(p.p_days);if(fail)return {error:{message:'Network lost'}};if(p.p_days===7)return {data:{...empty,from:'2026-12-20'}};if(p.p_days===90&&waiting)return waiting;return {data:fixture}}};
const sandbox={db,content,el:make,navigator:{onLine:true},console,Intl,Date,setWelcomeVisible(){},leaveStudyArea(){},hideCurrentBookmark(){},showHomeDashboard(){},showStudentLogin(){},getVerifiedStudent:async()=>signedIn?{id:'u1'}:null,showQuestionBank(){},showSmartRevision(){navigation.push('revision')},showMockExam(){navigation.push('mock')},addViewBack(){},loadChapterQuestions(...args){navigation.push(args[0])}};
vm.createContext(sandbox);vm.runInContext(source,sandbox);sandbox.chapters=chapters;
const run=s=>vm.runInContext(s,sandbox),all=tag=>content.querySelectorAll(tag),find=(label,tag='button')=>all(tag).find(n=>n.textContent===label),text=()=>all('*').map(n=>n.textContent).join(' ');
(async()=>{
 assert.equal(run('analyticsPercent(0,0)'),null);assert.equal(run('analyticsPercent(21,32)'),66);assert.deepEqual(Array.from(run('analyticsWeakness(chapters)'),x=>x.chapter_id),['c1']);
 signedIn=false;await run('showAnalytics()');assert(find('Sign in'));assert.equal(calls.length,0);
 signedIn=true;await run('showAnalytics()');assert.equal(calls[0],30);assert(text().includes('66%'));assert(text().includes('11%'));assert(text().includes('65%'));assert(text().includes('80%'));assert(text().includes('Small sample'));assert.equal(all('.analytics-priority').length,1);
 all('.analytics-priority')[0].querySelectorAll('button')[0].onclick();assert.equal(navigation[0],'c1');find('Review wrong answers').onclick();assert.equal(navigation[1],'revision');
 const filter=all('select').find(n=>n.attrs['aria-label']==='Filter by performance');filter.value='unattempted';filter.onchange();assert.equal(all('.analytics-chapter').length,1);assert(all('.analytics-chapter')[0].querySelectorAll('strong')[0].textContent.includes('AUA 2026'));
 filter.value='all';filter.onchange();const search=all('input').find(n=>n.type==='search');search.value='stones';search.oninput();assert.equal(all('.analytics-chapter').length,1);assert(all('.analytics-chapter')[0].querySelectorAll('strong')[0].textContent.includes('Stones'));
 await find('7 days').onclick();assert(text().includes('No recorded answers yet'));assert(text().includes('No completed mock examinations'));assert.equal(all('.analytics-priority').length,0);
 let resolve;waiting=new Promise(r=>{resolve=r});const slow=find('90 days').onclick();await find('30 days').onclick();resolve({data:empty});await slow;assert(text().includes('66%'));
 fail=true;await find('All time').onclick();assert(text().includes('Network lost'));fail=false;await find('Retry').onclick();assert.equal(calls.at(-1),0);
 find('Open Mock Exams').onclick();assert.equal(navigation.at(-1),'mock');
 assert(html.includes('src="./analytics.js"'));assert(html.includes('menuAction(showAnalytics)'));assert(Number(sw.match(/CACHE_PREFIX \+ "v(\d+)"/)?.[1])>=70);assert(sw.includes('"./analytics.js"'));assert(sql.includes('stable security definer set search_path'));assert(sql.includes('a.user_id=v_uid'));assert(sql.includes('s.user_id=v_uid'));assert(sql.includes('from public,anon'));assert(!/\b(insert into|update|delete from)\s+(public|uroexpert_exam)\./i.test(sql));
 console.log('PASS: period filters, coverage/accuracy math, weak chapter minimum sample, practice links, mock scores, chapter search/filter, zero-data account, race handling, retry, read-only security and PWA wiring (mock DOM/RPC).');
})().catch(e=>{console.error(e);process.exitCode=1});
