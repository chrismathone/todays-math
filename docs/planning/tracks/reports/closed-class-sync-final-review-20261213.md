막을 것 0 · 고칠 것 2 · main 가능

# 종강 반 목록 최종 검수 · 2026-12-13

[재검수](closed-class-sync-rereview-20261213.md)의 고칠 것 2·3·4와 [첫 검수](closed-class-sync-review-20261213.md)의 듣기 숙제·학생 단건·교재 출처 재현은 모두 통과했다. 동기화와 공통 권한에도 새 제한이 없다. 다만 **관리자 학생 목록에 남아 있는 학생의 학습 설정·진도 링크가 끊긴다.** 운영 반으로 거른 명단이 상세 화면을 여는 조건까지 결정한다. 이 경로를 복구한 뒤 병합을 권한다.

기준은 `603140ee5`이며 아래 경로는 `src/` 기준이다. 메모리 대역에서 반 상태만 바꾸고, 같은 입력에 기준판 구현을 읽혀 응답과 화면을 대조했다. 세 건 모두 저장한 기록의 삭제나 단건 API의 권한 변경은 관찰되지 않았다.

## 막을 것 1 · 관리자에게 보이는 학생의 학습 설정과 진도가 열리지 않는다

- `lib/adminBranchLearning.ts:53–106`, `lib/math-srs/courseServer.ts:191–212,245–258`, `components/admin/AdminBranchLearning.tsx:27–35,103–106,268–277,382–389`, `app/admin/math-srs/page.tsx:21–40`, `components/math-srs/CourseDashboard.tsx:304–329,625–631,972–988`.
- 전체 관리자가 지점의 자체 반 하나에만 속한 재원생을 조회한다. 반을 비활성화하거나 종강 시각에 도달하면 학생 행은 남고 `classes=[]`, `classId=null`이 된다. «학습 설정»은 여전히 지점·학생 번호를 담은 링크를 만든다. 도착 화면은 운영 반 명단에서만 학생을 찾아 해당 학생을 열지 못한다.
- 비활성화 전후의 실제 명단 처리기 응답을 화면에 넣었다. 기준판은 두 경우 모두 상세·설정 요청이 각 1회다. 현재판은 각 1회에서 0회로 줄고, 지점에 다른 운영 반이 없으면 «등록된 학생이 없습니다»가 뜬다. 같은 관리자의 학생 상세 요청은 반 번호를 넣어도 생략해도 200이고 해당 학생을 돌려준다. 명단에서 종강 반을 빼는 일만으로 이미 제공하는 단건 진입 경로가 막힌다.
- **제안** · 선택 목록은 유지한다. 관리자 학생 목록에서 지정한 학생은 서버가 기존 지점·학생 권한을 확인한 뒤 상세를 복원할 수 있게 한다. 임의 번호와 다른 지점은 계속 거절한다. `__tests__/components/CourseDashboard.test.tsx:563–581`의 명단 밖 학생 차단을 유지하면서, 지점 명부에 남은 학생의 진도 링크를 여는 경우를 추가한다.

## 고칠 것 1 · 오늘 이미 확정한 시험의 검수 링크가 종강 직후 사라진다

- `app/api/tests/daily-review/route.ts:78–106,172–210,302–310`, `components/main/DailyReviewSection.tsx:193–194,216–237,372–374,462–485`, `components/main/MainScreen.tsx:95–98,314–326,345–346`.
- 한국 8월 21일 정오에 A반 3명·B반 2명의 계획과 A반 학생의 당일 확정 시험 1건을 둔다. A반만 `closedAt=현재` 또는 `active=false`로 바꾼 뒤 날짜 생략 및 `?day=2026-08-21`로 다시 읽는다. 현재판은 출석 5명에서 2명으로 줄면서 `todayTests`도 1건에서 0건이 되고 화면에서 해당 시험의 검수 링크가 사라진다. B반 계획이 남아 섹션 자체는 열려 있다. 기준판은 확정 시험 1건과 링크를 유지한다. 다음 날 어제를 조회하면 현재판에서도 다시 보인다.
- **제안** · 새 출제 대상과 이미 만든 시험 조회의 반·학생 범위를 나눈다. 검수 줄은 기존 권한으로 읽고 마지막 운영 반까지 닫혀도 볼 경로를 남긴다. `__tests__/api/dailyReview.test.ts:310–361`은 자정을 넘긴 뒤 어제만 확인하므로 같은 날의 종강 전후도 확인한다.

## 고칠 것 2 · 저장해 둔 반·학생 주소가 권한 오류로 처리된다

- `app/api/classes/route.ts:108–128`, `lib/class/listClasses.ts:30–42`, `hooks/useClassManage.ts:80–109,122–157`, `components/class/ClassManage.tsx:53–56,86,121–125`.
- 자체 반 B의 학생 2명을 볼 수 있는 교사가 `/classes/manage?classId=B&studentId=S`를 저장한다. 다른 반은 운영 중이고 B만 종강하면 기본 목록에서 B가 빠진다. 기존 주소로 돌아가면 «요청한 반을 찾을 수 없거나 접근 권한이 없습니다»가 뜨고 학생·진도 요청이 각 1회에서 0회로 줄어든다. 반 단건과 해당 반 학생 조회는 종강 전후 모두 200이고 학생 2명이 남는다. 기준판에서는 B가 목록에 있어 기존 주소도 열린다.
- **제안** · 주소에 명시한 반이 목록에 없으면 기존 단건 권한을 확인한다. 허용된 종강 반은 선택지에 복원하지 않고 기록을 볼 수 있는 경로로 연결한다. 미소유 반의 거절과 다른 반으로 자동 전환하지 않는 규칙은 유지한다.

## 지난 재현을 같은 입력으로 다시 확인한 결과

| 대상 | 결과 |
|---|---|
| 재검수 2 · 지난 매일 복습 | 8월 21일 확정 뒤 22일 한국 자정 종강 또는 비활성화. 12월 13일에 8월 21일을 조회해 전후 모두 200, 출석 3명, 같은 확정 시험 1건. `app/api/tests/daily-review/route.ts:68–85` |
| 재검수 3 · 에이와 학생 상태 | 수강 1개와 개인·반 시험 각 1건. 종강 시각 도달과 비활성 모두 반 한 줄이 `active=false`로 남았다. 배정·완료는 각각 2건에서 개인 시험 1건으로 감소해 기준판과 일치했다. `lib/eywa/managedStudentStatus.ts:97–115,160–178` |
| 재검수 4 · 온톨로지 학생·반 찾기 | 소유 강사의 선택지가 운영 중 1쌍, 종강 시각 도달·비활성 각 0쌍이다. 기준판은 각 1쌍이었다. 다른 담당·다른 지점 0쌍, 해당 학생의 기존 개별 인가는 유지됐다. `lib/math-ontology/actions/production.server.ts:377–426` |
| 듣기 연습 숙제 | 같은 지점 관리자에게 종강 전후 숙제 상세 2명, 검사표 2명, 학생·회차 리포트 모두 성공. 새 배정에서만 빠지고 다른 지점은 거절됐다. `__tests__/unit/listeningPracticeRuntimeAccess.test.ts:449–499` |
| 관리 학생 단건 | 유효 수강 하나에 종강 시각 도달·비활성을 각각 적용했다. 학생 번호만 준 경우와 반 번호를 함께 준 경우 모두 같은 지점은 허용, 다른 지점은 거절됐다. `lib/ownership.ts:75–89,119–142` |
| 교재 시험지 가져오기 | 종강 반에만 시험지가 있을 때 출처용 반·시험 조회 각 1회, 가져오기 가능. 빈 목록 대역에서는 시험 조회 0회였다. 실제 클라이언트와 메모리 API에서 강사·관리자 모두 일반 선택지 제외, 출처 조회 성공, 잘못된 목적값 400을 확인했다. `__tests__/api/classOwner.test.ts:152–181`, `__tests__/components/TextbookStudioGuards.test.tsx:806–855` |

## 파일별 범위

`git diff 603140ee5`의 29개는 구현 16개와 시험·대역 13개다. 여기에 추적 전인 `lib/class/operationalClass.ts`와 `__tests__/helpers/classScope.ts`를 더해 31개를 검수했다. 개요 수치와 개념 요약은 현재 반 목록에 딸린 집계로 분류했다. 단건 연결이나 확정 시험 가시성이 달라진 곳은 위 세 건에 표시했다.

### 구현 17개

| 파일·줄 | 용도와 영향 |
|---|---|
| `app/api/classes/route.ts:108–128` | 현재 반과 교재 원본 시험지의 목적 구분. 반 관리 주소에 간접 영향. |
| `app/api/dev/unified/overview/route.ts:22` | 개발 화면의 최근 반 및 개요 집계. |
| `app/api/studio/overview/route.ts:14` | 작업실의 최근 반 및 개요 집계. |
| `app/api/tests/daily-review/route.ts:68–105,172–210` | 오늘 출제 후보가 이미 확정한 시험 검수에도 쓰임. 고칠 것 1. |
| `components/textbook/TextbookStudioView.tsx:765–773,1855,3088,3700` | 시험지 가져오기에서만 출처 조회. 배정·재출제는 현재 목록. |
| `lib/adminBranchLearning.ts:53–106,127–171` | 지점 반·필터·학생 소속에서 제외. 학생 행은 남아 상세 연결에 영향. 막을 것 1. |
| `lib/class/listClasses.ts:30–88` | 현재 목록의 정렬·페이지·총수와 출처 예외. 반 관리의 주소 복원에도 쓰임. 고칠 것 2. |
| `lib/class/recentClasses.ts:73–108` | 최근 세 반 외에 반·학생 수도 함께 제한. 현재 개요의 집계에 한정. |
| `lib/classAccess.ts:170–204` | 공통 학생 조건을 함수로 추출. 기존 호출에는 종전 권한을 전달하며 운영 범위의 외부 호출은 개요뿐. |
| `lib/concept-blank/scan/records.ts:538–548` | 직접 SQL은 반 검색에만 적용. 제출 기록 조회는 유지. |
| `lib/concept/adminService.ts:134–147,169–192` | 오늘의 개념 반 표와 해당 반의 학생·진도·시청 요약. |
| `lib/english/listening/runtime/assignments.ts:55–74,170–193` | 새 배정 반·학생 선택지. 지난 과제의 반 이름 표시는 아래 후속 사항. |
| `lib/examPublication/server.ts:321–405` | 배정할 반만 제한. 발행된 시험의 반 이름·채점 집계는 기존 경로. |
| `lib/math-ontology/actions/production.server.ts:377–426` | 학생·반 쌍 선택지. 별도 개별 인가 유지. |
| `lib/math-srs/courseServer.ts:191–212,245–258` | 현재 명단과 학생의 저장 기록 조회에 함께 사용. 관리자 단건 화면이 이 명단에 의존. 막을 것 1. |
| `lib/textbook/client.ts:318,1491–1524` | 기존 시험지 출처 요청에서만 목적값을 전달. |
| `lib/class/operationalClass.ts:3–21` | 신규 목록 조건. 활성이고 종강 시각이 없거나 현재보다 늦은 반. 권한과 AND 결합, SQL은 UTC로 비교. |

### 시험·대역 14개

| 파일·줄 | 용도와 영향 |
|---|---|
| `__tests__/api/adminBranchLearning.test.ts:441–477` | 지점 명단에서 비활성 반 제외·학생 유지. 학습 설정 링크는 미검증. |
| `__tests__/api/classOwner.test.ts:152–181,274–304,431–468` | 교재 출처, 반 정렬·총수와 개념 반 표의 경계. |
| `__tests__/api/conceptBlankScanRecords.test.ts:136–169` | 사진 채점 반 검색과 지난 제출 분리. |
| `__tests__/api/dailyReview.test.ts:310–361` | 오늘 후보·어제 확정 시험 분리. 당일 종강 뒤 검수는 미검증. |
| `__tests__/api/mathExplorerSettingsRoutes.test.ts:437` | 학습 설정 화면의 지점별 명단 조건. |
| `__tests__/api/mathSrsCourseRoutes.test.ts:46–50,86–93` | 학습 명단 대역에서 반 상태 및 중첩 조건 평가. |
| `__tests__/api/mathSrsTeacherBranchScope.test.ts:158` | 다른 지점 명단의 권한 범위와 운영 조건. |
| `__tests__/api/studioWorkspace.test.ts:220–266` | 작업실의 반·학생 수 및 최근 반 조회 조건. |
| `__tests__/api/teachingOverview.test.ts:97–120,172–249` | 개발 화면 개요의 소유·관리자 조건과 집계. |
| `__tests__/components/TextbookStudioGuards.test.tsx:806–855` | 기존 시험지를 가져올 때 출처용 조회 확인. |
| `__tests__/helpers/srsTeacherWorld.ts:52–57,125–148` | 교사 명단 시험 대역에 반 상태와 조건 평가 반영. |
| `__tests__/unit/listeningPracticeRuntimeAccess.test.ts:449–499` | 새 배정 후보와 과거 숙제·검사표·리포트 분리. |
| `__tests__/unit/mathOntologySourceDatabase.test.ts:282–315` | 온톨로지 선택지와 학생별 권한 분리. |
| `__tests__/helpers/classScope.ts:4–37` | 신규 시험 대역. 중첩된 권한·운영 조건과 날짜 비교. |

### 동기화·권한과 분리한 사항

- `git diff --exit-code 603140ee5 -- src/lib/eywa/ src/app/api/integrations/eywa/ src/app/api/branch/classes/route.ts src/lib/ownership.ts prisma`가 통과했다. 직결 명단은 `lib/eywa/transport.ts:145–151`의 `c.is_active and c.closed_at is null`을 그대로 쓴다. 미래 종강일도 직결에서 빠지는 기존 문제와 동기화 위험은 [후속 과제](closed-class-sync-followups-20261213.md)에 남아 있다. 이번 변경으로 추가된 DB 마이그레이션은 없다.
- `lib/classAccess.ts:74–116,170–204,388–401`에서 기존 관리 강사 배정 조건, 학생 단건 및 시험 권한의 판정은 유지된다. 공통 권한과 운영 조건 양쪽의 `OR`가 보존된다.
- 듣기 과제의 기록은 남지만, `components/english/listening/ListeningAssignments.tsx:234–238,538`와 `components/english/listening/practice-teacher/CheckSheetTab.tsx:51–62`는 현재 후보에서 이름을 찾아 «배정한 반» 또는 «반»으로 표시할 수 있다. [후속 과제](closed-class-sync-followups-20261213.md) 106행에 이미 있어 중복 집계하지 않았다.

## 검증 결과

- `npx vitest run --maxWorkers=2 <관련 파일들>`로 [작성자 보고 7절](closed-class-sync-20261213.md)의 52개 파일 839건과 화면 5개 파일 105건, 합계 **57개 파일 944건 통과**. 추가 화면은 `AdminBranchLearning`, `CourseDashboard`, `ClassManageWorkflow`, `DailyReviewSection`, `TeachingMainScreen`이다. 별도 재현은 시험 파일을 읽는 시점에 메모리에서만 주입해 정규 통과 수에서 뺐다.
- `npm run type-check`와 `git diff --check 603140ee5`가 통과했다.
- `npx eslint <변경 파일들>`은 기준판 29개와 현재판의 같은 29개, 신규 포함 현재판 31개에서 모두 종료값 0, 오류 0건, 경고 1건이었다. 기준판 원문과 설정·로컬 규칙을 임시 경로에 두고 동일한 설치 의존성으로 비교했다. 경고는 모두 `components/textbook/TextbookStudioView.tsx:729:6`의 `refreshPublished` 의존성 누락이다.
- 작성자가 전체 검사에서 지목한 `docs/planning/tracks/reports/concept-student-clear-20261006/`의 TypeScript 파일 21개는 모두 기준판과 바이트 단위로 일치했다. ESLint 설정·로컬 규칙과 패키지 파일에도 차이가 없다. 요청대로 변경 파일만 검사해 **전체 오류 275건은 작성자의 집계**이며 독립 재집계하지 않았다.
- 전체 시험·전체 린트·DB 접속·개발 서버·유료 API·커밋·푸시는 하지 않았다. 코드·시험·기존 보고서는 수정하지 않았다.

## 세 곳 재확인

**현재 판정은 맨 위 한 줄과 이 절을 따른다.** 위 본문은 [작성자 보고 8절](closed-class-sync-20261213.md)의 수정 전 기록이다. 앞서 병합을 막았던 관리자 단건 경로가 복구됐고, 당일 확정 시험과 저장 주소의 원래 재현도 통과했다. 남은 두 건은 복수 수강 학생의 검수 링크 누락과 운영 반의 종강 오표시다. 두 경우 모두 원본 기록과 단건 권한은 유지된다.

### 1. 관리자 지점 학습과 SRS 현황 · 해소

`git diff --exit-code 603140ee5 -- <아래 7개 파일>`의 출력이 없고 종료값은 0이다. 경로는 `src/` 기준이다.

- `lib/adminBranchLearning.ts`, `lib/math-srs/courseServer.ts`
- `__tests__/api/adminBranchLearning.test.ts`, `__tests__/api/mathExplorerSettingsRoutes.test.ts`, `__tests__/api/mathSrsCourseRoutes.test.ts`, `__tests__/api/mathSrsTeacherBranchScope.test.ts`, `__tests__/helpers/srsTeacherWorld.ts`

자체 반 하나에만 속한 학생을 운영 중·비활성·종강 시각 도달 상태에서 다시 조회했다. 지점 명부에 학생과 소속 반 한 줄이 모두 남았다. 지점·학생 번호로 연 주소와 반 번호도 넣은 주소를 각각 확인했다. 여섯 경우 모두 명단에 학생이 있고 단건 응답은 200이었다. `CourseDashboard`가 해당 학생의 상세와 설정을 각 1회 요청했다.

### 2. 매일 복습 · 원래 재현 해소, 복수 수강에서 고칠 것 1건

한국 8월 21일 정오, A반 3명·B반 2명, A반 확정 시험 1건으로 다시 확인했다. A반만 비활성화하거나 종강 시각에 도달시키면 날짜 생략·오늘 지정 모두 출석 5명, 새 후보 B반 2명, 같은 시험의 검수 링크 1개다. B반까지 닫으면 후보는 0명이고 복습 영역의 링크는 그대로다. 다음 날 어제 조회도 출석 5명과 같은 링크를 유지했다.

**출석은 반·학생 조합 수다.** `lib/classAccess.ts:303–342`와 `app/api/tests/daily-review/route.ts:102–118,274–284`에서 같은 반·학생 조합을 합친 뒤 반 번호로 두 집합을 나눈다. `lib/daily/planDailyReview.ts:205–236`은 수업 대상인 각 행을 한 번 센다. 두 번 호출해서 같은 수강을 더 세는 경우는 없었다. **실인원 1명이 두 반 모두 수업 대상이면 기준판과 현재판 모두 `attended=2`**다. 고유 학생 수가 필요하다면 별도 기준 변경이 필요하다.

| 한 학생의 당일 조건 | A 종강 후 출석 | 새 후보 |
|---|---:|---|
| A만 계획 또는 보고, B는 수강 중이나 당일 대상 아님 | 1 | 없음 |
| B에 계획·보고가 모두 있거나 같은 B 수강이 중복됨 | 1 | B 한 번 |
| A·B 모두 대상, 계획과 보고가 서로 다른 반에 있는 경우 포함 | 2 | B 한 번 |
| 두 반 모두 대상이나 B 수강만 휴원 | 1 | 없음 |
| 두 반 모두 대상이고 두 반 모두 종강 | 2 | 없음 |

종강 시각 1밀리초 전에는 A가 포함됐고 시각 도달·비활성에서는 빠졌다. A의 기본 문항 수 12도 B의 기준 6에 섞이지 않았다. 계획·보고 조합 10가지를 추가로 확인해 종강한 수강이 새 후보에 들어가는 경우는 없었다.

**고칠 것 1 · 한 학생의 당일 확정 시험 두 건 중 하나가 검수 줄에서 빠진다.**

- `app/api/tests/daily-review/route.ts:179–219,274–298,315–334`, `contracts/test.contract.ts:434–447`, `components/main/DailyReviewSection.tsx:194–199,216–236,462–484`.
- 한 학생이 A·B를 모두 수강하고 두 반에 각각 당일 확정 시험이 있다. 현재 복습 범위는 같고 출제 가능 문항 수는 8, A 기본 12, B 기본 6이다. 종강 전에는 공통 기준 12로 문항 부족에 분류돼 시험 두 건의 검수 링크가 모두 보인다. A만 종강하면 B가 자동 출제 묶음으로 바뀐다. **API의 `todayTests`는 2건인데 검수 줄은 2개에서 1개로 줄었다.** A 시험을 먼저 만들면 B 링크가 사라지고, 순서를 뒤집으면 A 링크가 사라졌다. 기준판은 같은 조건에서 두 링크를 유지했다.
- 응답을 만들 때는 반·학생 조합으로 구분하지만 `todayTests`에 반 번호가 없다. 화면은 학생 번호로만 시험을 하나 골라 자동 묶음에 연결하고 같은 학생의 나머지 시험을 거른다. A 시험만 있을 때 B까지 «모두 출제됨»이 되는 현상 자체는 기준판에서도 재현됐다.
- **제안** · 응답에 반 번호를 전달해 출제 여부는 반·학생 조합으로 판정하고 검수 링크는 시험 번호마다 하나씩 유지한다. 두 시험 생성 순서를 바꾼 경우도 시험에 포함한다.

### 3. 저장 주소 · 접근 복구, 종강 표시에서 고칠 것 1건

기본 목록과 반 단건·학생·진도·계획 처리기를 메모리 화면에 연결했다. 비활성과 종강 시각 도달 모두 B 단건 1회, 학생 2명과 지정 학생 선택 복원, 진도·계획 200, B 선택지 없음이었다. 다른 지점 403·없는 반 404·응답 번호 불일치에서는 학생·진도를 요청하지 않고 A로도 넘어가지 않았다. B → C → B 순으로 주소를 바꾼 뒤 응답을 역순으로 돌려줬다. 마지막 B만 열렸고 늦은 C 거절과 첫 B 성공은 무시됐다.

**고칠 것 2 · 종강하지 않은 반도 «종강한 반»으로 표시한다.**

- `lib/classAccess.ts:22–39,106–116,125–144`, `lib/class/listClasses.ts:36–41`, `hooks/useClassManage.ts:128–152,330–335`, `components/class/ClassManage.tsx:86–91`, `contracts/class.contract.ts:108–123`.
- 관리 연결이 없는 지점 관리자가 직접 소유한 자체 반 B의 `branchId=null`, `active=true`, `closedAt=null`을 유지했다. 지점의 기본 목록은 같은 지점만 찾아 B가 빠진다. 단건은 지점이 비어 있는 소유 반을 허용한다. 반·학생·진도·계획 모두 200이고 지점 등록이나 반 상태가 바뀐 적도 없는데 **«종강한 반 · B»**가 표시됐다. 목록 조회 직후 B가 재개되는 경우에도 같은 표시가 나왔다.
- **제안** · 단건 계약에 상태가 없는 동안에는 «주소로 연 반»처럼 확인된 사실만 표시한다. 종강을 표시하려면 서버에서 실제 상태를 판정해 전달한다. 기존 권한과 기본 선택지 범위는 유지한다.

### 범위 경계와 검증

- `components/main/MainScreen.tsx:93–98,314–326,345–346`은 기준판과 같다. 입력 목록이 빈 경우 작업실에서는 첫 수업 안내가 나오고 단독 화면은 처음 설정으로 이동한다. 둘 다 복습 영역보다 앞선다. 운영 반 0개를 이 빈 목록으로 처리하는 것은 요청대로 지적에서 제외했다.
- `npx vitest run --maxWorkers=2 <관련 파일들>`로 작성자 보고 8절의 26개 파일 443건 통과. 별도 재현은 파일 읽기 시 메모리에만 주입했고 이 수에 더하지 않았다. `npm run type-check`와 `git diff --check 603140ee5`도 통과했다.
- `npx eslint <변경 파일들>`은 기존 25개와 새 소스·대역 2개를 포함한 27개에서 종료값 0, 오류 0건이다. 기존 `components/textbook/TextbookStudioView.tsx:729:6`의 `refreshPublished` 의존성 경고 1건이 남았다. DB와 외부 서비스에 접속하지 않았다.
