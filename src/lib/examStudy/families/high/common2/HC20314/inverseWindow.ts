/** 14-1 역함수의 정의역을 두 입력 모두에서 확인한다. */
import { need, res, E } from "../../check";
import { spec } from "../../spec";
import { minusText, linear, plusText, ratio, readLinear } from "../HC20311/kit";
import { rootText } from "../HC20110/kit";

type Args = [form: number, a: number, b: number, q: number, w: number];
const CASES: Args[] = [
  [0, 4, 32, -1, -12],
  [1, 5, -60, 10, 36],
];
const BRANCH = ["대칭인 두 입력의 합", "한 입력과 그 배수의 합"] as const;
const num = (v: string | number) => `$${v}$`;
const args = (f: number, t: number) => (f ? [t, 2 * t] : [t - 1, t + 1]);
function solve(f: number, a: number, b: number, q: number, w: number) {
  const A = f ? 5 : 2,
    B = f ? -6 * q : -4 * q,
    C = 2 * q * q - 2 * b - a * w + (f ? 0 : 2);
  const center = -B / (2 * A),
    radius2 = center ** 2 - C / A;
  const roots = [center - Math.sqrt(radius2), center + Math.sqrt(radius2)];
  const valid = roots.filter((t) =>
    args(f, t).every((x) => (f ? x <= q : x >= q)),
  );
  const offset =
    Number.isInteger(radius2) && radius2 > 0 ? rootText(radius2) : "";
  const low = `${center}-${offset}`,
    high = `${center}+${offset}`;
  const answer = num(f ? low : high);
  const slips = [
    num(f ? high : low),
    num(low) + ", " + num(high),
    num(2 * center),
    num(C / A),
    num(w),
  ];
  return { A, B, C, roots, valid, slips, low, high, answer, center, radius2 };
}
function bad(...g: Args) {
  const [f, a, b, q] = g,
    { roots, valid, slips, center, radius2, answer } = solve(...g);
  if (
    !q ||
    a < 2 ||
    !Number.isInteger(center) ||
    !Number.isInteger(radius2) ||
    radius2 <= 0 ||
    Number.isInteger(Math.sqrt(radius2)) ||
    valid.length !== 1
  )
    return "두 후보";
  const wrong = roots.find((t) => t !== valid[0])!,
    failures = args(f, wrong).filter((y) => (f ? y > q : y < q));
  if (failures.length !== (f ? 1 : 2) || slips.includes(answer))
    return "정의역의 부호";
  if (roots.filter((t) => args(f, t).every((y) => y >= -b / a)).length === 1)
    return "원래 정의역을 역함수에 적용";
  return false;
}
const start = "함수 $f(x)=@$의 역함수를 $g$라 하자. ";
const tail = "인 실수 $t$의 값을 구하시오.";
export const inverseWindow = spec<Args>({
  key: "inverse-window",
  format: "단답형",
  difficulty: "기본",
  title: "역함수의 두 입력과 제곱식에서 남길 근",
  ability: "reasoning",
  plan: "역함수의 식과 범위를 구하고 두 입력에서 모두 식을 쓸 수 있는지 확인한다.",
  why: "제곱식에서 나온 두 후보를 역함수의 정의역으로 가린다.",
  concepts: [1],
  pre: [],
  bundle: "역함수",
  prompt: [start + "$g(t-1)+g(t+1)=@$" + tail, start + "$g(t)+g(2t)=@$" + tail],
  args: [],
  more: {
    domain:
      "제곱근 안은 기울기가 양수인 일차식이고 바깥 상수는 0이 아니다. 두 입력은 이동하거나 두 배 한다.",
    when: "범위를 무시하면 다른 한 근이 남고 두 번째 갈래에서는 첫 입력만 확인해도 그 근을 버리지 못한다.",
    branch: BRANCH.join(" / "),
    load: "역함수의 입력 조건과 두 근",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, a, b, q, w) => [`h2f14:offset:${f}:${(a * w + 2 * b) / a}`],
    drop: (...g) => solve(...g).slips[0]!,
    audit(...g): false | string {
      const r = inverseWindow.make(...g),
        o = separate(r.slots.map(String), g[0]);
      return (
        (r.answer !== o.answer || solve(...g).slips.includes(o.answer)) &&
        "정의역과 대입을 재확인한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("역함수 두 입력");
    const [f, a, b, q, w] = g,
      { answer, low, high, A, B, C, center, radius2 } = solve(...g);
    const expr = linear(a, b),
      r = `\\sqrt{${expr}}`;

    const reduced = `t^{2}${B > 0 ? "+" : ""}${linear(B / A, C / A, "t")}`;
    const sq = (t: string) => `(${minusText(t, q)})^{2}`;
    return {
      form: f,
      branch: BRANCH[f]!,
      slots: [f ? `${q}-${r}` : plusText(r, q), w],
      answer,
      steps: [
        `$y=f(x)$에서 $${f ? q + "-y" : minusText("y", q)}=${r}$이므로 $y${f ? "\\le " : "\\ge "}${q}$이다. 제곱하면 $${expr}=${sq("y")}$이다.`,
        `따라서 $g(x)=${ratio(plusText(sq("x"), -b), String(a))}$이고 정의역은 $x${f ? "\\le " : "\\ge "}${q}$인 실수 전체이다.`,
        `두 입력이 모두 이 범위에 들어가려면 ${f ? `$t\\le ${q}$, $2t\\le ${q}$에서 $t\\le ${q / 2}$이다.` : `$t-1\\ge ${q}$, $t+1\\ge ${q}$에서 $t\\ge ${q + 1}$이다.`}`,
        `주어진 식을 정리하면 $${reduced}=0$, 즉 $(${minusText("t", center)})^{2}=${radius2}$이다.`,
        `$t=${low}$ 또는 $t=${high}$이므로 입력 조건에 맞는 값은 ${answer}이다.`,
      ],
    };
  },
  check: separate,
});
function separate(s: readonly string[], f: number) {
  const [, offset, inner, low] = s[0]!.match(
    /^(?:(\d+)-)?\\sqrt\{([^{}]+)\}([+-]\d+)?$/,
  )!;
  const [a, b] = readLinear(inner!),
    q = Number(offset ?? low),
    h = Number(s[1]);
  need(a > 0 && !!q && Boolean(offset) === Boolean(f), "출력 방향");
  // 두 입력의 역함숫값을 더한 식에서 세 점의 값으로 이차식을 복원한다.
  const inv = (y: number) => ((q - y) ** 2 - b) / a;
  const inputs = (t: number) =>
    f ? ([t, 2 * t] as const) : ([t - 1, t + 1] as const);
  const diff = (t: number) => {
    const [l, r] = inputs(t);
    return (l - q) ** 2 + (r - q) ** 2 - 2 * b - a * h;
  };
  const A = (diff(1) + diff(-1)) / 2 - diff(0);
  const mid = (diff(-1) - diff(1)) / (4 * A),
    square = -diff(mid) / A;
  need(square > 0 && Number.isInteger(square), "두 실근");
  const at = (x: number) => q + (f ? -1 : 1) * Math.sqrt(a * x + b);
  const match = [-1, 1].filter((sign) => {
    const t = mid + sign * Math.sqrt(square),
      pair = inputs(t);
    return (
      Math.abs(inv(pair[0]) + inv(pair[1]) - h) < 1e-8 &&
      pair.every((y) => Math.abs(at(inv(y)) - y) < 1e-8)
    );
  });
  need(match.length === 1, "두 입력 검토");
  const result = `${mid}${match[0] === 1 ? "+" : "-"}${rootText(square)}`;
  return res(num(result), [q, E(result)]);
}
