/**
 * 3-4 점 P 가 선분 AB 를 내분하는 비 (응용 · 단답형 · 그림 ○ 두 끝점). 설계 §7.3(원 #13).
 *
 * 묶음 «내분점의 공식을 거꾸로»(3-3 과 같은 판단 — 내분점과 끝점에서 모르는 것을 구한다). 묻는 것이 비이고, 점 P 의 한
 * 좌표가 문자라 두 좌표의 쓰임이 갈린다: 아는 좌표의 차로 비를 정하고(AP:PB = (p-a):(b-p)), 그 비로 다른 좌표를 구한다.
 * 더해지는 판단 «비의 앞 수는 끝점 A 쪽 거리»를 빼면 비를 거꾸로 읽어 n:m 과 다른 좌표를 얻는다(`drop`).
 * 갈래: 모르는 좌표가 y좌표 / x좌표(비를 정하는 좌표가 다르다).
 *
 * 같은 수: 3-2 · 3-3 과 같은 열쇠(비와 약분한 방향). 같은 배치에서 비를 묻는 것은 조건과 답을 맞바꾼 문항이라 고르지 않는다.
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { spec } from "../../spec";
import {
  P,
  cut,
  drawnOf,
  figure,
  shows,
  ft,
  gcd,
  latticePairs,
  pick,
  roomy,
  seg,
  wr,
} from "./kit";

const KEY = "ratio-of-point";
/** 끝점 A, B 와 비 m:k, 모르는 좌표(0 이면 y, 1 이면 x) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
  which: number,
];
const RATIOS: readonly (readonly [number, number])[] = [1, 2, 3, 4, 5].flatMap(
  (m) =>
    [1, 2, 3, 4, 5]
      .filter((k) => k !== m && gcd(m, k) === 1)
      .map((k) => [m, k] as const),
);
const R = [-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9];
const keysOf = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
) => {
  const [dx, dy] = [Math.abs(bx - ax), Math.abs(by - ay)];
  const g = gcd(dx, dy);
  const [u, v] = [dx / g, dy / g].sort((s, t) => s - t);
  return [...new Set([`end:${m}:${k}:${u}:${v}`, `end:${k}:${m}:${u}:${v}`])];
};
const pointOf = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  m: number,
  k: number,
) => [cut(ax, bx, m, k), cut(ay, by, m, k)] as const;

/** 성립 조건 · 부담을 어긴 까닭(없으면 false) */
function bad(...[ax, ay, bx, by, m, k, which]: Args): string | false {
  const [px, py] = pointOf(ax, ay, bx, by, m, k);
  // 재검토 2회차 2: 모르는 좌표의 차가 m+k 이면 비의 합으로 나누지 않고 A 에서 m 만큼 가도 답이 맞는다.
  const asked = which === 1 ? bx - ax : by - ay;
  return (
    (Math.abs(asked) === m + k && "모르는 좌표의 차가 비의 합이다") ||
    ((ax === bx || ay === by) && "선분이 축에 나란하다") ||
    (Math.abs(bx - ax) === Math.abs(by - ay) && "두 좌표의 차가 같다") ||
    (!roomy([ax, ay], [bx, by]) && "끝점이 축에 붙는다") ||
    ((Math.abs(bx - ax) > 16 || Math.abs(by - ay) > 16) && "두 끝점이 멀다") ||
    ((!Number.isInteger(px) || !Number.isInteger(py)) &&
      "내분점이 정수가 아니다") ||
    ((px === 0 || py === 0) && "내분점이 좌표축 위에 있다")
  );
}

export const ratioOfPoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "점 P 가 선분 AB 를 내분하는 비와 모르는 좌표",
  ability: "reasoning",
  plan: "아는 좌표로 AP:PB 를 두 좌표의 차의 비로 구해 가장 간단한 자연수의 비로 나타내고, 그 비로 내분점의 다른 좌표를 구해 문자의 값을 정한다.",
  why: "내분점의 공식을 거꾸로 써서 비를 정하는 판단과, 정한 비로 다른 좌표를 구하는 판단 둘이다. 어느 좌표로 비를 정할지 골라야 한다.",
  concepts: [2],
  pre: [],
  bundle: "내분점의 공식을 거꾸로",
  figure: { both: "두 끝점 A, B 의 좌표" },
  // 그림에는 A, B 만 있다 — «그림과 같이»는 그 둘만 가리키고 P 는 발문의 좌표로 준다(첫 검토 2-13).
  prompt: [
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 선분 $${seg("AB")}$ 위의 점 $${P("P")}(@, a)$가 선분 $${seg("AB")}$를 $m:n$으로 내분할 때, $m:n$을 가장 간단한 자연수의 비로 나타내고 $a$의 값을 구하시오.`,
    `그림과 같이 좌표평면 위에 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$가 있다. 선분 $${seg("AB")}$ 위의 점 $${P("P")}(a, @)$가 선분 $${seg("AB")}$를 $m:n$으로 내분할 때, $m:n$을 가장 간단한 자연수의 비로 나타내고 $a$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "두 끝점의 좌표는 절댓값이 2 이상 9 이하인 정수, 비는 5 이하의 서로소인 두 자연수(같지 않음)",
    when: "내분점의 두 좌표가 0 이 아닌 정수이다. 선분이 축에 나란하지 않다. 비가 1:1 이면 중점이라 뺀다. 두 끝점의 x좌표의 차와 y좌표의 차의 절댓값이 같으면 비를 몰라도 «x 가 1 변하면 y 도 1 변한다»로 a 가 나와 뺀다(첫 검토 2-12). 좌표가 ±1 인 끝점은 그림의 이름표가 다른 축의 수처럼 보여 뺀다. 모르는 좌표의 차가 비의 합과 같으면 비의 합으로 나누지 않고 비의 앞 수만큼 가도 a 가 나와 뺀다(재검토 2회차 2).",
    branch: "모르는 좌표가 y좌표 / 모르는 좌표가 x좌표",
    // 열쇠(비와 약분한 방향)는 끝점의 차가 m+n 의 배수라 수가 적고 3-2 · 3-3 이 먼저 쓴다 — 좌표를 ±9, 차를 16 까지 넓혀
    // 남는 열쇠를 늘렸다(응용 문항이라 계산 부담은 넘지 않는다).
    load: "두 끝점의 좌표의 차는 16 이하",
    // 거름을 먼저 지난 후보에서 3,000 개를 고른다 — 남은 열쇠가 표본에 들게.
    each: () =>
      pick(
        latticePairs(R, RATIOS, 16)
          .flatMap((p) => [0, 1].map((w): Args => [...p, w]))
          .filter((a) => !bad(...a)),
        KEY,
      ),
    test: (...a) => bad(...a),
    twin: (...a) => keysOf(a[0], a[1], a[2], a[3], a[4], a[5]),
    same: (...a) => keysOf(a[0], a[1], a[2], a[3], a[4], a[5]),
    count: 10,
    // 비를 거꾸로 읽으면(AP:PB 대신 PB:AP) n:m 이 되고 다른 좌표도 n:m 으로 내분한 값이 된다.
    drop: (ax, ay, bx, by, m, k, w) => {
      const [x, y] = pointOf(ax, ay, bx, by, k, m);
      return `$${k}:${m}$, $a=${ft(w === 0 ? y : x)}$`;
    },
  },
  make(ax, ay, bx, by, m, k, w) {
    const [px, py] = pointOf(ax, ay, bx, by, m, k);
    // 비를 정하는 좌표(아는 좌표)와 문자인 좌표
    const [known, a1, b1, p1, letterAxis] =
      w === 0 ? ["$x$", ax, bx, px, "$y$"] : ["$y$", ay, by, py, "$x$"];
    const [a2, b2, p2] = w === 0 ? [ay, by, py] : [ax, bx, px];
    const [d1, d2] = [Math.abs(p1 - a1), Math.abs(b1 - p1)];
    // 차의 식(큰 수에서 작은 수를 뺀다 — 첫 검토 2-14): 빼는 수가 음수면 바깥 괄호를 중괄호로
    const diff = (s: number, t: number) => {
      const [hi, lo] = s > t ? [s, t] : [t, s];
      return lo < 0 ? `\\{${ft(hi)}-${wr(lo)}\\}` : `(${ft(hi)}-${ft(lo)})`;
    };
    return {
      branch: w === 0 ? "모르는 좌표가 y좌표" : "모르는 좌표가 x좌표",
      form: w,
      slots: w === 0 ? [ax, ay, bx, by, px] : [ax, ay, bx, by, py],
      answer: `$${m}:${k}$, $a=${ft(p2)}$`,
      steps: [
        `점 $${P("P")}$가 선분 $${seg("AB")}$ 위에 있으므로 $${seg("AP")}:${seg("PB")}$는 세 점의 ${known}좌표의 차의 비와 같다.`,
        `세 점의 ${known}좌표 $${ft(a1)}$, $${ft(p1)}$, $${ft(b1)}$에서 $${seg("AP")}:${seg("PB")}=${diff(p1, a1)}:${diff(b1, p1)}=${d1}:${d2}${d1 === m ? "" : `=${m}:${k}`}$이므로 $m:n=${m}:${k}$이다.`,
        `점 $${P("P")}$의 ${letterAxis}좌표는 선분 $${seg("AB")}$를 $${m}:${k}$로 내분하는 점의 ${letterAxis}좌표이므로 $a=\\dfrac{${m}\\times ${wr(b2)}+${k}\\times ${wr(a2)}}{${m}+${k}}=${ft(p2)}$이다.`,
        `따라서 $m:n=${m}:${k}$, $a=${ft(p2)}$이다.`,
      ],
      figure: figure({
        dots: [
          { at: [ax, ay], name: "A" },
          { at: [bx, by], name: "B" },
        ],
        lines: [
          [
            [ax, ay],
            [bx, by],
          ],
        ],
      }),
    };
  },
  check(slots, form, _choices, g) {
    const [AX, AY, BX, BY, Q] = slots.map(int);
    need(AX !== BX && AY !== BY, "선분이 축에 나란합니다.");
    need(
      shows(g, [
        { at: [AX, AY], name: "A" },
        { at: [BX, BY], name: "B" },
      ]),
      "그림에 두 점 A, B 가 없습니다.",
    );
    // 다른 길: P = A + t(B − A) 에서 아는 좌표로 t 를 구하고 0<t<1 을 확인한 뒤 다른 좌표를 구한다.
    const t = form === 0 ? (Q - AX) / (BX - AX) : (Q - AY) / (BY - AY);
    need(t > 0 && t < 1, "점이 선분 위에 있지 않습니다.");
    const other = form === 0 ? AY + t * (BY - AY) : AX + t * (BX - AX);
    // t = m/(m+n) 에서 m:n 을 가장 간단한 자연수의 비로
    let d = 1;
    while (!Number.isInteger(+(t * d).toFixed(9))) d++;
    const m = Math.round(t * d);
    const n = d - m;
    return withGraph(
      res(`$${m}:${n}$, $a=${ft(other)}$`),
      drawnOf({
        dots: [
          { at: [AX, AY], name: "A" },
          { at: [BX, BY], name: "B" },
        ],
        lines: [
          [
            [AX, AY],
            [BX, BY],
          ],
        ],
      }),
    );
  },
});
