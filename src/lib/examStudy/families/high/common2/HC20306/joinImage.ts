import { conclusionRule } from "../HC20304/conclusionRule";
import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { E, at } from "../../check";
import { expr, tex, read, ratio, signed, wrong, span } from "./kit";
type A = [m: number, j: number, h: number, c: number, t: number, d: number];
const branches = [
  "입력이 커질 때 출력도 커지는 방향",
  "입력이 커질 때 출력이 작아지는 방향",
];
const prompt =
  "실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응 $f$가\n\n$f(x)=\\begin{cases} @ & (x<@) \\\\ @ & (x\\ge @)\\end{cases}$\n\n일 때, $f^{-1}(x)$의 식을 구간별로 구하고 이를 이용하여 $f^{-1}(f(@)@)$의 값을 구하는 과정을 서술하시오.";
function solve(
  m: number,
  j: number,
  h: number,
  c: number,
  t: number,
  d: number,
) {
  const a = c - m * h,
    b = c - j * h;
  const old = t < h ? m : j,
    last = t < h ? j : m;
  const u = old * (t - h) + c,
    y = u + d,
    answer = h + (y - c) / last;
  const errors = [
    h + (y - c) / old,
    h + (u - d - c) / last,
    t,
    y,
    answer - h,
    h + (d - c) / last,
    t + d,
    h + (t + d - c) / last,
    (y + (last === j ? b : a)) / last,
    h + (y - c) * last,
  ];
  return { a, b, old, last, u, y, answer, errors };
}
export const joinImage = spec<A>({
  key: "inverse-across-two-pieces",
  title: "경계점을 넘어가는 역함수의 입력",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  plan: "처음 입력에서 함숫값을 구한 뒤 구간이 나뉘는 점의 함숫값과 비교하여 되짚을 식을 정한다.",
  why: "처음에 대입하는 구간과 마지막에 방정식을 풀어야 하는 구간이 다르다. 두 일차식의 기울기에 따라 치역의 양쪽이 달라진다.",
  concepts: [1, 2],
  pre: [],
  bundle: "정의역과 치역",
  prompt,
  args: [],
  more: {
    domain:
      "기울기의 절댓값은 2 또는 3이며 부호가 같다. 경계점의 좌표의 절댓값은 5 이하이다.",
    when: "처음 식을 계속 쓰거나 입력을 바꿀 양의 부호를 뒤집으면 답이 다르다.",
    branch: branches.join(" / "),
    load: "두 구간의 값 비교와 일차방정식 하나",
    each: (): A[] => [
      [-3, -2, 3, -1, -1, -14],
      [3, 2, 4, -3, 1, 13],
      [-2, -3, 3, 1, 1, -10],
      [3, 2, -3, 4, -2, -8],
    ],
    test: (...g) => {
      const [m, j, h, c, t, d] = g;
      const { a, b, u, y, answer, errors } = solve(...g);
      if (
        m * j <= 0 ||
        m === j ||
        !a ||
        !b ||
        !y ||
        !u ||
        !Number.isInteger(answer) ||
        Math.abs(answer) > 12 ||
        !answer ||
        (answer - h) * (t - h) >= 0 ||
        [h, t, a, b, d, m, j].map(Math.abs).includes(Math.abs(answer)) ||
        Math.sign(y - h) === Math.sign(answer - h)
      )
        return "다른 쪽 입력";
      return wrong(answer, errors);
    },
    same: (m, j, h, c, t, d) => [
      "두구간:" +
        [Math.abs(m), Math.abs(j)].sort().join(":") +
        ":" +
        ratio(t - h, d),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(solve(...g).errors[0]!),
    audit: (...g) => {
      const [m, j, h, c, t, d] = g;
      const { answer, errors, u, y, old } = solve(...g);
      const alt = (answer < h ? m : j) * (answer - h) + c;
      return m * j <= 0 ||
        solve(...g).a + m * h !== c ||
        solve(...g).b + j * h !== c ||
        alt !== y ||
        y !== u + d ||
        Math.abs(errors[0]! - t - d / old) > 1e-8 ||
        errors[2] !== t ||
        wrong(answer, errors)
        ? "오류 재계산"
        : "";
    },
  },
  make(...g) {
    const [m, j, h, c, t, d] = g;
    const { a, b, u, y, answer, last } = solve(...g);
    const i = Number(m < 0),
      op = m < 0 ? ">" : "<",
      back = m < 0 ? "\\le " : "\\ge ";
    const range =
      "$x<" +
      h +
      "$이면 $f(x)" +
      op +
      c +
      "$이고 $x\\ge " +
      h +
      "$이면 $f(x)" +
      back +
      c +
      "$이다.";
    const backExpr = (s: number, d: number) =>
      "\\dfrac{" +
      expr(s > 0 ? 1 : -1, s > 0 ? -d : d) +
      "}{" +
      Math.abs(s) +
      "}";
    const inv =
      "$f^{-1}(x)=\\begin{cases}" +
      backExpr(m, a) +
      " & (x" +
      op +
      c +
      ") \\\\ " +
      backExpr(j, b) +
      " & (x" +
      back +
      c +
      ")\\end{cases}$이다.";
    const first = expr(m, a),
      second = expr(j, b),
      line = answer < h ? first : second,
      constant = answer < h ? a : b;
    return {
      slots: [first, h, second, h, t, signed(d)],
      branch: branches[i]!,
      answer: tex(answer),
      answerError: "결론에 다른 값을 썼다. " + conclusionRule,
      steps: [
        "먼저 역함수에 넣을 값을 구한다.",
        [
          "$" +
            t +
            (t < h ? "<" : "\\ge ") +
            h +
            "$이므로 $f(" +
            t +
            ")=" +
            u +
            "$이고 $f(" +
            t +
            ")" +
            signed(d) +
            "=" +
            y +
            "$이다.",
          "알맞은 식은 골랐으나 대입값을 잘못 계산했다.",
          "해당 직선 위의 점으로 값을 구해도 된다.",
          "옮기는 수의 부호를 바꾸어 $" + (u - d) + "$를 얻었다.",
          undefined,
          { evidence: "역함수의 입력" },
        ],
        "두 직선에서 $x=" +
          h +
          "$일 때의 값은 모두 $" +
          c +
          "$이다. 두 기울기가 모두 " +
          (i ? "음수" : "양수") +
          "이므로 " +
          range,
        [
          "$f(" + h + ")=" + c + "$이다. 각 식을 입력에 대하여 풀면 " + inv,
          "두 식을 풀었으나 범위를 생략하거나 원래 구간을 썼다.",
          "경계에서 두 식의 값이 같으므로 등호를 다른 한쪽에만 붙여도 된다.",
          "역함수의 입력 범위를 처음 구간과 같다고 보았다.",
          undefined,
          { evidence: "구간을 포함한 역함수의 식" },
        ],
        [
          "$" +
            y +
            (y < c ? "<" : ">") +
            c +
            "$이므로 " +
            "$" +
            line +
            "=" +
            y +
            "$을 풀면 $" +
            expr(last, 0) +
            "=" +
            (y - constant) +
            "$이다. 따라서 $x=" +
            answer +
            "$이다.",
          "입력 범위에 맞는 식을 택했으나 계산이 틀렸다.",
          "구한 역함수의 식에 직접 대입하거나 일차방정식을 풀어도 된다. 대입식이 바르면 계산 실수와 따로 본다.",
          "상수항을 반대편에 옮길 때 부호를 그대로 두었다.",
          undefined,
          { evidence: "선택한 일차식으로 풀이" },
        ],
        "따라서 $f^{-1}(" + y + ")=" + answer + "$이다.",
      ],
    };
  },
  check([L, l, R, r, t, D]) {
    const h = read(l!),
      x = read(t!),
      d = read(D!.replace(/^\+/, ""));
    need(h === read(r!) && at(E(L!), "x", h) === at(E(R!), "x", h), "경계");
    const f = (v: number) => at(E(v < h ? L! : R!), "x", v),
      u = f(x);
    const hits = span(-50, 50).filter((v) => f(v) === u + d);
    need(hits.length === 1, "한 해");
    return res(
      n(hits[0]!),
      [eq("f(" + x + ")", u)],
      [eq("f(" + h + ")", f(h))],
      [eq("x", hits[0]!)],
    );
  },
});
