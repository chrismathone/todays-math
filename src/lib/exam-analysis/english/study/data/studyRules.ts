/**
 * «이 시험이 요구한 것 → 공부법» 규칙 표(오늘의수학 — 원장님 2026-12-08 «영어에 딱 찰떡같이 붙여»).
 * mathlab 에 없던 판이다. 분석에 **이미 저장된 값**(문항 근거 `english_analysis` 의 출처 · 변형 · 세부 유형 ·
 * 고르는 꼴 · 선지 언어 · 서술형 조건 · 난이도)만 읽는다 — AI 호출 없음.
 *
 * 출처: 조사 2026-12-08 · 계획 §6.6 «학습 대책 조사(55편)» — 학원 · 강사 블로그 45편 + 웹 10편에서 «시험 특징 → 공부법» 짝을 모았다.
 * `evidenceCount` 는 그 짝이 나온 편수(55편 중). 문장은 조사 요약을 우리 말로 다듬은 것 그대로(«~하세요» 꼴 · 느낌표 없음).
 * 근거가 1~2편뿐인 갈래(도표 · 목적 · 심경)는 규칙을 만들지 않는다.
 *
 * 🔴 이 파일이 규칙 · 문장의 한 곳이다. 문장 · 짝 · 문턱을 바꿀 때는 여기만 고친다(계산은 `../requirements.ts`).
 * 맞는 규칙이 없으면 판은 문장을 만들지 않는다(빈 판을 지어내지 않는다).
 *
 * 문턱 읽기: `signals` 중 하나라도 맞으면 그 문항이 «맞음». `minCount` 는 맞는 문항 수의 하한, `minShare` 는 비율(0~1)의 하한 —
 * 분모는 `share` 가 정한다(«all» 전체 문항 · «known» 그 칸을 아는 문항). 둘 다 있으면 둘 다 넘어야 한다.
 * 판의 차례는 맞는 문항의 **배점 큰 순**(같으면 문항 비율 · 조사 편수 순) — 다섯까지.
 */
import type {
  CHOICE_FORM_LABELS,
  OPTION_LANGUAGE_LABELS,
  SOURCE_LABELS,
  SUBTYPE_LABELS,
  TRANSFORMATION_LABELS,
} from "../../question-evidence";

export type StudyRuleSignal =
  /** 출처 — 확인 상태가 «미확인»이 아닌 것만(시험지 명시 · AI 추정 · 교사 확인) */
  | { field: "source"; in: readonly (keyof typeof SOURCE_LABELS)[] }
  /** 원문 대비 변형 — 원문 대조 기록이 있을 때만 값이 선다 */
  | {
      field: "transformation";
      in: readonly (keyof typeof TRANSFORMATION_LABELS)[];
    }
  | { field: "subtype"; in: readonly (keyof typeof SUBTYPE_LABELS)[] }
  | { field: "choice_form"; in: readonly (keyof typeof CHOICE_FORM_LABELS)[] }
  | {
      field: "option_language";
      in: readonly (keyof typeof OPTION_LANGUAGE_LABELS)[];
    }
  /** 서술형 가운데 조건(`writing_conditions` · 소문항 조건)이 인쇄된 문항 */
  | { field: "essay_conditions" }
  /** 서술형 문항 */
  | { field: "essay" }
  /** 난이도 4 · 5단계 */
  | { field: "hard" };

export interface StudyRule {
  id: string;
  /** 사실 줄의 이름 — «교과서 본문 출제 5문항 · 20점 · 배점의 25%» 의 앞 */
  fact: string;
  /** 굵은 소제목 */
  title: string;
  /** 공부법 — «~하세요» 꼴. 판은 앞에서 셋까지 보인다 */
  actions: readonly string[];
  signals: readonly StudyRuleSignal[];
  minCount?: number;
  minShare?: number;
  /** 비율의 분모 — 기본 all */
  share?: "all" | "known";
  /** 조사 55편 중 이 짝이 나온 편수 */
  evidenceCount: number;
}

export const ENGLISH_STUDY_RULES: readonly StudyRule[] = [
  {
    id: "textbook-heavy",
    fact: "교과서 본문 출제",
    title: "교과서 본문을 구조로 익히기",
    actions: [
      "본문을 외우기 전에 단락마다 무엇을 말하는지, 사례가 어떤 순서로 나오는지 정리하세요.",
      "우리말만 보고 본문 핵심 문장을 영어로 다시 쓴 뒤 원문과 비교하세요.",
      "본문은 세 번 나눠 읽으세요: 뜻 확인 → 구조 표시 → 변형 대비.",
      "인물·장소·사건처럼 짝이 있는 정보를 표로 정리하고 내용 일치 선지를 직접 만들어 보세요.",
    ],
    signals: [{ field: "source", in: ["textbook"] }],
    minShare: 0.4,
    evidenceCount: 14,
  },
  {
    id: "transformed",
    fact: "원문을 바꿔 낸 문항",
    title: "바꿔 쓴 표현에 대비하기",
    actions: [
      "핵심 어휘는 유의어·반의어·파생어를 묶어 외우세요.",
      "정답은 바뀐 표현, 오답은 원문 낱말 그대로인 경우가 많으니 익숙한 낱말이 있다고 고르지 마세요.",
      "원문 표현과 바뀐 표현을 나란히 적어 보세요.",
      "주제를 우리말로 먼저 설명한 뒤 영어로 옮겨 보세요.",
    ],
    signals: [
      { field: "transformation", in: ["modified", "reconstructed", "new"] },
    ],
    minCount: 2,
    evidenceCount: 15,
  },
  {
    id: "external",
    fact: "외부 지문",
    title: "처음 보는 지문에 대비하기",
    actions: [
      "외부 지문은 받은 주에 한 번 다 읽으세요.",
      "지문마다 주제를 한 문장(가능하면 영어)으로 정리하세요.",
      "지문마다 «꼭 남겨야 할 사실»과 «오답에서 바뀌기 쉬운 조건»을 하나씩 표시하세요.",
      "한 지문을 제목·요약·어법·순서 등 여러 유형으로 풀어 보세요.",
    ],
    signals: [{ field: "source", in: ["external"] }],
    minCount: 2,
    evidenceCount: 10,
  },
  {
    id: "conditional-writing",
    fact: "조건 · 배열 영작",
    title: "조건을 지켜 쓰기",
    actions: [
      "쓰기 전에 조건에 번호를 매기세요.",
      "주어와 동사부터 정하고 나머지를 배열하세요.",
      "다 쓴 뒤 단어 수를 직접 세고 조건을 하나씩 대조하세요(축약형을 몇 단어로 세는지 학교 기준도 확인).",
      "자주 나오는 구문(가주어·분사구문·관계사·비교급·도치)을 단어 수 조건과 함께 써 보고, «변형 없이»와 «변형 허용» 조건을 구분하세요.",
    ],
    signals: [
      { field: "essay_conditions" },
      { field: "subtype", in: ["conditional_writing", "sentence_order"] },
    ],
    minCount: 1,
    evidenceCount: 16,
  },
  {
    id: "grammar-correction",
    fact: "어법 고쳐 쓰기 · 오류 찾기",
    title: "어법을 고쳐 쓰기",
    actions: [
      "고칠 때는 문장 전체를 다시 쓰세요(단어만 쓰면 부분 점수만 주는 학교가 있습니다).",
      "밑줄 없는 지문에서 오류를 찾아 고치는 연습을 하세요.",
      "왜 틀렸는지 근거를 짧게 메모하세요.",
      "이번 범위 문법과 이전 학기 문법을 섞어 풀어 보세요.",
    ],
    signals: [{ field: "subtype", in: ["correction", "grammar_error"] }],
    minCount: 2,
    evidenceCount: 7,
  },
  {
    id: "summary",
    fact: "요약문 빈칸 · 요약 서술형",
    title: "요약문 맞추기",
    actions: [
      "빈칸 앞뒤를 보고 품사와 단수·복수부터 정하세요.",
      "본문 핵심어가 요약문에서 어떤 말로 바뀌었는지 이어 보세요.",
      "요약문을 먼저 읽고 본문에서 근거 문장을 찾으세요.",
      "원문보다 뜻을 강하게 바꾸거나 없는 내용을 더하지 마세요.",
    ],
    signals: [{ field: "subtype", in: ["summary", "summary_writing"] }],
    minCount: 1,
    evidenceCount: 8,
  },
  {
    id: "flow",
    fact: "순서 · 삽입 · 무관한 문장",
    title: "글의 흐름 잡기",
    actions: [
      "연결어와 지시어(this, however 등)로 문장 사이 논리를 잡으세요.",
      "문장이 글 전체에서 맡은 역할을 이해하세요 — 순서만 외우지 않습니다.",
      "한 지문을 다른 유형으로도 풀어 보세요.",
    ],
    signals: [
      { field: "subtype", in: ["sequence", "insertion", "irrelevant"] },
    ],
    minCount: 2,
    evidenceCount: 7,
  },
  {
    id: "blank",
    fact: "빈칸 추론",
    title: "빈칸 추론",
    actions: [
      "중심 주장 문장과 반복되는 핵심어를 먼저 찾으세요.",
      "빈칸에 선지를 하나씩 넣어 문맥을 확인하세요.",
      "원문 표현을 쓰지 않은 패러프레이징 빈칸으로 연습하세요.",
    ],
    signals: [{ field: "subtype", in: ["blank"] }],
    minCount: 2,
    evidenceCount: 5,
  },
  {
    id: "multi-answer",
    fact: "복수 정답 · 개수형",
    title: "보기마다 끝까지 판단하기",
    actions: [
      "보기마다 O/X 를 표시하며 끝까지 판단하세요.",
      "몇 개를 고르라는지 표시하세요.",
      "틀린 개수를 모르는 채 모두 고르고 직접 고쳐 쓰는 연습을 하세요.",
      "밑줄 8~10개짜리 오류 개수형을 주기적으로 푸세요.",
    ],
    signals: [
      {
        field: "choice_form",
        in: ["choose_n", "choose_all", "combination", "count"],
      },
    ],
    minCount: 3,
    evidenceCount: 8,
  },
  {
    id: "english-options",
    fact: "영어 선지",
    title: "영어 선지를 본문과 견주기",
    actions: [
      "선지를 끝까지 읽고 본문 근거와 하나씩 견주세요(과장 · 주어나 순서를 바꿔친 오답 주의).",
      "영어 선지는 우리말로 바꿔 말해 보세요.",
      "always·only·never 처럼 범위를 바꾸는 말을 확인하세요.",
    ],
    signals: [{ field: "option_language", in: ["english"] }],
    minShare: 0.5,
    share: "known",
    minCount: 3,
    evidenceCount: 8,
  },
  {
    id: "vocabulary",
    fact: "어휘 문항(영영풀이 · 유의어 · 반의어 · 문맥 어휘)",
    title: "어휘를 묶어 외우기",
    actions: [
      "영영풀이는 뜻을 정하는 핵심 낱말에 밑줄을 치고 키워드로 짝지어 기억하세요.",
      "반의어 쌍을 따로 정리하세요.",
      "단어는 뜻·철자·품사·영영풀이를 함께, 매일 정량씩 쌓아 반복하세요.",
      "다의어와 헷갈리는 어휘도 정리하세요.",
    ],
    signals: [
      {
        field: "subtype",
        in: [
          "english_definition",
          "synonym_antonym",
          "contextual_word",
          "word_meaning",
          "collocation",
        ],
      },
    ],
    minCount: 2,
    evidenceCount: 12,
  },
  {
    id: "essay-deduction",
    fact: "서술형",
    title: "서술형 감점 막기",
    actions: [
      "다 쓴 뒤 대문자·마침표·철자·단어 수를 확인하세요.",
      "3인칭 -s, 복수 -s, 시제를 확인하세요.",
      "지난 시험에서 깎인 이유를 적고 가장 많이 틀린 규칙 하나로 다섯 문장을 써 보세요.",
      "시험 마지막 5분은 서술형 다시 보기에 쓰세요(철자 하나만 틀려도 오답인 학교가 있습니다).",
    ],
    signals: [{ field: "essay" }],
    minCount: 1,
    evidenceCount: 10,
  },
  {
    // 시간 부족 신호 — 지문 길이는 저장하지 않으므로 고난도 비율로만 잰다(보수적: 다섯 문항 이상 · 35% 이상)
    id: "time-pressure",
    fact: "고난도(4~5단계) 문항",
    title: "시간 안에 풀기",
    actions: [
      "변형 문제를 실제 시험 시간의 70~80%로 끊어 푸세요.",
      "아는 문항부터 풀고 막히면 표시하고 넘어가세요.",
      "시간이 모자란 원인(단어 · 문장 구조 · 근거 찾기)을 먼저 가린 뒤 처음 보는 지문으로 시간 연습을 하세요.",
    ],
    signals: [{ field: "hard" }],
    minCount: 5,
    minShare: 0.35,
    evidenceCount: 9,
  },
];

/** 판에 보이는 규칙 수의 상한 */
export const ENGLISH_STUDY_RULES_MAX = 5;
/** 한 항목에 보이는 공부법 문장 수의 상한(조사 꼴 B — 2~3문장) */
export const ENGLISH_STUDY_ACTIONS_MAX = 3;

/* ───────────── 서술형 대비(조사 꼴 D) — 유형별 «풀이 순서 + 점검 목록» ───────────── */

/** 감점 점검 목록 — 서술형 대비 판의 한 칸(조사 12번 짝) */
export const ESSAY_DEDUCTION_CHECKS: readonly string[] = [
  "대문자",
  "마침표",
  "철자",
  "단어 수",
  "3인칭 -s · 복수 -s",
  "시제",
];

/** 세부 유형 → 풀이 순서. 없는 세부 유형은 순서를 만들지 않는다 */
export const ESSAY_SOLVING_ORDER: Readonly<
  Partial<Record<keyof typeof SUBTYPE_LABELS, readonly string[]>>
> = {
  conditional_writing: [
    "조건에 번호를 매기세요.",
    "주어와 동사부터 정하세요.",
    "다 쓴 뒤 단어 수를 세고 조건을 하나씩 대조하세요.",
  ],
  sentence_order: [
    "주어와 동사부터 정하고 나머지를 배열하세요.",
    "«변형 없이»인지 «변형 허용»인지 확인하세요.",
    "다 쓴 뒤 남은 낱말이 없는지 대조하세요.",
  ],
  correction: [
    "틀린 곳을 찾으면 문장 전체를 다시 쓰세요.",
    "왜 틀렸는지 근거를 짧게 메모하세요.",
  ],
  summary_writing: [
    "빈칸 앞뒤를 보고 품사와 단수·복수부터 정하세요.",
    "본문 핵심어가 요약문에서 어떤 말로 바뀌었는지 이어 보세요.",
    "원문보다 뜻을 강하게 바꾸거나 없는 내용을 더하지 마세요.",
  ],
};

/* ───────────── 수준별 전략(조사 꼴 C) — 원본 항목과 겹치지 않는 것만 덧붙인다 ───────────── */

/** 수준(원본 `level` 값) → 덧붙일 핵심 전략. 원본 데이터 파일은 그대로 둔다 */
export const ENGLISH_LEVEL_ADDITIONS: Readonly<
  Record<string, readonly string[]>
> = {
  하위권: [
    "대화문·내용 일치처럼 쉬운 문항부터 먼저 확보하세요.",
    "서술형은 비우지 말고 주어와 동사라도 쓰세요.",
  ],
};
