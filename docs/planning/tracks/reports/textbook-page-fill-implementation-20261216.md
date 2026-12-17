# 교재 쪽 채움 1차 구현 · 2026-12-16

0단계 발행 호환과 1단계 같은 소단원 이어 싣기를 구현했다. 기존 학생용 판면과 QR·발행 파일의 정본은 그대로 읽는다. `TEXTBOOK_PAGE_FLOW=on`인 초안에서만 같은 소단원의 다음 활동이 통째로 들어오는 경우를 이어 싣는다. 앞뒤 지면 합쪽, 문항 추가, 일부 이어 싣기와 운영 활성화는 후속 단계다. [리드와 확정한 범위](textbook-page-fill-consult-20261216.md#7-리드-합의-2026-12-16--원장님-위임-코덱스와-협의하고-순서대로-진행)

## D-07과 구현

- **B안**의 짧은 세로선을 사용했다. 실제 A4에서 가로쓰기 줄이 많아 A안의 밑줄이 앞 활동의 끝선과 섞였다. B안은 흑백에서도 시작 위치가 분명하고 C안보다 인쇄 면적을 덜 쓴다. 중간 제목 오른쪽의 작은 단계명은 쪽 첫 구성과 단계가 다를 때만 보인다. 지시 문장은 보존하고 이어 실린 활동의 이름·날짜 칸을 생략한다. `afterLecture`의 강의 확인/일반 문항 처리는 별도다. [시안 A](../../../../output/pdf/textbook-page-fill-20261216/heading-options/중간-머리-A.png) · [시안 B](../../../../output/pdf/textbook-page-fill-20261216/heading-options/중간-머리-B.png) · [시안 C](../../../../output/pdf/textbook-page-fill-20261216/heading-options/중간-머리-C.png)
- 인접한 `auto-lesson-part`는 원래 소단원 계보 안에서만 조판 묶음을 공유한다. 한 묶음에 8개를 초과하는 분할 구획이 있어도 측정 DOM을 최대 8개 구획씩 나눠 잰다. 저장 구획 키와 블록 및 문항 소유권을 보존하고, 재어 둔 작은 머리·본문·풀이 행을 기존 조판기로 시험 배치해 통째로 맞을 때만 실제 쪽에 반영한다. 작은 머리는 배치에 기록하고, 실제 쪽 번호·열·단계·짝수/홀수와 계속 대사 안내를 그 배치에서 다시 읽는다. 보호 지면, 강의 확인 묶음 및 그대로 보이는 개념 답이 있는 회상 조합은 각자 보호한다. [조판](../../../../src/lib/textbook/layout/paginate.ts) · [구획 경계](../../../../src/lib/textbook/layout/pageFlow.ts) · [측정 묶음](../../../../src/lib/textbook/render/server.ts)
- 기본과 새 조판의 저장 `rendererVersion`은 모두 이미 운영에서 쓰던 `injaewon.textbook.renderer.v5`다. 새 흐름은 새 `templateVersion` 접미사 `.page-flow.v1`로 식별한다. 옛 예약의 렌더러·템플릿과 실행기의 쌍이 다르면 다음 걸음은 작업을 중단한다. 완료 요청은 기존 결과를 반환한다. 발행된 PDF, manifest, `pageMap`, 판 문자열은 새 템플릿으로 바뀌지 않는다. 발행본 별책의 읽기 전용 화면은 저장한 판의 배치 규칙을 쓰고 쪽·열을 저장 매핑과 대조한다. [버전](../../../../src/lib/textbook/render/versions.ts) · [발행 걸음](../../../../src/lib/textbook/publish/step.ts) · [발행 확정](../../../../src/lib/textbook/publish/finalize.ts) · [별책 화면](../../../../src/lib/textbook/server/solutionsPreview.ts)

## 18건 전후

전 구성 12권은 **863 → 757쪽**, 50% 미만 지면은 **357 → 172쪽**이었다. 같은 소단원의 106개 활동 경계를 합쳤다. 대조 6건까지 더하면 **938 → 826쪽**, 50% 미만은 **398 → 206쪽**, 합쪽은 **112건**이었다. 18건 모두 완주했다. g3-dialogue의 28문항 조합은 다음 활동이 통째로 들어간 쪽이 없어서 49쪽 그대로였다.

| 표본 | 물리 쪽 전→후 | 50% 미만 전→후 | 합쪽 | 자리 부족 | 보호 경계 | 답 노출 |
|---|---:|---:|---:|---:|---:|---:|
| g1-dialogue | 36 → 30 | 22 → 11 | 6 | 6 | 3 | 3 |
| g1-lecture | 90 → 72 | 57 → 24 | 18 | 18 | 9 | 9 |
| g1-book | 35 → 33 | 14 → 10 | 2 | 10 | 3 | 3 |
| g2-dialogue | 94 → 75 | 54 → 20 | 19 | 17 | 9 | 9 |
| g2-lecture | 42 → 40 | 13 → 9 | 2 | 10 | 3 | 3 |
| g2-book | 94 → 75 | 55 → 21 | 19 | 17 | 9 | 9 |
| g3-dialogue | 49 → 49 | 6 → 6 | 0 | 12 | 3 | 3 |
| g3-lecture | 123 → 107 | 45 → 17 | 16 | 20 | 9 | 9 |
| g3-book | 48 → 44 | 12 → 6 | 4 | 8 | 3 | 3 |
| g4-dialogue | 105 → 91 | 43 → 21 | 14 | 22 | 9 | 9 |
| g4-lecture | 43 → 39 | 14 → 8 | 4 | 8 | 3 | 3 |
| g4-book | 104 → 102 | 22 → 19 | 2 | 34 | 9 | 9 |
| recommended-short | 16 → 15 | 9 → 8 | 1 | 3 | 1 | 1 |
| recommended-many | 37 → 34 | 20 → 17 | 3 | 9 | 3 | 3 |
| recommended-scarce | 16 → 14 | 10 → 7 | 2 | 2 | 1 | 1 |
| practice-2 | 1 → 1 | 1 → 1 | 0 | 0 | 0 | 0 |
| practice-14 | 4 → 4 | 1 → 1 | 0 | 0 | 0 | 0 |
| practice-scarce | 1 → 1 | 0 → 0 | 0 | 0 | 0 | 0 |
| **합계** | **938 → 826** | **398 → 206** | **112** | **196** | **77** | **77** |

50%는 기존 잉크 구간 기준이다. 합쪽은 작은 머리가 실제 찍힌 경계 수다. 건너뛴 경계의 `자리 부족`은 실제 시험 배치를, `보호 경계`와 `답 노출`은 조판 중 결정 및 미리 구획 묶음을 닫은 같은 소단원 경계를 센다. 소단원 사이와 역할 지면 바깥은 대상에서 제외했다. 홀짝에 따라 단원 도입의 펼침 수가 바뀔 수 있어 실제 줄어든 물리 쪽과 합쪽 건수가 다를 수 있다. [실행 도구](../../../../scripts/qa/textbook-page-fill/run.ts) · [전후 표 계산](../../../../scripts/qa/textbook-page-fill/flow-summary.py)

## A4 예시

- [학생용 준비 학습과 오류 점검](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on/examples/학생용-준비학습과오류점검.png>)
- [학생용 문제 활동](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on/examples/학생용-문제활동.png>)
- [교사용의 같은 문제 활동 배치](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on/examples/교사용-같은문제활동.png>)
- [정답과 해설 별책의 학생용 쪽 인용](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on/examples/별책-학생용쪽인용.png>)

교사용과 학생용 예시의 전체 블록·쪽 배치가 같고, 별책에 합쪽 학생용 쪽이 그대로 인용되는 것을 확인했다. 실물은 개발 화면 «실물 출력 검수 목록»의 ‘교재 소단원 이어 싣기와 양면 인쇄’에 대기로 등록했다. A4 100% 긴 변 양면, 제본 안쪽·계속 머리·단계 색·쓰기 칸·표시 번호·색인 찾기·별책·두 종류의 QR을 종이와 실제 휴대폰으로 확인할 차례다. [검수 항목](../../../../src/app/dev/print-check/items.ts)

## 검증

- 조판 흐름과 열린 발행 예약에 대한 회귀 시험이 구현 전 세 곳에서 실패했고, 최종 관련 Vitest는 **12파일, 120건 통과, 선택 미리보기 JSON 덤프 1건 건너뜀**(`--maxWorkers=2`, 헤드리스, `TEXTBOOK_PAGE_FLOW=on TEXTBOOK_PDF_TEST=1`)이다. 실행 목록은 `textbookPageFlow`, `textbookAutomaticPagination`, `textbookPageReferences`, `textbookRecoveryDialoguePagination`, `textbookSourcePageNavigation`, `textbookQuickCreatePreview`, `textbookSolutions.integration`, `textbookPublish`, `textbookPublishArtifacts`, `textbookPublishReal.integration`, `textbookLecturePublish`, `textbookLecturePdf.integration`이다.
- `npm run type-check`, 변경 TypeScript 파일의 ESLint 및 Prettier 검사, `git diff --check`가 통과했다.
- 스위치가 꺼진 `practice-2` PDF는 Chromium의 생성·수정 시각 필드만 고정해 비교했을 때 이전 PDF와 나머지 바이트 전부가 같았다. 발행 파일 호환 시험에서는 날짜를 포함해 DB에 보관한 바이트 전체가 그대로였다. [비교 재현](../../../../scripts/qa/textbook-page-fill/flow-off-proof.ts)
- 최초 타입 검사에서 로컬 Prisma Client의 생성본이 뒤처진 오류 3건이 나왔다. 최신 스키마에서 `npm run db:generate`로 로컬 클라이언트를 생성했다. 실제 발행 시험은 테스트의 QR 예약 주소와 별책 미리보기 환경변수 주소를 맞춘 뒤 통과했다. 운영 DB와 운영 스위치에는 접근하지 않았다.

## 변경 파일

- 조판 `src/lib/textbook/layout/{pageFlow,paginate}.ts`, `src/lib/textbook/render/{server,html,model,versions,dialoguePageProgress,pageReferences}.ts`, `src/lib/textbook/render/blocks/{front,recall}.ts`
- 발행 및 읽기 `src/lib/textbook/access.ts`, `src/lib/textbook/publish/{codexRenderer,step,finalize}.ts`, `src/lib/textbook/server/solutionsPreview.ts`
- 실물 목록 `src/app/dev/print-check/items.ts`
- 시험 `src/__tests__/unit/textbookPageFlow.test.ts`, `src/__tests__/lib/{textbookPublish,textbookPublishArtifacts,textbookPublishReal.integration}.test.ts`
- 측정·시안·증거 `scripts/qa/textbook-page-fill/{run,heading-options,flow-evidence,flow-off-proof}.ts`, `scripts/qa/textbook-page-fill/flow-summary.py`, 협의안 7절과 이 보고서

## 2차 · 학습 안내와 계획, 개념 색인과 유형 색인

`TEXTBOOK_PAGE_FLOW=on`인 새 초안에서 **학습 안내 바로 뒤의 학습 계획**과 **개념 색인 바로 뒤의 유형 색인**만 합칠 수 있다. 다음 구획 전체가 들어갈 때 B안의 세로선 머리를 쓴다. 선택·사용자 순서·원고 구획 키는 유지한다. 발행 `rendererVersion`은 v5이며 새 템플릿은 `.page-flow.v2`로 고정한다. 앞뒤 두 쌍을 붙이지 않던 1차의 `.page-flow.v1`은 발행 당시 방식으로 읽는다. [허용 쌍](../../../../src/lib/textbook/layout/pageFlow.ts) · [템플릿 호환](../../../../src/lib/textbook/render/versions.ts)

### 18건 재측정

18건에서 두 쌍을 **21회** 이어 실었다. 1차 대비 전체 지면은 **826 → 817쪽**, 본문이 절반 미만인 지면은 **206 → 185쪽**이었다. 1차와 달라진 표본 15건만 아래에 실었다.

| 표본 | 물리 쪽 | 50% 미만 | 이어 실린 경계 | 안내·계획 | 개념·유형 색인 |
|---|---:|---:|---:|---:|---:|
| g1-book | 33 → 32 | 10 → 9 | 2 → 4 | 1 | 1 |
| g1-dialogue | 30 → 29 | 11 → 10 | 6 → 8 | 1 | 1 |
| g1-lecture | 72 → 71 | 24 → 22 | 18 → 19 | 0 | 1 |
| g2-book | 75 → 74 | 21 → 19 | 19 → 20 | 0 | 1 |
| g2-dialogue | 75 → 74 | 20 → 18 | 19 → 20 | 0 | 1 |
| g2-lecture | 40 → 39 | 9 → 8 | 2 → 4 | 1 | 1 |
| g3-book | 44 → 43 | 6 → 4 | 4 → 6 | 1 | 1 |
| g3-dialogue | 49 → 48 | 6 → 4 | 0 → 2 | 1 | 1 |
| g3-lecture | 107 → 107 | 17 → 16 | 16 → 17 | 1 | 0 |
| g4-book | 102 → 102 | 19 → 18 | 2 → 3 | 1 | 0 |
| g4-dialogue | 91 → 91 | 21 → 20 | 14 → 15 | 1 | 0 |
| g4-lecture | 39 → 38 | 8 → 7 | 4 → 6 | 1 | 1 |
| recommended-many | 34 → 34 | 17 → 15 | 3 → 4 | 1 | 0 |
| recommended-scarce | 14 → 14 | 7 → 6 | 2 → 3 | 1 | 0 |
| recommended-short | 15 → 15 | 8 → 7 | 1 → 2 | 1 | 0 |
| 전 구성 12건 | 757 → 748 | 172 → 155 | 106 → 124 | 9 | 9 |
| 전체 18건 | 826 → 817 | 206 → 185 | 112 → 133 | 12 | 9 |

전 구성 초3 대화형은 4쪽에 안내·계획이 이어 실렸다. 단원 도입은 이전 홀수 7쪽 한 면에서 새 짝수 6쪽과 홀수 7쪽의 펼침면으로 바뀌었다. 쪽을 줄인 경계와 실제로 줄어드는 총 쪽 수를 따로 센 이유다. 나머지 전후 비교는 1차 PDF를 보존한 상태로 별도 폴더에서 같은 18건을 다시 조판했다. [전후 표 재현](../../../../scripts/qa/textbook-page-fill/front-back-summary.py)

### A4 및 발행 대조

- [학생용 4쪽 · 학습 안내와 학습 계획](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-pairs/examples/학생용-학습안내와학습계획.png>)
- [학생용 29쪽 · 개념 색인과 유형 색인](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-pairs/examples/학생용-개념색인과유형색인.png>)

계획표의 예정일·학습일·설명 체크 칸과 두 색인의 제목·항목을 확인했다. 두 쌍의 학생용·교사용 블록 좌표가 일치했다. 목차 두 항목이 각각의 합쳐진 쪽을 가리켰고, 개념 색인은 실제 첫 정의 쪽, 유형 색인은 실제 수록 문항 쪽을 가리켰다. 별책의 문항별 학생용 쪽 인용을 최종 쪽 대응표와 대조했다. 실물은 기존 «교재 소단원 이어 싣기와 양면 인쇄» 항목에서 두 쌍의 찾기 동선과 필기 칸을 함께 확인한다. [헤드리스 재현](../../../../scripts/qa/textbook-page-fill/front-back-evidence.ts) · [실물 목록](../../../../src/app/dev/print-check/items.ts)

### 교사용 답 겹침 대조

스위치를 끈 26쪽에서도 같은 ‘258 + 134’ 문항의 벽돌색 답 둘째 줄에 첫 쓰기선이 겹쳤다. 스위치를 켠 1차의 24쪽에서 같은 답·쓰기선 영역을 잘라 비교한 결과 모든 픽셀이 같았다. [스위치 끔 · 26쪽](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-pairs/examples/교사용-답겹침-스위치끔.png>) · [1차 스위치 켬 · 24쪽](</Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on/examples/교사용-같은문제활동.png>)

### 시험과 변경 파일

- 명시적 두 쌍의 기존 조판이 한 쪽으로 합쳐지지 않는 것을 두 회귀 시험에서 먼저 확인했다. 관련 Vitest **9파일 91건 통과**. 대상은 `textbookFrontBackFlow.integration`, `textbookPageFlow`, `textbookPageReferences`, `textbookQuickCreateOrder`, `textbookAutomaticPagination`, `textbookSolutions.integration`, `textbookPublish`, `textbookPublishArtifacts`, `textbookPublishReal.integration`이다. 마지막으로 두 쌍의 통합·단위 시험 **12건**을 다시 통과했다. 전 구성·추천 각각 두 구성 선택, 앞 또는 뒤 하나만 선택, 역순, 길이 초과를 실제 원고로 시험했다.
- `npm run type-check`, 변경 TypeScript 파일의 ESLint·Prettier, `git diff --check`가 통과했다. 스위치가 꺼진 기존 문제 단독 PDF 대조에서도 생성·수정 시각을 정규화한 뒤 바이트가 모두 일치했다. [끄기 대조 재현](../../../../scripts/qa/textbook-page-fill/flow-off-proof.ts)
- 조판·호환 `src/lib/textbook/layout/{pageFlow,paginate}.ts`, `src/lib/textbook/render/{html,server,versions}.ts`, `src/lib/textbook/publish/codexRenderer.ts`
- 실물 목록 `src/app/dev/print-check/items.ts`
- 시험 `src/__tests__/unit/textbookPageFlow.test.ts`, `src/__tests__/lib/textbookFrontBackFlow.integration.test.ts`
- 재측정과 증거 `scripts/qa/textbook-page-fill/{fixtures,run,front-back-evidence}.ts`, `scripts/qa/textbook-page-fill/front-back-summary.py`, 이 보고서

## 3차 · 문제 활동의 마지막 쪽 채움

직접 쓰도록 승인된 같은 소단원 문항을 기존 문제 활동의 마지막 쪽에 더 싣는다. 기존 문항과 풀이 칸, 1·2차에서 붙은 활동과 두 쌍, 최종 물리 쪽 수를 보존한다. 새 템플릿은 `.page-flow.v3`이고 렌더러는 v5다. `TEXTBOOK_PAGE_FLOW=on`에서만 새 생성에 채움을 시도한다. 이미 발행된 v1·v2는 각자 저장된 템플릿을 사용한다. 생성 때 채운 v3 초안도 발행할 때 같은 템플릿을 요구한다. [판본 선택](../../../../src/lib/textbook/render/versions.ts) · [발행 예약](../../../../src/lib/textbook/publish/reserve.ts)

### 두 안 비교와 선택

| 기준           | 생성 때 실측 후 저장                                                                                                                                                                                                         | 생성 때 후보 저장, 발행 때 실측                                                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 실행 위치      | Vercel의 Node.js 생성 함수에서 기존 헤드리스 Chromium과 교재 번들로 잰다. 함수와 DB 트랜잭션의 한도는 각각 60초다. 채움은 생성 시작 뒤 약 42초까지 시도하고, 시간이 모자라거나 Chromium을 쓸 수 없으면 기본 선택을 저장한다. | 발행의 300초 함수와 조판 걸음을 활용할 수 있다. 실제 QR이 필요하면 예약 전에 후보 결정 걸음을 두거나, 사용분만 예약하도록 발행을 다시 나눠야 한다.      |
| 결정성         | 폭·글꼴·QR 공간을 넣어 고른 문항이 초안에 확정된다. 같은 원고를 읽는 발행은 같은 수록 목록을 사용한다. 처음 생성과 별개의 새 생성에는 은행 승인 상태나 측정 가용성이 영향을 준다.                                            | 후보까지 원고에 고정하면 같은 후보 원고에서 같은 선택을 재현할 수 있다. 발행을 재개할 때 학생용에서 고른 목록·판 ID를 이어 받아야 교사용·별책도 맞는다. |
| 이어 싣기 순서 | 1·2차가 적용된 기본 원고를 먼저 조판한다. 추가 뒤 활동의 마지막 쪽과 기존 합쪽을 확인하고, 실제 번호·색인까지 넣은 원고를 다시 검사한다.                                                                                     | 후보를 발행의 기존 조판 앞에 배치하면 같은 검사가 가능하다. 어느 걸음이 최종 번호·색인·쪽 대응표를 확정하는지 발행 계약으로 정해야 한다.                |
| QR·발행        | 측정 QR은 브라우저 안에서만 쓴다. 수록 문항만 저장되므로 기존 예약에서 실제 QR을 만들고 교사용과 별책은 학생용 배치를 이어 받는다.                                                                                           | 떨어진 후보를 QR·색인·별책·쪽 지도에서 모두 배제하려면 최종 수록 결정과 기존 예약을 맞물리게 바꿔야 한다.                                               |
| 원고 크기      | 확정 문항·자산만 원고에 남는다. 후보는 측정하는 동안만 메모리를 쓴다.                                                                                                                                                        | 후보와 그림까지 동결할수록 생성 원고와 발행 입력이 커진다.                                                                                              |
| 2단계 미리보기 | 미리보기는 기존 목표를 유지한다. 생성 영수증에 목표·기본 확보·채움 확정 수를 남겨 6단계에서 표시할 수 있다.                                                                                                                  | 생성이 끝날 때는 후보까지 알 수 있다. 확정 채움 수는 발행 조판 뒤에 표시할 수 있다.                                                                     |
| 시험           | 동일 은행 표본의 생성 전후와 학생용·교사용·별책 실제 발행을 연결해 시험할 수 있다.                                                                                                                                           | 후보 저장, 발행 선택 결과·재개, 버린 후보의 참조 제거를 걸음 사이에서 함께 시험해야 한다.                                                               |

**생성 때 실측 후 저장**을 택했다. 기존 발행의 QR 예약과 학생용 carry를 그대로 활용하고, 생성 결과가 실제 수록 수를 알 수 있다. 운영에서의 Chromium 콜드 스타트 시간은 로컬과 다를 수 있다. 현재 확인 범위는 실제 발행과 같은 번들·헤드리스 조판기를 사용하는 로컬 발행이다. [생성 함수](../../../../src/app/api/textbook/quick-create/route.ts) · [DB 트랜잭션](../../../../src/lib/textbook/server/sqlAdapter.ts) · [Chromium 기동](../../../../src/lib/export/pdfServer.ts) · [Vercel 함수 실행 시간](https://vercel.com/docs/functions/configuring-functions/duration)

### 넣는 규칙과 보존 범위

- 기존 배정 이후의 대표예제와 확인문제, 유형 연습, 서술형, 누적 복습, 단원 평가, 기본 확인, 생각을 설명하기에 적용한다. 같은 소단원·허용 난도·공용 승인·직접 사용 가능 조건과 강의 전용 제외를 기존 선발과 공유한다. 스냅숏에 실패한 후보는 빠진다. ID·문항군·발문 기준을 각각 대조하고, 대표예제와 확인문제는 같은 검증된 묶음으로만 시험한다. 서술형 전용군과 실제 활용 문항을 먼저 각 활동에 시험한 뒤 남은 공유 후보를 검토한다. [선발과 스냅숏](../../../../src/lib/textbook/server/quickCreate/problemStages.ts) · [후보군 순서와 중복](../../../../src/lib/textbook/server/quickCreate/variety.ts)
- 학생용 실제 너비·글꼴·그림·풀이 칸으로 후보를 재고 A4 조판을 다시 돌린다. 기존 블록의 쪽·머리 형식과 풀이 칸 크기가 유지되고 새 묶음이 원래 마지막 쪽에 모두 들어가야 채택한다. 최종 문항 번호·유형 색인과 QR 자리를 적용한 조판 및 QR 없는 초안도 다시 검사한다. 교재의 2,000문항 한도와 원고·자산·발행 조각의 한도를 지킨다. 검증을 끝낼 수 없거나 최종 원고가 한도를 넘으면 기본 선택을 보존한다. 후보 탐색은 선발 우선순위에 따르며 모든 문항 조합을 탐색하지는 않는다. [실측 및 조판 대조](../../../../src/lib/textbook/server/quickCreate/exerciseFill.ts) · [쪽 보존 판정](../../../../src/lib/textbook/layout/exerciseFill.ts)
- 확정된 문항만 초안 트랜잭션에 넣고 은행의 승인 여부와 스냅숏의 수정 시각을 다시 대조한다. 유형 색인의 새 유형은 실제 문항을 가리킨다. 강의 확인 문항에 붙은 일반 문제는 원래 목표와 추가 수를 별도로 보관한다. 생성 영수증의 선택 필드 `pageFill`에 일반 문항 목표·기본 확보·추가 수·공급 부족 쪽·실측 여부를 남긴다. DB 스키마 변경은 없고 화면 문구는 합의 순서의 6단계로 남긴다. [영수증 계약](../../../../src/contracts/textbookQuickCreate.contract.ts) · [원고 확정](../../../../src/lib/textbook/server/quickCreate.ts)

### 18건 재측정

2차와 같은 합성 승인 은행·구성 18건을 `TEXTBOOK_PAGE_FLOW=on`으로 다시 조판했다. 8건의 유형 연습에 **26문항**을 더 실었다. 물리 쪽 **817쪽**과 붙은 경계 **133개**를 유지했고, 잉크 범위가 본문의 절반 미만인 쪽은 **185 → 183쪽**이었다.

| 표본               | 물리 쪽 전 → 후 | 50% 미만 전 → 후 | 이어 실린 경계 전 → 후 | 채운 문항 | 공급 부족 쪽 |
| ------------------ | --------------: | ---------------: | ---------------------: | --------: | -----------: |
| g1-book            |         32 → 32 |            9 → 9 |                  4 → 4 |         2 |            0 |
| g1-dialogue        |         29 → 29 |          10 → 10 |                  8 → 8 |         0 |            0 |
| g1-lecture         |         71 → 71 |          22 → 22 |                19 → 19 |         0 |            0 |
| g2-book            |         74 → 74 |          19 → 19 |                20 → 20 |         0 |            0 |
| g2-dialogue        |         74 → 74 |          18 → 18 |                20 → 20 |         0 |            0 |
| g2-lecture         |         39 → 39 |            8 → 8 |                  4 → 4 |         2 |            0 |
| g3-book            |         43 → 43 |            4 → 4 |                  6 → 6 |         0 |            0 |
| g3-dialogue        |         48 → 48 |            4 → 4 |                  2 → 2 |         2 |            0 |
| g3-lecture         |       107 → 107 |          16 → 16 |                17 → 17 |         0 |            0 |
| g4-book            |       102 → 102 |          18 → 18 |                  3 → 3 |         6 |            0 |
| g4-dialogue        |         91 → 91 |          20 → 20 |                15 → 15 |         0 |            0 |
| g4-lecture         |         38 → 38 |            7 → 7 |                  6 → 6 |         0 |            0 |
| practice-14        |           4 → 4 |            1 → 0 |                  0 → 0 |         2 |            0 |
| practice-2         |           1 → 1 |            1 → 0 |                  0 → 0 |         4 |            0 |
| practice-scarce    |           1 → 1 |            0 → 0 |                  0 → 0 |         0 |            1 |
| recommended-many   |         34 → 34 |          15 → 15 |                  4 → 4 |         6 |            0 |
| recommended-scarce |         14 → 14 |            6 → 6 |                  3 → 3 |         0 |            0 |
| recommended-short  |         15 → 15 |            7 → 7 |                  2 → 2 |         2 |            0 |
| **합계**           |   **817 → 817** |    **185 → 183** |          **133 → 133** |    **26** |        **1** |

공급 부족은 중복을 빼고 더 시험할 승인 후보가 없으며, 실제로 인쇄된 같은 활동의 끝 문항 또는 완결된 예제·확인 짝 크기로 더 넣을 자리가 있는 쪽이다. 홀수 문항 뒤 같은 행의 빈 칸도 센다. 같은 물리 쪽은 한 번만 센다. `practice-scarce`는 목표 14문항 중 4문항을 확보했고 한 쪽에 추가할 승인 문항이 없었다. `recommended-scarce`는 목표 8문항 중 6문항을 확보했지만 추가 자리로 확인한 쪽은 없었다. `50% 미만`은 2차와 같은 잉크 범위 집계다. [측정 실행](../../../../scripts/qa/textbook-page-fill/run.ts) · [18건의 쪽별 기록](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-exercises)

활동을 하나씩 골라 2문항을 요청한 보조 표본에서도 7종 모두 실제 채움을 확인했다. 대표예제·확인 2문항, 유형 연습 4문항, 서술형 2문항, 누적 복습 4문항, 단원 평가 4문항, 기본 확인 4문항, 생각을 설명하기 2문항이 추가됐다. 대표예제 표본은 원래 한 짝에서 두 짝이 됐다. [활동별 보조 측정](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-exercises/stage-probe.txt)

### A4 발행 표본과 실물 검수

- [학생용 001쪽 · 유형 연습 3~6번 추가](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-exercises/examples/학생용-채운유형연습.png)
- [교사용 001쪽 · 같은 번호와 배치](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-exercises/examples/교사용-채운유형연습.png)
- [정답과 해설 · 추가 문항의 학생용 001쪽 인용](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-exercises/examples/정답과해설-채운문항인용.png)

로컬 PGlite와 실제 발행 조판기로 내보낸 PDF다. 실제 예약·확정 뒤 문항 6개의 QR과 학생용 쪽 대응표 각 6건을 확인했다. PDF를 저장한 뒤 스위치를 끄고도 SHA-256과 manifest를 검증했으며, 별책의 3번 인용이 학생용 001쪽으로 연결됐다. D-07의 종이 지면 꼴은 그대로 사용한다. 개발 화면 «실물 출력 검수 목록»의 기존 ‘교재 소단원 이어 싣기와 양면 인쇄’에 추가 문항 번호·연필 풀이 칸·별책 번호를 넣었다. A4 100% 긴 변 양면 실물 검수는 대기다. [발행 시험과 PNG 재현](../../../../src/__tests__/lib/textbookExerciseFill.integration.test.ts) · [실물 목록](../../../../src/app/dev/print-check/items.ts)

### 시험과 검사

- 쪽 경계 판정 회귀 시험을 먼저 추가해 실패를 확인했다. 구현 후 새 단위·헤드리스 통합 시험 2파일 6건이 통과했다. 마지막 쪽·합쪽·풀이 칸 보호, ID·문항군·발문 중복과 총량, 예제·확인 짝, 공급 부족, 학생용·교사용·별책 실제 발행을 시험했다.
- 함께 돌린 기존 파일은 `textbookQuickCreateVariety`, `textbookPageFlow`, `textbookAutomaticPagination`, `textbookPageReferences`, `textbookQuickCreateIntegration`, `textbookPublish`, `textbookPublishArtifacts`, `textbookPublishReal.integration`, `textbookLecturePublish`, `textbookLecturePdf.integration`, `textbookFrontBackFlow.integration`, `textbookSolutions.integration`이다. 기존 중등 전 구성 발행 대조 한 건을 제외하고 위 14파일 실행의 166건이 통과했다. 이 시험은 40번 호출 뒤에도 `rendering`에서 `ready`로 바뀌지 않았다. 스위치를 끈 현재 코드와 분리한 2차 기준판 `196054d86`에서 같은 실패를 재현했다. [중등 전 구성 발행 시험](../../../../src/__tests__/api/textbookQuickCreateIntegration.test.ts#L463)
- 스위치를 끈 기존 `practice-2` PDF는 Chromium의 생성·수정 시각 필드를 정규화한 뒤 바이트가 같았다. `npm run type-check`, 변경 TypeScript 파일 ESLint(경고 0)·Prettier, `git diff --check`가 통과했다. Vitest는 관련 파일만 `--maxWorkers=2`로 실행했다. [바이트 대조](../../../../scripts/qa/textbook-page-fill/flow-off-proof.ts)

### 변경 파일

- 생성과 선발 `src/lib/textbook/server/quickCreate.ts`, `src/lib/textbook/server/quickCreate/{context,exerciseFill,problemStages,variety}.ts`, `src/lib/textbook/server/lectureComparison.ts`
- 조판과 발행 `src/lib/textbook/layout/exerciseFill.ts`, `src/lib/textbook/render/{server,versions}.ts`, `src/lib/textbook/publish/{codexRenderer,reserve}.ts`
- 계약 `src/contracts/{textbookLectureCheck,textbookQuickCreate}.contract.ts`
- 실물 검수 `src/app/dev/print-check/items.ts`
- 시험과 측정 `src/__tests__/unit/textbookExerciseFill.test.ts`, `src/__tests__/lib/textbookExerciseFill.integration.test.ts`, `scripts/qa/textbook-page-fill/{fixtures,run}.ts`, 이 보고서

## 4차 · 독립 검수와 채움 저장 경합

새 발행의 쪽 흐름을 `.page-flow.v4`로 고정했다. 스위치를 끄면 기존 조판을 사용한다. 발행된 v1~v3는 각 판의 규칙을 읽고, 기존 PDF·쪽 대응표·manifest는 보관된 값을 읽는다. 새 규칙으로 열린 발행은 같은 판에서 이어 간다. [템플릿 구분](../../../../src/lib/textbook/render/versions.ts) · [발행 예약](../../../../src/lib/textbook/publish/reserve.ts)

| 지적                       | 반영                                                                                                                                                                                                                                                                                                                               | 시험·남은 확인                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5 · DB 트랜잭션 안의 채움  | 기본 원고와 복구 가능한 영수증을 첫 트랜잭션에서 커밋한다. 후보 그림 읽기와 Chromium 실측은 트랜잭션 밖에서 돈다. 후보가 들어갈 때만 새 트랜잭션에서 초안 상태·판본 리비전·승인과 스냅숏을 다시 검사한다. 영수증도 추가 문항과 같은 트랜잭션에서 확정하고, 수정한 구획·기존 문항의 편집 리비전을 올린다.                           | 헤드리스 기동 때 열린 트랜잭션 0개, 측정 중 판본 변경, 승인 철회, 두 번째 저장 실패, 영수증 재조회, 스위치 끔과 시간 소진을 시험했다. 생성의 60초 한도에서 저장·응답을 위해 10초를 남기고 실측을 중단한다. 운영 풀러의 동시 요청 시간과 Chromium 콜드 스타트는 배포 전 확인 대상이다. [생성·영수증](../../../../src/lib/textbook/server/quickCreate.ts) · [시험](../../../../src/__tests__/lib/textbookExerciseFill.integration.test.ts) |
| 1 · 답 노출                | 아래 조합은 순서와 관계없이 나눈다. 이어 실을 쪽에 이미 놓인 모든 활동을 확인한다.                                                                                                                                                                                                                                                 | 양방향과 같은 쪽의 선행 활동까지 확인하는 단위 시험. [허용 판단](../../../../src/lib/textbook/layout/pageFlow.ts) · [쪽 전체 대조](../../../../src/lib/textbook/layout/paginate.ts)                                                                                                                                                                                                                                                      |
| 2 · 과대 조판 묶음         | 선택적으로 붙이는 경계에서 8구획·원고 300블록·투영 600블록·예상 32쪽 예산을 검사한다. 쪽은 투영 블록에 각각 한 면을 잡고 표지·단원 펼침 여유를 더해 보수적으로 센다. 분리된 묶음은 새 물리 쪽에서 시작한다. 반드시 함께 조판하는 수동 계속 구획과 단일 과대 원고에는 기존 한도가 적용된다. 실제 조판의 32쪽·180초 한도도 적용된다. | 문제 7종의 큰 합성 소단원에 실제로 채운 유형 연습 구획을 넣고 운영 묶음 계획과 헤드리스 발행 조판을 시험했다. 18건도 같은 묶음 계획과 32쪽 한도로 잰다. [묶음 계획](../../../../src/lib/textbook/render/server.ts) · [측정 도구](../../../../scripts/qa/textbook-page-fill/run.ts)                                                                                                                                                       |
| 3 · 큰 회상 머리 높이      | v4는 같은 단원의 개념 학습·빈칸·통문장 큰 머리를 한도 안에서 나눠 실측하고, 최대 높이를 각 묶음에 적용한다. 작은 중간 머리는 자체 높이를 쓴다.                                                                                                                                                                                     | 25mm·42mm를 떨어진 묶음에서 재는 판정 시험과 실제 헤드리스 표본으로 대조했다. [머리 실측](../../../../src/lib/textbook/render/recoveryMeasurement.ts)                                                                                                                                                                                                                                                                                    |
| 4 · 편집 미리보기          | ‘책 전체 보기’ 편집 띠는 구획을 하나씩 가져오고 바뀐 구획만 다시 잰다. 아직 읽지 않은 분할 구획과 운영 묶음 경계, 학생용 최종 쪽 대응표가 없어 현재 방식으로 PDF와 같은 이어 싣기를 재현할 수 없다.                                                                                                                                | 기존 화면을 유지했다. 화면 안내를 검토할 때는 «편집 중 쪽 수입니다. 이어 실린 활동과 실제 쪽 번호는 발행 PDF에서 확인하세요»라고 안내할 수 있다. 실제 배치를 맞추려면 관련 구획과 발행 묶음 계획을 함께 받아야 한다. [편집 띠](../../../../src/components/textbook/bookPreview.tsx) · [미리보기 조판](../../../../src/lib/textbook/render/browser.ts)                                                                                    |
| 6 · 중등 전 구성 발행 시험 | 리드가 main `84781c5b8`에서도 40회 뒤 `rendering`을 재현했다. 로컬 중등 표본의 예약은 68걸음이었다. 시험은 예약 걸음 수까지 돌고, 호출마다 완료 수가 1씩 늘어나는지 확인한다.                                                                                                                                                      | 68걸음 모두 진행해 발행까지 완료했다. 발행 뒤 개념 QR은 실제 구획에 연결된 개념의 집합과 대조한다. 여러 구획이 공유하는 단원 범위 개념은 별도 예약 QR을 만들지 않는 기존 규칙을 시험에 반영했다. [회귀 시험](../../../../src/__tests__/api/textbookQuickCreateIntegration.test.ts#L453)                                                                                                                                                  |

### 같은 면에서 분리한 답 노출 조합

| 이미 보이는 것                                                | 같은 면에서 피하는 활동                                                                                                            | 근거                                                                                                              |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 개념 정리·개념 학습·개념 대화(강의·개념서 포함)의 정의와 풀이 | 개념 질문·용어 백지, 빈칸, 통문장·책 없이 답 쓰기, 준비 학습, 오류 점검, 대화 읽기 확인, 설명 활동, 단원 개념 확인 모음, 기본 확인 | 어휘·정의·조건·이유를 같은 면에서 옮겨 쓸 수 있다. 대화 읽기 확인 지시는 수업을 떠올려 답하고 이유를 쓰도록 한다. |
| 용어 백지와 빈칸 문항의 남은 문장·핵심어                      | 용어 백지와 빈칸 사이, 통문장·책 없이 답 쓰기, 준비 학습, 오류 점검, 대화 읽기 확인, 설명 활동, 단원 개념 확인 모음, 기본 확인     | 같은 개념 원고를 다른 범위로 가린다. 남겨 놓은 단어·문장이 상대 활동의 답을 준다.                                 |
| 오류 점검의 참인 진술                                         | 개념 대화·개념 정리·개념 학습, 회상 세 종류, 준비 학습, 대화 읽기 확인, 설명 활동, 단원 개념 확인 모음, 기본 확인                  | 정리 지면으로 ○×를 판별하거나, 반대 방향에서 참인 문장으로 회상 답을 작성할 수 있다.                              |
| 준비 학습·설명 활동·개념 지도에 드러나는 용어와 단서          | 개념 질문·용어 백지, 빈칸, 통문장·책 없이 답 쓰기                                                                                  | 용어와 질문 단서가 다른 활동에서 회상할 단어·관계를 알려 준다.                                                    |
| 대표예제의 공개 풀이와 개념 설명                              | 단원 평가                                                                                                                          | 1차의 양방향 보호를 유지한다. 예제와 한 묶음인 확인문제는 짝으로 수록한다.                                        |

자유 개념 백지와 표지·목차·도입·쉬어가기·질문 기록 같은 역할 지면은 기존 독립 경계를 적용한다. 유형·서술·복습·추론은 학생용 해설을 숨기고 서로 다른 승인 문항을 선발한다. 학습 안내와 계획, 개념과 유형 색인은 절차·찾기 정보다. 이 판정은 자동 원고의 활동을 기준으로 한다. 임의 편집 문장이나 수학적으로 동치인 서로 다른 문항까지 분석하지는 않는다. [승인 문항 선발](../../../../src/lib/textbook/server/quickCreate/variety.ts) · [회상·설명 원고](../../../../src/lib/textbook/server/quickCreateRecovery.ts) · [오류 점검 원고](../../../../src/lib/textbook/server/quickCreate/errorCheck.ts)

### 18건 재측정

3차와 같은 합성 은행으로 18건을 다시 조판했다. 물리 쪽은 **817 → 836쪽**, 이어 실린 경계는 **133 → 114개**였다. 답 노출 경계와 묶음 상한에 걸리는 합쪽을 나누면서 절반 미만 지면은 **183 → 219쪽**, 추가 문항은 **26 → 18개**가 됐다. 공급 부족 쪽은 1쪽이다. 바뀐 표본만 적었다.

| 표본          |       물리 쪽 |      50% 미만 | 이어 실린 경계 |   채운 문항 | 공급 부족 쪽 |
| ------------- | ------------: | ------------: | -------------: | ----------: | -----------: |
| g1-book       |       32 → 33 |        9 → 11 |          4 → 3 |       2 → 2 |        0 → 0 |
| g1-dialogue   |       29 → 30 |       10 → 12 |          8 → 7 |       0 → 0 |        0 → 0 |
| g1-lecture    |       71 → 74 |       22 → 28 |        19 → 16 |       0 → 0 |        0 → 0 |
| g2-book       |       74 → 78 |       19 → 26 |        20 → 16 |       0 → 0 |        0 → 0 |
| g2-dialogue   |       74 → 78 |       18 → 25 |        20 → 16 |       0 → 0 |        0 → 0 |
| g2-lecture    |       39 → 40 |        8 → 10 |          4 → 3 |       2 → 0 |        0 → 0 |
| g3-lecture    |     107 → 109 |       16 → 20 |        17 → 15 |       0 → 0 |        0 → 0 |
| g4-book       |     102 → 103 |       18 → 20 |          3 → 2 |       6 → 0 |        0 → 0 |
| g4-dialogue   |       91 → 92 |       20 → 22 |        15 → 14 |       0 → 0 |        0 → 0 |
| g4-lecture    |       38 → 39 |         7 → 9 |          6 → 5 |       0 → 0 |        0 → 0 |
| **전체 18건** | **817 → 836** | **183 → 219** |  **133 → 114** | **26 → 18** |    **1 → 1** |

50%는 3차와 같은 잉크 범위 기준이다. 18건 모두 실측을 끝냈다. 로컬에서 공유 Chromium 프레임 연결이 끊긴 표본은 표본별 헤드리스 브라우저로 분리해 재실행했다. 표는 성공한 결과만 사용했다. [측정 도구](../../../../scripts/qa/textbook-page-fill/run.ts) · [18건 쪽별 기록](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-review)

### 시험과 검사

- DB 트랜잭션, 답 노출, 묶음 크기, 큰 머리 실측, 채운 구획의 편집 리비전을 각각 실패하는 시험에서 시작했다. 쪽 흐름 회귀 시험 9파일 116건을 통과했다. 대상은 `textbookExerciseFill.integration`, `textbookExerciseFill`, `textbookPageFlow`, `textbookDialogueUnitCeiling`, `textbookAutomaticPagination`, `textbookFrontBackFlow.integration`, `textbookPublish`, `textbookPublishArtifacts`, `TextbookPreviewNavigation`이다. 편집 띠는 기존 탐색 시험 범위다.
- 중등 대조를 포함한 `textbookQuickCreateIntegration` 6건이 스위치 끔에서 모두 통과했다. 앞의 API 호출은 테스트 프로세스 안의 로컬 PGlite를 사용했다. 헤드리스 PDF 시험에 `TEXTBOOK_PDF_TEST=1`을 쓰고, Vitest는 관련 파일만 `--maxWorkers=2`로 돌렸다.
- 스위치 끔에서 기존 `practice-2` PDF는 Chromium 생성·수정 시각을 정규화하고 바이트가 일치했다. `npm run type-check`, 변경 TypeScript ESLint(경고 0)·Prettier, 보고서의 4차 절 Prettier, `git diff --check`를 통과했다. 운영 풀러와 실제 인쇄는 로컬 검증 범위에 포함되지 않았다. [끄기 대조](../../../../scripts/qa/textbook-page-fill/flow-off-proof.ts)

### 변경 파일

- 생성·트랜잭션 `src/app/api/textbook/quick-create/route.ts`, `src/lib/textbook/server/{quickCreate,requests,sql,sqlAdapter}.ts`, `src/lib/textbook/server/quickCreate/{context,exerciseFill,problemStages}.ts`
- 조판·발행 `src/lib/textbook/layout/{pageFlow,paginate}.ts`, `src/lib/textbook/render/{server,recoveryMeasurement,versions}.ts`, `src/lib/textbook/publish/{codexRenderer,reserve}.ts`
- 회귀 시험 `src/__tests__/api/textbookQuickCreateIntegration.test.ts`, `src/__tests__/lib/textbookExerciseFill.integration.test.ts`, `src/__tests__/unit/{textbookPageFlow,textbookDialogueUnitCeiling}.test.ts`
- 재측정 `scripts/qa/textbook-page-fill/{fixtures,run}.ts` 및 이 보고서

## 5차 · 실측한 묶음과 개념 뒤 기본 확인

### 3차에서 4차로 바뀐 경계

두 커밋을 각각 분리해 같은 18건의 원고를 다시 조판했다. 활동 제목을 사례·소단원·활동·출현 순서로 대응시키고, 3차에서 중간 머리였던 자리가 4차에서 어디로 갔는지 확인했다. 3차 **817쪽·133개**, 4차 **836쪽·114개**를 재현했다. 새로 이어 실린 경계는 없었다. [경계 대조 도구](../../../../scripts/qa/textbook-page-fill/boundary-audit.ts) · [경계별 실측 기록](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/phase5-boundaries)

| 까닭                                              | 사라진 경계 |
| ------------------------------------------------- | ----------: |
| 답 노출 · 준비 학습 → 오류 점검                   |          16 |
| 답 노출 · 오류 점검 → 개념 정리                   |           2 |
| 묶음 예산 · 8구획                                 |           1 |
| 묶음 예산 · 원고 300블록, 투영 600블록, 예상 32쪽 |      각각 0 |
| 그 밖                                             |           0 |
| **합계**                                          |      **19** |

| 사례        | 소단원 순번 | 3차 쪽 | 사라진 이음           | 4차에서 나눈 까닭                                              |
| ----------- | ----------: | -----: | --------------------- | -------------------------------------------------------------- |
| g1-book     |           1 |     11 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g1-dialogue |           1 |     12 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g1-lecture  |           1 |     14 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g1-lecture  |           2 |     34 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g1-lecture  |           3 |     54 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g2-book     |           1 |     15 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g2-book     |           2 |     39 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g2-book     |           3 |     58 | 오류 점검 → 개념 정리 | 답 노출                                                        |
| g2-book     |           3 |     58 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g2-dialogue |           1 |     15 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g2-dialogue |           2 |     39 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g2-dialogue |           3 |     58 | 오류 점검 → 개념 정리 | 답 노출                                                        |
| g2-dialogue |           3 |     58 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g2-lecture  |           1 |     13 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g3-lecture  |           2 |     52 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g3-lecture  |           3 |     84 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g4-book     |           2 |     48 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g4-dialogue |           2 |     45 | 준비 학습 → 오류 점검 | 답 노출                                                        |
| g4-lecture  |           1 |     36 | 단원 평가 → 서술형    | 8구획 상한 · 후보는 9구획, 원고 28블록, 투영 30블록, 예상 31쪽 |

### 실측 계획을 선택한 이유

| 접근                                   | 발행·재개에 미치는 영향                                                                                                                                                                                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ① 높이 실측 뒤 묶음 확정               | 원고 300블록·투영 600블록·8구획은 먼저 검사한다. 투영 블록 수만으로 32쪽 이내를 보장할 수 없는 후보만 실제 글꼴·너비·QR 자리로 조판해 쪽을 센다. 예약 잠금 밖에서 실측한 뒤 같은 판본임을 확인하고 학생용과 교사용 또는 기존 답지에 같은 구획 경계를 저장할 수 있다. 별책은 그 학생용 쪽을 이어 받는다. |
| ② 발행 걸음 안에서 조판 실패 뒤 나누기 | 초기 예약은 가볍다. 학생용을 나눌 때 그 걸음의 구획 목록과 뒤 걸음의 쪽 참조도 달라진다. 중단·재개 뒤 같은 결과를 보장하려면 예약된 걸음의 불변 구획과 양쪽 조판·별책 carry를 맞추는 새 저장 절차가 필요하다. 180초에 걸린 걸음은 같은 실행에서 안전하게 재시도할 시간도 부족하다.                      |

**①을 적용했다.** 후보의 시작 면이 고정되지 않으면 앞·뒷면으로 각각 재고, 학생용과 해당 교사용 또는 기존 답지를 확인한다. 실제 쪽 상한을 넘으면 이어서 시작하는 필수 경계를 피해 구획을 나눠 다시 잰다. 재시도 뒤에도 한 구획이나 필수 연결이 상한을 넘으면 그 계획은 예약하지 않는다. 절단 결과는 발행 걸음에 기록하고 발행된 v5의 별책 미리보기에서도 그 경계를 읽는다. 실측과 개념 검증은 DB 잠금 밖에서 시작하며, 예약에서 판본 리비전과 원고 해시를 다시 맞춘다. 실제 PDF 조판의 32쪽·180초 한도와 기존 자원 상한은 그대로 적용한다. [실측 계획](../../../../src/lib/textbook/render/chunkPlan.server.ts) · [예약과 재대조](../../../../src/lib/textbook/publish/reserve.ts) · [별책 미리보기](../../../../src/lib/textbook/server/solutionsPreview.ts)

v5에서는 개념 정리·개념 학습·개념 대화가 위에 있고 기본 확인이 아래일 때 이어 싣기를 허용한다. 같은 면의 앞쪽에 오류 점검 등 다른 금지 활동이 있으면 여전히 나눈다. 기본 확인이 먼저인 차례도 나눈다. 후보 경계와 실제 쪽의 모든 선행 활동에 같은 판단을 적용한다. v1~v4 발행본은 저장된 템플릿으로 읽는다. [답 노출 판단](../../../../src/lib/textbook/layout/pageFlow.ts) · [템플릿 구분](../../../../src/lib/textbook/render/versions.ts)

**검토 후보** · 준비 학습 → 오류 점검은 준비 학습이 정답 없는 질문이나 목표만 보여 주는 경우 앞 지면에서 바로 ○×를 읽어낼 수 없다. 다만 오류 점검의 참인 진술이 앞 질문의 답을 알려 줄 수 있으므로, 풀려면 준비 학습이 독립 진단인지와 실제 원고의 겹침을 함께 판정해야 한다. 대화 → 대화 읽기 확인은 읽기 자료를 펼친 채 답하는 수업으로 명시할 때만 다르게 볼 수 있다. 지금 지시는 수업을 떠올려 답하게 한다. 이번에는 두 후보 모두 기존 규칙을 적용했다.

### 18건 재측정

각 칸은 물리 쪽 / 50% 미만 / 이어 실린 경계 / 추가 문항 / 공급 부족 쪽 순이다. 50% 미만은 기존 잉크 범위 기준이다.

| 사례               |                          3차 |                          4차 |                          5차 |
| ------------------ | ---------------------------: | ---------------------------: | ---------------------------: |
| g1-book            |           32 / 9 / 4 / 2 / 0 |          33 / 11 / 3 / 2 / 0 |          33 / 11 / 3 / 2 / 0 |
| g1-dialogue        |          29 / 10 / 8 / 0 / 0 |          30 / 12 / 7 / 0 / 0 |          30 / 12 / 7 / 0 / 0 |
| g1-lecture         |         71 / 22 / 19 / 0 / 0 |         74 / 28 / 16 / 0 / 0 |         74 / 28 / 16 / 0 / 0 |
| g2-book            |         74 / 19 / 20 / 0 / 0 |         78 / 26 / 16 / 0 / 0 |         78 / 26 / 16 / 0 / 0 |
| g2-dialogue        |         74 / 18 / 20 / 0 / 0 |         78 / 25 / 16 / 0 / 0 |         78 / 25 / 16 / 0 / 0 |
| g2-lecture         |           39 / 8 / 4 / 2 / 0 |          40 / 10 / 3 / 0 / 0 |          40 / 10 / 3 / 2 / 0 |
| g3-book            |           43 / 4 / 6 / 0 / 0 |           43 / 4 / 6 / 0 / 0 |           43 / 4 / 6 / 0 / 0 |
| g3-dialogue        |           48 / 4 / 2 / 2 / 0 |           48 / 4 / 2 / 2 / 0 |           48 / 4 / 2 / 2 / 0 |
| g3-lecture         |        107 / 16 / 17 / 0 / 0 |        109 / 20 / 15 / 0 / 0 |        109 / 20 / 15 / 0 / 0 |
| g4-book            |         102 / 18 / 3 / 6 / 0 |         103 / 20 / 2 / 0 / 0 |         103 / 20 / 2 / 6 / 0 |
| g4-dialogue        |         91 / 20 / 15 / 0 / 0 |         92 / 22 / 14 / 0 / 0 |         92 / 22 / 14 / 0 / 0 |
| g4-lecture         |           38 / 7 / 6 / 0 / 0 |           39 / 9 / 5 / 0 / 0 |           39 / 9 / 5 / 0 / 0 |
| practice-14        |            4 / 0 / 0 / 2 / 0 |            4 / 0 / 0 / 2 / 0 |            4 / 0 / 0 / 2 / 0 |
| practice-2         |            1 / 0 / 0 / 4 / 0 |            1 / 0 / 0 / 4 / 0 |            1 / 0 / 0 / 4 / 0 |
| practice-scarce    |            1 / 0 / 0 / 0 / 1 |            1 / 0 / 0 / 0 / 1 |            1 / 0 / 0 / 0 / 1 |
| recommended-many   |          34 / 15 / 4 / 6 / 0 |          34 / 15 / 4 / 6 / 0 |          34 / 15 / 4 / 6 / 0 |
| recommended-scarce |           14 / 6 / 3 / 0 / 0 |           14 / 6 / 3 / 0 / 0 |           14 / 6 / 3 / 0 / 0 |
| recommended-short  |           15 / 7 / 2 / 2 / 0 |           15 / 7 / 2 / 2 / 0 |           15 / 7 / 2 / 2 / 0 |
| **합계**           | **817 / 183 / 133 / 26 / 1** | **836 / 219 / 114 / 18 / 1** | **836 / 219 / 114 / 26 / 1** |

5차 18건이 모두 완료됐다. 4차에서 사라진 19개는 답 노출과 8구획 상한을 지켜 그대로 나뉘었다. 이 18건에는 새로 허용한 개념 → 기본 확인이 서로 바로 이어져 한 쪽에 배치된 사례가 없었다. 그 방향의 효과는 아래 같은 원고 대조에서 확인했다. 5차에서 추가 문항은 g2-lecture의 2개와 g4-book의 6개가 늘었다. 5차는 학생용·교사용·별책 발행 계약으로 실행했으므로 그 8개 차이에는 발행 계약의 영향도 포함될 수 있다. [18건의 5차 쪽별 기록](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-measured)

### 예시와 검증

- [v5 학생용 · 개념 정리 아래 기본 확인](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-measured/examples/학생용-개념-기본확인-같은쪽.png)
- [v5 교사용 · 같은 쪽 배치](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-measured/examples/교사용-개념-기본확인-같은쪽.png)
- [v4 비교 · 다음 쪽의 기본 확인](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-measured/examples/v4-기본확인-별도쪽.png)

초3 표본에서 같은 원고가 v4의 2쪽에서 v5의 1쪽으로 바뀌었다. 학생용·교사용 배치가 같았다. 같은 구성의 로컬 발행에서도 학생용·교사용이 각각 1쪽, 정답과 해설이 3쪽이었다. [예시 재현](../../../../scripts/qa/textbook-page-fill/measured-flow-evidence.ts)

관련 Vitest는 두 묶음 총 **8파일 108건**이 통과했다. `textbookPageFlow`, `textbookExerciseFill.integration`, `textbookPublish`, `textbookPublishArtifacts`, `textbookFrontBackFlow.integration`, `textbookPublishReal.integration`, `textbookPageReferences`, `textbookAutomaticPagination`을 `--maxWorkers=2`로 돌렸다. 기존 큰 7활동 표본은 실제 32쪽을 넘는 묶음에서 분리되고, 같은 일곱 구획을 짧은 문항으로 재면 보수 계획의 여러 묶음이 실측 계획에서 하나가 됐다. 실측 중 판본을 고치면 발행 요청과 QR 예약이 생기지 않는 것도 시험했다.

`npm run type-check`, 변경 TypeScript의 ESLint(경고 0)·Prettier, 보고서 추가 절의 Prettier, `git diff --check`가 통과했다. 스위치를 끈 `practice-2` PDF는 Chromium 시각 필드를 정규화한 뒤 기존과 바이트가 일치했다. [바이트 비교](../../../../scripts/qa/textbook-page-fill/flow-off-proof.ts)

기존 답지 발행 계약의 합성 중2 개념서 `g4-book`에는 KaTeX 구분자 오류가 있었다. v4 규칙으로 고정해 기존 답지를 조판해도 같은 오류가 났다. 18건은 학생용·교사용·별책 발행 계약으로 통일해 측정했다. 운영 환경과 실물 인쇄 검증은 남아 있다. [기존 답지 오류 재현](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/phase5-boundaries/v4-legacy-answers.log)

### 변경 파일

- 조판·판형 `src/lib/textbook/layout/{pageFlow,paginate}.ts`, `src/lib/textbook/render/{server,versions,chunkPlan.server,measurementQrs.server}.ts`
- 발행·별책·채움 `src/app/api/textbook/editions/[editionId]/publish/reserve/route.ts`, `src/lib/textbook/publish/{codexRenderer,preflight,rendererAdapter,reserve}.ts`, `src/lib/textbook/server/{solutionsPreview,quickCreate}.ts`, `src/lib/textbook/server/quickCreate/exerciseFill.ts`
- 회귀 시험 `src/__tests__/unit/textbookPageFlow.test.ts`, `src/__tests__/lib/textbookExerciseFill.integration.test.ts`
- 재측정 `scripts/qa/textbook-page-fill/{boundary-audit,measured-flow-evidence,run}.ts` 및 이 보고서

## 6차 · 준비 학습 뒤 오류 점검과 단일 판

준비 학습이 위에 있고 오류 점검이 바로 아래일 때 같은 소단원 안에서 이어 싣는다. 준비 학습은 «아직 모르겠어요»를 허용하며 오류 점검의 학생용 문장에는 참·거짓이 표시되지 않는다. 준비 학습의 마지막 면에 오류 점검 전체가 들어갈 자리가 있어야 한다. 같은 면의 다른 활동에서 답이 보이면 그 면을 그대로 나눈다. 오류 점검 → 준비 학습, 오류 점검 ↔ 개념 정리·개념 학습·개념 대화, 대화 → 대화 읽기 확인은 이전과 같이 나눈다. [순서와 답 노출 검사](../../../../src/lib/textbook/layout/pageFlow.ts) · [면 안의 앞 활동 검사](../../../../src/lib/textbook/layout/paginate.ts)

리드의 운영 조회에서 저장된 템플릿은 기존 `injaewon.textbook.template.v1` 3권, `injaewon.textbook.a4.v15.editorial.v2` 2권이었다. 쪽 채움으로 발행되거나 예약된 운영 판본은 0권이었다. 새 기능은 `TEXTBOOK_PAGE_FLOW=on`에서 하나의 `injaewon.textbook.a4.v15.editorial.v2.page-flow.v1`로 식별한다. 소단원과 앞뒤 두 쌍의 이어 싣기, 문항 채움, 답 노출 검사, 실측 묶음, 큰 머리말 높이를 그 판에 함께 묶었다. 스위치가 꺼진 새 조판은 기존 판을 선택한다. 이미 발행한 판은 저장된 파일과 판을 사용하고, 열린 예약의 조판판이 실행기와 다르면 조판을 시작하기 전에 중단한다. [판 선택](../../../../src/lib/textbook/render/versions.ts) · [예약](../../../../src/lib/textbook/publish/reserve.ts) · [발행 걸음](../../../../src/lib/textbook/publish/step.ts)

### 18건 재측정

5차와 같은 학생용·교사용·별책 발행 계약으로 18건을 모두 측정했다. 각 칸은 물리 쪽 / 50% 미만 / 이어 실린 경계 / 추가 문항 / 공급 부족 쪽 순이다. 50% 미만은 같은 잉크 범위 기준이다.

| 사례               |                          3차 |                          5차 |                          6차 |
| ------------------ | ---------------------------: | ---------------------------: | ---------------------------: |
| g1-book            |           32 / 9 / 4 / 2 / 0 |          33 / 11 / 3 / 2 / 0 |           32 / 9 / 4 / 2 / 0 |
| g1-dialogue        |          29 / 10 / 8 / 0 / 0 |          30 / 12 / 7 / 0 / 0 |          29 / 10 / 8 / 0 / 0 |
| g1-lecture         |         71 / 22 / 19 / 0 / 0 |         74 / 28 / 16 / 0 / 0 |         71 / 22 / 19 / 0 / 0 |
| g2-book            |         74 / 19 / 20 / 0 / 0 |         78 / 26 / 16 / 0 / 0 |         75 / 20 / 19 / 0 / 0 |
| g2-dialogue        |         74 / 18 / 20 / 0 / 0 |         78 / 25 / 16 / 0 / 0 |         75 / 19 / 19 / 0 / 0 |
| g2-lecture         |           39 / 8 / 4 / 2 / 0 |          40 / 10 / 3 / 2 / 0 |           39 / 8 / 4 / 2 / 0 |
| g3-book            |           43 / 4 / 6 / 0 / 0 |           43 / 4 / 6 / 0 / 0 |           43 / 4 / 6 / 0 / 0 |
| g3-dialogue        |           48 / 4 / 2 / 2 / 0 |           48 / 4 / 2 / 2 / 0 |           48 / 4 / 2 / 2 / 0 |
| g3-lecture         |        107 / 16 / 17 / 0 / 0 |        109 / 20 / 15 / 0 / 0 |        107 / 16 / 17 / 0 / 0 |
| g4-book            |         102 / 18 / 3 / 6 / 0 |         103 / 20 / 2 / 6 / 0 |         102 / 18 / 3 / 6 / 0 |
| g4-dialogue        |         91 / 20 / 15 / 0 / 0 |         92 / 22 / 14 / 0 / 0 |         91 / 20 / 15 / 0 / 0 |
| g4-lecture         |           38 / 7 / 6 / 0 / 0 |           39 / 9 / 5 / 0 / 0 |           39 / 9 / 5 / 0 / 0 |
| practice-14        |            4 / 0 / 0 / 2 / 0 |            4 / 0 / 0 / 2 / 0 |            4 / 0 / 0 / 2 / 0 |
| practice-2         |            1 / 0 / 0 / 4 / 0 |            1 / 0 / 0 / 4 / 0 |            1 / 0 / 0 / 4 / 0 |
| practice-scarce    |            1 / 0 / 0 / 0 / 1 |            1 / 0 / 0 / 0 / 1 |            1 / 0 / 0 / 0 / 1 |
| recommended-many   |          34 / 15 / 4 / 6 / 0 |          34 / 15 / 4 / 6 / 0 |          34 / 15 / 4 / 6 / 0 |
| recommended-scarce |           14 / 6 / 3 / 0 / 0 |           14 / 6 / 3 / 0 / 0 |           14 / 6 / 3 / 0 / 0 |
| recommended-short  |           15 / 7 / 2 / 2 / 0 |           15 / 7 / 2 / 2 / 0 |           15 / 7 / 2 / 2 / 0 |
| **합계**           | **817 / 183 / 133 / 26 / 1** | **836 / 219 / 114 / 26 / 1** | **820 / 187 / 130 / 26 / 1** |

5차에서 사라졌던 준비 학습 → 오류 점검 16개를 9개 표본에서 모두 되찾았다. 물리 쪽은 836쪽에서 820쪽으로, 50% 미만은 219쪽에서 187쪽으로 줄었다. 추가한 문항 26개와 공급 부족 1쪽은 같았다. 3차와 비교해 남은 세 경계는 오류 점검 → 개념 정리 두 개와 8구획 상한 한 개다. [6차 쪽별 실측 기록](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-final)

### 예시와 회귀 시험

초3 전 구성 대화형 표본(`g1-dialogue`)의 12쪽에서 준비 학습의 계속 지면 아래에 오류 점검이 이어졌다. 학생용 ○·×는 둘 다 표시되지 않았으며 교사용은 같은 자리에 해설을 표시했다. 학생용과 교사용의 조판 좌표는 시험 도구에서 일치했다.

- [학생용 12쪽 · 준비 학습과 오류 점검](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-final/examples/학생용-준비학습-오류점검-같은쪽.png)
- [교사용 12쪽 · 같은 배치와 해설](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-final/examples/교사용-준비학습-오류점검-같은쪽.png)

준비 학습 → 오류 점검이 붙고 `.page-flow.v1`이 선택되는지 보는 두 시험은 5차 코드에서 각각 실패했다. 아래 시험과 측정으로 기존 조판과 발행 경로도 확인했다.

| 지켜야 할 동작                      | 시험·증거                                                                                                                                                                                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 스위치 끔의 PDF 바이트              | `flow-off-proof.ts`의 `practice-2` 실제 PDF SHA-256 비교. Chromium의 생성·수정 시각 필드만 정규화한 뒤 기존 바이트와 일치했다. `32c71c914d32e12c19b32ec07a170c7014dbece769cb4a8b735b5ea4bcdeed62`                                                         |
| 열린 예약의 판 불일치와 발행본 보존 | `textbookPublish`에서 다른 판의 실행기는 조판을 호출하지 않는다. `textbookPublishArtifacts`에서 저장된 PDF 바이트·쪽 대응표·manifest·렌더러·템플릿이 동일하다.                                                                                            |
| 생성과 예약의 트랜잭션 밖 실측      | `textbookExerciseFill.integration`에서 기본 초안 커밋 후 문항을 재고, 동시에 초안이 바뀌면 채움을 버린다. 발행 묶음은 거래 잠금 밖에서 재고, 재는 중 리비전이 바뀌면 예약과 QR이 생기지 않는다.                                                           |
| 묶음 한도와 큰 머리                 | `textbookPageFlow` 및 `textbookExerciseFill.integration`에서 문제 활동 7개가 32쪽을 넘으면 묶음을 나누고, 문항이 짧으면 한 묶음으로 둔다. 기존 8구획·원고 300블록·투영 600블록·180초 상한을 유지했다. 더 긴 큰 머리가 다른 묶음에 있어도 높이가 일치한다. |
| 답 노출과 두 쌍의 이어 싣기         | `textbookPageFlow`에서 준비 학습 → 오류 점검과 개념 → 기본 확인은 한 방향만 허용한다. 한 면에 다른 활동의 답이 보이면 차단한다. `textbookFrontBackFlow.integration`에서 앞뒤 지정 쌍을 확인한다.                                                          |
| 중등 전 구성 발행                   | `textbookQuickCreateIntegration`은 스위치를 끈 중등 전 구성이 정확히 68걸음을 예약하는지, 매 걸음 완료 수가 1씩 늘어 발행되는지 확인한다.                                                                                                                 |

관련 Vitest 9파일 113건을 `--maxWorkers=2`로 통과했다. 위 표의 시험 외에 `textbookPublishReal.integration`, `textbookPageReferences`, `textbookAutomaticPagination`도 돌렸다. PDF 시험은 헤드리스 Chromium과 로컬 PGlite에서 실행했다. 중등 표본은 파일 안의 앞선 범위 시험과 같은 문항 은행을 쓰던 상태에서 84걸음이 잡혔다. 중등 발행 표본의 은행을 분리하고 두 스위치를 명시적으로 꺼, 68걸음 전체와 최종 발행을 고정했다.

`npm run type-check`, 변경 TypeScript의 ESLint(경고 0)·Prettier, 보고서 6차 절의 Prettier, `git diff --check`가 통과했다. 운영 환경과 실물 인쇄는 로컬 검증 범위 밖이다.

### 변경 파일과 줄 수

제품 코드 10파일에서 44줄을 더하고 159줄을 덜어 **115줄 순감**했다. 시험과 증거 도구까지 포함한 TypeScript 14파일은 169줄 추가, 334줄 삭제로 **165줄 순감**했다. 이 보고서 추가분은 줄 수에서 뺐다.

- 조판과 판형 `src/lib/textbook/layout/{pageFlow,paginate}.ts`, `src/lib/textbook/render/{chunkPlan.server,html,server,versions}.ts`
- 발행과 생성 `src/lib/textbook/publish/{codexRenderer,reserve}.ts`, `src/lib/textbook/server/{quickCreate,solutionsPreview}.ts`
- 시험 `src/__tests__/api/textbookQuickCreateIntegration.test.ts`, `src/__tests__/lib/textbookExerciseFill.integration.test.ts`, `src/__tests__/unit/textbookPageFlow.test.ts`
- PNG 재현 `scripts/qa/textbook-page-fill/measured-flow-evidence.ts`와 이 보고서. 5차 PNG 생성에 쓴 도구는 5차 커밋 `08c669553`에 있다.

## 7차 · 병합 전 독립 검수 반영

작업은 리드가 재배치한 `57a1efaec`에서 시작했다. 검수에서 고치기로 합의한 항목을 아래에 정리했다.

| 지적                         | 반영                                                                                                                                                                                                                                                                                                  | 회귀 시험                                                                                                                     |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1 · 생성 라우트 시험         | 생성기가 받는 다섯째 인자 `deadline`을 `expect.any(Number)`로 확인한다. 기존 시험에서 13건 중 이 시험이 실패하는 것을 먼저 재현했다.                                                                                                                                                                  | `textbookQuickCreateRoute`                                                                                                    |
| 2 · 스위치 전환 뒤 발행      | 새로 예약할 때 현재 조판기의 템플릿을 초안에 기록한다. 켰다가 끄면 이미 채운 문항을 그대로 일반 조판으로 발행한다. 끈 채 만든 초안을 켜서 새로 예약하면 쪽 흐름으로 발행한다. 기존 열린 요청을 바꾸려면 화면이 확인한 예약 번호가 필요하다. 기존 예약을 그대로 이어 가다 실행기 판과 다르면 중단한다. | `textbookExerciseFill.integration`에서 양방향 실제 발행과 문항 ID·쪽 대응표 확인, `textbookPublish`에서 판 불일치 중단        |
| 3 · 예약·별책 시간 예산      | 예약은 요청 중단 신호를 묶음 실측에 넘긴다. 실측 시간이 지나면 재시도 가능한 `422 page-plan-timeout`을 반환한다. 쪽 흐름 초안의 별책은 요청 시작 후 290초를 계획·학생용 대조·별책에 함께 쓴다. 요청을 중단하면 측정을 끊고 늦게 열린 Chromium도 닫는다.                                               | `textbookExerciseFill.integration`에서 시간 초과·요청 중단·같은 예약 번호 재시도·만료된 미리보기와 지연된 브라우저 정리       |
| 4 · 별책의 열 비교           | 보관된 학생용과 별책의 물리 쪽·인쇄 쪽 번호를 대조한다. 열 대조는 쪽 흐름으로 발행한 판에 적용한다.                                                                                                                                                                                                   | `textbookExerciseFill.integration`에서 열만 뒤집은 읽기 결과를 일반 발행본은 받아들이고 쪽 흐름 발행본은 거부                 |
| 5 · 생성 응답과 화면 계약    | `pageFill`은 서버의 영수증에 저장한다. HTTP 응답은 기존의 엄격한 계약을 지켜 이전 배포에서 열린 화면도 책과 전체 문항 수를 읽는다. 응답 계약과 화면 호출 파일이 `origin/main`과 동일함을 대조했다.                                                                                                    | `textbookQuickCreateRoute`에서 영수증 필드를 제거한 201 응답, `textbookQuickCreateClient`에서 기존 응답 승인과 여분 필드 거부 |
| 6 · 작은 머리 높이 실측      | 실제 그릴 때와 같은 HTML로 단계명이 있는 꼴과 없는 꼴을 각각 잰다. 페이지 첫 블록의 진행 단계와 같으면 단계명 없는 높이로 들어갈 자리를 판단한다.                                                                                                                                                     | `textbookPageFlow`에서 두 HTML 꼴과 선택 높이 확인, 헤드리스 PDF 재측정                                                       |
| 7 · 채움 추가 저장 실패 기록 | 기본 초안은 보존한다. 둘째 트랜잭션이 실패하면 서버 경고 한 줄에 교재 ID와 까닭 종류만 남긴다.                                                                                                                                                                                                        | `textbookExerciseFill.integration`에서 실제 쓰기 실패와 동시 편집으로 인한 정상 건너뛰기를 구분                               |

### 스위치 켜기 전 확인

- 리드가 미리보기 배포에서 `g3-lecture`와 `g4-book`을 각각 운영 Chromium 콜드 스타트로 재현한다. 요청 처음부터 **생성**, **발행 예약**, **초안 정답과 해설 미리보기**의 완료 시간과 응답 상태를 각각 기록한다. 생성은 함수 60초 안에 기본 초안 또는 채움까지 반환해야 한다. 예약 묶음 실측은 최대 180초 안에 끝나거나 다시 시도할 수 있는 422를 반환해야 한다. 별책 요청은 내부 290초에 종료해 함수 300초 안에 응답해야 한다.
- 두 표본에서 예약 중 연결을 끊어 Chromium 작업이 종료되고 새 QR과 예약 걸음이 생기지 않는지 확인한다. 시간 제한을 넘긴 별책 미리보기도 Chromium을 닫는지 본다. 발행 시간과 운영 콜드 스타트 기록은 이번 로컬 측정 범위 밖이다.
- **되돌림 하한.** 스위치를 한 번 켜면 이번 7차 반영 커밋보다 아래로 되돌리지 않는다. 채운 강의 원고에는 `pageFillCount`가 남고, 스위치를 꺼도 그 원고를 읽어야 한다. 조판을 되돌릴 때는 스위치를 끄고 새로 예약한다.

### 18건 재측정

6차와 같은 학생용·교사용·별책 계약으로 헤드리스 조판 18건을 모두 마쳤다. 820쪽, 50% 미만 187쪽, 합쪽 130곳, 채운 문항 26개, 공급 부족 1쪽으로 사례별 지표가 모두 같았다. 중간 머리가 놓인 물리 쪽과 각 면의 잉크 범위도 같았다. [7차 쪽별 실측 기록](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-review-final)

### 검증과 변경 파일

관련 Vitest 11파일 127건을 `--maxWorkers=2`로 통과했다. 위 표의 시험과 `textbookRouteWalk`, `textbookPublishArtifacts`, `textbookPublishReal.integration`, `textbookFrontBackFlow.integration`, `textbookAutomaticPagination`을 확인했다. `textbookQuickCreateIntegration`에서 스위치를 끈 중등 전 구성이 68걸음을 모두 마쳐 발행됐다. 발행과 PDF 시험은 로컬 PGlite와 헤드리스 Chromium에서 진행했다.

`npm run type-check`, 변경 TypeScript의 ESLint(경고 0)·Prettier, 보고서 7차 절 Prettier, `git diff --check`가 통과했다. 스위치를 끈 `practice-2` PDF는 Chromium 생성·수정 시각 필드를 정규화한 뒤 기존과 바이트가 일치했다. SHA-256은 `32c71c914d32e12c19b32ec07a170c7014dbece769cb4a8b735b5ea4bcdeed62`이다.

- 시험 `src/__tests__/api/textbookQuickCreateRoute.test.ts`, `src/__tests__/lib/textbookExerciseFill.integration.test.ts`, `src/__tests__/unit/{textbookPageFlow,textbookQuickCreateClient}.test.ts`
- 라우트와 계약 `src/app/api/textbook/quick-create/route.ts`, `src/app/api/textbook/editions/[editionId]/{publish/reserve,solutions-preview}/route.ts`, `src/contracts/textbookQuickCreate.contract.ts`
- 예약과 조판 `src/lib/textbook/publish/reserve.ts`, `src/lib/textbook/layout/paginate.ts`, `src/lib/textbook/render/{budget.server,chunkPlan.server,html,server}.ts`
- 생성과 별책 `src/lib/textbook/server/{quickCreate,solutionsPreview}.ts`, `src/lib/textbook/server/quickCreate/{exerciseFill,receipt}.ts` 및 이 보고서

## 8차 — 계정 목록 스위치

`origin/main`의 `28f8fcda5`로 빠른 감기한 뒤 구현했다. 네 운영 스위치는 서버에서 정확한 `on` 또는 쉼표 구분 교사 UUID 목록을 읽는다. 빈 값과 잘못된 목록은 닫힌다. 목록은 기존 역할·메뉴·반·교재 소유권 검사를 통과한 요청의 기능 사용 여부를 결정한다. [공용 판정](../../../../src/lib/teacherFeatureSwitch.server.ts)

| 경로                           | 적용                                                                                                                                                                                                                        |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TEXTBOOK_PAGE_FLOW`           | 예약·다음 걸음·확정은 요청 교사가 교재 주인인지 확인한다. 요청에서 선택한 조판 판으로 계획하고, 발행 걸음은 예약에 기록된 판과 맞춰 실행한다. 초안 별책은 책 주인의 선택을, 발행본 별책은 저장된 판과 예약 묶음을 사용한다. |
| `TEXTBOOK_LECTURE_CHECKS`      | 신규 교재와 첫 차시 미리보기는 생성 요청자로 가른다. 이미 저장한 강의 확인은 발행 때 원천과 대조한다.                                                                                                                       |
| `TEXTBOOK_EXERCISE_FILL`       | 같은 생성 요청자가 쪽 흐름과 문항 채움 두 스위치에 모두 들어갈 때만 채움 후보를 준비하고 실측한다. 기존 원고의 `pageFillCount`를 계속 읽는다. 채움이 닫혀도 쪽 흐름을 켠 교재는 발행 예약의 묶음 실측을 한다.               |
| `CONCEPT_BLANK_ASSIGNED_PRINT` | 인쇄 설정·명단·새 학생별 인쇄·발행 전 채점표는 실제 발행 교사의 ID로 가른다. 화면에는 켜짐 여부만 보낸다. 기존 배정지 조회·촬영·채점 대기열·재인쇄는 저장된 자료와 기존 권한을 사용한다.                                    |

### 운영 검수 준비와 켜는 차례

1. 운영에서 검수 교사 한 계정의 UUID만 각 목록에 적는다. 교재 제작은 로그인·승인과 `textbook` 메뉴가 필요하다. 개념 백지 인쇄는 로그인·승인된 교사와 `conceptBlank` 메뉴, 그 교사가 인쇄할 수 있는 현재 운영 반과 수강 명단이 필요하다. 관리형 반은 읽기와 시험 쓰기 권한도 확인한다. [교재 인가](../../../../src/lib/textbook/server/authorize.ts#L22) · [촬영·인쇄 인가](../../../../src/lib/concept-blank/scan/http.ts#L10) · [인쇄할 수 있는 운영 반](../../../../src/lib/concept-blank/scan/printAccess.ts#L121)
2. 실제 학생 자료와 섞이지 않는 검수 전용 반에 정상 수강 설정을 갖춘 학생 계정 두 명 이상을 준비한다. 학생별 인쇄의 SQL은 `is_test=true` 학생과 퇴원 학생을 제외한다. 이름·반·QR·여분·재인쇄와 폰 인증에는 이 명단을 쓴다. 교재 QR 검수에는 별도로 해당 판본에 배정된 학생 계정과 게시 강의가 필요하다. [학생 선발 SQL](../../../../src/lib/concept-blank/scan/printAccess.ts#L198) · [실물 준비와 판정](../../../../src/app/dev/print-check/items.ts#L206)
3. 해당 프린터와 폰으로 실물 검수한다. 같은 검수 계정에 쪽 흐름과 문항 채움을 켜고, 두 큰 표본 `g3-lecture`·`g4-book`의 운영 콜드 스타트 생성·예약·초안 별책 시간을 잰다. 가장 느린 생성이 45초 이내면 문항 채움을 전체 전환 대상에 넣는다. 넘으면 채움만 닫고 이어 싣기를 검수한다.
4. 목록에서 `on`으로 바꾸기 **전에 열린 일반 판 예약을 끝내거나 정리**한다. 현재 판과 열린 예약의 저장 판이 다르면 걸음·확정이 중단된다. 쪽 흐름을 닫은 뒤에는 새 요청 번호로 일반 판에 예약하며, 채운 문항은 그대로 원고에 있다. 사용 이력이 생긴 검수 자료의 정리는 기존 삭제 조건과 보존 절차를 따른다. [열린 예약 판 비교](../../../../src/lib/textbook/publish/step.ts#L237) · [새 예약의 판 기록](../../../../src/lib/textbook/publish/reserve.ts#L445)

### 시험

| 확인        | 결과                                                                                                                                                                                                                                                                                          |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 계정과 권한 | UUID의 정확한 일치·여러 계정·혼합 문법 거절, 목록 안팎의 동시 요청, 같은 지점 관리자·최고관리자의 우회 시도, 본문·헤더의 ID 바꿔치기, 승인·메뉴 거절을 확인했다. 강의 확인도 목록 안의 생성 요청에만 붙었다.                                                                                  |
| 발행과 별책 | 두 계정의 예약 판을 나눠 기록했다. 목록에서 빠진 교사의 열린 예약은 다음 걸음·확정을 막았고 다른 교사의 일반 예약은 진행했다. 새 요청으로 일반→쪽 흐름과 쪽 흐름→일반을 각각 발행해 저장 판·`pageMap`·문항 보존을 확인했다. 지점에서 공유한 발행본 별책은 보는 교사의 목록과 관계없이 열렸다. |
| 기존 배정   | 쓰기를 닫은 뒤 저장 기록·학생 QR·촬영 시작과 재개·재인쇄를 확인했다. 이미 대기 중인 학생별 채점은 모의 채점으로 완료했다. 다른 학생·다른 인쇄본·다른 지점에서 온 요청은 기존 권한 시험으로 확인했다.                                                                                          |
| 문항 채움   | 쪽 흐름만 켬, 채움만 켬, 둘 다 켬을 시험했다. 둘 다 켠 생성만 실측했고 나머지는 Chromium을 띄우지 않았다. 시간 소진과 요청 재시도, 2차 저장 실패, 기존 문항과 응답 계약도 회귀 시험에 넣었다.                                                                                                 |

- 변경한 파일과 함수명을 기준으로 관련 Vitest 82파일을 골랐다. 모두 `--maxWorkers=2`로 실행했다. 일반 시험은 60파일 916개가 통과했고, 건너뛴 파일은 2개, 시험은 32개였다. 실제 Chromium과 PGlite를 쓴 문항 채움·강의 은행 시험 2파일 20개가 통과했다. 최종 변경 뒤 인쇄 라우트 9개와 인쇄 묶음 6개도 각각 다시 통과했다.
- `TEXTBOOK_PDF_TEST=1`로 기존 PDF 시험 18파일을 임시 폴더에서 실행했다. 11파일 58개 통과, 7파일을 포함해 17개는 실행 조건에 따라 건너뛰었다. 교재 발행, 앞뒤 이어 싣기, 별책, 강의 PDF, 중등 전 구성 68걸음을 확인했다. 작업 폴더의 기존 출력물을 보존했다.
- 추가로 203쪽 합성본의 QR 404개 검사도 통과했다. 대화 구획·쪽 추산·그림·개념 도형·은행 활동·학생 질문의 선택 시험은 6파일 11개 중 7개가 통과했다. 실패 4개는 변경 전 `origin/main` `28f8fcda5`에서도 같은 사유로 재현됐다. 은행 활동 초3·중2의 개념 연결·고정 질문 검증 2개, 학생 질문의 KaTeX 해석 1개, 대표예제 쪽 추산 오차 1개다. 원본 원고 묶음 경로를 요구하는 비교 시험은 실행 조건에 맞는 표본 없이 건너뛰었다.
- 스위치를 끈 `practice-2` PDF는 기존 판과 생성·수정 시각 필드를 같은 값으로 맞춘 뒤 바이트가 일치했다. SHA-256은 `32c71c914d32e12c19b32ec07a170c7014dbece769cb4a8b735b5ea4bcdeed62`다.
- `npm run type-check`, 변경한 TS·TSX의 ESLint `--max-warnings=0`과 Prettier, `git diff --check`가 통과했다.
- 운영에서의 콜드 스타트 시간과 실물 인쇄·폰 촬영은 검수 계정 목록으로 켜는 단계에 남아 있다.

### 변경 파일

- 스위치와 설정 `src/lib/teacherFeatureSwitch.server.ts`, `.env.example`.
- 교재 발행 `src/app/api/textbook/editions/[editionId]/publish/{reserve,steps/next,finalize}/route.ts`, `src/lib/textbook/publish/{codexRenderer,deps.server}.ts`, `src/lib/textbook/render/{chunkPlan.server,server,versions}.ts`.
- 교재 생성과 별책 `src/lib/textbook/server/{lectureChecks,quickCreate,solutionsPreview}.ts`, `src/lib/textbook/server/quickCreate/{exerciseFill,preview}.ts`.
- 개념 백지 `src/lib/concept-blank/scan/{printBatch,printGate}.ts`, `src/app/api/concept-blank/scan/print-batches/route.ts`, `src/app/(main)/concept-blank/{print,records}/page.tsx`, `src/components/unified/WorkspacePage.tsx`.
- 실물 확인 `src/app/dev/print-check/{items,triage}.ts`. 준비 문구를 바꿨고, 확인표는 200항목이다.
- 검수 도구 `scripts/qa/textbook-page-fill/{boundary-audit,fixtures,flow-evidence,flow-off-proof,front-back-evidence,measured-flow-evidence,run}.ts`.
- 회귀 시험 `src/__tests__/api/{conceptBlankScanPrintRoutes,textbookRouteWalk}.test.ts`, `src/__tests__/components/PrintCheck.test.tsx`, `src/__tests__/lib/{textbookExerciseFill.integration,textbookFrontBackFlow.integration,textbookLectureChecks}.test.ts`, `src/__tests__/unit/{conceptBlankScanJobs,conceptBlankScanPrintBatch,teacherFeatureSwitch,textbookPageFlow}.test.ts`.

### 검수 반영

| 검수 지적                                      | 반영과 확인                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 32블록을 넘는 묶음의 실측이 일반 판으로 돌아감 | 묶음 계획에서 선택한 `draftPageFlow`를 큰 묶음의 학생용·교사용 실측까지 전달했다. 예약·문항 채움·초안 별책이 같은 실측 함수를 쓴다. 40블록 합성 원고에서 켠 초안은 두 실측에 `true`가 전달되고, 끈 초안은 일반 묶음 계획에 `false`가 전달되며 실측을 시작하지 않는다. 저장 판이 쪽 흐름인 발행본에는 초안 선택 `false`를 전달해도 저장 판으로 실측한다. |
| 초안 판 선택 생략                              | 초안 렌더링에서 `draftPageFlow`를 필수로 만들었다. 직접 쪽 묶음을 짜거나 실측 계획을 호출할 때도 초안 판 선택을 명시한다. 발행 렌더링은 저장된 판으로 정한다.                                                                                                                                                                                           |
| UUID 대소문자와 설정 오류                      | 유효한 목록과 교사 UUID를 각각 소문자로 맞춰 비교한다. 잘못된 목록은 닫히며, 해당 스위치 이름과 «형식 오류»만 프로세스에서 최초 한 번 경고한다. 빈 값과 `off`는 경고 없이 닫힌다.                                                                                                                                                                       |
| 검수 도구의 초안 판 전달                       | 검수 스크립트는 `TEXTBOOK_PAGE_FLOW=on`일 때 쪽 흐름을 명시해 조판한다. 머리 시안은 켠 표본의 실제 중간 머리에, 끈 표본은 기존 별도 페이지에서 조합한 중간 머리에 세 디자인을 적용한다. 복구용 발행 검수는 예약에 기록된 학생용 묶음을 읽는다.                                                                                                          |

`run.ts`를 쪽 흐름·문항 채움·세 판본 계약을 켜고 18건에 다시 실행했다. 표본 18건 모두 기존 7차 실측과 표의 지표가 같았고, 공급 부족도 1쪽으로 같았다. [검수 반영 뒤 18건 실측](/Users/bagsoseon/orca/workspaces/todays-math/page-fill/output/pdf/textbook-page-fill-20261216/flow-on-account-review)

| 집계               | 7차 실측 | 검수 반영 뒤 |
| ------------------ | -------: | -----------: |
| 물리 쪽            |      820 |          820 |
| 채움률 50% 미만 쪽 |      187 |          187 |
| 이어 실린 경계     |      130 |          130 |
| 채운 문항          |       26 |           26 |

- 회귀 시험은 임시 폴더에서 `TEXTBOOK_PDF_TEST=1`, `--maxWorkers=2`로 실행했다. 28파일에서 200개가 통과했고 선택 옵션이나 원본 표본을 요구하는 시험 17개를 건너뛰었다. 묶음 실측·계정 판정·쪽 흐름, 큰 소단원 문항 채움, 계정별 예약과 별책, 실제 발행과 중등 전 구성 68걸음, 앞뒤 지면 병합, 개념 백지 학생별 인쇄가 포함됐다.
- 머리 시안 도구와 합성 PDF 스모크를 스위치 켬·끔으로 각각 실행했다. 끈 `practice-2` PDF는 날짜 메타데이터를 정규화한 뒤 기존 바이트와 일치했다.
- `npm run type-check`, 변경한 TS·TSX의 ESLint `--max-warnings=0`과 Prettier, `git diff --check`가 통과했다.

## 9차 — 운영 실측 도구

### 리드 실행

```sh
export PATH=/opt/homebrew/bin:$PATH
node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/prod-timing.ts \
  --sample both --runs 2 --cold-gap-min 10 --abort-test --abort-after-seconds 1
```

기본 주소는 `https://today.aywa.co.kr`이다. 운영은 승인된 검수 교사 UUID와 그 교사의 권한 600 계정 파일을 사용한다. 로그인은 Auth.js HTTP 경로를 먼저 쓰고, 세션이 열리지 않으면 헤드리스 Chromium에서 같은 주소로 로그인한다. 비밀번호·CSRF·쿠키는 메모리에서만 쓴다. 별도 계정 파일은 리터럴 루프백 주소에서만 받는다. 정상 실행 네 번과 중단 검수용 별도 초안 한 권의 ID를 결과에 남긴다. 검수 교사가 만든 교재의 정리는 리드가 맡는다.

위 명령에는 생성 전 대기 40분이 포함된다. 로컬 조판 시간과 발행 걸음 수를 기준으로 약 50분을 잡고, 운영 예약·별책 지연과 재시도에 따라 더 걸릴 수 있다. 우선 한 권으로 통신과 영수증을 확인하려면 `--sample g4-book --runs 1 --cold-gap-min 0`으로 실행한다. 각 HTTP 요청에는 시작 시각·직전 요청 종료 후 간격·경과 시간·상태를 남긴다. 이 간격은 도구 자체의 HTTP 요청을 기준으로 하며, 운영 함수 인스턴스가 새로 떴는지는 Vercel 런타임 자료와 대조해야 한다.

### 표본과 판정

| 표본         | 범위                           | 구성                                 | 소단원당 목표 |
| ------------ | ------------------------------ | ------------------------------------ | ------------: |
| `g3-lecture` | 중1 1학기, 동일한 첫 세 소단원 | 실측 표본의 강의형 구성, 표준 난이도 |             8 |
| `g4-book`    | 중2 1학기, 동일한 첫 세 소단원 | 실측 표본의 전 구성, 표준 난이도     |            28 |

표본 구성은 18건 측정과 같은 정의를 가져온다. 운영 카탈로그에서 목표 범위를 고를 수 없으면 같은 학기의 가능한 연속 구간을 고르고 목표·선택 소단원과 차이를 기록한다. 공급이 부족해도 목표 문항 수는 유지하고 실제 생성 수를 따로 기록한다. 카탈로그가 집계한 공급과 승인·스냅숏·중복 검사 이후의 실제 공급은 달라질 수 있다. 운영 원고는 강의 연결·그림·문제은행이 합성 시드와 달라 실제 쪽 수와 발행 걸음 수도 달라진다.

- 생성은 60초 함수 한도와 가장 느린 45초 기준을 각각 본다. HTTP 결과에는 생성 요청 ID와 초안 ID를 남긴다. 리드는 그 요청의 `textbook_request.result->'pageFill'`을 읽어 실제 추가·기본 문항 수와 실측 여부를 판정한다. 45초 이하, 실제 추가, 기본 초안 회수의 세 증거를 갖춘 뒤 전환을 판단한다.
- 예약은 HTTP 경과와 상태를 기록하고 `422 page-plan-timeout`과 다른 422를 구분한다. 180초 이내의 성공은 계획도 그 이내였다는 증거다. HTTP 응답이 180초를 넘으면 통신·사전 검사·예약 저장도 포함되므로 그 수치 하나로 내부 실측 시간을 단정할 수 없다. 이후 `/steps/next`를 준비 완료까지 실행하고 완료 걸음 수, 호출별 상태, 총 시간, 확정 결과를 기록한다.
- 별책은 예약 전에 요청해 초안 경로를 잰다. 290초 내부 예산과 300초 함수 한도에 맞춰 상태·경과·미리보기 쪽 수를 확인한다. 결과를 저장할 때 별책 HTML과 교재 원고는 버린다.
- `--abort-test`는 별도 초안의 예약 연결을 지정 시간에 끊고 `/publish/open`과 `/publish/{requestId}`(300초 한도가 지날 때까지)로 같은 요청 번호의 예약이 남았는지 확인한다. 독립 검수 뒤 고침: 루프백 주소는 별도 계정 파일을 꼭 받고(운영 검수 교사 비밀번호가 로컬 서버로 가지 않게), 실행 횟수는 3회까지다. 예약이 먼저 끝나면 중단 시점을 더 짧게 잡는다. 클라이언트 연결 중단과 열린 예약 여부는 관찰할 수 있다. 브라우저 정리는 서버 `finally`와 늦게 떴을 때의 중단 처리에서 수행되며, 현재 운영 로그나 응답에는 성공한 종료 확인이 없다. 결과에는 `chromiumClosed: "unobservable"`로 기록한다. [`chunkPlan.server.ts`](../../../../src/lib/textbook/render/chunkPlan.server.ts), [`budget.server.ts`](../../../../src/lib/textbook/render/budget.server.ts)

운영과 같은 HTTP 경로를 사용한다. 생성 영수증의 상세와 학생용 묶음 수는 HTTP 표에 실리지 않는다. JSON의 요청 ID로 리드가 영수증을 대조한다.

### 로컬 결과와 검증

아래 표는 관측 경로를 걷기 전의 첫 로컬 기준값이다. 채움과 묶음 수는 이때만 사용한 관측 헤더를 포함한다.

운영 주소·운영 DB·유료 API에는 접속하지 않았다. 임시 PostgreSQL에 합성 문항과 가상 교사를 넣고 Next 개발 서버를 루프백에서 띄웠다. 시험이 끝난 뒤 서버와 임시 DB, 가상 계정 파일을 정리한다.

```sh
export PATH=/opt/homebrew/bin:$PATH
node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/prod-timing-local.ts \
  --sample both --abort-test --abort-after-seconds 1
```

| 표본         | 생성          | 추가 문항 / 채움 실측  | 예약 / 학생용 묶음    | 발행 걸음         | 확정         | 초안 별책            |
| ------------ | ------------- | ---------------------- | --------------------- | ----------------- | ------------ | -------------------- |
| `g3-lecture` | 14.94초 / 201 | 0 / 14.53초, 중단 없음 | 0.72초 / 201 · 33묶음 | 105/105 · 91.54초 | 1.67초 / 200 | 10.33초 / 200 · 8쪽  |
| `g4-book`    | 17.03초 / 201 | 6 / 16.61초, 중단 없음 | 7.03초 / 201 · 33묶음 | 105/105 · 92.04초 | 0.91초 / 200 | 14.40초 / 200 · 13쪽 |

HTTP로 로그인했고 두 권 모두 발행을 확정했다. 별도 `g4-book` 초안의 예약은 1초에 연결이 끊겼고, 2초 후 `/publish/open`에 같은 요청이 보이지 않았다(로컬 개발 서버는 끊김을 전달하지만, 운영은 아래처럼 다르다). Chromium 종료 자체는 관찰할 수 없었다. `g3-lecture`는 추가 없이 실측을 마쳤다. 기본 초안 회수는 일반 로컬 실행에서 발생하지 않았고, 회수·만료 재시도는 기존 통합 시험에서 확인했다. [로컬 실측 JSON](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/2026-12-16T19-31-53-619Z-f77053b4.json), [로컬 실측 표](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/2026-12-16T19-31-53-619Z-f77053b4.md)

### 변경 파일

- 실측과 로컬 재현은 `scripts/qa/textbook-page-fill/{prod-timing,prod-timing-options,prod-timing-http,prod-timing-local}.ts`에 두고, `scripts/qa/textbook-page-fill/{auditCases,fixtures}.ts`가 기존 표본 정의를 공유한다.
- 확인 파일은 `src/__tests__/unit/textbookProdTiming.test.ts`, 임시 PostgreSQL 도우미 `src/__tests__/helpers/conceptBlankPostgres.ts`다.

### 시험 결과

| 확인                                            | 결과                                                                                                                                                                             |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TEXTBOOK_PDF_TEST=1 vitest run --maxWorkers=2` | 7파일 114시험 통과                                                                                                                                                               |
| 실행 도구                                       | `textbookProdTiming`에서 인자, 소단원 대체, HTTP 인증 비밀값 제외, 다른 주소로의 전송 차단을 확인                                                                                |
| 생성·발행 API                                   | 관측 경로를 걷기 전의 `textbookQuickCreateRoute`와 `textbookRouteWalk`에서 생성·발행 계약과 라우트 흐름 확인                                                                     |
| 조판·발행                                       | `textbookPageFlow`, `textbookMeasuredChunkPlan`, `textbookExerciseFill.integration`, `textbookPublish`에서 조판, 기본 영수증 회수, 예약 시간 초과·요청 중단 신호, 발행 회귀 확인 |
| 정적 검사                                       | `npm run type-check`, 변경한 TS의 ESLint `--max-warnings=0`과 Prettier, `git diff --check` 통과                                                                                  |

### 운영 실측 결과(리드)

리드가 운영 `717c74a22`의 기존 API로 시간을 재고 DB 영수증을 대조했다. 생성 결과의 `measured=false`는 채움 실측이 끝난 결과가 영수증에 반영되지 않았음을 뜻한다. 켬 4건에서 추가가 없었고 가장 느린 생성이 47.63초였다. 리드는 승인에 따라 `TEXTBOOK_EXERCISE_FILL`을 끄고, 쪽 흐름·강의 확인·학생별 출력은 검수 교사 범위로 유지했다.

| 회  | 문항 채움 | 표본                           | 생성 HTTP | DB 영수증                        |
| --- | --------- | ------------------------------ | --------: | -------------------------------- |
| 1   | 켬        | g4-book                        |   42.67초 | measured=false · 추가 0, 기본 84 |
| 2   | 켬        | g3-lecture                     |   36.71초 | measured=false · 추가 0, 기본 24 |
| 2   | 켬        | g4-book                        |   38.98초 | measured=false · 추가 0          |
| 2   | 켬        | g4-book, 중단 시험용 별도 초안 |   47.63초 | measured=false · 추가 0          |
| 3   | 끔        | g3-lecture                     |    3.95초 | pageFill 없음                    |
| 3   | 끔        | g4-book                        |   13.01초 | pageFill 없음                    |

예약은 1.48–19.89초, 발행 105걸음은 6.39–8.23분, 확정은 4.88–11.41초, 초안 별책은 70.20–82.43초였다. 예약 연결을 3초에 끊은 뒤 2초 후 `/publish/open`에 같은 요청이 보이지 않았지만, **이것은 «남은 예약 없음»의 증거가 아니었다**. 리드의 운영 DB 조회에서 그 요청(`99ac80fb-…`)은 끊은 뒤 약 19초에 `open`으로 저장돼 남아 있었다. Vercel은 클라이언트가 끊겨도 서버 함수를 멈추지 않으며, `/publish/open`은 만료된 요청을 보이지 않는다. 그래서 도구는 이제 끊은 뒤 `/publish/{requestId}`를 예약 함수 한도(300초)가 지날 때까지 10초마다 읽어 «늦게 생긴 예약»을 기록한다(`lateReservation`). 남은 예약은 검수 교사의 초안 하나이며 15분 뒤 만료로 걸러진다. 취소 라우트는 없다. [1회](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/2026-12-16T19-38-33-615Z-48e8f5c5.json) · [2회](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/2026-12-16T19-48-05-542Z-2ae9c3be.json) · [3회](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/2026-12-17T01-11-00-176Z-c0dcc341.json)

생성 영수증 GET, `Server-Timing`, 예약 묶음 수 헤더와 이를 위한 서버·시험 변경을 모두 걷었다. 도구는 생성 직후 본인 초안의 revision을 읽어 별책과 발행을 진행한다. 실행 표의 채움 칸에는 «HTTP 로 못 읽음 — DB 영수증을 볼 것»을 적고 JSON은 생성 요청·교재·판본 ID를 남긴다.

### 채움 지연 조사

#### 조판 경로

- 빠른 생성은 기본 초안을 커밋한 뒤 후보 스냅숏을 하나씩 준비하고 Chromium을 **한 번** 띄운다. 예약용 계획 함수와 채움·재검증에 이 브라우저를 같이 쓰고 마지막에 닫는다. 준비부터 조판까지 같은 중단 시각을 쓴다. 60초 한도에서 10초를 남겨 첫 트랜잭션과 인증을 포함한 요청 시작 약 50초에 실측 중단을 예약한다. [quick-create/route.ts](../../../../src/app/api/textbook/quick-create/route.ts#L57) · [quickCreate.ts](../../../../src/lib/textbook/server/quickCreate.ts#L193) · [quickCreate.ts](../../../../src/lib/textbook/server/quickCreate.ts#L583) · [exerciseFill.ts](../../../../src/lib/textbook/server/quickCreate/exerciseFill.ts#L413)
- 첫 계획은 책 전체의 구획을 훑는다. 블록 상한만으로 맞는 묶음은 브라우저 실측 없이 두고, 큰 묶음은 학생·교사용을 두 시작 쪽 홀짝에서 잰다. 상한을 넘으면 가능한 경계에서 나누어 다시 잰다. 그 뒤 채울 후보가 없는 묶음도 학생용 기준 배치를 한 번씩 잰다. 후보를 채택하면 최종본 전체 계획을 다시 짜고, 추가한 묶음과 유형 색인은 QR 포함 최종본과 초안 전후를 다시 잰다. [chunkPlan.server.ts](../../../../src/lib/textbook/render/chunkPlan.server.ts#L61) · [exerciseFill.ts](../../../../src/lib/textbook/server/quickCreate/exerciseFill.ts#L445) · [exerciseFill.ts](../../../../src/lib/textbook/server/quickCreate/exerciseFill.ts#L542)
- 묶음마다 새 탭에서 버전·원고 무결성과 전체 투영을 확인하고, 머리 높이·대화 말풍선·답안 칸·문항·지면 검증을 위해 HTML을 여러 번 적재한다. 조판 높이와 물리 쪽은 계산하고, 끝에 완성 쪽 DOM에서 QR 위치와 크기를 검사한다. 실측은 PDF 저장과 QR 픽셀 스캔 직전에 반환한다. [server.ts](../../../../src/lib/textbook/render/server.ts#L589) · [server.ts](../../../../src/lib/textbook/render/server.ts#L725) · [server.ts](../../../../src/lib/textbook/render/server.ts#L868)
- 서체는 배포에 묶인 한글 TTF 두 벌과 KaTeX 글꼴이다. 묶음의 가상 주소로 요청되면 서버 메모리 바이트를 Chromium에 주며, 서체 준비와 그림 디코딩을 기다린다. 동결 그림은 판본 소속 DB blob에 있고, 채움은 바이트 읽기를 자산 ID로 캐시한다. 묶음마다 자산 해시·MIME 확인과 브라우저 적재는 다시 한다. 후보 스냅숏을 뜰 때 배포 파일에 없는 문제은행 그림은 설정에 따라 공유 그림 저장소를 읽을 수 있다. [bundle.server.ts](../../../../src/lib/textbook/render/bundle.server.ts#L19) · [server.ts](../../../../src/lib/textbook/render/server.ts#L174) · [step.ts](../../../../src/lib/textbook/publish/step.ts#L46) · [figureBytes.ts](../../../../src/lib/textbook/server/figureBytes.ts#L32)

#### 로컬 단계별 실측

`scripts/qa/textbook-page-fill/prod-timing-profile.ts`는 PGlite에 기존 합성 표본을 세우고, 로컬 Chrome 호출만 감싸 단계 시간을 잰다. 제품 코드와 HTTP를 건드리지 않는다. 재현 명령은 `node --conditions=react-server --import tsx scripts/qa/textbook-page-fill/prod-timing-profile.ts`다. macOS 12코어·32GiB에서 표본별 1회씩 기본 속도와 CDP의 탭 CPU 2배 감속을 실행했다. 2배 감속은 탭의 Blink 주 스레드만 늦춘다. 운영의 함수 메모리·vCPU, Node 연산·저장소 왕복·Linux Chrome 시작은 재현하지 못했다. [단계별 수치와 묶음별 결과](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/local-fill-profile.json)

| 표본 / 탭 CPU         | Chromium 시작 |       탭 열기 | 글꼴·그림 준비 평가 | HTML 적재 / 완성 쪽 그리기 | DOM 재기·검사 | 탭 / Chromium 닫기 | 시작부터 닫기 |
| --------------------- | ------------: | ------------: | ------------------: | -------------------------: | ------------: | -----------------: | ------------: |
| g3-lecture / 기본     |        0.32초 | 44회 · 0.45초 |              0.41초 |              4.44 / 0.40초 |        0.12초 |      0.11 / 0.04초 |        9.83초 |
| g4-book / 기본        |        0.27초 | 69회 · 0.70초 |              0.67초 |              6.85 / 0.78초 |        0.19초 |      0.18 / 0.04초 |       14.69초 |
| g3-lecture / 2배 감속 |        0.27초 | 44회 · 0.38초 |              0.65초 |              5.46 / 0.71초 |        0.21초 |      0.12 / 0.04초 |       11.45초 |
| g4-book / 2배 감속    |        0.27초 | 69회 · 0.60초 |              1.05초 |              8.11 / 1.34초 |        0.32초 |      0.18 / 0.04초 |       16.63초 |

HTML 적재 시간에는 DOM 해석과 리소스 적재가 포함된다. 기본 속도의 글꼴 요청은 각각 172·270회, 요청별 경과를 더하면 7.79·12.10초였다. 같은 적재 중 병렬 요청이 겹치므로 이 두 값은 총시간에 더하지 않는다. 그림 요청은 616·868회였다. 브라우저 구간 총시간에는 표의 명시적 브라우저 호출 사이에서 서버가 QR·HTML을 만들고 무결성과 참조를 확인하는 시간도 포함된다. 브라우저 구간은 후보 준비와 최종 DB 쓰기 전후를 제외한다.

| 표본       |    기준 학생용 | 초안 묶음 계획 실측 | 채움 후 묶음 계획 실측 | 영향 묶음 재검증 |    전체 측정 |
| ---------- | -------------: | ------------------: | ---------------------: | ---------------: | -----------: |
| g3-lecture | 33묶음 · 110쪽 |                 0회 |             8회 · 88쪽 |       3회 · 32쪽 | 44회 · 230쪽 |
| g4-book    | 33묶음 · 102쪽 |        12회 · 136쪽 |           12회 · 136쪽 |     12회 · 111쪽 | 69회 · 485쪽 |

표의 쪽은 홀짝·판종·재검증으로 같은 면을 다시 그린 횟수를 포함한다. 최종 교재 쪽 수는 기준 배치 열에 해당한다. g3도 잠정 추가를 검토해 최종 계획과 영향 묶음 검증을 거쳤고, 최종 영수증에는 추가가 없었다. g4에는 최종 6문항이 추가됐다. g4의 계획 두 번은 기본 속도에서 3.52초와 3.19초를 사용했다. 탭만 2배 늦춰도 전체 브라우저 구간이 약 1.6–1.9초 늘었다. 이 실험 한 가지로 운영과 로컬의 차이는 재현되지 않았다.

#### 운영에서 추가될 수 있는 비용과 증거

- Linux 런타임에 `PDF_CHROMIUM_EXECUTABLE` 설정이 없고 임시 디렉터리에 실행 파일이 없으면, `@sparticuz/chromium-min`이 GitHub 릴리스 tar를 내려받아 실행 파일, 폰트, SwiftShader 등을 푼다. 같은 런타임에 임시 실행 파일이 남아 있으면 그 경로를 즉시 반환한다. 로컬은 설치된 Chrome을 써 이 다운로드와 압축 해제가 없었다. 운영의 경로 재설정·임시 파일 재사용·압축 해제 시간은 확인되지 않았다. [pdfServer.ts](../../../../src/lib/export/pdfServer.ts#L211) · [chromium-min 149 실행 파일 선택](../../../../node_modules/@sparticuz/chromium-min/build/index.js#L99)
- 문제은행의 그림이 많은 원고라면 후보를 준비하는 동안 공유 그림 저장소 왕복이나 DB blob 읽기가 늘 수 있다. 합성 시드는 문제 그림이 없으므로 이 비용을 포함하지 않는다. 실제 수학 서체는 배포 파일에서 읽는다. 브라우저의 원격 글꼴 다운로드는 채움 경로에 없다. 운영의 초안 별책도 70–82초로 로컬 10–14초보다 길었다. 운영 원고·자산과 실행 환경이 모두 다르므로 이 비교만으로 원인을 하나로 좁힐 수 없다. [problemStages.ts](../../../../src/lib/textbook/server/quickCreate/problemStages.ts#L363) · [bundle.server.ts](../../../../src/lib/textbook/render/bundle.server.ts#L19)
- 같은 표본의 켬·끔 차이는 HTTP 기준 약 26.0–34.6초지만, 그 전부를 Chromium 시간으로 셀 수 없다. 더욱이 켬 응답이 모두 요청 시작 기준 약 50초보다 빨랐다. 적어도 36.7–42.7초 세 건은 그 중단 시각만으로 설명되지 않는다. `measured=false`에는 후보 준비·브라우저·조판 예외, 종료된 작업을 저장하지 못한 경우도 포함될 수 있다. 이 원인들은 관측 경로가 없는 운영 영수증만으로 가를 수 없다. 47.63초 중단용 초안도 실제 기한 중단으로 확인된 기록은 없다. [quickCreate.ts](../../../../src/lib/textbook/server/quickCreate.ts#L590) · [quickCreate.ts](../../../../src/lib/textbook/server/quickCreate.ts#L650)

> **리드 추가(12-17) — 원인 확인:** Vercel 운영 기록(`vercel logs`)에서 채움을 켠 네 건 모두 `Textbook exercise fill measurement could not complete EncodingError: The source image cannot be decoded.` 경고를 하나씩 남겼다. 시각은 각 HTTP 응답 끝과 같다(50초 중단 전). 같은 교재의 발행 걸음·초안 별책에는 이 오류가 없었다. 채움은 느려서가 아니라 **그림 풀기 실패로 멈췄다** — 아래 제안의 시간 추정은 이 고침 뒤 다시 잰다(10차).

#### 45초 목표를 위한 제안

운영 기본 생성의 느린 쪽이 13초였으므로, 45초 기준을 지키려면 느린 표본에서 후보 준비·측정·추가 저장을 합쳐 32초 안에 끝내야 한다. 아래 범위는 설계 목표이며 운영 실측값은 아니다.

| 방법                                                                                                                                                                                                                                                                                              | 예상 시간                                                                                                                                                                                                 | 유지할 보장과 위험                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **변경 묶음만 브라우저로 다시 재기.** 기본 배치를 한 번 만들고 같은 문서 ID·판·변형·홀짝·원고/자산 해시의 측정치를 요청 안에서 재사용한다. 후보는 마지막 쪽과 붙은 활동에서만 시험하고, 바뀐 묶음·유형 색인만 최종 확인한다. 연속 구획이나 머리 높이 계산에 영향이 있으면 기존 검증으로 돌아간다. | g4 로컬에서 계획·재검증 반복 36회 중 절반 이상을 줄인다고 가정하면 **약 4–7초** 절약할 여지가 있다. 운영 목표는 추가 작업 **15–25초**, 생성 전체 **19–38초**. 콜드 압축 해제가 크면 다음 방법도 필요하다. | 홀짝·교사용 대응·머리·유형 색인 참조·QR 순서의 캐시 키가 빠지면 합쪽이 풀리거나 읽어야 할 쪽이 달라질 수 있다. 기존 조판과 페이지별 배치를 비교하고, 서로 다른 후보로 교차 검증한 뒤 영수증의 실제 추가를 재확인한다. |
| **Linux Chromium 패키지를 배포 안이나 렌더링 전용 실행기로 옮기기.** 브라우저 바이트를 사전 공급하고 다운로드·압축 해제·브라우저 연결을 구분해 잰다.                                                                                                                                              | 콜드 팩에 실제로 쓴 시간만큼 줄일 수 있다. 운영 비용이 미확인이라 절감은 **0초부터**로 본다. 패키지 공급이 확인되면 1번과 함께 **추가 작업 25초 이하**를 목표로 검증한다.                                 | 배포 크기, Linux 아키텍처, 런타임 호환, 패치 갱신을 챙겨야 한다. 기존 조판바이트와 성능을 확인해야 하고, 패키지만 바꿔 반복 조판 비용이 사라지지는 않는다.                                                            |
| **생성 뒤 백그라운드 채움.** 기본 초안을 곧바로 반환하고 교사에게 «채움 대기»를 보인다. 책·판본 revision과 요청 ID를 확인해 추가를 한 번만 적용한다. 발행 예약 전에 작업이 끝났거나 취소됐는지 원자적으로 결정한다. 같은 revision의 검증된 묶음 계획은 그 이후 예약에 넘길 여지가 있다.           | 생성 HTTP는 기본 생성 범위 **약 4–13초**에 머물도록 설계할 수 있다. 채움 자체는 별도 **30–90초** 예산을 두고 재보며, 사용자가 결과를 받을 때까지의 45초는 보장할 수 없다.                                 | 교사 편집·발행이 먼저 진행되면 채움 결과를 버려야 한다. 대기열 중복, 상태 표시, 버전 검증이 추가된다. 예약은 현재 생성 뒤에 오므로 기존 예약 실측을 그대로 가져와 생성 자체를 앞당길 수 없다.                         |

권장 순서는 채움 스위치를 끈 상태에서 1번의 실측 반복을 줄이고 같은 두 표본으로 다시 잰 다음, 운영 콜드 런에서 팩 비용이 크다는 근거가 있을 때 2번을 검토하는 것이다. 동기 생성의 45초를 여전히 맞추기 어렵다면 3번을 별도 UX 결정으로 다룬다.

#### 관측 경로 제거 뒤 검증

- 로컬 Next와 임시 PostgreSQL에서 기존 HTTP 경로로 `g3-lecture`를 생성하고 발행을 확정했다. 생성 13.91초, 초안 별책 11.72초, 예약 0.87초, 발행 105걸음 96.26초, 확정 1.96초였다. 표의 채움 칸은 DB 영수증 안내로 표시됐다. [로컬 JSON](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/2026-12-17T01-32-31-414Z-de94b7e0.json) · [로컬 표](/Users/bagsoseon/orca/artifacts/textbook-page-fill-prod-timing-20261217/2026-12-17T01-32-31-414Z-de94b7e0.md)
- `TEXTBOOK_PDF_TEST=1 vitest run --maxWorkers=2`로 `textbookProdTiming`, `textbookQuickCreateRoute`, `textbookExerciseFill.integration` 세 파일 39개 시험이 통과했다. `npm run type-check`, 해당 TS의 ESLint와 Prettier, `git diff --check`를 통과했다.
- 작업 가지를 `origin/main`까지 빨리 감았다. `git diff --stat origin/main`에 남은 `src/` 추적 파일은 로컬 PostgreSQL 시험 도우미 하나이며, 새 `src/` 파일은 도구 단위 시험 하나다. 운영 요청과 운영 DB 연결은 리드 실측 자료에 포함된 일이며 이 작업에서는 수행하지 않았다.

## 10차 — 채움 그림 풀기 실패

운영 로그에 «Textbook exercise fill measurement could not complete EncodingError: The source image cannot be decoded.» 가 g4-book 에서 세 번, g3-lecture 에서 한 번 찍혔다. 경고는 HTTP 응답 끝(36~47초)에 찍혔다. 50초 중단 전이라 시간 초과는 아니다. 같은 책의 발행 걸음과 별책 미리보기에는 이 오류가 없었다.

### 원인 — 한 쪽의 풀기 묶음

- **«후보 그림이 판 자산에 없어 가로채기가 끊는다»는 짐작은 코드와 맞지 않았다.**
  - 후보 그림은 `probes.assets` 로 조판 자원에 실린다. [후보 자원](../../../../src/lib/textbook/render/server.ts)
  - 빠진 그림은 «Missing asset» 으로 멈추지, 풀기 오류가 되지 않는다.
  - 그림이 붙은 후보로 채움을 돌리면 로컬 Chrome 159 에서는 채웠다.
- **운영 Chromium 149 는 한 쪽(page)이 푼 그림의 합에 상한이 있다.**
  - 운영 Chromium 은 `@sparticuz/chromium-min` 149(`--single-process`)다.
  - 한 쪽이 푼 서로 다른 그림의 크기(자연 화소 × 4)를 더한 값이 풀기 작업 묶음을 넘으면, 그 뒤 `img.decode()` 를 같은 `EncodingError` 로 거절한다.
  - 묶음 크기는 Chromium `cc/tiles/image_decode_cache_utils.cc` 에서 정한다: 기본 128 MiB, 물리 메모리 4 GiB 이상이면 256 MiB, 저사양 기기는 32 MiB.
  - 같은 쪽에서 `setContent` 를 거듭해도 이어서 센다. 같은 주소의 그림은 다시 세지 않는다. 새 쪽을 열면 0 부터 센다.
- **chrome-headless-shell 149.0.7827.155 실측:**
  - 3940×2598 JPEG 는 한 쪽에서 6장까지 풀렸다.
  - 1267×1044 는 50장까지 풀렸다.
  - 274×207 PNG 는 400장이 모두 풀렸다.
  - 같은 쪽에서 서로 다른 큰 그림 5장씩 네 문서를 풀면 5 · 1 · 0 · 0장이 풀렸다. 새 쪽에서는 매번 5장이 다 풀렸다.
  - 로컬 Chrome 159.0.8154.60 은 40장이 모두 풀렸다. 그래서 로컬에서는 안 보였다.
- **채움 실측이 거기서 멈춘 까닭:**
  - 채움 실측은 기본 문서를 잰 그 쪽에서 소단원의 승인 후보 전부를 담은 후보 문서를 이어 풀었다.
  - 기출 스캔이 붙은 후보가 많은 소단원에서 묶음을 넘었고, 채움 전체가 «채움 없음»으로 끝났다.
  - 발행 걸음과 별책 미리보기는 기본 문항의 그림만 풀어 묶음 안이었다.

### 같은 자리의 다른 결함 — 조판 자산 검사가 거절하는 그림

담기(`freezeFigureBytes`)는 아래 그림들을 통과시키고, 조판 자산 검사(`loadTextbookAssets` → `assertSafeSvg`)에서 던졌다. 후보 하나가 이런 그림을 달고 있으면 채움 전체가 멈췄다.

| 원천                              | 못 쓰는 것                                                          | 사유                                                                             |
| --------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 공유 그림 23,311개(파일)          | `/figures-svg` 2,467개 전부                                         | `Unsupported SVG attribute xmlns:xlink`                                          |
| 공유 그림(파일)                   | `/figures/5846/hwp-q11 · q12 · q15 · q22.png` 4개(풀면 105~191 MiB) | 그림 하나가 쪽 예산(96 MiB)보다 크다. 128 MiB 를 넘는 셋은 어느 쪽에서도 못 푼다 |
| 은행 인라인 `figure_svg` 19,583행 | 1,002행(468 자산). E6 777 · J1 151 · J2 74                          | `data-figure-tone` 777 · `data-region` 225                                       |

- 파일은 목록의 sha256 과 어긋난 것이 0 이다.
- 래스터는 모두 풀렸다. 앞서 149 에서 센 `EncodingError` 27건은 한 쪽에 몰아 푼 탓이었다. 묶음을 예산 안에 두니 0 이 됐다.
- 은행 행은 리드가 운영 DB 에서 READ ONLY 로 쟀다.
- 이 그림들은 **기본 문항**으로 뽑혀도 발행 무결성에서 멈춘다. 10차 전부터 있던 결함이고, 이번에는 고치지 않았다.

### 고침

1. **후보는 따로 연 쪽에서 «불러오기»로만 잰다.** `measureExerciseProbes` 의 동작:
   - 기본 문서와 다른 새 쪽을 연다.
   - 후보 묶음을 100블록씩 싣는다.
   - 그림은 `load` 까지만 기다린다. `decode` 하지 않으므로 풀기 묶음을 쓰지 않는다.
   - 자연 치수가 0 인 그림(불러오기 실패)만 실패로 센다.
   - 실패한 블록이 든 묶음만 빼고 그 100블록을 다시 잰다. 최대 세 번이고, 새로 뺄 것이 없으면 멈춘다. [후보 실측](../../../../src/lib/textbook/render/server.ts)
2. **고를 때 풀기 예산을 지킨다.**
   - `fitMeasuredExercises` 는 묶음이 새로 더하는 그림의 풀기 크기(자연 화소 × 4)를 더한다.
   - 받는 조건은 둘이다:
     - 그 쪽: 기본 문서가 이미 푼 그림과 고른 그림의 합이 96 MiB 이하.
     - 해설 별책: 표지 6 MiB, 판의 모든 문항 그림, 고른 그림의 합이 96 MiB 이하. 별책은 책 전체 그림을 한 쪽에서 푼다.
   - 같은 그림은 한 번만 센다.
   - 학생 QR(`data:`)은 별책에 없어서 쪽 예산에만 넣는다.
   - 96 MiB 는 운영 묶음의 하한 추정인 128 MiB 밑에 여유를 둔 값이다. 2 GB 함수에서 Chromium 이 보는 물리 메모리가 4 GiB 미만이라고 보았다. [고르기](../../../../src/lib/textbook/layout/exerciseFill.ts) · [책 예산](../../../../src/lib/textbook/server/quickCreate/exerciseFill.ts)
3. **조판기가 거절하는 후보만 뺀다 — 후보 하나가 채움 전체를 멈추지 않는다.**
   - 그림: 후보 그림마다 `loadTextbookAssets` 를 그대로 대 본다.
   - 글: 후보 블록마다 지면 마크업을 따로 지어 본다. KaTeX 가 거절한 글이 든 후보는 묶음째 빠진다. 전에는 후보 문서 하나를 짓다 던져 채움 전체가 멈췄다.
   - 불러오기에 실패한 그림이 붙은 후보도 빠진다.
   - 경고는 한 줄이다: «Textbook exercise fill skipped candidates that cannot be rendered» `{ candidates, reasons, problems(앞 20개) }`. KaTeX 사유는 위치 앞까지만 묶는다.
   - 채움과 발행은 이어진다.
4. **기본 지면과 발행 경로는 손대지 않았다.**
   - 기본 문서의 조판·실측·발행은 같은 `decode` 대기(`loadReady`)를 쓴다.
   - 후보 문서만 다른 쪽으로 옮겼다.
   - 고르기는 기본 문서를 다 조판한 뒤로 옮겼다. 자료 쓰기(`applySourceWriting`)는 쪽 나눔이 읽지 않는 칸만 바꾸므로 순서가 바뀌어도 결과는 같다.
   - 이미 예산을 넘은 쪽이나 책이라도 그림을 더하지 않는 후보는 받는다. 다만 문항 후보마다 학생 QR(data: 그림)이 붙어 쪽 예산에는 늘 바이트를 더하므로, 이 말은 사실상 책 예산(data: 그림을 세지 않는다)에만 맞는다.
   - 기본 PDF 12개(`practice-2` · `g3-lecture` · `g4-book` × 학생용 · 교사용 × 쪽 흐름 켬 · 끔)를 고치기 전 판(HEAD)과 지금 판으로 내 견주었다. 날짜 메타데이터만 맞추면 12개 모두 바이트가 같다. `practice-2` 학생용은 8차에 적은 SHA-256 `32c71c914d32e12c…` 와도 같다.

### 같은 표본에서 채움을 멈춘 다른 결함 — 붙은 수식과 `\mathrm{\left\{ }`

- **g4-book 은 그림과 관계없이 10차 전부터 채움 실측이 멈췄다.**
  - 사유는 `KaTeX parse error: Can't use function '$' in math mode` 다. 고치기 전 판(HEAD)에서 그림을 하나도 달지 않은 로컬 표본으로도 같았다.
  - 원천은 개념 평가 은행 `m2.json` 의 `$10$$x$와 …`(붙은 두 수식)다.
  - remark-math 는 `$A$$B$` 를 수식 하나 «A$$B» 로 읽는다.
  - 8차 18건 실측에도 같은 g4-book 표본이 들어 있다. 그 실측도 채움 없이 경고 한 줄로 끝났을 것으로 보인다. 그 출력은 이 작업 폴더에 없어 확인하지 못했다.
- **은행 지면 · 화면 · PDF · HWPX 는 같은 글을 그린다.**
  - 공용 전처리 첫 단계(`canonicalizeMathSpans` ②)가 붙은 두 수식 사이를 한 칸 띄운다. [구간 맞추기](../../../../src/lib/math/segments.ts)
  - 교재 마크다운에만 이 단계가 없었다.
- **고침 — 붙은 수식(RED 먼저):**
  - 교재 마크다운은 remark-math 가 `$` 를 품은 수식으로 읽은 글만 같은 자리를 띄워 다시 읽는다(`separateAdjacentMathSpans`). 짝의 자리는 은행과 같은 `findMathSpans` 가 정한다. [교재 마크다운](../../../../src/lib/textbook/render/markdown.ts)
  - KaTeX 는 수식 모드의 `$` 를 받지 않는다. 그래서 다시 읽는 글은 오늘 조판이 멈추던 글뿐이다.
  - 코드 원천 54,966글(개념 백지 은행 · 평가 은행 · 강의 확인 원천)을 고치기 전과 뒤로 조판해 견주었다:

    | 결과               |  글 수 |
    | ------------------ | -----: |
    | 바이트가 같은 글   | 54,949 |
    | 던지다가 그려진 글 |     17 |
    | 바이트가 바뀐 글   |      0 |
    | 새로 던지는 글     |      0 |
- **고침 — 짝 없는 `\left` · `\right`:**
  - 한글 문서 변환이 남긴 `\mathrm{\left\{ }` 는 `\left` 를 KaTeX 가 먼저 닫는 묶음 안에 둔다.
  - 은행 렌더러는 이런 수식을 그린다. 껍질이 벗겨지면 크기 괄호로, 짝이 두 수식으로 갈리면 `dropUnbalancedLeftRight` 로 평범한 괄호로 그린다.
  - 교재는 **KaTeX 가 거절한 수식에만** 같은 일을 한다. 껍질을 벗기고, 그래도 짝이 어긋나면 평범한 괄호로 둔다.
  - 은행 안전망은 `\leftarrow` 도 `\left` 로 세므로, 그려지는 수식에는 대지 않는다. 다시 견준 코드 원천 결과는 위 표와 같다.
- **운영 은행 전수(리드 · READ ONLY · 승인 · 바로 쓰기 · 공용 · 강의 확인 제외 116,455행 · 349,365글):**
  - 붙은 수식으로 다시 읽은 글이 973개다. 10차 전에는 이 글이 든 문항을 고른 쪽의 조판(채움 실측 · 발행)이 멈췄다.
    - 풀이: J2 328 · J1 157 · HP 75 · HC 57 · HM 55 · HA 51
    - 발문: J1 81 · J2 52 · 고등 과목별 16~18 · HG 2
    - 정답: J1 44 · J2 2
  - 붙은 수식 고침 뒤에도 던진 글은 2개다(`J10704-A17-001` · `J20505-A28-001` 풀이, `Expected '\right', got 'EOF'`). 둘 다 `\mathrm{\left\{ }` · `\mathrm{\left( }` 꼴이고, 짝 고침이 이 꼴을 다룬다.
  - 고친 뒤의 수는 아래 도구로 다시 재야 한다. 같은 꼴(짝 없는 `\left` · `\right`)도 «던지지 않아도» 세도록 칸을 더했다.
- **데이터 고침 제안 — 운영 DB 는 쓰지 않았다:**
  - 두 풀이의 `\mathrm{\left\{ }` → `\left\{` 로, `\mathrm{\right\} }` → `\right\}` 로 바꾼다.
  - 붙은 수식 가운데 한 식인 것(`$10$$x$` → `$10x$`)은 한 수식으로 합친다. 지금은 은행 지면처럼 «10 x» 로 한 칸 띄워 그린다.
- **전수 도구:** `scripts/qa/textbook-page-fill/markdown-render-census.ts`(READ ONLY).
  - 센다: 지금 판에서 던지는 글(사유 · 자리 · 문항), 붙은 수식으로 다시 읽은 글, 짝 없는 `\left` · `\right`, 수식 속 □.
  - 결과 파일은 `output/qa/textbook-markdown-census/db.json` 이다.
- **제안만 — 기본 초안 문항을 고를 때 조판 가능 여부로 거르기:**
  - 고르는 모집단에서 행을 빼면, 그 행을 고르지 않았던 책의 다른 자리 선택까지 바뀔 수 있다. 그래서 이번에는 넣지 않았다.
  - 위 두 고침 뒤 운영 은행의 «던지는 글»이 0 이 되면, 적재 관문(새 문항을 실을 때 이 도구의 판정)으로 막는 편이 작다.

### 수식 속 «□» 경고 — 기록만

- **KaTeX 경고 `No character metrics for '□' in style 'Main-Regular' and mode 'text'` 는 `\text{}` 가 없어도 난다.**
  - KaTeX 는 수식 `$…□…$` 안의 □(U+25A1)를 모르는 글자로 보고 글 모드로 돌려 그린다.
  - 조판은 멈추지 않는다. KaTeX 가 글자 치수를 모른 채 대체 글꼴로 그린다.
- **코드 원천은 0 이다:** 개념 백지 은행 64,147글, 평가 은행, 강의 확인 원천, 단원 이름(`1-3-9 □의 값 구하기` 는 수식 밖이다), 학습 계획의 □ 칸(수식 밖).
- **운영 은행(리드 · READ ONLY, 위 전수와 같은 모집단):** 318글, 224행.
  - J2 발문 139 · J2 풀이 120 · J1 풀이 35 · J1 발문 16 · HP 풀이 4 · HA 3 · HC 1
  - 예: `$3+□=5$` 꼴. `\square` 로 쓰면 경고가 없다.

### 거른 그림 수를 세는 길 — 전수 도구

`scripts/qa/textbook-page-fill/figure-decode-census.ts` 는 담기 · 조판 자산 검사 · 브라우저 풀기를 제품 함수 그대로 은행 전체에 댄다.

| 판                                   |   모두 |     씀 | 못 씀                             | `EncodingError` |
| ------------------------------------ | -----: | -----: | --------------------------------- | --------------: |
| Chrome 159.0.8154.60                 | 23,311 | 20,840 | `xmlns:xlink` 2,467 · 예산 초과 4 |               0 |
| chrome-headless-shell 149.0.7827.155 | 23,311 | 20,840 | 같음                              |               0 |

- `--files` 는 공유 그림 목록 전체를 잰다. 걸린 시간은 21~24초다.
- `--db` 는 은행 인라인 SVG 를 잰다(READ ONLY).
- 묶음은 새 쪽마다 40장 · 96 MiB 안으로 나눈다. 운영과 같은 판으로 재려면 `PDF_CHROMIUM_EXECUTABLE` 에 149 를 준다.

### 실측 — 그림 붙은 후보로 채움 끝까지

로컬 PGlite 표본이다. 기본 문항을 쪽 흐름 끔으로 정한 뒤, 고르지 않은 승인 행 전부에 합성 스캔을 달고 쪽 흐름 · 채움을 켜 돌렸다.

- `practice-2` 스캔은 2400×1800 이다(한 장 16.5 MiB, 58장이면 운영 묶음의 몇 배다). 인쇄 폭은 30 mm 다.
- 큰 표본의 스캔은 1400~~3400 × 1000~~2200 이고, 인쇄 폭은 40 · 80 mm 다.
- «생성»은 문항 고르기부터 채움 저장까지다. 괄호 안은 첫 Chromium 시작부터 잰 시간으로, 기본 쪽 나눔을 포함한다.

| 표본       | Chromium | 그림 붙은 후보 | 기본 | 채움 | 공급 부족 | 판의 그림 풀기 |   생성(첫 Chromium 부터) | 고치기 전(HEAD)         |
| ---------- | -------- | -------------: | ---: | ---: | --------: | -------------: | -----------------------: | ----------------------- |
| practice-2 | 149      |             58 |    2 |    4 |         — |       65.9 MiB |             0.7초(0.7초) | 실패 — `EncodingError`  |
| g3-lecture | 149      |            156 |   24 |    0 |       0쪽 |       24.0 MiB |             7.7초(7.2초) | 실패 — `EncodingError`  |
| g4-lecture | 149      |             46 |   14 |    0 |       0쪽 |       24.0 MiB |             3.6초(3.2초) | 실패 — `EncodingError`  |
| g4-book    | 149      |             96 |   84 |    2 |       0쪽 |       28.1 MiB |           12.4초(12.2초) | 실패 — KaTeX(붙은 수식) |
| 같은 넷    | 159      |           같음 | 같음 | 같음 |      같음 |           같음 | 0.9 · 7.9 · 3.8 · 12.3초 | —                       |

- `practice-2` 는 채운 판을 그대로 예약 · 걸음 · 확정까지 발행했다. 학생용 · 교사용 · 별책이 4.8초(149) · 6.4초(159)에 «published» 가 됐다.
- 기본 문항 2개는 그대로 남았다.
- 운영 콜드 스타트 · 실제 기출 스캔 시간은 아직 재지 않았다. 8차 «운영 검수 준비» 3번(검수 계정 하나만 켜고 g3-lecture · g4-book)에서 잰다.

### 남은 불확실성과 이어서 할 것

- **운영 묶음 크기:**
  - 2 GB 함수의 Chromium 이 128 MiB 인지 256 MiB 인지는 운영에서 재지 않았다. 96 MiB 는 128 MiB 밑의 값이다.
  - 운영 경고에 «skipped candidates» 가 잦으면 예산을 다시 본다.
- **10차 전부터 있던 위험(고치지 않았다):**
  - 기본 문항이 `/figures-svg` · `data-region` · `data-figure-tone` 그림이나 예산을 넘는 그림 4개를 달면 발행 무결성에서 멈춘다.
  - 기본 문항 그림만으로 별책 묶음(표지 포함)을 넘는 책은 별책 미리보기 · 발행이 멈출 수 있다. 채움은 이 경우 그림 후보를 더하지 않는다.
- **책 예산의 어림:**
  - SVG 는 `width` · `height`(px · mm · cm · in · pt)로, 없으면 300×150 으로 어림한다.
  - 크기를 모르는 래스터는 16 MiB 로 본다.
- **EncodingError 원천 조사 — 끝:**
  - 원인은 운영 Chromium 149 의 쪽 단위 풀기 묶음이다.
  - 고치기 전 판이 운영과 같은 149 에서 g3-lecture · g4-lecture · practice-2 표본으로 같은 경고를 냈다. 고친 뒤에는 세 표본 모두 채우거나 끝까지 쟀다.
  - 남은 것은 운영 실측 하나다.

### 시험과 검사

- **새 RED → GREEN:**

  | 시험                                                         | 고치기 전(HEAD)에서             |
  | ------------------------------------------------------------ | ------------------------------- |
  | 스캔이 묶음을 넘는 practice-2 · g3-lecture · g4-lecture(149) | `EncodingError` 경고로 실패     |
  | g4-book                                                      | KaTeX(붙은 수식)로 실패         |
  | 거절 · 불러오기 실패 그림 후보                               | `xmlns:xlink` 로 채움 전체 실패 |
  | 글이 깨진 후보                                               | KaTeX 로 채움 전체 실패         |
  | 붙은 수식 · `\mathrm{\left\{ }` 조판                         | 던짐                            |
  | 예산을 이미 넘은 쪽의 그림 없는 후보                         | 받지 않음                       |

- **채움 통합 시험 20개:** 149 와 159 에서 각각 모두 통과했다.
- **지시서의 관련 시험 8파일 111개:** 모두 통과했다. `textbookExerciseFill.integration` · `textbookFrontBackFlow.integration` · `textbookPageFlow` · `textbookMeasuredChunkPlan` · `textbookPublish` · `textbookPublishReal.integration` · `textbookQuickCreateRoute` · `textbookExerciseFill` 이다.
- **바꾼 파일 · 함수 이름으로 고른 교재 · 수식 구간 시험 224파일:** `TEXTBOOK_PDF_TEST=1` · `TEXTBOOK_VISUAL_TEST=1` · `--maxWorkers=2` 로 돌렸다.
  - 최종 판: 216파일 3,557개 통과, 7파일 32개는 실행 조건으로 건너뜀.
  - 붙은 수식 고침까지 넣은 앞 판에서도 216파일 3,554개가 통과했다.
  - 실패 1파일 2개(`textbookRecoveryContentRender.integration`)는 이 기계의 brew Python 에 `pymupdf` 가 없어 `geometry.py` 가 보고서를 못 쓴 것이다. 코드와 관계없다.
- `npm run type-check`, 바꾼 파일의 ESLint `--max-warnings=0` · Prettier, `git diff --check` 가 통과했다.

### 변경 파일

- 조판: `src/lib/textbook/render/server.ts`(후보 실측 쪽 · 불러오기 대기 · 풀기 크기 · 검사 도구용 `screenTextbookFigures`), `src/lib/textbook/render/markdown.ts`(붙은 수식 · 거절된 수식의 `\left` · `\right`).
- 고르기와 채움: `src/lib/textbook/layout/exerciseFill.ts`, `src/lib/textbook/server/quickCreate/exerciseFill.ts`.
- 수식 공용(동작 무변경 · 내보내기만): `src/lib/math/segments.ts`(`separateAdjacentMathSpans`), `src/lib/math/textPreprocess.ts`(`dropUnbalancedLeftRight` 내보냄).
- 검사 도구: `scripts/qa/textbook-page-fill/{figure-decode-census,markdown-render-census}.ts`(새 파일), `fixtures.ts`(그림 읽기 주입).
- 시험: `src/__tests__/lib/textbookExerciseFill.integration.test.ts`, `src/__tests__/unit/{textbookExerciseFill,textbookLayout}.test.ts`.

### 10차 검수 반영

독립 검수(Opus)의 지적은 막을 것 0 · 고칠 것 6 · 사소 9 였다. 고칠 것 6 과 사소 6 을 반영했다. SVG 크기 과다 계산(보수 쪽)과 후보마다 KaTeX 를 두 번 조판하는 것은 지시대로 두었다. 이 절이 위의 다음 줄을 대신한다: 크기를 모르는 래스터를 16 MiB 로 본다는 어림(«남은 불확실성»), `textPreprocess.ts` 의 `dropUnbalancedLeftRight` 내보내기(«변경 파일» — 되돌려 10차 전과 같다), 붙은 수식을 다시 읽는 조건(«고침 — 붙은 수식»).

| 지적                                 | 고침                                                                                                                                                                                                                                                                      | 되돌리면 빨개지는 시험                                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1. 별책 예산 시험이 없다             | 쪽만 빠듯한 사례(`fit(50, 200)`)와 책만 빠듯한 사례(`fit(200, 50)`)를 단위 시험에 넣었다. 묶음 사이 이월은 g4-book 의 묶음 다섯이 받은 남은 책 예산을 잰다.                                                                                                               | 책 검사 · 쪽 검사 · 이월 줄을 하나씩 지우면 각각 빨강                                                                      |
| 2. 핵심 고침이 149 에서만 지켜진다   | 판과 무관한 시험을 더했다. 후보는 `loaded` 로 적재한 쪽에서만 재고, 풀리는 후보 그림은 맞춤이 받은 블록의 것뿐인지 본다(받은 뒤 검증이 그린다). 149 가 아니면 시험 시작에 큰 알림을 찍고, 149 의 쪽 풀기 묶음을 재현하는 시험은 까닭을 달고 건너뛴다.                     | 후보 쪽을 `decode` 로 되돌리면 Chrome 159 에서도 빨강. 149 재현 시험은 149 에서 통과                                       |
| 3. 바이트 보존이 구조가 아니다       | 원래 나무로 먼저 그린다. 던질 때만, KaTeX 가 거절한 `$` 품은 수식의 자리 안에서만 붙은 수식을 띄워 다시 읽는다(`rereadAdjacentMath`). 다시 읽은 글도 던지면 원래 오류를 던진다.                                                                                           | 반례 셋(`$$\$5$$ 그리고 $$A$$$B$` · 인라인 코드 · 펜스 코드)이 고치기 전 판에서 빨강                                       |
| 4. `\rightarrow` 를 짝으로 센다      | 껍질만 벗긴 수식을 먼저 그린다. 그래도 ParseError 이고 짝이 어긋날 때만(`(?![a-zA-Z])` 로 센다) 평범한 괄호로 둔다. 짝 세기는 전수 도구와 같은 `unpairedLeftRight` 하나다.                                                                                                | `\mathrm{\left\{ } a \rightarrow b \right.` 가 «{a→b.» 로 나와 빨강                                                        |
| 5. 크기 모르는 그림을 16 MiB 로 어림 | 어림을 걷었다. 그림의 머리에서 크기를 읽고, 못 읽은 래스터(표지 포함)가 하나라도 있는 책은 그림 후보를 받지 않는다. 주 쪽이 잰 치수는 쓰지 않았다 — 별책 예산은 첫 묶음 전에 정해지고, 별책에만 싣는 풀이 그림은 주 쪽에 안 나온다. 공유 그림 23,311장에 WebP 는 0장이다. | 같은 책을 PNG 기본 그림(대조 — 채움 있음)과 WebP 기본 그림(채움 0)으로 만든다. 어림을 되살리면 WebP 쪽이 2문항을 받아 빨강 |
| 6. 쪽 예산이 일부 그림을 안 센다     | 후보가 있는 묶음은 주 쪽의 모든 적재(기억 제목 묶음 · 대화 형제 묶음 · 크기 재기 · 고른 쪽 · 자료 쓰기 · 최종) 뒤에 그림 크기를 모은다.                                                                                                                                   | 없음 — 아래                                                                                                                |

- **6번은 시험이 관계만 지킨다.**
  - 시험은 «맞춤이 받은 `seen` · 쪽 예산 = 그 묶음 쪽이 푼 모든 문서의 그림»을 본다.
  - 로컬 표본에서는 최종 문서 밖의 그림을 푸는 적재가 0 이었다. 잰 것은 채움 표본 다섯(g1 · g2 · g4-dialogue · g3-lecture · g2-book, g2 · g4-dialogue 는 기본 문항에도 그림을 달아)과, 기본 문항마다 그림을 단 g2-dialogue 의 65구획을 하나씩 묶음으로 잰 것이다. 그래서 6번 고침을 되돌려도 이 시험은 초록이다.
  - 운영의 대화 초상이 `<img>` 로 나오는지는 확인하지 못했다.
- **사소:**
  - 후보 실측에서 실패한 문서를 버릴 때 그 문서가 남긴 오류만 자른다. 앞 묶음의 오류는 남는다.
  - 고친 수식도 던지면 원래 수식의 오류를 던진다(시험).
  - 이름표(`renderTextbookLabel`)도 같은 다시 읽기를 탄다(시험).
  - 후보 실측에서 거절된 후보는 공급 부족 계산의 남은 공급에서 뺀다. 시험: 후보 전부가 거절되면 부족 쪽을 센다. 고치기 전 판은 0 이었다.
  - 전수 도구의 사유 다듬기가 «at end of input:» 뒤 조각도 지운다.
  - `.gitignore` 에 `/output/` 을 더했다(추적되는 파일 0).
- **바이트 확인(코드 원천 54,966글):**

  | 견준 판                 | 바이트 같음 | 던지다가 그려짐 | 바뀜 | 새로 던짐 |
  | ----------------------- | ----------: | --------------: | ---: | --------: |
  | 마크다운 · 10차 커밋 판 |      54,966 |               0 |    0 |         0 |
  | 마크다운 · 10차 전 판   |      54,949 |              17 |    0 |         0 |
  | 이름표 · 10차 전 판     |      54,949 |              17 |    0 |         0 |
  - 검수의 반례 17글도 견주었다. 10차 전에 그려지던 글은 모두 바이트가 같았고, 달라진 글은 모두 10차 전에 던지던 글이다.

- **운영 은행 전수(리드 · READ ONLY · 2026-12-17 03:35 UTC · 이 판의 `markdown-render-census.ts`):**
  - 116,455행 · 349,365글에서 던지는 글은 **0** 이다(앞 판은 2).
  - 다시 읽는 조건을 «`$` 를 품은 수식이 있는 글»에서 «그 수식을 KaTeX 가 거절한 글»로 좁혔지만 reread 는 973 그대로이고, 자리별 수도 같다. `$` 를 품은 수식이 있던 973글은 모두 KaTeX 가 거절하던 글이었다. 다시 읽은 뒤에도 던지는 글은 0 이다.
  - 짝 없는 `\left` · `\right` 가 있는 글은 2(J1 풀이 1 · J2 풀이 1)이고, 둘 다 이제 그려진다.
  - 수식 속 □ 는 318글 · 224행으로 앞과 같다.
- **같이 본 것(고치지 않음):**
  - g2-dialogue 에 스캔을 단 표본에서, 맞춤이 그림 후보 셋을 받았지만 검증이 채움을 버려 채움 0 이 됐다.
  - 후보 쪽을 `decode` 로 되돌려도 같았으므로 이번 고침 탓이 아니다.
  - 같은 만들기 한 번에 채움 맞춤이 여섯 번(같은 두 묶음 세 벌) 불렸다. 까닭은 보지 않았다.
- **시험:**
  - 채움 통합 시험 25개가 Chromium 149.0.7827.155 에서 모두 통과했다(149 재현 시험 포함).
  - 시간은 10차와 같다: practice-2 0.7초 · 발행 4.5초, g3-lecture 7.6초, g4-lecture 3.6초, g4-book 12.2초.
  - 단위 시험 · 타입 검사 · ESLint · Prettier · `git diff --check` 가 통과했다.
  - 교재 관련 224파일(Chrome 159 · `TEXTBOOK_PDF_TEST=1` · `TEXTBOOK_VISUAL_TEST=1` · `--maxWorkers=2`): 216파일 3,563개가 통과했고 7파일은 실행 조건으로 건너뛰었다.
    - 강의 시험 다섯(52개)은 처음에 시스템 `python3`(3.9, `dataclass(slots=)` 없음)로 돌아 원천 그림 대조에서 멈췄다. brew Python 3.15 를 앞에 두고 다시 돌려 모두 통과했다.
    - 실패는 10차와 같은 `textbookRecoveryContentRender.integration` 2개뿐이다. 이 기계의 Python 에 `pymupdf` 가 없는 탓이다.

### 리드 마무리(12-17)

- 두 번째 독립 검수(Opus)는 막을 것 0 · 고칠 것 0이었고, 되돌림 열 가지가 모두 빨강이 되는 것을 확인했다.
- 남은 사소 넷 가운데 셋을 리드가 고쳤다.
  - 짝을 걷어낼 때 `\left.` · `\right.` 의 `.` 도 함께 걷는다. 시험을 먼저 빨갛게 하고 고쳤다.
  - `renderChunk` 의 모든 적재가 그림을 세는 `loadPage` 를 거치는지 지키는 구조 시험을 더했다. 맨 `loadReady(page` 하나를 섞는 변이로 빨강을 확인했다.
  - QR 설명을 바로잡았다.
- `errors.length = reported` 의 시험은 두지 않았다.

