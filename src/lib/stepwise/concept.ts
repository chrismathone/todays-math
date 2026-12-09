/**
 * 개념을 묻는 문항 — 절차를 알아보는 것이 아니라 «왜 그런가»를 번호로 고른다.
 * 원장님 2026-11-26 «아직 개념을 이해한다고 할 수 없을 거 같음» → Codex 제안 · 원장님 «진행해».
 *   해의 뜻(대입 결과와 판단을 같이) · 이항의 뜻(가운데 줄) · 분배법칙의 뜻(두 식의 값).
 * 반례 문항 · 분배법칙 그림판은 그림 · 낱말을 정한 뒤(이번 범위 밖).
 */
import {
  eq as mkEq,
  evalSide,
  gt,
  linearOf,
  nt,
  sideLatex,
  toLatex,
  xt,
  type Eq,
  type Term,
} from "./equation";
import { makeProblem, rng, solvePath, type Tier } from "./generate";
import { objectParticle, topicParticle, withParticle } from "./josa";
import {
  absPlain,
  add,
  isNeg,
  mul,
  neg,
  rat,
  ratEq,
  ratLatex,
  type Rat,
} from "./rational";

/** 판정의 단위 — 이 셋을 «이해했다»로 본다. */
export type Concept = "solution" | "equality" | "distribute";

export const CONCEPT_LABEL: Record<Concept, string> = {
  solution: "해의 뜻",
  equality: "등식의 성질 · 이항",
  distribute: "분배법칙",
};

export type ConceptForm = "substitute" | "moveMeaning" | "distributeValue";

export interface ConceptChoice {
  text: string;
  /** 교사에게 보일 «확인할 단서». */
  tag?: string;
  /** 틀렸을 때 학생에게 보일 말. */
  reason?: string;
}

export interface ConceptItem {
  type: "concept";
  form: ConceptForm;
  concept: Concept;
  /** 왼쪽 칸 — 이름표와 줄들(MathText). */
  sourceLabel: string;
  source: string[];
  prompt: string;
  /** 물음 아래 칸의 줄들 — «?» 는 고를 자리. */
  lines?: string[];
  choices: ConceptChoice[];
  answerIndex: number;
  /** 풀이 열기 · 마친 뒤 보일 줄들. */
  explain: string[];
}

const m = (latex: string) => `$${latex}$`;
const num = (v: Rat) => m(ratLatex(v));

function finish(
  base: Omit<ConceptItem, "choices" | "answerIndex">,
  correct: ConceptChoice,
  wrongs: ConceptChoice[],
  r: ReturnType<typeof rng>,
): ConceptItem | null {
  const seen = new Set([correct.text]);
  const pool = wrongs.filter((w) => {
    if (seen.has(w.text)) return false;
    seen.add(w.text);
    return true;
  });
  if (pool.length < 3) return null;
  const all = r.shuffle([correct, ...pool.slice(0, 3)]);
  return { ...base, choices: all, answerIndex: all.indexOf(correct) };
}

/* ── 해의 뜻 — 넣은 값으로 두 쪽을 계산하고 판단까지 ─────────────────── */

/** 한 변을 잘못 계산한 값 — 상수 빼먹기 · 계수 빼먹기 가운데 실제 값과 다른 첫째. */
function wrongEval(side: readonly Term[], v: Rat): Rat | null {
  const { a, b } = linearOf(side);
  const truth = evalSide(side, v);
  for (const w of [mul(a, v), add(v, b), add(mul(a, v), neg(b))])
    if (!ratEq(w, truth)) return w;
  return null;
}

export function buildSubstituteItem(tier: Tier, seed: number): ConceptItem {
  for (let t = 0; t < 200; t++) {
    const p = makeProblem(tier, seed + t * 1000081);
    const r = rng(seed * 23 + t);
    const v = rat(r.next() < 0.5 ? p.x : p.x + r.nonZero(-2, 2));
    const L = evalSide(p.eq.l, v);
    const R = evalSide(p.eq.r, v);
    const same = ratEq(L, R);
    // 보기 넷은 두 값 {p, q} 를 왼쪽 · 오른쪽에 놓는 네 조합 — 판단은 늘 값과 맞는다(검토 2026-11-26:
    // 앞뒤가 안 맞는 보기를 지우고 가장 많이 겹치는 값 쌍을 고르면 100% 맞혔다).
    //   해가 아니면 {L, R} — 학생이 한쪽을 다른 쪽 값으로 본 실수가 들어간다.
    //   해이면 {L, w} — w 는 한 변을 잘못 계산한 값(상수 빼먹기 · 계수 빼먹기).
    const w = same ? wrongEval(p.eq.l, v) : R;
    if (!w || ratEq(w, L)) continue;
    const say = (l: Rat, rr: Rat) =>
      `왼쪽 ${num(l)} · 오른쪽 ${num(rr)} · ${ratEq(l, rr) ? "해예요" : "해가 아니에요"}`;
    const correct: ConceptChoice = { text: say(L, R) };
    const leftAgain = `왼쪽의 $x$ 자리에 ${num(v)}${objectParticle(absPlain(v))} 넣어 다시 계산해 보세요.`;
    const rightAgain = `오른쪽의 $x$ 자리에도 ${num(v)}${objectParticle(absPlain(v))} 넣어 계산해 보세요.`;
    const pairs: [Rat, Rat][] = same
      ? [
          [w, L],
          [L, w],
          [w, w],
        ]
      : [
          [R, R],
          [L, L],
          [R, L],
        ];
    const wrongs: ConceptChoice[] = pairs.map(([l, rr]) => {
      const badL = !ratEq(l, L);
      const badR = !ratEq(rr, R);
      return {
        text: say(l, rr),
        tag: "대입 계산",
        reason:
          badL && badR
            ? `양쪽 모두 ${num(v)}${objectParticle(absPlain(v))} 넣어 다시 계산해 보세요.`
            : badL
              ? leftAgain
              : rightAgain,
      };
    });
    const vText = `x = ${ratLatex(v)}`;
    const item = finish(
      {
        type: "concept",
        form: "substitute",
        concept: "solution",
        sourceLabel: "방정식",
        source: [m(toLatex(p.eq))],
        prompt: `${m(vText)}${objectParticle(absPlain(v))} 넣으면?`,
        explain: [
          `왼쪽 ${num(L)} · 오른쪽 ${num(R)}`,
          same
            ? "두 쪽의 값이 같아요. 그래서 해예요."
            : "두 쪽의 값이 달라요. 그래서 해가 아니에요.",
        ],
      },
      correct,
      wrongs,
      r,
    );
    if (item) return item;
  }
  throw new Error(`buildSubstituteItem: tier ${tier} seed ${seed}`);
}

/* ── 이항의 뜻 — 윗줄과 «옮긴» 줄 사이의 가운데 줄 ─────────────────── */

export interface MoveMeaning {
  before: Eq;
  after: Eq;
  /** 양변에 더한 항 — 없애려는 항의 반대 부호. */
  cancel: Term;
  /** 없앤 항이 있던 변. */
  side: "l" | "r";
}

const negTerm = (t: Term): Term =>
  t.k === "x" ? xt(neg(t.c)) : t.k === "n" ? nt(neg(t.v)) : t;

/** 가운데 줄 — 왼쪽 · 오른쪽에 각각 `cancel` 또는 그 반대를 더한 줄(정리하지 않는다). */
export function middleLine(mv: MoveMeaning, left: 1 | -1, right: 1 | -1): Eq {
  const pick = (s: 1 | -1) => (s === 1 ? mv.cancel : negTerm(mv.cancel));
  // 빈 변(0)에 더할 때도 «0 - 16» 처럼 0 을 남긴다 — 양변에 같은 일을 한 것이 보이게
  const base = (side: readonly Term[]) => (side.length ? side : [nt(0)]);
  return mkEq(
    [...base(mv.before.l), pick(left)],
    [...base(mv.before.r), pick(right)],
  );
}

function moveFrom(before: Eq, kind: "moveConst" | "moveX"): MoveMeaning | null {
  if (kind === "moveConst") {
    const c = before.l.find((t) => t.k === "n");
    if (!c || c.k !== "n") return null;
    const cancel = nt(neg(c.v));
    return {
      before,
      cancel,
      side: "l",
      after: mkEq(
        before.l.filter((t) => t !== c),
        [...before.r, cancel],
      ),
    };
  }
  const xr = before.r.find((t) => t.k === "x");
  if (!xr || xr.k !== "x") return null;
  const cancel = xt(neg(xr.c));
  return {
    before,
    cancel,
    side: "r",
    after: mkEq(
      [...before.l, cancel],
      before.r.filter((t) => t !== xr),
    ),
  };
}

const termLatex = (t: Term) => sideLatex([t]);
const termPlain = (t: Term) =>
  t.k === "x"
    ? absPlain(t.c) === "1"
      ? "x"
      : `${absPlain(t.c)}x`
    : t.k === "n"
      ? absPlain(t.v)
      : "";

export function buildMoveMeaningItem(tier: Tier, seed: number): ConceptItem {
  for (let t = 0; t < 300; t++) {
    const p = makeProblem(tier, seed + t * 1000099);
    const r = rng(seed * 29 + t);
    const path = solvePath(p.eq);
    const idx = r
      .shuffle(path.map((_, i) => i))
      .filter(
        (i) => path[i]!.kind === "moveConst" || path[i]!.kind === "moveX",
      );
    const k = idx[0];
    if (k === undefined) continue;
    const before = k === 0 ? p.eq : path[k - 1]!.eq;
    const mv = moveFrom(before, path[k]!.kind as "moveConst" | "moveX");
    if (!mv) continue;
    const line = (a: 1 | -1, b: 1 | -1) => m(toLatex(middleLine(mv, a, b)));
    const orig = negTerm(mv.cancel);
    const sideWord = mv.side === "l" ? "왼쪽" : "오른쪽";
    const cv =
      mv.cancel.k === "x"
        ? mv.cancel.c
        : mv.cancel.k === "n"
          ? mv.cancel.v
          : rat(1);
    const amountLatex = termLatex(mv.cancel).replace(/^-/, "");
    const plain = termPlain(mv.cancel);
    const doIt = isNeg(cv)
      ? `양변에서 ${m(amountLatex)}${objectParticle(plain)} 빼면`
      : `양변에 ${m(amountLatex)}${objectParticle(plain)} 더하면`;
    const item = finish(
      {
        type: "concept",
        form: "moveMeaning",
        concept: "equality",
        sourceLabel: "방정식",
        source: [m(toLatex(p.eq))],
        prompt: "가운데에 들어갈 줄은?",
        lines: [m(toLatex(mv.before)), "?", m(toLatex(mv.after))],
        explain: [
          `${doIt} ${sideWord}의 ${m(termLatex(orig))}${withParticle(termPlain(orig))} ${m(termLatex(mv.cancel))}${topicParticle(plain)} 합해 0이 되어 아랫줄이 돼요.`,
          "양변에 같은 일을 했으니 등식은 그대로예요(등식의 성질).",
          "이항은 이 계산을 줄여 쓴 것이에요.",
        ],
      },
      {
        text: line(1, 1),
      },
      [
        {
          text: line(-1, 1),
          tag: "한쪽에만 같은 수",
          reason: "양변에 같은 수를 더하거나 빼야 등식이 그대로예요.",
        },
        {
          text: line(1, -1),
          tag: "한쪽에만 같은 수",
          reason: "양변에 같은 수를 더하거나 빼야 등식이 그대로예요.",
        },
        {
          text: line(-1, -1),
          tag: "없애는 수의 부호",
          reason: `등식은 그대로지만, 이 줄을 정리하면 ${sideWord}의 항이 없어지지 않아요.`,
        },
      ],
      r,
    );
    if (item) return item;
  }
  throw new Error(`buildMoveMeaningItem: tier ${tier} seed ${seed}`);
}

/* ── 분배법칙의 뜻 — 두 식에 같은 값을 넣어 본다 ─────────────────── */

export function buildDistributeValueItem(
  seed: number,
  signed = false,
): ConceptItem {
  const r = rng(seed * 37 + 5);
  for (;;) {
    const k = r.int(2, 5);
    const b = signed ? r.nonZero(-6, 6) : r.int(1, 6);
    const v = r.int(1, 4);
    const A = k * (v + b);
    const B = k * v + b;
    // 괄호 없는 식을 잘못 셈 — b 를 빼먹은 값 «k × v». 괄호 식과의 크기 순서가 바른 값과 같아
    // «괄호 쪽이 크다/작다»만으로는 못 가른다
    const B2 = k * v;
    if (A === B || B2 === A || B2 === B) continue;
    // 두 값의 자릿수가 같게 — 아니면 «가장 긴 보기»가 바른 값을 가린다
    if (String(B2).length !== String(B).length) continue;
    const e1 = sideLatex([gt(k, [xt(1), nt(b)])]);
    const e2 = sideLatex([xt(k), nt(b)]);
    const e3 = sideLatex([xt(k), nt(k * b)]);
    const plus = (n: number) => (n < 0 ? ` - ${-n}` : ` + ${n}`);
    // 괄호 있는 식이 «가»일지 «나»일지는 섞는다(검토 2026-11-26: 늘 «가 > 나»라 계산 없이 맞혔다).
    const bracketFirst = r.next() < 0.5;
    const [ga, na] = bracketFirst ? [A, B] : [B, A];
    const pair = (x: number, y: number) =>
      `가 ${m(String(x))} · 나 ${m(String(y))}`;
    const calcBracket = m(
      `${k} \\times (${v}${plus(b)}) = ${k} \\times ${v + b} = ${A}`,
    );
    const calcPlain = m(`${k} \\times ${v}${plus(b)} = ${B}`);
    const item = finish(
      {
        type: "concept",
        form: "distributeValue",
        concept: "distribute",
        sourceLabel: "두 식",
        source: bracketFirst
          ? [`가 ${m(e1)}`, `나 ${m(e2)}`]
          : [`가 ${m(e2)}`, `나 ${m(e1)}`],
        prompt: `${m(`x = ${v}`)}일 때 두 식의 값은?`,
        explain: [
          `${bracketFirst ? "가" : "나"} ${calcBracket}`,
          `${bracketFirst ? "나" : "가"} ${calcPlain}`,
          `값이 달라요. 괄호 앞의 ${m(String(k))}${topicParticle(String(k))} 괄호 안 두 항에 모두 곱해져서 ${m(e1)} ${m("=")} ${m(e3)}예요.`,
        ],
      },
      { text: pair(ga, na) },
      // 보기 넷 — 괄호 없는 식의 값 둘(바른 B · b 를 빼먹은 B2) × (두 식을 다르게 · 같다고) 의 네 조합:
      //   (A, B)✓ · (A, B2) · (B, B) · (B2, B2). 같은 값 보기에 나온 수가 다른 값 보기 둘에 하나씩 들어가
      //   «같은 값 보기의 수로 만든 쌍»을 찾아도 둘이 남는다(검토 2026-11-27 2차: 1,200/1,200).
      [
        {
          text: bracketFirst ? pair(A, B2) : pair(B2, A),
          tag: "항 빠뜨림",
          reason: `괄호가 없는 식은 ${m(`${k} \\times ${v}`)}에 ${m(String(b))}${objectParticle(absPlain(rat(b)))} 더해요.`,
        },
        {
          text: pair(B, B),
          tag: "두 식을 같다고 봄",
          reason: "괄호가 있는 식은 괄호 안을 먼저 계산한 뒤 곱해요.",
        },
        {
          text: pair(B2, B2),
          tag: "두 식을 같다고 봄",
          reason: `괄호가 있는 식은 괄호 안을 먼저 계산한 뒤 곱하고, 괄호가 없는 식은 ${m(`${k} \\times ${v}`)}에 ${m(String(b))}${objectParticle(absPlain(rat(b)))} 더해요.`,
        },
      ],
      r,
    );
    if (item) return item;
  }
}
