const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),files=['index.html','mock-exam.js','chapter-retake.js'];
for(const file of files){
 const code=fs.readFileSync(path.join(root,file),'utf8');
 assert(code.includes('.not("storage_path","like","rafique-explanation/%")'),file+' hides answer appendix during questions');
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),mock=fs.readFileSync(path.join(root,'mock-exam.js'),'utf8');
assert(html.includes('.like("storage_path","rafique-explanation/%")'));
assert(html.includes('feedback.append(answerFigures);renderAnswerFigures(answerFigures,q.id)'));
assert(mock.includes('item.open&&!answerLoaded'));
assert(mock.includes('renderAnswerFigures(answerFigure,q.id)'));
console.log('PASS: answer-only appendix excluded from question, retake and mock views; loaded in feedback and final mock review.');
