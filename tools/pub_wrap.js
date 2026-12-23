// 아티팩트로 올릴 두 장을 만든다 — 게임(out/pub/game.html) · 플레이봇 보고서(out/pub/playbot.html)
// 쓰임: node build.js && node tools/pub_wrap.js [KR]
//  - 아티팩트 서버는 <!DOCTYPE html>로 시작하는 온전한 문서와 claude:search 설명을 바람 — 빌드가 내는 조각(stoveleague_artifact.html)의 머리만 씌움. 내용은 한 글자도 바꾸지 않음
//  - 올리는 곳: 게임 slug 3d033a2b-be4d-48bf-8e6c-89082c3fb467 · 플레이봇 slug e64b5f54-8ca2-4109-998e-2386e8865264(v271부터 한 장을 이어 씀)
const fs=require('fs');const path=require('path');const R=path.resolve(__dirname,'..');const OUT=path.join(R,'out/pub');fs.mkdirSync(OUT,{recursive:true});
const ver=(fs.readFileSync(path.join(R,'src/core_a.js'),'utf8').match(/GAME_VER='([^']+)'/)||[])[1];const LG=process.argv[2]||'KR';const KO={KR:'한국',JP:'일본',TW:'대만',US:'미국'}[LG];
const RESET='<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style>';
const cut=s=>{const m=s.match(/^\s*<title>[^<]*<\/title>\n/);if(!m)throw new Error('첫 줄이 <title>이 아님');return s.slice(m[0].length);};
{const body=cut(fs.readFileSync(path.join(R,'stoveleague_artifact.html'),'utf8'));
  const desc='야구 구단 경영 시뮬레이션 게임. 감독이 되어 한국 · 일본 · 대만 · 미국 리그의 약한 구단을 맡아 드래프트 · 훈련 · 트레이드 · FA · 외국인 영입으로 몇 년에 걸쳐 1위로 키움. 경기는 픽셀 그림 중계로 직접 보거나 자동 진행. 어두운 화면에 노란 단추, 휴대폰에서는 스크롤 없이 한 화면. 풋볼 매니저 같은 구단 운영 게임의 야구판.';
  fs.writeFileSync(path.join(OUT,'game.html'),`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>스토브리그</title>\n<meta name="claude:search" content="${desc}">\n${RESET}</head><body>\n${body}\n</body></html>\n`);}
{const f=path.join(R,'out/playbot',`${ver}_${LG}.html`);if(fs.existsSync(f)){const body=cut(fs.readFileSync(f,'utf8'));const i=body.indexOf('</style>')+8;if(i<8)throw new Error('플레이봇 보고서에 <style> 없음');
  const desc=`스토브리그 ${ver} ${KO} 리그 플레이봇 보고서. 휴대폰 화면에서 세 가지 성향의 봇이 화면 단추만 눌러 시즌을 진행한 결과로, 높음 · 보통 · 낮음 문제와 오류 수, 성향별 누른 수와 자주 뜬 창, 노란 단추로 한 큰 결정을 표와 목록으로 보여 줌. 게임 테스트 자동화 보고서.`;
  fs.writeFileSync(path.join(OUT,'playbot.html'),`<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>플레이봇 ${ver} ${KO}</title>\n<meta name="claude:search" content="${desc}">\n${body.slice(0,i)}</head><body>\n${body.slice(i)}\n</body></html>\n`);}}
for(const n of ['game.html','playbot.html']){const f=path.join(OUT,n);if(fs.existsSync(f))console.log(n,Math.round(fs.statSync(f).size/1024)+'KB');}
