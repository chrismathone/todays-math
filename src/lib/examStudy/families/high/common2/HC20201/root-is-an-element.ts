/**
 * HC20201 B4 — 이차방정식의 해의 집합에 주어진 수가 들어 있으면 그 수를 대입해 계수를 구하고, 나머지 원소를
 * 구한다(기본 단답형 · 묶음 Q «원소는 방정식의 근»의 첫 유형).
 */
import { int, n, need, res, eq } from "../../check";
import { spec } from "../../spec";
import { gcd } from "../sets/core";
import { polyTex, ratTex, rosterTex } from "../sets/fmt";
import { QUAD_PLUG } from "./pre";

/** [c, r, m]: 방정식 cx² + ax + d = 0 의 두 근 r, m/c (d = r·m) — r 이 주어진 원소 */
type A = [number, number, number];
const parts = (c: number, r: number, m: number) => ({
  a: -(c * r + m),
  d: r * m,
  s: [m, c] as const,
});

export const rootIsAnElement = spec<A>({
  key: "root-is-an-element",
  format: "단답형",
  difficulty: "기본",
  title: "원소를 대입해 구하는 나머지 원소",
  ability: "calculation",
  plan: "주어진 원소는 방정식의 근이므로 대입하여 계수를 구하고, 방정식을 풀어 다른 원소를 찾는다.",
  why: "근을 한 번 대입하고 방정식을 한 번 푼다.",
  concepts: [2, 4],
  pre: [QUAD_PLUG],
  bundle: "Q",
  signed: true,
  prompt: [
    "집합 $A=\\{x\\mid x^2+ax+@=0\\}$에 대하여 $@\\in A$일 때, 집합 $A$의 원소 가운데 $@$이 아닌 것을 구하시오. (단, $a$는 상수이다.)",
    "집합 $A=\\{x\\mid @x^2+ax+@=0\\}$에 대하여 $@\\in A$일 때, 집합 $A$의 원소 가운데 $@$이 아닌 것을 구하시오. (단, $a$는 상수이다.)",
  ],
  args: [],
  more: {
    domain:
      "이차항의 계수 1 ~ 3, 주어진 원소 −3 ~ 4(0 이 아님), 다른 근의 분자 −5 ~ 5",
    when: "두 근이 다르고 a 가 0 이 아니며, 상수항의 절댓값이 24 이하이다. 이차항의 계수가 1 보다 크면 다른 근은 정수가 아니다.",
    branch: "다른 근이 분수 / 음의 정수 / 양의 정수",
    load: "상수항의 절댓값 24 이하",
    // 주어진 원소가 한 값에 몰리지 않게 다른 근을 바깥에서 돈다(검토 29 ~ 37: 열 문항이 모두 2∈A).
    each: () => {
      const out: A[] = [];
      for (const m of [-5, 5, -4, 4, -3, 3, -2, 2, -1, 1])
        for (const r of [2, -3, 3, -2, 4, 1, -1])
          for (const c of [1, 2, 3]) out.push([c, r, m]);
      return out;
    },
    test: (c, r, m) => {
      const { a, d } = parts(c, r, m);
      return (
        // 묻지 않은 a 를 답으로 적어도 맞지 않게(검토 28)
        (a * c === m && "a 와 답이 같음") ||
        (c > 1 && m % c === 0 && "다른 근이 정수") ||
        (c > 1 && gcd(Math.abs(m), c) !== 1 && "기약이 아님") ||
        (r * c === m && "중근") ||
        (a === 0 && "a 가 0") ||
        (Math.abs(d) > 24 && "상수항이 큼") ||
        (d === 0 && "상수항이 0")
      );
    },
    count: 10,
    // x 를 −x 로 바꾼 것 · 상수항의 부호만 바꾸어 다른 근의 부호만 바뀐 것은 같은 문항(검토 29·31 · 30·36 · 32·34 · 35·37)
    twin: (c, r, m) => `${c},${Math.abs(r)},${Math.abs(m)}`,
  },
  make(c, r, m) {
    const { a, d } = parts(c, r, m);
    const s = ratTex(m, c);
    const lead = c === 1 ? "" : `${c}`;
    const ra = r === 1 ? "a" : r === -1 ? "-a" : `${r}a`;
    const sorted = r < m / c ? [r, s] : [s, r];
    return {
      branch:
        c > 1
          ? "다른 근이 분수"
          : m < 0
            ? "다른 근이 음의 정수"
            : "다른 근이 양의 정수",
      form: c === 1 ? 0 : 1,
      slots: c === 1 ? [d, r, r] : [c, d, r, r],
      answer: `$${s}$`,
      steps: [
        `$${r}\\in A$이므로 $x=${r}$은 방정식 $${lead}x^2+ax${d < 0 ? d : `+${d}`}=0$의 근이다.`,
        `$x=${r}$을 대입하면 $${c * r * r}${ra.startsWith("-") ? ra : `+${ra}`}${d < 0 ? d : `+${d}`}=0$이므로 $a=${a}$이다.`,
        `방정식은 $${polyTex([c, a, d])}=0$, 즉 $(x${-r < 0 ? -r : `+${-r}`})(${polyTex([c, -m])})=0$이므로 $x=${r}$ 또는 $x=${s}$이다.`,
        `따라서 $A=${rosterTex(sorted)}$이고, $${r}$이 아닌 원소는 $${s}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [c, d, r] =
      form === 0
        ? [1, int(slots[0]), int(slots[1])]
        : [int(slots[0]), int(slots[1]), int(slots[2])];
    need(r !== 0 && int(slots.at(-1)!) === r);
    // c·r² + a·r + d = 0 에서 a, 두 근의 곱 d/c 에서 다른 근
    const a = -(c * r * r + d) / r;
    need(Number.isInteger(a));
    return res(n(d, c * r), eq("a", a));
  },
});
