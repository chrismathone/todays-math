/** 10-8 분자와 분모의 근 사이에서만 일차항의 계수의 비와 부호가 반대이다. */
import { need, res } from "../../check";
import { spec } from "../../spec";
import {
  general,
  normal,
  linear,
  minusText,
  plusText,
  readGeneral,
  readLinear,
  shape,
} from "./kit";
type Args = [form: number, p: number, q: number, r: number];
const CASES: Args[] = [
  [0, 5, 3, -8],
  [1, 3, -2, 9],
  [0, -5, -2, 0],
  [2, -6, 3, 2],
];
const BRANCH = ["주어진 식의 사분면", "지나지 않을 정수 조건"] as const;
const list = (xs: number[]) => xs.map((x) => `$${x}$`).join(", ");
const integers = (a: number, b: number, except: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(
    (x) => x !== except,
  );
function solve(form: number, p: number, q: number, r: number) {
  if (!form) {
    const missing = p * r < 0 ? 0 : p > 0 ? (q > 0 ? 2 : 3) : q > 0 ? 4 : 1;
    const values = [1, 2, 3, 4].filter((i) => i !== missing);
    return {
      values,
      slips: [
        [q > 0 ? 1 : 2, q > 0 ? 3 : 4],
        values.filter((i) => i !== (p > 0 ? 3 : 2)),
        [q > 0 ? 1 : 2, q > 0 ? 3 : 4, 2],
      ],
    };
  }
  const z = (Math.abs(q) * p + r) / (Math.abs(q) + 1);
  const values = integers(p, r, z);
  return {
    values,
    slips: [
      integers(p + 1, r - 1, z),
      integers(p + 1, r, z),
      integers(p, r - 1, z),
      integers(p, r, Infinity),
    ],
  };
}
function bad(...g: Args) {
  const [form, p, q, r] = g;
  const { values, slips } = solve(...g);
  if (!q || !p || p === r || (form && p >= r)) return "구간과 부호";
  if (form) {
    if (
      !Number.isInteger((Math.abs(q) * p + r) / (Math.abs(q) + 1)) ||
      p + 1 >= r
    )
      return "약분되는 후보";
    if (slips.slice(0, 4).some((v) => list(v) === list(values)))
      return "경계나 약분을 놓쳐도 같은 답";
  } else if (slips.some((v) => list([...new Set(v)].sort()) === list(values)))
    return "한쪽 판단으로 충분";
  return false;
}
const parameter =
  "정수 $m$에 대하여 함수 $f(x)=\\dfrac{@}{@}$의 함숫값이 일정하지 않고 그 그래프가 제$@$사분면을 지나지 않는다. 가능한 $m$의 값을 모두 구하시오.";
function slots(form: number, p: number, q: number, r: number) {
  if (!form) return [general(q, -q * r, 1, -p)];
  const plus = form === 1 ? "-" : "+";
  return [
    plusText(linear(q, 0) + "-m", r),
    plusText("x" + plus + "m", form === 1 ? p : -p),
    form === 1 ? 2 : 4,
  ];
}
export const quadrants = spec<Args>({
  key: "quadrants",
  format: "단답형",
  difficulty: "응용",
  title: "유리함수의 그래프가 지나는 사분면",
  ability: "reasoning",
  plan: "일차식 두 개의 부호가 다른 범위와 각 좌표의 부호를 비교한다.",
  why: "분모의 근과 분자의 근을 구분하고 축 위의 점과 약분되는 경우를 가려야 한다.",
  concepts: [3],
  pre: [],
  bundle: "가지의 위치",
  prompt: [
    "유리함수 $y=@$의 그래프가 지나는 사분면의 번호를 모두 쓰시오.",
    parameter,
    parameter,
  ],
  args: [],
  more: {
    domain:
      "분자의 일차항의 계수의 절댓값은 3 이하이며 분모는 최고차항의 계수가 1인 일차식이다.",
    when: "분자와 분모의 근이 다르고 각 사분면에서 두 좌표가 모두 0이 아닌 점만 센다. 정수 조건에서는 같은 근인 경우와 양 끝을 가른다.",
    branch: BRANCH.join(" / "),
    load: "두 일차식의 부호와 좌표축 위의 경계",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (form, p, q, r) => [
      form
        ? `h2f10:roots:${Math.abs(q)}:${Math.abs(p - r)}`
        : shape(q * (p - r)),
    ],
    drop: (...g) => list(solve(...g).slips[0]!),
  },
  make(...g) {
    if (bad(...g)) throw Error("사분면 조건");
    const [form, p, q, r] = g;
    const { values } = solve(...g);
    const common = {
      branch: BRANCH[form ? 1 : 0],
      form,
      slots: slots(...g),
      answer: list(values),
    };
    if (!form) {
      const k = q * (p - r),
        l = Math.min(r, p),
        h = Math.max(r, p);
      const sign = q > 0 ? ">" : "<",
        other = q > 0 ? "<" : ">";
      return {
        ...common,
        steps: [
          `주어진 식은 $y=${normal(p, q, k)}$이다. 이때 $(${minusText("x", p)})(${minusText("y", q)})=${k}$이다.`,
          `분모가 $0$이 되는 값은 $x=${p}$이고, 분자가 $0$이 되는 값은 $x=${r}$이다.`,
          `$${l}<x<${h}$에서 $y${other}0$이고 $x<${l}$ 또는 $x>${h}$에서 $y${sign}0$이다.`,
          r === 0
            ? "원점은 어느 사분면에도 속하지 않는다. $x<0$이면 두 부호가 모두 나오고 $x>0$이면 $y<0$이다."
            : "$x<0$인 쪽과 $x>0$인 쪽에서 모두 양의 함숫값과 음의 함숫값이 나온다.",
          `따라서 그래프가 지나는 사분면의 번호는 ${list(values)}이다.`,
        ],
      };
    }
    const c = Math.abs(q),
      z = (c * p + r) / (c + 1);
    const root1 = form === 1 ? minusText("m", p) : `${p}-m`,
      root2 = form === 1 ? `${r}-m` : minusText("m", r);
    const sign = form === 1 ? ">" : "<";
    return {
      ...common,
      steps: [
        `$y=f(x)$라 한다. 함숫값이 일정하지 않으므로 분자와 분모의 근이 다르다.`,
        `분모의 근은 $${root1}$이고 분자의 근은 $\\dfrac{${root2}}{${c}}$이다.`,
        `두 일차식의 일차항의 계수는 부호가 ${q < 0 ? "다르므로 두 근 사이에서만 분자와 분모의 부호가 같아" : "같으므로 두 근 사이에서만 분자와 분모의 부호가 달라"} $y${sign}0$이다. 따라서 제$${form === 1 ? 2 : 4}$사분면을 지나지 않으려면 두 근이 모두 $0$ ${form === 1 ? "이상이어야" : "이하여야"} 한다.`,
        `$x=0$이거나 $y=0$인 점은 사분면에 속하지 않으므로 $${p}\\le m\\le ${r}$이다.`,
        `두 근이 같으면 함숫값이 일정하다. $${root1}=\\dfrac{${root2}}{${c}}$에서 $m=${z}$이므로 이 값을 제외하면 ${list(values)}이다.`,
      ],
    };
  },
  check(s, form) {
    if (!form) {
      const { a, b, c, d } = readGeneral(s[0]!);
      const probes = new Set<number>();
      const roots = [-b / a, -d / c, 0].sort((x, y) => x - y);
      const X = [
        roots[0]! - 1,
        (roots[0]! + roots[1]!) / 2,
        (roots[1]! + roots[2]!) / 2,
        roots[2]! + 1,
      ];
      for (const x of X) {
        const top = a * x + b,
          den = c * x + d;
        if (!x || !den || !top) continue;
        probes.add(x > 0 ? (top * den > 0 ? 1 : 4) : top * den > 0 ? 2 : 3);
      }
      return res(list([...probes].sort()), [
        -d / c,
        -b / a,
        (b * c - a * d) / (c * c),
      ]);
    }
    const read = (t: string) => {
      const parts = /^(-?\d*x)([+-])m([+-]\d+)$/.exec(t.trim());
      need(!!parts, "계수와 부호를 읽는다.");
      return [
        readLinear(parts![1]!)[0],
        parts![2] === "+" ? 1 : -1,
        Number(parts![3]),
      ] as const;
    };
    const [a, u, w] = read(s[0]!),
      [c, v, z] = read(s[1]!);
    const keep: number[] = [];
    // 미지수의 두 경계 밖에서는 근이 원점 양쪽에 하나씩 있다.
    const bounds = [-w / u, -z / v].sort((x, y) => x - y);
    for (let m = bounds[0]!; m <= bounds[1]!; m++) {
      const b = u * m + w,
        d = v * m + z;
      if (a * d === b * c) continue;
      const h = Number(s[2]);
      need(h === 2 || h === 4, "사분면");
      // 두 근과 원점이 자르는 열린구간을 하나씩 대입한다.
      const pts = [-d / c, -b / a, 0].sort((x, y) => x - y);
      const cuts = [pts[0]! - 1, ...pts, pts[2]! + 1];
      if (
        !cuts.some((z, i) => {
          if (!i || cuts[i - 1] === z) return false;
          const x = (cuts[i - 1]! + z) / 2;
          return h === 2
            ? x < 0 && (a * x + b) * (c * x + d) > 0
            : x > 0 && (a * x + b) * (c * x + d) < 0;
        })
      )
        keep.push(m);
    }
    return res(list(keep), [keep[0]!, keep.at(-1)!]);
  },
});
