# 고등 문항 저작 안내 — 공통수학2 부터 (2026-12-24)

공통수학2 와 그 뒤 과목(대수 · 미적분1 · 확률과 통계 · 미적분2 · 기하)의 엔진 문항을 차시 하나씩 맡아 짓는 작업자가 그대로
따라 하는 짧은 안내다. 공통수학1 의 공개한 판 · 확장 판(`x1`)은 이 길을 쓰지 않고, 그 문항 · 지문 · 판 번호는 이 바탕에서
한 글자도 바뀌지 않았다(`adoption/run.ts verify` → 명부 `7cb2cc94…` 6,750행).

## 1. 파일 자리 — 제 차시 폴더 밖은 고치지 않는다

```
src/lib/examStudy/families/high/common2/
  HC20103/
    index.ts        ← 이 차시의 유형 목록 (export const lesson = { lesson: "HC20103", specs: [...] })
    terms.ts        ← 이 차시의 핵심 개념 (export const terms = ["선분의 내분점", ...]) — 아무것도 부르지 않는다
    <유형>.ts        ← 유형 하나가 파일 하나
  coord/            ← 여러 차시가 함께 쓰는 순수 함수(좌표 · 거리 · 겹침 열쇠). 차시 폴더가 아니다
  index.ts · terms.ts    ← 모음 파일. scaffold-course.ts 가 만든다 — 손으로 고치지 않는다
```

- 차시 폴더는 이미 다 있다(정규 출제에서 빼는 HC20114 만 없다). 준비표의 범위 정밀검토 여덟 차시(HC20101 · 20102 ·
  20109 · 20112 · 20113 · 20120 · 20207 · 20216)는 총괄이 정한 범위로 열었다 — **그 범위 안에서만 낸다.** 범위는
  `reasoning/high/courses/common2.ts` 의 `extension` 과 차시 `index.ts` 머리에 있고, 문항의 메타데이터에도 남는다.
  학원 차시 이름에 있는 주제는 빼지 않는다.
- 차시 이름 · 성취기준은 `reasoning/high/courses/common2.ts`(시드와 글자까지 같다 — 시험이 대조). 과목의 값(유형 하나의
  문항 수 10 · 묶음 하나의 문항 40 · 차시의 바라는 수 300 · 뒤 과목의 말 · 좌표평면 허용)은 `reasoning/high/courses.ts`.
- 차시마다 따로 고른다. 다른 차시에 유형을 더해도 내 차시의 문항은 바뀌지 않는다. 차시 안에서는 `specs`의 차례대로
  고르므로, **공개한 뒤에는 새 유형을 `specs` 끝에만 더한다.** 개념(`terms`)도 끝에만 더한다(차례가 개념 ID 다).

## 2. 유형 하나를 더하는 차례

1. `HC20103/<이름>.ts` 에 `spec({...})` 하나를 쓴다. 꼴은 `families/high/spec.ts` 의 `HighSpec` · `More`.
   - `args: []` 로 비우고 `more` 로 고른다. `more.count` 는 **상한 10** 이다 — 모자라면 고른 데까지 나가고(시험이
     모자란 수만 보고한다), 하나도 못 고르면 등록부가 멈춘다(빈 유형).
   - `more.each()` 는 후보를 정해진 차례로 낸다(난수 없음). `more.test` 는 성립 조건 · 계산 부담을 어긴 후보를 버린다.
   - `make` 가 돌려주는 `branch`(풀이가 갈라지는 갈래)는 **둘 이상**이어야 한다 — 갈래 하나는 `count` 의 절반까지,
     같은 답은 삼분의 일까지만 고른다(공통수학1 과 같은 상한). 갈래가 하나뿐이면 열 문항 가운데 다섯에서 멈춘다.
   - `more.same` — «같은 수» 열쇠: 평행이동 · 배수 · 부호 · 대칭 · 회전 · 맞바꿈으로 같아지는 조건이 같은 열쇠가 되게
     쓴다. 차시 전체에서 열쇠가 겹치는 조건은 고르지 않는다(묶음과 상관없이 하나만 둔다).
   - `more.audit` — 객관식 · 서술형은 반드시. 오답 설명대로 다시 계산한 값 = 보기, «오류»대로 한 결과 ≠ 정답,
     «대안»의 결과 = 정답을 그 조건에서 따라가 보고, 어긋나면 까닭을 돌려준다.
   - `check(slots, …)` 는 인쇄된 발문의 칸만 읽어 답과 해설의 중간값을 따로 구한다. 저작한 값을 쓰지 않는다.
   - 답에 닿지 않는 수가 발문에 있으면 `idle: { slots, why }` 로 밝힌다(변조 시험이 그 자리만 허용). 그런 수는 되도록
     두지 않는다 — 쓸모없는 조건은 쓰지 않는다.
2. `HC20103/index.ts` 의 `specs` 끝에 그 유형을 더하고, 쓰는 개념을 `terms.ts` 끝에 더한다(`concepts: [1]` 은
   `terms` 의 첫째).
3. 결정적인 판단이 같은 유형끼리는 `bundle: "<묶음 이름>"` 을 같게 단다(아래 3절). 묶음 안의 유형은 `more.drop` 으로
   그 유형이 더하는 판단을 빼고 푼 답을 돌려준다 — 정답과 같으면 그 판단이 답을 가르지 않으므로 다른 유형과 합친다.
4. 돌린다(4절). 모두 지나면 `draft-rows` 로 지면을 뽑아 본다.

## 3. 묶음 기준(총괄 2026-12-24 — 바로잡은 판)

칸 채우기보다 서로 다른 판단을 앞세운다.

- 결정적인 판단이 같은 묶음은 **문항 마흔까지**다. 묶음 안의 유형은 주어진 것 · 묻는 것 · 더해지는 판단 가운데 하나가
  실제로 다르면 따로 센다. 과정을 채점하는 서술형은 같은 판단의 단답형과 따로 세어도 되지만, 글자만 «서술하시오»로 바꾼
  것은 안 된다.
- 유형마다 **열까지**다. 차시마다 유형 서른 안팎, 문항 300 안팎을 바란다.
- 그대로 지키는 것: 평행이동 · 배수 · 부호 · 대칭 · 회전 · 맞바꿈으로 같아지는 문항은 묶음과 상관없이 하나만 둔다. 난도
  표시는 실제 판단의 수로 정하고, 심화하 이상은 조건 해석이나 경우 나누기가 둘 이상이다. 쓸모없는 조건과 교육과정 밖의
  도구는 쓰지 않는다.
- 이 기준을 다 지키고도 300 에 못 미치면 나온 수에서 멈추고 까닭을 적는다. 수를 맞추려고 «그대로 지키는 것»을 풀지
  않는다. 갈래마다 같은 문항이 되풀이되면 열을 채우지 않는다.

정답 · 해설 · 범위 · 채점의 기준은 공통수학1 과 같다: 답 · 풀이는 그 과목에서 배우는 도구로, 서술형은 채점 줄 다섯 이상,
채점 줄마다 그 줄의 중간값이 해설에 그대로 있어야 한다.

**채점 기준의 선택 칸**(서술형 · 없으면 지금 값 그대로 — 공개한 판이 이것). 채점 줄 `Marked` 의 맨 끝에
`{ points, evidence }` 를 둔다: `points` 는 그 기준의 배점 1 · 2 · 3(없으면 2 · **1점이면 부분 점수 없음** · 2 · 3점은
부분 점수 1점 하나), `evidence` 는 채점 기준표의 «근거» 글(없으면 «풀이 근거 n»). 다섯째 칸 `after` 를 안 쓰면 그 자리에
`undefined` 를 둔다 — `[full, partial, alternative, error, undefined, { points: 3 }]`. 총점은 기준 점수의 합(4 ~ 12 를 벗어나면
멈춘다). 문항(`HighCase`)의 `answerError` 는 답 기준의 흔한 오류 글이다(없으면 공통 글 · 답 기준은 늘 1점 · 서술형만).
새 글도 조사 · 수식 · 뒤 과목 말 검사를 지난다.

## 4. 돌릴 명령 (한 번에 하나씩)

```sh
# 내 차시의 공용 시험(1분 안팎) — 검산 · 변조 · 겹침 · 같은 수 · 쏠림 · 표기 · 겹부등식 · 객관식 · 채점 기준 · 오답 추적 · 묶음
npx vitest run src/__tests__/unit/highCourseItems.test.ts -t HC20103 --maxWorkers=2

# 같은 검사를 시험 밖에서(걸린 것을 다 적는다)
npx tsx --conditions=react-server scripts/qa/high-items/courseChecks.ts 공통수학2 HC20103

# 지면으로 뽑아 보기(DB 를 부르지 않는다) → high-gap-audit/textbook_sheet.ts 의 입력
npx tsx --conditions=react-server scripts/qa/high-items/draft-rows.ts <출력 폴더> HC20103 --edition common2

# 모음 파일이 차시 표와 같은지(차시 폴더 밖을 고치지 않았는지)
npx tsx scripts/qa/high-items/scaffold-course.ts 공통수학2 --check

# «확장 조건이 모자랍니다»가 나면: 조건이 어디서 걸러지는지(test 의 까닭 · 검증 · 기계 표기 · 던진 것)를 센다
npx tsx --conditions=react-server scripts/qa/high-items/why-not.ts 공통수학2 HC20103 <유형 키> [보일 수]

# 그림을 SVG · PNG 로 뽑아 직접 본다(svgFaults 도 같이 돈다)
npx tsx --conditions=react-server scripts/qa/high-items/figures.ts <출력 폴더> HC20103 --png
```

이 맥에서는 몇 초를 넘는 명령마다 총괄이 알린 `heavy.py` 를 앞에 붙인다(맥 전체에서 둘까지만 돈다).

견본: `common2/HC20103/divide-on-line.ts`(기본 객관식 · 그림 없음 · `audit`이 오답을 다른 길로 따라감)와
`endpoint-from-division.ts`(기본 단답형 · 같은 축척 그림 · `check`가 그림의 두 점을 읽음). 처음 만들 때 걸린 것:
`선분 AB` 는 교정이 `\overline{\mathrm{AB}}` 로 바꾸므로 처음부터 그렇게 적는다(바꾸면 «교정이 발문을 바꾸었습니다»로
모든 조건이 걸러진다) · 계수 1 을 `1x` 로 찍지 않는다(기계 표기).

명부(`scripts/qa/reports/high-common2-items/manifest.json.gz`)를 만들고 저장하는 일은 총괄이 한다
(`adoption/build.ts --edition common2` → `run.ts verify --edition common2` → 검수 대기 `write` → 공개 `release
--open-high-common2` · 목록 `entries.ts --edition common2 --write`). 작업자는 명부와 `highItemEntries.common2.json` 을
커밋하지 않는다.

## 5. 그림

좌표평면의 그림은 `families/high/plot.ts`(`graph-1`), 좌표축 없는 도형은 `families/high/shape.ts` 다. 부품의 있고 없음은
`docs/planning/tracks/reports/high-common2-figures-20261224.md` 의 표를 본다. 답이 되는 점(넷째 꼭짓점 · 무게중심 ·
내분점 · 최소가 되는 점)은 그리지 않는다.

`plot()` 에 공통수학2 의 칸이 있다: `equal: true`(가로 · 세로 같은 축척 — 도형이 든 좌표평면은 늘 켠다) · `dashed`(점선
선분) · `circles`(원) · `right`(직각 표시) · `angles`(같은 각 — `arcs` 1 · 2) · `ticks`(같은 길이 — `count` 1 · 2 · 3).
원 · 직각 · 각 · 빗금은 `equal` 없이는 멈춘다. 검산(`check`)은 같은 이름의 칸을 `withGraph` 의 `Drawn` 에 다시 구해 적는다.
점 이름은 대문자 A ~ Z, 문자는 기울인 a · b · k · m · n · p · q · r · x · y 가 글자 표(`glyphs.ts`)에 있다. 표에 없는
글자는 «이름표의 글자 모양이 다릅니다»로 걸린다 — 표를 넓히는 일은 바탕 담당에게 알린다(기울인 대문자는 A ~ H, P ~ Z).

**대응 그림**(함수 단원) — `families/high/mapping.ts` 의 `mapping({ sets, arrows })`.
`sets` 는 둘(대응 · 함수) 또는 셋(합성함수) `{ name: "X", items: ["1", "2", "a"] }` — 원소는 위부터, 한 집합에 여섯까지,
글자는 짧게(넓으면 멈춘다). `arrows` 는 `[앞 집합 차례, 그 원소 차례, 다음 집합의 원소 차례]`(모두 0부터). 화살표가 없는
원소와 둘인 원소(함수가 아닌 대응)도 그대로 적는다. 검산: `check` 에서 `graph.mapping` 으로 그림의 대응을 읽고,
`withGraph(…, { mapping })` 에 발문에서 다시 구한 대응을 적는다.

```ts
figure: mapping({
  sets: [{ name: "X", items: ["1", "2", "3"] }, { name: "Y", items: ["a", "b", "c"] }],
  arrows: [[0, 0, 1], [0, 1, 0], [0, 2, 1]],
}),
```

**벤 그림**(집합 단원) — `families/high/venn.ts` 의 `venn({ universe, sets, layout, cells, shade })`.
`universe` 는 전체집합의 이름(없으면 네모를 안 그린다) · `sets` 는 이름 둘 또는 셋(대문자 하나씩) · `layout` 은 원 둘의 자리
`"meet"`(기본) · `"apart"`(만나지 않음) · `"inside"`(둘째가 첫째 안 — 부분집합), 원이 셋이면 늘 만난다. 칸은 «어느
집합에 드는가»로 적는다: `in: ["A"]` A 에만 · `["A", "B"]` 둘 다(셋이면 C 에는 안 듦) · `[]` 어느 것에도 안 듦(전체집합이
있을 때만). `cells: [{ in, items }]` 은 칸의 수나 원소(세로로 적힘, 비우면 빼면 된다), `shade: [["A"], …]` 은 빗금 칸.
모양에 없는 칸(만나지 않는 두 원의 `["A", "B"]` 등)을 적으면 멈춘다. 검산: `graph.venn` 으로 칸 · 빗금 · 자리를 읽고
`withGraph(…, { venn })` 에 다시 구한 것을 적는다.

같은 발문에 그림만 다른 문항은 그림의 내용(`figureKey` — 벤의 칸 · 대응 · 그래프에서 다시 읽은 것)이 다르면 다른
문항이다(유형 안의 중복 검사 · 고르는 쪽 · 공용 검사 courseChecks — 열쇠는 `figureKey.ts` 의 `stemWithFigure` 하나).
발문의 자리(slots)가 앞 문항과 같은 그림 문항은 조건값에 그림 지문이 붙는다(처음 나온 문항은 그대로). 집합 이름만 맞바꾼 벤 · 원소를 적은 차례만 다른 칸은 같은 그림이다.

**보기마다 그림인 객관식**(«다음 중 함수의 그래프인 것은?» — 2026-12-24) — 경우(`make`)에 `choiceFigures: [정답 그림,
…wrong 의 차례대로 넷]` 을 적고, 유형에 `choiceFigure(slots, form, graph, figure) => ({ meets, drawn })` 을 둔다.
`meets` 는 그 그림이 발문의 조건을 만족하는지를 **그림에서 다시 읽어** 답하고(정답 그림 하나만 참이어야 한다), `drawn` 은
`withGraph` 처럼 그림의 부품을 다시 구한 것이다(그림마다 `graphFaults` 로 견준다). `answer` · `wrong` 의 값은 지면에
안 나오는 이름(«포물선» · «원»)이고, 보기 글은 모두 «[그림]», 그림과 정답 번호는 함께 섞인다. 발문 그림(`figure`)과 같이
쓰지 않는다 · 객관식만. 다섯 그림은 내용이 서로 달라야 하고 다섯 합이 60KB 를 넘으면 채택에서 멈춘다(그래프 하나가
data URL 로 5 ~ 7KB). 본보기는 `src/__tests__/helpers/highChoiceFigureSample.ts`(시험용 — 유형 목록 밖)이고, 지면은
`npx tsx --conditions=react-server scripts/qa/high-items/choice-figure-sample.tsx make <행.json>` 뒤
`npx tsx --require ./scripts/qa/css-module-stub.cjs scripts/qa/high-items/choice-figure-sample.tsx paper <행.json> <png>` 로
본다. 실물 검수는 `/dev/print-check` 의 «고등 자체 문항 — 보기마다 엔진이 그린 그래프»(대기)다. 본보기 지면은 화면 탐침으로
통과했다(2026-12-24 — 번호와 그림 겹침 0 · 다섯 그래프 또렷).

🔴 **교재에 넣기 전에 열어야 할 두 곳**(보기 그림은 data URL 로 실린다 — 지금은 학습지 · 시험지 · 해설 지면만 받는다).
고등 문항은 아직 교재 문항 고르기(`src/lib/problem/provenance.ts` 의 `engineProblemWhere` — `high:` 접두사가 없다)에 들지 않아
지금은 고치지 않았다. 고등 문항을 교재에 열 때 이 둘을 같이 연다:
1. `src/lib/textbook/snapshotFromProblem.ts` 의 `FIGURE_PATH` — `/figures` · `/figures-svg` 경로만 받아, data URL 그림이면
   «그림 주소를 읽을 수 없습니다»로 교재 스냅숏이 실패한다. `data:image/svg+xml` 은 `figurePrintSize.ts` 의 `figureSvgFromUrl`
   로 SVG 를 꺼내 굳히는 길이 필요하다(인라인 SVG 와 같은 검사 · 보기 짝 `choiceFigureIndex` 는 그대로).
2. `src/contracts/textbookExchange.contract.ts` 의 `figureUrls` — 한 줄 4,000자 상한이라 보기 그림 하나(5 ~ 7KB)가 걸린다.
   교재 묶음 주고받기에 넣으려면 data URL 의 상한을 따로 둔다(문항 하나 60KB — `CHOICE_FIGURES_MAX_BYTES`).

## 6. 새 과목을 더할 때(바탕 담당)

1. `reasoning/high/courses.ts` 의 표에 줄 하나(코드 머리 · ID 머리 · 성취기준 머리 · 대단원 → 내용 영역 · 뒤 과목의 말 ·
   `perType` · `perBundle` · `perLesson` · `folder`).
2. 차시 표 `reasoning/high/courses/<폴더>.ts`(시드와 글자까지 같게 — `npx tsx scripts/qa/high-items/seed-lessons.ts <과목>`
   이 시드의 차시를 적는다)와 `courses/rows.ts` 에 한 줄, `curriculum.ts` 의 `HighCourse` · `reasoning/types.ts` 의
   `ReasoningGrade` 에 이름 하나, 채택 계약(`reasoningAdoption.contract.ts` 의 `highItemAdoptionRequestSchema`)에 이름 하나.
3. `npx tsx scripts/qa/high-items/scaffold-course.ts <과목>` 이 차시 폴더와 모음 파일을 만든다. 빈 목록 파일
   `src/lib/problem/highItemEntries.<폴더>.json` 을 두고 `engineProvenance.ts` 가 읽게 한다.
4. `highReasoningRegistry.test.ts` 에 그 과목의 시드 대조를 더한다.
