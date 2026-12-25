/**
 * 고등 보강 4차 — 공통수학1 두 유형 (2026-12-25). 시험지 · 어려운 문제집에 대어 보아 은행에 없던 것.
 * 번호는 111번부터다. 객관식과 단답만 낸다(고등 서술형은 승인 명부에 묶여 있다).
 *
 * 🔴 «같은 문항»을 막는 열쇠 (1차 검토 fix-mid1a): 답을 정하는 값을 정규화한 열쇠로 서로 다른 문항 목록을
 *    먼저 짓고(`gapCatalog`), 생성기는 그 목록에서 고른다.
 *    H1-111 은 세 다항식의 모양(x 를 옮기고 늘이고 뒤집은 것과 k 의 배수 — 물은 자리는 넣지 않는다)으로,
 *    H1-112 는 폭(M−m)과 축에서 c 까지의 거리 · 두 그래프의 짜임으로 견준다.
 * 🔴 핵심 실수를 해도 정답이 나오는 수는 버린다 — 각 꼴의 거름에 까닭을 적었다.
 */
import {
  buildCatalog,
  type Candidate,
  catalogPicker,
  reduceInts,
} from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { q, qAdd, qMul, qSub, qTex, qValue, type Q } from "../numbers";
import { $, pickOne, randInt } from "../pick";
import { factorParen, factorTex, polyTex } from "../poly";
import { eul, eun, ga, ro } from "../josa";
import type { HighTypeEntry } from "../types";

type Valued = readonly [string, number];
const qv = (x: Q): Valued => [qTex(x), qValue(x)] as const;
/** `k` 를 곱하는 계수 — `\dfrac{2}{3}` · `-3` · 1 은 쓰지 않는다. */
const coefTex = (c: Q) => (c.n === c.d ? "" : c.n === -c.d ? "-" : qTex(c));
const plus = (k: number) => (k < 0 ? `${k}` : `+${k}`);
const par = (x: Q) => (x.n < 0 ? `\\left(${qTex(x)}\\right)` : qTex(x));
/** `\sqrt{n}` — 제곱수면 수로, 제곱인수는 밖으로. */
function rootTex(n: number): string {
  let [out, inside] = [1, n];
  for (let f = 2; f * f <= inside; f += 1)
    while (inside % (f * f) === 0) {
      inside /= f * f;
      out *= f;
    }
  if (inside === 1) return `${out}`;
  return `${out === 1 ? "" : out}\\sqrt{${inside}}`;
}

/**
 * 값이 서로 다른 오답 넷 — 앞에 둔 것(풀이에서 나오는 실수)부터 쓴다(섞지 않는다 — 보기 차례는 적재기가 섞는다).
 * `lo` · `hi` 밖의 값(최댓값보다 큰 g(c) 처럼 풀지 않고 지워지는 값)은 쓰지 않는다.
 */
function firstFour(
  ans: number,
  cands: readonly Valued[],
  lo = -Infinity,
  hi = Infinity,
): string[] | null {
  const seen = [ans];
  const out: string[] = [];
  for (const [t, v] of cands) {
    if (!Number.isFinite(v) || v < lo - 1e-9 || v > hi + 1e-9) continue;
    if (seen.some((s) => Math.abs(s - v) < 1e-9)) continue;
    seen.push(v);
    out.push($(t));
    if (out.length === 4) return out;
  }
  return null;
}

// ───────────────────────────── H1-111 P(x){P(x)-k} 가 나누어떨어질 조건 ─────────────────────────────

/** 두 일차식의 곱 — `x` 가 있으면 앞에(`x(x+2)`). */
const prod = (x1: number, x2: number) =>
  x2 === 0 && x1 !== 0
    ? `${factorParen(x2)}${factorParen(x1)}`
    : `${factorParen(x1)}${factorParen(x2)}`;

const DIV_TAGS = ["sum", "lead", "ext", "count"] as const;

/**
 * 세 다항식의 모양 — (r, a, b) 를 옮기고 늘이고 뒤집은 것과 k 의 배수는 같은 세 다항식이다.
 * 물은 자리(m)와 물음의 꼴은 넣지 않는다(fix-mid1b — 64·68, 60·63, 62·66 이 같은 세 다항식이었다).
 */
function tripleKey(r: number, a: number, b: number): string {
  const one = reduceInts([r - a, b - a]).join(",");
  const two = reduceInts([b - r, b - a]).join(",");
  return one < two ? one : two;
}

function divisibleCandidate(rng: Rng): Candidate<GapBody> | null {
  const tag = pickOne(rng, DIV_TAGS);
  // 열쇠가 세 다항식의 모양뿐이라(fix-mid1b) 모양이 넉넉하도록 자리를 넓혔다.
  const r = randInt(rng, -4, 6);
  const a = randInt(rng, -4, 6);
  const b = randInt(rng, -4, 6);
  if (new Set([r, a, b]).size < 3 || a > b) return null;
  const k = pickOne(rng, [-12, -8, -6, -4, -3, -2, 2, 3, 4, 6, 8, 12, 24, -24]);
  const m = randInt(rng, -2, 6);
  if ([r, a, b].includes(m)) return null;
  // 세 경우 — (P(a), P(b)) = (0, k) · (k, 0) · (k, k). (0, 0) 은 근이 셋이라 버린다.
  const c1 = q(k, (b - r) * (b - a));
  const c2 = q(k, (a - r) * (a - b));
  const c3 = q(-k, (r - a) * (r - b));
  const at1 = qMul(c1, q((m - r) * (m - a)));
  const at2 = qMul(c2, q((m - r) * (m - b)));
  const at3 = qAdd(qMul(c3, q((m - a) * (m - b))), q(k));
  for (const c of [c1, c2, c3, at1, at2, at3]) if (c.d > 6) return null;
  const ats = [at1, at2, at3];
  if (new Set(ats.map(qValue)).size < 3) return null;
  const total = qAdd(qAdd(at1, at2), at3);
  const lead = qAdd(qAdd(c1, c2), c3);
  const best = ats.reduce((x, y) => (qValue(y) > qValue(x) ? y : x));
  let ans: Q;
  let ask: string;
  let cands: Valued[];
  let tail: string;
  let difficulty: GapBody["difficulty"] = "심화중";
  if (tag === "sum") {
    // (k, k) 를 빠뜨리면 at3 만큼 달라진다 — at3 = 0 이면 그 실수가 답을 낸다.
    if (at3.n === 0 || total.n === 0) return null;
    ans = total;
    ask = `$P(${m})$의 값의 합`;
    cands = [
      qv(qAdd(at1, at2)), // (k, k) 를 빠뜨린 값
      qv(qSub(total, qMul(q(2), at3))),
      qv(at3),
      qv(qAdd(at1, at3)),
      qv(qAdd(total, q(k))),
      qv(qMul(total, q(-1))),
    ];
    tail = `$P(${m})$의 값은 차례로 $${qTex(at1)}$, $${qTex(at2)}$, $${qTex(at3)}$이므로 구하는 합은 $${qTex(total)}$이다.`;
  } else if (tag === "lead") {
    if (lead.n === 0) return null;
    ans = lead;
    ask = "$x^{2}$의 계수의 합";
    cands = [
      qv(qAdd(c1, c2)), // (k, k) 를 빠뜨린 값
      qv(qSub(lead, qMul(q(2), c3))), // 부호를 거꾸로 셈한 값
      qv(c3),
      qv(qMul(lead, q(-1))),
      qv(qAdd(c1, c3)),
    ];
    tail = `따라서 $x^{2}$의 계수의 합은 $${qTex(c1)}+${par(c2)}+${par(c3)}=${qTex(lead)}$`;
  } else if (tag === "ext") {
    // 가장 큰 값과 가장 작은 값의 합(fix-mid1b — 59~62). 세 값은 at3 = at1 + at2 라서
    // at3 이 가운데면 «두 다항식만 본 답»(at1+at2)이 정답과 같아진다 — at3 이 끝에 있어야 한다.
    const sorted = [...ats].sort((x, y) => qValue(x) - qValue(y));
    const lo = sorted[0]!;
    const hi = sorted[2]!;
    if (sorted[1] === at3) return null;
    ans = qAdd(lo, hi);
    const onlyTwo = qAdd(at1, at2); // (k, k) 를 빠뜨려 두 다항식만 본 값
    const onlyThird = qMul(at3, q(2)); // 셋째만 보고 가장 큰 값 · 가장 작은 값을 모두 그것으로 본 값
    for (const w of [onlyTwo, onlyThird, at3])
      if (qValue(w) === qValue(ans)) return null;
    if (ans.n === 0) return null;
    ask = `$P(${m})$의 값 중 가장 큰 값과 가장 작은 값의 합`;
    cands = [
      qv(onlyTwo),
      qv(onlyThird),
      qv(at3),
      qv(total),
      qv(qAdd(ans, q(k))),
      qv(qMul(ans, q(-1))),
    ];
    tail = `$P(${m})$의 값은 차례로 $${qTex(at1)}$, $${qTex(at2)}$, $${qTex(at3)}$이므로 가장 큰 값은 $${qTex(hi)}$, 가장 작은 값은 $${qTex(lo)}$이고 구하는 합은 $${qTex(ans)}$이다.`;
  } else {
    // count — 개수 n 과 가장 큰 값 M 의 합. 영다항식을 넣으면 n=4, (k, k) 를 빠뜨리면 n=2.
    if (best !== at3) return null;
    ans = qAdd(best, q(3));
    ask = `$P(${m})$의 값 중 가장 큰 값을 $M$, 조건을 만족시키는 이차다항식 $P(x)$의 개수를 $n$이라 할 때, $n+M$의 값`;
    const second = [at1, at2].reduce((x, y) => (qValue(y) > qValue(x) ? y : x));
    cands = [
      qv(qAdd(best, q(4))), // 영다항식까지 센 값
      qv(qAdd(second, q(2))), // (k, k) 를 빠뜨린 값
      qv(qAdd(best, q(2))),
      qv(qAdd(total, q(3))),
      qv(qAdd(second, q(3))),
    ];
    tail = `이차다항식은 세 개이므로 $n=3$, $P(${m})$의 값은 차례로 $${qTex(at1)}$, $${qTex(at2)}$, $${qTex(at3)}$이므로 $M=${qTex(best)}$, 구하는 값은 $3+${par(best)}=${qTex(ans)}$이다.`;
    difficulty = "심화상";
  }
  const distractors = firstFour(qValue(ans), cands);
  if (!distractors) return null;
  const P = (c: Q, x1: number, x2: number, t = "") =>
    `${coefTex(c)}${prod(x1, x2)}${t}`;
  const kk = `P(x)\\{P(x)${plus(-k)}\\}`;
  const divisor = prod(a, b);
  const content = [
    // 물음은 모두 «합» · «값»으로 끝나 «을»이다.
    `다음 조건을 만족시키는 모든 이차다항식 $P(x)$에 대하여 ${ask}을 구하시오.`,
    `(가) $P(x)$는 $${factorTex(r)}$${ro(factorTex(r))} 나누어떨어진다.`,
    // 조사는 닫는 괄호 앞의 수(k 의 절댓값)를 읽는다 — `\}` 는 조사 도우미가 못 읽는다.
    `(나) $${kk}$${eun(String(Math.abs(k)))} $${divisor}$${ro(divisor)} 나누어떨어진다.`,
  ].join("\n");
  return {
    key: `tri|${tripleKey(r, a, b)}`,
    tag,
    body: {
      content,
      answer: $(qTex(ans)),
      distractors,
      solution: [
        `(나)에서 $P(${a})\\{P(${a})${plus(-k)}\\}=0$, $P(${b})\\{P(${b})${plus(-k)}\\}=0$이므로 $P(${a})$, $P(${b})$${eun(`P(${b})`)} 각각 $0$ 또는 $${k}$이다.`,
        `$P(${a})=P(${b})=0$이면 $P(x)$가 서로 다른 세 일차식으로 나누어떨어지는데 이차다항식은 그럴 수 없으므로 이 경우는 버린다.`,
        `$P(${a})=0$, $P(${b})=${k}$일 때 $P(x)=c${prod(r, a)}$에서 $c=${qTex(c1)}$이므로 $P(x)=${P(c1, r, a)}$`,
        `$P(${a})=${k}$, $P(${b})=0$일 때 $P(x)=c${prod(r, b)}$에서 $c=${qTex(c2)}$이므로 $P(x)=${P(c2, r, b)}$`,
        `$P(${a})=P(${b})=${k}$일 때 $P(x)=c${prod(a, b)}${plus(k)}$이고 $P(${r})=0$에서 $c=${qTex(c3)}$이므로 $P(x)=${P(c3, a, b, plus(k))}$`,
        tail,
      ].join("\n"),
      difficulty,
      facts: {
        r,
        a,
        b,
        k,
        m: tag === "lead" ? 0 : m,
        form: DIV_TAGS.indexOf(tag),
      },
    },
  };
}

export const DIVISIBLE_CATALOG = catalogPicker(() =>
  buildCatalog(divisibleCandidate, {
    seedBase: 2026122511,
    tries: 40000,
    quotas: { sum: 2, lead: 2, ext: 4, count: 2 },
  }),
);

// ───────────────────────────── H1-112 두 이차함수와 실근의 개수 h(t) ─────────────────────────────

// «three»(축이 같은 두 그래프에서 h(t)=3 인 t 의 합 — 양 끝 둘뿐)은 1차 검토(fix-mid1b — 70 · 72 · 73)에서 걷고
// 축이 다른 두 그래프의 «cross» 로 바꿨다.
const ROOT_TAGS = ["g", "fg", "count", "cross"] as const;

/**
 * 축이 다른 두 그래프 — f(x)=(x−p)²+m, g(x)=−(x−s)²+M 의 식을 주고 h(t)=3 인 모든 t 의 합을 묻는다.
 * h(t)=3 은 t=m · t=M(꼭짓점의 높이)과 두 그래프의 교점의 높이 y₁ · y₂ 에서만 생긴다(넷 모두 찾아야 한다).
 * 교점의 x 좌표는 ((p+s)±√D)/2, D=2(M−m)−(p−s)² — D 가 제곱수여야 유리수다.
 */
const sq = (p: number) => (p === 0 ? "x^{2}" : `(${factorTex(p)})^{2}`);

function crossCandidate(rng: Rng): Candidate<GapBody> | null {
  const p = randInt(rng, -4, 4);
  const s = randInt(rng, -4, 4);
  const m = randInt(rng, -8, 4);
  const M = m + randInt(rng, 2, 16);
  if (p === s) return null;
  const D = 2 * (M - m) - (p - s) ** 2;
  if (D <= 0) return null;
  const r = Math.round(Math.sqrt(D));
  if (r * r !== D) return null;
  // 교점이 꼭짓점이면(넷이 셋으로 준다) 버린다 — M−m=(p−s)² 일 때다.
  if (M - m === (p - s) ** 2) return null;
  const xs = [q(p + s - r, 2), q(p + s + r, 2)];
  const ys = xs.map((x) => qAdd(qMul(qSub(x, q(p)), qSub(x, q(p))), q(m)));
  const heights = [q(m), q(M), ...ys];
  if (new Set(heights.map(qValue)).size < 4) return null;
  for (const y of ys) if (y.d > 4) return null;
  const ans = heights.reduce(qAdd);
  const vertex = q(m + M); // 꼭짓점의 높이만 더한 값
  const cross = qAdd(ys[0]!, ys[1]!); // 교점의 높이만 더한 값
  if ([vertex, cross].some((w) => qValue(w) === qValue(ans))) return null;
  if (ans.n === 0) return null;
  const distractors = firstFour(qValue(ans), [
    qv(vertex),
    qv(cross),
    qv(qAdd(vertex, ys[0]!)), // 교점 하나만 넣은 값
    qv(qAdd(vertex, ys[1]!)),
    qv(qAdd(cross, q(m))),
    qv(qAdd(cross, q(M))),
  ]);
  if (!distractors) return null;
  const f = [p * p + m, -2 * p, 1];
  const g = [-s * s + M, 2 * s, -1];
  const diff = [p * p + s * s + m - M, -2 * (p + s), 2]; // f(x)−g(x)
  const yTex = ys.map(qTex);
  return {
    // 두 그래프를 옮기거나(x · y 모두) 뒤집어도 같은 짜임 — 축 사이의 거리와 폭만 남는다.
    key: `cross|${Math.abs(p - s)}|${M - m}`,
    tag: "cross",
    body: {
      content: [
        // «실수 t에 대한 방정식»은 t 가 미지수인 방정식으로 읽힌다 — 개수 조건 꼴과 같은 말로(1차 재검토 fix-mid1c)
        `두 이차함수 $f(x)=${polyTex(f)}$, $g(x)=${polyTex(g)}$${ga(polyTex(g))} 있다. 실수 $t$에 대하여 $x$에 대한 방정식 $\\{f(x)-t\\}\\{g(x)-t\\}=0$의 서로 다른 실근의 개수를 $h(t)$라 하자.`,
        "$h(t)=3$을 만족시키는 모든 실수 $t$의 값의 합을 구하시오.",
      ].join("\n"),
      answer: $(qTex(ans)),
      distractors,
      solution: [
        `$f(x)=${sq(p)}${plus(m)}$의 최솟값은 $${m}$, $g(x)=-${sq(s)}${plus(M)}$의 최댓값은 $${M}$이다.`,
        `$f(x)=t$의 실근은 $t<${m}$이면 $0$개, $t=${m}$이면 $1$개, $t>${m}$이면 $2$개이고, $g(x)=t$의 실근은 $t<${M}$이면 $2$개, $t=${M}$이면 $1$개, $t>${M}$이면 $0$개이다.`,
        `두 방정식에 공통인 근은 두 그래프의 교점의 $x$좌표이다. $f(x)=g(x)$에서 $${polyTex(diff)}=0$, $x=${qTex(xs[0]!)}$ 또는 $x=${qTex(xs[1]!)}$이고 교점의 $y$좌표는 $${yTex[0]}$, $${yTex[1]}$이다.`,
        `$t<${m}$ 또는 $t>${M}$이면 $h(t)=2$, $t=${m}$ 또는 $t=${M}$이면 $h(t)=3$이다.`,
        `$${m}<t<${M}$이면 $h(t)=4$인데, $t=${yTex[0]}$, $t=${yTex[1]}$일 때는 공통인 근이 하나 있어 $h(t)=3$이다.`,
        `따라서 구하는 합은 $${m}+${par(q(M))}+${par(ys[0]!)}+${par(ys[1]!)}=${qTex(ans)}$이다.`,
      ].join("\n"),
      difficulty: "심화상",
      facts: { p, s, m, M, form: ROOT_TAGS.indexOf("cross") },
    },
  };
}

function rootCandidate(rng: Rng): Candidate<GapBody> | null {
  const tag = pickOne(rng, ROOT_TAGS);
  const p = randInt(rng, -3, 6);
  const m = randInt(rng, -6, 6);
  const M = m + randInt(rng, 3, 12);
  // `+0` 이 지면에 남지 않게 — 축 · 최솟값 · 최댓값은 0 이 아니다.
  if (p === 0 || m === 0 || M === 0) return null;
  const c = randInt(rng, -3, 7);
  if (c === p) return null;
  const S = 3 * p;
  const d = c - p;
  const head = [
    `이차항의 계수가 $1$인 이차함수 $f(x)$와 이차항의 계수가 $-1$인 이차함수 $g(x)$가 있다. 실수 $t$에 대하여 $x$에 대한 방정식 $\\{f(x)-t\\}\\{g(x)-t\\}=0$의 서로 다른 실근의 개수를 $h(t)$라 할 때, 두 함수 $f(x)$, $g(x)$가 다음 조건을 만족시킨다.`,
    `(가) $f(x)$의 최솟값은 $${m}$, $g(x)$의 최댓값은 $${M}$이다.`,
    `(나) $${m}<t<${M}$에서 $h(t)$의 최솟값은 $2$이다.`,
  ];
  const axis = [
    `$${m}<t<${M}$일 때 $f(x)=t$, $g(x)=t$는 각각 서로 다른 두 실근을 갖고, 두 근의 평균은 각 그래프의 축이다.`,
    `두 그래프의 축이 다르면 두 방정식의 근의 평균이 달라 근이 둘 다 같을 수 없으므로 공통인 근은 많아야 하나이고 $h(t)\\ge 3$이다.`,
    `(나)에서 $h(t)=2$인 $t$가 있으므로 두 그래프의 축이 같다. 축을 $x=p$라 하면 $f(x)=(x-p)^{2}${plus(m)}$, $g(x)=-(x-p)^{2}${plus(M)}$`,
  ];
  const mid = q(m + M, 2);
  const roots = `$${m}<t<${M}$일 때 $f(x)=t$의 근은 $p\\pm\\sqrt{t${plus(-m)}}$, $g(x)=t$의 근은 $p\\pm\\sqrt{${M}-t}$이다.`;
  const midLine = `두 방정식의 근이 같아지는 것은 $t${plus(-m)}=${M}-t$, 즉 $t=${qTex(mid)}$일 때뿐이고 그때 $h(t)=2$, 나머지 $${m}<t<${M}$에서 $h(t)=4$이다.`;
  const facts = { p, m, M, c, form: ROOT_TAGS.indexOf(tag) };
  if (tag === "count") {
    // h(t)=4 인 정수 t — 가운데 값이 정수여야 «가운데를 빼지 않음»이 답과 갈린다.
    if ((m + M) % 2 !== 0) return null;
    const inside = M - m - 1;
    const ans = inside - 1;
    if (ans <= 0) return null;
    const nums: Valued[] = [
      inside, // 가운데 값을 빼지 않은 값
      inside + 2, // 양 끝을 넣은 값
      ans + 2,
      ans - 1,
      ans + 3,
    ].map((v) => [`${v}`, v] as const);
    const distractors = firstFour(
      ans,
      nums.filter(([, v]) => v > 0),
    );
    if (!distractors) return null;
    return {
      key: `count|${M - m}`,
      tag,
      body: {
        content: [
          ...head,
          "$h(t)=4$를 만족시키는 정수 $t$의 개수를 구하시오.",
        ].join("\n"),
        answer: $(ans),
        distractors,
        solution: [
          ...axis,
          roots,
          midLine,
          `$${m}<t<${M}$인 정수 $t$는 $${inside}$개이고 그중 $t=${qTex(mid)}$${eul(qTex(mid))} 빼면 구하는 개수는 $${ans}$이다.`,
        ].join("\n"),
        difficulty: "심화상",
        facts: { m, M, form: facts.form },
      },
    };
  }
  if (tag === "cross") return crossCandidate(rng);
  const third = `(다) 방정식 $\\{f(x)${plus(-m)}\\}\\{g(x)${plus(-m)}\\}=0$의 서로 다른 실근의 합은 $${S}$이다.`;
  const find = `$f(x)=${m}$의 근은 $x=p$, $g(x)=${m}$의 근은 $x=p\\pm ${rootTex(M - m)}$이므로 (다)에서 $3p=${S}$, $p=${p}$`;
  const wrongP = S / 2; // 실근의 합을 2p 로 본 값
  if (tag === "fg") {
    const ans = 2 * d * d + m - M;
    if (ans === 0) return null;
    const vals: Valued[] = (
      [
        [`${2 * (c - wrongP) ** 2 + m - M}`, 2 * (c - wrongP) ** 2 + m - M], // 실근의 합을 2p 로 본 값
        [`${d * d + m - M}`, d * d + m - M], // 이차항을 한 번만 센 값
        [`${m + M}`, m + M], // f(c)+g(c) 로 본 값
        [`${2 * d * d - m + M}`, 2 * d * d - m + M],
        [`${ans + 2}`, ans + 2],
        [`${ans - 2}`, ans - 2],
      ] as Valued[]
    ).filter(([, v]) => Number.isInteger(v));
    // f(c)−g(c) 는 m−M 보다 작을 수 없다.
    const distractors = firstFour(ans, vals, m - M);
    if (!distractors) return null;
    return {
      key: `fg|${M - m}|${Math.abs(d)}`,
      tag,
      body: {
        content: [...head, third, `$f(${c})-g(${c})$의 값을 구하시오.`].join(
          "\n",
        ),
        answer: $(ans),
        distractors,
        solution: [
          ...axis,
          find,
          `$f(${c})-g(${c})=2\\times(${c}${plus(-p)})^{2}${plus(m)}-${par(q(M))}=${ans}$`,
        ].join("\n"),
        difficulty: "심화상",
        facts,
      },
    };
  }
  // g — g(c)
  const ans = M - d * d;
  if (ans === 0) return null;
  const vals: Valued[] = (
    [
      [`${M - (c - wrongP) ** 2}`, M - (c - wrongP) ** 2], // 실근의 합을 2p 로 본 값
      [`${m - d * d}`, m - d * d], // 최댓값 대신 최솟값을 쓴 값
      [`${m + d * d}`, m + d * d], // f(c)
      [`${M + d * d}`, M + d * d], // 이차항의 부호를 놓친 값
      [`${ans + 1}`, ans + 1],
      [`${ans - 1}`, ans - 1],
      [`${ans - 2}`, ans - 2],
    ] as Valued[]
  ).filter(([, v]) => Number.isInteger(v));
  // g(c) 는 최댓값 M 을 넘을 수 없다.
  const distractors = firstFour(ans, vals, -Infinity, M);
  if (!distractors) return null;
  return {
    key: `g|${M - m}|${Math.abs(d)}`,
    tag,
    body: {
      content: [...head, third, `$g(${c})$의 값을 구하시오.`].join("\n"),
      answer: $(ans),
      distractors,
      solution: [
        ...axis,
        find,
        `$g(${c})=-(${c}${plus(-p)})^{2}${plus(M)}=${ans}$`,
      ].join("\n"),
      difficulty: "심화상",
      facts,
    },
  };
}

export const ROOT_CATALOG = catalogPicker(() =>
  buildCatalog(rootCandidate, {
    seedBase: 2026122512,
    tries: 6000,
    quotas: { g: 3, fg: 3, count: 3, cross: 3 },
  }),
);

export const GAP2_COMMON_4: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "나머지와 인수정리(2)",
    "H1-111",
    "P(x){P(x)-k}가 나누어떨어질 조건으로 다항식 정하기",
    DIVISIBLE_CATALOG.pick,
  ),
  gapEntry(
    "공통수학1",
    "이차방정식과 이차함수의 관계",
    "H1-112",
    "두 이차함수와 실근의 개수 h(t)",
    ROOT_CATALOG.pick,
  ),
];
