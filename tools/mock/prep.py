# 시안 그림 준비 → as/ : 흰 테두리 자르기 · 유니폼을 구단 색으로(게임의 sprUrl과 같은 규칙) · 스프라이트 · 엠블럼 · 도트 글꼴
# 쓰임: python3 tools/mock/prep.py [갈무리 글꼴 폴더]   — 글꼴: npm pack galmuri && tar xzf galmuri-*.tgz → package/dist (SIL OFL 1.1)
import colorsys,json,os,shutil,sys
from collections import deque
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));A=os.path.join(H,'../../assets');O=os.path.join(H,'as');os.makedirs(O,exist_ok=True);RED='#b91c1c'
def hx(c):r,g,b=[int(c[i:i+2],16)/255 for i in (1,3,5)];return colorsys.rgb_to_hls(r,g,b)
def paint(px,x,y,l,col):
    th,tl,ts=col;q=colorsys.hls_to_rgb(th,max(.06,min(.92,l*(tl/.42))),max(ts,.35));a=px[x,y][3] if len(px[x,y])>3 else 255;px[x,y]=tuple(round(v*255) for v in q)+(a,)
def rc(p,c,away=False):   # 파란 모자 · 소매 → 구단 색, away: 흰 옷을 회색으로(원정)
    im=Image.open(p).convert('RGBA');px=im.load();col=hx(c)
    for y in range(im.height):
        for x in range(im.width):
            q=px[x,y]
            if q[3]<100:continue
            h,l,s=colorsys.rgb_to_hls(*[v/255 for v in q[:3]])
            if .53<h<.72 and s>.35 and l>.12:paint(px,x,y,l,col)
            elif away and l>.62 and s<.75 and not .02<h<.13:px[x,y]=(int(q[0]*.66),int(q[1]*.69),int(q[2]*.76),q[3])
    return im
def cut(n):   # 그림 가장자리 흰 줄 자르기
    im=Image.open(f'{A}/art/{n}.png').convert('RGB');w,h=im.size;wh=lambda y:sum(min(im.getpixel((x,y)))>200 for x in range(w))/w
    top=max([y+1 for y in range(6) if wh(y)>.5] or [0]);bot=next((y for y in range(h-16,h) if wh(y)>.3),h);wv=lambda x:sum(min(im.getpixel((x,y)))>200 for y in range(top,bot))/(bot-top)
    l=max([x+1 for x in range(5) if wv(x)>.5] or [0]);r=min([x for x in range(w-5,w) if wv(x)>.5] or [w]);return im.crop((l,top,r,bot))
def team(im,box,boxes,c=RED,big=120):   # 큰 그림 속 유니폼만: 하늘처럼 넓게 이어진 파랑은 두고 작은 덩어리만, boxes = 하늘과 붙은 모자 · 팔
    im=im.convert('RGBA');px=im.load();W,Hh=im.size;col=hx(c);C={}
    for y in range(Hh):
        for x in range(W):
            h,l,s=colorsys.rgb_to_hls(*[v/255 for v in px[x,y][:3]])
            if .55<h<.68 and s>.45 and .2<l<.72:C[(x,y)]=l
    seen=set()
    for k in list(C):
        if k in seen:continue
        q=deque([k]);seen.add(k);m=[]
        while q:
            x,y=q.popleft();m.append((x,y))
            for d in ((1,0),(-1,0),(0,1),(0,-1)):
                n=(x+d[0],y+d[1])
                if n in C and n not in seen:seen.add(n);q.append(n)
        if len(m)<=big:
            for x,y in m:
                if box(x,y):paint(px,x,y,C[(x,y)],col)
    for x0,y0,x1,y1 in boxes:
        for y in range(y0,y1):
            for x in range(x0,x1):
                h,l,s=colorsys.rgb_to_hls(*[v/255 for v in px[x,y][:3]])
                if .52<h<.70 and s>.4 and l>.27:paint(px,x,y,l,col)
    return im.convert('RGB')
for n in ['park_night','recap']:cut(n).save(f'{O}/{n}.png')
team(cut('walkoff'),lambda x,y:50<=y<97 or (106<=x<=140 and y>=24),[(112,19,121,33),(203,46,214,56),(168,46,180,55),(140,42,150,52),(106,44,116,52)]).save(f'{O}/walkoff_r.png')
team(cut('champ'),lambda x,y:52<=x<=184 and y>=28,[(108,28,121,37)]).save(f'{O}/champ_r.png')
g=cut('grow').convert('RGBA');px=g.load();col=hx(RED)   # 훈련 그림은 타자 한 명
for y in range(48,99):
    for x in range(112,153):
        h,l,s=colorsys.rgb_to_hls(*[v/255 for v in px[x,y][:3]])
        if .53<h<.72 and s>.25 and l>.08:paint(px,x,y,l,col)
g.convert('RGB').save(f'{O}/grow_r.png')
S=A+'/sprites/'
for n in ['bat-8','run-4','pit_o-7','fld-1','fld_f-5']:rc(S+n+'.png',RED).save(f'{O}/{n}_r.png')
rc(S+'fld_g-5.png',RED).save(f'{O}/fld_g_r.png')
for t,c in {'dg':'#ea580c','cw':'#4338ca','dj':'#ca8a04','ic':'#0f766e','sw':'#475569','ms':'#b45309','bs':'#0e7490'}.items():
    for n in ['pit_o-7','fld-1','fld_f-5']:rc(S+n+'.png',c).save(f'{O}/{n}_{t}.png')
rc(S+'bat-8.png','#dc2626',True).save(f'{O}/bat_gj.png');rc(S+'run-4.png','#dc2626',True).save(f'{O}/run_gj.png')
E=json.load(open(A+'/emblems/index.json'))
for t,k in {'서울 피닉스':'px','대구 블레이즈':'dg','창원 스톰':'cw','대전 썬더스':'dj','인천 세일러스':'ic','수원 울브스':'sw','서울 머스탱스':'ms','부산 돌핀스':'bs','광주 레드폭스':'gj','서울 콘도르스':'cd'}.items():shutil.copy(f'{A}/emblems/{E[t]}.png',f'{O}/e_{k}.png')
# 얼굴 겹침을 고친 것으로 침: 고지환 · 서기범만 다른 그림
rc(A+'/portraits/ea-young-10.png',RED).save(f'{O}/f_435.png');rc(A+'/portraits/ea-mid-08.png',RED).save(f'{O}/f_432.png')
for n in ['train','grow','farm','winter','equip']:shutil.copy(f'{A}/art/hub_{n}.png',f'{O}/hub_{n}.png')
if len(sys.argv)>1:
    for n in ['Galmuri11.woff2','Galmuri11-Bold.woff2']:shutil.copy(os.path.join(sys.argv[1],n),O)
print('as/',len(os.listdir(O)))
