/* Independent chapter retakes. All scoring and persistent history are server-owned. */
"use strict";
async function chapterRetakeRPC(action,chapter,session=null,question=null,response=null){
 if(!navigator.onLine)throw new Error("Connect to the internet to save this attempt.");
 const {data,error}=await db.rpc("uroexpert_chapter_retake",{p_action:action,p_chapter:chapter,p_session:session,p_question:question,p_response:response});
 if(error)throw error;if(!data||typeof data!=="object")throw new Error("Unexpected retake response.");return data;
}
function retakeButton(label,callback,cls="secondary"){const b=el("button",cls,label);b.type="button";b.onclick=callback;return b}
function retakeScore(s){return s?.total?Math.round(100*Number(s.correct)/Number(s.total)):null}
function retakeScoreLabel(s){const score=retakeScore(s);return score===null?"—":s.correct+" / "+s.total+" ("+score+"%)"}
function retakeDate(d){try{return new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Baghdad"}).format(new Date(d))}catch(_){return String(d||"")}}
function retakeHistory(root,items,open,currentId=null){
 const card=el("section","analytics-card");card.append(el("h3","","Previous attempts"));
 const prior=(items||[]).filter(x=>x.id!==currentId);
 if(!prior.length)card.append(el("p","muted","No previous completed retakes yet."));
 for(const entry of prior){const row=el("div","analytics-priority"),info=el("div");info.append(el("strong","",retakeScoreLabel(entry.result)),el("small","muted",retakeDate(entry.finished_at)));row.append(info,retakeButton("View",()=>open(entry.id)));card.append(row)}root.append(card);
}
async function showChapterRetake(chapterId,title,backToChapter){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="chapter-retake";content.replaceChildren();
 const root=el("div","chapter-review-page");content.append(root);addViewBack(root,backToChapter,"Back");
 root.append(el("h2","analytics-title","Retake Chapter"),el("h3","",title),el("p","muted","Answer the chapter again from scratch. Your study answers and previous scores are preserved. This separate retake has no timer."));
 const status=el("p","muted","Loading your attempts…");status.setAttribute("role","status");root.append(status);
 const reopen=()=>showChapterRetake(chapterId,title,backToChapter);
 async function open(id=null){
  start.disabled=true;status.textContent="Opening your attempt…";
  try{const data=await chapterRetakeRPC(id?"get":"start",chapterId,id);if(!root.isConnected)return;if(data.finished_at)showRetakeResult(chapterId,title,data,backToChapter);else showRetakeSession(chapterId,title,data,backToChapter)}catch(e){if(root.isConnected){status.textContent=e.message||String(e);start.disabled=false}}
 }
 let start;
 try{
  const user=await getVerifiedStudent();if(!root.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to retake a chapter.":"Connect to the internet to retake a chapter.";if(navigator.onLine)root.append(retakeButton("Sign in",()=>showStudentLogin(reopen),""));return}
  const data=await chapterRetakeRPC("list",chapterId);if(!root.isConnected)return;
  status.textContent=data.active_id?"An unfinished attempt is saved for this chapter.":"Ready for a new independent attempt.";
  start=retakeButton(data.active_id?"Resume retake":"Start retake",()=>open(),"chapter-finish-button");root.append(start);
  retakeHistory(root,data.history,open);
 }catch(e){if(root.isConnected){status.textContent=e.message||String(e);root.append(retakeButton("Retry",reopen))}}
}
function retakeComplete(question,response){
 if(response==null)return false;
 if(question.type==="matching")return typeof response==="object"&&!Array.isArray(response)&&(question.matching?.items||[]).length>0&&(question.matching.items||[]).every(i=>Object.hasOwn(response,i.id));
 if(question.type==="multiple_select")return Array.isArray(response)&&response.length>0;
 return typeof response==="string"&&response.length>0;
}
function showRetakeSession(chapterId,title,state,backToChapter){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="chapter-retake-session";content.replaceChildren();
 const root=el("div","chapter-review-page retake-session");content.append(root);
 const questions=state.questions||[];let answers={...(state.answers||{})},index=Math.max(0,questions.findIndex(q=>!retakeComplete(q,answers[q.id]))),busy=false,version=0;
 const reopen=()=>showChapterRetake(chapterId,title,backToChapter);
 function exit(){if(busy)return;return reopen()}
 addViewBack(root,exit,"Save & exit");
 root.append(el("h2","analytics-title","Chapter Retake"),el("h3","",title));
 if(state.excluded)root.append(el("p","plan-notice",state.excluded+" unsupported or invalid-key questions are excluded from this attempt."));
 const position=el("p","muted"),meter=el("div","retake-meter"),fill=el("span");meter.append(fill);root.append(position,meter);
 const panel=el("section","analytics-card retake-question"),status=el("p","muted","");status.setAttribute("role","status");root.append(panel,status);
 const nav=el("div","retake-nav"),prev=retakeButton("Previous",()=>{if(!busy&&index>0){index--;render()}}),clear=retakeButton("Clear",()=>save(null)),next=retakeButton("Next",()=>{if(!busy&&index<questions.length-1){index++;render()}}),finish=retakeButton("Finish retake",end,"chapter-finish-button");nav.append(prev,clear,next);root.append(nav,finish);
 function update(){
  const count=questions.reduce((n,q)=>n+(retakeComplete(q,answers[q.id])?1:0),0);
  position.textContent="Question "+(index+1)+" / "+questions.length+" · "+count+" answered";fill.style.width=(questions.length?100*count/questions.length:0)+"%";
  prev.disabled=busy||index===0;clear.disabled=busy||answers[questions[index]?.id]==null;next.disabled=busy||index===questions.length-1;finish.disabled=busy||!questions.length;
  panel.querySelectorAll("input,select,button").forEach(x=>x.disabled=busy);
 }
 async function save(value){
  if(busy||!questions[index])return;const q=questions[index];busy=true;update();status.textContent="Saving…";
  try{const response=await chapterRetakeRPC("answer",chapterId,state.id,q.id,value);if(!root.isConnected)return;answers={...response.answers};status.textContent="Saved";busy=false;if(value===null)render(false);else update()}
  catch(e){if(root.isConnected){busy=false;status.textContent="Not saved: "+(e.message||String(e));render(false)}}
 }
 async function end(){
  if(busy||!questions.length)return;
  const count=questions.filter(q=>retakeComplete(q,answers[q.id])).length;
  if(!confirm("Finish this retake? "+count+" of "+questions.length+" questions answered. Your result will be saved."))return;
  busy=true;update();status.textContent="Scoring your attempt…";
  try{const data=await chapterRetakeRPC("finish",chapterId,state.id);if(root.isConnected)showRetakeResult(chapterId,title,data,backToChapter)}
  catch(e){if(root.isConnected){busy=false;update();status.textContent=e.message||String(e)}}
 }
 async function showFigures(fig,q,token){
  try{
   if(typeof hasSaspFigure==="function"&&hasSaspFigure(q.id)){await renderSaspFigure(fig,q.id);return}
   const {data,error}=await db.from("question_images").select("storage_bucket,storage_path,source_page,inline_image_data").eq("question_id",q.id).not("storage_path","like","rafique-explanation/%").order("sort_order");if(error)throw error;
   if(token!==version||!fig.isConnected)return;
   if(data?.length){const signed=await Promise.all(data.map(async row=>({row,result:await resolveQuestionFigure(row)})));if(token!==version||!fig.isConnected)return;
    for(const {row,result} of signed){if(!result.data?.signedUrl)continue;const im=el("img","mcq-original-image");im.src=result.data.signedUrl;im.alt="Original question figure";im.loading="lazy";im.onclick=()=>openStudyImage(im);fig.append(im)}fig.hidden=!fig.childElementCount}
   else if(/AUA\s*2026/i.test(title)&&typeof AUA_PDF_PAGE_BY_QUESTION!=="undefined"&&AUA_PDF_PAGE_BY_QUESTION[String(q.source_question_number)]){fig.hidden=false;await renderAuaOriginalPdfPage(fig,q.source_question_number)}
  }catch(_){}
 }
 function render(scroll=true){
  version++;const token=version,q=questions[index];panel.replaceChildren();if(!q){panel.append(el("p","muted","No questions available."));update();return}
  panel.append(el("h3","",q.stem));const figure=el("figure","mcq-source-figure retake-figure");figure.hidden=true;panel.append(figure);showFigures(figure,q,token);
  const answer=answers[q.id];
  if(q.type==="matching"){
   panel.append(el("p","muted","Match each item to the best option."));
   const controls=[];
   for(const item of q.matching?.items||[]){const label=el("label","plan-field",item.text),sel=el("select");sel.setAttribute("aria-label",item.text);const unselected=el("option","","Choose an option");unselected.value="";sel.append(unselected);for(const o of q.matching?.options||[]){const opt=el("option","",o.text);opt.value=o.id;sel.append(opt)}sel.value=answer?.[item.id]??"";controls.push([item.id,sel]);label.append(sel);panel.append(label)}
   for(const [,sel] of controls)sel.onchange=()=>{const response={};for(const [key,input] of controls)if(input.value)response[key]=input.value;save(response)}
  }else{
   const multi=q.type==="multiple_select";if(multi)panel.append(el("p","muted","Select all correct choices."));
   const group=el("div","retake-choices"),checks=[];
   for(const c of q.choices||[]){const label=el("label","retake-choice"),input=el("input");input.type=multi?"checkbox":"radio";input.name="retake-choice";input.value=c.id;input.checked=multi?Array.isArray(answer)&&answer.includes(c.id):answer===c.id;label.append(input,el("span","",c.label+". "+c.text));checks.push(input);group.append(label)}
   for(const input of checks)input.onchange=()=>save(multi?checks.filter(c=>c.checked).map(c=>c.value):input.value);panel.append(group)
  }
  update();if(scroll)window.scrollTo({top:0,behavior:"smooth"});
 }
 render();
}
function showRetakeResult(chapterId,title,state,backToChapter){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="chapter-retake-result";content.replaceChildren();
 const root=el("div","chapter-review-page chapter-results-page");content.append(root);
 const reopen=()=>showChapterRetake(chapterId,title,backToChapter);addViewBack(root,reopen,"Retakes");
 root.append(el("h2","analytics-title","Retake Result"),el("h3","",title),el("p","muted","Independent recorded attempt. Your original chapter practice and mock exams are unchanged."));
 const r=state.result||{},stats=el("div","chapter-result-stats"),score=el("section","chapter-score-card");score.append(el("span","muted","Score"),el("strong","chapter-score-value",retakeScoreLabel(r)));root.append(score);
 for(const [text,value,cls] of [["Correct",r.correct,"correct"],["Incorrect",r.incorrect,"incorrect"],["Unanswered",r.unanswered,"unanswered"],["Total",r.total,"accuracy"]]){const row=el("div","chapter-result-stat "+cls);row.append(el("span","muted",text),el("strong","",String(value??0)));stats.append(row)}root.append(stats);
 const comparison=el("section","analytics-card");comparison.append(el("h3","","Compare results"));
 const previous=(state.history||[]).filter(x=>x.id!==state.id&&(!state.finished_at||x.finished_at<state.finished_at))[0];comparison.append(el("p","","Original study score: "+retakeScoreLabel(state.baseline)));
 if(previous){const a=retakeScore(r),b=retakeScore(previous.result);comparison.append(el("p","","Previous retake: "+retakeScoreLabel(previous.result)));if(a!==null&&b!==null)comparison.append(el("p","muted",(a-b>=0?"+":"")+(a-b)+" percentage points compared with previous retake."))}else comparison.append(el("p","muted","This is your first completed retake."));
 root.append(comparison,retakeButton("Retake Chapter again",reopen,"chapter-finish-button"),retakeButton("Back to chapter",backToChapter));
 retakeHistory(root,state.history,async id=>{try{const v=await chapterRetakeRPC("get",chapterId,id);if(root.isConnected)showRetakeResult(chapterId,title,v,backToChapter)}catch(e){if(root.isConnected)root.append(el("p","muted",e.message||String(e)))}},state.id);
}
