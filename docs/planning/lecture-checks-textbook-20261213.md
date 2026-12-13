# 개념 강의 확인 문제를 교재에 넣는 계획

2026-12-13 초안 · 시범 네 편에서 시작한 계획이다. 아래 구현 전 결정과 [1단계 적재·제외 보고](tracks/reports/lecture-checks-bank-20261213.md)에 130편 전수 대조 결과를 기록했다.

## 결정 기록

| 항목 | 원장님 결정 |
| --- | --- |
| 범위 | 강의가 연결된 차시에는 확인 문제를 모두 넣는다. 칠판의 번호(1. 2. 3.)·발문·수·보기·그림을 따른다. |
| 출제 | 교재 고정 전용이다. 일일 출제, 확인 테스트, 복습과 일반 교재 문항을 고르는 후보에서 제외한다. |
| 개수 | 차시별 일반 문항 목표 수에 확인 문제 수를 더한다. 일반 8문항인 차시에 강의 확인 문제가 3개면 11문항이다. |
| 발행 후 | 교재가 나간 뒤 강의 확인 문제의 글·수·그림을 잠근다. 같은 내용으로 소리·밑줄을 고친 영상은 판을 대조한 뒤 연결할 수 있다. |
| 지면 결정 | D-07 Wire C «강의와 함께 풀기» 상자, Hi-fi H1 «청록 머리 띠». 영상 제목과 QR 하나를 상자 머리에 둔다. 같은 강의의 개념 QR은 거두고 별책에는 QR을 찍지 않는다. 일반 문항은 상자 밖에 둔다. |

지면 기준은 [Wire C](../design/mockups/lecture-checks-wire-20261213.html#안-c)와 [Hi-fi H1](../design/mockups/lecture-checks-hifi-20261213.html#h1)이다. 결정 절차는 `docs/planning/21-todays-concept.md:17,126`에 기록돼 있다.

## 원천과 흐름

1. **정본 → 원천.** `scripts/lecture-pilot/lessons/<강의 ID>.json`의 확인 면을 읽어서 `scripts/lecture-pilot/checks/<강의 ID>.json` 초안을 낸다. 등록 계획에서와 같이 시드의 학년·대단원·차시명을 한 건에 맞추고 차시 코드로 보관한다. 강의 ID, 차시 코드, 등록 일감 ID를 함께 대조한다. · `scripts/lecture-pilot/concept-meta.mjs:12–15,66–89,110` · `src/lib/concept/registerPlan.ts:145–154`
2. **원천 → 독립 검수.** 작성자가 발문·자료 범위·정답·풀이·그림을 채우고, 다른 사람이 칠판과 나란히 보며 보기 순서, 그림, 정답과 풀이를 검산한다. 후보 판서는 근거로 보존한다. 검수자와 실제로 검수한 수록 판 해시가 모두 확인되면 승인한다. 승인 뒤에 수정할 경우 새 해시에 대해 다시 검수한다.
3. **원천 → 은행 적재.** 승인된 같은 원천에서 문항 행, 공유 자료 관계, 그림 자산과 증빙을 만든다. 은행 적재 키는 `lecture:<강의 ID>:<표시 번호의 정수>:<수록 판 해시 앞 24자>`이고 전체 해시는 대조에 쓴다. 동일 키·동일 전체 해시·동일 내용은 재실행해도 행을 더 만들지 않는다. 같은 키인데 내용 또는 전체 해시가 다르면 중지한다. 발행 판을 참조하는 기존 행은 덮어쓰지 않는다. · `prisma/schema.prisma:857–945`
4. **은행 + 승인 원천 → 교재 필수 담기.** 차시에 연결된 영상의 등록 일감과 내용 판으로 정확히 한 원천을 찾고, 원천이 지목한 은행 행에서 `captureProblemSnapshot`으로 문항을 확정한다. 공유 표·답 그림·영상 연결도 같은 판의 확정본 자산으로 함께 담는다. 조판은 확정본과 자산을 사용하므로 발행된 교재는 이후 원천이나 은행을 다시 읽을 필요가 없다. · `src/lib/textbook/server/quickCreate.ts:355–397` · `src/lib/textbook/snapshotFromProblem.ts:191–280` · `src/contracts/textbookExchange.contract.ts:89–145`
5. **확정본 → 세 지면 → 발행 대조.** 발행 사전 검사에서 원천과 은행에서 받은 확정본 및 승인된 영상 판을 대조한다. 발행 시 읽어 둔 같은 판이 확정될 때에도 유지되는지 확인하고, 발행 기록에 차시·수록 판·확정본/자산 해시·영상 연결을 남긴다. · `src/lib/textbook/publish/preflight.ts:54,175` · `src/lib/textbook/publish/reserve.ts:152` · `src/lib/textbook/publish/finalize.ts:175`

현재 개념 QR은 참고 순서에서 첫 번째 게시 강의의 현재 주소를 읽는다. H1의 QR은 발행 때 승인된 영상 판을 가리키는 연결을 남겨, 같은 차시에 나중에 영상이 더 등록되거나 주소가 바뀌어도 교재의 발문과 영상이 함께 맞도록 한다. 소리·밑줄만 고친 경우 기존 주소를 유지할지 새 주소로 같은 판을 연결할지는 확인 면·풀이 판서 지문을 대조해 결정한다. · `src/lib/textbook/studentConceptVideo.ts:18–47` · `src/lib/concept/registerPlan.ts:162–178`

## 은행에 옮길 칸과 일반 출제 제외

| 항목 | 후속 구현 계획 |
| --- | --- |
| 문항 행 | `unitCode`를 `unitId` 한 건에 맞춘다. `externalId`, `questionNumber`, 원천 경로인 `sourceFile`, `difficulty`·`problemType`·`questionType`을 옮긴다. 발문과 순서 있는 보기를 기존 문항 본문 규약에 맞춰 `content`로 만들고 `answer.shortMarkdown`을 `answer`, `solution.markdown`을 `solution`으로 옮긴다. · `prisma/schema.prisma:857–883,924–946` |
| 출처와 잠금 | 기존 자작 출처 `manual`, `pool=private`, `directUseAllowed=false`, 독립 검수한 뒤의 `reviewStatus=approved`를 사용한다. `lecture:` 적재 키와 승인 원천의 정확한 판을 교재 전용 증빙으로 쓴다. `manual`은 다른 자작 문항도 공유하는 값이다. 현재 일반 출제는 공용 풀·승인·잠금 해제를 함께 요구한다. 이 제외에는 새 DB 열이 필요 없다. · `prisma/schema.prisma:23–35,99–105,939–946` · `src/lib/problemPool.ts:14–22` · `src/lib/problemEligibility.ts:28–42,83–90` |
| 판정 적용 | 일반 후보·직접 담기·변형 원본·복습/재시도 경로에 교재 전용 행이 새거나 변형돼 들어오지 않는지 조사해 실제 진입점에서 시험한다. 기존 `directUseAllowed=false`는 변형 원본으로 쓸 수 있는 뜻도 있으므로, 변형 경로까지 출처와 원천 판으로 배제한다. 교재 필수 담기는 승인 원천·차시·동일 은행 키/내용·답 존재를 모두 확인하는 전용 경로를 쓴다. 같은 목적으로 원고에서 재담기와 시험지 재발행 경로의 자격 검사도 시험한다. · `prisma/schema.prisma:939–946` · `src/lib/generator/textbookSlots.ts:1–28` · `src/lib/textbook/server/itemLink.ts:12` · `src/lib/textbook/server/reissue.ts:110–128` |
| 학생 그림과 답 그림 | 학생용 SVG 한 장은 `figureSvg`에, 추가 그림·보기 그림은 정제 자산 경로와 `figureDims`·`figureSourceMm`·`choiceFigureIndex`에 차례대로 연결한다. 지금 인라인 SVG 방식은 `choiceIndex=0`으로 확정한다. 물리 폭·설명·공유 자료·별책 답 그림·교사용 겹침 그림은 원천과 함께 대조해 교재의 별도 자산 참조로 고정한다. 답 그림은 학생용 `payload.figures`나 공개 자산에 넣지 않는다. · `prisma/schema.prisma:880–922` · `src/lib/textbook/snapshotFromProblem.ts:207–267` · `src/contracts/textbookExchange.contract.ts:99–113` |
| 공유 표 | 원천에는 셀 순서·윗첨자·행/열 병합을 한 번 기록하고 읽는 문항 번호를 붙인다. 독립 은행 행을 재현할 수 있도록 적재에서 같은 표를 풀어 붙인다. 교재 확정본은 같은 표의 해시와 참조로 지면에 한 번 조판하되, 새 쪽에서 다시 읽어야 할 때 같은 자료를 재표시한다. 마크다운 표만으로 칸 모양을 보존할 수 없는 시편은 안전한 셀 구조로 조판하고 의미 있는 윗첨자를 유지한다. |
| DB가 필요해질 때 | 실제 DB 조사에서 차시·확정본·영상 판을 기존 확정 자산과 구조화된 블록으로 보관할 수 있는지 먼저 확인한다. 전용 블록/답 자산 참조에 DB 타입·제약 또는 새 필드가 필요하면 호환되는 DB를 먼저 적용하고, 기존 교재와 새 구조를 읽는 코드를 배포한 뒤에만 쓰기를 시작한다. 엄격한 교환 계약과 재발행 독자를 함께 확인한다. · `src/contracts/textbookExchange.contract.ts:99–145` |

## 구현 전 정할 것

| 항목 | 확정본에 담을 내용 |
| --- | --- |
| 공통 표와 문항별 참조 | 표의 식별자·내용 지문·행과 열의 순서·제목 칸·병합 범위·윗첨자를 보존한다. 각 문항은 읽는 표를 참조하고, 같은 표가 새 쪽에서 필요하면 그 참조로 다시 조판한다. 은행의 문항 본문에도 같은 표를 넣어 문항만 열었을 때 풀 수 있게 한다. |
| 그림 폭과 대체 글 | 인라인 SVG를 확정할 때 원천의 폭(mm)과 대체 글을 이어받는다. 좌표평면 56mm와 닮음 도식 53mm가 실제 확정본에도 들어가는지 대조한다. |
| 그림 용도 | 학생 발문·보기 그림, 별책의 완성 답 그림, 교사용 겹침층을 구분해 참조를 고정한다. 교사용 겹침층은 학생 그림과 같은 좌표 틀을 쓰고, 학생 지면과 학생이 받는 자산은 학생용 참조만 읽는다. |
| 별책 배치와 그림 답 | 별책 풀이가 두 단인지 전폭인지와 정답이 글인지 그림인지를 보존한다. 그림 답은 빠른 정답표의 짧은 답과 별책의 완성 그림을 연결한다. 별책 배치는 문제 지면의 단 너비와 별도로 고정한다. |

### 1단계 저장 결정 · 2026-12-13

새 DB 열이나 제약은 필요 없다. 아래의 `lectureCheck`는 다음 단계에서 **읽기 계약을 먼저 배포할 선택 필드**다. 지금은 은행만 적재하며, 기존 교환 계약은 알 수 없는 키를 거절한다. 승인 원천을 서버에서 읽을 때는 `problem.source_file` 경로, `question_number`, `external_id`와 `family_key`를 함께 대조한다. 문항류는 `lecture:<강의 ID>:<순번>:<수록 판 해시 64자>`로 각 문항과 판에 독립적으로 부여한다. 변형이 이 키를 상속해도 일반 출제에서 제외한다. 표시 번호가 없는 다섯 문항은 내부 순번 1, 표시 번호 `null`이다.

| 항목 | 문제은행과 승인 원천 | 다음 단계의 확정본과 교환 계약 |
| --- | --- | --- |
| 공통 표와 문항별 참조 | `problem.content`에 그 문항이 읽는 공통 지시·자료·표와 발문·보기를 펼친다. 범위, 칸과 병합 정보는 같은 판 원천의 `sharedMaterials`와 `sharedMaterialIds`에서 대조한다. | `textbook_problem_snapshot.payload.lectureCheck`에 강의 ID, 차시 코드, 전체 판 지문, 순번과 표시 번호, 독립 발문·보기, `sharedMaterialIds` 및 참조한 `materials`를 고정한다. 자료에는 ID, 정규 JSON 지문, 문항 범위, 제목 및 순서 있는 셀(`heading`, `rowSpan`, `colSpan`, 안전한 위·아래 첨자)을 담는다. 같은 판·ID의 지문이 다르면 거부한다. 같은 지문은 쪽마다 한 번만 그린다. |
| 그림 폭과 대체 글 | 발문·공통 그림 한 장은 `figure_svg`, 보기 등 추가 그림은 `figure_urls`와 `figure_dims`·`figure_source_mm`·`choice_figure_index`에 나란히 둔다. 인라인 폭과 대체 글은 승인 원천에서 SVG 지문을 확인해 복원한다. | 기존 `payload.figures[].sourceWidthMm`·`altText`를 채운다. 인라인은 `choiceIndex=0`, 좌표평면 56 mm와 닮음 53 mm를 검사한다. 현재 `captureProblemSnapshot`은 인라인 폭과 설명에 `null`을 쓰므로 **해시 계산 전** 승인 자료를 합쳐야 한다. `raw_source`의 원래 배열은 그대로 둔다. |
| 학생·별책·교사용 그림 | `problem`의 그림 칸에는 학생 그림만 둔다. 별책 완성 그림 `answerFigures`와 교사용 `teacherOverlay`는 공개하지 않고 전체 판 지문에 묶인 원천에서 읽는다. | 학생 그림은 기존 `payload.figures`만 쓴다. `payload.lectureCheck.answerFigures`와 `teacherOverlay`는 분리한 자산 ID·SHA-256 참조로, 겹침층은 대상 발문 자산 ID와 같은 좌표 틀로 고정한다. 세 종류 모두 `textbook_blob` → `textbook_asset(kind='figure')` → `textbook_edition_asset`로 보존한다. 학생 응답과 자산 조회는 학생용 허용 목록만 읽는다. |
| 별책 배치·답 종류 | `answer.shortMarkdown`과 `solution.markdown`을 각각 `problem.answer`와 `problem.solution`에 넣는다. | 빠른 정답과 풀이 본문은 기존 `payload.answer`·`solution`을 쓴다. `payload.lectureCheck.solutionLayout`은 `two-column` 또는 `full-width`, `answerKind`는 `text` 또는 `figure`다. 그림 답에는 완성 자산 참조가 필요하다. 본지 `layout.columnSpan`은 별개다. |

근거는 `prisma/schema.prisma`의 `Problem`·`TextbookProblemSnapshot`, `20261003120000_textbook_studio/migration.sql`의 JSON 객체 검사·불변 트리거와 SVG 자산 제약, `20260824223000_register_quarantined_problem_corpus/migration.sql`의 격리 목록 검사다. 새 비공개 행은 격리 목록에 자동으로 추가되지 않는다. `src/contracts/textbookExchange.contract.ts`의 엄격한 `textbookProblemPayloadSchema`와 `src/lib/textbook/{references,server/imports,server/exchange,studentRead}.ts`의 자산 독자를 함께 확장하고, 재발행에서는 계속 일반 출제 자격을 요구한다. `canonical.ts`는 전체 payload를 내용 지문에 넣는다. 기존 확정본에 기본값을 추가하지 않는다.

### 1단계 적재 시점의 확인 사항

- 강의 워크트리 `8e6c62682`에 독립 검수 수정이 반영됐다. 130편 모두 JSON의 `review.status`는 `needs-independent-review`이고 검수자·검수 판 지문은 비어 있다. 원천을 보존하고 실제 검수자와 같은 수록 판 해시 64자를 기록한 별첨(`--reviews`)도 허용한다. 검수 대기 중에도 드라이런은 되며, 강의 하나라도 승인이 없거나 판이 다르면 적용하지 않는다.
- 학생 그림은 서로 다른 36장이다. 공통 그림 3장의 재사용을 포함해 인라인 36건과 보기 경로 6건이 생긴다. 공개 대상 6장은 `/figures-svg/lecture-checks/<SHA-256>.svg`이며 운영 목록과 일치하는 영수증이 있어야 적재한다. 완성 답 그림 2장과 교사용 겹침층 1장은 원천에만 남는다.
- 검수 기록과 그림 준비, 격리 DB 전수 대조 절차는 [1단계 보고](tracks/reports/lecture-checks-bank-20261213.md)에 있다. 이후 강의 전용으로 담을 때는 일반 출제 조회에서 예외를 허용하지 말고, 승인 원천과 정확히 일치하는 문항을 가져오는 별도 경로를 쓴다.

## 교재 만들기와 세 지면

- 기존 자동 교재 만들기의 차시별 문항 확정 경로를 넓힌다. 차시 연결이 확인되면 구성에서 개념 설명·일반 문항을 꺼도 상자와 확인 문제를 담는다. 연결된 강의의 검수나 자료가 빠지면 차시명과 사유를 표시하고 초안 확정/발행을 중지한다. 같은 차시에 여러 영상이 연결되면 첫 영상을 자동 선택하기 전에 승인된 연결을 지정한다. · `src/lib/textbook/server/quickCreate.ts:370–412`
- 일반 문항을 고르는 수와 문제 유형 배분에는 확인 문제를 넣지 않는다. 개념 블록이 인쇄되는 경우 그 뒤에 «강의와 함께 풀기»를 붙이고, 개념 설명을 생략한 차시는 차시 제목 뒤에서 상자를 시작한다. 기존 예제의 확인 문항은 현행 할당 방식으로 다룬다. · `src/lib/textbook/server/quickCreate/problemStages.ts:25–74,119`
- 상자에서 칠판 번호를 그대로 유지한다. 같은 차시가 두 구획 또는 두 쪽으로 갈려도 한 상자의 연속으로 취급한다. 이어지는 쪽에는 H1 «계속»을 표시하고 남은 번호부터 잇는다. 표를 읽어야 하는 문항이 넘어가면 같은 표를 이어지는 쪽에 한 번 더 놓는다. 파일럿의 064·065쪽 사례를 기준으로 삼는다. · `src/lib/textbook/server/quickCreate.ts:389–397` · `docs/design/mockups/lecture-checks-hifi-20261213.html:510–588`
- H1 상자 머리 오른쪽에 해당 영상 QR을 하나 찍고, 같은 영상을 향하는 개념 QR만 거둔다. 차시가 이어지는 쪽에서 상자 QR을 반복하지 않는다. 학생용에는 발문·보기·자료·풀이 공간을, 교사용에는 같은 자리에 단답 또는 벽돌색 `#8A3B12` 답 그림을 둔다. 교사용 표지에 «교사용»을 찍는다. 별책은 권두 빠른 정답표와 짧은 풀이 두 단·긴 풀이 전폭을 사용하고 QR을 찍지 않는다. · `src/lib/textbook/render/model.ts:520–597` · `docs/design/mockups/lecture-checks-hifi-20261213.html:360–588`

## 기계 대조 세 곳

| 검사 위치 | 같은지 확인할 내용 |
| --- | --- |
| 원천 승인 전 | 정본을 다시 꺼내 발문·번호·보기 순서·표 칸과 범위·정본 그림 조건을 대조한다. 렌더 엔진의 그림과 SVG 지문, 좌표 답 그림의 축·좌표를 견준다. 답 후보는 글의 끝과 고리 부분으로 보고, 최종 정답과 풀이를 독립 검산한다. |
| 적재와 초안 확정 | 원천에서 생성한 글·보기·공유 자료 링크·답·풀이·학생/교사용 자산 지문을 적재 후 읽은 은행 행과 대조한다. 교재가 참조하는 확정본에도 같은 번호와 자산이 정확히 한 번씩 있고 일반 문항 수가 요청과 같은지 검사한다. 같은 원천의 재적재로 행이나 자산이 중복되지 않아야 한다. |
| 발행 직전과 확정 | 발행 대상 확정본에서 빠짐·중복·순서·판·영상 QR을 검사한다. 영상 판의 확인 면과 풀이 판서가 원천과 같은지 확인하고 영상 버전 증빙을 남긴다. 글·수·보기·그림을 동결한 뒤의 음성/밑줄 교체도 이 대조를 통과해야 한다. 새 영상이 승인된 판을 보존하지 못하면 기존 발행 기록의 영상 연결을 유지하고 해결을 기다린다. |

## 완료 조건과 남은 일

- 독립 검수를 받은 원천이 중등 130편 모두에 한 편씩 있고, 연결 대상별 확인 문제 누락과 중복이 0건이다. 학생용 자산과 화면 응답에 원천의 답·답 그림·후보 판서가 노출되는 건수가 0이다. 일반 출제에서 교재 전용 행이나 그 변형이 뽑히는 건수가 0이다.
- 중1·중2·중3의 실제 교재 PDF를 학생용·교사용·별책 세 벌씩 발행 전 검수한다. 구성에서 개념이나 일반 문항 수가 0일 때, 공유 표를 읽는 문항이 두 쪽에 나뉠 때, 일반 문항과 확인 문제 번호가 함께 있을 때를 포함한다. 교사용 답 위치와 색, 별책 빠른 정답표와 두 단·전폭, 여백·넘침·잘림·흑백 가독성도 대조한다.
- `/dev/print-check`에 H1 머리 띠·쪽 넘김·공유 표·답 그림 분리·중복 QR·별책 QR 제외 사례를 등록한다. 실물 크기로 인쇄해 휴대폰으로 QR을 인식시키고, 강의 제목/첫 장과 확인 문제를 교재에서 다시 맞춰 본다. · `src/app/dev/print-check/items.ts` · `src/app/dev/print-check/page.tsx`
- 강의 DB 등록과 영상 주소 연결은 원장님 확인 대기다. 현재 원천의 등록 일감 ID만 채웠으며, DB 강의 ID·영상 판·영상이 가리키는 원천 내용 판은 연결할 때 채운다. 130편의 실제 검수 기록과 공개 그림 준비를 마친 뒤 운영 적재·교재 조판·발행 대조를 진행한다. · `prisma/schema.prisma:586–631` · `src/lib/concept/registerPlan.ts:145–154`
