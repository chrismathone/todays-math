/**
 * 3-26 평행사변형이 직사각형 · 마름모가 되는 조건 (심화하 · 단답형 · 그림 없음 — 꼭짓점의 좌표에 문자). 설계 §10.2(원 #23).
 *
 * 묶음 Q «평행사변형의 넷째 꼭짓점». 더해지는 판단: 평행사변형이 직사각형이면 두 대각선의 길이가 같고, 마름모이면 이웃한 두 변의
 * 길이가 같다 — 두 점 사이의 거리(중학교의 피타고라스 정리)로 식을 세운다. 넷째 꼭짓점 C 는 대각선의 중점으로 구한다.
 * `drop` 은 넷째 꼭짓점을 차례 없이 «B + D − A» 대신 «A + B − D» 로 놓은 점(대각선을 BD 가 아닌 AB 로 본 것)이다.
 * 갈래: 직사각형(두 대각선의 길이 — k 의 일차방정식) / 마름모(이웃한 두 변의 길이 — k 의 이차방정식, 양수인 근).
 *
 * 같은 수: 주어진 세 꼭짓점 A, B, D 의 모양(`triKey` — 3-6 · 3-7 · 3-25 와 같은 열쇠).
 */
import { int, need, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, pick, seg, triKey, wr, xy } from "./kit";

const KEY = "rhombus-rectangle";
/** 세 꼭짓점 A, B, D(dx, k)와 모양(0: 직사각형, 1: 마름모) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  dx: number,
  k: number,
  shape: number,
];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const sq = (v: number) => `${wr(v)}^2`;
/** k 에 수를 더한 꼴 `(k+3)`(0 이면 k) */
const kPlus = (c: number) => (c === 0 ? "k" : `(k${c < 0 ? c : `+${c}`})`);
const dist2 = (p: Pt, q: Pt) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const cOf = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  dx: number,
  k: number,
): Pt => [bx + dx - ax, by + k - ay];

/** 성립 조건 · 부담을 어긴 까닭(없으면 false) */
function bad(...[ax, ay, bx, by, dx, k, shape]: Args): string | false {
  const [A, B, D]: Pt[] = [
    [ax, ay],
    [bx, by],
    [dx, k],
  ];
  const C = cOf(ax, ay, bx, by, dx, k);
  const cross = (bx - ax) * (k - ay) - (by - ay) * (dx - ax);
  if (cross === 0) return "세 꼭짓점이 한 직선 위에 있다";
  if (Math.abs(k) > 9 || C.some((t) => Math.abs(t) > 12)) return "좌표가 멀다";
  if (by === ay) return "직사각형의 식에서 k 가 지워진다";
  // 재검토 2회차 3(86 · 88): 변 AB 가 축에 나란하면 직사각형의 변 AD 도 축에 나란해 k 가 A 의 y좌표 그대로 나온다.
  if (bx === ax) return "변 AB 가 축에 나란하다";
  const rect = dist2(A, C) === dist2(B, D);
  const rhomb = dist2(A, B) === dist2(A, D);
  if (rect && rhomb) return "정사각형이다";
  if (shape === 0) {
    if (!rect) return "직사각형이 아니다";
    // 이웃한 두 변을 같게 놓는 잘못(마름모로 봄)이 같은 k 를 내면 가리지 못한다
    return false;
  }
  if (!rhomb) return "마름모가 아니다";
  if (k <= 0) return "양수인 근이 아니다";
  // 다른 근(ay − (k − ay))이 양수이면 «양수인 k» 가 하나로 정해지지 않는다
  if (2 * ay - k > 0) return "양수인 근이 둘이다";
  if (k === ay) return "근이 하나다";
  return false;
}

export const rhombusRectangle = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "평행사변형이 직사각형 · 마름모가 되는 조건",
  ability: "reasoning",
  plan: "넷째 꼭짓점 C 를 두 대각선의 중점이 같다는 것으로 k 를 넣어 나타내고, 직사각형이면 두 대각선의 길이가, 마름모이면 이웃한 두 변의 길이가 같다는 식을 두 점 사이의 거리로 세워 k 를 구한다.",
  why: "평행사변형의 넷째 꼭짓점(대각선의 중점)과 직사각형 · 마름모의 조건(두 점 사이의 거리)을 잇는 두 판단이다.",
  concepts: [3],
  pre: ["m2-08-01-c1"],
  bundle: "평행사변형의 넷째 꼭짓점",
  prompt: [
    `평행사변형 $${P("ABCD")}$의 세 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("D")}(@, k)$이다. 평행사변형 $${P("ABCD")}$가 직사각형이 되도록 하는 상수 $k$의 값과 꼭짓점 $${P("C")}$의 좌표를 구하시오.`,
    `평행사변형 $${P("ABCD")}$의 세 꼭짓점이 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("D")}(@, k)$이다. 평행사변형 $${P("ABCD")}$가 마름모가 되도록 하는 양수 $k$의 값과 꼭짓점 $${P("C")}$의 좌표를 구하시오.`,
  ],
  args: [],
  more: {
    domain: "A, B 의 좌표와 D 의 x좌표는 0 이 아닌 -6 ~ 6 의 정수, k 는 정수",
    when: "세 꼭짓점이 한 직선 위에 있지 않다. 변 AB 가 축에 나란하지 않다(나란하면 k 가 A 의 y좌표 그대로 나온다 — 재검토 2회차 3). 정사각형은 뺀다(두 조건이 한꺼번에 맞는다). 마름모는 이차방정식의 두 근 가운데 양수가 하나뿐이다.",
    branch: "직사각형 / 마름모",
    load: "k 의 절댓값 9 이하, C 의 좌표의 절댓값 12 이하",
    each: () =>
      pick(
        R.flatMap((ax) =>
          R.flatMap((ay) =>
            R.flatMap((bx) =>
              R.flatMap((by) =>
                R.flatMap((dx): Args[] => {
                  if (by === ay) return [];
                  const out: Args[] = [];
                  // 직사각형: (B − A)·(D − A) = 0 에서 k
                  const kr = ay - ((bx - ax) * (dx - ax)) / (by - ay);
                  if (Number.isInteger(kr))
                    out.push([ax, ay, bx, by, dx, kr, 0]);
                  // 마름모: (k − ay)² = AB² − (dx − ax)²
                  const s2 = (bx - ax) ** 2 + (by - ay) ** 2 - (dx - ax) ** 2;
                  const s = Math.sqrt(s2);
                  if (s2 > 0 && Number.isInteger(s))
                    out.push([ax, ay, bx, by, dx, ay + s, 1]);
                  return out.filter((a) => !bad(...a));
                }),
              ),
            ),
          ),
        ),
        KEY,
      ),
    test: (...a) => bad(...a),
    twin: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 8,
    // 묶음의 첫 판단만(넷째 꼭짓점)을 잘못 놓으면 — 대각선을 AB 로 보아 C = A + B − D — 다른 C 가 나온다.
    drop: (ax, ay, bx, by, dx, k) =>
      `$k=${k}$, $${P("C")}${xy(ax + bx - dx, ay + by - k)}$`,
  },
  make(ax, ay, bx, by, dx, k, shape) {
    const C = cOf(ax, ay, bx, by, dx, k);
    const answer = `$k=${k}$, $${P("C")}${xy(C[0], C[1])}$`;
    const cLine = `평행사변형의 두 대각선 $${seg("AC")}$, $${seg("BD")}$의 중점이 같으므로 꼭짓점 $${P("C")}$의 $x$좌표는 $${bx}+${wr(dx)}-${wr(ax)}=${C[0]}$, $y$좌표는 $${by}+k-${wr(ay)}$이다. 곧 $${P("C")}(${C[0]}, ${by - ay === 0 ? "k" : `k${by - ay < 0 ? by - ay : `+${by - ay}`}`})$이다.`;
    if (shape === 0) {
      // AC² = p² + (k + q)², BD² = r² + (k + s)²
      const [p, q, r, s] = [C[0] - ax, by - 2 * ay, dx - bx, -by];
      const lhs = 2 * (q - s);
      const rhs = r * r + s * s - p * p - q * q;
      return {
        branch: "직사각형",
        form: 0,
        slots: [ax, ay, bx, by, dx],
        answer,
        steps: [
          cLine,
          `평행사변형이 직사각형이 되려면 두 대각선의 길이가 같아야 하므로 $${seg("AC")}^2=${seg("BD")}^2$이다.`,
          `$${seg("AC")}^2=${sq(p)}+${kPlus(q)}^2$, $${seg("BD")}^2=${sq(r)}+${kPlus(s)}^2$이므로 $${sq(p)}+${kPlus(q)}^2=${sq(r)}+${kPlus(s)}^2$의 두 변을 전개하면 $k^2$이 지워져 $${lhs}k=${rhs}$, 곧 $k=${k}$이다.`,
          `따라서 $k=${k}$이고 꼭짓점 $${P("C")}$의 좌표는 $${xy(C[0], C[1])}$이다.`,
        ],
      };
    }
    const ab2 = dist2([ax, ay], [bx, by]);
    const t = k - ay;
    return {
      branch: "마름모",
      form: 1,
      slots: [ax, ay, bx, by, dx],
      answer,
      steps: [
        cLine,
        `평행사변형이 마름모가 되려면 이웃한 두 변의 길이가 같아야 하므로 $${seg("AB")}^2=${seg("AD")}^2$이다.`,
        `$${seg("AB")}^2=${sq(bx - ax)}+${sq(by - ay)}=${ab2}$, $${seg("AD")}^2=${sq(dx - ax)}+${kPlus(-ay)}^2$이므로 $${kPlus(-ay)}^2=${ab2 - (dx - ax) ** 2}$에서 $k=${k}$ 또는 $k=${ay - t}$이다.`,
        `$k$는 양수이므로 $k=${k}$이고 꼭짓점 $${P("C")}$의 좌표는 $${xy(C[0], C[1])}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [AX, AY, BX, BY, DX] = slots.map(int);
    need(BY !== AY, "직사각형의 식이 서지 않습니다.");
    let K: number;
    if (form === 0) {
      // 다른 길: 직사각형은 이웃한 두 변이 수직 — 피타고라스 정리의 역으로 AB² + AD² = BD²
      // (bx−ax)² + (by−ay)² + (dx−ax)² + (k−ay)² = (dx−bx)² + (k−by)² 를 k 에 대해 푼다.
      const num =
        (DX - BX) ** 2 +
        BY ** 2 -
        (BX - AX) ** 2 -
        (BY - AY) ** 2 -
        (DX - AX) ** 2 -
        AY ** 2;
      K = num / (2 * BY - 2 * AY);
    } else {
      const s2 = (BX - AX) ** 2 + (BY - AY) ** 2 - (DX - AX) ** 2;
      need(s2 > 0, "마름모가 되는 k 가 없습니다.");
      const roots = [AY + Math.sqrt(s2), AY - Math.sqrt(s2)].filter(
        (v) => v > 0,
      );
      need(roots.length === 1, "양수인 k 가 하나로 정해지지 않습니다.");
      K = roots[0];
    }
    need(Number.isInteger(K), "k 가 정수가 아닙니다.");
    // 넷째 꼭짓점: 변 AB 를 D 로 옮긴다
    const C: Pt = [DX + (BX - AX), K + (BY - AY)];
    return res(`$k=${K}$, $${P("C")}${xy(C[0], C[1])}$`);
  },
});
