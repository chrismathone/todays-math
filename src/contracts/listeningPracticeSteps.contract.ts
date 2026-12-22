/**
 * 듣기평가 연습 — 과제의 «문제풀이 단계»(원장님 2026-12-22 «단계 커스텀을 원하는대로 … 공용단계는 공용으로 냅두고, 안에
 * 문제풀이 단계를 원하는대로 입맛대로 커스텀구성해서 과제 출제할 수 있게»).
 *
 *   과제 열기 → [듣기 · 문제] → (칸 · 칸 · 칸 …) → 문항 끝 → 과제 끝
 *
 * 앞뒤의 공용 단계는 늘 같고(뺄 수 없다), 그 사이에 놓는 칸의 **차례가 있는 배열**이 이 계약이다. 깃발 묶음이 아니다 — 넣기 · 빼기 ·
 * 차례 바꾸기 · 같은 단계 여러 번이 모두 배열 하나로 된다.
 *
 * 🔴 여기에는 «누가 어느 칸을 지나나»(`practiceBlockApplies`)와 «무엇을 막나»(`practiceStepIssues`)까지 둔다. 서버의 상태 기계
 *    (`flow.ts`) · 교사의 편집 화면 · 학생 화면이 같은 함수를 부른다 — 화면이 그린 차례와 서버가 넘기는 차례가 갈리지 않게.
 *    `src/contracts/` 에 두는 까닭은 학생 화면이 `src/lib/english/**` 를 부를 수 없어서다(영어 울타리).
 */
import { z } from "zod";

/**
 * 과제를 푸는 방식(원장님 2026-12-22) — `steps` = 한 문항씩(아래 단계대로) · `exam` = 실전처럼(하루 몫을 시험처럼 이어 듣고 끝에 채점).
 * 🔴 `settings` · `steps` 안에 넣지 않는다 — 그 둘은 이 방식을 모르는 판이 엄격히 읽는다. 표의 `mode` 칸에만 적고, 비었으면 `steps` 다.
 *    실전처럼 낸 과제도 단계는 그대로 가진다 — 끝난 뒤 «틀린 문항 연습하기»가 그 단계로 돈다.
 */
export const practiceHomeworkModeSchema = z.enum(["steps", "exam"]);
export type PracticeHomeworkMode = z.infer<typeof practiceHomeworkModeSchema>;
export const PRACTICE_MODE_NAMES: Record<PracticeHomeworkMode, string> = {
  steps: "한 문항씩",
  exam: "실전처럼",
};
/** 실전처럼의 규칙 — 선생님이 방식을 고를 때 보인다 */
export const PRACTICE_EXAM_RULES = [
  "음원은 문항마다 한 번만 나옵니다.",
  "답을 다 고르면 다음 문항으로 넘어갑니다. 고르지 않으면 음성이 끝나고 10초 뒤에 넘어갑니다.",
  "끝나면 한꺼번에 채점합니다.",
] as const;
/** 실전처럼의 합격선 — 표시만 한다(미달이어도 다시 치지 않는다). 학생 결과 · 검사표 · 리포트가 같은 말을 쓴다 */
export const practiceExamPassLine = (passed: boolean, passMark: number) =>
  `합격선 ${passMark} ${passed ? "이상" : "미달"}`;

/** 칸 수의 상한 — 가장 긴 예(틀림 안내 · 다시 듣기 · 다시 풀기를 세 번 돌고 받아쓰기 둘 · 해설)가 12칸이다 */
export const PRACTICE_BLOCKS_MAX = 12;
/** 학생 화면의 가장 빠른 배속(`parts.tsx` `PLAYBACK_RATES`) — 서버가 «너무 이르다»를 볼 때 이만큼 받아 준다 */
export const PRACTICE_MAX_PLAYBACK_RATE = 1.75;

/** 누가 하나 — `wrong` = 듣기 · 문제에서 처음 고른 답이 틀린 문항만 · `all` = 모든 문항 */
export const PRACTICE_BLOCK_WHO = ["wrong", "all"] as const;
const who = z.enum(PRACTICE_BLOCK_WHO);
export type PracticeBlockWho = z.infer<typeof who>;
/** 다시 듣기의 대본 — 없이 · 영문만 · 영문과 해석(처음부터 보이고 학생이 끌 수 있다) */
export const PRACTICE_RELISTEN_TEXTS = ["none", "en", "enKo"] as const;
/** 받아쓰기를 언제 마치나 — 한 번 · 합격선까지 다시 · 맞힐 때까지(문장을 되풀이해 들려주고 넘기기가 없다) */
export const PRACTICE_DICTATION_UNTILS = ["once", "pass", "correct"] as const;

const id = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);
export const practiceBlockSchema = z.discriminatedUnion("kind", [
  /** 틀림 안내 — «틀렸습니다» 한 장. 맞힌 문항에는 낼 말이 없어 «틀린 문항만» 하나다 */
  z.strictObject({ id, kind: z.literal("notice"), who: z.literal("wrong") }),
  /** 문장별 다시 듣기 — 모든 문장을 다 들어야 넘어간다 */
  z.strictObject({
    id,
    kind: z.literal("relisten"),
    who,
    text: z.enum(PRACTICE_RELISTEN_TEXTS),
    /** 다음 문장으로 — 손으로 · 저절로 */
    advance: z.enum(["manual", "auto"]),
  }),
  /**
   * 같은 문제를 다시 푼다. 또 틀리면 `once` = 다음 칸으로 · `correct` = 앞 문제 뒤의 첫 칸부터 다시(맞힐 때까지).
   */
  z.strictObject({
    id,
    kind: z.literal("retry"),
    who,
    until: z.enum(["once", "correct"]),
  }),
  z.strictObject({
    id,
    kind: z.literal("dictation"),
    who,
    form: z.enum(["basic", "advanced"]),
    until: z.enum(PRACTICE_DICTATION_UNTILS),
    /** 문장마다 해석을 같이 보인다 */
    ko: z.boolean(),
  }),
  /** 정답 · 해설 — 정답 번호 · 대본 전체 · 해석 */
  z.strictObject({ id, kind: z.literal("explain"), who }),
]);
export type PracticeBlock = z.infer<typeof practiceBlockSchema>;
export type PracticeBlockKind = PracticeBlock["kind"];

export interface PracticeFlowSteps {
  v: 1;
  /** 듣기 · 문제(공용 칸) — 함께 보기 · 듣고 나서 보기 */
  listen: "together" | "after";
  blocks: PracticeBlock[];
}

/** 지금까지의 답 — 칸을 지나는지는 이 둘로만 갈린다 */
export interface PracticeBlockFacts {
  /** 듣기 · 문제에서 처음 고른 답이 틀렸다 — 그 문항은 끝까지 «틀린 문항»이다 */
  firstWrong: boolean;
  /** 마지막에 고른 답이 맞았다(다시 풀기에서 맞혔다) */
  solved: boolean;
}

/**
 * 이 문항이 이 칸을 지나나. 규칙은 둘뿐이다.
 *  1. «모든 문항» 칸은 늘 지난다 · «틀린 문항만» 칸은 처음 고른 답이 틀린 문항만 지난다.
 *  2. «다시 풀기»에서 맞히면 남은 «틀린 문항만» 칸 가운데 **틀림 안내 · 다시 듣기 · 다시 풀기는 건너뛴다**(맞히려고 하는 일이라
 *     남은 까닭이 없다). 받아쓰기 · 해설은 그대로 한다 — 처음에 틀린 문항이니까(옛 흐름의 «틀린 문항만 받아쓰기»와 같다).
 */
export function practiceBlockApplies(
  block: Pick<PracticeBlock, "kind" | "who">,
  facts: PracticeBlockFacts,
): boolean {
  if (block.who === "all") return true;
  if (!facts.firstWrong) return false;
  return !(
    facts.solved &&
    (block.kind === "notice" ||
      block.kind === "relisten" ||
      block.kind === "retry")
  );
}

/** 규칙 2 를 화면에 적는 말 */
export const PRACTICE_RETRY_RULE =
  "다시 풀기에서 맞히면 남은 틀림 안내 · 다시 듣기 · 다시 풀기는 건너뛰고, 받아쓰기와 해설은 그대로 합니다.";

/** 이 «다시 풀기»의 앞 문제(듣기 · 문제 또는 앞 다시 풀기) 바로 뒤의 칸 — «맞힐 때까지»가 돌아가는 자리 */
export function practiceRetryAnchor(
  blocks: readonly PracticeBlock[],
  at: number,
): number {
  let start = at;
  while (start > 0 && blocks[start - 1]!.kind !== "retry") start--;
  return start;
}

export interface PracticeStepIssue {
  /** 걸린 칸의 자리 */
  at: number;
  message: string;
}
/** 다시 볼 것 — 이 가운데 하나가 있어야 같은 문제를 다시 푸는 뜻이 있다 */
const gives = (block: PracticeBlock) =>
  block.kind === "relisten" ||
  block.kind === "dictation" ||
  block.kind === "explain";

/**
 * 막는 것은 까닭이 분명한 것만이다 — 다시 볼 것 없이 같은 문제를 다시 푸는 «다시 풀기»(«맞힐 때까지»면 학생이 찍어서만 빠져나간다).
 * 나머지 차례는 선생님 뜻대로 둔다.
 */
export function practiceStepIssues(
  blocks: readonly PracticeBlock[],
): PracticeStepIssue[] {
  const issues: PracticeStepIssue[] = [];
  const seen = new Set<string>();
  blocks.forEach((block, at) => {
    if (seen.has(block.id))
      issues.push({ at, message: "칸의 번호가 겹칩니다." });
    seen.add(block.id);
    if (block.kind !== "retry") return;
    const before = blocks.slice(practiceRetryAnchor(blocks, at), at);
    if (!before.some(gives))
      issues.push({
        at,
        message:
          "다시 풀기 앞에 다시 듣기 · 받아쓰기 · 정답 해설 가운데 하나를 넣어 주세요. 다시 볼 것 없이 같은 문제를 또 풀게 됩니다.",
      });
    else if (
      block.who === "all" &&
      !before.some((b) => gives(b) && b.who === "all")
    )
      issues.push({
        at,
        message:
          "«모든 문항»이 다시 풀려면 그 앞의 다시 듣기 · 받아쓰기 · 정답 해설도 «모든 문항»이어야 합니다. 맞힌 학생은 다시 볼 것이 없습니다.",
      });
  });
  return issues;
}

export const practiceFlowStepsSchema: z.ZodType<
  PracticeFlowSteps,
  PracticeFlowSteps
> = z
  .strictObject({
    v: z.literal(1),
    listen: z.enum(["together", "after"]),
    blocks: z.array(practiceBlockSchema).max(PRACTICE_BLOCKS_MAX),
  })
  .superRefine((steps, ctx) => {
    for (const issue of practiceStepIssues(steps.blocks))
      ctx.addIssue({
        code: "custom",
        path: ["blocks", issue.at],
        message: issue.message,
      });
  });

/**
 * 학생이 지나는 칸의 자리(차례대로) — 틀린 학생은 «다시 풀기»에서도 또 틀리는 쪽으로 편다(가장 긴 길). «맞힐 때까지»인
 * 다시 풀기는 끝내 맞혀야 지나가므로 그 뒤로는 맞힌 것으로 본다.
 */
export function practicePath(
  steps: PracticeFlowSteps,
  student: "wrong" | "right",
): number[] {
  const facts = {
    firstWrong: student === "wrong",
    solved: student === "right",
  };
  const out: number[] = [];
  steps.blocks.forEach((block, at) => {
    if (!practiceBlockApplies(block, facts)) return;
    out.push(at);
    if (block.kind === "retry" && block.until === "correct")
      facts.solved = true;
  });
  return out;
}

const RELISTEN_TEXT = {
  none: "대본 없이",
  en: "영문",
  enKo: "영문과 해석",
} as const;
export const PRACTICE_BLOCK_NAMES: Record<PracticeBlockKind, string> = {
  notice: "틀림 안내",
  relisten: "다시 듣기",
  retry: "다시 풀기",
  dictation: "받아쓰기",
  explain: "정답 · 해설",
};
/** 칸의 고른 값 한 줄 — «영문» · «기본형 · 맞힐 때까지» · 고를 것이 없으면 빈 글 */
export function practiceBlockDetail(block: PracticeBlock): string {
  if (block.kind === "relisten")
    return `${RELISTEN_TEXT[block.text]}${block.advance === "auto" ? " · 저절로" : ""}`;
  if (block.kind === "retry")
    return block.until === "correct" ? "맞힐 때까지" : "한 번";
  if (block.kind === "dictation")
    return `${block.form === "basic" ? "기본형" : "심화형"} · ${
      { once: "한 번", pass: "합격선까지", correct: "맞힐 때까지" }[block.until]
    }`;
  return "";
}
/**
 * 단계 한 줄 요약 — «듣기 · 문제 함께 → 틀림 안내 → 다시 듣기(영문) → …». `brief` 는 고른 값을 뺀 이름만(학생의 과제 카드).
 */
export function practiceStepsLine(
  steps: PracticeFlowSteps,
  brief = false,
): string {
  return [
    brief
      ? "듣기 · 문제"
      : steps.listen === "together"
        ? "듣기 · 문제 함께"
        : "듣고 나서 문제",
    ...steps.blocks.map((block) => {
      const detail = brief ? "" : practiceBlockDetail(block);
      return `${PRACTICE_BLOCK_NAMES[block.kind]}${detail ? `(${detail})` : ""}`;
    }),
  ].join(" → ");
}

/** 다시 듣기 칸이 있나 — 단계가 없는(이 기능 전) 과제는 모른다(null) */
export const practiceRelistens = (
  steps: PracticeFlowSteps | null | undefined,
): boolean | null =>
  steps ? steps.blocks.some((block) => block.kind === "relisten") : null;

/**
 * 과제 설정의 옛 칸(받아쓰기 범위 · 형 · 미달이면 다시 · 다시 듣기 넘어가기)을 단계에 맞춘다 — 단계가 있는 과제는 이 칸들을 단계에서
 * 뽑아 적는다. 검사표 · 리포트의 셈(받아쓰기가 있는 과제인가)과, 단계를 모르는 옛 판이 같은 과제를 읽을 때의 흐름이 이 칸을 본다.
 * 받아쓰기 칸이 여럿이면 **첫 받아쓰기 칸**의 것이다(점수도 그 칸으로 센다 — `flow.ts` `itemRecord`).
 */
export function settingsForSteps<
  T extends {
    dictationScope: "none" | "all" | "wrongOnly";
    dictationForm?: "basic" | "advanced";
    retryBelowPass?: boolean;
    relistenAdvance?: "manual" | "auto";
  },
>(settings: T, steps: PracticeFlowSteps): T {
  const dictations = steps.blocks.filter((b) => b.kind === "dictation");
  const first = dictations[0];
  const relisten = steps.blocks.find((b) => b.kind === "relisten");
  return {
    ...settings,
    dictationScope: !first
      ? "none"
      : dictations.some((b) => b.who === "all")
        ? "all"
        : "wrongOnly",
    dictationForm: first?.form ?? "basic",
    retryBelowPass: first ? first.until !== "once" : true,
    relistenAdvance: relisten?.advance ?? "manual",
  };
}

// ── 코드에 든 기본 틀 ─────────────────────────────────────────────────────

export interface PracticeBuiltinTemplate {
  /** `builtin:` 으로 시작한다 — 저장한 틀(uuid)과 섞이지 않는다 */
  id: string;
  name: string;
  about: string;
  /** 푸는 방식 — 없으면 한 문항씩 */
  mode?: PracticeHomeworkMode;
  steps: PracticeFlowSteps;
}
/** 고칠 수 없고 복사해서 쓴다. 첫째가 새 과제의 기본값이다 · 새 틀은 맨 끝에(차례 · 번호를 바꾸지 않는다) */
export const PRACTICE_BUILTIN_TEMPLATES: readonly [
  PracticeBuiltinTemplate,
  ...PracticeBuiltinTemplate[],
] = [
  {
    id: "builtin:basic",
    name: "기본 — 지금 학생 화면",
    about: "들으면서 풀고, 틀린 문항만 맞힐 때까지 받아씁니다.",
    steps: {
      v: 1,
      listen: "together",
      blocks: [
        {
          id: "dictation1",
          kind: "dictation",
          who: "wrong",
          form: "basic",
          until: "correct",
          ko: true,
        },
      ],
    },
  },
  {
    id: "builtin:careful",
    name: "차근차근 — 다시 듣기 두 번 뒤 받아쓰기",
    about:
      "틀리면 영문으로 듣고 다시 풀고, 해석과 함께 한 번 더 들은 뒤 받아씁니다.",
    steps: {
      v: 1,
      listen: "together",
      blocks: [
        { id: "notice1", kind: "notice", who: "wrong" },
        {
          id: "relisten1",
          kind: "relisten",
          who: "wrong",
          text: "en",
          advance: "manual",
        },
        { id: "retry1", kind: "retry", who: "wrong", until: "once" },
        {
          id: "relisten2",
          kind: "relisten",
          who: "wrong",
          text: "enKo",
          advance: "manual",
        },
        { id: "retry2", kind: "retry", who: "wrong", until: "correct" },
        {
          id: "dictation1",
          kind: "dictation",
          who: "wrong",
          form: "basic",
          until: "correct",
          ko: true,
        },
      ],
    },
  },
  {
    id: "builtin:dictation",
    name: "받아쓰기 집중",
    about:
      "맞힌 문항도 기본형을 받아쓰고, 틀린 문항은 심화형과 해설까지 갑니다.",
    steps: {
      v: 1,
      listen: "together",
      blocks: [
        {
          id: "dictation1",
          kind: "dictation",
          who: "all",
          form: "basic",
          until: "correct",
          ko: true,
        },
        {
          id: "dictation2",
          kind: "dictation",
          who: "wrong",
          form: "advanced",
          until: "correct",
          ko: false,
        },
        { id: "explain1", kind: "explain", who: "wrong" },
      ],
    },
  },
  {
    id: "builtin:exam",
    name: "실전처럼",
    about: "시험처럼 이어 듣고 끝에 채점합니다.",
    mode: "exam",
    // 끝난 뒤 «틀린 문항 연습하기»의 단계 — 첫 틀과 같다
    steps: {
      v: 1,
      listen: "together",
      blocks: [
        {
          id: "dictation1",
          kind: "dictation",
          who: "wrong",
          form: "basic",
          until: "correct",
          ko: true,
        },
      ],
    },
  },
];
/** 새 과제의 기본 단계 — 지금 학생 화면(수정안)과 같다 */
export const PRACTICE_DEFAULT_STEPS: PracticeFlowSteps =
  PRACTICE_BUILTIN_TEMPLATES[0].steps;
