import { eulReul, iGa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, m, mark, need, poly, readAll, type Case } from "./shared";

/**
 * 023 — $y=ax^{2}+bx+k$ 의 그래프가 사분면 하나(`Q`)를 지나지 않게 하는 $k$ 의 값의 범위.
 * 축이 그 사분면 쪽에 있으면(near) 꼭짓점의 $y$좌표가, 반대쪽이면(far) $y$절편이 조건을 정한다. 등호는 둘 다 들어간다.
 * 객관식 · 단답(M3-144 `quad`)은 $k$ 의 최솟값 · 최댓값을 묻고, 여기는 범위와 «그 조건이면 충분하다»는 까닭을 쓰게 한다.
 * 수는 객관식 여섯 줄과 대칭 열쇠(`quadSymKey`)가 겹치지 않는다(시험이 본다).
 */
const SPECS = [
  { a: 1, b: -8, Q: 4 }, // near · k ≥ 16
  { a: 2, b: 12, Q: 4 }, // far · k ≥ 0
  { a: -1, b: -4, Q: 2 }, // near · k ≤ −4
  { a: -3, b: -12, Q: 1 }, // far · k ≤ 0
] as const;

const side = (Q: number) => ({
  sx: Q === 1 || Q === 4 ? 1 : -1,
  sy: Q === 1 || Q === 2 ? 1 : -1,
});
const region = (Q: number) => {
  const { sx, sy } = side(Q);
  return m`$x${sx > 0 ? ">" : "<"}0$, $y${sy > 0 ? ">" : "<"}0$`;
};
const prompt = (a: number, b: number, Q: number) =>
  m`이차함수 $y=${poly([
    [a, "x^{2}"],
    [b, "x"],
  ])}+k$의 그래프가 제$${Q}$사분면을 지나지 않도록 하는 상수 $k$의 값의 범위를 구하고, 그 까닭을 설명하시오.`;
const PATTERN =
  /^이차함수 \$y=(-?\d*)x\^\{2\}([+-]\d*)x\+k\$의 그래프가 제\$([1-4])\$사분면을 지나지 않도록 하는 상수 \$k\$의 값의 범위를 구하고, 그 까닭을 설명하시오\.$/;
const coef = (s: string) =>
  s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);

function read(content: string) {
  const [A, B, Qs] = readAll(content, PATTERN);
  const [a, b, Q] = [coef(A), coef(B), Number(Qs)];
  need(content === prompt(a, b, Q));
  return { a, b, Q };
}

/** 표준형 $a(x-h)^{2}+k-t$ ($t=b^{2}/4a$) */
function shape(a: number, b: number) {
  if (b % (2 * a) !== 0 || (b * b) % (4 * a) !== 0) fail();
  const h = -b / (2 * a);
  const t = (b * b) / (4 * a);
  const lead = a === 1 ? "" : a === -1 ? "-" : `${a}`;
  const sqr = `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^{2}`;
  const vy = `k${t > 0 ? "-" : "+"}${Math.abs(t)}`; // 꼭짓점의 y좌표
  return { h, t, vertexForm: `${lead}${sqr}+${vy}`, vy };
}

function make({ a, b, Q }: (typeof SPECS)[number]): Case {
  const { sx, sy } = side(Q);
  if (Math.sign(a) !== -sy) fail(); // 아래로 볼록이면 아래쪽 사분면
  const { h, t, vertexForm, vy } = shape(a, b);
  if (h === 0) fail();
  const near = Math.sign(h) === sx;
  const rel = sy < 0 ? "\\ge" : "\\le";
  const bound = near ? t : 0;
  const answer = m`$k${rel} ${bound}$`;
  const conv = a > 0 ? "아래로" : "위로";
  const axisSide = h > 0 ? "오른쪽" : "왼쪽";
  const cond = near ? m`${vy}${rel} 0` : m`k${rel} 0`;
  const outSign = sy < 0 ? "음수" : "양수";
  const keep = sy < 0 ? "이상" : "이하";
  const grow = a > 0 ? "커진다" : "작아진다";
  const wrong = near ? m`k${rel} 0` : m`k${rel} ${t}`;
  const reason = near
    ? [
        m`제$${Q}$사분면은 ${region(Q)}인 부분이고, 축 $x=${h}$${iGa(h)} $y$축의 ${axisSide}에 있으므로 꼭짓점이 제$${Q}$사분면 쪽에 있다.`,
        m`꼭짓점의 $y$좌표 $${vy}$${iGa(t)} ${outSign}이면 꼭짓점이 제$${Q}$사분면에 놓이므로 $${cond}$이어야 한다.`,
        m`$${cond}$이면 그래프의 모든 점의 $y$좌표가 $0$ ${keep}이므로 제$${Q}$사분면을 지나지 않고, 꼭짓점의 $y$좌표가 $0$일 때도 그래프는 $x$축에 닿을 뿐이므로 등호를 포함한다.`,
      ]
    : [
        m`제$${Q}$사분면은 ${region(Q)}인 부분인데, 축 $x=${h}$${iGa(h)} $y$축의 ${axisSide}에 있으므로 $x${sx > 0 ? ">" : "<"}0$인 부분은 축에서 멀어지는 쪽이고, 그 부분에서는 $y$축에서 멀어질수록 $y$의 값이 ${grow}.`,
        m`$k$가 ${outSign}이면 $x${sx > 0 ? ">" : "<"}0$이고 $x$가 $0$에 아주 가까운 점에서 $y$도 ${outSign}가 되어 제$${Q}$사분면을 지나므로 $${cond}$이어야 한다.`,
        m`$${cond}$이면 $x${sx > 0 ? ">" : "<"}0$에서 $y$의 값이 $y$절편 $k$보다 ${a > 0 ? "크므로" : "작으므로"} 제$${Q}$사분면을 지나지 않고, $k=0$일 때 그래프는 원점을 지날 뿐이므로 등호를 포함한다.`,
      ];
  return {
    parameters: { a, b, Q },
    branch: `${a > 0 ? "아래로" : "위로"} 볼록 · 축이 제$${Q}$사분면 ${near ? "쪽 — 꼭짓점이 정한다" : "반대쪽 — y절편이 정한다"}`,
    content: prompt(a, b, Q),
    answer,
    steps: [
      m`$y=${poly([
        [a, "x^{2}"],
        [b, "x"],
      ])}+k=${vertexForm}$이므로 그래프는 ${conv} 볼록하고, 축은 직선 $x=${h}$, 꼭짓점의 $y$좌표는 $${vy}$이다.`,
      ...reason,
      m`따라서 $k${rel} ${bound}$이다.`,
    ],
    methods: [
      mark(
        m`$y=${vertexForm}$에서 축이 직선 $x=${h}$이고 $y$축의 ${axisSide}에 있음을 밝혀, 제$${Q}$사분면 쪽에 ${near ? "꼭짓점이 있음" : "꼭짓점이 없음"}을 보인다.`,
        m`완전제곱식으로 고쳤으나 축이나 꼭짓점의 좌표를 잘못 읽었다.`,
        near
          ? m`$y$의 값이 $k$로 같은 두 점의 $x$좌표를 구해, 그 한가운데를 지나는 직선을 축으로 보아도 된다.`
          : m`$y$의 값이 $k$로 같은 두 점의 $x$좌표를 구해, 그 한가운데를 지나는 직선을 축으로 보아도 된다. 축을 구하지 않고 $x${sx > 0 ? ">" : "<"}0$이면 $${poly(
              [
                [a, "x^{2}"],
                [b, "x"],
              ],
            )}${a > 0 ? ">" : "<"}0$이므로 $y${a > 0 ? ">" : "<"}k$임을 보여도 된다.`,
        near
          ? m`축의 위치를 보지 않고 $y$절편만 보았다.`
          : m`축의 위치를 보지 않고 꼭짓점의 $y$좌표만 보았다.`,
      ),
      mark(
        near
          ? m`꼭짓점이 제$${Q}$사분면에 놓이지 않을 조건 $${cond}$을 세우고, 그때 그래프 전체가 제$${Q}$사분면 밖에 있음과 등호가 되는 경우를 설명하여 $k${rel} ${bound}$${eulReul(bound)} 구한다.`
          : m`제$${Q}$사분면 쪽에서 $y$의 값이 $y$절편보다 ${a > 0 ? "큼" : "작음"}을 써서 조건 $${cond}$을 세우고, 등호가 되는 경우를 설명하여 $k${rel} ${bound}$${eulReul(bound)} 구한다.`,
        carry(
          m`조건은 세웠으나 등호를 빠뜨렸거나 그 조건이면 충분한 까닭을 쓰지 않았다.`,
        ),
        near
          ? m`꼭짓점의 $y$좌표의 부호로 그래프가 $x$축과 만나는지 따져 같은 조건을 얻어도 된다.`
          : m`$x$가 $0$ 가까이에서 그래프의 모양과 $y$절편의 부호를 따져 같은 조건을 얻어도 된다.`,
        m`${near ? "$y$절편만" : "꼭짓점의 $y$좌표만"} 보아 $${wrong}$${iGa(near ? 0 : t) === "가" ? "라" : "이라"} 했다.`,
      ),
    ],
  };
}

export const quadrantAvoidReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-quadrant-avoid-range",
  grade: "중3",
  section: "이차함수 y=ax^2+bx+c의 그래프",
  directSelectionOnly: true,
  title: "이차함수의 그래프가 한 사분면을 지나지 않게 하는 상수의 범위",
  difficulty: "심화중",
  insight:
    "축이 그 사분면 쪽에 있으면 꼭짓점의 위치가, 반대쪽에 있으면 $y$절편의 부호가 그래프가 그 사분면에 들어가는지를 정하고, 경계에서 그래프가 축에 닿기만 하는지 보아 등호를 정한다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const { a, b, Q } = read(content);
    const { sx, sy } = side(Q);
    need(Math.sign(a) === -sy);
    // 그래프가 그 사분면의 점을 지나는지를 k 마다 촘촘히 대어 보고 경계를 찾는다
    const enters = (k: number) => {
      for (let i = 1; i <= 4000; i += 1) {
        const x = (sx * i) / 200;
        const y = a * x * x + b * x + k;
        if (sy * y > 1e-12) return true;
      }
      return false;
    };
    const ok: number[] = [];
    for (let k = -80; k <= 80; k += 1) if (!enters(k)) ok.push(k);
    need(ok.length > 0);
    // 허용되는 k 는 한쪽으로 열린 구간이어야 한다
    const edge = sy < 0 ? Math.min(...ok) : Math.max(...ok);
    need(sy < 0 ? ok.at(-1) === 80 : ok[0] === -80);
    need(ok.length === Math.abs(edge - (sy < 0 ? 80 : -80)) + 1);
    return m`$k${sy < 0 ? "\\ge" : "\\le"} ${edge}$`;
  },
  methodEvidence(content) {
    const { a, b, Q } = read(content);
    const { sx } = side(Q);
    const { h, vertexForm, vy } = shape(a, b);
    const near = Math.sign(h) === sx;
    const rel = side(Q).sy < 0 ? "\\ge" : "\\le";
    return [[vertexForm], [near ? `${vy}${rel} 0` : `k${rel} 0`]];
  },
};
