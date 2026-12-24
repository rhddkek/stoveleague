// 「지금」 쪽 화면 넷을 실제로 눌러 가며 찍음 → L1 ~ L4 (쓰임: NODE_PATH=$(npm root -g) node tools/mock/film.js [1,2,3,4])
const {open}=require('./open.js');const fs=require('fs'),path=require('path');const W=(process.argv[2]||'1,2,3,4').split(',');
const D=n=>{const d=path.join(__dirname,'L'+n);fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true});return d;};
const rng=(p,v)=>p.evaluate(v=>{SL.state().rng=v>>>0;},v);
(async()=>{
 if(W.includes('1')){const d=D(1),o=await open({state:'season'}),p=o.p;await o.shot(d,'a_home');await rng(p,1000+151*7919);   // 씨앗 151: 5승 2패 · 4 → 3위 · 넷째 경기 10회말 끝내기
  await o.tap(/^7경기 자동/);await p.waitForSelector('#bigcut',{timeout:9000});await o.film(d,'b_cut',9);await o.shot(d,'b_end');await p.touchscreen.tap(195,748);await p.waitForTimeout(25);await o.film(d,'c_cut',9);await o.shot(d,'c_end');await p.touchscreen.tap(195,748);await p.waitForTimeout(400);await o.shot(d,'d_rep');
  await o.tap(/^경기 기록 ›|›$/,80);await o.shot(d,'e_rep2');await o.tap(/^숙제/);await o.film(d,'f_hw',8);await o.shot(d,'f_end');await rng(p,3000+12*7919);await o.tap(/^7경기 더/,900);await o.shot(d,'g_next');await o.close();}
 if(W.includes('2')){const d=D(2),o=await open({state:'season'}),p=o.p;await rng(p,28757);await p.evaluate(()=>UI.startGame());await p.waitForTimeout(500);for(let i=0;i<5;i++)await o.tap(/^이닝 끝까지/,500);await p.waitForTimeout(2600);await p.screenshot({path:d+'/a_before.png'});await o.tap(/^이닝 끝까지/);await o.film(d,'b',56);await o.tap(/^이닝 끝까지/);await o.film(d,'c',40);await o.close();}
 if(W.includes('3')){const d=D(3),o=await open({state:'title'}),p=o.p;const st=()=>p.evaluate(()=>{const lg=SL.state().liveGame;return lg?[lg.inn,lg.half,lg.done]:null;});let g=0,ok=false;
  while(g<2&&!ok){await o.tap(/다음 경기|경기 시작|경기 보기|한국시리즈/,900);if(!await st())await o.tap(/경기 시작|직접 보기|▶/,900);for(let h=0;h<40;h++){const q=await st();if(!q||q[2])break;if(g===1&&q[0]===9&&q[1]===1){ok=true;break;}await o.tap(/이닝 끝까지|언더독 타석|결과만|경기 끝까지/,240);}if(!ok){await o.tap(/다음날|경기 종료|결과|감독실|계속/,1200);await p.evaluate(()=>{if(document.getElementById('bigcut'))UI.cutClose(1);});}g++;}
  await p.waitForTimeout(2600);await p.screenshot({path:d+'/a_before.png'});await o.tap(/이닝 끝까지|언더독 타석|결과만|경기 끝까지/,30);await o.film(d,'b',24);await o.tap(/다음날/,400);await o.film(d,'c',10);await o.shot(d,'d_end');await o.close();}
 if(W.includes('4')){const d=D(4),o=await open({state:'season'}),p=o.p;const go=async(re,n,k)=>{await o.tap(re);await o.film(d,n,k);await o.shot(d,n+'_end');};await go(/^선수단/,'b',2);await go(/^이우석/,'c',2);await go(/선수 카드/,'d',10);await p.touchscreen.tap(97,197);await p.waitForTimeout(25);await o.film(d,'n',4);await o.shot(d,'n_end');await go(/^닫기$/,'e',2);await go(/^육성$/,'g',2);await go(/^감독실$/,'h',2);await o.close();}
})();
