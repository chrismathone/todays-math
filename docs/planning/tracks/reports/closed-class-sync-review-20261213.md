막을 것 3 · 고칠 것 8 · 사소 1 · main 병합 보류

# 종강 반 동기화와 반 목록 독립 검수 · 2026-12-13

기준은 `603140ee5`와 검수 시점의 미커밋 변경이다. 추적 파일 34개, 새 소스·시험 4개와 [작성자 보고서](closed-class-sync-20261213.md)를 대조했다. 아래 `lib/`, `app/`, `components/`, `__tests__/`는 `src/` 아래 경로다. 운영 수치와 실제 원본 자료는 재조회하지 않았다.

**현재 반 선택지의 공통 조건은 맞다.** 병합 전에 재개한 반의 예정일, 듣기 연습 숙제 이력, 잠금 이후 학생 퇴원 판정을 고쳐야 한다. 아래 건수에는 이번 변경으로 드러난 기존 문제도 포함했다. 기준 커밋과 차이가 있는 곳을 따로 표시했다.

## 막을 것

### 1. 다시 연 반의 미래 종강일이 첫 적용에서 사라진다

- `lib/eywa/syncClassState.ts:42–50,64–76`, `lib/eywa/runSync.ts:212–221,445–486`, `lib/eywa/managedRelations.ts:225–231,264–286`
- **양쪽에서 재현** · 이미 닫힌 반에 원본 활성, 유효 학생, 마지막 수업일 10월 4일을 입력 → 첫 적용은 `active=true, closedAt=null`이다. 추가 수신 없이 10월 5일 한국 자정에 판정하면 여전히 운영 반이다. 자정 전에 같은 입력을 두 번 적용하면 두 번째에만 `2026-10-04T15:00:00Z`가 복구돼 자정부터 빠진다. 감사 기록은 두 경우 모두 한 건이다. 기준 커밋의 관리 경로는 첫 적용부터 예정일을 저장했다.
- 작성자 보고 70행과 `__tests__/unit/legacySyncActiveClasses.test.ts:261–304`, `__tests__/unit/managedRelations.test.ts:367–417`은 미래 값까지 `null`로 두도록 명시한다. 이 경우 보고 72행의 자정 종료를 보장할 수 없다. `lib/eywa/managedReceiver.ts:139–145`의 정기 확인은 반 자료를 다시 받지 않을 수 있다.
- **제안** · 재개 시 과거 종료값을 해제하면서 이번 원본의 미래 시각은 즉시 저장한다. 재수신이 없어도 자정에 제외되고, 같은 입력을 반복해도 상태와 감사 건수가 같은지 검증한다.

### 2. 지난 듣기 연습 숙제의 학생·검사표·리포트가 사라진다

- `lib/classAccess.ts:52–61,192–215`, `lib/english/listening/practice/runtime.server.ts:115–125`, `lib/english/listening/practice/service.ts:1203–1227,1254–1284,1294–1301,1478–1482,1559–1562`
- **기준 커밋과 대조** · 같은 지점 관리자가 자체 반 두 명에게 숙제를 낸 뒤 반의 `active`만 껐다. 퇴원·전반·권한 변경이 없어도 상세 학생 수와 검사표가 각각 2명 → 0명, 학생 리포트와 회차 리포트가 각각 성공 → 404로 바뀐다. 기준 커밋에서는 모두 유지된다. 숙제 목록 자체는 남는다. 하루 상세와 `lib/english/listening/practice/signals/service.ts:497,577`도 같은 학생 판정을 쓴다.
- 작성자 보고 113·122행에서 확인한 일반 듣기 과제와 음원은 별도 경로다. **제안** · 이력용 학생 조회에는 `classAccessScope`를 쓰되 지점·담당·수강·퇴원·시험 학생과 숙제 대상 검사를 보존한다. 개요 집계와 새 배정 후보에는 운영 조건을 유지한다.

### 3. 잠금 전에 닫혀 있던 반이 다시 열리면 새 명단을 퇴원 처리할 수 있다

- `lib/eywa/runSync.ts:159–176,402–409,427–461,489–511,571–584`
- **메모리에서 실행 순서 재현** · 허용 반 A는 정상, B는 닫혔고 옛 명단에 없다. 원장 기록과 잠금 사이에 다른 실행이 B를 열고 학생의 퇴원 표시를 풀었다 → 옛 실행이 성공하며 B는 열려 있고 학생은 다시 퇴원 처리된다(`withdrawn=1`). 기준 커밋에서도 뒤늦은 퇴원 처리가 있었고 당시에는 B까지 다시 닫았다. 이번 변경의 잠금 재검사가 이 경우를 놓친다.
- `classMembers`만 다시 읽는다. B는 잠금 전 상태와 계획이 같아 501행에서 건너뛰고, 퇴원 처리는 허용 반 전체에 적용한다. 또한 전체 명단은 정상이나 허용 반 중 운영 후보가 0개일 때 10월 5일부터 유효한 유일한 수강을 두고 잠금 사이에 한국 자정을 넘기면 날짜 검사가 한 번도 실행되지 않아 닫힌 채 성공한다.
- **제안** · 잠금 직후 한국 날짜를 한 번 검사하고, 누락·변경 없음·새로 생긴 반까지 허용 범위 전체의 식별자·소유자·연결·활성·종강 시각을 한 번에 대조한다. 달라졌으면 학생·진도 변경 전에 중단하고 새 자료로 계획을 다시 만든다. 현 시험 `__tests__/unit/legacySyncActiveClasses.test.ts:517–530`에 반대 방향의 상태 변경과 빈 후보 사례를 추가한다.

## 고칠 것

### 1. 관리 학생 한 명을 읽을 때 반을 지정했는지에 따라 권한이 달라진다

- `lib/ownership.ts:75–89,119–142`, `lib/classAccess.ts:52–67,167–171`, `app/api/students/[id]/achievement/route.ts:44–57`, `lib/fading/teacherRoutes.ts:164`, `lib/math-srs/courseTeacherRoutes.ts:96`, `lib/math-insight/routes.ts:128`
- **기준 커밋과 대조** · 같은 지점 관리자에게 유효 수강 하나가 있는 관리 학생을 두고 `closedAt=현재`로만 바꿨다. 수강 종료나 퇴원이 반영되기 전인데 학생 번호만 주면 허용 → 403, 같은 반을 명시하면 계속 허용된다. 기준 커밋은 둘 다 허용하며 다른 지점은 두 버전 모두 거절한다.
- **제안** · 단건 읽기의 수강 검색에 이력 권한 범위를 적용한다. 기존 관리 강사의 배정·원본 권한, 실제 수강 종료, 퇴원, 시험 학생 제한은 그대로 둔다. 새 출제·배정 여부는 별도로 검사한다.

### 2. 종강 시각을 생략한 옛 명단을 반복하면 닫은 반을 다음 실행에서 다시 연다

- `lib/eywa/contract.ts:29–35`, `lib/eywa/syncClassState.ts:45–49,52–68`, `__tests__/unit/legacySyncActiveClasses.test.ts:307–324,532–543`
- **재현** · 저장값이 `active=true`이고 종강 시각에 도달했다. 유효 학생이 있으나 `closedAt`을 생략한 동일 HTTP 응답을 같은 시간에 반복 → 첫 실행은 닫고 날짜를 유지한다. 두 번째는 `existing.active=false`라서 날짜를 버리고 다시 연다. 반 수는 0 → 1, 감사 기록은 0 → 1이다. 현 경계 시험은 첫 종료에서 끝난다.
- **제안** · 날짜 생략과 명시적 `null`을 구분한다. 과거에 명단에서 잠깐 빠져 닫힌 반의 복귀는 보존하되, 알려진 실제 종강일의 해제 근거를 정하고 같은 응답을 반복해도 판정이 변하지 않게 한다.

### 3. 끝난 수강이 다시 열린 반의 대표 반 배정에 쓰인다

- `lib/eywa/runSync.ts:197–209,240–248,516–518,541–563`, `lib/eywa/syncPlan.ts:45–53`
- **기존 문제 재현** · 10월 4일 학생 한 명은 A에 계속 다니고 B는 10월 2~3일만 수강했다. 다른 학생 한 명만 B에 현재 수강 중이다. HTTP 계약을 통과한 이 명단으로 B가 정상 재개된다 → 재개 인원은 1명이나 첫 학생의 대표 반도 B로 바뀐다. 명단에는 활성 반의 모든 수강이 남고 가장 최근 시작일이 우선한다. 기준 커밋에서도 같은 오배정이 있었다.
- **제안** · 대표 반을 정할 때 유효 수강을 우선하고, 종료·전반된 수강은 후보에서 뺀다. 휴원생의 재원 유지와 지난 진도 보존은 별도로 처리한다.

### 4. 직결 전송에서 종료 예정일이 있는 휴원생만 명단에서 빠진다

- `lib/eywa/transport.ts:142–164,182–189`, `lib/eywa/runSync.ts:240–248,571–584`, `__tests__/unit/legacySyncActiveClasses.test.ts:412–434`
- **기존 누락이 남음** · 어제 시작한 운영 반 수강을 합성 SQL로 비교했다. 휴원·종료일 없음 1행, 휴원·7일 뒤 종료 0행, 일반·7일 뒤 종료 1행이다. 다른 반에 정상 학생이 있어 전체 명단 검사를 통과하고 이 학생에게 다른 수강이 없으면 → 반은 운영 상태인데 학생은 퇴원 처리된다. 명단 누락과 후속 퇴원 처리를 각각 재현했다. 작성자 보고 73행의 휴원 보호 시험은 종료 예정일이 없다.
- **제안** · 명단 조회에서는 기간 내 휴원생도 전달한다. 재개 인원을 셀 때 휴원을 제외하고, 종료일 유무와 전송 경로를 교차해 퇴원 표시를 검증한다.

### 5. HTTP 수강 시작일이 잘못되어도 재개 인원으로 센다

- `lib/eywa/contract.ts:29–30`, `lib/eywa/runSync.ts:204–209`, `lib/eywa/relationPolicy.ts:15–19,60–72`
- **재현** · 닫힌 반의 유일한 수강 시작일이 빈 문자열 또는 `2026-02-30` → 계약 검증을 통과하고 문자열 비교에서 이미 시작한 수강으로 인정해 1명으로 재개한다. `null`도 오늘로 대체한다.
- **제안** · 문자열이면 실제 달력 날짜인지 검증하고 잘못된 명단의 적용을 중단한다. 옛 계약이 허용하는 `null`은 별도로 의미를 명시하고 시험한다.

### 6. 교재 편집에서 종강 반의 지난 시험지를 가져올 길이 사라진다

- `components/textbook/parts.tsx:1693–1695,1714–1718,1771–1782,1801–1825`, `components/textbook/TextbookStudioView.tsx:765–788,3700–3702`, `lib/textbook/client.ts:1491–1496,1511–1523`, `app/api/tests/route.ts:29–37`
- **화면 대역 재현** · 본인 소유 과거 시험지가 종강한 자체 반에만 있다. «시험지에서 가져오기»에서 운영 반 목록이 비면 → 반 조회 1회, 시험지 조회 0회, «시험지가 없습니다»와 비활성 버튼이 나타난다. 운영 반이 따로 있어도 종강 반을 출처로 고를 수 없다. 시험지 API 자체는 이력 범위를 유지한다.
- **제안** · 원본 시험지 찾기는 권한 있는 시험지 이력에서 시작하고, 교재의 새 배정·재출제 대상에는 운영 반만 제시한다.

### 7. 이미 연 화면에서 종강한 자체 반 번호를 보내면 새 숙제를 만들 수 있다

- `lib/english/listening/practice/service.ts:1100–1115`, `lib/english/listening/practice/runtime.server.ts:99–125`, `lib/classAccess.ts:148–165,218–226,413–444`
- **재현** · 막을 것 2의 종강 뒤 학생 번호로 새 숙제를 요청하면 404, 반 번호로 요청하면 같은 학생 2명에게 생성된다. 기준 커밋에서 반 번호 요청은 이미 허용됐다. 이번 학생 선택 조건으로 두 경로가 갈렸다. 일반 듣기 `lib/english/listening/runtime/assignments.ts:88–106`, 시험 발행 `lib/examPublication/server.ts:198–201,223–225`, 교재 `lib/textbook/server/operationalScope.ts:239–251`도 자체 반의 권한만 확인하는 경로가 있다.
- **제안** · 운영 반 제한을 신규 배정에도 적용할 때 저장 직전에 반 상태를 확인한다. 기존 채점·이력도 쓰는 공통 권한 검사 전체에 일괄 적용하면 안 된다.

### 8. 담당이 해제된 기존 관리 반을 열 때 필수 소유자 값에 null을 보낸다

- `lib/eywa/managedRelations.ts:249–252,269–281`, `prisma/schema.prisma:349–353`, `__tests__/helpers/managedRelationDb.ts:121–133`, `__tests__/unit/managedRelations.test.ts:1118–1125`
- **기존 위험** · 기존 관리 반을 닫고 담당을 비운 뒤 유효 수강으로 재개 → 기존 소유자는 남아 있으나 `upsert.create.userId`에 `null`이 전달되는 것을 호출 인자에서 확인했다. 필수 문자열 계약에 어긋난다. 대역은 기존 행에 `update`만 적용해 통과한다. 실제 Prisma 실행 실패 여부는 DB 접속 없이 확인한 범위를 벗어난다.
- **제안** · 기존 행은 `update`로 처리하고 새 행만 연결된 담당자로 생성한다. 담당 해제와 재개를 함께 시험하고 필수 인자도 검사한다.

## 사소한 것 1 · 지난 듣기 과제의 반 이름이 일반 문구로 바뀐다

- `components/english/listening/ListeningAssignments.tsx:112–124,234–238,538`, `components/english/listening/practice-teacher/CheckSheetTab.tsx:51–62`, `lib/english/listening/runtime/assignments.ts:174–193,219–222`
- **코드 추적** · 과제는 남아도 반 이름을 새 배정용 선택지에서 찾는다. 반이 닫히면 → 일반 듣기 결과에 «배정한 반», 학생이 남은 연습 검사표에는 «반»만 표시된다.
- **제안** · 권한을 확인한 과제 상세에서 반 이름을 함께 반환한다. 선택지에 종강 반을 되살릴 필요는 없다.

## 정상 판정과 이력 확인

- **시각과 수강 경계** · `lib/eywa/transport.ts:155–163,200–203,239–243`은 한국 오늘을 구해 마지막 수업일을 포함하고 `(closed_at + 1)::timestamp AT TIME ZONE 'Asia/Seoul'`로 바꾼다. 10월 4일 종강이면 한국 10월 4일 23시 59분 59.999초까지 운영, 5일 0시부터 제외다. `lib/eywa/sync-contract.ts:12,41–44`와 `lib/eywa/contract.ts:35`의 시각은 이미 변환된 값으로 받아 하루를 더하지 않는다. `lib/class/operationalClass.ts:4–21`의 Prisma·메모리·UTC 저장 시각용 SQL은 모두 종강 시각과 현재 시각이 같으면 제외한다.
- **상태와 인원** · `lib/eywa/syncClassState.ts:11–32,52–76`, `lib/eywa/relationPolicy.ts:60–72`에서 비활성·기한 도달·경과 또는 재개 인원 0명이면 닫힌 반의 기존 시각을 보존한다. 정상 날짜에서 시작 당일·일반 종료 당일을 포함하고 전반 종료 당일, 휴원, 비재원, 시험 학생을 제외한다. 같은 반·학생은 한 번만 센다. 이미 운영 중인 빈 반은 원본 상태가 확인되면 유지한다. 전체 명단이 비거나 수가 다르면 `lib/eywa/runSync.ts:119–126`에서 중단한다.
- **미리보기와 적용** · 허용 목록은 `lib/eywa/runSync.ts:177–222,344–365,434–461`에서 같은 판정 함수를 쓴다. 미리보기의 `classes`는 학생이 있는 동기화 대상 반 수다. 미리보기에는 쓰기가 없고 실제 재개만 같은 트랜잭션에 한 번 기록한다. 잠금 예외는 막을 것 3과 같다. 관리 경로는 `lib/eywa/managedReceiver.ts:168–203,268`에서 잠금·세대 확인 뒤 직렬화 격리 수준의 트랜잭션 안에서 적용한다. `lib/eywa/managedRelations.ts:164–170,196–230`에 낡은 세대 거절과 현재 상태 조회가 있다.

| 작성자 보고 5절의 대상 | 확인한 결과 |
|---|---|
| 개념 백지 채점 | `lib/concept-blank/scan/records.ts:120–145,161–203,344,421,538–574`에서 반 선택만 제한한다. 자체 반 종강 전후 반 선택 1 → 0, 학생 선택·전체·기존 반 번호 조회 각 1 → 1, 요약·상세 모두 성공했다. 관리 수강 종료 후 지점 관리자 요약은 기존 조건이 있다. `__tests__/api/conceptBlankScanRecords.test.ts:736–814`도 통과했다. |
| 지난 시험·발행된 반 이름 | `lib/classAccess.ts:399–409`, `lib/ownership.ts:183–197`, `app/api/tests/library/route.ts:35–59,75–86`에서 기존 시험 권한을 쓴다. 자체 반을 닫아도 시험지 목록 5건과 채점표 3명의 결과·반 이름이 동일했다. `lib/examPublication/server.ts:109–111,368–386`의 발행 내역은 시험에서 반 이름을 가져온다. |
| 관리 반 시험 결과 | `lib/testResults/gradeSheet.ts:57–68,116–142`, `lib/examReport/read.ts:126–136,175–180`, `lib/examPublication/server.ts:328–344,368–386`은 현재 명단으로 학생 행·집계를 만든다. `lib/eywa/managedRelations.ts:501–508`에서 수강이 끝나면 저장 결과가 남아도 행과 집계가 빌 수 있는 기존 제약이다. 과거 성적 전용 조회가 필요하면 권한 확인 후 당시 응시자 기준을 써야 한다. |
| 에이와 결과 피드와 학생 상태 | `lib/eywa/managedTestResults.ts:81–112,166–178`의 일별 결과는 반을 닫고 한 명을 퇴원 처리해도 3행과 지문이 동일했다. `lib/eywa/managedStudentStatus.ts:99–125,147–179`의 학생 상태는 종강 시 반환 반 수가 1 → 0이다. 최근·완료 시험은 반 시험이 빠져 2 → 1이고 개인 시험은 남는다. 이 시험 수 변화는 기준 커밋도 같았다. `lib/eywa/managedStudentRecentTests.ts:112–116`은 받은 시험의 반을 다시 거르지 않는다. |
| 듣기·학생 단건 | 일반 과제 목록·상세와 음원의 기존 범위는 `lib/english/listening/runtime/assignments.ts:170–222`, `lib/english/listening/runtime/database.ts:228–247`에서 유지된다. 연습 숙제와 관리 학생 단건은 위 예외가 있다. 기존 관리 강사의 담당 반 제약과 학생 로그인 조건은 `lib/classAccess.ts:80–112`, `lib/eywa/managedStudentAccess.ts:72–99`에 남아 있다. |
| 교재·이관 | `lib/textbook/server/assignments.ts:66–84`, `lib/textbook/server/operationalScope.ts:204–251`, `lib/textbook/server/reissue.ts:84–90`에서 기존 판본·배정 권한은 유지된다. 관리 반은 원래 운영 여부까지 본다. 원본 시험지 선택은 고칠 것 6에 해당한다. `lib/eywa/managedAccounts.ts:690–694`와 `app/api/admin/users/[id]/route.ts:160–176`은 각각 지점 미지정 소유 반과 전체 소유 반을 세므로 종강 이력도 이관 검사에 남는다. |

## 직접 조회 전수 대조

요청한 `rg 'class\.(findMany|count)|FROM\s+"?class' src`에서 40파일 72행을 찾았다. 시험 26행을 빼면 `findMany` 29, `count` 8, 반 테이블 직접 SQL 7, `class_membership` 2행이다. 대소문자·줄바꿈·스키마명과 `JOIN`까지 넓혀 반 테이블만 남기면 시험 밖 32파일 48곳이다. **운영 조건이 빠진 별도 반 선택 목록은 발견하지 못했다.**

| 분류 | 조회 위치와 쓰임 |
|---|---|
| 운영 조건 또는 그 결과를 쓰는 Prisma 27곳 | `lib/class/listClasses.ts:34,44–80` 6곳, `lib/class/recentClasses.ts:71–81` 2곳, `lib/concept/adminService.ts:137–143` 2곳, `app/api/dev/unified/overview/route.ts:31`, `app/api/studio/overview/route.ts:23`, `app/api/tests/daily-review/route.ts:78,117`(두 번째는 앞에서 고른 반의 담당자), `lib/tests/runAutoDraft.ts:104`, `lib/math-srs/courseServer.ts:194–196`, `lib/math-ontology/actions/production.server.ts:383–386`, `lib/examPublication/server.ts:391`, `lib/english/listening/runtime/assignments.ts:59`, `lib/commercialWorkbooks/server/policy.ts:148`, `lib/adminAccountRelations.ts:151,182,196,302` 3곳, `lib/adminBranchLearning.ts:54`, `lib/learn/bulkStudentAccounts.ts:278`, `app/api/branch/classes/route.ts:14`, `app/dev/ui-wire/page.dev.tsx:39` |
| 조건을 붙이면 안 되는 Prisma 10곳 | 동기화 전 상태 `lib/eywa/runSync.ts:159`, `lib/eywa/managedRelations.ts:206`. 위 이관 검사 2곳, 시험지 보관함 1곳, 에이와 두 피드 2곳, 일반 듣기 과제·음원 2곳. `lib/exam/loadRounds.ts:61`은 소유 학생과 예측 회차 이력용이다. |
| 직접 SQL 7곳 | `lib/concept-blank/scan/records.ts:540–545`는 검색·상한 전에 운영 조건을 적용한다. 같은 파일 570행은 지면의 권한 판정, `lib/textbook/server/operationalScope.ts:216`은 반 단건이다. `lib/classAccess.ts:437`, `lib/learn/bulkStudentAccounts.ts:137`, `lib/math-ontology/actions/authorization.ts:67`, `lib/commercialWorkbooks/server/policy.ts:65`는 행 잠금이다. |
| 추가 조인 4곳 | `lib/concept-blank/scan/issuance.ts:431,435`와 `lib/concept-blank/scan/submissionContext.ts:107,111`은 제출 학생·당시 맥락 확인에 쓰인다. `issuance.ts:368–413,455–488`의 사진 제출 학생 고르기에도 자체 종강 반 이름이 남는 것을 재현했다. 학생 선택과 과거 제출 접근이 이 조회를 공유하므로 신규 후보를 제한한다면 그 분기에서만 처리한다. |

관계 조회 `lib/adminLearningRoster.ts:41–48,99–151`는 학생 행을 유지하며 운영 반만 붙인다. `lib/studio-ai/teaching.ts:26`은 공통 목록을 쓴다. 새 배정에서 반 번호를 직접 보내는 경우는 고칠 것 7에 구분했다.

## 성능과 배포

- **인덱스** · 새 `closedAt IS NULL OR closedAt > 현재` 조건은 로컬 `class`에 붙는다. `prisma/schema.prisma:349–366,385`와 기존 마이그레이션에는 기본 키·원본 반 고유 키·소유자 인덱스가 있고 운영 조건·지점에 맞춘 복합 인덱스는 찾지 못했다. 큰 채점·진도 이력 표에 이 OR가 직접 추가되지는 않았다. `prisma/schema.prisma:759–760,2821,2855`의 진도·관계 인덱스 중 수강은 학생이 선두여서 반만으로 찾을 때 주의가 필요하다. 직결 원본 `lib/eywa/transport.ts:158,162–163`에는 반·수강 날짜 OR가 생긴다. 원본 인덱스·실행 계획은 확인하지 않았다. 데이터가 커지면 지점별 정렬과 테넌트별 수강 조회의 실행 계획을 먼저 확인한다.
- **왕복 수** · 공통 조건은 쿼리를 더 만들지 않는다. `lib/eywa/runSync.ts:491–511`은 기존 일괄 갱신 1회에서 명단 밖 상태가 달라진 반마다 1회로 바뀌었다. 기본 허용 목록은 2개다(`lib/eywa/syncScope.ts:40–51`). `lib/eywa/runSync.ts:485–486`, `lib/eywa/managedRelations.ts:282–286`의 재개 감사 쓰기도 재개 반 수만큼 늘어난다. 규모가 커지면 잠금 뒤 일괄 조회와 조건부 갱신을 유지하며 감사 행을 모아 넣는다.
- **기존 반복 조회** · `lib/english/listening/runtime/assignments.ts:66–76`, `lib/commercialWorkbooks/server/policy.ts:153–165`, `lib/examPublication/server.ts:328–344,396–401`은 반별 학생 조회·집계, `lib/eywa/managedRelations.ts:643–671`은 반별 진도 조회, `lib/math-ontology/actions/production.server.ts:393–406`은 학생별 권한 확인을 한다. 권한과 중복 제거 규칙을 보존해 일괄 조회할 수 있다.
- **DB 변경 없음** · 추적·미추적·스테이징 변경에 Prisma 스키마나 SQL·마이그레이션 파일이 없다. `prisma/migrations/20261003085222_eywa_managed_sync/migration.sql:12–16`에 기존 활성·종강 열이 있고 `prisma/schema.prisma:328–342,358–359`의 기존 필드와 감사 로그 문자열·JSON을 쓴다. `lib/eywa/syncClassState.ts:80–98`의 감사 동작도 기존 자료형이다. 이번 변경으로 DB 선배포나 새 되돌림 하한은 생기지 않는다. 코드만 되돌려도 이미 바뀐 반·학생 상태는 자동 복구되지 않는다.

## 시험과 원상 확인

`npx vitest run --maxWorkers=2`로 관련 파일만 실행했다. 작성자 보고 229–230행의 45파일 726건이 모두 통과했다. 변이 후 원본으로 `__tests__/api/gradingInput.test.ts`, `__tests__/api/testsLibrary.test.ts`, `__tests__/components/TextbookStudioGuards.test.tsx`를 더한 **48파일 824건 모두 통과**했고 `npm run type-check`도 종료값 0이다. `__tests__/unit/`의 `legacySyncActiveClasses`, `managedRelations`, `eywaClassTransport`, `managedRelationPolicy` 네 시험 파일 90건은 UTC·서울·미국 서부 시간대에서 각각 통과했다.

| 한 번에 하나씩 메모리에서 바꾼 조건 | 결과 | 잡아낸 시험 |
|---|---|---|
| `lib/classAccess.ts:61`에서 `operationalClassWhere(now)` 결합을 빼고 권한만 반환 | 5파일 97건 중 **12건 실패**, 85건 통과, 종료값 1 | `__tests__/api/classOwner.test.ts:258`에서 총수 2 → 4, `conceptAdmin.test.ts:195`에서 종강 반 재등장. 실패 수는 반 소유자 1, 개념 2, 관리 권한 4, 작업실 2, 수업 개요 3이다. |
| `lib/eywa/syncClassState.ts:65`의 `currentStudents > 0`을 항상 참으로 변경 | 2파일 85건 중 **13건 실패**, 72건 통과, 종료값 1 | `__tests__/unit/legacySyncActiveClasses.test.ts:354–355` 5건, `managedRelations.test.ts:506–508` 8건. 빈 명단·시작 전·종료·전반 당일·휴원과 관리 경로의 퇴원·시험 학생·비재원을 잡았다. |

두 변이와 별도 재현은 시험 프로세스가 읽는 소스만 메모리에서 바꿨다. 별도 재현은 위 824건에 합산하지 않았다. 잠금은 원장 기록 시점의 상태 변경으로 모사했고 SQL은 합성 자료를 쓰는 메모리 PGlite에서 확인했다. 실제 DB·외부 API·개발 서버·전체 시험은 사용하지 않았다.

검수 전후 `git diff --binary`의 SHA-256은 `df0360bbd1144485b594dec62c67680e50e5ae95032f72a50126ac481002253a`로 동일했다. 기존 미추적 5파일의 개별 해시도 동일하고 `git diff --check`가 통과했다. 새 파일은 이 검수 보고서 한 개다.
