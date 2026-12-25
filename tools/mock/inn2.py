# 둘째 시안 「한 이닝」: P2/(지금 게임의 타석 진행) → R2/(오른쪽에 틀 장면) + g/inn2.js(시간표)
#  바꾼 것은 둘뿐: ① 단추는 「이닝 끝까지」 그대로(한 번 누름) ② 점수 · 결과 줄 · 다음 타자는 타구가 떨어진 뒤에 바뀜(그 전까지는 앞 타석 화면에 구장 그림만 새로)
import json,os,shutil
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));P=H+'/P2/';R=H+'/R2/';shutil.rmtree(R,ignore_errors=True);os.makedirs(R)
PA=json.load(open(P+'pa.json'));S=2
FLD=(13*S,int(103.5*S),(13+364)*S,int((103.5+280)*S));FBT=(17*S,338*S,119*S,380*S);FZ=(316*S,254*S,374*S,342*S)
def ytop(im):   # 노란 큰 단추의 윗줄
    px=im.load()
    for y in range(900,1400):
        r,g,b=px[200,y][:3]
        if r>220 and 170<g<215 and b<110:return y
    return None
A0=Image.open(P+'a_before.png').convert('RGB');y0=ytop(A0);BTN=A0.crop((0,y0-8,780,y0+118))
def patch(im):
    y=ytop(im)
    if y is not None:im.paste(BTN,(0,y-8))
    return im
def moved(a,b):
    import numpy as np
    x=np.asarray(a.convert('L').resize((195,390)),dtype=int);y=np.asarray(b.convert('L').resize((195,390)),dtype=int);return (abs(x-y)>14).mean()>.0015
prev=A0.copy();prev.save(R+'r_000.png');T=[['r_000',0,0]];n=1;t=0;ev=[]
for pa in PA:
    k=pa['k'];F=[Image.open(f'{P}p{k}_{i:02d}.png').convert('RGB') for i in range(48)]
    last=max([i for i in range(1,48) if moved(F[i-1],F[i])] or [20]);hit=pa['t'] in('1b','2b','3b','hr');sp=1.25 if pa['t']=='hr' else 1.5 if hit else 2.0
    land=min(last-4,int(last*(.7 if pa['t']=='hr' else .62)));j=0;idx=[]
    while round(j*sp)<=last:idx.append(round(j*sp));j+=1
    idx+= [last]*(10 if pa['t']=='hr' else 3)
    for i in idx:
        if i<land:
            im=prev.copy();im.paste(F[i].crop(FLD),FLD[:2]);im.paste(prev.crop(FBT),FBT[:2]);im.paste(prev.crop(FZ),FZ[:2])
        else:
            im=patch(F[i].copy())
            if not any(e[0]==k for e in ev):ev.append([k,round(t,2),pa['nm'],pa['t'],pa['sc'],pa['outs']])
        nm=f'r_{n:03d}';im.save(R+nm+'.png');T.append([nm,round(t,2),round(t+.05,2)]);n+=1;t+=.05
    prev=patch(F[47].copy())
T[0][2]=0;json.dump({'T':T,'ev':ev,'dur':round(t,2),'pa':PA},open(H+'/g/inn2.json','w'),ensure_ascii=False)
open(H+'/g/inn2.js','w').write('window.INN='+json.dumps({'T':T,'ev':ev,'dur':round(t,2)},ensure_ascii=False)+';')
print('장면',n,'길이',round(t,2),'초');print(ev)
