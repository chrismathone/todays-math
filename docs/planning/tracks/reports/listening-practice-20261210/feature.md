# 듣기평가 연습 — 서일처럼 돌아가는 기능의 속 (D-166 · listen-feature · 2026-12-10)

원장님(2026-12-10): «이 시험을 서일영어처럼 가능하게 기능도 세팅 시작해 같이». 대상은 중1 ~ 고3 2025 · 2026 전국 영어듣기능력평가 24회차와 회차마다 변형 하 · 중 · 상이다.
근거는 `seoil-power-listening-analysis-20261210.md` §2 · §3 · §4.1 · §4.2 · §4.4 · §5 · §6 이다.
화면의 모양은 Wire 를 원장님이 고르신 뒤(D-07)라 **화면은 짓지 않았다.** 화면이 그대로 얹힐 속(계약 · 순수 함수 · API · 기록)을 지었다.

## 1. 지은 것

세트 · 문항 · 문장의 꼴은 listen-core 의 계약 `src/contracts/listeningPractice.contract.ts`(커밋 `7f7159460` 을 cherry-pick)를 그대로 쓴다. 따로 한 벌 더 만들지 않았다.

| 파일 | 하는 일 |
|---|---|
| `src/lib/english/listening/practice/flow.ts` | 한 문항의 흐름 — 순수 상태 기계. 듣기 → 문제 → 맞으면 받아쓰기 · 틀리면 문장별 다시 듣기 → 맞힐 때까지 → 받아쓰기 → 끝 |
| `…/dictation.ts` | 받아쓰기 — 기본형 빈칸 규칙 · 심화형 지면 · 글자 판정 · 점수 · 합격선 70 |
| `…/exam.ts` | 실전 모드 — 회차를 한 번에 · 문항마다 한 번 듣기 · 음성 끝나고 10초면 다음 · 취소 없음 · 채점(유형별 · 묶음별 · 점수 띠) |
| `…/homework.ts` | 숙제 — 문항 차례(회차부터 위로 / 유형만 되풀이) · 숙제 날 · 그날 할 문항(결정적) |
| `…/report.ts` | 검사표(월 달력 ○ · △ · X · 수행률 · 합격률 · 평균 · 한 번에 맞힌 수 · 안 한 학생 · 반 합계) · 학생 한 명의 회차 리포트 |
| `…/view.ts` | 학생에게 보내는 꼴 — 차례 전에 정답 · 대본 · 해석 · 받아쓰기 답이 새지 않게 여기서만 고른다 |
| `…/store.ts` | 표 읽기 · 쓰기(원시 SQL · 모든 매개변수에 형 · 표가 없으면 503) |
| `…/catalog.ts` | 세트를 읽는 자리. 운영은 listen-core 의 저장소가 서기 전까지 503, 시험은 메모리 세트(계약으로 거름 — 승인 기록 없는 세트는 못 들어온다) |
| `…/service.ts` | 학생 · 교사 서비스. 표 · 권한 · 세트는 주입 |
| `…/runtime.server.ts` | 운영 연결 — Prisma 원시 SQL · 기존 듣기 권한(`teacher()` · `student()`) · 반 쓰기(`assertClassWrite`) · 학생 접근(`accessibleStudentsWhere`) · 서비스 스위치 |
| `…/http.ts` | 경로 나누기 · 요청 계약 · 오류 꼴 |
| `src/contracts/listeningPracticeHttp.contract.ts` | 연습 API 요청 계약(zod) — 숙제 설정 · 판 사건 · 실전 사건 |
| `src/app/api/english/learn/listening/practice/[[...path]]/route.ts` | 학생 API |
| `src/app/api/english/listening/practice/[[...path]]/route.ts` | 교사 API |
| `src/lib/studentRouteAccess.ts` | 학생 관문 허용 목록에 연습 경로 여덟 줄 |
| `src/lib/accountRouteAccess.ts` | 교사 관문에 연습 경로(영어듣기 메뉴와 같은 판정) |

### 1.1 API

학생 `/api/english/learn/listening/practice/…` — 관문 허용 목록 · `english-listening` 메뉴 · `requireStudent({ active: true })`.
- `GET sets`: 회차 목록
- `GET today`: 오늘 숙제와 문항마다 할 일 · 하는 중 · 끝
- `POST runs`: 한 문항 시작(`{ setId, itemId, homeworkId? }`). 열린 판이 있으면 그 판을 돌려준다.
- `GET runs/{id}` · `POST runs/{id}/events`: `{ revision, event }`
  - 사건: `listened` · `answer` · `heard` · `translation` · `retry` · `chooseDictation` · `dictation`(문장마다 빈칸 답 또는 넘김)
- `POST exams` · `GET exams/{id}` · `POST exams/{id}/events`: 사건은 `audioEnded` · `answer` · `next`. 취소 사건은 없다.

교사 `/api/english/listening/practice/…` — 영어듣기 메뉴.
- `GET homeworks` · `POST homeworks`: 반 · 학생 · 설정
- `GET homeworks/{id}` · `POST homeworks/{id}/cancel`: `{ revision }`
- `GET homeworks/{id}/plan?date=`: 그날 할 문항 미리 보기
- `GET homeworks/{id}/check?month=`: 검사표
- `GET students/{id}/sets/{setId}/report`: 학생 한 명의 회차 리포트 + 실전 결과

서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 면 전부 404 다. 쓰기는 같은 사이트 요청만 받는다. 판 번호(revision)가 다르면 409 다.

### 1.2 정한 규칙(시험이 지킨다)

**한 문항의 흐름** — 서버가 차례를 지킨다. 차례에 맞지 않는 요청은 `409 OUT_OF_ORDER` 다.
- 다시 듣기는 그 라운드에서 모든 문장을 한 번씩 들어야 문제로 돌아간다(`NOT_ALL_HEARD`).
- 첫 다시 듣기는 영문만 보인다. 두 번째로 틀린 뒤부터 해석을 켤 수 있다(`TRANSLATION_LOCKED`).
- 받아쓰기 범위: 없음 · 전부 · 틀린 것만(한 번이라도 틀린 문항만).
- 받아쓰기 형: 숙제가 정했으면 그 형이고, 안 정했으면 학생이 먼저 고른다.
- 합격선 미달이면 다시: 숙제 설정이 켰을 때만.
- 듣기 단계에는 글자를 보내지 않는다(서일 LISTEN 처럼). 발문 · 보기는 문제 단계부터 보낸다. 정답 번호는 끝난 뒤에만 보낸다.

**받아쓰기**
- 기본형 빈칸(`basicBlankIndexes` 한 곳):
  - 줄임말 · 소유격은 비우지 않는다.
  - 숫자(숫자 · 숫자 낱말 · 시각)는 후보이고 먼저 고른다.
  - 기능어 · 두 글자 이하 낱말은 비우지 않는다.
  - 이름은 비우지 않는다. 문장 가운데의 대문자 낱말이나, 문항 대본에서 이름으로 본 첫머리 낱말이 이름이다.
  - 빈칸 수 = min(3, ⌈후보 / 4⌉)이다. 숫자 → 긴 낱말 → 앞 자리 차례로 고른다.
- 심화형: 글자 수만큼 밑줄을 긋는다. 문장 부호 · 아포스트로피 · 붙임표 · 시각의 쌍점은 미리 찍는다.
- 판정
  - 대소문자 · 앞뒤 부호 · 띄어쓰기 · 따옴표 꼴(’ = ')은 가리지 않는다.
  - 기본형은 숫자 표기(15 = fifteen · 25 = twenty-five)를 같게 본다.
  - 심화형은 글자 그대로만 본다.
- 점수: 문장마다 100/0 이다. 빈칸 없는 문장은 빼고, 넘긴 문장은 0 이다. 반올림한다.
- 치는 동안 맞는 글자까지만 받는 함수(`acceptedPrefix`)도 있다. 서일처럼 «맞는 글자만 들어간다».

**실전**
- 음성 끝 알림이 그 문항 음원 길이보다 이르면 거절한다(재생기 반올림 1초는 받아 준다).
- 마감은 음성 끝 + 10초다(망 여유 2초).
- 창을 닫아도 다음 요청 때 서버가 시각으로 남은 문항을 닫는다. 다음 문항은 앞 문항의 마감 시각에 나온 것으로 본다.
- 끝나지 않은 판이 있으면 새 실전을 시작하지 않고 그 판을 돌려준다.

**숙제**
- 회차를 고르면 거기서부터 학년 → 해 → 회차로 위로 간다. 사다리 끝에서 멈춘다.
- 유형을 고르면 고른 학년 안에서 그 유형만 되풀이한다.
- 그날 몫 = (시작일부터 전날까지의 숙제 날 수 × 하루 문항 수) 자리부터 하루 문항 수만큼이다.
- 밀린 몫을 넘기지 않는다(서일처럼 날마다 새 몫).
- 🔴 문항 차례는 숙제를 만든 때 얼린다(`sequence` 칸) — 세트가 늘어도 지난 날의 계획이 바뀌지 않는다.
- 학생은 **오늘(학원 날짜)** 계획에 있는 문항만 숙제로 연다(`409 NOT_TODAY`).

**검사표**
- ○ = 그날 문항을 모두 끝냄 · △ = 일부 · X = 하나도 안 함이다. 오늘 아직 안 한 날은 `open` 이고, 앞날은 비운다.
- 수행률 = ○ 날 / 지난 숙제 날이다. 오늘은 시작했을 때만 센다.
- 합격률 = 받아쓰기 합격 / 받아쓰기 한 문항 · 평균 = 받아쓰기 점수 평균 · «한 번에 맞힌 수»는 처음 답이 맞은 문항이다.
- 그날 계획에 없는 문항의 기록은 세지 않는다.

**기록**: 문항 한 판(run) 행에 다음을 칸으로 둔다(상태 JSON 과 언제나 같다 — 같은 함수 `itemRecord` 로 적는다).
- 처음에 맞혔나 · 틀린 횟수 · 다시 들은 문장 수 · 해석을 켰나
- 받아쓰기 형 · 점수 · 합격 · 횟수 · 걸린 시간
회차 기록 = 그 회차 판들 + 실전 행이다. 숙제의 날 기록 = 숙제 id · 날짜가 붙은 판들(표를 따로 두지 않았다 — 반 30명 × 13일 × 20문항이라도 판 7,800행이다).

## 2. 지시서와 달리 한 것 둘

1. **학생 API 자리.** 지시서는 `/api/learn/english-listening/practice/**` 였지만 `/api/english/learn/listening/practice/**` 에 두었다.
   - `src/app/api/learn/` 은 영어 울타리(`englishFence.test.ts`)의 금지 뿌리라, 거기 둔 라우트는 영어 모듈을 부를 수 없다.
   - 기존 학생 듣기 API(`/api/english/learn/listening`)가 같은 까닭으로 그 자리에 있다.
   - 학생 메뉴 정책은 이미 그 접두어를 `english-listening` 메뉴로 묶는다.
2. **숙제 표.** 기존 듣기 배정 `EnglishListeningAssignment` 를 먼저 봤다.
   - 그 표는 «교사가 만든 세트의 발행본(`publication_id` 필수) 하나를 반(`class_id` 필수)에 한 번» 거는 꼴이다.
   - 날마다 다른 문항이 도는 숙제(회차 사다리 · 요일 · 기간)와 학생 단위 대상을 담지 못한다.
   - 그래서 새 표를 두되, 같은 결(owner_id · branch_id · 대상 표 · revision CAS)로 지었다.

## 3. 표 초안 — 🔴 미적용

`prisma/drafts/listening-practice-tables.sql` 이다. `schema.prisma` 는 건드리지 않았다(코드는 원시 SQL 로만 쓴다).

| 표 | 내용 |
|---|---|
| `english_listening_practice_homework` | 숙제 — 만든 교사 · 지점 · 설정 · 얼린 문항 차례 · 기간 · 취소 |
| `english_listening_practice_homework_target` | 숙제를 받는 학생(반으로 걸었으면 그 반) |
| `english_listening_practice_run` | 문항 한 판 — 혼자 연습 또는 숙제의 그날 한 문항. 상태 · 받아쓰기 채점 · 기록 칸 |
| `english_listening_practice_exam` | 실전 한 판 — 상태 · 채점 · 점수. 학생마다 열린 판 하나 |

- 순서는 **DB 먼저 · 코드 나중**이다. 표가 없으면 연습 API 가 503 으로 답한다(500 이 아니다).
- 시험이 PGlite 에 이 파일을 그대로 적용해 흐름 전부를 돌린다.
- 세트 · 문항 id 에는 FK 를 걸지 않았다. listen-core 의 세트 저장소가 아직 없어서다.

## 4. 시험

모두 `--maxWorkers=2`, 관련 파일만 돌렸다.

| 시험 | 수 |
|---|---|
| `listeningPracticeDictation.test.ts` | 19 |
| `listeningPracticeFlow.test.ts` | 9 |
| `listeningPracticeExam.test.ts` | 7 |
| `listeningPracticeHomework.test.ts` | 10 |
| `listeningPracticeReport.test.ts` | 5 |
| `listeningPracticeService.test.ts` | 9 |
| `listeningPracticeHttp.test.ts` | 6 |
| `listeningPracticeRouteAccess.test.ts` | 2 |

- 서비스 시험은 PGlite + 초안 SQL + Prisma 6 매개변수 형 흉내로 돈다(교훈 2026-11-25).
- 서비스 시험은 연습 코드의 SQL 매개변수가 모두 형을 적었는지도 센다. 그 자가 눈멀지 않았는지 먼저 잰다.
- 함께 돌린 가드: `studentRouteAccess` · `englishListeningRouteAccess` · `englishFence` · `errorLogRouteCoverage` · `listeningPracticeContract`(listen-core) — 통과.
- 합계 13파일 148개 통과 · `npm run type-check` 통과 · 바뀐 파일 ESLint 깨끗.
- ⚠️ `kstDate.test.ts` 는 main 에서 이미 빨갛다. exam-analysis 셋 · `src/lib/stepwise/flow.ts` 가 «+9시간»을 다시 적었다. 이 가지의 파일은 아니다.
- 못 잰 것
  - 개발 서버로 두 라우트(기존 catch-all 옆의 `practice/[[...path]]`)가 실제로 갈리는지는 띄워 보지 않았다(갈래 메모리 규칙).
  - 운영 Prisma 로 SQL 을 돌린 적이 없다. 표가 적용되지 않았기 때문이다.

## 5. 이어서 할 것

- **세트 연결(listen-core)**: 운영의 `catalog` 는 지금 503 이다. listen-core 가 세트 저장소를 세우면 `PracticeCatalog`(`get` · `summaries`) 둘을 그 저장소로 채운다.
- **연습 음원 재생**: 지금 음원 접근(`mediaAccess`)은 발행 · 배정을 거쳐서만 학생에게 열린다. 연습 세트의 `audio.assetId` 를 학생에게 여는 길이 따로 있어야 한다. listen-core 와 함께 정할 일이다.
- 화면: 학생 한 문항 · 받아쓰기 · 실전 · 교사 숙제 설정 · 검사표 — Wire 를 고르신 뒤에 짓는다.

## 6. 여쭐 것 (원장님)

1. **실전 모드를 넣을지**(Wire 와 함께). 넣는다면 다음 둘도 정해 주셔야 한다.
   - 점수 띠의 이름 · 경계. 지금은 100점 환산 90 · 75 · 60 · 40 을 임시로 두었다.
   - 유형 묶음 다섯의 이름. 중심 내용 · 관계 맥락 · 세부 정보 · 그림 도표 숫자 · 응답이고, ELTO 의 영역 이름 · 배점은 옮기지 않았다.
2. **듣기 단계에 발문 · 보기를 보일지.** 지금은 서일처럼 글자 없이 듣고 문제 단계에서 보인다. 실제 시험지는 보면서 듣는다.
3. **밀린 숙제를 나중에 해도 되나.** 지금은 오늘 몫만 열린다. 서일은 유효 기간(1~30일)이 있다.
4. **끝낸 숙제 문항을 그날 다시 풀게 할지.** 지금은 같은 날 같은 문항은 한 판이다.
5. **달력 ○ 의 뜻.** 지금은 «그날 문항을 모두 끝냄»이고, 받아쓰기 합격은 따로 센다. 합격까지 해야 ○ 로 할지.
6. **기본형 빈칸 수.** 후보 넷마다 하나 · 많아도 셋이다. 서일 지면과 견주어 보실지.
7. **혼자 연습의 받아쓰기 기본값.** 지금은 전부 · 형은 학생이 고름 · 합격선 70 · 미달이어도 끝이다.
8. 서일 숙제 설정 중 이번에 **안 지은 것**이 필요하신지.
   - 문제 시간(2배 · 3배) · 힌트 단계 · 틀린 뒤 지연 시간
   - ClozeTest · 교과서 레슨 듣기
   - 출제 시각 · 유효 기간 · 멈춤 · 단축키
9. **넣지 않은 것**(결정 대기): 포인트 · 랭킹 · 카카오톡 성적표 보내기 · 인증서.
10. **표 초안 적용**(DB 먼저) — 리드가 여쭌다.
