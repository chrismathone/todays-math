# 09 — 도형 SVG 엔진 사용 지침 (testchanger figure engine)

> **작업 전 필독.** 2026-08-14 실제 사용에서 낸 오류를 전부 적어 둔다.
> 같은 실수를 반복하지 말 것. 새 오류를 만나면 §4에 추가한다.
> 초등(큐브) 그림은 **§2.1 · §4-6~4-13 · D-61**. 엔진이 정규화되지 않은 채로
> FigureSpec 일회성을 쌓지 말 것.

## 0. 위치와 진입점

엔진은 **저장소 안**에 있다 — `vendor/figure-engine/core/` (원장님 지시 2026-08-19
「엔진을 우리 프로젝트로 가져와. 계속 사용할거같으니까」). **이식하지 않고 그대로
호출**한다 — 「이식하지 않는다」는 **TypeScript 로 다시 쓰지 말라**는 뜻이고,
파이썬 원본을 저장소에 두는 것은 그 결정과 어긋나지 않는다.
SVG를 사전 생성해 문자열로 DB에 저장하는 방식이다.

가져온 것은 네 모듈뿐이다(`figure_svg` · `figure_scene` · `figure_solid` ·
`figure_quality`, 합 240KB). **제3자 의존이 없다** — 모듈 최상단은 표준 라이브러리만
쓰고, numpy·PIL 은 래스터 보조 함수 **안**에서만 불린다. `vendoredFigureEngine.test.ts`
가 그 성질을 잠근다(최상단에 올라오면 빨개진다).

⚠️ 경로 우선순위: `FIGURE_ENGINE_PATH`(있으면) → **저장소 안 vendor** → `F:\시험지변환기`.
원본 드라이브를 **마지막**에 두는 이유는 저장소가 정본이 되게 하려는 것이다 —
원본이 앞서면 두 벌이 갈라져도 아무도 모른다. 순서도 검사로 잠겨 있다.

⚠️ 종전에는 `F:\시험지변환기` 만 봤다. **그 드라이브가 없는 컴퓨터에서는 도형이
통째로 안 그려지는데, 실행해 봐야 드러났다.**

> ⚠️ **2026-08-19 정정.** 이 문서는 오래 `D:\시험지 한글화` 를 적어 두었으나 그 경로는
> **없다**(적대적 리뷰에서 드러남). 실제 위치는 위 경로다. 코드는 경로를 박지 않고
> `FIGURE_ENGINE_PATH` 환경변수를 먼저 본다 — 없으면 위 기본값.
> 「없다」를 적을 때는 무엇을 보고 없다고 했는지 함께 적을 것(CLAUDE.md 2026-08-18).

### 0.1 제품에서 부르는 길 (D-55, 2026-08-19)

AI 문제 변형이 도형을 **새로 그린다**. 사람이 파이썬을 직접 부르지 않는다.

```
AI(figureSpec v2 JSON)
  → src/lib/figure/renderFigureSpec.ts   (Node: 프로세스 하나 띄워 stdin/stdout)
  → scripts/figure/render_spec.py        (render_figure_spec + sanitize_svg)
  → Problem.figureSvg
```

**SVG 의 유일한 생산자는 서버다.** 미리보기에서 본 도형도 채택할 때는 **스펙으로**
되돌아와 서버가 다시 그린다 — 브라우저가 준 마크업을 저장하면 지면·화면에 남는
주입 통로가 된다. 스펙 검증은 **엔진이 정본**이고(허용 키 밖은 `FigureSpecError`)
TypeScript 쪽에서 다시 좁히지 않는다. 두 벌이 되면 갈라진다.

```python
import sys; sys.path.insert(0, r"F:\시험지변환기")
from core.figure_scene import compile_figure_spec   # 구조화 스펙 → 검증된 SVG
from core.figure_svg   import line, txt, circ, curve_path, arc, rangle, ...
from core.figure_solid import View                  # 3D 사방투영
```

| 모듈 | 역할 |
|---|---|
| `core/figure_scene.py` | **FigureSpec v2**(구조화 스펙) → 검증·렌더. LLM이 JSON만 내면 되는 안전 경로 |
| `core/figure_svg.py` | 2D 프리미티브(선·호·각도표시·치수선·곡선·라벨). 강력하지만 코드 작성 필요 |
| `core/figure_solid.py` | 공간도형(사방투영 `View`, 정투영 `Camera`, 평면·정사영) |
| `core/figure_quality.py` | 픽셀 린트 + `sanitize_svg`(보안 경계) |

## 1. 2계층 구조 — 어느 쪽을 쓸지 먼저 정한다

**계층 A — FigureSpec v2 (권장, LLM이 생성)**
평면도형·원 계열은 전부 여기서 해결된다. 스키마가 엄격해 잘못된 스펙은 **조용히 통과하지 않고 예외**가 난다.

허용 최상위 키: `version`(=2) · `theme` · `canvas` · `background` · `style` ·
`points` · `circles` · `segments` · `arcs` · `regions` · `angles` · `dimensions` · `labels` · `leaders`(지시 화살표 — 아래) · `frame`(틀 — 아래)

**채색 축 (2026-08-23 신설)** — 색칠 넓이·끈 둘레 문항용:
`regions`(선분·호 사슬로 닫힌 경계를 옅게 채움) · `arcs`(호 조각 스트로크) ·
`circles.draw:false`(작도용 원 — 호의 기준으로만 쓰고 그리지 않음).
경계 사슬이 점 이름으로 끝→시작 연결돼 닫히지 않으면 **던진다**. fill 은 옅어야
한다(휘도 하한). 채색 레이어는 잉크 최하단, `regions` 없으면 기존 SVG 바이트 불변.

```python
"circles": {"c": {"center":"O","radius":60,"draw":False}},
"arcs": {"arcAB": {"circle":"c","from":"A","to":"B","dir":"ccw"}},
"regions": {"shade": {"boundary":[{"seg":["O","A"]},
    {"arc":{"circle":"c","from":"A","to":"B","dir":"ccw"}},
    {"seg":["B","O"]}], "fill":"#f2d5c8"}}
```

```python
spec = {
  "version": 2,
  "points": {"O": [0,0],
             "A": {"type":"on_circle","circle":"c","angle":60},
             "P": {"type":"intersection","segments":["AC","BD"]}},
  "circles": {"c": {"center":"O","radius":85}},
  "segments": {"AB": ["A","B"]},
  "angles": {"angA": {"vertex":"A","points":["B","D"],"label":"∠A"}},
  "dimensions": {"dimAB": {"points":["A","B"],"label":"10 cm","side":"auto"}},
  "labels": {"A":"A","B":"B"},
}
svg = compile_figure_spec(spec).render_svg()
```

점 레코드에 `"dot": true` 를 주면 선분 · 각 없이도 그 점을 찍는다(원의 중심 — 2026-12-09, 초3 2-3-3).
`style.show_points` 와 상관없고, 그 점의 이름표는 점을 비켜 앉는다. 길이 0.2 선분으로 점을 찍던 우회는 쓰지 않는다.

선분 레코드에 `"arrows": "both" | "start" | "end"` 를 주면 그 끝에 채운 화살촉을 단다(곧은 양쪽 화살표 — 겨냥도의 «높이», 2026-12-09 초6 1-2-2 f3).
점선 치수 곡선(`dimensions`)과 다른 것이다 — 모서리 옆에 나란히 긋는 곧은 치수에 쓴다.

**변 이음(2026-12-18 원장님 «모서리 홈»)** — v2 엔진은 끝점을 나누는 같은 색 실선 변의 바깥 모서리에 채운 이음 조각(`figure_scene._corner_join_fragments`)을 덧그린다. 🔴 **이음은 꼭짓점 밖으로 반 굵기 H 를 넘지 않는다**(같은 날 — 예각 miter 끝이 꼭짓점 라벨 세리프에 닿아 스캔 다시 그리기에서 0em 닿음 다섯 장): 안쪽 각 90° 이상(직각 · 둔각)은 miter 를 **바깥 이등분선 위 H 에서 평평하게 자른다**(직각 꼭지 1.414H → H · 모서리가 각져 보인다), 90° 미만(예각)은 **순수 bevel**(두 butt 바깥 모서리 c1–c2 를 잇는 현 — 이음 잉크가 옛 두 선의 볼록 껍질 안이라 라벨 틈이 이음 전과 같다). 경계 `_CORNER_BEVEL_BELOW` = 90°(소수 반올림 직각을 위해 0.5° 여유): «H 에서 자른 끝이 옛 볼록 껍질 밖으로 나가기 시작하는 각»은 없다 — 이등분선 위 옛 잉크 끝은 현(H·sin(θ/2))이라 H 에서 자른 끝은 어느 각이든 그 밖이다. 90° 에서 그 차이는 0.29H(기본 라벨 약 0.017em)이고 60° 0.5H · 30° 0.74H 로 빨리 늘어, 리드 결정 «직각 · 둔각은 자름, 예각은 bevel» 을 그대로 90° 에 둔다. 둥근 이음은 없앴다. 변 `<line>` 의 끝점 · 길이는 그대로 · 외톨이 끝은 butt · 점선 · 화살촉 끝 · 색이 다른 변 · 180° 넘는 틈이 없는 갈래(한 직선 · 세 갈래)는 조각 없음. 출력은 색마다 `<path data-figure-role="corner-join">` 하나를 `<svg>` 바로 아래 **맨 끝**에(도형 표지를 세는 검사는 이 속성으로 뺀다 — 허용 목록은 `figure_quality.py` · `src/lib/textbook/assets.ts` · 꼴은 암묵 lineto 뿐 — `<circle>` · 곡선 · 호 `A` · `M … L … L …` 없음 — 첫 `<path>` · `svg > g > path` · 채운 원 = 점으로 읽는 검사와 안 섞인다). 요청문에 칸이 없다(끌 수 없음) — 시험 `scripts/figure/test_v2_corner_joins.py`. v1(`figure_svg.py`) · 초등 엔진은 그대로다.

**엔진 출력이 바뀌면 강의 확인 문제의 그림도 다시 굽는다(2026-12-24).** 강의 그림은 수록 판 지문 · 검수 기록 · 교재 명부 · 운영 적재 키에 함께 묶여 있어 SVG 만 고치면 안 된다. 차례: ① `python scripts/figure/test_lecture_check_figures.py`(어긋난 그림을 찾는다) ② `npx tsx scripts/import/lectureChecks/rebakeFigures.ts` 드라이런 → `--write`(차이가 모서리 이음뿐인 그림만 바꾸고 넷을 함께 맞춘다. 다른 것도 달라졌으면 쓰지 않고 목록만 낸다 — 사람이 다시 검수한다) ③ `replaceEdition.ts` 드라이런 → 승인 뒤 `--apply`(운영 행을 지우거나 새로 넣지 않고 그 자리에서 옮긴다 — 문항 코드는 그대로).

**그림 틀 `frame`(2026-12-19, 스캔 다시 그리기 8차)** — 기본 `"points"` 는 예전 그대로 모든 점을 틀에 넣는다. `"ink"` 를 주면 **그려지는 것만** 넣는다: 찍지 않는 점(그리지 않는 작도 원 `circles.draw:false` 의 중심 · 다른 점을 짓는 데만 쓴 보조점)은 틀을 키우지 않는다(J20901-A84 — 작도 호의 중심 일곱이 그림 밖 멀리 있어 틀이 텅 빈 채 컸다). 그 점을 지나는 선 · 호 · 라벨은 제 잉크로 틀에 든다. 🔴 기본값은 바꾸지 않았다 — 기본을 바꾸면 스캔 요청문 18장의 틀이 바뀐다(검수를 지난 바이트).

**세 점 호 `arcs.*.through`(같은 날)** — `{"from": "A", "through": "m", "to": "B"}` 는 세 점을 지나는 원호를 엔진이 푼다. 호 끝이 **점 그 자체**라 «그리지 않는 원 + on_circle 끝점»처럼 끝점 각을 어림해 호 끝이 꼭짓점에서 떨어지는 일이 없다(J20901-A80). `circle` · `dir` 은 같이 주지 않는다(방향은 through 를 지나는 쪽) · 세 점이 한 직선이면 거절 · 중심은 숨은 보조점이라 `frame` 과 상관없이 틀에 안 든다 · `dash` · `stroke_width` · `tone` 은 그대로 받는다. 점 `through` 는 곡선 위 한 점(꼭대기 근처)을 원본에서 읽어 준다.

**라벨의 쌓는 분수 · 벡터 화살표(같은 날)** — v2 라벨이 `\frac{a}{b}` · `\dfrac` · `\tfrac` 와 `\vec{a}` · `\overrightarrow{AB}` 를 받는다(종전에는 «모르는 명령»으로 거절). 지면 조판은 MathJax, 자리 잡기는 TS 가 잰 치수(높이 포함)를 쓴다 — 분수 라벨은 위아래로 높아 그만큼 선에서 떨어진다. 🔴 글줄 수식의 `\frac` 은 TeX 대로 **작은 분수**다 — 교과서처럼 본문 크기 분수는 `\dfrac`(HAL0203-A23 · HAL0212-A41). 화살표 `\vec` 은 TeX 의 짧은 화살표, 글자보다 긴 화살표는 `\overrightarrow{a}`(HGE0304-A21 원본 꼴). 점 이름 화살표는 `\overrightarrow{\mathrm{AB}}` — 명령이 든 라벨에는 «대문자는 정자체» 규칙이 안 걸린다(`labelTex.toTex`, 예전부터).

**수식 라벨 안의 소문자는 변수다(2026-12-19 9차)** — `$y=ax$` 의 `ax` 는 기울임으로 나간다(종전에는 `$…$` 안의 영문 두 글자 이상을 전부 `\mathrm` 으로 묶어 정자체였다 — 그리는 쪽이 `a{x}` 로 우회했다). `$…$` 안에서 정자체로 남는 것은 **대문자가 든 이어짐**(점 이름 `AB` · `mL`)과 **단위 · 함수 낱말**(`cm` · `km` · `kg` · `min` · `sin` · `log` …, TS `labelTex.MATH_WORDS` = 파이썬 `label_markup._MATH_WORDS` — 둘을 같이 고친다)뿐이다. `$` 없는 글 라벨은 예전 그대로(낱말은 정자체). 전수 견줌: 스캔 요청문 2,345장 · 운영 문항 그림 14,997장(라벨 84,667) · 작업실 문서에서 바뀌는 라벨 0 — 지금 있는 라벨은 모두 `a{x}` 우회거나 단위다.

가는 **굽은 지시 화살표**(«2x°» 에서 각 호를 가리키는 화살표)는 `"leaders": {"L1": {"from": "K", "to": "a2", "bend": -0.4, "at": 0.7, "head": "end"}}` 로 쓴다(2026-12-18, 스캔 다시 그리기).
**엔진 10차(2026-12-19)**: `leaders` 의 `style:"hollow"` 는 **속 빈 곧은 화살표 ⇨**(«바뀐다 · 옮긴다» — from → to, `bend` · `head` · `at` 없이 · 8px 이상 · 굵기는 길이에 맞춤). `regions` 의 `round`(0~60px)는 곧은 변 영역의 모서리를 둥글린 판(J20902-A65 의 회색 판). 주지 않으면 예전 바이트 그대로.
`from`·`to` 는 점 · 각 이름 또는 `[x, y]` — 라벨이 붙은 이름에서 시작하면 그 라벨 상자에서 틈(0.25em)을 두고, 각 이름을 가리키면 촉 꼭짓점이 그 호 위(`at` 0~1, 기본 0.5 · 직각이면 사각형 바깥 모서리)에 정확히 선다.
`bend`(−1~1, 기본 0.25)는 현 길이 배만큼 휘고 양수면 가는 방향의 오른쪽(화면 기준)으로 · `head` 는 `end`(기본) · `start` · `both`. 줄기는 각 호 · 치수와 같은 표시 굵기, 촉은 작은 채운 삼각형이고 줄기는 촉 밑동 한가운데서 끝난다. 다른 라벨을 지나가면 던진다.
🔴 `arcs` + 짧은 `arrows` 선분으로 흉내 내지 않는다 — 화살대가 도형 선 굵기로 두껍고 줄기 끝이 촉 밖으로 삐져나와 검수에서 13장이 걸렸다. 스캔 작업의 `_scale` 은 점 좌표만 곱하므로 끝은 `[x, y]` 보다 **점 이름**으로 준다.
`from`·`to` 에 **치수 이름**도 된다 — `from` 은 그 치수의 값 글자에서, `to` 는 그 곡선 위(`at` 0~1, 기본 0.5). 같은 이름 둘(`{"from": "dx", "to": "dx"}`)은 «값 → 제 곡선» 화살표다(값을 `label_at: [dx, dy]` 로 떼어 놓았을 때).
**짧은 현의 값을 곡선 밖으로(엔진 11차 확인 — 새 칸 없음)**: 값 곁이 막힌 짧은 치수(J10703-A29 축까지 1 cm — 값 상자가 위 회전 화살표 · 아래 변 · 축에 끼어 어느 `side` · `label_at` · `font_size` 로도 거절)는 `label_at: [dx, dy]` 로 값을 비어 있는 자리에 두고 `"leaders": {"L1": {"from": "d1", "to": "d1"}}` 로 «값 → 제 곡선» 화살표를 단다(A29: `bow 0.12` · `side right` · `cross true` · `label_at [-28,-22]`).

**치수 배치 덧칸**(2026-12-18, 스캔 다시 그리기 «C 치수 배치» 35장 — 주지 않으면 출력이 한 바이트도 안 바뀐다):

| 칸 | 꼴 | 뜻 |
|---|---|---|
| `bow` | 0 < bow ≤ 1 | 곡선 꼭대기가 현에서 «현 길이 × bow». **딱 그 자리 하나**(벌어짐 사다리 없음 — 막히면 거절). `offset`/`curvature`(px)와 같이 못 쓴다. 🔴 `curvature` 는 «휨 비»가 아니라 **px 오프셋의 별칭**이고 `_scale` 이 안 곱한다 — 비로 주려면 `bow` |
| `lean` | −0.4 ~ 0.4 (기본 0) | **엔진 11차(2026-12-19)** — 휨 꼭대기를 현을 따라 민다(현 길이 비 · 양수 = 둘째 점 쪽). 좁은 쐐기 안 짧은 치수의 한쪽 팔이 **이웃 변에 묻힐 때**(J20602-A38 의 D→C 가 BC 에 · J20705-A46 의 G→C 가 BC 에) 꼭대기를 **묻히는 끝의 반대쪽**으로 민다 — 그 끝의 팔이 현 쪽으로 서서 이웃 변 위로 들어온다(끝에서 이웃 변과 이루는 각 ≈ 현과의 각 − atan(2·bow ÷ (0.5+|lean|))). 원장님 원칙(꼭짓점→꼭짓점 · 가는 점선)은 그대로 — 두 끝은 움직이지 않는다. 쓰임: A38 `{"bow":0.3,"lean":-0.4,"label_at":"on_center"}`(cross 없이) · A46 `{"bow":0.22,"lean":-0.38,"label_at":"on"}`(값이 곡선 가운데를 끊고 G 아래 · BC 에서 떨어진 높이 — 원본 꼴). 같음 표지(`tick`)와는 못 쓴다 |
| `side` | 기존 + `"out"` · `"in"` | 그려진 도형의 바깥 · 안. 현 한가운데에서 그쪽으로 반직선을 쏘아 선에 닿으면 안. 오목한 도형(ㄴ자 · 계단)에서도 맞다. 그쪽이 없으면(도형 안 대각선의 «out») 거절 |
| `cross` | `true` \| [이름…] | 점선 곡선이 그 선분 · 각 표시(직각 사각형 포함) · 호 · 원 · 점 · **다른 치수 곡선**을 건너도 된다(치수끼리는 어느 쪽에 적어도 짝으로 연다). **값 글자는 여전히 아무것도 못 덮는다** |
| `label_at` | 0~1 \| `"out"` \| `"in"` \| `"out_along"` \| `"in_along"` \| `"on"` \| `"on_center"` \| [dx, dy] | 값 자리 — 곡선 위 그 자리(점선 틈이 거기) · 곡선 바깥 옆 · 곡선과 현 사이 · 꼭대기에서 px. 곡선 밖에 둔 값은 짧은 현이라고 **줄이지 않는다**(좁으면 `font_size` 를 직접). `"out"/"in"` 은 꼭대기와 값 사이에 선이 끼면 그 너머로 넘어가지 않는다.<br>**`"out_along"/"in_along"`**(2026-12-19): `"out"/"in"` 과 같되 꼭대기 한 자리가 아니라 곡선 위 t 를 가운데부터 바깥으로 미끄러지며(0.03 걸음 · 0.17~0.83) **그 자리 곡선의 법선** 쪽으로 값 상자를 곡선에 붙여 본다. 좁은 쐐기 안 치수(J20705-A46 ∠GCB 안 «12 cm» — `bow 0.2` · `cross true` · `font_size 14`)처럼 꼭대기 옆이 막힐 때. 곡선은 끊기지 않는다.<br>**`"on"`**(2026-12-18 — 원장님 원칙 «값은 곡선 가운데를 끊고 앉는다»를 짧은 현에서도): 값이 곡선을 **끊고** 앉되 **양쪽 팔이 다 보이는** 자리를 엔진이 고른다 — 곡선 위 t(가운데부터 0.32~0.68) × 법선 비킴(걸친 채로만) × 휨(`bow` 를 안 주면 0.22 → 0.85 사다리, 주면 그 하나).<br>**`"on_center"`**(2026-12-19): `"on"` 과 같되 🔴 **값 상자 중심이 곡선 위**다 — 법선으로 비키지 않는다. `"on"` 의 비킴은 값이 곡선 끊긴 자리를 떠나 곡선 밖에 뜰 수 있다(J20504-A32 · J20602-A38 «4 cm» · «2 cm»). 자리가 없으면 **거절**한다 — 그리는 쪽이 `bow` · `side` · `cross`(· 막힌 점 라벨의 `dx/dy`)를 바꾼다. 새로 그리는 짧은 현은 이것을 먼저 쓴다. `"on"` 은 검수를 지난 그림의 바이트 때문에 옛 꼴 그대로 둔다. 곡선이 값 상자에 한 번 들었다 나오고 앞뒤 팔이 둘 다 8 이상인 자리만 받는다. 점선 틈은 곡선이 값 상자에 드나드는 자리 그대로(종전 틈은 «값을 현에 비춘 폭»이라 짧은 현에서 곡선이 거의 다 지워졌다). 🔴 짧은 현(≈ 100 미만)에서는 `bow` 를 빼고 엔진에 맡긴다 · 값을 곡선 밖에 두는 우회(`"out"` · [dx, dy])는 검수가 거절했다 |
| `ticks` | 1~3 | 값 대신 같음 표지를 그 수만큼(`tick: true` 는 1). 값 · `tick: false` 와 같이 못 쓴다 |
| `stroke` | `"dash"`(기본) \| `"dot"` | **원본 꼴**(원장님 12-18 «치수선이 원본처럼») — 가는 둥근 점(굵기 0.9 · 간격 2.1) · **두 끝이 꼭짓점에 정확히 닿는다**(`inset` 은 0 이어야 한다 — 원장님 원칙 «치수선은 꼭짓점에서 꼭짓점까지») · 값은 제 크기로 곡선 가운데를 끊고 앉는다(현 쪽으로 넘치면 꼭대기에 걸친 채 바깥으로 비킨다 — 원본 «3a+b»). 꼭짓점 둘레 12 안의 곡선은 그 꼭짓점의 변 · 직각 표지 · 라벨과 닿아도 된다 |

**같은 각 · 같은 길이 표지 자리**(2026-12-18 — 주지 않으면 출력이 한 바이트도 안 바뀐다):

| 칸 | 꼴 | 뜻 |
|---|---|---|
| `angles.*.mark` | `"dot"` \| `"cross"` \| `"dots"` | 같은 각 표지 •(채운 점) · ×(지면 대각 — 각 방향 따라 돌리면 «+» 로 읽힌다) · ••. **호 대신** 이등분선 위, 각 반지름(`radius`)의 0.72 배에 앉고 좁은 각이면 두 변에 안 닿게 더 깊이 간다. `arcs` · `right` 와 같이 못 쓴다. 점은 `<circle>` 이 아니라 채운 path(점 표기 `dot:true` 와 안 섞인다) · 라벨 · 치수는 이 잉크를 피한다 |
| `segments.*.parallel_head` | `"open"`(기본) \| `"filled"` | 평행 표지 꼴 — `"filled"` 는 » 대신 밑이 오목한 **채운 촉**(길이 9 · 반폭 3 · 이중이면 꼭짓점 사이 7). 원본 J20505-A94 · J20602-A38 꼴. `parallel` 이 있어야 한다 |
| `arcs.*.stroke_width` · `arcs.*.tone` · `circles.*.tone` | 0.6 ~ 5 · `"gray"` | 작도 자국(컴퍼스 호 · 원)을 원본처럼 **가는 회색**으로 — 예 `{"stroke_width": 0.8, "tone": "gray"}`(J10506-A38 · A56 …). 회색은 이름 하나(`#777777` — 흑백 지면에서 검은 선과 갈린다 · 원본 잉크 심 실측 80~110/255). 안 주면 호는 `style.segment_width` 검은 선 그대로. 원의 `tone` 은 `draw: false` 와 같이 못 쓴다 |
| `circles.*.stroke_width` | 0.6 ~ 5 | 원 둘레 굵기. 변 위 ○ 같음 표지는 가는 선(0.8 — J20507-A61 f3). 안 주면 `style.circle_width`(1.9). `draw: false` 와 같이 못 쓴다 |
| `segments.*.mark_at` | 0 < 값 < 1 | 같음(`ticks`) · 평행(`parallel`) 표지가 앉는 자리(p1→p2 의 비). 종전에는 선분 위에 얹힌 점을 피해 «가장 넓은 빈 구간의 한복판»에 앉았다 — 원본이 점을 아랑곳 않고 한가운데에 적었으면 `0.5`(J20503-A42 · A47 외심 O). 🔴 점을 선분에서 비켜 우회하지 않는다. 표지가 끝을 넘으면 그대로 거절 |

**스캔 다시 그리기 권장값(원본 꼴)** — 치수마다 `"stroke": "dot"` 를 늘 주고 `label_at` · `inset` · `offset` · `curvature` 는 주지 않는다. 휨은 `bow` 로:

| 자리 | `bow` | 본보기 |
|---|---|---|
| 도형 밖 긴 변(밑변 · 옆변) | 0.12 ~ 0.15 | J20107-B14 `3a+2b` 0.12 · `3a+b` 0.15 · J10301-D14 `10 cm` 0.12 |
| 짧은 변 · 꺾인 변 바깥 | 0.18 ~ 0.25 | J10301-D14 `5 cm` 0.18 · `x cm` 0.25 |
| 도형 안 곡선(`side: "in"`) | 0.15 | J10301-D14 `y cm` · J20501-A61 `6 cm` · J20501-A86 `8 cm` |
| 안쪽 좁은 구석 · 같은 끝점 겹침 | 0.25 ~ 0.4 | J20501-A75 `x cm` 0.25 · J20501-A16 `x cm` 0.4(안쪽 `4 cm` 0.2 아래로) |

⚠️ 원본보다 휨이 깊어지는 것(A16 · A75)은 칸 탓이 아니라 `_scale:"fit"` 이 그림을 작게 잡아 16.8 단위 값이 상대적으로 커서다 — 좁은 구석은 `font_size` 14 로 맞췄다(A75 · A86).
기본(`stroke` 없음)의 끝이 꼭짓점에서 3 떨어지는 까닭: 요청문 기본 `inset` 3.0 — 띄움 0 의 끊은 선은 꼭짓점에서 이웃 변 · 직각 표지에 닿아 충돌로 거절된다(`dot` 은 꼭짓점 둘레를 충돌로 안 센다). 기본을 바꿀지는 리드가 정한다(스캔 요청문 865건 중 치수 있음 228 — dot 으로 바꾸면 228 모두 그림이 바뀌고, 어림으로 새로 거절 2 · 살아남 4).

```json
"dimensions": {
  "dAC": {"points": ["A", "C"], "label": "10", "bow": 0.12, "cross": ["BD"]},
  "dBE": {"points": ["B", "E"], "label": "3 cm", "side": "out", "bow": 0.1, "label_at": "out"},
  "bm":  {"points": ["B", "M"], "ticks": 2, "side": "left", "bow": 0.2},
  "dx":  {"points": ["bb", "cb"], "label": "$x\\,\\mathrm{cm}$", "bow": 0.3, "label_at": [0, 22]}
},
"leaders": {"Lx": {"from": "dx", "to": "dx", "bend": 0}}
```

⚠️ 스캔 작업의 `_scale:"fit"` 은 그림을 원본보다 작게 잡는 일이 많아 좁은 칸(도형 안 짧은 변)에 16.8 단위 값이 안 들어간다 — 그건 새 칸으로 안 풀린다(배율 · `font_size` 의 일). 실물 확인 도구는 `scripts/figure/dims_check/`(`tune.sh` 가 덧칸 후보를 제품 글자 폭으로 대어 본다).

**계층 B — 프리미티브 직접 조립**
FigureSpec v2에 **없는 것**: 곡선(함수 그래프)·입체도형·통계 그래프.
이때만 `figure_svg`/`figure_solid`로 f-string SVG를 조립한다.

```python
def wrap(w, h, body):
    return (f'<svg viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">'
            f'<rect width="{w}" height="{h}" fill="#fff"/>{body}</svg>')
```

## 2. 실증 완료 — 중1~고1 전 범위 (2026-08-14 육안 검수)

| 계층 | 도형 |
|---|---|
| A (FigureSpec) | 맞꼭지각, 삼각형 작도(치수선), 정오각형 내각, 원·부채꼴 중심각, 이등변삼각형, 평행사변형, 사다리꼴, 피타고라스(직각기호), 삼각형 닮음, 삼각비, 원의 현, 원주각·중심각, 원에 내접하는 사각형, 원의 접선, 좌표평면·직선, 원의 방정식, 점과 직선 사이 거리, 도형의 이동, 수직선 |
| B (프리미티브) | 이차함수 포물선, 절댓값 그래프, 반비례 그래프, 일차함수, 히스토그램, 산점도, 상자그림 |
| B (`View` 사방투영) | 직육면체, 삼각기둥, 사각뿔, 정육면체 대각선, 원기둥, 원뿔, 구, 전개도 |

## 2.1 초등 그림 — `elem-1` (D-61, 2026-08-20~21 원장님 육안)

FigureSpec v2 에 **없는 것**: 수 모형, 수 카드, 연산 상자, 곱셈표, 분수 조각, 이름 붙은 도형 묶음.
큐브수학 초등 교재가 이 부류다.

### 어느 계층인가 — **먼저** 정한다

| 그림 | 계층 |
|---|---|
| 각·원·삼각형 **작도**(치수선, 꼭짓점 A·B) | 엔진 A · FigureSpec v2 |
| 초등 위젯(수 모형·표·시계·분수 색칠·가/나 묶음) | **`elem-1`** |
| 삽화·사진 | `figureUrls` 오림. SVG 로 만들지 않는다 |

FigureSpec v2의 `segments` 객체에서 `emphasis:1`·`2`로 선분별 교재 색을 쓴다.
`stroke_width`는 선분 하나의 굵기(0.6~5 SVG 단위)다. 실선 두 무리를 구별할 때는
굵기도 달리 주고, 점선이 필요한 경우 `dash`와 함께 쓴다. 평행과 같은 길이 표시는 기본색을 쓴다.

`graph-1`의 `grid`는 `xStep`·`yStep`을 따로 받아 옅은 실선을 축과 데이터 뒤에 놓는다.
`graph-1`의 **`leaders`**(2026-12-19, 스캔 다시 그리기 8차)는 v2 `leaders` 와 같은 꼴의 굽은 지시 화살표다 — `{from:[x,y], to:[x,y], fromOffset?:[dx,dy], toOffset?:[dx,dy], bend?, head?}`. 끝은 그래프 좌표 + 화면 픽셀 비킴(라벨 옆에서 시작하게) · `bend`(−1~1, 기본 0.25, 양수 = 가는 방향 오른쪽) · `head` `end`(기본) · `start` · `both`. 줄기 굵기 1 · 촉 길이 8(축 촉과 같다) · 반폭 8/3. 라벨 «2» → 점근선(HC20311-A30) · «−2/3» → x 절편(HC20107-A23) · «y=f(x)» → 곡선(HC20307-A23).
**`angleArcs`** 는 `{vertex, from, to, radius?(6~120px, 기본 18), dir?("ccw" 기본 · "cw"), head?}` — 꼭짓점에서 from 쪽 반직선부터 to 쪽 반직선까지 도는 가는 호. `head` 를 주면 그 끝에 leaders 와 같은 촉 — 회전 화살표(α: x축 → OP · HAL0203-A23), 안 주면 각 표시(θ · HAL0212-A41). 그리스 문자는 `labels` 로 둔다.

**graph-1 원의 호 · 회색 선(2026-12-19 9차)** — `circles[]` 에 `arc:[시작각, 끝각]`(데이터 공간의 도 · 0 = +x · 90 = +y · 시작에서 **반시계**로 끝까지 · 폭 0~360 끝 제외)을 주면 그 호만 그린다 — 제1사분면 사분원은 `[0,90]`(J10405-C21 보기 ③). `segments` · `curves` · `circles` 에 `tone:"gray"` 를 주면 v2 작도 자국과 같은 회색(#777777)으로 — 원본이 회색으로 그은 기준선(J20402-A82 의 y=2x). 선분의 화살촉도 같은 색. `circles` 는 `strokeWidth`(0.8~5, 기본 1.7)도 받는다. 주지 않으면 예전 바이트 그대로.
읽기 안내선은 `segments[].dashed`로 그린다. 사분면 이름처럼 옅게 표시할 글자는
`labels[].muted:true`를 쓴다. `curves[]`의 `dashed`·`strokeWidth`는
곡선마다 적용한다. `type:"sine"`은 `period`, `amplitude`, `phase`(x=0의 위상, 도),
`yShift`(중심 높이), `domain`을 받는다. `axisBraces`의 `{from,to,label}`은 시간축
아래에 범위 하나를 중괄호로 묶는다.
`polygons[].hatch`는 다각형 내부에 옅은 빗금을 그린다. `"up"`은 왼쪽에서 오른쪽으로
올라가고 `"down"`은 내려간다. `rightAngles:[{vertex,points,size?}]`는 꼭짓점과
두 수직 방향의 점을 받아 직각 기호를 그린다. `size`는 화면 픽셀 단위다.

**모눈 위 도형 옮기기(엔진 5차 (J) 2026-12-09, 초4 1-4)** — 한 모눈에 처음 · 옮긴 도형을 `polygons`(옅게 칠한 깃발 · 굵은 화살표 모양) · `segments` 로 놓는다. `segments[].strokeWidth`(0.8~5, 기본 1.7)로 깃대(3) · 접는 굵은 점선(2.6, `dashed`)을 긋고, 맨 위 `marginRight`(0~240 픽셀)로 모눈 오른쪽 밖에 글 자리를 연다(칸 크기는 그대로). 🔴 `grid` 는 0 의 선을 축 자리라 건너뛴다 — 모눈 테두리가 빠지지 않게 범위를 `[1, n+1]` 로 잡는다(1-4-1 과 같이).

> ⚠️ **이 표는 「어느 엔진으로 그리나」를 말한다 — 「일감이 있나 없나」가 아니다.**
> **엔진 A 로 «그릴 수 있다»는 것은 「kind 가 있다」가 아니다.** 되풀이되는 그림은
> 불변식을 **kind 가** 지켜야 한다(D-61).
>
> 실측 근거 둘(2026-08-23, elem-figures): ⑴ 엔진 A 는 **준 좌표를 그대로 그린다** —
> 원·중심·치수선은 그려지지만 「지름 = 반지름 × 2」를 지키는 것은 **부르는 쪽**이고
> 문항마다 다시 맞춰야 한다. ⑵ 엔진 A 는 **직각을 «호»로 그린다**(`A 15.0 15.0`) —
> 초등 교과서의 작은 정사각형 기호가 아니다(`elem-1` 에는 `_right_mark` 가 있다).
>
> 이 줄을 넣는 이유: **독립적인 조사자 둘이 같은 날 같은 자리에서 미끄러졌다.**
> 둘 다 이 표의 첫 줄을 근거로 초3 원·초4 삼각형 작도·초4 정다각형·초6 원을
> 「기존(엔진 A) — 일감 없음」으로 판정했고, 바로 아래 D-61 문장이 있는데도 놓쳤다.
> 좌표를 재 보고서야 갈렸다. 문서가 그렇게 **읽히면** 읽는 사람 잘못이 아니다.
> (조사 원본: `docs/planning/tracks/elem-figure-demand-20260823.md` §7.3)

**반복되면 kind 로 규칙화한다.** 문항마다 FigureSpec 좌표를 맞춰 라벨을 띄우면
다음 문항에서 같은 결함이 다시 난다(2026-08-21 무작위 3차: 가/나 라벨, 사다리꼴 대각선, 곱셈표 글자).
한 종류가 두 번 나오면 `scripts/figure/elementary.py` 에 kind 를 넣고 **불변식을 테스트로 잠근다.**

스펙은 `version: "elem-1"` + `kind`. 모르는 종류·허용 밖 키는 예외.
렌더는 `scripts/figure/elementary.py`. 호출은 같은 `render_spec.py` —
`sanitize_svg` 를 같이 통과한다. **v2 키에 초등 종류를 섞지 말 것**(엔진 A 가 즉시 거부한다).

| kind | 쓰는 곳 |
|---|---|
| `numberCards` | 숫자 카드 여러 장 **엔진 5차 2026-12-09(초3 2-6-2)** — `perRow`(한 줄 카드 수 1~12 — 넘치면 다음 줄) · `size`(글자 9~18, 카드 폭은 가장 긴 글에 맞춤) · `title`(카드 위 글 한 줄, `$` 없이) · `beside`(elem-1 표 하나 — 오른쪽) · `besideBelow:true`(표를 카드 아래 가운데로 — 폭 480 을 넘을 때). 넷 다 없으면 옛 바이트. |
| `placeValue` | 100·10·1 카드 묶음 |
| `base10` | 백·십·일 수 모형. 키가 `rows`(+`equation`)뿐이면 옛 그림 그대로(문제은행 SVG — `test_elem_place_value.py` GOLDEN 이 바이트로 지킨다).<br>**`align:"place"`**(엔진 1차 2026-12-09, 초3 1-1): 줄 사이 천·백·십·일 **공통 열** · `heads:true` 자리 머리 · `rows[].label`(왼쪽)·`note`(오른쪽) · `rows[].thousands` 천 모형(정육면체, 앞면 = 백 모형) · 백 6개 이상은 «두 줄에 5개씩», 십은 10개 이상만 5개씩 두 줄, 낱개는 5개씩 세로 묶음(줄 테두리를 안 넘는다).<br>`exchange:{from,to,label?,rows?}` — 위로(낱개 10 → 윗자리 1)는 각 줄의 **끝에서부터** 10개를 강조색 고리로 묶고 첫 줄 `to` 칸에 점선 모형 1개, 아래로(윗자리 1 → 낱개 10)는 첫 줄의 마지막 모형에서 점선 상자 속 10개로. 화살표는 첫 줄 위로 굽고 라벨은 맨 위 줄 — 자리 머리가 있으면 머리와 한 줄 띄운다(붙으면 머리와 섞여 읽힌다). 천은 바꾸지 않는다(두 장면으로).<br>`title`·`caption`(배열 가능)·`then:{rows,title?,caption?}` — 같은 축척(칸 크기)의 오른쪽 장면과 가운데 화살표. `rows[].new:{…}` — 그 자리 마지막 n개만 옅은 채움 + **강조 테두리**(가는 막대는 채움만으로는 지면에서 안 보였다), 나머지는 흰 모형. `maxWidth`(160~480)로 원고 size 에 맞춰 칸을 2.4 → 1.6 까지 줄이고 못 담으면 던진다<br>**엔진 5차 (C) 자유 배치** `layout:"free"`: `rows:[[무리 \| {arrow:true}, …], …]`(줄마다 왼쪽부터) · 무리 `{model:thousand\|hundred\|ten\|one, count, perRow?, piles?(같은 수씩 무더기), loose?, fill?:light\|medium\|dark, split?:"columns"(판 세로 금 진하게)\|"cells"(막대를 작은 칸 열), boxEach?(모형마다 점선 묶음), ring?(무리 둘레), eachLabel?, label?:{text, side:above\|below\|right, at?}}` · `width` 240/340/480(칸 크기 자동, 최대 6) · `below:{boxes:n}\|{bottles:n}\|{table:[열 머리…]}` **엔진 5차 2026-12-09(초3 2-2)** — free 무리 `model:"plate"`(빈 접시 — perRow 로 접는다) · 무리 `zone`(옅은 점선 자리, ring 과 하나만) · 맨 위 `title`(수식 가능, 서버가 잰다). 위 · 아래 라벨이 무리보다 넓으면 양옆을 비운다(라벨 겹침 고침 — e6 1-3-3 f1 · 1-3-4 f1 이 조금 벌어진다). |
| `opBox` | 위 수 → 연산 상자 → 빈칸. 숫자에 맞춘 폭 — 넓은 막대 금지 |
| `sumBox` | 두 칸 + 아래 빈 합 칸 |
| `opTree` | 가로 세 칸. 연산 타원이 칸과 칸 사이 위에 앉는다 |
| `boxChain` | 엑셀처럼 열 맞춘 계단 (`219 → +462 ↑ □ → +138 ↑ □`) |
| `columnOp` | 세로셈 (덧셈·곱셈). `highlight` 로 자릿값 칸.<br>`heads:n`(1~4) 오른쪽부터 일·십·백·천 머리 · `marks:[{place,text?,box?,strike?}]`(엔진 1차) — 윗수 위에 강조색(`data-figure-emphasis="1"`)으로 작은 받아올림 수 · 빈 네모 · 빗금. `text` 배열은 아래부터 쌓고 `strike` 면 마지막 것만 남기고 빗금(0 → 10 → 9). 두 글자 수는 한 단계 작게. `tone:"gain"` 은 받은 양(«+10», 세 글자까지)을 바뀐 숫자와 **다른 색(강조 2 → 지면 `--tb-figure-emphasis-2`) · 더 작은 글자**로. 답 칸은 그대로 **엔진 5차 (G) 2026-12-09(초4 1-3-2)** — `grid:{places:2~6, carry?, partials?:0~3, hatch?:[{partial, place}]}` 자리 칸 틀: 옅게 칠한 열 머리(오른쪽부터 일 · 십 · 백 · 천 · 만 · 십만) · 낮은 받아올림 빈 줄 · 두 수 · 굵은 가로줄 · 빈 부분 곱 줄 · 칸 빗금(place 0 = 일) · 굵은 가로줄 · 빈 곱 줄. 수는 비운다(답 자리). heads · marks · result · highlight 와 함께 못 쓴다. |
| `longDivision` | 세로 나눗셈. `dividend`와 `quotient`는 소수 자릿수를 맞춘 수 문자열, `divisor`는 양의 정수다. `steps`는 `{subtract, remainder}`의 배열이며 `highlightRemainders`는 동그라미 칠 단계 번호(0부터)다. 소수 몫이 0으로 시작하면 뺄셈 단계는 소수 첫째 자리부터 준다. 자연수 몫과 나머지도 지원한다. 엔진은 단계마다 빼는 수와 나머지, 전체 몫을 검산하고 폭은 340 단위로 고정한다.<br>**엔진 5차 (A)(2026-12-09)**: 빈 틀 `frame:{boxes?, shadeBoxes?, rows?, arrow?}` — 이때 `quotient` · `steps` 는 **null**(답을 받지 않는다). boxes = 몫 줄 빈 네모(나뉠 수 숫자 자리, 소수점 빼고 왼쪽부터 0) · shadeBoxes 옅게 칠할 칸 · rows 빈 계산 줄 0/2/4/6(둘째 · 넷째 · 여섯째 줄 위 가로줄) · arrow {from, toRow} 내려 쓰기 점선 화살표. 몫 · 소수점 · 계산 값은 그리지 않는다 **칸 틀(엔진 5차 2026-12-09, 초3 2-2)** — frame 에 `stages:[{subtract:[자리], rest?:[칸]}]`(단마다 뺄 수 칸 · 짧은 가로줄 · 남은 수 칸 — rest 없으면 줄까지) · 칸은 자리 번호 또는 `{at, dashed?, note?}`(dashed = 다른 색 점선 칸, note = 칸 오른쪽 작은 글 «나머지») · `arrows:[{from, toStage}]`(나뉠 수 숫자 → 그 단의 남은 수 칸, 여럿) · `placeNames:{above?, below?}`(숫자마다 옅은 자리 이름 — 간격이 이름 폭만큼 넓어진다) · `digitRules`(나뉠 수 숫자 사이 옅은 짧은 금) · `quotientNote`(몫 칸 옆 «몫»). 이 키를 쓰면 칸 16×20 · 간격 24 이상, `rows`·`arrow` 와는 함께 못 쓴다. **소수 나눗셈(초6 2-2)** — 칸 틀에서는 `divisor` 가 소수 문자열(\"0.08\")이어도 되고, `shift:{places, newPoint?, oldPoint?:keep|faint}`(두 수 모두 옛 소수점에서 places 칸 오른쪽으로 숫자 아래 굽은 화살표 · newPoint 면 끝에 작은 점 · faint 면 옛 점을 흐리게 — places 는 나누는 수의 소수 자릿수) · `pad:{boxes:1~3, point?}`(나뉠 수 끝 빈 칸, point 면 4 → 4.□□). |
| `numberLine` | 수직선 한 줄(`max` · `min` · `step` 숫자 눈금 · `tick` · `hops` · `blanks` · `barTo` · `ranges`).<br>**엔진 3차(2026-12-09, 초5 1-1)**: `lines:[{label?,arrows:[{from,to,label?,side?}],braces?:[{from,to,label?}]}]`(1~4줄, **같은 축척** — 왼쪽 식 라벨 · 화살촉 있는 활과 양 끝 점 · 활 위 라벨 · 활 위에 묶는 괄호, 라벨 생략 가능) · `numbers`(적을 눈금 값만, 예 `[47]`) · `major`(0 부터 그 배수마다 긴 눈금) · `width`(240~480). 라벨은 `tapeRows` 형식(글/수식 조각). 이 키들이 없으면 옛 그림 바이트 그대로<br>**2026-12-09**: `lines[].points`(화살표 없는 칠한 점) · `lines[].endDots:false`(활 끝 점 안 찍음) · `unit`(눈금 수 줄 오른쪽 끝 단위)<br>**엔진 5차 (B)**: 줄마다 `min`·`max`(전체 축척 안 — 같은 거리 같은 길이) · `fit:true`(그 범위를 폭 전체에 — 줄마다 다른 범위) · `tick`·`major`·`numbers` · `points` 항목 `{at, label}`(점 위 라벨, 위 활이 떠나는 점이면 왼쪽 위로 비킴) · `tickLabels:[{at,label}|{at,blank:true}]`(눈금 아래 글 · 빈 네모, 그 자리 수는 안 적음) · `bold:[{from,to}]`(굵은 구간) · `axisArrow`(줄 끝 화살촉) **엔진 5차 2026-12-09(초5 1-4-5)** — `links:[{from:[줄, 값], to:[줄+1, 값]}]`(줄 사이 대응 점선 — 확대 수직선, 위 줄 수 아래에서 아래 줄 눈금 위까지) · 줄의 `upperTick`(축 위쪽에만 다른 간격의 눈금 — 그때 tick 눈금은 아래쪽에만). |
| `clocks` | 아날로그 시계 한 개 이상 **접시저울 눈금판(엔진 5차 2026-12-09, 초3 2-5-5)** — item 을 `{dial:{labels, minor?, needle?, sweep?}, caption?}` 로 주면 접시 · 받침 · 몸통 · 둥근 눈금판: 맨 위 0 에서 시계 방향으로 숫자 눈금 labels 를 같은 간격(기본 sweep = 360·(n−1)/n), 이웃 사이 minor 칸, needle 은 0 에서 센 작은 눈금 번호(끝은 강조색). 시계와 한 그림에 섞지 않는다. |
| `balance` | 양팔저울(접시 위 상자 · 추). **엔진 5차(2026-12-09, 초3 2-5-4)** — `tilt`(내려간 접시 쪽 left · right — 막대가 받침 꼭지를 축으로 11° 돈다) · `caption`(받침 아래 글) · `beside:[{left,right,tilt?,caption?}]`(옆에 저울 1~2대 — 물체 라벨은 첫 저울에만). |
| `table` | 머리+행 표. **viewBox 폭 ≤240**. 열 폭은 **내용에 비례** 배분 — 못 담으면 던진다.<br>`align`("center"/"left", 열별 배열 가능) — 줄기와 잎의 «잎»은 왼쪽<br>**2026-12-09**: `borders:"ladder"`(headers:null) — 거꾸로 나눗셈(공약수로 나누기) L자: 첫 열 = 나누는 수, 마지막 줄 = 남은 수(첫 칸 ""), 좁은 칸 · 보통 굵기. 🔴 일반 표의 빈 문자열 칸은 지면 조판에서 다른 라벨 하나를 못 바꾸게 한다 — 비분리 공백으로<br>**엔진 5차 (E)**: `rowArrowLane:"shared"`(이웃 행 화살표가 한 열을 같이 씀 · 여덟 개까지 · 행 구간 안 겹침) · `columnBraces:[{from,to,label?,side?}]`(열 묶음 괄호, 기본 아래) · `rowStartLabels`(본문 행마다 표 왼쪽 바깥 글, 오른쪽 맞춤). 빈 칸 `""` 은 조판 단계에서 옆 칸 라벨을 삼키지 않는다(2026-12-09 고침) |
| `tableStack` | 두 표를 한 그림 안에 위아래로 배치한다. `tables`에 `version`·`kind`를 뺀 표 옵션을 각각 넣는다. `columnTitle`, `shadeColumns`, `hatchColumns`(옅은 빗금), `mutedColumns`(옅은 글자)는 표마다 지정한다. 열 번호는 첫 열부터 0으로 센다. 같은 색을 쓰려면 두 표에 같은 `shadeTone`을 준다. `hatchColumns`·`mutedColumns`는 단독 `table`에서도 쓴다.<br>**엔진 5차 (E)**: `layout:"row"` — 두 표를 나란히(위 맞춤 · 사이 16 · 합 480 이하). 이때 각 표 `maxWidth` 160부터 · 글자 12 로 재고 칸 안 여백 3 |
| `table.columnTitleAlign` · `cellLines` · `rowHeight` | `columnTitleAlign:"left"`와 `"right"`는 표 바깥 위의 제목을 각각 표의 왼쪽과 오른쪽에 맞춘다. `cellLines:[{at:[행,열],lines}]`는 지정한 칸에 여러 줄을 놓는다. 한 줄 안의 한글과 수식은 `tapeRows`처럼 별도 문자열로 나눈다. `rowHeight`는 머리와 본문의 공통 칸 높이이고 안 주면 필요한 만큼 늘어난다. |
| `table.footer` · `borders` · `rowRules` · `columnRules` | `footer`는 `tapeRows`와 같은 라벨 형식으로 표 바깥 아래 가운데에 붙는다. `borders:"columns"`는 내부 세로선만 남긴다. `rowRules`·`columnRules`의 `{before,style}`은 해당 행·열 바로 앞의 내부 경계에 적용된다. 머리 행을 포함하여 0부터 센다. `style`은 `"single"`, `"double"`, `"thick"` 중 하나다. |
| `table.textWeight` · `borders:"open"` | **고등 교과서 표(2026-12-23)** — `textWeight:"normal"` 은 머리 · 첫 열 · 본문을 모두 보통 굵기로 그리고, 서버가 수식 칸을 MathJax 로 재게 한다(안 재면 «P(0≤Z≤z)» 가 폭을 넘어 거절된다). `borders:"open"` 은 가로줄과 안쪽 세로줄만 두고 **양옆 테두리를 뺀다**. 표준정규분포표 = `borders:"open"` · `headerFill:false` · `shadeCells:[[0,0],[0,1]]` · `shadeTone:"medium"` · `textWeight:"normal"`. 확률분포표 = `headers:null` · `shadeColumns:[0]` · `maxWidth` 400 안팎. 주지 않으면 예전 바이트 그대로. |
| `table.columnArrows` | `side:"above"`는 표 위, 기본값 `"below"`는 표 아래에 둔다. 한 열을 건너는 화살표는 인접 열 화살표보다 표에서 더 멀리 놓인다. 오른쪽 행 라벨은 필요할 때 `rowEndLabels`에 넣는다. |
| `tieredCylinderGraph` | 위가 열린 두 단 원기둥과 독립 좌표계를 한 그림에 놓는다. `tiers:[{diameter,height},{diameter,height}]`는 아래부터 주며 같은 축척을 쓴다. 높이 치수는 입력값에 선택 `unit`을 붙여 적는다. `graph`에 폭 240~340의 `graph-1` 스펙을 넣는다. |
| `graphRow` | `panels:[{title,graph}, …]`에 좌표평면 두세 개를 넣는다. 각 `graph`에는 독립적인 범위·축·모눈을 주고 `width`·`height`는 뺀다. 제목은 각 칸의 위에 둔다. |
| `ballBag` | `whiteCount`·`blackCount`로 공의 개수를 지정한다. 합 1~24개이며 위가 묶인 주머니 안에 같은 크기의 공을 겹치지 않게 놓는다. 개념서와 칠판에 흰색·검은색으로 표시하고 글자를 붙이지 않는다. |
| `tape` | 길이 막대. 치수는 엔진 A `measured()`(점선 `6 4` + halo 라벨) |
| `segmentLine` | 가로 선분 하나. `segments`의 `length`는 구간 폭의 비율을 정한다. 구간 사이에 세로 눈금을 긋고 `above`·`below` 라벨을 붙인다. `startLabel`·`endLabel`은 양 끝, `braceLabel`은 선분 전체를 묶는 아래 중괄호에 놓는다. 한글·수식 혼합 라벨은 `tapeRows`처럼 별도 문자열로 나눌 수 있다. |
| `tapeRows` | 같은 왼쪽 끝 · 같은 축척의 띠 1~5줄. 칸은 이어 붙는다(`length` 비율 · `label` 칸 안 · `shade` · `dashed`), `braces`·`guides`·`shades`.<br>**엔진 2차(2026-12-09, 초6 1-1)**: 칸의 `gap`(2~40, 앞 칸과 띄움 — 통막대와 등분 막대를 **한 줄 · 한 축척**으로 늘어놓는다, 한 줄 칸 60개까지) · 칸 바깥 `above`·`below` 라벨(칸보다 넓으면 칸 가운데, 지면 안으로) · 줄 오른쪽 `endLabel` · `notes:[{row,side,from,to,label}]`(괄호 없이 범위 위/아래 라벨, `from = to` 면 한 점) · `braces` 는 한 쪽에 여럿(범위가 겹치지 않으면) · `label` 생략 가능(묶음만) · 바깥 라벨은 같은 쪽 괄호와 가로로 겹칠 때만 괄호 너머로 · `width`(240~480, 원고 size). **엔진 3차(초5 1-1)**: 칸 `divide`(2~12 — 칸 안의 금만 점선, 바깥선 · 큰 칸 경계는 실선) · `cellHeight`(26~80, 상자처럼 높은 칸) · 칸 `dots`(1~20, 5개씩 줄 — 낱개 동그라미) · 칸 `outline:false`(테두리 없이 동그라미 · 라벨만). 키가 없으면 옛 그림 바이트 그대로(`test_elem_tape_frac.py` GOLDEN)<br>**엔진 5차 (L)**: 칸 `hatch:true`(옅은 빗금 — 칠함 위에도) · 행 `bold:[길이 자리…]`(그 줄의 굵은 안쪽 경계 — 처음 등분을 남길 때) · `links:[{from:{row,cell,edge:start\|mid\|end}, to:{…}, arrow?, solid?}]`(두 줄 사이 점선 · 화살표 — 확대 표기는 칸 양 끝을 다음 줄 양 끝에, 그 틈은 34 로 넓힌다)<br>**엔진 5차 (F)**: 칸 `stack:n`(2~30 — 칸 안에 가는 막대 n장을 쌓고 칸 둘레를 둥근 묶음으로, 그 줄 키가 자람) · `stackLabel`(맨 위 막대 안 글 — 있으면 그림의 막대가 모두 글 높이). label · dots · divide · hatch 와 함께 쓰지 않는다 |
| `dotGrid` | 점 배열 (묶음)<br>**2026-12-09(초5 1-2)**: 바둑돌 배열 — `ringRows`(줄마다 둥근 묶음) · `loose`(묶음 밖 남는 돌) · `top`/`left`(곧은 양끝 화살표 치수선 라벨 — `_straight_dim`, 전개도 `marks` 와 한 부품) · `caption` · `beside`(오른쪽 둘째 판, 같은 키). 이 키가 있으면 돌은 옅은 회색. 없으면 옛 그림 그대로(`test_elem_round5.py` GOLDEN)<br>**엔진 5차 (K)**: `stones:[[열,줄]…]`(판 안 그 칸에만 돌 — T 모양 · 계단) · `grid:true`(돌에 맞춘 옅은 모눈) · `beside` 를 배열로 주면 판 넷까지 나란히(아래 글 한 줄 맞춤, 폭 480 이하) |
| `boxedList` | ①②③ 목록 상자 |
| `pills` | 가로 알약 + 화살표 |
| `geoLine` | 양끝 화살표 직선 |
| `anglePick` | 각 찾기용 작은 도형 넷 |
| `timeAdd` | 시·분·초 세로셈 |
| `pointGrid` | 점격자. 찍힌 점에만 점·라벨. 격자 점선 `#c8d7e4` 0.7px |
| `divideTriangle` | 개수 상자 + 직각삼각형. 점선으로 나누기 힌트 |
| `fracPie` | 분수 원. 채움 `#e2b48a` · 나머지 `#f4efe6` · 흰 배경. 피자 오림 금지 |
| `triRow` | 삼각형을 한 줄로. `filled` 로 색칠 |
| `trapFour` | 이등변사다리꼴 = 합동인 직각삼각형 넷. 내부 점선 |
| `namedShapes` | 이름 붙인 도형 묶음. 라벨은 항상 도형 아래, 같은 행은 같은 높이.<br>`items[].marks` 로 등변 tick·직각 기호를 켠다 — **기본은 끔** |
| `fracBars` | 분수×자연수 막대격자. **엔진 2차**: `boxWidth`·`boxHeight`(40~464, 정사각형은 같은 값) — 칸을 붙여 금 하나로, 빈 칸은 흰색 · `split:{cells,shade?}` 고른 칸만 가운데 가로 점선(조각선)으로 반을 나누고 `lower`(기본)/`upper` 반을 더 짙게(지면에서는 채움 둘째 단계) · `labels:[{cell,label,side?}]` 칸 위(첫 줄)/아래(끝 줄) 라벨. 키가 없으면 옛 그림 그대로<br>**엔진 5차 (M) 맞닿은 모눈**: `cell`(칸 한 변 8~40)이 있으면 — cols · rows 1~10(100칸 = 10×10) · filled(옅게) · `ranges:[{from,to,shade}]`(칸 번호 줄 차례 · 이어 칠하는 둘째 색) · `hatch:[{from,to}]` · `labels:[{cell,label,side above\|below\|left\|right}]` · `caption` · `brace:{label}`(왼쪽 세로 중괄호) · `legend:[{label,shade?\|hatch?}]`(오른쪽 견본) · `beside`(같은 칸 크기 둘째 모눈) |
| `netCuboid` | 십자 배치 전개도(접는 선 점선). **엔진 4차**: `faceLabels`(top·left·front·right·bottom·back 면 안 이름) · `marks:[{face,side,label,place?}]`(기본 치수 셋 대신 고른 변만 — 바깥은 짧은 곧은 양끝 화살표 치수선, `place:"inside"` 는 면 안 변 바로 곁에 라벨만 · 겹치면 거절, 큰 호는 짧은 면 모퉁이에서 엇갈려 안 쓴다) · 이 둘이 있으면 전개도를 크게(300×330 안) · `cells:[[열,행,라벨?]]`(정육면체만, 같은 정사각형을 모눈에 — 변으로 이어져야, 접는 선은 맞닿은 변) · `cellSize`(20~60, 기본 40 — 여러 그림이 같은 칸 크기) |
| `barChart` | 막대그래프<br>**엔진 5차 (I) 교과서 꼴**: `gridStep` · `tickLabels` · `cellHeight`(4~16) · `width` 240/340/480 · `valueLabels` · `guide:{value,label?}` · `blankBox` 가운데 하나라도 있으면 — `yMax` 필수 · 눈금선은 gridStep 마다(60칸까지) · 숫자는 tickLabels 에만 · 막대 한 색 · 값 숫자 없음 · unknown 은 «?» 없이 빈자리 · 이름은 칸보다 넓으면 띄어쓰기에서 접음. chartPair 안 둘 다 교과서 꼴이면 같은 cellHeight 로 «한 칸 같은 높이», 폭은 520 이하 |
| `lineChart` | 꺾은선그래프 |
| `pictograph` | 그림그래프. □ = N **교과서 꼴(엔진 5차 2026-12-09, 초3 2-6)** — `icon`(에셋 slug)이 있으면: `unit`(작은 그림 값) · `bigUnit`(큰 그림 값) · `unitName` · `items:[{label, count?}]`(count 는 그 줄의 **값** — 엔진이 큰·작은 그림 수로 가름 · 없으면 빈 칸) · `columns:[왼, 오른]` · `title` 또는 `blankTitle` · `legend`(기본 true, 오른쪽 아래 설명 상자) · `legendText:{big?,small?}`(«□대») · `example:{caption?,label?,count}`(틀 아래 한 줄 예와 설명) · `beside`(왼쪽 elem-1 표 하나) · `width`. 새 에셋 `train-front`(기차 앞모습 — 옆모습은 길어 작게 못 쓴다). |
| `assetScene` | 실물 에셋(`scripts/figure/assets/manifest*.json`)을 좌표에 놓고 선 · 치수 · 글을 얹는다(`figure_assets.py`). **엔진 5차(2026-12-09, 초3 2-3 · 2-4)** — `boxes:[{x,y,w,h,rx?,dash?(기본 true),fill?:none|light|medium}]`(둥근 묶음 상자 — 에셋 아래에 깐다) · `circles:[{cx,cy, r 또는 rx·ry, dash?, center?}]`(원 · 타원 · 중심 점 — 에셋 위) · items 의 `opacity`(0.15~1, 흐리게 깔기) · segments 다섯째 `"bold"` · `fontSize`(9~18, 기본 11 — 다른 elem-1 은 13) · labels 의 `size` · `anchor` · `rotate`(−90~90°, 글 자리를 축으로 — 선과 나란한 길이 글) · `halo`(글 둘레 종이색 테 — 지나가는 선을 끊는다). 라벨의 `$…$` 는 조판(add_mj_marks)에 실린다. |
| `stripChart` | 띠그래프. pct 합 100<br>**엔진 5차 (M) 교과서 꼴**: `scale`(띠 아래 작은 눈금 100칸 · 10칸마다 수 · «(%)») · `title` · `width` · `label`(띠 왼쪽 이름) · `also:[{label,segments}]`(같은 길이 띠 1~2개 더) 가운데 하나라도 있으면. 조각 `{pct, label?, text?, open?}` — label 이면 «이름 pct%», text 면 그 글만, open 은 칠하지 않음. 조각 색은 지면 3단 밝기를 이웃끼리 다르게 |
| `pieChart` | 원그래프. pct 합 100<br>**엔진 5차 (M) 교과서 꼴**: `scale`(둘레 100칸 눈금) · `tickLabels`(0~90) · `title` · `center`(중심 점) · `width`. 조각 `{pct, label?, text?, open?, outside?}` — outside 는 원 밖 글과 짧은 선. `{pct:100, open:true}` 하나면 빈 눈금 원 |
| `protractor` | 각도기 눈금 읽기. 「재어 보세요」는 그리지 않는다 **엔진 5차 (D) 2026-12-09(초4 1-2-2)** — 교과서 꼴: `scales:single|double`(기본 double — 바깥쪽 줄 왼쪽 끝 0 · 안쪽 줄 오른쪽 끝 0, 1도 금 · 5도 중간 금 · 10도 수) · `base:right|left`(기준 변) · `extend`(기본 true — 두 변을 각도기 밖까지) · `labels:{center, base, inner, outer, angle}`(글 12자 이하, `$` 없이 — 눈금 이름표는 가로 금 + 두 수 사이 반지름 금) · `width:340|480`(기본 480). 이 키가 없으면 옛 220 그림 그대로. |
| `rotateFlip` | 돌리기·뒤집기 전후 쌍 |
| `symmetry` | 선대칭·점대칭 |
| `stackCubes` | 쌓기나무. voxels [x,y,z], views iso·top·front·side. **교과서 꼴 판 `panels`(1~4개, 같은 바닥 · 아래 `caption`) + `width`** — `{type:iso, heights?, arrows?:[front·top·side]}` 겨냥도와 보는 방향 화살표 · `{type:view, which, heights?, numbers?, frontArrow?}` 본 모양(위 모양 칸의 층수는 `numbers` 일 때만) · `{type:layer, cols, rows, filled}` 층별 모양(빈 자리 점선) · `{type:tiles, cols, rows, grid?, pieces:[{cells, fill?:none·light·medium, hatch?}], labels?}` 덩어리 조각(윤곽 실선 · 안 금 점선). `heights` 는 [[x,y,층수]] — 없으면 voxels. 겨냥도는(옛 views 포함) 면마다 종이색 바탕(`data-figure-tone="paper"`)을 깔아 지면 꼴의 반투명 칠에서 뒤 면이 비치지 않는다 (2026-12-09, 초6 2-3) |
| `cuboid` | 직육면체 겨냥도. `View` 사방투영. 숨은 모서리 셋은 점선. `showDimensions:false`는 역산 문항의 치수선·치수 글자를 숨긴다(기본 `true`, 도형·숨은 모서리는 유지)<br>**엔진 4차(2026-12-09, 초5 2-5)**: `depthScale`(0.25~0.5 — 비스듬한 깊이를 더 줄여 «세로 6 cm 가 높이 3 cm 보다 짧아 보이게») · `vertexLabels:{A…H}`(A~D 아래 앞 왼쪽부터 · E~H 위, `cuboidSurfacePath` 와 같은 약속 — 꼭짓점마다 비어 있는 쪽 고정) · `shadeFaces`(top·bottom·front·right 중 고른 면만 한 색, 아랫면은 비쳐 보이게) · `faceLabels:{top?,bottom?}`(면 높이에 맞춰 오른쪽) · `rightAngle:{edge:[P,Q]}`(모서리 가운데에서 두 면으로 짧은 선 + 3D 직각 표시). 이 키들이 없으면 옛 그림 그대로(`test_elem_solids_round4.py` GOLDEN) |
| `cuboidPair` | 두 직육면체나 정육면체를 같은 사방투영 방향·축척과 앞면 바닥 높이에 놓는다. `items:[{w,d,h,caption?,dimensions?}, …]`는 왼쪽부터 두 항목이다. 앞면만 같은 옅은 색이고 숨은 모서리는 점선이다. 치수 라벨에는 단위를 붙이지 않는다. `dimensions:["w"]`는 앞면 아래 모서리만 표시한다.<br>**엔진 4차**: 항목 `hidden:"none"` — 가려진 모서리를 아예 안 그린 비교용(기본 `"dashed"`)<br>**엔진 10차(2026-12-19)**: `dimensionLabel:"on"`(값이 굽은 점선 가운데를 끊고 앉는다 · 기본 `"beside"`) · `captionWeight:"normal"`(이름표 보통 굵기 · 기본 `"bold"`) — J20601-A29 · J20706-A36 |
| `cuboidSurfacePath` | `w,d,h`는 각각 AB·BC·AE 길이다. 왼쪽 겨냥도와 오른쪽의 앞면 ABFE·오른쪽 옆면 BCGF 펼침에 같은 경로를 긋는다. `path`는 `["A","G"]` 또는 `["E","C"]`다. `vertexLabels`로 꼭짓점 문자를 바꾸고 `dimensions`로 표시할 치수만 고를 수 있다. 펼침의 BF는 실선이며, 경로가 BF를 지나는 위치는 엔진이 구한다. |
| `prism` / `pyramid` | 각기둥·각뿔. **숨은 모서리는 점선, 면 위에** 그린다 |
| `cylinder` / `cone` / `sphere` | 원기둥·원뿔·구. 타원은 **축에 나란**하고 `ROUND_RATIO`=**0.15**.<br>원뿔은 꼭대기→밑면 접선 + 보이는 호. 삼각형+타원 금지 |
| `netCuboid` / `netCylinder` | 전개도 읽기. 모눈에 그리기는 안 만든다. `netCylinder` 는 원이 직사각형 긴 변에 접한다 |
| `netCone` | 원뿔 전개도(중1). `r`(밑면 반지름)·`l`(모선) 둘뿐 — **중심각은 360r/l 로 엔진이 구한다**.<br>부채꼴 꼭짓점이 위, 밑면 원이 호 한가운데에 **닿는다**. `labels` 로 무엇을 적을지 고른다<br>("slant"·"angle"·"radius", 기본 앞의 둘) — **값은 엔진이 쓴다**(스펙이 글자를 못 싣는다).<br>던짐: `l ≤ r` · 중심각이 정수 도가 아님 · 30~330° 밖 |
| `areaPoly` | 직사각·삼각·평행사변형·사다리꼴·마름모 넓이 |
| `hollowSolid` | 구멍 뚫린 기둥(RPM 유형07). outer(cuboid\|cylinder) ⊖ inner 관통.<br>숨은 윤곽은 **가림 판정**으로 토막별 점선(면-쌍 규칙은 볼록 전용). 벽 <0.3 이면 던진다 |
| `cutCuboid` | 일부를 잘라 낸 직육면체(RPM 유형08). `cut` 의 뺀 키 = 그 방향 전체.<br>둘 이상 빼면 던진다. 받은 컷 치수만 적는다(§4-20) |
| `revolvePlan` | 회전 전 반평면 도형 + 축(RPM 유형14·20). rect·rightTri·rightTrap·semicircle·quarter<br>+ 쌓기. 축은 **실선**(원본 지면이 실선) + ℓ + 회전 화살표. 직각 표시는 직각 모퉁이 자동 |
| `solidRow` | `panels:[{title?,items:[{kind,…}]}]`의 1~4칸을 한 축척으로 그린다. 기본 `align:"floor"`로 바닥을 맞추고 `align:"center"`는 높이가 다른 전개도와 겨냥도를 가운데에 놓는다. `heightGuides:true`는 높이가 같은 입체의 윗면 중심 높이와 바닥 중심 높이를 점선으로 잇는다. `maxWidth`는 240~480이다. **엔진 5차(2026-12-09, 초6 2-6)**: 칸 `caption`(아래 이름) · 줄 `connector:"arrow"`(칸 사이 화살표) · 칸 `stack:true`(구 2~3개를 아래부터 한 점에 닿게 쌓음)와 `floorLine`·`centerLine`(두 중심 지나는 세로 점선 · 닿는 점)·`heightArrow:{side,label?}`. |
| `linearGraph` | 교과 좌표평면 위 일차함수 1~3직선(중2). 축 화살촉·원점 O·정수 눈금 획<br>·직선은 범위 경계까지·두 직선 교점. **`marks` 가 그래프 위에 없으면 던진다**<br>(그림이 곧 검산). 등척(그린 기울기=적힌 기울기), 기울기 \|m\| 1/6~6 밖은 던짐.<br>**폭은 240 에 박혀 있다** — `curveGraph` 와 좌표평면 한 벌을 쓴다 |
| `curveGraph` | 쌍곡선(반비례)·포물선(이차함수)·직선을 **한 kind** 로(중1 정비례와 반비례,<br>중3 이차함수). `curves`=[{type:"inverse",k}\|{type:"quadratic",a,p,q}] 1~3개<br>+ `lines`(`linearGraph` 와 같은 문법) + `xRange`·`yRange`·`marks`·`grid`.<br>축·눈금·화살촉·글자는 `linearGraph` 와 **같은 코드**다(`_cp_*`).<br>던짐: marks 가 그래프 위 아님 · 쌍곡선이 두 가지로 안 보임 · 좌표축에 붙음<br>· 가지·팔이 1.2칸 미만 · 꼭짓점이 범위 밖 · 포물선이 1칸 미만으로 휨 · 라벨 과대 |
| `histogram` | 히스토그램(중1). `classes`=계급의 양 끝 값(등간격) · `values`=도수.<br>**틈 없음 · 한 색 · 값 숫자 안 적음 · 경계값이 눈금** — barChart 와 넷이 다르다.<br>`hidden`(찢긴 자국, `total` 필수) · `series2`+`label`(두 집단) · `total`(합 검산)<br>**엔진 10차(2026-12-19) 교과서 꼴** (`freqPolygon` 도 같다): `textWeight:"normal"`(눈금 · 축 이름 보통 굵기 · 기본 `"bold"`) · `tickSize` 10~14(기본 14 — «6.5» · «100» 같은 긴 눈금 숫자가 칸 폭으로 거절되면 12) · `leadGap:true`(0 과 첫 계급 사이 빈 칸 하나 · 첫 계급이 0 이 아니면 그 칸 축 위에 물결) · `tailGap:true`(끝 계급 뒤 빈 칸 하나) |
| `freqPolygon` | 도수분포다각형(중1). 양끝을 **계급 하나 바깥의 도수 0** 으로 내려 닫는다<br>(그래서 넓이가 히스토그램과 같다). `bars:true` 로 겹쳐 그리기 · `series2` 2계열<br>**엔진 12차(2026-12-19)** (`histogram` 도 같다): `topTickLabel:false` — 맨 위 눈금(값 축을 `yStep` 배수로 올린 모눈 끝)에 숫자 · 눈금 표지를 안 단다. 모눈은 그대로 올린다. 교과서는 모눈을 한 칸 더 올리되 그 숫자는 안 적는다(원본에 없는 «10» · «8» — J10804-A14 · A33 · J10805-A25) |
| `boxPlot` | 상자그림(중3). `values`=[최솟값,Q1,중앙값,Q3,최댓값](**순서 아니면 던짐**) +<br>`axisMin`/`axisMax`/`axisStep`(축은 **부르는 쪽이 정한다** — histogram 의 `classes`<br>와 같은 무늬). `series2`+`label` 로 두 상자 비교(유형05). |
| `scatterPlot` | 산점도(중3). `points`=[[x,y],…] 2~40개(**축 범위 밖이면 던짐** — 그림이 곧<br>검산) + `xMin`/`xMax`/`xStep`·`yMin`/`yMax`/`yStep`. 상관관계는 점 배치로 —<br>양·음·무상관 판정은 시험이 점을 세어서 한다(엔진은 좌표만 검산). |
| `groupedBarChart` | **영어 시험 도표**(2026-12-08, 원장님 «필요한건 당겨써야지») — 한 항목에 계열 1~4개 막대 + 범례.<br>`series`=[{name, values, fill}] · `fill` 은 흑백에서 갈리는 다섯(white·gray·black·hatch·dots — **같은 채움 둘이면 던짐**) · `orient:"horizontal"` · `valueLabels`+`decimals`+`valueSuffix`.<br>**못 읽은 값은 `null`** — 막대 없이 «?» 를 남긴다(지어내지 않는다 · 재작도는 경고 줄도 붙인다 `chartGapWarnings`). 폭은 **360 에 박혀 있다**(넓은 등급).<br>긴 영어 항목 이름은 3줄까지 접고, 값 표시는 막대 · 글자를 피해 앉는다(못 앉으면 던짐). 축은 `_axis_top` **한 벌** — 눈금 상한만 11(`max_ticks`, 0~100 을 10 씩).<br>🔴 **`orient` 는 원본 방향 그대로** — 세로 배치의 항목 이름은 `_category_names`(꺾은선도 같이)가 띄어쓰기에서 접고, 접을 수 없는 한 낱말은 이웃과 4단위 틈이 남으면 칸을 넘고, 그래도 안 되면 12 → 9 단위로 줄인다. 거절 문구(`KEEP_ORIENT`)는 방향을 바꾸라고 하지 않는다(§4-29) |
| `multiLineChart` | 영어 시험 도표의 여러 계열 꺾은선. `series`=[{name, values, marker, line}] · 표지 여덟(○●△▲□■◇◆) × 선 셋(실선·점선 `5 3`·잔점선) — **같은 짝 둘이면 던짐**.<br>`null` 은 그 점에서 선을 끊는다. `yMin`(아래가 0 이 아닌 축) · 나머지는 `groupedBarChart` 와 같다. 코드는 `scripts/figure/elem_charts.py`(새 모듈 · 같은 elem-1 길) |

### 입체도형 합성

`solidRow`의 각 칸에는 아래 객체 하나를 넣는다. 반지름과 높이가 맞는 구와 투명한
원기둥을 같은 칸에 넣을 때에는 구를 먼저 적는다. `cylinder`, `cone`, `sphere`,
`revolvePlan`, `netCylinder`, `netCone`을 단독으로 그릴 때는 같은 옵션을 `view`에
넣는다. `fill`과 `topFill`의 색은 `none`·`blue`·`yellow`·`gray`·`orange` 중 고른다.

| 입체도형 또는 전개도 | 합성에 쓰는 설정 |
|---|---|
| `cuboid` | `w,d,h`로 직사각형 밑면과 높이를 정한다. `topScale:1`이면 기둥, `0`이면 뿔, 사잇값이면 뿔대다. `removed:true`는 뿔대 위에 잘린 뿔의 보이는 모서리만 옅게 표시한다. |
| `cylinder`, `cone` | `r,h`와 `axis`(회전축), `generator`(굵은 앞쪽 모선), `sections`(가로 단면), `axialFill`(회전축을 포함하는 단면의 채움), `center`, `dimensions:["radius","height"]`를 쓴다. 원뿔의 `rightAngle`과 `slant` 치수를 추가할 수 있다. 원뿔대는 `topRadius`로 자르고 `removed:true`에서 `topRadius`·`fullHeight`·`cutHeight`·`fullSlant`·`cutSlant` 치수를 선택한다. **엔진 5차(2026-12-09, 초6 2-6)**: `hatchFaces`(원기둥 top·bottom / 원뿔 bottom — 타원 빗금) · `faceLabels:{top,bottom,side}`(원뿔은 `{bottom,side,apex}`) 글 + 면을 가리키는 화살표 · 원기둥 `heightArrows:[{side,label?}]`(바닥선 · 직각 · 위 밑면 끝 보조 점선) · `dimensions:"diameter"`(위 밑면 지름 + 수) · `generator:{dash?,angle?,cutRims?}`(자르는 굵은 점선 모선 · 테두리 바깥 가는 점선, 붙어 남는 자리만 비움) · 원기둥 `bulge`(1.05~1.6 옆이 부푼 통) · 원뿔 `topRadius` > `r` 은 위가 넓은 컵(`removed` 와 함께 못 씀) · 원뿔 `surface:false`+`rulings`(옆면 없이 꼭짓점→둘레 선, 앞 실선 · 뒤 점선) · `points:{apex?,center?,rim?:[{angle,label}]}` · `generators:[각]`(굵은 모선) · `radiusTo:각`(점선 반지름, `rightAngle` 이 그쪽으로). 각은 밑면 둘레 Rim 각(0 오른쪽 · 90 앞).<br>**엔진 10차(2026-12-19) 원본 꼴 치수** (`view` · solidRow 항목, 구도 같다): `lines:[{from,to,dashed?}]` · `measures:[{from,to,text,side,bow?,label?,leaderAt?,bend?}]`(각 0~6) — 원장님 원칙대로 **꼭짓점→꼭짓점 · 가는 점선(0.8, `3 2.5`) · 얕은 휨 · 값이 곡선 가운데를 끊고 앉음**(`label:"on"` 기본) 또는 곡선 가운데를 가리키는 지시 화살표(`label:"leader"` + `leaderAt:[dx,dy]` · `bend`). `side` 는 left · right · above · below(휘는 쪽 — 선과 거의 나란하면 거절) · `bow` 2~60px(기본 길이의 16% · 5~16). 점 이름: 원기둥 `topCenter` · `bottomCenter` · `top@각` · `bottom@각` / 원뿔 `apex` · `center` · `rim@각` / 구 `center` · `equator@각` · `outline@각`(온 구 · 0 오른쪽 · 90 위). 예전 `dimensions` 와 같이 쓰면 두 벌이 그려지니 하나만.<br>**엔진 11차(2026-12-19, b0045)**: 원뿔 `points` 의 이름은 글(종전 — 점 찍고 고정 간격) 또는 **객체 `{"label","offset":[dx,dy],"dot"}`**(이름 가운데를 점에서 dx,dy px · `dot:false` 면 점을 안 찍음 · 6~60px) — 이름이 점 · 모선 · 직각 표지에 닿을 때(J20601-A47 `apex:{"label":"A","offset":[0,-12],"dot":false}` · J20801-A61 `center:{"label":"O","offset":[-11,0]}`). 원뿔 `measures` 의 값(`label:"on"`)이 **밑면 앞 테를 끊으면 테 아래로** 내린다(납작한 밑면 — 반지름과 앞 테 사이가 글 높이보다 좁다 · J20802-A30). 이때 곡선이 테 밖으로 나가지 않게 `bow` 를 작게(A30 `bow 6`).<br>**엔진 12차(2026-12-19, b0045)**: `rimRatio` 0.1~0.45(기본 0.15 — 주지 않으면 불변) — 밑면 · 윗면 · 단면 타원의 세로/가로 비. 원본이 덜 납작하면 원본의 비를 재서 준다(원본 0.27~0.4). 반지름 지시 화살표 촉 밑동이 윗면 테에 걸리면(J20706-A32 · A57 `0.38` · A64 `0.45` — 작은 원기둥일수록 크게) · 원뿔 밑면의 값이 곡선 위 · 테 안에 앉게(J20802-A30 `0.3` — 11차의 «테 아래로»가 안 걸린다) 쓴다. 지시 화살표 촉이 곡선을 따라 누우면 `bend: -0.3`(촉이 아래에서 곡선을 가로질러 든다 · J20801-A61 · J20601-A47 `rimRatio 0.33`). `measures[].gap: true`(`label:"on"` 만) — 값 글 상자(+2px) 안을 지나는 곡선 토막을 지운다. 바탕 테는 글자 둘레만 덮어 «17 · cm» 낱말 사이 틈으로 점선 한 토막이 보였다(J20801-A61). `bulge` · `surface:false` 와는 같이 못 쓴다. |
| `sphere` | `r`, `fill`, `center`, `centerLabel`, `dimensions:["radius"]`, `sections`를 쓴다. `hemisphere:true`는 원형 단면을 위로 향하게 하고 `topFill`로 그 면을 채운다. **엔진 5차**: `rimPoints:[{angle,label}]`(구는 윤곽 원 위 0 오른쪽 · 90 위 / 반구는 자른 면 둘레 Rim 각) · `radii:"dashed"|"solid"`(중심에서 그 점까지, `center` 필요) · 반구 `hatchFaces:["top"]`. 반구의 둥근 윤곽은 열린 경로(닫는 Z 가 자른 면에 지름 선을 긋던 결함 고침).<br>**엔진 10차**: 위 원기둥 · 원뿔 칸의 `lines` · `measures`(반지름 `center → outline@0` · 지름 `equator@180 → equator@0`) · solidRow 항목 `centerLabelSide:"right"`(중심 이름을 점 오른쪽 · 적도 앞 호에서 떼어 · 바탕색 테 — J20706-A46). **엔진 11차**: 적도 타원(세로 R·0.15)이 이름 높이보다 낮아 앞뒤 호 사이에 안 들면 **뒤 호 위로 올리고 테를 뺀다**(회색 구 위 테는 게이트가 «다른 잉크»로 재 «닿음»이었다). 사이에 들면 10차 자리 그대로.<br>**엔진 12차**: solidRow 구 `rimRatio` 0.1~0.45(기본 0.15) — 적도 · 단면 타원의 세로/가로 비. 아래쪽 치수 값의 바탕 테가 적도 앞 실선을 지우면 키운다(J10706-A74 · A76 `0.42` — 원본은 0.29 이나 우리 값 글이 구에 비해 커서 반지름 값의 오른쪽 끝이 앞 호에 걸린다. 0.32 면 지름 값만 풀림).<br>**엔진 13차(2026-12-19, J20706-A46)**: 입체 라벨(solidRow · `view` 를 단 원기둥 · 원뿔 · 구 · 전개도 · revolvePlan)의 폭을 **조판 폭**으로 잰다 — 서버(`withLabelMetrics`)가 **TeX 표기(`\ ^ _ { }`)가 든 라벨만** MathJax 로 재 `label_metrics` 로 넘기고, 엔진은 칸 경계 · 틀 · 치수 값 · 지시 화살표 글 상자를 그 폭으로 잰다(종전엔 `\mathrm{O}^{\prime}` 를 날 19자로 재 틀이 338×56 으로 부풀고 구가 작아져 이름이 윤곽에 닿았다). 평범한 «O» · «5 cm» · «$A$» 는 재지 않아 예전 그대로. `centerLabelSide:"right"` 는 잉크 높이(조판 치수 · 없으면 대문자 어림 0.72/0.03em)와 이름 오른쪽 끝에서의 적도 앞뒤 호 사이를 견줘 **들면(틈 1.5px 이상) 잉크 가운데를 중심 줄에 — 점 바로 옆 · 테 없이**, 안 들면 11차대로 뒤 호 위. A46 의 작은 구(`rimRatio 0.28`)는 틈 1.45px 로 모자라 올라간다 — 원본처럼 점 옆에 두려면 `rimRatio 0.32`. 🔴 아직 남은 것: 구 · 원기둥 · 원뿔의 **타원 호 경계 상자를 x 로 ±2R 까지 넉넉히 잡는다**(`_arc_points` — 정원 호만 정확히 푼다). 그래서 입체 칸 사이가 실제보다 넓다(A46 새 판 94mm · 원본 45mm). 고치면 입체 그림 전부의 틀이 바뀐다. |
| `circleRow` | `r`과 `gap`(원 사이 간격)은 다른 칸의 입체와 같은 축척을 쓴다. `coverage`에 `"nearFull"`·`"half"`·`"empty"`를 왼쪽부터 1~6개 넣는다. 채운 원에는 서로 겹치지 않는 둥근 다각형을 그린다. 조각의 `fill`은 `blue`·`yellow`·`gray`·`orange` 중 하나를 쓴다. |
| `sections` | `{at,fill?,full?,radius?}`의 배열이다. `at`은 입체 바닥에서 잰 높이이고 반지름은 자동 계산한다. `radius`를 적으면 계산값과 일치해야 한다. 경계 뒤쪽은 점선이고 `full:true`는 경계 전체를 실선으로 긋는다. |
| `netCylinder`, `netCone` | `fill`은 옆면, `topFill`은 밑면 채움이다. `center`와 `radii`로 중심점과 반지름 선분을 표시한다. `dimensions`에 `radius`·`height`(원기둥) 또는 `radius`·`slant`·`angle`(원뿔)을 고른다. `netCone.arcEmphasis:true`는 부채꼴 호만 굵게 그린다. **엔진 5차**: 원기둥 펼친 그림 `cutEdges:"dashed"`(왼쪽·오른쪽 변 굵은 점선) · `edgeLabels:{top?,left?}`(수 대신 기호 치수 — 위 변은 원이 붙어 변 안쪽에). |
| `revolvePlan` | `pieces`에 `rect`, `rightTri`, `semicircle`, `rightTrap` 중 한 도형을 넣는다. 위에는 반평면 도형과 회전 화살표, 아래에는 그 도형에서 계산한 회전체를 놓는다. `generator:true`는 회전체의 앞쪽 모선 하나를 강조한다. |

`vesselRow`는 `shape:"cylinder"`나 `"invertedCone"`과 `r,h,level`(수위 비율)을
받는다. `divisions`로 높이 등분 눈금을 지정하고, `rimGuide:true`는 같은 높이의 입구를
점선으로 잇는다. `connector:"pour"`는 붓는 방향의 굽은 화살표를 그린다. `sphere`는
가라앉은 공의 반지름, `overflow:true`는 공이 완전히 잠긴 통의 주둥이와 받는 그릇이다.
`comparisonSphere`의 옅은 점선 원은 원기둥과 같은 폭과 높이인지 검증한다.

가까운 반지름 라벨은 `radiusLabel:"near"`로 고른다. 원뿔대의 `cutDimensions:"parallel"`은
높이와 모선 치수선을 각각 잰 선분과 나란히 놓는다. `axialAngle`은 가로 단면의 반지름
방향을 회전축 둘레로 돌려 축 단면을 입체 윤곽에서 구분한다. `equalPanels:true`는 칸 중심
사이의 간격을 같게 하며, `revolvePlan.arrowPosition:"above"`는 화살표를 평면도형 위에
둔다. `levelAtDivision`은 `level` 대신 등분 눈금의 번호를 받아 수면과 해당 눈금을 잇는다.

### 안 만든 kind — **왜 안 만들었는지**를 적어 둔다 (물결 5E, 2026-08-24)

> 안 쓰는 kind 는 빚이다. 그런데 「없다」만 적어 두면 다음 사람이 같은 조사를 다시 한다.
> 그래서 **원본을 렌더해 보고 내린 판정**을 근거와 함께 남긴다.

| 안 만든 것 | 왜 | 근거 |
|---|---|---|
| `octahedron` 계열 (정팔·정십이·정이십면체 겨냥도) | **RPM 원본에 겨냥도가 한 장도 없다.** 정다면체 유형 08·09·10 은 표와 보기(ㄱ~ㅁ)뿐이다 | `RPM 중학 1-2` p107·p108 렌더 대조 (0713~0722) |
| 정다면체의 전개도(라벨 붙은 그물) | 유형 11 은 「전개도가 합동인 정삼각형 $8$ 개」처럼 **구성만 말해도 성립**한다. 라벨 붙은 그물(0726~0728)은 접었을 때의 위상까지 맞아야 해서, 틀리면 **그림이 거짓말을 한다** | p109 |
| 정다면체의 단면 · 쌍대 입체 | 유형 12 는 0730(「단면의 모양이 될 수 <u>없는</u> 것」), 20 은 0757~0759 가 **글로만** 성립한다 | p110 · p114 |
| 뿔대(각뿔대·원뿔대) 겨냥도 | 유형 12·15 는 치수를 발문이 말하면 그림 없이 풀린다. 겨냥도를 새로 파는 값어치가 **두 유형**뿐이다 | p129 · p131 |

⚠️ **`cone` 을 「모선이 주어진」 문항에 붙이지 마라.** `cone` 은 $(r,h)$ 만 받는데 그런
문항이 주는 것은 $(r,l)$ 이다. $h=\sqrt{l^2-r^2}$ 를 우리가 지어내면 그림이 발문과
**다른 입체**를 그린다. 세 변이 다 정수인 직각삼각형이면 `revolvePlan` 으로 회전 전
도형을 그리는 편이 낫다(그게 발문이 말하는 것이기도 하다).

⚠️ **`prism`·`pyramid` 의 `h` 는 검증만 되고 «그리기에 안 쓰인다»**
(`_pyramid` 는 `r, h = 1.0, 1.45` 리터럴). 즉 두 kind 는 **모양만 나르는 겨냥도**다 —
「그림에서 높이를 읽으시오」 류에 쓰면 안 된다. `sphere` 가 반지름을 안 담는 것과
같은 부류이고, 그 사실이 어디에도 안 적혀 있으면 다음 사람이 **의도인지 결함인지**
알 수 없다.

### 불변식 (원장님 육안 2026-08-20~21 — 테스트가 지킴)

- **`table`**: viewBox 폭 ≤240 (`TABLE_VIEWBOX_MAX`). 열이 많으면 칸만 줄인다. 폭을 키우면 `[&>svg]:w-full` 때문에 숫자가 본문보다 작아진다.
- **`namedShapes`**: 라벨 y = 도형 아래 고정. 같은 행은 같은 높이. FigureSpec `labels` 는 점 옆에 붙어 높이가 제각각이다 — 쓰지 않는다.
- **`trapFour`**: 아랫변 3칸·윗변 1칸, 칸 한 변 = 높이. 조각 0 왼쪽 · 1 가운데 위 · 2 가운데 아래 · 3 오른쪽. 정점 6개(윗 2·아랫 4). **두 대각선 분할 금지**(위·아래 넓이 다름 → 분수 불가). **산 모양 이등변 넷을 나란히 놓지도 않는다**(원본은 한 도형).
- **`tape`**: `_length_mark` → `core.figure_svg.measured`. 손 곡선 금지.
- **`pointGrid`**: 격자 `#c8d7e4` 0.7px. `#7aa0c4` 1.05px 는 발문을 이긴다.
- **`fracPie`**: 교재 피자를 **오리지 않는다**(쪽 배경이 남는다).
- **`netCylinder`**: 밑면 원 둘은 옆면 직사각형의 **서로 반대쪽 긴 변(둘레)** 에 접한다. 떠 있는 원 금지. 짧은 변(높이)에 붙이면 접을 수 없다. 올바른 전개도는 `opp`·`oppFlip`·`oppMid`·`ends`. `sameTop`·`sameBot`는 접을 수 없는 배치이므로 잘못된 전개도 판별용으로만 쓴다.
- **둥근 입체 타원**: `ROUND_RATIO` **0.15** — 원기둥·원뿔·**구** 셋이 한 숫자를 쓴다.
  「절대 타원이 그려지지 않도록」(원장님 2026-08-22). 시안은 `shot-round-ratio.py`.
- **`cone`**: 꼭대기에서 투영 밑면(타원)에 그은 두 접선이 모선. 보이는 호를 따라 옆면을 채운다. 숨은 호는 점선. 밑면 타원 채우기 + 세 점 삼각형 금지.
- **화면 폭**: 위젯 140px(viewBox ≤160), 중간 240px(≤320), 큰 도형 360px, 그래프 짝 364px
  — `figureSvgFrame.ts`. **폭 하나가 등급을 가르므로, 내용에 따라 떠다니면 같은 kind 인데
  그림마다 글자 크기가 뒤집힌다.** 어느 kind 가 박혀 있고 어느 kind 가 아직 떠다니는지는
  §4-25 의 실측 표를 보라.
- **`histogram`·`freqPolygon`** (물결 3A, 2026-08-23 — RPM 1-2 p152·153·157·164 대조):
  · **지면 폭을 240 에 박는다.** 라벨이 넘쳐 벌어지면 **던진다** — viewBox 폭 하나로
    등급이 갈려 조용히 넓어지면 그 그림만 화면에서 작아진다(§4-24).
  · **그림이 곧 검산**: 계급의 크기가 다르면 던진다(넓이 ∝ 도수가 깨진다) ·
    `total` 이 도수 합과 다르면 던진다 · `hidden` 을 쓰면 `total` 을 요구한다
    (총합 없이는 보이지 않는 계급을 구할 근거가 없다) · 이름표가 그림보다 넓으면 던진다.
  · 축 규칙은 `barChart`·`lineChart` 와 **한 벌**(`_axis_top`·9줄 상한·`yStep` D-70).
    상대도수(소수)는 10^d 배 해서 **같은 사다리**를 탄다 — 소수용 규칙을 따로 안 만든다.
  · 시험 `figureStatKinds.test.ts` · 변이 `scripts/qa/mutate-stat-kinds.sh` ·
    실증 렌더 `node scripts/qa/probe-stat-kinds.mjs`(지면 등급을 실제로 적용해 찍는다).
- **`boxPlot`·`scatterPlot`** (물결 6E, 2026-08-24 — RPM 3-2 산포도·상자그림과 산점도):
  · **지면 폭 240 에 박는다**(`_stat_svg`, histogram 과 같은 함수). 라벨이 넘쳐 벌어지면
    던진다 — kind 를 새로 만들 때 폭이 내용에 따라 떠다니면 안 된다는 것을 §4-25 가
    이미 지적했다. 새 kind 둘도 처음부터 박아서 냈다.
  · **축은 부르는 쪽이 정한다**(`axisMin`/`axisMax`/`axisStep`,
    `xMin`/`xMax`/`xStep`·`yMin`/`yMax`/`yStep`) — histogram 의 `classes` 와 같은 무늬다.
    엔진이 「예쁜 눈금」을 데이터에서 지어내면 발문의 다른 수치와 갈릴 수 있어서,
    여기서는 **범위 밖 값·안 나눠떨어지는 걸음만 검산**한다(둘 다 던진다).
  · **`boxPlot` 다섯 수가 순서가 아니면 던진다**(최솟값 ≤ Q1 ≤ 중앙값 ≤ Q3 ≤ 최댓값) —
    조용히 뒤집힌 상자를 그리지 않는다. `series2`+`label` 로 두 상자를 겹쳐 그릴 때는
    histogram 의 두 집단 규칙과 같이 **둘 다 이름이 있어야 한다.**
  · **`scatterPlot` 점이 축 범위 밖이면 던진다** — 그림이 곧 검산이다. 상관관계
    (양의/음의/없음)는 엔진이 판정하지 않는다 — **점을 세어 상관관계를 확인하는
    코드를 시험에 넣는다**(엔진은 좌표가 범위 안인지만 본다).
  · 시험 `figureStatKinds.test.ts`(같은 파일, boxPlot/scatterPlot 케이스 추가) ·
    실렌더 `docs/planning/tracks/wave6e-pytha-stat-sheet/index.html`.
- **좌표평면 한 벌 — `linearGraph`·`curveGraph`** (물결 4A, 2026-08-24 — RPM 1-1 1077 ·
  2-1 0891·0974·0882 · 3-1 0962·1070 대조):
  · **축·눈금·화살촉·원점 O·안내선·글자 크기가 한 코드**(`_cp_*`)다. 두 kind 는 같은
    중단원(중1 정비례와 반비례)에서 **한 시험지에 나란히** 실린다 — 규칙이 두 벌이면
    글자 크기가 그래프마다 달라지고 한쪽만 고쳐진다.
  · **폭을 240 에 박는다.** 그리고 글자는 **13**(지면 13px ≥ 본문 12.5px)이며,
    그 조건을 `_cp_assert_readable` 이 스스로 검산한다. 칸 크기에 상한을 두지 않고
    **프레임을 채운다** — 상한을 두면 좁은 범위에서 그림만 작게 뜨고 양옆이 빈다.
  · **`asymptote` 키는 안 둔다.** 반비례의 점근선은 이미 그린 좌표축이고, 포물선의
    축(x=p)은 **개념 상자**의 문법이지 문항 지면(0962·1070)은 안 긋는다. 꼭짓점은
    다른 점과 똑같이 `marks` 의 점선 안내선으로 가리킨다 — 있는 선 위에 또 긋는 키는
    두 벌을 만드는 자리다.
  · **곡선을 자르는 규칙은 종류마다 안 만든다** — x 를 훑어 범위 안 토막을 찾고
    경계를 이분법으로 다듬는다(`_cg_runs`). 쌍곡선의 두 가지도, 꼭짓점이 밖인
    포물선도 같은 코드가 본다. 그린 점은 꺾임이 안 보일 만큼만 남긴다(`_cg_thin`).
  · 시험 `figureCurveGraph.test.ts`·`figureNetCone.test.ts`·`figureLinearGraph.test.ts` ·
    변이 `python scripts/qa/mutate-curve-graph.py`(10개 전부 빨강) ·
    실렌더 `python scripts/figure/probe-curve-graph.py`
    → `docs/planning/tracks/wave4a-curve-sheet/`(커밋돼 있다).
- **`netCone`** (물결 4A — RPM 1-2 0887·0888·0801):
  · **한 배율로 그린다** — 부채꼴 반지름 `l·u`, 밑면 반지름 `r·u`. 그러면
    **호의 길이 == 밑면 원의 둘레**가 저절로 성립한다(시험이 SVG 에서 재서 견준다).
    좌표를 손으로 맞추면 그 성질이 조용히 깨진다.
  · **밑면 원은 호에 닿는다**(0801). 떼어 놓으면 어디에 붙는 원인지 안 보인다 —
    `netCylinder` 의 §4-12 와 같은 결함이다.
  · **치수는 엔진이 쓴다.** 반지름은 모선·중심각이 정하므로 기본으로 안 적는다(§4-16).
    필요한 갈래만 `labels` 로 켠다(§4-20-b — 발문이 이미 말했는가).

### 불변식 (원장님 육안 2026-08-22 — `docs/planning/tracks/elem-engine-review-20260822.md`)

- **겨냥도(`prism`·`pyramid`·`cuboid`)**: **안 보이는 모서리는 점선, 보이는 모서리는 실선.**
  숨김은 「뒤쪽 꼭짓점」이 아니라 **면 두 장으로** 판정한다(양쪽이 다 뒤를 보면 숨은 모서리).
  점선은 면을 **다 그린 뒤에** 그린다 — 밑에 깔면 칠에 덮여 막힌 덩어리가 된다.
- **밑면 회전**: 서로 다른 꼭짓점의 **화면 x** 가 0.18(반지름 1 기준) 이상 벌어져야 한다.
  각뿔은 x 대신 **꼭대기에서 본 극각**이 갈라야 한다(모선은 부챗살이라 x 로는 안 갈린다).
  교과서 배치를 두고 **겹칠 때만 필요한 만큼만** 돌린다 — `_spread_rotation`.
- **`cylinder`·`cone`·`sphere`**: 타원은 **축에 나란**하고 ry/rx = **0.15** (§4-20-d).
  ⚠️ 종전 0.30 은 원장님이 「타원처럼 생겨진다」고 물리셨다 — 이 줄을 되돌리지 마라.
  사방(45°) 투영은 타원이 7° 기울어 「타원기둥」처럼 보인다 → 깊이축을 화면 위(90°)로 세운다.
  원기둥 옆면은 위·아래 **앞쪽 호를 이은 도형**이다(네 점 사각형 금지). 밑면 뒤쪽 호는 점선.
- **치수 라벨**: `cm` 이 붙은 글자는 **전부** `measured()` 가 낸다(점선 `6 4` + halo).
  도형 위에 얹은 날 `<text>` 금지. 벌어짐은 `DIM_OFF`(12) 하나를 쓴다.
  마름모 대각선은 `off=0` 으로 두어 **대각선 자체가 치수선**이 되게 한다(점선 두 겹 금지).
- **viewBox**: `_svg` 가 몸통의 경계 상자를 재서 **그린 것을 다 담는다**. kind 가 여백을
  손으로 셈하지 않는다. 음수 쪽이면 내용을 밀고, 모자라면 넓힌다. `table` 의 ≤240 은 그대로.
- **`namedShapes`**: 등변 tick·직각 기호는 `items[].marks` 로 **켜야** 나온다.
  「세 변이 같은 삼각형을 고르시오」에 tick 이 찍혀 있으면 문제가 성립하지 않는다.
  그리고 표시가 없어도 **서로 다른 kind 는 윤곽으로 갈려야 한다**(쌍마다 ≥ 6px,
  `SHAPE_MIN_DISTANCE`). 좌표를 고치면 **전 쌍을 다시 재라** — 한 짝을 벌리다
  다른 짝이 좁아진다(09 §4-19).

- **`barChart`·`lineChart` 세로축**: 축 맨 위는 **걸음을 아는 쪽(파이썬)이 정한다.**
  `yMax` 는 「진실」이 아니라 **「최소 높이 요청」** — `_axis_top` 이
  `max(yMax, 올림(값 최댓값/걸음)×걸음)` 을 내고, **눈금도 막대·꺾은선도 그 값을 쓴다.**
  걸음은 `1·2·5×10ⁿ` 사다리에서 눈금이 `MAX_Y_TICKS`(9)줄을 넘을 때만 올라간다 —
  **넘칠 때만 키운다**(안 그러면 결함 없는 장까지 바뀐다). 축을 올리면 걸음이 또 커지므로
  **더 안 움직일 때까지 되풀이**한다 (§4-23).
  ⚠️ 그리고 마크는 「맨 위 눈금선 아래」가 아니라 **「눈금이 말하는 자리」**에 있어야 한다 —
  축을 올리면 생기는 여유 안에 어긋남이 숨는다 (§4-23).
- **`yStep`**(선택): 있으면 **그 걸음 그대로 긋는다.** 「눈금 한 칸은 몇」 발문이 말하는
  값이라 여기서 다시 고르면 발문과 그림이 갈린다. 못 그리면(9줄 초과 · `yStep > yMax`)
  **던진다** — 조용히 다른 걸음으로 그리지 않는다 (D-70, §4-23-b).

상수는 `elementary.py` 한 곳: `INK` `#111111` · `PAPER` `#ffffff` · `GRID` `#c8d7e4` ·
`GRID_SW` 0.7 · `TABLE_VIEWBOX_MAX` 240 · `DIM_OFF` 12 · `FIT_PAD` 2.
`elem_advanced.py`: `HIDDEN_DASH` `5 4` · `ROUND_RATIO` **0.15**(셋이 공유) · `NGON_MIN_GAP` 0.18
· `NICE_STEPS` `1·2·5×10ⁿ` · `MAX_Y_TICKS` **9**.

시험은 `src/__tests__/unit/elementaryFigure.test.ts`, 변이 하네스는
`scripts/qa/mutate-elem-figure.sh`(산출물 표본은 `scripts/qa/probe-elem-figure.py`).


## 2.2 난이도 갈래(D-72 4단)에 그림을 붙일 때 — **묻는 것이 달라지므로 그림이 달라진다**

> 2026-08-24, elem-figures. g3 가 초3 2-3 갈래를 세우기 전에 물어서 쓴다.
> **「심화가 그림을 더 많이 쓴다」가 아니다.** 갈래가 바꾸는 것은 «학생이 할 일»이고,
> 그림은 그 일을 **대신하면 안 되고 방해해도 안 된다**. 그래서 갈래마다 다시 묻는다.

### 오늘 실측 — 무엇이 「정상」인가

갈래가 선 소단원 중 그림이 붙는 **62개**를 씨앗 30으로 훑었다:

| | |
|---|---|
| 갈래 넷이 **같은 kind** 를 쓴다 | **56 (90%)** ← 정상이다. 소단원의 소재는 안 바뀐다 |
| 갈래에 따라 **그림이 없는 것이 섞인다** | **47 (76%)** ← **정상이다.** 아래 규칙 ③ |
| 갈래 넷이 **완전히 같은 스펙 하나** | **0** ← 이게 결함이다 |

**「어떤 갈래에는 그림이 없다」를 결함으로 읽지 마라 — 넷 중 셋이 이미 그렇다.**
결함은 「갈래가 달라졌는데 지면이 그대로」다.

### 규칙 다섯 — 순서대로 묻는다

**① 그림은 «발문이 주는 값»만 적는다. 묻는 값은 절대 안 적는다.**
□ 로 가린 값도 묻는 값이다. 엔진이 막아 주는 자리가 있다 — `circleParts` 는
`radius` 와 `diameter` 를 **둘 다 주면 던진다**. 막아 주지 않는 kind 가 더 많으니
갈래를 쓸 때 이 물음을 **직접** 하라.

정육면체의 모서리 합·겉넓이에서 한 모서리를 되찾는 문형은 `cuboid`에
`showDimensions:false`를 준다(EL-02, 2026-10-03). 치수선과 글자만 빼고
면·숨은 모서리·배율은 보존한다. 기본값을 바꾸면 이미 치수를 읽는 문항이 깨진다.
검사는 `labelTexts`로 조판 전 `<text>`와 조판 후 `<g data-label>`를 모두 읽는다.
`<text>`가 없다는 사실만으로 «치수 없음»이라 판정하면 MathJax 경로 라벨을 놓친다.
`elementaryBankFixFigures.test.ts`가 역산 형제 문형과 원기둥 전개도의 실제 SVG를 검사한다.

**② 그림은 «풀이의 첫 단계»를 대신하지 않는다.** ①을 통과해도 걸리는 자리다.
초3 2-3-3 이 그 예다 — 「컴퍼스를 8 cm 벌려 원을 그렸다 → 지름은?」에서 8 은
**주는 값**이라 ①은 통과한다. 그런데 그것을 «반지름»이라 적으면
**「벌린 길이 = 반지름」이라는 숨은 단계**를 그림이 해 버린다. 그래서 안 적는다.

> ⚠️ **①과 ②는 겉보기가 같고 이유가 다르다.** 2-3-2 는 「적으면 **답**이라서」 안 적고,
> 2-3-3 은 「적으면 **풀이 단계**라서」 안 적는다. 까닭을 코드에 안 적으면 다음 사람이
> 「2-3-2 처럼 준 쪽을 적으면 되겠네」로 되돌린다(실제로 그럴 뻔했다).

**③ 나를 것이 없으면 붙이지 않는다.**
갈리는 것이 수 하나인데 그 수를 ①②가 다 막으면, 남는 것은 **모든 씨앗에 똑같은 그림**이다.
그건 정보가 아니라 장식이고 지면만 먹는다. **판정기 `R9 고정그림` 이 이것을 문다.**
「그러면 그 갈래는 그림이 없어도 되나」 — **된다.** 위 실측 76% 가 이미 그렇다.

> 🔴 **뜻 없는 변화로 R9 를 통과시키지 마라.** 「원 크기를 씨앗마다 흔들자」류가 그것이다.
> R9 가 묻는 것은 「씨앗마다 **다른가**」가 아니라 **「정보를 나르는가」**다.
> (그리고 `circleParts` 는 **고정 62px 도식**이라 크기가 값을 안 따른다 — 흔들어도 뜻이 없다.)

**④ 「고르기」 갈래는 정답 자리를 고정하지 않는다** (R9-c, 2026-08-24).
`namedShapes` 로 「가·나 중 사다리꼴을 고르시오」를 낼 때, 정답이 늘 「가」면
**학생이 발문을 안 읽고 맞힌다.** 실제로 초4 세 소단원이 그랬다(2-2-1·2-4-4·2-4-6).
씨앗마다 자리를 섞어라. **판정기가 쏠림을 문다**(문턱은 `answerSkewRule.ts` 한 곳).

**⑤ `show` 는 「그 선분이 무엇인지 알아내는 것」이 문제의 일부가 *아닐* 때만.**
`circleParts.show` 는 **선분만 그리고 글자는 안 적는다**(치수도 용어도).

- ✅ 초3 2-3-1 「이 선분을 **무엇이라 하는지**」 — 답이 **낱말**이다. 그 선분을 그려 놓고
  이름을 묻는 것이 교과서 형태고, 그림이 답을 말하지 않는다.
- ❌ 초3 2-3-3 — 「벌린 길이가 **반지름이라는 것**」을 알아내는 게 일이다. 반지름 선분을
  그려 주면 그 일을 그림이 한다.

「갈래에서 `show` 를 써도 되나」 — **위 물음에 답이 «아니오»면 된다.** 갈래가 올라가
「반지름과 지름의 관계를 두 번 쓰는」 문항이 되어도, 그 관계를 **알아내는 것**이 일이 아니라
**쓰는 것**이 일이면 `show` 는 안전하다.

**⑥ 「그림이 있다」는 것 자체가 답을 알려 주면 안 된다** (elem-g4 발견, 2026-08-24).

①~⑤ 를 발문마다 통과시켜도, **한 소단원 안에서 어떤 갈래만 그림을 받으면** 그 사실이
신호가 된다. 초4 2-4-2 가 그랬다 — 골격 넷 중 셋은 답이 보여서 못 붙이고 하나만
붙였더니, 「**그림이 있으면 답은 평행선**」이 **100%** 가 됐다(씨앗 120 중 그림 26문항 전량).
**R9-c 가 붙인 직후에 물었다.**

> 🔴 **리드·elem-figures·elem-g4 셋이 「답이 낱말이라 안전하다」로 합의했고 셋 다 이 층을
> 안 봤다.** ①~⑤ 는 전부 **문항 하나 안**을 본다. ⑥ 은 **소단원 안의 문항들 사이**를 본다 —
> 축이 다르다(2026-08-23 「난이도 사다리」와 같은 부류: 한 문항만 보면 영영 안 보인다).

### ⑥ 을 어디까지 적용하나 — **과잉 적용을 조심하라**

「그 갈래의 답이 고정이면 붙이지 마라」를 글자 그대로 대면 **멀쩡한 것까지 뗀다.**
실측으로 세 가지가 다 「그림 → 답이 하나」다:

| | 그림 → 답 | 판단 |
|---|---|---|
| 초4 2-4-2 (한 골격만 그림) | 그림 있음 → 「평행선」 **100%** | 🔴 **누출** |
| 초3 2-3-1 (세 골격 다 그림) | 세 그림 ↔ 세 낱말, 일대일 | ✅ 안전 |
| 초3 2-3-2 | `diameter:"8 cm"` → 답 `4` | ✅ 안전 |

**가르는 물음은 이것이다:**

> **발문을 가리고 그림만 보여 줬을 때, 답을 맞히는 데 «그 소단원이 가르치려는 지식»이
> 필요한가?**

- 초3 2-3-1 — 필요하다. 반지름 그림을 봐도 **「반지름」이라는 낱말을 알아야** 쓴다.
  그 낱말이 곧 이 소단원이 가르치는 것이다. ✅
- 초3 2-3-2 — 필요하다. `8` 을 보고 **반으로 나눠야** `4` 가 나온다. ✅
- 초4 2-4-2 — **필요 없다.** 그림이 있다는 것만 보면 「평행선」이다. 무엇이 그려졌는지
  볼 필요도 없다. 🔴

즉 ⑥ 은 「답이 고정인가」가 아니라 **「그림이 지식을 건너뛰게 하는가」**다.
그리고 그것이 100% 가 되는 가장 흔한 모양이 **「한 소단원에서 한 갈래만 그림을 받는 것」**이다.

### ⑥ 을 누가 무는가

**R9-c(정답 쏠림)가 문다** — 그림 붙은 문항 안에서 정답이 한 가지뿐이면 걸린다.
초4 2-4-2 를 붙인 직후 실제로 물었다. **①②와 달리 ⑥ 은 판정기가 있다.**
다만 **소단원 안에 그림 붙은 문항이 한 갈래뿐일 때만** 걸리므로, 두 갈래 이상이 붙되
답이 두 가지뿐이면 쏠림 문턱 아래로 빠질 수 있다. 그때는 위 물음을 사람이 해야 한다.


### 결정표 — 갈래 하나를 쓸 때 이 순서로

| 물음 | 예 | 아니오 |
|---|---|---|
| 1. 그림에 적으려는 값이 **묻는 값**인가(□ 포함) | **적지 마라** (①) | ↓ |
| 2. 그 값을 적으면 **풀이 첫 단계**가 사라지나 | **적지 마라** (②) | ↓ |
| 3. 그러고도 그림이 씨앗마다 **갈리나** | 붙여라 | **붙이지 마라** (③) |
| 4. 「고르기」인가 | **정답 자리를 섞어라** (④) | ↓ |
| 5. **발문을 가리고 그림만 봐도** 답이 나오나 | **붙이지 마라** (⑥) | 붙여라 |

⚠️ **5번은 문항 하나가 아니라 소단원 전체를 놓고 물어야 한다.** 그 갈래만 그림을 받으면
「그림 있음 = 이 갈래」가 되어, 각 문항은 멀쩡한데 **소단원 단위로 답이 새어 나간다.**

### 갈래별로 특히 걸리는 자리

| 갈래 | 함정 |
|---|---|
| **연산** | 값이 단순해 그림이 **늘 같아지기 쉽다**(③). 「붙였으니 됐다」로 넘기지 마라 |
| **기본** | 표준과 **같은 그림을 그대로** 쓰기 쉽다. 묻는 것이 같으면 괜찮지만 확인은 하라 |
| **응용** | 조건이 둘이면 그림이 **한 조건을 미리 풀어 주기** 쉽다(②) |
| **심화** | 역산(□)이 많아 ①에 가장 자주 걸린다. **□ 자리를 그림에 적지 마라** |

### 이 규칙들을 누가 무는가

| 규칙 | 판정기 |
|---|---|
| ①② | **일반 판정기는 없다.** 다만 **소단원별로는 걸 수 있다** — 아래 참조 |
| ③ | `probe-elem-rules` 의 `R9 고정그림` (셀 = 소단원×갈래 단위) |
| ④ | `probe-elem-rules` 의 R9-c 정답 쏠림 |
| 「그려지기는 하나」 | `probe-elem-render-all.py` (관문 ⑸) |

> 🔴 **①②를 «전 소단원에 대고» 무는 판정기가 없다는 것이 이 표에서 제일 중요하다.**
> 그림이 답이나 풀이 단계를 말해도 **KaTeX 도 렌더도 값 검산도 초록**이다.
> 스스로 신고하지 않는 부류다.
>
> ⚠️ **그렇다고 「어차피 못 잡으니 주석만 남기자」는 아니다**(g3 지적, 2026-08-24).
> ①은 **원리적으로 못 잡는 게 아니라 소단원마다 손으로 걸어야 하는** 부류다.
> 실례 — 초3 2-3-2 는 `elemTiersG3.test.ts` 가 이렇게 문다:
>
> ```ts
> const num = Number(String(spec.radius ?? spec.diameter).replace(/[^\d.]/g, ""));
> expect(p.content).toContain(String(num));                    // ㉠ 적힌 수는 «준 값»이다
> expect(String(num)).not.toBe(p.answer.replace(/[^\d.]/g, "")); // ㉡ 그리고 «답»이면 안 된다
> ```
>
> 그 검사가 장식이 아닌 것도 확인됐다 — 적힌 값과 답이 **2배 관계 8/8** 로 «같은 종류의
> 수»라, 묻는 쪽을 적는 회귀가 나면 곧바로 물린다. 단위나 자릿수가 달랐으면 장식이었다.
>
> **그러니 갈래를 쓸 때 둘 다 하라**: ㉠ 그 소단원에 ① 잠금을 걸고, ㉡ **까닭을 코드
> 주석에 남겨라.** 잠금은 회귀를 막고, 주석은 「왜 이렇게 갈랐나」를 남긴다 —
> 겉보기가 같은 ①과 ②를 구분해 주는 것은 주석뿐이다.

### 「갈래 단위로 고정그림을 더 세게 보면?」 — **세어 보고 안 하기로 했다**

`R9 고정그림` 은 `where = 소단원 + 갈래` 라 **이미 갈래 단위**다. 그보다 더 잘게
**발문 가지**(한 갈래 안에서 `pick(rng, …)` 으로 갈리는 것) 단위로 보자는 안이 있었는데,
전 학년을 훑으니 **가지 857 / 1718 (50%)** 이 「가지 안에서는 고정」이었다.
「가, 나 중 직각을 고르시오」처럼 **한 가지가 한 그림을 쓰는 것이 정상**인 자리가 많다.
넣으면 절반에 울고, **거짓 경보는 가드를 끈다**(2026-08-20). 넣지 않는다.


## 3. 호출 규약 — **틀리기 쉬운 시그니처**

```python
line(p, q, w=2, dash=None)     # ← 점 "튜플" 2개.  line((x1,y1),(x2,y2), w=1.8)
txt(x, y, t, fs=15, anc="middle", it=False)
circ(cx, cy, r, w=2)
curve_path(points, w=2, dash=None, close=False, fill="none")   # 점 리스트 → 곡선
View(depth_ratio=0.5, depth_deg=45, scale=60, origin=(200,200))  # 호출가능 객체
    view((x, y, z)) -> (sx, sy) ;  view.many([...]) -> [...]
```

## 4. 실제로 낸 오류 (재발 금지 목록)

### 4-1. `line()` 에 좌표를 4개로 펼쳐 넘김 ❌
```
TypeError: line() got multiple values for argument 'w'
```
`line(x1, y1, x2, y2, w=1.4)` 로 불렀다. **`line()`은 점 튜플 2개를 받는다.**
→ `line((x1, y1), (x2, y2), w=1.4)`

### 4-2. FigureSpec 이름 충돌 ❌
```
FigureSpecError: duplicate geometry name 'B': new angle conflicts with point
FigureSpecError: duplicate geometry name 'AB': new dimension conflicts with segment
FigureSpecError: duplicate geometry name 'A': new angle conflicts with point
```
`angles`/`dimensions`의 **키**를 점 이름(`A`,`B`)이나 변 이름(`AB`)과 똑같이 지었다.
**모든 기하 객체의 이름은 한 네임스페이스를 공유한다.**
→ 각은 `angA`, 치수는 `dimAB` 처럼 **접두사**를 붙인다. (엔진이 막아 준 것이지 결함이 아니다)

### 4-3. 입체도형을 손으로 오프셋 계산 ❌
직접 `cab(x,y,z)` 오프셋을 만들어 겨냥도를 그렸더니 **직육면체·삼각기둥이 뭉개졌다.**
→ 반드시 `figure_solid.View`(사방투영)에 **3D 좌표**를 넘긴다. `View`는 호출 가능 객체다.

### 4-4. 숨은 모서리를 점선 처리하지 않음 ❌
모든 모서리를 실선으로 그리면 선이 교차해 **입체로 보이지 않는다**(삼각기둥 실패).
→ 관찰자 반대편 꼭짓점에 닿는 모서리를 골라 `dash="5,4"` 로 먼저 그린다.
```python
tri_edges  = [(0,1),(1,2),(2,0),(4,5),(1,4),(2,5)]   # 실선
tri_hidden = [(3,4),(5,3),(0,3)]                      # 뒤쪽 꼭짓점 D(3)에 닿는 모서리
```

### 4-5. Python `%` 포맷과 CSS `%` 충돌 ❌ (엔진과 무관하나 반복해서 당함)
```
ValueError: unsupported format character ';' (0x3b)
```
HTML 템플릿에 CSS(`max-width:100%`)가 있는데 `"..." % (a, b)` 로 포맷했다.
→ `.format()`/`.replace()` 를 쓰거나, 애초에 **셸 heredoc 대신 파일로 작성**한다.
   (한글 경로 + 셸 이스케이프가 겹치면 디버깅 비용이 크다)

### 4-6. 사다리꼴을 두 대각선으로 나눠 분수에 씀 ❌ (2026-08-21)
이등변사다리꼴의 두 대각선은 서로를 이등분하지 않는다. 위 삼각형이 작고 아래가 크다.
원장님: 「색칠/미색칠 크기가 달라 분수 문제로 적절하지 않다.」
→ `trapFour`: 합동인 직각삼각형 넷. 정점 6개, 넓이는 shoelace. `elementaryFigure.test.ts`.

### 4-7. 가/나 도형 라벨을 FigureSpec `labels` 로 붙임 ❌ (2026-08-21)
`labels` 는 점 옆에 앉는다. 도형 높이가 다르면 라벨 y 가 제각각.
→ `namedShapes`. 라벨은 도형 아래, 같은 행 같은 높이. 무작위 20 의 가/나·가~바는 이 kind 가 아니면 빨강.

### 4-8. 열이 많은 표의 viewBox 를 키움 ❌ (2026-08-21)
곱셈표 7열 viewBox 504 → 화면에서 숫자가 본문보다 작아짐.
→ 칸 폭만 줄인다. viewBox 폭 ≤240, 글자 12~13.

### 4-9. 피자 그림을 PDF 에서 오림 ❌ (2026-08-21)
쪽 배경(보라)이 남는다. 분수 원과 안 닮는다.
→ `fracPie`. 오림은 삽화만.

### 4-10. 길이 치수 곡선을 손으로 그림 ❌ (2026-08-21)
붕 뜨고, 점선·halo 가 엔진 A 와 갈린다.
→ `_length_mark` → `measured()`. dash 는 `"6 4"`.

### 4-11. 점격자 점선이 실선만큼 진함 ❌ (2026-08-21)
`#7aa0c4` 1.05px 는 발문을 이긴다.
→ `#c8d7e4` 0.7px. 휘도는 테스트가 지킨다.

### 4-12. 원기둥 전개도에서 원이 직사각형 위에 떠 있음 ❌ (2026-08-22)
밑면 원 둘을 옆면 위에 간격을 두고 그렸다. 전개도는 원이 직사각형 **긴 변에 접해야** 접힌다.
→ `_net_cylinder`. 접점은 긴 변(둘레)만. `layout` 으로 맞은편·어긋남을 고른다. 같은 변에 붙이는 배치는 잘못된 전개도 판별용으로만 쓰고, 원기둥의 전개도라고 제시하지 않는다. 짧은 변에 붙이지 않는다.

### 4-13. 원뿔을 밑면 타원 + 세 점 삼각형으로 그림 ❌ (2026-08-22)
투영 밑면의 왼쪽·오른쪽 끝은 꼭대기에서 본 접점이 아니다. 타원을 채우고 그 위에 삼각형을 얹으면 피자 조각처럼 보인다.
→ 꼭대기에서 타원에 접하는 두 모선. 가까운 호를 따라 옆면을 채우고, 먼 호는 점선.

### 4-14. 겨냥도 숨은 모서리를 **면 아래에** 깔거나 밑면만 셈 ❌ (2026-08-22 원장님)
각기둥이 「막힌 덩어리」로 보여 면·모서리를 셀 수 없었다. 원인이 둘이다.
⑴ 점선을 면보다 **먼저** 그려 칠에 덮였다. ⑵ 각뿔은 밑면 모서리만 숨김 판정을 해
**모선**(꼭대기→뒤 꼭짓점)이 실선으로 남았다.
→ 점선은 면을 다 그린 **뒤에**. 숨김은 §4-4 의 「뒤쪽 꼭짓점에 닿는 모서리」가 아니라
   **면 두 장**으로 판정한다(양쪽이 다 뒤를 보면 숨음). §4-4 는 직육면체에만 맞는 규칙이었다 —
   오각기둥·육각뿔은 뒤 꼭짓점이 둘 이상이라 손으로 고른 목록이 샌다. `_hidden_edges`.

⚠️ **각기둥 규칙을 각뿔에 그대로 대면 안 된다.** 각기둥 옆면 법선은 수평이라
「밑면 고리의 뒤쪽 사슬」과 숨은 면이 정확히 같지만, 각뿔은 꼭대기가 법선을 위로 눕혀
**보이는 옆면이 더 많다**. 칠각뿔에서 실제로 갈렸다(사슬 4 vs 실제 3). 시험은
개수 대신 **구조**(숨은 모선 = 숨은 밑면 모서리 − 1)를 잰다.

### 4-15. 원기둥·원뿔 밑면이 **기울어** 타원기둥처럼 보임 ❌ (2026-08-22 원장님)
사방(45°) 투영은 수평 원을 **7° 기운** 타원으로 그린다. 납작한 정도(0.31)는 교과서
범위인데 기울어 있어서 「원기둥이 아니라 타원기둥」으로 읽힌다. 옆면을 네 점 사각형으로
덮은 것도 겹쳐, 밑면을 가로지르는 실선이 남아 「잘린 배」처럼 보였다.
→ 둥근 입체만 깊이축을 **화면 위(90°)** 로 세운다. 그러면 축에 나란한 타원이 되고
   `depth_ratio` 가 곧 ry/rx 다. **값은 §4-20-d 에서 0.15 로 다시 정해졌다.**
   옆면은 위·아래 **앞쪽 호를 이어** 만들고,
   밑면 뒤쪽 호는 점선. `ROUND_RATIO` · `_split_ring`.

### 4-16. 같은 kind 안에서 치수 표기가 갈림 ❌ (2026-08-22 원장님)
`areaPoly` 의 삼각형은 점선 치수선인데 **마름모만** `4 cm`·`8 cm` 를 도형 위에 얹었다.
원기둥 `2 cm` 는 곡선 지시선이 밑면 호 위에 떠 「어디를 가리키는지 모르겠다」였다.
→ **`cm` 이 붙은 글자는 전부 `measured()` 가 낸다.** 벌어짐은 `DIM_OFF` 하나.
   대각선처럼 도형 안을 지나는 선은 `off=0` 으로 두어 **그 선 자체가 치수선**이 되게 한다 —
   따로 긋고 옆에 치수 곡선을 두면 점선이 두 겹이라 더 어수선하다(실측).
   반지름은 **중심에 점을 찍는다**. 점이 없으면 무엇에서 잰 길이인지 안 보인다.

### 4-17. viewBox 여백을 kind 가 손으로 셈함 ❌ (2026-08-22 원장님)
오각기둥 전개도의 위·아래 꼭짓점이 잘렸다. 밑면 각형이 옆면 위로 얼마나 솟는지를
**내접원 반지름**으로 셈했는데 정오각형은 그보다 높다. 변 수가 바뀌면 또 어긋난다.
→ `_svg` 가 몸통을 훑어 경계 상자를 재고 맞춘다. 곡선은 제어점이 아니라 **실제 극값**을
   푼다(제어점을 담으면 measured() 곡선이 두 배로 부푼다). `transform` 은 `sanitize_svg`
   가 막으므로 좌표 숫자를 직접 옮긴다 — 모르는 태그·상대 경로 명령은 **예외**로 드러낸다.

### 4-18. 꼭짓점이 화면에서 겹쳐 숨은 점선이 실선에 달라붙음 ❌ (2026-08-22)
숨은 모서리를 살리자마자 드러났다. 오각기둥의 앞왼쪽·뒤왼쪽 세로 모서리가 화면 x
0.03 차이라 점선이 실선 위에 겹쳐 그려졌다. 칠각뿔은 **모선** 둘의 극각이 1.1° 차이였다.
→ 도형마다 각도를 맞추지 말고(D-61) 교과서 배치에서 **필요한 만큼만** 돌린다.
   가르는 축이 다르다 — 각기둥은 **화면 x**(세로 모서리는 나란하다), 각뿔은
   **꼭대기에서 본 극각**(모선은 부챗살이다). `_spread_rotation`.

⚠️ 극각 문턱은 **닿을 수 있는 값**이어야 한다. 부챗살은 실루엣 쪽에서 반드시 몰리므로
각형 수가 커지면 아무리 돌려도 못 넘는다(팔각뿔 최선 3.3°). 처음에 6° 로 잡았더니
n≥6 이 전부 **조용히 0°(=안 돌림)** 로 되돌아갔다 — 「닿을 수 없는 목표」의 그 자리다
(CLAUDE.md 2026-08-18). 못 넘으면 **최선**을 쓰게 고쳤다.

### 4-19. 표시를 끄자 **도형 자체가 안 갈렸다** ❌ (2026-08-22)
§4 의 「묻는 것을 그림이 답하지 않는다」(등변 tick 옵트인)를 넣은 **직후**, 세 세션이
같은 자리에서 막혔다 — g3 은 `rightTri` 를 피해 점격자로 우회, g4 는 「가·나를 눈으로
가를 수 있나」를 물었고, g5 는 합동 풀에서 `eqTri` 를 뺐다. 원인 하나다:
**`eqTri`(밑변 s·높이 0.866s)와 `isoTri`(밑변 s·높이 s)의 윤곽 거리가 3.93px** 뿐이었다.
tick 이 그 차이를 가려 주고 있었을 뿐이다.

→ **표시를 지웠으면 도형이 그 몫을 해야 한다.** `isoTri` 밑변을 0.58s 로 좁혀
   3.93 → **9.45px**. 변 길이 비 1.12 → 1.80.

⚠️ 문턱은 **분포를 보고** 정했다. 전 kind 쌍을 재니 3.93 하나가 외톨이고 나머지는
전부 7.92px(`para↔rect`) 이상이라 **두 무리 사이가 훤히 비어 있다.** 6px 은 그 틈이다 —
「적당히」 고른 값이 아니다. 밑변을 0.50s 까지 좁히면 이번엔 `isoTri↔tallDiamond` 가
7.33px 로 내려온다. **한 짝을 벌리다 다른 짝을 좁히지 않았는지 전 쌍을 다시 재라.**

시험은 도형을 **한 번에 다 그려** 쌍마다 하우스도르프 거리를 잰다. 그리고 「가장 닮은
짝이 6~10px」을 먼저 단언한다 — 재는 자가 죽으면 「0건」이 아무것도 증명하지 않고,
음성 대조군(`para↔rect` 7.92px, 눈으로는 갈리는 짝)이 문턱에 안 죽는 것도 같이 잠긴다.

⚠️ **거리만으로는 부족하다 — 축이 둘이다** (elem-g5 가 짚었다).
하우스도르프는 **그려진 자세**에서 재므로 「멀리 떨어져 보이지만 **돌리면 포개지는**」
짝을 구조적으로 못 본다. 합동 문항(초5 `2-3-1`)이 묻는 것은 「**포개었을 때** 겹치는가」라
학생은 종이를 돌리고 뒤집어도 된다 — 그런 짝은 **정답이 둘**이 되는데 거리 가드는 초록이다.

실제로 `diamond` 는 이미 **45° 돌린 정사각형**이고 `square` 와 갈리는 이유는 모양이 아니라
**크기뿐**이다(변 31.1 vs 44.0). 그래서 **회전 불변 지문**(꼭짓점 수 · 정렬한 변 길이 ·
정렬한 내각)을 따로 잰다. 변이 ⑭(마름모를 키워 정사각형과 합동으로)에서
**하우스도르프는 9.1px 로 초록이고 이 지문만 빨강**이다 — 서로를 갈음하지 못한다는 증거다.

음성 대조군은 `eqTri`(44·44·44) ↔ `square`(44·44·44·44) — **변 길이 값이 같다.**
이 둘이 안 걸려야 「꼭짓점 수까지 본다」가 같이 잠긴다.

다음 병목은 `isoTri`(25.5·45.8·45.8) ↔ `wideTri`(33.7·33.7·44.0) 다 —
**`isoTri` 밑변을 더 건드리면 이쪽이 먼저 위험해진다.**

### 4-20. **받은 치수를 다 안 적었다** — 설명 없는 점선이 남는다 ❌ (2026-08-22)
`areaPoly` 사다리꼴만 높이 점선에 **값이 없었다.** 삼각형·평행사변형은 밑변·높이를 둘 다
적는데 사다리꼴은 `10 cm`·`4 cm`(아랫변·윗변)뿐이라 지면에 이유 없는 점선 하나가 남았다.
§4-16(「라벨이 `measured()` 인가」)은 **이것을 구조적으로 못 본다** — 적힌 라벨만 보기
때문이다. 축이 다르다: **「스펙이 준 치수를 하나도 안 빠뜨렸는가」.**

그리고 값을 적자마자 **점선 자체가 틀린 자리에 있던 것**이 드러났다. 윗변·아랫변 왼쪽 끝의
**가운데 x** 에 그어 윗절반이 빗변 바깥으로 삐져나와 있었다. 값이 없어 아무도 안 봤을 뿐이다.
→ 삼각형·평행사변형과 같이 **꼭짓점에서 수직으로** 내린다.

**값을 적는 것은 표기 규칙이 아니라 «조명»이다.** 지면에서 **설명 없는 선은 검사 대상이
되지 못한다** — 눈이 그냥 지나간다. 실제로 높이 값을 넣자마자 elem-g5 가 자기 호출 쪽에서
둘을 더 찾았다: **두 대각선이 같아 정사각형이 된 마름모**(200개 중 4개)와 **직사각형처럼
보이던 사다리꼴**(윗변 7·아랫변 9·높이 12는 기울기가 12분의 1). 값이 찍히니 도형이
값과 안 맞는 것이 보였다. 치수를 빠뜨리면 그 도형의 **다른 결함까지 같이 숨는다.**

### 4-20-a. 지면이 너저분하면 **조명을 끄지 말고 옮긴다** (원장님 확정 2026-08-22)

마름모는 위 규칙의 **예외**가 됐다. 원장님:

> 「마름모는 충분히 도형 크기가 크지 않으면 그냥 문제에 적어두고 **내부에는 라벨 표기
> 안 하는 걸로** 하자. … **표기하니까 오히려 너저분해지는듯**」

네 안(대각선 자체가 치수선 / 삼각형처럼 아래로 / 둘 다 바깥 / 둘 다 안쪽)을 **삼각형과
나란히** 그려 본 뒤 나온 결정이다. **넷을 다 보고서야** 「어느 것도 안 넣는 게 낫다」가
나왔다 — 한 안만 냈으면 그 안을 고르셨을 것이다. **대각선 점선은 남긴다**(넓이 규칙
`d1×d2÷2` 가 그 선에서 보인다). 뺀 것은 **라벨뿐**이고 길이는 발문이 말한다.

⚠️ 그러면 §4-20 의 조명이 마름모에서 꺼진다 — 그리고 **§4-21 을 지면에서 잡아 줄 근거가
바로 그 라벨이었다.** 원장님 결정은 **지면**에 대한 것이지 **검사**에 대한 것이 아니다.
그래서 **끈 것이 아니라 옮겼다**: 「그린 가로:세로가 스펙의 `d1:d2` 와 맞는가」를 시험이
SVG 에서 직접 잰다. **`height != d2` 인 입력**(`12×8×height 4`)이 그 시험의 핵심이다 —
같은 값만 넣으면 무엇으로 그리든 비가 같아 §4-21 자리가 구조적으로 안 갈린다.

그리고 「안내선은 치수 곡선과 짝이어야 한다」 검사에서 마름모를 **예외라고 적었다.**
규칙을 조용히 약하게 만들면 다음 사람이 「원래 느슨한 검사」로 읽는다 — 예외는
**예외라고 보이게** 둔다.

> **지면에서 빼기로 한 것이 있으면, 그것이 무엇을 지키고 있었는지 먼저 세라.**
> 지키던 게 있으면 그 몫을 시험으로 옮기고, 없으면 그냥 빼면 된다.

### 4-20-b. 가르는 축은 「좁아서」가 아니라 **「발문이 이미 말했는가」** (원장님 확정 2026-08-22)

> 커밋 **`221ac22b`**. ⚠️ 그 커밋 제목은 「마름모 라벨을 뺀다」인데 **원기둥·구의 라벨 제거가
> 같이 들어 있다**(작업 트리에 있던 것이 함께 쓸려 들어갔다). 「원기둥 반지름 라벨이 언제
> 없어졌나」를 **로그에서 제목으로 찾으면 안 나온다** — 그래서 여기 해시를 적어 둔다.

원기둥에도 같은 지시가 왔고, 이 문장이 **진짜 축**을 알려 준다:

> 「원기둥의 반지름도 마찬가지. **문제에 굳이 있는데 라벨로 이중표기**해서
> 너저분해질 필요가 없을듯.」

마름모 때는 「충분히 크지 않으면」이라 하셔서 **크기** 문제로 읽었는데, 축은 **이중표기**다.
그래서 「전부 빼라」가 **아니다** — 갈래마다 다르다. 발문을 전수로 뽑아 정했다:

| kind | 값을 쓰는 발문 | 그림에서 | 근거 |
|---|---|---|---|
| `cylinder` | 「밑면의 반지름이 $2$ cm 인 … 지름은?」 | **반지름 뺌 · 높이 남김** | 반지름은 발문에 있고 **높이는 없다** |
| `sphere` | 「반지름이 $3$ cm 인 구의 지름은?」 | **뺌**(날 텍스트였다) | 발문이 말한다. §4-16 위반도 같이 사라짐 |
| `cone` | 「밑면의 **지름**이 $4$ cm 인 … **반지름**은?」 | **원래 없음 — 그대로** | 반지름을 적으면 **답을 그림이 말한다**(원장님 ⑤ 부류) |

나머지 갈래(원기둥 4/5 · 원뿔 4/5 · 구 3/4)는 아예 수를 안 쓰는 개념 문항이라
(「원뿔의 밑면은 어떤 도형인가?」) 라벨이 할 일이 없다.

⚠️ **`netCylinder` 는 `cylinder` 와 별개다.** 「밑면의 반지름이 $r$ **이고 높이가 $h$** 인
원기둥의 전개도에서 …」(`g6.ts` 전개도 갈래)는 발문이 **높이까지 말한다** — `cylinder` 쪽
발문은 높이를 말하지 않는다. 그래서 「높이는 남긴다」는 **`cylinder` 에만** 해당한다.
`netCylinder` 는 지금도 치수를 하나도 안 적고, 그게 이 규칙에 맞다.
겉모습이 같다고 둘의 규칙을 합치지 마라.

⚠️ **전개도의 밑면은 `<circle>` — 정원이다. 눌러서 타원으로 만들지 마라.**
「원기둥 밑면은 타원으로 그리기로 했는데 여긴 왜 정원이지」 하고 맞추려 들면
**접을 수 없는 그림**이 된다. 겨냥도의 타원은 **원을 비스듬히 본 것**이고,
전개도는 펼친 실물이라 **진짜 원**이다. 둘은 같은 밑면의 다른 그림이다.

> 타원이 나오는 자리는 **셋뿐**이다(HEAD 기준 전수 확인, team-lead):
> `_cylinder` 밑면 · `_cone` 밑면 · `_sphere` 적도. 나머지 `<circle>` 은 전개도 밑면과
> 점 표시이고, `elementary.py` 의 `<ellipse>` 하나는 연산 기호를 담는 **말풍선 배지**다.
> ⚠️ 이런 전수 확인은 **`git show HEAD:` 로** 하라 — 변이 하네스가 도는 동안의
> 작업 트리는 일부러 망가뜨린 상태다.

**높이를 같이 빼면 안 된다** — 설명 없는 점선만 남아 §4-20 사다리꼴과 같은 자리가 된다.
반지름 라벨을 빼면서 **중심 점도 같이 뺐다**: 라벨이 없으면 그 점 역시 설명 없는 표시다.

조명은 여기서도 옮겼다 — 「그린 `r:h` 가 스펙과 맞는가」를 시험이 SVG 에서 직접 잰다.
절대 크기는 원래 안 지킨다(`scale = 70/max(2r,h)` 라 `2r ≥ h` 면 반지름이 늘 35px).

⚠️ **구는 옮길 조명이 없다.** `pr = 36.0` 리터럴이라 `r=1` 과 `r=20` 이 **같은 원**이다 —
그림이 `r` 을 한 톨도 안 담는다. 지금 구 문항은 길이를 그림에서 읽지 않아 성립하지만,
「그림을 보고 반지름을 구하시오」가 생기면 그 순간 못 쓴다. **그 사실 자체를 시험에
적어 뒀다**(「구는 반지름을 그림 크기에 반영하지 않는다 (알려진 상태)」) — 어디에도
안 적혀 있으면 다음 사람이 **의도인지 결함인지** 알 수 없다.

### 4-20-d. 「**절대** 타원이 그려지지 않도록」 — `ROUND_RATIO = 0.15` (원장님 확정 2026-08-22)

> 「자꾸 **타원처럼 생겨지네**」(원기둥) · 「**원뿔도 마찬가지**」
> → 「**강력하게 조여. 절대 초등과정에서 원기둥 원뿔 구에서 타원이 그려지지 않도록**」

§4-15 에서 **기울기**를 고치고 「납작한 정도(0.31)는 원래 범위였다」고 판단해 비율은
그대로 뒀는데, **비율도 문제였다.** 기울기 수정은 옳았지만 축이 둘이었다.

0.30·0.20·0.15·0.12 를 **셋 다 · 납작한 것(h<2r) 포함**으로 렌더해 견주고 **0.15** 로
확정하셨다. **하한은 0.12** 다 — 거기서는 납작한 원기둥이 직사각형처럼 보이고
**구 적도가 거의 직선**이 되어 공이 원판으로 읽힌다. 시안은
`scripts/qa/shot-round-ratio.py` 로 **언제든 다시 낼 수 있다**(비율을 인자로 받는다).

**셋이 한 숫자를 쓴다.** 예전에는 구만 날 리터럴 `0.32` 라 상수를 조여도 구는 안
따라왔고, 하필 **셋 중 가장 뚱뚱한 것**이 안 고쳐지고 남았다
(2026-08-18 「배선이 한쪽만 되면 그쪽 지표만 좋아진다」).

#### 자는 **눈금을 맞춰야** 한다 — 「수가 나오나」도 「값이 변하나」도 부족하다

엉뚱한 요소를 재도 **값이 같이 움직인다.** 실측: 비율을 0.30 → 0.15 로 바꾸면
원기둥 **몸통**이 0.900 → 0.825 로 따라 움직이고 원뿔 **실루엣**도 그렇다. 그걸 재면
비율을 잠가 놓고 몸통을 지키는 **동어반복**이 된다.

→ **「그 수가 비율과 같은가」**로 잠근다. 그리고 **`r·h` 가 다른 두 점**을 쓴다 —
   밑면 타원의 비는 `r·h` 와 무관하게 일정하지만(0.150·0.150) 몸통·실루엣은
   **0.900 / 0.550** 으로 갈린다. 엉뚱한 요소는 두 점에서 같은 값을 낼 수 없다.

눈금 실측 **12/12**: `p ∈ {0.30, 0.20, 0.15, 0.12}` × `r2h3`·`r5h4` × 셋에서 잰 값 = `p`.

⚠️ **재는 자리가 kind 마다 다르다.** 원기둥·원뿔은 **폴리곤**이고 구만 `<ellipse>` 다 —
`<ellipse>` 만 찾는 자는 앞의 둘에서 **구조적으로 0**이 된다(못 재는 것이 깨끗한 것으로
보인다). 원뿔은 **밑면 다각형이 따로 없다**: 실루엣에서 꼭대기 한 점을 빼고 뒤쪽 점선
호를 이으면 타원 한 바퀴가 된다. **어느 한 요소에도 그 값은 없다.**

⚠️ 기대값은 **시험에 적은 리터럴**이다. 제품 상수를 읽으면 상수를 바꿀 때 기대값이
따라가서 영원히 초록이다. 값을 바꾸면 시험도 **일부러** 같이 고쳐야 한다.

#### 변이는 **kind 별로** 쪼갠다

`ROUND_RATIO` 하나를 되돌리면 원기둥·원뿔이 같이 움직여서, **원뿔 자가 죽어 있어도
원기둥이 빨개져 🔴 로 찍힌다.** 파일 단위 판정은 「어느 단언이 죽었나」를 말해 주지
않는다. 상수를 늘리지 말고 **부르는 자리**(`ratio=ROUND_RATIO`)를 kind 마다 따로 겨눈다.
하네스도 실패한 **시험 이름**을 같이 찍게 했다.

### 4-20-c. 그리고 이 검사의 손 목록이 **바로 그 sphere 를 놓치고 있었다**

「cm 라벨은 전부 halo 다」 검사가 `WITH_DIMS` 라는 손 목록만 훑어서, 거기 없는 `sphere` 의
날 텍스트를 **구조적으로 못 봤다.** §4-22 에 「손 목록은 샌다」를 적어 놓고 **그 시험이
바로 그 모양**이었다.

→ ⑴ 검사를 **전 kind 훑기**로 바꾸고, 「라벨이 있어야 한다」를 요구하지 않는다 —
   **있으면 halo 여야 한다**만 본다. 그래야 라벨을 뺀 kind 도 같이 훑는다.
   ⑵ 「적기로 한 kind 는 실제로 적는가」를 **따로** 둔다(검사가 빈 껍데기가 되지 않게).
   ⑶ 변이 표본(`probe-elem-figure.py`)은 **엔진의 `KIND_FIELDS` 와 대조**해 빠진 kind 가
   있으면 멈춘다. 넣자마자 **31개**가 빠져 있었고 그 안에 `sphere` 가 있었다 —
   그게 없었으면 이번 수리의 변이를 판정할 수 없었다.

### 4-21. 그림을 `height` 로 그리고 라벨은 `d2` 로 적었다 ❌ (2026-08-22, 잠재)
마름모는 세로 대각선 값이 `d2` 인데 **그리는 상자는 `height`** 로 잡았다. 지금 부르는 쪽이
늘 `height == d2` 라 안 드러날 뿐, 둘을 다르게 주면 **길이 4 로 그려 놓고 「8 cm」로 적는다.**
에러도 안 나고 KaTeX 도 멀쩡하다 — 스스로 신고하지 않는 부류다.
→ 마름모의 세로는 **적히는 값**(`d2`)으로 그린다. `d2` 는 `height` 를 기본값으로 두므로
   지금 부르는 쪽은 아무 변화가 없다.

⚠️ 시험을 **두 값이 다른 입력**(`height: 4, d2: 8`)으로 써야 이 자리가 갈린다.
같은 값만 넣으면 고치기 전에도 초록이다.

### 4-22. 변이 하네스가 **공유 파일을 제자리에서** 망가뜨린다 (2026-08-22)
`scripts/qa/mutate-elem-figure.sh` 는 `scripts/figure/*.py` 를 일부러 망가뜨렸다가 되돌린다.
복사본으로는 못 돌린다 — `renderFigureSpec.ts` 가 `process.cwd()` 로 `render_spec.py` 를 찾고
(31행) 그 스크립트도 자기 디렉터리를 `sys.path` 맨 앞에 넣어(`render_spec.py:73~74`)
`PYTHONPATH` 로도 못 비킨다.

**하루에 두 번 남을 속였다.** 한 세션이 변이 ①이 걸린 코드를 읽고 「`_cuboid` 에 숨은
모서리가 없다」고 보고했고, 다른 세션이 변이 ③ 중에 전체 관문을 돌려 「원뿔 기울기 8.24 로
2건 빨강」을 적었다. **둘 다 그 순간에는 사실이었다** — 그래서 더 위험하다.

→ 도는 동안 **표지 파일**을 남긴다: `<뿌리>/MUTATION-IN-PROGRESS.<하네스이름>.txt`.
   대상 파일 · 주인 세션 · **PID** · 시작 시각을 적고 `kill -0 $PID` 확인법을 넣는다.
   `trap` 으로 중단·에러에도 원본을 되돌리고 표지를 지운다.

- **뿌리에 둔다**: `scripts/qa/` 와 `scripts/figure/` 로 갈려 있었다.
  기다리는 쪽(`wait-mutations-quiet.sh` 의 `markers()`)은 **뿌리 glob 하나 + 옛 경로
  손 목록 둘**을 본다. 뿌리에 있는 것은 glob 이 이름과 무관하게 잡지만, **뿌리 밖에 두면
  그 순간부터 손 목록에 걸린다** — 새 하네스가 새 이름을 쓰면 누가 그 줄을 적어 주기
  전까지 안 보이고, **적어 줄 사람이 없으면 그 자리는 구조적으로 0**이 된다.
  뿌리에 두면 적을 목록이 아예 없어진다.
- **하네스 이름 접미사**: 둘이 동시에 돌면 서로 덮어쓴다. `ls MUTATION-IN-PROGRESS.*`
  한 줄로 도는 것 전부가 보인다.
- **PID 를 넣는다**: 하네스가 비정상 종료하면 표지만 남아 다들 영영 기다린다.
  프로세스를 **이름으로 세지 마라** — `ps -ef | grep '…\.sh$'` 의 `$` 앵커 때문에 0을
  얻고 「죽었다」로 읽어 **도는 하네스 밑에서 파일을 고칠 뻔한** 일이 있었다.
- **「한 번 걷혔다」는 「안전하다」가 아니다**: 연달아 돌리면 두 회차 **사이의 틈**에
  뛰어들어 다음 회차가 망가뜨린 상태를 「최종 결과」로 재게 된다.
  `scripts/qa/wait-mutations-quiet.sh` 가 「조용할 초」(연속 N초)를 본다.

⚠️ **「뿌리 glob 이 새 이름을 잡는가」는 표지를 실제로 만들지 않고도 잰다** —
`markers()` 만 떼어 부르거나 한 번만 훑어 센다. 대기를 실제로 **막아 보는** 것은
확인이 아니라 **재현**이고, 재현은 되살릴 길을 먼저 깔고 하는 것이다.
타임아웃으로 죽는 것은 바깥에서 오는 신호라 `trap` 이 잡는 경로가 **아니다** —
이 항목이 경고한 「표지만 남아 다들 영영 기다린다」에 **이 항목을 확인하다가** 걸릴
뻔했다(2026-08-22, 표지가 남을 뻔한 것을 손으로 지웠다). 규약을 시험하는 코드가
그 규약의 함정에 가장 먼저 빠진다.

⚠️ **그리고 내가 여기서 원인을 지어냈다.** 「표지가 걷혔다 곧바로 다시 떴다」는 보고를 보고
「저쪽 대기가 내 표지를 못 보고 있다」고 **단정해 두 세션에 그렇게 알렸다.** 실제로는
그 대기가 내 옛 경로를 27행에 **박아 두고 잘 보고 있었고**, 그 보고는 두 회차를 **정확히
본 것**이었다. 나는 그 스크립트를 **한 번도 안 읽고** 증상에서 원인을 추론했다 —
「없다」를 적을 때는 무엇을 보고 없다고 했는지 함께 적으라는 그 자리다(CLAUDE.md 2026-08-18).
뿌리 규약은 그대로 옳지만 **이유가 다르다**: 「지금 대기가 못 봐서」가 아니라
**「손 목록은 샌다」**이다. 이유를 틀리게 적으면 다음 사람이 **멀쩡한 대기를 고치러 간다.**

⚠️ **끝났다는 것도 알려야 한다 — 끝을 남이 발견하면 그건 보고가 아니다.**
하네스를 백그라운드로 던졌으면 **완료 알림을 받는 즉시, 다른 일보다 먼저** 보고한다.
보고의 최소 단위는 셋이다: **표지를 지웠는가 · 산출물 파일 경로 · 판정 요약(기준선 포함
전량과 종료 코드)**. 창을 연 쪽은 그동안 렌더·파이썬을 안 건드리며 기다리고 있고,
다른 세션은 **멈춰 있다** — 늦은 보고는 그 시간을 그대로 태운다.

2026-08-22 에 두 회차 연속으로 이걸 빠뜨렸고, **두 번 다 리드가 먼저 산출물을 읽고
알려 줬다.** 원인은 「알림이 오면 그때 하자」로 미룬 것이다. 이 저장소가 적어 둔
「죽은 세션은 자기가 죽었다고 말하지 않는다」(2026-08-21)의 **사람 판**이다 —
기다리는 쪽에는 「아직 도는 중」과 「끝났는데 말이 없다」가 **구분되지 않는다.**

### 4-23. 그래프 세로축 — **`yMax` 는 TS 가, 걸음은 파이썬이** 정한다 ❌ (2026-08-22 원장님)

원장님이 화면에서 두 가지를 잡으셨다. 겉보기엔 딴 결함인데 **한 뿌리**다.

| 증상 | 실측 |
|------|------|
| 눈금이 **231줄** — 지면이 못 읽는다 | `_y_step` 이 `y_max > 12` 면 **무조건 5** 였다 |
| **제일 높은 점이 맨 위 눈금선 위로 뜬다** | 2,400장 중 **214장**(8.9%). 하필 그 점이 「가장 많은 때는 언제인가」의 답 |

뿌리: **`yMax` 를 정하는 쪽(TS `g4.ts`)과 걸음을 정하는 쪽(파이썬 `_y_step`)이 서로
상대가 무엇을 할지 모른다.** TS 는 `최댓값 + 3` 같은 값을 주는데 파이썬이 5로 자르면
맨 위 눈금은 `내림(yMax/5)×5` 가 된다 — `최댓값 % 5 == 1` 이면 **항상** 뜬다.
반대로 `yMax` 가 크면 걸음 5가 눈금을 수백 줄 만든다. 「**축 맨 위는 걸음을 아는 쪽이
정해야 한다**」가 규칙이고, 걸음을 아는 쪽은 파이썬이다.

→ ⑴ `_y_step` 은 옛 규칙(`≤8→1 · ≤12→2 · 그 위 5`)을 **바닥**으로 깔고 눈금이
   `MAX_Y_TICKS`(=9)줄을 넘을 때만 `1·2·5×10ⁿ` 사다리를 올린다.
   ⑵ `_axis_top(yMax, dataMax)` 가 **`max(yMax, 올림(dataMax/걸음)×걸음)`** 을 낸다.
   `yMax` 는 「진실」이 아니라 **「최소 높이 요청」**이다. `_bar_chart`·`_line_chart` 의
   세로 배율도 **반드시 이 값**을 쓴다 — 눈금만 새 축이면 눈금과 데이터가 딴 자로 그려진다.

**⚠️ 「5~8줄이 읽기 좋다」로 걸음을 다시 고르면 안 된다.** `yMax` 15·16·17 은 지금 4줄인데
그 규칙이면 8~9줄이 된다 — **결함이 아닌 장을 바꾸는 것**이고, 형태를 바꾸는 결정은
원장님 확정 없이 못 한다(D-07). 상한을 8로 낮추면 **결함 없는 장 829장**이, 7이면
1,123장이 같이 바뀐다. 9에서는 **0장**이다. 그래서 9다 — 「읽기 좋은 수」가 아니라
**「지금 규칙이 내는 최대」**(`y_max=8` 은 걸음 1로 0~8 아홉 줄)이다.

**⚠️ 축을 올리면 걸음이 또 커진다 — 맞물린다.** `yMax 44 · 값 44` 는 걸음 5로 45가
필요한데, 45에서는 걸음이 10이 되어 다시 50이 필요하다. **더 안 움직일 때까지**
되풀이해야 한다. 한 번만 돌면 45(걸음 10, 맨 위 눈금 40)에서 멈춰 **값 44가 다시 뜬다.**

- **전후를 같은 자로 쟀다**: `scripts/qa/probe-elem-charts.ts`(장 단위 전수) +
  `scripts/qa/measure-elem-charts.py`(그려서 잰다). 씨앗 400 · 그래프 2,400장.
  **뜸 214 → 0 · 눈금 과밀 361 → 0.** SVG 를 통째로 대조하니 **바뀐 장 511**,
  그중 「결함이 없는데 바뀐 장 **0**」·「결함이 있는데 그대로 **0**」 —
  **결함 있는 장만 바꾸고 나머지는 한 픽셀도 안 건드린다**가 추정이 아니라 대조다.
  「전」은 `git show HEAD:scripts/figure/elem_advanced.py` 를 꺼내 같은 입력으로 돌렸다
  (CLAUDE.md 2026-08-18 「분모를 먼저 검산하라」).
- **분모에 전제를 같이 적어라**: 이 수치는 「막대 `yMax` 를 값에서 뽑고(`elem-g4` 작업분,
  `g4.ts` blob `52d4a811`) 꺾은선은 `최댓값+3`」인 코퍼스 기준이다. `yMax` 를 정하는 쪽이
  바뀌면 **분모가 통째로 바뀐다.** 전제 없는 전후 비교는 나중에 맞대면 안 맞는다.
- **처음 검산기가 눈멀어 있었다**: `yMax` **종류마다 첫 씨앗 하나**만 담아서, 같은
  `yMax` 라도 값이 다르면 다른 장이라는 것을 못 봤다 — 막대(`yMax 18`·값 16)를 통째로
  놓쳤다. **뜨는지 안 뜨는지를 정하는 것은 `yMax` 가 아니라 값이다.** 분모는 «종류»가
  아니라 «장»이어야 한다.
- **검사는 그려진 SVG 만 본다**: 눈금 값은 **눈금 글자**에서, 마크 위치는 **rect 윗변·
  점 중심**에서 읽는다.
- 🔴 **그런데 「맨 위 눈금선보다 아래인가」로는 못 잡는다.** 나는 여기 「값으로만 재면
  「눈금은 새 축, 막대는 옛 `yMax`」 배선이 통과하니 **픽셀로도 재라**」고 적었는데,
  **그 픽셀 검사가 바로 그 배선을 통과시켰다** — 변이 ㉕·㉖ 이 둘 다 초록이었다.
  이유: **축을 올리면 맨 위 눈금 아래로 여유가 생기고, 틀린 자로 그려도 그 여유 안에
  숨는다.** 실측(㉕ · `yMax 19` · 값 16): 막대 윗변 54.63 · 맨 위 눈금 36 → 「아래다」 통과.
  그런데 눈금이 말하는 자리는 59.60 이라 **5.0px 어긋나 있었다** — 막대가 16이 아니라
  **16.8쯤을 가리킨다.** 학생이 눈금에 대고 읽으면 틀린 값을 읽는다.
  → 옳은 불변식은 **「눈금이 말하는 자리에 있는가」**다. 눈금 둘로 선형보간해 각 값의
  y 를 구하고 실제 마크와 대 본다(`scaleMismatch`). 눈금 맞춤: 정상 엔진 10케이스
  전부 **≤ 0.01px**, ㉕ 에서 막대 4케이스가 **1.87~14.52px**, ㉖ 에서 꺾은선 8케이스가
  **1.59~12.31px** 로 걸린다(문턱 0.5px).
  ⚠️ **이 항목은 내가 「이러면 걸린다」고 적어 둔 문장이 틀렸던 자리다.** 변이를 안
  돌렸으면 「배선이 한쪽만 되는 것을 막는다」고 적힌 검사가 **아무것도 안 막은 채로**
  남았을 것이다. **가드는 망가뜨려 봐야 가드인 줄 안다** — 문서에 적은 것도 마찬가지다.

#### 4-23-a. 셋 다는 안 된다 — 「넓은 규모」·「모든 점이 눈금 위」·「눈금 아홉 줄 이하」

값이 `t` 의 배수이고 최댓값이 `M` 이면 그 값들을 **다 담는** 눈금은 `M/t + 1` 줄이다.
그래서 `M ≤ 8t` 일 때만 셋이 같이 선다(그때 그려지는 걸음이 정확히 `t` 가 된다.
단 `t` 가 사다리 값이어야 한다).

231줄이 **가려 주던 것**이 여기다. 걸음 5로 눈금을 231개 그리면 50의 배수는 당연히
전부 눈금 위에 있었다. 걸음을 고치자 **박물관 소재(값 400~1600, `theme.step` 50)에서
점 281/360(78%)이 눈금 사이로 내려앉았고**, 「점이 **눈금** 1150에 있으므로」라고 적힌
해설(`g4.ts:2049`)이 없는 눈금을 가리키게 됐다. 기존 소재는 전 4,760 → 후 4,760 으로
**한 점도 안 늘었다** — 박물관만 걸린다.

→ **소재를 새로 넣거나 규모를 넓힐 때 `최댓값 ≤ 8 × 값의 걸음` 을 먼저 검산하라.**
   못 맞추면 해설 문구에서 「눈금」을 빼거나(값이 크면 눈금 사이를 읽는 것이 그 학년이
   배우는 것이다), 스펙이 걸음을 싣게 해야 한다.

⚠️ 같은 함정의 다른 얼굴이 **막대의 「선언한 걸음」**이었다. `BarScale.step` 은 발문이
   말하는 값인데 실제로 그려지는 걸음은 `_y_step` 이 정했다 — **선언 의존**이다.
   그래서 D-67 이 「눈금 한 칸은 몇」 유형을 통째로 뺐다. **§4-23-b 가 그것을 없앴다.**

#### 4-23-b. 「눈금 한 칸은 몇」 — 걸음은 **스펙이 실어 나른다** (D-70, 원장님 확정 2026-08-22)

발문이 걸음을 말하는 유형은, 그리는 쪽이 걸음을 **다시 고르면 발문이 그림과 다른 말을
한다.** 그래서 TS 가 정한 값을 `figureSpec.yStep` 으로 실어 보내고 파이썬은 **그대로 긋는다.**

```
barChart·lineChart 의 선택 필드  yStep: 양의 정수
  있으면 → 그 걸음 그대로. 축을 올려야 하면 걸음은 고정하고 **눈금 수만** 늘린다
  없으면 → `_y_step` 사다리 (§4-23 그대로. 기존 지면 2,400장 **바이트까지 동일**)
```

⚠️ **핵심은 `_plot_axes` 가 걸음을 「넘겨받는」 것이다.** 예전에는 거기서 `_y_step(axis_top)`
을 다시 불렀는데, 그러면 스펙이 실어 온 `yStep` 이 **조용히 무시된다** — 「한 칸 3명」
발문 옆에 5명 간격이 그려지고 에러는 안 난다. 걸음을 정하는 곳은 `_axis_top` **하나**여야
한다(2026-08-18 「같은 규칙을 쓰는 자리가 둘이면 한 숫자를 두 곳이 쓰게 하라」).

**그 걸음으로 못 그리면 던진다** — 조용히 다른 걸음으로 그리면 D-67 이 뺐던 그 결함이
그대로 돌아온다. 지금 던지는 자리 둘:

| 조건 | 왜 |
|------|-----|
| 눈금이 `MAX_Y_TICKS`(9)줄 초과 | 지면이 못 읽는다 (§4-23 과 같은 상한) |
| `yStep > yMax` | **부르는 쪽이 스스로 어긋났다** — 「8까지 그려 달라」면서 「한 칸은 100」. 그리면 눈금이 0과 100 둘뿐이고 막대가 바닥에 깔린다 — **231줄과 반대 방향의 같은 병**이다 |

둘째 것은 문턱을 지어낸 게 아니라 **부르는 쪽이 준 두 수를 견준 것**이다. 지금 g4 규모
(걸음 1·2·5 · `yMax` 8~41)는 전부 `걸음 ≤ yMax` 라 안 걸린다.

⚠️ **시험은 `yStep 3` 으로 한다.** 3은 사다리(`1·2·5×10ⁿ`)에 **없는 수**라 기본값 계산이
절대 못 고른다 — 간격이 3으로 나오면 **스펙 값이 실제로 쓰였다는 증거**가 된다.
사다리에 있는 수로 시험하면 「우연히 기본값과 같아서」 통과하는 경우를 못 가른다.
같은 스펙을 **뺐다 넣어** 5↔3 이 갈리는 것까지 본다.

#### 4-23-c. 그래프 짝(`chartPair`) — **폭은 내용이 정하고, 못 담으면 던진다** (D-70 계열, 원장님 확정 2026-08-23)

두 그래프에서 같은 항목의 값을 읽어 곱하는 유형. 계약은 `{kind:"chartPair", charts:[스펙, 스펙]}`(엔진 5차 (M): 선택 `title` — 두 그래프 위 공통 제목 · 안쪽에 교과서 꼴 `stripChart` 도 된다)
이고 **안쪽은 단독 스펙과 완전히 같은 모양**이다(`orient`·`title`·`yStep` 포함).

- **합성은 좌표를 옮겨서** 한다 — `sanitize_svg` 가 `transform` 을 막으므로 **확대·축소로
  붙일 수 없다.** 그래서 「좁게」는 스케일이 아니라 **다시 그리기**다(`compact=True`).
- **`compact` 에서는 내용이 폭을 정한다**: 가로형은 «항목 라벨 + 눈금이 안 겹칠 값 축»,
  세로형은 «**항목 라벨 간격**»이 정한다. 고정 폭(240)으로 둘을 붙이면 498단위가 되어
  눈금 글자가 10.24px 로 **본문(12.5px) 아래**가 된다.
  ⚠️ 세로형 폭을 정하는 것은 눈금 숫자가 아니라 라벨 간격이다 — 값 상한을 800→600 으로
  낮춰도 **폭이 한 단위도 안 줄었다**(실측). 좁히려면 라벨을 줄여야 한다.
- **검증은 한 벌**(`validate_elementary`) — 짝 안에서만 오타 키가 통과하면 안 된다.
  안쪽이 던지면 **그대로 전파**한다(삼키면 그 그래프만 조용히 빠진다).

**던지는 자리 셋** (조용히 뭉개지 않는다):

| 조건 | 왜 |
|------|-----|
| 눈금 글자 < 본문 12.5px | 짝은 폭이 두 배라 화면에서 줄어든다. **그림을 그리는 그 상수**(`TICK_FONT`·`PAIR_FRAME_PX`)와 실제 합성 폭에서 계산한다 — 따로 세운 추정치를 쓰면 그림과 판정이 갈린다 |
| 제목 폭 > 제 그래프 폭 | 옆 그래프를 침범하거나 잘린다. **긴 정보는 발문 몫** (「종류별 팔린 아이스크림의 수」 185.1단위 → 「팔린 수」 33.2단위) |
| 안쪽 그래프가 못 그리는 상태 | 위 §4-23-b 의 `yStep`·겹침 가드가 그대로 |

⚠️ **`figureSvgFrame` 에 네 번째 등급을 만들었다** — 화면 364px / 지면 **97mm**(문항 열 전체).
기존 `wide`(70mm)에 넣으면 눈금이 2.9mm 로 줄어든다. **이 두 수는 파이썬
`PAIR_FRAME_PX`·`PAIR_FRAME_MM` 과 반드시 같아야 하고**, 파이썬이 그 폭으로 판정하고
TS 가 그 폭으로 그리므로 **한쪽만 고치면 가드가 통과시킨 그림이 지면에서 작아진다.**
시험이 **두 파일의 숫자를 직접 대조**한다. 띠(>380)는 오늘 비어 있다(가장 넓은 기존 그림 336).

**여유가 0.06px 다.** 확정 조합이 405단위 · 12.58px 이고, 그 값을 정하는 것이
`TICK_MIN_GAP`(3)이다 — 4로 바꾸면 본문 아래로 내려간다. 변이 ㉞ 가 그 자리를 지킨다.
지면 실물 검수는 `/dev/print-check` 의 `chart-pair-frame` 에 **미결로 등록**했다(절대 규칙 6).

### 4-24. 통계 kind 를 만들며 실렌더가 잡은 셋 (2026-08-23, 물결 3A)

**㉠ 지면 폭을 안 박으면 도형마다 이름표 크기가 뒤집힌다.** `viewBox` 폭 하나로
등급(≤160 → 140px · ≤320 → 240px · 그 위 360px)이 갈린다. 폭을 내용이 정하게 두면
같은 kind 인데 계급이 하나 늘 때마다 등급이 넘나들고, **에러는 안 난다.** 그래서
`histogram`·`freqPolygon` 은 240 에 **박고**, `_svg` 의 자동 넓힘으로 벌어지면 던진다.
같은 이유로 `table` 은 **옛 균등 규칙이 내던 총 폭을 바닥으로** 깔았다 — 지금 잘 나오는
표의 폭이 한 단위도 안 바뀌어야 그 표들의 화면 크기가 안 뒤집힌다.

**㉡ 겹침 가드가 «칸 수» 를 짐작하고 있었다.** `_assert_ticks_fit` 은 눈금 사이 칸을
`len(ticks) - 1` 로 봤다. 도수분포다각형은 **눈금 밖으로 칸이 둘 더** 있어(양끝 연장)
간격을 실제보다 25% 넓게 봤고, 그래서 「10 12 14」가 붙어 나오는데 통과했다.
**분모를 인자로 받게** 고쳤다(2026-08-17 「임계값을 물려받을 때는 분모가 같은지부터」).
이건 코드를 읽어서가 아니라 **실렌더 스크린샷을 눈으로 봐서** 나왔다.

**㉢ 이름표 견본이 그림과 다른 말을 했다.** 두 집단 히스토그램의 둘째 계열 막대는
`fill="none"`(파선 윤곽)인데 이름표 견본만 색이 칠해져 있었다. 견본은 「이 색이 B반」
이라고 말하는 물건이라, 그림에 없는 색을 칠하면 **틀린 안내**다.

> 그리고 **막대를 안 그리는 것으로는 「안 보인다」를 말할 수 없다** — 도수 0 과 구별이
> 안 된다. 찢긴 물결 가장자리(`_tear_edge`)가 그 둘을 가르는 유일한 표시라,
> 시험이 그 물결선 개수를 센다.

### 4-25. **폭을 안 박은 kind 는 이미 나가 있었다** — 그리고 아무 에러도 안 났다 (2026-08-24, 물결 4A)

§4-24 ㉠ 이 통계 kind 에 「폭을 박아라」를 적어 두었는데, **그때 이미 있던
`linearGraph` 는 안 박혀 있었다.** 새 kind 만 고치고 옛 kind 는 안 봤다 —
2026-08-18 「같은 규칙을 쓰는 자리가 둘이면 한 숫자를 두 곳이 쓰게 하라」와 같은 자리다.

**전수로 재 보니**(범위·라벨 조합 1,314장) viewBox 폭이 **126~238 로 떠다녔고**,
눈금 글자가 지면에서 **10.50px ~ 17.78px** 이었다. 그중 셋(폭 142·144·160)은
본문 12.5px **아래**다. 폭 하나가 등급(≤160 → 140px · ≤320 → 240px)을 가르므로
**126 은 compact 로 떨어져 오히려 커지고**, 160 은 경계에서 떨어져 10.50px 이 된다.
KaTeX 도 렌더도 이 부류를 못 잡는다 — **에러가 아니라 크기만 달라지기 때문이다.**

**세 가지를 같이 고쳤다.**
1. 폭을 박는 자리를 **한 함수**로 모았다(`_fixed_width_svg`) — 통계·좌표평면·원뿔
   전개도 셋이 그것을 부른다. 각자 적으면 한쪽만 고쳐진다.
2. 글자 크기를 하나로 두고(`CP_FONT`) **코드가 스스로 검산**하게 했다
   (`_cp_assert_readable`: `CP_FONT × 240 / CP_VIEWBOX ≥ BODY_TEXT_PX`).
   옛 12 는 폭 240 에서 정확히 12.0px 이라 미달이라 13 으로 올렸다.
3. 시험이 **두 파일의 수를 대조**한다(`figureSvgFrame.ts` ↔ 파이썬). 한쪽만 고치면 빨개진다.

> **새 kind 를 만들 때는 «폭이 내용에 따라 떠다니나»를 먼저 물어라.** 그리고 그
> 질문을 **이미 있는 kind 에도 대 보라** — 지침에 적는 것만으로는 옛것이 안 고쳐진다.

**그래서 다른 kind 에도 같은 자를 대 봤다(2026-08-24 실측, 아직 안 고침).**

| kind | 등급 | 폭 |
|---|---|---|
| `linearGraph`·`curveGraph`·`netCone`·`histogram`·`freqPolygon`·`table` | 한 등급 | 박혀 있다(240) |
| `prism`·`pyramid`·`cylinder`·`cone`·`netCylinder` | compact 하나 | 45~140 — 떠다니지만 등급은 안 넘는다 |
| **`cuboid`** | **compact / mid / pair** | 121~**397** — `w=d=h=12` 가 **문항 열을 통째로** 쓴다 |
| **`netCuboid`** | **compact / mid** | 81~208 |
| **`areaPoly`** | **compact / mid** | 84~208 |

아래 셋은 **이 물결의 몫이 아니라 남긴다** — 지금 나가 있는 초등·중등 그림의 크기를
한꺼번에 바꾸는 일이라, 고칠 때 원장님 육안(D-07)이 먼저다. 다만 **`cuboid` 가
`pair`(364px, 문항 열 전체)까지 가는 것은 결함으로 보인다** — 겨냥도 하나가 열을
다 먹을 이유가 없다.

### 4-26. **라벨 조판** — 2026-08-24 의 「LaTeX 를 쓰지 마라」는 2026-08-28 에 뒤집혔다

> ⚠️ **옛 규칙(2026-08-24, 물결 6E)**: 「`dimensions.*.label` 은 순수 SVG `<text>` 라
> KaTeX 로 다시 렌더되지 않는다. `label: \`${p}\,\mathrm{cm}\`` 처럼 쓰면 렌더가
> **에러 없이 성공**하고 지면에 `5\,\mathrm{cm}` 라는 날 소스가 찍힌다. label 은 항상
> plain text 로 쓸 것.」 — **그 사실이 2026-08-28 에 달라졌다.**

이제 라벨은 **MathJax 가 조판**한다(원장님 확정 2026-08-28). 엔진은 자리를 잡고
(`label_metrics` 로 MathJax 가 잰 상자를 받는다), TS 가 `<text data-mj="원문">` 자리를
조판 조각으로 바꿔 끼운다(`src/lib/figure/mathjax*.ts`). 출력이 `<path>` 뿐이라
**글꼴 설치가 필요 없다** — macOS·리눅스·어느 프린터·어느 래스터라이저에서도 같다.

그러므로:

- **`$…$` 로 감싼 LaTeX 를 라벨에 써도 된다** — `$3x^\circ+5^\circ$` 가 «`x` 만 이탤릭·
  숫자는 정자체·`°` 는 위첨자·`+` 앞뒤 여백» 으로 조판된다(RPM 원본과 같은 규칙).
- **plain text 도 그대로 된다** — `5 cm` 은 `5\,\mathrm{cm}` 로 옮겨진다.
  낱글자(`x`·`A`)는 변수라 이탤릭, 두 글자 이상 낱말(`cm`·`sin`)은 정자체다.
- 🔴 **한글은 조판되지 않는다.** TeX 글꼴에 글리프가 없다. 그런 라벨은 엔진이 넣은
  `<text>` 로 **그대로** 나간다(정상이다 — 초등 라벨의 27%가 여기다). 억지로 넣으면
  MathJax 가 시스템 글꼴로 물러서면서 글자가 **뒤집혀** 나가는데, 그것을 `mathjaxLabel.ts`
  가 막는다(「조각에 `<text>` 가 남으면 조판하지 않는다」).

**라벨을 새로 그리는 자리를 만들 때**: `data-mj` 표식은 정제기(`sanitize_svg`)가
**자동으로 붙인다**(`add_mj_marks`). 손으로 달 필요가 없고, 새 emitter 가 생겨도
샐 자리가 없다 — 그리고 `figureLabelTypeset.test.ts` 가 전량을 훑어 그것을 지킨다.
예외는 `<tspan>` 으로 쪼갠 라벨이다(가는 빈칸이 끼어 원문을 못 되읽는다). 그런 자리는
라벨 원문을 아는 쪽이 **제 손으로** `mj_attr()` 로 붙인다(`figure_scene.py` 가 그렇다).

### 4-27. **`side:"auto"` 도 «어디에나 놓인다»는 뜻이 아니다** — 뾰족한 도형은 던진다 (2026-08-24, 물결 6E)

마름모(대각선이 대칭축)처럼 **뾰족한 꼭짓점에 변이 바짝 붙는 도형**은 대각선 위
치수선(곡선)이 좌·우 어느 쪽으로도 변과 겹쳐 "collision-free layout" 을 못
찾고 던질 수 있다. `side` 를 `"left"`/`"right"` 로 고정하거나 `inset` 을
키워도, 평행 오프셋 점으로 옮겨도(다른 dimension 과 새로 겹친다) 실렌더로는
재현됐다 — 도형 자체의 한계다. **발문이 이미 그 값을 말하고 있으면**(마름모
대각선처럼) 억지로 치수선을 달지 말고 도형 + 직각 표시만 보여줄 것(09 §4-20-b
「발문이 이미 말했는가」와 같은 판단). 작은 도형(바깥 둘레가 좁은 정사각형 등)에서
짧은 변에 라벨을 못 놓아 던지는 경우는 **스케일 상한을 올려** 여백을 늘리면
풀리는 경우도 있다(풍차 그림, TRIPLES 최소쌍(3,4,5)에서 상한 7→14 로 해결) —
**어느 쪽이 맞는지는 실렌더로 직접 재 봐야 한다**, 두 결함이 겉보기엔 같은
오류 메시지를 낸다.

> ⚠️ **2026-08-25 정정 — §4-27 의 「던진다」 중 상당수는 도형 한계가 아니라 배치
> 순서 탓이었다.** §4-28 을 먼저 읽어라. 지금 엔진은 위 마름모·삼각형류를 그린다.
> 「이 도형은 원래 안 된다」로 넘기기 전에 **왜 던지는지 점수를 찍어 보라**
> (`(clip/text/point/geometry/circle/dimension)` 중 어느 칸인지가 원인을 말해 준다 —
> `text` 면 먼저 놓인 **라벨**이 막은 것이고, `geometry` 면 진짜 도형 한계다).

### 4-28. **자리를 잡는 순서가 «자유도가 적은 것부터»여야 한다** (원장님 지적 2026-08-25)

원장님 지적 넷 — ⑴ 길이 치수선이 안 그려진다 ⑵ 글자가 선을 침범한다 ⑶ 꼭짓점 라벨이
변에 붙는다 ⑷ 산점도 축 단위가 잘린다. **⑴⑵⑶ 이 한 뿌리**였고 ⑷ 는 따로였다.

#### ⑴ 뿌리는 «배치 순서» — 도형 한계가 아니었다

`m3Trig.ts` 는 「엔진의 치수 충돌 검사가 자주 거부한다(실측 19/60, `offset`×`side`
15가지 전부 실패)」고 적어 두고 **치수를 통째로 포기**했다(날 `<text>` 를 변 옆에 얹었다).
관찰은 사실인데 원인 진단이 없었다.

`resolve()` 가 **점 이름(A·B·C)을 치수보다 먼저** 놓고 있었다. 점 이름은 늘 「그 꼭짓점
바로 바깥」을 집는데 그 자리가 곧 치수 곡선의 자리다 — **자유도 40**(8방향×5거리)이
**자유도 12**(쪽2×벌어짐6)의 자리를 먼저 먹었다. 순서를 뒤집으니 같은 도형이 그려진다.

```
각 라벨(이등분선 — 방향이 하나) → 치수(제 현을 붙든다) → 점 이름(8방향×5거리)
```

측정으로 확인했다(추론이 아니다) — 옛 엔진을 git 에서 꺼내 같은 스펙을 넣으면
`dimension 'd_BC' has no collision-free layout (…=(0, 1, 0, 0, 0, 0))`, 즉
**`text_collisions=1`**(먼저 놓인 라벨 상자)이다. 지금 엔진은 그린다.

곁들여 **값은 제 곡선 위 어디에나 앉을 수 있게** 했다(`label_t`, 점선의 틈도 그 자리에
난다) — 좁은 통로에서 가운데가 안 들어가면 옆으로 미끄러진다. 값이 안 들어가면 글꼴을
한 단 줄여 본다(하한 `_DIMENSION_MIN_FONT` 아래로는 안 줄인다).

#### ⑵ 각 표시는 **라벨에게 보이지 않는 잉크**였다

`_candidate_cost` 가 segments·arcs·circles·이미 놓인 라벨만 보고 **각 호·직각기호를
안 봤다.** 그래서 `H` 가 직각기호 위에 그대로 앉았다(`J30503-A06/A07-002`).
→ `_angle_mark_polylines` 하나를 세워 **렌더·경계·충돌이 같은 좌표**를 쓰게 했다
(§4-14 의 `_segment_mark_lines` 와 같은 무늬). ⚠️ **자기 각의 표시는 뺀다** — 각 값은
그 호의 설명이라 호 바로 바깥이 제자리다(안 빼면 25 → 62.8 로 밀려난다, 실측).

#### ⑵-b 각 라벨 거리가 **25 에 박혀** 있었다 — 그리고 밀기만 해도 안 된다

반각 φ 에서 이등분선 위 점과 두 변 사이는 `d·sin φ` 다. $30^\circ$ 면 `25·sin15° = 6.5`
로 **글자 반높이와 같아진다** — 그래서 흰 halo 가 밑변을 지웠다(원장님 「30° 가 변 위에
겹친다」). 비켜서게 고쳤다.

> 🔴 **그런데 무작정 밀면 그림이 거짓말을 한다.** 실측(`J30604-A12-001`): `44°`·`40°` 가
> 각각 A·C 를 떠나 **가운데 교점 T 옆에 나란히 섰다.** 읽는 사람은 그것을 ∠T 의 값으로
> 읽는다. 그래서 사다리를 **「가장 가까운 다른 이름 붙은 점까지의 절반」**에서 끊는다 —
> 문턱을 지어낸 게 아니라 «어느 꼭짓점 것인가»가 갈리는 자리다. 그 안에서 못 비키면
> 가장 덜 나쁜 자리를 쓴다(각 값은 늘 그려져야 한다).

#### ⑷ 프레임 가드가 **글자를 못 보고 있었다**

`_fixed_width_svg` 주석이 「`_svg` 는 `<text>` 의 **닻점만** 세므로 글자 몫은 부르는
쪽이 빼야 한다」고 적어 두었는데 **지키는지 아무도 확인하지 않았다.** 실제로
`_scatter_plot` 이 x축 단위 이름표 몫을 안 뺐고(`_stat_frame`·`_box_plot` 은 뺐다 —
같은 규칙을 쓰는 자리 셋 중 하나만 안 고쳐진 그 자리), y축 단위는 프레임 위로 반쯤
나가 있었다. 그림은 그냥 잘렸고 **에러는 안 났다**.

→ `_text_bboxes` 로 **글자 상자를 재서** 프레임 밖이면 **던진다**. 폭은 지면 등급이라
넓히지 않는다(§4-24 ㉠) — 조용한 잘림보다 시끄러운 실패다. 세로축 단위가 필요로 하는
높이는 `unit_label_min_top()` 이 **계산해서** 나눠 준다(눈대중으로 적지 않는다).

#### 판정기 — 규칙을 새로 안 지었다

`figure_svg.py` 의 `lint_svg` 가 원장님 지시(2026-08-12·13)를 이미 적어 두고 있다:
「선위에 겹쳐서 배경처리해버리면 도형 읽는데 애로사항 있음」 · 「떠 있는 맨 길이 라벨은
measured() 규격 위반」 · 「잘림」. **그런데 그 lint 는 이 저장소에서 돌 수가 없다** —
`core.figure_generator`(resvg)를 부르는데 vendor 에는 네 모듈만 들어와 있다(§0).
그래서 규칙은 그대로 두고 **래스터화만 크로미엄으로** 옮겼다:

```
node scripts/qa/probe-figure-ink.mjs <디렉터리|파일> [--json=…]   # 훑기
node scripts/qa/probe-figure-ink.mjs --selftest                  # 눈금 12/12
```

⚠️ **축은 「선」이지 「칠」이 아니다.** 칠 위의 글자는 정상이다(표 머리칸·띠그래프
조각·쌓기나무 면). 1차 판이 칠을 잉크로 세어 **138장을 전부 거짓으로** 걸었다 —
거짓 경보는 가드를 끈다. `strokesOnly()` 가 그 축이다.

### 4-28-a. 원 그림의 치수 — **가르는 축은 「원을 가로지르나」다** (원장님 확정 2026-08-25)

§4-28 의 후속. 원장님께 「원 그림에도 치수선을 달까요」를 여쭈었고 답을 받았다:

> 「**지름은 치수선이 너저분해지니까 빼고**, 높이나 이런 너저분해지지않는 선에서 허용」

**그리고 엔진이 정확히 같은 자리에서 거부한다.** 실측(씨앗 14개 × 유형):
치수 곡선의 **끝점이 원 위**에 있으면 `circle_crossings=1` 로 던진다 — 지름·현·
접점까지의 선분(`AF`·`BE`·`CF`)·중심에서 원 밖 점까지(`OP`)가 전부 그 부류다.
원장님이 눈으로 정한 「너저분하다」와 엔진이 세는 「원둘레와 부딪힌다」가 **같은 축**이었다.

| 다는 것 | 안 다는 것 | 까닭 |
|---|---|---|
| 중심→현 거리 `OM` · 접선 길이 `PA` · 다각형 변 | **지름** | 원장님 명시 |
| 반지름을 그은 선분 | **현**(`AB`·`BC`)·활꼴 높이 `CM`·`OP` | 끝점이 원 위 → 던진다 |
| | `09`·`10` | 그림이 **개형**이다 — 빌더가 각·비만 받는다. 길이를 적으면 §4-21 |
| | `11`·`15` | 달면 viewBox 가 160 을 넘어 **지면 등급이 뒤집힌다**(153.8 → 240.1 실측) |

🔴 **유형마다 손으로 나열하지 마라.** 한 유형이 갈래(mode)를 넷씩 갖고 갈래마다 주는
값이 달라서, 손으로 적으면 **한 갈래만 치수가 붙은 그림**이 나온다 — 그 자체가
신호가 된다(§2.2 ⑥). `attachGivenDims` 가 **발문에서 뽑고**, 유형별 정책은
`DIM_POLICY` 한 곳에 이름으로만 적는다.

그물 셋이 같이 붙어 있다(`figureGivenDims.test.ts`):
① 지름에 안 단다 ② **적은 값이 답이면 안 단다**(§2.2 ①) ③ **그린 길이의 비가 적힌
값의 비와 같다** — 개형에 길이를 적는 §4-21 을 재서 잡는다. 그리고 ④ 「안 달기로 한
유형에 하나도 안 붙었나」. ①②③ 앞에 **눈금**(치수가 붙은 장 > 50 · 견준 짝 > 20)을
두어 빈 껍데기가 되지 않게 했다.

⚠️ **한 씨앗에서 되는 것은 근거가 아니다.** `원주각 06` 의 현 `BC` 는 첫 씨앗에서
그려져 달 뻔했는데, 씨앗을 14개로 넓히니 **6개가 던졌다.** 그림이 통째로 사라진다.

#### 엔진을 고치면 **DB 의 SVG 는 안 따라온다**

`figureSvg` 는 문자열이라 스스로 낡는다. `load-engine-problems.ts` 는 `externalId`
중복을 막으므로 다시 돌려도 그림이 안 바뀐다. 그래서 다시 그리는 길을 따로 세웠다:

```
npx tsx scripts/qa/regen-engine-figures.ts --out=<디렉터리>          # 드라이런
ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/regen-engine-figures.ts --apply
```

`externalId` 로 생성기를 되짚어 스펙을 다시 만들고, **되짚은 발문이 DB 와 다르면 그 행은
건너뛴다**(생성기가 그 사이 바뀌었으면 그림만 새 문항 것으로 갈아 끼우는 셈이다).

### 4-29. **엔진의 거절 문구가 원본을 바꾸라고 권했다** — 세로 막대가 가로로 나왔다 ❌ (2026-12-08 원장님)

원장님 «세로막대그래프인데 가로막대그래프를 만들어버렷네? 그리고 아래쪽에 ( 괄호는 왜 생겼을까».
영어 시험의 세로 묶음 막대(나라 이름 다섯 중 «United Kingdom» · «Netherlands»)를 ③ 다시 그리기에 넣었다.

- **방향**: `groupedBarChart` 세로 배치는 항목 이름을 «칸 폭 - 4» 안에만 넣었고, 접을 수 없는 한 낱말
  «Netherlands»(10단위 글자로 66.6)는 62단위 칸에 안 들어가 **던졌다** — 문구가 «이름을 줄이거나 orient 를
  horizontal 로 쓰십시오» 였다. 재작도의 고침 고리(`figure-engine.ts` → `buildFigureSpecPrompt` 의
  `engine-error-data`)는 그 문구를 모델에 그대로 넘기고, 지시문은 «이름을 줄이지 말라»고 한다 — 남는 길은
  가로 막대다. 같은 사양을 엔진에 넣으면 세로는 반드시 거절, 가로는 통과한다(실측). 모델이 처음부터 가로를
  골랐는지 이 문구를 따라 바꿨는지는 못 가렸다(성공한 재작도는 시도 기록 `figureTrail` 을 안 남긴다) —
  그래서 지시문(첫 시도)과 거절 문구(고침) 둘 다 고쳤다.
  → 세로 배치의 항목 이름을 한 함수(`_category_names`)로: 띄어쓰기에서 접고 · 한 낱말은 **이웃 이름과 틈이
  남으면** 칸을 넘고 · 그래도 안 되면 9 단위까지 줄인다. 거절 문구 · 계약(docstring) · 지시문은 «원본 방향
  그대로 · 그래도 안 되면 spec:null 로 원본을 남긴다».
- **«(»**: 값 축 제목 «(%)» 의 `%` 가 TeX 주석으로 먹혔다. 같은 날 `src/lib/figure/mathjaxLabel.ts` 의
  `toTex` 에서 고쳤는데, 작업실 재작도는 `typeset: false` 로 받은 엔진 SVG 를 **도형 편집기의
  `mathjaxLabel.ts`** 로 조판한다 — 그 파일에 `toTex` 가 한 벌 더 있었다. 가로 배치에서 값 축 제목은 가로축 아래
  가운데라 «(» 가 거기 찍혔다. → `toTex` 를 `src/lib/figure/labelTex.ts` 한 곳으로 모았다
  (`figureEnglishChartsStudio.test.ts` 가 두 조판기의 글리프 · 폭을 견주고, ③ 의 길 그대로 «(%)» 를 잰다).

교훈: **엔진의 거절 문구는 모델에게 주는 지시다** — 원본을 바꾸는 길(방향 · 이름 줄이기)을 권하면 고침 고리가
그 길로 «통과»시킨다. 그리고 **고친 함수가 두 벌이면 고친 쪽만 시험이 잰다** — 화면 · 지면이 실제로 밟는 조판기를
시험한다.

## 5. 작업 순서 (권장)

0. **초등이면 §2.1 로 A / elem-1 / 오림을 먼저 가른다.** 같은 그림이 두 번이면 kind.
1. 중등·고등 작도면 계층 A/B 결정
2. 계층 A면 LLM에게 **FigureSpec JSON만** 생성시킨다(§1 예시 + §4-2 접두사 규칙을 프롬프트에 포함)
3. `compile_figure_spec(spec).render_svg()` 로 컴파일 — 예외가 나면 그 메시지를 그대로 LLM에 되먹여 재시도
4. `elem-1` 이면 `elementary.py` 의 kind 만. 새 불변식은 테스트와 이 절 표에 같이 적는다
5. 계층 B면 Python 조립 코드를 생성시키고 실행 결과를 육안 검수
6. **SVG 문자열을 DB에 저장**하고 앱은 inline 렌더. 큐브 QA 는 `/dev/cube-scrape` — 공유 DB 금지

## 6. 한계와 대안

- FigureSpec v2에 곡선·입체·통계가 없다 → 계층 B로 처리(실증 완료)
- 사진·실물 이미지가 필요한 문항은 SVG로 만들 수 없다
  → **codex/grok 등 이미지 생성·보정 도구로 원본을 정리해 사용**(Claude는 이미지 생성 불가)

---

## 5. 완료본 그림은 **재작도가 아니라 원본 오려오기** (2026-08-15 확정)

조사 결과 계획이 크게 단순해졌다. **엔진으로 다시 그릴 필요가 없다.**

| 확인한 것 | 결과 |
|---|---|
| 완료본 PDF 의 그림 형태 | **임베드 래스터 이미지** (표본 30편 전부) |
| 품질 | 약 118dpi 선화. 포물선·반원·전개도·히스토그램 모두 선명, 라벨(A,B,8cm,30°)까지 정확 |
| 추출 규모 | 359편 → **305편 939문항 1,149파일 21MB**, 93초, 토큰 0 |
| 문항 매칭 재현율 | **99.0%** (완료본 40편, 그림 언급 문항 98 중 97) |

- 추출: `python scripts/figure/extract-all-figures.py` → `public/figures/<examId>/qNN.<ext>`
- 적재: `node scripts/figure/load-figures.mjs --apply` → `Problem.figureUrls`
- 원본 이미지가 안 잡히면(폼 XObject·벡터) 그 영역을 200dpi 로 렌더해 메꾼다.
  이 폴백 전에는 18%가 비었다.

**testchanger `page_figures()` 는 `get_images()` 만 본다** — 그래서 벡터로 그린 그림은
놓친다. 우리 추출기는 클립 렌더로 그 경우를 덮는다.

### 5.1 ⚠️ 적재가 그림 문항을 기본 제외한다 — 재적재 필요

`classifyDrafts` 는 `hasFigure` 인 문항을 `skipped_figure` 로 **버린다**(그림이 없던
시절의 안전장치). 그래서 대장의 939문항 중 DB 에 들어와 있는 건 162건뿐이다.

**이제 그림이 있으므로 `--figures` 로 재적재해야 한다:**

```bash
FINAL_BATCH_DIR=scripts/qa/reports/index-batch \
  npx tsx scripts/import/final-batch.ts --figures            # 드라이런
ALLOW_SHARED_IMPORT=1 FINAL_BATCH_DIR=scripts/qa/reports/index-batch \
  npx tsx scripts/import/final-batch.ts --figures --apply
node scripts/figure/load-figures.mjs --apply                 # 그림 연결
```

`externalId` 중복 차단이 있으므로 이미 들어간 문항은 다시 안 들어간다.

### 5.2 알려진 한계

- **공통 지문 그림** — 한 그림이 뒤따르는 여러 문항의 지문일 때 앞 문항에 붙는다
  (실측 5333: 최대공약수 관계도가 2·3번의 '수 A/수 B' 를 정의하는데 1번에 붙음).
  뒤 문항이 '그림' 이라는 낱말을 안 쓰면 규칙으로 못 잡는다 → 검수 화면에서 사람이 옮길 것.
- **선택지가 그림인 문항** — 한 문항에 그림이 최대 6장 붙는다. `figureUrls` 는 배열이고
  순서는 지면 순서다. 화면에서 선택지별로 배치하려면 별도 처리가 필요하다.
