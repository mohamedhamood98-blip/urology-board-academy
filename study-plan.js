/* Daily question target across every source; no minutes or assigned chapters. */
"use strict";
const PLAN_DAY=86400000,PLAN_DEFAULT_TARGET=90,PLAN_MAX_TARGET=1000;
function planDayNumber(value){if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const ms=Date.parse(value+"T00:00:00Z");return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms/PLAN_DAY:null}
function planDate(day){return new Date(day*PLAN_DAY).toISOString().slice(0,10)}
function validTarget(n){return Number.isInteger(n)&&n>=1&&n<=PLAN_MAX_TARGET}
function planConfiguration(userId){
 const saved=readStudyLocal(userId,"board_plan_v2",null),legacy=readStudyLocal(userId,"board_plan_v1",null);
 // Preserve the numeric goal from the old setup when switching to the requested MCQ-based goal.
 const target=validTarget(saved?.target)?saved.target:validTarget(legacy?.minutes)?legacy.minutes:PLAN_DEFAULT_TARGET;
 const examDate=planDayNumber(saved?.examDate)!==null?saved.examDate:planDayNumber(legacy?.examDate)!==null?legacy.examDate:"";
 return {target,examDate};
}
function dailyGoalMetrics(target,attempts){
 const n=Number(attempts);if(!validTarget(target)||!Number.isInteger(n)||n<0)throw new Error("Invalid daily goal statistics.");
 return {target,done:n,remaining:Math.max(0,target-n),percent:Math.min(100,Math.floor(100*n/target)),achieved:n>=target};
}
async function readDailyGoal(){
 const owner=offlineLocalUser()?.id;
 if(isOnline()){
  try{if(owner)await syncOfflineAnswers();const {data,error}=await db.rpc("uroexpert_daily_goal");if(error)throw error;
   if(!data||planDayNumber(data.today)===null||!Array.isArray(data.daily))throw new Error("Unexpected daily progress response.");
   return data;
  }catch(e){if(!owner)throw e}
 }
 if(!owner)throw Error("Sign in first.");
 const baghdadDay=at=>{const parts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Baghdad",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(at).map(p=>[p.type,p.value]));return parts.year+"-"+parts.month+"-"+parts.day};
 const today=baghdadDay(new Date()),byDay=new Map();
 const cached=await offlineStageGet("study-daily-history-v1:"+owner).catch(()=>[])||[];for(const row of cached)if(typeof row.day==="string"&&Array.isArray(row.ids))byDay.set(row.day,new Set(row.ids));
 for(const row of await getLocalAnswerRecords(owner)){if(!row.answered_at||row.sync_status==="rejected")continue;const day=baghdadDay(new Date(row.answered_at));if(!byDay.has(day))byDay.set(day,new Set());byDay.get(day).add(row.question_id)}
 if(offlineLocalUser()?.id!==owner)throw Error("Account changed.");
 return {today,daily:Array.from(byDay,([day,ids])=>({day,attempts:ids.size})).sort((a,b)=>a.day.localeCompare(b.day)),local:true};
}
function planButton(label,cls,callback){const b=el("button",cls,label);b.type="button";b.onclick=callback;return b}
function renderDailyProgress(card,config,data,showDetails=true){
 card.replaceChildren();const m=dailyGoalMetrics(config.target,Number(data.daily.find(d=>d.day===data.today)?.attempts??0));
 const header=el("div","daily-goal-heading");header.append(el("h3","","Today's Progress"),el("span","muted",data.today));card.append(header);
 const count=el("div","daily-goal-count");count.append(el("strong","",String(m.done)),el("span","muted"," / "+m.target+" MCQs"));card.append(count);
 const track=el("div","daily-goal-track"),fill=el("span");track.setAttribute("role","progressbar");track.setAttribute("aria-label","Daily MCQ target");track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax",String(m.target));track.setAttribute("aria-valuenow",String(Math.min(m.done,m.target)));track.setAttribute("aria-valuetext",m.done+" of "+m.target+" questions answered");fill.style.width=m.percent+"%";track.append(fill);card.append(track);
 card.append(el("p",m.achieved?"daily-goal-achieved":"muted",m.achieved?"✓ Daily goal achieved!":m.remaining+" MCQs remaining today."));
 if(data.local)card.append(el("p","muted","Saved progress on this device; account-wide count updates when connected."));
 if(showDetails)card.append(el("p","muted","Study freely from any book or chapter. Counts recorded study questions across all sources, once per question per day."),planButton("Edit daily goal","secondary",showStudyPlan));
}
async function showDailyGoalCard(card){
 card.append(el("h3","","Today's Progress"),el("p","muted","Loading daily progress…"));
 try{
  const user=await getResumeUser();if(!card.isConnected)return;
  if(!user){card.replaceChildren(el("h3","","Today's Progress"),el("p","muted",navigator.onLine?"Sign in to see your daily MCQ goal.":"Connect to the internet to see your recorded goal."));if(navigator.onLine)card.append(planButton("Sign in","secondary",()=>showStudentLogin(showHomeDashboard)));return}
  const data=await readDailyGoal();if(!card.isConnected)return;
  renderDailyProgress(card,planConfiguration(user.id),data);
 }catch(e){if(card.isConnected){card.replaceChildren(el("h3","","Today's Progress"),el("p","muted","Daily progress unavailable: "+(e.message||String(e))),planButton("Retry","secondary",()=>{card.replaceChildren();showDailyGoalCard(card)}))}}
}
function renderPlanProgress(output,config,data){
 output.replaceChildren();const card=el("section","analytics-card daily-goal-card");output.append(card);renderDailyProgress(card,config,data,false);
 if(config.examDate){const days=planDayNumber(config.examDate)-planDayNumber(data.today);const exam=el("section","analytics-card");exam.append(el("h3","","Board examination"),el("strong","",days>0?days+" days remaining":days===0?"Exam day":"Your selected exam date has passed"));if(days>0)exam.append(el("p","muted","At "+config.target+" questions per day, your planned practice volume before the exam is "+(days*config.target).toLocaleString()+" MCQs."));output.append(exam)}
 const week=el("section","analytics-card");week.append(el("h3","","Last 7 days"),el("p","muted","All study sources. Previous days are compared against your current daily goal."));
 for(const d of data.daily.slice(-7)){const m=dailyGoalMetrics(config.target,Number(d.attempts));const row=el("div","plan-day");row.append(el("strong","",d.day),el("span",m.achieved?"daily-goal-achieved":"muted",m.done+" / "+m.target+(m.achieved?" ✓":" · "+m.remaining+" remaining")));week.append(row)}output.append(week);
}
async function showStudyPlan(){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="study-plan";content.replaceChildren();
 const view=el("div","study-plan-page");content.append(view);addViewBack(view,showHomeDashboard,"Home");
 view.append(el("h2","analytics-title","My Board Study Plan"),el("p","muted","Set your daily MCQ target. Choose any source without a fixed chapter or time limit."));
 const status=el("p","muted","Loading your daily progress…");status.setAttribute("role","status");view.append(status);
 try{
  const user=await getResumeUser();if(!view.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to set your personal MCQ goal.":"Connect to the internet to view your plan.";if(navigator.onLine)view.append(planButton("Sign in","",()=>showStudentLogin(showStudyPlan)));return}
  const data=await readDailyGoal();if(!view.isConnected)return;
  status.textContent="Daily progress uses Baghdad time. Your goal is saved on this device.";
  const config=planConfiguration(user.id);
  const form=el("form","analytics-card plan-form");form.append(el("h3","","Daily MCQ goal"));
  const target=el("input");target.type="number";target.id="planTarget";target.required=true;target.min="1";target.max=String(PLAN_MAX_TARGET);target.step="1";target.value=String(config.target);
  const targetLabel=el("label","plan-field","MCQs per day");targetLabel.htmlFor=target.id;targetLabel.append(target);form.append(targetLabel);
  const date=el("input");date.type="date";date.id="planExamDate";date.value=config.examDate;const dateLabel=el("label","plan-field","Exam date (optional)");dateLabel.htmlFor=date.id;dateLabel.append(date);form.append(dateLabel);
  const submit=el("button","","Save goal");submit.type="submit";const feedback=el("p","muted","");feedback.setAttribute("role","status");form.append(submit,feedback);view.append(form);
  const output=el("div","study-plan-results");view.append(output);renderPlanProgress(output,config,data);
  form.onsubmit=async e=>{e.preventDefault();const n=Number(target.value),examDate=date.value;if(!validTarget(n)){feedback.textContent="Enter a daily goal between 1 and "+PLAN_MAX_TARGET+" MCQs.";return}if(examDate&&planDayNumber(examDate)===null){feedback.textContent="Choose a valid examination date.";return}const next={target:n,examDate};const saved=writeStudyLocal(user.id,"board_plan_v2",next);feedback.textContent=saved?"Daily goal saved.":"Goal displayed, but could not be saved on this device.";renderPlanProgress(output,next,data);try{const fresh=await readDailyGoal();if(view.isConnected&&Number(target.value)===n&&date.value===examDate)renderPlanProgress(output,next,fresh)}catch(_){}};
 }catch(e){if(view.isConnected){status.textContent="Study plan unavailable: "+(e.message||String(e));view.append(planButton("Retry","secondary",showStudyPlan))}}
}
