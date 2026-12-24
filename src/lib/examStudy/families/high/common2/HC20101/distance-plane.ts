/**
 * 1-1 좌표평면 위 두 점 사이의 거리 (기본 · 객관식 · 그림 없음). 설계 §1 #1(원 #4 «원점과 한 점»은 평행이동으로 같은 문항이라 합친다).
 *
 * 판단 하나: AB = √((x₂−x₁)²+(y₂−y₁)²) — 좌표의 차를 제곱하여 더한 뒤 제곱근을 정리한다.
 * 갈래: 두 점의 좌표의 부호가 모두 같다 / 한 좌표만 부호가 다르다 / 두 좌표 모두 부호가 다르다(음수를 빼는 자리가 늘어난다).
 *
 * 같은 수: 평행이동 · 축 대칭 · x↔y · 회전 · 배수 · 맞바꿈을 지우면 좌표의 차의 절댓값 쌍(약분한 {|Δx|, |Δy|})이 남는다.
 * 이 열쇠는 거리를 주는 다른 유형(1-2 거리로 좌표 구하기)과 함께 써서 조건과 답을 맞바꾼 문항을 고르지 않는다.
 * 축에 나란한 선분은 수직선의 거리라 뺀다.
 */
import { E, int, need, res } from "../../check";
import { aim, seat } from "../../more";
import { spec, type Wrong } from "../../spec";
import { P, gcd, pick, rt, wr } from "./kit";

const KEY = "distance-plane";
type Args = [ax: number, ay: number, bx: number, by: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
/** 약분한 좌표의 차의 쌍 — 거리를 주거나 묻는 유형의 같은 수 열쇠 */
export const segKey = (dx: number, dy: number) => {
  const [u, v] = [Math.abs(dx), Math.abs(dy)];
  const g = gcd(u, v) || 1;
  const [s, t] = [u / g, v / g].sort((a, b) => a - b);
  return `seg:${s}:${t}`;
};
const signs = (ax: number, ay: number, bx: number, by: number) =>
  (ax * bx < 0 ? 1 : 0) + (ay * by < 0 ? 1 : 0);
const BRANCH = [
  "두 점의 좌표의 부호가 모두 같다",
  "한 좌표만 부호가 다르다",
  "두 좌표 모두 부호가 다르다",
];

/** 오답마다 값(거리의 제곱이 아니라 보기에 찍히는 수의 제곱 · 정수면 그 수) · 까닭 · 설명대로 다시 구한 제곱 */
function slips(ax: number, ay: number, bx: number, by: number) {
  const [dx, dy] = [bx - ax, by - ay];
  const out: { sq: number; why: string; again: number }[] = [
    {
      sq: (dx * dx + dy * dy) ** 2,
      why: `좌표의 차를 제곱하여 더한 $${dx * dx + dy * dy}$에 제곱근을 씌우지 않았다.`,
      again: (dx ** 2 + dy ** 2) ** 2,
    },
    {
      sq: (Math.abs(dx) + Math.abs(dy)) ** 2,
      why: `좌표의 차의 절댓값 $${Math.abs(dx)}$, $${Math.abs(dy)}$를 제곱하지 않고 더했다.`,
      again: (Math.abs(bx - ax) + Math.abs(by - ay)) ** 2,
    },
    {
      sq: (bx + ax) ** 2 + dy * dy,
      why: `$x$좌표의 차 대신 합 $${bx}+${wr(ax)}=${bx + ax}$를 제곱했다.`,
      again: (ax + bx) ** 2 + (ay - by) ** 2,
    },
    {
      sq: dx * dx + (by + ay) ** 2,
      why: `$y$좌표의 차 대신 합 $${by}+${wr(ay)}=${by + ay}$를 제곱했다.`,
      again: (ax - bx) ** 2 + (ay + by) ** 2,
    },
  ];
  if (dx * dx !== dy * dy)
    out.push({
      sq: Math.abs(dx * dx - dy * dy),
      why: `두 좌표의 차의 제곱 $${dx * dx}$, $${dy * dy}$를 더하지 않고 큰 것에서 작은 것을 뺐다.`,
      again: Math.abs((ax - bx) ** 2 - (ay - by) ** 2),
    });
  return out;
}
const distinct = (...a: Args) => {
  const [ax, ay, bx, by] = a;
  const seen = new Set<string>([rt((bx - ax) ** 2 + (by - ay) ** 2)]);
  return slips(...a).filter((s) => {
    const t = rt(s.sq);
    return s.sq > 0 && !seen.has(t) && !!seen.add(t);
  });
};

export const distancePlane = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "좌표평면 위의 두 점 사이의 거리",
  ability: "calculation",
  plan: "두 점의 x좌표의 차와 y좌표의 차를 각각 제곱하여 더한 뒤 제곱근을 구하고 근호를 정리한다.",
  why: "두 점 사이의 거리의 공식을 한 번 쓴다. 음수를 빼는 자리의 부호와 근호의 정리가 판단할 것이다.",
  concepts: [2],
  pre: [],
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$ 사이의 거리는?`,
  args: [],
  more: {
    domain: "두 점의 좌표는 0 이 아닌 -6 ~ 6 의 정수",
    when: "선분이 축에 나란하지 않다. 서로 다른 오답 넷 이상.",
    branch: BRANCH.join(" / "),
    load: "좌표의 차는 9 이하",
    each: () =>
      pick(
        R.flatMap((ax) =>
          R.flatMap((ay) =>
            R.flatMap((bx) => R.map((by): Args => [ax, ay, bx, by])),
          ),
        ),
        KEY,
      ),
    test: (ax, ay, bx, by) =>
      ((ax === bx || ay === by) && "선분이 축에 나란하다") ||
      ((Math.abs(bx - ax) > 9 || Math.abs(by - ay) > 9) && "두 점이 멀다") ||
      (distinct(ax, ay, bx, by).length < 4 && "서로 다른 오답이 넷이 안 된다"),
    twin: (ax, ay, bx, by) => segKey(bx - ax, by - ay),
    same: (ax, ay, bx, by) => [segKey(bx - ax, by - ay)],
    count: 10,
    audit(...a) {
      const [ax, ay, bx, by] = a;
      // 정답을 다른 길로: B 를 원점으로 옮긴 점 A' 와 원점 사이의 거리
      const [px, py] = [ax - bx, ay - by];
      if (rt(px * px + py * py) !== rt((bx - ax) ** 2 + (by - ay) ** 2))
        return "정답을 다른 길로 구한 값과 다르다";
      for (const s of slips(...a))
        if (s.sq !== s.again)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(ax, ay, bx, by) {
    const [dx, dy] = [bx - ax, by - ay];
    const s = dx * dx + dy * dy;
    const wrong: Wrong[] = distinct(ax, ay, bx, by).map((w) => [
      `$${rt(w.sq)}$`,
      w.why,
    ]);
    const tidy = rt(s) === `\\sqrt{${s}}`;
    return aim(
      {
        branch: BRANCH[signs(ax, ay, bx, by)]!,
        slots: [ax, ay, bx, by],
        answer: `$${rt(s)}$`,
        steps: [
          `두 점 사이의 거리는 $x$좌표의 차와 $y$좌표의 차를 각각 제곱하여 더한 값의 양의 제곱근이다.`,
          `$\\overline{${P("AB")}}^2=(${bx}-${wr(ax)})^2+(${by}-${wr(ay)})^2=${wr(dx)}^2+${wr(dy)}^2=${s}$이므로 $\\overline{${P("AB")}}=\\sqrt{${s}}${tidy ? "" : `=${rt(s)}`}$이다.`,
        ],
        wrong,
        roots: true,
      },
      seat([ax, ay, bx, by]),
    );
  },
  check(slots) {
    const [AX, AY, BX, BY] = slots.map(int);
    need(AX !== BX && AY !== BY, "선분이 축에 나란합니다.");
    // 다른 길: A 를 원점으로 옮긴 점 B' 와 원점 사이의 거리
    const [u, v] = [BX - AX, BY - AY];
    return res(E(`\\sqrt{${u * u + v * v}}`), [u * u + v * v]);
  },
});
