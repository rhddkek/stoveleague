# 봇 기록의 누름을 진행 · 추천 확정 · 고름으로 나눔(2026-12-24 큰 틀 보고서). 쓰임: python3 tools/playbot/taps.py <log.json> …
import json,re,collections,sys
ADV=r'(7경기 (더|자동)|다음 경기|다음날|결과만|이닝 끝까지|이닝 ▶|▶▶|이 경기 자동|^다음 주|^확인$|^닫기|스토브리그 시작|후반기 시작|개막|포스트시즌|다음 할 일|하나씩 처리|^돌아가기|가을야구 계속|건너뛰기|^정보$|^기록$|^계약$|확인할 곳|경기 보기|넘기고|검토 ▶|^지명 ▶|명단 정리|보호 명단 ▶|^후보 ▶|캠프 정하기|^전력 진단|^나중에|감독실 ▶|직접 보기|언더독 타석|계속|답하기 ▶|결정 ▶|투자 보기|^재계약 ▶|파견 ▶|끝까지|하이라이트|다음 지명|둘러보기|‹|›$|찾기)'
PICK=r'(^수락|^거절|지명 안 함|\S+ 지명$|특타|불펜 피칭|전담 코치|특훈|휴식|그대로|기회 약속|설득|^허락|잔류|취임|개설|증설|완전|보내|안 함$|이 계획으로|배치$|방출|추천 선택)'
def cls(a):
    a=a.strip()
    if re.search(PICK,a) and not re.search(r'자동 지명|다음 지명|남은 지명',a): return '고름'
    if re.search(ADV,a): return '진행'
    return '추천 확정'
if __name__=='__main__':
    for f in sys.argv[1:]:
        d=json.load(open(f));st=d['steps'];T=collections.defaultdict(collections.Counter);ex=collections.defaultdict(collections.Counter)
        for s in st:
            c=cls(s['act']);T[(s['s'],s['ph'][:3])][c]+=1;T['합',s['ph'][:3]][c]+=1;ex[c][re.sub(r'[\d.,]+','#',s['act'])[:22]]+=1
        print(f.split('/')[-2])
        for k,v in T.items(): print('  ',k,dict(v),sum(v.values()))
        for c in ['고름','추천 확정','진행']: print('   >',c,ex[c].most_common(34))
