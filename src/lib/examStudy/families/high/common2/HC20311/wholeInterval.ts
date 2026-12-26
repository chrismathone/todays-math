/** 11-7 분모의 부호가 일정한 곳에서 일차식의 부호를 검사한다. */
import { need, res, poly } from "../../check";
import { spec, type Marked } from "../../spec";
import { linear, plusText, minusText, readLinear, ratio } from "./kit";
const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.";
type Args = [
  form: number,
  p: number,
  q: number,
  b: number,
  l: number,
  h: number,
];
const CASES: Args[] = [
  [0, -2, 6, 4, 0, 0],
  [1, -5, -2, 0, 0, 0],
  [2, 5, 2, -4, -2, 3],
  [3, 6, 1, 6, -3, 4],
];
const BRANCH = ["반직선에서 두 계수", "닫힌구간에서 두 끝"] as const;
const pair = (a: number, b: number) => `$${a}$, $${b}$`;
function solve(
  f: number,
  p: number,
  q: number,
  b: number,
  l: number,
  h: number,
) {
  const c = b + p * q,
    strict = f === 2;
  const lo = f === 0 ? -b / p : f === 1 ? -p * q : q - c / h,
    hi = f < 2 ? q : q - c / l;
  const a = lo + Number(strict),
    z = hi - Number(strict);
  const slips = [
    pair(z, a),
    pair(lo + Number(!strict), hi - Number(!strict)),
    pair(q, a),
    pair(-z, -a),
  ];
  if (f > 1)
    slips.push(pair(q + c / l + Number(strict), q + c / h - Number(strict)));
  else slips.push(pair(-lo, hi), pair(lo, hi - 1), pair(lo + 1, hi));
  return { a, z, lo, hi, c, slips };
}
function bad(...g: Args) {
  const [f, p, q, , l, h] = g;
  const { lo, hi, a, z, slips } = solve(...g);
  if (!q || !p || (f < 2 ? p >= 0 : !(l < 0 && h > 0 && h < p)))
    return "분모의 부호";
  if (![lo, hi].every(Number.isInteger) || a >= z) return "정수 범위";
  if (slips.includes(pair(a, z))) return "경계 포함 오류";
  return false;
}
const ask =
  "일 때, 조건을 만족시키는 정수 $m$의 최솟값과 최댓값을 차례로 구하는 과정을 서술하시오.";
const ranged = "$@\\le x\\le @$인 모든 실수 $x$에 대하여 $f(x)";
const start = "함수 $f(x)=@$가 ";
export const wholeInterval = spec<Args>({
  key: "whole-interval",
  format: "서술형",
  difficulty: "심화하",
  title: "구간 전체에서 부등식을 만족시키는 계수",
  ability: "reasoning",
  plan: "부등식을 일차식의 부호로 바꾸고 모든 입력에 대한 조건을 구한다.",
  why: "입력의 범위에 따라 두 끝을 볼지 계수와 상수항을 볼지 정하고 등호를 판정한다.",
  concepts: [1],
  pre: [],
  bundle: "정의역의 제한",
  prompt: [
    "$x>@$인 모든 실수 $x$에 대하여 $f(x)<@$",
    "$x>@$인 모든 실수 $x$에 대하여 $f(x)>m$",
    ranged + "<@$",
    ranged + "\\le @$",
  ].map((t) => start + t + ask),
  args: [],
  more: {
    domain:
      "분모의 근보다 크거나 작은 쪽에서만 비교한다. 계수의 양 끝은 정수이다.",
    when: "입력의 한 끝만 보거나 부등호에서 등호를 잘못 처리하면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "분모의 부호 · 전체 입력 · 경계",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => [
      `h2f11:edges:${solve(...g).hi - solve(...g).lo}:${g[0] < 2 ? "반직선" : "구간"}:${g[0] === 2}`,
    ],
    audit(...g): false | string {
      const r = wholeInterval.make(...g);
      const v = independent(r.slots.map(String), g[0]);
      return (
        (v.answer !== r.answer ||
          solve(...g).slips.includes(String(v.answer))) &&
        "원래 분수식으로 경계를 확인한다."
      );
    },
    drop: (...g) => solve(...g).slips[1]!,
  },
  make(...g) {
    if (bad(...g)) throw Error("구간 판정");
    const [f, p, q, b, l, h] = g,
      { lo, hi, c, a, z } = solve(...g);
    const num = f === 1 ? `${q}x+m` : plusText("mx", b),
      den = minusText("x", p);
    const half = f < 2,
      strict = f === 2,
      cmp = strict ? ">" : "\\ge ",
      upper = strict ? "<" : "\\le ";
    const u = `${q}-m`,
      v = f === 0 ? linear(-p, -b, "m") : plusText("m", p * q);
    const sign = `(${minusText("m", q)})x+${c}`;
    const line = `(${u})t+${v}>0`;
    const m1: Marked = [
      half
        ? `$t=${den}$으로 놓으면 $t>0$이다. 분모를 곱하고 $x=${minusText("t", -p)}$을 대입하면 $${line}$이다.`
        : `구간에서 $${den}<0$이다. 양변에 분모를 곱하면 부등호의 방향이 바뀌므로 $${sign}${cmp}0$이다.`,
      "분모의 부호를 확인했으나 식을 정리하는 데 실수가 있다.",
      "두 식의 차를 먼저 구하고 분모의 부호를 밝혀도 된다.",
      half
        ? "어떤 양수 하나에 대해서만 확인했다."
        : "음의 분모를 곱하면서 부등호를 그대로 두었다.",
      undefined,
      { evidence: "분모의 부호와 일차부등식" },
    ];
    const m2: Marked = [
      half
        ? `$t$의 계수가 음수이면 충분히 큰 $t$에서, 상수항이 음수이면 $0$에 충분히 가까운 양수 $t$에서 좌변이 음수이다. 따라서 $${u}\\ge 0$, $${v}\\ge 0$이어야 한다.`
        : `좌변은 $x$에 관하여 일차식 또는 상수이다. 양 끝에서 조건을 만족하면 그 사이에서도 성립하므로 $${linear(l, c - l * q, "m")}${cmp}0$, $${linear(h, c - h * q, "m")}${cmp}0$이 필요충분하다.`,
      "한 조건만 얻거나 두 조건의 근거가 빠졌다.",
      (half
        ? "어느 한 조건을 어길 때 반례를 각각 골라도 된다."
        : "기울기의 부호에 따라 작은 쪽을 골라도 된다.") + carry,
      half
        ? "계수와 상수항이 모두 양수여야 한다고 보았다."
        : "양 끝 중 한 곳만 확인했다.",
      undefined,
      { evidence: "구간 전체의 조건과 근거" },
    ];
    const m3: Marked = [
      half
        ? `두 조건을 풀면 $${lo}\\le m\\le ${hi}$이다. 이때 계수와 상수항이 동시에 $0$은 아니므로 모든 $t>0$에서 좌변은 양수이다.`
        : strict
          ? `두 조건을 풀면 $${lo}${upper}m${upper}${hi}$이다. 이 범위의 정수는 $${a}\\le m\\le ${z}$를 만족한다.`
          : `두 조건을 함께 만족하는 정수는 $${a}$부터 $${z}$까지다.`,
      "두 조건 중 한쪽만 풀었거나 경계에서 등호를 잘못 처리했다.",
      (half
        ? "양 끝값을 원래 식에 넣어도 된다."
        : "조건을 만족하는 정수를 모두 써도 된다.") + carry,
      half
        ? `상수항을 반드시 양수로 보아 최솟값을 $${a + 1}$로 썼다.`
        : `두 끝의 등호를 잘못 보아 최솟값을 $${strict ? lo : lo + 1}$로 썼다.`,
      undefined,
      { evidence: "경계의 포함과 정수 범위" },
    ];
    return {
      branch: BRANCH[half ? 0 : 1],
      form: f,
      slots: [ratio(num, den), ...(half ? (f ? [p] : [p, q]) : [l, h, q])],
      answer: pair(a, z),
      answerError: "최댓값부터 썼다. " + conclusion,
      steps: [
        "주어진 범위의 모든 $x$에서 부등식이 성립할 조건을 구한다.",
        m1,
        m2,
        m3,
        `따라서 최솟값은 $${a}$이고 최댓값은 $${z}$이다.`,
      ],
    };
  },
  check: independent,
});
function independent(s: readonly string[], f: number) {
  const [, top, bot] = s[0]!.match(/^\\dfrac\{([^}]+)\}\{([^}]+)\}$/)!;
  const [, d] = readLinear(bot!),
    u = Number(s[1]),
    v = Number(s[2]);
  const keep: number[] = [];
  const w0 = f < 2 ? 0 : Number(s[3]);
  const b0 = f === 1 ? 0 : readLinear(top!.replace("m", "1"))[1];
  const signs =
    f < 2
      ? [
          poly([-1, f === 1 ? readLinear(top!.replace("+m", ""))[0] : v], "m"),
          poly(
            f === 1
              ? [1, -d * readLinear(top!.replace("+m", ""))[0]]
              : [d, -b0],
            "m",
          ),
        ]
      : [poly([u, b0 - w0 * (u + d)], "m"), poly([v, b0 - w0 * (v + d)], "m")];
  for (let m = -32; m <= 32; m++) {
    const [a, b] = readLinear(top!.replace("m", String(m)).replace("+-", "-"));
    if (f < 2) {
      need(u === -d, "반직선");
      const w = f ? m : v;
      const A = a - w,
        B = b - w * d;
      if (
        (f ? A >= 0 : A <= 0) &&
        (f ? A * u + B >= 0 : A * u + B <= 0) &&
        (A || B)
      )
        keep.push(m);
    } else {
      const y = (x: number) => (a * x + b) / (x + d);
      const high = Math.max(y(u), y(v));
      if (f === 2 ? high < Number(s[3]) : high <= Number(s[3])) keep.push(m);
    }
  }
  need(keep.length >= 2 && keep[0]! > -32 && keep.at(-1)! < 32, "정수의 양 끝");
  return res(pair(keep[0]!, keep.at(-1)!), [0], signs, [
    keep[0]!,
    keep.at(-1)!,
  ]);
}
