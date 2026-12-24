// 비교 시안 공용 — 시각 t(초) 하나로 화면 전체가 정해지게 만든 조각들
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),seg=(t,a,b)=>cl((t-a)/(b-a)),lerp=(a,b,x)=>a+(b-a)*x;
const eo=x=>1-Math.pow(1-x,3),ei=x=>x*x*x,eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const back=x=>x<=0?0:x>=1?1:1+2.70158*Math.pow(x-1,3)+1.70158*Math.pow(x-1,2);
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const IM={};
async function loadImg(m){await Promise.all(Object.entries(m).map(async([k,u])=>{const i=new Image();i.src=u;await i.decode();IM[k]=i;}));}
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const A='../as/';
const BASE={park:A+'park_night.png',walk:A+'walkoff_r.png',champ:A+'champ_r.png',grow:A+'grow_r.png',recap:A+'recap.png',bat:A+'bat-8_r.png',run:A+'run-4_r.png',
  pit_ic:A+'pit_o-7_ic.png',fld_ic:A+'fld-1_ic.png',ff_ic:A+'fld_f-5_ic.png',pit_dg:A+'pit_o-7_dg.png',fld_dg:A+'fld-1_dg.png',ff_dg:A+'fld_f-5_dg.png',
  pit_px:A+'pit_o-7_r.png',fld_px:A+'fld-1_r.png',ff_px:A+'fld_f-5_r.png',px:A+'e_px.png',dg:A+'e_dg.png',cw:A+'e_cw.png',dj:A+'e_dj.png',ic:A+'e_ic.png',sw:A+'e_sw.png',ms:A+'e_ms.png',bs:A+'e_bs.png',gj:A+'e_gj.png',cd:A+'e_cd.png'};
// 화면 위 그림판: 390 × 552, 그림 한 점이 그대로 보이게 확대만
class Stage{constructor(cv){this.cv=cv;cv.width=780;cv.height=1104;this.x=cv.getContext('2d');}
  begin(){const x=this.x;x.setTransform(2,0,0,2,0,0);x.imageSmoothingEnabled=false;x.globalAlpha=1;x.clearRect(0,0,390,552);}
  // 구장(홈플레이트 뒤에서 본 그림). sc 확대 · cx 가운데 열 · oy 위아래 밀기(그림 점)
  park(sc,cx,oy){const x=this.x,i=IM.park;this.v={sc,cx,oy};x.fillStyle='#0b1a44';x.fillRect(0,0,390,552);const Y=oy*sc;if(Y>0){const g=x.createLinearGradient(0,0,0,Y);g.addColorStop(0,'#081133');g.addColorStop(1,'#0c1c4c');x.fillStyle=g;x.fillRect(0,0,390,Y+1);for(let k=0;k<26;k++){x.fillStyle='rgba(255,255,255,'+(.25+.5*rnd(k+9)).toFixed(2)+')';x.fillRect(Math.floor(rnd(k)*195)*2,Math.floor(rnd(k+50)*Y/2)*2,2,2);}}
    x.drawImage(i,0,0,i.width,i.height,(0-cx)*sc+195,Y,i.width*sc,i.height*sc);}
  P(ax,ay){const v=this.v;return [(ax-v.cx)*v.sc+195,(ay+v.oy)*v.sc];}
  // 가로로 이은 64칸 그림 한 장. 발 자리 기준, size = 구장 그림 점 단위 키
  spr(k,f,ax,ay,size,o={}){const x=this.x,[X,Y]=this.P(ax,ay),S=size*this.v.sc;x.save();if(o.a!=null)x.globalAlpha=o.a;x.translate(X,Y);if(o.flip)x.scale(-1,1);x.drawImage(IM[k],f*64,0,64,64,-S/2,-S*.95,S,S);x.restore();}
  shadow(ax,ay,w){const x=this.x,[X,Y]=this.P(ax,ay);x.fillStyle='rgba(4,10,24,.35)';x.beginPath();x.ellipse(X,Y,w*this.v.sc,w*.28*this.v.sc,0,0,7);x.fill();}
  ball(ax,ay,r,a=1){const x=this.x,[X,Y]=this.P(ax,ay),R=r*this.v.sc;x.save();x.globalAlpha=a;x.fillStyle='#0c1230';x.beginPath();x.arc(X,Y,R+1.2,0,7);x.fill();x.fillStyle='#fffdf4';x.beginPath();x.arc(X,Y,R,0,7);x.fill();if(R>4){x.strokeStyle='#d8402f';x.lineWidth=Math.max(1,R*.16);x.beginPath();x.arc(X-R*.95,Y,R*.75,-.75,.75);x.stroke();x.beginPath();x.arc(X+R*.95,Y,R*.75,Math.PI-.75,Math.PI+.75);x.stroke();}x.restore();}
  text(s,X,Y,px,col,o={}){const x=this.x;x.save();x.globalAlpha=o.a==null?1:o.a;x.font=px+'px '+(o.b?'GalB':'Gal');x.textAlign=o.al||'center';x.textBaseline='alphabetic';const d=o.d==null?Math.max(2,Math.round(px/11)):o.d;if(d){x.fillStyle=o.sh||'#0a1029';for(const [a,b] of [[-d,0],[d,0],[0,-d],[0,d],[-d,-d],[d,-d],[-d,d],[d,d],[0,d*2],[d,d*2],[-d,d*2]])x.fillText(s,X+a,Y+b);}x.fillStyle=col;x.fillText(s,X,Y);x.restore();}
  // 그림 속 전광판(구장 그림의 빈 판)에 쓰기
  board(top,l,sc1,sc2,r,a=1){const v=this.v,x=this.x,[X,Y]=this.P(122.3,43),k=v.sc/1.7;x.save();x.globalAlpha=a;x.font=11*k+'px Gal';x.textAlign='center';x.fillStyle='#ffca3a';if(top)x.fillText(top,X,Y-5.2*v.sc);x.fillStyle='#fff';x.font=(top?17:20)*k+'px Gal';x.fillText(sc1+' : '+sc2,X,Y+(top?9.6:6.6)*v.sc);const e=13*v.sc,ey=Y+(top?3.2:0)*v.sc-e/2+(top?1.2*v.sc:0);x.imageSmoothingEnabled=true;if(l)x.drawImage(IM[l],X-29*v.sc,ey,e,e);if(r)x.drawImage(IM[r],X+16*v.sc,ey,e,e);x.imageSmoothingEnabled=false;x.restore();}
  // 밑에 붙는 그림(끝내기 · 우승) — 위쪽 빈 밤하늘은 이어 칠함
  scene(k,sc,cx,bottom,a=1,skyc='#0d1b49'){const x=this.x,i=IM[k];x.save();x.globalAlpha=a;const h=i.height*sc,y=bottom-h;if(y>0){const g=x.createLinearGradient(0,0,0,y);g.addColorStop(0,'#081133');g.addColorStop(1,skyc);x.fillStyle=g;x.fillRect(0,0,390,y+1);}x.drawImage(i,(0-cx)*sc+195,y,i.width*sc,h);if(y>0){const g=x.createLinearGradient(0,y,0,y+26);g.addColorStop(0,skyc);g.addColorStop(1,'rgba(13,27,73,0)');x.fillStyle=g;x.fillRect(0,y-1,390,27);}x.restore();}
  confetti(t,n=70,H=552,a=1){const x=this.x,C=['#ffca3a','#fff3cf','#ff6b57','#6bdc95','#7db8ff'];for(let k=0;k<n;k++){const sp=70+110*rnd(k+3),y=((rnd(k+20)*H+sp*t)%(H+30))-15,X=rnd(k)*390+Math.sin(t*2.6+k)*9,w=3+Math.round(rnd(k+7)*3);x.globalAlpha=a*(.75+.25*rnd(k));x.fillStyle=C[k%5];x.fillRect(Math.round(X/2)*2,Math.round(y/2)*2,w,Math.abs(Math.cos(t*5+k))>.45?w:2);}x.globalAlpha=1;}
  // 관중석 카메라 불빛
  crowd(t,a=1){const x=this.x;for(let k=0;k<46;k++){const ph=(t*3.1+rnd(k)*4)%1.6;if(ph>.16)continue;const L=k%2;const ax=L?rnd(k+5)*62:185+rnd(k+5)*60,ay=48+rnd(k+8)*24+(L?(62-ax)*-.05:0);const [X,Y]=this.P(ax,ay);x.globalAlpha=a;x.fillStyle='#fff';x.fillRect(X-2,Y-2,4,4);x.globalAlpha=a*.5;x.fillRect(X-5,Y-1,10,2);x.fillRect(X-1,Y-5,2,10);}x.globalAlpha=1;}
}
// 수비 여섯(가운데 줄 · 외야) — look: 타구를 올려다보는 정도 0~1
Stage.prototype.defense=function(k,look=0,w=.5){const F=(ax,ay,s)=>{this.shadow(ax,ay+.4,s*.2);const up=look>0&&this['up']===ax;this.spr(up?'ff_'+k:'fld_'+k,up?Math.min(4,Math.floor(look*7)):0,ax,ay,s);};F(122,86,15);F(80,88,15);F(166,88,15);F(97,103,22);F(149,103,22);};
Stage.prototype.pitcher=function(k,f,s=30){this.shadow(122.5,118,5);this.spr('pit_'+k,f,122.5,118.5,s);};
// 맞은 공: u 0~1, 끝나는 자리(x1,y1)
Stage.prototype.flight=function(u,x1,y1,x0=127,y0=142){const B=v=>[lerp(x0,x1,v),y0*(1-v)*(1-v)+2*(1-v)*v*-150+y1*v*v,lerp(2.3,.95,Math.min(1,v*1.3))];const x=this.x;for(let i=11;i>0;i--){const v=u-i*.015;if(v<=0)continue;const [a,b,r]=B(v),[X,Y]=this.P(a,b);x.globalAlpha=.6*(1-i/12);x.fillStyle='#ffe7a0';x.beginPath();x.arc(X,Y,r*this.v.sc*(1-i*.075),0,7);x.fill();}x.globalAlpha=1;const [a,b,r]=B(u);this.ball(a,b,r);};
Stage.prototype.star=function(ax,ay,u,n=8){const [X,Y]=this.P(ax,ay),x=this.x;x.fillStyle='#fff';for(let i=0;i<n;i++){x.save();x.translate(X,Y);x.rotate(i*2*Math.PI/n);x.fillRect(10,-3,26*(1-u)+8,6);x.restore();}};
Stage.prototype.burst=function(ax,ay,u){const [X,Y]=this.P(ax,ay),x=this.x;x.fillStyle='#fff3cf';for(let i=0;i<12;i++){x.save();x.translate(X,Y);x.rotate(i*Math.PI/6);x.globalAlpha=1-u;x.fillRect(8+30*u,-2.5,16,5);x.restore();}x.globalAlpha=.35*cl(1-u*2.3);x.fillStyle='#fff';x.fillRect(0,0,390,552);x.globalAlpha=1;};
Stage.prototype.plate=function(h,w,a){if(a<=0)return;const x=this.x;x.save();x.globalAlpha=a;x.fillStyle='rgba(10,16,41,.84)';x.beginPath();x.roundRect(7,h-81,w,74,20);x.fill();x.restore();};
Stage.prototype.shade=function(h,fh,a){const x=this.x,g=x.createLinearGradient(0,h-fh,0,h);g.addColorStop(0,'rgba(10,16,41,0)');g.addColorStop(1,`rgba(10,16,41,${a.toFixed(2)})`);x.fillStyle=g;x.fillRect(0,h-fh,390,fh);};
// 주자: 길 위의 점 a→b를 u만큼
const BS={h:[122,158],1:[221,111],2:[122,91],3:[23,111]};
Stage.prototype.runner=function(a,b,u,t,s=27){const A0=BS[a],B0=BS[b],ax=lerp(A0[0],B0[0],u),ay=lerp(A0[1],B0[1],u);this.shadow(ax,ay+.6,s*.17);const mv=u>0&&u<1;this.spr('run',mv?Math.floor(t*12)%4:3,ax,ay+1,s,{flip:B0[0]<A0[0]});};
const face=id=>`<img src="${A}f_${id}.png">`,emb=k=>`<img src="${A}e_${k}.png">`;
function css(e,o){for(const k in o)e.style[k]=o[k];}
const show=(e,a,tx=0,ty=0,s=1)=>{e.style.opacity=a;e.style.visibility=a<=.003?'hidden':'visible';e.style.transform=`translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${s.toFixed(4)})`;};
// 누름 표시: 누르기 .35초 전에 나타나 누를 때 작아졌다 사라짐
function tapAt(e,t,T,x,y){let on=0,s=1;for(let i=0;i<T.length;i++){const [a,X,Y]=T[i];if(t>a-.42&&t<a+.3){const u=seg(t,a-.42,a-.12),d=seg(t,a,a+.3);on=u*(1-d);s=t<a-.08?1.25-.25*eo(u):t<a+.06?.78:.78+.5*eo(d);e.style.left=x+X+'px';e.style.top=y+Y+'px';}}e.style.opacity=on;e.style.transform=`scale(${s})`;}
function navHtml(){return NAV.map((x,i)=>`<div class="${i?'':'on'}">${x.svg}${x.t}</div>`).join('');}
