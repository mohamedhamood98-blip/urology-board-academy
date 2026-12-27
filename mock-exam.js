/* UroExpert mock examinations — independent, server-timed practice. */
"use strict";
const MOCK_PRESETS = [[25,30,"Quick practice"],[50,60,"Standard practice"],[100,120,"Extended practice"],[150,180,"Full-length practice"]];
function mockTime(seconds){
 const n=Math.max(0,Math.ceil(Number(seconds)||0)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;
 return (h?String(h).padStart(2,"0")+":":"")+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");
}
function mockSummary(exam){
 const total=exam.questions.length,answered=Object.keys(exam.answers||{}).length,correct=Number(exam.correct)||0;
 return {total,answered,correct,incorrect:answered-correct,unanswered:total-answered,percent:Math.round(100*correct/Math.max(1,total))};
}
function mockClock(seconds,wall=Date.now(),mono=performance.now()){
 return {seconds:Math.max(0,Number(seconds)||0),wall,mono};
}
function mockRemaining(clock,wall=Date.now(),mono=performance.now()){
 return Math.max(0,Math.ceil(clock.seconds-Math.max(0,wall-clock.wall,mono-clock.mono)/1000));
}
async function mockRpc(action,params={}){
 if(!navigator.onLine)throw new Error("Internet connection required. Saved answers are safe; the examination clock continues.");
 const {data,error}=await db.rpc("uroexpert_mock_exam",{p_action:action,...params});
 if(error)throw new Error(error.message||"Examination request failed.");
 if(!data||typeof data!=="object")throw new Error("Unexpected examination response.");
 return data;
}
function mockButton(label,cls,action){
 const b=el("button",cls,label);b.type="button";b.onclick=action;return b;
}
function mockStats(items){
 const grid=el("div","mock-stats");
 for(const [label,value] of items){const stat=el("div","mock-stat");stat.append(el("strong","",String(value)),el("span","muted",label));grid.append(stat)}
 return grid;
}
let mockInterval=null;
function stopMockTimer(){if(mockInterval!==null){clearInterval(mockInterval);mockInterval=null}}
async function showMockExam(){
 stopMockTimer();setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();
 content.dataset.view="mock-exam";content.replaceChildren();
 const root=el("div","mock-page");content.append(root);addViewBack(root,showHomeDashboard,"Home");
 root.append(el("h2","mock-title","Mock Exams"),el("p","muted","Timed board-style practice. Answers and explanations are hidden until you finish. Practice results are separate from daily study."));
 const status=el("p","loading-placeholder","Loading your examinations…");status.setAttribute("role","status");root.append(status);
 try{
  const user=await getVerifiedStudent();if(!root.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to start or resume an examination.":"Connect to the internet to use Mock Exams.";if(navigator.onLine)root.append(mockButton("Sign in","",()=>showStudentLogin(showMockExam)));return}
  const [data,books]=await Promise.all([mockRpc("history"),readPublishedBooks()]);if(!root.isConnected)return;
  if(books.error)throw books.error;
  const history=data.history||[],active=history.find(x=>!x.finished_at);
  status.remove();
  async function openExam(id,button){
   button.disabled=true;try{const exam=await mockRpc("get",{p_session:id});if(root.isConnected)showMockSession(exam)}catch(e){if(root.isConnected){root.append(el("p","mock-error",e.message));button.disabled=false}}
  }
  if(active){
   const panel=el("section","mock-card mock-active");panel.append(el("h3","","Examination in progress"),el("p","muted",active.answered+" / "+active.total+" answered · Ends "+new Date(active.deadline).toLocaleString()));
   const resume=mockButton("Resume examination","",()=>openExam(active.id,resume));panel.append(resume);root.append(panel);
  }else{
   const setup=el("section","mock-card"),presetGrid=el("div","mock-presets");setup.append(el("h3","","Start a new examination"),el("p","muted","Choose a practice length. These presets are not an official board exam specification."));
   const durationLabel=el("label","","Time limit (minutes)"),duration=el("input");duration.type="number";duration.id="mockDuration";duration.min="10";duration.max="240";duration.step="1";duration.value="60";durationLabel.htmlFor=duration.id;
   let selectedCount=50;
   const presetButtons=[];
   for(const [count,minutes,name] of MOCK_PRESETS){
    const btn=mockButton("","mock-preset",()=>{selectedCount=count;duration.value=String(minutes);presetButtons.forEach(p=>p.setAttribute("aria-pressed",String(p===btn)))});
    btn.append(el("strong","",String(count)),el("span","",name),el("small","muted",minutes+" min"));btn.setAttribute("aria-pressed",String(count===selectedCount));presetButtons.push(btn);presetGrid.append(btn);
   }
   setup.append(presetGrid,durationLabel,duration);
   const sourceLabel=el("label","","Question source"),source=el("select");source.id="mockSource";sourceLabel.htmlFor=source.id;
   const all=el("option","","All published books");all.value="all";source.append(all);
   const sourceById=new Map();
   for(const book of groupStudySources(books.data||[])){
    const option=el("option","",book.title+(book.auaBooks?" (all years)":""));option.value=book.id;sourceById.set(book.id,book.auaBooks?book.auaBooks.map(x=>x.id):[book.id]);source.append(option);
    if(book.auaBooks)for(const annual of book.auaBooks){const o=el("option","","  "+annual.title);o.value=annual.id;sourceById.set(annual.id,[annual.id]);source.append(o)}
   }
   setup.append(sourceLabel,source,el("p","muted","Questions are randomly selected from published single-choice MCQs. Each correct answer is worth one point; wrong and unanswered questions score zero."));
   const error=el("p","mock-error","");error.setAttribute("role","status");
   const start=mockButton("Start timed examination","",async()=>{
    const minutes=Number(duration.value);if(!Number.isInteger(minutes)||minutes<10||minutes>240){error.textContent="Set a time limit between 10 and 240 minutes.";return}
    if(!confirm("Start "+selectedCount+" questions with a "+minutes+" minute time limit? The timer cannot be paused."))return;
    start.disabled=true;source.disabled=true;duration.disabled=true;presetButtons.forEach(b=>b.disabled=true);error.textContent="Preparing your examination…";
    try{const exam=await mockRpc("start",{p_count:selectedCount,p_minutes:minutes,p_book_ids:source.value==="all"?null:sourceById.get(source.value)});if(root.isConnected)showMockSession(exam)}
    catch(e){if(root.isConnected){error.textContent=e.message;start.disabled=false;source.disabled=false;duration.disabled=false;presetButtons.forEach(b=>b.disabled=false)}}
   });setup.append(start,error);root.append(setup);
  }
  const past=history.filter(x=>x.finished_at);
  const pastPanel=el("section","mock-card");pastPanel.append(el("h3","","Recent results"));
  if(!past.length)pastPanel.append(el("p","muted","Completed mock examinations will appear here."));
  for(const entry of past.slice(0,20)){
   const row=el("div","mock-history-row"),info=el("div");info.append(el("strong","",Math.round(100*entry.correct/entry.total)+"% · "+entry.correct+" / "+entry.total),el("p","muted",new Date(entry.started_at).toLocaleString()));
   const review=mockButton("View result","secondary",()=>openExam(entry.id,review));row.append(info,review);pastPanel.append(row);
  }
  root.append(pastPanel);
 }catch(e){if(root.isConnected){status.textContent=e.message||String(e);root.append(mockButton("Retry","secondary",showMockExam))}}
}
async function mockRenderFigures(container,q){
 try{
  if(typeof hasSaspFigure==="function"&&hasSaspFigure(q.id)){await renderSaspFigure(container,q.id);return}
  const {data,error}=await db.from("question_images").select("storage_bucket,storage_path,source_page,inline_image_data").eq("question_id",q.id).not("storage_path","like","rafique-explanation/%").order("sort_order");
  if(error)throw error;if(!container.isConnected)return;
  if(data?.length){
   const signed=await Promise.all(data.map(async row=>({row,result:await resolveQuestionFigure(row)})));
   if(!container.isConnected)return;
   for(const {row,result} of signed){
    if(!result.data?.signedUrl||result.error){container.append(el("p","muted","A question figure could not be loaded."));continue}
    const img=el("img","mcq-original-image");img.src=result.data.signedUrl;img.alt="Question figure"+(row.source_page?" (page "+row.source_page+")":"");img.loading="lazy";img.tabIndex=0;img.setAttribute("role","button");img.setAttribute("aria-label","Enlarge question figure");img.onclick=()=>openStudyImage(img);img.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openStudyImage(img)}};container.append(img);
   }
  }else if(/AUA\s*2026/i.test(q.book)&&AUA_PDF_PAGE_BY_QUESTION[String(q.source_question_number)]){
   // Original PDF fallback already used by the chapter study interface.
   await renderAuaOriginalPdfPage(container,q.source_question_number);
  }
 }catch(e){if(container.isConnected)container.append(el("p","muted","Question figures are unavailable. Check the connection."))}
}
function showMockSession(exam){
 stopMockTimer();if(exam.finished_at){showMockResults(exam);return}
 setWelcomeVisible(false);hideCurrentBookmark();leaveStudyArea();content.dataset.view="mock-exam-session";content.replaceChildren();
 const root=el("div","mock-page mock-session");content.append(root);applyMcqFontSize(root,getMcqFontSize());
 let index=0,busy=false,expired=false,clock=mockClock(exam.remaining_seconds);
 const questions=exam.questions;
 const top=el("div","mock-top"),topActions=el("div","mock-top-actions"),clockEl=el("strong","mock-timer",mockTime(exam.remaining_seconds));clockEl.setAttribute("role","timer");clockEl.setAttribute("aria-label","Time remaining");
 const exit=mockButton("Save & exit","secondary",()=>{if(!busy&&confirm("Exit to Mock Exams? Saved answers are retained and time continues."))showMockExam()});
 if(typeof registerAppBack==="function")registerAppBack(exit.onclick);
 const theme=mockButton("Theme","secondary",toggleTheme);
 const font=mockButton("Aa","secondary",()=>{fontPanel.hidden=!fontPanel.hidden;font.setAttribute("aria-expanded",String(!fontPanel.hidden))});font.setAttribute("aria-expanded","false");font.setAttribute("aria-label","Adjust question text size");
 const fontPanel=el("div","mock-font");fontPanel.hidden=true;const size=el("input");size.type="range";size.min="15";size.max="30";size.value=String(getMcqFontSize());size.setAttribute("aria-label","Question text size");size.oninput=()=>{applyMcqFontSize(root,Number(size.value));saveMcqFontSize(Number(size.value))};fontPanel.append(el("span","","Text size"),size);
 topActions.append(exit,font,theme,clockEl);const position=el("div","mock-position"),bar=el("div","mock-progress"),fill=el("span");bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Answered questions");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(questions.length));bar.append(fill);top.append(topActions,fontPanel,position,bar);root.append(top);
 const notice=el("p","mock-status","Answers are saved to your account. Time continues while away.");notice.setAttribute("role","status");root.append(notice);
 const body=el("section","mock-card mock-question-card");root.append(body);
 const indexPanel=el("details","mock-index"),summary=el("summary","","Question navigator"),grid=el("div","mock-grid");indexPanel.append(summary,el("p","muted","Teal: answered · Amber corner: flagged · Outline: current"),grid);root.append(indexPanel);
 const nav=el("div","mock-nav"),prev=mockButton("Previous","secondary",()=>go(index-1)),next=mockButton("Next","secondary",()=>go(index+1)),finish=mockButton("Finish exam","",()=>submit(false));nav.append(prev,next,finish);root.append(nav);
 function updateButtons(){
  prev.disabled=busy||expired||index===0;next.disabled=busy||expired||index===questions.length-1;finish.disabled=busy;exit.disabled=busy;
  for(const b of body.querySelectorAll("button, input"))b.disabled=busy||expired;
  for(const b of grid.querySelectorAll("button"))b.disabled=busy||expired;
 }
 function updateIndex(){
  const answered=Object.keys(exam.answers||{}).length,flagged=Object.keys(exam.flags||{}).length;
  position.textContent="Question "+(index+1)+" of "+questions.length+" · "+answered+" answered · "+flagged+" flagged";
  fill.style.width=(answered/questions.length*100)+"%";bar.setAttribute("aria-valuenow",String(answered));
  grid.replaceChildren();questions.forEach((q,i)=>{const b=mockButton(String(i+1),"mock-number"+(exam.answers[q.id]?" answered":"")+(exam.flags[q.id]?" flagged":"")+(i===index?" current":""),()=>go(i));b.setAttribute("aria-label","Question "+(i+1)+(exam.answers[q.id]?", answered":", unanswered")+(exam.flags[q.id]?", flagged":""));b.setAttribute("aria-current",i===index?"step":"false");grid.append(b)});
  updateButtons();
 }
 function paint(){
  const q=questions[index];body.replaceChildren();
  const meta=el("div","mock-question-meta"),flag=mockButton(exam.flags[q.id]?"⚑ Flagged":"⚐ Flag","secondary",()=>save("flag",{p_question:q.id,p_flag:!exam.flags[q.id]}));flag.className+=" mock-flag";flag.setAttribute("aria-pressed",String(!!exam.flags[q.id]));meta.append(el("span","muted","Question "+(index+1)),flag);body.append(meta,el("div","mcq-question",q.stem));
  const figure=el("figure","mock-figure");body.append(figure);mockRenderFigures(figure,q);
  const group=el("div","mcq-choice-group");group.setAttribute("role","radiogroup");group.setAttribute("aria-label","Answer choices");
  for(const c of q.choices){const label=el("label","mcq-option"),radio=el("input");radio.type="radio";radio.name="mockAnswer";radio.value=c.id;radio.checked=exam.answers[q.id]===c.id;radio.onchange=()=>save("answer",{p_question:q.id,p_choice:c.id});label.append(radio,el("span","mcq-choice-letter",c.label),el("span","mcq-choice-text",c.text));group.append(label)}
  body.append(group,mockButton("Clear answer","secondary",()=>save("answer",{p_question:q.id,p_choice:null})));updateIndex();
 }
 function syncQuestionControls(){
  const q=questions[index],flag=body.querySelectorAll(".mock-flag")[0];
  if(flag){flag.textContent=exam.flags[q.id]?"⚑ Flagged":"⚐ Flag";flag.setAttribute("aria-pressed",String(!!exam.flags[q.id]))}
  for(const radio of body.querySelectorAll("input"))radio.checked=exam.answers[q.id]===radio.value;
  updateIndex();
 }
 function go(i){if(busy||expired||i<0||i>=questions.length)return;index=i;paint();window.scrollTo({top:0,behavior:"smooth"})}
 async function save(action,params){
  if(busy||expired)return;busy=true;updateButtons();notice.textContent="Saving…";
  try{
   const result=await mockRpc(action,{p_session:exam.id,...params});if(!root.isConnected)return;
   if(result.finished_at){showMockResults(result);return}
   exam={...exam,...result};clock=mockClock(result.remaining_seconds);notice.textContent="Saved · The timer continues.";
  }catch(e){if(root.isConnected)notice.textContent="Not saved: "+e.message+" Re-select your answer to retry."}
  finally{busy=false;if(root.isConnected){syncQuestionControls();tick()}}
 }
 async function submit(automatic){
  if(busy)return;const unanswered=questions.length-Object.keys(exam.answers||{}).length;
  if(!automatic&&!expired&&!confirm("Finish examination? "+unanswered+" question(s) unanswered. You cannot change answers after submission."))return;
  busy=true;updateButtons();notice.textContent=automatic||expired?"Time expired. Retrieving your result…":"Submitting your examination…";
  try{
   // A local zero is only a request to check server time, never an early finish.
   const result=await mockRpc(automatic||expired?"get":"finish",{p_session:exam.id});
   if(!root.isConnected)return;
   if(result.finished_at){showMockResults(result);return}
   exam={...exam,...result};clock=mockClock(result.remaining_seconds);expired=false;
   notice.textContent="Time synchronized with the server.";syncQuestionControls();
   stopMockTimer();mockInterval=setInterval(tick,250);
  }
  catch(e){if(root.isConnected){notice.textContent="Could not retrieve result: "+e.message+" Use Finish exam to retry.";expired=expired||mockRemaining(clock)===0;if(expired)stopMockTimer()}}
  finally{busy=false;if(root.isConnected)updateButtons()}
 }
 function tick(){
  if(!root.isConnected){stopMockTimer();return}
  const left=mockRemaining(clock);clockEl.textContent=mockTime(left);clockEl.classList.toggle("urgent",left<=300);
  if(left===0){expired=true;updateButtons();if(!busy){stopMockTimer();submit(true)}}
 }
 paint();mockInterval=setInterval(tick,250);tick();
}
function showMockResults(exam){
 stopMockTimer();setWelcomeVisible(false);hideCurrentBookmark();leaveStudyArea();content.dataset.view="mock-exam-results";content.replaceChildren();
 const root=el("div","mock-page");content.append(root);addViewBack(root,showMockExam,"Mock Exams");
 const s=mockSummary(exam),elapsed=Math.max(0,Math.round((Date.parse(exam.finished_at)-Date.parse(exam.started_at))/1000));
 const hero=el("section","mock-card mock-result-hero");hero.append(el("h2","mock-title","Examination result"),el("strong","mock-score",s.percent+"%"),el("p","",""+s.correct+" of "+s.total+" correct · "+mockTime(elapsed)+" elapsed"),mockStats([["Correct",s.correct],["Incorrect",s.incorrect],["Unanswered",s.unanswered],["Total",s.total]]),el("p","muted","Practice score only — not an official board pass/fail assessment."));root.append(hero);
 const review=el("section","mock-card");review.append(el("h3","","Review your answers"));
 const filter=el("select");filter.setAttribute("aria-label","Filter examination results");
 for(const [value,label] of [["all","All questions"],["incorrect","Incorrect only"],["unanswered","Unanswered only"],["correct","Correct only"],["flagged","Flagged questions"]]){const o=el("option","",label);o.value=value;filter.append(o)}
 const results=el("div","mock-result-list");review.append(filter,results);root.append(review);
 function render(){
  results.replaceChildren();let count=0;
  exam.questions.forEach((q,i)=>{
   const selected=exam.answers[q.id],correct=selected===q.correct_choice_id,kind=!selected?"unanswered":correct?"correct":"incorrect";
   if(filter.value!=="all"&&filter.value!==kind&&!(filter.value==="flagged"&&exam.flags[q.id]))return;count++;
   const item=el("details","mock-result-item"),heading=el("summary","","Question "+(i+1)+(exam.flags[q.id]?" · Flagged":"")+" · "+kind);heading.classList.add(kind);const body=el("div","mock-result-body");body.append(el("p","muted",q.book+" · "+q.chapter),el("h4","",q.stem));
   const figure=el("figure","mock-figure");body.append(figure);let loaded=false;item.addEventListener("toggle",()=>{if(item.open&&!loaded){loaded=true;mockRenderFigures(figure,q)}});
   for(const choice of q.choices){const row=el("div","mock-result-choice"+(choice.id===q.correct_choice_id?" correct":choice.id===selected?" incorrect":""));row.append(el("strong","",choice.label+"."),el("span","",choice.text+(choice.id===q.correct_choice_id?" — Correct answer":choice.id===selected?" — Your answer":"")));body.append(row)}
   body.append(el("h4","","Explanation"),el("p","",q.explanation||"No explanation is available in the question bank."));const answerFigure=el("figure","mock-figure");answerFigure.hidden=true;body.append(answerFigure);let answerLoaded=false;item.addEventListener("toggle",()=>{if(item.open&&!answerLoaded){answerLoaded=true;renderAnswerFigures(answerFigure,q.id)}});item.append(heading,body);results.append(item);
  });if(!count)results.append(el("p","muted","No questions match this filter."));
 }
 filter.onchange=render;render();root.append(mockButton("Back to Mock Exams","secondary",showMockExam));
}
