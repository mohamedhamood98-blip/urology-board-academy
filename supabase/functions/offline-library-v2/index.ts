import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json; charset=utf-8","Cache-Control":"private, no-store"};
const BATCH=12, ID_GROUP=80;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
const groups=(ids,size)=>Array.from({length:Math.ceil(ids.length/size)},(_,i)=>ids.slice(i*size,(i+1)*size));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOOKS="id,title,author,edition,volume_number,description,is_published";
const CHAPTERS="id,book_id,chapter_number,title,description,sort_order,part_number,part_title";
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!anon||!service)return json({error:"Server configuration incomplete"},500);
 const header=req.headers.get("Authorization")||"",token=header.replace(/^Bearer\s+/i,"");
 if(!token||token===header)return json({error:"Sign in is required"},401);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:authData,error:authError}=await auth.auth.getUser(token);
 if(authError||!authData?.user)return json({error:"Invalid or expired session"},401);
 const owner=authData.user.id,admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 let body;try{body=await req.json()}catch{return json({error:"Invalid request"},400)}
 if(!body||typeof body!=="object")return json({error:"Invalid request"},400);
 const page=async(table,select,order="id",configure)=>{
  const all=[];for(let from=0;;from+=1000){let q=admin.from(table).select(select);if(configure)q=configure(q);const {data,error}=await q.order(order,{ascending:true}).range(from,from+999);if(error)throw Error(table+": "+error.message);const rows=data||[];all.push(...rows);if(rows.length<1000)break;}return all;
 };
 const byIds=async(table,select,column,ids,order="id",published=false)=>{
  const batches=groups(ids,ID_GROUP),all=[];
  for(let i=0;i<batches.length;i+=4){const rows=await Promise.all(batches.slice(i,i+4).map(batch=>page(table,select,order,q=>{q=q.in(column,batch);return published?q.eq("is_published",true):q})));for(const list of rows)all.push(...list)}
  return all;
 };
 try{
  if(body.mode==="manifest"){
   const books=await page("books",BOOKS,"id",q=>q.eq("is_published",true));
   const chapters=await byIds("chapters",CHAPTERS,"book_id",books.map(b=>b.id),"id",true);
   chapters.sort((a,b)=>a.id.localeCompare(b.id));
   const chapterIds=chapters.map(c=>c.id);
   const counts=await Promise.all(groups(chapterIds,ID_GROUP).map(async ids=>{
    const {count,error}=await admin.from("questions").select("id",{count:"exact",head:true}).eq("is_published",true).in("chapter_id",ids);
    if(error||!Number.isInteger(count))throw Error("Unable to count published questions");return count;
   }));
   const totalQuestions=counts.reduce((x,y)=>x+y,0);
   const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify({books,chapters,totalQuestions})));
   return json({schemaVersion:2,owner,batchSize:BATCH,version:Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join(""),books,chapters,totalQuestions});
  }
  if(body.mode!=="batch")return json({error:"Unsupported download request"},400);
  const ids=body.chapterIds;
  if(!Array.isArray(ids)||ids.length<1||ids.length>BATCH||ids.some(x=>typeof x!=="string"||!uuid.test(x))||new Set(ids).size!==ids.length)return json({error:"Invalid chapter batch"},400);
  const chapters=await byIds("chapters",CHAPTERS,"id",ids,"id",true);
  if(chapters.length!==ids.length)return json({error:"The published catalog has changed"},409);
  const bookIds=[...new Set(chapters.map(c=>c.book_id))];
  const books=await byIds("books","id","id",bookIds,"id",true);
  if(books.length!==bookIds.length)return json({error:"The published catalog has changed"},409);
  const [questions,emqSets,resources]=await Promise.all([
   byIds("questions","id,chapter_id,topic,question_text,difficulty,explanation,reference_text,question_type,matching_config,source_question_number,created_at","chapter_id",ids,"id",true),
   byIds("emq_sets","id,chapter_id,source_question_number,title,instructions,reference_text","chapter_id",ids,"id",true),
   byIds("resources","id,chapter_id,title,resource_type,file_url","chapter_id",ids,"id",true)
  ]);
  const qIds=questions.map(q=>q.id),setIds=emqSets.map(s=>s.id);
  const [choices,keys,emqChoices,emqItems]=await Promise.all([
   byIds("answer_choices","id,question_id,choice_label,choice_text,sort_order","question_id",qIds),
   byIds("question_keys","question_id,correct_choice_id,correct_choice_ids,answer_payload,explanation","question_id",qIds,"question_id"),
   byIds("emq_choices","id,set_id,choice_label,choice_text,sort_order","set_id",setIds),
   byIds("emq_items","id,set_id,item_number,item_text,explanation,sort_order","set_id",setIds)
  ]);
  const emqKeys=await byIds("emq_answer_keys","item_id,correct_choice_label,explanation","item_id",emqItems.map(i=>i.id),"item_id");
  return json({schemaVersion:2,owner,chapterIds:ids,questions,choices,keys,emqSets,emqChoices,emqItems,emqKeys,resources});
 }catch(error){console.error("offline-library-v2 failed",error instanceof Error?error.message:String(error));return json({error:"Unable to prepare this batch. Please retry."},500)}
});
