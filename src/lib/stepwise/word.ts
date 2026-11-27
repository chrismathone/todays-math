/**
 * 일차방정식의 활용 — 원장님 2026-11-26 «활용문제 시안을 만들어볼까» · 유형 넷 전부 · 네 단계.
 *   ① x 로 나타내기 → ② 조건을 식으로 → ③ 식 풀기(기존 단계 엔진 · 익힌 단계는 자동 채움) → ④ 묻는 답 고르기.
 * 짜임은 셋째 시안(2026-11-16 «세 수 표현하기 → 조건을 식으로 → …»)을 따른다.
 * 오답은 학생이 흔히 하는 실수 하나씩 — 간격 · 빠진 조건 · 거꾸로 · 괄호 · 시간과 거리 혼동.
 * 엔진이 숫자를 바꿔 계속 만든다. 바른 식의 해가 정한 x 인지 · 틀린 식이 바른 식과 같은 뜻이 아닌지 시험이 지킨다.
 */
import {
  eq as mkEq,
  equivalent,
  gt,
  nt,
  solutionOf,
  toLatex,
  xt,
  type Eq,
} from "./equation";
import {
  guidedStepsFor,
  rng,
  type GuidedStep,
  type Rng,
  type StepKind,
} from "./generate";
import {
  objectParticle,
  quoteParticle,
  topicParticle,
  withParticle,
} from "./josa";
import { ratEq, rat } from "./rational";
import type { ConceptChoice } from "./concept";

export type WordKind = "consecutive" | "age" | "price" | "speed";

export const WORD_KIND_LABEL: Record<WordKind, string> = {
  consecutive: "연속하는 수",
  age: "나이",
  price: "개수와 금액",
  speed: "거리 · 속력 · 시간",
};

/** 고르는 단계 — x 로 나타내기 · 식 세우기 · 묻는 답. */
export interface WordPick {
  stage: "represent" | "equation" | "answer";
  title: string;
  prompt: string;
  choices: ConceptChoice[];
  answerIndex: number;
  /** 맞히면 판에 적힐 줄(MathText). */
  /** 판에 적는 줄 — `\n` 으로 풀이처럼 줄을 나눈다. */
  line: string;
  autoFilled: false;
  /** 식 세우기의 보기 식들 — 시험이 뜻을 견준다. */
  eqs?: Eq[];
}

export interface WordSolve {
  stage: "solve";
  step: GuidedStep;
  autoFilled: boolean;
}

export type WordStage = WordPick | WordSolve;

export interface WordItem {
  type: "word";
  kind: WordKind;
  /** 문제 글(MathText). */
  story: string;
  /** 바른 식과 그 해. */
  eq: Eq;
  x: number;
  /** 묻는 답(수). */
  answer: number;
  stages: WordStage[];
}

const m = (latex: string) => `$${latex}$`;
const sgn = (n: number) => (n < 0 ? ` - ${-n}` : ` + ${n}`);

/** 보기 넷(바른 것 하나 + 틀린 셋)을 섞는다 — 글이 겹치면 null. */
function pick(
  r: Rng,
  base: Omit<WordPick, "choices" | "answerIndex" | "autoFilled" | "eqs">,
  correct: ConceptChoice,
  wrongs: ConceptChoice[],
  eqs?: { correct: Eq; wrongs: Eq[] },
): WordPick | null {
  const all = [correct, ...wrongs];
  if (new Set(all.map((c) => c.text)).size !== all.length || all.length !== 4)
    return null;
  const order = r.shuffle([0, 1, 2, 3]);
  const choices = order.map((i) => all[i]!);
  const eqList = eqs ? [eqs.correct, ...eqs.wrongs] : undefined;
  return {
    ...base,
    choices,
    answerIndex: order.indexOf(0),
    autoFilled: false,
    eqs: eqList ? order.map((i) => eqList[i]!) : undefined,
  };
}

/** 틀린 식이 바른 식과 같은 뜻이면(다른 맞는 식) 안 된다. */
const allDistinctMeaning = (correct: Eq, wrongs: Eq[]) =>
  wrongs.every((w) => !equivalent(correct, w));

const solves = (e: Eq, x: number) => {
  const s = solutionOf(e);
  return s.kind === "one" && ratEq(s.x, rat(x));
};

interface Draft {
  story: string;
  eq: Eq;
  x: number;
  answer: number;
  represent: WordPick | null;
  equation: WordPick | null;
  answerPick: WordPick | null;
}

/* ── 연속하는 수 ─────────────────────────────────────────────── */

function consecutive(r: Rng): Draft {
  const kindIdx = r.int(0, 2);
  const noun = ["자연수", "홀수", "짝수"][kindIdx]!;
  const d = kindIdx === 0 ? 1 : 2;
  let a = r.int(5, 40);
  if (kindIdx === 1 && a % 2 === 0) a++;
  if (kindIdx === 2 && a % 2 === 1) a++;
  const S = 3 * a + 3 * d;
  const big = a + 2 * d;
  const d2 = d === 1 ? 2 : 1;
  const trio = (p: number, q: number) => m(`x, x + ${p}, x + ${q}`);
  const eq = mkEq(
    [xt(1), gt(1, [xt(1), nt(d)]), gt(1, [xt(1), nt(2 * d)])],
    [nt(S)],
  );
  const wrongEqs = [
    mkEq([xt(1), gt(1, [xt(1), nt(d)])], [nt(S)]),
    mkEq([xt(3)], [nt(S)]),
    mkEq([xt(1), gt(1, [xt(1), nt(d2)]), gt(1, [xt(1), nt(2 * d2)])], [nt(S)]),
  ];
  const gapReason =
    d === 1
      ? "연속하는 자연수는 1씩 커져요."
      : `연속하는 ${noun}는 2씩 커져요.`;
  return {
    story: `연속하는 세 ${noun}의 합이 ${S}일 때, 세 수 가운데 가장 큰 수를 구하시오.`,
    eq,
    x: a,
    answer: big,
    represent: pick(
      r,
      {
        stage: "represent",
        title: "$x$로 나타내기",
        prompt: "가장 작은 수를 $x$라 하면, 세 수는?",
        line: `가장 작은 수를 ${m("x")}라 하면\n세 수: ${trio(d, 2 * d)}`,
      },
      { text: trio(d, 2 * d) },
      [
        { text: trio(d2, 2 * d2), tag: "수 사이의 간격", reason: gapReason },
        {
          text: m(`x - ${d}, x, x + ${d}`),
          tag: "x가 가리키는 수",
          reason: "x는 가장 작은 수로 정했어요. 가운데 수가 아니에요.",
        },
        {
          text: trio(d, 3 * d),
          tag: "수 사이의 간격",
          reason: `세 번째 수는 두 번째 수보다 ${d}만큼 커요.`,
        },
      ],
    ),
    equation: allDistinctMeaning(eq, wrongEqs)
      ? pick(
          r,
          {
            stage: "equation",
            title: "조건을 식으로",
            prompt: `세 수의 합이 ${S}${quoteParticle(String(S))} 조건을 식으로 나타내면?`,
            line: m(toLatex(eq)),
          },
          { text: m(toLatex(eq)) },
          [
            {
              text: m(toLatex(wrongEqs[0]!)),
              tag: "조건 일부 누락",
              reason: "세 번째 수가 빠졌어요. 세 수를 모두 더해요.",
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: "세 수를 같은 수로",
              reason: "세 수가 모두 x는 아니에요. 뒤의 두 수는 더 커요.",
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "수 사이의 간격",
              reason: gapReason,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    answerPick: pick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${a}`)}이므로, 문제에서 묻는 가장 큰 수는?`,
        line: `가장 큰 수는 ${m(String(big))}`,
      },
      { text: m(String(big)) },
      [
        {
          text: m(String(a)),
          tag: "x를 바로 답으로",
          reason: "x는 가장 작은 수예요. 묻는 것은 가장 큰 수예요.",
        },
        {
          text: m(String(a + d)),
          tag: "묻는 수 확인",
          reason: "그 수는 가운데 수예요.",
        },
        {
          text: m(String(a + 3 * d)),
          tag: "수 사이의 간격",
          reason: `가장 큰 수는 가장 작은 수보다 ${2 * d}만큼 커요.`,
        },
      ],
    ),
  };
}

/* ── 나이 ─────────────────────────────────────────────── */

function age(r: Rng): Draft | null {
  const s = r.int(5, 14);
  const k = r.int(2, 10);
  const mult = r.int(2, 4);
  const father = mult * (s + k) - k;
  const D = father - s;
  if (D < 20 || D > 40 || father > 60) return null;
  const eq = mkEq([xt(1), nt(D + k)], [gt(mult, [xt(1), nt(k)])]);
  const wrongEqs = [
    mkEq([xt(1), nt(D)], [gt(mult, [xt(1), nt(k)])]),
    mkEq([gt(mult, [xt(1), nt(D + k)])], [xt(1), nt(k)]),
    mkEq([xt(1), nt(D + k)], [xt(mult), nt(k)]),
  ];
  const rep = (fa: string, son: string, faLater: string) =>
    `아버지 ${m(fa)} · ${k}년 후 아들 ${m(son)}, 아버지 ${m(faLater)}`;
  return {
    story: `지금 아버지는 아들보다 ${D}살 많고, ${k}년 후에는 아버지의 나이가 아들 나이의 ${mult}배가 된다. 지금 아버지의 나이를 구하시오.`,
    eq,
    x: s,
    answer: father,
    represent: pick(
      r,
      {
        stage: "represent",
        title: "$x$로 나타내기",
        prompt: `지금 아들의 나이를 ${m("x")}살이라 하면, 지금 아버지의 나이와 ${k}년 후 두 사람의 나이는?`,
        line: `지금: 아들 ${m("x")}살, 아버지 ${m(`x + ${D}`)}살\n${k}년 후: 아들 ${m(`x + ${k}`)}살, 아버지 ${m(`x + ${D + k}`)}살`,
      },
      { text: rep(`x + ${D}`, `x + ${k}`, `x + ${D + k}`) },
      [
        {
          text: rep(`x - ${D}`, `x + ${k}`, `x${sgn(k - D)}`),
          tag: "많고 적음",
          reason: `아버지가 ${D}살 많아요. 더해야 해요.`,
        },
        {
          text: rep(`x + ${D}`, `x + ${k}`, `x + ${D}`),
          tag: "둘 다 나이를 먹음",
          reason: `${k}년 후에는 아버지도 ${k}살 더 먹어요.`,
        },
        {
          text: rep(`x + ${D}`, `x + ${k}`, `x${sgn(D - k)}`),
          tag: "시간이 지나면",
          reason: `${k}년이 지나면 나이는 ${k}살 늘어요. 빼지 않아요.`,
        },
      ],
    ),
    equation: allDistinctMeaning(eq, wrongEqs)
      ? pick(
          r,
          {
            stage: "equation",
            title: "조건을 식으로",
            prompt: `${k}년 후 아버지의 나이는 아들 나이의 ${mult}배라는 조건을 식으로 나타내면?`,
            line: m(toLatex(eq)),
          },
          { text: m(toLatex(eq)) },
          [
            {
              text: m(toLatex(wrongEqs[0]!)),
              tag: "둘 다 나이를 먹음",
              reason: `${k}년 후의 아버지 나이에도 ${k}${objectParticle(String(k))} 더해요.`,
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: "몇 배인지 거꾸로",
              reason: `아버지의 나이가 아들 나이의 ${mult}배예요. 반대가 아니에요.`,
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "괄호",
              reason: `아들의 ${k}년 후 나이 전체를 ${mult}배 하면 ${m(`${mult}x + ${mult * k}`)}예요.`,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    answerPick: pick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${s}`)}이므로, 지금 아버지의 나이는?`,
        line: `지금 아버지는 ${m(String(father))}살`,
      },
      { text: `${m(String(father))}살` },
      [
        {
          text: `${m(String(s))}살`,
          tag: "x를 바로 답으로",
          reason: "x는 아들의 나이예요. 묻는 것은 아버지의 나이예요.",
        },
        {
          text: `${m(String(father + k))}살`,
          tag: "지금과 나중",
          reason: `그 나이는 ${k}년 후의 아버지 나이예요.`,
        },
        {
          text: `${m(String(s + k))}살`,
          tag: "지금과 나중",
          reason: `그 나이는 ${k}년 후의 아들 나이예요.`,
        },
      ],
    ),
  };
}

/* ── 개수와 금액 ─────────────────────────────────────────────── */

const GOODS: [string, string][] = [
  ["사과", "배"],
  ["연필", "볼펜"],
  ["공책", "필통"],
  ["우유", "주스"],
];

function price(r: Rng): Draft {
  const [A, B] = r.pick(GOODS);
  const a = 100 * r.int(3, 8);
  const b = a + 100 * r.int(1, 5);
  const N = r.int(8, 20);
  const x = r.int(2, N - 2);
  const M = a * x + b * (N - x);
  const nB = N - x;
  const eq = mkEq([xt(a), gt(b, [nt(N), xt(-1)])], [nt(M)]);
  const wrongEqs = [
    mkEq([xt(b), gt(a, [nt(N), xt(-1)])], [nt(M)]),
    mkEq([xt(a), gt(b, [xt(1), nt(-N)])], [nt(M)]),
    mkEq([xt(a), xt(b)], [nt(M)]),
  ];
  return {
    story: `한 개에 ${a}원인 ${A}${withParticle(A)} 한 개에 ${b}원인 ${B}${objectParticle(B)} 합하여 ${N}개 사고, 모두 ${M}원을 냈다. ${B}${topicParticle(B)} 몇 개 샀는지 구하시오.`,
    eq,
    x,
    answer: nB,
    represent: pick(
      r,
      {
        stage: "represent",
        title: "$x$로 나타내기",
        prompt: `${A}의 개수를 ${m("x")}개라 하면, ${B}의 개수는?`,
        line: `${A}: ${m("x")}개\n${B}: ${m(`${N} - x`)}개`,
      },
      { text: `${m(`${N} - x`)}개` },
      [
        {
          text: `${m(`x - ${N}`)}개`,
          tag: "빼는 순서",
          reason: `전체 개수인 ${N}개에서 ${A} ${m("x")}개를 빼요.`,
        },
        {
          text: `${m(`${N} + x`)}개`,
          tag: "더하기와 빼기",
          reason: `모두 ${N}개이므로 ${A} 개수를 빼야 해요.`,
        },
        {
          text: `${m(String(N))}개`,
          tag: "전체와 부분",
          reason: `${N}개는 ${A}${withParticle(A)} ${B}${objectParticle(B)} 합한 개수예요.`,
        },
      ],
    ),
    equation: allDistinctMeaning(eq, wrongEqs)
      ? pick(
          r,
          {
            stage: "equation",
            title: "조건을 식으로",
            prompt: `낸 돈이 ${M}원이라는 조건을 식으로 나타내면?`,
            line: m(toLatex(eq)),
          },
          { text: m(toLatex(eq)) },
          [
            {
              text: m(toLatex(wrongEqs[0]!)),
              tag: "값을 바꿔 곱함",
              reason: `${A}${topicParticle(A)} ${a}원, ${B}${topicParticle(B)} ${b}원이에요. 개수와 짝을 맞춰요.`,
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: "빼는 순서",
              reason: `${B}의 개수는 ${m(`${N} - x`)}개예요.`,
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "개수를 같다고",
              reason: `${B}${topicParticle(B)} ${m("x")}개가 아니에요.`,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    answerPick: pick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${x}`)}이므로, ${B}의 개수는?`,
        line: `${B}${topicParticle(B)} ${m(String(nB))}개`,
      },
      { text: `${m(String(nB))}개` },
      [
        {
          text: `${m(String(x))}개`,
          tag: "x를 바로 답으로",
          reason: `x는 ${A}의 개수예요.`,
        },
        {
          text: `${m(String(N))}개`,
          tag: "전체와 부분",
          reason: "모두 산 개수예요.",
        },
        {
          text: `${m(String(b * nB))}원`,
          tag: "개수와 금액",
          reason: `${B}에 낸 돈이에요. 묻는 것은 개수예요.`,
        },
      ],
    ),
  };
}

/* ── 거리 · 속력 · 시간(따라잡기) ─────────────────────────────── */

function speed(r: Rng): Draft | null {
  const v1 = 10 * r.int(4, 8);
  const dv = 10 * r.int(1, 4);
  const v2 = v1 + dv;
  const t0 = r.int(4, 15);
  if ((v1 * t0) % dv !== 0) return null;
  const x = (v1 * t0) / dv;
  if (x < 3 || x > 60 || v2 * x > 3000) return null;
  const dist = v2 * x;
  const eq = mkEq([xt(v2)], [gt(v1, [xt(1), nt(t0)])]);
  const wrongEqs = [
    mkEq([xt(v2)], [xt(v1), nt(t0)]),
    mkEq([xt(v1)], [gt(v2, [xt(1), nt(t0)])]),
    mkEq([xt(v2)], [xt(v1)]),
  ];
  const rep = (big: string, small: string) =>
    `형 ${m(big)}분 · 동생 ${m(small)}분`;
  if (wrongEqs.some((w) => solutionOf(w).kind !== "one")) return null;
  return {
    story: `동생이 집에서 출발하여 분속 ${v1}m로 걸어간 지 ${t0}분 후에, 형이 집에서 출발하여 같은 길을 분속 ${v2}m로 따라갔다. 두 사람이 만나는 곳은 집에서 몇 m 떨어진 곳인지 구하시오.`,
    eq,
    x,
    answer: dist,
    represent: pick(
      r,
      {
        stage: "represent",
        title: "$x$로 나타내기",
        prompt: `형이 출발한 지 ${m("x")}분 후에 만난다고 하면, 만날 때까지 두 사람이 걸은 시간은?`,
        line: `형이 걸은 시간: ${m("x")}분\n동생이 걸은 시간: ${m(`x + ${t0}`)}분`,
      },
      { text: rep("x", `x + ${t0}`) },
      [
        {
          text: rep("x", `x - ${t0}`),
          tag: "먼저 출발한 시간",
          reason: `동생이 ${t0}분 먼저 출발했어요. 동생이 더 오래 걸었어요.`,
        },
        {
          text: rep(`x + ${t0}`, "x"),
          tag: "누가 먼저",
          reason: `먼저 출발한 사람은 동생이에요.`,
        },
        {
          text: rep("x", String(t0)),
          tag: "먼저 출발한 시간",
          reason: `동생은 처음 ${t0}분에 형이 걷는 ${m("x")}분까지 더 걸었어요.`,
        },
      ],
    ),
    equation: allDistinctMeaning(eq, wrongEqs)
      ? pick(
          r,
          {
            stage: "equation",
            title: "조건을 식으로",
            prompt: "두 사람이 간 거리가 같다는 조건을 식으로 나타내면?",
            line: m(toLatex(eq)),
          },
          { text: m(toLatex(eq)) },
          [
            {
              text: m(toLatex(wrongEqs[0]!)),
              tag: "괄호",
              reason: "동생이 걸은 시간 전체에 속력을 곱해요.",
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: "속력을 바꿈",
              reason: `형이 분속 ${v2}m, 동생이 분속 ${v1}m예요.`,
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "먼저 출발한 시간",
              reason: `동생은 ${m(`x + ${t0}`)}분 걸었어요. 먼저 간 ${t0}분을 빼먹었어요.`,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    answerPick: pick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${x}`)}이므로, 만나는 곳은 집에서 몇 m 떨어져 있나요?`,
        line: `만나는 곳은 집에서 ${m(String(dist))}m`,
      },
      { text: `${m(String(dist))}m` },
      [
        {
          text: `${m(String(x))}m`,
          tag: "시간을 거리로",
          reason: "x는 걸린 시간(분)이에요. 묻는 것은 거리예요.",
        },
        {
          text: `${m(String(v1 * x))}m`,
          tag: "먼저 출발한 시간",
          reason: `동생은 ${m(`x + ${t0}`)}분 걸었어요.`,
        },
        {
          text: `${m(String(v2 * (x + t0)))}m`,
          tag: "먼저 출발한 시간",
          reason: `형은 ${m("x")}분만 걸었어요.`,
        },
      ],
    ),
  };
}

const DRAFT: Record<WordKind, (r: Rng) => Draft | null> = {
  consecutive,
  age,
  price,
  speed,
};

export const WORD_KINDS: readonly WordKind[] = [
  "consecutive",
  "age",
  "price",
  "speed",
];

export function buildWordItem(
  kind: WordKind,
  seed: number,
  mastered: ReadonlySet<StepKind>,
): WordItem {
  for (let t = 0; t < 400; t++) {
    const r = rng(seed * 41 + t * 7 + WORD_KINDS.indexOf(kind));
    const d = DRAFT[kind](r);
    if (!d || !d.represent || !d.equation || !d.answerPick) continue;
    if (!solves(d.eq, d.x)) continue;
    const steps = guidedStepsFor(d.eq, r, mastered);
    if (!steps) continue;
    return {
      type: "word",
      kind,
      story: d.story,
      eq: d.eq,
      x: d.x,
      answer: d.answer,
      stages: [
        d.represent,
        d.equation,
        ...steps.map((step): WordSolve => ({
          stage: "solve",
          step,
          autoFilled: step.autoFilled,
        })),
        d.answerPick,
      ],
    };
  }
  throw new Error(`buildWordItem: ${kind} seed ${seed}`);
}
