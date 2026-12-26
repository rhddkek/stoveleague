// 시안판 만들기: stoveleague.html 사본에 sian.js · sian.css를 끼워 넣음(게임 파일은 그대로)
// 쓰임: node tools/mock/ui3/make.js <나올 폴더>  → sian.html(파일로 열기) · sian_artifact.html(저장 상태까지 넣은 눌러 보는 판)
const fs=require('fs'),path=require('path');const R=path.resolve(__dirname,'../../..'),out=path.resolve(process.argv[2]||path.join(R,'out/ui3'));fs.mkdirSync(out,{recursive:true});
const js=fs.readFileSync(__dirname+'/sian.js','utf8'),css=fs.readFileSync(__dirname+'/sian.css','utf8');
const put=s=>{const tail='return A;\n})();';const i=s.lastIndexOf(tail);if(i<0)throw new Error('UI 끝 못 찾음');s=s.slice(0,i)+js+'\n'+s.slice(i);const k=s.lastIndexOf('</style>',s.indexOf('<div id="app">'));return s.slice(0,k)+css+'\n'+s.slice(k);};
fs.writeFileSync(out+'/sian.html',put(fs.readFileSync(R+'/stoveleague.html','utf8')));
const st=fs.readFileSync(R+'/tools/mock/state/season.json.gz').toString('base64');
const boot=`<script>(async()=>{try{const r=Uint8Array.from(atob("${st}"),c=>c.charCodeAt(0));const t=await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('gzip'))).text();SL.setState(JSON.parse(t));SL.state().tutorialDone=true;UI.closeModal();UI.setTab('home');}catch(e){console.error(e);}})();</script>`;
const head='<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><title>스토브리그 화면 시안</title><meta name="claude:search" content="야구 구단 경영 게임 스토브리그의 화면 시안. 위쪽 지금 · 시안 단추로 같은 화면을 바꿔 보며 직접 눌러 볼 수 있음. 감독실, 명단, 영입, 협상, 훈련, 2군, 재정, 연봉 화면의 전후 비교용 시험판.">';
let A=put(fs.readFileSync(R+'/stoveleague_artifact.html','utf8')).replace('<title>스토브리그</title>','').replace(/<\/style>\s*<div id="app">/,'</style></head><body>\n<div id="app">');
fs.writeFileSync(out+'/sian_artifact.html',head+A+boot+'\n</body></html>');
console.log('시안판',out,(fs.statSync(out+'/sian_artifact.html').size/1e6).toFixed(1)+'MB');
