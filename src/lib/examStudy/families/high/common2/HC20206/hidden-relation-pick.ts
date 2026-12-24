/**
 * HC20206 A3 — 두 집합의 조건식을 법칙으로 정리한 뒤에야 드러나는 포함관계 · 서로소 · 합집합이 전체집합임을 고르기
 * (응용 객관식 · 묶음 R).
 *
 * 판단 하나: 조건의 좌변을 차집합의 성질 · 드모르간 · 분배 · 여집합의 성질로 정리하면 «A∩B=B», «B−A=∅» 같은 간단한 조건이
 * 되고, 그것을 포함관계로 읽는다. 오답은 정리하는 도중 잘못 하나(드모르간의 반 · 차집합을 거꾸로 · 분배를 한쪽만 …)를 쓰고
 * 끝까지 읽으면 나오는 관계이거나, 포함의 방향을 거꾸로 읽은 관계이다 — 보기 글은 같은 관계를 여러 꼴로 쓴다.
 *
 * 검산은 두 집합의 칸 넷이 있고 없음의 열여섯 경우마다 조건이 성립하는지 보고, 성립하는 모든 경우에 늘 맞는 보기가 꼭
 * 하나인지 본다. 같은 문항: 조건식이 이름 맞바꿈 · 쌍대 · 교환법칙으로 같은 것.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  chainEnd,
  chainLines,
  chainOf,
  chainSteps,
  faults,
  holds,
  parse,
  shapeKey,
  tex,
  type Chain,
  type Ex,
} from "./alg";

type Args = [at: number];
export type Rel =
  "AB" | "BA" | "disj" | "cover" | "eq" | "A0" | "B0" | "AU" | "BU";
const D = "드모르간의 법칙";
const DN = "드모르간의 법칙과 여집합의 성질";
const S = "차집합의 성질";
const P = "분배법칙";
const N = "여집합의 성질";
const O = "전체집합과 공집합의 성질";
/** [좌변의 정리 사슬, 우변, 정리한 조건을 관계로 읽는 글] */
export const ROWS: readonly (readonly [Chain, string, string])[] = [
  [
    chainOf(
      "((A\\cap B)\\cup (A-B))\\cap B",
      S,
      "((A\\cap B)\\cup (A\\cap B^{C}))\\cap B",
      P,
      "(A\\cap (B\\cup B^{C}))\\cap B",
      N,
      "(A\\cap U)\\cap B",
      O,
      "A\\cap B",
    ),
    "B",
    "$A\\cap B=B$이면 $B$의 원소는 모두 $A$의 원소이다",
  ],
  [
    chainOf(
      "((A\\cup B)\\cap (A\\cup B^{C}))\\cup B",
      P,
      "(A\\cup (B\\cap B^{C}))\\cup B",
      N,
      "(A\\cup \\varnothing)\\cup B",
      O,
      "A\\cup B",
    ),
    "A",
    "$A\\cup B=A$이면 $B$의 원소는 모두 $A$의 원소이다",
  ],
  [
    chainOf(
      "(A-B)^{C}\\cap A",
      S,
      "(A\\cap B^{C})^{C}\\cap A",
      DN,
      "(A^{C}\\cup B)\\cap A",
      P,
      "(A^{C}\\cap A)\\cup (B\\cap A)",
      N,
      "\\varnothing \\cup (B\\cap A)",
      O,
      "B\\cap A",
    ),
    "A",
    "$B\\cap A=A$이면 $A$의 원소는 모두 $B$의 원소이다",
  ],
  [
    chainOf("(A^{C}\\cup B^{C})^{C}", DN, "A\\cap B"),
    "A",
    "$A\\cap B=A$이면 $A$의 원소는 모두 $B$의 원소이다",
  ],
  [chainOf("(A^{C}\\cap B^{C})^{C}", DN, "A\\cup B"), "U", "$A\\cup B=U$이다"],
  [
    chainOf(
      "(A\\cup B)\\cap B^{C}",
      P,
      "(A\\cap B^{C})\\cup (B\\cap B^{C})",
      N,
      "(A\\cap B^{C})\\cup \\varnothing",
      O,
      "A\\cap B^{C}",
      S,
      "A-B",
    ),
    "A",
    "$A-B=A$이면 $A$의 원소 가운데 $B$에 드는 것이 없다",
  ],
  [
    chainOf(
      "(A\\cup B)^{C}\\cup A",
      D,
      "(A^{C}\\cap B^{C})\\cup A",
      P,
      "(A^{C}\\cup A)\\cap (B^{C}\\cup A)",
      N,
      "U\\cap (B^{C}\\cup A)",
      O,
      "B^{C}\\cup A",
    ),
    "A",
    "$B^{C}\\cup A=A$이면 $B^{C}\\subset A$이므로 $B$에 들지 않는 원소는 모두 $A$에 든다",
  ],
  [
    chainOf(
      "(A\\cup B^{C})^{C}",
      DN,
      "A^{C}\\cap B",
      "교환법칙",
      "B\\cap A^{C}",
      S,
      "B-A",
    ),
    "\\varnothing",
    "$B-A=\\varnothing$이면 $B$의 원소는 모두 $A$의 원소이다",
  ],
  [
    chainOf("A^{C}-B", S, "A^{C}\\cap B^{C}", D, "(A\\cup B)^{C}"),
    "\\varnothing",
    "$(A\\cup B)^{C}=\\varnothing$이면 $A\\cup B=U$이다",
  ],
  [
    chainOf(
      "B-(A\\cap B)",
      S,
      "B\\cap (A\\cap B)^{C}",
      D,
      "B\\cap (A^{C}\\cup B^{C})",
      P,
      "(B\\cap A^{C})\\cup (B\\cap B^{C})",
      N,
      "(B\\cap A^{C})\\cup \\varnothing",
      O,
      "B\\cap A^{C}",
      S,
      "B-A",
    ),
    "B",
    "$B-A=B$이면 $B$의 원소 가운데 $A$에 드는 것이 없다",
  ],
  [
    chainOf(
      "A\\cup (A^{C}\\cap B)",
      P,
      "(A\\cup A^{C})\\cap (A\\cup B)",
      N,
      "U\\cap (A\\cup B)",
      O,
      "A\\cup B",
    ),
    "A",
    "$A\\cup B=A$이면 $B$의 원소는 모두 $A$의 원소이다",
  ],
  [
    chainOf("B^{C}-A", S, "B^{C}\\cap A^{C}", D, "(B\\cup A)^{C}"),
    "B^{C}",
    "$(B\\cup A)^{C}=B^{C}$의 양변의 여집합을 취하면 $B\\cup A=B$이므로 $A$의 원소는 모두 $B$의 원소이다",
  ],
  [
    chainOf(
      "A-(A-B)",
      S,
      "A\\cap (A-B)^{C}",
      S,
      "A\\cap (A\\cap B^{C})^{C}",
      DN,
      "A\\cap (A^{C}\\cup B)",
      P,
      "(A\\cap A^{C})\\cup (A\\cap B)",
      N,
      "\\varnothing \\cup (A\\cap B)",
      O,
      "A\\cap B",
    ),
    "\\varnothing",
    "$A\\cap B=\\varnothing$이다",
  ],
];
/** 관계마다의 보기 글(같은 관계의 여러 꼴) */
const TEXTS: Record<Rel, readonly string[]> = {
  AB: ["A\\subset B", "A-B=\\varnothing", "B^{C}\\subset A^{C}"],
  BA: ["B\\subset A", "B-A=\\varnothing", "A^{C}\\subset B^{C}"],
  disj: ["A\\cap B=\\varnothing", "A\\subset B^{C}", "B-A=B"],
  cover: ["A\\cup B=U", "A^{C}\\subset B", "A^{C}\\cap B^{C}=\\varnothing"],
  eq: ["A=B"],
  A0: ["A=\\varnothing"],
  B0: ["B=\\varnothing"],
  AU: ["A=U"],
  BU: ["B=U"],
};
const RELS: readonly Rel[] = [
  "AB",
  "BA",
  "disj",
  "cover",
  "eq",
  "A0",
  "B0",
  "AU",
  "BU",
];
/** 관계마다 그것이 성립하는 경우(칸 넷의 있고 없음) */
const MODELS: Record<Rel, number[]> = Object.fromEntries(
  RELS.map((r) => [
    r,
    [...Array(16).keys()].filter((p) => readRel(TEXTS[r][0]!)(p)),
  ]),
) as Record<Rel, number[]>;
/** 늘 맞는 관계들 가운데 나머지를 모두 품는 가장 센 것 */
function strongest(got: readonly Rel[]): Rel | null {
  for (const x of got)
    if (got.every((y) => MODELS[x].every((p) => MODELS[y].includes(p))))
      return x;
  return null;
}
/** 두 집합의 칸 넷의 있고 없음(열여섯 경우) 가운데 «X op Y» 가 성립하는 경우 */
function okIn(p: number, x: Ex, y: Ex, sub: boolean) {
  for (let c = 0; c < 4; c += 1) {
    if (!((p >> c) & 1)) continue;
    const [hx, hy] = [holds(x, c), holds(y, c)];
    if (sub ? hx && !hy : hx !== hy) return false;
  }
  return true;
}
/** 관계 글을 읽어 칸 판정으로 */
function readRel(text: string): (p: number) => boolean {
  const sub = text.includes("\\subset");
  const [l, r] = text.split(sub ? "\\subset" : "=");
  need(l !== undefined && r !== undefined, "관계가 아닙니다.");
  const [x, y] = [parse(l!), parse(r!)];
  return (p) => okIn(p, x, y, sub);
}
/** 조건 «L = R» 이 성립하는 모든 경우에 늘 맞는 관계들 */
function implied(l: Ex, r: Ex): Rel[] {
  const allowed = [...Array(16).keys()].filter((p) => okIn(p, l, r, false));
  return RELS.filter((rel) => {
    const f = readRel(TEXTS[rel][0]!);
    return allowed.every(f);
  });
}
/** 하나로 정해지는 관계(같다는 A⊂B · B⊂A 를 함께 낳으므로 뺀다) */
export function onlyRel(l: Ex, r: Ex): Rel | null {
  const got = implied(l, r);
  return got.length === 1 && got[0] !== "eq" ? got[0]! : null;
}
const FLIP: Partial<Record<Rel, Rel>> = { AB: "BA", BA: "AB" };
function wrongsOf(at: number): { rel: Rel; why: string }[] {
  const [c, rhs] = ROWS[at]!;
  const [l, r] = [c[0], parse(rhs)];
  const ans = onlyRel(l, r)!;
  const out: { rel: Rel; why: string }[] = [];
  const seen = new Set<Rel>([ans]);
  const flip = FLIP[ans];
  if (flip) {
    seen.add(flip);
    out.push({
      rel: flip,
      why: "정리한 조건에서 포함의 방향을 거꾸로 읽었다.",
    });
  }
  // 정리의 어느 줄에서든 잘못 하나를 쓰고 그 뒤는 바르게 이었다고 본다 — 잘못 쓴 줄과 같은 집합이 끝까지 간다.
  for (const f of chainLines(c).flatMap((x) => faults(x))) {
    const got = implied(f.to, r);
    const rel = strongest(got);
    if (!rel || seen.has(rel)) continue;
    seen.add(rel);
    out.push({
      rel,
      why: `${f.why} 그렇게 정리한 조건을 끝까지 읽으면 이 관계가 된다.`,
    });
  }
  return out;
}
const textOf = (rel: Rel, at: number, k: number) => {
  const ts = TEXTS[rel];
  return `$${ts[(at + k) % ts.length]!}$`;
};
const keyOf = (at: number) => {
  const [c, rhs] = ROWS[at]!;
  return `${shapeKey(c[0])}=${rhs}`;
};

export const hiddenRelationPick = spec<Args>({
  key: "hidden-relation-pick",
  format: "객관식",
  difficulty: "응용",
  title: "조건식을 법칙으로 정리해 두 집합의 관계 고르기",
  ability: "reasoning",
  plan: "조건의 좌변을 차집합의 성질 · 드모르간의 법칙 · 분배법칙 · 여집합의 성질로 정리해 간단한 조건으로 바꾸고, 그 조건을 포함관계로 읽는다. 보기는 같은 관계를 여러 꼴로 쓰므로 하나씩 같은 뜻으로 바꾸어 견준다.",
  why: "조건식을 법칙 여럿으로 정리해야 관계가 드러나고, 보기의 «B−A=∅», «Aᶜ⊂Bᶜ» 같은 꼴을 포함관계로 다시 읽어야 한다.",
  concepts: [2, 3, 4, 5, 6],
  pre: [],
  bundle: "R",
  prompt:
    "전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 $@=@$일 때, 다음 중 항상 옳은 것은?",
  args: [],
  more: {
    domain: "정리하면 «A∩B=B», «B−A=∅», «A∪B=U» 같은 꼴이 되는 조건식 열셋",
    when: "조건이 성립하는 모든 경우에 늘 맞는 관계가 꼭 하나이고, 오답 넷이 잘못 하나나 포함의 방향으로 나오며 서로 다르다.",
    branch: "포함관계가 드러남 / 서로소이거나 합집합이 전체집합",
    load: "정리는 여섯 줄 이하",
    each: () => ROWS.map((_, i): Args => [i]),
    test: (at) => {
      const [c, rhs] = ROWS[at]!;
      if (!onlyRel(c[0], parse(rhs))) return "관계가 하나로 정해지지 않는다";
      if (tex(chainEnd(c)) === rhs) return "정리하면 늘 성립";
      return wrongsOf(at).length < 4 && "오답이 넷이 안 된다";
    },
    count: 10,
    twin: (at) => `hrp:${keyOf(at)}`,
    same: (at) => [`hrp:${keyOf(at)}`],
    // 묶음 R 의 바탕(정리한 조건을 관계로 읽기)을 빼고 포함의 방향 · 잘못 하나로 고른 답
    drop: (at) => textOf(wrongsOf(at)[0]!.rel, at, 1),
    audit: (at) => {
      const [c, rhs] = ROWS[at]!;
      const l = c[0];
      const r = parse(rhs);
      const allowed = [...Array(16).keys()].filter((p) => okIn(p, l, r, false));
      for (const w of wrongsOf(at).slice(0, 4)) {
        // 다른 길: 오답 글을 다시 읽어, 조건이 성립하는데 그 관계는 틀린 경우가 있는지 본다.
        const f = readRel(textOf(w.rel, at, 1).replace(/\$/g, ""));
        if (allowed.every(f)) return `오답이 늘 맞는다: ${w.rel}`;
      }
      return false;
    },
  },
  make(at) {
    const [c, rhs, mean] = ROWS[at]!;
    const l = c[0];
    const ans = onlyRel(l, parse(rhs))!;
    const wrong: Wrong[] = wrongsOf(at)
      .slice(0, 4)
      .map((w) => [textOf(w.rel, at, 1), w.why]);
    const answer = textOf(ans, at, 0);
    return {
      branch:
        ans === "AB" || ans === "BA"
          ? "포함관계가 드러남"
          : "서로소이거나 합집합이 전체집합",
      slots: [tex(l), rhs],
      answer,
      steps: [
        ...chainSteps(c),
        `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}.`,
        `따라서 항상 옳은 것은 ${answer}이다.`,
      ],
      wrong,
    };
  },
  check([l, r], _form, choices) {
    const L = parse(String(l));
    const R = parse(String(r));
    // 다른 길: 칸 넷의 있고 없음 열여섯 경우마다 조건이 성립하는지 보고, 성립하는 모든 경우에 늘 맞는 보기를 고른다.
    const allowed = [...Array(16).keys()].filter((p) => okIn(p, L, R, false));
    need(
      allowed.length > 0 && allowed.length < 16,
      "조건이 늘 성립하거나 늘 성립하지 않습니다.",
    );
    const hit = choices.filter((t) =>
      allowed.every(readRel(t.replace(/\$/g, ""))),
    );
    need(hit.length === 1, "항상 옳은 보기가 하나가 아닙니다.");
    return res(hit[0]!);
  },
});
