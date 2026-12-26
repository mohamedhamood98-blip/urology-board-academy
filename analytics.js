/* UroExpert personal performance analytics. Read-only, account-scoped aggregates. */
"use strict";
const ANALYTICS_MIN_SAMPLE=5, ANALYTICS_TARGET=70;
function analyticsPercent(n,d){return Number(d)>0?Math.round(100*Number(n)/Number(d)):null}
function analyticsWeakness(chapters){return chapters.filter(c=>Number(c.attempted)>=ANALYTICS_MIN_SAMPLE&&100*Number(c.correct)/Number(c.attempted)<ANALYTICS_TARGET).sort((a,b)=>Number(a.correct)/Number(a.attempted)-Number(b.correct)/Number(b.attempted)||Number(b.attempted)-Number(a.attempted)||String(a.chapter_title).localeCompare(String(b.chapter_title)))}
function analyticsLabel(c){return c.source==="AUA MCQ Review"?c.book_title+" · "+c.chapter_title:(c.chapter_number!=null?"Chapter "+c.chapter_number+" · ":"")+c.chapter_title}
function analyticsButton(label,cls,action){const b=el("button",cls,label);b.type="button";b.onclick=action;return b}
function analyticsCard(title,description){const c=el("section","analytics-card");c.append(el("h3","",title));if(description)c.append(el("p","muted",description));return c}
function analyticsStat(label,value,sub){const c=el("div","analytics-stat");c.append(el("span","muted",label),el("strong","",String(value)));if(sub)c.append(el("small","muted",sub));return c}
function analyticsBar(n,d,label){const value=analyticsPercent(n,d),wrap=el("div","analytics-meter");wrap.setAttribute("role","progressbar");wrap.setAttribute("aria-label",label);wrap.setAttribute("aria-valuemin","0");wrap.setAttribute("aria-valuemax","100");if(value==null)wrap.setAttribute("aria-valuetext","No data");else wrap.setAttribute("aria-valuenow",String(value));const track=el("span","analytics-track"),fill=el("span","analytics-fill");fill.style.width=Math.min(100,Math.max(0,value??0))+"%";track.append(fill);wrap.append(track,el("strong","",value==null?"—":value+"%"));return wrap}
function analyticsDate(date){if(!date)return "—";return new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",year:"numeric",timeZone:"Asia/Baghdad"}).format(new Date(date.length===10?date+"T12:00:00Z":date))}
async function showAnalytics(){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="analytics";content.replaceChildren();
 const root=el("div","analytics-page");content.append(root);addViewBack(root,showHomeDashboard,"Home");
 root.append(el("h2","analytics-title","Performance Analytics"),el("p","muted","Your latest answers, learning coverage, areas to review and mock examination progress."));
 const period=el("div","analytics-period"),panel=el("div","analytics-results"),status=el("p","muted","Verifying your account…");status.setAttribute("role","status");root.append(period,status,panel);
 let user,version=0,days=30;
 try{user=await getVerifiedStudent()}catch(e){if(root.isConnected){status.textContent="Could not verify your account. Please retry.";root.append(analyticsButton("Retry","secondary",showAnalytics))}return}
 if(!root.isConnected)return;
 if(!user){status.textContent=navigator.onLine?"Sign in to see your personal performance.":"Connect to the internet to view your saved performance.";if(navigator.onLine)root.append(analyticsButton("Sign in","",()=>showStudentLogin(showAnalytics)));return}
 const buttons=[];
 for(const [n,label] of [[7,"7 days"],[30,"30 days"],[90,"90 days"],[0,"All time"]]){
  const b=analyticsButton(label,"secondary",()=>load(n));b.setAttribute("aria-pressed",String(n===days));buttons.push([n,b]);period.append(b);
 }
 async function load(n){
  days=n;const current=++version;buttons.forEach(([value,b])=>b.setAttribute("aria-pressed",String(value===n)));panel.replaceChildren();status.textContent="Loading your performance…";
  try{
   if(!navigator.onLine)throw new Error("Internet connection required.");
   const {data,error}=await db.rpc("uroexpert_analytics",{p_days:n});if(error)throw error;
   if(!root.isConnected||current!==version)return;if(!data||typeof data!=="object")throw new Error("Unexpected analytics response.");
   status.textContent=n?"Period: "+analyticsDate(data.from)+" – "+analyticsDate(data.today):"All recorded activity through "+analyticsDate(data.today);
   renderAnalytics(panel,data);
  }catch(e){if(root.isConnected&&current===version){status.textContent="Analytics unavailable: "+(e.message||String(e));panel.append(analyticsButton("Retry","secondary",()=>load(days)))}}
 }
 await load(days);
}
function renderAnalytics(root,data){
 const s=data.summary||{},chapters=data.chapters||[],sources=data.sources||[],exams=data.exams||[],daily=data.daily||[];
 const stats=el("div","analytics-stats");stats.append(
  analyticsStat("Coverage",Number(s.total)?analyticsPercent(s.attempted,s.total)+"%":"—",s.attempted+" of "+s.total+" published questions"),
  analyticsStat("Latest-answer accuracy",s.attempted?(analyticsPercent(s.correct,s.attempted)+"%"):"—",s.correct+" correct / "+s.attempted+" attempted"),
  analyticsStat("Recorded attempts",s.attempts??0,"Includes repeat attempts"),
  analyticsStat("Active days",s.active_days??0,"In selected period")
 );root.append(stats);
 if(!Number(s.attempted)){const empty=analyticsCard("No recorded answers yet","Start answering questions to build a personal performance profile.");empty.append(analyticsButton("Browse question bank","",showQuestionBank));root.append(empty)}
 const weak=analyticsCard("Priority review","Chapters with at least 5 attempted questions and accuracy below the study target of 70% (not a board pass mark).");
 const weakRows=analyticsWeakness(chapters);
 if(!weakRows.length)weak.append(el("p","muted","Not enough evidence for a priority review list in this period, or no chapters are below the target."));
 for(const c of weakRows.slice(0,5)){
  const row=el("div","analytics-priority"),info=el("div");info.append(el("strong","",analyticsLabel(c)),el("small","muted",c.source+" · "+c.correct+"/"+c.attempted+" correct"),analyticsBar(c.correct,c.attempted,"Latest-answer accuracy"));
  row.append(info,analyticsButton("Study","secondary",()=>loadChapterQuestions(c.chapter_id,c.chapter_title,null,showAnalytics)));weak.append(row);
 }
 if(weakRows.length)weak.append(analyticsButton("Review wrong answers","secondary",showSmartRevision));root.append(weak);
 const sourceCard=analyticsCard("Performance by source","Latest answer per published question in this period; coverage is against the current full source.");
 for(const c of sources){const row=el("div","analytics-source");row.append(el("strong","",c.source),el("small","muted",c.attempted+" / "+c.total+" attempted · "+c.correct+" correct"),el("span","analytics-label","Coverage"),analyticsBar(c.attempted,c.total,"Source coverage"),el("span","analytics-label","Accuracy"),analyticsBar(c.correct,c.attempted,"Source accuracy"));sourceCard.append(row)}
 if(!sources.length)sourceCard.append(el("p","muted","No published sources are available."));root.append(sourceCard);
 const activity=analyticsCard("Daily practice","Recorded attempts and correct attempts on active days, up to the most recent 30 days.");
 if(!daily.length)activity.append(el("p","muted","No activity in the displayed period."));
 else{
  const max=Math.max(1,...daily.map(d=>Number(d.attempts))),list=el("div","analytics-daily");
  for(const d of daily.slice(-30)){const row=el("div","analytics-day"),track=el("div","analytics-day-track"),bar=el("span","analytics-day-bar"),correct=el("span","analytics-day-correct");bar.style.width=(Number(d.attempts)/max*100)+"%";correct.style.width=(Number(d.correct)/Math.max(1,Number(d.attempts))*100)+"%";bar.append(correct);track.append(bar);row.append(el("span","",d.day.slice(5)),track,el("strong","",d.correct+"/"+d.attempts));row.setAttribute("aria-label",d.day+": "+d.correct+" correct of "+d.attempts+" attempts");list.append(row)}activity.append(list);
 }
 root.append(activity);
 const mock=analyticsCard("Mock exam progress","Latest 20 completed examinations in the selected period. Scores are practice results, not a predicted board outcome.");
 if(!exams.length)mock.append(el("p","muted","No completed mock examinations in this period."));
 else{
  const mean=Math.round(exams.reduce((sum,e)=>sum+100*Number(e.correct)/Math.max(1,Number(e.total)),0)/exams.length),best=Math.max(...exams.map(e=>analyticsPercent(e.correct,e.total)??0));
  const boxes=el("div","analytics-exam-stats");boxes.append(analyticsStat("Latest score",(analyticsPercent(exams[0].correct,exams[0].total)??0)+"%"),analyticsStat("Average score",mean+"%"),analyticsStat("Best score",best+"%"));mock.append(boxes);
  for(const e of exams){const row=el("div","analytics-exam-row"),info=el("div");info.append(el("strong","",analyticsDate(e.finished_at)),el("small","muted",e.correct+" / "+e.total+" correct · "+e.answered+" answered"),analyticsBar(e.correct,e.total,"Mock exam score"));row.append(info);mock.append(row)}
 }
 mock.append(analyticsButton("Open Mock Exams","secondary",()=>showMockExam()));root.append(mock);
 const detail=analyticsCard("Chapter breakdown","Search or filter chapters. Small samples are labeled; no accuracy is shown for unanswered chapters.");
 const search=el("input");search.type="search";search.placeholder="Search chapter or topic…";search.setAttribute("aria-label","Search chapters");
 const source=el("select");source.setAttribute("aria-label","Filter by source");const all=el("option","","All sources");all.value="all";source.append(all);for(const c of sources){const o=el("option","",c.source);o.value=c.source;source.append(o)}
 const filter=el("select");filter.setAttribute("aria-label","Filter by performance");for(const [value,label] of [["all","All chapters"],["weak","Priority review"],["attempted","Attempted"],["unattempted","Not attempted"]]){const o=el("option","",label);o.value=value;filter.append(o)}
 const controls=el("div","analytics-controls");controls.append(search,source,filter);const results=el("div","analytics-chapters"),count=el("p","muted","");count.setAttribute("aria-live","polite");detail.append(controls,count,results);root.append(detail);
 const weakIds=new Set(weakRows.map(c=>c.chapter_id));
 let limit=25;
 function render(){const term=search.value.trim().toLowerCase(),rows=chapters.filter(c=>(source.value==="all"||c.source===source.value)&&(!term||[analyticsLabel(c),c.source,c.book_title].join(" ").toLowerCase().includes(term))&&(filter.value==="all"||(filter.value==="weak"&&weakIds.has(c.chapter_id))||(filter.value==="attempted"&&Number(c.attempted)>0)||(filter.value==="unattempted"&&Number(c.attempted)===0)));
  results.replaceChildren();count.textContent=Math.min(limit,rows.length)+" of "+rows.length+" chapters";
  for(const c of rows.slice(0,limit)){const row=el("div","analytics-chapter"),text=el("div");text.append(el("strong","",analyticsLabel(c)),el("small","muted",c.source+" · "+c.attempted+"/"+c.total+" attempted"+(Number(c.attempted)>0&&Number(c.attempted)<ANALYTICS_MIN_SAMPLE?" · Small sample":"")),analyticsBar(c.correct,c.attempted,"Latest-answer accuracy"));row.append(text,analyticsButton("Study","secondary",()=>loadChapterQuestions(c.chapter_id,c.chapter_title,null,showAnalytics)));results.append(row)}
  if(!rows.length)results.append(el("p","muted","No chapters match this filter."));if(rows.length>limit)results.append(analyticsButton("Show more","secondary",()=>{limit+=25;render()}));
 }
 search.oninput=source.onchange=filter.onchange=()=>{limit=25;render()};render();
}
