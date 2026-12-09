# 영어 시험 도표 — 도형 엔진에 묶음 막대 · 여러 계열 꺾은선 (2026-12-08)

갈래 `chrismathone/chart-engine` · 원장님 «필요한건 당겨써야지. 따로 만들필요 전혀 없지».
**새 엔진 · 새 그리기 경로는 없다.** `figure-redraw` → `redrawDevAiFigure`(`src/lib/dev-ai/figure-engine.ts`)
→ AI 가 elem-1 사양 → 파이썬, 그 길에 kind 둘을 더했다. 함수 · 사양 이름은 바꾸거나 옮기지 않았다(넓히기만).

## 1. 새 사양 — 모양 (예 하나씩)

```json
{"version":"elem-1","kind":"groupedBarChart",
 "title":"Teens’ Favorite Online Activities",
 "categories":["2018","2019","2020","2021"],
 "series":[{"name":"Boys","values":[30,45.5,null,50],"fill":"white"},
           {"name":"Girls","values":[25,40,35,10.5],"fill":"hatch"}],
 "yLabel":"Percentage (%)","yMax":60,"yStep":10,
 "valueLabels":true,"decimals":1,"valueSuffix":"%","legend":"top"}
```

- 선택 칸: `orient`("vertical" | "horizontal") · `title` · `yLabel` · `xLabel` · `yMax` · `yStep` · `valueLabels` · `decimals`(0~2) · `valueSuffix` · `legend`("top" | "bottom") · `grid`.
- `fill`: white · gray · black · hatch(빗금) · dots(점). 안 주면 white → hatch → black → dots, 계열 하나면 gray. **같은 채움 둘이면 던진다**(흑백에서 범례가 거짓말을 한다).

```json
{"version":"elem-1","kind":"multiLineChart",
 "title":"Share of Shoppers by Channel",
 "categories":["2016","2017","2018","2019","2020"],
 "series":[{"name":"Online","values":[42,48,55,61,70]},
           {"name":"Offline","values":[68,62,58,51,44],"marker":"circleOpen","line":"dashed"},
           {"name":"Mobile Apps","values":[45,null,52,60,66]}],
 "yLabel":"Percentage (%)","xLabel":"Year","yMin":40,"yMax":70,"yStep":5,"valueLabels":true}
```

- `marker`: circle · circleOpen · triangle · triangleOpen · square · squareOpen · diamond · diamondOpen.
- `line`: solid · dashed(`5 3`) · dotted. 기본은 ● 실선 → ○ 점선 → ▲ 잔점선 → □ 실선. **같은 (표지, 선) 짝 둘이면 던진다.**
- `yMin` 은 아래가 0 이 아닌 축이다. 값보다 크면 던진다.

두 kind 에 공통인 규칙:

- `null` 은 **못 읽은 값**이다. 막대는 자리에 «?» 를 남기고, 꺾은선은 그 점에서 끊긴다.
  - 재작도 결과에는 경고 줄 «도표 값을 읽지 못했습니다(Boys · 2020) — …»가 붙는다(`chartGapWarnings`, 모델이 경고를 빠뜨려도 붙는다).
- 폭은 **360 에 박는다**(넓은 등급 70mm). 넘치면 넓히지 않고 던진다. 긴 영어 항목 이름은 낱말에서 3줄까지 접는다.
- 값 표시는 막대 · 표지 · 선 · 다른 글자를 피해 앉고, 못 앉으면 던진다. 글자 상자끼리의 겹침은 출력 직전에 한 번 더 잰다.
- 축은 수학 그래프와 **같은 `_axis_top`** 을 쓴다. 눈금 상한만 11줄로 넘긴다(0~100 을 10 씩). 수학의 9줄 기본은 그대로다.
- 획 · 글꼴은 수학 그래프 그대로다(보조선 점선 `3 3` · 0.4, 막대 테두리 1, 바탕체 굵게). 새 장식은 없다. 보조선이 값 표시를 지나는 것도 수학 그래프와 같다(halo 안 씀 — `elem_advanced.py` 의 «mix-blend-multiply 에서 뭉개진다»).

## 2. 바뀐 파일 · 커밋

- 커밋 `6f366775c`(엔진 · 조판 · 지시문 · 시험 · 문서), 그 다음 커밋은 이 보고서와 `/dev/print-check` 항목.
- **새 파일**
  - `scripts/figure/elem_charts.py`: 두 kind.
  - `scripts/figure/test_elem_charts.py`: 파이썬 35개.
  - `src/__tests__/unit/figureEnglishCharts.test.ts`: 실제 엔진과 MathJax 조판, 14개.
- **넓힘**
  - `scripts/figure/elementary.py`: 등록 세 줄. `_label_w_max` 는 «U+1100 위면 한글 어림»에서 표에 실린 글자를 뺀다.
  - `scripts/figure/elem_advanced.py`: `_y_step` · `_axis_top` 에 `max_ticks=MAX_Y_TICKS` 를 더했다. 기본은 바이트까지 그대로다.
  - `scripts/qa/mutate-elem-figure.sh`: 앵커 ㉑ ㉙ 를 새 글로 바꿨다.
  - `src/lib/figure/mathjaxLabel.ts`(`toTex`)
    - `%` → `\%`.
    - 영어 글월 부호(’ ‘ ‐ ‑ – —)는 글 모드로 그린다.
    - 글자 뒤의 약어 마침표는 `{.}` 로 바꾼다.
  - `scripts/figure/label-widths.json` 을 다시 구웠다. `%` 0.016 → 0.958em, 여섯 글자를 더했고 안전계수 1.002 는 그대로다. 굽는 도구는 `scripts/qa/build-label-width-table.ts` 이다.
  - `src/lib/dev-ai/figure-spec.ts`: `chartGapWarnings` 를 더했다.
  - `src/lib/dev-ai/figure-engine.ts`: 경고 줄에 이어 붙인다.
  - `src/lib/dev-ai/figure-prompt.ts`: 도표 문단 하나를 더했다.
  - `scripts/figure/engine-catalog.json` 을 재생성했다.
    - 두 kind 의 `help` 는 render 함수의 docstring 이다.
    - HEAD 에서 빠져 있던 `pictograph.hideUnit` · `rotateFlip.showAfter` 도 같이 실렸다(코드에는 이미 있던 칸).
  - `scripts/qa/probe-elem-figure.py`: 두 kind 의 표본 셋.
- **문서**
  - `docs/planning/09-figure-engine-guide.md` §2.1 표에 두 줄.
  - `docs/planning/20-lessons-learned.md` 끝에 교훈 하나, `CLAUDE.md` 색인에 한 줄.
- **인쇄 검수**: `src/app/dev/print-check/items.ts` 에 `english-chart-figures-20261208`(대기)를 더했다. 항목 수 가드는 162 → 163 이다.

## 3. 눈으로 본 것 (조판본 SVG → `qlmanage` PNG, 저장소 밖)

| PNG | 흑백에서 계열이 갈리나 | 영어 글자 |
|---|---|---|
| `/private/tmp/claude-501/s/945327018143/scratchpad/png/bar2.svg.png`(2계열 · 소수 · %) | 갈린다 — 빈칸 / 빗금 | 겹침 없음. «Teens’» 의 ’ 가 바르다. 값 «25.0%» 는 막대보다 넓어 묶음 바깥쪽으로 비켜 앉는다 |
| `/private/tmp/claude-501/s/945327018143/scratchpad/png/bar3-long.svg.png`(3계열 · 긴 영어 항목) | 갈린다 — 빈칸 / 빗금 / 검정 | «Online Video Streaming Services» 가 3줄로 접혔다. «U.S.» 가 바르다. 값 «62% 58% 60%» 는 붙어 있지만 닿지 않는다 |
| `/private/tmp/claude-501/s/945327018143/scratchpad/png/bar4-horizontal.svg.png`(4계열 · 가로) | 갈린다 — 빈칸 / 빗금 / 검정 / 점 | 긴 항목 이름은 오른쪽 맞춤으로 2줄. 겹침 없음 |
| `/private/tmp/claude-501/s/945327018143/scratchpad/png/bar2-null-gray.svg.png`(회색 · 검정 · null) | 갈린다 — 회색 / 검정 | «Children’s» · «Ages 8-10» · «E-books» 가 바르다. 못 읽은 값 자리에 «?» |
| `/private/tmp/claude-501/s/945327018143/scratchpad/png/line2.svg.png`(꺾은선 2계열) | 갈린다 — ● 실선 / ○ 점선 | 값 표시가 점과 선을 피해 위 또는 아래에 앉는다. 겹침 없음 |
| `/private/tmp/claude-501/s/945327018143/scratchpad/png/line3-ymin.svg.png`(3계열 · yMin 40 · null) | 갈린다 — ● 실선 / ○ 점선 / ▲ 잔점선 | 2017 의 null 에서 ▲ 선이 끊긴다. 겹침 없음 |

고친 뒤 다시 본 것: 처음 렌더에서 MathJax 가 `’` 를 프라임으로(«Children′𝑠»), 하이픈을 빼기로(«Ages 8 − 10»), 약어 마침표에 여백을(«U. S.») 붙였다. §2 의 `toTex` 변경으로 고쳤다.

남은 것 넷:

- 낱말 사이 띄어쓰기는 수학 라벨과 같은 `\,`(0.17em)라 조금 좁다. 바꾸면 수학 라벨 규칙을 건드리므로 그대로 뒀다.
- ASCII `&` 가 든 라벨은 `data-mj` 에 못 실린다. 그 라벨만 조판 없이 바탕체로 나간다(정제기 규칙).
- 쌓은 막대 · 원그래프 계열 · 오른쪽 범례는 없다.
- `/dev/print-check` 의 실물 인쇄 검수가 대기 중이다.

## 4. 회귀 — 수학 그림은 안 바뀌었나

- 생성기 표본 **1,194개**: 파이썬 출력 SVG 해시 **0 차이**, 오류 0. 표본은 생성기에서 모았다(`scratchpad/probe/collect.ts` → `render_corpus.py`).
- `probe-elem-figure.py` 의 옛 kind 출력은 **0 차이**다. 새 표본 세 줄만 더해졌다.
- 일부러 지은 «한글 없이 % 가 든 라벨» 10개 중 3개가 바뀌었다.
  - 해당: 가로 barChart · chartPair · histogram 의 `yLabel:"(%)"`.
  - 까닭: 전에는 «(%)» 가 «(» 로 조판되고, 자도 `%` 를 0.016em 으로 쟀다.
  - 이제 «(%)» 가 다 찍히고 그 폭만큼 자리를 얻는다. 히스토그램은 축이 3.12 오른쪽으로, 가로 barChart 는 viewBox 240 → 242.73(같은 등급)이 됐다.
  - 이 셋이 **의도된 차이 전부**다. 한글이 든 단위(«(명)» 등)는 조판 대상이 아니라 그대로다.

## 5. 시험

- 파이썬: `python -m unittest discover -s scripts/figure -p "test_*.py"` → 48개 통과(새 35 + 기존 `test_graph_native` 13).
- vitest(`--maxWorkers=2`, 관련 파일만) 22파일 **764개** 통과. 대상은 아래와 같다.
  - figureEnglishCharts, figureStatKinds, figureLabelTypeset, figureLabelUpright(단위 · 컴포넌트), figureEditorMixedLabel
  - figureEngineAngleUpright, graphScenePoints, figureSymbols, figureEngineCatalog, figurePromptCurveDomain
  - devAiFigureEngine · Refusal · Repair · Followup, elementaryFigure, elementaryEngine
  - figureLabelPlacement, middleM1StatFig, middleM3Stat2, vendoredFigureEngine, api/studioAiRoute
  - 뒤에 PrintCheck · pickPaperProblems 2파일 22개도 통과했다.
- `npm run type-check` 1회 통과. 바꾼 TS 파일의 eslint 오류 0, prettier 통과.
- 변이 하네스: 전체는 돌리지 않았다(메모리 예산). 바꾼 앵커 ㉑ ㉙ 는 새 글에 맞고, ㉒ ㉗ ㉘ 앵커도 그대로 하나씩 있다.
  - 🔴 **HEAD 에서 이미 앵커를 못 찾는 변이가 넷 있다**(이 갈래와 무관). 입체 쪽의 `_poly(near_top + near_bot, FACE_FRONT, 1.15)`, `_ = r\n    return _svg(140, 120,`, `bot3 + top3, scale, (40.0, …` 와 `base3 + [apex3], scale, (18.0, …` 이다.
- `scripts/qa/arithmetic-figure-quality/` 시험 둘은 바깥 파일 `/tmp/arithmetic-figure-quality/label-metrics.json` 이 없어 import 에서 멈춘다(환경, 무관).

## 6. 리드가 실제 AI 로 재작도할 때

시험은 모델을 모킹했다. 실제 시험지 도표는 리드가 돌린다.

- 화면에서는 작업실의 «다시 그리기»다(`/api/dev/unified/ai`, `action:"figure-redraw"`).
  - → `src/lib/studio-ai/execute.ts` → `redrawDevAiFigure(request)` 순으로 간다.
  - 입력은 `{action:"figure-redraw", provider, imageDataUrl:<도표 크롭의 data URL>, content:""}` 이다.
  - 지시문(`buildFigureSpecPrompt`)에 카탈로그(두 kind 의 칸 · help)와 도표 문단이 실려 있다.
- 기대하는 응답은 `{"spec":{"version":"elem-1","kind":"groupedBarChart"|"multiLineChart",…},"warnings":[…]}` 이다.
- 볼 것:
  - 항목 · 범례 이름이 원문 언어 그대로인가(번역 금지).
  - 인쇄된 숫자를 읽었는가.
  - 흐린 값은 `null` + 경고인가, 숫자를 지어내지 않았나.
  - 채움 · 표지가 원본 범례와 맞는가.
- 영어 작업실(③ 갈래)도 같은 함수를 부르면 된다 — 함수 · 사양 이름은 그대로다.
