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
  if(backToQuestions)view.append(chapterReviewButton("Back to MCQs",backToQuestions));
  if(backToChapters)view.append(chapterReviewButton("Back to chapters",backToChapters,""));
 }catch(error){if(view.isConnected){status.textContent="Chapter Review unavailable: "+(error?.message||String(error));view.append(chapterReviewButton("Retry",()=>showChapterReview(chapterId,title,backToQuestions,backToChapters)))}}
}
