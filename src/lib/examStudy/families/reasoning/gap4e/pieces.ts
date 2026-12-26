import {
  proofBranch,
  fig,
  fit,
  type XY,
  need,
  m,
  r,
  seg,
  line,
  ang,
  tri,
  mark,
  proofMark,
  secondMark,
  type Case,
  type ReasoningFamily,
} from "./shared";

function picture(turn: boolean) {
  const B: XY = [0, 0],
    C: XY = [14, 0];
  const length = (14 * Math.sin(Math.PI / 3)) / Math.sin((40 * Math.PI) / 180);
  const A: XY = turn
    ? [
        length * Math.cos((80 * Math.PI) / 180),
        length * Math.sin((80 * Math.PI) / 180),
      ]
    : [5, 12];
  const b = Math.hypot(A[0] - 14, A[1]),
    c = Math.hypot(...A);
  const I: XY = [
    (14 * A[0] + 14 * c) / (14 + b + c),
    (14 * A[1]) / (14 + b + c),
  ];
  function foot([x, y]: XY, [u, v]: XY): XY {
    const t =
      ((I[0] - x) * (u - x) + (I[1] - y) * (v - y)) /
      ((u - x) ** 2 + (v - y) ** 2);
    return [x + t * (u - x), y + t * (v - y)];
  }
  return fit(
    fig({
      pts: { A, B, C, I, D: foot(B, C), E: foot(C, A), F: foot(A, B) },
      names: "ABCIDEF",
      segs: ["AF", "FB", "BD", "DC", "CE", "EA", "ID", "IE", "IF"],
      rights: [
        ["B", "D", "I"],
        ["C", "E", "I"],
        ["A", "F", "I"],
      ],
      sides: { I: 90, D: 270, E: 35, F: 150 },
      size: 226,
    }),
  );
}
const head = m`종이 삼각형 $${r("ABC")}$의 내심 $${r("I")}$에서 세 변 $${seg("BC")}$, $${seg("CA")}$, $${seg("AB")}$에 내린 수선의 발을 각각 $${r("D")}$, $${r("E")}$, $${r("F")}$라 하자. 세 수선을 따라 잘라 꼭짓점 $${r("A")}$, $${r("B")}$, $${r("C")}$가 하나씩 든 세 조각을 얻었다.`;
const direct = m`${head} 원래 삼각형의 거울상을 같은 크기로 종이에 그렸다. 각 조각의 대칭축을 하나씩 찾고, 세 조각을 뒤집지 않고 옮기고 돌리기만 해도 거울에 비친 자리에 각각 맞출 수 있는 까닭을 설명하시오.`;
const other = m`${head} $${ang("A")}=40^{\circ}$, $${ang("B")}=80^{\circ}$이다. 직선 $${line("AI")}$를 대칭축으로 하여 얻은 세 조각의 거울상에 원래 조각을 하나씩 맞추려 한다. 민지는 세 수선의 길이가 같으므로 세 조각을 모두 제자리에 두어도 된다고 했다. 이 주장이 틀린 까닭을 밝히고, $${r("B")}$가 든 조각을 뒤집지 않고 $${r("I")}$를 중심으로 돌려 맞출 때 가장 작은 회전각을 대칭축을 이용하여 설명하시오.`;
function item(turn: boolean): Case {
  return {
    parameters: turn
      ? { a: 40, b: 80, mirror: "AI", match: "각 조각의 거울상" }
      : { mirror: "전체의 거울상" },
    branch: turn ? "한 조각의 회전각" : "세 조각의 대칭축",
    content: turn ? other : direct,
    figureSpec: picture(turn),
    answerError: turn
      ? "반대 방향으로 더 짧게 돌 수 있는 각을 답에서 빠뜨렸다."
      : "한 조각의 축을 세 조각의 공통 대칭축이라고 썼다.",
    answer: turn
      ? m`$${r("A")}$가 든 조각만 그대로 두면 되고, $${r("B")}$가 든 조각은 $120^{\circ}$ 돌린다.`
      : m`대칭축은 차례로 직선 $${line("AI")}$, $${line("BI")}$, $${line("CI")}$이고 세 조각 모두 뒤집지 않고 맞출 수 있다.`,
    steps: turn
      ? [
          m`$${r("A")}$가 든 조각은 직선 $${line("AI")}$를 따라 접으면 겹친다. $${r("B")}$와 $${r("C")}$는 이 직선의 양쪽에 있으므로 두 조각은 각각 반대편으로 가야 한다.`,
          m`내심은 내각의 이등분선 위에 있으므로 $${ang("AIB")}=180^{\circ}-20^{\circ}-40^{\circ}=120^{\circ}$이다.`,
          m`직각삼각형 $${tri("IBD")}$, $${tri("IBF")}$는 빗변이 공통이고 $${seg("ID")}=${seg("IF")}$이므로 합동이다. 따라서 직선 $${line("BI")}$는 이 조각의 대칭축이다.`,
          m`두 발에서 생긴 각은 직각이므로 $${ang("DIF")}=360^{\circ}-180^{\circ}-80^{\circ}=100^{\circ}$이다. 예각인 꼭짓점은 $${r("B")}$뿐이어서 반드시 그 거울상 $${r("B")}'$에 맞춰야 한다.`,
          m`반직선 $\overrightarrow{${r("IB")}}$를 반직선 $\overrightarrow{${r("IA")}}$에 맞추려면 $120^{\circ}$ 돈다. 그만큼 더 돌면 $${r("B")}'$ 쪽을 향하므로 $240^{\circ}$ 대신 반대로 $120^{\circ}$만 돌면 된다.`,
          m`$${seg("ID")}=${seg("IF")}$이고 $${ang("DIB")}=${ang("FIB")}=50^{\circ}$이므로 $${r("D")}$는 $${r("F")}'$에, $${r("F")}$는 $${r("D")}'$에 겹친다. 따라서 가장 작은 회전각은 $120^{\circ}$이다.`,
        ]
      : [
          m`내심에서 세 변까지의 거리가 같으므로 $${seg("ID")}=${seg("IE")}=${seg("IF")}$이다.`,
          m`두 직각삼각형 $${tri("AIE")}$, $${tri("AIF")}$는 빗변 $${seg("AI")}$가 공통이고 $${seg("IE")}=${seg("IF")}$이므로 합동이다.`,
          m`$${ang("EAI")}=${ang("FAI")}$이고 $${seg("AE")}=${seg("AF")}$이므로 직선 $${line("AI")}$를 따라 접으면 $${r("E")}$와 $${r("F")}$가 겹친다.`,
          m`따라서 $${r("A")}$가 든 조각의 대칭축은 직선 $${line("AI")}$이다. 같은 이유로 나머지 두 축은 각각 직선 $${line("BI")}$, $${line("CI")}$이다.`,
          m`대칭점은 원래 이름에 작은따옴표를 붙여 나타낸다. $${r("A")}$를 $${r("A")}'$에 맞춰 옮긴 뒤 그 자리를 중심으로 돌려 $${r("I")}$를 $${r("I")}'$에 맞춘다.`,
          m`좌우가 바뀐 거울상에서 $${r("E")}$는 $${r("F")}'$에, $${r("F")}$는 $${r("E")}'$에 겹친다. 두 발을 바꾸어도 조각은 꼭 맞는다. 다른 두 조각에도 같은 방법을 쓴다.`,
        ],
    methods: [
      mark(
        turn
          ? m`$${ang("AIB")}=120^{\circ}$임을 구하고 두 조각이 축의 반대쪽으로 가야 함을 밝힌다.`
          : m`$${seg("IE")}=${seg("IF")}$와 공통인 빗변으로 합동을 보이고 세 대칭축을 찾는다.`,
        turn
          ? "반대편으로 가야 하는 이유와 각의 계산 가운데 하나만 옳게 썼다."
          : "한두 조각의 축만 근거와 함께 찾았거나 세 축을 모두 찾고 근거를 빠뜨렸다.",
        turn
          ? m`$${ang("C")}=60^{\circ}$에서 $${ang("AIB")}=90^{\circ}+30^{\circ}$를 이용해도 이 항목 $2$점이다.`
          : "각의 이등분선을 따라 접을 때 두 수선이 포개짐을 보여도 이 항목 $2$점이다.",
        "수선의 길이가 같다는 이유로 세 조각이 모두 합동이라고 보았다.",
      ),
      (turn ? secondMark : proofMark)(
        turn
          ? m`대칭축 $${line("BI")}$를 근거로 두 발의 대응과 $240^{\circ}$보다 작은 회전각을 밝힌다.`
          : "축 위 두 점을 옮기고 돌려 맞춘 뒤 두 발이 서로 바뀌어 겹침을 설명한다.",
        turn
          ? "회전각의 근거와 두 발의 대응 중 하나만 보였거나 더 작은 회전각을 가리지 않았다."
          : "대칭축을 맞추는 방법만 썼다.",
        turn
          ? m`두 축 사이의 작은 각 $60^{\circ}$의 두 배로 회전과 두 발의 대응을 보여도 이 항목 $2$점이다.`
          : "다른 대칭축도 있으면 그 축을 기준으로 대응점을 바꾸어 맞추어도 이 항목 $2$점이다.",
        turn
          ? "내심에서 잰 각을 두 배로 한 뒤 작은 쪽을 찾지 않았다."
          : "서로 대응하는 수선의 발을 바꾸지 않고 맞추려 했다.",
      ),
    ],
  };
}
export const pieces: ReasoningFamily = {
  id: "reasoning-m2-gap4-incenter-mirror",
  grade: "중2",
  section: "삼각형의 내심",
  title: "내심에서 자른 조각을 뒤집지 않고 거울상에 맞추기",
  directSelectionOnly: true,
  difficulty: "심화하",
  geometryPoints: "ABCIDEF",
  insight:
    "각 조각의 두 수선을 맞바꿀 수 있는 대칭축을 찾으면 거울상에 맞출 때 어느 점끼리 겹칠지 알 수 있다.",
  cases: [item(false), item(true)],
  solve(c, f) {
    const turn = proofBranch(c, direct, other, f, picture(c === other));
    const { A, B, C, I, D, E, F } = f!.points as Record<
      string,
      { x: number; y: number }
    >;
    const size = (p: typeof A, q: typeof A) => Math.hypot(p.x - q.x, p.y - q.y);
    const axes = [A, B, C].map((p, i) => {
      const u = [E, D, E][i]!,
        v = [F, F, D][i]!;
      need(
        Math.abs(size(p, u) - size(p, v)) < 0.001 &&
          Math.abs(size(I, u) - size(I, v)) < 0.001,
      );
      return line(["A", "B", "C"][i] + "I");
    });
    if (!turn)
      return `대칭축은 차례로 직선 $${axes.join("$, $")}$이고 세 조각 모두 뒤집지 않고 맞출 수 있다.`;
    const direction = (p: typeof A) => Math.atan2(p.y - I.y, p.x - I.x);
    const angle =
      (Math.acos(Math.cos(2 * (direction(A) - direction(B)))) * 180) / Math.PI;
    need(Math.abs(angle - Math.round(angle)) < 0.001);
    return m`$${r("A")}$가 든 조각만 그대로 두면 되고, $${r("B")}$가 든 조각은 $${Math.round(angle)}^{\circ}$ 돌린다.`;
  },
  methodEvidence(c) {
    return c === other
      ? [[m`120^{\circ}`], ["240^{\\circ}"]]
      : [[m`${seg("IE")}=${seg("IF")}`], ["두 발"]];
  },
};
