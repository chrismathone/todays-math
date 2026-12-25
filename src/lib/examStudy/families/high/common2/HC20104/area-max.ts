/**
 * 4-28 포물선 위를 움직이는 꼭짓점과 무게중심이 만드는 넓이의 최댓값 (심화중 · 단답형 · 그림 없음). 설계 §4(원 #31 —
 * 공통수학1 HC10214 제한된 범위에서 이차함수의 최대 · 최소).
 *
 * 판단: 변 AB 가 x축에 평행하다. ① 무게중심 G 와 변 AB 사이의 거리는 C 와 변 AB 사이의 거리의 1/3 이라 넓이도 1/3 이다.
 * ② 높이는 |(t − v)² − K| 이고, 범위 안에서 이 식이 음수와 양수를 다 지나므로 절댓값이 가장 큰 곳을 찾아야 한다.
 * 갈래: 꼭짓점이 범위 안(꼭짓점에서의 값 −K 의 절댓값이 가장 크다) / 범위 밖(식이 한쪽으로만 늘어 음수인 끝의 절댓값이 가장
 * 크다). 거름: 절댓값을 빼고 최댓값만 본 풀이 · 범위 안이면 두 끝만 본 풀이 · 범위 밖이면 꼭짓점의 값을 쓴 풀이가 정답과 다르다.
 * 범위의 끝을 하나 1 만큼 옮겨도 답과 풀이의 값이 그대로인 조건(그 끝이 풀이에 드러나지 않는다)은 버린다.
 *
 * 재검토 HC20104a-11: 앞 판은 열 문항 모두 «가장 낮은 점» 쪽의 절댓값이 커서 최저점만 보아도 맞았다. 꼭짓점이 범위 밖인
 * 다섯과 앞 판의 231 은 범위를 넓혀 위쪽 끝의 값이 이기게 했다(검토의 표). 이제 최저점만 본 풀이는 넷에서, 절댓값을 빼고
 * 최댓값만 본 풀이는 여섯에서 맞는다 — 어느 쪽도 두 값을 견주지 않고는 열 문항을 다 맞히지 못한다.
 *
 * 재검토 HC20104b-3: 범위 밖의 다섯은 꼭짓점의 값이 늘 먼 끝의 값보다 작아, 꼭짓점이 범위 안인지 보지 않고 꼭짓점과 두
 * 끝을 모두 넣어도 열 문항이 다 맞았다. 다섯의 범위를 좁혀 꼭짓점의 절댓값이 두 끝보다 크게 했고(넣으면 틀린다), 217 은
 * 범위 안으로 옮기려 했다. 208 은 뺐다. 검토의 표에서 215 의 «-2 이상 0 이하»는 «주어진 수에 0 이 있다» 거름에 걸려
 * «-2 이상 1 이하»로 했다(답 5 는 같다). 아홉이면 갈래 둘(안 다섯 · 밖 넷)에서 한 갈래가 전체의 절반을 넘어 고르는 틀이
 * 하나를 버리므로, 마지막 안쪽 문항 217 도 뺐다. 여덟 가운데 두 끝만 견줌 · 꼭짓점을 늘 넣음 · 최저점만 봄이 넷씩 맞는다.
 *
 * 같은 수: 변 AB 의 길이, 꼭짓점과 변 AB 사이의 거리, 꼭짓점에서 범위의 두 끝까지의 거리(평행이동 · 뒤집기).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, ft, seg } from "./kit";

const KEY = "area-max";
/** A(a1, h), B(b1, h), y = x² + px + q, k ≤ t ≤ l (만들 때는 같은 h 를 두 번 찍는다) */
type Args = [
  a1: number,
  h: number,
  b1: number,
  h2: number,
  p: number,
  q: number,
  k: number,
  l: number,
];
const BRANCH = ["꼭짓점이 범위 안", "꼭짓점이 범위 밖"] as const;

/** 꼭짓점 v, 꼭짓점에서의 값 −K 인 (t − v)² − K 의 범위 [k, l] 에서 절댓값의 최댓값과 풀이에 드러나는 값 */
const onRange = (v: number, K: number, k: number, l: number) => {
  const u = (t: number) => (t - v) ** 2 - K;
  const inside = k < v && v < l;
  const ends = [u(k), u(l)];
  const most = Math.max(...ends.map(Math.abs), inside ? K : 0);
  return {
    inside,
    ends,
    most,
    shown: [...ends, most, ...(inside ? [-K] : [])],
  };
};
const parts = (...[a1, h, b1, , p, q, k, l]: Args) => {
  const v = -p / 2;
  const f = (t: number) => t * t + p * t + q;
  const w = Math.abs(b1 - a1);
  const K = h - f(v);
  const r = onRange(v, K, k, l);
  const [uk, ul] = r.ends;
  return { v, f, w, K, uk, ul, ...r, ans: (w * r.most) / 6 };
};
function fragile(...x: Args): boolean {
  const { v, K, w, most, shown } = parts(...x);
  const [k, l] = [x[6], x[7]];
  for (const [k2, l2] of [
    [k - 1, l],
    [k + 1, l],
    [k, l - 1],
    [k, l + 1],
  ]) {
    if (k2 >= l2) continue;
    const r = onRange(v, K, k2, l2);
    if (r.most !== most) continue;
    // 검산이 내는 값: 범위 안이면 꼭짓점의 값, 두 끝의 값, 넓이
    const facts = [...r.ends, ...(r.inside ? [-K] : [])];
    if (
      facts.every((s) => shown.includes(s)) &&
      (w * r.most) / 2 === (w * most) / 2
    )
      return true;
  }
  return false;
}
function bad(...x: Args): string | false {
  const [a1, h, b1, h2, p, q, k, l] = x;
  const { v, w, K, uk, ul, inside, most } = parts(...x);
  const neg = uk < 0 ? uk : ul;
  return (
    (h !== h2 && "두 점의 y좌표가 다르다") ||
    ([a1, h, b1, q, k, l].some((s) => s === 0) && "주어진 수에 0 이 있다") ||
    ((p === 0 || Math.abs(p) === 1) && "일차항의 계수가 0 이나 ±1 이다") ||
    (K <= 0 && "꼭짓점이 변 AB 보다 아래에 있지 않다") ||
    ((uk === 0 || ul === 0) && "범위의 끝에서 세 점이 한 직선 위에 있다") ||
    ((v === k || v === l) && "꼭짓점이 범위의 끝이다") ||
    (Math.max(uk, ul) <= 0 && "절댓값을 빼도 답이 같다") ||
    (inside &&
      Math.max(Math.abs(uk), Math.abs(ul)) === K &&
      "범위 안의 꼭짓점과 끝에서 높이가 같다") ||
    (!inside &&
      (uk * ul >= 0 || -neg === Math.max(uk, ul)) &&
      "범위 밖일 때 두 끝의 부호가 같거나 절댓값이 같다") ||
    (most === K && !inside && "꼭짓점의 값을 써도 답이 같다") ||
    (fragile(...x) && "범위의 끝을 1 만큼 옮겨도 답과 풀이의 값이 같다") ||
    (w < 2 && "변 AB 가 짧다") ||
    (Math.abs(q) > 15 && "상수항이 크다") ||
    ([k, l].some((s) => Math.abs(s) > 10) && "범위의 끝이 크다")
  );
}
const branchOf = (...x: Args) => (parts(...x).inside ? BRANCH[0] : BRANCH[1]);
const keyOf = (...x: Args) => {
  const { v, w, K } = parts(...x);
  const [k, l] = [x[6], x[7]];
  const a = [k - v, l - v];
  const b = [v - l, v - k];
  const s = a.join(",") < b.join(",") ? a : b;
  return `amax:${w}|${K}|${s.join(",")}`;
};

export const areaMax = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "포물선 위를 움직이는 꼭짓점과 무게중심이 만드는 넓이의 최댓값",
  ability: "reasoning",
  plan: "삼각형 GAB 의 넓이가 삼각형 ABC 의 넓이의 1/3 임을 쓰고, 점 C 와 변 AB 사이의 거리를 t 의 이차식의 절댓값으로 나타낸 뒤, 꼭짓점이 범위 안인지 밖인지에 따라 절댓값이 가장 큰 곳을 찾는다.",
  why: "무게중심이 높이를 1/3 으로 줄인다는 것과, 높이가 절댓값이라 이차식이 음수인 쪽에서 최대가 될 수 있으며 그 자리가 꼭짓점이 범위 안인지에 따라 갈린다는 것을 함께 읽어야 한다.",
  concepts: [1],
  pre: ["h1-02-12-c1"],
  signed: true,
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$과 이차함수 $y=x^2+@x+@$의 그래프 위를 움직이는 점 $${P("C")}$가 있다. 점 $${P("C")}$의 $x$좌표가 $@$ 이상 $@$ 이하일 때, 삼각형 $${P("ABC")}$의 무게중심 $${P("G")}$에 대하여 삼각형 $${P("GAB")}$의 넓이의 최댓값을 구하시오. (단, 세 점 $${P("A")}$, $${P("B")}$, $${P("C")}$는 한 직선 위에 있지 않다.)`,
  args: [],
  more: {
    domain:
      "두 점의 좌표와 범위의 끝은 0 이 아닌 정수(범위의 끝은 절댓값 10 이하), 꼭짓점의 x좌표는 -4 ~ 4 의 정수, 상수항은 절댓값 15 이하",
    when: "꼭짓점이 변 AB 보다 아래에 있고, 범위의 한 끝에서는 점 C 가 변 AB 보다 위에 있다. 높이가 가장 큰 곳이 둘로 갈리지 않는다(범위 밖이면 두 끝의 부호가 다르다). 범위의 끝을 1 만큼 옮기면 풀이의 값이 바뀐다.",
    branch: BRANCH.join(" / "),
    load: "상수항 절댓값 15 이하",
    // 재검토 HC20104a-11: 앞 판의 열(고른 차례 그대로)에서 범위만 바꾸었다 — 앞 판의 231 은 -6 ~ 2 → -6 ~ 4, 232 는
    // 1 ~ 3 → 1 ~ 5, 224 는 1 ~ 3 → 1 ~ 5, 226 은 -5 ~ -2 → -7 ~ -2, 228 은 -2 ~ 2 → -4 ~ 2, 230 은 -8 ~ -4 → -10 ~ -4.
    // 재검토 HC20104b-3: 208 · 217 을 빼고 209 · 211 · 213 · 215 의 범위를 바꾸었다.
    each: (): Args[] => [
      [2, 6, 10, 6, 2, -6, 2, 4],
      [4, 2, 6, 2, -6, -10, 1, 8],
      [3, 5, 10, 5, 2, -9, 2, 4],
      [-5, -2, -2, -2, -6, -13, -2, 6],
      [-1, 3, -6, 3, 2, -10, -6, -4],
      [-4, 2, 3, 2, 2, -14, -3, 4],
      [-3, -2, -1, -2, -8, -7, -2, 1],
      [-6, 4, -13, 4, 8, -4, -6, 1],
    ],
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 8,
    // 절댓값을 빼고 이차식의 최댓값만 본 답
    drop: (...x) => {
      const { w, uk, ul } = parts(...x);
      return `$${ft((w * Math.max(uk, ul)) / 6)}$`;
    },
    audit(...x) {
      // 다른 길: 범위를 잘게 나누어 무게중심으로 넓이를 직접 잰다.
      const [a1, h, b1, , , , k, l] = x;
      const { f, ans } = parts(...x);
      let best = 0;
      for (let i = 0; i <= 8000; i++) {
        const t = k + ((l - k) * i) / 8000;
        const G = [(a1 + b1 + t) / 3, (2 * h + f(t)) / 3];
        best = Math.max(best, Math.abs((b1 - a1) * (G[1] - h)) / 2);
      }
      return Math.abs(best - ans) > 1e-3 ? "잘게 잰 넓이와 다르다" : false;
    },
  },
  make(...x) {
    const [a1, h, b1, , p, q, k, l] = x;
    const { v, w, K, uk, ul, inside, most, ans } = parts(...x);
    const sq = `(t${v > 0 ? `-${v}` : `+${-v}`})^2-${K}`;
    const [lowT, low, highT, high] = uk < ul ? [k, uk, l, ul] : [l, ul, k, uk];
    return {
      branch: branchOf(...x),
      slots: [a1, h, b1, h, p, q, k, l],
      answer: `$${ft(ans)}$`,
      steps: [
        `변 $${P("AB")}$는 $x$축에 평행하고 $${seg("AB")}=${w}$이다. 무게중심 $${P("G")}$의 $y$좌표와 $${h}$의 차는 점 $${P("C")}$의 $y$좌표와 $${h}$의 차의 $\\dfrac{1}{3}$이므로 삼각형 $${P("GAB")}$의 넓이는 삼각형 $${P("ABC")}$의 넓이의 $\\dfrac{1}{3}$이다.`,
        `$${P("C")}(t, t^2${p > 0 ? `+${p}` : p}t${q > 0 ? `+${q}` : q})$라 하면 점 $${P("C")}$와 변 $${P("AB")}$ 사이의 거리는 $|t^2${p > 0 ? `+${p}` : p}t${q - h > 0 ? `+${q - h}` : q - h}|=|${sq}|$이다.`,
        inside
          ? `꼭짓점 $t=${v}$가 범위 $${k}\\le t\\le ${l}$ 안에 있으므로 $${sq}$의 값은 $t=${v}$일 때 최솟값 $${-K}$이고, 범위의 두 끝 $t=${k}$, $t=${l}$에서 각각 $${uk}$, $${ul}$이다. ${
              most === K
                ? `두 끝에서의 값의 절댓값이 $${K}$보다 작으므로 절댓값의 최댓값은 $${K}$이다.`
                : `$t=${highT}$에서의 값 $${high}$이 $|${-K}|$보다 크므로 절댓값의 최댓값은 $${most}$이다.`
            }`
          : `꼭짓점 $t=${v}$가 범위 $${k}\\le t\\le ${l}$ 밖에 있으므로 $${sq}$의 값은 $t=${lowT}$일 때 최솟값 $${low}$, $t=${highT}$일 때 최댓값 $${high}$이다. ${
              -low > high
                ? `$|${low}|>${high}$이므로`
                : `$${high}>|${low}|$이므로`
            } 절댓값의 최댓값은 $${most}$이다.`,
        `삼각형 $${P("ABC")}$의 넓이의 최댓값은 $\\dfrac{1}{2}\\times ${w}\\times ${most}=${ft((w * most) / 2)}$이다.`,
        `따라서 삼각형 $${P("GAB")}$의 넓이의 최댓값은 $\\dfrac{1}{3}\\times ${ft((w * most) / 2)}=${ft(ans)}$이다.`,
      ],
    };
  },
  check(slots) {
    const [a1, ay, b1, by, p, q, k, l] = slots.map(int);
    need(k < l, "범위가 비었습니다.");
    // 다른 길: 외적 g(t) = (B − A) × (C(t) − A) 는 t 의 이차식이다. 두 끝과(범위 안이면) 꼭짓점에서 |g| 를 견준다.
    const g = (t: number) =>
      (b1 - a1) * (t * t + p * t + q - ay) - (by - ay) * (t - a1);
    const lead = b1 - a1;
    need(lead !== 0, "두 점의 x좌표가 같습니다.");
    const top = -(lead * p - (by - ay)) / (2 * lead);
    const inside = k < top && top < l;
    const pts = [k, l, ...(inside ? [top] : [])];
    const most = Math.max(...pts.map((t) => Math.abs(g(t))));
    // 꼭짓점에서의 g 를 변 AB 의 x 길이로 나눈 값(변 AB 가 x축에 평행하면 꼭짓점에서의 높이에 부호를 붙인 것)
    const atTop = Math.round(g(top) * 4 * lead);
    const ends = [n(g(k), lead), n(g(l), lead)];
    return inside
      ? res(`$${ft(most / 6)}$`, [n(atTop, 4 * lead * lead)], ends, [
          n(most, 2),
        ])
      : res(`$${ft(most / 6)}$`, ends, [n(most, 2)]);
  },
});
