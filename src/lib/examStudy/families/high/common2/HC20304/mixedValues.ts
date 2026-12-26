import { E, at, n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { expr, grid, nonzero, spread, tex, read, ratio, bounded } from "./kit";
type A = [a: number, b: number, c: number, p: number, q: number, t: number];
const branches = ["양수인 함숫값 선택", "음수인 함숫값 선택"];
function solve(
  a: number,
  b: number,
  c: number,
  p: number,
  q: number,
  t: number,
) {
  const f = (x: number) => a * x + b,
    g = (x: number) => x * x + c;
  const u = f(p),
    v = g(q),
    r = g(u),
    s = f(v);
  const line = (x: number, y: number, z: number, w: number) =>
    y + ((w - y) * (t - x)) / (z - x);
  return {
    u,
    v,
    r,
    s,
    answer: f(t),
    errors: [
      line(p, -u, v, s),
      line(p, r, v, s),
      line(p, u, q, s),
      line(p, Math.sign(u) * Math.sqrt(r + c), v, s),
      line(g(p), r, v, s),
      line(p, u, v, s - 2 * c * a),
      a * t,
      b,
      u,
      v,
      s,
      r,
    ],
  };
}
const prompts = ["양수", "음수"].map(
  (sign) =>
    "일차함수 $f$와 함수 $g(x)=@$에 대하여 $(g\\circ f)(@)=@$, $(f\\circ g)(@)=@$이다. $f(@)$의 값이 " +
    sign +
    "일 때, $f(@)$의 값을 구하시오.",
);
export const mixedValues = spec<A>({
  key: "linear-from-mixed-values",
  title: "두 합성의 조건으로 정하는 일차함수",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "한 조건에서 제곱을 풀고 부호로 값을 고른다. 다른 조건에서 두 번째 점을 얻어 일차함수를 정한다.",
  why: "일차함수가 안쪽인 조건과 바깥쪽인 조건을 서로 다르게 풀어 두 점을 얻어야 한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "계수 조건",
  prompt: prompts,
  args: [],
  more: {
    domain:
      "기울기의 절댓값은 2 또는 3이고 상수항과 입력은 절댓값이 1 이상 5 이하인 정수이다.",
    when: "부호 조건을 바꾸거나 합성의 한쪽을 생략하면 정답을 얻지 못한다.",
    branch: branches.join(" / "),
    load: "제곱근 두 값 중 하나를 고르고 일차함수의 식을 구한다.",
    each: () =>
      spread(
        grid(
          [-3, -2, 2, 3],
          nonzero(4),
          nonzero(5),
          nonzero(4),
          [-3, -2, 2, 3],
          nonzero(5),
        ),
        "일차함수 조건",
      ).slice(0, 1600),
    test: (...g) => {
      const [, , c, p, q, t] = g;
      const { u, v, r, s, answer, errors } = solve(...g);
      if (
        !u ||
        !v ||
        !r ||
        !s ||
        Math.abs(u) > 8 ||
        Math.abs(v) > 10 ||
        Math.abs(s) > 30 ||
        new Set([p, q, t, v]).size < 4 ||
        u === -s ||
        p === -v ||
        p * p + c === v
      )
        return "두 점";
      return bounded(answer, errors);
    },
    twin: (...g) => g.join("|"),
    same: (...g) => {
      const { u, v, s } = solve(...g);
      return [
        "두점:" + ratio(v - g[3], g[5] - g[3], s - u, u),
        "합성점:" + ratio(g[3], v, g[5]),
      ];
    },
    count: 2,
    drop: (...g) => tex(solve(...g).errors[2]!),
  },
  make(...args) {
    const [a, b, c, p, q, t] = args;
    const { u, v, r, s, answer } = solve(...args);
    const i = Number(u < 0);
    return {
      branch: branches[i]!,
      form: i,
      slots: [expr(1, 0, c), p, r, q, s, p, t],
      answer: tex(answer),
      steps: [
        "$g(f(" +
          p +
          "))=" +
          r +
          "$이므로 $(f(" +
          p +
          "))^2" +
          (c > 0 ? "+" : "") +
          c +
          "=" +
          r +
          "$이다. 따라서 $f(" +
          p +
          ")=\\pm " +
          Math.abs(u) +
          "$이고 " +
          (i ? "음수" : "양수") +
          "인 값은 $f(" +
          p +
          ")=" +
          u +
          "$이다.",
        "$g(" + q + ")=" + v + "$이므로 $f(" + v + ")=" + s + "$이다.",
        "$f(x)=ax+b$로 놓으면 $" +
          expr(p, 1).replace("x", "a").replace("+1", "+b") +
          "=" +
          u +
          "$, $" +
          expr(v, 1).replace("x", "a").replace("+1", "+b") +
          "=" +
          s +
          "$이다.",
        "두 식을 변끼리 빼면 $" +
          expr(v - p, 0).replace("x", "a") +
          "=" +
          (s - u) +
          "$이므로 $a=" +
          a +
          "$이고 $b=" +
          b +
          "$이다.",
        "따라서 $f(x)=" +
          expr(a, b) +
          "$이므로 $f(" +
          t +
          ")=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([gs, ps, rs, qs, ss, ps2, ts], form) {
    const g = E(gs!),
      p = read(ps!),
      q = read(qs!),
      s = read(ss!),
      t = read(ts!);
    need(p === read(ps2!), "부호 조건");
    const values = Array.from({ length: 41 }, (_, i) => i - 20).filter(
      (x) => at(g, "x", x) === read(rs!) && (form ? x < 0 : x > 0),
    );
    const u = values[0]!,
      v = at(g, "x", q);
    need(values.length === 1 && p !== v, "두 조건의 점");
    return res(
      n((u * (v - t) + s * (t - p)) / (v - p)),
      [eq("f(" + p + ")", u)],
      [eq("g(" + q + ")", v), eq("f(" + v + ")", s)],
    );
  },
});
