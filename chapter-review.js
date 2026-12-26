/* Chapter Review — source-attributed, account-authenticated, read-only. */
"use strict";
async function readChapterReviewPoints(chapterId){
 const {data,error}=await db.from("chapter_review_points").select("id,chapter_id,point_number,review_text,source_reference").eq("chapter_id",chapterId).eq("is_published",true).order("point_number");
 if(error)throw error;
 return Array.isArray(data)?data.filter(p=>p.chapter_id===chapterId&&typeof p.review_text==="string"&&p.review_text.trim()).sort((a,b)=>a.point_number-b.point_number):[];
}
function chapterReviewButton(label,action,style="secondary"){
 const b=el("button",style,label);b.type="button";b.onclick=action;return b;
}
async function showChapterReview(chapterId,title,backToQuestions,backToChapters,loadedPoints=null){
 setWelcomeVisible(false);leaveStudyArea();hideCurrentBookmark();content.dataset.view="chapter-review";content.replaceChildren();
 const view=el("div","chapter-review-page");content.append(view);
 addViewBack(view,backToQuestions||backToChapters,backToQuestions?"Back to MCQs":"Back");
 view.append(el("h2","analytics-title","Chapter Review"),el("h3","",title),el("p","muted","Study the source review points. These are educational material; check current guidelines for clinical decisions."));
 const status=el("p","muted","Loading Chapter Review…");status.setAttribute("role","status");view.append(status);
 try{
  const user=await getVerifiedStudent();if(!view.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to read Chapter Review.":"Connect to the internet to read Chapter Review.";if(navigator.onLine)view.append(chapterReviewButton("Sign in",()=>showStudentLogin(()=>showChapterReview(chapterId,title,backToQuestions,backToChapters)), ""));return}
  const points=loadedPoints??await readChapterReviewPoints(chapterId);if(!view.isConnected)return;
  status.textContent=points.length?points.length+" review points":"No source review points are published for this chapter.";
  if(points.length){
   const list=el("ol","chapter-review-list");for(const point of points){const li=el("li","chapter-review-point"),num=el("span","chapter-review-number",String(point.point_number));li.append(num,el("div","chapter-review-text",point.review_text));if(point.source_reference)li.append(el("small","muted chapter-review-source",point.source_reference));list.append(li)}view.append(list);
  }
  view.append(chapterReviewButton("Finish",()=>showChapterResults(chapterId,title,backToQuestions,backToChapters,()=>showChapterReview(chapterId,title,backToQuestions,backToChapters,points)),"chapter-finish-button"));
  if(backToQuestions)view.append(chapterReviewButton("Back to MCQs",backToQuestions));
  if(backToChapters)view.append(chapterReviewButton("Back to chapters",backToChapters,""));
 }catch(error){if(view.isConnected){status.textContent="Chapter Review unavailable: "+(error?.message||String(error));view.append(chapterReviewButton("Retry",()=>showChapterReview(chapterId,title,backToQuestions,backToChapters)))}}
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
  const user=await getVerifiedStudent();if(!view.isConnected)return;
  if(!user){status.textContent=navigator.onLine?"Sign in to see your chapter result.":"Connect to the internet to see your recorded result.";if(navigator.onLine)view.append(chapterReviewButton("Sign in",()=>showStudentLogin(retry),""));return}
  const {data,error}=await db.rpc("uroexpert_analytics",{p_days:0});if(error)throw error;if(!view.isConnected)return;
  if(!data||!Array.isArray(data.chapters))throw new Error("Unexpected analytics response.");
  const result=chapterResultMetrics(data.chapters.find(c=>c.chapter_id===chapterId));
  if(!result||result.total===0){status.textContent="This chapter has no published MCQs to score."}
  else{
   status.textContent=result.answered+" of "+result.total+" questions answered.";
   const score=el("section","chapter-score-card");score.append(el("span","muted","Chapter score"),el("strong","chapter-score-value",result.correct+" / "+result.total),el("span","chapter-score-percent",result.score+"%"),el("p","muted","Score includes all published MCQs; unanswered questions earn no points."));view.append(score);
   const stats=el("div","chapter-result-stats");
   for(const [label,value,kind] of [["Correct",result.correct,"correct"],["Incorrect",result.incorrect,"incorrect"],["Unanswered",result.unanswered,"unanswered"],["Accuracy on answered",result.accuracy===null?"—":result.accuracy+"%","accuracy"]]){const box=el("div","chapter-result-stat "+kind);box.append(el("span","muted",label),el("strong","",String(value)));stats.append(box)}view.append(stats);
  }
  if(result&&result.total>0&&typeof showChapterRetake==="function")view.append(chapterReviewButton("Retake Chapter",()=>showChapterRetake(chapterId,title,retry),"chapter-finish-button"));
  if(backToQuestions)view.append(chapterReviewButton("Back to MCQs",backToQuestions));
  if(backToReview)view.append(chapterReviewButton("Back to Chapter Review",backToReview));
  if(backToChapters)view.append(chapterReviewButton("Back to chapters",backToChapters,""));
 }catch(error){if(view.isConnected){status.textContent="Chapter result unavailable: "+(error?.message||String(error));view.append(chapterReviewButton("Retry",retry))}}
}
