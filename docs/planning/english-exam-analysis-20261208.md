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
- 학교 경향 탭은 5단계에서 섰다(아래 §4). 총평 칸 · 학습 대책 탭은 아직 없다(2 · 3단계).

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
| 2 | **영어 총평** | commentary 10파일 · 총평 화면 3 · 문구 · 목록 «총평» 상태(영어 판정) · 재분석 때 총평 옮기기 | 영어 총평 문서는 수학 총평(`overall_comment`)과 꼴이 다르다 — 확장 표 한 줄을 어떻게 가를지. 요금제 문구는 들이지 않는다 |
| 3 | **학습팩 · 학습 대책** | `english-study` 라우트 · study-pack · study-extract · `data/english/` 9 · 전략 화면 3 · 공용 전략 2 | 학습팩 추출은 AI 호출이 하나 더 든다(값) — 원장님께 켤지 묻는다 |
| 4 | **문항 근거 편집** | 근거 분석표(EvidencePanel) · 편집기 · 저장 검증 · 문항 PATCH 의 `english_analysis` · AI 코멘트의 핵심 단어 · 구문 칩 | 교사 기록과 AI 추정을 가르는 표지(mathlab 그대로) |
| 5 | **학교 경향 영어** | 학교 경향 탭의 과목 갈래 · 영어 집계 축 | 다른 작업자의 «학교 경향 지점 처리»가 main 에 들어온 뒤 |
| 6 | **영어 문제 추출 ↔ 영어 기출분석 다리** | 영어 «문제 추출»의 [기출분석 하기] · 영어 기출분석의 [문제 추출로 열기] | 수학 다리(`examStudioBridge` · 두 메뉴가 다 켜질 때만)와 같은 규칙 |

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

## 5. 원장님께 물을 것

- 없음(1단계). 학습팩 추출(3단계)을 켤 때 AI 호출이 시험지마다 한 번 더 든다 — 그때 묻는다.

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

3단계(학습팩 · 학습 대책)는 시험지마다 AI 호출이 하나 더 들어 원장님께 묻는다(§5).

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
