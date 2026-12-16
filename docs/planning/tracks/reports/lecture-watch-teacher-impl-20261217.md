# 강의 시청 증빙 · 교사 화면 제품 구현

2026-12-17 · 오늘 개념 › 시청 증빙

## 구현

- 반을 고르면 최근 **반 공통 실제 진도 최대 6개**와 차시별 현재 증빙 없음 수가 나온다. 같은 날 같은 차시는 최신 실제 진도 ID 한 개로 대표한다. 서로 다른 날에 기록된 같은 차시는 각각 기한을 산정한다. 차시 목록의 수와 기본 명단은 첫 게시 강의 기준이고, 강의를 고르면 명단과 CSV는 선택한 강의를 기준으로 한다. 휴대폰에서는 공용 고르기 창에서 차시를 바꾼다.
- 명단의 후속 확인은 기록 없음 → 옛 기록만·교체 전 완료·이전 판본 기록만 → 일부 시청 → 기한 뒤 완료 순이다. 같은 우선순위와 완료 묶음에서는 반 등록 순서를 유지한다. 오늘 KST 기한인 차시는 늦은 완료 묶음을 펼쳐 시작한다. 완료 시각이 기한 자정과 같으면 기한 뒤 완료다. 기한 미정 완료는 완료 묶음에 모으며, 기한 전 미완료에는 «기한 전»을 붙인다. «현재 증빙 없음»과 «후속 확인»의 집계는 독립적으로 계산한다.
- 교사 확인의 영상 구간 띠는 판본 길이 전체를 그린다. 저장된 건너뜀에서 확인된 시간대를 빼고, 나머지 미확인 시작–끝을 글로 함께 표시한다. 현재 요약이 없거나 구간 순서·끝점·합계가 맞지 않으면 «구간 자료 없음»이 표시된다. 이전 판본에는 그 판본의 시각과 합계만 보여 준다. 옛 방식 이력에는 최대 위치·표시 진도율·당시 완료 표시·저장 시각이 나온다.
- CSV는 화면 필터와 관계없이 선택한 반·실제 진도·강의의 전체 명단을 내보낸다. 관련 시각은 KST이며 없는 수치는 빈 셀로 저장한다. 스프레드시트에서 학생 이름 등이 수식으로 해석되지 않도록 기존 CSV 셀 이스케이프를 재사용했다.

근거 [Wire C](lecture-watch-teacher-wire-20261216.md) · [Hi-fi 2안·4안](lecture-watch-teacher-hifi-20261216.md) · [시청 증빙 계획](../../lecture-watch-evidence-20261213.md)

## 읽기와 운영 노출

`GET /api/concept/watch-evidence?classId=…`는 승인된 교사의 오늘 개념 메뉴 권한과 기존 반 열람 권한을 확인하고 학생 자료를 읽는다. 담당 강사, 같은 지점 원장, 최고관리자의 범위는 기존 반 권한과 같다. 응답은 공유 캐시에 저장하지 않는다. 기한에는 수업일 KST 날짜와 실제 근거 ID를 실으며, 기록일에 적용되는 활성 반 계획을 우선한다. 쓸 계획이 없으면 이후 첫 실제 공통 진도일을 사용한다.

로컬 PostgreSQL에서 반 12명과 반 30명을 각각 **실제 진도 6개·강의 6개**로 읽었을 때 서비스당 SQL은 모두 **조회 9회**였다. 진도의 중복 제거와 차시명 조회를 한 SQL에서 수행해 검수 반영 전보다 1회 줄었다. 명단·진도·계획·강의·판본·요약·호환 행당 호출 한 번씩을 시험으로 확인했다. 이 수는 인증과 반 열람 확인을 제외한 서비스 계측이다. 저장 구간은 권한 확인 뒤 요약에서만 읽고 화면용 구간으로 바꾼다.

운영 탭은 코드가 배포되면 기존 오늘 개념 메뉴 권한 안에서 바로 보여도 된다고 판단했다. 계획 문서의 기적용 증빙 표와 구간 칸을 사용하며 읽기 기능에 새 스위치나 마이그레이션이 필요 없다. 수집이 쌓이기 전 차시에는 옛 행만 보일 수 있고, 영상 재게시 뒤 첫 증빙이 쌓이기 전에는 현재 판본 증빙이 비어 있다. `concept_lecture_view`에는 옛 기록과 새 증빙의 호환 투영을 가르는 출처 칸이 없어, 해당 학생·강의에 증빙 요약이 남아 있으면 호환 행을 별도로 표시하지 않는다. 요약 파기 뒤 남는 호환 행의 원출처는 구분할 수 없으므로 옛 방식 표시값만 읽는다. 운영 데이터 검증 및 배포는 리드 범위다. [운영 적용 기록](../../lecture-watch-evidence-20261213.md#운영-기록-2026-12-13)

## 검증

Vitest는 `--maxWorkers=2`로 아래 파일을 실행했다. 변경 파일명·컴포넌트명과 직접 연관된 경로를 `rg`로 찾은 뒤 기한·권한·수집 회귀를 합쳤다.

| 범위                         | 시험 파일                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 새 계약·조회·권한·화면       | `conceptWatchEvidence.test.ts`, `ConceptWatchEvidence.test.tsx`                                                                                                                                                                                                                                                                               |
| 오늘 개념 화면·라우트·등록   | `ConceptView.test.tsx`, `classOwnerTag.test.tsx`, `UnifiedWorkspace.access.test.tsx`, `conceptAdmin.test.ts`, `conceptProduction.test.ts`, `conceptAdminBoard.test.ts`, `conceptLatestClassProgress.test.ts`, `conceptMenu.test.ts`, `conceptHifiFixture.test.ts`                                                                             |
| 반 권한·진도·관문·공용 UI    | `adminSeesAll.test.ts`, `progressPlan.test.ts`, `ownerScope.test.ts`, `accountRouteAccess.test.ts`, `proxyStudentGate.test.ts`, `studentRouteAccess.test.ts`, `workspaceServiceMenuGates.test.ts`, `errorLogRouteCoverage.test.ts`, `pickerDialog.test.tsx`, `kstDate.test.ts`, `devLauncherRegistry.test.ts`, `devPageGuardCoverage.test.ts` |
| 기존 수집·학생 읽기·호환·DDL | `watchEvidenceRoutes.test.ts`, `watchEvidence.test.ts`, `watchEvidenceStore.test.ts`, `watchEvidenceSql.test.ts`, `watchEvidenceReporter.test.ts`, `lectureWatchEvidenceMigration.test.ts`, `lectureWatchEvidenceApplier.test.ts`, `conceptWatchRules.test.ts`, `conceptWatchSummary.test.ts`                                                 |

| 검사          | 결과                                                                                                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vitest        | 32개 파일 · 599개 시험 통과                                                                                                                                                                      |
| TypeScript    | `npm run type-check` 통과                                                                                                                                                                        |
| ESLint        | 변경 TS·TSX 경로 통과                                                                                                                                                                            |
| D-30 어포던스 | 변경 화면과 CSS 통과. 전체 검사는 작업 시작점부터 있던 `src/components/test/SavedRetryPanel.module.css:68`의 `.mode` 커서 선언 1건을 보고했다.                                                   |
| Prettier      | 변경 소스와 문서 통과                                                                                                                                                                            |
| 브라우저      | 격리 PostgreSQL 픽스처와 Next 개발 서버에서 교사로 로그인하고 실제 탭 사용. 헤드리스 Chromium 1280×960 및 390×844에서 구간 띠·KST 완료 시각·옛 방식·이전 판본·필터와 별개인 CSV 12행을 확인했다. |
| 반응형        | 1920·1280·1050·768·760·390·320px 문서 가로 넘침 0. 390px에서 차시 선택 후 초점 복귀와 미확인 시각 범위 일곱 개가 두 줄에 걸쳐 나오는 것을 확인했다. 본문 한글 글리프는 Pretendard로 표시됐다.    |

캡처는 12월 15일 차시에서 최유나의 교사 확인을 펼친 실제 제품 화면이다. PNG는 스크롤 아래 명단을 포함한다. 브라우저의 외부 요청 시도는 0건이었다. 개발 서버의 외부 폰트 요청은 차단했고, 이 탭은 내장 서체로 검증했다. 캡처와 계측 후 개발 서버와 픽스처 DB를 종료했다. [1280px PNG](lecture-watch-teacher-impl-20261217/product-1280.png) · [390px PNG](lecture-watch-teacher-impl-20261217/product-390.png)

## 바꾼 파일

| 영역                | 파일                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API · 계약 · 서비스 | [route.ts](../../../../src/app/api/concept/watch-evidence/route.ts) · [teacherWatchEvidence.contract.ts](../../../../src/contracts/teacherWatchEvidence.contract.ts) · [teacherWatchEvidence.ts](../../../../src/lib/concept/teacherWatchEvidence.ts) · [watchEvidenceStore.ts](../../../../src/lib/learn/watchEvidenceStore.ts), 기존 판본 일치 판정의 공유                                                                                        |
| 제품 화면           | [ConceptView.tsx](../../../../src/components/unified/ConceptView.tsx) · [ConceptWatchEvidence.tsx](../../../../src/components/unified/ConceptWatchEvidence.tsx) · [ConceptWatchDetails.tsx](../../../../src/components/unified/ConceptWatchDetails.tsx) · [ConceptWatchEvidence.module.css](../../../../src/components/unified/ConceptWatchEvidence.module.css) · [conceptWatchFormat.ts](../../../../src/components/unified/conceptWatchFormat.ts) |
| 시험                | [conceptWatchEvidence.test.ts](../../../../src/__tests__/api/conceptWatchEvidence.test.ts) · [ConceptWatchEvidence.test.tsx](../../../../src/__tests__/components/ConceptWatchEvidence.test.tsx)                                                                                                                                                                                                                                                    |
| 문서 · 캡처         | [작업실 메뉴 적용표](../../../design/workspace-ui-rules-20261008.md) · 이 보고서와 위 PNG 두 장                                                                                                                                                                                                                                                                                                                                                     |

## 검수 반영

- 12월 7일 진도의 다음 실제 진도가 12월 9일이면, 12월 17일 시작 계획을 등록한 뒤에도 12월 9일 00:00 KST가 기한이다. 이 시각에 완료한 학생은 기한 뒤 완료로 남고, 미완료 학생의 기한도 그대로다. 차시 이후 진도 없이 계획보다 앞서 기록한 경우는 기한 미정이다. 현재 DB는 반 계획 한 줄을 유지하므로 변경 전 계획의 이력을 복원할 자료는 없다.
- 한 차시에서 게시 강의를 먼저 보여 준다. 새 차시를 고르면 그 차시의 첫 게시 강의부터 열리고, 목록의 현재 증빙 없음 수도 그 강의와 일치한다.
- 같은 날 같은 차시를 기록한 행은 최신 ID를 남긴 뒤 최근 여섯 차시를 고른다. PGlite에서 같은 날의 다른 차시와 다른 날의 같은 차시가 보존되고, 다른 반·개인 진도·폐기된 진도가 제외되는 것을 확인했다.
- CSV 머리말에 «기한 (KST, 이 시각 전)»을 표시한다.
- `git grep`과 작업 파일 검색에서 기한 계산 함수의 제품 호출은 교사 조회에서만 확인됐다. 기한·게시 강의 우선·중복 진도·CSV 회귀와 기존 학생 읽기·수집 시험을 함께 실행했다.

## 다음 단계

- **확인함**은 반·실제 진도·학생·영상 판본에 연결된 확인자와 확인 시각을 저장할 때 추가한다.
- **학부모 리포트 발행**은 선택한 범위·당시 기한 근거·판본·증빙 값의 불변 저장 구조와 보존·삭제 정책을 정한 뒤 연결한다.
