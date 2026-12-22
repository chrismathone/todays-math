/** 중학 보강 2차 갈래 A — 중1·중2 수와 식 · 방정식 · 함수 · 확률 22유형 (2026-12-22). */
import { eul, eun, ga, gwa } from "../../high/josa";
import {
  gcd,
  q,
  qAdd,
  qDiv,
  qMul,
  qSub,
  qTex,
  qValue,
  type Q,
} from "../../high/numbers";
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { M } from "../chooseShared";
import { attempt, pickDistinct, shuffle } from "../m1Shared";
import { euroRo } from "../m2Josa";
import type { TypeEntry } from "../types";
import { midGapEntry, type MidGapBody } from "./shared";

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
const range = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
const total = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
const nonzero = (rng: Rng, lo: number, hi: number) =>
  pick(
    rng,
    range(lo, hi).filter((v) => v !== 0),
  );
/** 곱셈 · 뺄셈 뒤에 오는 음수는 괄호로 싼다. */
const wrap = (t: string) => (t.startsWith("-") ? `\\left(${t}\\right)` : t);
const times = (ts: readonly string[]) =>
  ts.map((t, i) => (i === 0 ? t : wrap(t))).join("\\times ");
const pw = (b: number | string, e: number) =>
  e === 1 ? `${b}` : `${b}^{${e}}`;
const list = (xs: readonly (number | string)[]) =>
  xs.map((x) => M(x)).join(", ");
const cm = (n: number | string) => `${n}\\,\\mathrm{cm}`;

type Term = readonly [Q | number, string];
/** 항을 차례대로 이은 식 — 0 인 항은 빼고 계수 1 은 안 쓴다. */
function expr(...terms: readonly Term[]): string {
  let out = "";
  for (const [k, sym] of terms) {
    const c = typeof k === "number" ? q(k) : k;
    if (c.n === 0) continue;
    const abs = q(Math.abs(c.n), c.d);
    const unit = abs.n === 1 && abs.d === 1 && sym !== "";
    out += `${c.n < 0 ? "-" : out ? "+" : ""}${unit ? "" : qTex(abs)}${sym}`;
  }
  return out || "0";
}
/** `a+b` 꼴에 두 값을 넣은 셈 — `8+\left(-3\right)`. */
const put = (a: string, op: string, b: string) => `${a}${op}${wrap(b)}`;

/** 소인수분해 — `[[2, 4], [3, 2]]`. */
function factors(n: number): [number, number][] {
  const out: [number, number][] = [];
  let rest = n;
  for (let p = 2; rest > 1; p += 1) {
    let e = 0;
    while (rest % p === 0) {
      rest /= p;
      e += 1;
    }
    if (e) out.push([p, e]);
  }
  return out;
}
const factorTex = (n: number) =>
  factors(n)
    .map(([p, e]) => pw(p, e))
    .join("\\times ");

// ── M1-005 네 점의 사각형 넓이 ─────────────────────────────────────────

type Pt = readonly [number, number];
const ptTex = (name: string, [x, y]: Pt) => M(`${name}(${x},\\,${y})`);

function quadArea(rng: Rng): MidGapBody {
  const four = (ps: readonly Pt[]) =>
    ps.map((p, i) => ptTex("ABCD"[i]!, p)).join(", ");
  const ask = (ps: readonly Pt[]) =>
    `좌표평면 위의 네 점 ${four(ps)}${eul(String(ps[3]![1]))} 꼭짓점으로 하는 사각형 $ABCD$의 넓이를 구하시오.`;
  const facts = (ps: readonly Pt[]) =>
    Object.fromEntries(
      ps.flatMap(([x, y], i) => [
        [`x${i}`, x],
        [`y${i}`, y],
      ]),
    );
  if (rng() < 0.4)
    return attempt(300, () => {
      const [t1, t2, b1, b2] = [
        intBetween(rng, -5, 1),
        intBetween(rng, 0, 5),
        intBetween(rng, -5, 1),
        intBetween(rng, 0, 5),
      ];
      const [hi, lo] = [intBetween(rng, 1, 5), intBetween(rng, -5, -1)];
      const top = t2 - t1;
      const bottom = b2 - b1;
      if (top < 2 || bottom < 2 || top === bottom || hi - lo < 4) return null;
      if (t1 === 0 || b1 === 0) return null; // 해설에 `3-0` 이 나온다
      const upright = rng() < 0.5;
      const turn = ([x, y]: Pt): Pt => (upright ? [x, y] : [y, x]);
      const raw = [
        [t1, hi],
        [b1, lo],
        [b2, lo],
        [t2, hi],
      ] as const;
      const ps = upright
        ? raw.map(turn)
        : [raw[0], raw[3], raw[2], raw[1]].map(turn);
      const area = q((top + bottom) * (hi - lo), 2);
      const side = upright ? ["AD", "BC"] : ["AB", "CD"];
      const [s1, s2] = side.map((s) => `\\overline{${s}}`);
      const axis = upright ? "x" : "y";
      return {
        content: ask(ps),
        answer: M(qTex(area)),
        solution: [
          `${M(s1!)}${gwa("D")} ${M(s2!)}${eun(side[1]!.slice(-1))} 모두 $${axis}$축에 평행하므로 사각형 $ABCD$는 사다리꼴이다.`,
          `두 밑변의 길이는 ${M(`${s1}=${put(String(t2), "-", String(t1))}=${top}`)}, ${M(`${s2}=${put(String(b2), "-", String(b1))}=${bottom}`)}이다.`,
          `높이는 ${M(`${put(String(hi), "-", String(lo))}=${hi - lo}`)}이다.`,
          `따라서 넓이는 ${M(`\\dfrac{1}{2}\\times (${top}+${bottom})\\times ${hi - lo}=${qTex(area)}`)}이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: facts(ps),
      };
    });
  return attempt(400, () => {
    const L = intBetween(rng, -5, -1);
    const R = intBetween(rng, 1, 5);
    const B = intBetween(rng, -5, -1);
    const T = intBetween(rng, 1, 5);
    const [w, h] = [R - L, T - B];
    if (w < 5 || h < 5 || w === h) return null;
    const corner = rng() < 0.4;
    const a: Pt = [corner ? R : intBetween(rng, L + 1, R - 1), T];
    const b: Pt = [L, intBetween(rng, B + 1, T - 1)];
    const c: Pt = [intBetween(rng, L + 1, R - 1), B];
    const d: Pt = [R, corner ? B : intBetween(rng, B + 1, T - 1)];
    // 마주 보는 두 점이 같은 줄에 서면 대각선 하나로 바로 풀린다.
    if (!corner && (a[0] === c[0] || b[1] === d[1])) return null;
    const cuts = [
      [a[0] - L, T - b[1]],
      [c[0] - L, b[1] - B],
      ...(corner
        ? [[R - c[0], 0]]
        : [
            [R - c[0], d[1] - B],
            [R - a[0], T - d[1]],
          ]),
    ].filter(([x, y]) => x! * y! > 0) as [number, number][];
    const cut = total(cuts.map(([x, y]) => x * y));
    const area = q(2 * w * h - cut, 2);
    const ps = [a, b, c, d];
    return {
      content: ask(ps),
      answer: M(qTex(area)),
      solution: [
        `네 점을 지나고 각 변이 좌표축에 평행한 직사각형을 그리면 가로의 길이는 ${M(`${put(String(R), "-", String(L))}=${w}`)}, 세로의 길이는 ${M(`${put(String(T), "-", String(B))}=${h}`)}이다.`,
        `이 직사각형의 넓이는 ${M(`${w}\\times ${h}=${w * h}`)}이다.`,
        `사각형 $ABCD$의 바깥쪽에 남는 직각삼각형 $${cuts.length}$개의 넓이의 합은 ${M(`${cuts.map(([x, y]) => `\\dfrac{1}{2}\\times ${x}\\times ${y}`).join("+")}=${qTex(q(cut, 2))}`)}이다.`,
        `따라서 사각형 $ABCD$의 넓이는 ${M(`${w * h}-${qTex(q(cut, 2))}=${qTex(area)}`)}이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: facts(ps),
    };
  });
}

// ── M1-018 세 수를 뽑아 곱한 최댓값과 최솟값 ────────────────────────────

const MAGNITUDES = [
  q(2),
  q(3),
  q(4),
  q(5),
  q(6),
  q(8),
  q(1, 2),
  q(1, 3),
  q(2, 3),
  q(3, 4),
  q(3, 2),
  q(5, 2),
  q(4, 3),
  q(5, 3),
  q(5, 6),
  q(2, 5),
  q(7, 2),
];

function threeProduct(rng: Rng): MidGapBody {
  return attempt(4000, () => {
    const [neg, pos] = pick(rng, [
      [2, 2],
      [3, 1],
      [3, 2],
      [2, 3],
    ] as const);
    const mags = pickDistinct(rng, MAGNITUDES, neg + pos);
    if (mags.filter((m) => m.d > 1).length < 2) return null;
    const big = (xs: Q[]) => [...xs].sort((a, b) => qValue(b) - qValue(a));
    const negs = big(mags.slice(0, neg));
    const poss = big(mags.slice(neg));
    /** 음수 k 개와 양수 3−k 개를 절댓값이 큰 것부터. */
    const best = (k: number) => {
      if (k > neg || 3 - k > pos) return null;
      const chosen = [
        ...negs.slice(0, k).map((m) => q(-m.n, m.d)),
        ...poss.slice(0, 3 - k),
      ];
      return {
        k,
        tex: times(chosen.map(qTex)),
        v: chosen.reduce(qMul, q(1)),
      };
    };
    const plus = [best(2), best(0)].filter((x) => x !== null);
    const minus = [best(1), best(3)].filter((x) => x !== null);
    const order = (xs: typeof plus) =>
      [...xs].sort((x, y) => Math.abs(qValue(y.v)) - Math.abs(qValue(x.v)));
    const [max, max2] = order(plus);
    const [min, min2] = order(minus);
    if (!max || !min) return null;
    if (max2 && qValue(max2.v) === qValue(max.v)) return null;
    if (min2 && qValue(min2.v) === qValue(min.v)) return null;
    const minusAsk = rng() < 0.4;
    const ans = minusAsk ? qSub(max.v, min.v) : qAdd(max.v, min.v);
    if (
      ans.n === 0 ||
      [max.v, min.v, ans].some((v) => v.d > 6 || Math.abs(qValue(v)) > 80)
    )
      return null;
    const shown = shuffle(rng, [
      ...negs.map((m) => qTex(q(-m.n, m.d))),
      ...poss.map(qTex),
    ]);
    const how = (x: { k: number }) =>
      x.k === 0
        ? "양수 $3$개"
        : x.k === 3
          ? "음수 $3$개"
          : `음수 $${x.k}$개와 양수 $${3 - x.k}$개`;
    const line = (
      name: string,
      sign: string,
      top: { k: number; tex: string; v: Q },
      other?: { k: number; tex: string; v: Q },
    ) =>
      other
        ? `곱이 ${sign}가 되게 절댓값이 큰 수부터 뽑으면 ${how(top)}일 때 ${M(`${top.tex}=${qTex(top.v)}`)}, ${how(other)}일 때 ${M(`${other.tex}=${qTex(other.v)}`)}이므로 ${M(`${name}=${qTex(top.v)}`)}이다.`
        : `곱이 ${sign}가 되려면 ${how(top)}를 뽑아야 하고, 절댓값이 큰 수부터 뽑으면 ${M(`${name}=${top.tex}=${qTex(top.v)}`)}이다.`;
    const op = minusAsk ? "-" : "+";
    return {
      content: `${neg + pos === 4 ? "네" : "다섯"} 유리수 ${list(shown)} 중에서 서로 다른 세 수를 뽑아 곱한 값 중 가장 큰 값을 $a$, 가장 작은 값을 $b$라 할 때, ${M(`a${op}b`)}의 값을 구하시오.`,
      answer: M(qTex(ans)),
      solution: [
        "세 수의 곱은 음수가 $0$개 또는 $2$개이면 양수이고, $1$개 또는 $3$개이면 음수이다.",
        line("a", "양수", max, max2),
        line("b", "음수", min, min2),
        `따라서 ${M(`a${op}b=${put(qTex(max.v), op, qTex(min.v))}=${qTex(ans)}`)}이다.`,
      ].join("\n"),
      difficulty: neg + pos === 4 ? "심화하" : "심화중",
      facts: { neg, pos, an: ans.n, ad: ans.d },
    };
  });
}

// ── M1-023 차수 · 계수 · 상수항 ─────────────────────────────────────────

function polyParts(rng: Rng): MidGapBody {
  return attempt(300, () => {
    const cubic = rng() < 0.35;
    const c3 = cubic ? nonzero(rng, -5, 5) : 0;
    const c2 = cubic && rng() < 0.4 ? 0 : nonzero(rng, -9, 9);
    const c1 = nonzero(rng, -9, 9);
    const c0 = nonzero(rng, -9, 9);
    const syms = ["", "x", "x^{2}", "x^{3}"];
    const coefs: Q[] = [q(c0), q(c1), q(c2), q(c3)];
    // 최고차항의 계수를 묻지 않을 때는 분수로도 둔다.
    const lead = cubic ? 3 : 2;
    const fraction = rng() < 0.35;
    if (fraction) coefs[lead] = q(pick(rng, [-1, 1]), pick(rng, [2, 3, 4]));
    const degrees = [3, 2, 1, 0].filter((k) => coefs[k]!.n !== 0);
    const shown = rng() < 0.5 ? degrees : shuffle(rng, degrees);
    const termTex = (k: number) => {
      const c = coefs[k]!;
      return c.d === 1
        ? expr([c, syms[k]!])
        : `${c.n < 0 ? "-" : ""}\\dfrac{${syms[k]}}{${c.d}}`;
    };
    const tex = shown.reduce((s, k) => {
      const t = termTex(k);
      return s && !t.startsWith("-") ? `${s}+${t}` : s + t;
    }, "");
    type Part = { name: string; v: number; why: string };
    const degree: Part = {
      name: "다항식의 차수",
      v: lead,
      why: `차수가 가장 큰 항은 ${M(termTex(lead))}이므로 다항식의 차수는 $${lead}$이다.`,
    };
    const count: Part = {
      name: "항의 개수",
      v: degrees.length,
      why: `항은 ${list(shown.map(termTex))}의 $${degrees.length}$개이다.`,
    };
    const coef = (k: number): Part => ({
      name: `$${syms[k]}$의 계수`,
      v: coefs[k]!.n,
      why: `${M(termTex(k))}에서 $${syms[k]}$의 계수는 $${coefs[k]!.n}$이다.`,
    });
    const constant: Part = {
      name: "상수항",
      v: c0,
      why: `상수항은 문자 없이 수만 있는 항이므로 $${c0}$이다.`,
    };
    const askable = [2, 1].filter(
      (k) => coefs[k]!.n !== 0 && coefs[k]!.d === 1,
    );
    const parts = shuffle(rng, [
      rng() < 0.6 ? degree : count,
      coef(pick(rng, askable)),
      constant,
    ]);
    const minus = rng() < 0.35;
    const [a, b, c] = parts.map((p) => p.v) as [number, number, number];
    const ans = minus ? a + b - c : a + b + c;
    if (ans === 0 || new Set([a, b, c]).size < 3) return null;
    return {
      content: `다항식 ${M(tex)}에서 ${parts.map((p, i) => `${p.name}${p.name === "상수항" ? "을" : "를"} $${"abc"[i]}$`).join(", ")}라 할 때, ${M(`a+b${minus ? "-" : "+"}c`)}의 값을 구하시오.`,
      answer: M(ans),
      solution: [
        ...parts.map((p) => p.why),
        `따라서 ${M(`a=${a}`)}, ${M(`b=${b}`)}, ${M(`c=${c}`)}이므로 ${M(`a+b${minus ? "-" : "+"}c=${put(put(String(a), "+", String(b)), minus ? "-" : "+", String(c))}=${ans}`)}이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { a, b, c },
    };
  });
}

// ── M1-024 소인수분해 꼴의 지수와 소인수 ────────────────────────────────

function primeForm(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const [p, r] = pick(rng, [
      [2, 3],
      [2, 3],
      [2, 5],
      [3, 5],
      [2, 7],
    ] as const);
    const a = intBetween(rng, 1, 6);
    const b = intBetween(rng, 1, 4);
    const c = pick(rng, [5, 7, 11, 13, 17, 19]);
    const n = p ** a * r ** b * c;
    if (c <= r || a === b || n > 2500 || n < 80) return null;
    const [ka, kb, kc] = pick(rng, [
      [1, 1, 1],
      [1, 1, 1],
      [2, 1, 1],
      [1, 2, 1],
      [-1, 1, 1],
    ] as const);
    const ans = ka * a + kb * b + kc * c;
    const goal = ka === -1 ? "b+c-a" : expr([ka, "a"], [kb, "b"], [kc, "c"]);
    const steps: string[] = [];
    let rest = n;
    for (const f of [p, r])
      while (rest % f === 0) {
        steps.push(String(f));
        rest /= f;
      }
    const values =
      ka === -1
        ? `${b}+${c}-${a}`
        : `${ka === 2 ? `2\\times ${a}` : a}+${kb === 2 ? `2\\times ${b}` : b}+${c}`;
    return {
      content: `$${n}$${eul(String(n))} 소인수분해하면 ${M(`${p}^{a}\\times ${r}^{b}\\times c`)}일 때, ${M(goal)}의 값을 구하시오. (단, $a$, $b$는 자연수이고 $c$는 $${p}$, $${r}$${gwa(String(r))} 다른 소수이다.)`,
      answer: M(ans),
      solution: [
        `$${n}$${eul(String(n))} $${p}$${gwa(String(p))} $${r}$${euroRo(r)} 더 이상 나누어떨어지지 않을 때까지 나누면 $${n}=${steps.join("\\times ")}\\times ${rest}$이다.`,
        `같은 소인수의 곱을 거듭제곱으로 나타내면 ${M(`${n}=${pw(p, a)}\\times ${pw(r, b)}\\times ${c}`)}이다.`,
        `$${p}$의 지수에서 $a=${a}$, $${r}$의 지수에서 $b=${b}$이고, 남은 소인수에서 $c=${c}$이다.`,
        `따라서 ${M(`${goal}=${values}=${ans}`)}이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { n, a, b, c },
    };
  });
}

// ── M1-031 반비례 그래프 위 정수 좌표 점의 개수 ─────────────────────────

/** 약수의 개수(3 · 4 · 5 · 6 · 8 · 9 · 10 · 12)로 묶은 수 — 답이 한 값에 몰리지 않게 묶음부터 고른다. */
const BY_DIVISORS = [
  [9, 25, 49],
  [6, 8, 10, 14, 15, 21, 27, 35],
  [16, 81],
  [12, 18, 20, 28, 32, 45, 50],
  [24, 30, 40, 42, 54, 56],
  [36, 100],
  [48, 80],
  [60, 72],
];

function latticeCount(rng: Rng): MidGapBody {
  const group = pick(rng, BY_DIVISORS);
  return attempt(2000, () => {
    const k = pick(rng, group);
    const a = rng() < 0.55 ? -k : k;
    const half = rng() < 0.35;
    const p = half
      ? q(pick(rng, [-1, 1]) * intBetween(rng, 3, 12))
      : q(nonzero(rng, -12, 12));
    const r = qDiv(q(a), p);
    if (half ? r.d !== 2 && r.d !== 3 : r.d !== 1) return null;
    if (Math.abs(p.n) < 2 || Math.abs(r.n) < 2) return null;
    const divs = range(1, k).filter((d) => k % d === 0);
    const count = 2 * divs.length;
    const [x, y] = half && rng() < 0.5 ? [r, p] : [p, r];
    const eq = a < 0 ? `y=-\\dfrac{${k}}{x}` : `y=\\dfrac{${k}}{x}`;
    const inside = `${qTex(x)},\\,${qTex(y)}`;
    const point = half ? `\\left(${inside}\\right)` : `(${inside})`;
    return {
      content: `반비례 관계 $y=\\dfrac{a}{x}$의 그래프가 지나는 한 점의 좌표가 ${M(point)}일 때, 이 그래프 위의 점 중에서 $x$좌표와 $y$좌표가 모두 정수인 점의 개수를 구하시오. (단, $a$는 상수)`,
      answer: M(count),
      solution: [
        `$y=\\dfrac{a}{x}$에서 $a=xy$이므로 ${M(`a=${times([qTex(x), qTex(y)])}=${a}`)}이고, 그래프의 식은 $${eq}$이다.`,
        `$x$좌표가 정수일 때 $y$좌표도 정수이려면 $x$좌표의 절댓값이 $${k}$의 약수이어야 한다.`,
        `$${k}$의 약수는 ${list(divs)}의 $${divs.length}$개이다.`,
        "$x$좌표는 이 수들과 이 수들에 음의 부호를 붙인 수가 모두 될 수 있다.",
        `따라서 구하는 점의 개수는 ${M(`${divs.length}\\times 2=${count}`)}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, count },
    };
  });
}

// ── M1-033 · 051 · 052 해의 조건과 자연수 상수 ──────────────────────────

function negativeRoot(rng: Rng): MidGapBody {
  return attempt(2000, () => {
    const r = intBetween(rng, 2, 6);
    const n = intBetween(rng, 1, 5);
    const p = intBetween(rng, 1, 4);
    const k = pick(rng, [1, 1, 2, 3]);
    const c = intBetween(rng, 2, 14);
    if (gcd(n, r) !== 1 || n >= 2 * r) return null;
    const D = p * r - n;
    if (D < 1) return null;
    // D x = nk·a − rc
    const good = range(1, 80).filter((a) => {
      const top = n * k * a - r * c;
      return top < 0 && top % D === 0;
    });
    if (good.length < 2 || good.length > 6) return null;
    const g = gcd(gcd(D, n * k), r * c);
    const [d, u, w] = [D / g, (n * k) / g, (r * c) / g];
    const top = expr([u, "a"], [-w, ""]);
    const xs = good.map((a) => (u * a - w) / d);
    const inner = expr([1, "x"], [k, "a"]);
    const eq = `${expr([p, "x"])}-\\dfrac{${n}}{${r}}(${inner})=-${c}`;
    const cleared = `${expr([p * r, "x"])}-${n === 1 ? "" : n}(${inner})=-${r * c}`;
    return {
      content: `$x$에 대한 일차방정식 $${eq}$의 해가 음의 정수가 되도록 하는 모든 자연수 $a$의 값의 합을 구하시오.`,
      answer: M(total(good)),
      solution: [
        `양변에 $${r}$${eul(String(r))} 곱하면 $${cleared}$이다.`,
        `괄호를 풀어 정리하면 ${M(`${expr([D, "x"])}=${expr([n * k, "a"], [-r * c, ""])}`)}이므로 ${M(`x=${d === 1 ? top : `\\dfrac{${top}}{${d}}`}`)}이다.`,
        d === 1
          ? `$x$가 음의 정수이려면 $${top}<0$이어야 한다.`
          : `$x$가 음의 정수이려면 $${top}$${ga(top)} 음수이면서 $${d}$의 배수이어야 한다.`,
        `$a$는 자연수이므로 ${M(`a=${good.join(",\\,")}`)}이고, 이때 해는 차례로 ${M(`x=${xs.join(",\\,")}`)}이다.`,
        `따라서 구하는 합은 ${M(`${good.join("+")}=${total(good)}`)}이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, n, r, k, c },
    };
  });
}

function bracketNatural(rng: Rng): MidGapBody {
  const whole = rng() < 0.5;
  return attempt(2000, () => {
    const [m, mt] = whole
      ? [q(intBetween(rng, 2, 8)), ""]
      : pick(rng, [
          [q(1, 2), "0.5"],
          [q(1, 2), ""],
          [q(3, 2), "1.5"],
          [q(1, 3), ""],
          [q(2, 3), ""],
          [q(1, 4), ""],
          [q(3, 4), ""],
        ] as [Q, string][]);
    const n = intBetween(rng, 2, 9);
    const c = intBetween(rng, 7, 50);
    const xs = range(1, 25).filter((x) => c - n * x > 0);
    const ks = xs.map((x) => qMul(m, q(c - n * x)));
    const good = ks.filter((k) => k.d === 1).map((k) => k.n);
    if (xs.length > 6 || good.length < 2 || c % n === 0) return null;
    if (!whole && good.length === ks.length) return null;
    if (Math.max(...good) > 150) return null;
    const eq = `${mt || qTex(m)}(${expr([c, ""], [-n, "x"])})=k`;
    return {
      content: `$x$에 대한 일차방정식 $${eq}$의 해가 자연수가 되도록 하는 모든 자연수 $k$의 값의 합을 구하시오.`,
      answer: M(total(good)),
      solution: [
        `$k$는 자연수이므로 ${M(`${c}-${n}x>0`)}이어야 하고, 이를 만족하는 자연수 $x$는 ${list(xs)}이다.`,
        `$x=${xs.join(",\\,")}$${eul(String(xs.at(-1)))} 차례로 대입하면 ${M(`k=${ks.map(qTex).join(",\\,")}`)}이다.`,
        good.length === ks.length
          ? `이 값은 모두 자연수이므로 $k$의 값은 ${list(good)}이다.`
          : `이 중에서 자연수인 $k$의 값은 ${list(good)}이다.`,
        `따라서 구하는 합은 ${M(`${good.join("+")}=${total(good)}`)}이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { mn: m.n, md: m.d, n, c },
    };
  });
}

function constantNatural(rng: Rng): MidGapBody {
  const body = (
    eq: string,
    moved: string[],
    u: number,
    c: number,
    D: number,
    level: MidGapBody["difficulty"],
  ): MidGapBody | null => {
    // D x = c − u a
    const good = range(1, 60).filter(
      (a) => c - u * a > 0 && (c - u * a) % D === 0,
    );
    if (good.length < 2 || good.length > 6) return null;
    const top = expr([c, ""], [-u, "a"]);
    return {
      content: `$x$에 대한 일차방정식 $${eq}$의 해가 자연수가 되도록 하는 모든 자연수 $a$의 값의 합을 구하시오.`,
      answer: M(total(good)),
      solution: [
        ...moved,
        `${M(`x=\\dfrac{${top}}{${D}}`)}${ga(top)} 자연수이려면 $${top}$${ga(top)} $${D}$의 배수인 자연수이어야 한다.`,
        `$a$는 자연수이므로 ${M(`${top}=${good.map((a) => c - u * a).join(",\\,")}`)}에서 ${M(`a=${good.join(",\\,")}`)}이다.`,
        `따라서 구하는 합은 ${M(`${good.join("+")}=${total(good)}`)}이다.`,
      ].join("\n"),
      difficulty: level,
      facts: { u, c, D },
    };
  };
  return attempt(600, () => {
    if (rng() < 0.4) {
      const D = intBetween(rng, 3, 8);
      const c = intBetween(rng, 11, 35);
      const line = `$a$를 우변으로 이항하면 ${M(`${D}x=${c}-a`)}이다.`;
      return body(`${D}x+a=${c}`, [line], 1, c, D, "응용");
    }
    const p = intBetween(rng, 1, 3);
    const u = intBetween(rng, 2, 4);
    const r = intBetween(rng, 1, 5);
    const c = intBetween(rng, 9, 30);
    const D = u + r - p;
    if (D < 2 || p === r || p === u || gcd(gcd(u, D), c) > 1) return null;
    const lhs = expr([p, "x"]);
    return body(
      `${lhs}-${u}(x+a)=${expr([r, "x"])}-${c}`,
      [
        `괄호를 풀면 ${M(`${lhs}-${u}x-${u}a=${expr([r, "x"])}-${c}`)}이다.`,
        `$x$를 포함한 항을 우변으로, 나머지 항을 좌변으로 이항하여 정리하면 ${M(`${c}-${u}a=${D}x`)}이다.`,
      ],
      u,
      c,
      D,
      "심화하",
    );
  });
}

// ── M1-038 각 변에 놓인 세 수의 곱이 같은 그림 ──────────────────────────

type Spec = Record<string, unknown>;
const RING = 29;

/** 다각형의 꼭짓점과 변의 한가운데에 동그라미를 놓고 그 안에 수를 적는다. */
function ringSpec(corners: readonly Pt[], at: string[], mid: string[]): Spec {
  const points: Spec = {};
  const circles: Spec = {};
  const segments: Spec = {};
  const labels: Spec = {};
  const ring = (name: string, [x, y]: Pt, text: string) => {
    points[name] = [x, y];
    circles[`c${name}`] = { center: name, radius: RING, stroke_width: 1.2 };
    labels[name] = { text: `$${text}$`, dx: 0, dy: 0 };
  };
  const round = (v: number) => Math.round(v * 1e3) / 1e3;
  corners.forEach((p, i) => {
    const next = corners[(i + 1) % corners.length]!;
    const m: Pt = [(p[0] + next[0]) / 2, (p[1] + next[1]) / 2];
    ring(`V${i}`, p, at[i]!);
    ring(`M${i}`, m, mid[i]!);
    for (const [k, from, to] of [
      ["a", p, m],
      ["b", m, next],
    ] as const) {
      const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const [ux, uy] = [(to[0] - from[0]) / len, (to[1] - from[1]) / len];
      points[`S${i}${k}`] = [
        round(from[0] + ux * RING),
        round(from[1] + uy * RING),
      ];
      points[`E${i}${k}`] = [
        round(to[0] - ux * RING),
        round(to[1] - uy * RING),
      ];
      segments[`s${i}${k}`] = [`S${i}${k}`, `E${i}${k}`];
    }
  });
  return { version: 2, points, circles, segments, labels };
}

function equalProducts(rng: Rng): MidGapBody {
  const pool = [
    ...[2, 3, 4, 5, 6].flatMap((n) => [q(n), q(-n)]),
    ...[2, 3, 4].flatMap((d) =>
      [1, 2, 3, 5]
        .filter((n) => gcd(n, d) === 1)
        .flatMap((n) => [q(n, d), q(-n, d)]),
    ),
  ];
  const ok = (v: Q) =>
    v.d <= 6 &&
    Math.abs(v.n) <= 15 &&
    Math.abs(qValue(v)) <= 12 &&
    Math.abs(qValue(v)) !== 1;
  return attempt(20000, () => {
    const square = rng() < 0.5;
    const size = square ? 4 : 3;
    const corner = pickDistinct(rng, pool, size);
    const P = q(pick(rng, [-1, 1]) * pick(rng, [6, 8, 10, 12, 15, 18, 20, 24]));
    const mid = corner.map((v, i) => qDiv(P, qMul(v, corner[(i + 1) % size]!)));
    const all = [...corner, ...mid];
    if (!all.every(ok) || new Set(all.map(qTex)).size < all.length) return null;
    if (all.filter((v) => v.d > 1).length < 2) return null;
    if (all.filter((v) => v.d > 1).length > 4) return null;
    // 변 0 은 세 수를 다 준다. 나머지 변은 하나씩 모르게 하고, 마지막에 푸는 변이 c 다.
    const at = corner.map(qTex);
    const mt = mid.map(qTex);
    const side = (i: number) =>
      [corner[i]!, mid[i]!, corner[(i + 1) % size]!] as const;
    const steps: string[] = [];
    const solve = (name: string, i: number, hide: 0 | 1 | 2, v: Q) => {
      const rest = side(i)
        .filter((_, k) => k !== hide)
        .map(qTex);
      steps.push(
        `${M(`${name}\\times ${rest.map(wrap).join("\\times ")}=${qTex(P)}`)}이므로 ${M(`${name}=${qTex(v)}`)}이다.`,
      );
    };
    const vals: Q[] = [];
    if (square) {
      if (rng() < 0.5) {
        at[2] = "a";
        solve("a", 1, 2, corner[2]!);
        vals.push(corner[2]!);
      } else {
        mt[1] = "a";
        solve("a", 1, 1, mid[1]!);
        vals.push(mid[1]!);
      }
      if (rng() < 0.5 && at[2] !== "a") {
        at[3] = "b";
        solve("b", 3, 0, corner[3]!);
        vals.push(corner[3]!);
      } else {
        mt[3] = "b";
        solve("b", 3, 1, mid[3]!);
        vals.push(mid[3]!);
      }
      mt[2] = "c";
      solve("c", 2, 1, mid[2]!);
      vals.push(mid[2]!);
    } else {
      at[2] = "a";
      solve("a", 1, 2, corner[2]!);
      vals.push(corner[2]!);
      mt[2] = "b";
      solve("b", 2, 1, mid[2]!);
      vals.push(mid[2]!);
    }
    const [a, b, c] = vals as [Q, Q, Q | undefined];
    const [goal, shown, ans] = c
      ? pick(rng, [
          ["a\\div b\\times c", [a, b, c], qMul(qDiv(a, b), c)],
          ["b\\div a\\times c", [b, a, c], qMul(qDiv(b, a), c)],
          ["c\\div a\\times b", [c, a, b], qMul(qDiv(c, a), b)],
        ] as const)
      : pick(rng, [
          ["a\\div b", [a, b], qDiv(a, b)],
          ["b\\div a", [b, a], qDiv(b, a)],
        ] as const);
    if (ans.d > 12 || Math.abs(ans.n) > 40 || Math.abs(qValue(ans)) === 1)
      return null;
    const turned = shown.map((v, i) => (i === 1 ? qDiv(q(1), v) : v)).map(qTex);
    const corners: Pt[] = square
      ? [
          [0, 0],
          [180, 0],
          [180, 180],
          [0, 180],
        ]
      : [
          [110, 0],
          [0, 180],
          [220, 180],
        ];
    return {
      content: `그림에서 ${square ? "사각형" : "삼각형"}의 각 변에 놓인 세 수를 곱한 결과가 모두 같을 때, ${M(goal)}의 값을 구하시오.`,
      answer: M(qTex(ans)),
      solution: [
        `세 수가 모두 주어진 변에서 세 수의 곱은 ${M(`${times(side(0).map(qTex))}=${qTex(P)}`)}이다.`,
        ...steps,
        `따라서 ${M(`${goal}=${times(turned)}=${qTex(ans)}`)}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { P: P.n, size },
      figureSpec: ringSpec(corners, at, mt),
    };
  });
}

// ── M1-039 해가 같은 두 일차방정식 ──────────────────────────────────────

/** 십분의 몇 — `0.3` · `-1.2` · `2`. */
const tenth = (n: number) => String(n / 10);

function sameRoot(rng: Rng): MidGapBody {
  return attempt(4000, () => {
    const fr = () =>
      q(pick(rng, [-1, 1, 1]) * intBetween(rng, 1, 5), pick(rng, [2, 3, 4, 6]));
    const [m1, m2, n1] = [fr(), fr(), fr()];
    if (m1.d === 1 || m2.d === 1 || n1.d === 1 || m1.n < 0) return null;
    const x0 = nonzero(rng, -6, 6);
    const n2 = qAdd(qMul(qSub(m1, m2), q(x0)), n1);
    if (n2.d === 1 || n2.d > 6 || Math.abs(n2.n) > 9) return null;
    const L = [m1, m2, n1, n2].reduce((s, v) => lcm(s, v.d), 1);
    const up = (v: Q) => (v.n * L) / v.d;
    const D = up(m1) - up(m2);
    if (L > 12 || Math.abs(D) < 2 || m1.d === m2.d) return null;
    const a = nonzero(rng, -7, 7);
    const d = intBetween(rng, 2, 9);
    const e = nonzero(rng, -15, 15);
    if (e % 10 === 0 || d === 5) return null;
    const first = `${expr([m1, "x"], [n1, ""])}=${expr([m2, "x"], [n2, ""])}`;
    const cleared = `${expr([up(m1), "x"], [up(n1), ""])}=${expr([up(m2), "x"], [up(n2), ""])}`;
    const tail = `${e < 0 ? "-" : "+"}${tenth(Math.abs(e))}`;
    const spread = rng() < 0.4;
    // 꼴 1: d(x−a)+e=f · 꼴 2: s·x−d(x+a)=f
    const s = intBetween(rng, 2, 12);
    const f = spread ? s * x0 - d * (x0 + a) : d * (x0 - a) + e;
    if (f === 0 || Math.abs(f) > 60 || x0 === a || x0 === -a) return null;
    if (spread && (s === d || s === 10)) return null;
    const second = spread
      ? `${tenth(s)}x-${tenth(d)}(x+a)=${tenth(f)}`
      : `${tenth(d)}(x-a)${tail}=${tenth(f)}`;
    const ten = spread
      ? `${s}x-${d}(x+a)=${f}`
      : `${d}(x-a)${expr([1, "x"], [e, ""]).slice(1)}=${f}`;
    const into = spread
      ? `${s * x0}-${d}(${x0}+a)=${f}`
      : `${d}(${x0}-a)${expr([1, "x"], [e, ""]).slice(1)}=${f}`;
    return {
      content: `$x$에 대한 두 일차방정식 $${first}$, $${second}$의 해가 서로 같을 때, 상수 $a$의 값을 구하시오.`,
      answer: M(a),
      solution: [
        `첫 번째 방정식의 양변에 분모의 최소공배수 $${L}$${eul(String(L))} 곱하면 $${cleared}$이다.`,
        `이 식을 정리하면 ${M(`${expr([D, "x"])}=${up(n2) - up(n1)}`)}이므로 해는 $x=${x0}$이다.`,
        `두 번째 방정식의 양변에 $10$을 곱하면 $${ten}$이다.`,
        `두 방정식의 해가 같으므로 $x=${x0}$${eul(String(x0))} 대입하면 $${into}$이다.`,
        `따라서 $a=${a}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { x0, a },
    };
  });
}

// ── M1-047 반비례 그래프가 지나는 두 점 ─────────────────────────────────

function inverseTwoPoints(rng: Rng): MidGapBody {
  return attempt(600, () => {
    const p = nonzero(rng, -9, 9);
    const r = nonzero(rng, -9, 9);
    const a = p * r;
    const known = nonzero(rng, -12, 12);
    if (a % known !== 0 || Math.abs(a) < 6) return null;
    const b = a / known;
    const inX = rng() < 0.4;
    // 처음 점과 겹치거나 원점 · 직선 y=x 에 대칭이면 한 단계가 사라진다.
    const mags = [p, r].map(Math.abs);
    if (mags.includes(Math.abs(known))) return null;
    if ([known, b, p].some((v) => Math.abs(v) < 2)) return null;
    const goal = pick(rng, ["a+b", "a-b", "b-a"] as const);
    const ans = goal === "a+b" ? a + b : goal === "a-b" ? a - b : b - a;
    if (ans === 0) return null;
    const second = inX ? `(b,\\,${known})` : `(${known},\\,b)`;
    const calc =
      goal === "b-a"
        ? put(String(b), "-", String(a))
        : put(String(a), goal === "a+b" ? "+" : "-", String(b));
    const eq = `y=${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{x}`;
    return {
      content: `반비례 관계 $y=\\dfrac{a}{x}$의 그래프가 두 점 $(${p},\\,${r})$, $${second}$${eul(inX ? String(known) : "b")} 지날 때, $${goal}$의 값을 구하시오. (단, $a$는 상수)`,
      answer: M(ans),
      solution: [
        `$y=\\dfrac{a}{x}$의 그래프가 점 $(${p},\\,${r})$${eul(String(r))} 지나므로 ${M(`a=${times([String(p), String(r)])}=${a}`)}이다.`,
        `그래프의 식은 $${eq}$이다.`,
        inX
          ? `점 $${second}$${eul(String(known))} 지나므로 ${M(`b\\times ${wrap(String(known))}=${a}`)}에서 $b=${b}$이다.`
          : `점 $${second}$${eul("b")} 지나므로 ${M(`b=${a < 0 ? "-" : ""}${known < 0 ? `\\left(-\\dfrac{${Math.abs(a)}}{${-known}}\\right)` : `\\dfrac{${Math.abs(a)}}{${known}}`}=${b}`)}이다.`,
        `따라서 ${M(`${goal}=${calc}=${ans}`)}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, r, known, inX: Number(inX) },
    };
  });
}

// ── M1-054 가장 작은 정육면체 ───────────────────────────────────────────

function smallestCube(rng: Rng): MidGapBody {
  return attempt(600, () => {
    const dims = pickDistinct(
      rng,
      [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 24],
      3,
    ) as [number, number, number];
    const L = dims.reduce(lcm, 1);
    const per = dims.map((d) => L / d);
    const count = per.reduce((s, v) => s * v, 1);
    if (L > 180 || count > 1500 || Math.max(...dims) === L) return null;
    if (per.includes(1) || dims.reduce(gcd) === 1) return null;
    const thing = pick(rng, ["벽돌", "나무토막", "상자", "비누"]);
    return {
      content: `가로의 길이가 $${cm(dims[0])}$, 세로의 길이가 $${cm(dims[1])}$, 높이가 $${cm(dims[2])}$인 직육면체 모양의 ${thing}${thing === "나무토막" || thing === "벽돌" ? "을" : "를"} 일정한 방향으로 빈틈없이 쌓아서 가능한 한 작은 정육면체를 만들려고 한다. 이때 필요한 ${thing}의 개수를 구하시오.`,
      answer: M(count),
      solution: [
        `정육면체의 한 모서리의 길이는 $${dims[0]}$, $${dims[1]}$, $${dims[2]}$의 공배수이고, 가장 작은 정육면체이므로 최소공배수이다.`,
        `${dims.map((d) => M(`${d}=${factorTex(d)}`)).join(", ")}이므로 최소공배수는 ${M(`${factorTex(L)}=${L}`)}이다.`,
        `한 모서리의 길이가 $${cm(L)}$이므로 가로, 세로, 높이로 필요한 개수는 각각 ${dims.map((d, i) => M(`${L}\\div ${d}=${per[i]}`)).join(", ")}이다.`,
        `따라서 필요한 ${thing}의 개수는 ${M(`${per.join("\\times ")}=${count}`)}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { d0: dims[0], d1: dims[1], d2: dims[2] },
    };
  });
}

// ── M2-004 평행이동한 그래프가 지나는 점 ────────────────────────────────

function shiftedPoint(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const m =
      rng() < 0.3
        ? q(nonzero(rng, -5, 5), pick(rng, [2, 3, 4]))
        : q(nonzero(rng, -7, 7));
    if (Math.abs(m.n) === 1 && m.d === 1) return null;
    const b = rng() < 0.5 ? 0 : nonzero(rng, -6, 6);
    const s = nonzero(rng, -8, 8);
    const x = nonzero(rng, -6, 6);
    const yq = qAdd(qMul(m, q(x)), q(b + s));
    if (yq.d !== 1 || yq.n === 0 || Math.abs(yq.n) > 30 || b + s === 0)
      return null;
    const y = yq.n;
    const findX = rng() < 0.4;
    const moved = expr([m, "x"], [b + s, ""]);
    const shiftLine = b
      ? expr([m, "x"], [b, ""]) + (s < 0 ? `-${-s}` : `+${s}`)
      : moved;
    const point = findX ? `(k,\\,${y})` : `(${x},\\,k)`;
    const mx = qTex(qMul(m, q(x)));
    return {
      content: `일차함수 $y=${expr([m, "x"], [b, ""])}$의 그래프를 $y$축의 방향으로 $${s}$만큼 평행이동한 그래프가 점 $${point}$${eul(findX ? String(y) : "k")} 지날 때, $k$의 값을 구하시오.`,
      answer: M(findX ? x : y),
      solution: [
        `$y$축의 방향으로 $${s}$만큼 평행이동하면 함숫값이 모두 $${s}$만큼 변한다.`,
        `평행이동한 그래프의 식은 ${M(`y=${shiftLine}`)}${b ? `, 즉 ${M(`y=${moved}`)}` : ""}이다.`,
        findX
          ? `$x=k$, $y=${y}$${eul(String(y))} 대입하면 ${M(`${y}=${expr([m, "k"], [b + s, ""])}`)}이므로 ${M(`${expr([m, "k"])}=${y - b - s}`)}이다.`
          : `$x=${x}$, $y=k$를 대입하면 ${M(`k=${times([qTex(m), String(x)])}${b + s < 0 ? "-" : "+"}${Math.abs(b + s)}=${mx}${b + s < 0 ? "-" : "+"}${Math.abs(b + s)}`)}이다.`,
        `따라서 $k=${findX ? x : y}$이다.`,
      ].join("\n"),
      difficulty: "기본",
      facts: { b, s, x, y, findX: Number(findX) },
    };
  });
}

// ── M2-015 같은 거듭제곱의 합이 든 분수식 ───────────────────────────────

/** 밑 `f^u` 의 `e` 제곱을 `n` 번 더한 덩어리. */
type Piece = { f: number; u: number; e: number; n: number };

function repeatedPowers(rng: Rng): MidGapBody {
  return attempt(8000, () => {
    const [p, r] = pick(rng, [
      [2, 3],
      [2, 3],
      [2, 5],
    ] as const);
    const copies = r === 3 ? [2, 3, 4] : [2, 4, 5];
    const base = (f: number) =>
      f === 2 ? pick(rng, [1, 2, 3]) : pick(rng, f === 3 ? [1, 2, 3] : [1, 2]);
    // 분자: P 의 거듭제곱 · R 의 거듭제곱, 분모: R · P
    const piece = (f: number) => ({
      f,
      u: base(f),
      e: intBetween(rng, 2, 8),
      n: pick(rng, copies),
    });
    const [n1, d1, n2, d2] = [piece(p), piece(r), piece(r), piece(p)] as const;
    const pieces = [n1, d1, n2, d2];
    // 두 밑이 다르고 한쪽은 소수라야 «밑을 통일»하는 일이 생기되 어수선하지 않다.
    if (n1.u === d2.u || n2.u === d1.u) return null;
    if (Math.min(n1.u, d2.u) > 1 || Math.min(n2.u, d1.u) > 1) return null;
    if (pieces.some((x) => x.u * x.e > 12)) return null;
    const exp = (f: number, xs: readonly Piece[]) =>
      total(
        xs.map(
          (x) =>
            (x.f === f ? x.u * x.e : 0) +
            (factors(x.n).find(([g]) => g === f)?.[1] ?? 0),
        ),
      );
    const top = [exp(p, [n1, n2]), exp(r, [n1, n2])] as const;
    const bot = [exp(p, [d1, d2]), exp(r, [d1, d2])] as const;
    const a = top[0] - bot[0];
    const b = top[1] - bot[1];
    if (a < 0 || b < 0 || a + b < 2 || pieces.every((x) => x.n === n1.n))
      return null;
    const byValue = p ** a * r ** b <= 200;
    if (!byValue && (a < 1 || b < 1 || a === b || a + b > 12)) return null;
    const one = (x: Piece) => pw(x.f ** x.u, x.e);
    const sum = (x: Piece) =>
      Array.from({ length: x.n }, () => one(x)).join("+");
    const prod = (x: Piece) => `${x.n}\\times ${one(x)}`;
    const both = ([i, j]: readonly [number, number]) =>
      [i ? pw(p, i) : "", j ? pw(r, j) : ""].filter(Boolean).join("\\times ");
    const given = `\\dfrac{${sum(n1)}}{${sum(d1)}}\\times \\dfrac{${sum(n2)}}{${sum(d2)}}`;
    const changed = pieces
      .filter((x) => x.u > 1)
      .map((x) =>
        M(`${one(x)}=(${pw(x.f, x.u)})^{${x.e}}=${pw(x.f, x.u * x.e)}`),
      );
    const result = both([a, b]);
    const value = p ** a * r ** b;
    const steps = [
      `같은 수를 여러 번 더한 것을 곱으로 나타내면 ${M(`\\dfrac{${prod(n1)}}{${prod(d1)}}\\times \\dfrac{${prod(n2)}}{${prod(d2)}}`)}이다.`,
      `밑을 소인수로 통일하면 ${changed.join(", ")}이다.`,
      `분자와 분모를 각각 $${p}$${gwa(String(p))} $${r}$의 거듭제곱으로 정리하면 ${M(`\\dfrac{${both(top)}}{${both(bot)}}`)}이다.`,
    ];
    return {
      ...(byValue
        ? {
            content: `다음 식의 값을 구하시오.\n$${given}$`,
            answer: M(value),
            solution: [
              ...steps,
              `지수끼리 빼면 구하는 값은 ${result === String(value) ? M(value) : M(`${result}=${value}`)}이다.`,
            ].join("\n"),
          }
        : {
            content: `다음 등식을 만족하는 자연수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.\n$${given}=${p}^{a}\\times ${r}^{b}$`,
            answer: M(a + b),
            solution: [
              ...steps,
              `지수끼리 빼면 ${M(result)}이므로 $a=${a}$, $b=${b}$이다.`,
              `따라서 $a+b=${a + b}$이다.`,
            ].join("\n"),
          }),
      difficulty: "심화하",
      facts: { p, r, a, b },
    };
  });
}

// ── M2-026 유한소수 조건과 기약분수의 꼴 ────────────────────────────────

function finiteFraction(rng: Rng): MidGapBody {
  return attempt(3000, () => {
    const r = pick(rng, [7, 9, 9, 11, 13, 21]);
    const D = 2 ** intBetween(rng, 0, 4) * 5 ** intBetween(rng, 0, 2) * r;
    const lo = 10 * intBetween(rng, 1, 14);
    const hi = lo + pick(rng, [10, 10, 15, 20]);
    if (D < 60 || D > 700 || hi >= D) return null;
    const fits = range(lo + 1, hi - 1).filter((v) => v % r === 0);
    if (fits.length !== 1) return null;
    const a = fits[0]!;
    const g = gcd(a, D);
    const [m, b] = [a / g, D / g];
    if (g === r || b < 4 || a === b || (m === 1 && rng() < 0.7)) return null;
    const minus = rng() < 0.5;
    const ans = minus ? a - b : a + b;
    const frac = `\\dfrac{a}{${D}}`;
    return {
      content: `분수 $${frac}$를 소수로 나타내면 유한소수가 되고, 이 분수를 기약분수로 나타내면 $\\dfrac{${m}}{b}$${ga(String(m))} 된다. $a$가 $${lo}$보다 크고 $${hi}$보다 작은 자연수일 때, $a${minus ? "-" : "+"}b$의 값을 구하시오. (단, $b$는 자연수)`,
      answer: M(ans),
      solution: [
        `분모를 소인수분해하면 $${D}=${factorTex(D)}$이다.`,
        `유한소수가 되려면 약분한 분모의 소인수가 $2$나 $5$뿐이어야 하므로 $a$는 $${r}$의 배수이다.`,
        `$${lo}$보다 크고 $${hi}$보다 작은 $${r}$의 배수는 $${a}$뿐이므로 $a=${a}$이다.`,
        `$\\dfrac{${a}}{${D}}=\\dfrac{${m}}{${b}}$이므로 $b=${b}$이다.`,
        `따라서 ${M(`a${minus ? "-" : "+"}b=${a}${minus ? "-" : "+"}${b}=${ans}`)}이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { D, lo, hi, a, b, m },
    };
  });
}

// ── M2-031 0 이 든 숫자 카드 ────────────────────────────────────────────

function zeroCards(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const n = intBetween(rng, 4, 6);
    const digits =
      rng() < 0.4
        ? range(0, n - 1)
        : [0, ...pickDistinct(rng, range(1, 9), n - 1).sort((x, y) => x - y)];
    const all = digits
      .filter((t) => t > 0)
      .flatMap((t) => digits.filter((u) => u !== t).map((u) => 10 * t + u));
    const kind = pick(rng, [
      "mult",
      "mult",
      "parity",
      "over",
      "under",
    ] as const);
    let name: string;
    let hit: (v: number) => boolean;
    let byUnit = false;
    if (kind === "mult") {
      const k = pick(rng, [3, 4, 5]);
      name = `$${k}$의 배수`;
      hit = (v) => v % k === 0;
      byUnit = k === 5;
    } else if (kind === "parity") {
      const odd = rng() < 0.5;
      name = odd ? "홀수" : "짝수";
      hit = (v) => v % 2 === Number(odd);
      byUnit = true;
    } else {
      const bound = pick(rng, all);
      const over = kind === "over";
      name = `$${bound}$ ${over ? "이상" : "이하"}`;
      hit = (v) => (over ? v >= bound : v <= bound);
    }
    const good = all.filter(hit);
    if (good.length < 3 || all.length - good.length < 3) return null;
    const pr = q(good.length, all.length);
    const digitOf = (v: number) => (byUnit ? v % 10 : Math.floor(v / 10));
    const groups = [...new Set(good.map(digitOf))]
      .sort((x, y) => x - y)
      .map((d) => [d, good.filter((v) => digitOf(v) === d)] as const);
    const place = byUnit ? "일" : "십";
    const why =
      kind === "mult" && !byUnit
        ? `그 수가 ${name}인 경우는 ${list(good)}의 $${good.length}$가지이다.`
        : `그 수가 ${name}인 경우는 ${place}의 자리의 숫자가 ${groups.map(([d, vs]) => `$${d}$일 때 $${vs.length}$가지`).join(", ")}이므로 ${groups.length > 1 ? M(`${groups.map(([, vs]) => vs.length).join("+")}=${good.length}`) : `$${good.length}$`}가지이다.`;
    const last = String(digits.at(-1));
    return {
      content: `숫자 ${list(digits)}${ga(last)} 각각 하나씩 적힌 $${n}$장의 카드가 있다. 이 중에서 $2$장을 뽑아 두 자리의 자연수를 만들 때, 그 수가 ${name}일 확률을 구하시오.`,
      answer: M(qTex(pr)),
      solution: [
        `십의 자리에는 $0$이 올 수 없으므로 십의 자리에 올 수 있는 숫자는 $${n - 1}$개이다.`,
        `일의 자리에는 십의 자리의 숫자를 뺀 $${n - 1}$개가 올 수 있으므로 만들 수 있는 두 자리의 자연수는 ${M(`${n - 1}\\times ${n - 1}=${all.length}`)}(가지)이다.`,
        why,
        `따라서 구하는 확률은 ${pr.d === all.length ? M(qTex(pr)) : M(`\\dfrac{${good.length}}{${all.length}}=${qTex(pr)}`)}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { n, good: good.length, all: all.length },
    };
  });
}

// ── M2-034 끝없는 합을 기약분수로 ───────────────────────────────────────

function endlessSum(rng: Rng): MidGapBody {
  return attempt(200, () => {
    const c = intBetween(rng, 0, 5);
    const d1 = intBetween(rng, 1, 4);
    const alternate = rng() < 0.6;
    const d2 = alternate ? intBetween(rng, 1, 4) : d1;
    if (alternate && d1 === d2) return null;
    const ds = range(0, alternate ? 4 : 3).map((i) => (i % 2 ? d2 : d1));
    const den = (i: number) =>
      i === 0 ? "5" : `${pw(2, i)}\\times 5^{${i + 1}}`;
    const terms = ds.map((d, i) => `\\dfrac{${d}}{${den(i)}}`);
    const head = c ? `${c}+` : "";
    const [e1, e2] = [2 * d1, 2 * d2];
    const cyc = alternate ? `${e1}${e2}` : `${e1}`;
    const nines = alternate ? 99 : 9;
    const topAll = Number(`${c}${cyc}`);
    const v = q(topAll - c, nines);
    const long = `${c}.${`${e1}${e2}`.repeat(3).slice(0, alternate ? 4 : 3)}\\cdots`;
    const dot = alternate
      ? `${c}.\\dot{${e1}}\\dot{${e2}}`
      : `${c}.\\dot{${e1}}`;
    const minus = rng() < 0.3;
    const ans = minus ? Math.abs(v.n - v.d) : v.n + v.d;
    const goal = minus ? (v.n > v.d ? "m-n" : "n-m") : "m+n";
    const [x, y] = goal === "n-m" ? [v.d, v.n] : [v.n, v.d];
    const raw = `\\dfrac{${c ? `${topAll}-${c}` : topAll}}{${nines}}`;
    return {
      content: `다음을 계산하여 기약분수로 나타내면 $\\dfrac{m}{n}$이다. 이때 $${goal}$의 값을 구하시오. (단, $m$, $n$은 자연수)\n$${head}${terms.join("+")}+\\cdots$`,
      answer: M(ans),
      solution: [
        `각 분수의 분모와 분자에 $2$를 곱하면 분모가 $10$의 거듭제곱이 되어 ${ds
          .slice(0, 3)
          .map((d, i) => M(`${terms[i]}=\\dfrac{${2 * d}}{${pw(10, i + 1)}}`))
          .join(", ")}이다.`,
        `그러므로 주어진 식은 ${M(
          `${head}${ds
            .slice(0, 3)
            .map((d, i) => `0.${"0".repeat(i)}${2 * d}`)
            .join("+")}+\\cdots=${long}`,
        )}이다.`,
        `이 수를 순환소수로 나타내면 ${M(dot)}이고, 분수로 나타내면 ${M(raw === `\\dfrac{${v.n}}{${v.d}}` ? raw : `${raw}=${qTex(v)}`)}이다.`,
        `따라서 $m=${v.n}$, $n=${v.d}$이므로 ${M(`${goal}=${x}${minus ? "-" : "+"}${y}=${ans}`)}이다.`,
      ].join("\n"),
      difficulty: "심화중",
      facts: { c, d1, d2, m: v.n, n: v.d },
    };
  });
}

// ── M2-050 두 자리 수의 자리를 바꾼 연립방정식 ──────────────────────────

function swappedDigits(rng: Rng): MidGapBody {
  return attempt(2000, () => {
    const x = intBetween(rng, 1, 9);
    const y = intBetween(rng, 1, 9);
    if (x === y) return null;
    const [N, S] = [10 * x + y, 10 * y + x];
    const k = pick(rng, [1, 2, 2, 3]);
    const c = S - k * N;
    if (c === 0 || Math.abs(c) > (k === 1 ? 63 : 30)) return null;
    const amount = (d: number, more: string, less: string) =>
      `$${Math.abs(d)}$만큼 ${d > 0 ? more : less}`;
    const rel = pick(rng, ["sum", "units", "tens"] as const);
    let first: string;
    let eq1: string;
    /** 첫 조건을 `αx+βy=(수)` 로 적은 두 계수. */
    let coef: readonly [number, number];
    if (rel === "sum") {
      first = `각 자리의 숫자의 합은 $${x + y}$이고`;
      eq1 = `x+y=${x + y}`;
      coef = [1, 1];
    } else {
      const [u, v] = rel === "units" ? [y, x] : [x, y];
      const t = pick(rng, [2, 3]);
      const d = u - t * v;
      if (Math.abs(d) > 9) return null;
      const [big, small] = rel === "units" ? ["일", "십"] : ["십", "일"];
      first = `${big}의 자리의 숫자는 ${small}의 자리의 숫자의 $${t}$배${d === 0 ? "이고" : `보다 ${amount(d, "크고", "작고")}`}`;
      const [U, V] = rel === "units" ? ["y", "x"] : ["x", "y"];
      eq1 = `${U}=${expr([t, V], [d, ""])}`;
      coef = rel === "units" ? [-t, 1] : [1, -t];
    }
    // (1−10k)x+(10−k)y=c 를 첫 계수가 양수이게, 공약수로 나눠 적는다.
    const g = gcd(gcd(10 * k - 1, 10 - k), c);
    const row = [(10 * k - 1) / g, (k - 10) / g, -c / g] as const;
    if (coef[0] * row[1] === coef[1] * row[0]) return null;
    const second = `10y+x=${k === 1 ? "(10x+y)" : `${k}(10x+y)`}${c < 0 ? "-" : "+"}${Math.abs(c)}`;
    const askSum = rng() < 0.25 && rel !== "sum";
    return {
      content: `두 자리의 자연수가 있다. ${first}, 십의 자리의 숫자와 일의 자리의 숫자를 바꾼 수는 처음 수${k === 1 ? "" : `의 $${k}$배`}보다 ${amount(c, "크다", "작다")}. ${askSum ? "처음 수의 각 자리의 숫자의 합을" : "처음 수를"} 구하시오.`,
      answer: M(askSum ? x + y : N),
      solution: [
        `처음 수의 십의 자리의 숫자를 $x$, 일의 자리의 숫자를 $y$라 하면 처음 수는 $10x+y$, 바꾼 수는 $10y+x$이다.`,
        `첫 번째 조건에서 $${eq1}$이다.`,
        `두 번째 조건에서 $${second.replace("(10x+y)", k === 1 ? "10x+y" : "(10x+y)")}$이고, 정리하면 ${M(`${expr([row[0], "x"], [row[1], "y"])}=${row[2]}`)}이다.`,
        `두 식을 연립하여 풀면 $x=${x}$, $y=${y}$이다.`,
        askSum
          ? `따라서 처음 수는 $${N}$이고, 각 자리의 숫자의 합은 ${M(`${x}+${y}=${x + y}`)}이다.`
          : `따라서 처음 수는 $${N}$이다.`,
      ].join("\n"),
      difficulty: k === 1 ? "응용" : "심화하",
      facts: { x, y, k, c },
    };
  });
}

// ── M2-053 계수를 바꾸어 푼 연립방정식 ──────────────────────────────────

const cases = (a: string, b: string) =>
  `\\begin{cases}${a}\\\\${b}\\end{cases}`;

function swappedCoefficients(rng: Rng): MidGapBody {
  return attempt(20000, () => {
    const a = nonzero(rng, -5, 5);
    const b = nonzero(rng, -5, 5);
    if (Math.abs(a) === Math.abs(b)) return null;
    const x = nonzero(rng, -7, 7);
    const y = nonzero(rng, -7, 7);
    // 처음 식: ax+s·by=p, bx+t·ay=r. t=s 이면 두 해가 x, y 를 맞바꾼 것뿐이고,
    // t=−s 만 쓰면 정수해가 (5, 5) 꼴로 몰린다.
    const s = pick(rng, [1, -1]);
    const t = pick(rng, [-3, -2, -1, 1, 2, 3]);
    if (t === s) return null;
    const p = a * x + s * b * y;
    const r = b * x + t * a * y;
    // 바꾼 식: bx+s·ay=p, ax+t·by=r
    const S = t * b * b - s * a * a;
    if (S === 0 || t * a * a === s * b * b) return null;
    const un = t * b * p - s * a * r;
    const vn = b * r - a * p;
    if (un % S || vn % S || p === 0 || r === 0) return null;
    // |p|=|r| 이면 두 해가 부호만 다르다.
    if (Math.abs(p) === Math.abs(r)) return null;
    if (Math.abs(p) > 40 || Math.abs(r) > 40) return null;
    const [u, v] = [un / S, vn / S];
    if (u === 0 || v === 0 || (u === x && v === y)) return null;
    if (Math.abs(u) > 9 || Math.abs(v) > 9) return null;
    // 잘못 푼 해에서 a, b 가 하나로 정해져야 한다.
    if (s * t * v * v === u * u) return null;
    const answer = `(${x},\\,${y})`;
    const near = [
      [u, v],
      [y, x],
      [-x, y],
      [x, -y],
      [-x, -y],
      [v, u],
      [a, b],
    ]
      .map(([m, n]) => `(${m},\\,${n})`)
      .filter((c, i, all) => c !== answer && all.indexOf(c) === i);
    if (near.length < 4) return null;
    /** 두 문자를 `m`, `n` 자리에 넣은 연립방정식. */
    const system = (m: string, n: string) =>
      cases(
        `${expr([1, `${m}x`], [s, `${n}y`])}=${p}`,
        `${expr([1, `${n}x`], [t, `${m}y`])}=${r}`,
      );
    return {
      content: `연립방정식 $${system("a", "b")}$에서 잘못하여 $a$와 $b$를 서로 바꾸어 놓고 풀었더니 해가 $x=${u}$, $y=${v}$${ga(String(v)) === "이" ? "이었다" : "였다"}. 처음 연립방정식의 해를 순서쌍 $(x,\\,y)$로 나타내시오. (단, $a$, $b$는 상수)`,
      answer: M(answer),
      distractors: [near[0]!, ...pickDistinct(rng, near.slice(1), 3)].map((c) =>
        M(c),
      ),
      solution: [
        `$a$와 $b$를 서로 바꾸어 놓은 연립방정식은 $${system("b", "a")}$이다.`,
        `이 식에 $x=${u}$, $y=${v}$${eul(String(v))} 대입하면 $${cases(`${expr([s * v, "a"], [u, "b"])}=${p}`, `${expr([u, "a"], [t * v, "b"])}=${r}`)}$이다.`,
        `이 연립방정식을 풀면 $a=${a}$, $b=${b}$이다.`,
        `따라서 처음 연립방정식은 $${cases(`${expr([a, "x"], [s * b, "y"])}=${p}`, `${expr([b, "x"], [t * a, "y"])}=${r}`)}$이다.`,
        `이를 풀면 $x=${x}$, $y=${y}$이므로 해는 $${answer}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { a, b, p, r, u, v, x, y },
    };
  });
}

// ── M2-059 주사위 눈만큼 도형의 변을 도는 점 ────────────────────────────

const POLYGON: Record<number, string> = {
  4: "정사각형",
  5: "정오각형",
  6: "정육각형",
  7: "정칠각형",
  8: "정팔각형",
};

function walkingPoint(rng: Rng): MidGapBody {
  return attempt(200, () => {
    const n = intBetween(rng, 4, 8);
    const f = pick(rng, [6, 6, 8]);
    // 눈의 수가 변의 수의 배수이면 모든 꼭짓점의 확률이 같아 셀 것이 없다.
    if (f % n === 0) return null;
    const names = "ABCDEFGH".slice(0, n).split("");
    const at = intBetween(rng, 0, n - 1);
    const sums = range(2, 2 * f).filter((s) => s % n === at);
    const ways = sums.map((s) => f - Math.abs(s - (f + 1)));
    const good = total(ways);
    const pr = q(good, f * f);
    const V = (s: string) => `$${s}$`;
    const die =
      f === 6
        ? "한 개의 주사위를"
        : "각 면에 $1$부터 $8$까지의 자연수가 각각 하나씩 적힌 정팔면체 모양의 주사위를";
    return {
      content: `한 변의 길이가 $1$인 ${POLYGON[n]} $${names.join("")}$의 꼭짓점 ${V("A")}에 점 ${V("P")}가 있다. ${die} 두 번 던져서 나온 눈의 수의 합만큼 점 ${V("P")}가 변을 따라 ${V("A")}, ${V("B")}, ${V("C")}, $\\cdots$의 차례로 움직일 때, 점 ${V("P")}가 꼭짓점 ${V(names[at]!)}에 놓일 확률을 구하시오.`,
      answer: M(qTex(pr)),
      solution: [
        `주사위를 두 번 던질 때 나오는 모든 경우의 수는 ${M(`${f}\\times ${f}=${f * f}`)}이다.`,
        `한 바퀴는 변 $${n}$개이므로 점 ${V("P")}가 꼭짓점 ${V(names[at]!)}에 놓이려면 눈의 수의 합${at === 0 ? `이 $${n}$의 배수이어야` : `을 $${n}$${euroRo(n)} 나눈 나머지가 $${at}$이어야`} 한다.`,
        `합은 $2$ 이상 $${2 * f}$ 이하이므로 가능한 합은 ${list(sums)}이고, ${sums.length > 1 ? "각각의 경우의 수는 차례로 " : "그 경우의 수는 "}${list(ways)}이다.`,
        `따라서 구하는 확률은 ${M([...new Set([`\\dfrac{${ways.join("+")}}{${f * f}}`, `\\dfrac{${good}}{${f * f}}`, qTex(pr)])].join("="))}이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { n, f, at, good },
    };
  });
}

// ── M2-069 거듭제곱의 곱의 자릿수 ───────────────────────────────────────

function digitCount(rng: Rng): MidGapBody {
  return attempt(4000, () => {
    const A = pick(rng, [2, 4, 8, 12, 16, 24, 48, 6, 18]);
    const B = pick(rng, [5, 5, 25, 125, 15, 75]);
    const i = intBetween(rng, 2, 12);
    const j = intBetween(rng, 2, 14);
    const fa = factors(A);
    const fb = factors(B);
    // 둘 다 소수이면 밑을 바꿀 일이 없고, 3 이 양쪽에 있으면 앞의 수가 어수선하다.
    if (A === 2 && B === 5) return null;
    if (fa.length > 1 && fb.length > 1) return null;
    const get = (fs: [number, number][], p: number) =>
      fs.find(([g]) => g === p)?.[1] ?? 0;
    const two = get(fa, 2) * i;
    const five = get(fb, 5) * j;
    const three = get(fa, 3) * i + get(fb, 3) * j;
    const ten = Math.min(two, five);
    const front = 3 ** three * 2 ** (two - ten) * 5 ** (five - ten);
    if (ten < 5 || ten > 16 || front < 10 || front > 1300) return null;
    const n = ten + String(front).length;
    const given = `${pw(A, i)}\\times ${pw(B, j)}`;
    const open = ([base, e, fs]: [number, number, [number, number][]]) =>
      fs.length === 1 && fs[0]![1] === 1
        ? pw(base, e)
        : `${pw(base, e)}=(${factorTex(base)})^{${e}}=${fs.map(([p, k]) => pw(p, k * e)).join("\\times ")}`;
    const opened = [
      [A, i, fa] as [number, number, [number, number][]],
      [B, j, fb] as [number, number, [number, number][]],
    ]
      .filter(([, , fs]) => fs.length > 1 || fs[0]![1] > 1)
      .map((x) => M(open(x)));
    const left = [
      two > ten ? pw(2, two - ten) : "",
      three ? pw(3, three) : "",
      five > ten ? pw(5, five - ten) : "",
    ]
      .filter(Boolean)
      .join("\\times ");
    return {
      content: `$${given}$이 $n$자리의 자연수일 때, $n$의 값을 구하시오.`,
      answer: M(n),
      solution: [
        `밑을 소인수분해하면 ${opened.join(", ")}이다.`,
        `$2$와 $5$를 $${ten}$개씩 짝 지으면 ${M(`${given}=${left}\\times (2\\times 5)^{${ten}}`)}이다.`,
        `$2\\times 5=10$이므로 이 수는 ${left === String(front) ? "" : `${M(`${left}=${front}`)}에서 `}${M(`${front}\\times 10^{${ten}}`)}이다.`,
        `$${front}$${eun(String(front))} $${String(front).length}$자리의 수이고 그 뒤에 $0$이 $${ten}$개 이어지므로 ${M(`n=${String(front).length}+${ten}=${n}`)}이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { A, i, B, j },
    };
  });
}

// ── M2-077 움직이는 점과 사다리꼴의 넓이 ────────────────────────────────

function movingTrapezoid(rng: Rng): MidGapBody {
  // 답(시간)을 먼저 골라 짧은 시간으로 몰리지 않게 한다.
  const t = intBetween(rng, 2, 10);
  return attempt(4000, () => {
    const w = intBetween(rng, 8, 24);
    const h = intBetween(rng, 5, 16);
    const v = pick(rng, [1, 2, 3, 4]);
    // 가로와 세로가 같으면 정사각형이 된다 — 눈으로도 가로가 길어 보이게 2 이상 벌린다.
    if (w - h < 2 || w > 2.2 * h || v * t > w - 2) return null;
    // 줄어드는 APCD(처음은 직사각형) 또는 늘어나는 ABPD(처음은 삼각형)
    const shrink = rng() < 0.6;
    const base = shrink ? 2 * w - v * t : w + v * t;
    if ((base * h) % 2 || (v * h) % 2 || (w * h) % 2) return null;
    const area = (base * h) / 2;
    const slope = ((shrink ? -1 : 1) * v * h) / 2;
    const start = shrink ? w * h : (w * h) / 2;
    const name = shrink ? "APCD" : "ABPD";
    const O = (s: string) => `\\overline{${s}}`;
    const vx = expr([v, "x"]);
    const P = (s: string) => `$${s}$`;
    const scale = 210 / w;
    const H = Math.round(h * scale * 1e3) / 1e3;
    const real = (v * t) / w;
    const spot = Math.round((Math.abs(real - 0.36) < 0.08 ? 0.55 : 0.36) * 210);
    const line = expr([slope, "x"], [start, ""]);
    return {
      content: `그림과 같이 ${M(`${O("AB")}=${cm(h)}`)}, ${M(`${O("BC")}=${cm(w)}`)}인 직사각형 $ABCD$에서 점 ${P("P")}는 점 ${P("B")}를 출발하여 $${O("BC")}$를 따라 점 ${P("C")}까지 $1$초에 $${cm(v)}$씩 움직인다. 점 ${P("P")}가 출발한 지 $x$초 후의 사다리꼴 $${name}$의 넓이를 $y\\,\\mathrm{cm}^{2}$라 하자. $x$와 $y$ 사이의 관계식을 이용하여 사다리꼴 $${name}$의 넓이가 $${area}\\,\\mathrm{cm}^{2}$가 되는 것은 점 ${P("P")}가 출발한 지 몇 초 후인지 구하시오.`,
      answer: `$${t}$초 후`,
      solution: [
        `$x$초 후에 ${M(`${O("BP")}=${cm(vx)}`)}${shrink ? `이므로 ${M(`${O("PC")}=(${w}-${vx})\\,\\mathrm{cm}`)}` : ""}이다.`,
        `사다리꼴의 두 밑변은 $${O("AD")}$와 $${O(shrink ? "PC" : "BP")}$이고 높이는 $${O("AB")}$이므로 ${M(`y=\\dfrac{1}{2}\\times ${shrink ? `\\{${w}+(${w}-${vx})\\}` : `(${w}+${vx})`}\\times ${h}`)}이다.`,
        `이 식을 정리하면 ${M(`y=${line}`)}이다.`,
        `$y=${area}$${eul(String(area))} 대입하면 ${M(`${area}=${line}`)}이므로 $x=${t}$이다.`,
        `따라서 점 ${P("P")}가 출발한 지 $${t}$초 후이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { w, h, v, t, area, shrink: Number(shrink) },
      figureSpec: {
        version: 2,
        points: {
          A: [0, 0],
          B: [0, H],
          C: [210, H],
          D: [210, 0],
          P: [spot, H],
        },
        segments: {
          AB: ["A", "B"],
          BP: ["B", "P"],
          PC: ["P", "C"],
          CD: ["C", "D"],
          DA: ["D", "A"],
          cut: [shrink ? "A" : "D", "P"],
        },
        regions: {
          body: {
            boundary: (shrink
              ? [
                  ["A", "P"],
                  ["P", "C"],
                  ["C", "D"],
                  ["D", "A"],
                ]
              : [
                  ["A", "B"],
                  ["B", "P"],
                  ["P", "D"],
                  ["D", "A"],
                ]
            ).map((seg) => ({ seg })),
            fill: "#e4e4e4",
          },
        },
        dimensions: {
          ab: { points: ["A", "B"], label: `${h} cm`, side: "out" },
          ad: { points: ["A", "D"], label: `${w} cm`, side: "out" },
        },
        labels: {
          A: { text: "A", position: "NW" },
          B: { text: "B", position: "SW" },
          C: { text: "C", position: "SE" },
          D: { text: "D", position: "NE" },
          P: { text: "P", position: "S" },
        },
      },
    };
  });
}

const ROOT = "일차방정식의 활용(해의 응용)";

export const GAP2_MID_A: TypeEntry[] = [
  midGapEntry(
    "중1",
    "순서쌍과 좌표평면(응용)",
    "M1-005",
    "좌표평면 위 네 점의 사각형 넓이",
    quadArea,
  ),
  midGapEntry(
    "중1",
    "유리수의 곱셈",
    "M1-018",
    "세 수를 뽑아 곱한 최댓값과 최솟값",
    threeProduct,
  ),
  midGapEntry(
    "중1",
    "일차식의 뜻Ⅰ",
    "M1-023",
    "다항식의 차수·계수·상수항의 합",
    polyParts,
  ),
  midGapEntry(
    "중1",
    "소인수분해",
    "M1-024",
    "소인수분해 꼴의 지수와 소인수의 합",
    primeForm,
  ),
  midGapEntry(
    "중1",
    "반비례 관계 y=a/x의 그래프",
    "M1-031",
    "반비례 그래프 위 정수 좌표 점의 개수",
    latticeCount,
  ),
  midGapEntry(
    "중1",
    ROOT,
    "M1-033",
    "해가 음의 정수인 방정식의 자연수 a",
    negativeRoot,
  ),
  midGapEntry(
    "중1",
    "유리수의 나눗셈",
    "M1-038",
    "각 변에 놓인 세 수의 곱이 같은 그림",
    equalProducts,
  ),
  midGapEntry(
    "중1",
    ROOT,
    "M1-039",
    "두 일차방정식의 해가 같을 때 상수 구하기",
    sameRoot,
  ),
  midGapEntry(
    "중1",
    "반비례 관계 y=a/x의 그래프",
    "M1-047",
    "반비례 그래프가 지나는 두 점과 상수",
    inverseTwoPoints,
  ),
  midGapEntry(
    "중1",
    ROOT,
    "M1-051",
    "괄호 있는 방정식의 해가 자연수일 조건",
    bracketNatural,
  ),
  midGapEntry(
    "중1",
    ROOT,
    "M1-052",
    "해가 자연수가 되게 하는 상수의 합",
    constantNatural,
  ),
  midGapEntry(
    "중1",
    "최대공약수와 최소공배수의 활용",
    "M1-054",
    "벽돌을 쌓아 가장 작은 정육면체 만들기",
    smallestCube,
  ),
  midGapEntry(
    "중2",
    "일차함수의 그래프의 성질",
    "M2-004",
    "평행이동한 그래프가 지나는 점의 좌표",
    shiftedPoint,
  ),
  midGapEntry(
    "중2",
    "지수법칙",
    "M2-015",
    "같은 거듭제곱의 합이 든 분수식 계산",
    repeatedPowers,
  ),
  midGapEntry(
    "중2",
    "유리수와 소수",
    "M2-026",
    "유한소수 조건과 기약분수의 꼴",
    finiteFraction,
  ),
  midGapEntry(
    "중2",
    "확률의 뜻과 성질",
    "M2-031",
    "영이 든 숫자 카드로 만든 수의 확률",
    zeroCards,
  ),
  midGapEntry(
    "중2",
    "순환소수의 분수 표현",
    "M2-034",
    "거듭제곱 분모의 끝없는 합을 기약분수로",
    endlessSum,
  ),
  midGapEntry(
    "중2",
    "연립방정식의 활용(수, 평균, 나이)",
    "M2-050",
    "두 자리 수의 자리를 바꾼 연립방정식",
    swappedDigits,
  ),
  midGapEntry(
    "중2",
    "연립방정식의 풀이의 응용",
    "M2-053",
    "계수를 서로 바꾸어 푼 연립방정식",
    swappedCoefficients,
  ),
  midGapEntry(
    "중2",
    "확률의 계산",
    "M2-059",
    "주사위 눈만큼 도형 변을 도는 점의 확률",
    walkingPoint,
  ),
  midGapEntry(
    "중2",
    "지수법칙",
    "M2-069",
    "거듭제곱의 곱의 자릿수 구하기",
    digitCount,
  ),
  midGapEntry(
    "중2",
    "일차함수의 활용(속력, 도형, 기타)",
    "M2-077",
    "움직이는 점과 사다리꼴의 넓이",
    movingTrapezoid,
  ),
];
