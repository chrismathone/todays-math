# 인쇄 검수 계정 준비 · 2026-12-17

선택한 원장의 지점에 승인된 일반 강사 «검수 교사», 로컬 반 «검수반(인쇄 검수 전용)», 그 반의 가상 학생 두 명을 준비하는 도구다. 이번 운영 대상은 «데모 지점»이다. 실행 확인은 소켓으로만 접속하는 임시 PostgreSQL에서 했다. 운영의 계정·반·학생과 스위치는 리드가 적용한다.

## 교사 계정과 메뉴

- 일반 가입은 승인 대기로 만들고, 관리 콘솔은 기존 사용자의 승인·소속·직책을 변경할 수 있다. 관리 콘솔에서 지점을 새로 만들 때는 승인된 원장도 함께 발급한다. 검수 교사 준비에는 기존 지점의 계정 발급 경로를 쓴다. [일반 가입](../../../../src/app/api/auth/signup/route.ts#L41) · [관리 콘솔 계정 수정](../../../../src/app/api/admin/users/%5Bid%5D/route.ts#L226) · [새 지점과 원장 발급](../../../../src/app/api/admin/branches/route.ts#L75)
- 지점 계정 발급은 같은 지점의 원장 또는 관리자만 할 수 있다. 관리자는 강사만 발급한다. 발급 직후 승인 상태는 `approved`이고, 이 검수 교사는 `teacher`로 만들어 지점 관리자 권한을 받지 않는다. 기존 지점 계정 발급 서비스는 담당 교사의 지점 UUID, 비밀번호 해시와 `branch.account_created` 감사를 남긴다. [지점 계정 권한](../../../../src/app/api/branch/accounts/route.ts#L19) · [공유 발급 서비스](../../../../src/lib/branchAccountIssue.ts#L16)
- 필요한 메뉴는 `textbook`(교재 제작), `conceptBlank`(개념 백지), `concept`(오늘 개념)이다. 개인 허용 메뉴에서 최고관리자의 지점 상한과 지점 원장이 끈 메뉴를 모두 뺀 결과가 실제 접근 권한이다. 원장도 이 판정을 따른다. 이 도구는 개인 메뉴 세 개만 허용하며, 지점에서 셋 중 하나라도 닫혀 있으면 준비를 중단한다. 오늘 개념의 시청 증빙은 승인·메뉴·자기 반 권한을 확인한다. [메뉴 정책](../../../../src/lib/workspaceMenuPolicy.ts#L17) · [메뉴 정의](../../../../src/contracts/accountAccess.contract.ts#L27) · [오늘 개념 시청 증빙](../../../../src/app/api/concept/watch-evidence/route.ts#L14)
- `--owner-id`의 원장 계정에서 대상 지점을 정한다. 미소속 계정은 개인 메뉴를 쓰고 자기 반을 만들 수 있지만, 지점 소속이 필요한 기존 학생 계정 발급 경로에는 맞지 않는다. 도구 실행 계정은 같은 지점의 승인된 로컬 원장이나 관리자다. 원장이 에이와 관리형이면 `--actor-id`에 같은 지점의 로컬 원장·관리자를 지정한다. 에이와 관리형 계정을 실행자로 쓰면 기존 계정 서비스의 쓰기 권한 확인 중 원격 갱신이 발생할 수 있어 도구가 사전에 거절한다. [미소속 메뉴·반 권한](../../../../src/lib/ownerScope.ts#L41) · [학생 계정 관리 권한](../../../../src/lib/learn/studentAccountPolicy.ts#L3) · [에이와 권한 갱신](../../../../src/lib/eywa/managedAccounts.ts#L545)

## 반과 동기화

- 운영 반은 `active=true`이고 종강 시각이 없거나 미래인 반이다. 반을 원장이 만든 뒤 기존 지점 배정 서비스로 담당을 검수 교사에게 넘긴다. 수동 반은 `class.user_id`와 지점으로 소유 범위를 확인한다. 연동 반은 일반 강사에게 현재 `class:read`·`student:read`·`test:write` 위임도 요구한다. 이름과 학생 수는 종강 판정에 쓰이지 않는다. [반 생성](../../../../src/lib/class/createClass.ts#L7) · [담당 배정](../../../../src/lib/class/branchRoster.ts#L16) · [현재 운영 반](../../../../src/lib/class/operationalClass.ts#L3) · [인쇄 반 권한](../../../../src/lib/concept-blank/scan/printAccess.ts#L121)
- 준비하는 반은 `eywa_class_id`, `eywa_binding_id`가 모두 비어 있다. 레거시 동기화는 허용된 원천 반 UUID로 행을 찾고, 그중 동기화에서 빠진 기존 반만 종강 처리한다. 관리형 동기화는 해당 바인딩 또는 원천 반 UUID로 행을 찾고, 해당 바인딩의 누락 반만 비활성화한다. 이름이나 같은 지점만으로 검수반을 찾아 종강 처리하는 경로는 이 두 동기화에 없다. 기존 검수반 후보에 연동 키가 하나라도 있으면 쓰기 전에 중단한다. 두 학생도 `eywa_student_id`와 `eywa_binding_id`를 비워 수동 수강 학생으로 등록한다. [레거시 반 동기화](../../../../src/lib/eywa/runSync.ts#L366) · [관리형 반 조회](../../../../src/lib/eywa/managedRelations.ts#L208) · [누락 반 종강](../../../../src/lib/eywa/managedRelations.ts#L287) · [수동 학생이 빠지는 동기화 범위](../../../../src/lib/eywa/managedRelations.ts#L340)

## 학생 계정과 운영 데이터에 나타나는 범위

- 검수용 학생 로그인 아이디는 이름과 별도로 난수로 만든다. 테스트 도구판은 별도의 로그인 아이디 허용 목록으로 열린다. 검수용 이름, 아이디 접두어, 검수 전용 반 이름으로 운영 집계를 제외하는 기능은 이 도구에 추가하지 않았다. [학생용 테스트 도구판 관문](../../../../src/lib/learn/testConsole.ts#L12) · [검수 학생 아이디 생성](../../../../scripts/qa/review-account/provision.ts)
- 수동 수강은 검수반을 가리키는 `student.class_id`로 성립한다. `student_enrollment`는 관리형 수강 경로에서 사용한다. `is_test=false`가 학생의 DB 기본값이고, 인쇄 명단은 `is_test=true`, 퇴원 표시, 지점 불일치를 제외한다. D-124에 따라 기존 개별 발급 서비스로 아이디와 비밀번호를 발급한다. 일반 발급은 D-165의 기본 비밀번호를 사용한다. 이 도구는 요청대로 별도로 뽑은 검수용 임시 비밀번호를 같은 개별 발급 함수에 전달한다. 발급의 해시 저장·감사와 첫 로그인 숫자 4자리 교체는 일반 경로 그대로다. [학생 행 기본값](../../../../prisma/schema.prisma#L428) · [인쇄 학생 조건](../../../../src/lib/concept-blank/scan/printAccess.ts#L198) · [학생 로그인 계약](../../../../src/contracts/studentAccount.contract.ts#L46) · [일반 발급 기본값](../../../../src/lib/learn/issueDeps.ts#L130) · [개별 발급](../../../../src/lib/learn/issueStudentAccount.ts#L154)

| 운영 경로                                                    | 들어가는 범위                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 반 명단·학생 계정 관리·작업실 개요                           | 자신이 담당하는 반과 같은 지점 관리 범위에 표시된다. 관리 콘솔의 지점 학습·발급 집계와 작업실의 운영 반·학생 수에 반 하나와 두 학생이 잡힌다. 접근 가능한 최고관리자 화면에도 나타난다. 수동 명단 자체에는 별도 검수 학생 표지가 없다. [반 명단](../../../../src/lib/classAccess.ts#L206) · [지점 학습 집계](../../../../src/lib/adminLearningRoster.ts#L31) · [작업실 운영 반·학생 수](../../../../src/lib/class/recentClasses.ts#L72)                                                                                                                                          |
| 오늘 개념·시청 증빙·SRS                                      | 검수반을 선택한 교사 화면의 수강 명단과 진행 상태 분모에 들어간다. 시청·복습 기록은 활동이 생기면 연결된다. 반 진도 계획·시험·성적·복습 기록은 준비 도구에서 만들지 않는다. 자동 초안도 별도의 진도·출제 조건을 통과한 반과 학생만 처리한다. [오늘 개념 반 보드](../../../../src/lib/concept/adminService.ts#L198) · [증빙 명단](../../../../src/lib/concept/teacherWatchEvidence.ts#L126) · [SRS 반 명단](../../../../src/lib/math-srs/courseServer.ts#L200) · [자동 초안](../../../../src/lib/tests/runAutoDraft.ts#L104)                                                      |
| 성취·반 평균·시험 집계·시험 리포트                           | 성취의 반 평균은 그 반 전원을 표본으로 센다. 검수학생은 검수반 분모에 들어간다. 성적은 실제 결과 행이 있어야 반영되고, 시험 리포트는 발행한 시험의 대상 반 명단과 성적을 읽는다. 검수 전용 반의 학생을 실제 반에 옮기거나 시험 대상으로 섞으면 해당 명단·집계에 포함된다. [성취 반 평균](../../../../src/lib/achievement/load.ts#L277) · [성취 결과](../../../../src/lib/achievement/load.ts#L92) · [발행 시험 리포트](../../../../src/lib/examReport/read.ts#L112) · [시험 발행 명단 집계](../../../../src/lib/examPublication/server.ts#L399)                                  |
| 개념 백지 및 교재                                            | 학생별 인쇄·채점 기록과 교재 배정에 사용할 수 있다. 검수 중 생긴 인쇄 배정·촬영·채점·교재 사용은 해당 서비스의 저장 기록에 나타난다. [개념 백지 명단](../../../../src/lib/concept-blank/scan/printAccess.ts#L181) · [인쇄 기록](../../../../src/lib/concept-blank/scan/printRecords.ts) · [교재 배정](../../../../src/lib/textbook/server/assignments.ts#L94)                                                                                                                                                                                                                    |
| 에이와 동기화·학생 상태·시험 결과·성적 리포트·개념 백지 수신 | 같은 지점이나 이름만으로 보내거나 받아오지 않는다. 시험 결과·성적 리포트·개념 백지 제공 경로는 원천 학생 UUID와 바인딩 또는 그 연동 관계를 확인한다. 검수학생은 원천 UUID와 연동 관계가 없으므로 해당 제공 경로의 대상이 되지 않는다. [퇴원 대사](../../../../src/lib/eywa/runSync.ts#L462) · [학생 상태](../../../../src/lib/eywa/managedStudentStatus.ts#L91) · [시험 결과](../../../../src/lib/eywa/managedTestResults.ts#L110) · [시험 리포트](../../../../src/lib/eywa/managedExamReports.ts#L97) · [개념 백지](../../../../src/lib/eywa/managedConceptBlankRecords.ts#L95) |

## 폰에서 교재와 강의 검수

- 두 학생에게 강의와 교재 QR 메뉴를 허용한다. 기존 관리 서비스는 각 학생의 `student.learning-menus.*` 설정과 감사 행을 기록한다. 첫 로그인에서 번호를 바꾼 다음, 검수 교사로 검수용 교재를 발행해서 검수반 또는 두 학생에게 배정한다. 학생용 `/q`와 교재 QR API는 교재 메뉴, 발행 상태, 현재 수강과 유효한 배정을 확인한다. [학생 메뉴 저장](../../../../src/lib/learn/studentLearningMenusStore.ts#L13) · [학생 메뉴 감사](../../../../src/lib/learn/manageStudentLearningMenus.ts#L93) · [교재 메뉴 관문](../../../../src/lib/textbook/studentRoutes.ts#L67) · [QR 배정 판정](../../../../src/lib/textbook/studentAccess.ts#L162)
- 인쇄물의 차시 강의 전용 `/learn/l/…` QR은 별도 경로다. 학생 로그인과 첫 번호 교체, 소속 지점의 `concept` 상한, 해당 차시의 게시 영상을 확인한다. 이 주소 자체에는 교재 배정이나 학생 선택 메뉴 검사가 없다. 일반 `/learn/lectures`에는 학생의 강의 메뉴가 필요하다. `LECTURE_WATCH_EVIDENCE=on`에서는 차시 강의 QR의 시청 세션도 `source=list`로 열리고, 수신한 구간은 운영 증빙 세션·이벤트·요약에 남는다. 해당 반·차시를 보는 교사에게 그 기록이 표시될 수 있다. [차시 강의 QR 페이지](../../../../src/app/learn/l/%5Bkey%5D/page.tsx#L29) · [지점과 게시 강의 확인](../../../../src/lib/learn/lectureQr.server.ts#L8) · [선택 메뉴 경로](../../../../src/lib/learn/studentLearningMenuPolicy.ts#L4) · [QR 시청 세션과 이벤트](../../../../src/lib/learn/watchEvidenceRoutes.ts#L185) · [시청 요약 저장](../../../../src/lib/learn/watchEvidenceStore.ts#L391)

## 실행

도구는 운영 서비스의 계정 발급·반 생성·담당 배정·학생 등록·학생 로그인 발급·메뉴 저장을 호출한다. 계정과 반 관련 HTTP 경로에 있던 쓰기 본문을 공용 함수로 옮겨 같은 감사 동작을 사용한다. 준비 도구는 운영 HTTP API를 호출하지 않는다. DB 주소는 리드가 승인된 연결에서 환경 변수로 주입한다. 학생 발급 서비스가 열린 트랜잭션과 별도로 권한을 읽으므로 이 실행의 Prisma 연결 한도는 2 이상으로 준다.

데모 지점의 로컬 원장 `test_o`를 원장 겸 실행자로 사용한다. 교사 이메일은 도구가 정하지 않으며 `review-teacher@aywa.invalid`가 입력·저장 계약을 통과한다. `--grade` 기본값은 `중2`다. 운영에는 연결하지 않았으므로 실제 지점 메뉴와 기존 계정·반의 중복 여부는 실행 시 확인한다.

```sh
# 로컬 또는 시험 DB에서 계획만 확인
node --conditions=react-server --import tsx scripts/qa/review-account/setup.ts \
  --owner-id "$REVIEW_OWNER_UUID" --actor-id "$REVIEW_ACTOR_UUID" \
  --teacher-email "$REVIEW_TEACHER_EMAIL" --grade 중2

# 운영 적용은 리드가 운영 DB 환경에서 실행. connection_limit를 지정할 때는 2 이상.
node --conditions=react-server --import tsx scripts/qa/review-account/setup.ts \
  --owner-id f941f157-468f-4fea-aa85-4bff29dcc670 \
  --teacher-email review-teacher@aywa.invalid --grade 중2 --apply

# 운영 검수 종료 후 리드가 삭제 후보와 보존 조건만 확인
node --conditions=react-server --import tsx scripts/qa/review-account/setup.ts \
  --owner-id f941f157-468f-4fea-aa85-4bff29dcc670 \
  --teacher-email review-teacher@aywa.invalid --grade 중2 --teardown
```

드라이런 출력 예다.

```text
대상 DB "db.example.test" · "review"
계정 파일 /Users/…/.config/todays-math/review-account.json
만들기 · 검수 교사 · 개인 메뉴 3개
만들기 · 검수 전용 반
배정 · 검수 교사 담당
만들기 · 검수학생 하나
발급 · 검수학생 하나 로그인
설정 · 검수학생 하나 강의·교재 QR 메뉴
만들기 · 검수학생 둘
발급 · 검수학생 둘 로그인
설정 · 검수학생 둘 강의·교재 QR 메뉴
```

- `--apply`는 첫 DB 쓰기 전에 계획한 UUID와 로그인 정보를 권한 `600`인 계정 파일에 저장한다. 출력의 식별 정보는 DB 호스트·이름, UUID와 파일 경로로 제한한다. 같은 파일로 다시 실행하면 완료한 쓰기를 건너뛰고 중단된 쓰기만 이어 간다. 이름이나 이메일이 같은 기존 자료를 계정 파일 없이 인수하지 않는다. 파일에 든 학생 비밀번호는 최초 발급 값이므로 폰에서 바꾼 뒤에는 이전 값으로 로그인할 수 없다. [쓰기 잠금과 계정 파일](../../../../scripts/qa/review-account/credentials.ts)
- 리드는 적용 뒤 출력된 **검수 교사 UUID 하나**를 네 스위치에 넣는다. 학생·관리자 UUID는 넣지 않는다. 스위치를 끈 뒤에는 교사 소프트 삭제 조건을 관리 콘솔에서 확인한다. 깨끗한 학생은 계정과 함께 삭제 후보이며, 반은 학생을 정리한 뒤 삭제 후보다. 도구는 출력·촬영·채점·수강·교재 배정·시청 등 이력이나 관계가 발견되면 보존으로 표시한다. 삭제 시 앱의 FK 제한과 연결 이력을 다시 확인해야 한다. 학생 메뉴 설정은 학생 행과 별도이므로 정리할 때 기존 메뉴 관리로 해제할 수 있다. [정리 드라이런](../../../../scripts/qa/review-account/teardown.ts) · [학생 삭제 조건](../../../../src/app/api/students/%5Bid%5D/route.ts#L86) · [반 삭제 조건](../../../../src/app/api/classes/%5Bid%5D/route.ts#L109) · [관리 콘솔 계정 소프트 삭제](../../../../src/app/api/admin/users/%5Bid%5D/route.ts#L185)

## 검증

- 임시 PostgreSQL에 실제 마이그레이션을 적용했다. 드라이런의 DB·계정 파일 쓰기 0건, 적용 뒤 반·교사 각 1개와 학생·학생 계정·메뉴 설정 각 2개, 두 번째 적용의 추가 쓰기 0건을 확인했다. 계정 파일 600, 발급 비밀번호 해시, 첫 로그인 변경 표시, 인쇄 가능한 반과 출력 명단 두 명, 스위치 네 개의 검수 교사 한정, 연동 반 차단과 출력 이력 보존 판정도 확인했다.
- 관련 라우트·계정·반 시험 23파일 520개, 임시 PostgreSQL 설정 도구와 PGlite 인쇄 권한 등 3파일 39개가 통과했다. 모두 Vitest `--maxWorkers=2`로 실행했다. `npm run type-check`, ESLint, Prettier, `git diff --check`가 통과했다.

## 검수 반영

- `--apply` 시작 시 명시한 `connection_limit`가 2 미만이거나 정수 형식이 아니면 DB 연결과 계정 파일 쓰기 전에 멈춘다. 값을 생략하면 Prisma 기본값을 사용한다. 시작 출력에는 연결 대상의 호스트와 DB 이름만 표시한다. [연결 사전 확인](../../../../scripts/qa/review-account/diagnostics.ts) · [CLI](../../../../scripts/qa/review-account/setup.ts)
- 예상 밖의 쓰기 오류는 교사·반·배정·학생·로그인·메뉴 단계와 오류의 `name`, `code`만 표시한다. 오류 원문에 연결 주소나 비밀번호가 들어 있어도 전달하지 않도록 CLI의 Prisma 원문 로그도 끈다. [단계별 오류](../../../../scripts/qa/review-account/provision.ts)
- 데모 지점과 제시된 로컬 원장 UUID를 임시 DB에 구성한 결과, 세 메뉴를 모두 허용하면 위 이메일로 발급할 수 있었다. 원장 계정이 승인된 같은 지점의 관리자여야 하고, 지점 상한 또는 원장 사용 메뉴에서 셋 중 하나가 닫히면 멈춘다. 인재원 침산처럼 `concept`가 지점 상한에서 닫힌 경우도 여기에 해당한다. 기존 계정 파일이 다른 지점·교사·학년을 가리키거나, 기록과 다른 동명 반·동일 이메일 계정, 종강 반, 에이와 연동 반·학생이 있어도 멈춘다. 데모 지점의 실제 설정은 확인하지 않았다.
- 계정 파일 없이 동일한 이메일이 있으면 DB와 파일을 그대로 두고 멈추는 경우와, 첫 학생 메뉴 저장에 실패한 뒤 같은 파일·UUID로 빠진 작업만 완료하는 경우를 임시 PostgreSQL 시험에 추가했다.
- 관련 Vitest 27파일 569개가 통과했다. CLI에서 연결 한도 1을 사전에 거절하고, 가짜 로컬 연결 설정의 시작 출력에 사용자·비밀번호·포트·쿼리가 나오지 않는 것도 확인했다. TypeScript, ESLint, Prettier, `git diff --check`를 통과했다.
