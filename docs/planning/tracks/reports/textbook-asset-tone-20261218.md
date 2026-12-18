# 교재 문항 SVG 자산 검증 · 2026-12-18

칸 등급 10% 층화 표본 10,337행 중 실패한 102행(0.99%)의 SVG는 원본 바이트 그대로 수정 후 자산 검증을 통과했다. 운영 DB에서 같은 속성이 있는 엔진 SVG 1,006행을 읽어 같은 검사를 돌린 결과도 전부 통과했다.

## 원인과 수정

`chrismathone/slot-v6`의 `slot-grade.ts`는 표본을 로컬 PGlite에 넣고 제품의 `createQuickTextbook` → `assembleExchange` → `measureTextbookChunk`를 호출한다. 실패 102행 모두 표본의 `figure_svg` 원문 SHA-256이 `grades.json`의 거절 자산 해시와 같고, `figure_urls`는 비어 있다. 은행 SVG를 교재에 담는 `captureProblemSnapshot`은 원문 바이트를 해시로 고정하고 `rawSource.figureSvgAssetId`와 발문의 그림 참조를 남긴다. 문항 그림이 자산을 거치는 것은 교재 스냅숏 설계에 따른 동작이다.

기존 자산 검증기는 `data-figure-tone`, `data-region`, `data-figure-emphasis`를 개념 삽화 인라인 모드에서만 허용했다. 재현된 속성은 초6 쌓기나무 면의 `paper` 78행과 중등 그림 영역 표식 24행이다. Python 생성기에서 `data-figure-tone`은 면 바탕·해칭·보조 글자의 색 역할을, `data-region`은 도형의 영역 이름을 기록한다. `mathjaxLabel.ts`에서 조판한 보조·강조 라벨 그룹에는 이 표식과 함께 `color`도 붙을 수 있다. 이번 운영 대상에는 조판 라벨의 보조·강조 표식이 없었으며, 자산에서 `color` 자체를 허용하는 일은 별개다.

`assets.ts`에서 세 속성을 두 모드의 공통 허용 목록에 두었다. `data-figure-tone`과 `data-figure-emphasis`에는 기존 값과 요소 조합 검사를 적용한다. `data-region`은 두 모드에서 영문자로 시작하고 영문자·숫자·밑줄·하이픈으로 이어지는 식별자만 받는다. 이 형식은 운영의 `shade`, `ptr`, `s0`, `lowerSheet`와 생성기의 `solid-fill-blue`, `weight-left-0`, `liquid-0`를 포함한다.

개념 삽화는 `conceptFigureSvg.ts`에서 표식을 `--tb-figure-*`를 참조하는 칠로 바꾼 다음 책·칠판의 인라인 SVG로 그린다. 학생용·교사용 지면의 문항 그림은 모두 분리된 `<img>` 안에서 원문 `fill`·`stroke` 값으로 그려진다. 예를 들어 쌓기나무의 `paper` 면은 두 지면 모두 생성기가 지정한 흰색을 쓴다. 회귀 시험은 두 지면의 이미지 주소에 동일한 SVG 원문이 들어가는 것을 확인했다. 로컬 Chromium에서도 원문과 표식 세 속성만 뺀 비교본을 이미지로 그렸을 때 세 건 모두 픽셀 차이가 0이었다. 인쇄 색과 자산 해시가 유지되어 인쇄 점검 항목은 추가하지 않았다.

## 운영 코드 경로

| 화면 또는 단계 | 수정 전 동작                                                                                                                                                                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 교재 만들기    | `POST /api/textbook/quick-create`의 기본 초안은 `captureProblemSnapshot`으로 원문을 담을 수 있다. 쪽 채움에서 기본 원고를 실측하면 `ASSET_BYTES`로 막혀 채우기 전 초안으로 돌아갈 수 있다. 추가 후보는 `usableOffers`의 자산 검사에서 해당 후보만 빠진다. |
| 발행           | 사전 검사에서는 실제 바이트를 읽지 않아 통과할 수 있다. 발행의 실측·조판은 `renderChunk`에서 `validateTextbookIntegrity` → `assertAssetMime`을 부르고, 발행 확정도 바이트를 검증한다. 따라서 같은 그림을 실은 판본은 바이트 검사에서 막힌다.              |
| 미리보기       | 만들기 구성 카드와 편집 화면의 구획 미리보기는 각각 원문 데이터 URL과 판본 자산 URL로 그림을 보여 줄 수 있다. 해설 미리보기는 `measureTextbookChunk`의 바이트 검사를 거치므로 같은 오류가 난다.                                                           |

위 경로는 저장소 코드와 로컬 회귀 시험으로 확인했다.

## 운영 읽기 전용 집계

2026-12-18 운영 `problem`에서 `figure_source = 'engine'`인 20,146행을 대상으로 `figure_svg` 속성 이름을 검색했다. `SET default_transaction_read_only = on`과 `BEGIN READ ONLY` 안에서 아래 조건으로 해당 행을 뽑고 `unit.grade`로 나눠 셌다.

```sql
WHERE figure_source = 'engine'
  AND figure_svg ~ '[[:space:]]data-(figure-tone|region|figure-emphasis)[[:space:]]*='
```

| 학년 | `data-figure-tone` | `data-region` |  합계 |
| ---- | -----------------: | ------------: | ----: |
| 초6  |                777 |             0 |   777 |
| 중1  |                  0 |           154 |   154 |
| 중2  |                  0 |            74 |    74 |
| 중3  |                  0 |             1 |     1 |
| 합계 |                777 |           229 | 1,006 |

두 속성의 중복 행과 `data-figure-emphasis` 행은 각각 0이다. 1,006행의 원문을 로컬 자산 검증기에 넣었을 때 수정 전에는 777행이 `data-figure-tone`, 229행이 `data-region`으로 거절됐고, 수정 후에는 1,006행 모두 통과했다. 표본 실패 102건 모두 운영에서 조회한 현재 바이트 해시와도 일치했다.

## 시험

- 원문 회귀는 `E60901-A10-003`(쌓기나무), `J10605-A06-029`(칠한 영역), `J20902-A08-009`(그래프 영역)를 쓴다. 수정 전 세 문항 모두 `ASSET_BYTES`로 실패했고, 수정 후 세 문항 모두 캡처·발행 바이트 검사·학생용과 교사용 HTML 렌더링을 통과했다. 로컬 Chromium에서 세 문항을 각각 `measureTextbookChunk`로 재어 문항 위치가 잡히는 것도 확인했다.
- `J10605-A06-029`의 영역 이름 하나를 `shade`에서 공백이 있는 `two words`로 바꾸면 자산과 인라인 검사가 모두 거절한다. 영역 식별자 검사를 메모리에서 제거한 변이 검증에서는 같은 바이트가 통과해 이 회귀 시험이 검사 누락을 잡는 것을 확인했다.
- 관련 Vitest 136파일을 `--maxWorkers=2`로 실행했다. 116파일 2,201건이 통과했고, 실행 조건이 꺼진 20파일을 포함해 132건이 건너뛰어졌다.
- `npm run type-check`와 `git diff --check`를 통과했다.
- 전체 표본의 칸 등급과 높이를 갱신하려면 실측을 다시 돌려야 한다.
