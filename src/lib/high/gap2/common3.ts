/**
 * 고등 보강 2차 — 공통수학 셋째 묶음 19유형(이차함수 · 도형의 방정식 · 항등식 · 부등식 · 함수).
 *
 * 답은 공식으로 내고, 시험(`gap2Common3.test.ts`)은 발문 글자와 그림의 좌표에서 수를 다시 읽어
 * 대입 · 전수 · 격자 탐색으로 검산한다. 그림이 있는 유형은 둘(028 포물선과 직사각형 · 031 도형의 이동).
 */
import type { Rng } from "../../elementary/types";
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { DIR, intBox, ORIGIN, Plane, qAnswer } from "../gap/algebraCalculusB";
import { type GapBody, gapEntry } from "../gap/shared";
import { eul, eun, ga, ira, ro } from "../josa";
import {
  type Q,
  gcd,
  q,
  qAdd,
  qMul,
  qNeg,
  qTex,
  qValue,
  surd,
  surdTex,
} from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  numAnswer,
  nz,
  pickDistractors,
  pickOne,
  plusConst,
  randInt,
} from "../pick";
import {
  add,
  evalAt,
  factorParen,
  linTex,
  mul,
  paren,
  polyTex,
  scale,
  sub,
} from "../poly";
import type { HighTypeEntry } from "../types";

const C1 = "공통수학1";
const C2 = "공통수학2";

type Pt = readonly [number, number];
const at = (x: number | string, y: number | string) => `(${x}, ${y})`;
const named = (n: string, [x, y]: Pt) => `$${n}${at(x, y)}$`;
/** 유리수 계수의 항을 잇는다 — 0 인 항은 버리고 계수 ±1 은 숫자를 안 쓴다. */
function qLin(terms: readonly (readonly [Q, string])[]): string {
  let out = "";
  for (const [c, body] of terms) {
    if (c.n === 0) continue;
    const abs = qTex(q(Math.abs(c.n), c.d));
    out += c.n < 0 ? "-" : out ? "+" : "";
    out += body === "" ? abs : `${abs === "1" ? "" : abs}${body}`;
  }
  return out || "0";
}
/** `a(t-h)^{2}+v` — h 는 양수, 분수면 괄호를 키운다. */
const vertexTex = (a: Q, h: Q, v: Q) => {
  const inner = `t-${qTex(h)}`;
  const body = h.d === 1 ? `(${inner})` : `\\left(${inner}\\right)`;
  return qLin([
    [a, `${body}^{2}`],
    [v, ""],
  ]);
};

// ───────────────────────────── 028 포물선에 내접하는 직사각형 ─────────────────────────────

type Scene = {
  /** 그래프 — [이름, 함수, 식, 왼쪽 끝, 오른쪽 끝] */
  curves: readonly (readonly [
    string,
    (x: number) => number,
    string,
    number,
    number,
  ])[];
  /** 직사각형의 꼭짓점 — 이름과 자리, 도는 차례대로 */
  rect: readonly (readonly [string, Pt])[];
  /** 원점이 꼭짓점이면 이름을 따로 안 단다 */
  x: Pt;
  y: Pt;
};

function parabolaFigure(s: Scene): Record<string, unknown> | null {
  const u = Math.min(210 / (s.x[1] - s.x[0]), 200 / (s.y[1] - s.y[0]), 40);
  const pl = new Plane();
  const P = pl.panel("", 0, 0, u, u);
  const [xEnd, yEnd] = [s.x[1] + 18 / u, s.y[1] + 20 / u];
  const thin = { arrows: "end", stroke_width: 1 };
  P.segment("axisx", [s.x[0] - 14 / u, 0], [xEnd, 0], thin);
  P.segment("axisy", [0, s.y[0] - 14 / u], [0, yEnd], thin);
  for (const [n, f, , l, r] of s.curves) P.curve(n, f, l, r, 40);
  s.rect.forEach(([n, A], i) => {
    const B = s.rect[(i + 1) % 4]![1];
    // 축 위에 놓인 변은 축이 이미 그렸다
    const onAxis = (A[0] === 0 && B[0] === 0) || (A[1] === 0 && B[1] === 0);
    P.segment(`r${n}`, A, B, { stroke_width: onAxis ? 1.8 : 1.4 });
  });
  const cx = (s.rect[0]![1][0] + s.rect[2]![1][0]) / 2;
  const cy = (s.rect[0]![1][1] + s.rect[2]![1][1]) / 2;
  const { N, S, E, W, NE, NW, SE, SW } = DIR;
  // 축 이름은 화살촉 옆에 — 축 아래에 두면 식 라벨과 자리를 다툰다
  if (
    !P.place("namex", [xEnd, 0], "$x$", [12, 12], [E], 3) ||
    !P.place("namey", [0, yEnd], "$y$", [12, 14], [W, E], 4)
  )
    return null;
  for (const [n, A] of s.rect) {
    const right = A[0] > cx;
    const up = A[1] > cy;
    const dirs = right
      ? up
        ? [NE, E, N]
        : [SE, S, E]
      : up
        ? [NW, W, N]
        : [SW, S, W];
    if (!P.place(`v${n}`, A, n, [14, 14], dirs, 2)) return null;
  }
  if (
    !s.rect.some(([n]) => n === "O") &&
    !P.place("O", [0, 0], "O", [12, 12], ORIGIN, 2)
  )
    return null;
  for (const [n, f, tex, , r] of s.curves) {
    const flat = tex.replace(/\\dfrac\{(\d+)\}\{(\d+)\}/g, "$1");
    const w = flat.replace(/[{}^]/g, "").length * 11.4;
    const down = f(r) < f(r * 0.9);
    const h = tex.includes("dfrac") ? 38 : 16;
    const dirs = down ? [E, SE, S] : [E, NE, N];
    if (!P.place(`e${n}`, [r, f(r)], $(tex), [w, h], dirs, 4, 14)) return null;
  }
  return pl.spec();
}

function rectanglePerimeter(rng: Rng): GapBody {
  return attempt(() => {
    const form = pickOne(rng, ["axis", "axis", "roots", "corner", "two"]);
    let content: string;
    let scene: Scene;
    let head: string[];
    /** 둘레의 길이 `A t² + B t + C` */
    let A: Q;
    let B: Q;
    let C: Q;
    let limit: string;
    let tMax: number;
    const T = (max: number, best: number) =>
      max *
      (Math.abs(0.42 - best / max) > Math.abs(0.68 - best / max) ? 0.42 : 0.68);
    if (form === "axis") {
      const a = pickOne(rng, [q(1), q(1, 2), q(1, 3), q(1, 4), q(2)]);
      const c = randInt(rng, 2, 10);
      const sq = qMul(q(c), q(a.d, a.n));
      if (sq.d !== 1 || qValue(q(a.d, a.n)) >= c || (a.n === 2 && c < 4))
        return null;
      // 가장 흔히 쓰이는 두 식(y=-x²+4, y=-x²+9)은 피한다
      if (qValue(a) === 1 && (c === 4 || c === 9)) return null;
      const eq = `y=${qLin([
        [qNeg(a), "x^{2}"],
        [q(c), ""],
      ])}`;
      const f = (x: number) => c - qValue(a) * x * x;
      tMax = Math.sqrt(sq.n);
      const t = T(tMax, 1 / qValue(a));
      const reach = tMax * 1.12;
      scene = {
        curves: [["p", f, eq, -reach, reach]],
        rect: [
          ["A", [-t, f(t)]],
          ["B", [-t, 0]],
          ["C", [t, 0]],
          ["D", [t, f(t)]],
        ],
        x: [-reach, reach],
        y: [f(reach), c],
      };
      content = `그림과 같이 직사각형 $ABCD$의 두 꼭짓점 $A$, $D$는 이차함수 $${eq}$의 그래프 위에 있고, 두 꼭짓점 $B$, $C$는 $x$축 위에 있다. 직사각형 $ABCD$의 둘레의 길이의 최댓값을 구하시오. (단, 점 $D$는 제$1$사분면 위의 점이다.)`;
      limit = surdTex(surd(0, 1, sq.n));
      const dy = qLin([
        [qNeg(a), "t^{2}"],
        [q(c), ""],
      ]);
      head = [
        `점 $D$의 좌표를 $\\left(t, ${dy}\\right)$${ira(dy)} 하면 $0<t<${limit}$이고, 그래프가 $y$축에 대하여 대칭이므로 $\\overline{AD}=2t$, $\\overline{CD}=${dy}$`,
      ];
      [A, B, C] = [qMul(q(-2), a), q(4), q(2 * c)];
    } else if (form === "roots") {
      const a = pickOne(rng, [q(1), q(1), q(1, 2), q(1, 2), q(2)]);
      const m = randInt(rng, 2, a.d === 2 ? 6 : a.n === 2 ? 3 : 4);
      if (qValue(q(a.d, a.n)) >= m) return null;
      const b = qMul(a, q(2 * m));
      const eq = `y=${qLin([
        [qNeg(a), "x^{2}"],
        [b, "x"],
      ])}`;
      const f = (x: number) => qValue(a) * x * (2 * m - x);
      const back = 0.12 * m;
      tMax = m;
      const t = T(m, m - 1 / qValue(a));
      scene = {
        curves: [["p", f, eq, -back, 2 * m + back]],
        rect: [
          ["A", [t, f(t)]],
          ["B", [t, 0]],
          ["C", [2 * m - t, 0]],
          ["D", [2 * m - t, f(t)]],
        ],
        x: [-back, 2 * m + back],
        y: [f(-back), f(m)],
      };
      content = `그림과 같이 이차함수 $${eq}$의 그래프와 $x$축으로 둘러싸인 부분에 직사각형 $ABCD$가 있다. 두 꼭짓점 $A$, $D$는 이차함수의 그래프 위에 있고, 변 $BC$는 $x$축 위에 있을 때, 직사각형 $ABCD$의 둘레의 길이의 최댓값을 구하시오.`;
      limit = String(m);
      const ab = qLin([
        [qNeg(a), "t^{2}"],
        [b, "t"],
      ]);
      head = [
        `그래프가 $x$축과 만나는 점의 $x$좌표는 $0$, $${2 * m}$이므로 그래프는 직선 $x=${m}$에 대하여 대칭이다.`,
        `$B(t, 0)$이라 하면 $0<t<${m}$이고, $C(${2 * m}-t, 0)$이므로 $\\overline{BC}=${2 * m}-2t$, $\\overline{AB}=${ab}$`,
      ];
      [A, B, C] = [qMul(q(-2), a), qAdd(qMul(q(2), b), q(-4)), q(4 * m)];
    } else if (form === "corner") {
      const a = pickOne(rng, [q(1), q(1), q(1, 2)]);
      const b = randInt(rng, 1, a.d === 2 ? 3 : 4);
      const c = randInt(rng, 1, 7);
      const eq = `y=${qLin([
        [qNeg(a), "x^{2}"],
        [q(b), "x"],
        [q(c), ""],
      ])}`;
      const av = qValue(a);
      const f = (x: number) => -av * x * x + b * x + c;
      tMax = (b + Math.sqrt(b * b + 4 * av * c)) / (2 * av);
      const best = (b + 1) / (2 * av);
      const t = T(tMax, best);
      // 점 C 가 그래프와 y축의 교점에 붙어 보이면 뜻이 흐려진다
      if (Math.abs(f(t) - c) < 0.13 * f(b / (2 * av))) return null;
      // 점 B 가 꼭짓점에 놓인 것처럼 보이는 판도 버린다
      if (Math.abs(t - b / (2 * av)) < 0.14 * tMax) return null;
      const l = (b - Math.sqrt(b * b + 4 * av * c)) / (2 * av) - 0.15;
      scene = {
        curves: [["p", f, eq, l, tMax + 0.25]],
        rect: [
          ["O", [0, 0]],
          ["A", [t, 0]],
          ["B", [t, f(t)]],
          ["C", [0, f(t)]],
        ],
        x: [l, tMax + 0.25],
        y: [Math.min(f(l), f(tMax + 0.25)), f(b / (2 * av))],
      };
      content = `그림과 같이 이차함수 $${eq}$의 그래프 위의 제$1$사분면에 있는 점 $B$에서 $x$축, $y$축에 내린 수선의 발을 각각 $A$, $C$라 하자. 직사각형 $OABC$의 둘레의 길이의 최댓값을 구하시오. (단, $O$는 원점이다.)`;
      limit = "";
      const y = qLin([
        [qNeg(a), "t^{2}"],
        [q(b), "t"],
        [q(c), ""],
      ]);
      head = [
        `점 $B$의 $x$좌표를 $t$라 하면 $t>0$이고 $\\overline{OA}=t$, $\\overline{AB}=${y}$`,
      ];
      [A, B, C] = [qMul(q(-2), a), q(2 * b + 2), q(2 * c)];
    } else {
      const [a, b] = pickOne(rng, [
        [q(1, 2), q(1, 2)],
        [q(1, 4), q(1, 4)],
        [q(1, 2), q(1)],
        [q(1), q(1, 2)],
        [q(1, 3), q(2, 3)],
        [q(1), q(1)],
        [q(1, 4), q(3, 4)],
      ] as const);
      const c = randInt(rng, 2, 6);
      const d = randInt(rng, 2, 6);
      const s = qAdd(a, b);
      const best = 1 / qValue(s);
      const f = (x: number) => c - qValue(a) * x * x;
      const g = (x: number) => qValue(b) * x * x - d;
      tMax = Math.min(Math.sqrt(c / qValue(a)), Math.sqrt(d / qValue(b)));
      if (best >= tMax * 0.95) return null;
      const t = T(tMax, best);
      const e1 = `y=${qLin([
        [qNeg(a), "x^{2}"],
        [q(c), ""],
      ])}`;
      const e2 = `y=${qLin([
        [b, "x^{2}"],
        [q(-d), ""],
      ])}`;
      const r = Math.sqrt((c + d) / qValue(s)) * 1.12;
      scene = {
        curves: [
          ["p", f, e1, -r, r],
          ["q", g, e2, -r, r],
        ],
        rect: [
          ["A", [t, f(t)]],
          ["B", [-t, f(t)]],
          ["C", [-t, g(t)]],
          ["D", [t, g(t)]],
        ],
        x: [-r, r],
        y: [Math.min(-d, f(r)), Math.max(c, g(r))],
      };
      content = `그림과 같이 직사각형 $ABCD$의 두 꼭짓점 $A$, $B$는 이차함수 $${e1}$의 그래프 위에 있고, 두 꼭짓점 $C$, $D$는 이차함수 $${e2}$의 그래프 위에 있다. 직사각형 $ABCD$의 둘레의 길이의 최댓값을 구하시오. (단, 점 $A$는 제$1$사분면, 점 $D$는 제$4$사분면 위의 점이고, 직사각형의 각 변은 좌표축과 평행하다.)`;
      limit = "";
      const [ya, yd] = [
        qLin([
          [qNeg(a), "t^{2}"],
          [q(c), ""],
        ]),
        qLin([
          [b, "t^{2}"],
          [q(-d), ""],
        ]),
      ];
      head = [
        `점 $A$의 $x$좌표를 $t$라 하면 $t>0$이고, 두 그래프가 모두 $y$축에 대하여 대칭이므로 $\\overline{AB}=2t$`,
        `$\\overline{AD}=\\left(${ya}\\right)-\\left(${yd}\\right)=${qLin([
          [qNeg(s), "t^{2}"],
          [q(c + d), ""],
        ])}$`,
      ];
      [A, B, C] = [qMul(q(-2), s), q(4), q(2 * (c + d))];
    }
    const h = qMul(B, q(-A.d, 2 * A.n));
    const max = qAdd(C, qMul(q(-1), qMul(A, qMul(h, h))));
    if (max.d > 3) return null;
    const figureSpec = parabolaFigure(scene);
    if (!figureSpec) return null;
    const expr = qLin([
      [A, "t^{2}"],
      [B, "t"],
      [C, ""],
    ]);
    return {
      content,
      answer: qAnswer(max),
      figureSpec,
      solution: [
        ...head,
        `직사각형의 둘레의 길이는 이웃하는 두 변의 길이의 합의 $2$배이므로 $${expr}$`,
        `완전제곱식을 써서 나타내면 $${vertexTex(A, h, max)}$`,
        `$t=${qTex(h)}$${
          limit
            ? `${eun(qTex(h))} $0<t<${limit}$에 속하므로`
            : form === "corner"
              ? "일 때 점 $B$는 제$1$사분면 위에 있으므로"
              : "일 때 두 점 $A$, $D$는 각각 제$1$사분면, 제$4$사분면 위에 있으므로"
        } 둘레의 길이의 최댓값은 $${qTex(max)}$이다.`,
      ].join("\n"),
      difficulty: form === "axis" ? "심화하" : "심화중",
      facts: { best: qValue(h), max: qValue(max) },
    };
  });
}

// ───────────────────────────── 043 제한된 범위의 최대 · 최소 ─────────────────────────────

function boundedExtrema(rng: Rng): GapBody {
  return attempt(() => {
    const a = pickOne(rng, [1, 1, 1, 2, -1, -1, -2]);
    const h = nz(rng, -4, 4);
    const inside = rng() < 0.75;
    const lo = inside
      ? h - randInt(rng, 1, 3)
      : h + pickOne(rng, [-5, -4, 1, 2]);
    const hi = inside ? h + randInt(rng, 1, 4) : lo + randInt(rng, 2, 3);
    if (!inside && lo <= h && hi >= h) return null;
    if (h - lo === hi - h) return null;
    const mode = pickOne(rng, ["sum", "sum", "diff", "other"] as const);
    const c = nz(rng, -6, 9);
    const p = [c, -2 * a * h, a];
    const xs = [lo, hi, ...(inside ? [h] : [])];
    const val = xs.map((x) => evalAt(p, x));
    const [max, min] = [Math.max(...val), Math.min(...val)];
    if (max === 0 || min === 0) return null;
    const [xM, xm] = [xs[val.indexOf(max)]!, xs[val.indexOf(min)]!];
    const range = `${lo}\\le x\\le ${hi}`;
    const v0 = -a * h * h;
    const sq = `${coefPrefix(a)}(x${plusConst(-h)})^{2}`;
    const open = a > 0 ? "아래로 볼록" : "위로 볼록";
    const where = inside
      ? `꼭짓점의 $x$좌표 $${h}$${ga(String(h))} $${range}$에 속하므로 꼭짓점과 양 끝에서의 함숫값을 비교한다.`
      : `꼭짓점의 $x$좌표 $${h}$${ga(String(h))} $${range}$에 속하지 않으므로 양 끝에서의 함숫값만 비교한다.`;
    if (mode === "sum") {
      const list = [...xs]
        .sort((m, n) => m - n)
        .map((x) => `$f(${x})=${evalAt(p, x)}$`)
        .join(", ");
      return {
        content: `$${range}$에서 이차함수 $y=${polyTex(p)}$의 최댓값과 최솟값의 합을 구하시오.`,
        answer: numAnswer(max + min),
        solution: [
          `$f(x)=${polyTex(p)}$${ira(polyTex(p))} 하면 $f(x)=${sq}${plusConst(c + v0)}$이므로 그래프는 ${open}하다.`,
          where,
          list,
          `최댓값은 $${max}$, 최솟값은 $${min}$이므로 합은 $${max}${min < 0 ? `+(${min})` : `+${min}`}=${max + min}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { max, min },
      };
    }
    const fT = `${polyTex([0, -2 * a * h, a])}+k`;
    const kv = (x: number) => linTex([[1, "k"]], evalAt([0, p[1]!, a], x));
    const base = [
      `$f(x)=${fT}$${ira("k")} 하면 $f(x)=${sq}${linTex([[1, "k"]], v0).replace(/^/, "+")}$이므로 그래프는 ${open}하다.`,
      where,
      `$f(x)$는 $x=${xM}$에서 최댓값 $${kv(xM)}$, $x=${xm}$에서 최솟값 $${kv(xm)}$${eul(kv(xm))} 갖는다.`,
    ];
    if (mode === "diff")
      return {
        content: `$${range}$에서 이차함수 $y=${fT}$의 최댓값과 최솟값의 차를 구하시오. (단, $k$는 상수이다.)`,
        answer: numAnswer(max - min),
        solution: [
          ...base,
          `따라서 최댓값과 최솟값의 차는 $(${kv(xM)})-(${kv(xm)})=${max - min}$`.replace(
            /\(k\)/g,
            "k",
          ),
        ].join("\n"),
        difficulty: "응용",
        facts: { max, min },
      };
    const giveMax = rng() < 0.5;
    const [g, w] = giveMax ? [max, min] : [min, max];
    const [gx, wx] = giveMax ? [xM, xm] : [xm, xM];
    const [gn, wn] = giveMax ? ["최댓값", "최솟값"] : ["최솟값", "최댓값"];
    if (kv(gx) === "k") return null;
    return {
      content: `$${range}$에서 이차함수 $y=${fT}$의 ${gn}이 $${g}$일 때, 이 범위에서 이 함수의 ${wn}을 구하시오. (단, $k$는 상수이다.)`,
      answer: numAnswer(w),
      solution: [
        ...base,
        `${gn}이 $${g}$이므로 $${kv(gx)}=${g}$에서 $k=${c}$`,
        `따라서 ${wn}은 $f(${wx})=${kv(wx) === "k" ? "k" : kv(wx).replace("k", String(c))}${kv(wx) === "k" ? "" : `=${w}`}$${kv(wx) === "k" ? `, 즉 $${w}$이다.` : ""}`,
      ].join("\n"),
      difficulty: "응용",
      facts: { max, min },
    };
  });
}

// ───────────────────────────── 044 두 근과 최대 · 최소로 이차함수 정하기 ─────────────────────────────

function quadraticFromRoots(rng: Rng): GapBody {
  return attempt(() => {
    const p = randInt(rng, -5, 2);
    const r = p + randInt(rng, 3, 7);
    if (p === 0 || r === 0) return null;
    const side = pickOne(rng, ["right", "left", "inside"] as const);
    const a = pickOne(rng, [-3, -2, -1, 1, 2, 3]);
    const [lo, hi] =
      side === "right"
        ? [r + randInt(rng, 1, 2), r + randInt(rng, 3, 4)]
        : side === "left"
          ? [p - randInt(rng, 3, 4), p - randInt(rng, 1, 2)]
          : [p + randInt(rng, 1, 2), r - randInt(rng, 1, 2)];
    if (hi - lo < 2) return null;
    const mid = (p + r) / 2;
    const g = (x: number) => (x - p) * (x - r);
    const xs = [lo, hi, ...(lo < mid && mid < hi ? [mid] : [])];
    const wantMin = rng() < 0.6;
    const vs = xs.map((x) => a * g(x));
    const V = wantMin ? Math.min(...vs) : Math.max(...vs);
    const where = vs.flatMap((v, i) => (v === V ? [i] : []));
    if (where.length > 1 || !Number.isInteger(V) || Math.abs(V) > 120)
      return null;
    const x0 = xs[where[0]!]!;
    const x0T = Number.isInteger(x0) ? String(x0) : qTex(q(p + r, 2));
    const g0 = q(Math.round(4 * g(x0)), 4);
    const s = randInt(rng, p - 3, r + 3);
    if (s === p || s === r || s === x0) return null;
    const ans = a * g(s);
    const word = wantMin ? "최솟값" : "최댓값";
    const body = `${factorParen(p)}${factorParen(r)}`;
    const pos = side !== "inside";
    return {
      content: `이차함수 $f(x)$가 다음 조건을 모두 만족시킬 때, $f(${s})$의 값을 구하시오.\n(가) 방정식 $f(x)=0$의 두 근은 $${p}$, $${r}$이다.\n(나) $${lo}\\le x\\le ${hi}$에서 함수 $f(x)$의 ${word}은 $${V}$이다.`,
      answer: numAnswer(ans),
      solution: [
        `조건 (가)에서 $f(x)=a${body}$ $(a\\ne 0)$으로 놓을 수 있다.`,
        `$${lo}\\le x\\le ${hi}$에서 $${body}${pos ? ">" : "<"}0$이고 ${word}이 ${V > 0 ? "양수" : "음수"}이므로 $a${a > 0 ? ">" : "<"}0$`,
        `그래프의 축은 직선 $x=${qTex(q(p + r, 2))}$이고 ${a > 0 ? "아래로" : "위로"} 볼록하므로 이 범위에서 $f(x)$는 $x=${x0T}$일 때 ${wantMin ? "최소" : "최대"}이다.`,
        `$f\\left(${x0T}\\right)=${qLin([[g0, "a"]])}=${V}$에서 $a=${a}$`.replace(
          /\\left\((-?\d+)\\right\)/,
          "($1)",
        ),
        `따라서 $f(x)=${coefPrefix(a)}${body}$이므로 $f(${s})=${ans}$`,
      ].join("\n"),
      difficulty: side === "inside" ? "심화중" : "심화하",
      facts: { a, V, ans },
    };
  });
}

// ───────────────────────────── 070 · 078 · 088 판별식 ─────────────────────────────

const D4 = "\\dfrac{D}{4}";

function touchAxis(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const mode = pickOne(rng, ["const", "const", "linear", "both"] as const);
    const why = (eq: string) =>
      `그래프가 $x$축과 한 점에서 만나면 이차방정식 $${eq}=0$이 중근을 갖는다.`;
    if (mode === "const") {
      const a = pickOne(rng, [1, 2, 3, 4, -1, -2]);
      const m = nz(rng, -8, 8);
      if ((m * m) % a !== 0) return null;
      const k = (m * m) / a;
      const eq = `${polyTex([0, 2 * m, a])}+k`;
      return {
        content: `이차함수 $y=${eq}$의 그래프가 $x$축과 한 점에서 만나도록 하는 실수 $k$의 값을 구하시오.`,
        answer: numAnswer(k),
        solution: [
          why(eq),
          `판별식을 $D$라 하면 $${D4}=${paren(m)}^{2}-${a < 0 ? `(${coefPrefix(a)}k)` : `${coefPrefix(a)}k`}=0$`,
          a === 1
            ? `따라서 $k=${k}$`
            : `$${linTex([[a, "k"]])}=${m * m}$이므로 $k=${k}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { k },
      };
    }
    if (mode === "linear") {
      const s = nz(rng, -5, 5);
      const m = randInt(rng, 1, 6);
      const [k1, k2] = [s - 2 * m, s + 2 * m];
      if (k1 === 0 || k2 === 0) return null;
      const eq = `x^{2}+(k${plusConst(-s)})x+${m * m}`;
      const positive = k1 < 0 && k2 > 0 && rng() < 0.5;
      const ans = positive ? k2 : k1 * k2;
      return {
        content: `이차함수 $y=${eq}$의 그래프가 $x$축에 접하도록 하는 ${positive ? "양수 $k$의 값을" : "모든 실수 $k$의 값의 곱을"} 구하시오.`,
        answer: numAnswer(ans),
        solution: [
          why(eq).replace("한 점에서 만나면", "접하면"),
          `판별식을 $D$라 하면 $D=(k${plusConst(-s)})^{2}-4\\times ${m * m}=0$`,
          `$(k${plusConst(-s)})^{2}=${4 * m * m}$에서 $k${plusConst(-s)}=\\pm ${2 * m}$이므로 $k=${k1}$ 또는 $k=${k2}$`,
          positive
            ? `$k>0$이므로 $k=${k2}$`
            : `따라서 모든 $k$의 값의 곱은 $${k1}\\times ${paren(k2)}=${ans}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { k1, k2 },
      };
    }
    const k1 = -randInt(rng, 1, 7);
    const k2 = randInt(rng, 1, 7);
    const al = k1 + k2;
    if (al === 0) return null;
    const be = -k1 * k2;
    const eq = `x^{2}+2kx${linTex([[al, "k"]], be).replace(/^(?!-)/, "+")}`;
    const pos = rng() < 0.6;
    return {
      content: `이차함수 $y=${eq}$의 그래프가 $x$축과 오직 한 점에서 만나도록 하는 ${pos ? "양수" : "음수"} $k$의 값을 구하시오.`,
      answer: numAnswer(pos ? k2 : k1),
      solution: [
        why(eq),
        `판별식을 $D$라 하면 $${D4}=k^{2}-(${linTex([[al, "k"]], be)})=0$`,
        `$${polyTex([-be, -al, 1], "k")}=0$에서 $${factorParen(k1, "k")}${factorParen(k2, "k")}=0$이므로 $k=${k1}$ 또는 $k=${k2}$`,
        `$k${pos ? ">" : "<"}0$이므로 $k=${pos ? k2 : k1}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { k1, k2 },
    };
  });
}

/** `k<v` 꼴 정답의 오답 — 부등호의 방향 · 등호 · 부호 · 4배를 틀린 것. */
function rangeDistractors(rng: Rng, rel: "<" | ">", v: Q): string[] | null {
  const other = rel === "<" ? ">" : "<";
  const eq = { "<": "\\le ", ">": "\\ge " };
  const t = qTex(v);
  return pickDistractors(rng, `k${rel}${t}`, [
    `k${other}${t}`,
    `k${eq[rel]}${t}`,
    `k${eq[other]}${t}`,
    `k${rel}${qTex(qNeg(v))}`,
    `k${other}${qTex(qNeg(v))}`,
    `k${rel}${qTex(qMul(v, q(4)))}`,
  ]);
}

function crossAxis(rng: Rng): GapBody {
  return attempt(() => {
    const mode = pickOne(rng, ["const", "const", "square", "integer"] as const);
    const why = (eq: string) =>
      `그래프가 $x$축과 서로 다른 두 점에서 만나면 이차방정식 $${eq}=0$이 서로 다른 두 실근을 갖는다.`;
    if (mode === "square") {
      const p = nz(rng, -4, 4);
      const c = nz(rng, -6, 9);
      const v = q(c - p * p, 2 * p);
      if (v.n === 0) return null;
      const rel = p > 0 ? ">" : "<";
      const eq = `x^{2}+2(k${plusConst(p)})x+k^{2}${plusConst(c)}`;
      const distractors = rangeDistractors(rng, rel, v);
      if (!distractors) return null;
      return {
        content: `이차함수 $y=${eq}$의 그래프가 $x$축과 서로 다른 두 점에서 만나도록 하는 실수 $k$의 값의 범위를 구하시오.`,
        answer: $(`k${rel}${qTex(v)}`),
        distractors,
        solution: [
          why(eq),
          `판별식을 $D$라 하면 $${D4}=(k${plusConst(p)})^{2}-(k^{2}${plusConst(c)})=${linTex([[2 * p, "k"]], p * p - c)}>0$`,
          `$${linTex([[2 * p, "k"]])}>${c - p * p}$이므로 $k${rel}${qTex(v)}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { v: qValue(v) },
      };
    }
    const a = pickOne(rng, [1, 1, 1, 2, 3, -1, -2]);
    const m = nz(rng, -7, 7);
    const v = q(m * m, a);
    const rel = a > 0 ? "<" : ">";
    const eq = `${polyTex([0, 2 * m, a])}+k`;
    const steps = [
      why(eq),
      `판별식을 $D$라 하면 $${D4}=${paren(m)}^{2}-${a < 0 ? `(${coefPrefix(a)}k)` : `${coefPrefix(a)}k`}>0$`,
      a === 1
        ? `따라서 $k<${m * m}$`
        : `$${linTex([[a, "k"]])}<${m * m}$이므로 $k${rel}${qTex(v)}$`,
    ];
    if (mode === "const") {
      const distractors = rangeDistractors(rng, rel, v);
      if (!distractors) return null;
      return {
        content: `이차함수 $y=${eq}$의 그래프가 $x$축과 서로 다른 두 점에서 만나도록 하는 실수 $k$의 값의 범위를 구하시오.`,
        answer: $(`k${rel}${qTex(v)}`),
        distractors,
        solution: steps.join("\n"),
        difficulty: "기본",
        facts: { v: qValue(v) },
      };
    }
    const ans = a > 0 ? Math.ceil(qValue(v)) - 1 : Math.floor(qValue(v)) + 1;
    return {
      content: `이차함수 $y=${eq}$의 그래프가 $x$축과 서로 다른 두 점에서 만나도록 하는 정수 $k$의 ${a > 0 ? "최댓값" : "최솟값"}을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        ...steps,
        `따라서 정수 $k$의 ${a > 0 ? "최댓값" : "최솟값"}은 $${ans}$이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { v: qValue(v) },
    };
  });
}

function missLine(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const mode = pickOne(rng, ["count", "count", "slope", "least"] as const);
    const b = nz(rng, -6, 6);
    const why = (eq: string) =>
      `이차함수의 그래프와 직선이 만나지 않으므로 이차방정식 $${eq}=0$이 실근을 갖지 않는다.`;
    if (mode === "slope") {
      const r = randInt(rng, 1, 4);
      const n = nz(rng, -6, 6);
      const c = n + r * r;
      if (c === 0) return null;
      const [lo, hi] = [b - 2 * r, b + 2 * r];
      const count = Math.max(0, hi - 1 - Math.max(lo, 0));
      if (count < 2) return null;
      const eq = `x^{2}-(k${plusConst(-b)})x+${r * r}`;
      return {
        content: `이차함수 $y=${polyTex([c, b, 1])}$의 그래프와 직선 $y=kx${plusConst(n)}$${ga(String(n))} 만나지 않도록 하는 자연수 $k$의 개수를 구하시오.`,
        answer: numAnswer(count),
        solution: [
          `$${polyTex([c, b, 1])}=kx${plusConst(n)}$에서 $${eq}=0$`,
          why(eq),
          `판별식을 $D$라 하면 $D=(k${plusConst(-b)})^{2}-4\\times ${r * r}<0$`,
          `$-${2 * r}<k${plusConst(-b)}<${2 * r}$이므로 $${lo}<k<${hi}$`,
          `따라서 자연수 $k$는 $${Math.max(lo, 0) + 1}$부터 $${hi - 1}$까지 $${count}$개이다.`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { count },
      };
    }
    const a =
      mode === "least" ? pickOne(rng, [-1, -1, -2]) : pickOne(rng, [1, 1, 2]);
    const m = nz(rng, -6, 6);
    const c = nz(rng, -5, 15);
    const B = b - m;
    if (Math.abs(B) < 2) return null;
    const v = qAdd(q(c), q(-B * B, 4 * a));
    // a>0 이면 k<v, a<0 이면 k>v
    const value = qValue(v);
    const ans = a > 0 ? Math.ceil(value) - 1 : Math.floor(value) + 1;
    if (ans < 2 || ans > 14) return null;
    const line = linTex([
      [m, "x"],
      [1, "k"],
    ]);
    const [A2, B2] = a > 0 ? [a, B] : [-a, -B];
    const tail = a > 0 ? `${c}-k` : `k${plusConst(-c)}`;
    const eq = `${polyTex([0, B2, A2])}+${tail}`.replace(/\+-/, "-");
    const Dt = `D=${paren(B2)}^{2}-${4 * A2}(${tail})<0`;
    return {
      content: `이차함수 $y=${polyTex([c, b, a])}$의 그래프와 직선 $y=${line}$${ga("k")} 만나지 않도록 하는 자연수 $k$의 ${a > 0 ? "개수를" : "최솟값을"} 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `$${polyTex([c, b, a])}=${line}$에서 $${eq}=0$`,
        why(eq),
        `판별식을 $D$라 하면 $${Dt}$이므로 $k${a > 0 ? "<" : ">"}${qTex(v)}$`,
        a > 0
          ? `따라서 자연수 $k$는 $1$부터 $${ans}$까지 $${ans}$개이다.`
          : `따라서 자연수 $k$의 최솟값은 $${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { v: value, ans },
    };
  });
}

// ───────────────────────────── 직선의 식 ─────────────────────────────

/** `Ax+By+C=0` — 서로소, 앞 계수는 양수. */
type Line = readonly [number, number, number];
function norm([A, B, C]: Line): Line {
  const g = gcd(gcd(A, B), C);
  const s = A < 0 || (A === 0 && B < 0) ? -g : g;
  const z = (v: number) => (v === 0 ? 0 : v / s);
  return [z(A), z(B), z(C)];
}
const lineLhs = ([A, B, C]: Line) =>
  linTex(
    [
      [A, "x"],
      [B, "y"],
    ],
    C,
  );
const lineTex = (l: Line) => `${lineLhs(l)}=0`;
const through = (A: number, B: number, [x, y]: Pt): Line =>
  norm([A, B, -A * x - B * y]);
const slope = ([A, B]: Line): Q => q(-A, B);
/** 오답 직선 넷 — 서로소 꼴로 맞춘 뒤 고르므로 글자가 다르면 다른 직선이다. */
const wrongLines = (rng: Rng, right: Line, cands: readonly Line[]) =>
  pickDistractors(
    rng,
    lineTex(right),
    cands.filter(([A, B]) => A !== 0 && B !== 0).map((l) => lineTex(norm(l))),
  );

// ───────────────────────────── 050 같은 거리에 있는 점 ─────────────────────────────

function equidistantPoint(rng: Rng): GapBody {
  return attempt(() => {
    const kind = pickOne(rng, ["x", "y", "line", "line"] as const);
    const A: Pt = [randInt(rng, -6, 6), randInt(rng, -6, 6)];
    const B: Pt = [randInt(rng, -6, 6), randInt(rng, -6, 6)];
    if (A[0] === B[0] || A[1] === B[1]) return null;
    const m = kind === "line" ? pickOne(rng, [1, 1, -1, 2, -2]) : 0;
    const n = kind === "line" ? randInt(rng, -4, 4) : 0;
    // 점 P 의 두 좌표를 a 의 다항식으로
    const X = kind === "y" ? [0] : [0, 1];
    const Y = kind === "y" ? [0, 1] : [n, m];
    const dist = ([x, y]: Pt) => {
      const [dx, dy] = [add(X, [-x]), add(Y, [-y])];
      return { dx, dy, sum: add(mul(dx, dx), mul(dy, dy)) };
    };
    const [dA, dB] = [dist(A), dist(B)];
    const lin = sub(dA.sum, dB.sum);
    const [c0, c1] = [lin[0]!, lin[1] ?? 0];
    if (c1 === 0 || c0 % c1 !== 0) return null;
    const a = -c0 / c1;
    if (a === 0 || Math.abs(a) > 9) return null;
    const P: Pt = [evalAt(X, a), evalAt(Y, a)];
    if (kind === "line" && P[1] === 0) return null;
    const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2] as const;
    if (P[0] === mid[0] && P[1] === mid[1]) return null;
    const on = (t: number): Pt => [evalAt(X, t), evalAt(Y, t)];
    const cands: Pt[] = [
      on(-a),
      on(a + 1),
      on(a - 1),
      on(a + 2),
      ...(kind === "line"
        ? [[P[1], P[0]] as Pt, [-P[0], P[1]] as Pt]
        : [[P[1], P[0]] as Pt, [-P[1], -P[0]] as Pt]),
    ].filter(
      ([x, y]) =>
        (x - A[0]) ** 2 + (y - A[1]) ** 2 !== (x - B[0]) ** 2 + (y - B[1]) ** 2,
    );
    const distractors = pickDistractors(
      rng,
      at(...P),
      cands.map(([x, y]) => at(x, y)),
    );
    if (!distractors) return null;
    const place =
      kind === "line" ? `직선 $y=${polyTex([n, m])}$ 위의` : `$${kind}$축 위의`;
    const sq = (p: readonly number[]) =>
      p.length === 1
        ? p[0] === 0
          ? ""
          : `${paren(p[0]!)}^{2}`
        : `${p[0] === 0 && p[1] === 1 ? "a" : `(${polyTex(p, "a")})`}^{2}`;
    const both = (d: { dx: number[]; dy: number[] }) =>
      [sq(d.dx), sq(d.dy)].filter(Boolean).join("+");
    return {
      content: `두 점 ${named("A", A)}, ${named("B", B)}에서 같은 거리에 있는 ${place} 점 $P$의 좌표를 구하시오.`,
      answer: $(at(...P)),
      distractors,
      solution: [
        `점 $P$의 좌표를 $${at(polyTex(X, "a"), polyTex(Y, "a"))}$${ira(polyTex(Y, "a"))} 하자.`,
        `$\\overline{AP}=\\overline{BP}$에서 $\\overline{AP}^{2}=\\overline{BP}^{2}$이므로 $${both(dA)}=${both(dB)}$`,
        `$${polyTex(dA.sum, "a")}=${polyTex(dB.sum, "a")}$이므로 $a=${a}$`,
        `따라서 점 $P$의 좌표는 $${at(...P)}$이다.`,
      ].join("\n"),
      difficulty: kind === "line" ? "응용" : "기본",
      facts: { px: P[0], py: P[1] },
    };
  });
}

// ───────────────────────────── 053 교점을 지나고 평행 · 수직인 직선 ─────────────────────────────

function throughIntersection(rng: Rng): GapBody {
  return attempt(() => {
    const P: Pt = [nz(rng, -4, 4), nz(rng, -4, 4)];
    const line = () => through(randInt(rng, 1, 3), nz(rng, -3, 3), P);
    const [l1, l2] = [line(), line()];
    if (l1[0] * l2[1] === l1[1] * l2[0] || l1[2] === 0 || l2[2] === 0)
      return null;
    const par = rng() < 0.5;
    const l3 = norm([randInt(rng, 1, 4), nz(rng, -4, 4), nz(rng, -8, 8)]);
    const [A3, B3] = l3;
    const good = par ? through(A3, B3, P) : through(B3, -A3, P);
    const same = (l: Line) => lineTex(l) === lineTex(good);
    // 교점을 안 구해도 답이 보이는 판은 버린다
    if ([l1, l2, l3].some(same)) return null;
    const s3 = slope(l3);
    const s = slope(good);
    if (Math.abs(good[2]) > 20) return null;
    const word = par ? "평행한" : "수직인";
    const stem = `두 직선 $${lineTex(l1)}$, $${lineTex(l2)}$의 교점을 지나고 직선 $${lineTex(l3)}$에 ${word} 직선`;
    const steps = [
      `$${lineTex(l1)}$, $${lineTex(l2)}$${eul("0")} 연립하여 풀면 $x=${P[0]}$, $y=${P[1]}$이므로 교점의 좌표는 $${at(...P)}$이다.`,
      par
        ? `직선 $${lineTex(l3)}$의 기울기는 $${qTex(s3)}$이고, 평행한 두 직선의 기울기는 서로 같다.`
        : `직선 $${lineTex(l3)}$의 기울기는 $${qTex(s3)}$이고, 수직인 두 직선의 기울기의 곱은 $-1$이므로 구하는 직선의 기울기는 $${qTex(s)}$이다.`,
      `$y${plusConst(-P[1])}=${qLin([[s, `(x${plusConst(-P[0])})`]])}$에서 $${lineTex(good)}$`,
    ];
    const ask = pickOne(rng, ["eq", "eq", "yint", "pass"] as const);
    if (ask === "eq") {
      const distractors = wrongLines(rng, good, [
        par ? through(B3, -A3, P) : through(A3, B3, P),
        through(good[0], -good[1], P),
        [good[0], good[1], -good[2]],
        through(good[0], good[1], [P[1], P[0]]),
        through(good[1], good[0], P),
      ]);
      if (!distractors) return null;
      return {
        content: `${stem}의 방정식을 구하시오.`,
        answer: $(lineTex(good)),
        distractors,
        solution: steps.join("\n"),
        difficulty: "응용",
        facts: { px: P[0], py: P[1] },
      };
    }
    if (ask === "yint") {
      const y0 = q(-good[2], good[1]);
      if (y0.d !== 1) return null;
      return {
        content: `${stem}의 $y$절편을 구하시오.`,
        answer: qAnswer(y0),
        solution: [
          ...steps,
          `$x=0$을 대입하면 $y=${qTex(y0)}$이므로 $y$절편은 $${qTex(y0)}$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { px: P[0], py: P[1] },
      };
    }
    const x0 = P[0] + good[1] * pickOne(rng, [-2, -1, 1, 2]);
    const a = (-good[2] - good[0] * x0) / good[1];
    if (x0 === 0 || Math.abs(x0) > 9 || !Number.isInteger(a)) return null;
    return {
      content: `${stem}이 점 $${at(x0, "a")}$를 지날 때, 상수 $a$의 값을 구하시오.`,
      answer: numAnswer(a),
      solution: [
        ...steps,
        `이 직선이 점 $${at(x0, "a")}$를 지나므로 $x=${x0}$, $y=a$를 대입하면 $a=${a}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { px: P[0], py: P[1] },
    };
  });
}

// ───────────────────────────── 063 두 점 사이의 거리 ─────────────────────────────

function distanceBasic(rng: Rng): GapBody {
  // 정수인 거리는 짝을 먼저 정한다 — 자리에서 걸러지는 짝까지 다시 뽑으면 5 에 몰린다
  const whole = rng() < 0.4;
  const [p0, p1] = pickOne(rng, [
    [3, 4],
    [6, 8],
    [5, 12],
    [9, 12],
    [8, 15],
  ] as const);
  const swap = rng() < 0.5;
  return attempt(() => {
    const [u, v] = whole
      ? swap
        ? [p1, p0]
        : [p0, p1]
      : ([randInt(rng, 1, 8), randInt(rng, 1, 8)] as const);
    const A: Pt = [nz(rng, -9, 9), nz(rng, -9, 9)];
    const B: Pt = [
      A[0] + u * pickOne(rng, [-1, 1]),
      A[1] + v * pickOne(rng, [-1, 1]),
    ];
    if (B[0] === 0 || B[1] === 0 || B.some((t) => Math.abs(t) > 9)) return null;
    const d2 = u * u + v * v;
    const d = surd(0, 1, d2);
    if ((d.b === 0) !== whole) return null;
    const body = surdTex(d);
    // 제곱의 차 · 두 차의 합 · 좌표의 합으로 셈한 것
    const wrong = [
      surd(0, 1, Math.abs(u * u - v * v)),
      surd(u + v, 0, 1),
      surd(0, 1, u + v),
      surd(0, 1, (A[0] + B[0]) ** 2 + (A[1] + B[1]) ** 2),
      surd(0, 1, d2 + 1),
      surd(0, 2, d2),
    ]
      .filter((w) => w.a !== 0 || w.b !== 0)
      .map(surdTex);
    const distractors = whole ? undefined : pickDistractors(rng, body, wrong);
    if (distractors === null) return null;
    const diff = (p: number, r: number) =>
      r < 0 ? `\\{${p}-(${r})\\}^{2}` : `(${p}-${r})^{2}`;
    return {
      content: `두 점 ${named("A", A)}, ${named("B", B)} 사이의 거리를 구하시오.`,
      answer: $(body),
      ...(distractors ? { distractors } : {}),
      solution: [
        `두 점의 $x$좌표의 차와 $y$좌표의 차를 각각 제곱하여 더한 값의 양의 제곱근이 거리이다.`,
        `$\\overline{AB}=\\sqrt{${diff(B[0], A[0])}+${diff(B[1], A[1])}}$`,
        `$=\\sqrt{${u * u}+${v * v}}=\\sqrt{${d2}}${`\\sqrt{${d2}}` === body ? "" : `=${body}`}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { d2 },
    };
  });
}

// ───────────────────────────── 064 각의 이등분선 ─────────────────────────────

/** 법선벡터 두 개와 `|n2| = k|n1|` 인 k — 이등분선의 계수가 정수로 떨어진다. */
const PAIRS = [
  [[2, 1], [1, 2], 1],
  [[4, 1], [1, -4], 1],
  [[3, 2], [2, -3], 1],
  [[3, 1], [1, -3], 1],
  [[2, -1], [1, 2], 1],
  [[3, 4], [4, 3], 1],
  [[1, 1], [1, 7], 5],
  [[1, 1], [7, 1], 5],
  [[1, -1], [1, 7], 5],
  [[2, 1], [2, 11], 5],
] as const;

function angleBisector(rng: Rng): GapBody {
  return attempt(() => {
    const [n1, n2, k] = pickOne(rng, PAIRS);
    const f = pickOne(rng, [1, -1]);
    const l1: Line = [n1[0], f * n1[1], nz(rng, -7, 7)];
    const l2: Line = [n2[0], f * n2[1], nz(rng, -7, 7)];
    const mix = (s: number, c = 1): Line => [
      k * l1[0] + s * l2[0],
      k * l1[1] + s * l2[1],
      k * l1[2] + s * c * l2[2],
    ];
    const [minus, plus] = [norm(mix(-1)), norm(mix(1))];
    if (minus[0] * minus[1] === 0 || plus[0] * plus[1] === 0) return null;
    if (Math.abs(minus[2]) > 20 || Math.abs(plus[2]) > 20) return null;
    const up = rng() < 0.5;
    const isUp = (l: Line) => l[0] * l[1] < 0;
    if (isUp(minus) === isUp(plus)) return null;
    // 두 직선이 y축 위에서 만나면 이등분선의 y절편이 그대로 보인다
    if (l1[2] * l2[1] === l2[2] * l1[1]) return null;
    const good = isUp(minus) === up ? minus : plus;
    const other = good === minus ? plus : minus;
    const sign = up ? "양수" : "음수";
    const [e1, e2] = [lineLhs(l1), lineLhs(l2)];
    const [r1, r2] = [n1, n2].map(([a, b]) =>
      surdTex(surd(0, 1, a * a + b * b)),
    );
    const kT = k === 1 ? "" : String(k);
    const steps = [
      `각의 이등분선 위의 점 $P(x, y)$에서 두 직선까지의 거리는 서로 같다.`,
      `$\\dfrac{|${e1}|}{${r1}}=\\dfrac{|${e2}|}{${r2}}$에서 $${kT}|${e1}|=|${e2}|$`,
      `$${kT ? `${kT}(${e1})` : e1}=${e2}$일 때 $${lineTex(minus)}$`,
      `$${kT ? `${kT}(${e1})` : e1}=-(${e2})$일 때 $${lineTex(plus)}$`,
    ];
    const y0 = q(-good[2], good[1]);
    const head = `두 직선 $${e1}=0$, $${e2}=0$이 이루는 각을 이등분하는 직선 중에서 기울기가 ${sign}인 직선의`;
    if (y0.d === 1 && y0.n !== 0 && rng() < 0.4)
      return {
        content: `${head} $y$절편을 구하시오.`,
        answer: qAnswer(y0),
        solution: [
          ...steps,
          `기울기가 ${sign}인 것은 $${lineTex(good)}$이므로 $y$절편은 $${qTex(y0)}$이다.`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { k },
      };
    const s = good === minus ? -1 : 1;
    const distractors = wrongLines(rng, good, [
      other,
      mix(s, -1),
      mix(-s, -1),
      [good[1], good[0], good[2]],
      [good[0], good[1], -good[2]],
    ]);
    if (!distractors) return null;
    return {
      content: `${head} 방정식을 구하시오.`,
      answer: $(lineTex(good)),
      distractors,
      solution: [
        ...steps,
        `이 중에서 기울기가 ${sign}인 직선의 방정식은 $${lineTex(good)}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { k },
    };
  });
}

// ───────────────────────────── 069 수직이등분선 ─────────────────────────────

function perpendicularBisector(rng: Rng): GapBody {
  return attempt(() => {
    const A: Pt = [nz(rng, -6, 6), nz(rng, -6, 6)];
    const B: Pt = [nz(rng, -6, 6), nz(rng, -6, 6)];
    const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
    if (dx === 0 || dy === 0 || dx % 2 !== 0 || dy % 2 !== 0) return null;
    const M: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    if (M[0] === 0 && M[1] === 0) return null;
    const good = through(dx, dy, M);
    if (Math.max(...good.map(Math.abs)) > 20) return null;
    const mAB = q(dy, dx);
    const s = slope(good);
    const steps = [
      `선분 $AB$의 중점의 좌표는 $\\left(\\dfrac{${A[0]}+${paren(B[0])}}{2}, \\dfrac{${A[1]}+${paren(B[1])}}{2}\\right)$, 즉 $${at(...M)}$이다.`,
      `직선 $AB$의 기울기는 $${qTex(mAB)}$이므로 이와 수직인 직선의 기울기는 $${qTex(s)}$이다.`,
      `중점 $${at(...M)}$${eul(String(M[1]))} 지나고 기울기가 $${qTex(s)}$인 직선은 $y${plusConst(-M[1])}=${qLin([[s, M[0] === 0 ? "x" : `(x${plusConst(-M[0])})`]])}$에서 $${lineTex(good)}$`,
    ];
    const head = `두 점 ${named("A", A)}, ${named("B", B)}${eul(String(B[1]))} 이은 선분 $AB$의 수직이등분선`;
    if (rng() < 0.6) {
      const distractors = wrongLines(rng, good, [
        through(dy, -dx, M),
        through(dx, dy, A),
        through(dx, dy, B),
        through(dx, -dy, M),
        [good[0], good[1], -good[2]],
      ]);
      if (!distractors) return null;
      return {
        content: `${head}의 방정식을 구하시오.`,
        answer: $(lineTex(good)),
        distractors,
        solution: steps.join("\n"),
        difficulty: "응용",
        facts: { mx: M[0], my: M[1] },
      };
    }
    const j = pickOne(rng, [-2, -1, 1, 2]);
    const X: Pt = [M[0] + good[1] * j, M[1] - good[0] * j];
    if (X[0] === 0 || X.some((t) => Math.abs(t) > 12)) return null;
    return {
      content: `${head}이 점 $${at("k", X[1])}$${eul(String(X[1]))} 지날 때, 상수 $k$의 값을 구하시오.`,
      answer: numAnswer(X[0]),
      solution: [
        ...steps,
        `$x=k$, $y=${X[1]}$${eul(String(X[1]))} 대입하면 $k=${X[0]}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { mx: M[0], my: M[1] },
    };
  });
}

// ───────────────────────────── 002 완전제곱식과 일차식의 곱으로 나눈 나머지 ─────────────────────────────

function squareTimesLinear(rng: Rng): GapBody {
  return attempt(() => {
    const [p, r] = distinctInts(rng, -3, 4, 2, { nonzero: true }) as [
      number,
      number,
    ];
    const u = nz(rng, -5, 5);
    const v = nz(rng, -7, 7);
    const k = nz(rng, -3, 3);
    const w = k * (r - p) ** 2 + u * r + v;
    if (w === 0 || Math.abs(w) > 40) return null;
    const s = randInt(rng, -3, 5);
    if (s === p || s === r || s === 0 || u * s + v === 0) return null;
    const rem = polyTex([v, u]);
    const R = add(scale([p * p, -2 * p, 1], k), [v, u]);
    const ans = evalAt(R, s);
    const sq = `(x${plusConst(-p)})^{2}`;
    const li = `x${plusConst(-r)}`;
    const byValue = rng() < 0.3;
    const second = byValue
      ? `$f(${r})=${w}$이다.`
      : `$${li}$${ro(li)} 나누었을 때의 나머지는 $${w}$이다.`;
    const at0 = u * r + v;
    return {
      content: `다항식 $f(x)$를 $${sq}$으로 나누었을 때의 나머지는 $${rem}$이고, ${second} $f(x)$를 $${sq}(${li})$${ro(`(${li})`)} 나누었을 때의 나머지를 $R(x)$라 할 때, $R(${s})$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `$f(x)$를 $${sq}(${li})$${ro(`(${li})`)} 나눈 몫을 $Q(x)$라 하면 $R(x)$는 이차 이하의 다항식이다.`,
        `$f(x)=${sq}(${li})Q(x)+R(x)$에서 앞의 항은 $${sq}$으로 나누어떨어지므로 $R(x)$를 $${sq}$으로 나눈 나머지도 $${rem}$이다.`,
        `따라서 $R(x)=a${sq}${rem.startsWith("-") ? "" : "+"}${rem}$${ira(rem)} 할 수 있다.`,
        `${byValue ? "" : "나머지정리에 의하여 "}$R(${r})=f(${r})=${w}$이므로 ${(r - p) ** 2 === 1 && at0 === 0 ? "" : `$${linTex([[(r - p) ** 2, "a"]], at0)}=${w}$에서 `}$a=${k}$`,
        `$R(x)=${coefPrefix(k)}${sq}${rem.startsWith("-") ? "" : "+"}${rem}$이므로 $R(${s})=${k * (s - p) ** 2}+${paren(u * s + v)}=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { k, ans },
    };
  });
}

// ───────────────────────────── 054 일차식의 거듭제곱으로 정리한 항등식 ─────────────────────────────

/** `2\times 3^{3}-5\times 3^{2}+4\times 3+1` */
function substituted(p: readonly number[], v: number): string {
  let out = "";
  for (let i = p.length - 1; i >= 0; i -= 1) {
    const c = p[i]!;
    if (c === 0) continue;
    const abs = Math.abs(c);
    const pow = i === 0 ? "" : `${paren(v)}${i === 1 ? "" : `^{${i}}`}`;
    out += c < 0 ? "-" : out ? "+" : "";
    out += i === 0 ? abs : abs === 1 ? pow : `${abs}\\times ${pow}`;
  }
  return out;
}

function shiftedIdentity(rng: Rng): GapBody {
  return attempt(() => {
    const deg = pickOne(rng, [2, 3, 3, 4]);
    const s = nz(rng, -3, 3);
    const p = Array.from({ length: deg + 1 }, (_, i) =>
      i === deg ? randInt(rng, 1, deg === 4 ? 1 : 3) : randInt(rng, -6, 6),
    );
    if (p[0] === 0 || p.filter((c) => c !== 0).length < 3) return null;
    const letters = ["a", "b", "c", "d", "e"].slice(0, deg + 1);
    const base = `(x${plusConst(-s)})`;
    const right = letters
      .map((l, i) => {
        const e = deg - i;
        return `${l}${e === 0 ? "" : e === 1 ? base : `${base}^{${e}}`}`;
      })
      .join("+");
    const left = polyTex(p);
    const mode = pickOne(
      rng,
      deg === 3
        ? (["all", "all", "noConst", "half"] as const)
        : (["all", "all", "noConst"] as const),
    );
    const f1 = evalAt(p, s + 1);
    const f0 = evalAt(p, s);
    const fm = evalAt(p, s - 1);
    if (mode === "noConst" && f0 === 0) return null;
    const all = letters.join("+");
    const last = letters[deg]!;
    const sub1 = (x: number, value: number) =>
      x === 0 ? `${value}` : `${substituted(p, x)}=${value}`;
    const one = `양변에 $x=${s + 1}$${eul(String(s + 1))} 대입하면 $x${plusConst(-s)}=1$이므로 $${all}=${sub1(s + 1, f1)}$`;
    let ask: string;
    let ans: number;
    let steps: string[];
    if (mode === "all") {
      [ask, ans] = [all, f1];
      steps = [
        `$x${plusConst(-s)}=1$이 되도록 양변에 $x=${s + 1}$${eul(String(s + 1))} 대입하면 우변은 계수의 합 $${all}$${ga(last)} 된다.`,
        `따라서 $${all}=${sub1(s + 1, f1)}$`,
      ];
    } else if (mode === "noConst") {
      [ask, ans] = [letters.slice(0, deg).join("+"), f1 - f0];
      steps = [
        one,
        `양변에 $x=${s}$${eul(String(s))} 대입하면 $${last}=${sub1(s, f0)}$`,
        `따라서 $${ask}=${f1}-${paren(f0)}=${ans}$`,
      ];
    } else {
      [ask, ans] = ["b+d", (f1 + fm) / 2];
      steps = [
        one,
        `양변에 $x=${s - 1}$${eul(String(s - 1))} 대입하면 $x${plusConst(-s)}=-1$이므로 $-a+b-c+d=${sub1(s - 1, fm)}$`,
        `두 식을 변끼리 더하면 $2(b+d)=${f1 + fm}$이므로 $b+d=${ans}$`,
      ];
    }
    if (Math.abs(ans) > 99) return null;
    return {
      content: `등식 $${left}=${right}$${ga(last)} $x$에 대한 항등식일 때, 상수 ${letters.map($).join(", ")}에 대하여 $${ask}$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: ["항등식은 $x$에 어떤 값을 대입해도 성립한다.", ...steps].join(
        "\n",
      ),
      difficulty:
        mode === "half"
          ? "심화하"
          : deg === 2 && mode === "all"
            ? "기본"
            : "응용",
      facts: { ans },
    };
  });
}

// ───────────────────────────── 005 점의 평행이동 ─────────────────────────────

function translatePoint(rng: Rng): GapBody {
  return attempt(() => {
    const P: Pt = [nz(rng, -6, 6), nz(rng, -6, 6)];
    const [a, b] = [nz(rng, -5, 5), nz(rng, -5, 5)];
    const R: Pt = [P[0] + a, P[1] + b];
    if (Math.abs(a) === Math.abs(b) || R[0] === 0 || R[1] === 0) return null;
    const distractors = pickDistractors(
      rng,
      at(...R),
      (
        [
          [P[0] - a, P[1] - b],
          [P[0] + a, P[1] - b],
          [P[0] - a, P[1] + b],
          [P[0] + b, P[1] + a],
          [R[1], R[0]],
        ] as Pt[]
      ).map((t) => at(...t)),
    );
    if (!distractors) return null;
    const map = rng() < 0.3;
    const move = `$x$축의 방향으로 $${a}$만큼, $y$축의 방향으로 $${b}$만큼`;
    return {
      content: map
        ? `평행이동 $(x, y)\\to ${at(`x${plusConst(a)}`, `y${plusConst(b)}`)}$에 의하여 점 $${at(...P)}$${ga(String(P[1]))} 옮겨지는 점의 좌표를 구하시오.`
        : `점 $${at(...P)}$${eul(String(P[1]))} ${move} 평행이동한 점의 좌표를 구하시오.`,
      answer: $(at(...R)),
      distractors,
      solution: [
        map
          ? `주어진 평행이동은 점을 ${move} 옮긴다.`
          : `점을 ${move} 평행이동하면 $x$좌표에 $${a}$${eul(String(a))}, $y$좌표에 $${b}$${eul(String(b))} 더한다.`,
        `$x$좌표는 $${P[0]}+${paren(a)}=${R[0]}$, $y$좌표는 $${P[1]}+${paren(b)}=${R[1]}$`,
        `따라서 구하는 점의 좌표는 $${at(...R)}$이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { a, b },
    };
  });
}

// ───────────────────────────── 031 도형의 이동과 방정식 ─────────────────────────────

/** `f(sx·x+a, sy·y+b)=0`, `swap` 이면 `f(sx·y+a, sy·x+b)=0` */
type Move = {
  swap: boolean;
  sx: 1 | -1;
  sy: 1 | -1;
  a: number;
  b: number;
};
const moveTex = (m: Move) => {
  const [u, v] = m.swap ? ["y", "x"] : ["x", "y"];
  return `f${at(
    `${m.sx < 0 ? "-" : ""}${u}${plusConst(m.a)}`,
    `${m.sy < 0 ? "-" : ""}${v}${plusConst(m.b)}`,
  )}=0`;
};
/** 원래 도형의 점 (X, Y) 가 옮겨 간 자리 — `sx·u+a=X`, `sy·v+b=Y` 를 푼다. */
const moved = (m: Move, [X, Y]: Pt): Pt => {
  const [u, v] = [m.sx * (X - m.a), m.sy * (Y - m.b)];
  return m.swap ? [v, u] : [u, v];
};
const shapeKey = (ps: readonly Pt[]) =>
  ps
    .map(([x, y]) => `${x + 0},${y + 0}`)
    .sort()
    .join(" ");

function movedShape(rng: Rng): GapBody {
  return attempt(() => {
    const base = pickOne(rng, [
      { swap: false, sx: -1, sy: 1 },
      { swap: false, sx: 1, sy: -1 },
      { swap: false, sx: -1, sy: -1 },
      { swap: true, sx: 1, sy: 1 },
    ] as const);
    // 직각인 꼭짓점과 길이가 다른 두 변 — 뒤집힌 방향이 그림에서 읽힌다
    const K: Pt = [nz(rng, -5, 5), nz(rng, -5, 5)];
    // 옮겨 간 꼭짓점을 먼저 정하고 식의 두 상수를 되짚는다
    const to: Pt = [nz(rng, -5, 5), nz(rng, -5, 5)];
    const [tu, tv] = base.swap ? [to[1], to[0]] : to;
    const good: Move = {
      ...base,
      a: K[0] - base.sx * tu,
      b: K[1] - base.sy * tv,
    };
    if (good.a === 0 || good.b === 0) return null;
    const [w, h] = pickOne(rng, [
      [1, 2],
      [2, 1],
      [3, 1],
      [1, 3],
      [2, 3],
      [3, 2],
    ] as const);
    const dx = w * pickOne(rng, [1, -1]);
    const dy = h * pickOne(rng, [1, -1]);
    const F: Pt[] = [K, [K[0] + dx, K[1]], [K[0], K[1] + dy]];
    const G = F.map((p) => moved(good, p));
    const quad = (ps: readonly Pt[]): string | null => {
      const ok = ps.every(([x, y]) =>
        [x, y].every((t) => t !== 0 && Math.abs(t) <= 5),
      );
      const signs = new Set(ps.map(([x, y]) => `${x > 0}${y > 0}`));
      return ok && signs.size === 1 ? [...signs][0]! : null;
    };
    const [qF, qG] = [quad(F), quad(G)];
    if (!qF || !qG || qF === qG) return null;
    // 오답 — 같은 대칭에 이동의 부호를 틀린 것, 다른 대칭을 쓴 것
    const { a, b } = good;
    const sameKind: Move[] = [
      { ...good, a: -a },
      { ...good, b: -b },
      { ...good, a: -a, b: -b },
      { ...good, a: b, b: a },
    ];
    const otherKind: Move[] = [
      { ...good, sx: good.sx < 0 ? 1 : -1 },
      { ...good, sy: good.sy < 0 ? 1 : -1 },
      { ...good, swap: !good.swap },
      { ...good, sx: good.sx < 0 ? 1 : -1, sy: good.sy < 0 ? 1 : -1 },
      { ...good, sx: good.sx < 0 ? 1 : -1, a: -a },
    ];
    const target = shapeKey(G);
    const usable = (ms: Move[]) =>
      ms
        .filter((m) => shapeKey(F.map((p) => moved(m, p))) !== target)
        .map(moveTex);
    const two = (xs: string[]) =>
      distinctInts(rng, 0, xs.length - 1, 2).map((i) => xs[i]!);
    const [s, o] = [usable(sameKind), usable(otherKind)];
    if (s.length < 2) return null;
    const list = [moveTex(good), ...two(s), ...two(o)];
    if (new Set(list).size < 5) return null;
    const order = distinctInts(rng, 0, 4, 5).map((i) => list[i]!);

    const U = 23;
    const pl = new Plane();
    const P = pl.panel("", 0, 0, U, U);
    P.axes([-6.1, 6.1], [-6.1, 6.1], true);
    const guides = {
      x: new Map<number, number>(),
      y: new Map<number, number>(),
    };
    for (const [n, ps] of [
      ["f", F],
      ["g", G],
    ] as const) {
      ps.forEach((p, i) =>
        P.segment(`${n}${i}`, p, ps[(i + 1) % 3]!, { stroke_width: 1.8 }),
      );
      // 꼭짓점에서 가까운 축으로 내린 안내선
      for (const v of new Set(ps.map((p) => p[0]))) {
        const y = ps
          .filter((p) => p[0] === v)
          .map((p) => p[1])
          .sort((m, l) => Math.abs(m) - Math.abs(l))[0]!;
        P.segment(`${n}x${v + 9}`, [v, y], [v, 0], {
          dash: "3 3",
          stroke_width: 0.8,
        });
        guides.x.set(v, y);
      }
      for (const v of new Set(ps.map((p) => p[1]))) {
        const x = ps
          .filter((p) => p[1] === v)
          .map((p) => p[0])
          .sort((m, l) => Math.abs(m) - Math.abs(l))[0]!;
        P.segment(`${n}y${v + 9}`, [x, v], [0, v], {
          dash: "3 3",
          stroke_width: 0.8,
        });
        guides.y.set(v, x);
      }
    }
    const { N, S, E, W, NE, NW, SE, SW } = DIR;
    if (!P.place("O", [0, 0], "O", [12, 12], ORIGIN, 2)) return null;
    for (const [v, y] of guides.x)
      if (!P.place(`tx${v + 9}`, [v, 0], $(v), intBox(v), y > 0 ? [S] : [N], 3))
        return null;
    for (const [v, x] of guides.y)
      if (!P.place(`ty${v + 9}`, [0, v], $(v), intBox(v), x > 0 ? [W] : [E], 3))
        return null;
    for (const [n, ps] of [
      ["f", F],
      ["g", G],
    ] as const) {
      const [p, r] = [ps[1]!, ps[2]!];
      const mid: Pt = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2];
      const out: Pt = [mid[0] - ps[0]![0], mid[1] - ps[0]![1]];
      const first = out[0] > 0 ? (out[1] > 0 ? NE : SE) : out[1] > 0 ? NW : SW;
      const vert = out[1] > 0 ? N : S;
      const name = $(`${n}(x, y)=0`);
      const spots = [mid, p, r, ps[0]!];
      if (
        !spots.some((c, i) =>
          P.place(`n${n}${i}`, c, name, [84, 18], [first, vert, N, S], 3, 14.5),
        )
      )
        return null;
    }

    const K2 = G[0]!;
    // 대칭이동만 한 자리
    const R = moved({ ...good, a: 0, b: 0 }, K);
    const [px, py] = [K2[0] - R[0], K2[1] - R[1]];
    const mirror = good.swap
      ? "직선 $y=x$"
      : good.sx < 0 && good.sy < 0
        ? "원점"
        : good.sx < 0
          ? "$y$축"
          : "$x$축";
    const flipped = moveTex({ ...good, a: 0, b: 0 });
    return {
      content: [
        "두 방정식 $f(x, y)=0$, $g(x, y)=0$이 나타내는 도형이 그림과 같을 때, 다음 중 방정식 $g(x, y)=0$과 같은 도형을 나타내는 방정식은?",
        ...order.map((t, i) => `${CHOICE_MARKS[i]} $${t}$`),
      ].join("\n"),
      answer: CHOICE_MARKS[order.indexOf(list[0]!)]!,
      solution: [
        `두 도형이 놓인 방향을 비교하면 $f(x, y)=0$이 나타내는 도형을 ${mirror}에 대하여 대칭이동한 뒤 평행이동한 것이 $g(x, y)=0$이 나타내는 도형이다.`,
        `${mirror}에 대하여 대칭이동한 도형의 방정식은 $${flipped}$이고, 직각인 꼭짓점 $${at(...K)}$${eun(String(K[1]))} 점 $${at(R[0] + 0, R[1] + 0)}$${ro(String(R[1]))} 옮겨진다.`,
        `$g(x, y)=0$이 나타내는 도형의 직각인 꼭짓점은 $${at(...K2)}$이므로 $x$축의 방향으로 $${px}$만큼, $y$축의 방향으로 $${py}$만큼 평행이동한 것이다.`,
        `$${flipped}$에 $x$ 대신 $x${plusConst(-px)}$, $y$ 대신 $y${plusConst(-py)}$${eul(String(py))} 대입하면 $${list[0]}$`,
      ].join("\n"),
      difficulty: good.swap ? "심화중" : "심화하",
      facts: { px, py },
      figureSpec: pl.spec(),
    };
  }, 4000);
}

// ───────────────────────────── 057 무게중심 · 058 내분점 ─────────────────────────────

const triple = (xs: readonly number[]) =>
  xs.map((x, i) => (i === 0 ? String(x) : `+${paren(x)}`)).join("");

function centroid(rng: Rng): GapBody {
  return attempt(() => {
    const ps = Array.from({ length: 3 }, (): Pt => [
      nz(rng, -7, 8),
      nz(rng, -7, 8),
    ]) as [Pt, Pt, Pt];
    const [A, B, C] = ps;
    const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    if (Math.abs(area) < 6) return null;
    const [xs, ys] = [ps.map((p) => p[0]), ps.map((p) => p[1])];
    const [sx, sy] = [xs, ys].map((v) => v.reduce((m, n) => m + n, 0)) as [
      number,
      number,
    ];
    if (sx % 3 !== 0 || sy % 3 !== 0 || sx === 0 || sy === 0) return null;
    const [a, b] = [sx / 3, sy / 3];
    return {
      content: `세 점 ${named("A", A)}, ${named("B", B)}, ${named("C", C)}${eul(String(C[1]))} 꼭짓점으로 하는 삼각형 $ABC$의 무게중심의 좌표가 $(a, b)$일 때, $a+b$의 값을 구하시오.`,
      answer: numAnswer(a + b),
      solution: [
        "삼각형의 무게중심의 좌표는 세 꼭짓점의 $x$좌표의 평균과 $y$좌표의 평균이다.",
        `$a=\\dfrac{${triple(xs)}}{3}=${a}$`,
        `$b=\\dfrac{${triple(ys)}}{3}=${b}$`,
        `따라서 $a+b=${a}+${paren(b)}=${a + b}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { a, b },
    };
  });
}

function divideInternally(rng: Rng): GapBody {
  return attempt(() => {
    const m = randInt(rng, 1, 4);
    const n = randInt(rng, 1, 4);
    if (m === n || gcd(m, n) > 1) return null;
    const A: Pt = [nz(rng, -9, 9), nz(rng, -9, 9)];
    const j: Pt = [nz(rng, -3, 3), nz(rng, -3, 3)];
    const B: Pt = [A[0] + (m + n) * j[0], A[1] + (m + n) * j[1]];
    if (B.some((t) => t === 0 || Math.abs(t) > 10)) return null;
    const P: Pt = [A[0] + m * j[0], A[1] + m * j[1]];
    if (P[0] === 0 || P[1] === 0) return null;
    const S: Pt = [A[0] + n * j[0], A[1] + n * j[1]];
    const part = (i: 0 | 1) =>
      `\\dfrac{${m}\\times ${paren(B[i])}+${n}\\times ${paren(A[i])}}{${m}+${n}}=${P[i]}`;
    const stem = `두 점 ${named("A", A)}, ${named("B", B)}에 대하여 선분 $AB$를 $${m}:${n}$${ro(String(n))} 내분하는 점의 좌표`;
    const steps = [
      `$x$좌표는 $${part(0)}$`,
      `$y$좌표는 $${part(1)}$`,
      `따라서 내분하는 점의 좌표는 $${at(...P)}$이다.`,
    ];
    if (rng() < 0.45)
      return {
        content: `${stem}가 $(a, b)$일 때, $a+b$의 값을 구하시오.`,
        answer: numAnswer(P[0] + P[1]),
        solution: [
          `$a=${part(0)}$`,
          `$b=${part(1)}$`,
          `따라서 $a+b=${P[0]}+${paren(P[1])}=${P[0] + P[1]}$`,
        ].join("\n"),
        difficulty: "기본",
        facts: { px: P[0], py: P[1] },
      };
    const distractors = pickDistractors(rng, at(...P), [
      at(...S),
      at(P[1], P[0]),
      at(-P[0], -P[1]),
      at(P[0], S[1]),
      at(S[0], P[1]),
    ]);
    if (!distractors) return null;
    return {
      content: `${stem}를 구하시오.`,
      answer: $(at(...P)),
      distractors,
      solution: steps.join("\n"),
      difficulty: "기본",
      facts: { px: P[0], py: P[1] },
    };
  });
}

// ───────────────────────────── 009 절댓값 두 개인 부등식 ─────────────────────────────

function twoAbs(rng: Rng): GapBody {
  return attempt(() => {
    const [r1, r2] = distinctInts(rng, -6, 6, 2, { nonzero: true }).sort(
      (m, n) => m - n,
    ) as [number, number];
    if (r2 - r1 < 2) return null;
    const [p, s] = [pickOne(rng, [1, 1, 2, 3]), pickOne(rng, [1, 1, 2, 3])];
    const m = rng() < 0.25 ? 1 : 0;
    const c = randInt(rng, 3, 20);
    const strict = rng() < 0.4;
    const rel = strict ? "<" : "\\le ";
    const flip = strict ? ">" : "\\ge ";
    // 구간마다 |x-r| 앞의 부호
    const cases = [
      { e1: -1, e2: -1, lo: null, hi: r1 },
      { e1: 1, e2: -1, lo: r1, hi: r2 },
      { e1: 1, e2: 1, lo: r2, hi: null },
    ] as const;
    const conds = [`x<${r1}`, `${r1}\\le x<${r2}`, `x\\ge ${r2}`];
    const first = `${coefPrefix(p)}|x${plusConst(-r1)}|`;
    const second = `${coefPrefix(s)}|x${plusConst(-r2)}|`;
    const right = m ? `x+${c}` : String(c);
    const lines: string[] = [];
    let low: Q | null = null;
    let high: Q | null = null;
    let live = 0;
    for (const [i, k] of cases.entries()) {
      const A = k.e1 * p + k.e2 * s;
      const B = -k.e1 * p * r1 - k.e2 * s * r2;
      const open = `$${polyTex([B, A])}${rel}${right}$`;
      const head = `(${["ⅰ", "ⅱ", "ⅲ"][i]}) $${conds[i]}$일 때, ${open}`;
      const slopeNow = A - m;
      let sol: string;
      let cut = "";
      if (slopeNow === 0) {
        const holds = strict ? B < c : B <= c;
        if (!holds) return null;
        sol = conds[i]!;
        live += 1;
        lines.push(`${head}${ga(right)} 항상 성립하므로 $${sol}$`);
        continue;
      }
      const v = q(c - B, slopeNow);
      const vv = qValue(v);
      cut = `x${slopeNow > 0 ? rel : flip}${qTex(v)}`;
      const empty =
        slopeNow > 0
          ? k.lo !== null && (strict ? vv <= k.lo : vv < k.lo)
          : k.hi !== null && vv >= k.hi;
      if (empty) {
        lines.push(`${head}에서 $${cut}$이므로 해가 없다.`);
        continue;
      }
      live += 1;
      if (slopeNow > 0) {
        if (k.hi !== null && vv >= k.hi) sol = conds[i]!;
        else {
          if (k.lo !== null && vv === k.lo) return null;
          sol = `${k.lo ?? ""}\\le x${rel}${qTex(v)}`;
          high = v;
        }
      } else if (k.lo !== null && vv <= k.lo) sol = conds[i]!;
      else {
        sol = `${qTex(v)}${rel}x<${k.hi}`;
        low = v;
      }
      lines.push(`${head}에서 $${cut}$이므로 $${sol}$`);
    }
    if (!low || !high || live < 2) return null;
    if (live === 2 && rng() < 0.6) return null;
    const from = strict ? Math.floor(qValue(low)) + 1 : Math.ceil(qValue(low));
    const to = strict ? Math.ceil(qValue(high)) - 1 : Math.floor(qValue(high));
    const count = to - from + 1;
    if (count < 3 || count > 15) return null;
    const left = rng() < 0.5 ? `${first}+${second}` : `${second}+${first}`;
    return {
      content: `부등식 $${left}${rel}${right}$${eul(right)} 만족시키는 정수 $x$의 개수를 구하시오.`,
      answer: numAnswer(count),
      solution: [
        `절댓값 기호 안의 식이 $0$이 되는 $x=${r1}$, $x=${r2}$${eul(String(r2))} 기준으로 범위를 나눈다.`,
        ...lines,
        `(ⅰ), (ⅱ), (ⅲ)에서 $${qTex(low)}${rel}x${rel}${qTex(high)}$이므로 정수 $x$는 $${from}$부터 $${to}$까지 $${count}$개이다.`,
      ].join("\n"),
      difficulty: m || p !== s ? "심화하" : "응용",
      facts: { count },
    };
  });
}

// ───────────────────────────── 038 서로 같은 함수 ─────────────────────────────

function equalFunctions(rng: Rng): GapBody {
  return attempt(() => {
    const [u, v] = distinctInts(rng, -4, 4, 2).sort((m, n) => m - n) as [
      number,
      number,
    ];
    const known = rng() < 0.6;
    let fT: string;
    let gT: string;
    let a: number;
    let b: number;
    let rows: string[];
    if (known) {
      // f 는 다 알고 g = αx²+ax+b
      const al = pickOne(rng, [0, 0, -1, 2]);
      const f = [randInt(rng, -6, 8), randInt(rng, -5, 5), 1];
      if (f[0] === 0 && f[1] === 0 && rng() < 0.5) return null;
      a = f[1]! + (1 - al) * (u + v);
      b = evalAt(f, u) - al * u * u - a * u;
      fT = polyTex(f);
      gT = `${al === 0 ? "" : `${coefPrefix(al)}x^{2}+`}ax+b`;
      rows = [u, v].map(
        (x) =>
          `$f(${x})=g(${x})$에서 $${evalAt(f, x)}=${linTex(
            [
              [x, "a"],
              [1, "b"],
            ],
            al * x * x,
          )}$`,
      );
    } else {
      // f = mx+a, g = x²+bx+c
      const m = pickOne(rng, [1, -1, 2, 3]);
      const c = nz(rng, -6, 7);
      b = m - (u + v);
      a = u * u + b * u + c - m * u;
      fT = `${coefPrefix(m)}x+a`;
      gT = `x^{2}+bx${plusConst(c)}`;
      rows = [u, v].map(
        (x) =>
          `$f(${x})=g(${x})$에서 $${linTex([[1, "a"]], m * x)}=${linTex([[x, "b"]], x * x + c)}$`,
      );
    }
    if (a === 0 || b === 0 || Math.abs(a) > 20 || Math.abs(b) > 20) return null;
    // 원소 x 의 조건은 (g 에 든 a, b 면) xa+b, (f·g 에 나뉘면) a-xb 의 값을 정한다 —
    // 묻는 식이 그것과 같은 꼴이면 조건 하나로 답이 나오므로 뺀다
    const alone = [u, v].map((x) => (known ? x : -x));
    const [ask, ans] = pickOne(
      rng,
      (
        [
          ["a+b", a + b, 1],
          ["a+b", a + b, 1],
          ["ab", a * b, null],
          ["a-b", a - b, -1],
        ] as const
      ).filter(([, , ratio]) => ratio === null || !alone.includes(ratio)),
    );
    return {
      content: `정의역이 $\\{${u}, ${v}\\}$인 두 함수 $f(x)=${fT}$, $g(x)=${gT}$에 대하여 $f=g$가 성립할 때, $${ask}$의 값을 구하시오. (단, $a$, $b$는 상수이다.)`,
      answer: numAnswer(ans),
      solution: [
        "정의역이 같은 두 함수가 서로 같으려면 정의역의 모든 원소에서 함숫값이 같아야 한다.",
        ...rows,
        `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$`,
        `따라서 $${ask}=${ans}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b },
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

const ROOTS = "이차방정식과 이차함수의 관계";

export const GAP2_COMMON_3: HighTypeEntry[] = [
  gapEntry(
    C1,
    "이차함수의 최대·최소(2)",
    "H1-028",
    "포물선과 축 사이 직사각형 둘레의 최댓값",
    rectanglePerimeter,
  ),
  gapEntry(
    C1,
    "이차함수의 최대·최소(1)",
    "H1-043",
    "제한된 범위에서 이차함수의 최대·최소",
    boundedExtrema,
  ),
  gapEntry(
    C1,
    "이차함수의 최대·최소(1)",
    "H1-044",
    "두 근과 최솟값 조건으로 이차함수 정하기",
    quadraticFromRoots,
  ),
  gapEntry(
    C1,
    ROOTS,
    "H1-070",
    "이차함수가 축과 한 점에서 만날 조건",
    touchAxis,
  ),
  gapEntry(
    C1,
    ROOTS,
    "H1-078",
    "이차함수가 축과 두 점에서 만날 조건",
    crossAxis,
  ),
  gapEntry(C1, ROOTS, "H1-088", "이차함수와 직선이 만나지 않을 조건", missLine),
  gapEntry(
    C2,
    "두 점 사이의 거리(1)",
    "H1-050",
    "두 점에서 같은 거리에 있는 점의 좌표",
    equidistantPoint,
  ),
  gapEntry(
    C2,
    "두 직선의 교점을 지나는 직선의 방정식",
    "H1-053",
    "교점을 지나고 평행·수직인 직선",
    throughIntersection,
  ),
  gapEntry(
    C2,
    "두 점 사이의 거리(1)",
    "H1-063",
    "좌표평면 위 두 점 사이의 거리",
    distanceBasic,
  ),
  gapEntry(
    C2,
    "점과 직선 사이의 거리",
    "H1-064",
    "두 직선이 이루는 각의 이등분선",
    angleBisector,
  ),
  gapEntry(
    C2,
    "두 직선의 위치관계",
    "H1-069",
    "선분의 수직이등분선의 방정식",
    perpendicularBisector,
  ),
  gapEntry(
    C1,
    "나머지와 인수정리(1)",
    "H1-002",
    "완전제곱식과 일차식의 곱으로 나눈 나머지",
    squareTimesLinear,
  ),
  gapEntry(
    C1,
    "항등식",
    "H1-054",
    "일차식의 거듭제곱으로 정리한 항등식의 계수",
    shiftedIdentity,
  ),
  gapEntry(
    C2,
    "평행이동",
    "H1-005",
    "점의 평행이동한 좌표 구하기",
    translatePoint,
  ),
  gapEntry(C2, "대칭이동", "H1-031", "도형의 이동과 방정식의 관계", movedShape),
  gapEntry(
    C2,
    "삼각형의 무게중심",
    "H1-057",
    "세 꼭짓점으로 무게중심 구하기",
    centroid,
  ),
  gapEntry(
    C2,
    "선분의 내분점",
    "H1-058",
    "선분의 내분점 좌표 구하기",
    divideInternally,
  ),
  gapEntry(
    C1,
    "절댓값 기호를 포함한 일차부등식",
    "H1-009",
    "절댓값 두 개인 부등식의 정수해 개수",
    twoAbs,
  ),
  gapEntry(
    C2,
    "함수",
    "H1-038",
    "정의역이 유한할 때 서로 같은 함수",
    equalFunctions,
  ),
];
