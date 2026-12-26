import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { tex, read, signed, wrong, span } from "./kit";
import { conclusionRule } from "../HC20304/conclusionRule";
type A = [i: number, l: number, r: number, u: number, v: number];
const branches = [
  "정의역의 시작점과 왼쪽 경계 비교",
  "정의역의 끝에서 최댓값 결정",
];
function solve(i: number, l: number, r: number, u: number, v: number) {
  const d = u - v,
    S = u + v,
    P = u * v;
  const t = (d * d - r) / 2;
  const p = (2 * (r - l) - d * d) / (2 * d),
    q = d + p;
  const a = p * p - 2 * l,
    b = v - p,
    c = d * d - 2 * r;
  return {
    d,
    p,
    q,
    a,
    b,
    c,
    t,
    S,
    P,
    answer: i ? u - t : a + b + c + v,
    errors: i
      ? [
          v - t,
          u - r / 2,
          u - (d - r) / 2,
          u - (u * u - r) / 2,
          u - (v * v - r) / 2,
          u - t / 2,
          u + t,
        ]
      : [
          a + b,
          c + v,
          a + b + c + v + 2 * q,
          a + b + 2 * l + v,
          a + b + c + u,
          a + b + d - 2 * r + v,
          a + b + c + v + 2 * p,
        ],
  };
}
export const cutRange = spec<A>({
  key: "recover-from-trimmed-extremes",
  title: "정의역에 따른 최댓값과 최솟값",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "근호의 조건과 주어진 범위를 겹치고 두 끝에서의 값으로 상수를 복원한다.",
  why: "근호가 허용하는 끝이 범위 안에 드는지 확인하고 제곱 전의 부호와 대소 조건까지 적용해야 한다.",
  concepts: [1, 5],
  pre: [],
  bundle: "경계와 범위",
  prompt: [
    "두 실수 $a$, $b$에 대하여 정의역이 $D=\\{x\\mid @\\le x\\le @,\\ 2x+a\\ge 0\\}$인 함수 $f(x)=\\sqrt{2x+a}+b$의 최댓값은 $@$, 최솟값은 $@$이다. 가능한 모든 $a+b$의 합을 구하는 과정을 서술하시오.",
    "두 실수 $a$, $t$에 대하여 정의역이 $D=\\{x\\mid -t\\le x\\le t,\\ 8-2x\\ge 0\\}$인 함수 $f(x)=a-\\sqrt{8-2x}$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M+m=@$, $Mm=@$일 때, $a-t$의 값을 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "첫째는 두 경우가 모두 성립한다. 둘째는 두 끝의 값 차로 매개변수의 하한을 정한다.",
    when: "구간을 하나만 남기거나 최댓값과 최솟값을 뒤집으면 다른 답을 얻는다.",
    branch: branches.join(" / "),
    load: "정의역 제한, 경우 구분 또는 이차방정식, 끝값 복원",
    each: (): A[] => [
      [0, -3, 9, 8, 4],
      [1, 0, 8, 6, -2],
    ],
    test: (...g) => {
      const [i, l, r, u, v] = g,
        { answer, errors, c, a, p, t } = solve(...g);
      if (
        u <= v ||
        !Number.isInteger(answer) ||
        (i ? r <= 0 || t <= r / 2 : c >= -2 * l || a <= -2 * l || p <= 0)
      )
        return "구간";
      return wrong(answer, errors);
    },
    same: (i, l, r, u, v) => [
      "제한최댓값과 최솟값:" + i + ":" + (u - v) + ":" + (r - l),
    ],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(solve(...g).errors[0]!),
    audit: (...g) => {
      const [i, l, r, u, v] = g,
        { a, b, c, S, P, answer, t, errors } = solve(...g);
      if (i) {
        const big = (S + Math.sqrt(S * S - 4 * P)) / 2,
          small = S - big;
        if (
          big - Math.sqrt(r + 2 * t) !== small ||
          small - t !== errors[0] ||
          big - t !== answer ||
          small - Math.sqrt(r + 2 * t) === big
        )
          return "최댓값과 최솟값";
      } else {
        const pairs = [
          [a, b],
          [c, v],
        ];
        if (
          pairs.some(
            ([x, y]) =>
              Math.sqrt(2 * r + x!) + y !== u ||
              Math.sqrt(Math.max(0, 2 * l + x!)) + y !== v,
          ) ||
          a + b !== errors[0] ||
          c + v !== errors[1] ||
          a + b + c + v !== answer
        )
          return "경계 잘림";
      }
      return wrong(answer, errors);
    },
  },
  make(...g) {
    const [i, l, r, u, v] = g,
      { p, q, d, S, P, a, b, c, t, answer } = solve(...g);
    return {
      form: i,
      branch: branches[i]!,
      slots: i ? [S, P] : [l, r, u, v],
      answer: tex(answer),
      answerError: "답을 다른 값으로 적었다. " + conclusionRule,
      steps: i
        ? [
            "정의역이 비어 있지 않으므로 $t\\ge 0$이다.",
            [
              "근호 안이 $0$인 곳은 $x=" +
                r / 2 +
                "$이다. $x$가 커지면 근호의 값이 작아져 $f(x)$가 커진다. 왼쪽 끝 $x=-t$에서 $m=f(-t)=a-\\sqrt{" +
                r +
                "+2t}$이다. 또 $M\\le a$이므로 $M-m\\le\\sqrt{" +
                r +
                "+2t}$이다.",
              "최솟값만 옳게 구했다. 근거 없이 오른쪽 끝을 $4$로 두면 이 기준에서만 $1$점을 깎는다.",
              "오른쪽 끝이 $t$와 $4$ 중 작은 수임을 보이고 $t\\le 4$이면 $M-m\\le 4$임을 보여도 만점이다.",
              "구간을 확인하지 않고 $M=a$로 두었다.",
              [],
              { evidence: "정의역과 두 값의 차" },
            ],
            [
              "$M$, $m$은 $z^2" +
                signed(-S) +
                "z" +
                signed(P) +
                "=0$의 두 근이다. $(z-" +
                u +
                ")(z+" +
                -v +
                ")=0$이고 $M>m$이므로 $M=" +
                u +
                "$, $m=" +
                v +
                "$이다. 반대로 놓으면 최댓값이 최솟값보다 작아진다.",
              "두 수를 찾았으나 대소를 구별하지 않았다.",
              "곱이 주어진 두 수 중 합 조건을 만족하는 쌍을 찾아도 된다.",
              "두 근을 거꾸로 놓았다.",
              [],
              { evidence: "합과 곱을 만족하는 최댓값과 최솟값" },
            ],
            [
              "$" +
                d +
                "\\le\\sqrt{" +
                r +
                "+2t}$이다. 양변이 음이 아니므로 제곱하면 $" +
                d * d +
                "\\le " +
                r +
                "+2t$이다. $t\\ge " +
                t +
                "$이므로 $" +
                r / 2 +
                "$가 정의역에 속한다. 따라서 $M=f(" +
                r / 2 +
                ")=a=" +
                u +
                "$이고 $\\sqrt{" +
                r +
                "+2t}=" +
                d +
                "$에서 $t=" +
                t +
                "$이다.",
              "범위를 좁혀 오른쪽 끝을 정했으나 한 상수만 구했다.",
              "오른쪽 끝을 나누어 풀 때는 $t\\le 4$이면 차가 $8$일 수 없음을 보여도 된다.",
              "두 값의 차 대신 최댓값을 써서 $t=" +
                (u * u - r) / 2 +
                "$로 놓았다.",
              undefined,
              { evidence: "상수와 구간의 결정" },
            ],
            "따라서 $a-t=" + answer + "$이다.",
          ]
        : [
            "근호 안이 음수가 되지 않는 범위를 먼저 구한다.",
            [
              "$x\\ge -\\dfrac{a}{2}$이고 $x$가 커질수록 $f(x)$가 커진다. 따라서 오른쪽 끝 $x=" +
                r +
                "$에서 최댓값을 얻고, 왼쪽 끝은 $" +
                l +
                "$과 $-\\dfrac{a}{2}$ 중 큰 수이다.",
              "근호의 조건을 구했으나 왼쪽 끝을 정하는 기준을 쓰지 않았다.",
              "그래프의 시작점과 구간을 비교해도 된다.",
              "정의역의 왼쪽 끝을 주어진 구간의 왼쪽 값으로 고정해 다른 경우를 놓쳤다.",
              [],
              { evidence: "근호의 조건과 양 끝" },
            ],
            [
              "$a<" +
                -2 * l +
                "$이면 왼쪽 끝에서 근호의 값이 $0$이므로 $b=" +
                v +
                "$이다. $\\sqrt{" +
                2 * r +
                "+a}=" +
                d +
                "$에서 $a=" +
                c +
                "$이다. 이때 $-" +
                d +
                "$은 근호의 값이 될 수 없다. 실제 정의역은 $" +
                -c / 2 +
                "\\le x\\le " +
                r +
                "$이다.",
              "왼쪽 끝에서 최솟값을 정했으나 최댓값을 이용하지 않았다.",
              "치역의 아래쪽 경계에서 끝점을 복원해도 된다.",
              "최솟값을 최댓값으로 잘못 사용하였다.",
              [0],
              { evidence: "근호 안이 영인 왼쪽 끝" },
            ],
            [
              "$a\\ge " +
                -2 * l +
                "$이면 $p=\\sqrt{a" +
                signed(2 * l) +
                "}$라 할 때 $\\sqrt{a+" +
                2 * r +
                "}=p+" +
                d +
                "$이다. 따라서 $(p+" +
                d +
                ")^2-p^2=" +
                2 * (r - l) +
                "$에서 $p=" +
                p +
                "$이다. 그러므로 $a=" +
                a +
                "$, $b=" +
                b +
                "$이다.",
              "두 근호의 차를 옳게 놓고 뒤의 계산을 마치지 못했다.",
              "최댓값과 최솟값의 식에서 각각 상수항을 빼고 제곱한 다음 두 식을 빼도 된다.",
              "왼쪽 끝의 근호를 영으로 보았다.",
              [0],
              { evidence: "주어진 구간 전체가 정의역인 경우" },
            ],
            "따라서 가능한 두 값 $" +
              (a + b) +
              "$, $" +
              (c + v) +
              "$의 합은 " +
              tex(answer) +
              "이다.",
          ],
    };
  },
  check(slots, i) {
    if (i) {
      const r = 8,
        [S, P] = slots.map(read) as [number, number];
      const roots = span(-20, 20).filter((y) => y * (S - y) === P);
      need(roots.length === 2, "최댓값과 최솟값");
      const m = roots[0]!,
        a = roots[1]!,
        t = ((a - m) ** 2 - r) / 2;
      need(t > r / 2 && a - Math.sqrt(r + 2 * t) === m, "출력");
      return res(
        n(a - t),
        eq("x", r / 2),
        [eq("M", a), eq("m", m)],
        [eq("a", a), eq("t", t)],
      );
    }
    const [l, r, u, v] = slots.map(read) as [number, number, number, number];
    const ys = span(-20, 20).filter(
      (b) => b <= v && (u - b) ** 2 - (v - b) ** 2 === 2 * (r - l),
    );
    const pairs = [v, ...ys]
      .map((b) => [(u - b) ** 2 - 2 * r, b] as const)
      .filter(
        ([a, b]) =>
          l < r &&
          Math.sqrt(2 * Math.max(l, -a / 2) + a) + b === v &&
          Math.sqrt(2 * r + a) + b === u,
      );
    need(
      pairs.length === 2 && new Set(pairs.map(([a, b]) => a + b)).size === 2,
      "두 정의역",
    );
    return res(
      n(pairs.reduce((s, [a, b]) => s + a + b, 0)),
      eq("x", r),
      ...pairs.map(([a, b]) => [eq("a", a), eq("b", b)]),
    );
  },
});
