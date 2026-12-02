// v221 (R194): 판정 = 승패 · 노랑 = 이기는 조건 — 판정 주전 평균은 장비 제외 · 3년차 둘째 길 = 주전 차 +0 · 승률 .480 · 「숙제가 바꾼 것」 = 맡김 예상 대비 · FA 경쟁 ✗면 노랑 = 경쟁 넘는 조건 · 같은 조건 재전송 막음
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<4;i++){UI.autoDays(7);UI.closeModal();}});
  // 1. 판정(주전 차 · 목표 진행)은 장비를 끼워도 그대로
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const g0=SL.lgGap(ut);const p0=SL.goalProgress().parts[0].text;const sv=[];for(const id of ut.lineup){const q=S.players[id];sv.push([q,(q.eq||[]).slice()]);q.eq=['b_hel','b_glove','b_bat1'].filter(k=>SL.EQUIP[k]);}const g1=SL.lgGap(ut);const e1=Math.round((SL.starterAvg(ut,true)-SL.starterAvg(ut))*10)/10;const p1=SL.goalProgress().parts[0].text;for(const [q,e] of sv)q.eq=e;return {g0,g1,e1,same:p0===p1};});
    r.g0===r.g1&&r.e1>0&&r.same?ok(`장비 9명 → 경기 능력 +${r.e1} · 판정 주전 차 ${r.g0} 그대로`):bad('판정 장비 '+JSON.stringify(r));}
  // 2. 3년차 둘째 길: 주전 차 +0 그리고 승률 .480 — 9위는 승률이 모자라면 미달
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const P=SL.planOf();const sv=S.season;S.season=P.s0+2;const g=SL.planGoal(P,ut);S.season=sv;const rec0=JSON.stringify(ut.rec);const f0=SL.lgGap;const chk=(w,l,rk)=>{ut.rec.w=w;ut.rec.l=l;return SL.goalCheck?SL.goalCheck(g,ut,rk).met:null;};const a=chk(62,82,9),b2=chk(70,74,8),c2=chk(60,84,4);ut.rec=JSON.parse(rec0);return {t:g.text,a,b2,c2,gap:SL.lgGap(ut)};});
    /주전 차 \+0 · 승률 \.480/.test(r.t)&&r.c2===true&&r.a===false?ok(`3년차 「${r.t}」 · 9위 .431 미달 · 4위 달성${r.b2!=null?` · 8위 .486 ${r.b2?'달성(주전 차 '+r.gap+')':'미달(주전 차 '+r.gap+')'}`:''}`):bad('3년차 '+JSON.stringify(r));}
  // 3. FA 경쟁 ✗ → 노랑 = 경쟁 넘는 조건 → 누르면 평가 96 이상
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const ids=Object.keys((S.faM&&S.faM.m)||{}).map(Number).filter(id=>S.players[id]&&!SL.isFgn(S.players[id]));if(!ids.length)return {skip:1};const q=S.players[ids.sort((a,b)=>SL.faM(a).ask.sal-SL.faM(b).ask.sal)[0]];const F=SL.faM(q.id);const B=S.budget;const w0=B.wage,x0=B.xfer;B.wage+=F.ask.sal*3;B.xfer+=F.ask.bonus*3;
      const other=SL.krTeams().find(t=>!t.isUser);const b0=F.bids;F.bids=[{team:other.id,sal:Math.round(F.ask.sal*1.25),yrs:F.ask.yrs,bonus:F.ask.bonus,w:S.week}];UI.openTable(q.id);UI.setF('years',F.ask.yrs);UI.setF('bonus',F.ask.bonus);UI.setF('salary',F.ask.sal);
      const y1=[...document.querySelectorAll('.content button.primary')].map(x=>x.textContent.trim());const bt=[...document.querySelectorAll('.content button.primary')].find(x=>/경쟁 넘는 조건/.test(x.textContent));bt&&bt.click();const y2=[...document.querySelectorAll('.content button.primary')].map(x=>x.textContent.trim());const chk=[...document.querySelectorAll('.content .chk1 span')].map(e=>e.textContent).join(' ');UI.leaveTable&&UI.leaveTable();F.bids=b0;B.wage=w0;B.xfer=x0;return {y1,y2,chk};});
    r.skip?ok('겨울 FA 없음 — 건너뜀'):(r.y1.some(t=>/경쟁 넘는 조건/.test(t))&&r.y2.length===1&&!/경쟁 넘는/.test(r.y2[0])&&!/✗ ② 경쟁/.test(r.chk)?ok(`경쟁 ✗ 노랑 「${r.y1[0]}」 → 「${r.y2[0]}」 · ${r.chk.replace(/\s+/g,' ').slice(0,40)}`):bad('경쟁 노랑 '+JSON.stringify(r)));}
  // 4. 같은 조건 다시 보내기 막음 · 다음 후보 = 단위 +0.5 이상(소스)
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/같은 조건 · 결과 같음/.test(html),b2=/function resNext[\s\S]{0,700}unitGain\(ut,q\)/.test(html);a&&b2?ok('같은 조건 재전송 막음 · 다음 후보 = 단위 오름 +0.5 이상'):bad('소스 '+JSON.stringify({a,b2}));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v221 실패 ${fails}`:'v221 통과');process.exit(fails?1:0);})();
