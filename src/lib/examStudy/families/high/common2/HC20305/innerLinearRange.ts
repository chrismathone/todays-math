/**
 * 응용 · 단답형 — 이차함수 f 와 일차함수 g(x)=ax+b 에 대하여 α≤x≤β 에서 (f∘g)(x) 의 최댓값 · 최솟값.
 * 결정적인 판단: g(x)=t 로 놓으면 x 의 범위 α≤x≤β 가 t 의 범위(g(α), g(β) 사이 — a 가 음수이면 차례가 바뀐다)로 옮겨지고,
 * 옮긴 범위에서 f(t) 의 축이 안인지 밖인지로 최대 · 최소를 정한다.
 * 묶음 «합성의 치역»의 첫 유형이다.
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): 범위를 옮기지 않고 f 를 α≤x≤β 에서 봄 · 범위를 거꾸로 옮김(t 를 x 로
 * 되돌리는 식에 넣음) · 축이 범위 밖인데 꼭짓점의 값을 씀.
 * 대안: f(g(x)) 를 펼친 x 의 이차식에서 축을 찾아도 된다(검산이 이 길로 다시 센다).
 * 축이 옮긴 범위 안이고 꼭짓점의 값을 묻는 조건은 g 를 바꾸어도 답이 같을 수 있다 — 검산이 옮긴 범위의 두 끝을 중간값으로
 * 내어 g 와 x 의 범위가 해설에 닿게 한다(fix305a 4 — 끝만 넣어 맞는 문항이 열 모두였다).
 */
import { coef, E, int, n as num, need, put, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, linText, shift, steady } from "./kit";

const RANGE_MINMAX = "h1-02-12-c1";
const ASK = ["최댓값", "최솟값"];
/** 묻는 것(0 최댓값 · 1 최솟값), f(t)=c(t−h)²+k 의 c · h · k, g(x)=ax+b 의 a · b, 범위 α ≤ x ≤ β */
type A = [
  form: number,
  c: number,
  h: number,
  k: number,
  a: number,
  b: number,
  al: number,
  be: number,
];

const fAt = (c: number, h: number, k: number, t: number) =>
  c * (t - h) ** 2 + k;
/** 닫힌 범위 [lo, hi] 에서 c(t−h)²+k 의 최대 · 최소 */
function extremes(c: number, h: number, k: number, lo: number, hi: number) {
  const ends = [fAt(c, h, k, lo), fAt(c, h, k, hi)];
  const vs = h >= lo && h <= hi ? [...ends, k] : ends;
  return {
    max: Math.max(...vs),
    min: Math.min(...vs),
    inside: h >= lo && h <= hi,
  };
}
export function partsILR(
  form: number,
  c: number,
  h: number,
  k: number,
  a: number,
  b: number,
  al: number,
  be: number,
) {
  const [lo, hi] = [a * al + b, a * be + b].sort((x, y) => x - y);
  const e = extremes(c, h, k, lo, hi);
  const pick = (x: { max: number; min: number }) =>
    form === 0 ? x.max : x.min;
  const value = pick(e);
  // 범위를 거꾸로 옮김: t=(x−b)/a 로 넣음
  const inv = [(al - b) / a, (be - b) / a].sort((x, y) => x - y);
  // 꼭짓점을 쓸 자리(c>0 의 최솟값 · c<0 의 최댓값)에서 축이 밖인데 꼭짓점 값을 씀
  const vertexAsked = (c > 0 && form === 1) || (c < 0 && form === 0);
  return {
    lo,
    hi,
    inside: e.inside,
    value,
    vertexAsked,
    errors: {
      noShift: pick(extremes(c, h, k, al, be)),
      inverse:
        Number.isInteger(inv[0]) && Number.isInteger(inv[1])
          ? pick(extremes(c, h, k, inv[0]!, inv[1]!))
          : NaN,
      vertex: vertexAsked && !e.inside ? k : NaN,
    },
  };
}
const fPoly = (c: number, h: number, k: number) =>
  C([c, -2 * c * h, c * h * h + k]);

/** 인쇄된 f · g 로 f(g(x)) 를 x 의 이차식으로 펼쳐 x 의 축과 범위 끝에서 직접 잰다(저작 식과 따로) */
const at1 = (g: ReturnType<typeof E>, x: number) => int(put(g, "x", x));
function solveSlots(slots: readonly string[], form: number) {
  const f = E(slots[0]);
  const g = E(slots[1]);
  const [al, be] = [
    int(coef(E(slots[2]), "x", 0)),
    int(coef(E(slots[3]), "x", 0)),
  ];
  need(al < be, "범위");
  const fg = put(f, "x", g);
  const [A, B, Cc] = [2, 1, 0].map((d) => int(coef(fg, "x", d)));
  need(A !== 0, "이차가 아님");
  const at = (x: number) => A * x * x + B * x + Cc;
  const axis = -B / (2 * A);
  const vs = [at(al), at(be), ...(axis >= al && axis <= be ? [at(axis)] : [])];
  const v = form === 0 ? Math.max(...vs) : Math.min(...vs);
  need(Number.isInteger(v), "답이 정수가 아님");
  // 옮긴 범위의 두 끝 — 해설에 적히는 중간값(꼭짓점이 답이어도 g 와 x 의 범위가 여기에 닿는다)
  const [lo, hi] = [at1(g, al), at1(g, be)].sort((x, y) => x - y);
  return { v, axis, lo, hi };
}

export const innerLinearRange = spec<A>({
  key: "inner-linear-compose-minmax",
  format: "단답형",
  difficulty: "응용",
  title: "안쪽이 일차함수인 합성함수의 최대 · 최소",
  ability: "reasoning",
  plan: "g(x)=t 로 놓아 x 의 범위를 t 의 범위로 옮기고, 옮긴 범위에서 f(t) 의 축이 안인지 밖인지로 최댓값 · 최솟값을 구한다.",
  why: "f 에 들어가는 값은 x 가 아니라 g(x) 이다 — x 의 범위를 g 로 옮긴 범위에서 f 의 축의 위치를 보아야 한다.",
  concepts: [7],
  pre: [RANGE_MINMAX],
  bundle: "합성의 치역",
  idle: {
    slots: [2, 3],
    why: "최댓값 · 최솟값은 옮긴 범위의 한쪽 끝이나 꼭짓점에서 나므로, 범위의 다른 끝을 1 바꾸어도 답이 같을 수 있다.",
  },
  prompt: ASK.map(
    (q) =>
      `두 함수 $f(x)=@$, $g(x)=@$에 대하여 $@\\le x\\le @$에서 함수 $(f\\circ g)(x)$의 ${q}을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "f(t)=c(t−h)²+k 의 c 는 ±1 · 2, h 는 −3 ~ 4, k 는 −9 ~ 9, g(x)=ax+b 의 a 는 ±2 · ±3, b 는 −3 ~ 3, 범위 α < β 는 −3 ~ 3",
    when: "범위를 옮기지 않은 값 · 범위를 거꾸로 옮긴 값 · 축이 밖인데 꼭짓점을 쓴 값이 정답과 다르다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    // 갈래마다 많아야 절반 — 범위의 끝만 넣어 맞는 문항이 절반을 넘지 않는다(fix305a 4)
    branch: "꼭짓점의 값이 답 / 범위의 끝 값이 답",
    load: "답의 절댓값 200 이하",
    each: () => {
      const out: A[] = [];
      for (const [form, c, h, k, a, b, al, be] of grid(
        [0, 1],
        [1, -1, 2],
        [-3, -2, -1, 1, 2, 3, 4],
        [-9, -7, -6, -5, -3, -2, -1, 1, 2, 4, 5, 6, 7, 9],
        [2, -2, 3, -3],
        [-3, -2, -1, 1, 2, 3],
        [-3, -2, -1, 0, 1],
        [0, 1, 2, 3],
      ))
        if (al < be && be - al <= 3) out.push([form, c, h, k, a, b, al, be]);
      // 후보가 많아 검산(펼쳐 다시 셈)이 차시 시험의 시간을 넘는다 — 흩은 뒤 앞의 6000 만 본다
      return spread(out, "h2-0305-inner-linear-range").slice(0, 6000);
    },
    test: (form, c, h, k, a, b, al, be) => {
      const t = partsILR(form, c, h, k, a, b, al, be);
      if (Math.abs(t.value) > 200) return "답이 큼";
      if (t.value === 0) return "답이 0";
      // 축이 끝에 놓이면 «안 · 밖»이 갈리지 않는다
      if (h === t.lo || h === t.hi) return "축이 끝";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = [fPoly(c, h, k).tex, linText(a, b), String(al), String(be)];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots, form).v !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      // 범위의 두 끝은 `idle` — 꼭짓점이나 한쪽 끝에서 최대 · 최소가 나면 다른 끝은 답에 닿지 않는다
      if (
        steady(slots.slice(0, 2), (s) =>
          (({ v, lo, hi }) => `${v}|${lo}|${hi}`)(
            solveSlots([...s, ...slots.slice(2)], form),
          ),
        )
      )
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // f 와 옮긴 범위가 같으면 g 와 x 의 범위만 바꾼 같은 문항이다.
    same: (form, c, h, k, a, b, al, be) => {
      const t = partsILR(form, c, h, k, a, b, al, be);
      // fix305a 5: 옮긴 범위를 f 의 축에서 잰 값과 꼭짓점을 묻는지로 잡는다 — c 의 부호, k, t 의 부호를 지우고 |c| 는 남긴다(51 · 59)
      const [u, v] = [t.lo - h, t.hi - h];
      const r = [u, v].join("|") < [-v, -u].join("|") ? [u, v] : [-v, -u];
      return [
        `h2f5:ilr:${form}|${c}|${h}|${k}|${t.lo}|${t.hi}`,
        `h2f5:ilrr:${t.vertexAsked}|${Math.abs(c)}|${r.join("|")}`,
      ];
    },
    count: 10,
  },
  make(form, c, h, k, a, b, al, be) {
    const t = partsILR(form, c, h, k, a, b, al, be);
    const f = fPoly(c, h, k);
    const g = linText(a, b);
    const vf = (v: number) => fAt(c, h, k, v);
    const ends = `$f(${t.lo})=${vf(t.lo)}$, $f(${t.hi})=${vf(t.hi)}$`;
    const ctex = c === 1 ? "" : c === -1 ? "-" : `${c}`;
    return {
      branch:
        t.inside && t.vertexAsked ? "꼭짓점의 값이 답" : "범위의 끝 값이 답",
      form,
      slots: [f.tex, g, String(al), String(be)],
      answer: `$${t.value}$`,
      steps: [
        `$g(x)=t$로 놓으면 $(f\\circ g)(x)=f(t)$이다. $g(${al})=${a * al + b}$, $g(${be})=${a * be + b}$이므로 $${al}\\le x\\le ${be}$에서 $${t.lo}\\le t\\le ${t.hi}$이다.`,
        `$f(t)=${ctex}(${shift(h, "t")})^2${k > 0 ? `+${k}` : k}$이므로 축은 $t=${h}$이고, 이것은 $${t.lo}\\le t\\le ${t.hi}$의 ${t.inside ? "안" : "밖"}에 있다.`,
        t.inside
          ? `${ends}, $f(${h})=${k}$이므로 구하는 ${ASK[form]}은 $${t.value}$이다.`
          : `${ends}이므로 구하는 ${ASK[form]}은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 f · g 로 f(g(x)) 를 x 의 이차식으로 펼쳐 x 의 축을 다시 찾고, 범위 끝 · 축에서 잰다.
    const s = solveSlots(slots.map(String), form);
    return res(num(s.v), [num(s.lo)], [num(s.hi)]);
  },
});
