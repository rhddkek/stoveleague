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

## 둘째 시안 (2026-12-25) — 지금 화면은 그대로 두고 얹기

광우: 「일단 바꾸지말고 다시 시안 다 뽑아주라 그리고 비교화면」. 첫 시안은 감독실 · 경기 화면을 새로 그렸고, 둘째 시안은 **지금 화면을 찍은 사진 위에 새 조각만** 올림. 기록은 `review/참고/재평가_v271.md` 「둘째 시안」.

```
NODE_PATH=$(npm root -g) node tools/mock/week2.js 11  && python3 tools/mock/mk_week.py 11     # 평범한 주(씨앗 11) → W11/ · g/wk11.js
NODE_PATH=$(npm root -g) node tools/mock/week2.js 151 && python3 tools/mock/mk_week.py 151    # 끝내기가 나온 주 → W151/ · g/wk151.js
NODE_PATH=$(npm root -g) node tools/mock/inn2.js      && python3 tools/mock/inn2.py           # 한 이닝: 「타석」 진행을 찍어 한 번 누름으로 이어 붙임 → P2/ · R2/ · g/inn2.js
NODE_PATH=$(npm root -g) node tools/mock/nav2.js                                              # 화면 사이: 게임 그대로 + 화면 전환(View Transitions) → N2/
NODE_PATH=$(npm root -g) node tools/mock/cap.js "week2.html?k=11" out --name w11              # GIF (week2.html?k=151 · week2.html?k=11&solo · inning2.html · title2.html · nav2.html)
```

- `g/week2.html` = 감독실(사진) → 「7경기 자동」 → 보기(구장 그림 · 일곱 경기 칸 · 그날 한 줄 · 순위표 10줄 · 이번 주 장면) → 받기(지금 보고서 조각을 제자리에 그대로) → 숙제(창 없이 줄만) → 7경기 더. 색 · 글자는 게임 값(`g/v2.css`)
- `g/inning2.html` = 화면 · 그림 모두 지금 게임. 바꾼 것 둘: 「이닝 끝까지」 한 번에 타석이 차례로 · 점수와 결과 줄은 타구가 떨어진 뒤(`inn2.py`)
- `g/title2.html` = 지금 경기 화면(사진) → 우승 장면 → 지금 결산(사진). 장면 부분은 첫 시안(`g3.html`)을 게임 색으로
- `g/nav2.html` = 오른쪽도 게임을 찍은 것. `nav2.js` 머리의 CSS 한 덩어리 + `startViewTransition`으로 감싸기가 전부(게임 파일은 안 고침). 움직이는 얼굴은 `::view-transition-group(pface){z-index:5}`가 있어야 카드 위에 보임
- 얼굴: 둘째 시안은 게임의 실제 얼굴(`as/r_<id>.png`, `week2.js`가 꺼냄)을 씀 — 첫 시안의 `f_435` · `f_432`(겹침을 고친 것으로 친 그림)는 그대로 둠

## 셋째 시안 (2026-12-26) — 게임 사본에 시안 화면을 끼워 넣음(눌러 볼 수 있음)

기록은 `review/참고/UIUX_점검_v274.md`. `ui3/sian.js` · `sian.css` = 시안 화면 11개(게임 함수 · 실제 값 그대로), `make.js`가 `stoveleague.html` 사본의 UI 안에 끼움 — 게임 파일은 안 고침. `UI.szFlip(true|false)` = 시안 │ 지금. `shots.js` 같은 화면 찍기 · `flow.js` 같은 누름으로 흐름 찍기.
