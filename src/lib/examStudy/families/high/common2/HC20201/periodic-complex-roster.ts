/**
 * HC20201 M5 — 거듭제곱이 되풀이되는 복소수로 만든 집합의 모든 원소의 합(심화중 단답형 · 공통수학1 HC10204 · HC10218 통합).
 * 설계는 객관식 «원소의 개수»였으나 개수는 HC20202 의 물음이라 합으로 바꾸었고, 합으로는 실수인 오답 넷이 서지 않아
 * 단답형으로 했다.
 * i 는 네 번마다(i⁴=1), x²+x+1=0 의 허근 ω 는 세 번마다(ω³=1), x²−x+1=0 의 허근 z 는 여섯 번마다(z³=−1, z⁶=1)
 * 되풀이된다. 한 주기의 값을 모두 구하고 같은 값은 한 원소로 본다 — 고른 식은 모두 한 주기에 같은 값이 나와,
 * 같은 값을 따로 더하면 합이 달라진다. (원소의 개수는 HC20202 의 물음이라 묻지 않는다.)
 * 흔한 잘못(같은 값을 따로 더함 · 주기를 잘못 잡음 · 근을 다른 식의 근으로 봄 · 지수 법칙이나 곱셈 공식을 잘못 씀)을
 * 수로 따라가 셈하고, 같은 값을 따로 더한 합이 정답과 다른 식만 둔다(`test`).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { I_POWERS, OMEGA } from "./pre";

/** [문항 번호] */
type A = [number];
type C = readonly [number, number];
const cAdd = (x: C, y: C): C => [x[0] + y[0], x[1] + y[1]];
const cMul = (x: C, y: C): C => [
  x[0] * y[0] - x[1] * y[1],
  x[0] * y[1] + x[1] * y[0],
];
const key = (x: C) =>
  `${Math.round(x[0] * 1e6) / 1e6 + 0},${Math.round(x[1] * 1e6) / 1e6 + 0}`;
/** 근(편각) · 이름 · 근을 정하는 식 · 주기 */
const ROOTS = [
  { z: "i", angle: Math.PI / 2, poly: "", period: 4 },
  { z: "\\omega", angle: (2 * Math.PI) / 3, poly: "x^2+x+1", period: 3 },
  { z: "z", angle: Math.PI / 3, poly: "x^2-x+1", period: 6 },
] as const;
const pow = (angle: number, m: number): C => [
  Math.cos(angle * m),
  Math.sin(angle * m),
];
/** 식: w(m) = z^{mn} 으로 값을 낸다 */
type Expr = { tex: (z: string) => string; value: (w: (m: number) => C) => C };
const EXPRS: Record<string, Expr> = {
  inv: {
    tex: (z) => `${z}^n+\\dfrac{1}{${z}^n}`,
    value: (w) => cAdd(w(1), w(-1)),
  },
  twice: { tex: (z) => `${z}^n+${z}^{2n}`, value: (w) => cAdd(w(1), w(2)) },
  three: {
    tex: (z) => `${z}^n+${z}^{2n}+${z}^{3n}`,
    value: (w) => cAdd(cAdd(w(1), w(2)), w(3)),
  },
  invSq: {
    tex: (z) => `\\left(${z}^n+\\dfrac{1}{${z}^n}\\right)^2`,
    value: (w) => {
      const v = cAdd(w(1), w(-1));
      return cMul(v, v);
    },
  },
  invCube: {
    tex: (z) => `\\left(${z}^n+\\dfrac{1}{${z}^n}\\right)^3`,
    value: (w) => {
      const v = cAdd(w(1), w(-1));
      return cMul(cMul(v, v), v);
    },
  },
  twiceSq: {
    tex: (z) => `\\left(${z}^n+${z}^{2n}\\right)^2`,
    value: (w) => {
      const v = cAdd(w(1), w(2));
      return cMul(v, v);
    },
  },
  twiceCube: {
    tex: (z) => `\\left(${z}^n+${z}^{2n}\\right)^3`,
    value: (w) => {
      const v = cAdd(w(1), w(2));
      return cMul(cMul(v, v), v);
    },
  },
  diffCube: {
    tex: (z) => `\\left(${z}^n-${z}^{2n}\\right)^3`,
    value: (w) => {
      const v = cAdd(w(1), cMul([-1, 0], w(2)));
      return cMul(cMul(v, v), v);
    },
  },
  minusSq: {
    tex: (z) => `\\left(${z}^n-\\dfrac{1}{${z}^n}\\right)^2`,
    value: (w) => {
      const v = cAdd(w(1), cMul([-1, 0], w(-1)));
      return cMul(v, v);
    },
  },
};
/**
 * 문항: x²−x+1=0 의 허근 z(주기 여섯 · z³=−1 을 거쳐야 한다)만 둔다(심화 검토 8).
 * i 의 식은 A4(i 의 거듭제곱으로 만든 집합)와 평행이동으로 겹치고, ω 의 식은 주기 하나만 알면 되는 응용이라 뺐다.
 * zⁿ+1/zⁿ · 그 세제곱 · zⁿ+z²ⁿ+z³ⁿ 은 합이 0, zⁿ+z²ⁿ 은 합이 1, zⁿ−z²ⁿ 은 합이 −1 이라 쓰지 않는다.
 */
const ITEMS: readonly [number, string][] = [
  [2, "invSq"],
  [2, "twiceSq"],
  [2, "twiceCube"],
  [2, "diffCube"],
  [2, "minusSq"],
];
/** n=1, …, upTo 의 값(같은 값도 그대로). w 를 주면 그 거듭제곱 규칙으로 */
const values = (
  angle: number,
  e: Expr,
  upTo: number,
  w?: (k: number, m: number) => C,
) =>
  Array.from({ length: upTo }, (_, i) =>
    e.value((m) => (w ? w(i + 1, m) : pow(angle, m * (i + 1)))),
  );
const distinctSum = (vs: readonly C[]) =>
  [...new Map(vs.map((v) => [key(v), v] as const)).values()].reduce(cAdd, [
    0, 0,
  ] as C);
const total = (vs: readonly C[]) => vs.reduce(cAdd, [0, 0] as C);
/** 실수인 정수이면 그 값, 아니면 undefined */
const asInt = (x: C) =>
  Math.abs(x[1]) < 1e-9 && Math.abs(x[0] - Math.round(x[0])) < 1e-9
    ? Math.round(x[0]) + 0
    : undefined;
type Slip = [number | undefined, string];
/** 정답과 잘못마다의 합 */
export function valuesM5(i: number) {
  const [r, name] = ITEMS[i]!;
  const root = ROOTS[r]!;
  const e = EXPRS[name]!;
  const per = values(root.angle, e, root.period);
  const right = asInt(distinctSum(per))!;
  const other: number = r === 1 ? 2 : r === 2 ? 1 : -1;
  const shortP = r === 2 ? 3 : 2;
  const z = root.z;
  const slips: Slip[] = [
    [
      asInt(total(per)),
      `같은 값을 다른 원소로 보아 $n=1$부터 $${root.period}$까지의 값을 모두 더했다.`,
    ],
    [
      asInt(distinctSum(values(root.angle, e, shortP))),
      r === 2
        ? "$n=4$부터 같은 값이 되풀이된다고 보아 $n=1, 2, 3$의 값만 모았다."
        : "주기를 $2$로 잘못 보아 $n=1, 2$의 값만 보았다.",
    ],
    [
      asInt(total(values(root.angle, e, 2 * root.period))),
      `$n=1$부터 $${2 * root.period}$까지 넣고 같은 값도 따로 더했다.`,
    ],
  ];
  if (other >= 0)
    slips.push([
      asInt(distinctSum(values(ROOTS[other]!.angle, e, ROOTS[other]!.period))),
      `$${z}$를 $${ROOTS[other]!.poly}=0$의 근으로 잘못 보고 값을 구했다.`,
    ]);
  if (name === "invSq") {
    const inv = values(root.angle, EXPRS.inv!, root.period);
    slips.push(
      [
        asInt(distinctSum(inv.map((v) => cAdd(cMul(v, v), [-2, 0])))),
        `$\\left(${z}^n+\\dfrac{1}{${z}^n}\\right)^2$을 $${z}^{2n}+\\dfrac{1}{${z}^{2n}}$으로 전개하여 $2$를 빠뜨렸다.`,
      ],
      [
        asInt(distinctSum(inv)),
        `제곱하기 전의 $${z}^n+\\dfrac{1}{${z}^n}$의 값으로 집합을 만들었다.`,
      ],
    );
  } else
    slips.push([
      // 지수 법칙의 잘못: z^{mn} 을 m·zⁿ 으로
      asInt(
        distinctSum(
          values(root.angle, e, root.period, (k, m) =>
            m === 1 || m === -1
              ? pow(root.angle, m * k)
              : cMul([m, 0], pow(root.angle, k)),
          ),
        ),
      ),
      `$${z}^{2n}$을 $2${z}^n$으로 보는 등 지수를 계수로 잘못 옮겼다.`,
    ]);
  const seen = new Set([right]);
  const wrong = slips.filter(
    (s): s is [number, string] =>
      s[0] !== undefined && !seen.has(s[0]) && !!seen.add(s[0]),
  );
  return { r, name, root, e, per, right, wrong };
}
/** 원소의 모임을 평행이동(실수만큼)과 부호를 지운 꼴로 — 같으면 같은 문항 */
export function shapeM5(i: number): string {
  const { per } = valuesM5(i);
  const xs = [...new Map(per.map((v) => [key(v), v] as const)).values()];
  const all = xs.reduce(cAdd, [0, 0] as C);
  const mean: C = [all[0] / xs.length, all[1] / xs.length];
  const of = (s: number) =>
    xs
      .map((v) => key([s * (v[0] - mean[0]), s * (v[1] - mean[1])]))
      .sort()
      .join(";");
  return [of(1), of(-1)].sort()[0]!;
}
/** z²=z−1 로 n=1 의 값을 얻는 과정(마감 검토 1) */
const DERIVE: Record<string, string> = {
  invSq:
    "$z^2=z-1$이므로 $z+\\dfrac{1}{z}=\\dfrac{z^2+1}{z}=\\dfrac{z}{z}=1$이고, $n=1$일 때의 값은 $1^2=1$이다.",
  twiceSq:
    "$z^2=z-1$이므로 $n=1$일 때 $z+z^2=2z-1$이고, $(2z-1)^2=4z^2-4z+1=4(z-1)-4z+1=-3$이다.",
  twiceCube:
    "$z^2=z-1$이므로 $n=1$일 때 $z+z^2=2z-1$이고, $(2z-1)^2=4z^2-4z+1=4(z-1)-4z+1=-3$이므로 $(2z-1)^3=-3(2z-1)=-6z+3$이다.",
  diffCube: "$z^2=z-1$이므로 $n=1$일 때 $z-z^2=1$이고, 그 세제곱은 $1$이다.",
  minusSq:
    "$z^2=z-1$이므로 $z+\\dfrac{1}{z}=\\dfrac{z^2+1}{z}=1$이고, $n=1$일 때의 값은 $\\left(z-\\dfrac{1}{z}\\right)^2=\\left(z+\\dfrac{1}{z}\\right)^2-4=1-4=-3$이다.",
};

export const periodicComplexRoster = spec<A>({
  key: "periodic-complex-roster",
  format: "단답형",
  difficulty: "심화중",
  title: "거듭제곱이 되풀이되는 복소수로 만든 집합의 모든 원소의 합",
  ability: "reasoning",
  plan: "근의 거듭제곱이 몇 번마다 되풀이되는지 찾고, 한 주기의 값을 모두 구한 뒤 같은 값은 한 원소로 보아 더한다.",
  why: "근을 정하는 식에서 주기를 바르게 찾아야 하고, 한 주기 안에서 같은 값이 나오면 한 원소로 보아야 합이 맞는다.",
  concepts: [3, 6],
  pre: [I_POWERS, OMEGA],
  signed: true,
  prompt: [
    "$i=\\sqrt{-1}$일 때, 집합 $A=\\{@\\mid n\\text{은 자연수}\\}$의 모든 원소의 합을 구하시오.",
    "이차방정식 $@=0$의 한 허근을 $\\omega$라 할 때, 집합 $A=\\{@\\mid n\\text{은 자연수}\\}$의 모든 원소의 합을 구하시오.",
    "이차방정식 $@=0$의 한 허근을 $z$라 할 때, 집합 $A=\\{@\\mid n\\text{은 자연수}\\}$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "x²−x+1=0 의 허근 z 와 한 주기에 같은 값이 나오는 식 다섯",
    when: "같은 값을 따로 더하면 합이 달라지는 식만. 합이 0 이거나 발문의 수인 식은 뺀다.",
    branch: "원소가 모두 실수 / 허수인 원소가 있음",
    load: "한 주기 여섯",
    each: () => ITEMS.map((_, i): A => [i]),
    // 쏠림 상한(count 의 절반)에 걸리지 않게 — 나오는 것은 셋
    count: 6,
    // 마감 검토 1: 집합의 원소를 모두 같은 수만큼 옮기거나 부호를 바꾼 것은 같은 문항이다
    // ((zⁿ+1/zⁿ)² 의 {1, 4} 와 (zⁿ−1/zⁿ)² 의 {−3, 0} · (zⁿ+z²ⁿ)³ 과 (zⁿ−z²ⁿ)³)
    twin: (i) => shapeM5(i),
    same: (i) => [`periodic:${shapeM5(i)}`],
    test: (i) => {
      const { right, wrong, per } = valuesM5(i);
      return (
        (asInt(total(per)) === right && "같은 값을 따로 더해도 합이 같음") ||
        ([0, 1, -1].includes(right) && "합이 0 이거나 발문의 수") ||
        (wrong.length < 1 && "답을 바꾸는 잘못이 없음") ||
        false
      );
    },
  },
  make(i) {
    const { r, name, root, e, per, right } = valuesM5(i);
    const tex = (x: C) => {
      const n = asInt(x);
      if (n !== undefined) return `${n}`;
      // 복소수 값은 근의 일차식으로: a+bi · a+bω · a+bz
      const b = Math.round((x[1] / Math.sin(root.angle)) * 1e6) / 1e6;
      const a = Math.round((x[0] - b * Math.cos(root.angle)) * 1e6) / 1e6 + 0;
      const bt = b === 1 ? root.z : b === -1 ? `-${root.z}` : `${b}${root.z}`;
      return a === 0 ? bt : `${bt}${a > 0 ? "+" : ""}${a}`;
    };
    const ex = e.tex(root.z);
    const distinct = [
      ...new Map(per.map((v) => [key(v), v] as const)).values(),
    ];
    const first = [
      "$i^2=-1$, $i^4=1$이므로 $i^n$의 값은 $n$이 $4$씩 커질 때마다 되풀이된다.",
      "$x^3-1=(x-1)(x^2+x+1)$이므로 $\\omega^3=1$이고, $\\omega^n$의 값은 $n$이 $3$씩 커질 때마다 되풀이된다. 또 $\\omega^2+\\omega+1=0$이다.",
      "$x^3+1=(x+1)(x^2-x+1)$이므로 $z^3=-1$, $z^6=1$이고, $z^n$의 값은 $n$이 $6$씩 커질 때마다 되풀이된다. 또 $z^2=z-1$이다.",
    ][r]!;
    return {
      branch: distinct.every((v) => Math.abs(v[1]) < 1e-9)
        ? "원소가 모두 실수"
        : "허수인 원소가 있음",
      form: r,
      slots: root.poly ? [root.poly, ex] : [ex],
      answer: `$${right}$`,
      steps: [
        first,
        ...(r === 2 ? [DERIVE[name]!] : []),
        `$n=${Array.from({ length: root.period }, (_, k) => k + 1).join(", ")}$일 때 $${ex}$의 값은 차례로 ${per.map((v) => `$${tex(v)}$`).join(", ")}이다.`,
        `같은 값은 한 원소이므로 $A$의 원소는 ${distinct.map((v) => `$${tex(v)}$`).join(", ")}이고, 모든 원소의 합은 $${right}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 근을 정하는 식과 식의 꼴을 읽어 n 을 1 부터 24 까지 넣어 본다(주기를 쓰지 않는다)
    const poly = form === 0 ? "" : String(slots[0]).replace(/\s/g, "");
    const ex = String(slots[form === 0 ? 0 : 1]).replace(/\s/g, "");
    const r: number =
      form === 0 ? 0 : poly === "x^2+x+1" ? 1 : poly === "x^2-x+1" ? 2 : -1;
    need(r >= 0, "근을 정하는 식을 읽지 못했다");
    const z = ROOTS[r]!.z;
    const e = Object.values(EXPRS).find(
      (x) => x.tex(z).replace(/\s/g, "") === ex,
    );
    need(!!e, "식의 꼴을 읽지 못했다");
    const all = values(ROOTS[r]!.angle, e!, 24);
    const sum = asInt(distinctSum(all));
    need(sum !== undefined);
    // 되풀이되는 가장 짧은 길이(주기)
    const period = [3, 4, 6].find((p) =>
      all.every((v, k) => k < p || key(v) === key(all[k - p]!)),
    )!;
    const ints = [
      ...new Set(
        all
          .slice(0, period)
          .map(asInt)
          .filter((v): v is number => v !== undefined),
      ),
    ];
    return res(sum!, [ROOTS[r]!.period], ints, [sum!]);
  },
});
