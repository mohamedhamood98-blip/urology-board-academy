/* Chapter Review — source-attributed, account-authenticated, read-only. */
"use strict";
async function readChapterReviewPoints(chapterId){
 const pkg=await savedCatalog(),owner=offlineLocalUser()?.id;
 if(pkg?.chapters.some(c=>c.id===chapterId)&&owner===pkg.ownerId){
  const rows=await offlineStageGet(savedReviewKey(owner,chapterId)).catch(()=>null);
  if(!isOnline()&&Array.isArray(rows)&&offlineLocalUser()?.id===owner)return rows.sort((a,b)=>a.point_number-b.point_number);
  if(!isOnline())throw Error("Chapter Review is not cached yet. The MCQ result is still available.");
 }
 const {data,error}=await db.from("chapter_review_points").select("id,chapter_id,point_number,review_text,source_reference").eq("chapter_id",chapterId).eq("is_published",true).order("point_number");
 if(error)throw error;
 const points=Array.isArray(data)?data.filter(p=>p.chapter_id===chapterId&&typeof p.review_text==="string"&&p.review_text.trim()).sort((a,b)=>a.point_number-b.point_number):[];
 if(pkg?.chapters.some(c=>c.id===chapterId)&&owner===pkg.ownerId&&offlineLocalUser()?.id===owner)await offlineStageWrite([[savedReviewKey(owner,chapterId),points]]).catch(console.warn);
 return points;
}
function openChapterMistakeReview(chapterId,title,back){
 return loadChapterQuestions(chapterId,title,null,back,{incorrectOnly:true});
}
function chapterReviewButton(label,action,style="secondary"){
 const b=el("button",style,label);b.type="button";b.onclick=action;return b;
}
/* The supplied Chapter 125 source has a single numbered list. These are
   explicitly editorial study headings, not additional source statements. */
const CHAPTER_125_REVIEW_ID="850dbfde-200c-58a2-8921-fea9f8745588";
function chapterReviewStudyGroups(chapterId,points){
 if(chapterId!==CHAPTER_125_REVIEW_ID||points.length!==31||!points.every((p,i)=>p.chapter_id===chapterId&&p.point_number===i+1))return null;
 return [
  ["Genital trauma — repair and reconstruction",1,6],
  ["Penile and scrotal trauma",7,11],
  ["Bladder trauma — symptoms and findings",12,17],
  ["Bladder trauma — injury types and associated circumstances",18,25],
  ["Bladder trauma — association and treatment",26,27],
  ["Urethral trauma",28,31]
 ].map(([title,first,last])=>({title,points:points.slice(first-1,last)}));
}
function isHighYieldReviewPoint(point){return typeof point.source_reference==="string"&&point.source_reference.startsWith("High-Yield Review (editorial) | ");}
function splitChapterReviewPoints(points){return {original:points.filter(p=>!isHighYieldReviewPoint(p)),highYield:points.filter(isHighYieldReviewPoint)};}
function renderChapterReviewList(points,showSources=true){
 const list=el("ol","chapter-review-list");
 for(const point of points){
  const li=el("li","chapter-review-point"),num=el("span","chapter-review-number",String(point.point_number));
  li.setAttribute("value",String(point.point_number));li.append(num,el("div","chapter-review-text",point.review_text));
  if(showSources&&point.source_reference)li.append(el("small","muted chapter-review-source",point.source_reference));
  list.append(li);
 }
 return list;
}
function renderOrganizedChapterReview(view,points,groups){
 view.append(el("p","muted chapter-review-editorial","Study headings added for organization; all original points and numbering are preserved."));
 for(const group of groups){
  const section=el("section","chapter-review-group");section.append(el("h3","chapter-review-group-title",group.title),renderChapterReviewList(group.points,false));view.append(section);
 }
 // Consolidate identical page references while retaining every point's provenance.
 const references=new Map();
 for(const point of points)if(point.source_reference){
  if(!references.has(point.source_reference))references.set(point.source_reference,[]);
  references.get(point.source_reference).push(point.point_number);
 }
 const sources=el("details","chapter-review-references");sources.append(el("summary","","Original source and page references"));
 for(const [reference,numbers] of references){
  const consecutive=numbers.every((number,i)=>i===0||number===numbers[i-1]+1);
  const label=numbers.length===1?String(numbers[0]):consecutive?numbers[0]+"–"+numbers[numbers.length-1]:numbers.join(", ");
  sources.append(el("p","muted","Points "+label+": "+reference));
 }
 if(references.size)view.append(sources);
}
async function showChapterReview(chapterId,title,backToQuestions,backToChapters,loadedPoints=null){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="chapter-review";content.replaceChildren();
 const view=el("div","chapter-review-page");content.append(view);
 addViewBack(view,backToQuestions||backToChapters,backToQuestions?"Back to MCQs":"Back");
 view.append(el("h2","analytics-title","Chapter Review"),el("h3","",title),el("p","muted","Study the source review points. These are educational material; check current guidelines for clinical decisions."));
 const status=el("p","muted","Loading Chapter Review…");status.setAttribute("role","status");view.append(status);
 try{
  const user=await getResumeUser();if(!view.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to read Chapter Review.":"Connect to the internet to read Chapter Review.";if(navigator.onLine)view.append(chapterReviewButton("Sign in",()=>showStudentLogin(()=>showChapterReview(chapterId,title,backToQuestions,backToChapters)), ""));return}
  const points=loadedPoints??await readChapterReviewPoints(chapterId);if(!view.isConnected)return;
  const {original,highYield}=splitChapterReviewPoints(points);
  status.textContent=original.length?original.length+" original review points":"No original Chapter Review section is published for this chapter.";
  if(original.length){
   if(highYield.length)view.append(el("h3","chapter-review-group-title","Original Chapter Review"));
   const groups=chapterReviewStudyGroups(chapterId,original);
   if(groups)renderOrganizedChapterReview(view,original,groups);
   else view.append(renderChapterReviewList(original));
  }
  if(highYield.length){
   const section=el("section","chapter-review-group");
   section.append(el("h3","chapter-review-group-title","High-Yield Review"),el("p","muted chapter-review-editorial","Additional editorial study summary derived from the supplied chapter; not verbatim textbook review or independently updated clinical guidance."),renderChapterReviewList(highYield.map((p,i)=>({...p,point_number:i+1}))));
   view.append(section);
  }
  view.append(chapterReviewButton("Finish",()=>showChapterResults(chapterId,title,backToQuestions,backToChapters,()=>showChapterReview(chapterId,title,backToQuestions,backToChapters,points)),"chapter-finish-button"));
  view.append(chapterReviewButton("Review Incorrect MCQs",()=>openChapterMistakeReview(chapterId,title,()=>showChapterReview(chapterId,title,backToQuestions,backToChapters,points))));
  if(backToQuestions)view.append(chapterReviewButton("Back to MCQs",backToQuestions));
  if(backToChapters)view.append(chapterReviewButton("Back to chapters",backToChapters,""));
 }catch(error){if(view.isConnected){status.textContent="Chapter Review unavailable: "+(error?.message||String(error));view.append(chapterReviewButton("Finish",()=>showChapterResults(chapterId,title,backToQuestions,backToChapters),"chapter-finish-button"),chapterReviewButton("Retry",()=>showChapterReview(chapterId,title,backToQuestions,backToChapters)))}}
}

/* Resolve the next published chapter in the same order as the study catalog. */
async function findNextPublishedChapter(chapterId){
 const pkg=await preferredCatalog();const {data:current,error:currentError}=pkg?{data:pkg.chapters.find(c=>c.id===chapterId),error:null}:await db.from("chapters").select("id,book_id").eq("id",chapterId).eq("is_published",true).maybeSingle();
 if(currentError)throw currentError;
 if(!current?.book_id)throw new Error("Current chapter is unavailable.");
 const [chapterResult,bookResult]=await Promise.all([readPublishedChapters(current.book_id),readPublishedBooks()]);
 if(chapterResult.error)throw chapterResult.error;if(bookResult.error)throw bookResult.error;
 const chapters=chapterResult.data||[],books=bookResult.data||[],book=books.find(b=>b.id===current.book_id);
 const index=chapters.findIndex(c=>c.id===chapterId);
 if(index<0||!book)throw new Error("Current chapter is unavailable in the published catalog.");
 if(chapters[index+1])return {chapter:chapters[index+1],book};
 // AUA annual sources appear as a single combined catalog, in descending year order.
 if(auaBookYear(book)!==null){
  const annual=books.filter(b=>auaBookYear(b)!==null).sort((a,b)=>auaBookYear(b)-auaBookYear(a)||String(a.title).localeCompare(String(b.title)));
  const bookIndex=annual.findIndex(b=>b.id===book.id);
  for(const nextBook of annual.slice(bookIndex+1)){
   const result=await readPublishedChapters(nextBook.id);if(result.error)throw result.error;
   if(result.data?.length)return {chapter:result.data[0],book:nextBook};
  }
 }
 return null;
}
async function appendNextChapterButton(view,chapterId,backToChapters){
 const button=chapterReviewButton("Next Chapter",()=>{},"chapter-finish-button");
 button.disabled=true;const status=el("p","muted","Finding next chapter…");status.setAttribute("role","status");view.append(button,status);let fallback=null;
 const resolve=async()=>{
  button.disabled=true;button.textContent="Next Chapter";status.hidden=false;status.textContent="Finding next chapter…";
  try{
   const next=await findNextPublishedChapter(chapterId);if(!view.isConnected)return;
   button.disabled=false;if(fallback){fallback.remove();fallback=null}
   if(!next){button.textContent="Back to chapters";button.onclick=backToChapters;status.textContent="You have reached the last chapter.";return}
   status.textContent="";status.hidden=true;button.title="Chapter "+next.chapter.chapter_number+": "+next.chapter.title;
   button.onclick=async()=>{
    button.disabled=true;
    try{await loadChapterQuestions(next.chapter.id,next.chapter.title,null,backToChapters,{sourceTitle:next.book.title,chapterNumber:next.chapter.chapter_number})}
    catch(error){if(view.isConnected){button.disabled=false;status.hidden=false;status.textContent="Could not open the next chapter. Tap Next Chapter to retry."}}
   };
  }catch(error){
   if(!view.isConnected)return;
   status.textContent="Could not find the next chapter. Tap to retry.";
   button.disabled=false;button.onclick=resolve;
   if(!fallback){fallback=chapterReviewButton("Back to chapters",backToChapters,"secondary");view.append(fallback)}
  }
 };
 await resolve();
}

/* Results use latest recorded answers, not a new exam or a progress mutation. */
function chapterResultMetrics(record){
 if(!record)return null;
 const total=Number(record.total),answered=Number(record.attempted),correct=Number(record.correct);
 if(![total,answered,correct].every(Number.isInteger)||total<0||answered<0||correct<0||answered>total||correct>answered)throw new Error("Invalid chapter statistics.");
 return {total,answered,correct,incorrect:answered-correct,unanswered:total-answered,score:total?Math.round(correct/total*100):null,accuracy:answered?Math.round(correct/answered*100):null};
}
async function showChapterResults(chapterId,title,backToQuestions,backToChapters,backToReview=null){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="chapter-results";content.replaceChildren();
 const view=el("div","chapter-review-page chapter-results-page");content.append(view);
 const back=backToReview||backToQuestions||backToChapters;
 addViewBack(view,back,backToReview?"Back to Review":backToQuestions?"Back to MCQs":"Back");
 view.append(el("h2","analytics-title","Chapter Result"),el("h3","",title),el("p","muted","Based on your latest recorded answer to each published MCQ in this chapter. Reading the review does not change your score or create a mock exam."));
 const status=el("p","muted","Loading your chapter result…");status.setAttribute("role","status");view.append(status);
 const retry=()=>showChapterResults(chapterId,title,backToQuestions,backToChapters,backToReview);
 try{
  const user=await getResumeUser();if(!view.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to see your chapter result.":"Connect to the internet to see your recorded result.";if(navigator.onLine)view.append(chapterReviewButton("Sign in",()=>showStudentLogin(retry),""));return}
  const pkg=await savedCatalog();let result,local=false;
  if(pkg?.chapters.some(c=>c.id===chapterId)&&pkg.ownerId===user.id){
   const ids=pkg.questions.filter(q=>q.chapter_id===chapterId).map(q=>q.id);
   const rows=await cachedChapterHistory(user.id,chapterId,ids,false);
   result=chapterResultMetrics({total:ids.length,attempted:rows.length,correct:rows.filter(r=>r.is_correct===true).length});
   local=true;
  }else{
   const {data,error}=await db.rpc("uroexpert_analytics",{p_days:0});if(error)throw error;
   if(!data||!Array.isArray(data.chapters))throw new Error("Unexpected analytics response.");
   result=chapterResultMetrics(data.chapters.find(c=>c.chapter_id===chapterId));
  }
  if(!view.isConnected||local&&offlineLocalUser()?.id!==user.id)return;
  if(local)view.append(el("p","muted","Result uses saved answers on this device; account history refreshes when connected."));
  if(!result||result.total===0){status.textContent="This chapter has no published MCQs to score."}
  else{
   status.textContent=result.answered+" of "+result.total+" questions answered.";
   const score=el("section","chapter-score-card");score.append(el("span","muted","Chapter score"),el("strong","chapter-score-value",result.correct+" / "+result.total),el("span","chapter-score-percent",result.score+"%"),el("p","muted","Score includes all published MCQs; unanswered questions earn no points."));view.append(score);
   const stats=el("div","chapter-result-stats");
   for(const [label,value,kind] of [["Correct",result.correct,"correct"],["Incorrect",result.incorrect,"incorrect"],["Unanswered",result.unanswered,"unanswered"],["Accuracy on answered",result.accuracy===null?"—":result.accuracy+"%","accuracy"]]){const box=el("div","chapter-result-stat "+kind);box.append(el("span","muted",label),el("strong","",String(value)));stats.append(box)}view.append(stats);
  }
  if(result&&result.total>0){
   const wrong=chapterReviewButton("Review Incorrect MCQs ("+result.incorrect+")",()=>openChapterMistakeReview(chapterId,title,retry),"chapter-finish-button");
   wrong.disabled=result.incorrect===0;view.append(wrong);
   if(result.incorrect===0)view.append(el("p","muted","No incorrectly answered MCQs to review."));
  }
  if(result&&result.total>0&&typeof showChapterRetake==="function"&&isOnline())view.append(chapterReviewButton("Retake Chapter",()=>showChapterRetake(chapterId,title,retry),"chapter-finish-button"));
  if(backToQuestions)view.append(chapterReviewButton("Back to MCQs",backToQuestions));
  if(backToReview)view.append(chapterReviewButton("Back to Chapter Review",backToReview));
  if(backToChapters)await appendNextChapterButton(view,chapterId,backToChapters);
 }catch(error){if(view.isConnected){status.textContent="Chapter result unavailable: "+(error?.message||String(error));view.append(chapterReviewButton("Retry",retry))}}
}
