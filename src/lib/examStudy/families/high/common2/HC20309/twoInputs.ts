import { E, n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { conclusionRule } from "../HC20304/conclusionRule";
import {
  expr,
  wrap,
  signed,
  read,
  frac,
  fraction,
  rational,
  factor,
  clash,
} from "./kit";
type A = [i: number, k: number, w: number, c: number];
const branches = ["두 수의 곱이 양수", "두 수의 곱이 음수"];
const forms = [">", "<"].map(
  (s) =>
    "두 실수 $x$, $y$가 $xy" +
    s +
    "0$이고 다음 두 등식을 만족시킨다.\n\n$" +
    frac(1, "x") +
    "+" +
    frac(1, "y") +
    "=@,\\quad x^2+y^2=@$\n\n이때 $" +
    frac("@", "@") +
    "+" +
    frac("@", "@") +
    "$의 값을 구하는 과정을 서술하시오.",
);
function solve(i: number, k: number, w: number, c: number) {
  const t = w * w - k * k,
    r = k - w,
    s = k + w,
    U = i === (k > 0 ? 1 : 0) ? r : s,
    V = r + s - U;
  const P = k * U,
    Q = k * V;
  const den = (u: number, p: number, z: number) => p + z * u + z * z;
  const num = (u: number, z: number) => t + 2 * z * u + 2 * z * z;
  const d = den(U, P, c),
    a = num(U, c);
  const errors: [number, number][] = [
    [num(V, c), den(V, Q, c)],
    [num(V, c), d],
    [a, den(V, Q, c)],
    [t, P],
    [t, d],
    [U + 2 * c, d],
    [a, P],
    [a, P + c * c],
    [a, P + c * U],
    [t + 2 * c * c, d],
    [t + 2 * c * U, d],
    [num(U, -c), den(U, P, -c)],
    [U * U + 2 * c * U + 2 * c * c, d],
    [a, den(U, U / k, c)],
    [a, d * 2],
    [2 * d, a],
    [1, d],
    [U, P],
  ];
  return { r, s, U, V, P, Q, d, a, t, errors };
}
export const twoInputs = spec<A>({
  key: "translated-pair-from-two-conditions",
  title: "역수의 합과 두 제곱의 합으로 정하는 분수식",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "두 수의 합으로 곱을 나타낸 뒤 두 제곱의 합을 이용해 합의 후보를 구한다. 곱의 부호로 하나를 고르고 이동한 두 수의 곱과 제곱의 합을 구한다.",
  why: "두 후보 모두 실수 두 개를 만들 수 있다. 부호로 하나를 고르고 마지막 분모가 영이 아닌지 확인해야 한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "관계식",
  prompt: forms,
  args: [],
  more: {
    domain: "합에 관한 방정식의 두 근과 대응하는 곱이 모두 정수이다.",
    when: "두 값의 부호를 버리거나 분모의 교차항을 빼면 답이 다르다.",
    branch: branches.join(" / "),
    load: "이차방정식, 부호 선택과 두 분수의 통분",
    each: (): A[] => [
      [0, -3, 10, 2],
      [1, -2, 8, -2],
    ],
    test: (...g) => {
      const [, k, , c] = g,
        { r, s, U, V, P, Q, d, a, errors } = solve(...g);
      if (
        !k ||
        !r ||
        !s ||
        U * U <= 4 * P ||
        V * V <= 4 * Q ||
        !d ||
        Q + c * V + c * c === 0 ||
        !a ||
        a % d === 0 ||
        Math.abs(U) === Math.abs(P)
      )
        return "실수 쌍의 존재";
      return clash(a, d, errors);
    },
    same: (i, k, w, c) => ["두조건:" + i + ":" + w + ":" + Math.abs(c / k)],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => {
      const [u, v] = solve(...g).errors[0]!;
      return rational(u, v);
    },
    audit: (...g) => {
      const [i, k, , c] = g,
        { t, U, V, a, d, errors } = solve(...g);
      for (const u of [U, V]) {
        const x = (u + Math.sqrt(2 * t - u * u)) / 2,
          y = u - x;
        if (
          !Number.isFinite(x) ||
          Math.abs(1 / x + 1 / y - 1 / k) > 1e-7 ||
          Math.abs(x * x + y * y - t) > 1e-7
        )
          return "두 쌍";
        const z = (x + c) / (y + c) + (y + c) / (x + c);
        if (
          !Number.isFinite(z) ||
          (x * y < 0 === !!i) !== Math.abs(z - a / d) < 1e-7
        )
          return "다른 두 값";
      }
      return clash(a, d, errors) || "";
    },
  },
  make(...g) {
    const [i, k, , c] = g,
      { r, s, t, U, P, d, a } = solve(...g);
    const X = "x" + signed(c),
      Y = "y" + signed(c),
      M = expr(k, 0).replace("x", "s");
    const prod = "(" + X + ")(" + Y + ")",
      sq = "(" + X + ")^2+(" + Y + ")^2";
    const letter = (v: number) => factor(v).replace("x", "s");
    return {
      form: i,
      branch: branches[i]!,
      slots: [fraction(1, k), t, X, Y, Y, X],
      answer: rational(a, d),
      answerError: "다른 수를 답으로 썼다. " + conclusionRule,
      steps: [
        "두 수의 합을 $s=x+y$로 놓는다. $xy" +
          (i ? "<" : ">") +
          "0$이므로 $x$, $y$는 모두 $0$이 아니다.",
        [
          "$" +
            frac("s", "xy") +
            "=" +
            fraction(1, k) +
            "$에서 $xy=" +
            M +
            "$이다. $s^2=" +
            t +
            signed(2 * k) +
            "s$이므로 $" +
            letter(r) +
            letter(s) +
            "=0$이다.",
          "역수의 합만 바르게 정리했다.",
          "두 수의 곱으로 이차식을 세워도 된다.",
          "합을 곱의 역수로 잘못 나타냈다.",
          undefined,
          { evidence: "합에 관한 이차방정식" },
        ],
        [
          "$s=" +
            r +
            "$ 또는 $s=" +
            s +
            "$이다. $xy=" +
            M +
            (i ? "<0" : ">0") +
            "$이므로 $s=" +
            U +
            "$, $xy=" +
            P +
            "$이다.",
          "두 근을 찾고 곱의 부호를 확인하지 않았다.",
          "합 또는 곱을 미지수로 한 이차식도 인정한다.",
          "곱의 부호와 어긋나는 합을 골랐다.",
          undefined,
          { evidence: "합과 곱의 결정" },
        ],
        [
          "$" +
            prod +
            "=xy" +
            signed(c) +
            "s+" +
            c * c +
            "=" +
            d +
            "$이므로 두 분모가 모두 $0$이 아니다. $" +
            sq +
            "=" +
            t +
            signed(2 * c) +
            "s+" +
            2 * c * c +
            "=" +
            a +
            "$이다.",
          "분자와 분모 중 한 식만 정리했다.",
          "두 수를 구해 대입하거나 이동한 두 수의 합의 제곱을 곱으로 나누고 $2$를 빼도 된다. 옳은 식과 계산 실수는 따로 본다.",
          "분모를 $xy$로 두었다.",
          undefined,
          { evidence: "두 분모의 곱과 통분한 분자" },
        ],
        "따라서 구하는 값은 $" +
          frac(sq, prod) +
          "=" +
          (frac(a, wrap(d)) === fraction(a, d)
            ? fraction(a, d)
            : frac(a, wrap(d)) + "=" + fraction(a, d)) +
          "$이다.",
      ],
    };
  },
  check([ss, t0, X, Y, L, R], i) {
    const m = /^(-?)\\dfrac\{1\}\{(\d+)\}$/.exec(ss!);
    need(m !== null, "역수 합");
    const h = Number(m![1] + m![2]),
      t = read(t0!);
    const offset = (row: string, letter: string) => {
      need(row.slice(0, 1) === letter, "문자");
      return read(row.slice(1));
    };
    const c = offset(X!, "x");
    need(
      [offset(Y!, "y"), offset(L!, "y"), offset(R!, "x")].every((z) => z === c),
      "두 문자",
    );
    const disc = Math.sqrt(h * h + t);
    const pairs = [h - disc, h + disc].flatMap((x) => {
      const V = 2 * t - x * x;
      if (V <= 0) return [];
      const a = (x - Math.sqrt(V)) / 2,
        b = x - a;
      return [
        [a, b],
        [b, a],
      ] as [number, number][];
    });
    const good = pairs.filter(([a, b]) => a * b < 0 === !!i);
    need(good.length === 2 && pairs.length === 4, "후보의 부호");
    const [x, y] = good[0]!,
      u = Math.round(x + y),
      p = Math.round(x * y);
    const top = Math.round((x + c) ** 2 + (y + c) ** 2),
      bot = Math.round((x + c) * (y + c));
    need(
      bot !== 0 &&
        good.every(
          ([v, w]) =>
            Math.abs((v + c) / (w + c) + (w + c) / (v + c) - top / bot) < 1e-8,
        ),
      "합의 값",
    );
    return res(
      n(top, bot),
      [eq("xy", E(h + "s"))],
      [eq("s", u), eq("xy", p)],
      [top, bot],
    );
  },
});
