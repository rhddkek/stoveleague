# 진행 화면 재기 요약(2026-12-24 · v271 진행 UI/UX 보고서). 쓰임: python3 tools/playbot/walk.py <--walk 1로 돌린 판/log.json> …
# 한 시즌 누름을 「앞으로 가기 · 일 처리 · 알리기만 하는 창」으로 나누고, 앞으로 가는 단추의 자리 · 보고서(쪽 · 점수 · 결정) · 큰 컷을 셈
import json,re,collections,sys
def kind(s):
    a,t=s['at'],s['act']
    if s['ph']=='season':
        if a.startswith('창:') and '보고서' not in a and re.search(r'7경기 더|언더독',t) and '결산' not in a and '정규시즌' not in a: return '알리기만: 숙제 완료 창'
        if a.startswith('창:한 주간') and re.search(r'›$',t): return '알리기만: 보고서 쪽 넘김'
        if re.search(r'7경기|다음 경기|다음날|후반기 시작|포스트시즌|가을야구|이닝|경기 보기|건너뛰기|직접 보기|자동',t): return '앞으로 가기'
        return '일 처리'
    if a.startswith('창:할 일 끝'): return '알리기만: 할 일 끝'
    if a.startswith('창:할 일'): return '알리기만: 할 일 소개 카드'
    if '주차 —' in a: return '알리기만: 주차 안내'
    if re.search(r'^다음 주|스토브리그 시작|개막',t): return '앞으로 가기'
    return '일 처리'
for f in sys.argv[1:]:
    d=json.load(open(f));L=d['steps'];print(f,d.get('ver'),'누름',len(L))
    for S in sorted({s['s'] for s in L}):
        M=[s for s in L if s['s']==S];c=collections.Counter(kind(s) for s in M);no=sum(v for k,v in c.items() if k.startswith('알리기만'))
        print(f'  시즌 {S}: 누름 {len(M)} (시즌 {sum(s["ph"]=="season" for s in M)} · 겨울 {sum(s["ph"]!="season" for s in M)}) · 알리기만 하는 창 {no} ·',' · '.join(f'{k.replace("알리기만: ","")} {v}' for k,v in c.most_common()))
        F=[s for s in M if re.search(r'7경기|^다음 주|후반기 시작|포스트시즌 결과|스토브리그 시작|개막',s['act'])]
        spot=lambda s:('왼쪽' if s['x']<160 else '오른쪽' if s['x']>230 else '가운데')+(' 아래' if s['y']>d['h']-80 else ' 위' if s['y']<d['h']*.5 else '')
        print('    앞으로 가는 단추 자리',len(F),'번 ·',' · '.join(f'{k} {v}' for k,v in collections.Counter(spot(s) for s in F).most_common()))
        R={}
        for s in M:
            if s.get('tx',{}).get('rep'): R.setdefault(s['d'],s)
        if R:
            v=list(R.values());pg=[int(re.search(r'/ (\d)',s['tx']['pg']).group(1)) if re.search(r'/ (\d)',s['tx']['pg']) else 1 for s in v]
            print(f'    보고서 {len(v)}장 · 두 쪽 이상 {sum(x>1 for x in pg)} · 경기 점수가 있는 장 {sum(s["tx"]["sc"]>0 for s in v)} · 답할 결정이 있는 장 {sum(s["tx"]["dec"]>0 for s in v)} · 첫 쪽 글자 {round(sum(s["tx"]["c"] for s in v)/len(v))} · 숫자 {round(sum(s["tx"]["n"] for s in v)/len(v))}')
        C=[c for c in d.get('cuts',[]) if c.get('s')==S];K=collections.Counter(next((k for k in ['끝내기','등급 오름','언더독','첫 승','대형 계약','스폰서','우승'] if k in c['x']),'대기록') for c in C)
        e=next((x for x in d.get('cst',[]) if x['s']==S),None)
        if C or e: print('    큰 컷',len(C),'·',' · '.join(f'{k} {v}' for k,v in K.most_common()),'|',(f"정규 {e['rank']}위 · 가을 {e['ps'] or '-'}"+(' · 우승 그림 안 뜸' if e['ps']=='champ' and not K['우승'] else '') if e else ''))
