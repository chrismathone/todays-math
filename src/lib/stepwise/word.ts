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
  expand,
  gt,
  nt,
  solutionOf,
  toLatex,
  xt,
  type Eq,
} from "./equation";
import {
  guidedStepsFor,
  mistakeSolutions,
  rankBalanced,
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

/**
 * 묻는 답의 보기 — 정답이 크기 순서의 어느 자리에도 오게 오답 셋을 고른다(검토 2026-11-26: 늘 같은 자리였다).
 * `cands` 는 그럴듯한 차례. 값이 정답과 같거나 겹치면 버린다. 모자라면 null.
 */
function numberPick(
  r: Rng,
  base: Omit<WordPick, "choices" | "answerIndex" | "autoFilled" | "eqs">,
  answer: number,
  unit: string,
  cands: { value: number; tag: string; reason: string }[],
): WordPick | null {
  const ok = cands.filter((c) => Number.isInteger(c.value) && c.value > 0);
  const wrong = rankBalanced(answer, ok, r);
  if (!wrong) return null;
  const say = (v: number) => `${m(String(v))}${unit}`;
  return pick(
    r,
    base,
    { text: say(answer) },
    wrong.map((w) => ({ text: say(w.value), tag: w.tag, reason: w.reason })),
  );
}

/** 바른 식을 한 단계 잘못 풀어 나온 x — 묻는 답으로 바꾸는 함수와 같이 쓴다. */
function solvedWrong(
  e: Eq,
  toAnswer: (x: number) => number,
  reason: string,
): { value: number; tag: string; reason: string }[] {
  return mistakeSolutions(e)
    .filter((s) => s.value.d === 1)
    .map((s) => ({ value: toAnswer(s.value.n), tag: s.tag, reason }));
}

/**
 * 식의 좌우를 바꿔 쓴다(같은 뜻) — 유형마다 문장 틀이 같아 풀이 줄의 모양(«−2x + 28 = 12»)이 늘 같으면
 * 계산 없이 그 모양만 외워 고른다(검토 2026-11-27). 바른 식과 틀린 식을 함께 바꾼다.
 * 나이에만 쓴다 — 다른 유형은 바꾸면 풀이가 «−10x + 400 = 0» 처럼 어색한 길로 간다(풀이 엔진은 오른쪽 x를 왼쪽으로 옮긴다).
 */
function orient(r: Rng, eq: Eq, wrongs: Eq[]): [Eq, Eq[]] {
  if (r.next() < 0.5) return [eq, wrongs];
  const swap = (e: Eq) => mkEq(e.r, e.l);
  return [swap(eq), wrongs.map(swap)];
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
  const mid = (p: number) => m(`x - ${p}, x, x + ${p}`);
  const three = (p: number) =>
    mkEq([xt(1), gt(1, [xt(1), nt(p)]), gt(1, [xt(1), nt(2 * p)])], [nt(S)]);
  const midSum = (p: number) =>
    mkEq([gt(1, [xt(1), nt(-p)]), xt(1), gt(1, [xt(1), nt(p)])], [nt(S)]);
  const eq = three(d);
  // 보기 넷은 두 갈래의 네 조합 — 정답에서 한 곳씩만 바꾼 오답이면 정답이 가운데에 모인다(검토 2026-11-26)
  //   ①② 간격(d · 다른 간격) × x 를 가장 작은 수로 · 가운데 수로 — 넷 다 세 수의 합이라 길이 · 괄호 수가 같다
  //   («두 수만 더함»을 넣으면 짧은 보기 둘이 생겨 «긴 것을 고른다»로 맞혔다 — 검토 2026-11-27)
  const wrongEqs = [three(d2), midSum(d), midSum(d2)];
  const gapReason =
    d === 1
      ? "연속하는 자연수는 1씩 커져요."
      : `연속하는 ${noun}는 2씩 커져요.`;
  const midReason = "x는 가장 작은 수로 정했어요. 가운데 수가 아니에요.";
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
        { text: mid(d), tag: "x가 가리키는 수", reason: midReason },
        {
          text: mid(d2),
          tag: "x가 가리키는 수",
          reason: `${midReason} ${gapReason}`,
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
              tag: "수 사이의 간격",
              reason: gapReason,
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: "x가 가리키는 수",
              reason: midReason,
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "x가 가리키는 수",
              reason: `${midReason} ${gapReason}`,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    answerPick: numberPick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${a}`)}이므로, 문제에서 묻는 가장 큰 수는?`,
        line: `가장 큰 수는 ${m(String(big))}`,
      },
      big,
      "",
      [
        {
          value: a,
          tag: "x를 바로 답으로",
          reason: "x는 가장 작은 수예요. 묻는 것은 가장 큰 수예요.",
        },
        { value: a + d, tag: "묻는 수 확인", reason: "그 수는 가운데 수예요." },
        {
          value: a + 3 * d,
          tag: "수 사이의 간격",
          reason: `가장 큰 수는 가장 작은 수보다 ${2 * d}만큼 커요.`,
        },
        { value: a + 2 * d2, tag: "수 사이의 간격", reason: gapReason },
        {
          value: S - a,
          tag: "묻는 수 확인",
          reason: "합에서 가장 작은 수를 뺀 값은 나머지 두 수의 합이에요.",
        },
        {
          value: S - big,
          tag: "묻는 수 확인",
          reason: "합에서 가장 큰 수를 뺀 값은 나머지 두 수의 합이에요.",
        },
        {
          value: a - d,
          tag: "x가 가리키는 수",
          reason: "x는 가장 작은 수예요. 가장 큰 수는 x보다 커요.",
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
  let eq = mkEq([xt(1), nt(D + k)], [gt(mult, [xt(1), nt(k)])]);
  // ② 보기 넷 — (나중 아버지 나이에 k 를 더했나) × (아들 나중 나이 전체를 몇 배 했나)
  let wrongEqs = [
    mkEq([xt(1), nt(D)], [gt(mult, [xt(1), nt(k)])]),
    mkEq([xt(1), nt(D + k)], [xt(mult), nt(k)]),
    mkEq([xt(1), nt(D)], [xt(mult), nt(k)]),
  ];
  // 보기 넷의 모양을 맞춘다 — 늘 정답만 괄호가 있으면 «괄호 있는 긴 식»으로 맞힌다(검토 2026-11-27).
  //   반은 풀어 쓴 꼴: (나중 아버지 k 더함) × (괄호를 바르게 풂 «3x + 24» · 빠뜨림 «3x + 8») — 넷 다 괄호 없음
  //   반은 괄호 꼴: (나중 아버지 k 더함) × (몇 배를 아들 쪽 · 아버지 쪽에) — 넷 다 괄호 하나
  const expanded = r.next() < 0.5;
  if (expanded) {
    eq = expand(eq);
    wrongEqs = wrongEqs.map(expand);
  } else {
    wrongEqs = [
      wrongEqs[0]!,
      mkEq([gt(mult, [xt(1), nt(D + k)])], [xt(1), nt(k)]),
      mkEq([gt(mult, [xt(1), nt(D)])], [xt(1), nt(k)]),
    ];
  }
  [eq, wrongEqs] = orient(r, eq, wrongEqs);
  const rep = (fa: string, faLater: string) =>
    `아버지 ${m(fa)} · ${k}년 후 아들 ${m(`x + ${k}`)}, 아버지 ${m(faLater)}`;
  const laterReason = `${k}년이 지나면 아버지도 ${k}살 늘어요. 빼지 않아요.`;
  const moreReason = `아버지가 ${D}살 많아요. 더해야 해요.`;
  const bracketReason = `아들의 ${k}년 후 나이 전체를 ${mult}배 하면 ${m(`${mult}x + ${mult * k}`)}예요.`;
  const laterFatherReason = `${k}년 후의 아버지 나이에도 ${k}${objectParticle(String(k))} 더해요.`;
  const timesReason = `아버지의 나이가 아들 나이의 ${mult}배예요. 반대가 아니에요.`;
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
      // 보기 넷 — (지금 아버지: 더함 · 뺌) × (나중 아버지: k 년을 더함 · 뺌). 쓰인 수가 두 갈래로 고르게 나뉜다
      { text: rep(`x + ${D}`, `x + ${D + k}`) },
      [
        {
          text: rep(`x + ${D}`, `x${sgn(D - k)}`),
          tag: "시간이 지나면",
          reason: laterReason,
        },
        {
          text: rep(`x - ${D}`, `x${sgn(k - D)}`),
          tag: "많고 적음",
          reason: moreReason,
        },
        {
          text: rep(`x - ${D}`, `x - ${D + k}`),
          tag: "많고 적음",
          reason: `${moreReason} ${laterReason}`,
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
              reason: laterFatherReason,
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: expanded ? "괄호" : "몇 배인지 거꾸로",
              reason: expanded ? bracketReason : timesReason,
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "둘 다 나이를 먹음",
              reason: `${laterFatherReason} ${expanded ? bracketReason : timesReason}`,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    answerPick: numberPick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${s}`)}이므로, 지금 아버지의 나이는?`,
        line: `지금 아버지는 ${m(String(father))}살`,
      },
      father,
      "살",
      [
        {
          value: s,
          tag: "x를 바로 답으로",
          reason: "x는 아들의 나이예요. 묻는 것은 아버지의 나이예요.",
        },
        {
          value: father + k,
          tag: "지금과 나중",
          reason: `그 나이는 ${k}년 후의 아버지 나이예요.`,
        },
        {
          value: s + k,
          tag: "지금과 나중",
          reason: `그 나이는 ${k}년 후의 아들 나이예요.`,
        },
        {
          value: D,
          tag: "나이 차이",
          reason: `${D}살은 두 사람의 나이 차이예요.`,
        },
        {
          value: father + 2 * k,
          tag: "지금과 나중",
          reason: `지금 나이를 물었어요. ${k}년을 더하지 않아요.`,
        },
        {
          value: father - k,
          tag: "지금과 나중",
          reason: `지금 나이를 물었어요. ${k}년을 빼지 않아요.`,
        },
        {
          value: father + s,
          tag: "묻는 수 확인",
          reason:
            "두 사람의 나이를 더한 값이에요. 묻는 것은 아버지의 나이예요.",
        },
        {
          value: mult * s,
          tag: "지금과 나중",
          reason: `${mult}배가 되는 것은 ${k}년 후예요. 지금이 아니에요.`,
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

function price(r: Rng): Draft | null {
  const [A, B] = r.pick(GOODS);
  const a = 100 * r.int(3, 8);
  // B 가 A 보다 비쌀 수도 쌀 수도 — 늘 비싸면 동류항 줄이 늘 음수 계수라 모양만 보고 고른다(검토 2026-11-27)
  const b = a + 100 * r.int(1, 5) * (r.next() < 0.5 ? 1 : -1);
  if (b < 200) return null;
  // 10 ~ 20개 — ① 의 보기 «N − x · 2N − x»의 자릿수가 같게
  const N = r.int(10, 20);
  const x = r.int(2, N - 2);
  const M = a * x + b * (N - x);
  const nB = N - x;
  const eq = mkEq([xt(a), gt(b, [nt(N), xt(-1)])], [nt(M)]);
  // ② 보기 넷 — (값과 물건의 짝: 맞음 · 바뀜) × (B 의 개수: N − x · x − N)
  const wrongEqs = [
    mkEq([xt(b), gt(a, [nt(N), xt(-1)])], [nt(M)]),
    mkEq([xt(a), gt(b, [xt(1), nt(-N)])], [nt(M)]),
    mkEq([xt(b), gt(a, [xt(1), nt(-N)])], [nt(M)]),
  ];
  const pairReason = `${A}${topicParticle(A)} ${a}원, ${B}${topicParticle(B)} ${b}원이에요. 개수와 짝을 맞춰요.`;
  const countReason = `${B}의 개수는 ${m(`${N} - x`)}개예요.`;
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
      // 보기 넷 — (뺄셈 · 덧셈) × (전체를 N · 2N 으로) 의 네 조합(검토 2026-11-27 2차: «N + x»와 «x + N»은 같은 오답이었다)
      { text: `${m(`${N} - x`)}개` },
      [
        {
          text: `${m(`${N} + x`)}개`,
          tag: "더하기와 빼기",
          reason: `모두 ${N}개이므로 ${A} 개수를 빼야 해요.`,
        },
        {
          text: `${m(`${2 * N} - x`)}개`,
          tag: "전체와 부분",
          reason: `${A}${withParticle(A)} ${B}${objectParticle(B)} 합한 것이 ${N}개예요. ${2 * N}개가 아니에요.`,
        },
        {
          text: `${m(`${2 * N} + x`)}개`,
          tag: "전체와 부분",
          reason: `합한 것이 ${N}개예요. 그중 ${A} ${m("x")}개를 빼요.`,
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
              reason: pairReason,
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: "빼는 순서",
              reason: countReason,
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "값을 바꿔 곱함",
              reason: `${pairReason} ${countReason}`,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    // ④ 단위가 다른 보기(«…원»)는 단위만 보고 지워져 넣지 않는다(검토 2026-11-26) — 개수로 된 실수만
    answerPick: numberPick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${x}`)}이므로, ${B}의 개수는?`,
        line: `${B}${topicParticle(B)} ${m(String(nB))}개`,
      },
      nB,
      "개",
      [
        {
          value: x,
          tag: "x를 바로 답으로",
          reason: `x는 ${A}의 개수예요.`,
        },
        { value: N, tag: "전체와 부분", reason: "모두 산 개수예요." },
        ...solvedWrong(
          eq,
          (v) => N - v,
          "식을 푸는 중에 계산이 틀렸어요. 풀이를 다시 확인해 보세요.",
        ).filter((c) => c.value <= N),
        ...[1, -1, 2, -2].map((dv) => ({
          value: nB + dv,
          tag: "계산 확인",
          reason: "식에 넣어 확인해 보세요. 낸 돈이 맞지 않아요.",
        })),
      ],
    ),
  };
}

/* ── 거리 · 속력 · 시간(따라잡기) ─────────────────────────────── */

function speed(r: Rng): Draft | null {
  const v1 = 10 * r.int(4, 8);
  const dv = 10 * r.int(1, 4);
  const v2 = v1 + dv;
  // 10 ~ 15분 — ① 의 보기 «x + t0 · x + 2t0»의 자릿수가 같아 길이로 고르지 못하게(검토 2026-11-27 2차)
  const t0 = r.int(10, 15);
  if ((v1 * t0) % dv !== 0) return null;
  const x = (v1 * t0) / dv;
  if (x < 3 || x > 60 || v2 * x > 3000) return null;
  const dist = v2 * x;
  const eq = mkEq([xt(v2)], [gt(v1, [xt(1), nt(t0)])]);
  // ② 보기 넷 — 왼쪽은 늘 형이 간 거리. (속력의 짝: 맞음 · 바뀜) × (동생이 걸은 시간: x + t0 · x − t0)
  // (속력과 시간을 함께 바꾸면 사람만 바뀐 같은 식이 되고, 괄호를 뺀 갈래는 글자 모양이 달라 한 보기가 튀어 쓰지 않는다)
  const wrongEqs = [
    mkEq([xt(v1)], [gt(v2, [xt(1), nt(t0)])]),
    mkEq([xt(v2)], [gt(v1, [xt(1), nt(-t0)])]),
    mkEq([xt(v1)], [gt(v2, [xt(1), nt(-t0)])]),
  ];
  const rep = (big: string, small: string) =>
    `형 ${m(big)}분 · 동생 ${m(small)}분`;
  if (wrongEqs.some((w) => solutionOf(w).kind !== "one")) return null;
  const speedReason = `형이 분속 ${v2}m, 동생이 분속 ${v1}m예요.`;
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
      // 형은 물음에서 «x분»으로 정했다 — 형의 시간을 바꾼 보기는 물음만 읽어도 지워진다(검토 2026-11-27).
      // 동생의 시간만 — (더함 · 뺌) × (먼저 간 시간을 한 번 · 두 번) 의 네 조합(겹침 · 길이 · 기호가 고르다)
      { text: rep("x", `x + ${t0}`) },
      [
        {
          text: rep("x", `x - ${t0}`),
          tag: "먼저 출발한 시간",
          reason: `동생이 ${t0}분 먼저 출발했어요. 동생이 더 오래 걸었어요.`,
        },
        {
          text: rep("x", `x + ${2 * t0}`),
          tag: "먼저 출발한 시간",
          reason: `동생은 형보다 ${t0}분 먼저 출발했어요. 두 번 더하지 않아요.`,
        },
        {
          text: rep("x", `x - ${2 * t0}`),
          tag: "먼저 출발한 시간",
          reason: `동생이 ${t0}분 먼저 출발했어요. 동생이 ${t0}분 더 오래 걸었어요.`,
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
              tag: "속력을 바꿈",
              reason: speedReason,
            },
            {
              text: m(toLatex(wrongEqs[1]!)),
              tag: "먼저 출발한 시간",
              reason: `동생이 ${t0}분 먼저 출발했어요. 동생은 ${m(`x + ${t0}`)}분 걸었어요.`,
            },
            {
              text: m(toLatex(wrongEqs[2]!)),
              tag: "속력을 바꿈",
              reason: `${speedReason} 동생은 ${m(`x + ${t0}`)}분 걸었어요.`,
            },
          ],
          { correct: eq, wrongs: wrongEqs },
        )
      : null,
    answerPick: numberPick(
      r,
      {
        stage: "answer",
        title: "묻는 답",
        prompt: `${m(`x = ${x}`)}이므로, 만나는 곳은 집에서 몇 m 떨어져 있나요?`,
        line: `만나는 곳은 집에서 ${m(String(dist))}m`,
      },
      dist,
      "m",
      [
        {
          value: v1 * x,
          tag: "먼저 출발한 시간",
          reason: `동생은 ${m(`x + ${t0}`)}분 걸었어요.`,
        },
        {
          value: v2 * (x + t0),
          tag: "먼저 출발한 시간",
          reason: `형은 ${m("x")}분만 걸었어요.`,
        },
        {
          value: v1 * t0,
          tag: "묻는 거리 확인",
          reason: `그 거리는 형이 출발할 때 동생이 먼저 가 있던 거리예요.`,
        },
        {
          value: x,
          tag: "시간을 거리로",
          reason: "x는 걸린 시간(분)이에요. 묻는 것은 거리예요.",
        },
        {
          value: v2 * t0,
          tag: "먼저 출발한 시간",
          reason: `형은 ${m("x")}분 걸었어요. ${t0}분이 아니에요.`,
        },
        {
          value: 2 * dist,
          tag: "묻는 거리 확인",
          reason:
            "두 사람이 간 거리를 더한 값이에요. 만나는 곳은 집에서 한 사람이 간 거리예요.",
        },
        {
          value: dist + v1 * t0,
          tag: "묻는 거리 확인",
          reason: `동생이 먼저 간 ${v1 * t0}m를 또 더했어요. 형이 간 거리가 곧 만나는 곳이에요.`,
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
