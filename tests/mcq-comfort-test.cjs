const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const css=html.match(/\/\* MCQ reading comfort:[\s\S]*?<\/style>/)[0];
assert.match(css,/body\.dark\{--mcq-reading:#aeb7bd\}/);
for(const selector of ['.mcq-shell .mcq-question','.mcq-shell .mcq-option','.mcq-shell .mcq-choice-text','.mock-question-card .mcq-question','.mock-question-card .mcq-choice-text','.retake-question h3','.retake-choice']){
 assert(css.includes('body.dark '+selector));
}
assert.match(css,/color:var\(--mcq-reading\);font-weight:400/);
assert.match(css,/body\.dark \.mcq-shell \.mcq-feedback\.correct \.mcq-feedback-explanation,\s*body\.dark \.mcq-shell \.mcq-feedback\.incorrect \.mcq-feedback-explanation\{\s*color:var\(--mcq-reading\)!important;font-weight:400/);
assert.match(css,/body\.dark \.mcq-shell \.mcq-feedback-answer\{font-weight:500\}/);
function luminance(hex){const nums=hex.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*nums[0]+.7152*nums[1]+.0722*nums[2]}
function ratio(a,b){return (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05)}
for(const background of ['0a1822','102532','142f3e','1b4148','173d30','4a2b16','202a33','123b2c','183c47']){
 const r=ratio('aeb7bd',background);assert(r>=4.5,`Insufficient reading contrast on #${background}: ${r}`);console.log('#'+background,r.toFixed(2)+':1')
}
assert(luminance('aeb7bd')<luminance('c5c9cd'));console.log('PASS: dark MCQ-only regular reading text, neutral answer explanations, medium answer line and contrast across answer states.');
