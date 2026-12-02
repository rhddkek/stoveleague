// v241 (R214): 언더독 한 방 · 숫자 맞추기 — 언더독 기회(직접 보기) = 한 방 장비(컨택 · 파워) 타자가 있는 날만 · 「막힘」은 경기 끝 한 줄 · 장비 숙제는 한 방 장비 먼저 · 결산 「성장 덤 누적 주전 평균 +n」(승 환산 안 함) · 남는 현금 기준 = 연봉 예산 2시즌치 + 200억 · 해외 공식 제안 이적료 ≤ 계약 총액
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');let fails=0;const bad=m=>{fails++;console.log('  FAIL:',m);};const ok=m=>console.log('  OK',m);
const F='file://'+path.resolve(__dirname,'../stoveleague.html');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,160)));
  await p.goto(F);await p.waitForTimeout(600);
  await p.evaluate(()=>{UI.setSeed(24680);UI.pickLg('KR');UI.newGame();UI.tutSkip&&UI.tutSkip();UI.closeModal();for(let i=0;i<2;i++){UI.autoDays(7);UI.closeModal();}});await p.waitForTimeout(300);
  // 1. 언더독 기회: 헬멧만 낀 약한 타자 → 없음 · 컨택 배트 → 있음
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();for(let k=0;k<5&&!SL.userGameToday();k++){UI.autoDays(1);UI.closeModal();}const gi=S.schedule.findIndex(g=>!g.res&&g.day>=S.day&&(g.home===ut.id||g.away===ut.id));const M=SL.preMatch(gi);const sp=S.players[M.op.sp.pid];for(const k in sp.attrs)sp.attrs[k]=Math.min(99,sp.attrs[k]+25);
      for(const id of ut.lineup){const q=S.players[id];if(q)q.eq=[];}const B=ut.lineup.map(id=>S.players[id]).sort((a,b)=>SL.calcOvr(a)-SL.calcOvr(b))[0];const hk=Object.keys(SL.EQUIP).find(k=>{const f=SL.EQUIP[k].fx;return f.eye>0&&!(f.power>0)&&!(f.contact>0);});const ck=Object.keys(SL.EQUIP).find(k=>SL.EQUIP[k].fx.contact>0);
      B.eq=[hk];const a=!!UI.udChance();B.eq=[ck];const b2=!!UI.udChance();B.eq=[];return {hk,ck,a,b2};});
    !r.a&&r.b2?ok(`언더독 기회: 헬멧(${r.hk})만 → 없음 · 배트(${r.ck}) → 있음`):bad('언더독 기회 '+JSON.stringify(r));}
  // 2. 해외 공식 제안 이적료 ≤ 계약 총액(여러 선수)
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const out=[];const n0=S.market.offers.length;const os=Object.values(S.teams).filter(t=>t.league==='US'||t.league==='JP');for(const id of ut.roster){const q=S.players[id];if(!q||SL.calcOvr(q)<60)continue;const t=os[out.length%os.length];const c0=t.cash;t.cash=Math.max(c0,SL.calcValue?SL.calcValue(q)*5:9e9);const i0=q.interest;q.interest={team:t.id};S.market.attempts={};const o=SL.makeOverseasOffer(q);q.interest=i0;t.cash=c0;if(o)out.push({fee:o.fee,tot:o.salary*o.years,lg:t.league});if(out.length>=6)break;}S.market.offers=S.market.offers.slice(0,n0);return out;});
    r.length&&r.every(x=>x.fee<=x.tot)?ok(`해외 공식 제안 ${r.length}건 · 이적료 ≤ 계약 총액 (예 ${r[0].fee} ≤ ${r[0].tot})`):bad('해외 제안 '+JSON.stringify(r));}
  // 3. 소스: 막힘 경기 끝 한 줄 · 장비 숙제 한 방 먼저 · 성장 덤 누적 · 남는 현금 기준 400,000
  {const html=fs.readFileSync(path.resolve(__dirname,'../stoveleague.html'),'utf8');const a=/if\(k\|\|good\)toast\(/.test(html)&&/언더독 타석 \$\{R\.pa\} · 성공 \$\{R\.ok\}/.test(html),b2=/\(bigK\(b\.k\)-bigK\(a\.k\)\)/.test(html),c2=/성장 덤 누적 주전 평균 \+\$\{W3\.gap\}/.test(html)&&!/재건 누적 \+\$\{W3\.w\}승/.test(html),d2=/ut\.cash>=400000\*k\+\(B\?B\.wage\*2:0\)/.test(html);
    a&&b2&&c2&&d2?ok('막힘 = 경기 끝 한 줄 · 한 방 장비 숙제 먼저 · 성장 덤 누적(주전 평균) · 남는 현금 기준 = 연봉 예산 2시즌치 + 200억'):bad('소스 '+JSON.stringify({a,b2,c2,d2}));}
  // 4. 남는 현금: 현금 = 연봉 예산 2시즌치 + 250억이면 할 일이 뜸(겨울 1주)
  {const r=await p.evaluate(()=>{const S=SL.state();for(let i=0;i<10&&S.phase==='season';i++)SL.testCmd('endSeason');UI.closeModal();const ut=SL.userTeam();const B=SL.budget();const c0=ut.cash;ut.cash=(B?B.wage*2:0)+500000;S.invSeen=null;const has=UI.todoItems().some(x=>x.k==='cash');ut.cash=c0;return {has,wk:S.week};});
    r.has?ok(`겨울 ${r.wk}주 · 현금 연봉 예산 2시즌치 + 250억 → 「남는 현금」 할 일`):bad('남는 현금 '+JSON.stringify(r));}
  // 5. 남는 현금 창: 노랑 = 추천 증설 한 번 → 그 뒤 노랑 「다음 할 일 ▶」/「닫기」 · 투자 화면 ›는 테두리 · 할 일 사라짐
  {const r=await p.evaluate(()=>{const S=SL.state();const ut=SL.userTeam();const B=SL.budget();ut.cash=(B?B.wage*2:0)+600000;S.invSeen=null;S.cashDid=null;const it=UI.todoItems().find(x=>x.k==='cash');UI.cashUse();const Y=()=>[...document.querySelectorAll('#modal button.primary')].map(b=>b.innerText.trim());const y0=Y();const gh=[...document.querySelectorAll('#modal .shbar button.ghost')].map(b=>b.innerText.trim());const lv0=ut.fac.train,c0=ut.cash;document.querySelector('#modal .shbar button.primary').click();const y1=Y();const gone=!UI.todoItems().some(x=>x.k==='cash');UI.closeModal();return {on:it&&it.on,y0,gh,y1,lv:[lv0,ut.fac.train],dc:c0-ut.cash,gone};});
    r.on==='UI.cashUse()'&&r.y0.length===1&&/^훈련장 Lv\.\d · /.test(r.y0[0])&&r.gh.includes('투자 화면 ›')&&r.lv[1]===r.lv[0]+1&&r.dc>0&&r.y1.length===1&&/다음 할 일|닫기/.test(r.y1[0])&&r.gone?ok(`남는 현금 창 노랑 「${r.y0[0]}」 → 훈련장 Lv ${r.lv.join('→')} · 뒤 노랑 「${r.y1[0]}」 · 할 일 사라짐`):bad('남는 현금 창 '+JSON.stringify(r));}
  errs.length?bad('페이지 오류 '+errs.slice(0,3).join(' | ')):ok('페이지 오류 0');
  await b.close();console.log(fails?`v241 실패 ${fails}`:'v241 통과');process.exit(fails?1:0);})();
