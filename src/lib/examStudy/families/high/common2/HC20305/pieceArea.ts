/**
 * 심화중 · 객관식 — 정의역과 공역이 {x | 0 ≤ x ≤ 4} 인 꺾인 함수 f(두 조각이 x=a 에서 이어짐)에 대하여 함수 y=(f∘f)(x) 의
 * 그래프와 x 축 및 두 직선 x=0, x=4 로 둘러싸인 부분의 넓이(설계 유형 19).
 * 결정적인 판단: ① f∘f 는 x=a 와 f(x)=a 인 x 에서 꺾인다 — f(x)=a 인 x 를 모두 찾아 구간을 나눈다 ② 꺾인 점마다 (f∘f)(x) 의
 * 값을 구해 그래프를 꺾은선으로 잇는다 ③ 사다리꼴(삼각형)의 넓이를 더한다.
 * 묶음 «구간별 합성 · 그래프»: 유형 18 은 f∘f 의 식을, 이 유형은 그 그래프의 모양을 쓴다.
 * 오답(모두 끝까지 계산한 값): y=f(x) 의 넓이 · x=0, a, 4 에서만 꺾인다고 봄 · x 의 경계 a 로만 나누어 같은 조각을 두 번 넣음 ·
 * f(x)=a 인 x 가 둘일 때 하나를 빠뜨림.
 * 검산은 꺾인 점을 찾지 않는다 — (f∘f)(x) 를 1/120 칸마다 직접 계산해 사다리꼴로 더한다(꺾인 점이 모두 1/12 의 배수라 맞다).
 */
import { E, int, coef, need, res } from "../../check";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { linText, picksByMark, pickFour, steady } from "./kit";

const HS = [4, 6] as const;
const PROMPT = HS.map(
  (H) =>
    `정의역과 공역이 모두 $\\{x\\mid 0\\le x\\le ${H}\\}$인 함수 $f(x)=\\begin{cases} @ & (@) \\\\ @ & (@) \\end{cases}$에 대하여 함수 $y=(f\\circ f)(x)$의 그래프와 $x$축 및 두 직선 $x=0$, $x=${H}$로 둘러싸인 부분의 넓이는?`,
);
/** 정의역의 끝 H(4 · 6), 꺾인 점의 x좌표 a, 세 점의 높이 y₀ · y₁ · y₂(x=0 · a · H), 보기 차례 */
type A = [H: number, a: number, y0: number, y1: number, y2: number, o: number];

const eq = (u: number, v: number) => Math.abs(u - v) < 1e-9;
function fOf(H: number, a: number, y0: number, y1: number, y2: number) {
  return (x: number) =>
    x <= a ? y0 + ((y1 - y0) * x) / a : y1 + ((y2 - y1) * (x - a)) / (H - a);
}
/**
 * 두 끝의 값이 u, v 이고 폭이 w 인 선분과 x축 사이의 넓이. 선분이 x축을 지나면 그 점에서 나누어 두 삼각형을 더한다
 * (fix305a 1 — 음수인 부분을 빼면 «넓이»가 아니다).
 */
const piece = (u: number, v: number, w: number) =>
  u * v >= 0
    ? ((Math.abs(u) + Math.abs(v)) * w) / 2
    : ((u * u + v * v) * w) / (2 * (Math.abs(u) + Math.abs(v)));
/** 꺾인 점 xs 로 나눈 꺾은선 g 와 x축 사이의 넓이 */
const area = (g: (x: number) => number, xs: readonly number[]) => {
  const s = [...new Set(xs)].sort((u, v) => u - v);
  let total = 0;
  for (let i = 0; i + 1 < s.length; i++)
    total += piece(g(s[i]!), g(s[i + 1]!), s[i + 1]! - s[i]!);
  return total;
};
export function partsPA(...[H, a, y0, y1, y2]: A) {
  const f = fOf(H, a, y0, y1, y2);
  const ff = (x: number) => f(f(x));
  // f(x)=a 인 x (조각마다)
  const extra: number[] = [];
  if ((y0 - a) * (y1 - a) <= 0 && y0 !== y1)
    extra.push(((a - y0) * a) / (y1 - y0));
  if ((y1 - a) * (y2 - a) <= 0 && y1 !== y2)
    extra.push(a + ((a - y1) * (H - a)) / (y2 - y1));
  const inner = [
    ...new Set(extra.filter((x) => x > 1e-9 && x < H - 1e-9 && !eq(x, a))),
  ].sort((u, v) => u - v);
  const base = [0, a, H];
  const value = area(ff, [...base, ...inner]);
  // x 의 경계 a 로만 나눈 식: [0,a] 에서 f₁(f₁(x)), [a,4] 에서 f₂(f₂(x))
  const f1 = (x: number) => y0 + ((y1 - y0) * x) / a;
  const f2 = (x: number) => y1 + ((y2 - y1) * (x - a)) / (H - a);
  const naive =
    piece(f1(f1(0)), f1(f1(a)), a) + piece(f2(f2(a)), f2(f2(H)), H - a);
  return {
    f,
    ff,
    inner,
    value,
    wrongs: [
      [area(f, base), "$y=f(x)$의 그래프로 넓이를 구했다."],
      [area(ff, base), `$x=0$, $x=${a}$, $x=${H}$에서만 꺾인다고 보았다.`],
      [naive, `$x$의 경계 $${a}$로만 나누어 같은 조각끼리 합성했다.`],
      ...(inner.length > 1
        ? ([
            [
              area(ff, [...base, inner[1]!]),
              "$f(x)=" + a + "$인 $x$ 가운데 작은 것을 빠뜨렸다.",
            ],
            [
              area(ff, [...base, inner[0]!]),
              "$f(x)=" + a + "$인 $x$ 가운데 큰 것을 빠뜨렸다.",
            ],
          ] as [number, string][])
        : []),
    ] as [number, string][],
  };
}
/** 정수 · 분수(분모 8 이하)의 글 */
function qText(v: number) {
  for (const d of [1, 2, 3, 4, 6, 8]) {
    const n = Math.round(v * d);
    if (eq(n / d, v)) {
      const g = (x: number, y: number): number =>
        y ? g(y, x % y) : Math.abs(x);
      const k = g(n, d);
      const [p, q] = [n / k, d / k];
      return q === 1
        ? `${p}`
        : `${p < 0 ? "-" : ""}\\frac{${Math.abs(p)}}{${q}}`;
    }
  }
  return undefined;
}
/** 보기의 글 — 공용 차례 정하기(`family.ts` numeric)가 \\dfrac 만 수로 읽어 작은 것부터 놓는다 */
const choice = (v: number) =>
  `$${(qText(v) ?? "0").replace("\\frac", "\\dfrac")}$`;
/** 정답과 다르고 서로 다르며 양수이고 글로 쓸 수 있는 오답만 남긴다 */
function valuesOf(...a: A) {
  const t = partsPA(...a);
  const out: [number, string][] = [];
  for (const [v, why] of t.wrongs)
    if (v > 0 && !eq(v, t.value) && qText(v) && !out.some(([u]) => eq(u, v)))
      out.push([v, why]);
  return out;
}
const slotsOf = (H: number, a: number, y0: number, y1: number, y2: number) => {
  const m1 = (y1 - y0) / a;
  const m2 = (y2 - y1) / (H - a);
  return [
    linText(m1, y0),
    `0\\le x<${a}`,
    linText(m2, y1 - m2 * a),
    `${a}\\le x\\le ${H}`,
  ];
};
/** 인쇄된 칸으로 (f∘f)(x) 를 1/120 칸마다 계산해 사다리꼴로 더한다 */
function solveSlots(slots: readonly string[], H: number) {
  const c1 = /^0\\lex<(\d+)$/.exec(slots[1].replace(/\s+/g, ""));
  const c2 = /^(\d+)\\lex\\le(\d+)$/.exec(slots[3].replace(/\s+/g, ""));
  need(!!c1 && !!c2 && c1[1] === c2[1] && Number(c2[2]) === H, "경계");
  const a = Number(c1![1]);
  const lin = (s: string) => {
    const p = E(s);
    return [int(coef(p, "x", 1)), int(coef(p, "x", 0))] as const;
  };
  const [m1, n1] = lin(slots[0]);
  const [m2, n2] = lin(slots[2]);
  const f = (x: number) => (x < a ? m1 * x + n1 : m2 * x + n2);
  need(eq(m1 * a + n1, m2 * a + n2), "x=a 에서 끊긴다");
  let total = 0;
  const step = 1 / 120;
  for (let i = 0; i < H * 120; i++) {
    const [u, v] = [i * step, (i + 1) * step];
    const [fu, fv] = [f(u), f(v)];
    need(
      fu >= -1e-9 && fu <= H + 1e-9 && fv >= -1e-9 && fv <= H + 1e-9,
      "공역 밖",
    );
    total += ((f(fu) + f(fv)) * step) / 2;
  }
  return Math.round(total * 1e6) / 1e6;
}

export const pieceArea = spec<A>({
  key: "broken-self-compose-area",
  format: "객관식",
  difficulty: "심화중",
  title: "꺾인 함수의 f∘f 의 그래프와 넓이",
  ability: "reasoning",
  plan: "f(x) 가 꺾인 점의 x좌표 a 와 같아지는 x 를 찾아 구간을 나누고, 꺾인 점마다 (f∘f)(x) 의 값을 구해 꺾은선으로 이은 뒤 사다리꼴의 넓이를 더한다.",
  why: "f∘f 는 x=a 뿐 아니라 f(x)=a 인 x 에서도 꺾인다 — 그 점을 빠뜨리면 그래프의 모양이 달라져 넓이가 틀린다.",
  concepts: [5],
  pre: [],
  bundle: "구간별 합성 · 그래프",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "정의역의 끝 H 는 4 · 6, a 는 1 ~ H−1, x=0 · a · H 의 높이는 0 ~ H 의 정수(두 조각의 기울기는 0 이 아닌 정수), f(x)=a 인 x 가 a 밖에 하나 이상",
    when: "오답(f 의 넓이 · x=0, a, 4 에서만 꺾임 · x 의 경계로만 나눔 · 꺾인 점 하나를 빠뜨림)이 넷 이상 정답과 다르다. 칸을 하나 바꾸면 답이 바뀐다.",
    branch: "정의역 0 ~ 4 / 0 ~ 6",
    load: "넓이의 분모 8 이하",
    each: () => {
      const out: A[] = [];
      for (const H of HS) {
        const hs = Array.from({ length: H + 1 }, (_, i) => i);
        for (const [a, y0, y1, y2] of grid(hs.slice(1, -1), hs, hs, hs)) {
          if ((y1 - y0) % a || (y2 - y1) % (H - a) || y1 === y0 || y2 === y1)
            continue;
          for (const o of [0, 1, 2, 3, 4]) out.push([H, a, y0, y1, y2, o]);
        }
      }
      // 정답 번호(정답보다 작은 보기의 수)마다 줄을 세워 번갈아 낸다
      const lanes = new Map<number, A[]>();
      for (const c of spread(out, "h2-0305-piece-area")) {
        const t = partsPA(...c);
        const four = pickFour(valuesOf(...c), c[5]);
        const mark =
          four.length < 4 ? -1 : four.filter(([v]) => v < t.value).length;
        lanes.set(mark, [...(lanes.get(mark) ?? []), c]);
      }
      const rows = [...lanes.entries()]
        .sort(([u], [v]) => v - u)
        .map(([, l]) => l);
      const mixed: A[] = [];
      for (let i = 0; rows.some((l) => i < l.length); i++)
        for (const l of rows) if (i < l.length) mixed.push(l[i]!);
      return mixed;
    },
    test: (...a) => {
      const t = partsPA(...a);
      if (!t.inner.length) return "f(x)=a 인 x 가 a 밖에 없음";
      if (!qText(t.value)) return "넓이를 글로 못 씀";
      const vs = valuesOf(...a);
      if (
        !picksByMark(
          vs.map(([v]) => v),
          t.value,
        ).includes(a[5])
      )
        return "보기 차례 밖";
      if (pickFour(vs, a[5]).length < 4) return "오답이 모자람";
      const slots = slotsOf(a[0], a[1], a[2], a[3], a[4]);
      try {
        if (!eq(solveSlots(slots, a[0]), t.value)) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      if (steady(slots, (s) => String(solveSlots(s, a[0]))))
        return "바꾸어도 답이 같은 칸";
      return false;
    },
    audit: (...a) => {
      const t = partsPA(...a);
      // 꺾인 점마다 f∘f 가 정말 꺾이거나 끝인지, 그 사이에서 일차식인지(가운데 점의 값이 두 끝의 평균인지) 본다.
      const xs = [...new Set([0, a[1], a[0], ...t.inner])].sort(
        (u, v) => u - v,
      );
      for (let i = 0; i + 1 < xs.length; i++) {
        const [u, v] = [xs[i]!, xs[i + 1]!];
        if (!eq(t.ff((u + v) / 2), (t.ff(u) + t.ff(v)) / 2))
          return `구간 ${u} ~ ${v} 에서 f∘f 가 일차식이 아니다`;
      }
      return false;
    },
    twin: (...a) => a.join("|"),
    // 높이를 위아래로 뒤집고 좌우로 뒤집은 g(x)=4−f(4−x) 는 넓이가 16−(넓이)인 같은 꼴이다.
    same: (H, a, y0, y1, y2) => {
      const forms = [
        `${a}:${y0},${y1},${y2}`,
        `${H - a}:${H - y2},${H - y1},${H - y0}`,
      ].sort();
      return [`h2f5:parea:${H}:${forms[0]}`];
    },
    count: 8,
    // 묶음에 더하는 판단: f(x)=a 인 x 에서도 꺾인다. 빼면 x=0, a, 4 에서만 꺾인다고 본다.
    drop: (...a) => choice(partsPA(...a).wrongs[1]![0]),
  },
  make(...a) {
    const [H, aa, y0, y1, y2, o] = a;
    const t = partsPA(...a);
    const xs = [...new Set([0, aa, H, ...t.inner])].sort((u, v) => u - v);
    const pts = xs.map((x) => `(${qText(x)}, ${qText(t.ff(x))})`);
    return {
      branch: H === 4 ? "정의역 0 ~ 4" : "정의역 0 ~ 6",
      form: HS.indexOf(H as 4 | 6),
      slots: slotsOf(H, aa, y0, y1, y2),
      answer: choice(t.value),
      steps: [
        `$(f\\circ f)(x)$는 $f(x)$가 $${aa}$보다 작은지에 따라 바깥 $f$의 식이 바뀌므로, $x=${aa}$와 $f(x)=${aa}$인 $x$에서 꺾인다.`,
        `$f(x)=${aa}$인 $x$는 $${t.inner.map((x) => qText(x)).join(", ")}$이다.`,
        `꺾인 점마다 $(f\\circ f)(x)$의 값을 구하면 그래프는 ${pts.map((p) => `$${p}$`).join(", ")}을 차례로 잇는 꺾은선이다.`,
        `따라서 넓이는 구간마다의 사다리꼴(삼각형)의 넓이를 더한 $${qText(t.value)}$이다.`,
      ],
      wrong: pickFour(valuesOf(...a), o).map(
        ([v, why]) => [choice(v), why] as const,
      ),
    };
  },
  check(slots, form, choices) {
    // 인쇄된 f 로 (f∘f)(x) 를 1/120 칸마다 직접 계산해 넓이를 더한다.
    const v = solveSlots(slots.map(String), HS[form]!);
    const ans = choice(v);
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return res(ans);
  },
});
