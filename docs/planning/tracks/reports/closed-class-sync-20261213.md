**목록만 고쳤다. 동기화는 기준판 그대로다.** 기준판 직결 명단은 `src/lib/eywa/transport.ts:148`에서 `c.is_active and c.closed_at is null`인 반만 읽는다. 관리 관계도 `src/lib/eywa/managedRelations.ts:186–194,235–247`에서 종강 반을 새로 만들지 않는다.

**기준 커밋 `603140ee5` 대비 작성자 변경은 35개 파일**이다. 구현 22개, 시험·대역 11개, 보고서 2개다. 검수자의 별도 보고서 3개까지 합치면 작업 트리 전체는 38개다.

# 종강 반을 현재 선택 목록에서 제외 · 2026-12-13

- **원인**  JJ1H와 JJ1K는 오늘 수학에서 이미 종강 상태였다. «오늘의 개념»이 반을 조회할 때 권한만 확인해서 표에 남았다.
- **수정**  새로 반을 고를 때 기존 권한 범위 안에서 활성이고 종강 시각에 도달하지 않은 반을 보여 준다. 관리자 지점 학습과 SRS 현황은 기준판 명부를 쓴다. 매일 복습의 기존 시험·출석과 반 관리 저장 주소의 상세 진입을 보존한다. [최종 검수 반영](#8-최종-검수-반영)과 [재확인 반영](#9-재확인-반영)에 결과를 정리했다.
- **남긴 일**  이름에 붙은 날짜는 판정에 쓰지 않는다. 원본의 마지막 수업일과 이름이 다른 한 반은 6절에, 동기화의 기존 위험은 [후속 과제](closed-class-sync-followups-20261213.md)에 정리했다.

[독립 검수](closed-class-sync-review-20261213.md), [재검수](closed-class-sync-rereview-20261213.md), [최종 검수](closed-class-sync-final-review-20261213.md)를 반영했다. 아래 운영 수치는 **앞선 조사**에서 두 연결의 읽기 전용 상태를 확인하고 SELECT로 집계한 값이다. **이번 차수에는 운영 DB와 에이와에 접속하지 않았다.** 동기화를 실행하거나 운영 자료를 수정하지 않았다. 별도 표기가 없는 시각은 UTC다. 줄 번호는 현재 작업 트리를 기준으로 하며 동기화 파일은 기준 커밋과 같다.

## 1. 어느 동기화가 두 반을 가져왔나

**두 반 모두 관리 관계 경로다.** 조사 당시 오늘 수학 103개 중 102개가 에이와의 같은 테넌트에 연결된 관리 반이고 1개는 자체 반이다. 에이와 반이면서 관리 연결이 없는 행은 0개다. JJ1H와 JJ1K는 모두 연결이 켜져 있고 모드는 `active`다.

- 허용 목록은 `src/lib/eywa/syncScope.ts:40–51,59–67`의 두 반(초등M 초5 MS1A, 중등M 초6 MS2A)이다. 조회 환경에서 목록 덮어쓰기는 없었고 두 예시 반은 목록 밖이다. 허용된 두 반에도 관리 연결이 있었다. `runSync.ts:1–7,57–66`은 수동 API·명령행의 공통 진입점이다. `legacyFence.ts:4–32`와 `runSync.ts:106,364,370–375`에서 이미 관리 연결된 테넌트·지점 및 다른 연결·소유자의 반은 쓰기를 막는다.
- 관리 경로는 `src/lib/eywa/managedReceiver.ts:40–47,142–168,169–203,268`에서 알림을 받고 전체 자료의 완전성을 검증한 뒤 잠긴 트랜잭션에서 `applyEywaRelations`를 부른다. `managedRelations.ts:166–194,213–285`에서 에이와 반과 기존 반을 대응시키고 담당자가 연결된 새 반을 만들거나 기존 반을 갱신한다. 신규 반에 담당자가 없을 때의 보류 규칙은 유지했다.
- `prisma/schema.prisma:349–367,396–409,2682–2706,2748–2764`의 반·실행 기록·관리 연결·알림 적용 시각도 대조했다. 허용 목록 방식의 `eywa_sync_run`은 34건이고 마지막은 `2026-09-17 22:30:35.858`(한국 9월 18일 07:30)이다. 관리 연결은 10월 3일 12:43:47.448에 생겼다. 두 반 생성·갱신의 앞뒤 5분 안에 허용 목록 실행은 각각 0건이다.

| 반 | 저장 행 생성 | 생성 직후 같은 연결의 첫 알림 적용 | 저장 행 최종 갱신 | 갱신 직후 같은 연결의 알림 적용(제어 전용 제외) |
|---|---|---|---|---|
| JJ1H | 10-03 13:54:54.766 | 10-03 13:55:52.376 | 10-30 15:00:58.912 | 10-30 15:01:01.142 |
| JJ1K | 10-06 08:14:39.610 | 10-06 08:14:40.944 | 12-09 15:00:18.462 | 12-09 15:00:20.959 |

알림 시각은 경로를 뒷받침하는 정황이다. 마지막 열은 `reconcile`을 제외하고 찾았다. 알림에는 반별 변경 전후 자료가 남지 않으므로 개별 HTTP 응답 전문이나 특정 생성 이벤트까지 확인한 것은 아니다.

## 2. 운영 반 상태와 학생 수

운영 조건은 기존 `GET /api/branch/classes`(`src/app/api/branch/classes/route.ts:14–18`)와 같다. `active = true`이고 `closedAt`이 비었거나 현재보다 늦어야 한다. 종강 시각과 같으면 빠진다. 조사 당시 전체에서 이 조건을 통과한 반은 59개였다. 개인 화면은 여기에 지점과 담당 권한이 적용된다.

| SELECT로 집계한 범위 | 반 수 | `true` · `null` | `false` · 지난 종강일 | `true` · 지난 종강일 | `false` · `null` | 미래 종강일 |
|---|---:|---:|---:|---:|---:|---:|
| 오늘 수학 전체 | 103 | 59 | 44 | 0 | 0 | 0 |
| 저장 이름에 `(~` 포함 | 30 | 1 | 29 | 0 | 0 | 0 |
| 오늘의 개념 인원 0명 | 47 | 3 | 44 | 0 | 0 | 0 |
| 저장 이름에 `(~` 포함 · 오늘의 개념 0명 | 30 | 1 | 29 | 0 | 0 | 0 |
| `Student.classId` 직접 연결 0명 | 35 | 4 | 31 | 0 | 0 | 0 |
| 저장 이름에 `(~` 포함 · 직접 연결 0명 | 17 | 0 | 17 | 0 | 0 | 0 |

- **표 인원**은 `src/lib/concept/adminService.ts:169–185`, `concept/adminBoard.ts:167–170`, `concept/watchSummary.ts:49–51`, `classAccess.ts:152–166,279–301,347–386`의 기준이다. 퇴원 표시가 없는 학생 중 자체 반은 학생의 대표 반으로 센다. 관리 반은 시험용 학생을 빼고 한국 날짜에 유효한 수강 관계를 반·학생별 한 번씩 센다. 휴원은 포함한다. 수강 시작일은 오늘까지, 종료일은 비어 있거나 일반 수강이면 오늘 이상, 전반이면 오늘 초과여야 한다. 이미 종료 처리된 수강은 제외한다.
- **직접 연결**은 `student.class_id`에 남은 모든 행 수다. 퇴원·이전 대표 반도 포함한다. `prisma/schema.prisma:426–437,2837–2856`에서 학생의 필수 대표 반과 실제 수강 관계가 분리돼 있다. 예를 들어 JJ1H는 직접 1명, 표 0명이다. 전체에서 두 기준이 모두 0명인 반은 33개다.
- 종강 44개는 모두 표 인원이 0명이다. 0명만으로 거르면 `내신중등특강(오후)`, `중3 시험대비 특강`, `주말 내신 특강 (~26.09.19)` 세 운영 반도 사라진다. 직접 연결 기준으로는 실제 수강생이 각각 5명, 1명인 `고등M 단체 고1 수토`, `중등M 중2 PS2S-1`까지 빠진다.

## 3. 에이와의 종강 정보와 원본 대조

`src/lib/eywa/sync-contract.ts:12–13,41–54`의 관리 계약은 반마다 `active`와 시각 또는 `null`인 `closedAt`을 받는다. 수강의 `endsOn`은 학생별 날짜다. 원본에서 반의 `classes.closed_at` 자료형은 `date`였고 `enrollments.end_date`는 학생의 수강 종료일이었다.

| 반 | 원본 `is_active` | 원본 `closed_at` | 수강의 마지막 `end_date` | 오늘 수학 `active` | 오늘 수학 `closedAt` 한국 시각 |
|---|---|---|---|---|---|
| 초등M 개별 JJ1H (~26.10.30) | true | 2026-10-30 | 2026-10-18 | false | 2026-10-31 00:00 |
| 초등M 개별 JJ1K (~26.12.09) | true | 2026-12-09 | 2026-12-09 | false | 2026-12-10 00:00 |
| 주말 내신 특강 (~26.09.19) | true | null | 2026-11-28 | true | null |

- **두 예시에는 모두 실제 반 종강일이 있다.** 원본과 대응된 102개 중 31개는 `closed_at`이 있었다. 그중 21개는 `is_active=true`였고 10개는 `false`였다. 31개 전부 저장 시각이 원본 날짜 다음 날 한국 자정과 일치했다. 원본 날짜가 없는 71개 중 4개는 원본 비활성이고 67개는 원본 활성이다. 후자 중 9개는 오늘 수학에서만 닫혀 있다. 원본 수강 정보를 함께 대조한 결과는 4절에 있다.
- 오늘 수학 **저장 이름**에 `(~`가 든 30개 중 원본 종강일이 있는 반은 23개, 없는 반은 7개다. 7개 중 6개는 이미 종강했다. **에이와 이름**으로 다시 세면 41개 중 31개와 10개다. 10개 중 9개는 이미 종강했다. 차이 11개는 원본에만 접미사가 붙은 종강 반이다. 종강 반의 이름은 지금도 갱신하지 않는다.

## 4. 기준판 동기화의 동작과 한계

**허용 목록의 의심 줄은 맞다.** `src/lib/eywa/runSync.ts:376–390`의 388줄은 명단에 있는 허용 반을 `active: true, closedAt: null`로 갱신한다. JJ1H와 JJ1K는 이 경로의 허용 반에 속하지 않고, 저장 행도 이미 닫혀 있었다. 두 반이 보인 원인은 5절의 목록 조회였다.

| 경로 | 기준판의 처리 | 근거 |
|---|---|---|
| 허용 목록의 DB 직결 | 활성이고 원본 종강일이 없는 수학 반만 가져온다. 원본에 종강일이 있으면 미래 날짜라도 빠진다. 수강 종료일이 있는 수강도 빠진다. | `src/lib/eywa/transport.ts:145–151` |
| 허용 목록의 옛 HTTP 명단 | 공급자가 활성 수학 반을 보낸다는 계약에 의존한다. 반의 번호·이름·수강 시작일을 받고 반 상태를 따로 판정하지 않는다. | `docs/planning/tracks/plan-eywa-link.md:54–68`, `src/lib/eywa/transport.ts:86–92`, `contract.ts:20–25` |
| 허용 목록 반영 | 전체가 비거나 합계가 틀리면 중단한다. 허용 반 중 명단에 남은 반은 열며, 빠진 기존 운영 반은 소유자와 관리 연결을 확인해 실행 시각으로 닫는다. | `src/lib/eywa/runSync.ts:109–119,169–193,363–403` |
| 관리 관계 | 활성이고 종강 시각이 비었거나 미래인 반만 운영 반으로 분류한다. 끝난 새 반은 건너뛴다. 끝난 기존 반은 비활성으로 두고 원본 시각, 저장 시각, 현재 시각 순으로 종강 시각을 정한다. 운영 반의 미래 시각도 저장한다. | `src/lib/eywa/managedRelations.ts:186–200,235–247,248–285` |

따라서 동기화의 반 상태 함수, 날짜 계약 변경, 재개 인원 조건, 감사 기록과 추가 잠금 검사는 모두 걷어냈다. 명단의 일시 누락, 미래 종강일, 수강 종료 예정과 동시 실행 문제는 [후속 과제](closed-class-sync-followups-20261213.md)로 남겼다.

### 앞선 조사에서 본 원본과 저장 상태의 차이

한국 시각 03:12에 대조한 종강 반 44개 중 원본 비활성이 14개, 활성·종강일 경과가 21개였다. 나머지 9개는 원본 활성·종강일 없음으로 조회됐고 모두 담당 계정이 연결돼 있었다. 9개의 당시 수강 현황은 다음과 같다.

| 오늘 수학의 반 이름 | 에이와 유효 수강생 | 원본 수강 종료일 최댓값 |
|---|---:|---|
| `고등M 개별 BS4F 토 (~26.09.23)` | 0명 | 2026-09-22 |
| `고등M 고1 BS4F 수 (~26.09.23)` | 0명 | 2026-09-23 |
| `고등내신특강(목) (~26.10.01)` | 0명 | 2026-10-01 |
| `기말고사 주말내신특강` | 0명 | 2026-11-29 |
| `내신중등특강(9/5) (~26.10.03)` | 0명 | 2026-10-03 |
| `내신중등특강(오전) (~26.09.19)` | 0명 | 2026-09-19 |
| `주말내신특강(중3) (~26.09.19)` | 0명 | 2026-09-19 |
| `초등 개별M MS2A-1` | 0명 | 2026-12-11 |
| `평일내신특강` | 0명 | 2026-12-03 |

인원은 시험용 학생과 휴원을 제외한 재원생 중 한국 날짜에 수강 중인 학생을 중복 없이 세었다. 반의 종강일과 학생 수강 종료일은 다르다. 이 9개가 당시 원본 상태 그대로 관리 관계의 전체 자료에 실리면 기준판도 운영 반으로 처리할 수 있다. 실제 전송 본문과 다음 실행 결과는 확인하지 않았다. 제어 정보만 갱신할 때는 반 상태를 다시 적용하지 않는다(`src/lib/eywa/managedReceiver.ts:139–145`).

## 5. 반을 고르는 목록과 이력 조회

기준판 `src/lib/classAccess.ts:57–64,74–116`에서 관리 강사의 배정 반에는 이미 상태 검사가 있었다. 지점 관리자·전체 관리자·자체 반 소유자의 범위에는 이 검사가 없었다. «오늘의 개념»이 이 권한 범위로 표와 요약을 만들어 종강 반까지 보여 줬다.

`src/lib/class/operationalClass.ts:3–17`의 `operationalClassWhere(now)`를 **목록 조회에만** 적용한다. 권한이 필요한 목록에서는 `operationalClassListWhere`가 권한과 운영 조건을 `AND`로 묶어 각 조건의 `OR`를 보존한다. 직접 SQL을 쓰는 사진 채점은 같은 모듈 19–21줄의 대응 조건을 사용한다. 아래 경로는 `src/` 기준이다.

| 화면·API | 바뀐 범위 | 근거 |
|---|---|---|
| 오늘의 개념 반 표 | 권한을 가진 운영 반으로 표·요약·학생·진도 조회를 시작한다. | `components/unified/ConceptView.tsx:138,465–473,612–613`, `app/api/concept/route.ts:16–20`, `lib/concept/adminService.ts:134–145,169–192` |
| 수업·학생 관리와 교사 작업실 초기 목록 | `/api/classes`의 기본 조회와 수업 초기 목록에서 정렬·총수·페이지 계산 전에 적용한다. 저장한 주소의 반은 목록에 없으면 단건으로 권한을 확인한다. | `app/api/classes/route.ts:108–128`, `lib/class/listClasses.ts:30–88`, `lib/studio-ai/teaching.ts:26`, `hooks/useClassManage.ts:27–34,128–152` |
| 메인·처음 설정·문제 바구니·시험지 만들기·교재 배정과 재출제 | 기존 `/api/classes` 선택창이 기본 조회를 사용한다. | `lib/class/classApi.ts:66–71`, `lib/main/loadMainDashboard.ts:90`, `components/onboarding/OnboardingForm.tsx:64`, `components/problem/BasketPanel.tsx:66`, `components/test/useGenerateSetup.ts:139`, `components/textbook/TextbookStudioView.tsx:1855,3088` |
| 작업실 개요·개발 화면 개요 | 반 수, 수강 관계에 따른 학생 수, 최근 세 반을 같은 시각 기준으로 구한다. | `app/api/studio/overview/route.ts:14`, `app/api/dev/unified/overview/route.ts:22`, `lib/class/recentClasses.ts:73–108` |
| 매일 복습 | 한국 날짜로 오늘인 경우에만 새 출제 대상과 수업 없는 반을 제한한다. 당일·과거의 출석과 이미 만든 시험은 기존 권한으로 읽는다. | `app/api/tests/daily-review/route.ts:71–118,185–222,277–286,317–336` |
| 시험지 반 배정 | 새 배정 후보만 제한한다. 이미 발행한 시험과 채점 집계는 기존 조회를 쓴다. | `lib/examPublication/server.ts:321–390,392–405` |
| 영어듣기·듣기 연습 | 새 배정의 반·학생 선택지에 적용한다. 기존 과제와 연습 이력은 종전 권한을 쓴다. | `lib/english/listening/runtime/assignments.ts:55–74,170–193`, `components/english/listening/practice-teacher/source.ts:332–334` |
| 개념 백지 사진 채점 | 반 검색에서 정렬·개수 제한 전에 거른다. 이미 제출한 기록은 유지한다. | `lib/concept-blank/scan/records.ts:528–548` |
| 수학 온톨로지 «학생·반 찾기» | 학생·반 선택지에만 운영 조건을 더하고 지점과 학생별 권한을 유지한다. | `lib/math-ontology/actions/production.server.ts:377–426`, `components/math-ontology/OntologyWorkspace.tsx:61–65,143–147` |

### 기준판을 유지한 명부와 단건 조회

- **관리자 지점 학습·SRS 현황**  `lib/adminBranchLearning.ts:53–97`과 `lib/math-srs/courseServer.ts:190–210`은 명부와 상세 진입에 쓰인다. 별도의 운영 반 제한을 걷어내고 지점·학생 권한은 기준판 그대로 뒀다.
- **지점 계정**  `app/api/branch/classes/route.ts:13–18`은 원래부터 같은 지점에서 활성이고 종강일이 없거나 미래인 반만 조회했다. 해당 라우트는 기준판 그대로다.
- **에이와 학생 단건 상태**  `app/api/integrations/eywa/v2/students/[sourceStudentId]/route.ts:13–23`과 `lib/eywa/managedStudentStatus.ts:97–115,160–178`을 기준판과 대조했다. 종강한 수강 반도 응답에 남고 `active=false`로 표시된다. 현재 수강과 시험 집계는 기존 규칙을 따른다.

### 단건과 지난 기록

- **공통 권한**  `lib/classAccess.ts:42–149,170–205,388–401`의 반 권한·학생 권한·시험 권한에 새 운영 조건을 넣지 않았다. 기존 학생 조건을 `studentsInClassScopeWhere`로 분리해 개요에서만 운영 범위를 넘긴다. 관리 학생은 같은 수강 행에서 권한과 수강 조건을 모두 확인한다. `lib/ownership.ts:56–145`의 학생 번호만 쓰는 조회와 반 번호를 지정한 조회는 이전과 같은 범위다.
- **듣기 연습**  `lib/english/listening/practice/runtime.server.ts:115–125`와 `practice/service.ts:1203–1227,1254–1301,1559–1562`는 수정하지 않았다. 종강으로 학생·검사표·학생별 리포트·회차 리포트가 사라지지 않는다. 다른 지점, 수강 종료·퇴원, 시험용 학생에 관한 기존 제한은 유지한다.
- **교재 «시험지에서 가져오기»**  이 출처 선택에만 `/api/classes?purpose=test-source`를 사용한다. 같은 세션의 기존 반 권한·정렬·페이지를 유지한다. `lib/textbook/client.ts:318,1491–1524`, `components/textbook/TextbookStudioView.tsx:765–773,3700` 및 `app/api/tests/route.ts:21–51`에서 출처와 시험지를 읽는다. 다른 목적값은 검증에서 거절한다. 화면 모양이나 문구는 바꾸지 않았다.
- **그 밖의 경로**  공통 권한에 의존하는 기존 시험·학생 단건·음원·학습 이력과 자동 초안, 계정 생성·일괄 발급, 관리자 계정 관계, 시중교재 권한, 개발용 예시의 조회·쓰기는 기준 커밋 동작을 유지한다. 오래 연 화면에서 이미 확보한 반 번호로 새 과제를 저장하는 문제는 후속 과제 7로 남겼다.

## 6. 운영 데이터 목록과 후속 판단

앞선 조사에서 JJ1H·JJ1K를 포함한 35개는 원본도 비활성이거나 종강일이 지났고 이미 닫혀 있었다. 나머지 9개는 4절에 따로 표시했다. 이번 목록 변경에 필요한 운영 행 정정은 없다. 이름이나 과거 수강 종료일만으로 종강을 확정하지 않았다.

표는 저장 이름에 `(~`가 있거나 표 인원 또는 직접 연결이 0명인 반의 합집합 49개다. 종강 44개가 여기에 모두 포함된다. 인원 단위는 명이고 `Z`는 UTC다. 마지막 두 열은 같은 원본 반을 연결해 읽은 값이다.

| 오늘 수학 반 이름 | `active` | `closedAt` | 표 인원 | 직접 연결 | 원본 `is_active` | 원본 `closed_at` |
|---|---|---|---:|---:|---|---|
| `[특강] 고등개별 (~26.08.27)` | false | 2026-08-27T15:00:00.000Z | 0 | 0 | true | 2026-08-27 |
| `[특강]중2-2 문제 풀이반 (~26.08.27)` | false | 2026-08-27T15:00:00.000Z | 0 | 0 | true | 2026-08-27 |
| `[특강]중3-2 개념 완성반 (~26.09.10)` | false | 2026-09-10T15:00:00.000Z | 0 | 0 | true | 2026-09-10 |
| `고3 공통과목 (토) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 6 | false | 2026-07-15 |
| `고3 선택과목 (목) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 0 | false | 2026-07-15 |
| `고등M 개별 BS4F 토 (~26.09.23)` | false | 2026-09-23T15:00:00.000Z | 0 | 0 | true | null |
| `고등M 고1 BS4A (~26.08.03)` | false | 2026-08-03T15:00:00.000Z | 0 | 2 | true | 2026-08-03 |
| `고등M 고1 BS4F 수 (~26.09.23)` | false | 2026-09-23T15:00:00.000Z | 0 | 2 | true | null |
| `고등M 단체 고1 수토` | true | null | 5 | 0 | true | null |
| `고등M_일 개별진도` | false | 2026-09-27T15:00:00.000Z | 0 | 0 | true | 2026-09-27 |
| `고등내신특강(목) (~26.10.01)` | false | 2026-10-01T15:00:00.000Z | 0 | 0 | true | null |
| `공통수학 1등급 (토) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 5 | false | 2026-07-15 |
| `공통수학 실력 (화) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 6 | false | 2026-07-15 |
| `공통수학 심화 (월) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 8 | false | 2026-07-15 |
| `기말고사 주말내신특강` | false | 2026-11-28T15:00:00.000Z | 0 | 0 | true | null |
| `기하 (목) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 0 | false | 2026-07-15 |
| `내신주말특강(일)` | false | 2026-11-07T15:00:00.000Z | 0 | 0 | true | 2026-11-07 |
| `내신중등특강(9/5) (~26.10.03)` | false | 2026-10-03T15:00:00.000Z | 0 | 0 | true | null |
| `내신중등특강(오전) (~26.09.19)` | false | 2026-09-19T15:00:00.000Z | 0 | 0 | true | null |
| `내신중등특강(오후)` | true | null | 0 | 0 | true | null |
| `대수 1등급 (토) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 8 | false | 2026-07-15 |
| `대수 실력 (금) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 6 | false | 2026-07-15 |
| `미적분 1등급 (토) (~26.07.15)` | false | 2026-07-15T15:00:00.000Z | 0 | 2 | false | 2026-07-15 |
| `보강 · 김은정` | false | 2026-10-04T07:51:52.796Z | 0 | 0 | false | null |
| `보강 · 유형숙` | false | 2026-10-04T07:51:52.796Z | 0 | 0 | false | null |
| `보강 · 이수진` | false | 2026-10-04T07:51:52.796Z | 0 | 0 | false | null |
| `보강 · 허주연` | false | 2026-10-04T07:51:52.796Z | 0 | 0 | false | null |
| `주말 내신 특강 (~26.09.19)` | true | null | 0 | 2 | true | null |
| `주말내신특강(중3) (~26.09.19)` | false | 2026-09-19T15:00:00.000Z | 0 | 0 | true | null |
| `중3 시험대비 특강` | true | null | 0 | 0 | true | null |
| `중간고사 대비 주말보강(중등) (~26.09.19)` | false | 2026-09-19T15:00:00.000Z | 0 | 0 | true | 2026-09-19 |
| `중등M 개별 BS3G` | false | 2026-12-08T15:00:00.000Z | 0 | 4 | true | 2026-12-08 |
| `중등M 개별 BS3Q` | false | 2026-12-09T15:00:00.000Z | 0 | 0 | true | 2026-12-09 |
| `중등M 개별 JJ2L (~26.10.30)` | false | 2026-10-30T15:00:00.000Z | 0 | 4 | true | 2026-10-30 |
| `중등M 개별 JJ3L` | false | 2026-12-09T15:00:00.000Z | 0 | 0 | true | 2026-12-09 |
| `중등M 개별 JJ3M (~26.08.05)` | false | 2026-08-05T15:00:00.000Z | 0 | 0 | true | 2026-08-05 |
| `중등M 중1 EL2T 화금 (~26.10.21)` | false | 2026-10-21T15:00:00.000Z | 0 | 0 | true | 2026-10-21 |
| `중등M 중2 JJ3E (~26.09.30)` | false | 2026-09-30T15:00:00.000Z | 0 | 0 | true | 2026-09-30 |
| `중등M 중2 PS2S-1` | true | null | 1 | 0 | true | null |
| `중등M 중3 BS2O (~26.09.22)` | false | 2026-09-22T15:00:00.000Z | 0 | 0 | true | 2026-09-22 |
| `중등M 중3 BS3S (~26.08.03)` | false | 2026-08-03T15:00:00.000Z | 0 | 0 | false | 2026-08-03 |
| `초등 개별M MS2A-1` | false | 2026-12-11T15:00:00.000Z | 0 | 0 | true | null |
| `초등M 개별 JJ1H (~26.10.30)` | false | 2026-10-30T15:00:00.000Z | 0 | 1 | true | 2026-10-30 |
| `초등M 개별 JJ1K (~26.12.09)` | false | 2026-12-09T15:00:00.000Z | 0 | 0 | true | 2026-12-09 |
| `초등M 개별 JJ2L` | false | 2026-12-09T15:00:00.000Z | 0 | 0 | true | 2026-12-09 |
| `초등M 초5 개별BS2C` | false | 2026-10-19T15:00:00.000Z | 0 | 0 | true | 2026-10-19 |
| `초등M 초6 BS2P` | false | 2026-11-30T15:00:00.000Z | 0 | 0 | true | 2026-11-30 |
| `초등M 초6 JJ2B (~26.10.19)` | false | 2026-10-19T15:00:00.000Z | 0 | 1 | true | 2026-10-19 |
| `평일내신특강` | false | 2026-12-03T15:00:00.000Z | 0 | 0 | true | null |

### 조사 당시 운영 반 중 이름에만 날짜가 남은 한 반

`주말 내신 특강 (~26.09.19)`은 표에서 0명, 직접 연결 2명이다. 에이와의 수강 종료일 최댓값이 11월 28일로 접미사보다 늦다. 수강 종료일만으로 마지막 수업일은 확정할 수 없다. **결정 전에는 현행 `true/null`을 유지**한다. 실제 종강이 확인되면 원본에 마지막 수업일을 명시하고 오늘 수학이 `active=false`와 그 다음 날 한국 자정을 받는지 확인하면 된다. 이번 작업에서 값은 바꾸지 않았다.

| 리드 선택지 | 장점 | 위험·비용 |
|---|---|---|
| 원본의 반 종강일을 확인·정정한 뒤 동기화 (권장) | 실제 수업일 기준으로 양쪽 상태가 맞는다. | 확인 전까지 이 반이 운영 목록에 남는다. |
| 접미사를 검토 대상으로만 모아 담당자 확인을 거쳐 반별로 처리 | 재사용한 반이나 틀린 날짜를 사람이 가려낸다. | 새 누락을 계속 찾아야 하고 한쪽만 고치면 원본과 상태가 달라진다. |
| 미채택 · 이름 끝에 붙은 `(~YY.MM.DD)` 중 유효한 지난 날짜를 자동 처리 | 상태 입력 누락이 많을 때 수작업을 줄인다. | 연도·한국 날짜 경계, 연장·재개·과거 이름, 표기 변형으로 오탐·누락이 생긴다. 원본과 이름이 어긋나면 유효 수강이 복구된 반을 다시 닫아 수강·담당·진도에 영향을 줄 수 있다. |

이번 변경에는 이름 해석을 넣지 않았다. 이름이 날짜처럼 보여도 날짜 필드가 없고 활성인 반을 유지하는 시험을 포함했다.

## 7. 변경 파일과 검증

기준판과 대조한 소스·시험은 기존 파일 31개와 신규 파일 2개로 총 33개다. 작성자 보고서 2개를 더하면 35개다. 8절의 29개에서 재확인으로 반 단건 라우트, 두 계약, 복습 로더·화면·화면 시험까지 6개가 변경 범위에 더해졌다. 검수 보고서 세 개는 수정하지 않았다.

### 기준판 일치 확인

- `git diff --exit-code 603140ee5 -- src/lib/eywa/ src/app/api/integrations/eywa/ src/app/api/branch/classes/route.ts`에 차이가 없다. `runSync.ts`, `managedRelations.ts`, `transport.ts`, `contract.ts`, `syncPlan.ts`, `managedStudentStatus.ts`와 학생 단건 라우트가 모두 기준판과 같다.
- `src/__tests__/unit/{legacySyncActiveClasses,managedRelations,managedStudentStatus}.test.ts`와 `src/__tests__/helpers/managedRelationDb.ts`도 기준판과 같다. `syncClassState.ts`, `eywaClassTransport.test.ts`, 목록 모듈 안의 동기화 판정 함수는 남아 있지 않다.

### 작성자가 바꾼 파일

| 용도 | 파일 |
|---|---|
| 운영 반 조건 | `src/lib/class/operationalClass.ts` |
| 반 목록·작업실과 학생 범위 | `src/lib/class/{listClasses,recentClasses}.ts`, `src/lib/classAccess.ts`, `src/app/api/{classes,studio/overview,dev/unified/overview}/route.ts` |
| 오늘의 개념·사진 채점·매일 복습 | `src/lib/concept/adminService.ts`, `src/lib/concept-blank/scan/records.ts`, `src/app/api/tests/daily-review/route.ts` |
| 매일 복습의 검수 링크 | `src/contracts/test.contract.ts`, `src/lib/main/loadDailyReview.ts`, `src/components/main/DailyReviewSection.tsx` |
| 반 단건의 운영 상태 | `src/contracts/class.contract.ts`, `src/app/api/classes/[id]/route.ts` |
| 수학 온톨로지·반 관리 저장 주소 | `src/lib/math-ontology/actions/production.server.ts`, `src/hooks/useClassManage.ts`, `src/components/class/ClassManage.tsx` |
| 배정과 교재의 지난 시험지 | `src/lib/examPublication/server.ts`, `src/lib/english/listening/runtime/assignments.ts`, `src/lib/textbook/client.ts`, `src/components/textbook/TextbookStudioView.tsx` |
| 듣기·학생 단건·온톨로지 시험 | `src/__tests__/unit/{listeningPracticeRuntimeAccess,mathOntologySourceDatabase}.test.ts` |
| 목록·이력 시험 | `src/__tests__/api/{classOwner,conceptBlankScanRecords,dailyReview,studioWorkspace,teachingOverview}.test.ts`, `src/__tests__/components/{ClassManageWorkflow,DailyReviewSection,TextbookStudioGuards}.test.tsx` |
| 시험 대역 | `src/__tests__/helpers/classScope.ts` |
| 작성자 보고 | `docs/planning/tracks/reports/closed-class-sync-20261213.md`, `docs/planning/tracks/reports/closed-class-sync-followups-20261213.md` |

### 실패를 먼저 확인한 시험과 수정 후 결과

| 시험 | 수정 전 실패(RED) | 수정 후 통과(GREEN) |
|---|---|---|
| 매일 복습 | 재검수 작업본에서 반을 비활성화하거나 종강 시각이 되면 어제 출석이 3명에서 0명으로 줄고 확정 시험을 못 찾았다. | 한국 자정에 두 조건을 각각 재현했다. 기본 조회와 오늘 날짜 지정에서 종강 반이 빠지고, 어제 조회에는 확정 시험 1건과 출석 3명이 그대로 남는다. `dailyReview.test.ts:311–326,424–461` |
| 수학 온톨로지 | 종강 시각과 같아도 «학생·반 찾기»에 한 쌍이 남았다. | 종강 1밀리초 전에는 보이고 종강 시각부터 제외한다. 비활성 반도 제외한다. 단건 접근과 다른 지점·다른 담당자 제한은 유지한다. `mathOntologySourceDatabase.test.ts:282–315` |
| 오늘의 개념·반 선택지 | 기준 커밋에서 종강 반이 표와 총수에 포함됐다. 검수 작업본은 이력까지 목록과 함께 가렸다. | 운영 반만 정렬·집계하고 종강 시각과 같으면 제외한다. 미래 종강의 빈 반, 이름에 날짜가 붙은 운영 반은 유지한다. 사진 채점의 종강 반 검색은 제외하고 지난 제출 기록은 읽는다. `classOwner.test.ts:325–355,482–519`, `conceptBlankScanRecords.test.ts:136–169` |
| 듣기·학생 단건 | 같은 지점 관리자에게 지난 숙제의 학생 2명이 0명으로 바뀌고 관리 학생의 번호만 지정하면 접근이 거절됐다. | 듣기 새 배정에서 종강 반을 빼고 기존 배정·숙제 상세·검사표·학생과 회차 리포트는 조회한다. 관리 학생 단건은 반 지정 유무와 무관하게 같은 지점에서만 허용한다. `listeningPracticeRuntimeAccess.test.ts:449–499` |
| 교재 출처·발행 시험 | 운영 반 목록만 불러 종강 반의 과거 시험지를 선택하지 못했다. | 화면에서 출처용 조회만 요청한다. 실제 교재 클라이언트와 메모리 API를 연결해 일반 강사와 관리자가 권한 안에서 종강 반의 발행 시험지를 불러오며 기본 배정 후보에는 그 반이 없는지 확인했다. `TextbookStudioGuards.test.tsx:806–855`, `classOwner.test.ts:203–232` |

### 최종 검수 전 실행 결과

- **이전 작업본의 관련 시험 52개 파일 839건 통과**. DB 접속 환경변수를 비우고 메모리 대역과 합성 자료로 `node_modules/.bin/vitest run --maxWorkers=2 --silent --reporter=dot`에 아래 파일만 지정했다. 목록에는 `.test.ts` 또는 `.test.tsx`를 뺀 이름을 적었다.
- 매일 복습과 온톨로지에서 당시 추가한 3건은 수정 전 모두 실패했다. 수정 후 해당 두 파일 39건이 통과했다. 추가한 3건은 `UTC`, `Asia/Seoul`, `America/Los_Angeles`에서도 각각 통과했다. 반복 실행은 839건에 더하지 않았다.
- 에이와 학생 상태의 별도 합성 재현 2건도 통과했다. 종강 시각 도달과 비활성 각각에서 수강 반 한 줄이 `active=false`로 남았다. 개인 시험과 반 시험을 각 한 건씩 둔 경우 배정·완료가 각각 2건에서 개인 시험 1건으로 바뀌었다. 이 검증에 쓴 임시 시험은 제거했고 위 집계에 포함하지 않았다.
- `npm run type-check`와 `git diff --check 603140ee5`는 통과했다.
- **`npm run lint`는 종료값 1로 실패했다.** 오류 275건은 모두 기준판과 동일한 `docs/planning/tracks/reports/concept-student-clear-20261006/` 아래 기존 자료 21개 파일에서 나왔다. 전체 경고는 116건이다. 당시 변경한 소스·시험 31개에 한정한 ESLint는 종료값 0으로 오류가 없었다. 유일한 경고는 `TextbookStudioView.tsx:729`의 `refreshPublished` 의존성으로, 기준판 원문을 ESLint에 넣어 같은 줄의 같은 경고를 확인했다.
- 전체 시험·개발 서버·운영 DB 접속·실제 동기화·유료 API 호출·커밋·푸시는 하지 않았다. 배포 뒤 실제 화면 확인은 이번 범위에 포함하지 않았다.

| 위치 | 파일 수 | 시험 |
|---|---:|---|
| `src/__tests__/api/` | 31 | `adminAccountRelations` · `adminBranchLearning` · `autoDraftCron` · `autoDraftRunLink` · `branchAccountsRead` · `bulkStudentAccounts` · `classOwnerOverview` · `classOwner` · `class` · `conceptAdmin` · `conceptBlankScanRecords` · `dailyReview` · `examPublications` · `eywaSync` · `fadingTeacherRoutes` · `gradingInput` · `managedActivation` · `managedClassAccess` · `managedStudentSession` · `mathExplorerSettingsRoutes` · `mathExplorersTeacherRoutes` · `mathInsightRoutes` · `mathInsightV2Routes` · `mathSrsCourseRoutes` · `mathSrsTeacherBranchScope` · `studentAccountAuthorization` · `studentLearningMenusManagement` · `studentPlanWritersClosed` · `studioWorkspace` · `teachingOverview` · `testsLibrary` |
| `src/__tests__/unit/` | 20 | `classListPagination` · `commercialWorkbookPolicy` · `eywaClient` · `eywaContract` · `eywaReceiverControlOnly` · `eywaSyncPlan` · `eywaSyncScope` · `kstDate` · `legacySyncActiveClasses` · `listeningPracticeRuntimeAccess` · `managedRelationPolicy` · `managedRelations` · `managedStudentStatus` · `managedTestResults` · `mathOntologyOperationsReviewProjection` · `mathOntologySourceDatabase` · `mathSrsCourseServer` · `operationalRosterSummary` · `textbookBookStatus` · `textbookEditorState` |
| `src/__tests__/components/` | 1 | `TextbookStudioGuards` |

## 8. 최종 검수 반영

[최종 검수](closed-class-sync-final-review-20261213.md)의 세 경로만 고쳤다. 아래 경로는 `src/` 기준이다. 이 차수에서 구현 2개와 시험·대역 5개를 기준판으로 복원하고, 구현 3개와 시험 2개 및 이 문서를 수정했다.

### 막을 것 1 · 관리자 지점 학습과 SRS 현황

- **복원**  `lib/adminBranchLearning.ts:53–97`과 `lib/math-srs/courseServer.ts:190–210`에 추가했던 운영 조건을 걷어냈다. 학생이 종강한 자체 반에만 속해도 지점 명부에서 소속 반을 확인하고 학습 설정과 진도를 열 수 있다. 다른 지점, 권한 밖 학생, 기존 관리 수강 조건은 기준판대로다.
- **기준판 대조**  위 구현 2개와 `__tests__/api/{adminBranchLearning,mathExplorerSettingsRoutes,mathSrsCourseRoutes,mathSrsTeacherBranchScope}.test.ts`, `__tests__/helpers/srsTeacherWorld.ts`를 `603140ee5`와 일치시켰다. `components/admin/AdminBranchLearning.tsx`, `app/admin/math-srs/page.tsx`, `components/math-srs/CourseDashboard.tsx`와 해당 화면 시험도 기준판 그대로다.
- **검증**  시험·대역을 먼저 복원하니 4개 파일에서 7건이 실패했다. 구현 복원 뒤 화면 시험까지 6개 파일 112건이 통과했다. 별도 메모리 재현에서는 운영·비활성·종강 시각 도달 세 경우 모두 학생에게 소속 반이 남았다. 지점·학생 번호만 지정한 주소와 반 번호도 지정한 주소 모두 같은 학생의 상세·설정 응답이 200이었고, 현황 화면이 상세와 설정을 각각 한 번씩 요청했다.

### 고칠 것 1 · 당일 종강 전후의 매일 복습

- **재현**  한국 8월 21일 정오에 계획이 있는 A반 3명과 B반 2명, A반 학생의 당일 확정 시험 1건을 뒀다. A반의 `active=false` 또는 `closedAt=현재`를 각각 적용하니 수정 전에는 출석이 5명에서 2명으로 줄었다. 검수에서 지적한 대로 같은 범위가 `todayTests`에도 쓰였다.
- **수정**  `app/api/tests/daily-review/route.ts:71–118,185–222,227–286,317–336`에서 기존 반·학생 권한으로 출석과 만든 시험을 읽는다. 오늘 새로 낼 후보와 수업 없는 반만 운영 반으로 한정한다. 같은 출제 범위에 섞인 종강 반의 기본 문항 수가 다른 반의 자동 출제를 막지 않도록 두 학생 집합을 분리해 기존 `planDailyReview`로 계산한다. 두 집합의 출석을 합산한다. 마지막 계획 반까지 닫혀도 그날 만든 시험이 있으면 검수 줄을 유지한다.
- **검증**  `__tests__/api/dailyReview.test.ts:311–461`에서 날짜 생략과 `?day=2026-08-21` 모두 출석 5명과 같은 확정 시험 1건이 남고 후보는 B반 2명뿐이다. B반까지 닫으면 후보는 0명이다. 자정 뒤 어제 조회도 그대로다. 응답을 `components/main/DailyReviewSection.tsx:195–240,375–377,465–488`에 연결해 종강 전후 학생 이름의 검수 링크가 동일한 `/tests/{시험 번호}`를 가리키는지 확인했다.
- **범위 경계**  계획 반과 별개로 사용자에게 보이는 기본 반 목록 전체가 0개이면 `components/main/MainScreen.tsx:93–98,314–326,345–346`이 복습 영역을 그리기 전에 처음 설정 화면이나 첫 수업 안내를 연다. 이번 지시에 따라 이 상위 화면은 수정하지 않았다. 복습 API와 복습 영역 자체의 확인 결과를 이 경우의 메인 화면까지 확대하지 않는다.

### 고칠 것 2 · 수업·학생 관리의 저장 주소

- **수정**  `hooks/useClassManage.ts:27–34,79–89,128–152,330–335`가 기본 목록을 모두 읽은 뒤 주소의 반 번호가 없을 때만 `GET /api/classes/{id}`를 한 번 호출한다. `app/api/classes/[id]/route.ts:28–48`과 `lib/ownership.ts:34–48`의 기존 단건 권한으로 허용되고 응답 번호까지 같을 때 학생·진도를 연다. 단건 결과를 선택 목록에 넣지 않는다. 거절되면 다른 반을 대신 열지 않는다. 주소나 선택을 바꿨을 때 늦은 응답은 버린다.
- **표시 기준**  8절 작업 당시에는 기본 목록에 없고 단건 조회가 허용된 반이면 `components/class/ClassManage.tsx:81–101`에 «종강한 반 · 반 이름»을 표시했다. 지점이 없는 소유 반도 이 조건에 해당하므로 9절에서 서버가 운영 상태를 직접 확인하도록 고쳤다. 이름 접미사는 읽지 않는다.
- **검증**  `__tests__/components/ClassManageWorkflow.test.tsx:146–249`에서 수정 전에는 단건 요청이 0회였다. 수정 후 저장한 B반을 열 때 반 단건·학생·진도를 각 1회 요청하고 두 학생과 지정한 학생의 선택을 복원했다. B반은 선택지에 없었다. 403·404에서는 학생·진도 요청이 0회다. 응답을 기다리다 A반으로 바꿔도 B반을 다시 열지 않았다. 실제 라우트와 화면을 연결한 메모리 재현에서도 비활성·종강 반의 세 조회는 모두 200, 미소유 반 단건은 403이었다.

### 8절 작업 당시 시험과 대조 결과

- 매일 복습과 저장 주소의 신규 시험 6건은 구현 전에 모두 실패했고 수정 뒤 두 파일 60건이 통과했다. 당일 종강·자정 경계 4건은 `UTC`, `Asia/Seoul`, `America/Los_Angeles`에서 각각 통과했다.
- **당시 관련 시험 26개 파일 443건 통과.** `vitest run --maxWorkers=2`에 아래 파일만 지정했다. 메모리에서 추가로 재현한 명부 3건, SRS 화면 6건, 복습 검수 링크 2건, 저장 주소 3건은 모두 통과했고 443건에 더하지 않았다. 추가 재현은 파일을 바꾸지 않고 시험을 읽는 시점에만 적용했다.
- `npm run type-check`와 `git diff --check 603140ee5`가 통과했다. `npx eslint`로 기준판 대비 소스·시험 27개 및 이번에 복원한 7개를 확인했다. 오류 0건, 기존 `components/textbook/TextbookStudioView.tsx:729`의 의존성 경고 1건이다. 이번 차수에서 손댄 파일에는 경고도 없다.
- 운영 DB·에이와·유료 API 접속, 개발 서버, 전체 시험, 전체 린트, 커밋·푸시를 하지 않았다. 화면은 합성 자료와 메모리 대역으로 확인했다.

| 위치 | 파일 수 | 시험 |
|---|---:|---|
| `src/__tests__/api/` | 14 | `adminBranchLearning` · `class` · `classOwner` · `classOwnerOverview` · `dailyReview` · `fadingTeacherRoutes` · `managedClassAccess` · `mathExplorerSettingsRoutes` · `mathExplorersTeacherRoutes` · `mathSrsCourseRoutes` · `mathSrsTeacherBranchScope` · `progress` · `studioWorkspace` · `teachingOverview` |
| `src/__tests__/components/` | 7 | `AdminBranchLearning` · `ClassManage` · `ClassManageWorkflow` · `CourseDashboard` · `DailyReviewSection` · `TeachingMainScreen` · `TeachingOverview` |
| `src/__tests__/unit/` | 5 | `classListPagination` · `kstDate` · `mathSrsCourseServer` · `operationalRosterSummary` · `planDailyReview` |

## 9. 재확인 반영

[최종 검수의 «세 곳 재확인»](closed-class-sync-final-review-20261213.md#세-곳-재확인)에서 지적한 두 곳을 고쳤다. 이번에 수정한 파일은 구현 7개와 시험 4개, 이 보고서다. 아래 경로는 `src/` 기준이다.

### 한 학생이 두 반에서 받은 당일 시험

- **수정 전 실패**  A·B 두 반에서 같은 학생에게 시험을 내고 A만 종강시켰다. A를 먼저 만들어도 B를 먼저 만들어도 응답 두 건 중 링크가 하나만 남았다. A에만 시험이 있으면 B까지 출제된 것으로 표시했다. 한 화면에서 두 반에 동시에 출제해도 두 번째 결과가 첫 결과를 덮었다. 반 번호가 빠진 응답 시험 1건과 화면 시험 4건이 실패했다.
- **계약과 호환**  `contracts/test.contract.ts:436–447`의 `todayTests`에 선택 칸 `classId`를 추가했다. 기존 화면은 모르는 칸을 거절한다. `lib/main/loadDailyReview.ts:9–15`가 `?includeClassId=1`로 요청할 때만 `app/api/tests/daily-review/route.ts:75–78,185–222,336`이 반 번호를 보낸다. 조회 권한과 반·학생별 최신 시험 한 건이라는 기준은 같다. 옛 서버가 반 번호를 생략하면 중복 출제 방지는 학생 단위로 유지하고 검수 링크는 시험마다 남긴다.
- **화면**  `components/main/DailyReviewSection.tsx:39–44,196–240,312–327,465–488,508–510,525–543`에서 조회한 시험과 방금 만든 시험을 합쳤다. 반·학생 조합으로 «모두 출제» 대상과 문항 부족·시험기간의 개별 출제 여부를 정한다. 검수 줄은 자동 묶음 순서를 유지하고 시험 번호별로 링크 하나를 둔다. 초안 수와 자동 출제 표지도 각 시험을 따른다.
- **수정 후 통과**  `__tests__/api/dailyReview.test.ts:311–356`, `__tests__/components/DailyReviewSection.test.tsx:734–856`에서 새 요청과 옛 요청, 생성 순서 두 가지, B만 추가 출제, 두 반 동시 출제, 반 번호가 없는 옛 응답을 확인했다. 실제 라우트와 화면을 연결한 추가 시험에서는 출제 가능 문항 8개와 A 기본 12개, B 기본 6개로 재현했다. A가 비활성이 되거나 종강 시각에 도달하면 두 반이 섞인 문항 부족 묶음에서 B만 자동 묶음으로 이동한다. 두 순서 모두 출석 2건과 검수 링크 2개를 유지했다.

### 저장 주소로 연 반의 종강 표시

- **수정 전 실패**  지점 관리자가 직접 소유한 `branchId=null`, `active=true`, `closedAt=null` 반은 지점 목록에서 빠지고 단건 권한은 있었다. 운영 상태가 없으면 화면에 종강으로 표시됐다. 상태를 추가한 응답은 옛 계약에서 거절됐다. 단건 상태 시험 4건과 화면 시험 3건이 실패했다.
- **수정**  `contracts/class.contract.ts:108–125`에 선택 칸 `operational`을 추가했다. `app/api/classes/[id]/route.ts:37–47`에서 기존 단건 권한 확인 뒤 반 번호와 `lib/class/operationalClass.ts:4–9`의 `operationalClassWhere()`로 해당 반 번호만 한 번 더 조회한다. 목록과 동일하게 활성이고 종강 시각이 없거나 현재보다 뒤면 운영 중이다. `hooks/useClassManage.ts:330–335`는 서버가 명시적으로 `false`라고 한 경우에만 «종강한 반 · 반 이름»을 표시한다. `true`와 생략은 표시 없이 연다.
- **수정 후 통과**  `__tests__/api/classOwner.test.ts:151–199`, `__tests__/components/ClassManageWorkflow.test.tsx:146–249`에서 지점 미지정 운영 반, 종강 1밀리초 전과 도달 시점, 비활성 반, 상태 생략을 확인했다. 허용한 반만 학생과 진도를 열고 선택지에는 추가하지 않는다. 403·404일 때 다른 반을 대신 열지 않는다.

### 이번 검증

- `vitest run --maxWorkers=2`로 **관련 14개 파일 279건 통과**. API는 `adminSeesAll`, `class`, `classOwner`, `classOwnerOverview`, `dailyReview`, `managedClassAccess`, `progress`다. 화면은 `ClassManage`, `ClassManageWorkflow`, `DailyReviewSection`, `TeachingMainScreen`이고 단위 시험은 `classListPagination`, `kstDate`, `planDailyReview`다.
- 메모리에서 별도로 실행한 **12건 통과**. 두 시험의 순서와 종강 조건을 조합한 4건, 저장 주소의 지점·운영 상태와 권한 5건, 문항 부족·시험기간의 다른 반 직접 출제 및 동일 시험 중복 응답 3건이다. 이 수는 279건에 포함하지 않았다.
- `npm run type-check`와 `git diff --check 603140ee5` 통과. 이번에 변경한 소스·시험 11개에 `npx eslint`를 실행해 오류와 경고가 없었다. 동기화, 관리자 명부, SRS 현황은 기준 커밋과 같다. DB·외부 서비스에 접속하지 않았고 개발 서버 실행, 커밋·푸시도 하지 않았다.
