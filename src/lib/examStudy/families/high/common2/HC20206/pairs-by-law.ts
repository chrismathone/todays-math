/**
 * HC20206 M4 — 조건식을 법칙으로 정리해 두 집합의 관계를 얻고, 정해진 원소 둘의 조건까지 만족시키는 순서쌍 (A, B) 세기
 * (심화중 단답형 · 묶음 P).
 *
 * 판단 셋이 얽힌다: ① 조건식을 정리해 «A⊂B», «A∩B=∅», «A∪B=U» 같은 관계로 읽는다. ② 그 관계가 원소 하나마다 허락하는
 * 자리(A 와 B 에 모두 · A 에만 · B 에만 · 어디에도 없음) 셋을 정한다. ③ 원소 p · q 의 조건이 그 셋 가운데 몇 자리를 남기는지
 * 관계에 따라 다르다 — 1 · 2 가지가 관계마다 바뀐다. 원소의 조건을 빠뜨린 풀이(`drop`) · 관계를 거꾸로 읽은 풀이는 다른 답이 된다.
 *
 * 같은 문항: 원소마다 허락하는 자리와 원소 조건이 A 를 Aᶜ 로 · B 를 Bᶜ 로 바꾸거나 A, B 를 맞바꾸어 같아지는 것(조건식의
 * 겉모양 · p, q 의 수만 다른 것을 포함한다 — 첫 검토 141 · 147, 143 · 146, 145 · 148).
 * 조건식의 글자 하나를 잘못 읽은 풀이(여집합 하나를 빠뜨림 · ∪ 와 ∩ 를 바꿈 · 차집합을 교집합으로)의 답이 정답과 같은 문항은
 * 만들지 않는다(첫 검토 142).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { chainEnd, chainSteps, holds, parse, tex } from "./alg";
import { ROWS, onlyRel, type Rel } from "./hidden-relation-pick";
import { PRODUCT_RULE } from "./pre";
import { typos } from "./x-cond";

/** [조건식의 차례, n, p 의 조건, q 의 조건] — 원소 조건: 0 p∈A · 1 p∉A · 2 p∈B · 3 p∉B */
type Args = [row: number, n: number, cp: number, cq: number];
/** 자리: 비트 0 = A 에 듦, 비트 1 = B 에 듦 */
const ALLOW: Partial<Record<Rel, readonly number[]>> = {
  AB: [0b11, 0b10, 0b00],
  BA: [0b11, 0b01, 0b00],
  disj: [0b01, 0b10, 0b00],
  cover: [0b11, 0b01, 0b10],
};
const PLACE = ["$A\\cap B$", "$A-B$", "$B-A$", "$(A\\cup B)^{C}$"] as const;
const placeOf = (s: number) =>
  s === 0b11
    ? PLACE[0]
    : s === 0b01
      ? PLACE[1]
      : s === 0b10
        ? PLACE[2]
        : PLACE[3];
const COND_TEX = ["\\in A", "\\notin A", "\\in B", "\\notin B"] as const;
const meets = (s: number, c: number) =>
  c === 0
    ? (s & 1) === 1
    : c === 1
      ? (s & 1) === 0
      : c === 2
        ? (s & 2) === 2
        : (s & 2) === 0;
const relOf = (row: number) => {
  const [c, rhs] = ROWS[row]!;
  return onlyRel(c[0], parse(rhs));
};
const ways = (rel: Rel, c: number) =>
  ALLOW[rel]!.filter((s) => meets(s, c)).length;
const answerOf = (row: number, n: number, cp: number, cq: number) => {
  const rel = relOf(row)!;
  return ways(rel, cp) * ways(rel, cq) * 3 ** (n - 2);
};
/** 조건식이 원소 하나마다 허락하는 자리 */
const allowOf = (l: ReturnType<typeof parse>, r: ReturnType<typeof parse>) =>
  [0b11, 0b01, 0b10, 0b00].filter((s) => holds(l, s) === holds(r, s));
const countOf = (allow: readonly number[], n: number, cp: number, cq: number) =>
  allow.filter((s) => meets(s, cp)).length *
  allow.filter((s) => meets(s, cq)).length *
  allow.length ** (n - 2);
/** 조건식의 글자 하나를 잘못 읽은 풀이의 답들 */
function typoAnswers(row: number, n: number, cp: number, cq: number) {
  const [c, rhs] = ROWS[row]!;
  const right = allowOf(c[0], parse(rhs)).join();
  const out: number[] = [];
  for (const t of typos(tex(c[0]))) {
    let l;
    try {
      l = parse(t);
    } catch {
      continue;
    }
    const a = allowOf(l, parse(rhs));
    if (a.join() !== right) out.push(countOf(a, n, cp, cq));
  }
  return out;
}
/** 자리 s 와 원소 조건 c 를 A→Aᶜ(비트 0) · B→Bᶜ(비트 1) · A↔B 로 바꾼다 */
const moveState = (s: number, m: number) => {
  let x = s ^ (m & 3);
  if (m & 4) x = ((x & 1) << 1) | ((x >> 1) & 1);
  return x;
};
const moveCond = (c: number, m: number) => {
  // 조건 = [자리의 비트, 들어야 하는가]
  let bit = c < 2 ? 0 : 1;
  let inn = c % 2 === 0;
  if ((m >> bit) & 1) inn = !inn;
  if (m & 4) bit = 1 - bit;
  return bit * 2 + (inn ? 0 : 1);
};
/** 같은 문항 열쇠 — 여덟 가지 바꾸기 가운데 가장 작은 것 */
function keyOf(row: number, n: number, cp: number, cq: number) {
  const allow = ALLOW[relOf(row)!]!;
  const keys: string[] = [];
  for (let m = 0; m < 8; m += 1)
    keys.push(
      `${n}:${allow
        .map((s) => moveState(s, m))
        .sort()
        .join(",")}:${[moveCond(cp, m), moveCond(cq, m)].sort().join("")}`,
    );
  return `pbl:${keys.sort()[0]}`;
}
const FLIP: Partial<Record<Rel, Rel>> = {
  AB: "BA",
  BA: "AB",
  disj: "cover",
  cover: "disj",
};

export const pairsByLaw = spec<Args>({
  key: "pairs-by-law",
  format: "단답형",
  difficulty: "심화하",
  title: "조건식을 정리한 관계와 원소 조건을 만족시키는 순서쌍 (A, B) 의 개수",
  ability: "reasoning",
  plan: "조건식을 법칙으로 정리해 두 집합의 관계를 얻고, 원소마다 그 관계가 허락하는 자리 셋을 적는다. 원소 p · q 는 조건에 맞는 자리만 남기고, 나머지 원소는 세 자리씩 곱한다.",
  why: "조건 해석이 셋이고 얽힌다 — 정리한 관계가 원소마다의 자리를 정하고, 원소 조건이 남기는 자리의 수가 관계에 따라 1 이나 2 로 바뀐다.",
  concepts: [2, 3, 6, 8],
  pre: [PRODUCT_RULE],
  bundle: "P",
  idle: {
    slots: [3, 4],
    why: "원소 p, q 는 U 의 서로 다른 두 원소이기만 하면 되어, 다른 원소로 바꾸어도 답이 같다.",
  },
  prompt: [0, 1, 2, 3].flatMap((cp) =>
    [0, 1, 2, 3].map(
      (cq) =>
        `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $@=@$, $@${COND_TEX[cp]}$, $@${COND_TEX[cq]}$를 모두 만족시키는 순서쌍 $(A, B)$의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "관계가 하나로 정해지는 조건식(관계 고르기의 열셋 가운데) × U 의 원소 4 ~ 7 × 원소 조건 둘",
    when: "두 원소 조건이 남기는 자리의 수가 1 이상이고, 원소 조건을 빠뜨린 풀이 · 관계를 거꾸로 읽은 풀이 · 조건식의 글자 하나를 잘못 읽은 풀이의 답이 정답과 다르다.",
    branch: "정리하면 포함관계 / 정리하면 서로소이거나 합집합이 전체집합",
    load: "순서쌍은 4⁷ 개를 넘지 않는다",
    each: () => {
      const out: Args[] = [];
      for (let s = 0; s < 160; s += 1)
        out.push([s % ROWS.length, 4 + (s % 4), s % 4, (s >> 2) % 4]);
      return out;
    },
    test: (row, n, cp, cq) => {
      const rel = relOf(row);
      if (!rel || !ALLOW[rel]) return "관계가 넷 가운데 하나가 아니다";
      const [a, b] = [ways(rel, cp), ways(rel, cq)];
      if (!a || !b) return "원소 조건을 만족시킬 수 없다";
      if (a === 2 && b === 2) return "원소 조건이 자리를 줄이지 않는 쪽이 둘";
      const v = answerOf(row, n, cp, cq);
      const f = FLIP[rel]!;
      const flipped = ways(f, cp) * ways(f, cq) * 3 ** (n - 2);
      if (flipped === v || 3 ** n === v) return "흔한 오류의 답이 같다";
      return (
        typoAnswers(row, n, cp, cq).includes(v) &&
        "조건식의 글자 하나를 잘못 읽어도 같은 답"
      );
    },
    count: 10,
    twin: keyOf,
    same: (row, n, cp, cq) => [keyOf(row, n, cp, cq)],
    // 묶음 P 의 바탕(관계로 원소의 자리 세기)만 하고 원소 조건을 빠뜨린 풀이
    drop: (_row, n) => 3 ** n,
  },
  make(row, n, cp, cq) {
    const [c, rhs, mean] = ROWS[row]!;
    const rel = relOf(row)!;
    const [p, q] = [1 + (row % (n - 1)), 2 + (row % (n - 1))].map(
      (v) => ((v - 1) % n) + 1,
    ) as [number, number];
    const allow = ALLOW[rel]!;
    const keep = (cc: number) => allow.filter((s) => meets(s, cc));
    const [a, b] = [keep(cp).length, keep(cq).length];
    const v = answerOf(row, n, cp, cq);
    return {
      branch:
        rel === "AB" || rel === "BA"
          ? "정리하면 포함관계"
          : "정리하면 서로소이거나 합집합이 전체집합",
      form: cp * 4 + cq,
      slots: [n, tex(c[0]), rhs, p, q],
      answer: `$${v}$`,
      steps: [
        ...chainSteps(c),
        `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}.`,
        `따라서 $U$의 원소는 하나마다 ${allow.map(placeOf).join(", ")} 가운데 한 곳에만 놓이고, 나머지 곳은 비어 있다.`,
        `$${p}${COND_TEX[cp]}$이므로 $${p}$의 자리는 ${keep(cp).map(placeOf).join(", ")}의 $${a}$가지이고, $${q}${COND_TEX[cq]}$이므로 $${q}$의 자리는 ${keep(cq).map(placeOf).join(", ")}의 $${b}$가지이다.`,
        `나머지 원소 $${n - 2}$개는 세 가지씩이므로 구하는 순서쌍의 개수는 $${a}\\times ${b}\\times 3^{${n - 2}}=${v}$이다.`,
      ],
    };
  },
  check([n, l, r, p, q], form) {
    const N = int(n!);
    const [P, Q] = [int(p!), int(q!)];
    need(
      N >= 2 && N <= 7 && P >= 1 && P <= N && Q >= 1 && Q <= N && P !== Q,
      "원소가 U 밖에 있습니다.",
    );
    need(form >= 0 && form < 16);
    const [cp, cq] = [Math.floor(form / 4), form % 4];
    const [L, R] = [parse(String(l)), parse(String(r))];
    // 다른 길: U 의 부분집합 쌍 (A, B) 를 모두 만들어, 원소마다 조건식의 양변을 견주고 원소 조건을 본다.
    let count = 0;
    for (let s = 0; s < 1 << (2 * N); s += 1) {
      const st = (v: number) => (s >> (2 * (v - 1))) & 3;
      let ok = true;
      for (let v = 1; v <= N && ok; v += 1)
        if (holds(L, st(v)) !== holds(R, st(v))) ok = false;
      if (ok && meets(st(P), cp) && meets(st(Q), cq)) count += 1;
    }
    need(count > 0);
    return res(count, [count]);
  },
});
