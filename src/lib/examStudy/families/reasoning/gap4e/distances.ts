import {
  fig,
  fit,
  m,
  seg,
  r,
  square,
  frac,
  numbers,
  need,
  checkDrawing,
  mark,
  secondMark,
  type XY,
  type Case,
  type ReasoningFamily,
} from "./shared";
const lead = m`마름모 $${r("ABCD")}$의 두 대각선 $${seg("AC")}$, $${seg("BD")}$의 길이는 각각 $#$, $#$이다.`;
const heights = m`내부의 점 $${r("P")}$에서 네 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CD")}$, $${seg("DA")}$에 내린 수선의 발을 각각 $${r("E")}$, $${r("F")}$, $${r("G")}$, $${r("H")}$라 한다.`;
const sum = m`${seg("PE")}+${seg("PF")}+${seg("PG")}+${seg("PH")}`;
const move = m`${lead} ${heights} 네 수선의 발이 모두 각 변 위에 있도록 점 $${r("P")}$를 움직일 때 $${sum}$의 값이 변하지 않는 이유를 밝히고, 그 값을 구하는 과정을 설명하시오.`;
const converse = m`평행사변형 $${r("ABCD")}$가 있다. ${heights} 한 학생이 “네 수선의 발이 각 변 위에 있도록 내부에서 점 $${r("P")}$를 어디로 옮겨도 $${sum}$의 값이 일정하면 반드시 마름모이다.”라고 했다. 두 대각선의 길이가 모두 $#$이고 한 변의 길이가 $#$인 직사각형을 검토하시오. 네 거리의 합이 일정한 이유와 그 값을 밝히고, 이를 근거로 주장이 옳은지 설명하시오.`;
function drawing(a: number, b: number, box: boolean) {
  const A: XY = [0, 0],
    B: XY = [box ? a : Math.hypot(a, b), 0];
  const D: XY = box
    ? [0, b]
    : [(a * a - b * b) / Math.hypot(a, b), (2 * a * b) / Math.hypot(a, b)];
  const C: XY = [B[0] + D[0], D[1]];
  const P: XY = [C[0] / 2 - (box ? 1 : 0.8), C[1] / 2 + 0.65];
  function foot(u: XY, v: XY): XY {
    const x = v[0] - u[0],
      y = v[1] - u[1];
    const k = ((P[0] - u[0]) * x + (P[1] - u[1]) * y) / (x * x + y * y);
    need(k > 0 && k < 1);
    return [u[0] + k * x, u[1] + k * y];
  }
  const pic = fit(
    fig({
      pts: {
        A,
        B,
        C,
        D,
        P,
        E: foot(A, B),
        F: foot(B, C),
        G: foot(C, D),
        H: foot(D, A),
      },
      names: "ABCDEFGHP",
      segs: [
        "AE",
        "EB",
        "BF",
        "FC",
        "CG",
        "GD",
        "DH",
        "HA",
        "PE",
        "PF",
        "PG",
        "PH",
      ],
      rights: [
        ["P", "E", "B"],
        ["P", "F", "C"],
        ["P", "G", "D"],
        ["P", "H", "A"],
      ],
      sides: {
        A: 225,
        B: 315,
        C: 45,
        D: 135,
        E: 270,
        F: 0,
        G: 90,
        H: 180,
        P: 45,
      },
      size: 232,
    }),
  );
  return {
    ...pic,
    labels: {
      ...(pic.labels as object),
      P: { text: "P", dx: box ? 12 : 19, dy: -13 },
    },
  };
}
const pair = m`${seg("PE")}+${seg("PG")}`;
const pair2 = m`${seg("PF")}+${seg("PH")}`;
const first: Case = {
  branch: "마름모에서 움직이는 점",
  parameters: { ac: 24, bd: 10 },
  content: move.replace("#", "24").replace("#", "10"),
  figureSpec: drawing(12, 5, false),
  answerError: "마름모의 높이 하나만 답했다.",
  answer: m`$${sum}=\dfrac{240}{13}$`,
  steps: [
    m`두 대각선은 서로 수직이등분하므로 교점에서 꼭짓점까지의 길이는 각각 $12$, $5$이다.`,
    m`피타고라스 정리에 의하여 $${seg("AB")}^2=12^2+5^2=169$이고 길이는 양수이므로 $${seg("AB")}=13$이다.`,
    m`마름모의 넓이는 $24\times10\div2=120$이다.`,
    m`$${r("P")}$와 네 꼭짓점을 이으면 밑변의 길이가 모두 $13$인 삼각형 네 개가 된다. 이때 각 높이는 차례로 $${seg("PE")}$, $${seg("PF")}$, $${seg("PG")}$, $${seg("PH")}$이다.`,
    m`네 높이의 합을 $s$라 하면 넓이의 합은 $\dfrac{13s}{2}=120$이다.`,
    m`한 변의 길이와 넓이는 변하지 않으므로 네 발이 모두 변 위에 있는 동안 $s=\dfrac{240}{13}$으로 일정하다.`,
  ],
  methods: [
    mark(
      m`피타고라스 정리로 $${seg("AB")}=13$을 구하고 넓이 $120$ 또는 교점에서 변까지의 거리 $h$를 구한다. 각 $1$점이다.`,
      "한 변을 구하는 근거와 넓이나 높이를 구하는 근거 가운데 하나만 썼다.",
      m`교점에서 내린 높이 $h$에 대해 $13h=12\times5$로 $h=\dfrac{60}{13}$을 얻어도 이 항목 $2$점이다.`,
      "대각선을 절반으로 나누지 않았다.",
    ),
    secondMark(
      m`합이 일정한 까닭을 $\dfrac{13s}{2}=120$으로 보이고 값을 구한다.`,
      "네 높이와 넓이의 관계 또는 마주 보는 두 쌍의 거리 관계만 보였다.",
      m`두 쌍에서 각각의 합이 항상 $2h$임을 보이면 $1$점, $4h$까지 구하면 이 항목 $2$점이다.`,
      "네 수선의 길이가 각각 일정하다고 했다.",
    ),
  ],
};
const second: Case = {
  branch: "거리의 합이 일정한 직사각형",
  parameters: { diagonal: 29, side: 20 },
  content: converse.replace("#", "29").replace("#", "20"),
  figureSpec: drawing(20, 21, true),
  answerError: "네 거리의 합을 구하고도 학생의 주장이 옳은지 판단하지 않았다.",
  answer: "네 거리의 합은 $41$이고 주장은 틀렸다.",
  steps: [
    "길이가 주어진 변에 이웃한 변의 길이를 $x$라 한다.",
    "피타고라스 정리에 의하여 $x^2=29^2-20^2=441$이다.",
    "길이는 양수이므로 $x=21$이다. 이웃한 두 변의 길이가 다르므로 마름모가 아니다.",
    m`$${seg("AB")}=20$으로 잡으면 $${seg("BC")}=21$이다. 마주 보는 두 변에 내린 두 수선은 한 직선 위에서 그 두 변 사이를 채우므로 $${pair}=21$, $${pair2}=20$이다.`,
    "두 합은 각각 평행선 사이의 거리라서 점을 옮겨도 변하지 않는다.",
    "따라서 합은 항상 $21+20=41$이지만 이 직사각형은 마름모가 아니므로 주장은 틀렸다.",
  ],
  methods: [
    mark(
      "피타고라스 정리로 $x=21$을 찾아 이웃한 변의 길이가 다름을 보인다.",
      "다른 변의 제곱까지만 구했다.",
      "가로와 세로가 $20$, $21$인 직사각형의 대각선이 $29$임을 확인해도 이 항목 $2$점이다.",
      "대각선끼리 같으면 이웃한 두 변도 같다고 했다.",
    ),
    secondMark(
      "평행선 사이의 두 거리로 $21+20=41$이 일정함을 보이고 반례로 주장을 반박한다.",
      "한 쌍의 수선의 길이의 합만 옳게 설명했다.",
      "직사각형을 가로와 세로에 평행한 선으로 나누어 두 방향의 길이를 더해도 이 항목 $2$점이다.",
      "두 쌍의 평행선 사이 거리가 서로 같아야만 합이 일정하다고 했다.",
    ),
  ],
};
// 그림의 한 변을 단위로 재어 서로 다른 두 내부점에서 네 직선까지의 거리를 대조한다.
function read(c: string, f: Record<string, unknown> | undefined) {
  const box = c.includes("직사각형");
  const [u, v] = numbers(c, box ? converse : move) as [number, number];
  need(u > v);
  if (box) need(2 * v * v !== u * u);
  const b = box ? square(u * u - v * v) : v / 2;
  checkDrawing(f, drawing(box ? v : u / 2, b, box));
  const { A, B, C, D, P } = f!.points as Record<
    string,
    { x: number; y: number }
  >;
  const points = [A, B, C, D];
  const length = (p: typeof A, q: typeof A) => Math.hypot(p.x - q.x, p.y - q.y);
  const scale = (box ? v : u) / length(A, box ? B : C);
  const side = Math.round(length(A, B) * scale);
  need(Math.abs(side - length(A, B) * scale) < 0.001);
  function total(p: typeof A) {
    return (
      points.reduce((s, t, i) => {
        const z = points[(i + 1) % 4]!;
        return (
          s +
          Math.abs((t.x - p.x) * (z.y - p.y) - (t.y - p.y) * (z.x - p.x)) /
            length(t, z)
        );
      }, 0) * scale
    );
  }
  const center = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };
  const numerator = Math.round(total(P) * side);
  need(
    Math.abs(total(center) * side - numerator) < 0.01 &&
      Math.abs(total(P) * side - numerator) < 0.01,
  );
  return { box, side, b, value: frac(numerator, side) };
}
export const distances: ReasoningFamily = {
  id: "reasoning-m2-gap4-distance-sum",
  grade: "중2",
  section: "피타고라스 정리의 활용",
  title: "내부에서 잰 네 거리의 합과 마름모의 조건",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDEFGHP",
  insight:
    "마름모에서는 같은 길이의 밑변을 이용하여 높이의 합을 구한다. 직사각형에서도 마주 보는 변 사이의 거리는 점의 위치에 영향을 받지 않는다.",
  cases: [first, second],
  solve(c, f) {
    const { box, value } = read(c, f);
    return box
      ? `네 거리의 합은 $${value}$이고 주장은 틀렸다.`
      : m`$${sum}=${value}$`;
  },
  methodEvidence(c, f) {
    const { box, side, b, value } = read(c, f);
    return box
      ? [[`x=${b}`], [`${b}+${side}=${value}`]]
      : [[m`${seg("AB")}=${side}`], [m`\dfrac{${side}s}{2}=120`]];
  },
};
