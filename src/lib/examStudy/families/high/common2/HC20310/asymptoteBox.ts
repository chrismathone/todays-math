/** 10-11 가로와 세로의 길이는 각각 양수이다. 임의의 점을 다뤄야 일정함이 증명된다. */
import { res, eq, n } from "../../check";
import { spec, type Marked } from "../../spec";
import { scrub } from "../HC20119/kit";
import { general, normal, minusText, readGeneral, shape } from "./kit";

type Args = [p: number, q: number, k: number, side: number];
const CASES: Args[] = [
  [2, 3, 38, 1],
  [-4, 2, 58, -1],
  [3, -4, -52, 1],
  [-3, -2, -56, -1],
];
const BRANCH = ["세로 점근선의 오른쪽", "세로 점근선의 왼쪽"] as const;
const seg = (s: string) => `\\overline{\\mathrm{${s}}}`;
const stem =
  "유리함수 $y=@$의 그래프에서 두 점근선의 교점을 $\\mathrm{C}$라 하자. ";
const tail =
  "임의의 점 $\\mathrm{P}$에서 $y$축에 평행한 점근선과 $x$축에 평행한 점근선에 내린 수선의 발을 각각 $\\mathrm{H}$, $\\mathrm{K}$라 하자. 직사각형 $\\mathrm{CHPK}$의 넓이가 점 $\\mathrm{P}$를 어떻게 잡아도 일정함을 보이고 그 넓이를 구하는 과정을 서술하시오.";
function bad(p: number, q: number, k: number, side: number) {
  const b = k - p * q;
  if (!p || !q || !k || Math.abs(side) !== 1) return "두 변 조건";
  const area = Math.abs(k);
  const slips = [
    Math.abs(b),
    Math.abs(b - p * q),
    Math.abs(p * q),
    area / 2,
    2 * area,
    Math.abs(q),
  ];
  if (slips.includes(area)) return "원점이나 분자의 상수항도 같은 넓이";
  return false;
}
export const asymptoteBox = spec<Args>({
  key: "asymptote-box",
  format: "서술형",
  difficulty: "응용",
  title: "점근선에 내린 두 수선과 직사각형의 넓이",
  ability: "reasoning",
  plan: "두 점근선까지의 거리를 한 문자로 나타내고 곱에서 그 문자가 없어지는 까닭을 보인다.",
  why: "점의 위치에 따라 좌표 차의 부호를 결정하여 두 길이의 곱이 일정함을 설명해야 한다.",
  concepts: [1, 3, 5],
  pre: [],
  bundle: "가지의 위치",
  prompt: ["오른쪽", "왼쪽"].map(
    (side) =>
      stem + `이 그래프에서 점 $\\mathrm{C}$보다 ${side}에 있는 ` + tail,
  ),
  args: [],
  more: {
    domain:
      "두 점근선의 상수는 절댓값 4 이하이고 두 좌표 차의 곱의 절댓값은 38 이상 58 이하인 정수이다.",
    when: "중심을 원점으로 보거나 분자의 상수항을 쓰거나 삼각형의 넓이를 구하면 답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 양의 길이 · 문자 소거 · 일정함의 근거",
    count: 4,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_p, _q, k) => [shape(k)],
    drop: (p, q, k) => `$${Math.abs(k - p * q)}$`,
    audit(...g): false | string {
      const row = asymptoteBox.make(...g),
        { a, b, c, d } = readGeneral(String(row.slots[0]));
      const area = Math.abs(b * c - a * d) / (c * c);
      return (
        (area !== Math.abs(g[2]) ||
          area === Math.abs(b) ||
          area / 2 === area ||
          -d / c === d / c) &&
        "분자 또는 부호 오류"
      );
    },
  },
  make(p, q, k, side) {
    if (bad(p, q, k, side)) throw Error("두 거리");
    const right = side > 0,
      above = k * side > 0,
      z = Math.abs(k),
      b = k - p * q;
    const x = right ? minusText("t", p) : `${p}-t`;
    const y = above ? minusText("u", q) : `${q}-u`;
    const alt = "그래프 위의 임의의 점에 대하여 ";
    const m1: Marked = [
      `식을 고쳐 쓰면 $y=${normal(p, q, k)}$이다. 두 점근선은 $x=${p}$, $y=${q}$이다.`,
      "식은 바르게 고쳤으나 점근선 하나를 빠뜨렸거나 두 점근선만 구했다.",
      "분모의 근과 일차항의 계수의 비를 구하고 나머지를 따로 계산해도 된다.",
      `분모의 상수항을 그대로 읽어 세로 점근선을 $x=${-p}$로 보았다.`,
      undefined,
      { evidence: "두 점근선과 남는 분자" },
    ];
    const m2: Marked = [
      `$t${right ? ">" : "<"}${p}$이므로 $u${above ? ">" : "<"}${q}$이다. 두 변의 길이는 $${seg("PH")}=${x}$, $${seg("PK")}=${y}$이다.`,
      "한 길이만 구했거나 두 거리를 구하고 부호의 근거를 빠뜨렸다.",
      alt +
        "두 좌표 차의 절댓값을 거리로 써도 된다. 앞의 오류는 다시 깎지 않는다.",
      `점근선까지의 거리 대신 좌표축까지의 거리 $|t|$, $|u|$를 썼다.`,
      undefined,
      { evidence: "두 길이와 부호의 근거" },
    ];
    const m3: Marked = [
      `$${y}=\\dfrac{${z}}{${x}}$이므로 $${seg("PH")}\\times ${seg("PK")}=(${x})\\times\\dfrac{${z}}{${x}}=${z}$이다.`,
      "두 변을 곱했으나 식을 정리하지 못했거나 한 점에서만 확인했다.",
      "좌표 차의 곱에 절댓값을 씌워 일정함을 보여도 된다. 앞의 오류는 다시 깎지 않는다.",
      `두 변의 곱을 반으로 나누어 $${z / 2}$로 썼다.`,
      undefined,
      { evidence: "임의의 점에서 길이의 곱 계산" },
    ];
    return scrub({
      branch: BRANCH[right ? 0 : 1],
      form: right ? 0 : 1,
      slots: [general(q, b, 1, -p)],
      answer: `$${z}$`,
      answerError:
        "넓이와 둘레를 혼동했다. 앞에서 감점한 수치 오류만 이어졌고 그 값으로 마지막 계산이 바르면 결론 $1$점, 답만 쓴 경우는 정답일 때만 $1$점이다.",
      steps: [
        `점 $\\mathrm{P}$의 좌표를 $(t,u)$로 놓는다.`,
        m1,
        m2,
        m3,
        `이 값은 $t$에 관계없이 일정하므로 구하는 넓이는 $${z}$이다.`,
      ],
    });
  },
  check(s) {
    const { a, b, c, d } = readGeneral(s[0]!);
    // (cx+d)y=ax+b를 전개하고 두 점근선과의 좌표 차를 곱한다.
    const z = (b * c - a * d) / (c * c);
    return res(
      n(Math.abs(z)),
      [eq("x", -d / c), eq("y", a / c)],
      [a / c, -d / c],
      [Math.abs(z)],
    );
  },
});
