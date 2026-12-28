const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const file=fs.readFileSync(path.join(process.env.UROEXPERT_TEST_FIXTURES||__dirname,'offline-large-fixture.pdf'));
const owner='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',other='ffffffff-ffff-4fff-8fff-ffffffffffff',book='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
const user={id:owner,email:'fixture@example.invalid',aud:'authenticated',role:'authenticated',is_anonymous:false,app_metadata:{},user_metadata:{},created_at:new Date(0).toISOString()};
const jwt=[{alg:'HS256',typ:'JWT'},{sub:owner,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'},'test'].map(x=>typeof x==='object'?Buffer.from(JSON.stringify(x)).toString('base64url'):x).join('.');
const session={access_token:jwt,refresh_token:'fixture-token',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user};
const path1='fixture-large.pdf',path2='fixture-full.pdf';
const rows=[{id:'r1',title:'Range test PDF',resource_type:'pdf',file_url:path1,chapter_id:null},{id:'r2',title:'Same PDF duplicate',resource_type:'pdf',file_url:path1,chapter_id:null},{id:'r3',title:'Full download fallback PDF',resource_type:'pdf',file_url:path2,chapter_id:null}];
(async()=>{
 const localChromium=(await import('@sparticuz/chromium')).default;
 const profile=fs.mkdtempSync('/tmp/uro-v91-profile-'),options={executablePath:await localChromium.executablePath(),headless:true,args:localChromium.args,viewport:{width:390,height:844}};
 let ctx=await chromium.launchPersistentContext(profile,options),p,interrupt=true,requests=[];
 let mock=async route=>{
   const r=route.request(),u=new URL(r.url()),headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-expose-headers':'content-range,content-length,etag,last-modified'};
   const json=(body,status=200)=>route.fulfill({status,headers:{...headers,'content-type':'application/json'},body:JSON.stringify(body)});
   if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(u.pathname==='/auth/v1/user')return json(user);
   if(u.pathname.endsWith('/resources'))return json(rows);
   if(u.pathname.includes('/storage/v1/object/sign/')&&r.method()==='POST')return json({signedURL:'/object/sign/academy-resources/'+(u.pathname.includes(path2)?path2:path1)+'?token=fixture'});
   if(u.pathname.includes('/storage/v1/object/sign/')&&r.method()==='GET'){
    const name=u.pathname.includes(path2)?path2:path1,range=r.headers().range;requests.push({name,range});
    if(name===path2||!range)return route.fulfill({status:200,headers:{...headers,'content-type':'application/pdf','content-length':String(file.length)},body:file});
    const [,a,b]=/bytes=(\d+)-(\d+)/.exec(range),start=Number(a),end=Math.min(Number(b),file.length-1);
    if(start>0&&interrupt)return json({error:'simulated connection loss'},503);
    return route.fulfill({status:206,headers:{...headers,'content-type':'application/pdf','content-range':'bytes '+start+'-'+end+'/'+file.length,'content-length':String(end-start+1),etag:'"fixture-v1"'},body:file.subarray(start,end+1)});
   }
   return json([]);
 };
 const installRoutes=()=>ctx.route('https://hymvogxbljtqezplpvlm.supabase.co/**',mock);
 await installRoutes();p=await ctx.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));await p.goto('http://127.0.0.1:8766/');
 await p.evaluate(({session})=>localStorage.setItem('sb-hymvogxbljtqezplpvlm-auth-token',JSON.stringify(session)),{session});
 await p.reload();await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(()=>showOfflinePdfLibrary());
 await p.getByText('2 original PDF files').waitFor();assert.equal(await p.locator('h3').filter({hasText:'Same PDF duplicate'}).count(),0);console.log('PASS PDF catalog deduplication');
 let c=p.locator('.library-book-card').filter({hasText:'Range test PDF'});await c.getByRole('button',{name:'Save PDF offline'}).click();await c.getByText(/PDF download paused/).waitFor();
 assert.equal(await p.evaluate(async({owner,path1})=>(await offlineStageGet(pdfFileStageKey(owner,path1))).offset,{owner,path1}),2097152);
 assert.equal(await p.evaluate(async({owner,path1})=>await offlineStageGet(pdfFileMetaKey(owner,path1)),{owner,path1}),null);console.log('PASS interrupted range retained only validated checkpoint');
 await ctx.close();ctx=await chromium.launchPersistentContext(profile,options);await installRoutes();interrupt=false;p=await ctx.newPage();await p.goto('http://127.0.0.1:8766/');
 await p.evaluate(()=>showOfflinePdfLibrary());c=p.locator('.library-book-card').filter({hasText:'Range test PDF'});await c.getByRole('button',{name:'Resume PDF download'}).click();await c.getByText(/PDF ready offline/).waitFor();
 assert.equal(requests.filter(x=>x.name===path1&&x.range.startsWith('bytes=0-')).length,1);console.log('PASS range resumed without re-downloading first chunk');
 let d=p.locator('.library-book-card').filter({hasText:'Full download fallback PDF'});await d.getByRole('button',{name:'Save PDF offline'}).click();await d.getByText(/PDF ready offline/).waitFor();console.log('PASS server without Range support');
 // Seed an independent library of the same question/choice counts as the production catalog.
 const metrics=await p.evaluate(async({owner,book})=>{
   const questions=[],choices=[],keys=[],chapters=Array.from({length:120},(_,i)=>({id:'chapter-'+i,book_id:book,title:'Stress chapter '+(i+1),chapter_number:i+1,sort_order:i+1,part_number:'1',part_title:'Stress parts'}));
   const N=15925;
   for(let i=0;i<N;i++){const id='stress-q-'+i,chapter=chapters[i%120],correct=id+'-a0';questions.push({id,chapter_id:chapter.id,question_type:'single_choice',source_question_number:i+1,question_text:'Stress fixture question '+(i+1)+' '+('q'.repeat(215)),explanation:'e'.repeat(10)});keys.push({question_id:id,correct_choice_id:correct,explanation:'Synthetic explanation '+('e'.repeat(470))});for(let j=0;j<(i<649?4:5);j++)choices.push({id:id+'-a'+j,question_id:id,choice_label:String.fromCharCode(65+j),choice_text:'Synthetic option '+('a'.repeat(20)),sort_order:j});}
   const pkg={ownerId:owner,owner,books:[{id:book,title:'Stress fixture book'}],chapters,questions,choices,keys,emqSets:[],emqChoices:[],emqItems:[],emqKeys:[],resources:[],schemaVersion:1};const start=performance.now();await offlineStageWrite([['published:'+owner,pkg]]);return {questions:questions.length,choices:choices.length,bytes:JSON.stringify(pkg).length,writeMs:Math.round(performance.now()-start)}
 },{owner,book});assert.equal(metrics.questions,15925);assert.equal(metrics.choices,78976);console.log('PASS large IndexedDB write',JSON.stringify(metrics));
 await ctx.close();ctx=await chromium.launchPersistentContext(profile,options);await ctx.setOffline(true);await ctx.route('https://hymvogxbljtqezplpvlm.supabase.co/**',r=>r.abort());p=await ctx.newPage();p.on('pageerror',e=>console.log('PAGE ERROR',e.message));await p.goto('http://127.0.0.1:8766/');
 await p.evaluate(()=>showOfflinePdfLibrary());c=p.locator('.library-book-card').filter({hasText:'Range test PDF'});await c.getByRole('button',{name:'Read saved PDF'}).click();await p.getByText('Page 1 of 4 · Offline PDF').waitFor();await p.waitForFunction(()=>document.querySelector('canvas[aria-label="PDF page 1"]')?.width>0);await p.getByRole('button',{name:'Next page'}).click();await p.getByText('Page 2 of 4 · Offline PDF').waitFor();await p.getByLabel('PDF page number').fill('4');await p.getByRole('button',{name:'Go',exact:true}).click();await p.getByText('Page 4 of 4 · Offline PDF').waitFor();const width=await p.locator('canvas[aria-label="PDF page 4"]').evaluate(c=>c.width);await p.getByRole('button',{name:'Zoom +',exact:true}).click();await p.waitForFunction(w=>document.querySelector('canvas[aria-label="PDF page 4"]')?.width>w,width);await p.getByRole('button',{name:'Fit to screen',exact:true}).click();await p.waitForFunction(w=>document.querySelector('canvas[aria-label="PDF page 4"]')?.width===w,width);console.log('PASS local PDF.js reader after complete browser restart and network disabled');
 const start=Date.now();await p.evaluate(()=>showHomeDashboard());await p.getByRole('button',{name:'Open chapters for Stress fixture book'}).click();const exp=p.getByRole('button',{name:/Expand Part/});if(await exp.count())await exp.first().click();await p.getByRole('button',{name:/Open Chapter 1: Stress chapter 1/}).click();await p.getByText(/Stress fixture question 1 /).waitFor();assert.equal(await p.evaluate(async()=> (await getOfflinePackage(true)).questions.length),15925);console.log('PASS large bank offline re-open + question render',Date.now()-start,'ms');
 await p.evaluate(({session,other})=>localStorage.setItem('sb-hymvogxbljtqezplpvlm-auth-token',JSON.stringify({...session,user:{...session.user,id:other}})),{session,other});await p.reload();await p.evaluate(()=>showOfflinePdfLibrary());await p.getByText(/No PDF documents available/).waitFor();console.log('PASS separate account cannot see prior user PDFs');
 await ctx.close();
})().catch(e=>{console.error(e);process.exit(1)})
