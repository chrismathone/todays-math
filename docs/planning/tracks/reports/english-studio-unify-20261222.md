# 오늘 영어 — AI 문제 제작 · 자료은행 · 영어듣기 통일 조사 (2026-12-22)

조사와 Wire 만 했다. **구현 · DB 쓰기 · 푸시 없음.** 시안: [`docs/design/mockups/english-ai-studio-wire-20261222.html`](../../../design/mockups/english-ai-studio-wire-20261222.html)

## 0. 요청 (원장님 2026-12-22, 원문 차례대로)

1. «문제 만드는건 듣기/지문 모든거 포함해서 ai 문제 제작으로 이동 (오늘 영어)» — 영어듣기 «만들기» 탭과 «새 자료 만들기» 단추를 가리키심
2. «자료 은행도 ai 문제제작과 뭔가 겹치는데 하나로 통일해도 될듯.»
3. «병합하면서 ai 문제 제작 내부도 깔끔하게 리팩토링.»
4. «필요없는거 쳐내고»

범위: 오늘 영어 옆 메뉴의 금 아래 셋 — «AI 문제 제작»(`english-maker`) · «영어듣기»(`english-listening`) · «자료은행»(`english-bank`).
범위 밖: 수학 · 듣기평가 연습의 학생 흐름과 교사 «학생 화면» 단추(다른 작업자 — `src/components/learn/english-listening/**` ·
`src/components/english/listening/practice-teacher/**` · `src/lib/english/listening/practice/**` 는 읽기만 했다).

## 1. 한눈에

- **세 메뉴가 «자료 등록 → 문제 만들기 → 보관»을 세 벌 갖고 있다.** 지문은 세 곳(시험 자료 · 지문은행 · 세트의 제작 지문),
  듣기 자료 목록은 두 곳(영어듣기 «듣기 자료» · 자료은행 «듣기은행» — 같은 표), 듣기 «직접 만든 자료» 등록은 두 길이다.
- **운영 DB 에는 쓴 흔적이 사실상 없다**(§4). 세 메뉴의 행은 전부 관리자 계정의 시험용 — 시험 1 · 세트 2 · «[청취 샘플]» 3 ·
  지문 0 · 발행 0 · 배정 0. 그래서 합칠 때 옮길 데이터가 없다. 걷는 근거는 «안 써서»보다 «겹쳐서»다(원장님이 아직 운영에서 안 쓰셨다).
- 가장 큰 배선 낭비는 **자료은행 → AI 문제 제작 넘김**이다. 지문은행에서 «이 지문으로 문제 만들기»를 누르면 셸이 화면을 바꾸고
  씨앗(`EnglishBankMakerSeed`)을 `UnifiedWorkspace` → `EnglishStudio` → `EnglishMakerView` 로 세 번 넘긴다(`bankSeed` ·
  `readyBankSeed` · `acceptBankSeed` · `onBankSeedHandled`). 한 화면이 되면 이 고리 전체가 «같은 화면 안에서 고르기»로 준다.
- 권고: **Wire B «만들기 먼저 · 탭 둘(만들기 · 자료함)»**. 차점 A «자료 먼저». 근거 §7.

## 2. 기능 전수 지도

셸 배선: `src/components/unified/UnifiedWorkspace.tsx` 의 `englishNav`(401행) — 금 위 5(오늘의 작업 · 시험지 만들기 · 문제 추출 ·
기출분석 · 내 시험지) · 금 아래 3(AI 문제 제작 · 영어듣기 · 자료은행). 메뉴 값은 `src/contracts/accountAccess.contract.ts`.
AI 문제 제작은 `EnglishStudio`(뷰 `english-maker`) 안에, 영어듣기는 `ListeningStudio`, 자료은행은 `EnglishResourceBank` 가 그린다(2775~2825행).

### 2.1 AI 문제 제작 (`english-maker`)

| 기능 | 부품 | API | 읽는/쓰는 표 | 나가는 곳 |
|---|---|---|---|---|
| 시험 고르기(필수) | `EnglishExamPicker` | `GET /api/english/exams` | `english_exam` 읽기 | 시험이 없으면 화면이 «첫 시험을 등록해 주세요»로 막힌다. 등록은 «오늘의 작업» 권한(`english-school`)만 |
| 방식 1 · AI 문제 제작(기본) | `EnglishMakerView` `tab="api"` | `POST /api/english/generate`(저장 안 함 · Claude Sonnet 5.5 — `ENGLISH_AI_VENDOR` 로 luna · deepseek) | — | 시작점 «AI로 원문부터» / «기존 원문으로»(원문 유지 · 변형) · 난이도 · 문항 수 3/5/6/8 · 지문 길이 · 유형 13 |
| 방식 2 · 원문 복원 연습 | `tab="cloze"`(«다른 제작 방식» 접힘 안) | 없음(브라우저 `makeCloze`) | — | |
| 방식 3 · 외부 자료 가져오기 | `tab="chatgpt"`(접힘 안) | 없음(요청문 복사 → ChatGPT → 붙여넣기 → `parseChatgptResult`) | — | 거절 시 «수정 요청문 복사»(25 §12.13) |
| 저장한 자료 불러오기 | 고르기 상자 | `GET /api/english/exams/{id}/materials` | `english_material` 읽기(그 시험의 글 자료만) | |
| 은행 지문 연결 | `bankSeed` | `POST /api/english/passages/{id}/prepare` | `english_passage` 읽기 | |
| 초안 저장 | 결과 칸 | `POST /api/english/exams/{id}/sets` | `english_question_set` 쓰기(+ 은행 지문이면 `english_passage_use`) | 저장하면 «내 시험지» 편집 화면(`EnglishEditor`)으로 간다 → `/english/sets/{id}/print` 학생용 · 교사용 A4 → «시험지 만들기» 문항은행(`questionBank.ts` 가 `english_question_set` 을 읽는다) |

화면 안의 군더더기: 메뉴 이름과 같은 «AI 문제 제작» 단추가 방식 줄 첫 단추로 또 있다 · 나머지 둘은 «다른 제작 방식» 접힘 속 ·
`EnglishMakerView.tsx` 한 파일 1,647줄(세 방식 + 은행 씨앗 + 저장 실패 처리).

### 2.2 자료은행 (`english-bank`) — 탭 «지문은행» · «듣기은행»

| 기능 | 부품 | API | 표 | 나가는 곳 |
|---|---|---|---|---|
| 지문 등록 · 편집 | `PassageEditor` | `POST /api/english/passages` · `PATCH …/{id}` | `english_passage` · `_revision` · `_receipt` 쓰기 | |
| 기존 자료 가져오기 | `PassageImport` | `POST /api/english/passages/import` | `english_material` · `english_question_set` 읽기 → `english_passage` 쓰기 | |
| 검색(제목·원문 · 학년 · 출처 · 보관 상태) · 상세 | `PassageBank` | `GET /api/english/passages` · `…/{id}` · `…/{id}/sets` | 읽기 | 상세: 원문 · 이용 범위 · «이 지문으로 만든 문제» · 같은 본문 중복 후보 |
| 이용 근거 확인 | `PassageRights` | `POST …/{id}/rights` | `english_passage.rights` | 외부 모델 전송 · 학생 배포의 근거 — 법적 안전장치 |
| 이 지문으로 문제 만들기 | `PassagePrepare`(시험 고르기 + 경로 원문 복원 / ChatGPT / AI 생성) | `POST …/{id}/prepare` | 읽기 | 셸이 AI 문제 제작으로 화면을 바꾸고 씨앗을 넘긴다 |
| 보관 · 보관 해제 | `PassageArchive` | `DELETE …/{id}`(지우지 않고 보관) | `archived_at` | |
| 듣기 검색(학년 · 출처 · 연도 · 회차) · 상세 재생 · 대본 | `ListeningBank` · `ListeningBankMaterial` | `GET /api/english/listening/bank` · `sets/{id}` | `english_listening_set` 읽기 | «원본 편집» → 영어듣기로 화면 바꿈 |
| 원본 등록(직접 제작한 듣기 자료 · 전국 영어듣기능력평가) | `ListeningAssessmentImport` | `POST …/listening/sets` + 음원 올리기 + `review` | `english_listening_set`(`uploaded_assessment`) · `_media_*` 쓰기 | 전국 원본은 서버 스위치 `listeningNationalImportEnabled`(값 `on`) 뒤 |
| 장바구니 → 듣기 시험지 | `ListeningBankMaterial` 장바구니 | `GET sets/{id}/compose-source` · `POST /compose` | 새 `english_listening_set`(`assembled`) 쓰기 | `/english/listening/sets/{id}/draft-print` 학생용 · 교사용 · «검수·학생 배정» → 영어듣기 |

권한: 듣기은행 탭은 `english-bank` **와** `english-listening` 이 둘 다 있어야 보인다(`EnglishResourceBank.tsx`).

### 2.3 영어듣기 (`english-listening`) — 탭 «듣기 자료» · «만들기» · «과제와 결과» · «듣기평가 연습»

| 기능 | 부품 | API | 표 | 나가는 곳 |
|---|---|---|---|---|
| 듣기 자료 목록 · 상세 | `ListeningTeacherWorkspace`(`embedded`) | `GET …/listening/sets` · `sets/{id}` | `english_listening_set` 읽기 | **듣기은행과 같은 표 · 같은 상세(재생 · 대본)** |
| 수업 재생(교사 작업대) | `TeacherWorkbench` | 음원 주소 | 읽기 | 교실에서 묶음별 재생 · 대본과 해석 |
| 검수와 발행 | `ListeningReviewPanel` | `POST sets/{id}/review` · `/publish` | `english_listening_publication` · `_audit` 쓰기 | 발행본 인쇄 `/english/listening/sets/{id}/print` |
| 만들기 · «새 자료 만들기» | `ListeningDraftEditor` | `POST/PATCH …/sets` · 음원 올리기(MP3 · PCM16 WAV) | `english_listening_set`(`teacher_authored`) · `_media_asset/_blob/_storage_blob` 쓰기 | 손으로 쓰는 길이다 — **듣기에는 AI 생성이 아직 없다**(계획 문서의 «AI/TTS 후속») |
| 과제와 결과 | `ListeningAssignments` | `POST /assignments` · `GET assignments/{id}` · 방송 명령 · `GET /classes` | `english_listening_assignment` · `_revision` · `_target` · `_broadcast` · 학생 쪽 `_attempt` · `_receipt` · `_release` | 교사 방송 / 학생 개별 기기 · 학습 / 짧은 연습평가(3~5) · 학생별 결과 |
| 듣기평가 연습 | `PracticeTeacherPanel` (서버 스위치 뒤) | `…/listening/practice/**` | `english_listening_practice_*` | 범위 밖(다른 작업자) — 그대로 남긴다 |

### 2.4 이어지는 이웃(범위 밖이지만 통일안이 닿는다)

- «오늘의 작업»(`english` — 학교별 내신 대비): 시험 등록 · **시험 자료**(`english_material` — 파일 · 글 · 사진에서 글 읽기) · 출제 설정 · 세트 목록.
  AI 문제 제작의 «저장한 자료 불러오기»는 여기 자료를 읽는다.
- «내 시험지»(`english-library`): AI 제작 세트를 이미 줄로 세운다(`renderLibrary(setSource)`) — 통일안에 «만든 문제» 목록을 또 두면 겹친다.
- «시험지 만들기»(`english-questions`): `english_question_set` 문항을 골라 시험지(`workspace_document` `englishDraft`)로.
- 듣기 세트는 «내 시험지» · «시험지 만들기»에 안 들어간다 — 듣기의 출력은 draft-print · 발행본 인쇄 · 과제다.

## 3. 겹침 (큰 것부터)

1. **듣기 자료 목록 두 벌** — 영어듣기 «듣기 자료»와 듣기은행이 같은 `english_listening_set` 을 각각 목록 · 상세(재생 · 대본)로 그린다.
   은행에는 검색 · 장바구니, 영어듣기에는 수업 재생 · 검수·발행이 붙어 있어, 하나를 하려면 두 메뉴를 오간다(은행 «원본 편집» · «검수·학생 배정»은 화면을 바꾼다).
2. **지문이 사는 곳 세 곳** — 시험 자료(`english_material.content`, 시험에 매임) · 지문은행(`english_passage`, 독립) · 세트의 제작 지문
   (`english_question_set.passage`). 은행의 «기존 자료 가져오기»는 이 셋을 잇는 다리일 뿐이다.
3. **«이 자료로 문제 만들기»가 두 메뉴에 갈라져 있다** — 지문은행이 시험 고르기 · 경로 고르기(원문 복원 / ChatGPT / AI 생성)를
   한 번 하고, AI 문제 제작이 같은 고르기를 또 갖는다. 그 사이를 셸 씨앗 배선이 잇는다(§1).
4. **듣기 «직접 만든 자료» 등록 두 길** — 듣기은행 «직접 제작한 듣기 자료 등록»(문제지 PDF + 음원 → 문항 읽기)과 영어듣기 «만들기»(칸에 직접 쓰기 + 음원).
   결과는 같은 표의 다른 출처 표지(`uploaded_assessment` / `teacher_authored`)다.
5. **제작 방식 셋의 이름 · 자리** — 기본이 메뉴 이름과 같은 «AI 문제 제작» 단추이고 나머지 둘은 접힘 속 · 지문은행의 경로 고르기 이름(«ChatGPT» · «AI 생성»)과 다르다.
6. **시험(학교 · 시험 이름)에 묶인 제작** — AI 문제 제작은 시험이 없으면 아무것도 못 한다(`english_question_set.exam_id` NOT NULL). 은행은 시험 없이 연다. 듣기는 `examId` 선택값.
   같은 «만들기»인데 앞 조건이 셋 다 다르다.

## 4. 공유 DB 사용량 (2026-12-22 · 읽기만)

`.env` 의 공유 DB(Supabase — 문항 124,387 · `error_log` 마지막 기록 오늘 → 운영 DB). `$queryRawUnsafe` SELECT 만 돌렸다(§9).

| 표 | 행 | 처음 | 마지막 | 비고 |
|---|---:|---|---|---|
| `english_exam` | 1 | 2026-09-30 | 2026-09-30 | 관리자 계정 · «침산중 중3 2학기 중간고사» |
| `english_material` | **0** | — | — | 시험 자료 · 사진 읽기로 저장한 자료 없음 |
| `english_question_set` | 2 | 2026-10-01 | 2026-10-01 | 둘 다 `source=deepseek`(화면 «AI 생성») · 초안 · `meta` 없음. ChatGPT 0 · 원문 복원 0 · 최근 30일 0 |
| `english_passage` (+ `_revision` · `_use` · `_receipt`) | **0** | — | — | 지문은행은 한 번도 안 쓰였다 |
| `english_listening_set` (지운 것 빼고) | 3 | 2026-10-03 | 2026-10-03 (고침 10-04) | 셋 다 `teacher_authored` · 제목 «[청취 샘플] …» · 관리자 계정. `uploaded_assessment` 0 · `assembled` 0 |
| `english_listening_set` (지운 것) | 1 | 2026-12-11 | — | 듣기평가 연습(D-166)이 음원 79개를 붙여 둔 자리 · 지점 원장 관리자 계정 — 범위 밖 |
| `english_listening_media_asset` | 82 | | | 79 = 위 지운 세트(연습) · 3 = 청취 샘플 |
| `english_listening_publication` | **0** | | | 검수·발행 한 번도 없음 |
| `english_listening_assignment` · `_target` · `_attempt` · `_broadcast` · `_release` | **0** | | | 과제와 결과 · 교사 방송 · 학생 응시 한 번도 없음 |
| `english_listening_audit` | 12 | | 2026-10-04 | `set_updated` 6 · `review_rights` 3 · `set_created` 3 |
| `english_listening_practice_set` | 79 | 2026-12-11 | 2026-12-11 | 범위 밖(연습) · 숙제 0 · 응시(`_run`) 0 |
| `workspace_document` `englishExtraction` · `englishDraft` | 4 · 3 | 2026-12-08 | 2026-12-09 | 범위 밖(문제 추출 · 시험지) — 비교용 |
| 메뉴 차단 | 계정 20 중 14 · 지점 2 중 1 | | | 개인 `disabled_menus` 에 `english-maker` · `english-listening` · `english-bank` 가 들어 있다 |

읽는 법: 세 메뉴의 행은 전부 관리자 계정의 통합 검증 · 샘플이다. **원장님이 운영에서 쓰신 영어 제작 기록은 0** — 쓰신 것은 «문제 추출»(12-08~09)뿐.

## 5. «필요없는 것» 후보 — 권고만 (걷기는 원장님 결정)

| # | 후보 | 사용 근거 | 권고 | 까닭 |
|---|---|---|---|---|
| 1 | 자료은행 메뉴(`english-bank`) | 지문 0 · 듣기은행은 영어듣기와 같은 3행 | **AI 문제 제작으로 합침** | 겹침 1 · 2 · 3. 권한 키를 걷으면 `disabled_menus` 의 값 처리가 필요(§6) |
| 2 | 영어듣기 «듣기 자료» 탭 | 3행(샘플) · 발행 0 | **합침**(자료함으로) — 수업 재생 · 검수·발행의 자리는 원장님 결정(§8 Q5) | 듣기은행과 같은 표 · 같은 상세 |
| 3 | 영어듣기 «만들기» 탭 · «새 자료 만들기» 단추 | `teacher_authored` 3(샘플) | **AI 문제 제작으로 옮김**(요청 1) | |
| 4 | 듣기은행 «직접 제작한 듣기 자료 등록» | `uploaded_assessment` 0 | **«만들기»와 한 길로 합침** — 입력 둘(칸에 쓰기 / 문제지 PDF 올리기) | 겹침 4 |
| 5 | 지문은행 «기존 자료 가져오기» | 가져올 시험 자료 0 · 세트 2 | **걷기 후보** — 시험 자료를 자료함으로 합치면(§8 Q6) 다리가 필요 없다 | 겹침 2 |
| 6 | 은행 → 제작 씨앗 배선(`EnglishBankMakerSeed` · `bankSeed` · `readyBankSeed` · `acceptBankSeed` · `onBankSeedHandled` · 셸 `setBankMakerSeed`) | — | **걷음**(합치면 같은 화면 안 고르기) | 리팩토링 이득이 가장 큼 |
| 7 | AI 제작 «저장한 자료 불러오기» 고르기 상자 | `english_material` 0 | **자료함 고르기로 바꿈** | 자료가 한 곳이 되면 |
| 8 | 제작 방식 «외부 자료 가져오기»(ChatGPT 붙여넣기) | `source=chatgpt` 0 (생긴 뒤 한 번도) | **걷기 후보 — 원장님 확인 필요** | API 생성(Claude Sonnet 5.5)이 기본이 된 뒤 쓸 까닭이 줄었다. 다만 원장님 확정 «만들기 세 길 전부»(25 §0 ⑺)의 하나라 묻는다 |
| 9 | 제작 방식 «원문 복원 연습» | `source=cloze` 0 | **남김**(이름 · 자리만 정리) | AI 값이 안 드는 결정적 길 — 수업 자료로 쓰임새가 다르다 |
| 10 | «AI 문제 제작» 방식 단추(메뉴 이름 되풀이) · «다른 제작 방식» 접힘 | — | **걷음** — 방식 셋을 같은 줄 탭으로 | 겹침 5 |
| 11 | 듣기 EBS 공식 참조 API `GET /api/english/listening/references` | 늘 빈 목록(`faabacb1f` «Retire known external listening sources» 뒤 호환 진입점) · 부르는 화면 0 | **걷음** | 죽은 길. `accountRouteAccess.ts` 150행 허용 줄도 같이 |
| 12 | 듣기은행 출처 고르기 «음원 기반 재구성 자료» | 해당 문항 0 | **남김 · 검토** — 학생 화면 · 인쇄가 이 표지를 읽는다 | 연습(D-166) 쪽과 이어져 있을 수 있어 범위 밖과 맞춰 본다 |
| 13 | 듣기은행 전국 원본 등록(서버 스위치) | 0 · 스위치 기본 꺼짐 | **원장님 결정**(§8 Q7) — 연습 쪽에만 둘지 | 연습의 79세트는 다른 길로 들어왔다 |
| 14 | `ListeningTeacherWorkspace` 의 단독 모드(`embedded` 가 아닐 때) | 부르는 곳 0 | **걷음**(코드) | |
| 15 | 관리 화면 메뉴 이름(`accountAccess.contract.ts`) «학교별 내신 대비» · «문제 보관함» · «문제 만들기» | — | **이름 맞춤** — 옆 메뉴는 «오늘의 작업» · «내 시험지» · «AI 문제 제작» | 원장님이 메뉴를 켜고 끄실 때 이름이 다르다 |
| 16 | 과제와 결과 · 교사 방송 | 배정 0 · 방송 0 | **남김**(요청에서 영어듣기에 남길 것) | 쓰인 적은 없다는 사실만 적어 둔다 |
| 17 | 지문 «이용 근거»(rights) · 듣기 «사용 권리 확인» | — | **남김** | 외부 모델 전송 · 학생 배포의 법적 근거. 합치면 한 모양으로 |

## 6. 합칠 때 지킬 것

- **시험에 묶인 저장**: `english_question_set.exam_id` 가 NOT NULL · 시험 삭제에 연쇄 삭제. «시험 없이 만들기»를 하려면 칸을 선택값으로 바꾸는
  마이그레이션이 필요하다 — **DB 먼저 · 코드 나중**. 지금처럼 «저장할 때 시험 고르기»면 DB 무변경.
- **메뉴 키**: `english-bank` 를 걷으면 계정 14 · 지점 1 의 `disabled_menus` 에 남은 값을 어떻게 볼지(무시 / 걷어 냄)와,
  옛 주소 `#english-bank` 를 `#english-maker` 로 돌릴지. 계약 `WORKSPACE_MENUS` 에서 빼면 `normalizeWorkspaceMenus` 가 버린다 — 시험으로 잠근다.
  지점 원장 메뉴(`branch.owner_disabled_menus`)와 에이와 통로(`/api/integrations/eywa/v2/branch-menus`)도 같은 목록을 쓴다.
- **듣기 권한**: 지금 듣기은행은 `english-listening` 이 있어야 보인다. 합친 화면의 «듣기»를 무엇으로 열지(§8 Q8). 서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 는 그대로.
- **표는 그대로 둔다**: 지문은 `english_passage`, 듣기는 `english_listening_set`. 한 목록으로 보여도 저장은 갈라 둔다 — 영어 울타리 · 수학 `Problem` 무관(25 §1).
- **D-159(규칙 11)**: 자료 고르기는 `PickerDialog`, 지면 여러 쪽 보기는 `PaperStrip` 로. 새 고르기 벽을 짓지 않는다.
- **지면**: 세트 인쇄 · 듣기 draft-print · 발행본 인쇄의 모양은 안 바꾼다. 바꾸면 `/dev/print-check` 항목과 실물 검수(규칙 6).
- **다른 작업자 경계**: «듣기평가 연습» 탭과 그 부품 · 학생 화면은 손대지 않는다. 영어듣기 탭 줄에서 그 탭의 자리만 유지.
- **/dev 화면**: 바꾸는 화면에 /dev 가 생기면 `src/lib/devLauncher/registry.ts` 에 같은 커밋으로(규칙 12).

## 7. Wire 다섯 안 (시안 파일에 그림)

| 안 | 한 줄 | 옆 메뉴(금 아래) | 걷는 것 |
|---|---|---|---|
| A 자료 먼저 | 한 화면 목록 · 상세 — 지문 · 듣기를 한 목록에, 상세에서 «이 자료로 문제 만들기» | AI 문제 제작 · 영어듣기 | 자료은행 · 듣기 자료/만들기 탭 · 불러오기 상자 · 가져오기 · 씨앗 배선 |
| **B 만들기 먼저 (권고)** | 탭 둘 [만들기 · 자료함] — 지금 제작 화면이 첫 화면, 자료함은 10-03 확정 A안(목록+상세)을 옮김 | AI 문제 제작 · 영어듣기 | A 와 같음 + «만든 문제» 목록을 따로 안 둔다(내 시험지가 맡음) |
| C 단계 띠 | 1 자료 → 2 만들기 → 3 검토 → 4 내보내기 한 길 · 자료는 `PickerDialog` 안에서만 | AI 문제 제작 · 영어듣기 | 가장 많이 — 자료 관리 화면 자체(사용 이력 · 중복 후보 줄로 축소) |
| D 종류로 가름 | 탭 [지문 · 듣기] — 탭마다 왼쪽 자료 목록 + 오른쪽 작업대 | AI 문제 제작 · 영어듣기 | 자료은행 · 듣기 자료/만들기 탭 · 씨앗 배선 |
| E 최소 이동 | 지금 화면을 탭 다섯으로 옮기기만 [AI 제작 · 원문 복원 · 붙여넣기 · 듣기 만들기 · 자료함] | AI 문제 제작 · 영어듣기 | 자료은행 메뉴 · 듣기 «만들기»만. 겹침 1 · 2 는 남는다 |

권고 B 의 까닭:
1. 메뉴 이름이 «AI 문제 제작»이고 자료가 0행이라, 첫 화면은 빈 목록(A · D)보다 만들기 칸이 맞다.
2. 자료함 탭은 2026-10-03 원장님이 고르신 은행 A안(목록+상세)을 그대로 옮긴다 — 새 모양이 가장 적다.
3. 만든 지문 문제는 «내 시험지»가 이미 줄로 세운다 — 셋째 목록을 만들지 않는다.
4. 씨앗 배선 · 불러오기 상자 · 가져오기 다리가 «자료함에서 고르기» 하나로 준다(리팩토링 요청 3).
5. 단점: 듣기 자료의 «수업 재생 · 검수·발행»이 자료함 상세에 들어가 상세가 길어진다 — Q5 답에 따라 영어듣기 쪽으로 뺄 수 있다.

## 8. Hi-fi 전에 원장님께 여쭐 것

1. 다섯 안 가운데 어느 것으로 갈까요(A · B · C · D · E).
2. 시험(학교 · 시험 이름)을 **만들기 전에** 꼭 골라야 할까요, **저장할 때** 고르면 될까요, **없어도** 되게 할까요. (없어도 되게면 DB 칸 변경 — DB 먼저)
3. 듣기도 **AI 로 만들기**(대본 · 문항 생성 + 음성)까지 이번에 넣을까요, 지금 있는 «직접 쓰기 · 문제지 올리기»만 옮길까요. 지금 듣기에는 AI 생성이 없습니다.
4. 제작 방식 «외부 결과 붙여넣기(ChatGPT)»는 생긴 뒤 운영에서 0회입니다. 걷을까요. «원문 복원»은 남길까요.
5. 듣기 자료의 **수업 재생**과 **검수·발행**은 어디에 둘까요 — 자료함 상세 / 영어듣기(과제 쪽).
6. «오늘의 작업»의 **시험 자료**(파일 · 사진 읽기 — 운영 0행)도 자료함 하나로 합칠까요. 합치면 «기존 자료 가져오기»를 걷습니다.
7. **전국 영어듣기능력평가 원본 등록**(지금 서버 스위치 꺼짐)은 자료함에 둘까요, 듣기평가 연습 쪽에만 둘까요.
8. 메뉴 권한: «자료은행» 권한을 걷고 «AI 문제 제작» 하나로 열까요. 그 안의 «듣기»는 «영어듣기» 권한이 있는 계정에만 보이게 할까요.
9. 이름: «자료함» · «자료은행» · «내 자료» 가운데.

## 9. 잰 방법

`node --env-file=.env <스크립트>`(main 저장소에서 · 출력에서 접속 문자열 걸러 냄) · `@prisma/client` `$queryRawUnsafe` SELECT 만. 스크립트는 저장소 밖(작업 임시 폴더)에 두었다. 다시 잴 쿼리:

```sql
SELECT count(*)::int, min(created_at)::text, max(created_at)::text FROM english_exam;           -- material · question_set · passage* 도 같은 꼴
SELECT source, meta->>'path', status, count(*)::int FROM english_question_set GROUP BY 1,2,3;
SELECT document->'provenance'->>'kind', (deleted_at IS NOT NULL), count(*)::int FROM english_listening_set GROUP BY 1,2;
SELECT count(*)::int FROM english_listening_publication;  -- assignment · target · attempt · broadcast · release
SELECT kind, count(*)::int FROM english_listening_audit GROUP BY 1;
SELECT count(*) FILTER (WHERE 'english-bank' = ANY(disabled_menus))::int FROM "user";             -- branch 도
```
