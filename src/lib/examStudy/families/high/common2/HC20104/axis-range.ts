/**
 * 4-26★ 범위가 정해진 축 위의 점에서 최댓값과 최솟값 (심화중 · 객관식 · 그림 없음). 설계 §4(원 #34 — 공통수학1 HC10214
 * 제한된 범위에서 이차함수의 최대 · 최소).
 *
 * 재검토 HC20104a-12: 앞 판은 네 문항 모두 꼭짓점이 범위 밖이라 두 끝의 값만 더해도 맞았다. 둘은 꼭짓점이 범위 안이 되게
 * 범위를 넓혔다(갈래 «꼭짓점이 범위 안»). 이차식 하나의 범위 안 최대 · 최소라 심화상에서 심화중으로 내렸다.
 *
 * 묶음 «PA²+PB²+PC²»: 점 P(t, 0) 이 x축 위에서 k ≤ t ≤ l 만 움직인다. 두 조건이 서로 얽힌다 — ① 축 위라서 합은
 * 3(t − g)² + c 꼴이고(g 는 무게중심의 x좌표, c 는 y좌표의 제곱이 든 상수) ② 꼭짓점 t = g 가 범위 밖에 있어 최솟값은
 * 가까운 끝, 최댓값은 먼 끝에서 난다. 묻는 값은 M + m. 꼭짓점이 범위 안이면 가까운 끝이 답에 쓰이지 않아(쓸모없는 조건)
 * 그 경우는 내지 않는다. `drop` 은 축 조건을 잊고 최솟값을 무게중심에서의 값으로 놓은 답이다.
 * 갈래: 범위가 꼭짓점의 오른쪽 / 왼쪽.
 * 묶음이 40 문항을 넘지 않도록 4-25 의 여섯과 합쳐 열 문항만 낸다(갈래 둘에 둘씩).
 *
 * 보기: 오답 넷 — 정답보다 작은 쪽(범위 밖인데 꼭짓점에서 최소 · 축 조건을 잊음 · y좌표의 제곱을 더하지 않음 · 두 값을 모두
 * 가까운 끝에서)과 큰 쪽(두 값을 모두 먼 끝에서 · 꼭짓점의 부호를 바꿈 · 세 x좌표의 합을 3 으로 나누지 않음)에서 문항마다 수를
 * 달리해 고른다. «모두 가까운 끝»과 «모두 먼 끝»이 함께 나오면 정답이 두 보기의 평균이 되므로 그런 조건은 버린다.
 *
 * 같은 수: 세 점과 범위의 모양(x 방향 평행이동 · 두 방향 뒤집기).
 */
import { int, n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { P, denOf, ft, hashOf, seg, type Pt } from "./kit";

const KEY = "axis-range";
/** 세 점과 범위 k ≤ t ≤ l (꼭짓점은 범위 밖) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  k: number,
  l: number,
];
const BRANCH = [
  "범위가 꼭짓점의 오른쪽",
  "범위가 꼭짓점의 왼쪽",
  "꼭짓점이 범위 안",
] as const;
/** 꼭짓점이 v 인 3(t − v)² + c 의 범위 [k, l] 에서의 최댓값 + 최솟값 */
const extremes = (v: number, c: number, k: number, l: number) => {
  const h = (t: number) => 3 * (t - v) ** 2 + c;
  const ends = [h(k), h(l)];
  const lo = k < v && v < l ? c : Math.min(...ends);
  return Math.max(...ends) + lo;
};

const parts = (...a: Args) => {
  const V: Pt[] = [
    [a[0], a[1]],
    [a[2], a[3]],
    [a[4], a[5]],
  ];
  const [k, l] = [a[6], a[7]];
  const Sx = V.reduce((s, p) => s + p[0], 0);
  const Sy = V.reduce((s, p) => s + p[1], 0);
  const g = Sx / 3;
  const Qy = V.reduce((s, p) => s + p[1] ** 2, 0);
  const f = (t: number) => V.reduce((s, p) => s + (t - p[0]) ** 2, 0) + Qy;
  const c = f(g);
  const inside = k < g && g < l;
  const [near, far] = Math.abs(k - g) < Math.abs(l - g) ? [k, l] : [l, k];
  const M = f(far);
  const m = inside ? c : f(near);
  const free = V.reduce(
    (s, p) => s + (p[0] - g) ** 2 + (p[1] - Sy / 3) ** 2,
    0,
  );
  return {
    V,
    k,
    l,
    g,
    Sy,
    Qy,
    f,
    c,
    inside,
    near,
    far,
    M,
    m,
    free,
    ans: M + m,
  };
};
type Slip = { v: number; why: string };
/** (t − v)² 의 글 */
const sqOf = (v: number) =>
  v === 0 ? "t^2" : `(t${v > 0 ? `-${ft(v)}` : `+${ft(-v)}`})^2`;
function pools(...a: Args): { small: Slip[]; large: Slip[] } {
  const { V, k, l, g, Qy, f, c, near, far, M, free, ans } = parts(...a);
  const Sx = V.reduce((s, p) => s + p[0], 0);
  const all: Slip[] = [];
  const inside = k < g && g < l;
  if (inside)
    all.push({
      v: M + f(near),
      why: `꼭짓점 $t=${ft(g)}$이 범위 $${k}\\le t\\le ${l}$ 안인데도 가까운 끝 $t=${near}$에서의 값 $${ft(f(near))}$을 최솟값으로 놓아 $${ft(M + f(near))}$을 얻었다.`,
    });
  else
    all.push({
      v: M + c,
      why: `꼭짓점 $t=${ft(g)}$이 범위 $${k}\\le t\\le ${l}$ 밖인데도 그 점에서의 값 $${ft(c)}$을 최솟값으로 놓아 $${ft(M + c)}$을 얻었다.`,
    });
  all.push({
    v: 2 * M,
    why: `최댓값과 최솟값을 모두 꼭짓점에서 먼 끝 $t=${far}$에서 구해 $${ft(2 * M)}$을 얻었다.`,
  });
  const flip = extremes(-g, c, k, l);
  all.push({
    v: flip,
    why: `완전제곱식에서 꼭짓점의 부호를 바꾸어 $3\\left(t${g > 0 ? `+${ft(g)}` : `-${ft(-g)}`}\\right)^2+${ft(c)}$으로 놓고 최댓값과 최솟값을 더해 $${ft(flip)}$을 얻었다.`,
  });
  const no3 = extremes(Sx, c, k, l);
  all.push({
    v: no3,
    why: `완전제곱식으로 고칠 때 세 점의 $x$좌표의 합 $${Sx}$을 $3$으로 나누지 않아 식을 $3${sqOf(Sx)}+${ft(c)}$으로 놓고 최댓값과 최솟값을 더해 $${ft(no3)}$을 얻었다.`,
  });
  all.push({
    v: M + free,
    why: `점 $${P("P")}$가 $x$축 위에 있다는 조건을 쓰지 않고 최솟값을 무게중심에서의 값 $${ft(free)}$으로 놓아 $${ft(M + free)}$을 얻었다.`,
  });
  all.push({
    v: ans - 2 * Qy,
    why: `세 점의 $y$좌표의 제곱의 합 $${Qy}$를 최댓값과 최솟값에 더하지 않아 $${ft(ans - 2 * Qy)}$을 얻었다.`,
  });
  all.push({
    v: 2 * f(near),
    why: `최댓값과 최솟값을 모두 꼭짓점에서 가까운 끝 $t=${near}$에서 구해 $${ft(2 * f(near))}$을 얻었다.`,
  });
  const ok = all.filter(
    (s) => Number.isFinite(s.v) && Math.abs(s.v - ans) > 1e-9,
  );
  return {
    small: ok.filter((s) => s.v < ans),
    large: ok.filter((s) => s.v > ans),
  };
}
function chosen(...a: Args): Slip[] {
  const { small, large } = pools(...a);
  // 정답보다 작은 오답의 수를 문항마다 달리해 정답 번호가 한 자리에 몰리지 않게 한다.
  const want = hashOf([a, "small"], 5);
  const s = Math.max(4 - large.length, Math.min(small.length, want));
  return [...small.slice(0, s), ...large.slice(0, 4 - s)];
}
function bad(...a: Args): string | false {
  const { g, k, l, ans, near, far, f, M } = parts(...a);
  const list = chosen(...a);
  const vals = list.map((s) => s.v);
  const near2 = (x: number, y: number) => Math.abs(x - y) < 1e-9;
  const has = (v: number) => vals.some((u) => near2(u, v));
  return (
    (has(2 * M) && has(2 * f(near)) && "두 오답의 평균이 정답이다") ||
    (list.length < 4 && "오답이 넷이 안 된다") ||
    (denOf(g) > 3 && "꼭짓점의 분모가 크다") ||
    (g === 0 && "꼭짓점이 0 이다") ||
    (Math.abs(near - g) === Math.abs(far - g) &&
      "두 끝이 꼭짓점에서 같은 거리에 있다") ||
    (!(l - k >= 2 && l - k <= 6) && "범위의 길이가 알맞지 않다") ||
    ([k, l].some((v) => v === 0) && "범위의 끝이 0 이다") ||
    (new Set(vals.map((v) => v.toFixed(6))).size < 4 && "오답이 서로 같다") ||
    (vals.some(
      (v) => near2(v, ans) || near2(v, 2 * ans) || near2(2 * v, ans) || v <= 0,
    ) &&
      "오답이 정답과 같거나 두 배 · 반이거나 양수가 아니다") ||
    ([ans, ...vals].some((v) => v > 500 || denOf(v) > 3) &&
      "값이 크거나 분모가 크다")
  );
}
const branchOf = (...a: Args) => {
  const { k, l, g } = parts(...a);
  return k < g && g < l ? BRANCH[2] : k > g ? BRANCH[0] : BRANCH[1];
};
const keyOf = (...a: Args) => {
  const { V, k, l } = parts(...a);
  let best: string | null = null;
  for (const sx of [1, -1])
    for (const sy of [1, -1]) {
      const lo = sx === 1 ? k : -l;
      const pts = V.map(([x, y]) => `${sx * x - lo},${sy * y}`).sort();
      const key = `${pts.join(";")}|${l - k}`;
      if (best === null || key < best) best = key;
    }
  return `range:${best}`;
};

export const axisRange = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "범위가 정해진 축 위의 점에서 최댓값과 최솟값",
  ability: "reasoning",
  plan: "P(t, 0) 으로 놓아 합을 3(t − g)² + c 꼴로 고치고, 꼭짓점 t = g 가 범위 안인지 밖인지에 따라 최솟값이 나는 자리를 정한 뒤, 꼭짓점에서 먼 끝에서 최댓값을 구해 더한다.",
  why: "축 위라서 한 문자의 이차함수가 된다는 것과, 범위 때문에 꼭짓점이 범위 안인지 밖인지에 따라 최솟값의 자리가 갈린다는 것을 함께 읽어야 한다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-12-c1"],
  bundle: "PA²+PB²+PC²",
  prompt: `세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$과 $x$축 위의 점 $${P("P")}(t, 0)$에 대하여 $@\\le t\\le @$일 때, $${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M+m$의 값은?`,
  args: [],
  more: {
    domain:
      "세 꼭짓점의 좌표는 절댓값 1 ~ 6 의 정수(세 각 25° 이상), 범위의 길이는 2 ~ 6 이고 끝은 0 이 아닌 정수",
    when: "꼭짓점의 분모가 3 이하이고 두 끝이 꼭짓점에서 같은 거리에 있지 않다. 오답 넷이 서로 다르고 정답과 다르며 두 배 · 반이 아니다. 값은 500 이하.",
    branch: BRANCH.join(" / "),
    load: "값 500 이하",
    // 재검토 HC20104a-12: 앞 판의 넷 가운데 A(-6, -3), B(-2, 3), C(2, -5) 의 범위를 -1 ~ 1 에서 -4 ~ 1 로,
    // A(4, 5), B(-3, 2), C(2, -3) 의 범위를 2 ~ 6 에서 -1 ~ 4 로 넓혀 꼭짓점이 범위 안에 든다. 나머지 둘은 그대로다.
    each: (): Args[] => [
      [-6, -3, -2, 3, 2, -5, -3, 1],
      [-3, 4, 3, -3, -6, -5, -8, -4],
      [4, 5, -3, 2, 2, -3, -1, 5],
      [6, -5, 3, 4, -6, 2, -5, -1],
    ],
    test: (...a) => bad(...a),
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 4,
    // 축 조건을 잊고 최솟값을 무게중심에서의 값으로 놓은 답
    drop: (...a) => {
      const { M, free } = parts(...a);
      return `$${ft(M + free)}$`;
    },
    audit(...a) {
      // 다른 길: 범위를 잘게 나누어 값을 재고 가장 큰 값과 작은 값을 견준다.
      const { k, l, f, M, m } = parts(...a);
      let [hi, lo] = [-Infinity, Infinity];
      for (let i = 0; i <= 6000; i++) {
        const v = f(k + ((l - k) * i) / 6000);
        hi = Math.max(hi, v);
        lo = Math.min(lo, v);
      }
      if (Math.abs(hi - M) > 1e-6 || Math.abs(lo - m) > 1e-3)
        return "잘게 잰 값과 다르다";
      return false;
    },
  },
  make(...a) {
    const { V, k, l, g, Qy, c, f, inside, near, far, M, m, ans } = parts(...a);
    const Sx = V.reduce((s, p) => s + p[0], 0);
    const Qx = V.reduce((s, p) => s + p[0] ** 2, 0);
    const sq = (v: number) => `(t${v > 0 ? `-${v}` : `+${-v}`})^2`;
    const lin = 2 * Sx > 0 ? `-${2 * Sx}t` : `+${-2 * Sx}t`;
    const wrong: Wrong[] = chosen(...a).map((s) => [`$${ft(s.v)}$`, s.why]);
    return {
      branch: branchOf(...a),
      slots: [...a],
      answer: `$${ft(ans)}$`,
      steps: [
        `$${seg("PA")}^2+${seg("PB")}^2+${seg("PC")}^2=\\{${V.map(([x]) => sq(x)).join("+")}\\}+${Qy}=3t^2${lin}+${Qx + Qy}=3\\left(t${g > 0 ? `-${ft(g)}` : `+${ft(-g)}`}\\right)^2+${ft(c)}$이다.`,
        inside
          ? `꼭짓점 $t=${ft(g)}$이 범위 $${k}\\le t\\le ${l}$ 안에 있으므로 최솟값은 $m=${ft(m)}$이다. 최댓값은 두 끝에서의 값 가운데 큰 것이다. 가까운 끝 $t=${near}$에서의 값은 $${ft(f(near))}$이고 먼 끝 $t=${far}$에서의 값은 $${ft(M)}$이므로 $M=${ft(M)}$이다.`
          : `꼭짓점 $t=${ft(g)}$이 범위 $${k}\\le t\\le ${l}$ 밖에 있으므로 가까운 끝 $t=${near}$에서 최솟값 $m=${ft(m)}$, 먼 끝 $t=${far}$에서 최댓값 $M=${ft(M)}$이다.`,
        `따라서 $M+m=${ft(M)}+${ft(m)}=${ft(ans)}$이다.`,
      ],
      wrong,
    };
  },
  check(slots) {
    const v = slots.map(int);
    const V: Pt[] = [
      [v[0], v[1]],
      [v[2], v[3]],
      [v[4], v[5]],
    ];
    const [k, l] = [v[6], v[7]];
    need(k < l, "범위가 비었습니다.");
    // 다른 길: 두 끝과(범위 안이면) 꼭짓점에서의 값을 9 배 해서 견준다 — 갈래를 쓰지 않는다.
    const Sx = V.reduce((s, p) => s + p[0], 0);
    const Qy9 = 9 * V.reduce((s, p) => s + p[1] ** 2, 0);
    const at9 = (t3: number) =>
      V.reduce((s, p) => s + (t3 - 3 * p[0]) ** 2, 0) + Qy9;
    const cand = [at9(3 * k), at9(3 * l)];
    if (3 * k < Sx && Sx < 3 * l) cand.push(at9(Sx));
    const [hi, lo] = [Math.max(...cand), Math.min(...cand)];
    // 두 끝에서의 값을 함께 낸다 — 범위 안의 꼭짓점일 때 가까운 끝도 견주는 데 쓰인다.
    return res(
      `$${ft((hi + lo) / 9)}$`,
      [n(hi, 9), n(lo, 9)],
      [n(at9(3 * k), 9), n(at9(3 * l), 9)],
    );
  },
});
