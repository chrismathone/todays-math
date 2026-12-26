import {
  m,
  r,
  seg,
  ang,
  tri,
  mark,
  secondMark,
  diagonals,
  checkDrawing,
  numbers,
  need,
  type Case,
  type ReasoningFamily,
} from "./shared";

const lead = m`마름모 $${r("ABCD")}$의 두 대각선 $${seg("AC")}$, $${seg("BD")}$의 교점을 $${r("O")}$라 하자.`;
const prove = m`${lead} 대각선이 서로 수직이라는 성질을 쓰지 않고, 교점에서 생기는 두 각의 크기를 비교하여 $${ang("AOB")}$가 직각인 까닭을 설명하시오.`;
const correct = m`${lead} $${ang("ABC")}=#^{\circ}$이다. 유나는 “두 대각선이 서로를 이등분하므로 $${seg("AO")}=${seg("BO")}$이다. 따라서 $${ang("BAO")}=${ang("ABO")}$이다.”라고 썼다. 처음 잘못된 등식을 바로잡고, 두 대각선이 수직인 까닭을 삼각형의 합동으로 밝힌 뒤 $${ang("ABO")}$의 크기를 구하는 과정을 설명하시오.`;
const same = m`$${seg("AO")}=${seg("CO")}$`;
const right = m`$${ang("AOB")}=90^{\circ}$`;
function item(fix: boolean): Case {
  return {
    parameters: fix ? { B: 68 } : { given: "마름모" },
    branch: fix ? "서로 다른 두 대각선의 반쪽" : "교점의 각 증명",
    content: fix ? correct.replace("#", "68") : prove,
    figureSpec: diagonals(fix ? Math.tan((34 * Math.PI) / 180) : 1.65, 1),
    answerError: fix
      ? "바로잡은 등식 없이 각의 크기만 썼다."
      : "교점의 각 대신 마름모 꼭짓점의 각을 직각이라고 썼다.",
    answer: fix
      ? m`$${seg("AO")}=${seg("CO")}$, $${seg("BO")}=${seg("DO")}$, $${ang("ABO")}=34^{\circ}$`
      : right,
    steps: [
      m`마름모는 평행사변형이므로 두 대각선이 서로를 이등분한다. 따라서 ${same}이고 $${seg("BO")}=${seg("DO")}$이다.`,
      fix
        ? m`길이가 같은 것은 한 대각선의 두 부분이므로 서로 다른 대각선에서 가져온 $${seg("AO")}=${seg("BO")}$부터 근거가 없다.`
        : m`마름모의 네 변의 길이가 같으므로 $${seg("AB")}=${seg("CB")}$이다.`,
      m`${fix ? "마름모에서 $" + seg("AB") + "=" + seg("CB") + "$이고 " : ""}$${seg("BO")}$는 공통이므로 $${tri("AOB")}$와 $${tri("COB")}$는 세 쌍의 변의 길이가 각각 같아 합동이다.`,
      m`따라서 $${ang("AOB")}=${ang("COB")}$이다. 두 각은 한 직선 위에서 합이 $180^{\circ}$이다.`,
      m`그러므로 ${right}이고 두 대각선은 수직이다.`,
      ...(fix
        ? [
            m`같은 합동에서 $${ang("ABO")}=${ang("CBO")}$이므로 $${ang("ABO")}=68^{\circ}\div2=34^{\circ}$이다.`,
          ]
        : []),
    ],
    methods: [
      mark(
        fix
          ? m`$${seg("AO")}=${seg("BO")}$를 $${seg("AO")}=${seg("CO")}$, $${seg("BO")}=${seg("DO")}$로 고치고 세 쌍의 변을 짝지어 합동을 보인다.`
          : m`$${seg("AO")}=${seg("CO")}$, $${seg("AB")}=${seg("CB")}$와 공통변 $${seg("BO")}$로 합동을 보인다.`,
        fix
          ? "같은 대각선끼리 짝은 지었으나 합동의 근거가 부족하다."
          : "이등분으로 같은 두 길이를 찾았으나 합동 조건을 완성하지 못했다.",
        "다른 대각선을 공통변으로 잡고 세 쌍의 변을 비교해도 만점이다.",
        "교점에서 네 꼭짓점까지의 거리가 모두 같다고 했다.",
      ),
      secondMark(
        m`합동인 두 삼각형의 대응각이 평각을 나누므로 ${right}임을 보인다.${fix ? " 대응하는 두 각으로 $" + ang("ABO") + "=34^{\\circ}$임을 밝힌다." : ""}`,
        fix
          ? "직각까지 보였으나 구하려는 각과 같은 각을 짚지 못했다."
          : "같은 두 각을 찾았으나 두 각의 합에 대한 설명이 빠졌다.",
        fix
          ? "나머지 꼭짓점의 각을 구한 뒤 직각삼각형의 두 예각을 이용해도 만점이다."
          : "교점 둘레의 네 각이 모두 같고 합이 한 바퀴임을 보여도 만점이다.",
        "맞꼭지각이 같다는 것만으로 수직이라고 했다.",
      ),
    ],
  };
}
export const rightAngle: ReasoningFamily = {
  id: "reasoning-m2-gap4-rhombus-right",
  grade: "중2",
  section: "직사각형, 마름모, 정사각형",
  title: "마름모의 대각선이 나눈 평각으로 직각 증명하기",
  difficulty: "응용",
  directSelectionOnly: true,
  geometryPoints: "ABCDO",
  insight:
    "한 대각선의 두 반쪽을 비교하고 다른 대각선의 반쪽을 공통변으로 잡으면 크기가 같은 두 각이 평각을 이룬다.",
  cases: [item(false), item(true)],
  solve(c, f) {
    const fix = c !== prove;
    const [b] = numbers(c, fix ? correct : prove);
    if (fix) need(b! > 0 && b! < 180);
    checkDrawing(f, diagonals(fix ? Math.tan((b! * Math.PI) / 360) : 1.65, 1));
    // 같은 거리만큼 떨어진 두 점 A, C의 수직이등분선 위에 B, D가 함께 있다.
    const { A, B, C, D, O } = f!.points as Record<
      string,
      { x: number; y: number }
    >;
    for (const p of [B, D])
      need(
        Math.abs(
          Math.hypot(A.x - p.x, A.y - p.y) - Math.hypot(C.x - p.x, C.y - p.y),
        ) < 0.001,
      );
    const angle = (p: typeof B, q: typeof B, s: typeof B) =>
      Math.round(
        (Math.acos(
          Math.cos(
            Math.atan2(p.y - q.y, p.x - q.x) - Math.atan2(s.y - q.y, s.x - q.x),
          ),
        ) *
          180) /
          Math.PI,
      );
    if (!fix) return m`$${ang("AOB")}=${angle(A, O, B)}^{\circ}$`;
    need(angle(A, B, C) === b && Math.abs(A.x - O.x) !== Math.abs(B.y - O.y));
    return m`$${seg("AO")}=${seg("CO")}$, $${seg("BO")}=${seg("DO")}$, $${ang("ABO")}=${angle(A, B, O)}^{\circ}$`;
  },
  methodEvidence(c) {
    return [
      [m`${seg("AO")}=${seg("CO")}`],
      [m`${ang("AOB")}=90^{\circ}`, ...(c === prove ? [] : [m`34^{\circ}`])],
    ];
  },
};
