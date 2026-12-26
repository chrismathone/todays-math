import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { tex, expr, read, signed, wrong } from "./kit";
type A = [i: number, h: number, k: number, t: number];
const branches = ["정의역에서 계수 결정", "치역과 한 함숫값에서 상수 결정"];
const end =
  "정의역에 속하는 실수 $t$가 $t^2=@$을 만족시킬 때, $f(t)$의 값을 구하시오.";
function solve(i: number, h: number, k: number, t: number) {
  const m = i ? 3 : -4,
    a = i ? -3 * h : 8 / -h,
    x = i ? t : -t,
    d = m * (x - h),
    y = k + (i ? -1 : 1) * Math.sqrt(d);
  return {
    m,
    a,
    x,
    d,
    y,
    errors: [
      k + (i ? -1 : 1) * Math.sqrt(m * (-x - h)),
      k + (i ? -1 : 1) * Math.sqrt(m * (x + h)),
      (i ? -1 : 1) * Math.sqrt(d + k),
      k - (i ? -1 : 1) * Math.sqrt(d),
      x,
      a,
      Math.sqrt(d),
    ],
  };
}
export const selectInput = spec<A>({
  key: "one-root-in-domain",
  title: "정의역에 속하는 입력의 선택",
  format: "단답형",
  difficulty: "기본",
  ability: "reasoning",
  plan: "정의역이나 치역의 경계에서 상수를 구하고 두 입력 가운데 근호 안이 음수가 되지 않는 쪽을 고른다.",
  why: "근호 안의 식으로 입력을 가려야 한다.",
  concepts: [1],
  pre: [],
  bundle: "경계와 범위",
  prompt: [
    "무리함수 $f(x)=\\sqrt{ax+8}+@$의 정의역은 $\\{x\\mid x\\le @\\}$이다. " +
      end,
    "무리함수 $f(x)=-\\sqrt{3x+a}+b$의 치역은 $\\{y\\mid y\\le @\\}$이고 $f(-4)=@$이다. " +
      end,
  ],
  args: [],
  more: {
    domain: "경계의 절댓값보다 두 입력의 절댓값이 크다.",
    when: "부등호를 뒤집으면 잘못 고른 쪽에서 근호 안이 음수이다.",
    branch: branches.join(" / "),
    load: "경계 결정, 두 입력의 대입",
    each: (): A[] => [
      [0, 2, 5, 7],
      [1, -7, 7, 41],
    ],
    test: (...g) => {
      const [i, h, , t] = g,
        { m, d, y, errors } = solve(...g);
      if (
        t <= Math.abs(h) ||
        !Number.isInteger(y) ||
        m * (-solve(...g).x - h) >= 0 ||
        !d ||
        (!i && m * h !== -8)
      )
        return "방향";
      return wrong(y, errors);
    },
    same: (i, h, k, t) => ["입력:" + i + ":" + Math.abs(t / h)],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (...g) => tex(solve(...g).x),
  },
  make(...g) {
    const [i, h, k, t] = g,
      { m, a, x, d, y } = solve(...g),
      c = k - Math.sqrt(a - 12);
    return {
      form: i,
      branch: branches[i]!,
      slots: i ? [k, c, t * t] : [k, h, t * t],
      answer: tex(y),
      steps: [
        i
          ? "$-\\sqrt{3x+a}$의 최댓값이 $0$이므로 $b=" +
            k +
            "$이다. $f(-4)=" +
            c +
            "$에서 $\\sqrt{a-12}=" +
            (k - c) +
            "$이므로 $a=" +
            a +
            "$이다."
          : "$ax+8\\ge 0$의 해가 $x\\le " +
            h +
            "$이므로 $" +
            h +
            "a+8=0$에서 $a=" +
            a +
            "$이다.",
        "$" +
          expr(m, -m * h) +
          "\\ge 0$에서 $x" +
          (i ? "\\ge " : "\\le ") +
          h +
          "$이다. $t^2=" +
          t * t +
          "$의 두 해 $" +
          -t +
          "$, $" +
          t +
          "$ 중 정의역에 속하는 수는 $t=" +
          x +
          "$이다.",
        "따라서 $f(" +
          x +
          ")=" +
          (i ? "-" : "") +
          "\\sqrt{" +
          d +
          "}" +
          signed(k) +
          "=" +
          y +
          "$이다.",
      ],
    };
  },
  check(slots, i) {
    const [k, r, q] = slots.map(read) as [number, number, number];
    const a = i ? 12 + (k - r) ** 2 : -8 / r;
    need(i ? k >= r : a < 0, "경계");
    const inner = (x: number) => (i ? 3 * x + a : a * x + 8);
    const xs = [Math.sqrt(q), -Math.sqrt(q)].filter((x) => inner(x) >= 0);
    need(xs.length === 1, "허용 입력");
    const t = xs[0]!;
    return res(n(k + (i ? -1 : 1) * Math.sqrt(inner(t))), [
      eq("a", a),
      eq("t", t),
    ]);
  },
});
