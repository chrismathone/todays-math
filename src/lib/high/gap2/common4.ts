/**
 * 고등 보강 4차 — 공통수학1 두 유형 (2026-12-25). 시험지 · 어려운 문제집에 대어 보아 은행에 없던 것.
 * 번호는 111번부터다. 객관식과 단답만 낸다(고등 서술형은 승인 명부에 묶여 있다).
 *
 * 🔴 «같은 문항»을 막는 열쇠 (1차 검토 fix-mid1a): 답을 정하는 값을 정규화한 열쇠로 서로 다른 문항 목록을
 *    먼저 짓고(`gapCatalog`), 생성기는 그 목록에서 고른다.
 *    H1-111 은 x 를 옮기고 늘이고 뒤집은 것과 k 의 배수를, H1-112 는 폭(M−m)과 축에서 c 까지의 거리로 견준다.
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
import { factorParen, factorTex } from "../poly";
import { eul, eun, ro } from "../josa";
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

/** x 를 옮기고 늘이고 뒤집어도 같은 짜임 — (r, a, b, m) 의 자리. */
function shapeKey(r: number, a: number, b: number, m: number): string {
  const one = reduceInts([r - a, b - a, m - a]);
  const two = reduceInts([b - r, b - a, b - m]); // x → −x 로 뒤집은 것(a, b 가 자리를 바꾼다)
  const s1 = one.join(",");
  const s2 = two.join(",");
  return s1 < s2 ? s1 : s2;
}

const DIV_TAGS = ["sum", "lead", "max", "min", "count"] as const;

function divisibleCandidate(rng: Rng): Candidate<GapBody> | null {
  const tag = pickOne(rng, DIV_TAGS);
  const r = randInt(rng, -3, 5);
  const a = randInt(rng, -3, 5);
  const b = randInt(rng, -3, 5);
  if (new Set([r, a, b]).size < 3 || a > b) return null;
  const k = pickOne(rng, [-12, -8, -6, -4, -3, -2, 2, 3, 4, 6, 8, 12]);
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
  const shape = shapeKey(r, a, b, m);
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
  } else if (tag === "max") {
    // (k, k) 의 경우가 가장 크고 양수여야 «빠뜨림» · «P(x)=0 을 넣음»이 모두 답과 갈린다.
    if (best !== at3 || qValue(best) <= 0) return null;
    ans = best;
    ask = `$P(${m})$의 값 중 가장 큰 값`;
    const second = [at1, at2].reduce((x, y) => (qValue(y) > qValue(x) ? y : x));
    cands = [
      qv(second), // (k, k) 를 빠뜨린 값
      qv(total),
      ...[at1, at2].map(qv),
      qv(qAdd(best, q(k))),
      qv(qSub(qMul(q(2), at3), second)),
    ];
    tail = `$P(${m})$의 값은 차례로 $${qTex(at1)}$, $${qTex(at2)}$, $${qTex(at3)}$이므로 구하는 값은 $${qTex(best)}$이다.`;
  } else if (tag === "min") {
    // 가장 작은 값. 세 값은 at3 = at1 + at2 라서 at3 이 가장 작으려면 at1, at2 가 모두 음수여야 한다.
    // 그때 (k, k) 를 빠뜨리면 at1, at2 중 작은 값을 답한다(가장 큰 값을 묻는 꼴에서 «모두 음수»로
    // 0 을 거르던 꼴은 셋째 경우가 가장 클 수 없어 «빠뜨림»을 못 가른다 — 1차 검토 뒤 이 꼴로 바꿨다).
    if (qValue(at1) >= 0 || qValue(at2) >= 0) return null;
    ans = at3;
    ask = `$P(${m})$의 값 중 가장 작은 값`;
    const low = qValue(at1) < qValue(at2) ? at1 : at2;
    cands = [
      qv(low), // (k, k) 를 빠뜨린 값
      qv(at1 === low ? at2 : at1),
      qv(total),
      qv(qMul(at3, q(-1))),
      qv(qSub(at3, q(k))),
    ];
    tail = `$P(${m})$의 값은 차례로 $${qTex(at1)}$, $${qTex(at2)}$, $${qTex(at3)}$이므로 구하는 값은 $${qTex(at3)}$이다.`;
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
    // 가장 작은 값(k<0)은 P 를 −P 로 바꾸면 가장 큰 값(k>0)과 같은 문항이고, n+M 꼴도 답의 핵심이
    // 가장 큰 값이라 세 꼴이 열쇠를 함께 쓴다(같은 모양이면 하나만).
    key: `${tag === "min" || tag === "max" || tag === "count" ? "ext" : tag}|${shape}`,
    tag,
    group: shape,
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
    tries: 20000,
    quotas: { sum: 2, lead: 2, max: 2, min: 2, count: 2 },
    groupCap: 2,
  }),
);

// ───────────────────────────── H1-112 두 이차함수와 실근의 개수 h(t) ─────────────────────────────

const ROOT_TAGS = ["g", "fg", "count", "three"] as const;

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
  const ends = `$t=${m}$이면 $f(x)=${m}$의 근은 $p$ 하나, $g(x)=${m}$의 근은 둘이므로 $h(${m})=3$이고, 같은 까닭으로 $h(${M})=3$이다. $t<${m}$ 또는 $t>${M}$이면 한 방정식만 두 근을 가져 $h(t)=2$이다.`;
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
  if (tag === "three") {
    // h(t)=3 인 t — 양 끝 둘. 가운데 값(h=2)까지 넣거나 끝을 빼면 답과 갈린다.
    if (m + M === 0) return null;
    const ans = m + M;
    const distractors = firstFour(ans, [
      [qTex(qMul(mid, q(3))), (3 * (m + M)) / 2], // 가운데 값까지 넣은 값
      [qTex(mid), (m + M) / 2], // 가운데 값만 본 값
      [`${M}`, M],
      [`${m}`, m],
      [`${2 * (m + M)}`, 2 * (m + M)],
    ]);
    if (!distractors) return null;
    return {
      key: `three|${M - m}|${reduceInts([m, M]).join(",")}`,
      tag,
      body: {
        content: [
          ...head,
          "$h(t)=3$을 만족시키는 모든 실수 $t$의 값의 합을 구하시오.",
        ].join("\n"),
        answer: $(ans),
        distractors,
        solution: [
          ...axis,
          roots,
          midLine,
          ends,
          `따라서 $h(t)=3$인 $t$는 $${m}$, $${M}$이고 그 합은 $${ans}$이다.`,
        ].join("\n"),
        difficulty: "심화상",
        facts: { m, M, form: facts.form },
      },
    };
  }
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
    quotas: { g: 3, fg: 3, count: 3, three: 3 },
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
