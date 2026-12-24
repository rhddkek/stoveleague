# 움직이는 비교 시안 (2026-12-24 · v271 재평가)

왼쪽 「지금」은 게임을 실제로 눌러 찍은 화면, 오른쪽 「고친 시안」은 시각 `t` 하나로 그려지는 HTML. 한 장씩 찍어 GIF로 묶음.

```
npm pack galmuri && tar xzf galmuri-*.tgz                       # 도트 글꼴(SIL OFL 1.1) — 저장소에는 안 넣음
NODE_PATH=$(npm root -g) node tools/mock/grab.js                 # 게임에서 얼굴 · 아이콘 꺼내기 → as/
python3 tools/mock/prep.py package/dist                          # 그림 자르기 · 구단 색 칠하기 → as/
NODE_PATH=$(npm root -g) node tools/mock/film.js 1,2,3,4         # 「지금」 쪽 찍기 → L1 ~ L4
NODE_PATH=$(npm root -g) node tools/mock/cap.js 1                # g1.gif(1 한 주 · 2 한 이닝 · 3 우승 · 4 화면 사이 · 1solo 한 화면 크게)
NODE_PATH=$(npm root -g) node tools/mock/cap.js 1 out --stills 0.4,6.9   # 낱장만
```

- `g/lib.js` `Stage` = 타석 장면(구장 · 투수 · 타자 · 공 · 전광판 · 꽃가루). v272에서 게임으로 옮길 때 이 파일이 출발점
- `state/` = 측정용 저장 둘(1년차 41일째 · 4년차 한국시리즈 4차전 앞). `look.js`도 같이 씀
- `as/` · `L1 ~ L4` · `out/`은 다시 만들 수 있어서 커밋하지 않음
