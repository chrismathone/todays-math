/**
 * HC10224 연립일차부등식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다. 이차부등식
 * (HC10226)의 결과는 쓰지 않는다. 검산은 `check.ts`만 쓴다(발문의 글을 다시 읽어 풀고, 문자의 값은 넣어 보아 센다).
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import { integers, solve } from "./check";
import { F, fdiv, lin, rs, t, type Frac, type Rel } from "./kit";
import { range, sample, sturdyAll } from "./xkit";

const SYSTEM = "h1-02-23-c4";
const CHAIN = "h1-02-23-c5";
const COUNT = "m2-02-03-c5";

/** 정수 first부터 last까지의 개수를 세는 식의 글(0에서 빼는 꼴은 쓰지 않는다) */
const countOf = (first: number, last: number) =>
  first === 0
    ? `${last}+1`
    : last === 0
      ? `${-first}+1`
      : `${last}-${first < 0 ? `(${first})` : first}+1`;
const fv = (f: Frac) => f.n / f.d;
/** 끝이 둘인 구간에 든 정수의 처음과 끝 */
function intsOf(lo: Frac, loIn: boolean, hi: Frac, hiIn: boolean) {
  let first = Math.ceil(fv(lo));
  if (lo.d === 1 && !loIn) first += 1;
  let last = Math.floor(fv(hi));
  if (hi.d === 1 && !hiIn) last -= 1;
  return { first, last, count: Math.max(0, last - first + 1) };
}
const le = (inside: boolean): Rel => (inside ? "\\le" : "<");

/* ── 심화하 단답형: 두 부등식 가운데 하나만 만족시키는 정수 ───────────────── */

/** lo (r1) kx+c (r2) hi 꼴 */
type Chain2 = readonly [
  lo: number,
  in1: boolean,
  k: number,
  c: number,
  in2: boolean,
  hi: number,
];
function chainOf([lo, in1, k, c, in2, hi]: Chain2) {
  const text = `${lo}${rs(le(in1))}${lin(k, c)}${rs(le(in2))}${hi}`;
  const [a, b] = [lo - c, hi - c];
  const shifted = `${a}${rs(le(in1))}${k === 1 ? "x" : k === -1 ? "-x" : `${k}x`}${rs(le(in2))}${b}`;
  // 각 변을 k로 나눈다. 음수이면 방향이 바뀌어 양 끝이 맞바뀐다.
  const [L, U, LIn, UIn] =
    k > 0
      ? [fdiv(F(a), F(k)), fdiv(F(b), F(k)), in1, in2]
      : [fdiv(F(b), F(k)), fdiv(F(a), F(k)), in2, in1];
  const x = `${t(L)}${rs(le(LIn))}x${rs(le(UIn))}${t(U)}`;
  const moves: string[] = [];
  if (c)
    moves.push(
      c > 0
        ? `각 변에서 $${c}$를 빼면 $${shifted}$`
        : `각 변에 $${-c}$를 더하면 $${shifted}$`,
    );
  if (k !== 1)
    moves.push(
      k > 0
        ? `각 변을 $${k}$로 나누면 $${x}$`
        : `각 변을 음수 $${k}$로 나누면 부등호의 방향이 바뀌어 $${x}$`,
    );
  const how = moves.length ? `${moves.join("이고, ")}이다` : `해는 $${x}$이다`;
  return { text, x, L, U, LIn, UIn, how, ...intsOf(L, LIn, U, UIn) };
}
function onlyOne(one: Chain2, two: Chain2) {
  const p = chainOf(one);
  const r = chainOf(two);
  const first = Math.max(p.first, r.first);
  const last = Math.min(p.last, r.last);
  const both = Math.max(0, last - first + 1);
  return { p, r, first, last, both, answer: p.count + r.count - 2 * both };
}
const C2 = (
  lo: number,
  in1: boolean,
  k: number,
  c: number,
  in2: boolean,
  hi: number,
) => [lo, in1, k, c, in2, hi] as Chain2;

const onlyOneInteger = spec({
  key: "only-one-of-two-integers",
  format: "단답형",
  difficulty: "응용", // 2026-12-24 검토 81 ~ 84: 조건 해석이 하나이고 경우 나누기가 없어 응용으로 내린다.
  title: "두 부등식 가운데 하나만 만족시키는 정수의 개수",
  ability: "problem_solving",
  plan: "두 부등식을 각각 풀어 정수를 세고, 둘을 모두 만족시키는 정수를 빼서 한쪽만 만족시키는 정수를 센다.",
  why: "두 해의 공통부분을 찾아 그 정수를 양쪽에서 한 번씩 빼야 하고, 끝점이 정수일 때 등호를 따로 따져야 한다.",
  concepts: [4],
  pre: [CHAIN, SYSTEM, COUNT],
  prompt:
    "두 부등식 $@$, $@$ 가운데 하나만 만족시키는 정수 $x$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "lo (<, ≤) kx+c (<, ≤) hi 두 개(k는 ±1~3, c는 ±6 이하, 폭 3~16)",
    when: "두 해의 정수가 각각 2~9개이고, 함께 만족시키는 정수가 1개 이상이며, 한쪽만 만족시키는 정수가 2개 이상이다.",
    branch: "두 해가 일부만 겹침 / 한 해가 다른 해를 포함",
    load: "끝점의 분모 3 이하, 절댓값 12 이하",
    each: () =>
      sample(
        6000,
        41,
        range(-12, 8),
        [true, false],
        [1, 2, 3, -1, -2, -3],
        range(-6, 6),
        [true, false],
        range(3, 16),
        range(-12, 8),
        [true, false],
        [1, 2, 3, -1, -2, -3],
        range(-6, 6),
        [true, false],
        range(3, 16),
      ).map(
        ([l1, a1, k1, c1, b1, w1, l2, a2, k2, c2, b2, w2]) =>
          [
            C2(l1, a1, k1, c1, b1, l1 + w1),
            C2(l2, a2, k2, c2, b2, l2 + w2),
          ] as [Chain2, Chain2],
      ),
    test: (one, two) => {
      const z = onlyOne(one, two);
      if (
        [z.p, z.r].some((s) => Math.abs(fv(s.L)) > 12 || Math.abs(fv(s.U)) > 12)
      )
        return "끝점";
      if ([z.p, z.r].some((s) => s.count < 2 || s.count > 9)) return "개수";
      // 끝점이 정수인 곳이 하나는 있어야 등호를 따지는 문항이 된다.
      if (![z.p, z.r].some((s) => s.L.d === 1 || s.U.d === 1))
        return "정수 끝 없음";
      if (one[3] === 0 && two[3] === 0) return "상수항";
      return (z.both < 1 || z.answer < 2) && "겹침";
    },
    // 답이 기대는 것: 두 해의 정수의 개수와 함께 만족시키는 정수의 개수, 포함인지
    twin: (one, two) => {
      const z = onlyOne(one, two);
      return `${[z.p.count, z.r.count].sort().join(",")}|${z.both}`;
    },
    // 상수만 달라 판단이 같은 문항은 다섯까지. 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(one: Chain2, two: Chain2) {
    const z = onlyOne(one, two);
    const { p, r } = z;
    need(z.both >= 1 && z.answer >= 2, "겹침");
    const holds =
      p.first >= r.first && p.last <= r.last
        ? "p"
        : r.first >= p.first && r.last <= p.last
          ? "r"
          : "";
    const onlyP = p.count - z.both;
    const onlyR = r.count - z.both;
    const sum =
      holds === "p"
        ? `첫째 부등식의 정수는 모두 둘째 부등식도 만족시키므로, 하나만 만족시키는 정수는 둘째 부등식만 만족시키는 $${r.count}-${z.both}=${z.answer}$개이다.`
        : holds === "r"
          ? `둘째 부등식의 정수는 모두 첫째 부등식도 만족시키므로, 하나만 만족시키는 정수는 첫째 부등식만 만족시키는 $${p.count}-${z.both}=${z.answer}$개이다.`
          : `하나만 만족시키는 정수는 첫째 부등식만 만족시키는 $${p.count}-${z.both}=${onlyP}$개와 둘째 부등식만 만족시키는 $${r.count}-${z.both}=${onlyR}$개이므로 모두 $${onlyP}+${onlyR}=${z.answer}$개이다.`;
    const list = (s: typeof p) =>
      `$${s.first}$부터 $${s.last}$까지 $${countOf(s.first, s.last)}=${s.count}$개`;
    return {
      branch: holds ? "한 해가 다른 해를 포함" : "두 해가 일부만 겹침",
      slots: [p.text, r.text],
      answer: `$${z.answer}$`,
      steps: [
        `첫째 부등식 $${p.text}$에서 ${p.how}.`,
        `둘째 부등식 $${r.text}$에서 ${r.how}.`,
        `끝점이 정수일 때는 등호가 있는 쪽만 그 정수를 해에 넣으므로, 첫째 부등식을 만족시키는 정수는 ${list(p)}이고, 둘째 부등식을 만족시키는 정수는 ${list(r)}이다.`,
        `두 부등식을 모두 만족시키는 정수는 두 범위에 함께 드는 정수이므로 ${
          z.both === 1
            ? `$${z.first}$ 하나로 $1$개`
            : `$${z.first}$부터 $${z.last}$까지 $${countOf(z.first, z.last)}=${z.both}$개`
        }이다.`,
        sum,
      ],
    };
  },
  check([T1, T2]) {
    const Z1 = integers(solve([T1]));
    const Z2 = integers(solve([T2]));
    const both = Z1.filter((v) => Z2.includes(v));
    need(both.length > 0, "함께 만족시키는 정수가 없습니다.");
    return res(n(Z1.length + Z2.length - 2 * both.length), [
      Z1.length,
      Z2.length,
      both.length,
      Z1[0],
      Z1.at(-1)!,
      Z2[0],
      Z2.at(-1)!,
    ]);
  },
});

// 고르기 전에 변조 시험을 미리 돌린다(`xkit.ts`의 `loose`).
// 쌍마다 셋까지만 미리 본다.
// 2026-12-24 검토 120 ~ 123: «정수인 해가 정해질 때 두 자연수의 순서쌍»(natural-pairs-integer-set)은 판단이
// integer-set-two-letters~2(85 ~ 89)와 한 갈래라 낼 문항이 0 이다. 빈 유형은 등록하지 못하므로 뺐다.
export const X224_EXTRA = sturdyAll([onlyOneInteger], 3);
