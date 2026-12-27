const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const src=html.slice(html.indexOf('const SASP_PDF_PATH='),html.indexOf('async function openPdfResource'));
let signed=0,loads=0,rendered=0,draws=[],lastPage=0,opened=null,fail=false;
const make=(tag,cls='',label='')=>({tagName:tag.toUpperCase(),style:{},attrs:{},children:[],textContent:label,hidden:true,isConnected:true,setAttribute(k,v){this.attrs[k]=v},replaceChildren(...xs){this.children=xs},getContext(){return{drawImage(...args){draws.push(args.slice(1))}}}});
const db={storage:{from(bucket){assert.equal(bucket,'academy-resources');return{async createSignedUrl(p,life){assert.equal(p,'AUA 2000-2022 SASP.pdf');assert.equal(life,3600);signed++;return fail?{error:Error('offline')}:{data:{signedUrl:'https://example.test/signed'}}}}}}};
const pdf={async getPage(page){lastPage=page;return{getViewport({scale}){return{width:595.44*scale,height:841.68*scale}},render(){rendered++;return{promise:Promise.resolve()}},cleanup(){}}}};
const sandbox={db,ensureAuaPdfJs:async()=>{},window:{pdfjsLib:{getDocument({url,isEvalSupported}){assert.equal(isEvalSupported,false);assert.equal(url,'https://example.test/signed');loads++;return{promise:Promise.resolve(pdf)}}}},document:{createElement:make},el:make,openStudyImage:x=>{opened=x},Date,console};vm.createContext(sandbox);vm.runInContext(src,sandbox);const run=x=>vm.runInContext(x,sandbox);
(async()=>{
 const map=run('SASP_PDF_FIGURES');const ids=Object.keys(map);assert.equal(ids.length,120);assert.equal(Object.values(map).reduce((n,x)=>n+x[3].length,0),171);
 for(const [id,[yr,num,page,boxes]] of Object.entries(map)){assert.match(id,/^[0-9a-f-]{36}$/);assert(yr>=2000&&yr<=2022);assert(num>=1&&num<=150);assert(page>=2&&page<=558);for(const [x0,y0,x1,y1] of boxes){assert(x0>=0&&y0>=0&&x1<=596&&y1<=842&&x1>x0&&y1>y0)}}
 const multi=ids.find(id=>map[id][3].length>1);sandbox.container=make('figure');sandbox.qid=multi;
 assert.equal(await run('renderSaspFigure(container,qid)'),true);assert.equal(sandbox.container.hidden,false);assert.equal(lastPage,map[multi][2]);assert.equal(sandbox.container.children.length,map[multi][3].length+1);assert.equal(signed,1);assert.equal(loads,1);assert.equal(rendered,1);assert.equal(draws.length,map[multi][3].length);
 const canvas=sandbox.container.children[0];assert.equal(canvas.attrs.role,'button');canvas.onclick();assert.equal(opened,canvas);
 const first=map[multi][3][0];assert.equal(draws[0][0],Math.floor(first[0]*2.5));assert.equal(draws[0][1],Math.floor(first[1]*2.5));await run('renderSaspFigure(container,qid)');assert.equal(signed,1);assert.equal(loads,1);
 assert.equal(run('hasSaspFigure("nonexistent")'),false);assert.equal(await run('renderSaspFigure(container,"nonexistent")'),false);
 assert.equal(run('saspResourcePage({file_url:SASP_PDF_PATH,title:"AUA 2022 — Original PDF · PDF pages 526–558"})'),526);assert.equal(run('saspResourcePage({file_url:"old.pdf",title:"PDF pages 1–2"})'),null);
 run('saspPdfDocumentPromise=null;saspPdfExpiresAt=0');fail=true;await run('renderSaspFigure(container,qid)');assert.match(sandbox.container.children[0].textContent,/could not be loaded/);assert.equal(sandbox.container.children[1].textContent,'Retry loading figure');fail=false;await sandbox.container.children[1].onclick();assert.equal(sandbox.container.children[0].tagName,'CANVAS');
 const exam=fs.readFileSync(path.join(root,'mock-exam.js'),'utf8');assert(exam.includes('await renderSaspFigure(container,q.id)'));assert(html.includes('await renderSaspFigure(figures,q.id)'));assert(html.includes('popup.location.href=data.signedUrl+(startPage?"#page="+startPage:"")'));
 console.log('PASS: 120 mapped questions, 171 source figure boxes, cached private-source rendering, crop coordinates, zoom, retry, annual page anchor and practice/exam integration.');
})().catch(e=>{console.error(e);process.exitCode=1});
