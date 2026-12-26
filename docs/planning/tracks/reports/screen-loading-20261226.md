# 화면을 열 때 무엇을 기다리는가

2026-12-26 · 교사·원장·학생 첫 조회 점검 · `src/components/unified/UnifiedWorkspace.tsx`의 mathNav와 englishNav, `src/app/(main)`, `src/app/learn`, 관리 화면 기준

## 확인한 병목과 고친 결과

| 화면과 조건 | 첫 조회 또는 한 번의 복귀에서 바뀐 수 | 응답을 기다리는 단계 | 검증 |
| --- | --- | --- | --- |
| 수업·학생 관리에서 수업 진행으로 바로 입장 | 반 2→1, 단원 추가 1→0. 닫힌 반 관리의 학생·진도·계획도 열 때까지 0 | 수업 관문 → 반 → 시험·지표 3→2. 진도는 반 번호 다음 | TeachingView, mainDashboardPartial |
| 영어 내 시험지 | 계정 첫 쪽 2→1. 선택 시험 자료 1→0. 시험별 세트는 각 1 | 시험 → 세트 2→2. 계정 자료는 첫 단계에서 한 번 | EnglishStudio.questions, EnglishLibrary |
| 영어 시험지 만들기 | 시험이 있어도 안 보이는 자료·세트 각 1→0 | 선택 시험 자료 갈래 2→0. 시험과 은행의 순서 유지 | EnglishStudio.questions |
| 영어 문제 제작 | 첫 지문에서 세트 1→0. 자료함 원문으로 바로 오면 시험 목록도 2→1 | 시험 → 자료 2→2 | EnglishStudio.bank |
| 작업실 공통 | 추출 권한이 있어도 추출을 열기 전 AI 상태 1→0. 영어 바로 가기에서 수학 출력 양식 1→0 | 각 독립 조회 1→0. 과목에 맞는 작업을 처음 열 때 시작 | UnifiedWorkspace.loading |
| 수학·영어 내 시험지의 테스트·듣기 줄 | 최초 각 1 유지. 갱신 중 이전 줄을 유지하고 지점 변경 시 옛 목록·늦은 응답을 폐기 | 각 1→1 | PrivateLibrary.tests, useListeningLibrarySource |
| 창 복귀 때 권한 확인 | 403·승인 거절·다른 계정은 명시적 권한 변경 때만 다시 확인. 401은 작업실이 남아 있으면 복귀 때 한 번 | 거절 뒤 주기 확인 1→0 | UnifiedWorkspace.access |
| 학생 영어 홈 | 듣기 연습 사용 시 5개씩 두 번→5개 한 번. 스위치가 꺼지면 3개씩 두 번→3개 한 번 | 1→1. 느린 응답이 새 목록을 덮지 않음 | englishStudentHome |
| 학생 듣기 홈 | 홈에 달력이 있고 오늘 몫이 있으면 3→2. 보고 있던 화면에 복귀할 때도 같은 조건으로 6→2 | 2→1. 다음 과제 날이나 달력이 필요하면 3회 유지, 오늘 날짜가 오면 배정 응답과 무관하게 달력 시작 | listeningHome |
| 학생 듣기 배정 목록·내 학습 | 두 복귀 신호에 배정 목록 2→1, 연습도 열리면 4→2. 내 학습은 먼저 보낸 조회가 나중 것을 덮지 않음 | 모두 1→1. 일시 장애 때 같은 학생의 줄 유지 | listeningAssignmentsHomework, englishMe |
| 수학·영어 기출분석 진행 상태 | 느린 영어 상세가 8.5초 걸리는 조건에서 4초·8초에 쏘던 추가 조회 2→1. 양쪽 모두 한 번에 한 건 | 상세→반복. 400·403·409 등 요청 거절 후 자동 반복 0 | ExamAnalysisView, EnglishExamAnalysisView |
| 개념 백지 촬영 상태 | 첫 상세 이후 400·403·409면 2.5초 간격 재조회 중지. 503은 다음 차례 유지 | 최초 지면 → 제출 2→2 | conceptBlankScanScreen |

직접 URL 진입, 한 번의 메뉴 열기, 창 복귀를 각각 셌다. 첫 진입의 요청은 운영 빌드의 정상 경로를 코드로 추적했다. 변경 지점은 Vitest에서 모의 요청을 세고, 일부를 잡아 둔 채 다음 호출 시점과 늦게 도착한 응답까지 확인했다. 시간 수치는 시험 속 가상 타이머다. 운영 응답 시간과 DB 실행 시간은 측정하지 않았다.

## 표 읽는 법

- 기본은 첫 화면이 부르는 브라우저 자료 조회다. 정적 코드·글꼴·그림·음원, 라우트 자체와 다음 페이지 미리 받기, 이후 조작·답변·자동 저장은 개수에서 뺐다. 서버가 페이지를 만들 때 읽는 곳은 서버 칸으로 설명했다.
- 주소는 `/api` 뒤를 적었다. 한 칸의 주소는 따로 적지 않으면 각 1회다. `+`는 함께 출발, `→`는 왼쪽이 끝나야 출발한다. 대괄호는 권한·자료·스위치에 따른 선택이다. 개수는 셸 공통을 제외한 메뉴별 값이다. 쪽 수를 P, 반 수를 C, 시험 수를 N으로 보면 첫 쪽 1회가 P회까지 늘어나고 상세는 각 반·시험에 한 건씩 붙을 수 있다. 첫 진입 뒤 숨겨 둔 편집기를 다시 보이면 이미 읽은 값으로 시작하는 경우가 있다.
- ‘필요’는 첫 목록·제목·숫자에 쓰는 값이다. ‘보조’는 별도 칸, ‘나중’은 탭·상세를 열 때다. 진행 표시는 기존 화면의 상태 묘사다. 모든 화면은 서버에서 해당 계정의 권한을 먼저 확인한다. 수학과 영어는 저장소 종류·제품·경로가 다르다.

## 원장·강사 작업실

| 화면 | 주소·횟수·순서 | 첫 화면에 쓰는 값 | 기다리는 동안 |
| --- | --- | --- | --- |
| 로그인 작업실 공통 | `account/access` 1, 권한·활성 화면에 따라 아래 조회와 동시 | 세션·제품·메뉴 재확인. 서버가 준 초기 메뉴로 먼저 그림 | 메뉴와 현재 화면 유지 |
| 수학 새 작업 | `library/documents?kind=draft&mine=true&page=1&pageSize=100` 쪽마다 1 + 출력 가능 시 `studio/print-presets` 1 | 최근 작업·소유 범위, 새 시험지 기본 양식 | 홈은 준비된 칸부터, 편집기는 초안 확인 대기 |
| 수학 오늘의 작업 | `studio/problems?identity=question&view=curriculum` + `studio/overview` 각 1, 해당 메뉴 권한 때만 | 학년 바로가기·반과 학생 요약 | 작업 단추와 최근 자료 자리, 수업 요약에 진행 표시 |
| 시험지 만들기 | 초안 확인 → `studio/problems?identity=question&view=curriculum&availability=1` + [`studio/exam-conditions`] 각 1. 저장 문항이면 복원용 범위·형식 수 별도 | 학년·저장 조건 개수. 챕터·단원·문항 수는 펼친 범위만 | 작업을 불러오는 중 → 범위 선택과 수량 칸 |
| 문제 추출 | `studio/ai` 1 + [`library/documents/{작업}` → `library/assets/{해시}` 각 원본]. 새로 열면 원본 0 | 추출 도구 상태, 지정한 작업만 복원 | 작업실 준비·원본 복원 표시 |
| 수학 기출분석 | `exam-analysis?page=1` 1. 시험지를 열면 `exam-analysis/{id}` → 필요한 총평·양식 | 목록, 분석 상태, 학교 필터 | 제목·필터와 표 대기. 분석 중에만 상태 재조회 |
| 시험지·내보내기 | 작업실 초안 사용. 출력 양식 부품이 붙으면 `studio/print-presets` 1 추가 가능 | 편집한 문제와 양식 | 초안 복원·미리보기 |
| 수학 내 시험지 | `library/documents?page=1&pageSize=100` 쪽마다 1 + [`tests/library`] + [`exam-publications`] + 첫 수학 초안 조회 | 계정·지점 자료, 오늘의 테스트, 배포 표시 | 필터와 목록 안내. 창 복귀 중 기존 줄·대화상자 유지 |
| 연산대장 | `arithmetic/v2/catalog` 또는 구판 `arithmetic/catalog` 1. 저장본은 `library/documents/{id}` 1 후 복원 | 연산 종류·유형 | 작업실 진행과 유형 목록 자리 |
| 기출 대비 연습 | `exam/practice?course=…` 1 | 단원별 유형, 학교 범위 | 조건 칸과 준비 중 안내 |
| 교재 제작 | `textbook/books` + `textbook/books/publishing` 각 1. 책을 고른 뒤 판·단원 | 책 목록 필수, 조판 상태 보조 | 책 선택 영역과 진행 안내 |
| 수업·학생 관리 첫 탭 | `studio/teaching?classes=1` 1. 반이 많으면 다음 `classes?page=…`. 선택 반에 `students?classId=…` + `progress?classId=…` + `classes/{id}/progress-plan` | 사용자·단원·첫 반 목록 후 선택 반의 학생·진도·계획 | 탭 다음 반 목록과 학생 칸. 권한 실패는 가림 |
| 수업 진행 | `studio/teaching` → `classes` + [`tests?page=1&pageSize=100`] + [`metrics`] → 반별 `progress?classId=…` 각 1 → 비거나 없는 반만 `progress/suggest`. 확인테스트가 뜨면 `tests/daily-review?includeClassId=1` | 권한 확인 후 반 목록부터. 진도 동시 최대 6반, 지표와 시험은 독립 | 반 카드 먼저, 각 칸이 차례로 채워짐 |
| 상용 교재 탭 | `studio/teaching` 뒤 해당 탭을 열 때 교재 원천 사용. 닫힌 반 관리 0 | 반 관리 세부 자료는 나중 | 교재 과제 준비 안내 |
| 오늘 개념 | `concept` 1. 강의 바로가기만 `concept/units` → `concept/lectures?unitId=…` | 게시판, 단원 ID가 필요한 강의 | 상단과 게시판 대기 |
| 개념 백지 | 기본 학년별 문제 묶음 동적 모듈, 첫 문서 GET 0. 저장본에서만 `library/documents/{id}` 1 | 학년 자료·지정 문서 | 학년·유형과 문제 준비 표시 |
| 오늘의 기억 · SRS | `math-srs/course` 1, 지점 필터 가능. 다른 탭은 `math-srs/fading`, `math-study/classes`, `math-study/homeworks`를 열 때 읽음 | 기본 명단, 학생 상세는 선택 뒤 | 명단 진행·필터 |
| 지식 작업실 | `math-ontology/students` 1 | 학생 선택 보조. 질의·범위·이력은 나중 | 입력창과 학생 선택 칸 |
| 영어 공통 시험 | `english/exams` 1. 문제 제작 원문을 넘겼을 때 대상 확인도 이 목록 사용 | 선택 시험·학년·권한. 해당 패널을 처음 열 때 | 시험 목록 대기, 내 시험지는 먼저 계정 자료 표시 |
| 영어 오늘의 작업 | 공통 시험 → `english/exams/{id}/materials` + `english/exams/{id}/sets` 각 1 | 선택한 시험이 있으면 학교 자료와 최근 세트 | 학교 선택 후 각 칸의 자료 대기 |
| 영어 시험지 만들기 | 공통 시험 → `english/questions/bank/scopes` 1. 기존 세트로 열면 `english/questions/scopes` | 첫 학년과 범위. 자료·세트 전체는 열 때 | 시험 목록 → 범위 선택 |
| 영어 문제 추출 | `studio/ai` 1, 계정 작업을 지정하면 영어 원본과 첨부 조회. 이미지 읽기·해설 생성은 사용자 조작 | 영어 작업실 연결 상태 | 작업실 대기·원본 복원 |
| 영어 기출분석 | `exam-analysis/english?page=1` 1 → 선택한 `exam-analysis/english/{id}` | 목록과 상세. 수학 조회와 별도 | 필터·시험지 목록 대기 |
| 영어 내 시험지 | `library/documents?product=english…` 쪽마다 1 + [`english/listening/sets`] + 공통 시험 → 시험마다 `english/exams/{id}/sets` 1 | 계정 자료·듣기·AI 세트·시험별 개수. 지점·계정이 바뀌면 목록 분리 | 첫 필터·목록을 유지하고 세트 줄을 합침 |
| 영어 문제 제작 | 공통 시험 → 지문을 고르면 첫 선택 시험의 `english/exams/{id}/materials` 1. 듣기는 지문 목록 0 | 만들기 입력 자료, 보관함 세트는 나중 | 머리 탭과 편집기 |
| 영어듣기 | `english/listening/sets` 1. 배정 탭은 `assignments` + `classes` 각 1. 숙제 탭은 아래 | 선택한 영역의 자료·배정 목록 | 자료 목록 진행과 작업 안내 |
| 자료함 | `english/passages?…` 1 → 선택한 `english/passages/{id}` 0~1. 듣기 탭은 `english/listening/bank` | 켠 탭의 자료와 선택한 자료 상세 | 거르기 줄·목록 진행 |
| 지문 과제·듣기 연습 관리 | 열기 전 0. 열면 `english/reading/tasks`, 듣기 `english/listening/classes`와 `english/listening/practice` 아래 숙제·틀·미리보기 목록 → 숙제별 상세 | 과제 목록과 검사표. 별도 담당 영역 | 목록을 읽는 중 |
| 시험 성적표 | `exam-reports/{testId}` → 첫 학생이 있으면 `exam-reports/{testId}/students/{id}`, 각 1 | 명단이 첫 선택을 정함 | 명단 → 해당 학생 성적표 |

시험지 만들기의 수학 범위와 내 시험지의 저장조건·기본 양식은 첫 화면의 개수·초안에 쓰인다. 기본 양식을 나중에 가져와 작성 중인 내용을 덮지 않도록 기존 기본값 적용과 초안·답 저장 정책을 유지했다. 심화 설정에서만 보이는 자료와 교사용 듣기 연습·지문 과제는 별도 담당 범위다.

## 작업실과 연결된 교사·원장 주소

| 여는 곳 | 주소·횟수·앞 요청 | 첫 화면에 필요한 까닭 | 기다리는 동안 |
| --- | --- | --- | --- |
| `/`, `/studio` | 페이지 서버의 계정·승인 확인 뒤 위 셸. 비로그인 공개 화면은 목록 0 | 작업실 또는 로그인 동선 결정 | 제품 표지와 권한 있는 메뉴 |
| `/classes/manage` | 권한에 따라 `/branch?tab=classes` 이동 또는 위 반 관리. 이동 주소 자체의 추가 API 0 | 수업 메뉴 진입 | 서버 이동 후 수업 대기 |
| `/classes` | 서버 단원 목록 → `classes` 쪽마다 1 → 선택 반 학생·진도·계획 병렬 | 반 목록, 선택한 학생 | 반 목록 뼈대와 학생 칸 |
| `/classes/{id}/math-srs` | 반 소유 확인 후 `classes/{id}/math-srs` 1 | 해당 반 요약 | 학습 현황 읽기 |
| `/problems` | `problems?…` 1, 필요 시 현재 표시 문제의 단원만 `units?ids=…` 1. 전체 단원은 고르기 창에서 | 첫 쪽 문제·단원 이름 | 필터와 목록 대기 |
| `/tests/new` | 반·단원 정보와 범위 선택 후 `tests/default-range` 0~1. 생성·저장은 별도 | 반 ID와 날짜·진도가 지정돼야 추천 | 조건 입력판과 범위 준비 |
| `/tests/{id}` | `tests/{id}` 1, 지정 시험지만 | 검토할 시험지와 문제 | 시험지 대기 |
| `/tests/{id}/grade` | `tests/{id}/grade` 1, 오답 재시험은 나중 | 학생별 결과와 채점표 | 채점표 대기 |
| `/tests/{id}/print` | 브라우저 목록 0. 서버 계정 → 소유·시험 → 저장 문항 복원 | 확정된 인쇄 자료 | 서버 대기 후 인쇄 지면 |
| `/exam` · `/exam/{id}` | `exam/rounds` 또는 `exam/rounds/{id}` 각 1 | 회차 목록 또는 한 회차 | 회차 대기 |
| `/exam/practice` · `/exam-reports/{testId}` | 연습은 셸로 이동, 성적표는 셸에 시험 번호 전달. 추가 0 | 위 연습·성적표 행과 같음 | 셸 준비 |
| `/concept-blank/records` | `concept-blank/scan/submissions` 1. 인쇄 배정 기록은 `concept-blank/scan/print-batches` 목록 → 지정하거나 첫 기록이 있으면 해당 묶음 1 | 기록, 묶음 ID가 있어야 상세 가능 | 기록 칸과 거르기 |
| `/concept-blank/scan` | `concept-blank/scan/issued/{id}` 또는 배정지 1 → [`submissions/{id}`] 1 → 진행 중에만 상태 반복 | 지면과 대상 확인 후 촬영·이어서 보기 | 지면 확인 → 촬영 또는 채점 진행 |
| `/concept-blank/print` · `/textbook/editions/{id}/concepts/{key}/blank` | 서버 세션 → 인쇄 묶음·발행지 또는 교재의 확정 개념. 직접 조회 0 | 서버가 출력 지면을 만듦 | 지면 준비 |
| `/english/sets/{id}/print` · `/english/listening/sets/{id}/print` · `…/draft-print` | 서버 권한 → 해당 세트·발행본 또는 초안. 직접 목록 0 | 인쇄 전 소유·판 확인 | 인쇄 지면 |
| `/english/listening/practice/student` | 교사 접근 확인 → `english/listening/practice/preview/…`의 시연 목록·회차. 시연 경로만 | 연습 회차 선택 | 연습 준비 |
| `/branch` 계정 | `branch/accounts` + `branch/classes` → [`branch/students?classId=…&page=1&pageSize=100`] 2~3회 | 계정·반 필수, 선택 반 학생 | 계정·반 다음 명단 준비 |
| 지점 메뉴·교재 표지·반 관리 | `branch/menus`, `branch/textbook-cover` 각 1, 반 관리는 TeachingView. 탭별 | 권한·표지·소유 반 | 선택 영역의 읽는 중 표시 |
| `/admin` · `/admin/branches` | 승인·최고관리자 확인 후 지점으로 이동. `admin/branches` 1 | 지점 목록과 상태 | 검색창·지점 목록 대기 |
| 지점 상세·학습·계정 | `admin/branches/{id}` 1 + 선택 탭에 [`…/learning?…` 또는 `admin/users?branchId=…&pageSize=25…`] 각 1 | 지점 정보와 그 지점의 목록 | 제목과 선택한 표 대기 |
| 관리자 사용자 상세 | `admin/users/{id}` 1, 영역별 [`…/documents?page=1&pageSize=20`, `…/audit?page=1&pageSize=30…`]. 옛 `/admin/users/{id}`는 지점 주소로 이동 | 계정·역할 먼저, 문서·감사 내역은 열린 패널 기준 | 계정 대기 후 선택 영역 |
| 관리자 SRS · 기출분석 · 동기화 | 지점 SRS는 `math-srs/course?branchId=…` 1. 기출분석은 `admin/exam-analysis/question-references?mode=stats` + `admin/exam-analysis/question-references?reviewStatus=pending&limit=50` 동시 2회, 동기화는 서버가 준 상태로 시작하고 쪽을 넘길 때 `admin/eywa-sync` 또는 `account/eywa-managed` | 지점 명단, 분석 현황, 연동 상태 | 필터와 명단 대기, 동기화는 현재 정보 |

### 계정·검수

| 여는 곳 | 주소·횟수·앞 요청 | 첫 화면에 필요한 까닭 | 기다리는 동안 |
| --- | --- | --- | --- |
| 내 계정 · 비밀번호 | `/account/password`는 `/account#security`로 이동. 서버 계정 → 프로필, 브라우저 목록 0 | 이름·승인·권한·비밀번호 설정 | 서버가 준 계정 요약과 입력란 |
| 계정 연동·전환·관리 | 서버에서 연결 대기 정보, 전환 대상 또는 관리 상태 확인. 첫 목록 추가 0 | 연결할 계정과 현재 연결 상태 | 연결·전환 확인 또는 관리 표 |
| 검수 · 준비된 수학 문항 | `/review`는 서버가 대기열별 건수 → 첫 10건 + 본인 검수 수를 준다. `review/queue?key=…&limit=10`은 대기열 변경·추가 조회 때만. `/review/stock` 첫 조회 0 | 검수할 첫 문항·남은 수, 가져오기는 직접 선택 | 서버 자료로 첫 문항 또는 파일 선택 표시 |

## 학생 화면

학생 공통 레이아웃은 세션 확인 후 시험용 도구판 노출, 학생별 학습 메뉴, 수학 홈 사용 여부를 함께 확인한다. 계정이 바뀌면 이전 학생의 학생 앱 트리를 버린다. 창으로 돌아올 때 레이아웃 권한 재검증과 과제 갱신은 목적이 달라 별도다. 쓰기 경로의 준비·제출 단계는 읽기와 구분해 적었다.

| 화면 | 주소·횟수·앞 요청 | 필요와 나중 | 기다리는 표시 |
| --- | --- | --- | --- |
| `/learn/login`, `/learn/password` | 첫 조회 0. 비밀번호 페이지는 서버에서 세션 확인 | 사용자 입력 뒤 인증·변경 | 로그인 또는 비밀번호 입력칸 |
| `/learn` 수학 학습실 | 서버 세션·홈 허용·학습일 → 오늘 과제와 학습실 허용 여부 동시. 첫 브라우저 GET 0 | 홈·자유 연습. 반 설정에 따라 허용된 영어 홈으로 이동 | 서버가 준 과제 줄 또는 빈 날 |
| `/learn/arcade` | 서버 세션·학습일 → [지정 과제] → 게임 자료 + 여정 테마. 목록 추가 0 | 고른 학습일의 자료 | 학습일과 게임 준비 |
| 옛 `math-explorers`, `math-srs`, `math-srs/algebra` | 서버에서 로그인·비밀번호·`/learn`으로 이동, 옛 앱 GET 0 | 기본 홈 주소로 합류 | 페이지 이동 |
| `/learn/fading` | `learn/fading` 1 + 복습 기능 사용 시 [`learn/fading/relearn`]. 학년별 `catalog`·`concepts/{id}`·`daily`는 선택할 때 | 오늘 상태와 예약 복습 | 복습 화면 대기 |
| `/learn/lectures` | `learn/lectures` 1 | 단원별 강의·진도 | 강의 목록 준비 |
| `/learn/watch/{id}` | `learn/lectures/{id}` + `learn/lectures` 2회 병렬 | 본 강의 필수, 다음 강의 보조 | 강의 칸. 목록 실패와 독립 |
| `/learn/l/{key}` | 서버 학생 확인 → QR 수강생 → 강의 → 첫 강의 시청 기록, 별도 목록 0 | QR 강의 식별·이어 보기 | 서버가 강의 또는 입장 안내 렌더 |
| `/learn/textbook/{editionId}/concepts/{conceptKey}` | `learn/textbook/editions/{id}/concepts/{key}` + 같은 주소 `/attempts` 2회 병렬 | 개념·풀이 기록 | 학습 내용 준비. QR 입구는 `learn/textbook/q/{slug}` 별도 1 |
| `/learn/english` 영어 홈 | `english/learn/listening` + [`listening/practice/today` + `listening/practice/calendar?month=…`] + `english/learn/reading/tasks` + `english/learn/reading/weekly`, 3~5회 동시 | 할 일은 과목 둘을 섞어 마감 순으로 정렬. 주간 오답과 달력 독립 | 과제 영역·달력을 따로 열며 창 복귀 때 기존 줄 유지 |
| `/learn/english-listening` | `english/learn/listening` 1 + [`…/practice/today` → 필요할 때만 `…/practice/calendar?month=…`]. 합계 1~3회 | 배정 목록·오늘 몫 필수. 달력이 없고 오늘 몫이 비면 다음 과제용으로 달력 사용 | 첫 입장만 명단 대기. 복귀 때 재조회 |
| 듣기 `/{id}` | `english/learn/listening/{id}` 1 → 시도 없을 때만 `…/prepare` 1 POST | 기존 시도를 읽어야 준비 여부를 정함 | 듣기 자료 준비. 녹음·답 저장은 기존 처리 |
| 듣기 `/practice` | `english/learn/listening/practice` 아래 `sets` + `records` + `today` + [`me`] 3~4회 → 지정 세트·시험·기록이 있을 때 상세 | 회차·진척·오늘 몫, 학년은 자유 연습에서만 사용 | 연습 준비·회차 목록 |
| 듣기 `/me` 내 학습 | 듣기 `practice/analysis` + `practice/calendar?month=…`, 읽기 `reading/analysis` + `reading/tasks` + `reading/weekly`, 각 기능별 2·3회, 모두 켜면 5회 동시 | 양쪽 탭의 문항 수·성취율은 첫 화면에 보임. 과목별 상세도 함께 읽음 | 과목마다 독립 대기. 돌아올 때 보던 기록 유지 |
| `/learn/english-reading` | `english/learn/reading/tasks` + [`english/learn/reading/weekly`] 1~2회 동시 | 과제 목록, 오답 줄 보조 | 제목·주간 오답과 과제 목록 |
| 지문 풀이 `/{id}`, `/weekly` | `english/learn/reading/tasks/{id}` 또는 `english/learn/reading/weekly` 1회 | 받은 과제의 진행 상태 또는 오답 묶음 | 해당 화면에 불러오는 중 표시 |

## 다음 병목을 줄이려면

| 담당 위치 | 근거와 제안 |
| --- | --- |
| 영어 시험지 서버 | 시험 N개면 AI 세트 요약이 N건이다. 시험별 세트 목록을 권한·지점으로 한정해 한 번에 읽는 주소가 있으면 보관함 2단계의 요청 폭을 줄일 수 있다. 목록의 시험별 합계·검색·가져오기 동작도 같이 검증한다. |
| 수학 수업 서버 | 진도는 반별 1회, 없으면 추천이 추가된다. 권한 확인 뒤 여러 반의 진도·추천을 묶어 되돌려주면 반 수에 따른 왕복을 줄인다. 첫 목록은 현재처럼 상세보다 먼저 내보낸다. |
| 인쇄·내 시험지 | `library/documents`는 한 번에 100줄이며 첫 화면에서 검색·필터·전체 개수를 계산한다. 페이지와 합계·태그·종류별 개수를 같은 소유자·지점·제품 조건으로 내려주면 여러 쪽을 기다릴 필요가 줄어든다. 기본 양식은 서버가 초안 초기값과 같이 주면 편집기 목록을 열기 전 전체 양식이 필요 없다. |
| 작업실 시작·학생 공통 서버 | 작업실 페이지와 셸의 권한 판정, 학생 레이아웃과 각 페이지의 세션·메뉴 판정을 한 서버 요청 안에서 공유할 수 있는지 확인한다. 창 복귀와 계정 변경의 권한 관문은 계속 필요하다. |
| 담당자에게 남긴 곳 | 시험지 만들기의 범위 재조회·거절 처리는 mathSource.ts 담당, 듣기 연습은 숙제 H건이면 상세 H건, 지문 과제는 추천 스위치와 함께 읽는 영역이 있다. 첫 목록에 필요한 요약만 받는 방안을 각각 검토한다. |

## 응답 순서·거절·보안 회귀 확인

- `EnglishStudio.questions.test.tsx`가 계정에 연결된 영어 보관함에서 첫 쪽을 실제로 두 번 읽던 경우를 재현했다. `EnglishStudio.bank.test.tsx`는 자료함에서 옮겨 갈 때 시험 목록이 두 번 요청되던 경우를 잡았다.
- `TeachingView.test.tsx`는 메뉴로 수업 진행에 직접 들어간 뒤 다른 탭의 자료 요청을 확인한다. 먼저 온 단원 목록 사용, 같은 계정의 다른 지점, 취소 신호를 무시한 옛 응답을 검증했다. `mainDashboardPartial.test.ts`는 반 목록 응답을 지연하고 시험·지표가 이미 요청됐는지 검사한다.
- `listeningHome.test.tsx`는 과제 달력 표시 여부, 오늘 몫이 빈 날의 다음 안내, 배정 목록이 늦는 경우를 따로 둔다. `englishStudentHome.test.tsx`, `englishMe.test.tsx`와 함께 두 복귀 신호와 늦은 응답, 전과 같은 학생의 일시 장애를 확인했다. `listeningAssignmentsHomework.test.tsx`는 403 뒤 창에 돌아올 때 자동으로 되풀이하지 않는지도 본다.
- `ExamAnalysisView.test.tsx`, `EnglishExamAnalysisView.test.tsx`, `conceptBlankScanScreen.test.tsx`는 상태 확인을 한 건씩 보내고 400·403·409 뒤에 멈추는지 확인한다. 이 조치는 상태를 읽는 타이머에만 적용한다.
- `PrivateLibrary.tests.test.tsx`와 `useListeningLibrarySource.test.tsx`는 수학·영어 명단을 계정과 지점에 맞춰 바꾼다. 한 지점에서 쓰던 줄은 그 지점의 새 응답이 올 때까지 두고, 다른 지점으로 가면 비운 뒤 새로 읽는다.

### 첫 조회 실패와 401 뒤 창 복귀 확인

로그인 확인 중 외부 계정 정보를 갱신하다 실패해도 401이 올 수 있다. 학생 화면은 첫 조회에서 자료를 받지 못해도 망 오류·408·429·5xx 뒤에 창으로 돌아오면 다시 읽고 성공하면 오류를 걷는다. 400·403·409처럼 같은 요청이 거절되면 자동 갱신을 멈춘다. 직접 누르는 ‘다시 불러오기’는 매번 조회한다.

| 자리 | 401을 받던 때 | 고친 뒤 |
| --- | --- | --- |
| 오늘 영어 홈 | 거절된 과제만 수동 조회까지 멈춤 | 과제와 달력을 함께 내리고 복귀 때 한 번 확인 |
| 듣기 홈·배정 목록·내 학습 | 첫 실패 문구가 남으면 복귀 조회 중단 | 이전 자료를 내리고 복귀 때 다시 확인. 달력 거절은 해당 달에만 적용 |
| 수학·영어 기출분석 | 진행 확인 중지, 상세를 오류로 대체 | 다음 주기에 한 번 더 확인. 연속 401이면 시험지를 가리고 창에 돌아올 때 한 번 |
| 개념 백지 촬영 | 상태 확인 중지, 오류가 남음 | 2.5초 뒤 상태만 다시 확인. 연속 401이면 이름과 반을 가리고 복귀 때 한 번 |
| 작업실 권한 | 메뉴 철회·로그인 이동 후 모든 확인 중단 | 메뉴 철회·로그인 이동 후 주기 조회 중단. 화면이 남아 있으면 복귀 때 한 번 확인 |

첫 실패와 거절 사례를 먼저 넣어 복귀 조회가 사라지는 현상을 재현했다. 수정 뒤 관련 시험을 한 파일씩 90초 제한으로 돌려 38개 파일 679건이 통과했다. 이 중 변경한 8개 파일은 학생 79건, 기출분석 79건, 촬영 45건, 작업실 권한 95건이다. 변경 파일 ESLint와 화면 조작 검사도 통과했고 아래 기존 타입 오류 7건이 남았다.

## 재검토에서 재현한 일곱 건

| 번호 | 재현한 상황과 수정 | 지키는 시험 |
| --- | --- | --- |
| 1 | 채점·분석 중 첫 401은 한 번 더 묻는다. 두 번째 401에 학생 이름·반·시험지를 가리고 로그인 안내만 보인다. 복귀 때 성공하면 화면을 되살린다. | conceptBlankScanScreen · ExamAnalysisView · EnglishExamAnalysisView |
| 2 | 오늘 몫이나 배정이 503으로 먼저 끝나도 어느 한쪽이나 달력이 401이면 전체 목록과 링크를 내린다. | listeningHome · listeningAssignmentsHomework · englishStudentHome |
| 3 | 내 학습에서 듣기·지문 한쪽의 401이 양쪽 통계·과제·기록을 모두 가린다. 달력·최근 과제·오답도 각각 확인한다. | englishMe |
| 4 | 세트 직접 주소에서 시험 목록만 실패해도 내 시험지와 새로고침을 남긴다. 다시 읽으면 그 세트의 시험을 찾아 연다. | EnglishStudio |
| 5 | 처음 읽는 중 지점이 바뀌면 전 요청을 취소하고 새 지점의 수학·듣기 목록을 읽는다. | PrivateLibrary.tests · useListeningLibrarySource |
| 6 | 저장이 끝나면 진행 중인 세트·자료 목록 조회를 교체한다. 늦은 목록이 저장한 세트를 학교와 내 시험지에서 지우지 못한다. | EnglishStudio.refresh |
| 8 | 과제마다 새 목록을 바로 반영한다. 빈 목록에서 사라진 링크와 이어 하기를 걷고 지난 자료를 보이는 쪽에는 안내와 다시 불러오기를 둔다. | englishStudentHome · listeningHome · listeningAssignmentsHomework · englishMe |

듣기 달력만 403일 때 직접 재조회, 자정 뒤 지난 날짜 제외, 주간 오답 실패 표시를 확인했다. 수업 진행 직접 주소는 서버 렌더 뒤 반 조회가 2건에서 1건으로 줄었다. 작업실은 로그인 이동 전에 교사 이름과 메일을 비우고, 수업 지표나 시험 자료의 401도 화면 전체에 적용한다. `listeningHome` · `englishStudentHome` · `TeachingView` · `UnifiedWorkspace.access` · `mainDashboardPartial` · `EnglishStudio`가 확인한다.

검토 시험을 옮겨 수정 전 실패를 확인했다. 관련 시험 77개 파일 1,224건과 시험지 만들기 20개 파일 317건이 통과했다. 변경 파일 ESLint와 화면 조작 검사를 통과했다. 타입 검사에는 아래 기존 인쇄 시험 오류 7건이 남았다.

## 12월 26일 복구 시험과 재검토

목록 조회 중 로그인 확인이 필요해진 경우와 늦게 도착한 응답을 모의했다. 영어 작업실의 로그인 안내가 뜨면 본문을 가리고 클릭과 키보드 접근을 막는다. 열어 둔 대화상자와 셸의 알림도 거둔다. 복귀나 다시 시도 때 작업실에서 같은 계정과 지점인지 확인한 뒤 거절된 목록만 읽는다. 계정이 바뀌면 이전 초안을 폐기한다.

| 화면 | 응답 순서와 결과 | 재현 시험 |
| --- | --- | --- |
| 영어 작업실 | 401 뒤 편집 중인 세트 이름, 제작한 문제, 시험지에 고른 문항을 그대로 복구한다. 두 번째 401에도 가림을 유지한다. | EnglishDraftPersistence · EnglishStudio.questions · EnglishStudio · UnifiedWorkspace.access |
| 학생 영어·듣기 홈 | 첫 조회는 오늘 몫·배정·지문을 다 확인한 뒤 과제를 급한 순서로 보인다. 복귀 때는 응답마다 바로 반영한다. 듣기 홈과 배정 목록도 조회 중에는 빈 목록·완료 안내를 보류한다. | englishStudentHome · listeningHome · listeningAssignmentsHomework |
| 내 시험지 | 계정·발행·과목별 목록의 로그인 거절을 각각 기억한다. 새로고침과 창 복귀로 실패한 목록이 돌아오면 로그인 안내를 걷는다. 첫 조회 중에 창으로 돌아오면 기존 응답 뒤 한 건만 더 읽는다. | PrivateLibrary.tests · PrivateLibrary |
| 채점·기출분석 | 401 → 503 → 401에도 이름과 시험지를 가린다. 401 → 400·403·409는 로그인 안내로 끝낸다. 401 → 503만 계속되면 일시 장애 조회를 이어 간다. | conceptBlankScanScreen · ExamAnalysisView |
| 새 시험 등록 | 목록을 읽다가 연달아 등록해도 방금 등록한 시험을 보이고, 새 목록을 읽은 뒤 이전 응답은 버린다. | EnglishStudio |
| 달력 | 고른 달이 없으면 새해에 돌아온 날 1월을 읽는다. 듣기 달력의 기준일과 오늘 몫이 다르면 조회 실패를 알린다. | englishStudentHome · listeningHome |

### 알고 둔 것

- 편집기 상세 조회와 저장의 401은 편집기 안에서 알린다. 교사가 쓰던 글은 남긴다.
- 취소된 요청에 늦게 온 401은 무시한다. 다음 조회에서 다시 확인한다.
- 세트 직접 주소의 상세 조회가 401이면 로그인 확인 뒤 주소를 자동으로 다시 열지 않는다.
- 자정 뒤 오늘 몫만 못 읽으면 지난 과제를 이전 자료 안내와 함께 둔다.

앞 세 건의 수정 커밋은 `8d3354064`이다. 재검토 네 건의 시험은 검토자가 응답을 지연해 재현한 순서를 옮겼다. 최종 관련 시험 62개 파일 1,007건과 시험지 만들기 20개 파일 317건이 통과했다. 변경 파일 ESLint와 화면 조작 검사도 통과했다. 타입 검사에는 기존 인쇄 시험 오류 7건이 남았다.

## 첫 조회 개선 당시 시험 결과

관련 파일 검색으로 모은 Vitest 69개 파일에서 1,092건을 통과했다. 이후 학생 영어 홈에서 403으로 거절된 과제만 복귀 조회를 멈추는 시험을 추가했다. 고친 시험 파일 15개를 다시 실행해 323건 모두 통과했다. 아래 수는 같은 파일의 시험을 화면마다 중복 합산하지 않도록 묶었다.

| 화면 | 통과 수 |
| --- | ---: |
| 수업 진행·첫 목록 | 18 + 11 |
| 작업실 시작·권한 | 3 + 94 |
| 영어 문제 제작·시험지 만들기·내 시험지 | 5 + 7 |
| 내 시험지 테스트·듣기 | 4 + 3 |
| 학생 영어 홈·듣기 홈·배정 목록·내 학습 | 22 + 16 + 8 + 12 |
| 수학·영어 기출분석 | 59 + 18 |
| 개념 백지 촬영 | 43 |

시험지 만들기 전용 설정으로 20개 파일 317건이 통과했다. 관련 파일은 최대 2개씩, 제한 시간 90초로 실행했다. 시험지 만들기는 지정한 전용 명령을 썼다. 변경 파일 ESLint와 화면 조작 검사도 통과했다. 지정한 타입 검사에서는 기존 `reasoningPrint.test.tsx` 6건과 `descriptiveUnifiedPrint.test.tsx` 1건이 남았다.

## 점검의 한계와 재현

점검한 화면의 진입 주소·옆 메뉴·라우트와 첫 렌더 효과를 따라갔다. 학생용 별칭의 이동, 직접 링크, 반·학생·학교·문서의 식별값에 따라 달라지는 갈래를 따로 적었다. 운영 계정별 화면을 브라우저로 열어 보거나 실제 학생, 지점별 대량 자료, 운영 DB, 유료 호출로 시간을 재지 않았다. 반·지점·시험 수에 따른 페이지 수, 강제 권한 변경 시각, 관리자 연동 환경별 요청 수는 운영 측정이 남아 있다.

확인 순서는 화면 첫 입장과 창에 돌아오기를 따로 재현하고, 모의 응답을 지연한 뒤 계정·지점·페이지를 바꾸고 마지막에 옛 응답을 보내는 방식이다. 과목 공통 저장 경로는 제품 필터와 소유 범위를 포함해 비교했다. 새 요청과 빠른 거절, 503 회복을 구분했다. 저장 자동 재전송과 학생 답안 전송은 수정 범위 밖이다.
