/**
 * 2-4 범위 안의 점 P 에 대한 PA²+PB² 의 최댓값 · 최솟값 — 서술 (심화하 · 서술형 · 그림 없음). 설계 §2 #24 · #12(★ HC10212).
 *
 * 묶음 K «범위와 축의 위치»의 첫 유형. 더해지는 판단: t 의 범위가 있으므로 이차식의 축이 범위 안인지 밖인지 견주어 최솟값의
 * 자리를 정하고, 최댓값은 축에서 먼 끝에서 얻는다. `drop` 은 축의 위치를 견주지 않은 풀이 — 축이 범위 안이면 두 끝값만
 * 견준 값, 밖이면 꼭짓점의 값을 최솟값으로 본 값이다.
 * 갈래: 축이 범위 안 / 범위의 왼쪽 / 범위의 오른쪽. 축이 범위의 끝이거나 두 끝에서 같은 거리면 버린다(경우가 갈리지 않는다).
 *
 * 같은 수: 값은 a2²+b2² · (a1−b1)² · 범위의 두 끝과 축의 차(2p−S, 2q−S)로 정해진다. x 방향으로 옮김 · 좌우 대칭 · 두 점의
 * 맞바꿈 · y좌표의 부호를 지운 이 넷을 열쇠로 쓴다.
 */
import { E, eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, expandedSquare, ft, minus, pick, seg, wr } from "./kit";

const KEY = "range-max-min";
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  p: number,
  q: number,
];
const BRANCH = ["축이 범위 안", "축이 범위의 왼쪽", "축이 범위의 오른쪽"];
const X = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const Y = [-4, -3, -2, -1, 1, 2, 3, 4];

function parts(...x: Args) {
  const [a1, a2, b1, b2, p, q] = x;
  const S = a1 + b1;
  const C = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
  const f = (t: number) => 2 * t * t - 2 * S * t + C;
  const h = S / 2;
  const K = C - (S * S) / 2;
  const at = h > p && h < q ? 0 : h <= p ? 1 : 2;
  const far = Math.abs(p - h) > Math.abs(q - h) ? p : q;
  const near = far === p ? q : p;
  const m = at === 0 ? K : at === 1 ? f(p) : f(q);
  const M = f(far);
  return {
    S,
    C,
    f,
    h,
    K,
    at,
    far,
    near,
    m,
    M,
    answer: M + m,
    // 기준 1: PB² 에서 b2² 을 빠뜨림 — 두 값이 모두 b2² 만큼 작다
    w1: M + m - 2 * b2 * b2,
    // 기준 2: 축의 위치를 견주지 않음 — 안이면 끝값만, 밖이면 꼭짓점의 값을 m 으로
    w2: at === 0 ? f(p) + f(q) : M + K,
    // 기준 3: 최댓값을 축에 가까운 끝에서
    w3: f(near) + m,
  };
}

function bad(...x: Args): string | false {
  const [a1, a2, b1, b2, p, q] = x;
  const c = parts(...x);
  if (a1 === b1 && a2 === b2) return "두 점이 같다";
  if (q - p < 2 || q - p > 7) return "범위의 폭";
  if (c.h === p || c.h === q) return "축이 범위의 끝이다";
  if (Math.abs(p - c.h) === Math.abs(q - c.h))
    return "두 끝이 축에서 같은 거리다";
  if (!Number.isInteger(c.m)) return "최솟값이 정수가 아니다";
  if (c.at !== 0 && Math.abs(c.near - c.h) < 1)
    return "축이 범위의 끝에 너무 가깝다";
  if (c.answer > 120) return "값이 크다";
  if (p === 0 || q === 0) return "범위의 끝이 0 이다";
  // 범위의 한 끝을 1 옮겨도 답과 해설의 값이 그대로면(끝이 축에 닿거나 두 끝이 같은 거리가 되면) 그 끝은 쓰이지 않는다
  for (const [p2, q2] of [
    [p + 1, q],
    [p - 1, q],
    [p, q + 1],
    [p, q - 1],
  ]) {
    if (p2 >= q2) continue;
    const t = parts(a1, a2, b1, b2, p2, q2);
    const seen = [c.M, c.m, c.K, c.f(c.near)];
    if (t.answer === c.answer && seen.includes(t.f(t.near)))
      return "범위의 끝을 옮겨도 값이 그대로다";
  }
  const wrong = [c.w1, c.w2, c.w3];
  if (wrong.includes(c.answer)) return "틀린 풀이의 값이 정답과 같다";
  if (new Set(wrong).size < 3) return "틀린 풀이의 값이 서로 같다";
  return false;
}

export function keyOf(...x: Args) {
  const [a1, a2, b1, b2, p, q] = x;
  const S = a1 + b1;
  const [lo, hi] = [2 * p - S, 2 * q - S];
  const ends = [`${lo},${hi}`, `${-hi},${-lo}`].sort()[0];
  return `rmm:${a2 * a2 + b2 * b2}:${(a1 - b1) ** 2}:${ends}`;
}

export const rangeMaxMin = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "범위 안의 점에 대한 거리의 제곱의 합의 최댓값과 최솟값 — 과정 서술",
  ability: "reasoning",
  plan: "PA²+PB² 을 t 의 이차식으로 정리하여 완전제곱식으로 고치고, 축의 위치와 t 의 범위를 견주어 최솟값을 정한 뒤, 축에서 먼 끝에서 최댓값을 구한다.",
  why: "t 의 범위가 주어지므로 꼭짓점이 범위 안에 드는지를 먼저 견주어야 최솟값의 자리가 정해지고, 최댓값은 축에서 먼 끝의 값이다.",
  concepts: [1],
  pre: ["h1-02-12-c1"],
  bundle: "범위와 축의 위치",
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}(t, 0)$에 대하여 $@\\le t\\le @$일 때, $${seg("PA")}^2+${seg("PB")}^2$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M+m$의 값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "두 점의 x좌표는 -4 ~ 4, y좌표는 0 이 아닌 -4 ~ 4 의 정수, 범위의 두 끝은 0 이 아닌 정수이고 폭은 2 ~ 7",
    when: "축이 범위의 끝이 아니고 두 끝에서 같은 거리가 아니며, 최솟값은 정수, M+m 은 120 이하이고, 기준마다의 틀린 풀이를 끝까지 하면 정답과 다른 서로 다른 값이 된다.",
    branch: BRANCH.join(" / "),
    load: "M+m 120 이하",
    each: () => {
      const out: Args[] = [];
      for (const a1 of X)
        for (const a2 of Y)
          for (const b1 of X)
            for (const b2 of Y)
              for (let p = -4; p <= 4; p++)
                for (let q = p + 2; q <= p + 7; q++) {
                  const x: Args = [a1, a2, b1, b2, p, q];
                  if (!bad(...x)) out.push(x);
                }
      return pick(out, KEY);
    },
    test: (...x) => bad(...x),
    twin: (...x) => [keyOf(...x), `rmm-ans:${parts(...x).answer}`],
    same: (...x) => [keyOf(...x)],
    count: 9,
    drop: (...x) => `$${parts(...x).w2}$`,
    audit: (...x) => {
      const [, , , , p, q] = x;
      const c = parts(...x);
      // 다른 길: 범위를 1000 칸으로 나누어 값을 모두 재어 본다
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= 1000; i++) {
        const v = c.f(p + ((q - p) * i) / 1000);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      if (Math.abs(hi - c.M) > 1e-9) return "최댓값이 다르다";
      if (Math.abs(lo - c.m) > 1e-3) return "최솟값이 다르다";
      return false;
    },
  },
  make(...x) {
    const [a1, a2, b1, b2, p, q] = x;
    const c = parts(...x);
    const sum2 = `${seg("PA")}^2+${seg("PB")}^2`;
    const hText = ft(c.h);
    const where =
      c.at === 0
        ? `축 $t=${hText}$가 범위 $${p}\\le t\\le ${q}$ 안에 있으므로 최솟값은 $t=${hText}$일 때 $m=${c.K}$이다.`
        : c.at === 1
          ? `축 $t=${hText}$가 범위 $${p}\\le t\\le ${q}$의 왼쪽에 있으므로 이 범위에서 $t$가 커질수록 값이 커진다. 최솟값은 $t=${p}$일 때 $m=${c.m}$이다.`
          : `축 $t=${hText}$가 범위 $${p}\\le t\\le ${q}$의 오른쪽에 있으므로 이 범위에서 $t$가 커질수록 값이 작아진다. 최솟값은 $t=${q}$일 때 $m=${c.m}$이다.`;
    const whereError =
      c.at === 0
        ? `두 끝값만 견주어 $t=${c.near}$일 때의 값 $${c.f(c.near)}$를 최솟값으로 보았다. 끝까지 풀어 $M+m=${c.w2}$로 답했다.`
        : `축이 범위 밖인데 꼭짓점의 값 $${c.K}$를 최솟값으로 보았다. 끝까지 풀어 $M+m=${c.w2}$로 답했다.`;
    return {
      branch: BRANCH[c.at]!,
      slots: [a1, a2, b1, b2, p, q],
      answer: `$${c.answer}$`,
      steps: [
        `$${sum2}$을 $t$의 이차식으로 정리하고, 축의 위치와 $t$의 범위를 견준다.`,
        [
          `$${seg("PA")}^2=(${minus("t", a1)})^2+${a2 * a2}$, $${seg("PB")}^2=(${minus("t", b1)})^2+${b2 * b2}$이므로 $${sum2}=${expandedSquare("t", 2, -2 * c.S, c.C, c.h, c.K)}$이다.`,
          "두 거리의 제곱을 썼으나 완전제곱식으로 고치지 않았다.",
          `선분 $${P("AB")}$의 중점 $${P("N")}$에 대하여 중선정리로 $${sum2}=2${seg("PN")}^2+\\dfrac{${seg("AB")}^2}{2}$로 놓아도 된다.`,
          `$${seg("PB")}^2$을 $(${minus("t", b1)})^2$으로만 두어 $${b2 * b2}$을 빠뜨렸다. 끝까지 풀어 $M+m=${c.w1}$로 답했다.`,
          [],
          { evidence: `$${sum2}$을 완전제곱식으로 고친 식` },
        ],
        [
          where,
          "축의 위치와 범위를 견주었으나 최솟값을 구하지 못했다.",
          `중선정리로 놓았으면 범위 안에서 $${P("N")}$에 가장 가까운 점에서 최솟값을 구해도 된다.`,
          whereError,
          [],
          { evidence: "축과 범위의 위치로 정한 최솟값" },
        ],
        [
          `두 끝값은 $t=${p}$일 때 $${c.f(p)}$, $t=${q}$일 때 $${c.f(q)}$이다. 축에서 먼 끝 $t=${c.far}$일 때 최댓값 $M=${c.M}$이다.`,
          "최댓값을 얻는 끝을 정했으나 값을 구하지 못했다.",
          "축에서 먼 끝을 먼저 골라 그 끝의 값만 구해도 된다.",
          `축에 가까운 끝 $t=${c.near}$에서 최댓값을 얻는다고 보아 $M=${c.f(c.near)}$로 두었다. 끝까지 풀어 $M+m=${c.w3}$로 답했다.`,
          [],
          { evidence: "최댓값을 얻는 끝과 그 값" },
        ],
        `따라서 $M+m=${c.M}+${wr(c.m)}=${c.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    const [a1, a2, b1, b2, p, q] = slots.map(int);
    need(p < q, "범위가 거꾸로입니다.");
    // 다른 길: 선분 AB 의 중점 N 에 대하여 PA²+PB² = 2PN² + AB²/2 이고 PN² = (t−Nx)² + Ny² 이다.
    // 정수만 쓰려고 두 배의 좌표로 센다: 2(PA²+PB²) = (2t−2Nx)² + (2Ny)² + AB².
    const [nx2, ny2] = [a1 + b1, a2 + b2];
    const AB2 = (a1 - b1) ** 2 + (a2 - b2) ** 2;
    const twice = (t2: number) => (t2 - nx2) ** 2 + ny2 * ny2 + AB2;
    const near2 = Math.min(Math.max(nx2, 2 * p), 2 * q);
    const far2 = Math.abs(2 * p - nx2) > Math.abs(2 * q - nx2) ? 2 * p : 2 * q;
    const other2 = far2 === 2 * p ? 2 * q : 2 * p;
    const [m, M] = [twice(near2) / 2, twice(far2) / 2];
    return res(
      M + m,
      [
        E(
          `2t^2-${wr(2 * (a1 + b1))}t+${a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2}`,
        ),
      ],
      [eq("m", n(m))],
      [eq("M", n(M)), n(twice(other2) / 2)],
    );
  },
});
