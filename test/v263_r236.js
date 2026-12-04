// v263 (R236 — 평가봇 v260 · v262): 재건 해 1위 · 우승이면 재건 조기 끝 · 숙제 숫자는 화면을 그리기 전에 셈(창 = 감독실) · 보류 재계약 한 해 인상 상한(× 2)
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(23);UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();window.__cutTest=0;for(let i=0;i<20;i++)SL.playDayAuto();});
  // 1. 숙제 숫자: 숙제를 다른 길로 끝내도(직접 함수) 화면을 그리면 바로 셈 — 감독실 줄 「숙제 n/m」 = 완료 줄
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();UI.rebuildNow&&UI.rebuildNow();const H=S.hw;if(!H)return {none:'hw'};const keep=JSON.stringify(H);
      const q=ut.roster.map(id=>S.players[id]).find(x=>x&&x.age<=25&&!x.resFocus&&!ut.entry.includes(x.id));if(!q){return {none:'farm'};}
      H.cur={key:'farm'+q.id,kind:'farm',pid:q.id,t:'이번 주 숙제 · 2군 집중',wk:Math.floor(S.day/7)};const d0=H.done;
      const e=SL.setResFocus(q.id,true);if(e){Object.assign(H,JSON.parse(keep));return {none:'setResFocus '+e};}
      const d1=H.done;UI.go('home');const d2=H.done;const t=document.body.innerText.replace(/\s+/g,' ');const m=t.match(/숙제 (\d+)\/(\d+)/);
      SL.setResFocus(q.id,false);Object.assign(H,JSON.parse(keep));return {d0,d1,d2,line:m&&m[0],set:H.set};});
    r.none?ok('(대상 없음 — '+r.none+')'):r.d1===r.d0&&r.d2===r.d0+1&&(!r.line||r.line===`숙제 ${r.d2}/${r.line.split('/')[1]}`)?ok(`화면 밖에서 끝낸 숙제 → 그릴 때 셈 ${r.d0} → ${r.d2}${r.line?` · 감독실 「${r.line}」`:''}`):bad('숙제 셈 '+JSON.stringify(r));}
  // 2. 보류 재계약(FA 전) 요구 = 지난 연봉 × 2까지 · 최저 연봉 선수는 최저 × 4까지
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).filter(x=>x&&x.contract).sort((a,b)=>SL.salaryFor(b)-SL.salaryFor(a))[0];const keep=q.contract.salary;
      q.contract.salary=Math.round(SL.salaryFor(q)/5);const d=SL.resvDemand(q,'KR','renew');const cap=SL.resvCap(q);const prev=q.contract.salary;q.contract.salary=keep;return {d,cap,prev,full:SL.salaryFor(q),name:q.name};});
    r.d<=r.cap&&r.cap<=Math.max(r.prev*2,2640)+10&&r.d<r.full*0.95?ok(`${r.name}: 지난 연봉 ${r.prev} · 시장 ${r.full} → 보류 요구 ${r.d}(상한 ${r.cap})`):bad('보류 상한 '+JSON.stringify(r));}
  // 3. 재건 해 1위 · 우승 → 재건 조기 끝(다음 시즌 일반 목표) · 결산 「재건 조기 끝」 · 사다리 끝
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const P=SL.planOf(ut);if(!P)return {none:1};const keep=JSON.stringify(P);const ls=S.lastSummary;
      S.lastSummary={s:S.season,ps:'champ'};const n0=S.news.length;const res=SL.planSeasonEnd(S.season,true,1,false);const out={early:P.early,yrs:P.yrs,yrs0:P.yrs0,news:S.news.map(x=>x.t||x.text||x.msg||JSON.stringify(x)).filter(x=>/재건 1\/3년/.test(x)).join(' | ')};
      S.lastSummary=ls;Object.keys(P).forEach(k=>delete P[k]);Object.assign(P,JSON.parse(keep));return out;});
    r.none?ok('(재건 계약 없음 — 건너뜀)'):r.early&&r.yrs===1&&r.yrs0===3&&/재건 조기 끝/.test(r.news)?ok(`1년차 우승 → 재건 조기 끝 · 계약 ${r.yrs0} → ${r.yrs}년 · 소식 「${r.news.slice(0,70)}」`):bad('조기 끝 '+JSON.stringify(r));}
  // 4. 해외 공식 제안 = 외국인만(자국 선수는 진출 요청으로) · 겨울 먼저 제안 후보 = 주전 · 키운 선수 · 거절한 선수 밖
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const us=Object.values(S.teams).find(t=>t.league==='US'&&!t.isUser);const c0=us.cash;us.cash=9e9;const n0=S.market.offers.length;const out={dom:0,domN:0,fgn:0,fgnN:0};
      for(const id of ut.roster){const q=S.players[id];if(!q||SL.calcOvr(q)<50)continue;const i0=q.interest,o0=q.offNo;q.offNo=null;q.interest={team:us.id,lg:'US',stage:3};S.market.attempts={};const o=SL.makeOverseasOffer(q);q.interest=i0;q.offNo=o0;const f=SL.isFgnIn(q,'KR');if(f){out.fgnN++;if(o)out.fgn++;}else{out.domN++;if(o)out.dom++;}}
      S.market.offers=S.market.offers.slice(0,n0);us.cash=c0;return out;});
    r.dom===0&&r.domN>0&&(r.fgnN===0||r.fgn>0)?ok(`해외 공식 제안 · 자국 선수 ${r.domN}명 0건 · 외국인 ${r.fgnN}명 ${r.fgn}건`):bad('해외 제안 대상 '+JSON.stringify(r));}
  {const c2=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8'),u1=fs.readFileSync(path.resolve(__dirname,'../src/ui.js'),'utf8');
    const k={w:/!core\.has\(p\.id\)&&!p\.fr&&!grownKeep\(p,ut\)&&!\(p\.offNo&&p\.offNo\.s===S\.season\)/.test(c2)&&/'wbuy:'\+t\.id/.test(c2),k:/p\.age<=27&&\(p\.pot\|\|0\)>=SL\.levelOf\(ut\)\)return \{keep:true,why:'현금 넉넉 · 젊은 유망주'\}/.test(u1)};
    Object.values(k).every(Boolean)?ok('겨울 먼저 제안 = 주전 · 프랜차이즈 · 키운 선수 · 거절한 선수 밖 · 같은 구단 한 겨울 한 번 · 현금 넉넉 거절 = 27세 이하 유망주만'):bad('제안 소스 '+JSON.stringify(k));}
  // 5. 보류 선수 연봉은 마감 때 정해질 값으로 미리 셈(겨울 4 → 5주 연봉 여유 급락 없음)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const q=ut.roster.map(id=>S.players[id]).find(x=>x&&x.contract&&!(S.pendingFA||[]).includes(x.id));const keep=JSON.stringify({c:q.contract,r:S.resv});const ph=S.phase;S.phase='offseason';
      const w0=SL.budgetInfo().wageLeft;S.resv=S.resv||{};const prev=q.contract.salary;S.resv[q.id]={kind:"renew",dem:prev*2,off:Math.round(prev*1.5/10)*10,prev,s:S.season};const pv=SL.resvPreview(q.id);const w1=SL.budgetInfo().wageLeft;const d=SL.resvDecide(q.id);const sal=q.contract.salary;
      const k=JSON.parse(keep);q.contract=k.c;S.resv=k.r;S.phase=ph;return {w0,w1,pv,prev,sal};});
    r.pv===r.sal&&r.pv>r.prev&&Math.abs((r.w0-r.w1)-(r.pv-r.prev))<=1?ok(`보류 미리 보기 ${r.prev} → ${r.pv} = 마감 결과 ${r.sal} · 연봉 여유 미리 −${r.w0-r.w1}`):bad('보류 미리 보기 '+JSON.stringify(r));}
  {const u=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8');
    const k={obs:/function hwNowT\(x\)/.test(u)&&/관찰 \$\{\(S\.draftWatch\|\|\[\]\)\.length\}\/5/.test(u),eq2:/\(\(S\.hwEq\|\|\{\}\)\[b\.p\.id\]\|\|0\)<2/.test(u),os:/if\(x\.src==='os'\)\{const c=SL\.fgnCost\(p\);if\(SL\.fgnBlock/.test(u),fill:/빈자리 \$\{esc\(SL\.UNIT_KO\[k\]/.test(u),ord:/kh\(a\)-kh\(b\)/.test(u),post:/\(p\.postNoN\|\|0\)>=2\);/.test(u),skip:/S\.bSkip\.ids\.includes\(x\.p\.id\)\)&&canBuy\(x\)/.test(u)&&/A\.pcSkip=function\(pid\)/.test(u)};
    Object.values(k).every(Boolean)?ok('관찰 완료 칸 지금 값 · 같은 선수 장비 숙제 2번까지 · 자리 막힌 해외 외국인 보강 밖 · 빈자리 = 떠난 자리 단위 · 숙제 종류 순서 시즌마다'):bad('소스2 '+JSON.stringify(k));}
  {const r=await p.evaluate(()=>{const q={postNoN:0,morale:60};const a=[SL.postNoCost(q,1),SL.postNoCost(q,2),SL.postNoCost(q,3),SL.postNoCost(q,4)];return a;});
    JSON.stringify(r)==='[12,6,3,3]'?ok('진출 요청 거절 사기 감소 12 → 6 → 3 · 세 번째 요청은 노랑 허락'):bad('거절 사기 '+JSON.stringify(r));}
  // 6. 소스: 재건 조기 끝 · hwSync가 render 앞 · 보류 협상 요구 상한
  {const c2=fs.readFileSync(path.resolve(__dirname,'../src/core_c.js'),'utf8'),u=fs.readFileSync(path.resolve(__dirname,'../src/ui2.js'),'utf8'),a=fs.readFileSync(path.resolve(__dirname,'../src/core_a.js'),'utf8');
    const k={early:/P\.early=\{y,s,why/.test(c2),sync:/hwSync\(\);renderBase\(\)/.test(u),neg:/S\.resv\[pid\]\.kind==='renew'\)dem=Math\.min\(dem,resvCap\(p\)\)/.test(c2),up:/RESV_UP:2/.test(a),lad:/P\.early\)return/.test(u),vs:/function ladderVs\(P,y,rank\)/.test(u)&&/ladderVs\(P,r\.y,r\.rank\)/.test(u),css:/-webkit-line-clamp:2/.test(fs.readFileSync(path.resolve(__dirname,'../src/unslop.css'),'utf8'))};
    Object.values(k).every(Boolean)?ok('재건 조기 끝 · 숙제 셈 render 앞 · 보류 협상 상한 · RESV_UP 2 · 사다리 · 결산 사다리 대비 · 겨울 줄 두 줄'):bad('소스 '+JSON.stringify(k));}
  errs.length?bad('페이지 오류 '+errs.join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v263 실패 ${fails}`:'v263 통과');process.exit(fails?1:0);})();
