/**
 * 4-24 평행사변형의 두 무게중심과 넓이 (심화하 · 단답형 · 그림 없음). 설계 §4(원 #23).
 *
 * 두 가지를 읽어야 한다 — ① 평행사변형 ABCD 에서 삼각형 ABD, BCD 의 무게중심 G, H 는 대각선 AC 위에 있고 AC 를
 * 삼등분한다(대각선 BD 의 중점이 AC 의 중점이고, 무게중심은 중선을 2:1 로 내분한다) ② 그래서 삼각형 BGH 는 삼각형 ABC 와
 * 높이가 같고 밑변이 ⅓ 이므로 넓이가 ⅓ 이다. 변 AB 는 x축에 평행하게 두어 삼각형 ABC 의 넓이는 밑변과 높이로 구한다.
 * 갈래: 넓이가 자연수 / 분수.
 *
 * 흔한 오류(모두 정답과 다르게 거른다 — 단답형이라 정답의 배수도 오답이다): 평행사변형의 넓이의 ⅓ · 삼각형 ABC 의 넓이의 ½
 * · 점 D 를 A + B − C 로 잘못 짝지음.
 *
 * 같은 수: 세 꼭짓점의 모양(평행이동 · 대칭 · x↔y).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, areaOf, ft, mix, seg, shapeKey, wr, xy, type Pt } from "./kit";

const KEY = "parallelogram-area";
/** A(ax, ay), B(bx, ay), C(cx, cy) — 변 AB 가 x축에 평행 */
type Args = [ax: number, ay: number, bx: number, cx: number, cy: number];

const parts = (...[ax, ay, bx, cx, cy]: Args) => {
  const A: Pt = [ax, ay];
  const B: Pt = [bx, ay];
  const C: Pt = [cx, cy];
  const D: Pt = [ax + cx - bx, ay + cy - ay];
  const G: Pt = [(A[0] + B[0] + D[0]) / 3, (A[1] + B[1] + D[1]) / 3];
  const H: Pt = [(B[0] + C[0] + D[0]) / 3, (B[1] + C[1] + D[1]) / 3];
  const w = Math.abs(bx - ax);
  const h = Math.abs(cy - ay);
  const S = (w * h) / 2;
  return { A, B, C, D, G, H, w, h, S, T: S / 3 };
};
function bad(...x: Args): string | false {
  const [ax, ay, bx, cx, cy] = x;
  const { D, w, h, T } = parts(...x);
  return (
    ((w === 0 || h === 0) && "넓이가 0 이다") ||
    ([ax, ay, bx, cx, cy, ...D].some((v) => v === 0) && "좌표에 0 이 있다") ||
    ((cx === ax || cx === bx) && "꼭짓점 C 가 A 나 B 의 바로 위에 있다") ||
    (D.some((v) => Math.abs(v) > 9) && "꼭짓점 D 가 멀다") ||
    (T > 20 && "넓이가 크다") ||
    (Math.abs(w - h) === 0 && "밑변과 높이가 같다")
  );
}
const branchOf = (...x: Args) =>
  Number.isInteger(parts(...x).T) ? "넓이가 자연수" : "넓이가 분수";
const R = [-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const ax of R)
    for (const ay of R)
      for (const bx of R)
        for (const cx of R) for (const cy of R) out.push([ax, ay, bx, cx, cy]);
  return out;
}
const keyOf = (...x: Args) => {
  const { A, B, C } = parts(...x);
  return `pgram:${shapeKey([A, B, C])}`;
};

export const parallelogramArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "평행사변형의 두 무게중심과 넓이",
  ability: "reasoning",
  plan: "삼각형 ABD, BCD 의 무게중심이 대각선 AC 를 삼등분함을 보이고, 삼각형 BGH 의 넓이가 삼각형 ABC 의 넓이의 ⅓ 임을 써서 구한다.",
  why: "두 무게중심이 대각선 AC 위에 있다는 것과, 같은 높이에서 밑변이 ⅓ 이라 넓이도 ⅓ 이라는 것을 함께 읽어야 한다.",
  concepts: [2],
  pre: ["h2-01-03-c3"],
  idle: {
    slots: [4],
    why: "꼭짓점 C 의 x좌표는 평행사변형의 모양을 정하지만, 변 AB 가 x축에 평행하므로 넓이는 밑변과 높이(C 의 y좌표)로만 정해진다.",
  },
  prompt: `평행사변형 $${P("ABCD")}$의 세 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$이다. 두 삼각형 $${P("ABD")}$, $${P("BCD")}$의 무게중심을 각각 $${P("G")}$, $${P("H")}$라 할 때, 삼각형 $${P("BGH")}$의 넓이를 구하시오.`,
  args: [],
  more: {
    domain:
      "꼭짓점의 좌표는 0 이 아닌 -7 ~ 7 의 정수, 변 AB 는 x축에 평행하고 꼭짓점 D 는 절댓값 9 이하",
    when: "넓이가 0 이 아니고 20 이하이며, 꼭짓점 C 가 A, B 의 바로 위에 있지 않고 밑변과 높이가 다르다.",
    branch: "넓이가 자연수 / 분수",
    load: "넓이 20 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit(...x) {
      // 다른 길: 세 점 B, G, H 의 넓이를 좌표로 바로 잰다.
      const { B, G, H, T, A, C } = parts(...x);
      if (Math.abs(areaOf(B, G, H) - T) > 1e-9)
        return "세 점으로 잰 넓이가 다르다";
      // G, H 가 대각선 AC 를 삼등분한다
      const third: Pt = [(2 * A[0] + C[0]) / 3, (2 * A[1] + C[1]) / 3];
      if (Math.abs(third[0] - G[0]) > 1e-9 || Math.abs(third[1] - G[1]) > 1e-9)
        return "G 가 AC 를 삼등분하지 않는다";
      return false;
    },
  },
  make(...x) {
    const [ax, ay, bx, cx, cy] = x;
    const { D, G, H, w, h, S, T } = parts(...x);
    return {
      branch: branchOf(...x),
      slots: [ax, ay, bx, ay, cx, cy],
      answer: `$${ft(T)}$`,
      steps: [
        `평행사변형의 두 대각선은 서로를 이등분하므로 대각선 $${seg("BD")}$의 중점은 대각선 $${seg("AC")}$의 중점 $${P("M")}$이다. 그래서 $${P("D")}(${ax}+${wr(cx)}-${wr(bx)}, ${ay}+${wr(cy)}-${wr(ay)})$, 곧 $${P("D")}${xy(D[0], D[1])}$이다.`,
        `$${seg("AM")}$은 삼각형 $${P("ABD")}$의 중선이므로 무게중심 $${P("G")}${xy(G[0], G[1])}$는 $${seg("AM")}$을 $2:1$로 내분하고, 같은 까닭으로 $${P("H")}${xy(H[0], H[1])}$는 $${seg("CM")}$을 $2:1$로 내분한다. 그래서 두 점 $${P("G")}$, $${P("H")}$는 대각선 $${seg("AC")}$를 삼등분한다.`,
        `삼각형 $${P("BGH")}$와 삼각형 $${P("ABC")}$는 꼭짓점 $${P("B")}$에서 직선 $${P("AC")}$까지의 높이가 같고 밑변 $${seg("GH")}$는 $${seg("AC")}$의 $\\dfrac{1}{3}$이다.`,
        `변 $${seg("AB")}$는 $x$축에 평행하고 그 길이는 $${w}$, 높이는 $|${cy}-${wr(ay)}|=${h}$이므로 삼각형 $${P("ABC")}$의 넓이는 $\\dfrac{1}{2}\\times ${w}\\times ${h}=${ft(S)}$이다.`,
        `따라서 삼각형 $${P("BGH")}$의 넓이는 $${ft(S)}\\times \\dfrac{1}{3}=${ft(T)}$이다.`,
      ],
    };
  },
  check(slots) {
    const [ax, ay, bx, by, cx, cy] = slots.map(int);
    // 다른 길: D 를 짝지어 두 무게중심을 구하고, 세 점 B, G, H 로 이루어진 삼각형의 넓이를 신발끈 식으로 잰다(9 배 해서 정수로).
    const D: Pt = [ax + cx - bx, ay + cy - by];
    const G9: Pt = [3 * (ax + bx + D[0]), 3 * (ay + by + D[1])];
    const H9: Pt = [3 * (bx + cx + D[0]), 3 * (by + cy + D[1])];
    const B9: Pt = [9 * bx, 9 * by];
    const twice81 = Math.abs(
      (G9[0] - B9[0]) * (H9[1] - B9[1]) - (G9[1] - B9[1]) * (H9[0] - B9[0]),
    );
    need(twice81 > 0, "넓이가 0 입니다.");
    const area = twice81 / 162;
    const abc2 = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    return res(`$${ft(area)}$`, [n(abc2, 2)]);
  },
});
