# 비교 화면 한 장: 시안마다 가장 잘 견줘지는 순간을 골라 왼쪽(지금) · 오른쪽(시안)을 나란히 — 두 쪽의 시각이 다르면 따로 뽑아 이어 붙임
from PIL import Image,ImageDraw,ImageFont
import sys
O=sys.argv[1];out=sys.argv[2]
font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',40,index=1)
def fr(f,t):
    im=Image.open(O+f);im.seek(min(im.n_frames-1,int(round(t*20))));return im.convert('RGB')
def pair(f,tl,tr):
    a=fr(f,tl)
    if tl!=tr:a.paste(fr(f,tr).crop((540,0,1080,1236)),(540,0))
    return a
ROWS=[('1  한 주 · 평범한 주 — 보기','a/w11.gif',5.55,5.55),('한 주 · 평범한 주 — 이번 주 장면','a/w11.gif',3.5,8.3),('한 주 · 평범한 주 — 받기','a/w11.gif',6.5,12.4),('2  한 주 · 끝내기가 나온 주','b/w151.gif',3.5,7.6),('3  한 이닝','a/inn.gif',5.3,5.3),('4  우승','b/title.gif',10.6,10.6),('5  화면 사이','a/nav.gif',2.05,2.05)]
H=1236+72;s=Image.new('RGB',(1080,H*len(ROWS)),'#1b1d26');d=ImageDraw.Draw(s)
for i,(t,f,tl,tr) in enumerate(ROWS):
    d.text((28,i*H+10),t,font=font,fill='#f2c14e');s.paste(pair(f,tl,tr),(0,i*H+72))
s.save(out,quality=86);print(s.size)
