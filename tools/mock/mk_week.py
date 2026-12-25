# 둘째 시안 「한 주」 자료: W<씨앗>/data.json · man.json → g/wk<씨앗>.js (오른쪽 시안이 쓰는 값 — 모두 그 판의 실제 기록)
# 쓰임: python3 tools/mock/mk_week.py 11
#  - 그날 한 줄: 이긴 날 = 우리 팀에서 게임의 MVP 식 점수가 가장 높은 선수(「수훈」) · 진 날 = 패전 투수, 글은 게임 mvpLine과 같은 꼴
#  - 이번 주 장면: 이긴 경기마다 「마지막으로 앞서 나간 타석」을 찾아 그 가운데 가장 늦은 이닝(같으면 뒤 경기)
import json,os,re,sys
H=os.path.dirname(os.path.abspath(__file__));K=int(sys.argv[1]);D=json.load(open(f'{H}/W{K}/data.json'));M=json.load(open(f'{H}/W{K}/man.json'))
KEY={'서울 피닉스':'px','대구 블레이즈':'dg','창원 스톰':'cw','대전 썬더스':'dj','인천 세일러스':'ic','수원 울브스':'sw','서울 머스탱스':'ms','부산 돌핀스':'bs','광주 레드폭스':'gj','서울 콘도르스':'cd'}
SH=lambda n:n.split()[1] if n.startswith('서울') else n.split()[0]   # 게임 tShort: 도시, 같은 도시가 또 있으면 애칭
def line(b):
    if b['kind']=='p' or (b.get('pOuts',0)>0 and not b.get('pa')):
        o=b.get('pOuts',0);ip=str(o//3)+('.'+str(o%3) if o%3 else '')
        return f"{ip}이닝 {b.get('pR',0)}실점 {b.get('pSO',0)}탈삼진"+(' · 승리' if b.get('pW') else ' · 세이브' if b.get('pSV') else ' · 홀드' if b.get('pHD') else ' · 패전' if b.get('pL') else '')
    return f"{b.get('ab',0)}타수 {b.get('h',0)}안타"+(f" {b['hr']}홈런" if b.get('hr') else '')+(f" {b['rbi']}타점" if b.get('rbi') else '')+(f" {b['r']}득점" if b.get('r') else '')+(f" {b['sb']}도루" if b.get('sb') else '')
G=[];cands=[]
for gi,g in enumerate(D['G']):
    my=g['my'];win=g['us']>g['them']
    if win:b=max(g['box'],key=lambda b:b['sc'])
    else:
        b=next((x for x in g['box'] if x.get('pL')),None) or max(g['box'],key=lambda b:b['sc']);b=dict(b,kind='p')
    G.append({'e':KEY[g['opp']],'nm':SH(g['opp']),'home':my,'us':g['us'],'them':g['them'],'inn':g['inn'],'face':b['id'],'h1':('수훈 · ' if win else '패전 · ')+b['n'],'h2':SH(g['opp'])+'전 · '+line(b)})
    if win:
        last=None;lead=False
        for x in g['pl']:
            a,bb=x['a'],x['b'];was=a[my]>a[1-my];now=bb[my]>bb[1-my]
            if now and not was and x['half']==my:last=x
        if last:cands.append((last['inn'],gi,last))
inn,gi,x=max(cands,key=lambda c:(c[0],c[1]));g=D['G'][gi];my=g['my'];runs=x['b'][my]-x['a'][my]
m=re.search(r'비거리 (\d+)m',x['x']);cnt=re.search(r'(\d볼 \d스트라이크|초구|풀카운트)',x['x']);dr=re.search(r'(좌측|우측|가운데|좌중간|우중간)',x['x'])
end=(my==1 and x['inn']>=9 and x is g['pl'][-1])
kind={'hr':'홈런','1b':'안타','2b':'2루타','3b':'3루타'}.get(x['t'],x['t'])
pre='끝내기 ' if end else '역전 ' if x['a'][my]<x['a'][1-my] else '결승 '
ttl=pre+(('솔로 ' if runs==1 else f'{runs}점 ' if runs<4 else '만루 ') if x['t']=='hr' else (f'{runs}타점 ' if runs>1 else ''))+kind
on=x['on'];bases='·'.join(n for n,c in zip(['1','2','3'],on) if c=='1');sit=(f"{x['o0']}사 " if x['o0'] else '무사 ')+(bases+'루' if bases else '주자 없음')
SC={'g':gi,'inn':f"{x['inn']}회{'말' if x['half'] else '초'}",'face':x['pid'],'nm':x['nm'],'sit':sit,'cnt':cnt.group(1) if cnt else '','dir':(dr.group(1) if dr else '')+' 담장 쪽','dist':int(m.group(1)) if m else 0,'a':[x['a'][my],x['a'][1-my]],'b':[x['b'][my],x['b'][1-my]],'title':ttl,'runs':runs,'on':on,'end':end,'opp':KEY[g['opp']],'t':x['t'],'text':x['x'],'sub':f"{SH(g['opp'])}전 {x['inn']}회{'말' if x['half'] else '초'}"+(f" · {m.group(1)}m" if m else '')}
T=[[[KEY[t[1]],SH(t[1]),t[2],t[3]] for t in D['A']['T']]]+[[[KEY[t[1]],SH(t[1]),t[2],t[3]] for t in g['T']] for g in D['G']]
RK=[D['A']['rk']]+[g['rk'] for g in D['G']]
W={'k':K,'G':G,'T':T,'rk':RK,'scene':SC,'rec0':D['A']['rec'],'rec1':D['B']['rec'],'next':[[KEY[n[2]],SH(n[2]),n[1]] for n in D['B']['next'][:7]],'rects':{k:M['rects']['rep'][k] for k in ('close','stat3','rdec','rsgain','hw','opbar','shbar','card')},'chips':M['rects']['rep']['chips'],'done':next(k for k in M['rects']['done']['kids'] if k[0]=='DIV.hk'),'cuts':[c[0] for c in M['cuts']],'nc':M['nc'],'nx':M.get('next',0),'taps':M['taps'],'wl':[sum(1 for g in G if g['us']>g['them']),sum(1 for g in G if g['us']<g['them'])]}
open(f'{H}/g/wk{K}.js','w').write('window.WK=window.WK||{};WK['+str(K)+']='+json.dumps(W,ensure_ascii=False)+';')
for g in G:print(g['nm'],f"{g['us']}:{g['them']}",g['h1'],'|',g['h2'])
print('장면',json.dumps(SC,ensure_ascii=False));print('순위',RK,'다음',W['next'])
