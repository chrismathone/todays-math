/**
 * HC20206 H2 — ㄱ · ㄴ · ㄷ 의 세 등식 가운데 항상 성립하는 것만 고르기(심화하 객관식 · 묶음 E).
 *
 * 판단 셋: 등식마다 좌변을 법칙 둘 이상(차집합의 성질 · 드모르간 · 분배 · 여집합의 성질)으로 정리해 우변과 견주어야 한다.
 * 성립하지 않는 등식은 참인 등식의 우변 한 자리를 흔한 잘못(연산을 바꿈 · 차집합의 차례 · 여집합을 빠뜨림 · 드모르간의
 * 반)으로 바꾼 것이어서 꼴이 비슷하다. 성립하지 않는 까닭은 한쪽에만 속하는 원소의 자리로 적는다.
 * 오답의 설명은 보기마다 정답과 달리 판단한 진술의 잘못을 적는다 — 성립하는 것을 버린 진술은 좌변에만 생기는 잘못 하나
 * (같은 잘못을 우변에 써도 좌변과 같아지지 않는 것)를, 성립하지 않는 것을 고른 진술은 바꾼 자리를 적는다.
 *
 * 첫 검토(86 ~ 95)의 반영: 같은 등식이 두 문항에 들던 것(열 짝)과 1 ~ 9 · 52 ~ 55 의 등식과 겹치던 것을 막으려고, 이 유형만의
 * 참인 등식 목록(`IDS`)을 두고 등식 하나는 이 유형 안에서 한 번만 쓴다(`twin` 이 등식마다의 열쇠). 앞 유형의 등식과는
 * 차시 열쇠(`same` — `simp:` · `law:`)로 견준다. 셋 다 성립하는 묶음(⑤)도 둔다.
 *
 * 검산은 세 등식을 다시 읽어 칸 여덟마다 양변을 견주고, 성립하는 것만의 묶음이 보기에 꼭 하나인지 본다.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  cellIn,
  chainLines,
  chainOf,
  faults,
  holds,
  mask,
  names,
  parse,
  shapeKey,
  tex,
  type Chain,
  type Ex,
} from "./alg";
import { falsesOf, left, right } from "./same-set-pick";

const S = "차집합의 성질";
const D = "드모르간의 법칙";
const DN = "드모르간의 법칙과 여집합의 성질";
const P = "분배법칙";
const N = "여집합의 성질";
const O = "전체집합과 공집합의 성질";
/** 이 유형의 참인 등식 — 좌변에서 우변까지의 정리 사슬 */
const IDS: readonly Chain[] = [
  chainOf(
    "(A-B)\\cup (A\\cap B)",
    S,
    "(A\\cap B^{C})\\cup (A\\cap B)",
    P,
    "A\\cap (B^{C}\\cup B)",
    N,
    "A\\cap U",
    O,
    "A",
  ),
  chainOf(
    "A-(B-C)",
    S,
    "A\\cap (B-C)^{C}",
    S,
    "A\\cap (B\\cap C^{C})^{C}",
    DN,
    "A\\cap (B^{C}\\cup C)",
    P,
    "(A\\cap B^{C})\\cup (A\\cap C)",
    S,
    "(A-B)\\cup (A\\cap C)",
  ),
  chainOf(
    "(A^{C}\\cap B^{C})\\cap C",
    D,
    "(A\\cup B)^{C}\\cap C",
    "교환법칙",
    "C\\cap (A\\cup B)^{C}",
    S,
    "C-(A\\cup B)",
  ),
  chainOf(
    "A\\cap (A^{C}\\cup B)",
    P,
    "(A\\cap A^{C})\\cup (A\\cap B)",
    N,
    "\\varnothing \\cup (A\\cap B)",
    O,
    "A\\cap B",
  ),
  chainOf(
    "A\\cup (A^{C}\\cap B)",
    P,
    "(A\\cup A^{C})\\cap (A\\cup B)",
    N,
    "U\\cap (A\\cup B)",
    O,
    "A\\cup B",
  ),
  chainOf(
    "(A\\cup B)\\cap (A\\cup B^{C})",
    P,
    "A\\cup (B\\cap B^{C})",
    N,
    "A\\cup \\varnothing",
    O,
    "A",
  ),
  chainOf(
    "(A\\cap B)^{C}\\cap A",
    D,
    "(A^{C}\\cup B^{C})\\cap A",
    P,
    "(A^{C}\\cap A)\\cup (B^{C}\\cap A)",
    N,
    "\\varnothing \\cup (B^{C}\\cap A)",
    O,
    "B^{C}\\cap A",
    "교환법칙",
    "A\\cap B^{C}",
    S,
    "A-B",
  ),
  chainOf("(A^{C}-B)^{C}", S, "(A^{C}\\cap B^{C})^{C}", DN, "A\\cup B"),
  chainOf(
    "(A-B^{C})\\cup (A-C)",
    S,
    "(A\\cap (B^{C})^{C})\\cup (A-C)",
    N,
    "(A\\cap B)\\cup (A-C)",
    S,
    "(A\\cap B)\\cup (A\\cap C^{C})",
    P,
    "A\\cap (B\\cup C^{C})",
  ),
  chainOf(
    "(A\\cup B)\\cap (A-B)^{C}",
    S,
    "(A\\cup B)\\cap (A\\cap B^{C})^{C}",
    DN,
    "(A\\cup B)\\cap (A^{C}\\cup B)",
    P,
    "(A\\cap A^{C})\\cup B",
    N,
    "\\varnothing \\cup B",
    O,
    "B",
  ),
  chainOf(
    "A-(B^{C}\\cap C)",
    S,
    "A\\cap (B^{C}\\cap C)^{C}",
    DN,
    "A\\cap (B\\cup C^{C})",
    P,
    "(A\\cap B)\\cup (A\\cap C^{C})",
    S,
    "(A\\cap B)\\cup (A-C)",
  ),
  chainOf(
    "A^{C}-(B\\cup C)^{C}",
    S,
    "A^{C}\\cap ((B\\cup C)^{C})^{C}",
    N,
    "A^{C}\\cap (B\\cup C)",
    P,
    "(A^{C}\\cap B)\\cup (A^{C}\\cap C)",
    "교환법칙",
    "(B\\cap A^{C})\\cup (C\\cap A^{C})",
    S,
    "(B-A)\\cup (C\\cap A^{C})",
    S,
    "(B-A)\\cup (C-A)",
  ),
  chainOf(
    "(A-C^{C})\\cup (B-C^{C})",
    S,
    "(A\\cap (C^{C})^{C})\\cup (B\\cap (C^{C})^{C})",
    N,
    "(A\\cap C)\\cup (B\\cap C)",
    P,
    "(A\\cup B)\\cap C",
  ),
  chainOf(
    "(A\\cup B^{C})^{C}\\cup (A\\cap B)",
    DN,
    "(A^{C}\\cap B)\\cup (A\\cap B)",
    P,
    "(A^{C}\\cup A)\\cap B",
    N,
    "U\\cap B",
    O,
    "B",
  ),
  chainOf(
    "A\\cup (B-A)",
    S,
    "A\\cup (B\\cap A^{C})",
    P,
    "(A\\cup B)\\cap (A\\cup A^{C})",
    N,
    "(A\\cup B)\\cap U",
    O,
    "A\\cup B",
  ),
  chainOf(
    "A-(A\\cap B)",
    S,
    "A\\cap (A\\cap B)^{C}",
    D,
    "A\\cap (A^{C}\\cup B^{C})",
    P,
    "(A\\cap A^{C})\\cup (A\\cap B^{C})",
    N,
    "\\varnothing \\cup (A\\cap B^{C})",
    O,
    "A\\cap B^{C}",
    S,
    "A-B",
  ),
  chainOf(
    "(A\\cup B)-A",
    S,
    "(A\\cup B)\\cap A^{C}",
    P,
    "(A\\cap A^{C})\\cup (B\\cap A^{C})",
    N,
    "\\varnothing \\cup (B\\cap A^{C})",
    O,
    "B\\cap A^{C}",
    S,
    "B-A",
  ),
  chainOf(
    "(A\\cup C)-(B-C)",
    S,
    "(A\\cup C)\\cap (B-C)^{C}",
    S,
    "(A\\cup C)\\cap (B\\cap C^{C})^{C}",
    DN,
    "(A\\cup C)\\cap (B^{C}\\cup C)",
    P,
    "(A\\cap B^{C})\\cup C",
    S,
    "(A-B)\\cup C",
  ),
  chainOf(
    "(A\\cup B)^{C}\\cup (A\\cup B^{C})^{C}",
    DN,
    "(A^{C}\\cap B^{C})\\cup (A^{C}\\cap B)",
    P,
    "A^{C}\\cap (B^{C}\\cup B)",
    N,
    "A^{C}\\cap U",
    O,
    "A^{C}",
  ),
  chainOf(
    "(A-B)\\cup (B\\cup A)^{C}",
    S,
    "(A\\cap B^{C})\\cup (B\\cup A)^{C}",
    D,
    "(A\\cap B^{C})\\cup (B^{C}\\cap A^{C})",
    P,
    "B^{C}\\cap (A\\cup A^{C})",
    N,
    "B^{C}\\cap U",
    O,
    "B^{C}",
  ),
  chainOf(
    "(A\\cap C)\\cup (B-C^{C})",
    S,
    "(A\\cap C)\\cup (B\\cap (C^{C})^{C})",
    N,
    "(A\\cap C)\\cup (B\\cap C)",
    P,
    "(A\\cup B)\\cap C",
  ),
  chainOf(
    "((A\\cap B)-C)^{C}",
    S,
    "((A\\cap B)\\cap C^{C})^{C}",
    DN,
    "(A\\cap B)^{C}\\cup C",
    D,
    "(A^{C}\\cup B^{C})\\cup C",
  ),
  chainOf(
    "(A-(B\\cup C))^{C}",
    S,
    "(A\\cap (B\\cup C)^{C})^{C}",
    DN,
    "A^{C}\\cup (B\\cup C)",
  ),
  chainOf(
    "(A^{C}\\cup B)^{C}\\cup (A\\cap C)",
    DN,
    "(A\\cap B^{C})\\cup (A\\cap C)",
    P,
    "A\\cap (B^{C}\\cup C)",
  ),
  chainOf(
    "(A\\cup B)^{C}\\cup (A\\cup C)^{C}",
    D,
    "(A^{C}\\cap B^{C})\\cup (A^{C}\\cap C^{C})",
    P,
    "A^{C}\\cap (B^{C}\\cup C^{C})",
    D,
    "A^{C}\\cap (B\\cap C)^{C}",
    S,
    "A^{C}-(B\\cap C)",
  ),
  chainOf(
    "A\\cap (B^{C}\\cup C)^{C}",
    DN,
    "A\\cap (B\\cap C^{C})",
    "결합법칙",
    "(A\\cap B)\\cap C^{C}",
    S,
    "(A\\cap B)-C",
  ),
  chainOf(
    "(A-B)\\cap (C-B)",
    S,
    "(A\\cap B^{C})\\cap (C\\cap B^{C})",
    "교환법칙과 결합법칙",
    "(A\\cap C)\\cap B^{C}",
    S,
    "(A\\cap C)-B",
  ),
  chainOf(
    "(A-B)\\cup (C\\cap B^{C})",
    S,
    "(A\\cap B^{C})\\cup (C\\cap B^{C})",
    P,
    "(A\\cup C)\\cap B^{C}",
    S,
    "(A\\cup C)-B",
  ),
  chainOf(
    "A-(B\\cup C)^{C}",
    S,
    "A\\cap ((B\\cup C)^{C})^{C}",
    N,
    "A\\cap (B\\cup C)",
    P,
    "(A\\cap B)\\cup (A\\cap C)",
  ),
  chainOf(
    "(A\\cap B^{C})\\cup (A\\cap C^{C})",
    P,
    "A\\cap (B^{C}\\cup C^{C})",
    D,
    "A\\cap (B\\cap C)^{C}",
    S,
    "A-(B\\cap C)",
  ),
  chainOf(
    "(A-B)^{C}\\cap (A-C)^{C}",
    S,
    "(A\\cap B^{C})^{C}\\cap (A\\cap C^{C})^{C}",
    DN,
    "(A^{C}\\cup B)\\cap (A\\cap C^{C})^{C}",
    DN,
    "(A^{C}\\cup B)\\cap (A^{C}\\cup C)",
    P,
    "A^{C}\\cup (B\\cap C)",
  ),
  chainOf(
    "((A\\cup B)-C)^{C}",
    S,
    "((A\\cup B)\\cap C^{C})^{C}",
    DN,
    "(A\\cup B)^{C}\\cup C",
    D,
    "(A^{C}\\cap B^{C})\\cup C",
  ),
  chainOf(
    "(A\\cap (B-C))^{C}",
    S,
    "(A\\cap (B\\cap C^{C}))^{C}",
    D,
    "A^{C}\\cup (B\\cap C^{C})^{C}",
    DN,
    "A^{C}\\cup (B^{C}\\cup C)",
  ),
];

/** [세 등식의 사슬 차례, 참 · 거짓의 묶음(비트 0 = ㄱ), 보기 틀] */
type Args = [i: number, j: number, k: number, truth: number, tpl: number];
const LABEL = ["ㄱ", "ㄴ", "ㄷ"] as const;
const subset = (t: number) => LABEL.filter((_, i) => (t >> i) & 1).join(", ");
/** 보기 틀 셋 — 참 · 거짓의 묶음(비트) 다섯 */
const TEMPLATES: readonly (readonly number[])[] = [
  [0b001, 0b010, 0b011, 0b110, 0b111],
  [0b001, 0b100, 0b011, 0b101, 0b111],
  [0b010, 0b100, 0b011, 0b110, 0b111],
];
/** 양변 가운데 한쪽에만 속하는 원소의 자리(쓰인 집합만으로 말한다) */
function witness(l: Ex, r: Ex): string {
  const used = new Set([...names(l), ...names(r)]);
  for (let c = 0; c < 8; c += 1) {
    if (cellIn(c, 3).some((n) => !used.has(n))) continue;
    if (holds(l, c) === holds(r, c)) continue;
    const ins = cellIn(c, 3);
    const outs = [...used].sort().filter((n) => !ins.includes(n));
    const list = (xs: readonly string[]) => xs.map((x) => `$${x}$`).join(", ");
    const where =
      ins.length === 0
        ? outs.length === 1
          ? `${list(outs)}에 속하지 않는 원소`
          : `${list(outs)} 어디에도 속하지 않는 원소`
        : outs.length === 0
          ? `${list(ins)}에 모두 속하는 원소`
          : `${list(ins)}에 속하고 ${list(outs)}에 속하지 않는 원소`;
    return `${where}는 ${holds(l, c) ? "좌변에는 속하지만 우변에는 속하지 않으므로" : "우변에는 속하지만 좌변에는 속하지 않으므로"}`;
  }
  throw Error("양변이 같은 집합입니다.");
}
/** 등식 하나의 글과, 그 등식을 반대로 판단한 까닭 */
function statement(at: number, truthy: boolean, label: string) {
  const c: Chain = IDS[at]!;
  const l = left(c);
  if (truthy) {
    // 성립하는 것을 버린 판단: 정리 도중 잘못 하나로 우변과 다른 집합이 된 자리 — 같은 잘못을 우변에 써도 그 집합이
    // 되지 않는 것(양변에 같은 잘못을 하면 «성립한다»가 되는 잘못은 그 보기로 이어지지 않는다 — 첫 검토 86 ② · 92 ①)
    const r = right(c);
    const onRight = new Set(faults(r).map((g) => mask(g.to, 3)));
    const f = chainLines(c)
      .flatMap((x) => faults(x))
      .find((g) => mask(g.to, 3) !== mask(r, 3) && !onRight.has(mask(g.to, 3)));
    if (!f) return null;
    return {
      text: `$${tex(l)}=${tex(r)}$`,
      flip: `${label}의 좌변을 정리하면서 ${f.why} 그래서 좌변이 우변과 다르다고 보아 성립하지 않는다고 판단했다.`,
    };
  }
  const fs = falsesOf(c);
  const bad = fs[at % 2] ?? fs[0];
  if (!bad) return null;
  return {
    text: `$${tex(l)}=${tex(bad.r)}$`,
    flip: `${label}의 좌변을 정리하면서 ${bad.why.replace(/^정리하는 도중 /, "").replace(/[.]$/, "")} — 그래서 좌변을 정리한 식과 우변이 같다고 보아 성립한다고 판단했다.`,
  };
}
const statementsOrNull = (i: number, j: number, k: number, t: number) =>
  [i, j, k].map((at, n) => statement(at, Boolean((t >> n) & 1), LABEL[n]!));
const statementsOf = (i: number, j: number, k: number, t: number) =>
  statementsOrNull(i, j, k, t).map((s) => s!);
/** 등식마다의 열쇠 — 이 유형 안에서 한 번만 쓴다 */
const ownKeys = (i: number, j: number, k: number) =>
  [i, j, k].map((a) => `ids:${shapeKey(left(IDS[a]!))}`);
/** 모두 성립할 때의 바탕을 뺀 답 — 정리가 가장 긴 등식을 끝까지 정리하지 않고 버린 묶음 */
function dropAll(i: number, j: number, k: number, tpl: number) {
  const lens = [i, j, k].map((a) => IDS[a]!.length);
  const n = lens.indexOf(Math.max(...lens));
  const t = 0b111 & ~(1 << n);
  return subset(TEMPLATES[tpl]!.includes(t) ? t : TEMPLATES[tpl]![3]!);
}

/** 맨 앞에 두는 «모두 성립» 짝의 수(하나면 ⑤ 가 한 문항 뽑힌다) */
const FIRST_ALL = 1;

export const identityStatements = spec<Args>({
  key: "identity-statements",
  format: "객관식",
  difficulty: "심화하",
  title: "세 집합의 등식 ㄱ · ㄴ · ㄷ 가운데 항상 성립하는 것 고르기",
  ability: "reasoning",
  plan: "등식마다 좌변을 차집합의 성질 · 드모르간의 법칙 · 분배법칙 · 여집합의 성질로 정리해 우변과 견준다. 같아지지 않으면 한쪽에만 속하는 원소의 자리를 하나 찾아 성립하지 않음을 확인한다.",
  why: "조건 해석이 셋이다 — 세 등식을 하나씩 법칙 둘 이상으로 정리해야 하고, 성립하지 않는 등식은 우변 한 자리만 다르게 꾸며져 있어 한쪽에만 속하는 원소를 찾아야 가려진다.",
  concepts: [2, 3, 4, 5],
  pre: [],
  bundle: "E",
  prompt:
    "전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 <보기>에서 항상 성립하는 것만을 있는 대로 고른 것은?\n\nㄱ. $@$\nㄴ. $@$\nㄷ. $@$",
  args: [],
  more: {
    domain:
      "이 유형의 참인 등식 사슬 셋(서로 다른 좌변) × 참 · 거짓의 묶음 × 보기 틀 셋",
    when: "성립하는 등식이 하나 이상이고 묶음이 보기 틀 안에 있다. 세 등식의 좌변은 서로 다르고, 등식 하나는 이 유형 안에서 한 번만 쓴다.",
    branch: "성립하는 것이 하나 / 둘 이상",
    load: "등식마다 정리는 여덟 줄 이하",
    each: () => {
      // 등식 하나를 한 번만 쓰므로, 서로 겹치지 않는 세 짝이 앞쪽에 고루 나오게 모든 세 짝을 결정적으로 섞는다
      const out: Args[] = [];
      const n = IDS.length;
      let s = 0;
      for (let i = 0; i < n; i += 1)
        for (let j = 0; j < n; j += 1)
          for (let k = 0; k < n; k += 1) {
            if (i === j || j === k || i === k) continue;
            s += 1;
            const tpl = s % 3;
            out.push([i, j, k, TEMPLATES[tpl]![(s >> 1) % 5]!, tpl]);
          }
      const mixed = out
        .map((a, x) => [a, (x * 7919) % out.length] as const)
        .sort((x, y) => x[1] - y[1])
        .map((x) => x[0])
        .slice(0, 3000);
      // fix206a 9: «ㄱ, ㄴ, ㄷ»(⑤)가 정답인 문항이 뽑히게, 모두 성립하는 짝 하나를 맨 앞에 둔다 — 고르는 단계는 정답
      // 번호를 차시 전체에서 덜 쓰인 것부터 고르므로, 섞인 차례로는 ⑤ 후보가 뒤의 겹침 열쇠에 걸려 다 떨어졌다.
      const all = mixed.filter((a) => a[3] === 0b111).slice(0, FIRST_ALL);
      return [...all, ...mixed.filter((a) => !all.includes(a))];
    },
    test: (i, j, k, truth, tpl) => {
      if (new Set([i, j, k]).size < 3) return "좌변이 겹친다";
      if (!TEMPLATES[tpl]!.includes(truth)) return "묶음이 틀 밖";
      if (statementsOrNull(i, j, k, truth).some((s) => !s))
        return "등식을 만들 수 없다";
      const ss = statementsOf(i, j, k, truth);
      if (new Set(ownKeys(i, j, k)).size < 3) return "좌변의 꼴이 겹친다";
      return new Set(ss.map((s) => s.text)).size < 3 && "등식이 겹친다";
    },
    count: 10,
    twin: ownKeys,
    // 앞 유형(52 ~ 55 의 `simp:` · 1 ~ 9 의 `law:`)과 같은 좌변을 쓰지 않는다
    same: (i, j, k) =>
      [i, j, k].flatMap((a) => {
        const key = shapeKey(left(IDS[a]!));
        return [`simp:${key}`, `law:${key}`];
      }),
    // 묶음 E 의 바탕(양변을 견줌)을 빼고 «꼴이 비슷하면 성립»으로 본 답 — 모두 고름
    drop: (i, j, k, truth, tpl) =>
      truth === 0b111 ? dropAll(i, j, k, tpl) : subset(0b111),
    audit: (i, j, k, truth, tpl) => {
      const ss = statementsOf(i, j, k, truth);
      // 다른 길: 등식 글을 다시 읽어 칸으로 참 · 거짓을 매기고, 만든 참 · 거짓과 같은지 본다.
      for (const [n, s] of ss.entries()) {
        const [l, r] = s.text.replace(/\$/g, "").split("=");
        const ok = mask(parse(l!), 3) === mask(parse(r!), 3);
        if (ok !== Boolean((truth >> n) & 1))
          return `${LABEL[n]}의 참 · 거짓이 어긋난다`;
      }
      return !TEMPLATES[tpl]!.includes(truth) && "정답이 보기 틀 밖";
    },
  },
  make(i, j, k, truth, tpl) {
    const ss = statementsOf(i, j, k, truth);
    const wrong: Wrong[] = TEMPLATES[tpl]!.filter((t) => t !== truth).map(
      (t) => {
        const diff = [0, 1, 2].filter((n) => ((t ^ truth) >> n) & 1);
        return [subset(t), diff.map((n) => ss[n]!.flip).join(" ")];
      },
    );
    const count = [0, 1, 2].filter((n) => (truth >> n) & 1).length;
    return {
      branch: count === 1 ? "성립하는 것이 하나" : "성립하는 것이 둘 이상",
      slots: ss.map((s) => s.text.replace(/\$/g, "")),
      answer: subset(truth),
      steps: [
        ...[i, j, k].map((a, n) => {
          const c = IDS[a]!;
          const ok = (truth >> n) & 1;
          const lines = chainLines(c).map(tex).join("=");
          if (ok) return `${LABEL[n]}. $${lines}$이므로 항상 성립한다.`;
          const rhs = ss[n]!.text.replace(/\$/g, "").split("=")[1]!;
          return `${LABEL[n]}. 좌변은 $${lines}$이다. ${witness(right(c), parse(rhs))} 항상 성립하지는 않는다.`;
        }),
        `따라서 항상 성립하는 것은 ${subset(truth)}이다.`,
      ],
      wrong,
    };
  },
  check(slots, _form, choices) {
    need(slots.length === 3);
    // 다른 길: 등식마다 칸 여덟에서 양변을 견주어 참 · 거짓을 매긴다.
    let t = 0;
    slots.forEach((s, n) => {
      const [l, r] = String(s).split("=");
      need(l !== undefined && r !== undefined, "등식이 아닙니다.");
      if (mask(parse(l!), 3) === mask(parse(r!), 3)) t |= 1 << n;
    });
    need(t !== 0, "성립하는 것이 없습니다.");
    const ans = subset(t);
    need(
      choices.filter((c) => c === ans).length === 1,
      "바른 보기가 하나가 아닙니다.",
    );
    return res(ans);
  },
});
