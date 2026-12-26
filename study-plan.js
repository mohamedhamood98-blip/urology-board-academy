/* UroExpert Update 16: personalized, adaptive board preparation. No database writes. */
"use strict";
const PLAN_DAY=86400000,PLAN_MINUTES_PER_QUESTION=3,PLAN_MAX_DAYS=730;
function planDayNumber(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const ms=Date.parse(value+"T00:00:00Z");
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms/PLAN_DAY:null;
}
function planDate(day){return new Date(day*PLAN_DAY).toISOString().slice(0,10)}
function planInt(value){const n=Number(value);return Number.isFinite(n)?Math.max(0,Math.floor(n)):0}
function planValidate(config,today,sources){
 const start=planDayNumber(today),end=planDayNumber(config.examDate);
 if(start===null||end===null)return "Choose a valid examination date.";
 if(end<=start)return "Choose a date after today.";
 if(end-start>PLAN_MAX_DAYS)return "Choose an examination date within the next two years.";
 if(!Number.isInteger(config.minutes)||config.minutes<15||config.minutes>360)return "Enter 15–360 study minutes per day.";
 if(!Array.isArray(config.days)||!config.days.length||config.days.some(d=>!Number.isInteger(d)||d<0||d>6)||new Set(config.days).size!==config.days.length)return "Choose at least one study day.";
 if(config.source!=="all"&&!sources.includes(config.source))return "Select an available study source.";
 if(!Array.from({length:end-start},(_,i)=>start+i).some(d=>config.days.includes(new Date(d*PLAN_DAY).getUTCDay())))return "No selected study days remain before the examination.";
 return null;
}
function buildStudyPlan(config,data){
 const today=planDayNumber(data.today),exam=planDayNumber(config.examDate);
 const raw=Array.isArray(data.chapters)?data.chapters:[],sources=[...new Set(raw.map(c=>String(c.source)))];
 const error=planValidate(config,data.today,sources);if(error)return {error};
 const rows=raw.filter(c=>config.source==="all"||c.source===config.source).map(c=>{
  const total=planInt(c.total),attempted=Math.min(total,planInt(c.attempted)),correct=Math.min(attempted,planInt(c.correct));
  return {...c,total,attempted,correct,remaining:total-attempted,incorrect:attempted-correct};
 });
 const total=rows.reduce((n,c)=>n+c.total,0),attempted=rows.reduce((n,c)=>n+c.attempted,0),incorrect=rows.reduce((n,c)=>n+c.incorrect,0);
 const unattempted=total-attempted;
 const studyDays=Array.from({length:exam-today},(_,i)=>today+i).filter(d=>config.days.includes(new Date(d*PLAN_DAY).getUTCDay()));
 const capacity=Math.floor(config.minutes/PLAN_MINUTES_PER_QUESTION);
 const latestMock=Array.isArray(data.exams)?data.exams.find(c=>planInt(c.total)>0):null;
 const mockAccuracy=latestMock?Math.round(100*planInt(latestMock.correct)/planInt(latestMock.total)):null;
 const weak=rows.filter(c=>c.attempted>=5&&c.correct/c.attempted<.7).sort((a,b)=>a.correct/a.attempted-b.correct/b.attempted||b.incorrect-a.incorrect||String(a.chapter_title).localeCompare(String(b.chapter_title)));
 // Reserve more review time when recent mock performance or sufficiently sampled chapters indicate a weakness.
 const reviewFraction=incorrect?((mockAccuracy!==null&&mockAccuracy<70)||weak.length>0 ? 0.4 : 0.25):0;
 const baseReview=Math.min(incorrect,Math.ceil(capacity*reviewFraction));
 const newGoal=Math.min(unattempted,Math.max(0,capacity-baseReview),Math.ceil(unattempted/studyDays.length));
 const reviewGoal=Math.min(incorrect,Math.max(baseReview,Math.min(capacity-newGoal,Math.ceil(incorrect/studyDays.length))));
 const newPerDay=Math.min(unattempted, Math.max(newGoal, Math.min(capacity-reviewGoal,Math.ceil(unattempted/studyDays.length))));
 const remainingAfter=Math.max(0,unattempted-newPerDay*studyDays.length);
 const priorities=rows.filter(c=>c.remaining>0).sort((a,b)=>{
  const aw=weak.indexOf(a),bw=weak.indexOf(b);
  if((aw>=0)!==(bw>=0))return aw>=0?-1:1;
  if(aw>=0&&bw>=0)return aw-bw;
  return (b.remaining/b.total-a.remaining/a.total)||b.remaining-a.remaining||String(a.chapter_title).localeCompare(String(b.chapter_title));
 });
 const schedule=[];
 let pending=unattempted,reviewPending=incorrect;
 for(let i=0;i<Math.min(7,exam-today);i++){
  const d=today+i,active=studyDays.includes(d);
  const n=active?Math.min(pending,newPerDay):0,r=active?Math.min(reviewPending,reviewGoal):0;
  if(active){pending-=n;reviewPending-=r}
  schedule.push({date:planDate(d),active,newQuestions:n,reviewQuestions:r});
 }
 const first=schedule[0];
 const tasks=[];let needed=first.newQuestions;
 for(const row of priorities){if(!needed||tasks.length>=3)break;const count=Math.min(needed,row.remaining);tasks.push({...row,count});needed-=count;}
 const todayAttempts=planInt((data.daily||[]).find(d=>d.day===data.today)?.attempts);
 // Mock scores are all-source context rather than a prediction or source-specific measurement.
 const latestMockDay=latestMock?.finished_at?String(latestMock.finished_at).slice(0,10):null;
 const mockDue=studyDays.includes(today)&&(!latestMockDay||today-(planDayNumber(latestMockDay)??today)>=7);
 return {days:exam-today,studyDays:studyDays.length,capacity,total,attempted,incorrect,unattempted,remainingAfter,schedule,tasks,moreNew:needed,weak,first,mockAccuracy,mockDue,todayAttempts};
}
function planButton(label,cls,callback){const b=el("button",cls,label);b.type="button";b.onclick=callback;return b}
function planLabel(c){return c.source==="AUA MCQ Review"?c.book_title+" · "+c.chapter_title:c.book_title+" · "+c.chapter_title}
function planRender(root,config,data){
 root.replaceChildren();
 const p=buildStudyPlan(config,data);if(p.error){root.append(el("p","muted",p.error));return}
 const metrics=el("div","analytics-stats");
 for(const [label,value,sub] of [
  ["Days to exam",p.days,p.studyDays+" scheduled study days"],
  ["Coverage",p.total?Math.round(100*p.attempted/p.total)+"%":"—",p.attempted+" / "+p.total+" attempted"],
  ["Daily study time",config.minutes+" min","Planning estimate: 3 min per question"],
  ["Latest mock score",p.mockAccuracy===null?"—":p.mockAccuracy+"%","All-source practice score, not a pass prediction"]
 ]){const c=el("div","analytics-stat");c.append(el("span","muted",label),el("strong","",String(value)),el("small","muted",sub));metrics.append(c)}
 root.append(metrics);
 const today=el("section","analytics-card plan-today");today.append(el("h3","","Today's plan · "+data.today));
 if(!p.total){today.append(el("p","muted","No published questions are available in this source."));root.append(today);return}
 if(!p.first.active)today.append(el("p","muted","Rest day. Your schedule resumes on the next selected study day."));
 else{
  today.append(el("p","",p.first.newQuestions+" new questions · "+p.first.reviewQuestions+" previously missed questions"),el("p","muted",p.todayAttempts+" recorded study attempts today across all sources. Repeated attempts count; this is not the number of plan tasks completed."));
  for(const task of p.tasks){
   const row=el("div","analytics-priority"),detail=el("div");detail.append(el("strong","",planLabel(task)),el("small","muted","Target: "+task.count+" new · "+task.remaining+" unattempted"));
   row.append(detail,planButton("Start practice","secondary",()=>loadChapterQuestions(task.chapter_id,task.chapter_title,null,showStudyPlan,{startUnanswered:true})));today.append(row);
  }
  if(p.moreNew)today.append(el("p","muted","Continue "+p.moreNew+" additional new questions in the selected source."),planButton("Open question bank","secondary",showQuestionBank));
  if(p.first.reviewQuestions){today.append(el("p","muted","Review recently missed questions; the revision queue covers all sources."),planButton("Smart Revision","secondary",showSmartRevision))}
  if(!p.first.newQuestions&&!p.first.reviewQuestions)today.append(el("p","muted","All questions in the selected source have been attempted and their latest recorded answers are correct. Consolidate learning with review or a mock examination."));
 }
 root.append(today);
 if(p.remainingAfter)root.append(el("p","plan-notice","At the current estimated pace, about "+p.remainingAfter+" unattempted questions may remain at exam day. Consider more study time, more days, or a narrower source."));
 const week=el("section","analytics-card");week.append(el("h3","","Next 7 days"),el("p","muted","This is a rolling estimate. It recalculates when you return after studying; dates stop before the exam."));
 for(const day of p.schedule){const row=el("div","plan-day");row.append(el("strong","",day.date),el("span","",day.active?day.newQuestions+" new + "+day.reviewQuestions+" review":"Rest"));week.append(row)}
 root.append(week);
 const weak=el("section","analytics-card");weak.append(el("h3","","Priority topics"),el("p","muted","At least 5 recorded answers and under 70% latest-answer accuracy. This is a study target, not a board standard."));
 for(const c of p.weak.slice(0,5)){const row=el("div","analytics-priority"),detail=el("div");detail.append(el("strong","",planLabel(c)),el("small","muted",c.correct+" / "+c.attempted+" correct"));row.append(detail,planButton("Open chapter","secondary",()=>loadChapterQuestions(c.chapter_id,c.chapter_title,null,showStudyPlan)));weak.append(row)}
 if(!p.weak.length)weak.append(el("p","muted","No sufficiently sampled weak chapters yet. Continue practicing to personalize this list."));root.append(weak);
 const mock=el("section","analytics-card");mock.append(el("h3","","Mock exam & review"),el("p","muted",p.mockDue?"A timed mock is recommended this week. Reserve separate time and review the result; the daily plan above covers question practice only.":"Keep a weekly timed practice session and review mistakes. Mock scores help adjust your practice priorities."),planButton("Open Mock Exams","secondary",showMockExam));root.append(mock);
}
async function showStudyPlan(){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="study-plan";content.replaceChildren();
 const view=el("div","study-plan-page");content.append(view);addViewBack(view,showHomeDashboard,"Home");
 view.append(el("h2","analytics-title","My Board Study Plan"),el("p","muted","Build a personal study schedule from your exam date, available time and recorded performance."));
 const status=el("p","muted","Loading your study activity…");status.setAttribute("role","status");view.append(status);
 let user,data;
 try{
  user=await getVerifiedStudent();if(!view.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to create your personal plan.":"Connect to the internet to build your plan from current progress.";if(navigator.onLine)view.append(planButton("Sign in","",()=>showStudentLogin(showStudyPlan)));return}
  const r=await db.rpc("uroexpert_analytics",{p_days:0});if(r.error)throw r.error;data=r.data;
  if(!view.isConnected)return;
  if(!data||planDayNumber(data.today)===null||!Array.isArray(data.chapters))throw new Error("Unexpected analytics response.");
 }catch(e){if(view.isConnected){status.textContent="Study plan unavailable: "+(e.message||String(e));view.append(planButton("Retry","secondary",showStudyPlan))}return}
 status.textContent="Progress updated through "+data.today+" (Baghdad time). Plan settings are saved on this device.";
 const saved=readStudyLocal(user.id,"board_plan_v1",null),sources=[...new Set(data.chapters.map(c=>String(c.source)))].sort();
 const form=el("form","analytics-card plan-form");form.append(el("h3","","Your examination & study time"));
 const date=el("input");date.id="planExamDate";date.type="date";date.required=true;date.min=planDate(planDayNumber(data.today)+1);date.max=planDate(planDayNumber(data.today)+PLAN_MAX_DAYS);date.value=typeof saved?.examDate==="string"?saved.examDate:"";
 const minutes=el("input");minutes.id="planMinutes";minutes.type="number";minutes.min="15";minutes.max="360";minutes.step="1";minutes.required=true;minutes.value=String(saved?.minutes??60);
 const source=el("select");source.id="planSource";const all=el("option","","All published sources");all.value="all";source.append(all);for(const s of sources){const option=el("option","",s);option.value=s;source.append(option)}source.value=saved&&sources.includes(saved.source)?saved.source:"all";
 for(const [label,input] of [["Exam date",date],["Study minutes per day",minutes],["Question source",source]]){const field=el("label","plan-field",label);field.htmlFor=input.id;field.append(input);form.append(field)}
 const days=el("fieldset","plan-weekdays");days.append(el("legend","","Study days"));
 const checks=[];for(const [i,name] of [[6,"Sat"],[0,"Sun"],[1,"Mon"],[2,"Tue"],[3,"Wed"],[4,"Thu"],[5,"Fri"]]){const label=el("label","plan-day-check"),check=el("input");check.type="checkbox";check.checked=Array.isArray(saved?.days)?saved.days.includes(i):i!==5;label.append(check,el("span","",name));checks.push([i,check]);days.append(label)}form.append(days);
 const submit=el("button","","Save & build my plan");submit.type="submit";form.append(submit);
 const feedback=el("p","muted","");feedback.setAttribute("role","status");form.append(feedback);view.append(form);
 const output=el("div","study-plan-results");view.append(output);
 function config(){return {examDate:date.value,minutes:Number(minutes.value),source:source.value,days:checks.filter(([,check])=>check.checked).map(([n])=>n)}}
 form.onsubmit=e=>{e.preventDefault();const c=config(),error=planValidate(c,data.today,sources);if(error){feedback.textContent=error;return}feedback.textContent=writeStudyLocal(user.id,"board_plan_v1",c)?"Plan saved on this device.":"Plan displayed but could not be saved on this device.";planRender(output,c,data)};
 if(saved?.examDate){const c=config(),error=planValidate(c,data.today,sources);if(error)feedback.textContent="Update your settings: "+error;else planRender(output,c,data)}
}
