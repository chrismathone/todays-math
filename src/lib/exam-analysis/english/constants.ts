/**
 * 영어 기출 분석 상수 — 수학 파이프라인과 공유하지 않는 영어 전용 정의.
 * 2026-08 과목 분리: 옛 constants.ts 에서 행 단위로 잘라냈다. **값은 한 글자도 바꾸지 않았다.**
 * 여기에 수학 키를 넣지 말 것.
 */

// ── 프롬프트 버전 ──
// en-v1.1.0: 교과서 레슨 출제범위
// en-v1.2.0: 내신 지필고사는 원칙적으로 듣기 없음. 대화문은 communication/reading.
// en-v1.3.0: 문항 코멘트는 쉬운 한국어 (호혜적·함축·환언·스캔 품질 등 금지)
// key_vocab / key_structures 는 영어 학습 대책용 선택 필드. 분류 규칙 변경이 아니라서 버전은 유지.
// en-v1.4.0: 난이도 기준 단일화 — 공용 프레임의 수학 기준(90%+·개념결합·식변형·번호위치)과
//            DIFFICULTY_SYSTEM_FRAMEWORK 를 제거하고 영어 루브릭 하나만 남김.
//            H12 평가 축을 어휘·구문·추론·지문량·선지함정·친숙도로 교체, H14 는 번호 대신 유형 기준.
// en-v1.5.0: 문항별 근거·소문항 보존, 내신/모의 문맥 분리, 추정 난도와 실측 분리.
// en-v1.6.0(오늘의수학 2026-12-08 · 계획 §6.4): 출처 «AI 추정»(estimated — 출제 레슨 · 범위 밖 글) · 출처 갈래 ebs ·
//            세부 유형 셋(목적·심경·분위기 · 도표 · 문장 전환) · 능력 축을 수학 본뜬 넷에서 영어 행동영역 다섯으로.
//            §6.5: 근거 칸 둘 — choice_form(객관식 고르는 꼴) · option_language(선지 언어), 시험지에 보이는 대로만.
export const ENGLISH_PROMPT_VERSION = "en-v1.6.0";

// ── 영어 문항 유형 (내신 6유형) — 수학 TYPE_TO_STANDARD 와 분리 ──
export const ENGLISH_QUESTION_TYPES = {
  GRAMMAR: { label: "어법", labelEn: "Grammar" },
  VOCABULARY: { label: "어휘", labelEn: "Vocabulary" },
  READING: { label: "독해", labelEn: "Reading" },
  LISTENING: { label: "듣기", labelEn: "Listening" },
  WRITING: { label: "서술·영작", labelEn: "Writing" },
  COMMUNICATION: { label: "의사소통", labelEn: "Communication" },
} as const;

export const ENGLISH_QUESTION_TYPE_KEYS = [
  "grammar",
  "vocabulary",
  "reading",
  "listening",
  "writing",
  "communication",
] as const;

/** 내신 화면 기본 축 — 듣기는 문항이 있을 때만 범례/레이더에 합류. */
export const ENGLISH_NAESIN_TYPE_KEYS = ENGLISH_QUESTION_TYPE_KEYS.filter(
  (k) => k !== "listening",
) as Exclude<(typeof ENGLISH_QUESTION_TYPE_KEYS)[number], "listening">[];

export type EnglishQuestionTypeKey =
  (typeof ENGLISH_QUESTION_TYPE_KEYS)[number];

export const ENGLISH_QUESTION_TYPE_LABELS: Record<string, string> = {
  grammar: "어법",
  vocabulary: "어휘",
  reading: "독해",
  listening: "듣기",
  writing: "서술·영작",
  communication: "의사소통",
};

/** Gemini raw → 영어 6유형. 수학 TYPE_TO_STANDARD 에 영어 키를 넣지 말 것. */
export const ENGLISH_TYPE_TO_STANDARD: Record<string, string> = {
  grammar: "grammar",
  어법: "grammar",
  문법: "grammar",
  grammar_error: "grammar",
  vocabulary: "vocabulary",
  vocab: "vocabulary",
  어휘: "vocabulary",
  reading: "reading",
  독해: "reading",
  reading_main_idea: "reading",
  reading_detail: "reading",
  reading_inference: "reading",
  listening: "listening",
  듣기: "listening",
  writing: "writing",
  영작: "writing",
  서술형: "writing",
  sentence_completion: "writing",
  communication: "communication",
  회화: "communication",
  대화: "communication",
  conversation: "communication",
};

/**
 * 영어 능력(ability_domain) 다섯 — 수능 영어 이원분류표의 행동영역 · 2026 수능 영어 출제 분류에 맞춘 것
 * (원장님 2026-12-08 «영어와 수학의 능력/유형이 요구하는 표현치가 각각 다르므로, 적절히 과목별로 영어를 설정할것»).
 * 🔴 영어 능력 키의 한 원천이다 — 지시문 · 정규화 · 교정 계약 · 화면 축 · 다른 갈래(총평 · 학교 경향)가 여기서 읽는다.
 * 유형 축(어법 · 어휘 · 독해 · 서술·영작 · 의사소통 · 듣기)은 내용 영역이라 그대로다.
 */
export const ENGLISH_ABILITY_DOMAINS = {
  DETAIL: { label: "세부 정보 파악", labelEn: "Detail", color: "#3B82F6" },
  MAIN_IDEA: {
    label: "중심 내용 파악",
    labelEn: "Main idea",
    color: "#10B981",
  },
  INFERENCE: {
    label: "맥락·함축 추론",
    labelEn: "Inference",
    color: "#8B5CF6",
  },
  FORM: { label: "언어 형식·어휘", labelEn: "Form", color: "#6366F1" },
  PRODUCTION: { label: "표현·쓰기", labelEn: "Production", color: "#F97316" },
} as const;

export const ENGLISH_ABILITY_KEYS = [
  "detail",
  "main_idea",
  "inference",
  "form",
  "production",
] as const;
export type EnglishAbilityKey = (typeof ENGLISH_ABILITY_KEYS)[number];

export const ENGLISH_ABILITY_DOMAIN_LABELS: Record<string, string> = {
  detail: ENGLISH_ABILITY_DOMAINS.DETAIL.label,
  main_idea: ENGLISH_ABILITY_DOMAINS.MAIN_IDEA.label,
  inference: ENGLISH_ABILITY_DOMAINS.INFERENCE.label,
  form: ENGLISH_ABILITY_DOMAINS.FORM.label,
  production: ENGLISH_ABILITY_DOMAINS.PRODUCTION.label,
};

export const ENGLISH_ABILITY_DOMAIN_COLORS: Record<string, string> = {
  detail: ENGLISH_ABILITY_DOMAINS.DETAIL.color,
  main_idea: ENGLISH_ABILITY_DOMAINS.MAIN_IDEA.color,
  inference: ENGLISH_ABILITY_DOMAINS.INFERENCE.color,
  form: ENGLISH_ABILITY_DOMAINS.FORM.color,
  production: ENGLISH_ABILITY_DOMAINS.PRODUCTION.color,
};

/**
 * en-v1.5.0 까지의 넷(수학 본뜬 정확성 · 이해력 · 추론력 · 표현력)과 수학 키 → 새 다섯. 옛 분석을 읽을 때 쓴다.
 * «중심 내용 파악»(main_idea)은 옛 값에서 오지 않는다.
 */
export const ENGLISH_LEGACY_ABILITY_MAP: Record<string, EnglishAbilityKey> = {
  accuracy: "form",
  understanding: "detail",
  reasoning: "inference",
  expression: "production",
  calculation: "form",
  problem_solving: "production",
};

/** 능력이 비었을 때 유형으로 짐작하는 값 */
export const ENGLISH_TYPE_TO_DOMAIN: Record<string, EnglishAbilityKey> = {
  grammar: "form",
  vocabulary: "form",
  reading: "detail",
  listening: "detail",
  writing: "production",
  communication: "production",
};

/** 프롬프트용 6유형 표. prompt-config-english 의 ENGLISH_EVALUATION_SYSTEM(내신 이원화)과 다름. */
export const ENGLISH_TYPE_TAXONOMY = `📊 **영어 평가 유형 분류:**

| 유형 | 설명 |
|------|------|
| grammar | 어법/문법 |
| vocabulary | 어휘 |
| reading | 독해 |
| listening | 듣기 (시험지에 듣기 전용 문항이 명시된 경우) |
| writing | 서술형/영작 |
| communication | 의사소통 |

**분류 규칙:** 대화문·회화 지문은 communication 또는 reading. listening은 시험지에 듣기 전용 문항이 명시된 경우에만. 내신·모의고사 모두 시험지의 실제 구성을 확인한다.`;

export const ENGLISH_QUESTION_STRATEGIES_INLINE = `📝 **영어 문항 유형별 분석 전략:**

- **어법(grammar)**: 밑줄 친 부분의 문법 요소 파악, 준동사/시제/수일치 등
- **어휘(vocabulary)**: 문맥상 의미 파악, 동의어/반의어
- **독해(reading)**: 주제, 요지, 제목, 빈칸, 순서, 삽입, 요약
- **듣기(listening)**: 시험지에 듣기 전용 문항이 명시된 경우만
- **서술형(writing)**: 문장 완성, 영작, 조건 영작
- **의사소통(communication)**: 대화문·상황 표현 (듣기가 아님)`;

// ── 문항 유형 색상 (UI용) — 영어 몫 ──
export const ENGLISH_QUESTION_TYPE_COLORS: Record<string, string> = {
  // 영어 (별도 체계)
  grammar: "#6366F1",
  vocabulary: "#8B5CF6",
  reading: "#EC4899",
  listening: "#14B8A6",
  writing: "#F59E0B",
  communication: "#06B6D4",
};
