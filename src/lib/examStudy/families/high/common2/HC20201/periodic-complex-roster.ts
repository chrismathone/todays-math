/**
 * HC20201 M5 — 거듭제곱이 되풀이되는 복소수로 만든 집합의 원소의 개수(심화중 객관식 · 공통수학1 HC10204 · HC10218 통합).
 * i 는 네 번마다(i⁴=1), x²+x+1=0 의 허근 ω 는 세 번마다(ω³=1), x²−x+1=0 의 허근 z 는 여섯 번마다(z³=−1, z⁶=1)
 * 되풀이된다. 한 주기의 값을 모두 구하고 같은 값은 한 원소로 센다.
 * 문항은 (근, 식) 여섯이고, 오답은 저마다 흔한 잘못(같은 값을 따로 셈 · 주기를 잘못 잡음 · 실수인 원소만 셈 ·
 * 1/zⁿ 을 −zⁿ 으로 봄)을 그대로 따라간 개수다. A4(iⁿ 의 식의 합)와 묻는 것(개수)과 근(ω · z)이 다르다.
 */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { I_POWERS, OMEGA } from "./pre";

/** [문항 번호 0 ~ 5] */
type A = [number];
/** 근의 이름 · 발문의 꼴 · 근을 정하는 식 · 주기 · 첫 줄 */
const ROOTS = [
  {
    z: "i",
    form: 0,
    poly: "",
    period: 4,
    first:
      "$i^2=-1$, $i^4=1$이므로 $i^n$의 값은 $n$이 $4$씩 커질 때마다 되풀이된다.",
  },
  {
    z: "\\omega",
    form: 1,
    poly: "x^2+x+1",
    period: 3,
    first:
      "$x^3-1=(x-1)(x^2+x+1)$이므로 $\\omega^3=1$이고, $\\omega^n$의 값은 $n$이 $3$씩 커질 때마다 되풀이된다.",
  },
  {
    z: "z",
    form: 2,
    poly: "x^2-x+1",
    period: 6,
    first:
      "$x^3+1=(x+1)(x^2-x+1)$이므로 $z^3=-1$, $z^6=1$이고, $z^n$의 값은 $n$이 $6$씩 커질 때마다 되풀이된다.",
  },
] as const;
type Item = {
  root: 0 | 1 | 2;
  /** 식의 TeX(근의 문자로) */
  expr: string;
  /** 식의 종류: 0 zⁿ · 1 zⁿ+1/zⁿ · 2 zⁿ+z²ⁿ */
  kind: 0 | 1 | 2;
  /** n=1, …, 주기 의 값(TeX · 정리한 값) */
  values: readonly string[];
  /** 서로 다른 값(TeX) */
  distinct: readonly string[];
  /** 둘째 줄(식을 다루는 사실) */
  fact?: string;
  wrong: readonly [number, string][];
};
const ITEMS: readonly Item[] = [
  {
    root: 0,
    expr: "i^n+\\dfrac{1}{i^n}",
    kind: 1,
    fact: "$\\dfrac{1}{i}=-i$이므로 $\\dfrac{1}{i^n}=(-i)^n$이다.",
    values: ["i+(-i)=0", "-1+(-1)=-2", "-i+i=0", "1+1=2"],
    distinct: ["-2", "0", "2"],
    wrong: [
      [4, "같은 값을 다른 원소로 보아 $n=1, 2, 3, 4$의 값을 모두 세었다."],
      [2, "$i^2=-1$에서 주기를 $2$로 보아 $n=1, 2$만 보았다."],
      [8, "$n$에 $1$부터 $8$까지 넣고 같은 값도 따로 세었다."],
      [1, "$\\dfrac{1}{i^n}$을 $-i^n$으로 보아 값이 늘 $0$이라 하였다."],
    ],
  },
  {
    root: 1,
    expr: "\\omega^n",
    kind: 0,
    values: ["\\omega", "\\omega^2", "\\omega^3=1"],
    distinct: ["\\omega", "\\omega^2", "1"],
    wrong: [
      [1, "실수인 원소 $1$만 세었다."],
      [6, "$n$에 $1$부터 $6$까지 넣고 같은 값도 따로 세었다."],
      [2, "$\\omega^2=1$로 보아 $n=1, 2$만 보았다."],
      [4, "$n=0$일 때의 $1$을 $\\omega^3$과 다른 원소로 보았다."],
    ],
  },
  {
    root: 1,
    expr: "\\omega^n+\\dfrac{1}{\\omega^n}",
    kind: 1,
    fact: "$\\omega^3=1$이므로 $\\dfrac{1}{\\omega}=\\omega^2$이고, $\\omega^2+\\omega+1=0$에서 $\\omega+\\omega^2=-1$이다.",
    values: ["\\omega+\\omega^2=-1", "\\omega^2+\\omega=-1", "1+1=2"],
    distinct: ["-1", "2"],
    wrong: [
      [3, "같은 값 $-1$을 다른 원소로 보아 $n=1, 2, 3$의 값을 모두 세었다."],
      [6, "$n$에 $1$부터 $6$까지 넣고 같은 값도 따로 세었다."],
      [
        1,
        "$\\dfrac{1}{\\omega^n}$을 $-\\omega^n$으로 보아 값이 늘 $0$이라 하였다.",
      ],
      [
        4,
        "$\\omega^3=-1$로 보아 주기를 $6$으로 잡고 $\\omega^n+\\dfrac{1}{\\omega^n}$을 $1$, $-1$, $-2$, $2$로 구했다.",
      ],
    ],
  },
  {
    root: 2,
    expr: "z^n",
    kind: 0,
    fact: "$z^3=-1$이므로 $z^4=-z$, $z^5=-z^2$이다.",
    values: ["z", "z^2", "z^3=-1", "z^4=-z", "z^5=-z^2", "z^6=1"],
    distinct: ["z", "z^2", "-1", "-z", "-z^2", "1"],
    wrong: [
      [3, "$z^3=-1$을 $z^3=1$로 보아 $n=1, 2, 3$만 보았다."],
      [2, "실수인 원소 $-1$, $1$만 세었다."],
      [12, "$n$에 $1$부터 $12$까지 넣고 같은 값도 따로 세었다."],
      [7, "$n=0$일 때의 $1$을 $z^6$과 다른 원소로 보았다."],
    ],
  },
  {
    root: 2,
    expr: "z^n+\\dfrac{1}{z^n}",
    kind: 1,
    fact: "$z^2-z+1=0$의 양변을 $z$로 나누면 $z+\\dfrac{1}{z}=1$이고, $z^3=-1$이다.",
    values: [
      "z+\\dfrac{1}{z}=1",
      "z^2+\\dfrac{1}{z^2}=\\left(z+\\dfrac{1}{z}\\right)^2-2=-1",
      "-1+(-1)=-2",
      "-z-\\dfrac{1}{z}=-1",
      "-z^2-\\dfrac{1}{z^2}=1",
      "1+1=2",
    ],
    distinct: ["-2", "-1", "1", "2"],
    wrong: [
      [
        6,
        "같은 값을 다른 원소로 보아 $n=1, 2, \\cdots, 6$의 값을 모두 세었다.",
      ],
      [3, "$z^3=-1$을 $z^3=1$로 보아 $n=1, 2, 3$만 보았다."],
      [2, "$z+\\dfrac{1}{z}=1$을 $-1$로 보아 값을 $-1$, $2$뿐이라 하였다."],
      [1, "$\\dfrac{1}{z^n}$을 $-z^n$으로 보아 값이 늘 $0$이라 하였다."],
    ],
  },
  {
    root: 2,
    expr: "z^n+z^{2n}",
    kind: 2,
    fact: "$z^2=z-1$이고 $z^3=-1$이므로 $z^4=-z$, $z^5=-z^2$, $z^6=1$이다.",
    values: [
      "z+z^2=2z-1",
      "z^2+z^4=z^2-z=-1",
      "z^3+z^6=-1+1=0",
      "z^4+z^8=-z+z^2=-1",
      "z^5+z^{10}=-z^2+z^4=-(z^2+z)=1-2z",
      "z^6+z^{12}=1+1=2",
    ],
    distinct: ["2z-1", "-1", "0", "1-2z", "2"],
    wrong: [
      [
        6,
        "같은 값 $-1$을 다른 원소로 보아 $n=1, 2, \\cdots, 6$의 값을 모두 세었다.",
      ],
      [3, "$z^3=-1$을 $z^3=1$로 보아 $n=1, 2, 3$만 보았다."],
      [4, "$2z-1$과 $1-2z$를 부호만 다른 같은 값으로 보았다."],
      [
        2,
        "$z$를 $x^2+x+1=0$의 근으로 보아 $z^n+z^{2n}$의 값을 $-1$, $2$뿐이라 하였다.",
      ],
    ],
  },
];
/** 근 · 식의 값(수치) — 검산과 시험이 쓴다 */
const ANGLE = [Math.PI / 2, (2 * Math.PI) / 3, Math.PI / 3];
export function countM5(root: number, kind: number, upTo = 24): number {
  const seen = new Set<string>();
  for (let n = 1; n <= upTo; n += 1) {
    const at = (m: number) =>
      [Math.cos(ANGLE[root]! * m), Math.sin(ANGLE[root]! * m)] as const;
    const [a, b] = at(n);
    const [c, d] = kind === 0 ? [0, 0] : kind === 1 ? at(-n) : at(2 * n);
    const v = [a + c, b + d].map((x) => Math.round(x * 1e6) / 1e6 + 0);
    seen.add(v.join(","));
  }
  return seen.size;
}

export const periodicComplexRoster = spec<A>({
  key: "periodic-complex-roster",
  format: "객관식",
  difficulty: "심화중",
  title: "거듭제곱이 되풀이되는 복소수로 만든 집합의 원소의 개수",
  ability: "reasoning",
  plan: "근의 거듭제곱이 몇 번마다 되풀이되는지 찾고, 한 주기의 값을 모두 구한 뒤 같은 값은 한 원소로 센다.",
  why: "근을 정하는 식에서 주기를 바르게 찾아야 하고, 한 주기 안에서도 같은 값이 나오면 한 원소로 세어야 한다.",
  concepts: [3, 6],
  pre: [I_POWERS, OMEGA],
  prompt: [
    "$i=\\sqrt{-1}$일 때, 집합 $A=\\{@\\mid n\\text{은 자연수}\\}$의 원소의 개수는?",
    "이차방정식 $@=0$의 한 허근을 $\\omega$라 할 때, 집합 $A=\\{@\\mid n\\text{은 자연수}\\}$의 원소의 개수는?",
    "이차방정식 $@=0$의 한 허근을 $z$라 할 때, 집합 $A=\\{@\\mid n\\text{은 자연수}\\}$의 원소의 개수는?",
  ],
  args: [],
  more: {
    domain:
      "근 셋(i · x²+x+1=0 의 허근 · x²−x+1=0 의 허근) 과 식 셋(zⁿ · zⁿ+1/zⁿ · zⁿ+z²ⁿ) 가운데 여섯",
    when: "같은 값이 나오거나(식) 주기를 잘못 잡기 쉬운(근) 짝만. 오답 넷은 저마다 한 잘못을 따라간 개수다.",
    branch: "i / x²+x+1=0 의 허근 / x²−x+1=0 의 허근",
    load: "한 주기 여섯 이하",
    each: () => ITEMS.map((_, i): A => [i]),
    count: 6,
    twin: (i) => `${i}`,
    same: (i) => [`periodic:${i}`],
    audit: (i) => {
      const it = ITEMS[i]!;
      const right = countM5(it.root, it.kind);
      const vs = it.wrong.map(([v]) => v);
      return (
        (right !== it.distinct.length && "서로 다른 값의 표가 셈과 다름") ||
        (it.values.length !== ROOTS[it.root]!.period &&
          "한 주기의 값의 수가 주기와 다름") ||
        (vs.includes(right) && "오답이 정답과 같음") ||
        (new Set(vs).size !== 4 && "오답이 넷이 아님") ||
        false
      );
    },
  },
  make(i) {
    const it = ITEMS[i]!;
    const r = ROOTS[it.root]!;
    const n = it.distinct.length;
    return {
      branch: ["i", "x²+x+1=0 의 허근", "x²−x+1=0 의 허근"][it.root]!,
      form: r.form,
      slots: r.poly ? [r.poly, it.expr] : [it.expr],
      answer: `$${n}$`,
      steps: [
        r.first,
        it.fact ??
          `따라서 $n=1, 2, \\cdots, ${r.period}$일 때의 값만 보면 된다.`,
        `$n=1, 2, \\cdots, ${r.period}$일 때 $${it.expr}$의 값은 차례로 ${it.values.map((v) => `$${v}$`).join(", ")}이다.`,
        `같은 값은 한 원소이므로 $A=\\{${it.distinct.join(", ")}\\}$이고, 원소의 개수는 $${n}$이다.`,
      ],
      wrong: it.wrong.map(([v, why]): Wrong => [`$${v}$`, why]),
    };
  },
  check(slots, form, choices) {
    // 근을 정하는 식과 식의 꼴을 읽어 n 을 1 부터 24 까지 넣어 본다(주기를 쓰지 않는다)
    const poly = form === 0 ? "" : String(slots[0]).replace(/\s/g, "");
    const expr = String(slots[form === 0 ? 0 : 1]).replace(/\s/g, "");
    const root =
      form === 0 ? 0 : poly === "x^2+x+1" ? 1 : poly === "x^2-x+1" ? 2 : -1;
    need(root >= 0, "근을 정하는 식을 읽지 못했다");
    const z = ["i", "\\omega", "z"][root]!;
    const kinds = [`${z}^n`, `${z}^n+\\dfrac{1}{${z}^n}`, `${z}^n+${z}^{2n}`];
    const kind = kinds.indexOf(expr);
    need(kind >= 0, "식의 꼴을 읽지 못했다");
    const n = countM5(root, kind);
    const hit = choices.filter((c) => c.trim() === `$${n}$`);
    need(hit.length === 1, "정답인 보기가 하나가 아니다");
    return res(hit[0]!, [n]);
  },
});
