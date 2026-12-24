/**
 * HC20206 B4 — A∪B(또는 A∩B)가 이차부등식의 해일 때 Aᶜ∩Bᶜ(또는 Aᶜ∪Bᶜ)의 원소의 개수(기본 단답형 · 묶음 D).
 *
 * 판단 하나: A, B 를 따로 모르므로 드모르간의 법칙으로 Aᶜ∩Bᶜ=(A∪B)ᶜ(또는 Aᶜ∪Bᶜ=(A∩B)ᶜ)로 바꾸어, 주어진 집합의 여집합을
 * 센다. 해의 여집합에서는 끝의 등호가 뒤집힌다(≤ → <, < → ≤).
 *
 * 전체집합은 절댓값이 N 이하인 정수. 두 근은 정수이고 전체집합 안에 있어, 등호를 그대로 둔 풀이는 늘 다른 개수가 된다.
 * 같은 문항: 근을 평행이동한 것(전체집합 안에서 잘리지 않으면 개수가 같다)과 부호를 바꾼 것 — 열쇠는 «부등호 · 두 근의 차 ·
 * 전체집합에서 잘리는 쪽 수 · 주어진 연산».
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { span } from "./alg";
import { QUAD_INEQ } from "./pre";

/** [N, 작은 근, 큰 근, 부등호(0 ≤ · 1 < · 2 ≥ · 3 >), 주어진 연산(0 합집합 · 1 교집합)] */
type Args = [n: number, r: number, s: number, rel: number, form: number];
const REL = ["\\le", "<", "\\ge", ">"] as const;
const given = (x: number, r: number, s: number, rel: number) =>
  rel === 0
    ? r <= x && x <= s
    : rel === 1
      ? r < x && x < s
      : rel === 2
        ? x <= r || x >= s
        : x < r || x > s;
const countIn = (n: number, r: number, s: number, rel: number) =>
  span(-n, n).filter((x) => given(x, r, s, rel)).length;
const solved = (r: number, s: number, rel: number) =>
  rel === 0
    ? `${r}\\le x\\le ${s}`
    : rel === 1
      ? `${r}<x<${s}`
      : rel === 2
        ? `x\\le ${r}\\text{ 또는 }x\\ge ${s}`
        : `x<${r}\\text{ 또는 }x>${s}`;
const outside = (r: number, s: number, rel: number) =>
  rel === 0
    ? `x<${r}\\text{ 또는 }x>${s}`
    : rel === 1
      ? `x\\le ${r}\\text{ 또는 }x\\ge ${s}`
      : rel === 2
        ? `${r}<x<${s}`
        : `${r}\\le x\\le ${s}`;
const factor = (r: number) =>
  r < 0 ? `(x+${-r})` : r === 0 ? "x" : `(x-${r})`;
const keyOf = (n: number, r: number, s: number, rel: number) => {
  const clip = (r === -n ? 1 : 0) + (s === n ? 1 : 0);
  return `dmc:${Math.min(rel, 3 - rel)}:${s - r}:${clip}:${n}`;
};
const NAMES = [
  ["A\\cup B", "A^{C}\\cap B^{C}"],
  ["A\\cap B", "A^{C}\\cup B^{C}"],
] as const;

export const deMorganCount = spec<Args>({
  key: "de-morgan-count",
  format: "단답형",
  difficulty: "기본",
  title: "드모르간의 법칙으로 부등식의 해의 집합의 여집합 세기",
  ability: "calculation",
  plan: "드모르간의 법칙으로 묻는 집합을 주어진 집합의 여집합으로 바꾸고, 이차부등식의 해의 바깥에 있는 정수를 센다.",
  why: "A, B 를 따로 모르므로 드모르간의 법칙으로 주어진 집합의 여집합으로 바꾸어야 한다. 이차부등식을 풀고 끝의 등호를 뒤집는다.",
  concepts: [3, 9],
  pre: [QUAD_INEQ],
  bundle: "D",
  signed: true,
  // 틀의 차례 = 연산 × 4 + 부등호
  prompt: NAMES.flatMap(([g, q]) =>
    REL.map(
      (rel) =>
        `전체집합 $U=\\{x\\mid -@\\le x\\le @, x\\text{는 정수}\\}$의 두 부분집합 $A$, $B$에 대하여 $${g}=\\{x\\mid x^2+@x+@${rel} 0, x\\in U\\}$일 때, 집합 $${q}$의 원소의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "N 은 5 ~ 7, 두 근은 −N ~ N 의 서로 다른 정수(합이 0 이 아님), 부등호 넷, 주어진 연산 둘",
    when: "두 근이 전체집합 안에 있어 등호를 그대로 둔 풀이가 다른 개수가 된다. 답이 0 이 아니다.",
    branch: "해가 두 근 사이 / 해가 두 근 바깥",
    load: "두 근의 차는 2 ~ 8, 세는 정수는 15 이하",
    each: () => {
      const out: Args[] = [];
      for (const [n, r, s] of [
        [6, -2, 4],
        [5, -3, 2],
        [7, -1, 5],
        [6, -5, 1],
        [5, -4, 3],
        [7, -6, 2],
        [6, 1, 4],
        [5, -1, 4],
        [7, -3, 3],
        [6, -4, 5],
        [7, 2, 6],
        [5, -5, 2],
      ] as [number, number, number][])
        for (const rel of [0, 1, 2, 3])
          for (const form of [0, 1]) out.push([n, r, s, rel, form]);
      return out;
    },
    test: (n, r, s, rel) => {
      if (r + s === 0) return "일차항의 계수가 0";
      if (r < -n || s > n) return "근이 전체집합 밖";
      const ans = 2 * n + 1 - countIn(n, r, s, rel);
      return ans <= 0 && "답이 0";
    },
    count: 10,
    // 합집합과 교집합을 함께 맞바꾼 것(주어진 연산)과, 해를 그 여집합으로 바꾼 것(≤ ↔ >, < ↔ ≥)을 같은 문항으로 친다
    twin: (n, r, s, rel) => keyOf(n, r, s, rel),
    same: (n, r, s, rel) => [keyOf(n, r, s, rel)],
    // 묶음 D 의 바탕(드모르간으로 바꾸기)만 하고 끝의 등호를 그대로 둔 풀이
    // (≤ 의 여집합을 ≤ · ≥ 로 두면 두 근이 더해지고, < 의 여집합을 < · > 로 두면 두 근이 빠진다)
    drop: (n, r, s, rel) =>
      2 * n + 1 - countIn(n, r, s, rel) + (rel % 2 === 0 ? 2 : -2),
  },
  make(n, r, s, rel, form) {
    const b = -(r + s);
    const c = r * s;
    const out = span(-n, n).filter((x) => !given(x, r, s, rel));
    const ans = out.length;
    const [g, q] = NAMES[form]!;
    return {
      branch: rel < 2 ? "해가 두 근 사이" : "해가 두 근 바깥",
      form: form * 4 + rel,
      slots: [n, n, b, c],
      answer: `$${ans}$`,
      steps: [
        `드모르간의 법칙에 의하여 $${q}=(${g})^{C}$이다. 그러므로 $${g}$의 원소가 아닌 $U$의 원소의 개수를 구하면 된다.`,
        `$x^2${b < 0 ? b : `+${b}`}x${c < 0 ? c : `+${c}`}=${factor(r)}${factor(s)}$이므로 이차부등식의 해는 $${solved(r, s, rel)}$이다.`,
        `$(${g})^{C}$의 원소는 $U$의 원소 가운데 $${outside(r, s, rel)}$인 정수이므로 $${out.join(", ")}$이다. 따라서 구하는 개수는 $${ans}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [lo, hi, b, c] = slots.slice(0, 4).map(int);
    need(lo === hi && form >= 0 && form < 8);
    const rel = form % 4;
    // 다른 길: 근을 구하지 않고 U 의 정수마다 이차식의 부호를 보아 주어진 집합에 드는가를 가린 뒤, 들지 않는 것을 센다.
    const U = span(-hi, hi);
    const f = (x: number) => x * x + b * x + c;
    // 두 근이 U 안의 서로 다른 정수여야 한다(발문의 성립 조건)
    need(
      U.filter((x) => f(x) === 0).length === 2,
      "두 근이 U 안의 정수가 아닙니다.",
    );
    const inGiven = (x: number) =>
      [f(x) <= 0, f(x) < 0, f(x) >= 0, f(x) > 0][rel]!;
    const inside = U.filter(inGiven).length;
    return res(U.length - inside, [U.length - inside]);
  },
});
