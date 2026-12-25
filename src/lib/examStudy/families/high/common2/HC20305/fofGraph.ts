/**
 * 심화하 · 객관식 — 정의역과 공역이 {x | 0 ≤ x ≤ 4} 인 꺾은선 함수 f 의 그래프를 보고 방정식 f(f(x))=k 의 서로 다른 실근의
 * 개수를 구한다(설계 유형 15).
 * 결정적인 판단: ① f(t)=k 인 t 를 그래프와 직선 y=k 의 교점에서 모두 찾는다(정수가 아닌 t 도) ② t 마다 y=f(x) 와 y=t 의
 * 교점을 센다 — 꺾인 점에서 만나는 교점은 한 번만 센다.
 * 오답(모두 끝까지 센 값): t 의 개수만 셈 · 꺾인 점에서 만나는 교점을 빠뜨림 · 꺾인 점의 교점을 두 조각에서 두 번 셈 ·
 * 정수인 t 만 읽음 · f(x)=k 의 근 t 까지 근으로 셈.
 * 검산은 t 로 나누지 않는다 — f 의 꺾인 점과 f(x) 가 꺾인 점의 x좌표가 되는 x 로 구간을 나누면 f∘f 는 구간마다 일차식이라,
 * 구간마다 (f∘f)(x)=k 의 근을 모은다. 그림에서 꺾은선을 다시 읽는다.
 */
import { need, poly, res } from "../../check";
import { withGraph } from "../../graph";
import { plot, type Pt } from "../../plot";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { tidy } from "../HC20301/pieceRead";
import { picksByMark, pickFour, realValues } from "./kit";

const VALUE = "m2-04-01-c3";
const H = 4;
/** 안쪽 꺾인 점의 x좌표(자리마다 한 숫자) · 꺾인 점의 높이(자리마다 높이+1) · k · 보기 차례 */
type A = [inner: number, ys: number, k: number, o: number];
type Line = { xs: number[]; ys: number[] };

function lineOf(inner: number, ys: number): Line {
  const xs = [0, ...String(inner).split("").map(Number), H];
  return {
    xs,
    ys: String(ys)
      .split("")
      .map((d) => Number(d) - 1),
  };
}
const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/** 직선 y=c 와 조각마다의 교점(꺾인 점은 두 조각에서 따로) */
function hits({ xs, ys }: Line, c: number) {
  const out: { x: number; inner: boolean }[] = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!];
    if ((c - y0) * (c - y1) > 1e-12 || y0 === y1) continue;
    const x = xs[i]! + ((c - y0) * (xs[i + 1]! - xs[i]!)) / (y1 - y0);
    out.push({ x, inner: xs.slice(1, -1).some((v) => eq(v, x)) });
  }
  return out;
}
const distinct = (vs: readonly number[]) =>
  vs.filter((v, i) => vs.findIndex((u) => eq(u, v)) === i);
/** 서로 다른 교점의 x */
const roots = (L: Line, c: number) => distinct(hits(L, c).map((h) => h.x));
const missed = (L: Line, c: number) =>
  distinct(
    hits(L, c)
      .filter((h) => !h.inner)
      .map((h) => h.x),
  );

// each 가 후보 6만여 개를 모두 풀고 test 가 다시 푼다 — 같은 (안쪽, 높이, k) 는 한 번만 푼다(차시 시험의 시간)
const solved = new Map<string, ReturnType<typeof solveRaw>>();
export function solveFG(...a: A) {
  const key = `${a[0]}|${a[1]}|${a[2]}`;
  let r = solved.get(key);
  if (!r) solved.set(key, (r = solveRaw(...a)));
  return r;
}
function solveRaw(...[inner, ys, k]: A) {
  const L = lineOf(inner, ys);
  const T = roots(L, k);
  const per = T.map((t) => ({ t, n: roots(L, t).length }));
  const ans = per.reduce((s, x) => s + x.n, 0);
  const innerHit = (c: number) => hits(L, c).some((h) => h.inner);
  return {
    L,
    T,
    per,
    ans,
    vertex: innerHit(k) || T.some(innerHit),
    frac: T.some((t) => !Number.isInteger(Math.round(t * 1e9) / 1e9)),
    misreads: [
      [T.length, `$f(t)=${k}$인 $t$의 개수만 세었다.`],
      [
        missed(L, k).reduce((s, t) => s + missed(L, t).length, 0),
        "꺾인 점에서 만나는 교점을 빠뜨렸다.",
      ],
      [
        missed(L, k).reduce((s, t) => s + roots(L, t).length, 0),
        `직선 $y=${k}$가 꺾인 점에서 만나는 교점을 빠뜨렸다.`,
      ],
      [
        T.reduce((s, t) => s + missed(L, t).length, 0),
        "$f(x)=t$에서 꺾인 점에서 만나는 교점을 빠뜨렸다.",
      ],
      [
        per
          .filter((x) => Number.isInteger(Math.round(x.t * 1e9) / 1e9))
          .reduce((s, x) => s + x.n, 0),
        "그래프에서 정수인 $t$만 읽었다.",
      ],
      [
        hits(L, k).reduce((s, h) => s + hits(L, h.x).length, 0),
        "꺾인 점에서 만나는 교점을 양쪽 조각에서 두 번 세었다.",
      ],
      [
        hits(L, k).reduce((s, h) => s + roots(L, h.x).length, 0),
        `직선 $y=${k}$가 꺾인 점에서 만나는 교점을 양쪽 조각에서 두 번 세었다.`,
      ],
      [
        T.reduce((s, t) => s + hits(L, t).length, 0),
        "$f(x)=t$에서 꺾인 점에서 만나는 교점을 양쪽 조각에서 두 번 세었다.",
      ],
      [ans + T.length, `$f(x)=${k}$의 근 $t$까지 근으로 세었다.`],
    ] as [number, string][],
  };
}
const valued = new Map<string, ReturnType<typeof realValues>>();
const valuesOf = (...a: A) => {
  const key = `${a[0]}|${a[1]}|${a[2]}`;
  let v = valued.get(key);
  if (!v) {
    const r = solveFG(...a);
    valued.set(key, (v = realValues(r.ans, r.misreads)));
  }
  return v;
};
const fmt = (v: number) => {
  for (const d of [1, 2, 3, 4, 6, 8, 12]) {
    const n = Math.round(v * d);
    if (eq(n / d, v))
      return d === 1
        ? `${n}`
        : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;
  }
  return `${v}`;
};

export function figureFG({ xs, ys }: Line) {
  return plot({
    equal: true,
    reach: [
      [0, 0],
      [H, H + 0.5],
    ],
    curves: xs.slice(0, -1).map((x0, i) => {
      const [x1, y0, y1] = [xs[i + 1]!, ys[i]!, ys[i + 1]!];
      const m = (y1 - y0) / (x1 - x0);
      return { c: [m, y0 - m * x0], on: [x0, x1] as const };
    }),
    dots: xs.map((x, i) => ({ at: [x, ys[i]!] as Pt, guide: "xy" as const })),
    x: xs.filter((x) => x),
    y: [...new Set(ys.filter((y) => y))].sort((u, v) => u - v),
  });
}
type Raw = {
  curves?: { coefficients: number[]; domain: [number, number] }[];
};
/** 인쇄되는 그림에서 꺾은선을 다시 읽는다 */
function readLine(figure: unknown): Line {
  const cs = [...((figure as Raw).curves ?? [])].sort(
    (u, v) => u.domain[0] - v.domain[0],
  );
  need(cs.length >= 2, "조각이 둘보다 적다");
  const at = (c: readonly number[], x: number) =>
    c.reduce((t, k) => t * x + k, 0);
  const xs = [cs[0]!.domain[0], ...cs.map((c) => c.domain[1])];
  const ys = [
    at(cs[0]!.coefficients, xs[0]!),
    ...cs.map((c) => at(c.coefficients, c.domain[1])),
  ];
  cs.forEach((c, i) =>
    need(eq(at(c.coefficients, c.domain[0]), ys[i]!), "꺾은선이 끊겼다"),
  );
  return { xs, ys };
}
/** f∘f 가 일차식인 구간으로 나누어 (f∘f)(x)=k 의 서로 다른 근의 수를 센다 */
function countFof({ xs, ys }: Line, top: number, k: number) {
  need(
    eq(xs[0]!, 0) && eq(xs[xs.length - 1]!, top),
    "발문의 정의역이 그림과 다르다",
  );
  need(
    ys.every((y) => y >= -1e-9 && y <= top + 1e-9),
    "공역 밖",
  );
  const f = (x: number) => {
    const i = Math.max(
      0,
      xs.findIndex((v, j) => j + 1 < xs.length && x <= xs[j + 1]! + 1e-12),
    );
    const [x0, x1, y0, y1] = [xs[i]!, xs[i + 1]!, ys[i]!, ys[i + 1]!];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  };
  const cuts = [...xs];
  for (const v of xs)
    for (let i = 0; i + 1 < xs.length; i++) {
      const [y0, y1] = [ys[i]!, ys[i + 1]!];
      if (y0 === y1 || (v - y0) * (v - y1) > 0) continue;
      cuts.push(xs[i]! + ((v - y0) * (xs[i + 1]! - xs[i]!)) / (y1 - y0));
    }
  const B = distinct(cuts).sort((u, v) => u - v);
  const g = (x: number) => f(f(x)) - k;
  const out: number[] = [];
  for (let i = 0; i + 1 < B.length; i++) {
    const [a, b] = [B[i]!, B[i + 1]!];
    const [ga, gb] = [g(a), g(b)];
    need(!(eq(ga, 0) && eq(gb, 0)), "근이 끝없이 많다");
    if (eq(ga, 0)) out.push(a);
    if (eq(gb, 0)) out.push(b);
    if (ga * gb < 0 && !eq(ga, 0) && !eq(gb, 0))
      out.push(a + ((b - a) * ga) / (ga - gb));
  }
  return distinct(out).length;
}

export const fofGraph = spec<A>({
  key: "fof-root-count-from-broken-line",
  format: "객관식",
  difficulty: "심화하",
  title: "꺾은선 그래프에서 f(f(x))=k 의 실근의 개수",
  ability: "reasoning",
  plan: "f(t)=k 인 t 를 그래프에서 모두 찾고, t 마다 y=f(x) 와 y=t 의 교점을 세어 더한다 — 꺾인 점에서 만나는 교점은 한 번만 센다.",
  why: "f(f(x))=k 는 «f(x) 가 f(t)=k 의 근 t»라는 뜻이다 — t 가 정수가 아니어도 빠뜨리지 않고, t 마다 교점을 따로 센다.",
  concepts: [3, 4],
  pre: [VALUE],
  bundle: "f(f(x)) 의 실근",
  figure: { only: "꺾은선의 꺾인 점의 좌표" },
  prompt:
    "정의역과 공역이 모두 $\\{x\\mid 0\\le x\\le @\\}$인 함수 $y=f(x)$의 그래프가 그림과 같이 주어져 있다. 방정식 $f(f(x))=@$의 서로 다른 실근의 개수는?",
  args: [],
  more: {
    domain:
      "꺾인 점의 x좌표는 0 · 4 와 1 ~ 3 가운데 하나 ~ 셋, 높이는 0 ~ 4 의 정수(이웃끼리 다름), k 는 0 ~ 4 의 정수",
    when: "f(t)=k 의 근 t 가운데 정수가 아닌 것이 있거나, 직선이 꺾인 점에서 만난다. 오해로 끝까지 센 값 가운데 정답과 다른 것이 넷 이상. 답이 발문의 수와 다르고, k 를 바꾸면 답이 바뀐다. 축의 수가 제자리를 찾는다.",
    branch: "정수가 아닌 t 가 있음 / 꺾인 점에서 만남",
    load: "답 3 이상",
    each: () => {
      const out: A[] = [];
      const ysOf = (n: number): number[] => {
        if (n === 0) return [0];
        return ysOf(n - 1).flatMap((v) =>
          [1, 2, 3, 4, 5].map((d) => v * 10 + d),
        );
      };
      for (const inner of [1, 2, 3, 12, 13, 23, 123])
        for (const [ys, k] of grid(
          ysOf(String(inner).length + 2),
          [0, 1, 2, 3, 4],
        ))
          for (const o of [0, 1, 2, 3, 4]) out.push([inner, ys, k, o]);
      // 정답 번호(정답보다 작은 보기의 수)마다 줄을 세워 번갈아 낸다 — ⑤ 가 서는 후보가 드물어(약 3%) 고르기의 앞자리에 오지 않는다.
      const lanes = new Map<number, A[]>();
      for (const a of spread(out, "h2-0305-fof-graph")) {
        const L = lineOf(a[0], a[1]);
        if (L.ys.some((y, i) => i && y === L.ys[i - 1])) continue;
        const r = solveFG(...a);
        const four = pickFour(valuesOf(...a), a[3]);
        const mark =
          four.length < 4 ? -1 : four.filter(([v]) => v < r.ans).length;
        lanes.set(mark, [...(lanes.get(mark) ?? []), a]);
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
      const L = lineOf(a[0], a[1]);
      if (L.ys.some((y, i) => i && y === L.ys[i - 1])) return "가로 조각";
      const r = solveFG(...a);
      if (r.ans < 3) return "답이 작음";
      if (!r.frac && !r.vertex) return "갈래 밖";
      if (echoes(`$${r.ans}$`, `${H} ${a[2]}`)) return "답이 발문에 보임";
      const vs = valuesOf(...a);
      const marks = picksByMark(
        vs.map(([v]) => v),
        r.ans,
      );
      if (!marks.includes(a[3])) return "보기 차례 밖";
      if (pickFour(vs, a[3]).length < 4) return "오답이 모자람";
      if (countFof(L, H, a[2]) !== r.ans) return "검산과 다름";
      // k 를 바꾸면 답이 바뀐다(정의역의 끝을 바꾸면 그림과 어긋나 검산이 던진다)
      if (
        [a[2] + 1, a[2] - 1].some(
          (k) => k >= 0 && k <= H && countFof(L, H, k) === r.ans,
        )
      )
        return "k 를 바꾸어도 같은 답";
      try {
        if (!tidy(figureFG(L))) return "축의 수가 제자리를 못 찾음";
      } catch {
        return "축의 수를 적을 자리가 없음";
      }
      return false;
    },
    // 오답마다 그 실수를 그대로 따라 센다 — 조각을 x 로 1/240 칸씩 훑어 높이 c 를 지나는 자리를 모은다(교점 공식을 쓰지 않고).
    audit: (...a) => {
      const r = solveFG(...a);
      const { xs, ys } = r.L;
      const k = a[2];
      // 조각마다 높이 c 의 점: [x, 꺾인 점인가]. 꺾인 점은 두 조각에서 따로 나온다.
      const walk = (c: number) => {
        const out: [number, boolean][] = [];
        for (let i = 0; i + 1 < xs.length; i++)
          for (let j = 0; j <= 240; j++) {
            const x = xs[i]! + ((xs[i + 1]! - xs[i]!) * j) / 240;
            const y = ys[i]! + ((ys[i + 1]! - ys[i]!) * j) / 240;
            const y2 =
              ys[i]! + ((ys[i + 1]! - ys[i]!) * Math.min(j + 1, 240)) / 240;
            const hit =
              Math.abs(y - c) < 1e-9 ||
              (j < 240 && (y - c) * (y2 - c) < 0 && Math.abs(y2 - c) > 1e-9);
            if (!hit) continue;
            const exact =
              Math.abs(y - c) < 1e-9
                ? x
                : x + ((xs[i + 1]! - xs[i]!) / 240) * ((c - y) / (y2 - y));
            out.push([
              exact,
              (j === 0 && i > 0) || (j === 240 && i + 2 < xs.length),
            ]);
          }
        return out;
      };
      const uniq = (h: [number, boolean][]) =>
        h.filter(
          ([x], i) => h.findIndex(([u]) => Math.abs(u - x) < 1e-9) === i,
        );
      const ok = (h: [number, boolean][]) => uniq(h.filter(([, v]) => !v));
      const T = uniq(walk(k)).map(([x]) => x);
      const sum = (ts: number[], cnt: (t: number) => number) =>
        ts.reduce((s, t) => s + cnt(t), 0);
      const want = [
        T.length,
        sum(
          ok(walk(k)).map(([x]) => x),
          (t) => ok(walk(t)).length,
        ),
        sum(
          ok(walk(k)).map(([x]) => x),
          (t) => uniq(walk(t)).length,
        ),
        sum(T, (t) => ok(walk(t)).length),
        sum(
          T.filter((t) => Math.abs(t - Math.round(t)) < 1e-9),
          (t) => uniq(walk(t)).length,
        ),
        sum(
          walk(k).map(([x]) => x),
          (t) => walk(t).length,
        ),
        sum(
          walk(k).map(([x]) => x),
          (t) => uniq(walk(t)).length,
        ),
        sum(T, (t) => walk(t).length),
        sum(T, (t) => uniq(walk(t)).length) + T.length,
      ];
      const got = r.misreads.map(([v]) => v);
      const at = want.findIndex((v, i) => v !== got[i]);
      return at >= 0
        ? `오답 ${at} 이 다시 센 값과 다름 ${got[at]} ${want[at]}`
        : false;
    },
    twin: (...a) => a.join("|"),
    // 좌우로 뒤집은 그래프 · g(x)=4−f(4−x) 로 옮긴 그래프(k 는 4−k)는 같은 문항이다.
    same: (inner, ys, k) => {
      const L = lineOf(inner, ys);
      const forms = [
        [L.xs, L.ys, k],
        [L.xs.map((x) => H - x).reverse(), [...L.ys].reverse(), k],
        [
          L.xs.map((x) => H - x).reverse(),
          L.ys.map((y) => H - y).reverse(),
          H - k,
        ],
        [L.xs, L.ys.map((y) => H - y), H - k],
      ].map((f) => JSON.stringify(f));
      return [`h2f5:fgraph:${forms.sort()[0]}`];
    },
    count: 8,
    // 묶음에 더하는 판단: 그래프에서 t 를 읽어 t 마다 교점을 센다. 빼면 t 의 개수만 센다.
    drop: (...a) => `$${solveFG(...a).T.length}$`,
  },
  make(...a) {
    const r = solveFG(...a);
    const k = a[2];
    const Ts = r.T.map(fmt);
    return {
      branch: r.frac ? "정수가 아닌 t 가 있음" : "꺾인 점에서 만남",
      slots: [String(H), String(k)],
      answer: `$${r.ans}$`,
      steps: [
        // fix305a 14: 눈금에 없는 t 는 «읽을» 수 없다 — 두 꼭짓점을 잇는 직선의 식에서 구한다고 쓴다(90 · 92 · 94 · 96)
        Ts.some((s) => s.includes("frac"))
          ? `$f(x)=t$로 놓으면 $f(t)=${k}$이다. 그래프와 직선 $y=${k}$의 교점의 $x$좌표를 구하면 $t=${Ts.join(", ")}$이다(눈금에 없는 값은 교점이 놓인 선분의 두 끝점을 잇는 직선의 식에서 구한다).`
          : `$f(x)=t$로 놓으면 $f(t)=${k}$이다. 그래프와 직선 $y=${k}$의 교점의 $x$좌표를 읽으면 $t=${Ts.join(", ")}$이다.`,
        ...r.per.map(
          (x) =>
            `$f(x)=${fmt(x.t)}$의 실근은 그래프와 직선 $y=${fmt(x.t)}$의 교점의 개수이므로 $${x.n}$개이다.`,
        ),
        r.per.length > 1
          ? `따라서 서로 다른 실근의 개수는 $${r.per.map((x) => x.n).join("+")}=${r.ans}$이다.`
          : `따라서 서로 다른 실근의 개수는 $${r.ans}$이다.`,
      ],
      wrong: pickFour(valuesOf(...a), a[3]).map(
        ([v, why]) => [`$${v}$`, why] as const,
      ),
      figure: figureFG(r.L),
    };
  },
  check(slots, _form, choices, g, figure) {
    // 인쇄되는 그림에서 꺾은선을 다시 읽고, f∘f 가 일차식인 구간마다 (f∘f)(x)=k 의 근을 모은다.
    const L = readLine(figure);
    const ans = `$${countFof(L, Number(slots[0]), Number(slots[1]))}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return withGraph(res(ans), {
      equal: true,
      curves: L.xs.slice(0, -1).map((x0, i) => {
        const [x1, y0, y1] = [L.xs[i + 1]!, L.ys[i]!, L.ys[i + 1]!];
        const m = (y1 - y0) / (x1 - x0);
        return { f: poly([m, y0 - m * x0]), on: [x0, x1] as const };
      }),
      dots: L.xs.map((x, i) => ({ at: [x, L.ys[i]!] as Pt })),
      x: g.x,
      y: g.y,
    });
  },
});
