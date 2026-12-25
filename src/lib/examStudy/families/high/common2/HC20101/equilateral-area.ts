/**
 * 1-20 정삼각형의 넓이(꼭짓점 둘이 주어짐) (응용 · 객관식 · 그림 없음). 설계 §1 #20.
 * 재검토 14: 거리 공식 한 번과 넓이 공식 한 번으로 끝나고 꼭짓점이 두 곳인 것이 답을 가르지 않아 심화하에서 응용으로 내렸다.
 *
 * 판단 둘: ① 세 번째 꼭짓점을 구하지 않아도 정삼각형의 한 변은 두 점 사이의 거리이다 — 세 번째 꼭짓점이 두 경우여도 넓이는
 * 같다. ② 한 변이 a 인 정삼각형의 넓이 √3/4·a² 에 거리의 제곱을 넣는다(근호를 풀지 않고 AB² 를 그대로).
 * 갈래: 밑변이 축에 나란함 · 비스듬함(좌표의 부호가 같음 / 다른 좌표가 있음). 넓이를 묻는다(둘레는 1-1 의 거리를 세 배 한
 * 것이라 묻지 않는다).
 *
 * 같은 수: 열쇠는 밑변의 두 좌표의 차의 비(`keyOf`). 1-11(정삼각형의 꼭짓점)의 열쇠와는 묻는 것이 달라 함께 쓰지 않는다.
 * 보기(흔한 오류): 넓이를 √3/2·a² · a²/2(높이를 a 로) · √3/4·a(제곱을 빠뜨림) · √3/4·AB²에서 AB² 대신 두 차의 합의 제곱.
 */
import { int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type Wrong } from "../../spec";
import { P, gcd, rootParts, rt, wr } from "./kit";

const KEY = "equilateral-area";
/** A(x1, y1), B(x2, y2) */
type Args = [x1: number, y1: number, x2: number, y2: number];
/** 축에 나란한 밑변은 하나만 두므로(재검토 4) 비스듬한 밑변을 좌표의 부호로 가른다(음수를 빼는 자리) */
const BRANCH = [
  "밑변이 축에 나란함",
  "밑변이 비스듬함 — 두 점의 좌표의 부호가 같음",
  "밑변이 비스듬함 — 부호가 다른 좌표가 있음",
];
/** 바꾼 62 (AB²=53) · 63 (AB²=65) 만 변의 길이 상한 52 를 넘긴다 */
const WIDE = new Set(["1,-1,8,-3", "-2,-3,-1,5"]);

/** p/q·√r 의 글 — r 은 제곱 인수가 없게, 분수는 약분 */
function frac(p: number, q: number, r: number) {
  const [c, s] = r === 1 ? [1, 1] : rootParts(r);
  let [num, den] = [p * c, q];
  const g = gcd(Math.abs(num), den) || 1;
  [num, den] = [num / g, den / g];
  const root = s === 1 ? "" : `\\sqrt{${s}}`;
  const top = `${num === 1 && root ? "" : num}${root}`;
  return den === 1 ? top : `\\dfrac{${top}}{${den}}`;
}
/** 값(수치) */
const fv = (p: number, q: number, r: number) => (p / q) * Math.sqrt(r);
const branchOf = (...x: Args) => {
  const [x1, y1, x2, y2] = x;
  if (x1 === x2 || y1 === y2) return 0;
  return x1 * x2 < 0 || y1 * y2 < 0 ? 2 : 1;
};
function slips(...x: Args) {
  const [x1, y1, x2, y2] = x;
  const N = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const S = (Math.abs(x2 - x1) + Math.abs(y2 - y1)) ** 2;
  const out: { p: number; q: number; r: number; why: string }[] = [
    {
      p: N,
      q: 2,
      r: 3,
      why: `넓이를 $\\dfrac{\\sqrt{3}}{2}a^2$으로 보아 $\\dfrac{\\sqrt{3}}{2}\\times ${N}$을 구했다.`,
    },
    {
      p: N,
      q: 2,
      r: 1,
      why: `높이를 한 변의 길이와 같게 보아 $\\dfrac{1}{2}\\times ${N}$을 구했다.`,
    },
    {
      p: 1,
      q: 4,
      r: 3 * N,
      why: `$a^2$ 대신 $a=${rt(N)}$을 넣어 $\\dfrac{\\sqrt{3}}{4}\\times ${rt(N)}$을 구했다.`,
    },
  ];
  if (x1 !== x2 && y1 !== y2)
    out.push({
      p: S,
      q: 4,
      r: 3,
      why: `$\\overline{${P("AB")}}^2$ 대신 좌표의 차의 절댓값의 합의 제곱 $${S}$을 넣었다.`,
    });
  else
    out.push({
      p: N,
      q: 1,
      r: 3,
      why: `넓이를 $\\sqrt{3}a^2$으로 보아 $\\sqrt{3}\\times ${N}$을 구했다.`,
    });
  return out;
}
/**
 * 같은 수(재검토 3 · 4): 평행이동 · 배수 · 뒤집기 · x↔y 맞바꿈을 지우면 밑변의 두 좌표의 차의 비가 남는다.
 * 축에 나란한 밑변(0:1)은 하나.
 */
const keyOf = (...x: Args) => {
  const [x1, y1, x2, y2] = x;
  const [u, v] = [Math.abs(x2 - x1), Math.abs(y2 - y1)];
  const g = gcd(u, v) || 1;
  const [p, q] = [u / g, v / g].sort((a, b) => a - b);
  return `eqarea:${p}:${q}`;
};

export const equilateralArea = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "꼭짓점 둘이 주어진 정삼각형의 넓이",
  ability: "calculation",
  plan: "정삼각형의 한 변의 길이는 두 점 사이의 거리이므로 AB² 를 구하고, 넓이 √3/4·a² 에 a²=AB² 를 넣는다.",
  why: "세 번째 꼭짓점이 두 곳이어도 넓이가 같다는 판단과, 한 변의 길이로 정삼각형의 넓이를 구하는 판단이 이어진다.",
  concepts: [1],
  pre: [],
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 삼각형 $${P("ABC")}$가 정삼각형일 때, 삼각형 $${P("ABC")}$의 넓이는?`,
  args: [],
  more: {
    domain: "두 점의 좌표는 -6 ~ 6 의 정수",
    when: "AB² 가 제곱수가 아니거나(근호가 남는 변) 비스듬한 밑변이다. 보기 다섯의 값이 서로 다르다.",
    branch: BRANCH.join(" / "),
    load: "AB² 는 8 이상 52 이하",
    // 재검토 HC20101c-2: 59 · 62 · 63 은 다른 문항을 45도 돌린 것과 같아 두 좌표의 차를 (1, 6) · (7, -2) · (1, 8)로 바꾸었다
    // (62 는 앞 판처럼 두 점의 좌표의 부호가 같게 (2, 7) 을 맞바꾼 비로). 정답 번호는 고른 차례로 정해지므로 앞 판이 고른
    // 차례를 그대로 적는다 — 축에 나란한 것 하나, 부호가 다른 것 다섯, 부호가 같은 것 넷의 차례로 갈래를 돌아 고른다.
    each: () => [
      [-6, 3, -6, 6],
      [-1, 4, 3, 1],
      [3, -5, 6, -4],
      [1, 4, 2, -1],
      [1, 1, 2, 5],
      [-2, -1, -1, 5],
      [-4, 6, -2, 1],
      [-1, -1, 4, -5],
      [1, -1, 8, -3],
      [-2, -3, -1, 5],
    ],
    test: (...x) => {
      const [x1, y1, x2, y2] = x;
      const N = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      const vals = [
        fv(N, 4, 3),
        ...slips(...x).map((s) => fv(s.p, s.q, s.r)),
      ].map((v) => v.toFixed(9));
      return (
        ((N < 8 || N > (WIDE.has(x.join()) ? 65 : 52)) &&
          "변의 길이가 맞지 않다") ||
        (x1 === x2 && y1 === y2 && "두 점이 같다") ||
        (new Set(vals).size !== vals.length && "보기의 값이 겹친다") ||
        // 밑변이 축 위인데 다른 끝이 원점이면 «0에서 뺌»이 나온다
        ((x1 === 0 && y1 === 0) || (x2 === 0 && y2 === 0)
          ? "끝점이 원점"
          : false) ||
        (branchOf(...x) === 0 &&
          !((y1 === y2 && y1 === 0) || (x1 === x2 && x1 === 0)) &&
          [x1, y1, x2, y2].includes(0) &&
          "축에 나란한데 끝점이 축 위") ||
        (branchOf(...x) !== 0 &&
          [x1, y1, x2, y2].includes(0) &&
          "비스듬한데 끝점이 축 위") ||
        (x2 < x1 && "두 점의 차례")
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit: (...x) => {
      // 다른 길: 세 번째 꼭짓점 C 를 구해 신발끈으로 넓이를 잰다
      const [x1, y1, x2, y2] = x;
      const [d, e] = [x2 - x1, y2 - y1];
      const cx = x1 + d / 2 - (Math.sqrt(3) / 2) * e;
      const cy = y1 + e / 2 + (Math.sqrt(3) / 2) * d;
      const area = Math.abs(d * (cy - y1) - e * (cx - x1)) / 2;
      const N = d * d + e * e;
      return Math.abs(area - fv(N, 4, 3)) < 1e-9
        ? false
        : "넓이가 다른 길로 잰 값과 다르다";
    },
  },
  make(...x) {
    const [x1, y1, x2, y2] = x;
    const N = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    const nsq = (a: number, b: number) =>
      a === b ? "" : b === 0 ? `${wr(a)}^2` : `(${a}-${wr(b)})^2`;
    const ab2 = [nsq(x2, x1), nsq(y2, y1)].filter(Boolean).join("+");
    const wrong: Wrong[] = slips(...x).map((s) => [
      `$${frac(s.p, s.q, s.r)}$`,
      s.why,
    ]);
    return aim(
      {
        branch: BRANCH[branchOf(...x)]!,
        slots: [x1, y1, x2, y2],
        answer: `$${frac(N, 4, 3)}$`,
        steps: [
          `삼각형 $${P("ABC")}$가 정삼각형이므로 한 변의 길이는 $\\overline{${P("AB")}}$이다. 점 $${P("C")}$가 선분 $${P("AB")}$의 어느 쪽에 있어도 한 변의 길이는 같으므로 넓이도 같다.`,
          `$\\overline{${P("AB")}}^2=${ab2}=${N}$이다.`,
          `한 변의 길이가 $a$인 정삼각형의 넓이는 $\\dfrac{\\sqrt{3}}{4}a^2$이다.`,
          `$a^2=${N}$을 넣으면 넓이는 $\\dfrac{\\sqrt{3}}{4}\\times ${N}=${frac(N, 4, 3)}$이다.`,
          `따라서 삼각형 $${P("ABC")}$의 넓이는 $${frac(N, 4, 3)}$이다.`,
        ],
        wrong,
      },
      seat([...x]),
    );
  },
  check(slots) {
    const [x1, y1, x2, y2] = slots.map(int);
    need(x1 !== x2 || y1 !== y2, "두 점이 같습니다.");
    // 넓이는 AB² 로만 정해진다(세 번째 꼭짓점으로 잰 다른 길은 audit 에 있다)
    const N = (x2! - x1!) ** 2 + (y2! - y1!) ** 2;
    return res(`$${frac(N, 4, 3)}$`, [N]);
  },
});
