/** 14-7 고정점과 다른 근이 끝점에 닿을 때와 같은 점에 겹칠 때를 나누어 확인한다. */
import { need, res } from "../../check";
import { spec, type Marked } from "../../spec";
import { linear, readLinear, minusText, plusText, ratio } from "../HC20311/kit";
const carry = " 앞의 오류는 다시 깎지 않는다.";
const conclusion =
  "앞에서 감점한 계산 실수, 겹침이나 경계 판정 오류, 누락만 이어지고 그 결과를 바르게 정리하면 결론 $1$점이다. 답만 쓰면 정답일 때만 $1$점이다.";

type Args = [
  cut: number,
  p: number,
  q: number,
  a: number,
  d: number,
  h: number,
];
const CASES: Args[] = [
  [0, -1, -3, 12, 6, 0],
  [1, -2, 5, -36, 6, 12],
];
const BRANCH = [
  "근호의 끝을 포함하는 가지 전체",
  "끝점 하나를 뺀 유한 구간",
] as const;
const range = (f: number, u: number, v: number, z: number) =>
  f ? `$${u}<m\\le ${v}$, $m\\ne ${z}$` : `$0<m\\le ${u}$, $m\\ne ${z}$`;
function solve(
  f: number,
  p: number,
  q: number,
  a: number,
  d: number,
  h: number,
) {
  const fixed = p + (d * d) / a,
    end = p + (h * h) / a,
    height = q + d;
  const u = a / d,
    v = a / (d + h),
    z = a / (2 * d);
  const answer = range(f, u, v, z);
  const slips = [
    f ? `$${u}\\le m\\le ${v}$, $m\\ne ${z}$` : `$0<m<${u}$, $m\\ne ${z}$`,
    f ? `$${u}<m\\le ${v}$` : `$0<m\\le ${u}$`,
    f ? `$${u}<m<0$, $m\\ne ${z}$` : `$m\\le ${u}$, $m\\ne ${z}$`,
    range(f, u, v, -z),
    range(f, -u, -v, z),
  ];
  return { fixed, end, height, u, v, z, answer, slips };
}
function bad(...g: Args) {
  const [f, p, q, a, d, h] = g,
    { fixed, end, height, u, v, z, slips, answer } = solve(...g);
  if (
    !p ||
    !q ||
    !a ||
    !fixed ||
    !height ||
    d <= 0 ||
    (f ? a >= 0 || h <= d : a <= 0 || h)
  )
    return "두 교점의 위치";
  if (![fixed, end, u, v, z].every(Number.isInteger) || slips.includes(answer))
    return "끝과 중복 처리";
  return false;
}
const intro = "함수 $f(x)=@$의 그래프와 직선 $@=m(@)$이 ";
const ask =
  "서로 다른 두 점에서 만나도록 하는 실수 $m$의 값의 범위를 구하는 과정을 서술하시오.";
export const rotatingLine = spec<Args>({
  key: "rotating-line",
  format: "서술형",
  difficulty: "심화하",
  title: "주어진 점에서 기울기를 바꿀 때 다른 한 교점의 위치",
  ability: "reasoning",
  plan: "근호의 값을 새 문자로 놓아 항상 생기는 근과 다른 근을 분리한 뒤 서로 다른 점인지 확인한다.",
  why: "항상 지나는 점을 찾고 남은 값의 허용 범위와 중복을 각각 검사한다.",
  concepts: [3],
  pre: [],
  bundle: "교점의 위치",
  prompt: [intro + ask, intro + "$@\\le x<@$인 부분에서 " + ask],
  args: [],
  more: {
    domain:
      "근호 안은 일차식이다. 고정점은 끝점과 다르고 범위를 정하는 기울기는 정수이다.",
    when: "한 점에서 겹치는 기울기와 근호의 끝에 해당하는 기울기는 서로 다르다. 구간을 제한하면 고정점은 그 안에 있다.",
    branch: BRANCH.join(" / "),
    load: "고정점 · 다른 한 점의 구간 · 경계 포함",
    count: 2,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (f, _p, _q, a, d, h) => [
      `h2f14:pivot:${Math.abs(a) / d}:${f ? h / d : 0}`,
    ],
    drop: (...g) => solve(...g).slips[0]!,
    audit(...g): false | string {
      const r = rotatingLine.make(...g),
        c = independent(r.slots.map(String), g[0]);
      return (
        (r.answer !== c.answer ||
          solve(...g).slips.includes(String(c.answer))) &&
        "실제 두 점을 대조한다."
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("고정점을 지나는 직선");
    const [f, p, q, a, d, h] = g,
      { fixed, end, height, u, v, z, answer } = solve(...g);
    const rad = `\\sqrt{${linear(a, -a * p)}}`,
      dx = minusText("x", fixed);
    const at = (w: number) => minusText("t", w);

    const m1: Marked = [
      `직선의 식은 $${at(d)}=m(${dx})$이다. $${dx}=${ratio(f ? `${d * d}-t^{2}` : `t^{2}-${d * d}`, String(Math.abs(a)))}$를 넣으면 $(${at(d)})(m(t+${d})${a > 0 ? "-" : "+"}${Math.abs(a)})=0$이다.`,
      "그래프의 한 점을 직선에 넣었으나 전개나 인수분해에서 실수가 있다.",
      "두 식을 빼서 구간 안의 고정된 점을 먼저 찾아도 된다.",
      "분모나 인수를 지우면서 한 교점을 잃었다.",
      undefined,
      { evidence: "교점 조건과 고정된 근" },
    ];
    const m2: Marked = [
      `$t=${d}$에서 $x=${fixed}$, $y=${height}$이므로 이 점은 항상 교점이다. 다른 교점은 $m=${(a < 0 ? "-" : "") + ratio(String(Math.abs(a)), `t+${d}`)}$에서 정한다. $t=${d}$이면 $m=${z}$이므로 이 기울기에서는 같은 점만 얻는다.`,
      "다른 교점의 식은 세웠으나 고정점과 겹치는 경우를 빠뜨렸다.",
      "교점의 이차식이 중근일 조건을 따져도 된다." + carry,
      "같은 근을 두 번 세어 교점도 두 개라고 보았다.",
      undefined,
      { evidence: "다른 교점과 겹치는 경우" },
    ];
    const m3: Marked = [
      f
        ? `$${d}<t+${d}\\le ${h + d}$에서 $${u}<m\\le ${v}$이다. $m=${u}$이면 $t=0$으로 $x=${p}$가 빠지고 $m=${v}$이면 $t=${h}$로 $x=${end}$이 들어간다.`
        : `$t+${d}\\ge ${d}$이므로 $0<m\\le ${u}$이다. $m=${u}$이면 $t=0$으로 $x=${p}$에서 만나므로 포함한다. $m=0$에서는 $t=${d}$만 남는다.`,
      "방향은 옳지만 한 경계의 포함 여부나 그 근거가 빠졌다.",
      "다른 교점의 가로좌표를 직접 비교해도 된다." + carry,
      f
        ? "열린 쪽의 끝에서 만나는 점도 포함했다."
        : "기울기가 $0$인 직선도 둘째 교점을 가진다고 보았다.",
      undefined,
      { evidence: "끝점의 포함 여부와 기울기 범위" },
    ];
    return {
      branch: BRANCH[f]!,
      form: f,
      slots: [
        plusText(rad, q),
        minusText("y", height),
        dx,
        ...(f ? [end, p] : []),
      ],
      answer,
      answerError: "겹치는 기울기를 제외하지 않았다. " + conclusion,
      steps: [
        `$t=${rad}$로 놓으면 $y=${plusText("t", q)}$이고 $${f ? `0<t\\le ${h}` : "t\\ge 0"}$이다.`,
        m1,
        m2,
        m3,
        `따라서 구하는 범위는 ${answer}이다.`,
      ],
    };
  },
  check: independent,
});
function independent(s: readonly string[], f: number) {
  const [, p, q] = s[0]!.match(/^\\sqrt\{([^}]+)\}([+-]\d+)$/)!;
  const [a, b] = readLinear(p!),
    [j, k] = readLinear(s[1]!.replace("y", "x")),
    [u, v] = readLinear(s[2]!);
  const X = -v,
    Y = -k,
    h = Number(q);
  need(j === 1 && u === 1 && a * X + b === (Y - h) ** 2 && Y > h, "고정점");
  const endpoint = -b / a;
  if (f)
    need(
      Number(s[4]) === endpoint && Number(s[3]) < X && X < endpoint,
      "열린 끝",
    );
  // 직선 위의 두 가로좌표에서 세로좌표의 차를 계산한다.
  const secant = (x: number) => (Math.sqrt(a * x + b) + h - Y) / (x - X);
  const p0 = secant(endpoint),
    p1 = f ? secant(Number(s[3])) : 0;
  const tangent = a / (2 * (Y - h));
  need(
    Number.isInteger(tangent) && Number.isInteger(p0) && Number.isInteger(p1),
    "기울기의 경계",
  );
  return res(
    range(f, p0, p1, tangent),
    [0],
    [X, Y, tangent],
    [endpoint, p0, p1],
  );
}
