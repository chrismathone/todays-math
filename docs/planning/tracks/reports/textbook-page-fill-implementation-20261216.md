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
