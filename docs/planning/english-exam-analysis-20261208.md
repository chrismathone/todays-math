# 영어 기출분석 — 오늘 영어의 «기출분석» 메뉴 (2026-12-08 · 번호 없는 문서)

> 원장님 2026-12-08 «따로 워크트리 열어서 수학 기출분석같이 '영어 기출분석'을 따로 메뉴 만들기 시작할것» ·
> «슈퍼 관리자 전용으로 전부 보이게».
> 원장님 2026-12-07 «따로 분리시켜서 오늘영어쪽에 기출 분석으로 갈거야 … 따로 만들건 따로 만들고, 같이 쓸 수 있는건 같이 쓸것».
>
> 바탕: [mathlab 머지 검토](mathlab-merge-review-20261204.md) §6(영어 분석은 오늘 영어 쪽으로 따로) ·
> 수학 «기출분석» 이식(05 §8.23 · `src/lib/exam-analysis/` · `src/components/exam-analysis/`).

## 0. 한 줄

수학 «기출분석»의 뼈대(표 · 관문 · 범위 · 저장소 · 분석 엔진 · 시험지 화면 부품)를 **같이 쓰고**, 영어만의 것(지시문 · 단원표 ·
교과서 레슨 · 유형 · 능력 축 · 핵심 단어 · 문항 근거)은 **따로 둔다**. 1단계는 «메뉴 · 목록 · 올리기 · 기본 분석 · 시험지 한 장»이다.

## 1. 정해진 것

| 항목 | 값 | 근거 |
|------|----|------|
| 메뉴 자리 | 오늘 영어 옆 메뉴 금 위(공용), «문제 추출» 다음 · «내 시험지» 앞 | 수학 «기출분석»과 같은 차례(05 §8.23) · 원장님 2026-12-07 |
| 메뉴 이름 · 그림 | «기출분석» · 수학과 같은 그림 | 같은 자리 · 같은 일의 메뉴는 그림도 같다(옆 메뉴 시험) |
| 뷰 이름 | `english-exam-analysis`(주소 `#english-exam-analysis`) | 영어 뷰는 전부 `english` 로 시작(`workspaceProductBoot`) |
| 메뉴 키 | **`examAnalysis` 를 같이 쓴다** — 새 키 없음 | 새 키는 DB 메뉴 CHECK 를 바꿔야 한다. 영어 «문제 추출»이 `studio` 를 같이 쓰는 것과 같은 방식 |
| 관문 | 수학과 같다 — `EXAM_ANALYSIS_OPEN=false` 동안 최고관리자만. 나머지는 메뉴 없음 · 화면 없음 · API 404 | `examAnalysisAllowed` · `/api/exam-analysis/**` 는 관문이 한 판정으로 본다 |
| 보이는 범위 | «슈퍼 관리자 전용으로 전부 보이게» — 최고관리자는 모든 지점의 영어 시험지 | `examPaperScopeOf` 가 이미 `{}` 를 준다 |
| 표 | 같은 표 `mathlab_exam_paper`(`subject = ENGLISH`) · `mathlab_exam_analysis`(`questions` · `summary` 는 Json) | **마이그레이션 없음** — 과목 enum 에 ENGLISH 가 이미 있고 영어 결과 칸(`key_vocab` · `english_analysis` …)은 문항 Json 안에 산다 |
| 화면 꼴 | 수학 «기출분석» 화면 그대로 · 색만 오늘 영어 | 원장님 2026-12-07 · 과목판 화면은 시안 없이 |
| 수학에 없는 영어 화면 | H1 — mathlab 의 차례 · 문구 · 공식 그대로, 틀(글꼴 · 테두리 · 단추 · 강조색)은 오늘의수학 | 원장님 2026-12-07 |
| AI | 공용 Claude 전송(Sonnet 5.5 · effort low · 구조화 출력) | 머지 검토 §4 · 수학과 같은 전송 |

수학 목록은 영어 시험지를 보이지 않는다(이미 `subject: "MATH"` 로 거른다 · 시험 «영어 시험지는 이 메뉴에 없다»). 영어 목록도
수학 시험지를 보이지 않는다. 한 시험지는 한 메뉴에만 있다.

## 2. mathlab 영어 갈래 46파일의 처분

mathlab `src/` 아래 영어만의 파일 전부(머지 검토의 «35파일 · 9,200줄»은 학습 자료 `data/english/` 9파일을 따로 센 수다 —
여기서는 같이 센다. 모두 46파일 · 11,476줄).

- **같이 쓸 것** — 오늘의수학에 이미 있는 수학 이식의 부품을 넓혀 쓴다(영어판을 따로 짓지 않는다).
- **따로 만들 것** — 영어만의 내용. 오늘의수학 안 영어 자리(`src/lib/exam-analysis/english/` · `src/components/english/exam-analysis/`)에 둔다.
- **들이지 않을 것** — 요금제 · 데모 계정 · Gemini 시절 장치 · mathlab 전용 보관 방식.

### 2.1 화면(app · components)

| 파일 | 줄 | 처분 | 단계 | 오늘의수학 자리 · 메모 |
|------|---:|------|------|----------------------|
| `app/(teacher)/exam-analysis/english/AnalysisDetail.tsx` | 441 | 따로 만들 것(머리 · 탭) + 같이 쓸 것(PaperFrame · PaperHead · SubTabs) | 1 | `components/english/exam-analysis/EnglishPaperScreen.tsx`. 데모 막음(`useSubscription`)은 들이지 않는다. 총평 칸 · «학습 대책» 탭은 2 · 3단계 |
| `app/(teacher)/exam-analysis/english/EnglishCommentarySection.tsx` | 176 | 따로 만들 것 | 2 | 요금제 · 데모 잠금 문구는 들이지 않는다 |
| `app/(teacher)/exam-analysis/english/EnglishCommentaryView.tsx` | 153 | 따로 만들 것 | 2 | |
| `app/(teacher)/exam-analysis/english/EnglishCommentary.module.css` | 67 | 들이지 않을 것 | 2 | 틀은 오늘의수학 것으로 다시 짓는다(H1) |
| `app/(teacher)/exam-analysis/english/commentary-copy.ts` | 91 | 따로 만들 것(문구 그대로) | 2 | |
| `app/api/exam-analysis/[id]/english-study/route.ts` | 206 | 따로 만들 것 | 3 | `/api/exam-analysis/english/[id]/study`. `getExamScope`(데모) 대신 `examAnalysisActor` |
| `components/exam-analysis/EnglishStudyStrategyTab.tsx` | 622 | 따로 만들 것 | 3 | |
| `components/exam-analysis/EnglishLevelStrategies.tsx` | 91 | 따로 만들 것 | 3 | |
| `components/exam-analysis/EnglishTopicStrategies.tsx` | 91 | 따로 만들 것 | 3 | |
| `components/exam-analysis/english/AnalysisResultView.tsx` | 1185 | **같이 쓸 것** — 수학 `BasicAnalysis` 를 과목 축으로 넓힌다 | 1 | 유형 6 · 능력 4 · 듣기는 듣기 문항일 때만 · 변별 문항 절 없음 · 서술형 절 영어 문구 · «AI 추정» 알림 · 난이도 색 계단은 오늘 영어 색 |
| `components/exam-analysis/english/charts/TypeRadarChart.tsx` | 251 | **같이 쓸 것** — 수학 능력 방사형을 축 목록으로 넓힌다 | 1 | 영역 축은 내신 5유형(듣기 문항이 있으면 듣기 더함) · 능력 축은 영어 4능력 |
| `components/exam-analysis/english/AnalysisCommentTab.tsx` | 309 | **같이 쓸 것** — 수학 «AI 코멘트» 목록(`CommentList`) | 1 | 문항별 핵심 단어 · 구문 칩은 4단계(근거 편집과 같이) |
| `components/exam-analysis/english/topic-options.ts` | 19 | 따로 만들 것 | 1 | 영어 단원 고르기 목록(`TopicGroup` 꼴) — `english/topics.ts` 에 합친다 |
| `components/exam-analysis/english/EnglishEvidencePanel.tsx` | 144 | 따로 만들 것 | 4 | 출처 · 세부 유형 · 채점 조건 분석표 |
| `components/exam-analysis/english/EnglishEvidenceEditor.tsx` | 119 | 따로 만들 것 | 4 | |

### 2.2 분석 · 자료(lib)

| 파일 | 줄 | 처분 | 단계 | 오늘의수학 자리 · 메모 |
|------|---:|------|------|----------------------|
| `lib/exam-analysis/english/constants.ts` | 138 | 이미 있음 | — | `src/lib/exam-analysis/english/constants.ts` |
| `lib/exam-analysis/english/question-evidence.ts` | 176 | 이미 있음 | — | 같은 자리 |
| `lib/exam-analysis/english/prompt-builder.ts` | 543 | 따로 만들 것(**지시문 글자 그대로**) | 1 | `english/prompt-builder.ts`. DB 템플릿 · 오류 패턴 · 레퍼런스는 `mathlab_*` 표(수학 이식과 같은 방식) |
| `lib/exam-analysis/prompt-config-english.ts` | 585 | 따로 만들 것(글자 그대로) | 1 | `english/prompt-config.ts` |
| `lib/exam-analysis/english-topics.ts` | 61 | 따로 만들 것 | 1 | `english/topics.ts` — 프롬프트 허용 단원 · 단원 고르기 한 원천 |
| `lib/exam-analysis/english-textbooks.ts` | 1020 | 따로 만들 것(자료 그대로) | 1 | `english/textbooks.ts` — 올리기의 교과서 · 레슨 출제범위 · 프롬프트의 레슨 설명 |
| `lib/exam-analysis/english/question-evidence-prompt.ts` | 29 | 따로 만들 것 | 1 | 지시문의 «문항별 근거 기록» 절 |
| `lib/exam-analysis/english-study-pack.ts` | 310 | 1단계는 `isEnglishStudyJunk` 만, 나머지 따로 만들 것 | 1 · 3 | 핵심 단어 · 구문 거르기는 분석 걸음에 쓴다 |
| `lib/exam-analysis/english-study-extract.ts` | 115 | 따로 만들 것 | 3 | Gemini `callExamVision` 대신 공용 Claude 전송. 로컬 파일 읽기(`fs`)는 들이지 않는다 |
| `lib/exam-analysis/english/question-evidence-schema.ts` | 56 | 따로 만들 것 | 4 | 문항 근거 저장 검증 |
| `lib/exam-analysis/english/commentary/context.ts` | 407 | 따로 만들 것 | 2 | |
| `lib/exam-analysis/english/commentary/generate.ts` | 171 | 따로 만들 것 | 2 | 공용 Claude 전송으로 |
| `lib/exam-analysis/english/commentary/index.ts` | 13 | 따로 만들 것 | 2 | |
| `lib/exam-analysis/english/commentary/migrate.ts` | 23 | 따로 만들 것 | 2 | 재분석 때 총평 옮기기 — 2단계에서 분석 걸음에 잇는다 |
| `lib/exam-analysis/english/commentary/prisma-store.ts` | 137 | 들이지 않을 것 | 2 | mathlab prisma 보관 — `mathlab_exam_analysis_extension` 위에 오늘의수학 방식으로 다시 짓는다 |
| `lib/exam-analysis/english/commentary/prompt.ts` | 163 | 따로 만들 것 | 2 | |
| `lib/exam-analysis/english/commentary/schema.ts` | 370 | 따로 만들 것 | 2 | 목록의 «총평» 상태 판정(`readEnglishCommentaryState`)도 여기 |
| `lib/exam-analysis/english/commentary/service.ts` | 288 | 따로 만들 것 | 2 | |
| `lib/exam-analysis/english/commentary/signature.ts` | 74 | 따로 만들 것 | 2 | |
| `lib/exam-analysis/english/commentary/validate.ts` | 537 | 따로 만들 것 | 2 | |
| `lib/exam-analysis/shared/english-level-strategy.ts` | 33 | 따로 만들 것 | 3 | |
| `lib/exam-analysis/shared/english-topic-strategy.ts` | 81 | 따로 만들 것 | 3 | |
| `lib/exam-analysis/data/english/*.ts` (9파일) | 2,248 | 따로 만들 것 | 3 | 학습 대책 자료(`commonMistakes` · `killerPatterns` · `levelStrategies` · 중고 교육과정 · `strategyMatchers` · `recommendedBooks` · `types` · `index`). 수학의 `data/curriculum/` 과 같은 자리 꼴 |

### 2.3 영어 갈래가 섞인 공용 파일(영어만의 파일은 아니다)

| mathlab 파일 | 영어 갈래 | 오늘의수학에서 |
|---|---|---|
| `lib/exam-analysis/ai-engine.ts` | 과목 키 · 핵심 단어/구문 파싱 · `english_analysis` 파싱 | **같이 쓸 것** — `engine.ts` 에 과목 판(profile)을 주입한다. 엔진은 영어 파일을 import 하지 않는다 |
| `app/api/exam-analysis/[id]/analyze/route.ts` | 지난 근거 검토 보존 · 총평 옮기기 | **같이 쓸 것** — `analyzeRun.server.ts` 에 과목 판. 총평 옮기기는 2단계 |
| `app/api/exam-analysis/route.ts` · `ExamPaperList.tsx` | 과목 칸 · 영어 총평 상태 | 같이 쓸 것 — 목록 부품을 과목별 API 로 넓힌다. 과목 칸은 두지 않는다(메뉴가 과목을 가른다) |
| `components/exam-analysis/ExamUploadForm.tsx` · `ExamScopeSelector.tsx` | 과목 고르기 · 영어 세부 과목 · 교과서 · 레슨 출제범위 | 같이 쓸 것 — 수학 `UploadForm` 에 영어 판(자료는 영어 쪽이 넘긴다). 과목 고르기 칸은 없다(메뉴가 과목을 정한다) |
| `app/api/exam-analysis/[id]/questions/[questionNumber]/route.ts` | 영어 유형 · 능력 허용값 · 근거 저장 | 1단계: 영어 허용값으로 고치기(유형 · 능력 · 난이도 · 단원 · 배점). 근거 저장은 4단계 |
| `analyze-extended` · `generate-v4` · `commentary-agent` · `orchestrator` | 영어 총평 길 · 수학 총평 길 막음 | 2단계 |
| `trends` 라우트 · 화면 | 과목 거르기 | 5단계 |

## 3. 1단계 — 이번 가지

### 3.1 짜임

```
옆 메뉴 «기출분석»(영어)  → 뷰 english-exam-analysis
  └ EnglishExamAnalysisView   (components/english/exam-analysis/)
       ├ 목록 · 머리       = 수학 ListTop · ListScreen (과목 API 를 넘겨 받는다)
       ├ 시험지 올리기     = 수학 UploadForm + 영어 판(세부 과목 · 교과서 · 레슨)
       └ 시험지 한 장      = EnglishPaperScreen
             PaperFrame · PaperHead(«영어» 꼬리표 · «시험 추정 난도») · SubTabs · CommentList  ← 같이
             BasicAnalysis(영어 축 · 오늘 영어 색 계단)                                   ← 같이(넓힘)

API  /api/exam-analysis/english            GET 목록 · POST 만들기(subject ENGLISH)
     /api/exam-analysis/english/[id]       GET · PATCH · DELETE
     /api/exam-analysis/english/[id]/analyze                   POST 기본 분석
     /api/exam-analysis/english/[id]/questions/[questionNumber] PATCH 문항 고치기(영어 허용값)
     (서명 올리기 주소 /api/exam-analysis/signed-upload-urls 는 그대로 같이 쓴다)

분석  runExamAnalysis(과목 판) → 영어 지시문(en-v1.5.0) → analyzeExam(과목 판) → 같은 표에 저장
```

- 영어 API 는 수학 API 와 **다른 주소**다. 수학 라우트는 계속 수학만 읽는다 — 한 주소가 두 과목을 받지 않는다.
- `/api/exam-analysis/**` 아래라 관문 · 오류 기록 전수 시험 · 라우트 처리기 전수 시험이 저절로 영어 라우트를 센다.
- 공용 파일(`engine.ts` · `analyzeRun.server.ts` · `papers.server.ts`)은 영어 파일을 import 하지 않는다. 영어 판은 영어 라우트가 넘긴다.
  영어 화면은 `src/components/english/` 울타리 안이라 수학 화면이 import 하지 못한다(영어 울타리 시험).

### 3.2 분석 — 수학과 다른 것

| | 수학 | 영어 |
|---|---|---|
| 지시문 | `MathExamPromptBuilder` | `EnglishExamPromptBuilder`(mathlab 글자 그대로 · `en-v1.5.0`) |
| 끝에 붙이는 표기 규칙 문단 | 붙인다(수학 측정으로 단원 일치를 올린 것) | **붙이지 않는다** — 수학 단원표를 가리키는 문단이고 영어로는 재지 않았다 |
| 단원 정본화(`canonicalTopic`) | 한다 | 안 한다(mathlab 영어와 같다) |
| 문항 칸 | — | `key_vocab` · `key_structures`(각 6개 · 거르기 `isEnglishStudyJunk` · 뜻 40자) · `english_analysis`(근거 기록 — 모르는 값은 미확인) |
| 재분석 | 선생님이 고친 칸 다시 입힘 | 같고, 지난 근거 검토(`english_analysis_review`)도 보존(`preserveEnglishQuestionReview`) |
| 기록 판 | `… / prompt v1.x+nr1` | `… / prompt en-v1.5.0` |

### 3.3 화면 — 수학과 다른 것(H1 · mathlab 영어 화면의 차례 · 문구)

- 머리: 꼬리표 «영어» · 난이도 카드 이름 «시험 추정 난도»(mathlab 영어 `AnalysisDetail`).
- 기본 분석 차례(mathlab `english/AnalysisResultView`): 신뢰도 → 배점 인식 불안정 → 배점 제안 → 난이도 도넛 · 영역/능력 방사형 →
  단원 → 서술형(배점을 믿을 때) → 배점 차트(배점을 믿을 때) → «난도는 AI 추정 또는 교사 판단입니다 …» 알림 → 문항별 분석 표.
  **변별 문항 절은 없다**(mathlab 영어에 없다).
- 문항 표의 유형 고르기: 영어 6유형(듣기는 그 문항이 듣기일 때만) · 능력 4(정확성 · 이해력 · 추론력 · 표현력) · 단원은 영어 단원표.
- 서술형 절: «평균 난이도» 아래 «AI 추정·교사 판단», 알림 «서술형 배점은 전체의 N%입니다. 실제 변별력은 학생 응답으로 확인해야 하며, 부분점수·감점은 문항별 채점 기준을 따릅니다.»
- 색: 강조색은 `[data-product="english"]` 의 `--learn-accent`(장미색). 난이도 다섯 칸 색 계단은 수학의 코발트 계단 대신 같은 짜임의
  장미색 계단(1 → 5 짙어짐, 3 · 4 · 5 칸 글자는 흰색).
- 학교 경향 탭은 5단계에서 섰다(아래 §4). 총평 칸은 2단계, 학습 대책 탭은 3단계에서 섰다(§4).

### 3.4 올리기

- 수학 올리기와 같은 판정 함수(`examUploadTargetOr403` · `examAnalysisCanUpload`)를 부른다. 과목은 서버가 ENGLISH 로 박는다.
- «지점 없는 최고관리자도 올리기»(main `1700a99da`)를 받은 뒤 목록 · 만들기 몸통을 `paperRoutes.server.ts` 한 함수로 모았다 —
  수학 · 영어 라우트는 과목만 넘긴다. 지점 없는 최고관리자는 `none` 폴더의 파일로 지점 칸이 빈 영어 시험지를 만든다(수학과 같다).
  🔴 그 마이그레이션(`20261208170000_mathlab_exam_no_branch`)은 공유 DB 에 아직 적용 전이다 — DB 먼저 · 코드 나중.
- 양식: mathlab 영어 갈래 그대로 — 세부 과목(학년에 과목이 여럿일 때) → 교과서 → 레슨 출제범위(고르기 창 · D-159). 중3 은 «중3은 2027 적용 — 단원 미공고».
  파일명 자동 채움은 영어 약어(영1 · 영2 · 공영1 · 공영2 · 영어 · 독작 · 회화)를 읽는다.

## 4. 다음 단계

| 단계 | 내용 | 들어갈 것 | 먼저 볼 것 |
|------|------|-----------|-----------|
| 2 | **영어 총평** — 2026-12-09 수학 총평지(V3)로 올렸다 · 옛 영어 총평 걷음(DB 0행 확인 · 아래) | 영어 판 `english/commentary/`(v3 · v3Run · 바탕 · 서명 · 주장 규칙) · 총평 띠 · 목록 «총평» 상태(영어 판정) · 재분석 때 총평 옮기기 | 영어 총평지는 수학 총평 칸에 표지 `_subject` 로 가른다. 요금제 문구는 들이지 않는다 |
| 3 | **학습팩 · 학습 대책** — **했다(2026-12-08 · 가지 커밋, 미병합 · 아래)** | `english-study` 라우트 · study-pack · study-extract · `data/english/` 9 · 전략 화면 3 · 공용 전략 2 | 원장님 승인(2026-12-08 «그대로 진행») |
| 4 | **문항 근거 편집** | 근거 분석표(EvidencePanel) · 편집기 · 저장 검증 · 문항 PATCH 의 `english_analysis` · AI 코멘트의 핵심 단어 · 구문 칩 | 교사 기록과 AI 추정을 가르는 표지(mathlab 그대로) |
| 5 | **학교 경향 영어** | 학교 경향 탭의 과목 갈래 · 영어 집계 축 | 다른 작업자의 «학교 경향 지점 처리»가 main 에 들어온 뒤 |
| 6 | **영어 문제 추출 ↔ 영어 기출분석 다리** | 영어 «문제 추출»의 [기출분석 하기] · 영어 기출분석의 [문제 추출로 열기] | 수학 다리(`examStudioBridge` · 두 메뉴가 다 켜질 때만)와 같은 규칙 |

**3단계 구현(2026-12-08 · 가지 커밋, 미병합)** — 원장님 «(mathlab 영어 학습 대책을) 그대로 가져와서 우리 오늘 수학화 시켜» ·
«더 업그레이드 가능하면 가능하게 하고 · 영어에 딱 찰떡같이 붙여». 시안 없음(과목판 화면 — 수학 학습 대책 탭과 같은 부품).

- 자리: 시험지 한 장의 셋째 탭 «학습 대책»(mathlab 탭 차례 — 기본 분석 · AI 코멘트 · 학습 대책) — `components/english/exam-analysis/EnglishStudyStrategyTab.tsx`.
  속은 `lib/exam-analysis/english/study/`(pack · extract · strategy · requirements · routes.server · `data/`), 주소는
  `/api/exam-analysis/english/[id]/study`(GET 저장분 읽기 — AI 없음 · POST 정리 `{ forceRegenerate? }`). 영어 시험지만(수학 · 다른 지점 404).
- 원본 차례 그대로: 이 시험에서 특히 볼 문항 → 능력 영역별 배점 → 문항별 다음 학습 → 단원별 학습 전략 → 수준별 학습 전략 →
  자주 나온(여러 문항에 나온) 단어 · 구문 → 헷갈리기 쉬운(고난도 문항에 나온) 단어 · 구문 → 이번 시험 단어장 · 구문. 문구 · 계산 원본 그대로.
- 틀: 수학 학습 대책의 접는 절(`StudyStrategy.module.css`) · 근거 목록(`QuestionEvidenceList` — 난이도 칸이 과목 판의 장미색 계단을 읽게 넓힘) ·
  능력 막대(`AbilityBreakdownView` — `showNumbers` 를 넓힘) · 표 `PartTable` · 칩(`EnglishEvidence.module.css`). 새 그림 꼴 없음.
- AI: 단어 · 구문 추출 «시험지 경로» 하나 — 시험지 한 벌 · 공용 Claude 전송(Sonnet 5.5 · effort low · 본문 8,000 + 생각 여유 8,192 토큰 · 150초) ·
  저장은 확장 행 `mathlab_exam_analysis_extension`(agentType `english-study`) · 사용량은 실패한 호출까지 분석 행 `summary.usage`.
  **부르는 때(원본 그대로)**: 저장분(지금 판 `es-v1.2.0` · 실패 표시 없음) → 문항 분석분(`key_vocab` · `key_structures`)이 단어 + 구문 5개 이상이면 **부르지 않는다**.
  모자랄 때만 탭을 열 때 한 번, 또 «본문에서 다시 뽑기» · «다시 정리»(forceRegenerate)를 누를 때 한 번. 같은 분석 · 같은 판이면 다시 부르지 않는다.
  실패하면 문항 분석분으로 돌려주고 실패 표시를 남겨 다음 요청에 다시 뽑는다(조용한 폴백 아님 — 화면에 알림).
  mathlab 의 «분석 직후 백그라운드 추출»은 들이지 않았다(분석마다 AI 한 번이 더 붙는다).
- 오늘 수학화: 능력은 영어 다섯 축(옛 넷은 `ENGLISH_LEGACY_ABILITY_MAP` 으로 읽는다) · 단원별 전략 매칭은 우리 단원표 · 세부 유형에 맞췄다 —
  우리 단원표 전수로 재 보니 원본 점수제가 «의문문 → 간접의문문» · «비인칭 주어 it → 분사구문» · «형용사, 부사 → to부정사»로 틀리게 잇고
  «글의 구조 · 형용사절 · 분사 · 문장 형식 · 복합 관계사»를 못 이었다 → 별칭 표(`TOPIC_ALIASES`). 단원으로 못 맞추면 그 단원의 가장 많은 세부 유형으로
  (`SUBTYPE_KEYWORDS` — 갈래 전부를 적고, 목적·심경·분위기 · 도표 · 문장 전환처럼 교육과정에 맞는 항목이 없으면 null — 문장을 만들지 않는다).
  수준별 전략 · 교재 이름 · 등급 문장은 원본 그대로(데이터 파일에 출처 주석) — 느낌표만 화면에서 마침표로 읽는다.
  조사로 확인된 하위권 문장 둘(쉬운 문항 먼저 확보 · 서술형은 주어와 동사라도)은 원본 항목과 겹치지 않아 뒤에 덧붙였다. 학년(중학 · 고1 · 고2) 차이는 표시하지 않는다.
  자료는 탭이 쓰는 셋(`levelStrategies` · 중고 교육과정)만 옮겼다 — `commonMistakes` · `killerPatterns` · `recommendedBooks` 는 mathlab 영어 탭이 쓰지 않아 들이지 않았다.
- 업그레이드(모두 저장된 분석 값 — AI 호출 없음):
  ① «이 시험이 요구한 것 → 공부법»(특히 볼 문항 다음) — 출처 · 변형 · 세부 유형 · 서술형 · 서술형 조건 · 고르는 꼴 · 선지 언어 · 고난도 비율에서
  규칙 13개(조사 55편 — §6.6)로 **배점 큰 순 다섯까지**. 항목마다 이번 시험 사실 한 줄(«교과서 본문 출제 3문항(1번 · 2번 · 3번) · 15점 · 배점의 50%») →
  굵은 소제목 → 공부법 셋까지(«~하세요»). 규칙 · 문장 · 문턱 · 조사 편수(`evidenceCount`)는 `english/study/data/studyRules.ts` 한 곳.
  맞는 규칙이 없으면 판이 서지 않는다. ② «서술형 대비» — 서술형마다 세부 유형 · 배점 · 조건 · 채점 기준(`scoring_source` 가 있을 때만 — 없으면
  «시험지에 기준 없음») · 풀이 순서(조건 영작 · 문장 배열 · 고쳐 쓰기 · 요약 영작) · 다음 학습, 판 위에 감점 점검 한 줄(대문자 · 마침표 · 철자 · 단어 수 · -s · 시제). ③ 단어장 · 구문장에 근거 문항 번호 · 함정 묶음 안 «시험에서 바꿔 쓴 말»(원래 표현 → 시험 표현 — 시험지 경로에서
  AI 가 둘 다 시험지에 보일 때만 적는 `original`). ④ 수준별 전략 위 «이 시험의 성격» — 고난도 비율 · 평균 난이도에 출처 구성 · 서술형 비중(중학은
  수준별 전략 없이 이 줄만). ⑤ 능력 축마다 그 능력을 요구한 문항 번호.
- 시험: `unit/englishExamStudy.test.ts` · `api/englishExamStudyRoutes.test.ts` · `components/EnglishStudyStrategyTab.test.tsx` · 영어 화면 시험(탭 셋).
- 원장님이 화면에서 볼 것: 고등 시험지 한 장 → «학습 대책» 탭 — 공부법 판의 문장(뼈대)과 근거 · 단원별 전략이 붙은 단원 · 단어장의 문항 번호.
  문항 분석분이 모자란 시험지는 탭을 열 때 AI 가 한 번 돈다.

**5 · 6단계 구현(2026-12-08 · 가지 커밋, 미병합)**

- 5단계: 학교 경향 속이 과목을 받는다(`trendKeys` · `trendDashboard` · `schoolTrendAggregate` · `trendInsight` · `trendHandlers`).
  영어는 내신 6유형(공용 `shared/subject` 정규화)으로 접는다. 주소는 `/api/exam-analysis/english/trends`(· `/insights` · `/branches`) —
  수학 주소와 따로. 영어 화면 머리 탭 «시험지 · 학교 경향». 마이그레이션 없음(경향 표는 `subject` 칸이 있다).
  cron 은 수학 뒤 영어를 같은 차례로 돈다. **영어 인사이트 AI 는 기본 꺼짐** — `EXAM_ANALYSIS_ENGLISH_INSIGHT_AI=on` 일 때만
  공용 Claude 전송. 꺼져 있으면 학교별 집계와 규칙 기반 글만(AI 호출 0) · 표시 줄 판 `1:rule` 이라 켜면 한 번 다시 돈다.
  능력 축은 경향 집계에 없다(수학도 안 센다) — 능력 키를 하드코딩한 곳이 없다.
  «여러 회차 — 해마다 나오는 유형 / 한 번만 나온 유형»은 지금 집계에 없다(회차별 집계 · 새 칸 · 화면 시안이 든다 — 하지 않음).
- 6단계: 영어 «문제 추출»에 [기출분석 하기](→ 영어 기출분석 «시험지 업로드», 올리면 바로 분석) · 영어 기출분석 시험지 머리에
  [문제 추출로 열기](→ 영어 작업 `exam-{시험지 id}`, 없으면 원본으로 새로). 원본은 `/api/exam-analysis/english/[id]/files` —
  기출분석 관문 + `englishExtractUsable`(영어 «문제 추출»을 쓸 수 있나). 두 메뉴가 다 켜지고 두 영어 화면을 다 쓸 수 있을 때만.

**근거 분석표를 «문항별 분석»에 합침 · AI 추정 출처 내림(2026-12-08 · 원장님 — 영어 경명여고 시험지를 보고)** — 시안 없음(공용 표의 칸 · 행 · 칩 · 단추를 넓힘).

- «출처·세부 유형·채점 조건을 문항별 분석과 병합» — 따로 서던 근거 분석표(`EnglishEvidencePanel`)를 걷고 `EnglishBasicAnalysis` 가 공용
  «문항별 분석» 표의 덧붙임 자리(`BasicSlots.questionTable` — `QuestionTableExtras`: 머리 단추 · 번호 칸의 배점 · 끼울 칸 · 행 아래 줄)로 넘긴다.
  영어 행: 번호 칸 «3번 · 3.5점»(한 줄 · 줄바꿈 없음 · 배점 연필 그대로, 따로 선 «배점» 칸은 빠짐) · 단원 다음 «세부 유형»(아래 작은 글씨 요구 사고) ·
  «출처»(확인된 출처가 한 문항이라도 있을 때만) · 행 아래 한 줄에 서술형 조건 · 채점 기준(인쇄된 것만 — `scoring_source`) · 다음 연습 · 핵심 단어 · 구문 칩 ·
  [확인·수정](그 줄 안에서 편집기를 연다). «분석표 복사»는 «문항별 분석» 머리. «분석 근거·조건 보기» 접기는 없앴다 — 나머지 칸은 편집기에서만.
  🔴 수학은 덧붙임을 넘기지 않는다 — 표가 그대로(`ExamAnalysisFeedbackColumn.test.tsx`).
- «외부 지문 · AI 추정 … 없어도 될 듯» — 저장값(`verification: "estimated"`)은 그대로 두고(지시문 · DB 무변경, 재분석 없음) 화면 · 집계 · 규칙 · 총평 바탕이
  `isConfirmedSource`(시험지 명시 · 교사 확인만)로 거른다: 문항 행의 출처는 «—» · «출처별 출제 현황»은 확인된 출처가 있을 때만 · 학습 대책 규칙
  (교과서 본문 비중 · 외부 지문)과 «이 시험의 성격»은 세지 않는다 · 총평 바탕은 «미확인»으로 넘긴다(총평 판 `en-c-v1.2.0` — 옛 총평에 «이전 기준» 알림).
  편집기에서 선생님이 출처를 고르면 «교사 확인»으로 보이는 것은 그대로.

**영어 총평도 수학급으로 — 영어 총평지(V3) (2026-12-09 · 원장님 «영어 총평도 수학급으로» · 가지 커밋, 미병합)** — 시안 없음(과목판 화면 — 수학 총평지 그대로).

- 길: 수학 총평 길(확장 분석의 commentary — `runExtendedAnalysis` · `CommentaryAgent` 의 메타 → V3)을 과목 «판»을 받게 넓혔다.
  공용 자리 `lib/exam-analysis/commentary-profile.ts`(지시문 덧붙임 · 시스템 덧붙임 · enum 규칙 · 거르기)는 영어를 모른다 —
  영어 판은 `english/commentary/v3.ts`, 실행은 `v3Run.ts`, 주소는 그대로 `/api/exam-analysis/english/[id]/commentary`.
  판이 없으면(수학) 지시문 · 결과가 글자 그대로(시험이 지킨다). 판 없이 온 영어 시험지는 오케스트레이터가 여전히 «지원하지 않음» ·
  판이 있어도 총평 밖 에이전트(취약점 · 학습 · 예측)는 열지 않는다.
- AI 호출: 수학과 같은 **두 번**(메타 110초 + V3 170초 · 같은 모델 · 같은 예산). 다시 묻는 고쳐 쓰기 없음 — 규칙 위반은 문장을 빼서 처리한다.
  옛 영어 총평은 한 번(규칙에 걸리면 고쳐 쓰기 한 번 더 — 한두 번)이었다. 있는 총평지는 [재분석](forceRegenerate) 전까지 다시 부르지 않는다.
- 같은 블록 · 템플릿(테마 · 골격 · 문체 · 블록 켜고 끄기) · «블로그용 총평지» 그림 복사 · 접기/펼치기 띠 — `CommentarySection` 에 `subject` 판을 넘긴다
  (주소 뿌리 · 만들기 · 준비 판정 · 저장된 총평지 · 지면 이름 · 알림). 템플릿 · 그림 올리기 · 복사 셈은 영어 주소 셋을 새로 섰다
  (`english/[id]/template` · `upload-section-image` · `article-copy` — 수학 라우트와 같은 일, 시험지만 영어로 찾는다). 비교(주변 · 연도) 토글은 수학만.
  🔴 CSS: 같은 `.v3` 뿌리 · 테마 갈래 · `v3-sheet.css` 를 수학 띠가 싣는다(영어 띠가 그 띠를 그대로 쓴다 — `examAnalysisV3Sheet.test.ts` 가 지킨다) · `@scope` 없음.
- 영어 값(영어 쪽에서 넘긴다): 능력 다섯 축(세부 정보 파악 · 중심 내용 파악 · 맥락·함축 추론 · 언어 형식·어휘 · 표현·쓰기) — 생성기의 옛 네 축 이름
  (정확성/이해력/추론력/표현력)도 고쳤다 · 유형(어법 · 어휘 · 독해 · 듣기 · 서술·영작 · 의사소통) · 문항마다 세부 유형 · 고르는 꼴 · 선지 언어 ·
  서술형 조건 · 확인된 출처 · 난이도 근거(교사 판단 / AI 추정) · «단원» 칸은 레슨 · 범위 이름 그대로. 능력 · 유형 그래프 블록은 이미 과목 축을 읽는다.
- 영어 안전 규칙: 지시문에 영어 총평 규칙(확인된 출처만 · AI 추정 출처 말하지 않음 · 채점 기준 · 변형은 근거 있을 때만 · 난이도는 근거와 함께 ·
  응답 없으면 정답률 · 등급컷 없음 · 비교 · 예측 없음 · «킬러» · «변별» 대신 «요구가 높은 문항» · 영어 원문 인용 금지)을 «수학 기준보다 우선»으로 붙이고,
  만든 글은 영어 **주장 규칙**(`englishClaimErrors` — `validate.ts`)으로 문장마다 걸러
  걸린 문장을 뺀다. 등급컷 · 단원 정답률 · 주변 · 이전 시험 비교 칸은 지운다. 난이도 표 행마다 근거(«AI 추정 · 교사 판단»).
  표지 `_subject`(판 `en-v3-1.0.0` · 입력 서명 · 뺀 문장)를 남긴다 — 화면은 표지가 있어야 영어 총평지로 읽는다.
- 지면 이름: 저자 줄 · 바닥글 · 서명 · 대화 블록의 «오늘수학»을 «오늘 영어»로(`BlockMeta.brand` — 수학은 넘기지 않아 그대로).
  인용 블록 출처는 «오늘 영어 AI 분석».
- 다시 만들기는 같은 칸에 저장하되 **성공했을 때만** 바뀐다 — 실패하면 지난 총평지는 남고 실패 기록만
  (규칙 기반 대체 글은 저장하지 않는다 · 목록은 «실패»). 재분석 때 총평지도 옮긴다(`migratedFrom` · 서명이 달라 «이전 근거» 알림).
- **옛 영어 총평 걷음(2026-12-09 · 원장님 «옛것이 남아있나? 다 지워 관련된거» · 공유 DB 에 옛 꼴 `kind: 'english-commentary'` 행 0 확인 — DB 무변경)** —
  옛 보고서 꼴(mathlab 영어 보고서 · `english-commentary` 문서)의 생성기 `generate.ts` · 실행 `service.ts` · 저장 `store.server.ts` · 지시문 `prompt.ts` ·
  보고서 검증 · 저장 행 · lease · 읽기(`readEnglishCommentary(State)`) · 기사형 화면 `EnglishCommentaryView` · «이전 형식의 영어 총평» 안내 ·
  목록 · 재분석 옮기기의 옛 갈래 · 공용 띠의 `fallback` 자리를 지웠다. 바탕(`context.ts`)은 총평지 지시문 · 서명이 읽는 칸만 남겼다(옛 보고서의 구성 표 ·
  대표 문항 후보 · 분량 한도 · «AI 추정» 출처 상태는 걷음). 서명 판 값 `en-c-v1.2.0` 은 그대로 둔다(바꾸면 저장된 총평지가 모두 «이전 근거»).
- DB 무변경(확장 행 `commentary` · `template` 재사용).
- 시험: `unit/englishCommentaryV3.test.ts` · `unit/englishCommentaryContext.test.ts` · `api/englishExamCommentaryRoutes.test.ts` · `components/EnglishCommentarySection.test.tsx` · `unit/examAnalysisV3Sheet.test.ts`.
- 원장님이 화면에서 볼 것: 영어 시험지 한 장 → [총평지 생성] → 수학과 같은 총평지 · 템플릿 · 블로그용 총평지. 운영 AI 로는 아직 안 돌렸다 —
  규칙에 걸려 빠지는 문장이 많으면 블록이 비어 숨는다(표지 `removed` 로 센다).

## 5. 원장님께 물을 것

- 없음(1단계). 학습팩 추출(3단계)은 원장님 승인(2026-12-08) — 문항 분석분이 모자란 시험지에서만 탭을 열 때 한 번(§4 3단계 구현).

## 6. 영어 시험지 분석 조사와 반영(2026-12-08 · 원장님 «웹이나 조사 가능한 곳에서 (특히 영어 학원 블로그) 어떻게 영어 시험지를 분석하고 있는지 모두 조사해서 반영할것»)

### 6.1 무엇을 읽었나

- **학원 분석 글 21편** — 학원 홈페이지 블로그(SPL · 송탄 프라미스) · 티스토리 2곳 · 지역내일 · 내일신문의 학원 기고 13편. 🔴 네이버 블로그는 읽기 도구가 막혀 못 읽었다(표본이 홈페이지 · 기고 쪽으로 기운다 · 분석표를 그림으로 올린 글은 칸이 덜 잡힌다).
- **분석 서비스** — 잉프로 · 레슨위드 · PlanA · English Lab · 리얼영어(분석) · 족보닷컴 · 내신코치 · 이그잼포유 · 쏠북(구성 못 찾음).
- **공식 틀 · 연구** — 경기도교육청 «2026 학생평가 및 학업성적관리»(문항정보표) · 평가원 기본 어휘 지침(KICE Word Lister 2022) · 서술형 채점표 사례 둘 · 가독성 · CEFR 논문 · 2026 수능 영어 출제 분류.

### 6.2 거의 모든 곳에 있는 것 → 우리에게 있나

| 항목 | 어디서 | 우리(1단계) |
|---|---|---|
| 객관식 / 서술형 문항 수 · 배점 | 학원 글 약 12/21 · 교육청 | 형식은 저장 · **머리 한 줄 없음** |
| **출처 구성** — 교과서 몇 과 · 부교재 · 모의고사(연 · 월 · 번호) · EBS · 외부 지문 — 문항 수와 배점 | 학원 글 약 10/21 · 잉프로(교과/교과외) · 레슨위드 · PlanA | `english_analysis.source` 는 시험지에 인쇄됐을 때만 → 거의 «미확인» · **화면 없음** |
| 유형별 문항 수(세부 유형 — 빈칸 · 순서 · 삽입 · 어법 · 어휘 · 내용 일치 · 요약 · 조건 영작 …) | 학원 글 약 10 · 서비스 전부 | 큰 유형 6 은 그림 · **세부 유형 27 은 저장만** |
| 서술형 세부 유형 · 조건(단어 수 · 어형 · 지정 표현) · 배점 | 학원 글 약 16 · 교육청(제한형 / 확장형) | `writing_conditions` 저장만 · 서술형 절은 배점 · 난이도뿐 |
| 어려운 문항 짚기(번호 · 까닭) | 학원 글 약 7 · 잉프로 총평 «어려운 문제» | `difficulty_reason` 저장만 |
| 총평(기본 구성 · 난이도 · 특징 · 어려운 문제) · 수준별 학습 대책 | 학원 글 전부 · 잉프로 | 2 · 3단계(없음) |
| 핵심 어휘(유의어 · 반의어 · 영영풀이까지) | 학습 대책의 첫째(약 9/21) | `key_vocab` · `key_structures` 저장만 |

### 6.3 드문 차별 항목

- 지문 ↔ 문항 번호 대조 · 프린트별 출제율 · 여러 회차의 «해마다 나오는 유형»(English Lab) → 5단계 학교 경향 · 원문 대조(뒤로).
- 지문 «변형도»(레슨위드 · PlanA 의 «원문 미확인») → 원문이 있어야 잰다 — 지금은 «원문 대조 전»을 그대로 둔다.
- 기본 어휘 3,000 밖 비율(평가원 90% 권장선) · 지문 단어 수 · FKGL · CEFR → 지문 글이 있어야 잰다. 문항 글을 저장하지 않으므로 뒤로.
- 정답률 · 변별도 · 답지반응률 · 성취수준 A~E → 학생 답안이 있어야 한다(채점 결과가 생긴 뒤).
- 성취기준 코드 → AI 가 지어낼 위험이 커서 계속 비워 둔다(지금 규칙 그대로).
- 학원 자료와 실제 문항의 일치율 · 적중 홍보 → 들이지 않는다.

### 6.4 반영 — 이번에 하는 것

모양은 지금 화면의 부품(머리 줄 · 분포 절 · 표 · mathlab 영어 근거 분석표 H1)으로만 짓는다 — 새 그림 꼴은 만들지 않는다(과목판 화면 · 1단계 결정).

1. **출처를 «AI 추정»까지 채운다** — 시험지에 인쇄된 출처는 지금처럼 «시험지 명시». 인쇄가 없으면 출제 레슨의 본문 · 소재와 맞을 때 `textbook`, 범위 밖이 분명한 글이면 `external` 를 **«AI 추정»(새 확인 값 `estimated`)** 으로 둔다. 🔴 모의고사 연 · 월 · 번호 · 책 이름은 인쇄됐을 때만 — 지어내지 않는다. 출처 갈래에 `ebs`(EBS 연계 교재)를 더한다. 선생님이 고치면 «교사 확인».
2. **세부 유형 보강** — 조사에서 자주 나온 갈래 중 없는 것: 목적 · 심경 · 분위기 · 도표 · 문장 전환.
3. **기본 분석 탭에 절 넷** — ① 머리 줄 «객관식 N문항 · N점 / 서술형 N문항 · N점» ② **출처별 출제 현황**(문항 수 · 배점 · 확인 상태) ③ **세부 유형별 출제 현황** ④ **어려운 문항**(난이도 4 · 5 — 번호 · 세부 유형 · 까닭). 서술형 절에 세부 유형 · 조건 · 배점 목록.
4. **4단계 앞당김 — 문항 근거 분석표 · 편집**(mathlab `EnglishEvidencePanel` · `EnglishEvidenceEditor` H1) · 문항 PATCH 의 `english_analysis` · AI 코멘트 탭의 핵심 단어 · 구문 칩.
5. 문항별 «피드백» 칸을 영어에도(서버는 이미 받는다) · 난이도 보정을 켜도 영어에 수학 보정이 입혀지지 않게(과목별).
6. **2단계 영어 총평**(mathlab 그대로) — 조사의 총평 꼴(기본 구성 · 난이도 · 특징 · 어려운 문제)과 위 출처 · 세부 유형 집계를 총평 바탕에 싣는다.
7. **5단계 학교 경향 영어 · 6단계 문제 추출 다리.**

3단계(학습팩 · 학습 대책)는 원장님 승인 뒤 구현했다(§4 «3단계 구현»).

### 6.5 네이버 블로그 33편(Orca 브라우저 · 2026-10-14 ~ 12-08 · 학원 30곳 · 고등 29 · 중학 4)

웹 검색이 닿지 않던 네이버 블로그를 원장님 지시로 Orca 내장 브라우저의 블로그 검색으로 읽었다. 분석표가 그림인 글(약 5편)은 칸을 못 읽었다.

- **거의 모두**: 객관식 / 서술형 수 · 배점(29/33) · 범위 상세(30) · 출처별 문항 수(25) · 출처별 배점(15) · 유형별 수(22) · 고난도 문항 번호 + 까닭(24) · 지난 시험 비교(15) — §6.4 의 1 · 3 과 같은 방향.
- **새로 보인 것(이전 21편에 드묾)**
  - 복수 정답형 · 조합형 · 개수형(«2개 고르기 12 · 있는 대로 4 · 짝짓기 5 = 21문항 59.2점») 따로 세기 — 약 13편 → **시험지만으로 된다 — 반영**(문항 칸 `choice_form`).
  - 영어 선지 / 한글 선지 비율 — 약 5편 → **반영**(문항 칸 `option_language`).
  - 유형별 **배점** — 약 8편 → 세부 유형 절에 배점 열.
  - 서술형 채점 · 감점 규칙(«철자 하나 0.5 감점») — 약 8편 → 지금 규칙대로 «시험지에 인쇄된 것만» 옮긴다.
  - 변형 정도 수치(«원문 그대로 73.5점 · 재구성 16.3») · 원문과 시험 문장 나란히 — 약 8 · 9편 → 원문이 있어야 한다(§6.3 그대로 뒤로).
  - 적중 리포트 — 약 12편 → 들이지 않는다(학원 홍보).
  - 예상 1등급 컷 — 4편, 모두 «예상» → 들이지 않는다(지어낸 수가 된다).
  - 한 학원의 여러 학교 비교표(범위 · 서술형 점수 · 변형률) — 1편 → 5단계 학교 경향.
- **없던 것**: 수준별(상 · 중 · 하위권) 학습 대책 0편 — 3단계 학습 대책은 mathlab 꼴을 따른다.

### 6.6 학습 대책 조사(55편 · 2026-12-08 — «시험 특징 → 공부법»)

학원 · 강사 블로그 45편 + 웹 10편에서 «이런 시험이면 이렇게 공부하라» 짝을 모았다(출처 URL 목록은 리드가 main 에서 붙인다).
반영: `src/lib/exam-analysis/english/study/data/studyRules.ts`(짝마다 `evidenceCount` = 55편 중 편수) — §4 «3단계 구현» ①.

| 트리거(우리 값) | 편수 | 공부법 요지 |
|---|---|---|
| 교과서 본문 비중(출처 textbook 40% 이상) | 14 | 단락 요지 · 사례 순서 정리 · 우리말 보고 핵심 문장 다시 쓰기 · 세 번 나눠 읽기 · 짝 정보 표 |
| 패러프레이징 · 어구 교체(transformation 일부 변형 · 재구성 · 새 지문, 2문항 이상) | 15 | 유의어 · 반의어 · 파생어 묶음 · 원문 낱말 그대로인 오답 주의 · 원문 ↔ 바뀐 표현 나란히 |
| 외부 지문(external, 2문항 이상) | 10 | 받은 주에 다 읽기 · 주제 한 문장 · 남길 사실 · 바뀌기 쉬운 조건 표시 · 여러 유형으로 |
| 조건 · 배열 영작(서술형 조건 · conditional_writing · sentence_order) | 16 | 조건 번호 · 주어 동사부터 · 단어 수 세기 · 변형 없이/허용 구분 |
| 어법 고쳐 쓰기 · 오류 찾기(correction · grammar_error, 2문항 이상) | 7 | 문장 전체 다시 쓰기 · 밑줄 없는 지문 · 근거 메모 · 이전 학기 문법 섞기 |
| 요약문 빈칸 · 요약 서술형(summary · summary_writing) | 8 | 품사 · 수부터 · 핵심어 바뀐 말 잇기 · 요약문 먼저 · 뜻 강하게 바꾸지 않기 |
| 순서 · 삽입 · 무관한 문장(2문항 이상) | 7 | 연결어 · 지시어 · 문장의 역할 · 다른 유형으로도 |
| 빈칸 추론(2문항 이상) | 5 | 중심 주장 · 반복 핵심어 · 선지 넣어 보기 · 패러프레이징 빈칸 |
| 복수 정답 · 개수형(choose_n · choose_all · combination · count, 3문항 이상) | 8 | 보기마다 O/X · 고를 개수 표시 · 오류 개수형 |
| 영어 선지(english, 그 칸을 아는 문항의 50% 이상 · 3문항 이상) | 8 | 본문 근거와 하나씩 · 우리말로 바꿔 말하기 · always · only · never |
| 어휘(영영풀이 · 유의어 · 반의어 · 문맥 어휘 · 단어 뜻 · 연어, 2문항 이상) | 12 | 영영풀이 키워드 · 반의어 쌍 · 매일 정량 · 다의어 |
| 서술형 있음(감점 대비) | 10 | 대문자 · 마침표 · 철자 · 단어 수 · -s · 시제 · 마지막 5분 |
| 시간 부족 신호(고난도 4~5단계 다섯 문항 이상 · 35% 이상 — 지문 길이는 저장하지 않아 보수적으로) | 9 | 시험 시간 70~80% 로 끊어 풀기 · 아는 문항부터 · 원인 가르기 |
| 도표 · 목적 · 심경 | 1~2 | **규칙을 만들지 않는다**(문장 없음) |

꼴: 판의 항목은 «이번 시험 사실 한 줄 → 굵은 소제목 → 공부법 2~3문장», 3~5항목, 배점 비중 큰 순(꼴 B). 서술형 대비는 유형별 풀이 순서 + 감점 점검 한 칸(꼴 D).
어휘는 시험지 경로에서 원문 표현 ↔ 시험 표현 두 칸 표(«시험에서 바꿔 쓴 말» — 꼴 E). 수준별은 원본 그대로 + 하위권 두 문장 덧붙임(꼴 C). 학년 차이는 표시하지 않는다.


출처(모두 `m.blog.naver.com/` 아래 · 2026년 글 위주): exitmusic_4/224452078109 · archone_english/224422409277 · gyujanggak_suwon/224508487960 · jp_english_asan/224492343146 · luciahub/224469662433 · munjetamjeong/224497501427 · eugene335-0808/224499407436 · creamyviolet/224499850983 · creamyviolet/224496864544 · ascend__/224482226164 · norton_academy/224507675683 · surelyenglish/224501351610 · ckjyhw/224500501328 · ckjyhw/224503420416 · hakim790503/224490373997 · bartzclass/224504868915 · 9s-english/224495165764 · eduplex_hwajeong/224480943991 · fenglish/224502863110 · jessy0707/224505250152 · dreamingwon/224475824030 · munjetamjeong/224484689645 · oingprivatelesson/224503905682 · dalbit1080/224476124054 · englishpick/224459823989 · shootingstar_2020/224481996358 · shootingstar_2020/224482000127 · yujin6080116/224501316744 · songdowe/224499624017 · ace_academy1/224506841856 · chofe4220/224497513736 · emikuro0777/224504458933 · dive_english/224480973008 · hannah_316_/224477274660 · best_study_mentor/224494998153 · tbmr79/224497040777 · planiedu79/224497748170 · dong8401/224495773680 · levelmeup/224498767435 · ghkdlxld1685/224500393205 · 01179es/224499703037 · adot_mokdong/224503272656 · jlabprime/224501796235 · mec-english/224497324716 · youthleaderscenter/224506146509.
웹: 지역내일 654315 · 654661 · 654085 · 654233 · 654029(2026) · 641583 · 647491 · 648932(2019 · 2022 — 참고) · 한국경제 생글생글 2026043078871 · miso.kr 중학 영어 내신 글(날짜 없음 — 참고). 교육청 · 평가원의 학생용 영어 공부법 자료는 찾지 못했다.
