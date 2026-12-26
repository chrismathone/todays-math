/** 10-4 두 점근선으로 나뉜 네 부분에서 그래프의 위치 판단. */
import { need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { general, minusText, normal, readGeneral, shape } from "./kit";

type Args = [side: number, p: number, q: number, k: number];
const CASES: Args[] = [
  [0, 2, 3, 1],
  [1, -5, 3, -13],
  [0, 4, -5, -14],
  [1, -5, 4, -16],
  [0, 7, -3, 17],
  [1, -5, -3, 9],
];
const BRANCH = ["오른쪽에서 높이 판단", "아래쪽에서 좌우 판단"] as const;
const WHY = [
  "$y$축과 평행한 점근선의 방정식에서 상수의 부호를 바꾸었다.",
  "$x$축과 평행한 점근선의 방정식에서 상수의 부호를 바꾸었다.",
  "두 점근선은 바르게 구했으나 두 가지의 위치를 반대로 보았다.",
  "두 점근선의 방정식에서 두 상수의 자리를 바꾸었다.",
];
const option = (p: number, q: number, k: number) =>
  `$y=${general(q, k - p * q, 1, -p)}$`;
function choices(p: number, q: number, k: number) {
  return [
    option(-p, q, k),
    option(p, -q, k),
    option(p, q, -k),
    option(q, p, k),
  ];
}
function bad(_side: number, p: number, q: number, k: number) {
  if (
    !p ||
    !q ||
    !k ||
    Math.abs(p) === Math.abs(q) ||
    Math.abs(p * q) === Math.abs(k)
  )
    return "점근선이나 보기가 겹침";
  if (CASES.filter(([, x, y, z]) => z * (z - x * y) < 0).length < 5)
    return "분자의 상수항과 남는 분자의 부호가 다른 문항이 다섯 미만";
  const rows = [option(p, q, k), ...choices(p, q, k)];
  if (new Set(rows).size !== 5) return "중복 보기";
  return false;
}
export const locateBranch = spec<Args>({
  key: "locate-branch",
  format: "객관식",
  difficulty: "기본",
  title: "점근선과 그래프의 위치로 식 고르기",
  ability: "calculation",
  plan: "두 점근선의 교점을 기준으로 두 좌표의 차를 곱한 값의 부호를 결정한다.",
  why: "두 점근선을 확인하고 그래프가 놓인 부분으로 분자의 부호를 찾는다.",
  concepts: [1, 3],
  pre: [],
  bundle: "가지의 위치",
  prompt: [
    "그래프의 두 점근선이 $x=@$, $y=@$이고 $x>@$인 부분에서 $@$인 유리함수는?",
    "그래프의 두 점근선이 $x=@$, $y=@$이고 $y<@$인 부분에서 $@$인 유리함수는?",
  ],
  args: [],
  more: {
    domain:
      "두 점근선의 상수는 절댓값 7 이하, 두 좌표 차의 곱은 절댓값 17 이하의 정수이다.",
    when: "좌표를 바꾸거나 부호를 달리하면 조건에 어긋난다. 점근선이 같은 두 보기의 가지는 서로 다른 부분에 놓인다.",
    branch: BRANCH.join(" / "),
    load: "두 직선과 좌표의 대소",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_s, _p, _q, k) => [shape(k)],
    drop: (_s, p, q, k) => option(p, q, -k),
    audit(...g): false | string {
      const row = locateBranch.make(...g),
        data = row.slots.map(String);
      const reports = [row.answer, ...row.wrong!.map((x) => String(x[0]))].map(
        (t) => read(data, g[0], t),
      );
      return (
        reports.some(
          (v, i) => v !== i - 1 || (i > 0 && row.wrong![i - 1]![1] !== WHY[v]),
        ) && "보기의 점근선이나 가지의 위치가 다르다"
      );
    },
  },
  make(side, p, q, k) {
    if (bad(side, p, q, k)) throw Error("보기를 확인한다.");
    const wrong: Wrong[] = choices(p, q, k).map((t, i) => [t, WHY[i]!]);
    const sign = k > 0 ? ">" : "<";
    const last = side ? `x${k > 0 ? "<" : ">"}${p}` : `y${sign}${q}`;
    const x = minusText("x", p),
      y = minusText("y", q);
    return {
      form: side,
      branch: BRANCH[side]!,
      slots: [p, q, side ? q : p, last],
      wrong,
      answer: option(p, q, k),
      steps: [
        `두 점근선이 $x=${p}$, $y=${q}$이므로 함수의 식을 $y=\\dfrac{a}{${x}}${q > 0 ? "+" : ""}${q}$ $(a\\ne 0)$으로 놓는다.`,
        `$${side ? "y<" + q : "x>" + p}$인 부분에서 $${last}$이므로 $a=(${x})(${y})${sign}0$이다.`,
        `보기에서 두 점근선이 주어진 두 직선인 식은 $y=${normal(p, q, k)}$, $y=${normal(p, q, -k)}$이다.`,
        `따라서 $a=${k}$인 $${option(p, q, k).slice(1, -1)}$이다.`,
      ],
    };
  },
  check(s, form, options) {
    const keep = options.filter((t) => read(s, form, t) === -1);
    need(keep.length === 1, "그래프를 하나로 정할 수 없다.");
    return res(keep[0]!, [Number(s[0]), Number(s[1])]);
  },
});
// 각 보기를 읽어 분모의 근과 계수의 비를 확인한 뒤 시험점에서 어느 영역에 속하는지 판별한다.
function read(s: readonly string[], form: number, t: string) {
  const p = Number(s[0]),
    q = Number(s[1]);
  const m = /^([xy])([<>])(-?\d+)$/.exec(s[3]!.trim());
  need(
    Number(s[2]) === (form ? q : p) &&
      !!m &&
      m![1] === (form ? "x" : "y") &&
      Number(m![3]) === (form ? p : q),
    "영역 조건",
  );
  const { a, b, c, d } = readGeneral(t.replace(/\$/g, "").replace(/^y=/, ""));
  const h = -d / c,
    v = a / c;
  const x = h + 1;
  const above = (a * x + b) / (c * x + d) > v;
  const expected = form ? m![2] === "<" : m![2] === ">";
  if (h === p && v === q) return above === expected ? -1 : 2;
  if (above !== expected) return 9;
  if (h === -p && v === q) return 0;
  if (h === p && v === -q) return 1;
  return h === q && v === p ? 3 : 9;
}
