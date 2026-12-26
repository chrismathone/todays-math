/**
 * 심화중 · 단답형(fix305a 13 — 심화상에서 내림) — 정의역이 {x | x≥d} 인 이차함수 f(x)=ax²+bx+k(k 는 상수)와 이차함수 g 에 대하여 (g∘f)(x) 의 최솟값이
 * 주어질 때 k(설계 유형 23).
 * 결정적인 판단: f 의 치역 [q, ∞) 의 끝 q 가 k 에 따라 움직인다 — f 의 축 x=p 가 정의역 안(p>d)이면 q=f(p)=k−ap², 밖이면
 * q=f(d) 다. g 의 축 t=h 가 치역 안이면 최솟값은 g 의 꼭짓점의 값 c 이고, 밖(q>h)이면 끝 t=q 에서의 값 g(q) 다.
 *   꼴 0: 최솟값 m(>c) — 꼭짓점의 값이 아니므로 축은 밖이다. g(q)=m 을 풀면 q 가 둘인데 q>h 인 것만 남긴다.
 *   꼴 1: 최솟값이 c — 축이 치역 안(q≤h)이어야 하므로 k 의 최댓값을 묻는다.
 * 축이 정의역 안인 f 는 싣지 않는다 — 그때는 d 를 바꾸어도 답이 같다(변조 시험). 그래서 «축이 정의역 밖이라 끝 f(d) 가 치역의 끝»이
 * 늘 쓰이고, 꼭짓점의 값을 끝으로 잡는 오해가 오답이 된다.
 * 정의역을 x≥d(d 는 1 · 2)로 둔 까닭: 실수 전체이면 f 의 치역이 꼭짓점의 값만으로 정해져 일차항의 부호를 바꾸어도 답이 같고,
 * x≥0 이면 축이 밖일 때 q=f(0)=k 라 f 의 계수가 답에 들지 않는다(둘 다 변조 시험이 잡는다).
 * 묶음 «합성의 치역»: 22 는 치역이 정해진 f 였고, 이 유형은 상수에 따라 움직이는 치역을 거꾸로 맞춘다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 꼴 0 — q<h 인 근을 남김 · f 의 최솟값을 m 으로 봄(g 를 빠뜨림) /
 * 두 꼴 — 정의역을 보지 않고 꼭짓점의 값을 끝으로 봄(축이 밖일 때) · 정의역의 끝 f(d) 를 끝으로 봄(축이 안일 때) ·
 * g 의 꼭짓점의 값을 끝으로 봄(꼴 1).
 * 검산은 식을 풀지 않는다 — 정수 k 를 차례로 넣어 (g∘f)(x) 의 최솟값을 x≥d 의 극값 후보 자리에서 재고, 조건에 맞는 k 를 모은다.
 */
import { coef, E, int, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, steady } from "./kit";

/** 꼴, 정의역의 끝 d, f 의 a · 축 p, g(t)=(t−h)²+c 의 h · c, 꼴 0 의 거리 r(m=c+r²) */
type A = [
  form: number,
  d: number,
  a: number,
  p: number,
  h: number,
  c: number,
  r: number,
];

/** q=k−lift 의 lift: 축이 안이면 ap², 밖이면 f(d)=k+ad²−2apd 이므로 −(ad²−2apd) */
const liftOf = (d: number, a: number, p: number, inside: boolean) =>
  inside ? a * p * p : 2 * a * p * d - a * d * d;
export function partsCK(...[form, d, a, p, h, c, r]: A) {
  const inside = p > d;
  const lift = liftOf(d, a, p, inside);
  const q = form === 0 ? h + r : h;
  const shared = {
    // 정의역을 보지 않음 · 축이 안인데 정의역의 끝을 끝으로 봄 — 둘 다 «반대쪽» lift 로 셈
    otherEnd: q + liftOf(d, a, p, !inside),
  };
  if (form === 0) {
    const m = c + r * r;
    return {
      m,
      q,
      lift,
      inside,
      value: q + lift,
      errors: { ...shared, wrongRoot: h - r + lift, innerOnly: m + lift },
    };
  }
  return {
    m: c,
    q,
    lift,
    inside,
    value: q + lift,
    errors: { ...shared, innerOnly: c + lift },
  };
}
const fTex = (a: number, p: number) => C([a, -2 * a * p, 0]).tex;
const gTex = (h: number, c: number) => C([1, -2 * h, h * h + c]).tex;
const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `${v}` : "");

/** 인쇄된 정의역의 끝 · f(상수항 k 를 뺀 칸) · g · 최솟값으로 정수 k 를 넣어 보며 조건에 맞는 k 를 모은다(저작 식과 따로) */
function solveSlots(slots: readonly string[], form: number) {
  const d = int(coef(E(slots[0]), "x", 0));
  const f0 = E(slots[1]);
  const g = E(slots[2]);
  const m = int(coef(E(slots[3]), "x", 0));
  const [fa, fb] = [2, 1].map((e) => int(coef(f0, "x", e)));
  const [ga, gb] = [2, 1].map((e) => int(coef(g, "x", e)));
  need(fa > 0 && ga > 0, "아래로 볼록이 아님");
  const gc = int(coef(g, "x", 0));
  need(int(coef(f0, "x", 0)) === 0, "f 칸에 상수항");
  const minOf = (k: number) => {
    // g(f(x)) 를 x 의 값마다 바로 계산한다
    const at = (x: number) => {
      const y = fa * x * x + fb * x + k;
      return ga * y * y + gb * y + gc;
    };
    // x≥d 에서: 끝 x=d · f 의 축 · f(x)=(g 의 축)인 x
    const xs = [d, -fb / (2 * fa)];
    const t = -gb / (2 * ga);
    const D = fb * fb - 4 * fa * (k - t);
    if (D >= 0)
      for (const s of [-1, 1]) xs.push((-fb + s * Math.sqrt(D)) / (2 * fa));
    return Math.min(...xs.filter((x) => x >= d - 1e-12).map(at));
  };
  const hits: number[] = [];
  for (let k = -80; k <= 80; k++)
    if (Math.abs(minOf(k) - m) < 1e-6) hits.push(k);
  need(hits.length > 0, "맞는 k 가 없다");
  if (form === 0) {
    need(hits.length === 1, "맞는 k 가 하나가 아니다");
    return hits[0]!;
  }
  // 꼴 1: k 가 작아질수록 치역이 넓어져 계속 맞는다 — 가장 큰 k, 그리고 아래로 끝까지 이어지는지
  const top = Math.max(...hits);
  need(top < 80 && hits.length === top + 81, "맞는 k 가 구간이 아니다");
  return top;
}

export const composeMinK = spec<A>({
  key: "compose-min-find-constant",
  format: "단답형",
  difficulty: "심화중",
  title: "합성함수의 최솟값이 주어질 때 상수",
  ability: "reasoning",
  plan: "f 의 축이 정의역 안인지로 f 의 치역의 끝 q 를 k 로 나타내고, g 의 축이 그 치역 안이면 최솟값이 g 의 꼭짓점의 값, 밖이면 g(q) 임을 써서 주어진 최솟값에 맞는 경우를 고른 뒤 q, 다시 k 를 구한다.",
  why: "최솟값이 g 의 꼭짓점의 값과 같은지 다른지가 g 의 축이 치역 안인지 밖인지를 정하고, 치역의 끝은 f 의 축이 정의역 안인지로 정해진다 — 밖이면 g(q)=m 의 두 근 가운데 축보다 큰 것만 남는다.",
  concepts: [7],
  pre: [],
  bundle: "합성의 치역",
  prompt: [
    "정의역이 $\\{x\\mid x\\ge @\\}$인 함수 $f(x)=@+k$와 함수 $g(x)=@$에 대하여 함수 $(g\\circ f)(x)$의 최솟값이 $@$일 때, 상수 $k$의 값을 구하시오.",
    "정의역이 $\\{x\\mid x\\ge @\\}$인 함수 $f(x)=@+k$와 함수 $g(x)=@$에 대하여 함수 $(g\\circ f)(x)$의 최솟값이 $@$이 되도록 하는 실수 $k$의 최댓값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "정의역 x≥d 의 d 는 1 · 2, f(x)=ax²−2apx+k 의 a 는 1 · 2, p 는 −2 ~ 1(0 아님 · d 보다 작아 f 의 축이 정의역 밖), g(t)=(t−h)²+c 의 h 는 −4 ~ 4, c 는 −6 ~ 6, 꼴 0 의 m=c+r²(r 은 1 ~ 4)",
    when: "꼴 0: 버릴 근을 남긴 값 · g 를 빠뜨린 값 · 치역의 끝을 반대쪽(꼭짓점 ↔ 정의역의 끝)으로 잡은 값이 정답과 다르다. 꼴 1: 반대쪽 끝으로 잡은 값과 g 의 꼭짓점의 값을 끝으로 본 값이 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "최솟값이 g 의 꼭짓점의 값과 다름 / 같음",
    load: "k 의 절댓값 40 이하",
    each: () => {
      const out: A[] = [];
      for (const [form, d, a, p, h, c, r] of grid(
        [0, 1],
        [1, 2],
        [1, 2],
        [-2, -1, 1, 2, 3, 4],
        [-4, -3, -2, -1, 0, 1, 2, 3, 4],
        [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
        [1, 2, 3, 4],
      ))
        // 축이 정의역 안(p>d)이면 정의역의 끝 d 를 바꾸어도 답이 같다(변조 시험) — 축이 밖인 f 만 싣는다
        if ((form === 0 || r === 1) && p < d)
          out.push([form, d, a, p, h, c, r]);
      // 후보의 검산(정수 k 를 차례로 넣음)이 차시 시험의 시간을 넘는다 — 흩은 뒤 앞의 1200 만 본다
      return spread(out, "h2-0305-compose-min-k").slice(0, 1200);
    },
    test: (...a) => {
      const [form, d, aa, p, h, c] = a;
      const t = partsCK(...a);
      if (Math.abs(t.value) > 40) return "답이 큼";
      if (t.value === 0) return "답이 0";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      if (t.m === 0) return "최솟값이 0";
      const slots = [String(d), fTex(aa, p), gTex(h, c), String(t.m)];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots, form) !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      // 꼴 1 의 최솟값 칸은 g 의 꼭짓점의 값이어야 뜻이 서므로 앞의 세 칸만 바꾸어 본다
      const free = form === 0 ? slots : slots.slice(0, 3);
      const rest = slots.slice(free.length);
      if (
        steady(free, (s) => {
          try {
            return String(solveSlots([...s, ...rest], form));
          } catch {
            return "던짐";
          }
        })
      )
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // g 와 k 를 함께 옮긴 것(h · c · m 을 같은 만큼)은 같은 문항이다 — 꼴 · 정의역 · f · r 로 잰다.
    same: (form, d, a, p, _h, _c, r) => [
      `h2f5:cmk:${form}|${d}|${a}|${p}|${form === 0 ? r : 0}`,
    ],
    count: 6,
    // 묶음의 바탕(안쪽의 치역을 바깥의 정의역으로)을 빼면 f 의 최솟값을 주어진 최솟값으로 본다
    drop: (...a) => `$${partsCK(...a).errors.innerOnly}$`,
  },
  make(...a) {
    const [form, d, aa, p, h, c, r] = a;
    const t = partsCK(...a);
    const vx = `${aa === 1 ? "" : aa}(x${p > 0 ? `-${p}` : `+${-p}`})^2`;
    const qTex = `k${signed(-t.lift)}`;
    const end = t.inside
      ? `$f(x)=${vx}+k-${aa * p * p}$의 축 $x=${p}$가 정의역 안에 있으므로 $f$의 최솟값은 $f(${p})=${qTex}$`
      : `$f(x)=${vx}+k-${aa * p * p}$의 축 $x=${p}$가 정의역 밖에 있어 $x\\ge ${d}$에서 $f$는 증가하므로 $f$의 최솟값은 $f(${d})=${qTex}$`;
    return {
      branch:
        form === 0
          ? "최솟값이 g 의 꼭짓점의 값과 다름"
          : "최솟값이 g 의 꼭짓점의 값과 같음",
      form,
      slots: [String(d), fTex(aa, p), gTex(h, c), String(t.m)],
      answer: `$${t.value}$`,
      steps: [
        `${end}이다. $f(x)=t$로 놓으면 $t\\ge ${qTex}$이고, $(g\\circ f)(x)=g(t)=(t${signed(-h)})^2${signed(c)}$이다.`,
        form === 0
          ? `최솟값 $${t.m}$이 $g$의 꼭짓점의 값 $${c}$와 다르므로 축 $t=${h}$는 $t\\ge ${qTex}$의 밖에 있고, 최솟값은 $g(${qTex})$이다.`
          : `최솟값이 $g$의 꼭짓점의 값 $${c}$이려면 축 $t=${h}$가 $t\\ge ${qTex}$의 안에 있어야 하므로 $${qTex}\\le ${h}$이다.`,
        form === 0
          ? `$(${qTex}${signed(-h)})^2${signed(c)}=${t.m}$에서 $${qTex}=${h + r}$ 또는 $${qTex}=${h - r}$인데, $${qTex}>${h}$이므로 $${qTex}=${t.q}$이다.`
          : `$${qTex}\\le ${h}$에서 $k\\le ${t.value}$이다.`,
        form === 0
          ? `따라서 $k=${t.value}$이다.`
          : `따라서 $k$의 최댓값은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 정수 k 를 차례로 넣어 x≥d 에서 (g∘f)(x) 의 최솟값을 재고, 조건에 맞는 k 를 모은다.
    return res(num(solveSlots(slots.map(String), form)));
  },
});
