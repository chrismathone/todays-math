/**
 * 고등 보강 2차 — 미적분Ⅰ 16유형(`CA-…`). 학교 시험에 자주 나오는 계산 · 활용 유형이다.
 *
 * 계수가 정수로 떨어지도록 **원함수 · 극점 · 상수를 먼저** 정하고 발문을 짓는다. 답은 모두 수다.
 * 시험(`gap2Calculus2.test.ts`)은 발문 글자에서 식을 다시 읽어 수치 미분 · 적분과 격자 탐색으로 답을 낸다.
 */
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { eul, ga, ira, ro } from "../josa";
import { type Q, q, qAdd, qDiv, qMul, qSub, qTex, qValue } from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  nz,
  numAnswer,
  pickOne,
  plusConst,
  randInt,
  Retry,
  withSign,
} from "../pick";
import {
  add,
  evalAt,
  factorTex,
  linTex,
  paren,
  type Poly,
  polyTex,
  scale,
  sub,
  term,
} from "../poly";
import type { HighTypeEntry } from "../types";

const 미적 = "미적분1";

// ───────────────────────────── 글과 셈 ─────────────────────────────

const derive = (p: Poly): number[] =>
  p.length < 2 ? [0] : p.slice(1).map((c, i) => c * (i + 1));
const terms = (p: Poly): number => p.filter((c) => c !== 0).length;
const biggest = (p: Poly): number => Math.max(...p.map(Math.abs));
/** 상수항만 바꾼다. */
const withConst = (p: Poly, c: number): number[] => [c, ...p.slice(1)];

const wrap = (tex: string): string => (/.[+-]/.test(tex) ? `(${tex})` : tex);
const integral = (
  lo: string | number,
  hi: string | number,
  body: string,
  v = "x",
): string => `\\int_{${lo}}^{${hi}} ${wrap(body)}\\,d${v}`;
const lim = (v: string, to: string | number, body: string): string =>
  `\\lim_{${v}\\to ${to}} ${body}`;
const cases = (rows: readonly (readonly [string, string])[]): string =>
  `\\begin{cases}${rows.map(([f, c]) => `${f} & (${c})`).join("\\\\")}\\end{cases}`;

/** 같은 글이 이어지면 하나만 남기고 `=` 로 잇는다 — `f(2)=8=8` 을 막는다. */
const chain = (...xs: readonly string[]): string =>
  xs.filter((x, i) => i === 0 || x !== xs[i - 1]).join("=");
/** `a-b` — 음수를 빼면 괄호, 0 을 빼면 쓰지 않는다. */
const minus = (a: string | number, b: number): string =>
  b === 0 ? String(a) : `${a}-${paren(b)}`;
/** 각 항에 `x` 를 넣은 값을 높은 차수부터 늘어놓는다 — `27-12+3`. 모두 0 이면 빈 글. */
const termValues = (p: Poly, x: number): string =>
  p
    .map((c, i) => c * x ** i)
    .reverse()
    .filter((v) => v !== 0)
    .map((v, i) => (i === 0 ? String(v) : plusConst(v)))
    .join("");
const valueLine = (name: string, p: Poly, x: number): string =>
  chain(`${name}(${x})`, termValues(p, x) || "0", String(evalAt(p, x)));

/** 적분상수를 정하는 줄 */
function constLine(F: Poly, p: number, v: number, name = "C"): string {
  const vals = termValues(F, p);
  if (vals === "") return `$f(${p})=${name}=${v}$이다.`;
  return `$f(${p})=${vals}+${name}=${v}$에서 $${name}=${v - evalAt(F, p)}$이다.`;
}

/** `12x^{2}(x-1)` — 근은 작은 것부터, 겹근은 제곱으로. */
function productTex(lead: number, roots: readonly number[], v = "x"): string {
  const uniq = [...new Set(roots)].sort((a, b) =>
    a === 0 ? -1 : b === 0 ? 1 : a - b,
  );
  const body = uniq.map((r) => {
    const n = roots.filter((x) => x === r).length;
    const base = r === 0 ? v : `(${factorTex(r, v)})`;
    return n === 1 ? base : `${base}^{${n}}`;
  });
  return `${coefPrefix(lead)}${body.join("")}`;
}
const orList = (xs: readonly number[], v = "x"): string =>
  xs.map((x) => `$${v}=${x}$`).join(" 또는 ");

const qAnswer = (v: Q): string => {
  if (v.n === 0) throw new Retry("정답이 0");
  return $(qTex(v));
};

/** 상수항이 없고 도함수의 계수가 작은 다항식 — 항이 둘 이상이다. */
function primitive(rng: Rng, deg: 2 | 3 | 4): number[] {
  return attempt(() => {
    const F = [0, randInt(rng, -6, 6), randInt(rng, -4, 4)];
    if (deg === 2) F[2] = pickOne(rng, [1, 1, 2, 3, -1, -2]);
    else F.push(pickOne(rng, deg === 3 ? [1, 1, 2, -1] : [0, 1, -1, 2, -2]));
    if (deg === 4) F.push(pickOne(rng, [1, 1, 2, -1]));
    const n = terms(F);
    return n >= 2 && n <= 3 ? F : null;
  });
}

// ───────────────────────────── CA-008 다항함수의 정적분 ─────────────────────────────

function definiteIntegral(rng: Rng): GapBody {
  return attempt(() => {
    const F = primitive(rng, pickOne(rng, [3, 3, 4]));
    const lo = randInt(rng, -3, 2);
    const hi = lo + randInt(rng, 1, 4);
    if (lo === -hi) return null;
    if (evalAt(F, hi) === 0) return null;
    const v = evalAt(F, hi) - evalAt(F, lo);
    if (Math.abs(v) < 3 || Math.abs(v) > 90) return null;
    const f = polyTex(derive(F));
    const whole = integral(lo, hi, f);
    const [top, low] = [termValues(F, hi), termValues(F, lo)];
    const [a, b] = [evalAt(F, hi), evalAt(F, lo)];
    return {
      content: `정적분 $${whole}$의 값을 구하시오.`,
      answer: numAnswer(v),
      solution: [
        `$${f}$의 한 부정적분은 $${polyTex(F)}$이다.`,
        `$${whole}=\\left[${polyTex(F)}\\right]_{${lo}}^{${hi}}$`,
        low === ""
          ? `아래끝 $${lo}$${eul(String(lo))} 대입한 값은 $0$이다.`
          : `위끝과 아래끝을 대입하면 $${chain(`${wrap(top || "0")}-(${low})`, minus(a, b))}$이다.`,
        `따라서 정적분의 값은 $${low === "" ? chain(top, String(v)) : v}$이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { lo, hi, v },
    };
  });
}

// ───────────────────────────── CA-010 도함수와 함숫값 하나 ─────────────────────────────

/** 원함수 · 적분상수 · 아는 점 · 묻는 점 */
function fromDerivative(rng: Rng, deg: 2 | 3 | 4) {
  return attempt(() => {
    const F = primitive(rng, deg);
    const C = nz(rng, -9, 9);
    const p = randInt(rng, -2, 3);
    const s = randInt(rng, -3, 5);
    const f = withConst(F, C);
    const [v, ans] = [evalAt(f, p), evalAt(f, s)];
    if (s === p || s === 0 || ans === v || ans === 0) return null;
    if (Math.abs(v) > 20 || Math.abs(ans) > 60) return null;
    return { F, C, p, s, f, v, ans, df: polyTex(derive(F)) };
  });
}

function valueFromDerivative(rng: Rng): GapBody {
  const { F, C, p, s, f, v, ans, df } = fromDerivative(
    rng,
    pickOne(rng, [3, 3, 4]),
  );
  return {
    content: `다항함수 $f(x)$에 대하여 $f'(x)=${df}$이고 $f(${p})=${v}$일 때, $f(${s})$의 값을 구하시오.`,
    answer: numAnswer(ans),
    solution: [
      `$f(x)=\\int (${df})\\,dx=${polyTex(F)}+C$ (단, $C$는 적분상수)`,
      constLine(F, p, v),
      `따라서 $f(x)=${polyTex(f)}$이므로`,
      `$${valueLine("f", f, s)}$`,
    ].join("\n"),
    difficulty: "기본",
    facts: { C, p, s, v },
  };
}

// ───────────────────────────── CA-039 접선의 기울기와 지나는 점 ─────────────────────────────

/**
 * 곡선 위의 점을 바로 주지 않고 **접선**으로 준다 — 접선 밖의 자료(지나는 점 · 직선의 식)에서 접점의
 * 함숫값을 얻어야 적분상수가 정해진다. 함숫값을 바로 주면 CA-010 과 같은 문항이 된다.
 */
function curveFromSlope(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const byLine = rng() < 0.4;
    const { F, C, p, s, f, v, ans, df } = fromDerivative(
      rng,
      byLine ? 2 : pickOne(rng, [2, 3, 3]),
    );
    const slope = evalAt(derive(F), p);
    if (slope === 0 || Math.abs(slope) > 12) return null;
    // 접선 y=slope·x+cut
    const line = [v - slope * p, slope];
    if (Math.abs(line[0]!) > 30) return null;
    const L = polyTex(line);
    const head = `곡선 $y=f(x)$ 위의 임의의 점 $(x, f(x))$에서의 접선의 기울기가 $${df}$이다.`;
    const ask = `$f(${s})$의 값을 구하시오.`;
    const rest = [
      `$f(x)=\\int ${wrap(df)}\\,dx=${polyTex(F)}+C$ (단, $C$는 적분상수)이고, ${constLine(F, p, v)}`,
      `따라서 $f(x)=${polyTex(f)}$이므로 $${valueLine("f", f, s)}$이다.`,
    ];
    if (byLine) {
      // 도함수가 일차식이라 기울기가 같은 점은 하나뿐이다.
      return {
        content: `${head} 직선 $y=${L}$${ga(L)} 이 곡선에 접할 때, ${ask}`,
        answer: numAnswer(ans),
        solution: [
          `$f'(x)=${df}$이고 접선 $y=${L}$의 기울기는 $${slope}$이다.`,
          `$${df}=${slope}$에서 $x=${p}$이므로 접점의 $x$좌표는 $${p}$이다.`,
          `접점은 직선 $y=${L}$ 위에 있으므로 $${valueLine("f", line, p)}$이다.`,
          ...rest,
        ].join("\n"),
        difficulty: "응용",
        facts: { C, p, s, slope },
      };
    }
    const u = randInt(rng, -4, 5);
    const w = evalAt(line, u);
    // 지나는 점이 접점이거나 곡선 위의 다른 점이면 접선의 기울기를 안 써도 풀린다.
    if (u === p || evalAt(f, u) === w || Math.abs(w) > 30) return null;
    const at = `(${u}, ${w})`;
    return {
      content: `${head} 이 곡선 위의 점 $(${p}, f(${p}))$에서의 접선이 점 $${at}$${eul(at)} 지날 때, ${ask}`,
      answer: numAnswer(ans),
      solution: [
        `$f'(x)=${df}$이므로 점 $(${p}, f(${p}))$에서의 접선의 기울기는 $f'(${p})=${slope}$이다.`,
        `기울기가 $${slope}$이고 점 $${at}$${eul(at)} 지나는 직선의 방정식은 $y=${L}$이다.`,
        `점 $(${p}, f(${p}))$도 이 직선 위에 있으므로 $${valueLine("f", line, p)}$이다.`,
        ...rest,
      ].join("\n"),
      difficulty: "응용",
      facts: { C, p, s, slope, u },
    };
  }, 2000);
}

// ───────────────────────────── CA-028 함수와 부정적분의 관계식 ─────────────────────────────

function antiderivativeRelation(rng: Rng): GapBody {
  return attempt(() => {
    // F(x)=xf(x)-G(x) 이면 G'(x)=xf'(x) — f 의 계수가 정수가 되게 G 의 계수를 고른다
    const G = [
      0,
      0,
      randInt(rng, -5, 5),
      2 * randInt(rng, -3, 3),
      3 * pickOne(rng, [0, 0, 1, 1, -1, 2]),
    ];
    if (terms(G) !== 2) return null;
    const dG = derive(G);
    const df = dG.slice(1);
    const F = [0, ...df.map((c, i) => c / (i + 1))];
    const C = nz(rng, -7, 7);
    const f = withConst(F, C);
    const [p, s] = [randInt(rng, -1, 2), randInt(rng, -2, 3)];
    const [v, ans] = [evalAt(f, p), evalAt(f, s)];
    if (s === p || s === 0 || ans === v) return null;
    if (Math.abs(v) > 20 || Math.abs(ans) > 60) return null;
    const rest = withSign(polyTex(scale(G, -1)));
    const named = rng() < 0.6;
    const left = named ? "F(x)" : "\\int f(x)\\,dx";
    const rel = `${left}=xf(x)${rest}`;
    return {
      content: named
        ? `다항함수 $f(x)$의 한 부정적분 $F(x)$에 대하여 $${rel}$이고 $f(${p})=${v}$일 때, $f(${s})$의 값을 구하시오.`
        : `다항함수 $f(x)$가 $${rel}$${eul(rel)} 만족시키고 $f(${p})=${v}$일 때, $f(${s})$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `주어진 등식의 양변을 $x$에 대하여 미분하면 $f(x)=f(x)+xf'(x)${withSign(polyTex(scale(dG, -1)))}$`,
        `$xf'(x)=${polyTex(dG)}$이고 $f(x)$는 다항함수이므로 $f'(x)=${polyTex(df)}$이다.`,
        `$f(x)=\\int (${polyTex(df)})\\,dx=${polyTex(F)}+C$ (단, $C$는 적분상수)`,
        constLine(F, p, v),
        `$f(x)=${polyTex(f)}$이므로 $${valueLine("f", f, s)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { C, p, s, v },
    };
  });
}

// ───────────────────────────── CA-029 정적분으로 정의된 함수의 극한 ─────────────────────────────

function integralLimit(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const a = pickOne(rng, [-2, -1, 1, 2, 3]);
    const f = [nz(rng, -7, 7), randInt(rng, -5, 5), randInt(rng, -4, 4)];
    f.push(pickOne(rng, [0, 1, 1, 2, -1]));
    if (rng() < 0.35) f.push(1);
    if (terms(f) !== 3) return null;
    const fa = evalAt(f, a);
    if (Math.abs(fa) < 2 || Math.abs(fa) > 40) return null;
    const last = `$${valueLine("f", f, a)}$`;
    const form = pickOne(rng, ["x", "inline", "h", "both"] as const);
    if (form === "x" || form === "inline") {
      const over = `\\dfrac{1}{${factorTex(a)}}`;
      const shown = form === "x" ? `f(t)\\,dt` : `(${polyTex(f, "t")})\\,dt`;
      const expr = lim("x", a, `${over}\\int_{${a}}^{x} ${shown}`);
      return {
        content:
          form === "x"
            ? `함수 $f(x)=${polyTex(f)}$에 대하여 $${expr}$의 값을 구하시오.`
            : `$${expr}$의 값을 구하시오.`,
        answer: numAnswer(fa),
        solution: [
          `${form === "x" ? "" : `$f(t)=${polyTex(f, "t")}$${ira(polyTex(f, "t"))} 하고, `}$f(t)$의 한 부정적분을 $F(t)$라 하면 $\\int_{${a}}^{x} f(t)\\,dt=F(x)-F(${a})$이다.`,
          `$${lim("x", a, `\\dfrac{F(x)-F(${a})}{${factorTex(a)}}`)}=F'(${a})=f(${a})$`,
          `따라서 구하는 값은 ${last}이다.`,
        ].join("\n"),
        difficulty: "기본",
        facts: { a, fa },
      };
    }
    const k = randInt(rng, 2, 4);
    const m = form === "both" ? randInt(rng, 1, 3) : 0;
    const n = k + m;
    if (Math.abs(n * fa) > 99) return null;
    const hi = `${a}+${k}h`;
    const lo = m === 0 ? String(a) : `${a}-${coefPrefix(m)}h`;
    const expr = lim("h", 0, `\\dfrac{1}{h}\\int_{${lo}}^{${hi}} f(t)\\,dt`);
    return {
      content: `함수 $f(x)=${polyTex(f)}$에 대하여 $${expr}$의 값을 구하시오.`,
      answer: numAnswer(n * fa),
      solution: [
        `$f(t)$의 한 부정적분을 $F(t)$라 하면 $\\int_{${lo}}^{${hi}} f(t)\\,dt=F(${hi})-F(${lo})$이다.`,
        m === 0
          ? `$${lim("h", 0, `\\dfrac{F(${hi})-F(${a})}{h}`)}=${lim("h", 0, `\\left\\{\\dfrac{F(${hi})-F(${a})}{${k}h}\\times ${k}\\right\\}`)}=${k}F'(${a})$`
          : `$${lim("h", 0, `\\dfrac{F(${hi})-F(${a})}{h}`)}=${k}F'(${a})$이고 $${lim("h", 0, `\\dfrac{F(${lo})-F(${a})}{h}`)}=-${coefPrefix(m)}F'(${a})$이다.`,
        ...(m === 0
          ? []
          : [
              `두 극한의 차를 구하면 주어진 극한은 $${k}F'(${a})+${coefPrefix(m)}F'(${a})=${n}F'(${a})$이다.`,
            ]),
        `$F'(${a})=f(${a})$이고 ${last}이므로 구하는 값은 $${n}\\times ${paren(fa)}=${n * fa}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, fa, n },
    };
  });
}

// ───────────────────────────── CA-038 절댓값이 있는 이차식의 정적분 ─────────────────────────────

function absoluteIntegral(rng: Rng): GapBody {
  return attempt(() => {
    const r1 = randInt(rng, -3, 2);
    const r2 = r1 + randInt(rng, 1, 4);
    const k = pickOne(rng, [1, 1, 1, 1, -1, 3]);
    const lo = randInt(rng, -4, 2);
    const hi = lo + randInt(rng, 2, 6);
    const inside = [r1, r2].filter((r) => lo < r && r < hi);
    if (inside.length === 0 || lo === -hi) return null;
    const f = [k * r1 * r2, -k * (r1 + r2), k];
    const F = (x: number): Q =>
      qAdd(q(k * x ** 3, 3), qAdd(q(f[1]! * x * x, 2), q(f[0]! * x)));
    const cuts = [lo, ...inside, hi];
    const parts = cuts.slice(1).map((b, i) => {
      const a = cuts[i]!;
      const d = qSub(F(b), F(a));
      const s = d.n < 0 ? -1 : 1;
      return { a, b, s, v: qMul(d, q(s)) };
    });
    const total = parts.reduce((s, x) => qAdd(s, x.v), q(0));
    if (total.d > 3 || total.n / total.d > 60) return null;
    if (parts.some((x) => x.v.d > 6)) return null;
    const tex = polyTex(f);
    const Ft = [
      [q(k, 3), "x^{3}"],
      [q(f[1]!, 2), "x^{2}"],
      [q(f[0]!), "x"],
    ] as const;
    const FTex = Ft.reduce((s, [c, body]) => {
      if (c.n === 0) return s;
      const t = c.d === 1 ? `${coefPrefix(c.n)}${body}` : `${qTex(c)}${body}`;
      return s === "" ? t : `${s}${withSign(t)}`;
    }, "");
    return {
      content: `정적분 $\\int_{${lo}}^{${hi}} |${tex}|\\,dx$의 값을 구하시오.`,
      answer: qAnswer(total),
      solution: [
        `$${tex}=${productTex(k, [r1, r2])}$이므로 $${tex}=0$에서 ${orList([r1, r2])}이다.`,
        `${parts.map((x) => `$${x.a}\\le x\\le ${x.b}$에서 $${tex}${x.s > 0 ? "\\ge" : "\\le"} 0$`).join(", ")}이다.`,
        `$F(x)=${FTex}$${ira(FTex)} 하면 $F'(x)=${tex}$이고, 식의 값이 $0$ 이하인 구간에서는 부호를 바꾸어 적분한다.`,
        `구간별 정적분의 값은 차례로 ${parts.map((x) => `$${x.s > 0 ? `F(${x.b})-F(${x.a})` : `-\\{F(${x.b})-F(${x.a})\\}`}=${qTex(x.v)}$`).join(", ")}이다.`,
        `따라서 구하는 값은 $${parts.map((x) => qTex(x.v)).join("+")}=${qTex(total)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { r1, r2, k, lo, hi },
    };
  });
}

// ───────────────────────────── CA-046 구간별 도함수와 연속 ─────────────────────────────

function piecewiseDerivative(rng: Rng): GapBody {
  return attempt(() => {
    const c = pickOne(rng, [-1, 1, 1, 2]);
    const L = primitive(rng, pickOne(rng, [2, 2, 3]));
    const R = primitive(rng, pickOne(rng, [2, 3, 3, 4]));
    if (L.length === R.length && rng() < 0.7) return null;
    const cl = randInt(rng, -9, 9);
    const cr = evalAt(L, c) + cl - evalAt(R, c);
    // 두 적분상수가 같으면 이음점을 안 써도 답이 맞는다
    if (cl === cr || cl === 0 || cr === 0 || Math.abs(cr) > 15) return null;
    const x1 = c - randInt(rng, 1, 3);
    const x2 = c + randInt(rng, 1, 2);
    const [fl, fr] = [withConst(L, cl), withConst(R, cr)];
    const fromRight = rng() < 0.6;
    const [p, s] = fromRight ? [x2, x1] : [x1, x2];
    const [near, far] = fromRight ? [fr, fl] : [fl, fr];
    const [NF, FF] = fromRight ? [R, L] : [L, R];
    const [v, ans] = [evalAt(near, p), evalAt(far, s)];
    if (Math.abs(v) > 25 || Math.abs(ans) > 50 || ans === v) return null;
    const [n1, n2] = fromRight ? ["C_{2}", "C_{1}"] : ["C_{1}", "C_{2}"];
    const side = (right: boolean) => `x${right ? ">" : "<"}${c}`;
    const at = evalAt(near, c);
    const nearVals = chain(termValues(near, c) || "0", String(at));
    const farVals = termValues(FF, c);
    return {
      content: `모든 실수 $x$에서 연속인 함수 $f(x)$의 도함수가 $f'(x)=${cases([
        [polyTex(derive(L)), side(false)],
        [polyTex(derive(R)), side(true)],
      ])}$이고 $f(${p})=${v}$일 때, $f(${s})$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `각 구간에서 적분하면 $f(x)=${cases([
          [`${polyTex(L)}+C_{1}`, side(false)],
          [`${polyTex(R)}+C_{2}`, side(true)],
        ])}$ (단, $C_{1}$, $C_{2}$는 적분상수)`,
        constLine(NF, p, v, n1),
        `$f(x)$는 $x=${c}$에서 연속이므로 $x=${c}$에서의 좌극한과 우극한이 같다.`,
        `$${farVals === "" ? "" : `${farVals}+`}${n2}=${nearVals}$에서 $${n2}=${at - evalAt(FF, c)}$이다.`,
        `$${side(!fromRight)}$일 때 $f(x)=${polyTex(far)}$이므로 $${valueLine("f", far, s)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c, cl, cr, p, s },
    };
  });
}

// ───────────────────────────── CA-004 위치 · 속도 · 가속도 ─────────────────────────────

function velocityAcceleration(rng: Rng): GapBody {
  const P = "$\\mathrm{P}$";
  const head = (x: Poly, end = "일 때,") =>
    `${x[0] === 0 ? "원점을 출발하여 " : ""}수직선 위를 움직이는 점 ${P}의 시각 $t$ $(t\\ge 0)$에서의 위치 $x$가 $x=${polyTex(x, "t")}$${end}`;
  if (rng() < 0.35) {
    return attempt(() => {
      // v = 3k(t-p)(t-s): 양수인 근에서만 방향이 바뀐다
      const k = pickOne(rng, [1, 1, 2, -1]);
      const s = randInt(rng, 1, 5);
      const p = randInt(rng, -3, s - 1);
      if ((k * (p + s)) % 2 !== 0) return null;
      const x = [0, 3 * k * p * s, (-3 * k * (p + s)) / 2, k];
      if (biggest(x) > 48) return null;
      const v = derive(x);
      const acc = derive(v);
      const twice = p > 0;
      return {
        content: `${head(x)} 점 ${P}가 ${twice ? "두 번째로 " : ""}운동 방향을 바꾸는 시각에서의 가속도를 구하시오.`,
        answer: numAnswer(evalAt(acc, s)),
        solution: [
          `시각 $t$에서의 속도를 $v$, 가속도를 $a$라 하면 $v=\\dfrac{dx}{dt}=${polyTex(v, "t")}$, $a=\\dfrac{dv}{dt}=${polyTex(acc, "t")}$이다.`,
          `운동 방향을 바꾸는 시각에서 속도는 $0$이므로 $${productTex(3 * k, [p, s], "t")}=0$이다.`,
          twice
            ? `$t=${p}$, $t=${s}$의 좌우에서 $v$의 부호가 바뀌므로 두 번째로 운동 방향을 바꾸는 시각은 $t=${s}$이다.`
            : `$t>0$에서 $v$의 부호가 바뀌는 시각은 $t=${s}$이다.`,
          `따라서 $t=${s}$에서의 가속도는 $${chain(termValues(acc, s), String(evalAt(acc, s)))}$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { p, s, k },
      };
    });
  }
  return attempt(() => {
    const x = [
      pickOne(rng, [0, 0, 0, 2, 5, -4]),
      randInt(rng, -9, 9),
      nz(rng, -6, 6),
      pickOne(rng, [1, 1, 1, 2, -1]),
    ];
    const t = randInt(rng, 1, 4);
    const v = derive(x);
    const acc = derive(v);
    const [vt, at] = [evalAt(v, t), evalAt(acc, t)];
    if (vt === 0 || at === 0 || vt === at || Math.abs(vt) > 50) return null;
    const ask = pickOne(rng, ["v", "a", "sum"] as const);
    const vLine = `$v=\\dfrac{dx}{dt}=${polyTex(v, "t")}$`;
    const aLine = `$a=\\dfrac{dv}{dt}=${polyTex(acc, "t")}$`;
    const vAt = chain(termValues(v, t), String(vt));
    const aAt = chain(termValues(acc, t), String(at));
    const name = "시각 $t$에서의 점 $\\mathrm{P}$의";
    if (ask === "sum")
      return {
        content: `${head(x, "이다.")} $t=${t}$에서의 점 ${P}의 속도를 $p$, 가속도를 $q$라 할 때, $p+q$의 값을 구하시오.`,
        answer: numAnswer(vt + at),
        solution: [
          `${name} 속도를 $v$라 하면 ${vLine}이다.`,
          `${name} 가속도를 $a$라 하면 ${aLine}이다.`,
          `$t=${t}$${eul(String(t))} 대입하면 $p=${vAt}$, $q=${aAt}$이다.`,
          `따라서 $p+q=${vt}+${paren(at)}=${vt + at}$이다.`,
        ].join("\n"),
        difficulty: "기본",
        facts: { t, vt, at },
      };
    return {
      content: `${head(x)} $t=${t}$에서의 점 ${P}의 ${ask === "v" ? "속도" : "가속도"}를 구하시오.`,
      answer: numAnswer(ask === "v" ? vt : at),
      solution: [
        `${name} 속도 $v$는 위치 $x$를 $t$에 대하여 미분한 것이므로 ${vLine}이다.`,
        ...(ask === "a"
          ? [
              `가속도 $a$는 속도 $v$를 $t$에 대하여 미분한 것이므로 ${aLine}이다.`,
            ]
          : []),
        `$t=${t}$${eul(String(t))} 대입한다.`,
        `따라서 구하는 ${ask === "v" ? "속도" : "가속도"}는 $${ask === "v" ? vAt : aAt}$이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { t, vt, at },
    };
  });
}

// ───────────────────────────── CA-013 · CA-036 늘 성립하는 부등식 ─────────────────────────────

type Quartic = { h: number[]; min: number; lines: (name: string) => string[] };

/** 극점이 정수인 사차함수(최고차항의 계수 1 또는 3) — 최솟값과 그 풀이까지. */
function quartic(rng: Rng): Quartic {
  return attempt(() => {
    const roots = [0, 0, 0]
      .map(() => randInt(rng, -3, 3))
      .sort((a, b) => a - b) as [number, number, number];
    const [p, m, r] = roots;
    if (p === r) return null;
    const lead = pickOne(rng, [1, 3]);
    const e1 = p + m + r;
    const e2 = p * m + m * r + r * p;
    const e3 = p * m * r;
    if (lead === 1 && e1 % 3 !== 0) return null;
    const c = randInt(rng, -9, 20);
    const h = [
      c,
      -4 * lead * e3,
      2 * lead * e2,
      (-4 * lead * e1) / 3,
      lead,
    ].map((x) => x + 0);
    if (biggest(h) > 36) return null;
    const mins = p === m ? [r] : m === r ? [p] : [p, r];
    const vals = mins.map((x) => evalAt(h, x));
    const min = Math.min(...vals);
    if (min === 0 || min === c || Math.abs(min) > 60) return null;
    const uniq = [...new Set(roots)];
    return {
      h,
      min,
      lines: (n) => [
        `$${n}'(x)=${polyTex(derive(h))}=${productTex(4 * lead, roots)}$이므로 $${n}'(x)=0$에서 ${orList(uniq)}이다.`,
        mins.length === 1
          ? `$x=${mins[0]}$의 좌우에서만 $${n}'(x)$의 부호가 바뀌고, 음에서 양으로 바뀌므로 $${n}(x)$는 $x=${mins[0]}$에서 최소이다.`
          : `$${n}(x)$는 $x=${p}$, $x=${r}$에서 극소이고 $${vals[0] === vals[1] ? `${n}(${p})=${n}(${r})=${min}` : `${n}(${p})=${vals[0]}$, $${n}(${r})=${vals[1]}`}$이다.`,
        `따라서 $${n}(x)$의 최솟값은 $${mins.length === 1 ? `${n}(${mins[0]})=` : ""}${min}$이다.`,
      ],
    };
  });
}

function quarticAlways(rng: Rng): GapBody {
  const { h, min, lines } = quartic(rng);
  const k = pickOne(rng, ["k", "a"]);
  const tex = polyTex(h);
  const shown = rng() < 0.65 ? `${tex}\\ge ${k}` : `${tex}-${k}\\ge 0`;
  return {
    content: `모든 실수 $x$에 대하여 부등식 $${shown}$${shown.endsWith("0") ? "이" : "가"} 성립하도록 하는 실수 $${k}$의 최댓값을 구하시오.`,
    answer: numAnswer(min),
    solution: [
      `$f(x)=${tex}$${ira(tex)} 하면 모든 실수 $x$에 대하여 $f(x)\\ge ${k}$이어야 한다.`,
      ...lines("f"),
      `$${k}\\le ${min}$이어야 하므로 $${k}$의 최댓값은 $${min}$이다.`,
    ].join("\n"),
    difficulty: "응용",
    facts: { min },
  };
}

/** 극점이 정수 p<s 인 삼차함수 — 최고차항의 계수 `k`. 계수가 정수가 아니면 `null`. */
function cubic(k: number, p: number, s: number, c: number): number[] | null {
  const h = [c, 3 * k * p * s, (-3 * k * (p + s)) / 2, k].map((x) => x + 0);
  return h.every(Number.isInteger) ? h : null;
}

function twoFunctions(rng: Rng): GapBody {
  return attempt(() => {
    const form = pickOne(rng, ["all", "closed", "half"] as const);
    let h: number[];
    let min: number;
    let where: string;
    let lines: string[];
    if (form === "all") {
      const Q4 = quartic(rng);
      h = Q4.h;
      min = Q4.min;
      where = "모든 실수 $x$에 대하여";
      lines = Q4.lines("h");
    } else {
      const k =
        form === "half" ? pickOne(rng, [1, 2]) : pickOne(rng, [1, 2, -1]);
      const s = randInt(rng, 1, 4);
      const p = randInt(rng, -3, s - 1);
      const made = cubic(k, p, s, randInt(rng, -9, 20));
      if (!made || biggest(made) > 36) return null;
      h = made;
      const at = (x: number) => `h(${x})=${evalAt(made, x)}`;
      const lo = form === "half" ? 0 : randInt(rng, -3, 1);
      const hi = lo + randInt(rng, 2, 5);
      const inner = [p, s].filter((x) => x > lo && (form === "half" || x < hi));
      if (inner.length === 0) return null;
      const spots = [lo, ...inner, ...(form === "half" ? [] : [hi])];
      const vals = spots.map((x) => evalAt(made, x));
      min = Math.min(...vals);
      if (vals.filter((v) => v === min).length > 1) return null;
      where =
        form === "half"
          ? "$x\\ge 0$인 모든 실수 $x$에 대하여"
          : `닫힌구간 $[${lo}, ${hi}]$에서`;
      const slope = `$h'(x)=${polyTex(derive(h))}=${productTex(3 * k, [p, s])}$이므로 $h'(x)=0$에서 ${orList([p, s])}이다.`;
      const last = `따라서 이 범위에서 $h(x)$의 최솟값은 $${min}$이다.`;
      if (form === "closed")
        lines = [
          slope,
          `닫힌구간 $[${lo}, ${hi}]$의 양 끝과 극점에서의 값은 ${spots.map((x) => `$${at(x)}$`).join(", ")}이다.`,
          last,
        ];
      else
        lines = [
          slope,
          inner.length === 1
            ? `$x\\ge 0$에서 $h(x)$는 $x=${s}$일 때 극소이면서 최소이고 $${at(s)}$이다.`
            : `$x\\ge 0$에서 $h(x)$는 $x=${s}$일 때 극소이고, $x=0$에서의 값과 견주면 $${at(0)}$, $${at(s)}$이다.`,
          last,
        ];
    }
    if (min === 0 || Math.abs(min) > 60) return null;
    // 두 함수에 같은 부분을 나누어 넣는다
    const share = Array.from({ length: h.length }, () => 0);
    for (let i = 0; i < 2; i += 1)
      share[randInt(rng, 1, h.length - 1)] = nz(rng, -6, 6);
    const f = add(h, share);
    if (terms(share) !== 2 || terms(f) < 3 || f.length !== h.length)
      return null;
    if (biggest(f) > 36) return null;
    const k = pickOne(rng, ["k", "a"]);
    const [ft, gt] = [polyTex(f), `${polyTex(share)}+${k}`];
    const tex = polyTex(h);
    return {
      content: `두 함수 $f(x)=${ft}$, $g(x)=${gt}$가 있다. ${where} 부등식 $f(x)\\ge g(x)$가 성립하도록 하는 실수 $${k}$의 최댓값을 구하시오.`,
      answer: numAnswer(min),
      solution: [
        `$f(x)\\ge g(x)$에서 $f(x)-(${polyTex(share)})\\ge ${k}$, 즉 $${polyTex(sub(f, share))}\\ge ${k}$이다.`,
        `$h(x)=${tex}$${ira(tex)} 하자.`,
        ...lines,
        `$${k}\\le ${min}$이어야 하므로 $${k}$의 최댓값은 $${min}$이다.`,
      ].join("\n"),
      difficulty: form === "all" ? "응용" : "심화하",
      facts: { min },
    };
  });
}

// ───────────────────────────── CA-035 삼차방정식이 세 실근을 가질 정수 ─────────────────────────────

function threeRootsCount(rng: Rng): GapBody {
  return attempt(() => {
    const k = pickOne(rng, [1, 1, 1, 2, 2, 3, -1]);
    const p = randInt(rng, -4, 3);
    const s = p + randInt(rng, 2, 6);
    const c = pickOne(rng, [0, 0, nz(rng, -9, 9)]);
    const f = cubic(k, p, s, c);
    if (!f || biggest(f) > 48) return null;
    const [u, w] = [evalAt(f, p), evalAt(f, s)];
    const [M, m] = [Math.max(u, w), Math.min(u, w)];
    const [atM, atm] = u > w ? [p, s] : [s, p];
    const n = M - m - 1;
    if (n > 110) return null;
    const K = pickOne(rng, ["k", "a"]);
    const form = pickOne(rng, ["minus", "plus", "right"] as const);
    const tex = polyTex(f);
    const eq = {
      minus: `${tex}-${K}=0`,
      plus: `${tex}+${K}=0`,
      right: `${tex}=${K}`,
    }[form];
    const level = form === "plus" ? `-${K}` : K;
    const range =
      form === "plus" ? `${-M + 0}<${K}<${-m + 0}` : `${m}<${K}<${M}`;
    return {
      content: `방정식 $${eq}$${/0$/.test(eq) ? "이" : "가"} 서로 다른 세 실근을 갖도록 하는 정수 $${K}$의 개수를 구하시오.`,
      answer: numAnswer(n),
      solution: [
        `$f(x)=${tex}$${ira(tex)} 하면 곡선 $y=f(x)$와 직선 $y=${level}$가 서로 다른 세 점에서 만나야 한다.`,
        `$f'(x)=${polyTex(derive(f))}=${productTex(3 * k, [p, s])}$이므로 $f'(x)=0$에서 ${orList([p, s])}이다.`,
        `극댓값은 $f(${atM})=${M}$, 극솟값은 $f(${atm})=${m}$이다.`,
        `$${m}<${level}<${M}$${form === "plus" ? `, 즉 $${range}$` : ""}이어야 한다.`,
        `따라서 정수 $${K}$의 개수는 $${minus(M, m)}-1=${n}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { M, m, n },
    };
  });
}

// ───────────────────────────── CA-002 이차함수의 평균변화율 ─────────────────────────────

function averageRate(rng: Rng): GapBody {
  return attempt(() => {
    const f = [
      randInt(rng, -9, 9),
      randInt(rng, -6, 6),
      pickOne(rng, [1, 1, 1, 2, 3, -1, -2]),
    ];
    if (terms(f) < 2) return null;
    const a = randInt(rng, -3, 3);
    const b = a + randInt(rng, 2, 5);
    const [u, v] = [evalAt(f, a), evalAt(f, b)];
    const m = (v - u) / (b - a);
    if (m === 0 || Math.abs(m) > 30 || a === -b) return null;
    return {
      content: `함수 $f(x)=${polyTex(f)}$에서 $x$의 값이 $${a}$에서 $${b}$까지 변할 때의 평균변화율을 구하시오.`,
      answer: numAnswer(m),
      solution: [
        `평균변화율은 $x$의 값의 변화량에 대한 $y$의 값의 변화량의 비율이므로 $\\dfrac{f(${b})-f(${a})}{${minus(b, a)}}$이다.`,
        `$${valueLine("f", f, b)}$, $${valueLine("f", f, a)}$이다.`,
        `따라서 평균변화율은 $${chain(`\\dfrac{${minus(v, u)}}{${b - a}}`, `\\dfrac{${v - u}}{${b - a}}`)}=${m}$이다.`.replace(
          /\\dfrac\{-(\d+)\}/,
          "-\\dfrac{$1}",
        ),
      ].join("\n"),
      difficulty: "기본",
      facts: { a, b, m },
    };
  });
}

// ───────────────────────────── CA-005 함수의 덧셈 관계식 ─────────────────────────────

function additiveRelation(rng: Rng): GapBody {
  return attempt(() => {
    const cube = rng() < 0.35;
    // f'(x)=f'(0)+kx 또는 f'(0)+kx²
    const k = cube
      ? pickOne(rng, [3, 3, 6, -3])
      : pickOne(rng, [2, 2, 3, 4, 5, 6, -2, -4]);
    const c = pickOne(rng, [0, 0, nz(rng, -5, 5)]);
    const d0 = nz(rng, -8, 8);
    const slope = (x: number) => d0 + k * (cube ? x * x : x);
    const p = pickOne(rng, [0, 1, 1, 2, 3, -1]);
    const s = pickOne(rng, [-2, -1, 1, 2, 3, 4, 5]);
    const [v, ans] = [slope(p), slope(s)];
    if (p === s || v === ans || ans === 0 || Math.abs(ans) > 60) return null;
    const extra = `${withSign(`${coefPrefix(k)}xy`)}${cube ? "(x+y)" : ""}${plusConst(c)}`;
    const rel = `f(x+y)=f(x)+f(y)${extra}`;
    const inLimit = cube ? `${coefPrefix(k)}x(x+h)` : `${coefPrefix(k)}x`;
    const grown = cube ? `${coefPrefix(k)}x^{2}` : `${coefPrefix(k)}x`;
    const plus = (t: string) => withSign(t);
    const start =
      c === 0
        ? "$x=0$, $y=0$을 대입하면 $f(0)=f(0)+f(0)$이므로 $f(0)=0$이다."
        : `$x=0$, $y=0$을 대입하면 $f(0)=f(0)+f(0)${plusConst(c)}$이므로 $f(0)=${-c}$이다.`;
    const top = c === 0 ? "f(h)" : `f(h)${plusConst(c)}`;
    return {
      content: `미분가능한 함수 $f(x)$가 모든 실수 $x$, $y$에 대하여 $${rel}$${eul(rel)} 만족시키고 $f'(${p})=${v}$일 때, $f'(${s})$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        start,
        `$f'(x)=${lim("h", 0, "\\dfrac{f(x+h)-f(x)}{h}")}=${lim("h", 0, `\\left\\{\\dfrac{${top}}{h}${plus(inLimit)}\\right\\}`)}$`,
        `$${lim("h", 0, `\\dfrac{${top}}{h}`)}=${lim("h", 0, "\\dfrac{f(h)-f(0)}{h}")}=f'(0)$이므로 $f'(x)=f'(0)${plus(grown)}$이다.`,
        ...(p === 0
          ? [
              `$f'(0)=${v}$이므로 $f'(x)=${polyTex(cube ? [d0, 0, k] : [d0, k])}$이다.`,
            ]
          : [
              `$f'(${p})=f'(0)${plusConst(v - d0)}=${v}$에서 $f'(0)=${d0}$이므로 $f'(x)=${polyTex(cube ? [d0, 0, k] : [d0, k])}$이다.`,
            ]),
        `따라서 $${valueLine("f'", cube ? [d0, 0, k] : [d0, k], s)}$이다.`,
      ].join("\n"),
      difficulty: cube ? "심화하" : "응용",
      facts: { k, c, d0, p, s },
    };
  });
}

// ───────────────────────────── CA-017 구간별 함수의 미분가능 ─────────────────────────────

/** 항 하나 — `k · 문자 · x^deg` */
type Term = { k: number; s: "" | "a" | "b"; deg: number };
const symTex = (ts: readonly Term[]): string =>
  ts
    .filter((t) => t.k !== 0)
    .sort((x, y) => y.deg - x.deg)
    .map((t, i) => {
      const pow = t.deg === 0 ? "" : t.deg === 1 ? "x" : `x^{${t.deg}}`;
      return term(t.k, `${t.s}${pow}`, i === 0);
    })
    .join("") || "0";
const symDerive = (ts: readonly Term[]): Term[] =>
  ts
    .filter((t) => t.deg > 0)
    .map((t) => ({ ...t, k: t.k * t.deg, deg: t.deg - 1 }));
/** `x=c` 에서의 값 — [a 의 계수, b 의 계수, 수] */
const symAt = (ts: readonly Term[], c: number): [number, number, number] =>
  ts.reduce<[number, number, number]>(
    (r, t) => {
      r[t.s === "a" ? 0 : t.s === "b" ? 1 : 2] += t.k * c ** t.deg;
      return r;
    },
    [0, 0, 0],
  );

function differentiableConstants(rng: Rng): GapBody {
  return attempt(() => {
    const c = pickOne(rng, [-2, -1, 1, 1, 2, 2, 3]);
    const a: Term = { k: 1, s: "a", deg: 1 };
    const b: Term = { k: 1, s: "b", deg: 0 };
    const num = (k: number, deg: number): Term => ({ k, s: "", deg });
    const form = pickOne(rng, [
      "line",
      "cubic",
      "square",
      "noConst",
      "both",
    ] as const);
    let U: Term[];
    let K: Term[] = [
      num(pickOne(rng, [1, 1, 2, -1, 3]), 2),
      num(randInt(rng, -5, 5), 1),
      num(randInt(rng, -6, 6), 0),
    ];
    if (rng() < 0.25) K = [num(1, 3), ...K.slice(1)];
    if (form === "line") U = [a, b];
    else if (form === "cubic") U = [num(1, 3), a, b];
    else if (form === "square") U = [{ ...a, deg: 2 }, b];
    else if (form === "noConst")
      U = [
        { ...a, deg: 2 },
        { ...b, deg: 1 },
      ];
    else {
      U = [{ ...a, deg: 2 }, num(nz(rng, -6, 6), 0)];
      K = [{ ...b, deg: 1 }, num(nz(rng, -6, 6), 0)];
    }
    if (form === "cubic" && K[0]!.deg === 3) return null;
    if (K.filter((t) => t.k !== 0).length < 2) return null;
    // 이음점에서 값과 기울기가 같다 — 두 일차방정식
    const row = (x: Term[], y: Term[]) => {
      const [l, r] = [symAt(x, c), symAt(y, c)];
      return [l[0] - r[0], l[1] - r[1], r[2] - l[2]] as const;
    };
    const [a1, b1, r1] = row(U, K);
    const [a2, b2, r2] = row(symDerive(U), symDerive(K));
    const det = a1 * b2 - a2 * b1;
    if (det === 0) return null;
    const A = (r1 * b2 - r2 * b1) / det;
    const B = (a1 * r2 - a2 * r1) / det;
    if (
      ![A, B].every((x) => Number.isInteger(x) && x !== 0 && Math.abs(x) <= 20)
    )
      return null;
    const unknownLeft = form === "both" || rng() < 0.5;
    const [left, right] = unknownLeft ? [U, K] : [K, U];
    const closedRight = rng() < 0.65;
    const [cl, cr] = closedRight
      ? [`x<${c}`, `x\\ge ${c}`]
      : [`x\\le ${c}`, `x>${c}`];
    const ask = pickOne(rng, ["sum", "product", "value"] as const);
    const x0 = unknownLeft ? c - randInt(rng, 1, 3) : c + randInt(rng, 1, 3);
    // 묻는 값이 연속이나 미분계수 가운데 **한 조건만으로** 나오면 다시 뽑는다 —
    // 이를테면 경계가 x=1 일 때 ax+b 의 a+b 는 곧 f(1) 이라 미분가능을 안 써도 된다.
    const want = ask === "value" ? symAt(U, x0) : ask === "sum" ? [1, 1] : null;
    const alone = (l: number, m: number) =>
      want !== null && want[0]! * m === want[1]! * l;
    if (alone(a1, b1) || alone(a2, b2)) return null;
    const plug = (t: Term) => t.k * (t.s === "a" ? A : t.s === "b" ? B : 1);
    const filled = U.reduce<number[]>(
      (p, t) => add(p, [...Array<number>(t.deg).fill(0), plug(t)]),
      [0],
    );
    const ans =
      ask === "sum" ? A + B : ask === "product" ? A * B : evalAt(filled, x0);
    if (Math.abs(ans) > 80) return null;
    const what = { sum: "$a+b$", product: "$ab$", value: `$f(${x0})$` }[ask];
    const eqTex = (l: number, m: number, r: number) =>
      `${linTex([
        [l, "a"],
        [m, "b"],
      ])}=${r}`;
    const flip = (l: number, m: number, r: number): string =>
      l < 0 || (l === 0 && m < 0)
        ? eqTex(-l + 0, -m + 0, -r + 0)
        : eqTex(l, m, r);
    return {
      content: `함수 $f(x)=${cases([
        [symTex(left), cl],
        [symTex(right), cr],
      ])}$가 $x=${c}$에서 미분가능할 때, ${what}의 값을 구하시오. (단, $a$, $b$는 상수이다.)`,
      answer: numAnswer(ans),
      solution: [
        `$f(x)$가 $x=${c}$에서 미분가능하면 $x=${c}$에서 연속이므로 경계에서의 두 식의 값이 같다.`,
        `$${flip(a1, b1, r1)}$ ……㉠`,
        `$f'(x)=${cases([
          [symTex(symDerive(left)), `x<${c}`],
          [symTex(symDerive(right)), `x>${c}`],
        ])}$이고 $x=${c}$에서의 미분계수가 존재하므로 $${flip(a2, b2, r2)}$ ……㉡`,
        `㉠, ㉡에서 $a=${A}$, $b=${B}$이다.`,
        ask === "value"
          ? `$${unknownLeft ? cl : cr}$일 때 $f(x)=${polyTex(filled)}$이므로 $${valueLine("f", filled, x0)}$이다.`
          : `따라서 ${what}의 값은 $${ask === "sum" ? `${A}+${paren(B)}` : `${A}\\times ${paren(B)}`}=${ans}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c, A, B, x0 },
    };
  });
}

// ───────────────────────────── CA-018 분수식 · 무리식의 연속 ─────────────────────────────

function removablePoint(rng: Rng): GapBody {
  return attempt(() => {
    const c = pickOne(rng, [-3, -2, -1, 1, 2, 3, 4]);
    const under = factorTex(c);
    const form = pickOne(rng, [
      "quad",
      "quadBoth",
      "root",
      "root",
      "rootA",
    ] as const);
    let top: string;
    let at = "b";
    let A: number;
    let B: Q;
    let lines: string[];
    if (form === "quad" || form === "quadBoth") {
      const r = nz(rng, -6, 6);
      if (r === c || r === -c) return null;
      const [mid, last] = [-(c + r), c * r];
      const v = c - r;
      const zero = `$x\\to ${c}$일 때 (분모)$\\to 0$이고 극한값이 존재하므로 (분자)$\\to 0$이어야 한다.`;
      const cancel = `$f(${c})=${lim("x", c, `\\dfrac{${productTex(1, [c, r])}}{${under}}`)}=${lim("x", c, `(${factorTex(r)})`)}=${v}$`;
      if (form === "quad") {
        const midUnknown = rng() < 0.5;
        A = midUnknown ? mid : last;
        B = q(v);
        top = midUnknown
          ? `x^{2}+ax${plusConst(last)}`
          : `${polyTex([0, mid, 1])}+a`;
        lines = [
          zero,
          midUnknown
            ? `$${c * c}${withSign(`${coefPrefix(c)}a`)}${plusConst(last)}=0$에서 $a=${A}$이다.`
            : `$${termValues([0, mid, 1], c) || "0"}+a=0$에서 $a=${A}$이다.`,
          `${cancel}이므로 $b=${v}$이다.`,
        ];
      } else {
        A = mid;
        B = q(last);
        top = "x^{2}+ax+b";
        at = String(v);
        const bTex = linTex([[-c, "a"]], -c * c);
        const other = linTex([[1, "a"]], c);
        lines = [
          zero,
          `$${linTex(
            [
              [c, "a"],
              [1, "b"],
            ],
            c * c,
          )}=0$에서 $b=${bTex}$이다.`,
          `(분자)$=x^{2}+ax${withSign(bTex.includes("a") && /[+-]/.test(bTex.slice(1)) ? `(${bTex})` : bTex)}=(${under})(x+${other})$이므로 극한값은 $${linTex([[1, "a"]], 2 * c)}$이다.`,
          `$${linTex([[1, "a"]], 2 * c)}=${v}$에서 $a=${mid}$, $b=${last}$이다.`,
        ];
      }
    } else {
      const m = randInt(rng, 1, 4);
      const zero = `$x\\to ${c}$일 때 (분모)$\\to 0$이고 극한값이 존재하므로 (분자)$\\to 0$이어야 한다.`;
      if (form === "root") {
        const p = pickOne(rng, [1, 1, 2, 3, 4]);
        A = m * m - p * c;
        B = q(p, 2 * m);
        top = `\\sqrt{${coefPrefix(p)}x+a}-${m}`;
        const inner = `${coefPrefix(p)}x${plusConst(A)}`;
        lines = [
          zero,
          `$\\sqrt{${linTex([[1, "a"]], p * c)}}=${m}$에서 $${linTex([[1, "a"]], p * c)}=${m * m}$이므로 $a=${A}$이다.`,
          `$b=${lim("x", c, `\\dfrac{\\sqrt{${inner}}-${m}}{${under}}`)}=${lim("x", c, `\\dfrac{${p === 1 ? "" : `${p}(`}${under}${p === 1 ? "" : ")"}}{(${under})(\\sqrt{${inner}}+${m})}`)}$`,
          `분자와 분모를 $${under}$${ro(under)} 나누면 $b=${lim("x", c, `\\dfrac{${p}}{\\sqrt{${inner}}+${m}}`)}=${qTex(B)}$이다.`,
        ];
      } else {
        // a√(x+n)-t : a√(c+n)=t
        const n = m * m - c;
        A = randInt(rng, 2, 6);
        const t = A * m;
        if (n === 0 || m === 1) return null;
        B = q(A, 2 * m);
        const inner = `x${plusConst(n)}`;
        top = `a\\sqrt{${inner}}-${t}`;
        lines = [
          zero,
          `$a\\sqrt{${m * m}}-${t}=0$, 즉 $${m}a=${t}$에서 $a=${A}$이다.`,
          `$b=${lim("x", c, `\\dfrac{${A}(\\sqrt{${inner}}-${m})}{${under}}`)}=${lim("x", c, `\\dfrac{${A}(${under})}{(${under})(\\sqrt{${inner}}+${m})}`)}$`,
          `분자와 분모를 $${under}$${ro(under)} 나누면 $b=${lim("x", c, `\\dfrac{${A}}{\\sqrt{${inner}}+${m}}`)}=${qTex(B)}$이다.`,
        ];
      }
    }
    if (A === 0 || B.n === 0 || Math.abs(A) > 30) return null;
    const a = q(A);
    const ask = pickOne(rng, ["sum", "product", "ratio"] as const);
    const ans =
      ask === "sum" ? qAdd(a, B) : ask === "product" ? qMul(a, B) : qDiv(a, B);
    if (ans.d > (B.d > 1 ? 8 : 1) || Math.abs(qValue(ans)) > 60) return null;
    const what = { sum: "a+b", product: "ab", ratio: "\\dfrac{a}{b}" }[ask];
    const work = {
      sum: `${qTex(a)}+${B.n < 0 ? `(${qTex(B)})` : qTex(B)}`,
      product: `${qTex(a)}\\times ${B.n < 0 ? `(${qTex(B)})` : qTex(B)}`,
      ratio: `${qTex(a)}\\div ${B.n < 0 ? `(${qTex(B)})` : qTex(B)}`,
    }[ask];
    return {
      content: `함수 $f(x)=${cases([
        [`\\dfrac{${top}}{${under}}`, `x\\ne ${c}`],
        [at, `x=${c}`],
      ])}$가 $x=${c}$에서 연속일 때, $${what}$의 값을 구하시오. (단, $a$, $b$는 상수이다.)`,
      answer: qAnswer(ans),
      solution: [
        `$f(x)$가 $x=${c}$에서 연속이므로 $${lim("x", c, "f(x)")}=f(${c})=${at}$이다.`,
        ...lines,
        `따라서 $${what}=${work}=${qTex(ans)}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c, A, bn: B.n, bd: B.d },
    };
  });
}

// ───────────────────────────── CA-033 주기가 있는 구간별 함수 ─────────────────────────────

function periodicContinuous(rng: Rng): GapBody {
  return attempt(() => {
    const P = randInt(rng, 4, 7);
    const c = randInt(rng, 1, P - 2);
    const m = pickOne(rng, [1, 1, 1, 2, -1]);
    const n = randInt(rng, -2, 5);
    const line = polyTex([n, m]);
    const end = m * c + n;
    const shifted = rng() < 0.65;
    const half = rng() < 0.25;
    const r = half ? randInt(rng, c, P - 1) + 0.5 : randInt(rng, c + 1, P - 1);
    if (r <= c || r >= P) return null;
    const turns = pickOne(rng, [-3, -2, 3, 4, 5, 6, 7, 8]);
    const R = q(r * 2, 2);
    const N = qAdd(R, q(turns * P));
    let a: Q;
    let b: Q;
    let curve: string;
    let value: Q;
    let solve: string[];
    const e = randInt(rng, c, P);
    if (shifted) {
      const [u, w] = [(c - e) ** 2, (P - e) ** 2];
      if (u === w) return null;
      a = q(n - end, w - u);
      b = qSub(q(n), qMul(a, q(w)));
      curve = `a(${factorTex(e)})^{2}+b`;
      const d = qSub(R, q(e));
      value = qAdd(qMul(a, qMul(d, d)), b);
      const row = (k: number) =>
        linTex([
          [k, "a"],
          [1, "b"],
        ]);
      solve = [
        `$x=${c}$에서 연속이므로 $${row(u)}=${end}$ ……㉠`,
        `$f(0)=f(${P})$이므로 $${row(w)}=${n}$ ……㉡`,
      ];
    } else {
      a = q(n - end - (P * P - c * c), P - c);
      b = qSub(q(n - P * P), qMul(a, q(P)));
      curve = "x^{2}+ax+b";
      value = qAdd(qMul(R, R), qAdd(qMul(a, R), b));
      const row = (k: number) =>
        linTex(
          [
            [k, "a"],
            [1, "b"],
          ],
          k * k,
        );
      solve = [
        `$x=${c}$에서 연속이므로 $${row(c)}=${end}$ ……㉠`,
        `$f(0)=f(${P})$이므로 $${row(P)}=${n}$ ……㉡`,
      ];
    }
    if (a.d > 4 || b.d > 4 || value.d > 4 || value.n === 0) return null;
    if (a.n === 0 || b.n === 0) return null;
    if (Math.abs(qValue(a)) > 20 || Math.abs(qValue(b)) > 60) return null;
    if (Math.abs(qValue(value)) > 40) return null;
    const nt = qTex(N);
    const rt = qTex(R);
    return {
      content: `닫힌구간 $[0, ${P}]$에서 $f(x)=${cases([
        [line, `0\\le x\\le ${c}`],
        [curve, `${c}<x\\le ${P}`],
      ])}$로 정의되고, 모든 실수 $x$에 대하여 $f(x+${P})=f(x)$를 만족시키는 함수 $f(x)$가 실수 전체의 집합에서 연속일 때, $f\\left(${nt}\\right)$의 값을 구하시오. (단, $a$, $b$는 상수이다.)`.replace(
        /\\left\((-?\d+)\\right\)/,
        "($1)",
      ),
      answer: qAnswer(value),
      solution: [
        ...solve,
        `㉠, ㉡에서 $a=${qTex(a)}$, $b=${qTex(b)}$이다.`,
        `$${nt}=${P}\\times ${paren(turns)}+${rt}$이고 $f(x+${P})=f(x)$이므로 구하는 값은 $x=${rt}$에서의 함숫값과 같다.`,
        `$${c}<${rt}\\le ${P}$이므로 $${substTex(shifted, a, b, R, e)}=${qTex(value)}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { P, c, turns },
    };
  });
}

const signedQ = (x: Q): string => (x.n < 0 ? qTex(x) : `+${qTex(x)}`);
const parenQ = (x: Q): string =>
  x.d > 1 ? `\\left(${qTex(x)}\\right)` : paren(x.n);
/** 마지막 대입 줄의 식 — `-\dfrac{3}{4}\times 1^{2}+5` */
function substTex(shifted: boolean, a: Q, b: Q, x: Q, e: number): string {
  if (!shifted)
    return `${parenQ(x)}^{2}${a.n < 0 ? "" : "+"}${qTex(a)}\\times ${qTex(x)}${signedQ(b)}`;
  const d = qSub(x, q(e));
  return d.n === 0 ? `b` : `${qTex(a)}\\times ${parenQ(d)}^{2}${signedQ(b)}`;
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_CALCULUS_2: HighTypeEntry[] = [
  gapEntry(
    미적,
    "정적분의 계산과 성질",
    "CA-008",
    "다항함수의 정적분 계산",
    definiteIntegral,
  ),
  gapEntry(
    미적,
    "부정적분의 계산",
    "CA-010",
    "도함수와 한 함숫값으로 다른 함숫값 구하기",
    valueFromDerivative,
  ),
  gapEntry(
    미적,
    "부정적분의 계산",
    "CA-028",
    "함수와 부정적분의 관계식에서 함수 구하기",
    antiderivativeRelation,
  ),
  gapEntry(
    미적,
    "정적분으로 정의된 함수",
    "CA-029",
    "정적분으로 정의된 함수의 극한",
    integralLimit,
  ),
  gapEntry(
    미적,
    "정적분의 여러 계산",
    "CA-038",
    "절댓값이 있는 이차식의 정적분",
    absoluteIntegral,
  ),
  gapEntry(
    미적,
    "부정적분의 계산",
    "CA-039",
    "접선의 기울기와 한 점으로 곡선 구하기",
    curveFromSlope,
  ),
  gapEntry(
    미적,
    "부정적분의 계산",
    "CA-046",
    "구간별 도함수와 연속으로 함숫값 구하기",
    piecewiseDerivative,
  ),
  gapEntry(
    미적,
    "속도와 가속도",
    "CA-004",
    "위치의 식으로 속도와 가속도 구하기",
    velocityAcceleration,
  ),
  gapEntry(
    미적,
    "도함수의 부등식에서의 활용",
    "CA-013",
    "항상 성립하는 사차부등식의 상수의 최댓값",
    quarticAlways,
  ),
  gapEntry(
    미적,
    "도함수의 방정식에서의 활용",
    "CA-035",
    "삼차방정식이 세 실근을 가질 정수 개수",
    threeRootsCount,
  ),
  gapEntry(
    미적,
    "도함수의 부등식에서의 활용",
    "CA-036",
    "두 함수의 부등식이 늘 성립할 상수",
    twoFunctions,
  ),
  gapEntry(미적, "미분계수", "CA-002", "이차함수의 평균변화율", averageRate),
  gapEntry(
    미적,
    "도함수와 미분법(1)",
    "CA-005",
    "함수의 덧셈 관계식과 미분계수",
    additiveRelation,
  ),
  gapEntry(
    미적,
    "도함수와 미분법(2)",
    "CA-017",
    "구간별 함수의 미분가능 조건으로 상수 구하기",
    differentiableConstants,
  ),
  gapEntry(
    미적,
    "함수의 연속",
    "CA-018",
    "분수·무리식 함수의 연속 조건으로 상수 구하기",
    removablePoint,
  ),
  gapEntry(
    미적,
    "함수의 연속",
    "CA-033",
    "주기가 있는 구간별 함수의 연속과 함숫값",
    periodicContinuous,
  ),
];
