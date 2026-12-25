/**
 * 심화하 · 단답형(fix305a 3 — 응용에서 올림) — 두 이차함수 f, g 에 대하여 α≤x≤β 에서 (g∘f)(x) 의 최댓값 · 최솟값(설계 유형 21).
 * 결정적인 판단: f(x)=t 로 놓으면 t 의 범위는 α≤x≤β 에서 f 의 치역이다 — 두 끝의 값만이 아니라 f 의 축이 범위 안이면
 * 꼭짓점의 값까지 넣어 치역 m≤t≤M 을 구하고, 그 범위에서 g(t) 의 축이 안인지 밖인지로 최대 · 최소를 정한다.
 * 묶음 «합성의 치역»의 둘째 유형이다(첫 유형은 안쪽이 일차함수 — 이 유형이 더하는 판단은 안쪽 이차함수의 꼭짓점).
 * 흔한 오해(test 가 모든 문항에서 다른 답임을 본다): x 의 범위를 그대로 g 에 넣음 · f 의 치역을 두 끝의 값으로만 잡음 ·
 * g(f(α)), g(f(β)) 만 견줌 · g 의 축이 치역 밖인데 꼭짓점의 값을 씀.
 * 대안: g(f(x)) 를 펼친 사차식에서 x 를 바꾸며 보아도 된다 — 검산은 펼친 식을 끝 · f 의 축 · f(x)=(g 의 축)인 x 에서 잰다.
 */
import { coef, E, int, n as num, need, put, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { C, cf, shift, steady } from "./kit";

const RANGE_MINMAX = "h1-02-12-c1";
const ASK = ["최댓값", "최솟값"];
/** 묻는 것(0 최댓값 · 1 최솟값), f(x)=s(x−u)²+v 의 s · u · v, g(t)=c(t−h)²+k 의 c · h · k, 범위 α ≤ x ≤ β */
type A = [
  form: number,
  s: number,
  u: number,
  v: number,
  c: number,
  h: number,
  k: number,
  al: number,
  be: number,
];

const sq = (a: number, p: number, q: number, x: number) => a * (x - p) ** 2 + q;
/** 닫힌 범위 [lo, hi] 에서 a(t−p)²+q 의 최대 · 최소 */
function extremes(a: number, p: number, q: number, lo: number, hi: number) {
  const inside = p >= lo && p <= hi;
  const vs = [sq(a, p, q, lo), sq(a, p, q, hi), ...(inside ? [q] : [])];
  return { max: Math.max(...vs), min: Math.min(...vs), inside };
}
export function partsIQR(
  form: number,
  s: number,
  u: number,
  v: number,
  c: number,
  h: number,
  k: number,
  al: number,
  be: number,
) {
  const pick = (x: { max: number; min: number }) =>
    form === 0 ? x.max : x.min;
  const fr = extremes(s, u, v, al, be);
  const [m, M] = [fr.min, fr.max];
  const g = extremes(c, h, k, m, M);
  const value = pick(g);
  // f 의 치역을 두 끝의 값으로만 잡음
  const [e0, e1] = [sq(s, u, v, al), sq(s, u, v, be)].sort((x, y) => x - y);
  const vertexAsked = (c > 0 && form === 1) || (c < 0 && form === 0);
  return {
    m,
    M,
    fInside: fr.inside,
    gInside: g.inside,
    value,
    vertexAsked,
    errors: {
      noRange: pick(extremes(c, h, k, al, be)),
      endsOnly: pick(extremes(c, h, k, e0!, e1!)),
      endsValues: pick({
        max: Math.max(sq(c, h, k, e0!), sq(c, h, k, e1!)),
        min: Math.min(sq(c, h, k, e0!), sq(c, h, k, e1!)),
      }),
      vertex: vertexAsked && !g.inside ? k : NaN,
    },
  };
}
const poly = (a: number, p: number, q: number, letter = "x") =>
  C([a, -2 * a * p, a * p * p + q], letter);

/** 인쇄된 f · g 로 g(f(x)) 를 x 의 사차식으로 펼쳐, 범위 끝 · f 의 축 · f(x)=(g 의 축)인 x 에서 잰다(저작 식과 따로) */
function solveSlots(slots: readonly string[], form: number) {
  const f = E(slots[0]);
  const g = E(slots[1]);
  const [al, be] = [
    int(coef(E(slots[2]), "x", 0)),
    int(coef(E(slots[3]), "x", 0)),
  ];
  need(al < be, "범위");
  const gf = put(g, "x", f);
  const cs = [4, 3, 2, 1, 0].map((d) => int(coef(gf, "x", d)));
  need(cs[0] !== 0, "사차가 아님");
  const at = (x: number) => cs.reduce((acc, a) => acc * x + a, 0);
  const [fa, fb, fc] = [2, 1, 0].map((d) => int(coef(f, "x", d)));
  const [ga, gb] = [2, 1].map((d) => int(coef(g, "x", d)));
  need(fa !== 0 && ga !== 0, "이차가 아님");
  const xs = [al, be, -fb / (2 * fa)];
  // g 의 축 t=−gb/(2ga) 에서 f(x)=t 인 x
  const t = -gb / (2 * ga);
  const D = fb * fb - 4 * fa * (fc - t);
  if (D >= 0)
    for (const r of [-1, 1]) xs.push((-fb + r * Math.sqrt(D)) / (2 * fa));
  const vs = xs.filter((x) => x >= al - 1e-9 && x <= be + 1e-9).map(at);
  const v = form === 0 ? Math.max(...vs) : Math.min(...vs);
  const r = Math.round(v);
  need(Math.abs(v - r) < 1e-6, "답이 정수가 아님");
  // 안쪽 f 의 치역의 두 끝 — 해설에 적히는 중간값(g 의 꼭짓점이 답이어도 f 와 x 의 범위가 여기에 닿는다)
  const fAt = (x: number) => fa * x * x + fb * x + fc;
  const fx = [al, be, -fb / (2 * fa)]
    .filter((x) => x >= al && x <= be)
    .map(fAt);
  return { v: r, m: Math.min(...fx), M: Math.max(...fx) };
}

export const innerQuadRange = spec<A>({
  key: "inner-quadratic-compose-minmax",
  format: "단답형",
  difficulty: "심화하",
  title: "구간에서 두 이차함수의 합성함수의 최대 · 최소",
  ability: "reasoning",
  plan: "f(x)=t 로 놓고 α≤x≤β 에서 f 의 치역(꼭짓점까지)을 구해 t 의 범위로 삼은 뒤, 그 범위에서 g(t) 의 축이 안인지 밖인지로 최댓값 · 최솟값을 구한다.",
  why: "g 에 들어가는 값은 x 가 아니라 f(x) 이다 — f 의 치역은 두 끝의 값만으로 정해지지 않고, 축이 범위 안이면 꼭짓점의 값이 끝이 된다.",
  concepts: [7],
  pre: [RANGE_MINMAX],
  bundle: "합성의 치역",
  idle: {
    slots: [2, 3],
    why: "최댓값 · 최솟값은 치역의 한쪽 끝이나 g 의 꼭짓점에서 나므로, 범위의 다른 끝을 1 바꾸어도 답이 같을 수 있다.",
  },
  prompt: ASK.map(
    (q) =>
      `두 함수 $f(x)=@$, $g(x)=@$에 대하여 $@\\le x\\le @$에서 함수 $(g\\circ f)(x)$의 ${q}을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "f(x)=s(x−u)²+v 의 s 는 ±1, u 는 −2 ~ 3, v 는 −4 ~ 4, g(t)=c(t−h)²+k 의 c 는 ±1 · 2, h 는 −3 ~ 5, k 는 −9 ~ 9, 범위 α < β 는 −3 ~ 5(폭 5 이하)",
    when: "x 의 범위를 그대로 넣은 값 · f 의 치역을 두 끝으로만 잡은 값 · g(f(α)), g(f(β)) 만 견준 값 · 축이 밖인데 꼭짓점을 쓴 값이 정답과 다르다. f 의 축이 범위 안이다. 답이 발문에 보이지 않는다. 칸을 하나 바꾸면 답이 바뀐다.",
    // 갈래마다 많아야 절반 — 치역의 끝만 넣어 맞는 문항이 절반을 넘지 않는다(fix305a 4)
    branch: "g 의 꼭짓점의 값이 답 / 치역의 끝 값이 답",
    load: "답의 절댓값 200 이하",
    each: () => {
      const out: A[] = [];
      for (const [form, s, u, v, c, h, k, al, be] of grid(
        [0, 1],
        [1, -1],
        [-2, -1, 0, 1, 2, 3],
        [-4, -3, -2, -1, 0, 1, 2, 3, 4],
        [1, -1, 2],
        [-3, -2, -1, 1, 2, 3, 4, 5],
        [-9, -7, -6, -5, -3, -2, -1, 1, 2, 4, 5, 6, 7, 9],
        [-3, -2, -1, 0, 1, 2],
        [-1, 0, 1, 2, 3, 4, 5],
      ))
        // f 의 축이 범위 안(끝이 아님)이어야 «꼭짓점까지 넣은 치역»의 판단이 선다
        if (al < u && u < be && be - al <= 5)
          out.push([form, s, u, v, c, h, k, al, be]);
      // 후보가 많아 검산(펼쳐 다시 셈)이 차시 시험의 시간을 넘는다 — 흩은 뒤 갈래마다 앞의 1500 만 본다.
      // 갈래를 가르지 않고 앞의 6000 을 보면 «g 의 꼭짓점의 값이 답»인 후보가 둘만 남았다(fix305a 4).
      const [top, ends]: A[][] = [[], []];
      for (const a of spread(out, "h2-0305-inner-quad-range")) {
        const t = partsIQR(...a);
        (t.gInside && t.vertexAsked ? top : ends).push(a);
      }
      return [...top.slice(0, 1500), ...ends.slice(0, 1500)];
    },
    test: (form, s, u, v, c, h, k, al, be) => {
      const t = partsIQR(form, s, u, v, c, h, k, al, be);
      if (Math.abs(t.value) > 200) return "답이 큼";
      if (t.value === 0) return "답이 0";
      if (t.m === t.M) return "치역이 한 점";
      // g 의 축이 치역의 끝에 놓이면 «안 · 밖»이 갈리지 않는다
      if (h === t.m || h === t.M) return "축이 끝";
      if (Object.values(t.errors).includes(t.value))
        return "오해의 답이 정답과 같음";
      const slots = [
        poly(s, u, v).tex,
        poly(c, h, k).tex,
        String(al),
        String(be),
      ];
      if (echoes(`$${t.value}$`, slots.join(" "))) return "답이 발문에 보임";
      try {
        if (solveSlots(slots, form).v !== t.value) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (
        steady(slots.slice(0, 2), (x) =>
          (({ v, m, M }) => `${v}|${m}|${M}`)(
            solveSlots([...x, ...slots.slice(2)], form),
          ),
        )
      )
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    twin: (...a) => a.join("|"),
    // g 와 안쪽의 치역이 같으면 f 와 x 의 범위만 바꾼 같은 문항이다.
    same: (form, s, u, v, c, h, k, al, be) => {
      const t = partsIQR(form, s, u, v, c, h, k, al, be);
      // fix305a 5: 안쪽의 치역을 g 의 축에서 잰 값과 꼭짓점을 묻는지로도 잡는다 — c 의 부호 · 배수, k, t 의 부호를 지운다(61 · 69, 62 · 68 · fix305b 1 · 2 — 110 · 112, 114 · 116 때문에 |c| 도 뺐고, 범위를 폭 5 까지 넓혔다)
      const [p, q] = [t.m - h, t.M - h];
      const r = [p, q].join("|") < [-q, -p].join("|") ? [p, q] : [-q, -p];
      return [
        `h2f5:iqr:${form}|${c}|${h}|${k}|${t.m}|${t.M}`,
        `h2f5:iqrr:${t.vertexAsked}|${r.join("|")}`,
      ];
    },
    // 묶음의 바탕(안쪽의 치역을 바깥의 정의역으로)은 하고 f 의 꼭짓점을 빠뜨려 두 끝의 값으로만 치역을 잡은 답
    drop: (form, s, u, v, c, h, k, al, be) =>
      `$${partsIQR(form, s, u, v, c, h, k, al, be).errors.endsOnly}$`,
    // 꼭짓점이 답인 열쇠가 넷뿐이라 갈래마다 넷 — 끝 값이 답인 문항이 절반을 넘지 않는다(fix305a 4)
    count: 8,
  },
  make(form, s, u, v, c, h, k, al, be) {
    const t = partsIQR(form, s, u, v, c, h, k, al, be);
    const f = poly(s, u, v);
    const g = poly(c, h, k);
    const vf = (x: number) => sq(s, u, v, x);
    const vg = (x: number) => sq(c, h, k, x);
    const tail = (q: number) => (q > 0 ? `+${q}` : q < 0 ? `${q}` : "");
    const ends = `$g(${t.m})=${vg(t.m)}$, $g(${t.M})=${vg(t.M)}$`;
    return {
      branch:
        t.gInside && t.vertexAsked
          ? "g 의 꼭짓점의 값이 답"
          : "치역의 끝 값이 답",
      form,
      slots: [f.tex, g.tex, String(al), String(be)],
      answer: `$${t.value}$`,
      steps: [
        `$f(x)=t$로 놓으면 $(g\\circ f)(x)=g(t)$이다.`,
        `$f(x)=${cf(s)}${u === 0 ? "x" : `(${shift(u)})`}^2${tail(v)}$의 축 $x=${u}$는 $${al}\\le x\\le ${be}$의 안에 있다. $f(${al})=${vf(al)}$, $f(${be})=${vf(be)}$, $f(${u})=${v}$이므로 $${t.m}\\le t\\le ${t.M}$이다.`,
        `$g(t)=${cf(c)}(${shift(h, "t")})^2${tail(k)}$의 축은 $t=${h}$이고, 이것은 $${t.m}\\le t\\le ${t.M}$의 ${t.gInside ? "안" : "밖"}에 있다.`,
        t.gInside
          ? `${ends}, $g(${h})=${k}$이므로 구하는 ${ASK[form]}은 $${t.value}$이다.`
          : `${ends}이므로 구하는 ${ASK[form]}은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    // 인쇄된 f · g 로 g(f(x)) 를 x 의 사차식으로 펼쳐, 범위 끝 · f 의 축 · f(x)=(g 의 축)인 x 에서 다시 잰다.
    const s = solveSlots(slots.map(String), form);
    return res(num(s.v), [num(s.m)], [num(s.M)]);
  },
});
