import {
  m,
  r,
  seg,
  ang,
  tri,
  mark,
  proofMark,
  secondMark,
  diagonals,
  checkDrawing,
  numbers,
  need,
  type Case,
  type ReasoningFamily,
} from "./shared";

const lead = m`마름모 $${r("ABCD")}$의 두 대각선 $${seg("AC")}$, $${seg("BD")}$의 교점을 $${r("O")}$라 하자.`;
const prove = m`${lead} 두 대각선이 서로 수직이라는 성질을 쓰지 않고, $${ang("AOB")}$가 직각인 까닭을 설명하시오.`;
const correct = m`${lead} $${ang("ABC")}=#^{\circ}$이다. 유나는 “두 대각선이 서로를 이등분하므로 $${seg("AO")}=${seg("BO")}$이다. 따라서 $${ang("BAO")}=${ang("ABO")}$이다.”라고 썼다. 처음 틀린 등식을 바로잡으시오. 유나의 말대로 $${seg("AO")}=${seg("BO")}$라면 $${ang("ABC")}$는 몇 도가 되어야 하는지 삼각형의 합동을 이용하여 설명하고, 실제 $${ang("ABO")}$의 크기를 구하시오.`;
const same = m`$${seg("AO")}=${seg("CO")}$`;
const corrected = m`${same}, $${seg("BO")}=${seg("DO")}$`;
const right = m`$${ang("AOB")}=90^{\circ}$`;
const halves = m`${ang("ABO")}=${ang("CBO")}`;
const squareAngle = m`${ang("ABC")}=90^{\circ}`;
const bisect = m`마름모는 평행사변형이므로 두 대각선은 서로를 이등분한다.`;
const congruent = m`마름모에서 $${seg("AB")}=${seg("CB")}$이다. $${seg("BO")}$가 공통이므로 $${tri("AOB")}$와 $${tri("COB")}$는 세 쌍의 변의 길이가 각각 같아 합동이다.`;
const proof: Case = {
  parameters: { given: "마름모", goal: "AOB 직각 증명" },
  branch: "교점의 각 증명",
  content: prove,
  figureSpec: diagonals(1.65, 1),
  answerError:
    "교점의 각 대신 마름모의 꼭짓점에서 생기는 각을 직각이라고 썼다.",
  answer: right,
  steps: [
    bisect,
    m`따라서 ${same}이다.`,
    congruent,
    m`따라서 $${ang("AOB")}=${ang("COB")}$이다. 두 각은 평각을 이루므로 합이 $180^{\circ}$이다.`,
    m`같은 두 각의 합이 $180^{\circ}$이므로 ${right}이다.`,
  ],
  methods: [
    mark(
      m`$${seg("AO")}=${seg("CO")}$, $${seg("AB")}=${seg("CB")}$와 공통변 $${seg("BO")}$로 합동을 보인다.`,
      "세 쌍의 변 중 두 쌍만 근거를 들어 짝지었다.",
      m`$${r("B")}$, $${r("D")}$가 모두 $${seg("AC")}$의 수직이등분선 위에 있음을 보여도 이 항목 $2$점이다.`,
      "교점에서 네 꼭짓점까지의 거리가 모두 같다고 했다.",
    ),
    proofMark(
      m`합동으로 크기가 같은 두 각이 평각을 나누므로 ${right}임을 보인다.`,
      "같은 두 각을 찾았으나 그 합에 대한 설명이 빠졌다.",
      m`$${seg("BD")}$가 수직이등분선 위에 있으므로 직각임을 보여도 이 항목 $2$점이다.`,
      "맞꼭지각의 크기가 같다는 것만으로 직각이라고 했다.",
    ),
  ],
};
const correction: Case = {
  parameters: { B: 68, claim: "AO=BO" },
  branch: "잘못된 등식이 성립하는 각과 실제 각",
  content: correct.replace("#", "68"),
  figureSpec: diagonals(Math.tan((34 * Math.PI) / 180), 1),
  answerError:
    "등식은 고쳤지만 가정 아래의 각과 실제 각의 값을 서로 바꾸어 썼다.",
  answer: m`${corrected}, 가정하면 $${squareAngle}$, 실제로는 $${ang("ABO")}=34^{\circ}$이다.`,
  steps: [
    m`${bisect} 따라서 $${seg("AO")}=${seg("BO")}$ 대신 ${corrected}이다.`,
    congruent,
    m`따라서 $${halves}$이다. 같은 방법으로 $${tri("ABO")}$와 $${tri("ADO")}$가 합동이므로 $${ang("BAO")}=${ang("DAO")}$이다.`,
    m`유나의 말처럼 $${seg("AO")}=${seg("BO")}$라면 $${ang("BAO")}=${ang("ABO")}$이므로 $${ang("BAD")}=${ang("ABC")}$이다.`,
    m`평행사변형에서 이웃한 두 내각의 합은 $180^{\circ}$이므로 이때 $${squareAngle}$이다. 주어진 $68^{\circ}$와 모순이다.`,
    m`실제로는 $${ang("ABO")}=68^{\circ}\div2=34^{\circ}$이다.`,
  ],
  methods: [
    mark(
      m`${corrected}로 고치고 합동으로 $${halves}$, $${ang("BAO")}=${ang("DAO")}$를 보인다.`,
      "등식만 고쳤거나 합동으로 각의 관계만 보였다.",
      "큰 삼각형을 대각선 양쪽에서 비교하고 합동으로 두 각이 이등분됨을 보여도 이 항목 $2$점이다.",
      "서로 다른 대각선의 반쪽끼리 길이가 같다고 썼다.",
    ),
    secondMark(
      m`가정에서 $${squareAngle}$임을 보이고 실제로는 $${ang("ABO")}=34^{\circ}$임을 밝힌다.`,
      "가정에서 얻는 각과 실제 각 중 하나만 근거를 들어 구했다.",
      "잘못된 등식이 참이라면 생기는 이등변삼각형의 밑각을 비교하고 실제 각의 크기도 구하면 이 항목 $2$점이다.",
      "두 대각선의 길이가 같다는 가정을 실제 각을 구할 때도 썼다.",
    ),
  ],
};
export const rightAngle: ReasoningFamily = {
  id: "reasoning-m2-gap4-rhombus-right",
  grade: "중2",
  section: "직사각형, 마름모, 정사각형",
  title: "마름모의 두 대각선과 꼭짓점의 각을 합동으로 설명하기",
  difficulty: "응용",
  directSelectionOnly: true,
  geometryPoints: "ABCDO",
  insight:
    "같은 대각선의 두 반쪽과 공통변으로 합동을 밝히면 교점에서 생기는 두 각과 꼭짓점에서 생기는 두 각을 각각 비교할 수 있다.",
  cases: [proof, correction],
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
    // 두 대각선의 반쪽이 같다는 가정을 새 좌표에 적용해 꼭짓점의 각을 다시 잰다.
    const radius = Math.hypot(B.x - O.x, B.y - O.y);
    const givenAngle = angle({ x: O.x - radius, y: O.y }, B, {
      x: O.x + radius,
      y: O.y,
    });
    return m`${corrected}, 가정하면 $${ang("ABC")}=${givenAngle}^{\circ}$, 실제로는 $${ang("ABO")}=${angle(A, B, O)}^{\circ}$이다.`;
  },
  methodEvidence(c) {
    return c === prove
      ? [[same], [right]]
      : [
          [corrected, halves],
          [squareAngle, m`34^{\circ}`],
        ];
  },
};
