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
/**
 * 정리하는 도중 잘못 하나를 써도 같은 관계에 이르는 조건식인가(fix206a 4 — 105, 106, 116, 118 은
 * ((A∩B)∪(A−B))∩B 에서 분배법칙을 한쪽에만 써도 A∩B 가 되어 답이 같았다). 이 조건식으로 값을 묻는 유형이 거른다.
 */
export function slipKeepsRel(at: number): boolean {
  return slipKeeps(ROWS[at]!);
}
export function slipKeeps(row: readonly [Chain, string, string]): boolean {
  const [c, rhs] = row;
  const r = parse(rhs);
  const ans = onlyRel(c[0], r);
  return chainLines(c)
    .flatMap((x) => faults(x))
    .some((f) => onlyRel(f.to, r) === ans);
}
const FLIP: Partial<Record<Rel, Rel>> = { AB: "BA", BA: "AB" };
/**
 * 오답에 쓰는 관계 — 두 집합 사이의 관계를 먼저 쓴다(fix206a 5). «A=∅» · «B=U» 같은 보기는 집합 하나를 ∅ 이나 U 로
 * 놓아 보면 바로 지워지므로 넷 가운데 둘까지만 둔다(두 집합 사이의 관계는 정답 말고 다섯뿐이라 넷을 늘 못 채운다). «A=Bᶜ»(서로소이면서 합집합이 전체집합)은 관계를 하나로 정하는 데는 쓰지 않고 보기에만 쓴다.
 */
type WRel = Rel | "comp";
const WRELS: readonly WRel[] = [
  "AB",
  "BA",
  "disj",
  "cover",
  "eq",
  "comp",
  "A0",
  "B0",
  "AU",
  "BU",
];
/** 한 집합이 ∅ 이거나 U 라는 관계 — 오답 넷 가운데 둘까지만 쓴다 */
const ONE_SET: ReadonlySet<WRel> = new Set(["A0", "B0", "AU", "BU"]);
const WTEXTS: Record<WRel, readonly string[]> = {
  ...TEXTS,
  comp: ["A=B^{C}", "B=A^{C}"],
};
const WMODELS: Record<WRel, number[]> = Object.fromEntries(
  WRELS.map((r) => [
    r,
    [...Array(16).keys()].filter((p) => readRel(WTEXTS[r][0]!)(p)),
  ]),
) as Record<WRel, number[]>;
/** 늘 맞는 오답 관계들 가운데 나머지를 모두 품는 가장 센 것 */
function strongestW(got: readonly WRel[]): WRel | null {
  for (const x of got)
    if (got.every((y) => WMODELS[x].every((p) => WMODELS[y].includes(p))))
      return x;
  return null;
}
/** 집합 하나를 ∅ · U 로 놓은 경우(칸 넷의 비트 — 칸 c 는 비트 0 이 A, 비트 1 이 B): 그 경우에 비어야 하는 칸 */
const FIXES2: readonly number[] = [
  0b1010, // A=∅: A 에 드는 칸 1 · 3 이 빈다
  0b0101, // A=U: A 밖의 칸 0 · 2 가 빈다
  0b1100, // B=∅
  0b0011, // B=U
];
/**
 * 이 유형이 고르는 조건식 — `ROWS` 뒤에 이 유형만 쓰는 것을 붙인다(다른 유형은 `ROWS` 의 차례로 고르므로 그 표는 그대로).
 * 재검토 HC20206b-7: 50((Aᶜ∩Bᶜ)ᶜ=U)의 자리에 A∪(Aᶜ∩B)=U 를 둔다.
 */
const PROWS: readonly (readonly [Chain, string, string])[] = [
  ...ROWS,
  [
    chainOf(
      "A\\cup (A^{C}\\cap B)",
      "분배법칙",
      "(A\\cup A^{C})\\cap (A\\cup B)",
      "여집합의 성질",
      "U\\cap (A\\cup B)",
      "전체집합과 공집합의 성질",
      "A\\cup B",
    ),
    "U",
    "$A\\cup B=U$이면 $A$에 들지 않는 원소는 모두 $B$에 든다",
  ],
];
function wrongsOf(at: number): { rel: WRel; why: string }[] {
  const [c, rhs] = PROWS[at]!;
  const [l, r] = [c[0], parse(rhs)];
  const ans = onlyRel(l, r)!;
  const out: { rel: WRel; why: string }[] = [];
  const seen = new Set<WRel>([ans]);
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
    const allowed = [...Array(16).keys()].filter((p) =>
      okIn(p, f.to, r, false),
    );
    const rel = strongestW(
      WRELS.filter((w) => allowed.every((p) => WMODELS[w].includes(p))),
    );
    if (!rel || seen.has(rel)) continue;
    seen.add(rel);
    out.push({
      rel,
      why: `${f.why} 그렇게 정리한 조건을 끝까지 읽으면 이 관계가 된다.`,
    });
  }
  // 정리는 바르게 하고 조건을 관계로 잘못 읽은 것
  const misread: [WRel, string][] =
    ans === "AB" || ans === "BA"
      ? [["eq", "정리한 조건의 포함관계를 두 집합이 같다는 것으로 읽었다."]]
      : [
          [
            ans === "disj" ? "cover" : "disj",
            "정리한 조건에서 «서로소»와 «합집합이 전체집합»을 바꾸어 읽었다.",
          ],
          [
            "comp",
            ans === "disj"
              ? "정리한 조건은 서로소라는 것뿐인데 합집합도 전체집합이라고 보아 두 집합을 서로의 여집합으로 읽었다."
              : "정리한 조건은 합집합이 전체집합이라는 것뿐인데 서로소이기도 하다고 보아 두 집합을 서로의 여집합으로 읽었다.",
          ],
        ];
  // 정리한 조건이 성립하는 한 경우(한 집합이 ∅ 이거나 U)만 보고 늘 그렇다고 읽은 것
  const CASES: Record<Rel, readonly WRel[]> = {
    AB: ["A0", "BU"],
    BA: ["B0", "AU"],
    disj: ["A0", "B0"],
    cover: ["AU", "BU"],
    eq: [],
    A0: [],
    B0: [],
    AU: [],
    BU: [],
  };
  for (const rel of CASES[ans])
    misread.push([
      rel,
      `정리한 조건이 성립하는 한 경우인 $${WTEXTS[rel][0]!}$만 생각하여 늘 그렇다고 보았다.`,
    ]);
  for (const [rel, why] of misread)
    if (!seen.has(rel)) {
      seen.add(rel);
      out.push({ rel, why });
    }
  // 두 집합 사이의 관계를 앞에 둔다(고를 때 앞에서부터 본다)
  return [
    ...out.filter((w) => !ONE_SET.has(w.rel)),
    ...out.filter((w) => ONE_SET.has(w.rel)),
  ];
}
/**
 * 오답 넷: 앞에서부터 넷을 쓰되, 어느 집합을 ∅ 이나 U 로 놓아 조건을 맞추어 보아도 정답 말고 하나는 늘 맞는 오답이 남게
 * 고른다(fix206a 5). 그런 넷이 없으면 null.
 */
function fourOf(at: number) {
  const [c, rhs] = PROWS[at]!;
  const allowed = [...Array(16).keys()].filter((p) =>
    okIn(p, c[0], parse(rhs), false),
  );
  const ws = wrongsOf(at);
  const stays = (w: { rel: WRel }, f: number) =>
    allowed
      .filter((p) => (p & f) === 0)
      .every((p) => WMODELS[w.rel].includes(p));
  const n = ws.length;
  for (let a = 0; a < n; a += 1)
    for (let b = a + 1; b < n; b += 1)
      for (let d = b + 1; d < n; d += 1)
        for (let e = d + 1; e < n; e += 1) {
          const four = [ws[a]!, ws[b]!, ws[d]!, ws[e]!];
          if (four.filter((w) => ONE_SET.has(w.rel)).length > 2) continue;
          if (FIXES2.every((f) => four.some((w) => stays(w, f)))) return four;
        }
  return null;
}
const textOf = (rel: WRel, at: number, k: number) => {
  const ts = WTEXTS[rel];
  return `$${ts[(at + k) % ts.length]!}$`;
};
const keyOf = (at: number) => {
  const [c, rhs] = PROWS[at]!;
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
    when: "조건이 성립하는 모든 경우에 늘 맞는 관계가 꼭 하나이고, 오답 넷이 잘못 하나나 포함의 방향으로 나오며 서로 다르다. 오답은 두 집합 사이의 관계이고, 집합 하나를 ∅ 이나 U 로 놓아도 보기가 둘 이상 남는다.",
    branch: "포함관계가 드러남 / 서로소이거나 합집합이 전체집합",
    load: "정리는 여섯 줄 이하",
    // 재검토 HC20206b-7: 48(B−(A∩B)=B)은 44 와, 50((Aᶜ∩Bᶜ)ᶜ=U)은 46 과 이름 · 연산을 맞바꾸면 같다. 두 자리에
    // A−(A−B)=∅ 과 A∪(Aᶜ∩B)=U 를 둔다 — 같은 자리라 다른 여덟 문항의 차례와 정답 번호가 그대로다.
    each: () => [0, 1, 2, 3, 13, 5, 6, 7, 8, 12, 10, 11].map((i): Args => [i]),
    test: (at) => {
      const [c, rhs] = PROWS[at]!;
      if (!onlyRel(c[0], parse(rhs))) return "관계가 하나로 정해지지 않는다";
      if (tex(chainEnd(c)) === rhs) return "정리하면 늘 성립";
      if (wrongsOf(at).length < 4) return "오답이 넷이 안 된다";
      return !fourOf(at) && "집합 하나를 ∅ · U 로 놓으면 보기가 하나만 남는다";
    },
    count: 10,
    twin: (at) => `hrp:${keyOf(at)}`,
    same: (at) => [`hrp:${keyOf(at)}`],
    // 묶음 R 의 바탕(정리한 조건을 관계로 읽기)을 빼고 포함의 방향 · 잘못 하나로 고른 답
    drop: (at) => textOf(fourOf(at)![0]!.rel, at, 1),
    audit: (at) => {
      const [c, rhs] = PROWS[at]!;
      const l = c[0];
      const r = parse(rhs);
      const allowed = [...Array(16).keys()].filter((p) => okIn(p, l, r, false));
      for (const w of fourOf(at)!) {
        // 다른 길: 오답 글을 다시 읽어, 조건이 성립하는데 그 관계는 틀린 경우가 있는지 본다.
        const f = readRel(textOf(w.rel, at, 1).replace(/\$/g, ""));
        if (allowed.every(f)) return `오답이 늘 맞는다: ${w.rel}`;
      }
      return false;
    },
  },
  make(at) {
    const [c, rhs, mean] = PROWS[at]!;
    const l = c[0];
    const ans = onlyRel(l, parse(rhs))!;
    const wrong: Wrong[] = fourOf(at)!.map((w) => [
      textOf(w.rel, at, 1),
      w.why,
    ]);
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
        // 뜻이 조건 문장 그대로이면 되풀이하지 않는다(재검토 HC20206b-11)
        mean === `$${tex(chainEnd(c))}=${rhs}$이다`
          ? `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다.`
          : `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}.`,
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
