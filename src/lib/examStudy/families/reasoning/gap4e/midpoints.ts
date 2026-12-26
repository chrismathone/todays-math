import {
  fig,
  fit,
  type XY,
  m,
  seg,
  r,
  tri,
  mark,
  proofMark,
  secondMark,
  need,
  numbers,
  checkDrawing,
  type Case,
  type ReasoningFamily,
} from "./shared";

const lead = m`사면체 $${r("ABCD")}$의 모서리 $${seg("AB")}$, $${seg("BD")}$, $${seg("DC")}$, $${seg("CA")}$의 중점을 차례로 $${r("E")}$, $${r("F")}$, $${r("G")}$, $${r("H")}$라 한다.`;
const direct = m`${lead} 사각형 $${r("EFGH")}$가 항상 평행사변형인 이유를 설명하시오. 이 사각형이 마름모라면 반드시 길이가 같은 사면체의 두 모서리를 찾고 그 까닭을 밝히시오. 그 두 모서리의 길이가 같으면 이 사각형이 마름모가 된다는 사실도 증명하시오.`;
const reverse = m`${lead} 모서리 $${seg("AD")}$, $${seg("BC")}$의 중점은 각각 $${r("J")}$, $${r("K")}$이다. 사각형 $${r("EFGH")}$, $${r("EKGJ")}$의 둘레는 각각 $#$, $#$이고 여섯 모서리의 길이의 합은 $#$이다. 두 둘레에 각각 어떤 모서리의 길이가 쓰이는지 밝히고, $${seg("AB")}+${seg("CD")}$의 값을 구하는 과정을 설명하시오.`;
function drawing(two: boolean) {
  const A: XY = [2, 15],
    B: XY = [-10, 0],
    C: XY = [11, 1],
    D: XY = [3, -6];
  const mid = (p: XY, q: XY): XY => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const dash = { dash: "4 3" };
  const pic = fit(
    fig({
      pts: {
        A,
        B,
        C,
        D,
        E: mid(A, B),
        F: mid(B, D),
        G: mid(D, C),
        H: mid(C, A),
        ...(two ? { J: mid(A, D), K: mid(B, C) } : {}),
      },
      names: two ? "ABCDEFGHJK" : "ABCDEFGH",
      segs: [
        "AB",
        "AC",
        "AD",
        "BD",
        "DC",
        ...(two
          ? [["B", "K", dash] as const, ["K", "C", dash] as const]
          : [["B", "C", dash] as const]),
        "EF",
        "GH",
        ["F", "G", dash],
        ["E", "H", dash],
        ...(two
          ? ["EJ", "JG", ["E", "K", dash] as const, ["K", "G", dash] as const]
          : []),
      ],
      sides: {
        A: 90,
        B: 180,
        C: 0,
        D: 270,
        E: 150,
        F: 230,
        G: 315,
        H: 30,
        J: 0,
        K: 0,
      },
      size: two ? 278 : 235,
    }),
  );
  if (!two) return pic;
  const dots = pic.points as Record<string, object>;
  return {
    ...pic,
    points: {
      ...dots,
      J: { ...dots.J, dot: true },
      K: { ...dots.K, dot: true },
    },
    labels: {
      ...(pic.labels as object),
      K: { text: "K", dx: -7, dy: 15 },
      J: { text: "J", dx: 13, dy: -7 },
    },
  };
}
const x = m`${seg("EF")}=${seg("GH")}=\dfrac{${seg("AD")}}{2}`;
const y = m`${seg("FG")}=${seg("HE")}=\dfrac{${seg("BC")}}{2}`;
const one = m`${seg("AD")}+${seg("BC")}`;
const two = m`${seg("AC")}+${seg("BD")}`;
const sides = m`$${tri("ABD")}$, $${tri("ACD")}$에서 두 변의 중점을 이은 선분은 나머지 변과 평행하고 길이는 그 절반이다.`;
const first: Case = {
  branch: "마름모가 될 조건",
  parameters: { midpoints: ["AB", "BD", "DC", "CA"], proof: "양방향" },
  content: direct,
  figureSpec: drawing(false),
  answerError: "마름모가 되려면 여섯 모서리의 길이가 모두 같아야 한다고 썼다.",
  answer: m`평행사변형이고 마름모가 될 조건은 $${seg("AD")}=${seg("BC")}$이다.`,
  steps: [
    sides,
    m`따라서 $${seg("EF")}\parallel${seg("AD")}$, $${seg("GH")}\parallel${seg("AD")}$이고 $${x}$이다.`,
    m`$${seg("EF")}$와 $${seg("GH")}$는 평행하여 같은 평면에 놓이고 길이도 같으므로 사각형 $${r("EFGH")}$는 평행사변형이다.`,
    m`또 $${tri("BDC")}$, $${tri("CAB")}$에서도 두 변의 중점을 이었으므로 $${y}$이다.`,
    m`따라서 $${seg("AD")}=${seg("BC")}$이면 네 변의 길이가 같아 마름모이다.`,
    m`거꾸로 마름모라면 $${seg("EF")}=${seg("FG")}$이므로 그 두 배인 $${seg("AD")}$와 $${seg("BC")}$의 길이도 같다.`,
  ],
  methods: [
    mark(
      m`$${x}$이고 한 쌍의 대변이 평행하여 평행사변형임을 보인다.`,
      "한 쌍의 대변에서 평행과 길이 중 하나만 보였다.",
      "두 쌍의 대변이 각각 평행함을 보여도 이 항목 $2$점이다.",
      "서로 다른 면에 있는 두 선분이 같은 모서리에 평행한 근거를 빠뜨렸다.",
    ),
    proofMark(
      m`$${y}$로 마름모라면 $${seg("AD")}=${seg("BC")}$임을 보이고, 그 역도 증명한다.`,
      "두 모서리는 찾았지만 한쪽 방향만 증명했다.",
      m`$${seg("EF")}$, $${seg("FG")}$를 두 배로 하면 각각 $${seg("AD")}$, $${seg("BC")}$임을 써서 양쪽을 증명해도 이 항목 $2$점이다.`,
      "중점을 찍은 네 모서리의 길이를 같게 놓았다.",
    ),
  ],
};
const second: Case = {
  parameters: { p: 32, q: 30, sum: 89 },
  branch: "두 둘레에서 남은 모서리",
  content: reverse.replace("#", "32").replace("#", "30").replace("#", "89"),
  figureSpec: drawing(true),
  answerError: "구하려는 두 모서리를 더하는 대신 두 사각형의 둘레를 더했다.",
  answer: m`$${seg("AB")}+${seg("CD")}=27$`,
  steps: [
    sides,
    m`따라서 $${x}$이다. $${tri("BDC")}$, $${tri("CAB")}$에서도 $${y}$이다.`,
    m`첫 사각형의 둘레는 $${one}=32$이다.`,
    m`$${tri("ABC")}$, $${tri("ADC")}$에서 $${seg("EK")}=${seg("JG")}=\dfrac{${seg("AC")}}{2}$이다.`,
    m`$${tri("BCD")}$, $${tri("BAD")}$에서 $${seg("KG")}=${seg("JE")}=\dfrac{${seg("BD")}}{2}$이므로 둘째 사각형의 둘레는 $${two}=30$이다.`,
    m`서로 다른 네 모서리를 뺐으므로 남은 두 모서리의 길이의 합은 $${seg("AB")}+${seg("CD")}=89-32-30=27$이다.`,
  ],
  methods: [
    mark(
      m`각 면의 중점 연결로 두 둘레가 $${one}=32$, $${two}=30$임을 보인다.`,
      "한 사각형의 둘레만 근거와 함께 밝혔다.",
      "각 사각형에서 이웃한 두 변의 합을 구해 두 배로 해도 이 항목 $2$점이다.",
      "중점이 찍힌 두 모서리의 길이를 둘레에 더했다.",
    ),
    secondMark(
      m`두 둘레에 쓰인 네 모서리가 겹치지 않음을 확인하고 $89-32-30=27$로 나머지 합을 구한다.`,
      "두 둘레를 모두 구했으나 전체에서 한 둘레만 뺐다.",
      "세 쌍의 합을 미지수로 놓고 합이 $89$인 식을 풀어도 이 항목 $2$점이다.",
      "각 둘레를 다시 반으로 나누어 뺐다.",
    ),
  ],
};
// 각 끝점에 대응하는 두 모서리에서 공통 꼭짓점 이외의 두 점을 읽어 각 둘레에서 쓰인 횟수를 센다.
function used(cycle: string) {
  const edges: Record<string, string> = {
    E: "AB",
    F: "BD",
    G: "DC",
    H: "CA",
    J: "AD",
    K: "BC",
  };
  return [...cycle].map((v, i) => {
    const pair = edges[v]! + edges[cycle[(i + 1) % cycle.length]!]!;
    return [...pair]
      .filter((p) => pair.indexOf(p) === pair.lastIndexOf(p))
      .sort()
      .join("");
  });
}
export const midpoints: ReasoningFamily = {
  id: "reasoning-m2-gap4-solid-midpoints",
  grade: "중2",
  section: "삼각형의 두 변의 중점을 연결한 선분",
  title: "사면체에서 중점을 이은 순서와 마주 보는 모서리",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDEFGHJK",
  insight:
    "중점을 잇는 선분이 어느 면에 놓이는지 살피면 같은 모서리의 절반이 둘레에 두 번씩 들어가는 까닭을 알 수 있다.",
  cases: [first, second],
  solve(c, f) {
    const back = c !== direct;
    const givens = numbers(c, back ? reverse : direct);
    checkDrawing(f, drawing(back));
    const [a, b, u, v] = used("EFGH");
    need(a === u && b === v && a !== b);
    if (!back)
      return m`평행사변형이고 마름모가 될 조건은 $${seg(a!)}=${seg(b!)}$이다.`;
    const pairs = [...used("EFGH"), ...used("EKGJ")];
    const missing = ["AB", "AC", "AD", "BC", "BD", "CD"].filter(
      (e) => !pairs.includes(e),
    );
    need(
      missing.length === 2 &&
        pairs.every((e) => pairs.filter((k) => k === e).length === 2),
    );
    const [p, q, sum] = givens as [number, number, number];
    const left = sum - p - q;
    need(left > 0);
    return `$${missing.map(seg).join("+")}=${left}$`;
  },
  methodEvidence(c) {
    return c === direct ? [[x], [y]] : [[one, two], ["89-32-30=27"]];
  },
};
