// 게임 파일을 휴대폰 크기로 열고 저장을 게임의 불러오기(SL.load)로 넣음 — 시안의 「지금」 쪽을 찍을 때 씀
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),zlib=require('zlib');
const ST=n=>zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'state',n+'.json.gz'))).toString();
async function open({state,h=780,dpr=2}){const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:390,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:dpr})).newPage();
  await p.goto('file://'+path.resolve(__dirname,'../../stoveleague.html'));await p.waitForTimeout(500);
  await p.evaluate(j=>{window.__cutTest=1;UI.closeModal();SL.load(j);UI.setTab('home');UI.closeModal();},ST(state));await p.waitForTimeout(3800);
  const o={b,p,close:()=>b.close()};
  o.btns=()=>p.evaluate(()=>{const v=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';const m=document.querySelector('#modal .modal');const R=m&&v(m)?m:document.body;return [...R.querySelectorAll('button,[onclick],select,summary')].filter(v).map(e=>{const r=e.getBoundingClientRect();return {t:(e.innerText||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim().slice(0,60),x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),w:r.width,h:r.height,dis:!!e.disabled};}).filter(o=>o.w>2&&o.h>2&&o.y>0&&o.y<innerHeight);});
  o.btn=async re=>{const L=await o.btns();const b=L.find(x=>re.test(x.t)&&!x.dis);if(!b)throw new Error('단추 없음 '+re+' | '+L.map(x=>x.t.slice(0,12)).join(' / ').slice(0,300));return b;};
  o.tap=async(re,wait=25)=>{const b=await o.btn(re);await p.touchscreen.tap(b.x,b.y);await p.waitForTimeout(wait);console.log('  누름',b.t.slice(0,24),b.x,b.y);return b;};
  o.fin=async()=>{await p.evaluate(()=>document.getAnimations().forEach(a=>{try{a.finish();}catch(e){}}));await p.waitForTimeout(60);};
  // 움직임을 50ms씩: CSS · SVG(SMIL) 시계를 멈추고 옮겨 가며 찍음
  o.film=async(dir,name,n)=>{await p.evaluate(()=>{for(const s of document.querySelectorAll('svg'))try{s.pauseAnimations();}catch(e){}document.getAnimations().forEach(a=>a.pause());});for(let i=0;i<n;i++){await p.evaluate(ms=>{for(const s of document.querySelectorAll('svg'))try{s.setCurrentTime(ms/1000);}catch(e){}document.getAnimations().forEach(a=>{try{const T=a.effect.getComputedTiming();a.currentTime=Math.min(ms,T.iterations===Infinity?ms:T.endTime);}catch(e){}});},i*50);await p.screenshot({path:`${dir}/${name}_${String(i).padStart(2,'0')}.png`});}};
  o.shot=async(dir,name)=>{await o.fin();await p.screenshot({path:`${dir}/${name}.png`});};
  return o;}
module.exports={open,ST};
