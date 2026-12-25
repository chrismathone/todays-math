/**
 * 중학 보강 4차 (2026-12-25) — 시험지 · 어려운 문제집에 대어 보아 은행에 없던 다섯 유형.
 * 번호는 111번부터다(`midE` 의 101~104 다음 자리를 비워 둔다).
 *
 * 🔴 «같은 문항»을 막는 열쇠 (1차 검토 fix-mid1a): 유형마다 **답을 정하는 값을 정규화한 열쇠**로
 *    서로 다른 문항 목록을 먼저 짓고(`gapCatalog`), 생성기는 그 목록에서 고른다.
 *    닮음 · 배수 · 좌우 바꿈은 열쇠에서 없앤다. 물음의 꼴마다 수를 정하고, 모자라면 멈춘다.
 * 🔴 핵심 실수를 해도 정답이 나오는 수는 후보에서 버린다(`wrongs` 앞쪽 · 각 꼴의 거름).
 *
 * 서술형은 여기서 내지 않는다(총괄 결정 2026-12-25) — `examStudy/families/reasoning/gap4`.
 */
import {
  buildCatalog,
  type Candidate,
  catalogPicker,
  reduceInts,
} from "../../engine/gapCatalog";
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { q, qMul, qTex, type Q } from "../../high/numbers";
import { CHOICE_MARKS } from "../../problem/choiceCountRule";
import { M } from "../chooseShared";
import { dimText } from "../figureDims";
import { eunNeun, euroRo, iGa } from "../m2Josa";
import type { TypeEntry } from "../types";
import { add, inv, mul, neg, rad, type Rad, tex } from "./midD";
import { midGapEntry, type MidGapBody } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

/** `3k` · `k` — 계수 1 은 적지 않는다. */
const kk = (n: number) => (n === 1 ? "k" : `${n}k`);
/** `(3k)^{2}` · `k^{2}` */
const kk2 = (n: number) => (n === 1 ? "k^{2}" : `(${n}k)^{2}`);

/** 값에서 결정적으로 0..n-1 — 보기 자리 · 그림 기울기처럼 «답과 무관한 겉모양»에 쓴다. */
function hashOf(nums: readonly number[], n: number): number {
  let h = 0x811c9dc5;
  for (const v of nums) {
    h ^= Math.round(v * 1000) | 0;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) % n;
}

const val = (x: Rad): number =>
  [...x].reduce((s, [n, k]) => s + (k.n / k.d) * Math.sqrt(n), 0);
const deg = (n: number) => `${n}^\\circ`;
const CM = "\\,\\mathrm{cm}";
const ol = (s: string) => `\\overline{${s}}`;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

type Wrong = { t: string; v: number };

/**
 * 값이 서로 다른 오답 넷 — 앞에 둔 것(풀이에서 나오는 실수)부터 쓴다.
 * `max` 를 넘는 값(예: 1 보다 큰 사인)은 쓰지 않는다 — 풀지 않고 지워진다.
 * `above` 이상인 값(예: 반원 이상의 호)은 한 문항에 하나까지만.
 */
function fourWrongs(
  ans: number,
  list: readonly Wrong[],
  opt: { max?: number; above?: number } = {},
): string[] | null {
  const seen = [ans];
  const out: string[] = [];
  let high = 0;
  for (const w of list) {
    if (!Number.isFinite(w.v) || w.v <= 0) continue;
    if (opt.max !== undefined && w.v > opt.max + 1e-9) continue;
    if (seen.some((s) => Math.abs(s - w.v) < 1e-9)) continue;
    if (opt.above !== undefined && w.v >= opt.above - 1e-9) {
      if (high >= 1) continue;
      high += 1;
    }
    seen.push(w.v);
    out.push(M(w.t));
    if (out.length === 4) return out;
  }
  return null;
}

// ───────────────────────────── 그림(FigureSpec v2) ─────────────────────────────

type XY = readonly [number, number];
/** 굵게 반올림하면 «점이 선분 위에 있다»는 엔진의 검사에 걸린다. */
const r4 = (v: number) => Math.round(v * 1e6) / 1e6;
const RAD = Math.PI / 180;
const polar = (c: XY, r: number, d: number): XY => [
  c[0] + r * Math.cos(d * RAD),
  c[1] + r * Math.sin(d * RAD),
];
/** 수학 좌표(위가 +) → 그림 좌표(아래가 +), 왼쪽 위 여백 20. */
function placer(all: readonly XY[], size: number) {
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const s = size / Math.max(maxX - minX, maxY - minY);
  return {
    s,
    at: ([x, y]: XY) => [r4(20 + (x - minX) * s), r4(20 + (maxY - y) * s)],
  };
}
const COMPASS = ["E", "NE", "N", "NW", "W", "SW", "S", "SE"] as const;
/** 수학 각도에 가장 가까운 여덟 방향. */
const compass = (d: number) =>
  COMPASS[((Math.round(d / 45) % 8) + 8) % 8] ?? "N";
/** 점과 선분 사이의 거리 */
function segDist(p: XY, a: XY, b: XY): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy),
    ),
  );
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
/** 점 글자를 둘 방향 — 글자 자리와 점에서 글자까지의 사이가 선분 · 다른 점에서 가장 먼 쪽. */
function freeSide(
  at: XY,
  gap: number,
  segs: readonly (readonly [XY, XY])[],
  dots: readonly XY[],
): (typeof COMPASS)[number] {
  let best: (typeof COMPASS)[number] = "S";
  let score = -1;
  COMPASS.forEach((name, i) => {
    const d = i * 45;
    const spots = [polar(at, gap, d), polar(at, gap / 2, d)];
    const s = Math.min(
      ...spots.flatMap((p) => [
        ...segs.map(([a, b]) => segDist(p, a, b)),
        ...dots.map((o) => Math.hypot(p[0] - o[0], p[1] - o[1])),
      ]),
    );
    if (s > score + 1e-9) [best, score] = [name, s];
  });
  return best;
}

// ───────────────────────────── M2-111 유한소수로 나타낼 수 없는 해 ─────────────────────────────

const DENOMS = [6, 12, 14, 15, 18, 24, 28, 30, 35, 36, 42, 45, 72, 90] as const;
/** 2 와 5 를 뺀 몫 — 이것이 분자를 나누어야 유한소수가 된다. */
function oddPart(n: number): number {
  let m = n;
  while (m % 2 === 0) m /= 2;
  while (m % 5 === 0) m /= 5;
  return m;
}
/** `12` → `2^{2}\times 3` */
function factorTex(n: number): string {
  const out: string[] = [];
  let m = n;
  for (let p = 2; p <= m; p += 1) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e += 1;
    }
    if (e) out.push(e === 1 ? `${p}` : `${p}^{${e}}`);
  }
  return out.join("\\times ");
}
const term = (c: number, v: string) =>
  c === 1 ? v : c === -1 ? `-${v}` : `${c}${v}`;

/**
 * `ax+b=cx+qk+d` → `x=(qk+s)/D`. 겉모양(a, b, c, d)은 (D, q, s)에서 결정적으로 나온다.
 *
 * 🔴 정수가 되는 k 가 있으면 버린다 — «정수를 유한소수로 나타낼 수 있나»는 갈리는 말이다.
 */
function finiteSetup(D: number, qk: number, s: number) {
  const c = 1 + ((qk + s) % 4);
  const a = D + c;
  const b = 1 + ((D + qk) % 7);
  const d = b + s;
  return {
    eq: `${term(a, "x")}+${b}=${term(c, "x")}+${term(qk, "k")}+${d}`,
    a,
    b,
    c,
  };
}

/**
 * 꼴 — mc(될 수 없는 것) · sum/count(나타낼 수 없도록 하는 k 의 합 · 개수) · two(두 자리의 개수)
 * · fsum/fmax(나타낼 수 있도록 하는 k 의 합 · 그때의 해 가운데 가장 큰 것).
 * 🔴 «분모가 4 인 유한소수»처럼 분모를 주는 꼴은 걷었다(fix-mid1b) — k 를 넣어 약분만 하면 맞아 판단이 안 드러난다.
 */
const FINITE_KINDS = ["mc", "sum", "count", "two", "fsum", "fmax"] as const;

function finiteCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const D = pick(rng, DENOMS);
  const qk = intBetween(rng, 1, 9);
  const s = intBetween(rng, 1, 9);
  const kind = pick(rng, FINITE_KINDS);
  const odd = oddPart(D);
  const ks = kind === "two" ? range(10, 99) : range(1, 9);
  if (ks.some((k) => (qk * k + s) % D === 0)) return null;
  const fin = ks.filter((k) => (qk * k + s) % odd === 0);
  const rest = ks.filter((k) => !fin.includes(k));
  if (kind === "two" ? fin.length < 3 : fin.length < 1 || fin.length > 4)
    return null;
  if ((kind === "fsum" || kind === "fmax") && fin.length < 2) return null;
  // 분모에 3² 이 있으면 «3 의 배수»만 보아도 같은 k 가 나오는 판은 버린다 — 판단이 안 드러난다.
  const nine = odd % 9 === 0;
  if (
    nine &&
    ks.filter((k) => (qk * k + s) % (odd / 3) === 0).length === fin.length
  )
    return null;
  const g = gcd(qk, odd);
  const md = odd / g; // 공약수를 묶어 낸 뒤 남는 배수 조건
  const { eq, a, c } = finiteSetup(D, qk, s);
  const num = `${term(qk, "k")}+${s}`;
  const lead = `$x$에 대한 일차방정식 $${eq}$의 해를 유한소수로 나타낼 수 없을 때,`;
  /** «나타낼 수 없도록(있도록) 하는 한 자리의 자연수 k» — k 가 여럿임이 읽히게 */
  const ask = (can: boolean, digits: string, what: string) =>
    `$x$에 대한 일차방정식 $${eq}$의 해를 유한소수로 나타낼 수 ${can ? "있도록" : "없도록"} 하는 ${digits} 자연수 $k$의 ${what}`;
  // 실수 ⑵ 분모에 3² 이 있는데 분자가 3 의 배수이기만 하면 된다고 본다.
  const three = nine ? ks.filter((k) => (qk * k + s) % (odd / 3) === 0) : [];
  const head = [
    `$${eq}$에서 $${term(a - c, "x")}=${num}$이므로 $x=\\dfrac{${num}}{${D}}$`,
    `$${D}=${factorTex(D)}$이므로 약분한 뒤 분모의 소인수가 $2$나 $5$뿐이려면 $${num}$${iGa(s)} $${odd}$의 배수여야 한다.${nine ? ` 분모의 $3^{2}$이 모두 약분되어야 하므로 $3$의 배수로는 부족하다.` : ""}`,
    ...(g > 1
      ? [
          `$${num}=${g}(${term(qk / g, "k")}+${s / g})$이므로 $${term(qk / g, "k")}+${s / g}$${iGa(s / g)} $${md}$의 배수여야 한다.`,
        ]
      : []),
  ];
  // 실수 ⑴ 분자 대신 k 가 홀수 몫의 배수인지 본다.
  const kMultiple = ks.filter((k) => k % odd !== 0);
  const tag = kind === "mc" ? "mc" : `${kind}${nine ? "9" : ""}`;
  const difficulty = kind === "mc" ? "응용" : nine ? "심화중" : "심화하";
  const facts = { D, q: qk, s, kind: FINITE_KINDS.indexOf(kind) };
  const group = `D${D}`;
  if (kind === "sum" || kind === "count") {
    const isSum = kind === "sum";
    const ansV = isSum ? sum(rest) : rest.length;
    const notThree = ks.filter((k) => !three.includes(k));
    const wrongs: Wrong[] = isSum
      ? [
          ...(nine ? [{ t: `${sum(notThree)}`, v: sum(notThree) }] : []), // 3 의 배수면 된다고 본 값
          { t: `${sum(ks)}`, v: sum(ks) }, // 약분을 안 보고 모두 순환소수로 본 값
          { t: `${sum(fin)}`, v: sum(fin) }, // 유한소수가 되는 k 를 더한 값
          { t: `${sum(kMultiple)}`, v: sum(kMultiple) }, // 분자 대신 k 를 본 값
          { t: `${sum(rest) - rest[0]!}`, v: sum(rest) - rest[0]! },
          { t: `${sum(rest) + fin[0]!}`, v: sum(rest) + fin[0]! },
        ]
      : [
          ...(nine ? [{ t: `${notThree.length}`, v: notThree.length }] : []),
          { t: "9", v: 9 },
          { t: `${fin.length}`, v: fin.length },
          { t: `${kMultiple.length}`, v: kMultiple.length },
          { t: `${rest.length - 1}`, v: rest.length - 1 },
          { t: `${rest.length + 1}`, v: rest.length + 1 },
        ];
    if (wrongs.slice(0, nine ? 4 : 3).some((w) => w.v === ansV)) return null;
    const distractors = fourWrongs(ansV, wrongs);
    if (!distractors) return null;
    return {
      key: `${tag}|${fin.join(",")}`,
      tag,
      group,
      body: {
        content: `${ask(false, "한 자리의", isSum ? "값의 합을" : "개수를")} 구하시오.`,
        answer: M(ansV),
        distractors,
        solution: [
          ...head,
          `$k=${fin.join(",\\,")}$일 때 $x$는 유한소수로 나타낼 수 있다.`,
          `따라서 $k=${rest.join(",\\,")}$이므로 구하는 ${isSum ? "합은" : "개수는"} $${ansV}$이다.`,
        ].join("\n"),
        difficulty,
        facts,
      },
    };
  }
  if (kind === "mc") {
    // 유한소수가 되는 k 하나와 그렇지 않은 k 넷 — 작은 수부터, 정답 자리는 값에서 정한다.
    const at = hashOf([D, qk, s], 5);
    const okAt = fin.filter(
      (k) =>
        rest.filter((r) => r < k).length >= at &&
        rest.filter((r) => r > k).length >= 4 - at,
    );
    if (okAt.length === 0) return null;
    const bad = okAt[hashOf([D, s, qk], okAt.length)]!;
    const below = at === 0 ? [] : rest.filter((r) => r < bad).slice(-at);
    const above = rest.filter((r) => r > bad).slice(0, 4 - at);
    const five = [...below, bad, ...above];
    if (five.length !== 5) return null;
    const x = q(qk * bad + s, D);
    return {
      key: `mc|${fin.join(",")}`,
      tag,
      group,
      body: {
        content: [
          `${lead} 다음 중 한 자리의 자연수 $k$의 값이 될 수 없는 것은?`,
          ...five.map((v, i) => `${CHOICE_MARKS[i]} ${M(v)}`),
        ].join("\n"),
        answer: CHOICE_MARKS[at]!,
        solution: [
          ...head,
          `$k=${bad}$이면 $${num}=${qk * bad + s}$${iGa(qk * bad + s)} $${odd}$의 배수이므로 $x=\\dfrac{${qk * bad + s}}{${D}}=${qTex(x)}$${eunNeun(x.n)} 유한소수로 나타낼 수 있다.`,
          `나머지 수는 $${num}$${iGa(s)} $${odd}$의 배수가 아니다.`,
          `따라서 $k$의 값이 될 수 없는 것은 ${CHOICE_MARKS[at]} $${bad}$이다.`,
        ].join("\n"),
        difficulty,
        facts: { ...facts, bad },
      },
    };
  }
  if (kind === "fsum" || kind === "fmax") {
    // 유한소수로 나타낼 수 있도록 하는 k — 그 값의 합, 또는 그때의 해 가운데 가장 큰 것.
    const xOf = (k: number) => q(qk * k + s, D);
    const isSum = kind === "fsum";
    const kMax = fin.at(-1)!;
    // 가장 큰 k(9)가 그대로 답이 되면 판단이 안 드러난다
    if (!isSum && kMax === 9) return null;
    if (nine && !isSum && Math.max(...three) === kMax) return null;
    const ansQ = isSum ? q(sum(fin)) : xOf(kMax);
    // 실수 ⑶ 이항에서 부호를 틀림 — 분자가 qk+(d+b) 가 되어 같은 풀이로 가장 큰 해를 구한 값(1차 재검토 fix-mid1c)
    const sWrong = s + 2 * finiteSetup(D, qk, s).b;
    const finWrong = ks.filter((k) => (qk * k + sWrong) % odd === 0);
    const signX = finWrong.length ? q(qk * finWrong.at(-1)! + sWrong, D) : null;
    const wrongs: Wrong[] = isSum
      ? [
          ...(nine ? [{ t: `${sum(three)}`, v: sum(three) }] : []), // 3 의 배수면 된다고 본 값
          { t: `${sum(rest)}`, v: sum(rest) }, // 순환소수가 되는 k 를 더한 값
          {
            t: `${sum(ks.filter((k) => k % odd === 0))}`,
            v: sum(ks.filter((k) => k % odd === 0)),
          }, // 분자 대신 k 를 본 값
          { t: `${sum(fin) - fin[0]!}`, v: sum(fin) - fin[0]! },
          { t: `${sum(fin) + rest[0]!}`, v: sum(fin) + rest[0]! },
          { t: `${sum(fin) + 1}`, v: sum(fin) + 1 },
        ]
      : [
          ...(nine ? [xOf(Math.max(...three))] : []), // 3 의 배수면 된다고 본 값
          ...(signX ? [signX] : []), // 이항할 때 부호를 틀린 값
          ...fin.slice(0, -1).reverse().map(xOf), // 다른 유한소수
          xOf(kMax + 1),
          xOf(9), // 가장 큰 k 의 해
          q(qk * kMax + s + 1, D),
        ].map((x) => ({ t: qTex(x), v: x.n / x.d }));
    const ansV = ansQ.n / ansQ.d;
    if (wrongs.slice(0, nine ? 2 : 1).some((w) => Math.abs(w.v - ansV) < 1e-9))
      return null;
    // 순환소수인 보기를 지우고 가장 큰 것을 골라도 맞지 않게 — 유한소수이면서 정답보다 큰 보기(부호를 틀린 값)를 둔다
    if (!isSum && !(signX && signX.n / signX.d > ansV)) return null;
    const distractors = fourWrongs(ansV, wrongs);
    if (!distractors) return null;
    return {
      key: `${tag}|${fin.join(",")}`,
      tag,
      group,
      body: {
        content: isSum
          ? `${ask(true, "한 자리의", "값의 합을")} 구하시오.`
          : `${ask(true, "한 자리의", "값을")} 모두 찾을 때, 그때의 해 가운데 가장 큰 것을 구하시오.`,
        answer: M(qTex(ansQ)),
        distractors,
        solution: [
          ...head,
          `$k$가 한 자리의 자연수일 때 $${num}$${iGa(s)} $${odd}$의 배수가 되는 것은 $k=${fin.join(",\\,")}$일 때이다.`,
          isSum
            ? `따라서 구하는 합은 $${fin.join("+")}=${sum(fin)}$이다.`
            : `$k$가 클수록 해가 크므로 $k=${kMax}$일 때 $x=\\dfrac{${qk * kMax + s}}{${D}}=${qTex(ansQ)}$이다.`,
        ].join("\n"),
        difficulty,
        facts,
      },
    };
  }
  // two — 두 자리의 자연수: 배수 조건을 나머지로 바꾸어 센다.
  const r = fin[0]! % md;
  // 배수 조건을 «k 를 md 로 나눈 나머지»로 바꾸는 식 — q'k+s' = md(uk+w) ± (k−r).
  // q' 를 md 로 나눈 나머지가 1 이거나 md−1 인 것만 낸다(그래야 한 줄로 바뀐다).
  const [q1, s1] = [qk / g, s / g];
  const sg =
    md > 2 && q1 % md === 1 ? 1 : md > 2 && q1 % md === md - 1 ? -1 : 0;
  if (sg === 0) return null;
  const [u, w] = [(q1 - sg) / md, (s1 + sg * r) / md];
  if (!Number.isInteger(w)) return null;
  const inner =
    u === 0
      ? `${w}`
      : w === 0
        ? term(u, "k")
        : `${term(u, "k")}${w > 0 ? "+" : ""}${w}`;
  const kr = r === 0 ? "k" : `k-${r}`;
  const tail = `${sg > 0 ? "+" : "-"}${r === 0 ? "k" : `(${kr})`}`;
  const front =
    u === 0
      ? `${md}\\times ${w}`
      : w === 0
        ? term(md * u, "k")
        : `${md}(${inner})`;
  const identity = `$${term(q1, "k")}+${s1}=${front}${tail}$이므로 $${term(q1, "k")}+${s1}$${iGa(s1)} $${md}$의 배수이려면 $${kr}$${iGa(r === 0 ? 1 : r)} $${md}$의 배수여야 한다.`;
  const three2 = nine
    ? ks.filter((k) => (qk * k + s) % (odd / 3) === 0).length
    : 0;
  const ansV = rest.length;
  const wrongs: Wrong[] = [
    ...(nine ? [{ t: `${90 - three2}`, v: 90 - three2 }] : []), // 3 의 배수면 된다고 본 값
    { t: "90", v: 90 }, // 약분을 안 본 값
    { t: `${fin.length}`, v: fin.length }, // 유한소수가 되는 k 의 개수
    { t: `${kMultiple.length}`, v: kMultiple.length }, // 분자 대신 k 를 본 값
    { t: `${ansV - 1}`, v: ansV - 1 },
    { t: `${ansV + 1}`, v: ansV + 1 },
  ];
  if (wrongs.slice(0, nine ? 4 : 3).some((x) => x.v === ansV)) return null;
  const distractors = fourWrongs(ansV, wrongs);
  if (!distractors) return null;
  const cond =
    r === 0
      ? `$${md}$의 배수`
      : `$${md}$${euroRo(md)} 나눈 나머지가 $${r}$인 수`;
  return {
    key: `${tag}|${md}|${r}`,
    tag,
    group,
    body: {
      content: `${ask(false, "두 자리의", "개수를")} 구하시오.`,
      answer: M(ansV),
      distractors,
      solution: [
        ...head,
        identity,
        `즉 $k$는 ${cond}이어야 한다.`,
        `두 자리의 자연수 중 그런 수는 $${fin[0]}$, $${fin[1]}$, $\\cdots$, $${fin.at(-1)}$의 $${fin.length}$개이다.`,
        `따라서 구하는 개수는 $90-${fin.length}=${ansV}$이다.`,
      ].join("\n"),
      difficulty,
      facts,
    },
  };
}

/**
 * 분자(qk+s)와 그 분자가 되어야 할 배수가 같으면 찾는 k 까지 같다 — 꼴이 달라도 하나만 고른다
 * (1차 재검토 fix-mid1c: 3k+6 이 9 의 배수 · k+5 가 3 의 배수가 두 번씩 나왔다).
 */
function finiteDistinct(rng: Rng): Candidate<MidGapBody> | null {
  const c = finiteCandidate(rng);
  if (!c) return null;
  const f = c.body.facts as { D: number; q: number; s: number };
  return { ...c, distinct: [`N${f.q}|${f.s}|${oddPart(f.D)}`] };
}

export const FINITE_CATALOG = catalogPicker(() =>
  buildCatalog(finiteDistinct, {
    seedBase: 2026122501,
    tries: 80000,
    quotas: {
      mc: 2,
      sum: 2,
      sum9: 1,
      // fmax9 를 count9 앞에 — 분자가 같을 때 남길 쪽(fix-mid1c: 9 를 바꾸고 1 을 둔다)
      fmax9: 1,
      count: 1,
      count9: 1,
      two: 1,
      two9: 1,
      fsum: 1,
      fmax: 1,
    },
    groupCap: 2,
  }),
);

// ───────────────────────────── M3-111 내심과 외접원이 자르는 호 ─────────────────────────────

// 90° 는 «중심각의 합을 ∠A 로 본 실수»가 맞아 버린다. 서술형(gap4)이 쓰는 48 · 56 · 100 · 108 은 비운다.
const ARC_ANGLES = [30, 36, 40, 42, 45, 50, 54, 60, 64, 66, 70, 78, 80, 84];
const RADII = [3, 4, 5, 6, 8, 9, 10, 12];

/** 원 위 자리(수학 각도) */
function arcAngles(A: number, B: number) {
  const C = 180 - A - B;
  const thB = 270 - A;
  const thC = 270 + A;
  const thA = 270 + A + 2 * B;
  return { C, thA, thB, thC, thP: thA + C, thQ: thC + B };
}

/**
 * ∠B 는 답과 무관 — ∠A 에서 정한다. 두 각이 같아 보이지 않게 벌리고,
 * 중심이 BQ 나 CP 바로 곁에 놓여 «지름»으로 읽히는 각은 피한다.
 */
function arcB(A: number): number | null {
  const half = (180 - A) / 2;
  let best: number | null = null;
  for (let B = 22; B <= 158 - A; B += 1) {
    const C = 180 - A - B;
    // 두 각이 같아 보이지 않게 8° 이상 벌리고, 둘 다 예각으로
    if (Math.abs(B - half) < 8 || B >= 88 || C >= 88) continue;
    // 현 BQ 의 중심각 2A+B, 현 CP 의 중심각 2B+C — 중심에서 현까지 거리 |cos(중심각/2)|
    const d1 = Math.abs(Math.cos(((2 * A + B) / 2) * RAD));
    const d2 = Math.abs(Math.cos(((2 * B + C) / 2) * RAD));
    if (d1 < 0.14 || d2 < 0.14) continue;
    // 반쯤 벌린 자리(12°)에 가까운 것
    if (
      best === null ||
      Math.abs(Math.abs(B - half) - 12) < Math.abs(Math.abs(best - half) - 12)
    )
      best = B;
  }
  return best;
}

type ArcMark = { kind: "A" | "BIC" | "none"; label?: string };
type ArcHighlight = "two" | "paq";

/**
 * 서술형(gap4 내심과 호)이 쓰는 그림 — ∠A 에서 ∠B 를 정해 `arcFigure` 로 그린다.
 * 그려지는 ∠B 가 없으면 던진다(저작 사례의 각을 바꿔야 한다).
 */
export function incenterArcFigure(A: number, mark: ArcMark, hi: ArcHighlight) {
  const B = arcB(A) ?? arcBLoose(A);
  if (B === null) throw Error(`∠A=${A}° 는 그림의 ∠B 를 정하지 못한다.`);
  return arcFigure(A, B, mark, hi);
}

/**
 * `arcB` 가 못 고르는 ∠A(서술형의 48° — 두 현이 모두 중심 곁을 지난다)에서 쓰는 두 번째 고르기:
 * 두 각을 4° 이상 벌리고 중심에서 두 현까지 반지름의 0.12 배 이상. 그 가운데 현이 중심에서 가장 먼 것.
 */
function arcBLoose(A: number): number | null {
  const half = (180 - A) / 2;
  let best: number | null = null;
  let bestGap = 0;
  for (let B = 22; B <= 158 - A; B += 1) {
    const C = 180 - A - B;
    if (Math.abs(B - half) < 4 || B >= 88 || C >= 88) continue;
    const gap = Math.min(
      Math.abs(Math.cos(((2 * A + B) / 2) * RAD)),
      Math.abs(Math.cos(((2 * B + C) / 2) * RAD)),
    );
    if (gap >= 0.12 && gap > bestGap) [best, bestGap] = [B, gap];
  }
  return best;
}

/** 원 · 삼각형 · 두 직선 · 강조한 호. */
function arcFigure(A: number, B: number, mark: ArcMark, hi: ArcHighlight) {
  const O: XY = [0, 0];
  const at = (d: number) => polar(O, 1, d);
  const { C, thA, thB, thC, thP, thQ } = arcAngles(A, B);
  const pA = at(thA);
  const pB = at(thB);
  const pC = at(thC);
  const pP = at(thP);
  const pQ = at(thQ);
  const len = (u: XY, v: XY) => Math.hypot(u[0] - v[0], u[1] - v[1]);
  const [a, b, c] = [len(pB, pC), len(pC, pA), len(pA, pB)];
  const pI: XY = [
    (a * pA[0] + b * pB[0] + c * pC[0]) / (a + b + c),
    (a * pA[1] + b * pB[1] + c * pC[1]) / (a + b + c),
  ];
  const { s, at: to } = placer([at(0), at(90), at(180), at(270)], 200);
  const pts: Record<string, XY> = {
    O,
    A: pA,
    B: pB,
    C: pC,
    P: pP,
    Q: pQ,
    I: pI,
    m1: at(thA + C / 2),
    m2: at(thC + B / 2),
    m3: at(thA - B / 2), // 호 AQ(점 B 를 포함하지 않는 쪽)의 가운데
  };
  const points = Object.fromEntries(
    Object.entries(pts).map(([k, p]) => {
      const [x, y] = to(p);
      return [k, k === "O" || k === "I" ? { x, y, dot: true } : [x, y]];
    }),
  );
  const segs: [XY, XY][] = [
    [pA, pB],
    [pB, pC],
    [pC, pA],
    [pB, pQ],
    [pC, pP],
  ];
  const iSide = freeSide(pI, 0.14, segs, [O]);
  // O 의 글자는 I 와 I 의 글자 자리를 함께 피한다.
  const iLabel = polar(pI, 0.14, COMPASS.indexOf(iSide) * 45);
  const oSide = freeSide(O, 0.16, segs, [pI, iLabel]);
  const arcs =
    hi === "two"
      ? {
          arcPA: { from: "P", through: "m1", to: "A", stroke_width: 3.4 },
          arcCQ: { from: "C", through: "m2", to: "Q", stroke_width: 3.4 },
        }
      : {
          arcPA: { from: "P", through: "m1", to: "A", stroke_width: 3.4 },
          arcAQ: { from: "A", through: "m3", to: "Q", stroke_width: 3.4 },
        };
  const angles =
    mark.kind === "A"
      ? {
          aA: {
            vertex: "A",
            points: ["B", "C"],
            label: mark.label,
            radius: 12,
            label_distance: 30,
          },
        }
      : mark.kind === "BIC"
        ? {
            aI: {
              vertex: "I",
              points: ["B", "C"],
              label: mark.label,
              radius: 10,
              label_distance: 24,
            },
          }
        : undefined;
  return {
    version: 2,
    points,
    circles: { c: { center: "O", radius: r4(s) } },
    segments: {
      s_AB: ["A", "B"],
      s_BC: ["B", "C"],
      s_CA: ["C", "A"],
      s_BQ: ["B", "Q"],
      s_CP: ["C", "P"],
    },
    arcs,
    ...(angles && { angles }),
    labels: {
      A: { text: "A", position: compass(thA) },
      B: { text: "B", position: compass(thB) },
      C: { text: "C", position: compass(thC) },
      P: { text: "P", position: compass(thP) },
      Q: { text: "Q", position: compass(thQ) },
      I: { text: "I", position: iSide },
      O: { text: "O", position: oSide },
    },
  };
}

const ARC_TAGS = ["len", "ratio", "rev", "bic", "paq"] as const;

function arcCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const A = pick(rng, ARC_ANGLES);
  const tag = pick(rng, ARC_TAGS);
  const R = pick(rng, RADII);
  const B = arcB(A);
  if (B === null) return null;
  const half = (180 - A) / 2;
  const coef = q(R * (180 - A), 180);
  const arcTex = (k: Q) => (k.n === k.d ? "\\pi" : `${qTex(k)}\\pi`);
  const v = (k: Q) => k.n / k.d;
  const circle = (withR: boolean) =>
    withR ? `반지름의 길이가 $${R}${CM}$인 원 $O$` : "원 $O$";
  const tail =
    "$\\triangle ABC$의 내심을 $I$라 하고, 두 직선 $BI$, $CI$가 원 $O$와 만나는 점 중 $B$, $C$가 아닌 점을 각각 $Q$, $P$라 하자.";
  const stem = (withR: boolean, given: string) =>
    `그림과 같이 ${circle(withR)}에 내접하는 $\\triangle ABC$에서 ${given} ${tail}`;
  const arcs =
    "점 $C$를 포함하지 않는 호 $PA$와 점 $B$를 포함하지 않는 호 $CQ$";
  const bisect = `점 $I$가 $\\triangle ABC$의 내심이므로 직선 $BI$, $CI$는 각각 $\\angle B$, $\\angle C$의 이등분선이다.`;
  const inscribed = `$\\angle PCA=\\dfrac{1}{2}\\angle C$, $\\angle CBQ=\\dfrac{1}{2}\\angle B$이고, 이 두 각은 각각 호 $PA$, 호 $CQ$에 대한 원주각이다.`;
  const centralLine = `두 원주각의 크기의 합은 $\\dfrac{1}{2}(\\angle B+\\angle C)=\\dfrac{1}{2}\\times(180^\\circ-${deg(A)})=${deg(half)}$이므로 두 호에 대한 중심각의 크기의 합은 $${deg(180 - A)}$이다.`;
  const lengthLine = `$2\\pi\\times ${R}\\times\\dfrac{${deg(180 - A)}}{360^\\circ}=${arcTex(coef)}${CM}$`;
  const lengthWrongs = (): Wrong[] => {
    const mk = (k: Q) => ({ t: `${arcTex(k)}${CM}`, v: v(k) });
    return [
      mk(qMul(coef, q(1, 2))), // 원주각을 중심각으로 본 값
      mk(q(R * A, 180)), // 각 A 에 대한 호로 본 값
      mk(qMul(coef, q(2))), // 중심각을 두 배로 센 값
      mk(q(R * (180 + A), 180)), // 반대쪽 큰 호로 본 값
      mk(qMul(coef, q(3, 2))),
      mk(qMul(coef, q(3, 4))),
    ];
  };
  const markA: ArcMark = { kind: "A", label: `${A}°` };
  const facts = { A, form: ARC_TAGS.indexOf(tag) };
  const key = `${tag}|${A}`;
  const group = `A${A}`;
  const semicircle = R; // 반원의 길이는 Rπ — 계수 R 이상이면 반원 이상
  if (tag === "len" || tag === "paq") {
    const distractors = fourWrongs(v(coef), lengthWrongs(), {
      above: semicircle,
    });
    if (!distractors) return null;
    const ask =
      tag === "len"
        ? `${arcs}의 길이의 합을 구하시오.`
        : "점 $A$를 지나는 호 $PAQ$의 길이를 구하시오. (단, 호 $PAQ$는 점 $B$, $C$를 포함하지 않는다.)";
    return {
      key,
      tag,
      group,
      body: {
        content: `${stem(true, `$\\angle A=${deg(A)}$이다.`)} ${ask}`,
        answer: M(`${arcTex(coef)}${CM}`),
        distractors,
        solution: [
          bisect,
          inscribed,
          ...(tag === "paq"
            ? [
                `또 $\\angle ABQ=\\angle QBC$이므로 호 $AQ$와 호 $CQ$의 길이가 같다. 따라서 호 $PAQ$의 길이는 호 $PA$와 호 $CQ$의 길이의 합과 같다.`,
              ]
            : []),
          centralLine,
          `구하는 길이는 ${lengthLine}이다.`,
        ].join("\n"),
        difficulty: "심화중",
        facts: { ...facts, R },
        figureSpec: arcFigure(A, B, markA, tag === "paq" ? "paq" : "two"),
      },
    };
  }
  if (tag === "ratio") {
    const ratio = q(180 - A, 360);
    const wrongs: Wrong[] = [
      { t: qTex(q(180 - A, 720)), v: (180 - A) / 720 }, // 원주각 그대로
      { t: qTex(q(A, 360)), v: A / 360 }, // 각 A 쪽
      { t: qTex(q(180 - A, 180)), v: (180 - A) / 180 },
      { t: qTex(q(A, 720)), v: A / 720 },
      { t: qTex(q(180 + A, 720)), v: (180 + A) / 720 },
      { t: qTex(q(180 - A, 540)), v: (180 - A) / 540 },
    ];
    const distractors = fourWrongs(ratio.n / ratio.d, wrongs, { above: 0.5 });
    if (!distractors) return null;
    return {
      key,
      tag,
      group,
      body: {
        content: `${stem(false, `$\\angle A=${deg(A)}$이다.`)} ${arcs}의 길이의 합은 원 $O$의 둘레의 길이의 몇 배인지 구하시오.`,
        answer: M(qTex(ratio)),
        distractors,
        solution: [
          bisect,
          inscribed,
          centralLine,
          `한 원에서 호의 길이는 중심각의 크기에 정비례하므로 구하는 값은 $\\dfrac{${deg(180 - A)}}{360^\\circ}=${qTex(ratio)}$(배)이다.`,
        ].join("\n"),
        difficulty: "심화중",
        facts,
        figureSpec: arcFigure(A, B, markA, "two"),
      },
    };
  }
  if (tag === "bic") {
    const bic = 90 + A / 2;
    if (!Number.isInteger(bic)) return null;
    const distractors = fourWrongs(
      v(coef),
      [
        // ∠BIC 를 ∠A 로 본 값
        {
          t: `${arcTex(q(R * (180 - bic), 180))}${CM}`,
          v: (R * (180 - bic)) / 180,
        },
        ...lengthWrongs(),
      ],
      { above: semicircle },
    );
    if (!distractors) return null;
    return {
      key,
      tag,
      group,
      body: {
        content: `${stem(true, `$\\angle BIC=${deg(bic)}$이다.`)
          .replace("에서 $\\angle BIC", "의 내심을 $I$라 할 때 $\\angle BIC")
          .replace(
            " $\\triangle ABC$의 내심을 $I$라 하고,",
            "",
          )} ${arcs}의 길이의 합을 구하시오.`,
        answer: M(`${arcTex(coef)}${CM}`),
        distractors,
        solution: [
          bisect,
          `$\\triangle IBC$에서 $\\angle BIC=180^\\circ-\\dfrac{1}{2}(\\angle B+\\angle C)=180^\\circ-\\dfrac{1}{2}(180^\\circ-\\angle A)=90^\\circ+\\dfrac{1}{2}\\angle A$이므로 $90^\\circ+\\dfrac{1}{2}\\angle A=${deg(bic)}$, $\\angle A=${deg(A)}$`,
          inscribed,
          centralLine,
          `구하는 길이의 합은 ${lengthLine}이다.`,
        ].join("\n"),
        difficulty: "심화중",
        facts: { ...facts, R },
        figureSpec: arcFigure(A, B, { kind: "BIC", label: `${bic}°` }, "two"),
      },
    };
  }
  // rev — 호의 길이의 합에서 거꾸로 ∠A
  const total = `${arcTex(coef)}${CM}`;
  const wrongs: Wrong[] = [
    { t: deg(180 - A), v: 180 - A }, // 중심각을 답으로 쓴 값
    { t: deg(half), v: half }, // 원주각의 합을 답으로 쓴 값
    { t: deg(Math.abs(2 * A - 180)), v: Math.abs(2 * A - 180) }, // 원주각을 중심각으로 본 값
    { t: deg(A + 6), v: A + 6 },
    { t: deg(A - 6), v: A - 6 },
    { t: deg(A + 12), v: A + 12 },
  ].filter((w) => w.v > 0 && w.v < 180);
  // 그림이 예각삼각형이라 90° 를 넘는 보기는 하나까지
  const distractors = fourWrongs(A, wrongs, { above: 90.0001 });
  if (!distractors) return null;
  return {
    key,
    tag,
    group,
    body: {
      content: `${stem(true, "").replace("에서  ", "가 있다. ")} ${arcs}의 길이의 합이 $${total}$일 때, $\\angle A$의 크기를 구하시오.`,
      answer: M(deg(A)),
      distractors,
      solution: [
        bisect,
        `$\\angle PCA=\\dfrac{1}{2}\\angle C$, $\\angle CBQ=\\dfrac{1}{2}\\angle B$이므로 두 호에 대한 원주각의 크기의 합은 $\\dfrac{1}{2}(180^\\circ-\\angle A)$이고, 중심각의 크기의 합은 $180^\\circ-\\angle A$이다.`,
        `$2\\pi\\times ${R}\\times\\dfrac{180^\\circ-\\angle A}{360^\\circ}=${arcTex(coef)}$에서 $180^\\circ-\\angle A=${deg(180 - A)}$`,
        `구하는 크기는 $\\angle A=${deg(A)}$이다.`,
      ].join("\n"),
      difficulty: "심화중",
      facts: { ...facts, R },
      // ∠A 가 답이라 그림에 크기를 적지 않는다.
      figureSpec: arcFigure(A, B, { kind: "none" }, "two"),
    },
  };
}

export const ARC_CATALOG = catalogPicker(() =>
  buildCatalog(arcCandidate, {
    seedBase: 2026122502,
    tries: 3000,
    quotas: { len: 2, ratio: 2, rev: 2, bic: 2, paq: 2 },
    groupCap: 1,
  }),
);

// ───────────────────────────── M3-112 한 꼭짓점을 공유하는 삼각형들의 내접원 ─────────────────────────────

/**
 * 접선의 길이 t(점 A) · x1..x(n+1) 로 삼각형을 펼친다.
 * 부채꼴이 너무 벌어지거나, 다각형이 볼록하지 않거나(바깥 꼭짓점의 안쪽 각 170° 이상) 하면 `null`.
 */
export function fanFigure(t: number, xs: readonly number[]) {
  const n = xs.length - 1; // 삼각형 수
  const names = ["A", "B", "C", "D", "E", "F"].slice(0, n + 2);
  const rays = xs.map((x) => t + x); // AB, AC, AD, …
  const outer = xs.slice(0, n).map((x, i) => x + xs[i + 1]!); // BC, CD, …
  const cosine = (p: number, r: number, o: number) =>
    (p * p + r * r - o * o) / (2 * p * r);
  const angs = outer.map(
    (o, i) => Math.acos(cosine(rays[i]!, rays[i + 1]!, o)) / RAD,
  );
  const total = sum(angs);
  // A 의 안쪽 각(합)이 평각에 가까우면 육각형이 A 에서 펴져 보인다.
  if (
    angs.some((a) => !(a >= 16)) ||
    total > 155 ||
    total < (n === 2 ? 50 : 80)
  )
    return null;
  // 바깥 꼭짓점(C, D, …)의 안쪽 각 = 양쪽 삼각형에서 그 꼭짓점의 두 각의 합
  for (let i = 1; i < n; i += 1) {
    const left = Math.acos(cosine(rays[i]!, outer[i - 1]!, rays[i - 1]!)) / RAD;
    const right = Math.acos(cosine(rays[i]!, outer[i]!, rays[i + 1]!)) / RAD;
    if (left + right >= 165) return null;
  }
  const A: XY = [0, 0];
  let th = 90 + total / 2;
  const P: XY[] = [A];
  const dirs: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    P.push(polar(A, rays[i]!, th));
    dirs.push(th);
    if (i < n) th -= angs[i]!;
  }
  const inc = (u: XY, v: XY, w: XY): [XY, number] => {
    const L = (p: XY, r: XY) => Math.hypot(p[0] - r[0], p[1] - r[1]);
    const [a, b, c] = [L(v, w), L(w, u), L(u, v)];
    const per = a + b + c;
    const area =
      Math.abs((v[0] - u[0]) * (w[1] - u[1]) - (w[0] - u[0]) * (v[1] - u[1])) /
      2;
    return [
      [
        (a * u[0] + b * v[0] + c * w[0]) / per,
        (a * u[1] + b * v[1] + c * w[1]) / per,
      ],
      (2 * area) / per,
    ];
  };
  const circles = Array.from({ length: n }, (_, i) =>
    inc(A, P[i + 1]!, P[i + 2]!),
  );
  const { s, at } = placer(P, 230);
  const points: Record<string, unknown> = {};
  names.forEach((k, i) => (points[k] = at(P[i]!)));
  circles.forEach(([c], i) => (points[`J${i + 1}`] = at(c)));
  const segments: Record<string, unknown> = {};
  for (let i = 1; i < names.length; i += 1) {
    segments[`s_A${names[i]}`] = ["A", names[i]];
    if (i + 1 < names.length)
      segments[`s_${names[i]}${names[i + 1]}`] = [names[i], names[i + 1]];
  }
  return {
    version: 2,
    points,
    circles: Object.fromEntries(
      circles.map(([, r], i) => [
        `c${i + 1}`,
        { center: `J${i + 1}`, radius: r4(r * s) },
      ]),
    ),
    segments,
    labels: Object.fromEntries(
      names.map((k, i) => [
        k,
        { text: k, position: i === 0 ? "S" : compass(dirs[i - 1]!) },
      ]),
    ),
  };
}

const CHAIN_TAGS = ["two", "last", "per", "mid", "three", "sum"] as const;
const COUNT_WORD = ["", "", "두", "세", "네"];

/** 열쇠 — 둘레의 변을 공약수로 나누고 뒤집은 것과 견주어 작은 쪽 */
function polyKey(sides: readonly number[]): string {
  const norm = reduceInts(sides);
  const a = JSON.stringify(norm);
  const b = JSON.stringify([...norm].reverse());
  return a < b ? a : b;
}

function chainCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const tag = pick(rng, CHAIN_TAGS);
  const n = tag === "two" ? 2 : tag === "three" ? 3 : 4; // 삼각형의 수
  const t0 = intBetween(rng, 3, 8);
  const xs0 = Array.from({ length: n + 1 }, () => intBetween(rng, 2, 7));
  const outer0 = [
    t0 + xs0[0]!,
    ...xs0.slice(0, n).map((x, i) => x + xs0[i + 1]!),
  ];
  const split = (a: number) => {
    const xs = [outer0[0]! - a];
    for (let i = 1; i <= n; i += 1) xs.push(outer0[i]! - xs[i - 1]!);
    return xs.every((x) => x > 0) ? xs : null;
  };
  // 셋일 때는 A 에서의 접선의 길이가 발문의 값이라 바꿀 수 없다.
  // 나머지는 하나 남는 자유도라 볼록하게 그려지는 것을 가운데 것부터 찾는다.
  const can =
    tag === "three" ? [t0] : range(1, outer0[0]! - 1).filter((a) => split(a));
  if (can.length === 0) return null;
  const mid = (can[0]! + can.at(-1)!) / 2;
  can.sort((u, v) => Math.abs(u - mid) - Math.abs(v - mid) || u - v);
  let t = 0;
  let xs: number[] = [];
  let fig: ReturnType<typeof fanFigure> = null;
  for (const a of can) {
    const sp = split(a);
    const got = sp && fanFigure(a, sp);
    if (got) {
      [t, xs, fig] = [a, sp, got];
      break;
    }
  }
  if (!fig) return null;
  const N = ["A", "B", "C", "D", "E", "F"].slice(0, n + 2);
  const last = N.at(-1)!;
  const chain = [t + xs[0]!, ...xs.slice(0, n).map((x, i) => x + xs[i + 1]!)]; // AB, BC, CD, …
  const far = t + xs[n]!; // A 와 마지막 점
  const polygon = [...chain, far];
  // 좌우 대칭이면 «가운데 값 = 끝 값»이 그림에서 보인다.
  if (JSON.stringify(polygon) === JSON.stringify([...polygon].reverse()))
    return null;
  // 우연히 같은 값 — 끝변이 다른 변과 같거나 이웃한 두 변이 같으면 «같은 변»으로 읽힌다.
  if (chain.includes(far) || chain.some((v, i) => i > 0 && v === chain[i - 1]))
    return null;
  const names = [
    `A${N[1]}`,
    ...N.slice(1, -1).map((p, i) => `${p}${N[i + 2]}`),
  ];
  const signs = chain.map((_, i) => (i % 2 === 0 ? "+" : "-"));
  const triangles = N.slice(1, -1)
    .map((p, i) => `$A${p}${N[i + 2]}$`)
    .join(", ");
  const lead =
    n === 2
      ? `그림과 같이 꼭짓점 $A$를 공유하는 두 삼각형 ${triangles}의 내접원이 서로 외접한다.`
      : `그림과 같이 꼭짓점 $A$를 공유하는 ${COUNT_WORD[n]} 삼각형 ${triangles}의 내접원이 있고, 이웃한 두 삼각형의 내접원은 서로 외접한다.`;
  const b = (i: number) => `b_{${i}}`;
  const sideExpr = names.map((nm, i) =>
    i === 0 ? `$${ol(nm)}=a+${b(1)}$` : `$${ol(nm)}=${b(i)}+${b(i + 1)}$`,
  );
  const why = [
    `이웃한 두 내접원은 공통인 변의 양쪽에 있고 서로 외접하므로 두 원의 접점은 그 변 위에 있다. 따라서 두 원은 공통인 변의 같은 점에서 그 변에 접한다.`,
    `원 밖의 한 점에서 그 원에 그은 두 접선의 길이는 같으므로, 점 $A$에서 각 내접원에 그은 접선의 길이는 모두 같다.`,
    `이 길이를 $a$, 점 ${N.slice(1)
      .map((p) => `$${p}$`)
      .join(", ")}에서 그은 접선의 길이를 차례로 ${range(1, n + 1)
      .map((i) => `$${b(i)}$`)
      .join(
        ", ",
      )}라 하면 ${sideExpr.join(", ")}, $${ol(`A${last}`)}=a+${b(n + 1)}$`,
  ];
  const expand = range(0, n)
    .map((i) => (i === 0 ? `(a+${b(1)})` : `${signs[i]}(${b(i)}+${b(i + 1)})`))
    .join("");
  const named = chain
    .map((_, i) => `${i ? signs[i] : ""}${ol(names[i]!)}`)
    .join("");
  const alt = chain.map((v, i) => `${i ? signs[i] : ""}${v}`).join("");
  const altV = chain.reduce((acc, v, i) => acc + (i % 2 === 0 ? v : -v), 0);
  const facts = {
    n,
    form: CHAIN_TAGS.indexOf(tag),
    ...Object.fromEntries(chain.map((x, i) => [`s${i}`, x])),
  };
  const given = names.map((nm, i) => `$${ol(nm)}=${chain[i]}${CM}$`).join(", ");
  const diff = tag === "two" ? "심화하" : "심화중";
  // 답의 절반보다 짧은 보기는 그림의 길이와 뚜렷이 달라 풀지 않고 지워진다 — 쓰지 않는다(fix-mid1b).
  const asWrongs = (ans: number, vs: readonly number[]) =>
    fourWrongs(
      ans,
      vs
        .filter((v) => Number.isInteger(v) && v >= ans / 2)
        .map((v) => ({ t: `${v}${CM}`, v })),
    );
  /** 부호 하나를 틀린 값 — 답 = Σ(부호 × 길이) 에서 한 항의 부호만 바꾼다. */
  const flips = (ans: number, terms: readonly (readonly [number, 1 | -1])[]) =>
    terms.map(([v, sg]) => ans - 2 * sg * v);
  if (tag === "three") {
    // a 를 하나 더 준다 — 번갈아 더하고 빼면 a-b₄ 이므로 b₄ 가 정해진다.
    const ans = far;
    const vs = [
      altV, // 네 변을 번갈아 더하고 뺀 값을 그대로 쓴 값(a-b₄)
      chain[0]!, // 첫 변과 같다고 본 값
      chain.at(-1)!, // 바로 앞 변과 같다고 본 값
      2 * t + altV, // 부호를 거꾸로 둔 값
      ...flips(
        ans,
        chain.map((v, i) => [v, i % 2 === 0 ? -1 : 1] as const),
      ),
      ans + 2,
      ans - 2,
      ans + 1,
    ];
    if (vs.slice(0, 4).some((v) => v === ans)) return null;
    const distractors = asWrongs(ans, vs);
    if (!distractors) return null;
    return {
      key: `three|${polyKey([t, ...chain])}`,
      tag,
      group: polyKey(polygon),
      body: {
        content: `${lead} 점 $A$에서 $\\triangle ABC$의 내접원에 그은 접선의 길이가 $${t}${CM}$이고 ${given}일 때, $${ol(`A${last}`)}$의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          ...why,
          `$${expand}=a-${b(4)}$이므로 $${named}=a-${b(4)}$에서 $${alt}=${t}-${b(4)}$, $${b(4)}=${t - altV}$`,
          `따라서 $${ol(`A${last}`)}=a+${b(4)}=${t}+${t - altV}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: diff,
        facts: { ...facts, t },
        figureSpec: fig,
      },
    };
  }
  // 넷 또는 둘 — 번갈아 더하고 빼면 끝변
  const pivot = `${expand}=a+${b(n + 1)}$이므로 $${ol(`A${last}`)}=${named}`;
  // 핵심 실수로 맞는 판 — 끝변이 첫 변 · 바로 앞 변 · 절반까지 센 값과 같거나, 부호를 거꾸로 둔 값과 같다.
  const partial =
    n === 4 ? chain[0]! - chain[1]! + chain[2]! : chain[0]! - chain[1]!;
  const reversed = chain.reduce(
    (acc, v, i) => acc + (i === 0 || i % 2 === 1 ? v : -v),
    0,
  );
  if ([chain[0]!, chain.at(-1)!, partial, reversed].includes(far)) return null;
  if (tag === "sum") {
    // 두 합과 끝변을 주고 남은 한 변을 묻는다 — «주어진 두 수의 차»로는 맞지 않는다(fix-mid1b).
    const U = chain[0]! + chain[2]!;
    const T = chain[1]! + chain[3]!;
    const ans = chain[4]!; // EF = AF − (AB+CD) + (BC+DE)
    const vs = [
      U - T, // 두 합의 차를 그대로 쓴 값
      far - U - T, // 둘 다 뺀 값
      far + U - T,
      U + T - far,
      far,
      ans + 2,
      ans - 2,
      ans + 1,
    ];
    if (vs.slice(0, 5).some((v) => v === ans)) return null;
    const distractors = asWrongs(ans, vs);
    if (!distractors) return null;
    return {
      key: `sum|${reduceInts([U, T, far]).join(",")}`,
      tag,
      group: polyKey(polygon),
      body: {
        content: `${lead} $${ol("AB")}+${ol("CD")}=${U}${CM}$, $${ol("BC")}+${ol("DE")}=${T}${CM}$, $${ol("AF")}=${far}${CM}$일 때, $${ol("EF")}$의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          ...why,
          `$${pivot}$`,
          `$${ol("AF")}=(${ol("AB")}+${ol("CD")})-(${ol("BC")}+${ol("DE")})+${ol("EF")}$이므로 $${far}=${U}-${T}+${ol("EF")}$`,
          `따라서 $${ol("EF")}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: diff,
        facts: { ...facts, U, T },
        figureSpec: fig,
      },
    };
  }
  if (tag === "mid") {
    // 거꾸로 — 가운데 변 DE 를 묻는다(네 삼각형).
    const hide = 3;
    const known = names
      .map((nm, i) => [nm, chain[i]!] as const)
      .filter((_, i) => i !== hide);
    const ans = chain[hide]!;
    const [ab, bc, cd, , ef] = chain as [
      number,
      number,
      number,
      number,
      number,
    ];
    const vs = [
      far - ab + bc - cd + ef, // 부호를 거꾸로 붙여 옮긴 값
      ab - bc + cd - ef + far, // EF 와 AF 를 옮기며 부호를 놓친 값
      far, // 끝변과 같다고 본 값
      ef, // 이웃한 변과 같다고 본 값
      ...flips(ans, [
        [ab, 1],
        [bc, -1],
        [cd, 1],
        [ef, 1],
        [far, -1],
      ]),
      ans + 2,
      ans - 2,
      ans + 1,
    ];
    if (vs.slice(0, 3).some((v) => v === ans)) return null;
    const distractors = asWrongs(ans, vs);
    if (!distractors) return null;
    return {
      key: `mid|${polyKey(polygon)}`,
      tag,
      group: polyKey(polygon),
      body: {
        content: `${lead} ${known.map(([nm, v]) => `$${ol(nm)}=${v}${CM}$`).join(", ")}, $${ol(`A${last}`)}=${far}${CM}$일 때, $${ol(names[hide]!)}$의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          ...why,
          `$${pivot}$`,
          `$${far}=${chain.map((v, i) => (i === hide ? `${i ? signs[i] : ""}${ol(names[i]!)}` : `${i ? signs[i] : ""}${v}`)).join("")}$이므로 $${ol(names[hide]!)}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: diff,
        facts,
        figureSpec: fig,
      },
    };
  }
  if (tag === "per") {
    const ans = sum(chain) + far;
    const vs = [
      sum(chain) + chain[0]!, // 끝변을 첫 변과 같다고 본 값
      sum(chain), // 끝변을 빠뜨린 값
      sum(chain) + reversed, // 부호를 거꾸로 둔 끝변
      ans + 2,
      ans - 2,
      ans + 4,
    ];
    const distractors = asWrongs(ans, vs);
    if (!distractors) return null;
    return {
      key: `per|${polyKey(polygon)}`,
      tag,
      group: polyKey(polygon),
      body: {
        content: `${lead} ${given}일 때, 육각형 $ABCDEF$의 둘레의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          ...why,
          `$${pivot}=${alt}=${far}${CM}$`,
          `육각형의 둘레의 길이는 $${sum(chain)}+${far}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: diff,
        facts,
        figureSpec: fig,
      },
    };
  }
  // two · last — 끝변
  const ans = far;
  const vs = [
    chain[0]!,
    chain.at(-1)!,
    partial,
    reversed,
    sum(chain) / 2,
    ...flips(
      ans,
      chain.map((v, i) => [v, i % 2 === 0 ? 1 : -1] as const),
    ),
    ans + 2,
    ans - 2,
    ans + 1,
  ];
  const distractors = asWrongs(ans, vs);
  if (!distractors) return null;
  return {
    key: `${tag}|${polyKey(polygon)}`,
    tag,
    group: polyKey(polygon),
    body: {
      content: `${lead} ${given}일 때, $${ol(`A${last}`)}$의 길이를 구하시오.`,
      answer: M(`${ans}${CM}`),
      distractors,
      solution: [
        ...why,
        `$${pivot}$`,
        `따라서 $${ol(`A${last}`)}=${alt}=${ans}${CM}$`,
      ].join("\n"),
      difficulty: diff,
      facts,
      figureSpec: fig,
    },
  };
}

export const CHAIN_CATALOG = catalogPicker(() =>
  buildCatalog(chainCandidate, {
    seedBase: 2026122503,
    tries: 8000,
    quotas: { two: 3, last: 2, per: 2, mid: 2, three: 2, sum: 1 },
    groupCap: 1,
  }),
);

// ───────────────────────────── M3-113 두 예각의 사인의 비 ─────────────────────────────

const PLAIN_PAIRS: readonly (readonly [number, number])[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [2, 5],
  [3, 5],
  [1, 4],
  [3, 7],
  [2, 7],
  [4, 5],
  [5, 6],
  [4, 7],
  [5, 7],
];
const PYTH: readonly (readonly [number, number, number])[] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
];
type Trig = Record<"sA" | "cA" | "tA" | "sB" | "cB" | "tB", Rad>;
type TrigForm = { t: string; of: (v: Trig) => Rad; sub: (v: Trig) => string };
const p = (x: Rad) => tex(x);
/** 빗변이 있어야 풀리는 식만 둔다 — 빗변이 약분되는 식(예: (sin A+cos A)÷sin B)은 뺐다. */
const TRIG_FORMS: readonly TrigForm[] = [
  {
    t: "\\tan A+\\cos B",
    of: (v) => add(v.tA, v.cB),
    sub: (v) => `${p(v.tA)}+${p(v.cB)}`,
  },
  {
    t: "\\sin A\\times\\tan B",
    of: (v) => mul(v.sA, v.tB),
    sub: (v) => `${p(v.sA)}\\times${p(v.tB)}`,
  },
  {
    t: "\\cos A\\div\\tan A",
    of: (v) => mul(v.cA, inv(v.tA)),
    sub: (v) => `${p(v.cA)}\\div${p(v.tA)}`,
  },
  // sin A+cos A 는 비를 거꾸로 놓아도 같은 값이라 걷었다(fix-mid1b) — 빼기로 묻는다.
  {
    t: "\\sin A-\\cos A",
    of: (v) => add(v.sA, neg(v.cA)),
    sub: (v) => `${p(v.sA)}-${p(v.cA)}`,
  },
  {
    t: "\\tan A-\\tan B",
    of: (v) => add(v.tA, neg(v.tB)),
    sub: (v) => `${p(v.tA)}-${p(v.tB)}`,
  },
];
/** BC : AC = m : n 일 때 여섯 값. 빗변은 √(m²+n²). */
function trigOf(m: number, n: number): Trig {
  const ih = inv(rad(1, m * m + n * n));
  return {
    sA: mul(rad(m), ih),
    cA: mul(rad(n), ih),
    tA: rad(q(m, n)),
    sB: mul(rad(n), ih),
    cB: mul(rad(m), ih),
    tB: rad(q(n, m)),
  };
}
const SINE_TAGS = ["e0", "e1", "e2", "e3", "e4", "per", "area", "alt"] as const;

function sineCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const tag = pick(rng, SINE_TAGS);
  const ratioHead = (m: number, n: number) =>
    `$\\angle C=90^\\circ$인 직각삼각형 $ABC$에서 $\\sin A:\\sin B=${m}:${n}$`;
  const why = (m: number, n: number) =>
    `$\\sin A=\\dfrac{${ol("BC")}}{${ol("AB")}}$, $\\sin B=\\dfrac{${ol("AC")}}{${ol("AB")}}$이므로 $${ol("BC")}:${ol("AC")}=${m}:${n}$`;
  const sides = (m: number, n: number) =>
    `$${ol("BC")}=${kk(m)}$, $${ol("AC")}=${kk(n)}\\,(k>0)$이라 하면`;
  const group = (m: number, n: number) =>
    reduceInts([Math.min(m, n), Math.max(m, n)]).join(":");
  if (tag.startsWith("e")) {
    const form = Number(tag.slice(1));
    // 빗변이 자연수인 짝과 아닌 짝을 섞는다.
    const [m, n] = coinPair(rng);
    // tan A − tan B · sin A − cos A 는 큰 쪽을 BC 로 — 답이 양수
    const [mm, nn] =
      form === 4 || form === 3
        ? [Math.max(m, n), Math.min(m, n)]
        : hashOf([m, n, form], 2)
          ? [m, n]
          : [n, m];
    const f = TRIG_FORMS[form]!;
    const vals = trigOf(mm, nn);
    const ans = f.of(vals);
    const swapped = f.of(trigOf(nn, mm)); // 비를 AC:BC 로 거꾸로 놓은 값
    const wrongHyp = f.of({
      sA: rad(q(mm, mm + nn)),
      cA: rad(q(nn, mm + nn)),
      tA: rad(q(mm, nn)),
      sB: rad(q(nn, mm + nn)),
      cB: rad(q(mm, mm + nn)),
      tB: rad(q(nn, mm)),
    }); // 빗변을 m+n 으로 본 값
    if (val(ans) <= 0) return null;
    // 이 꼴에서 일어나는 실수만 견준다 — 탄젠트끼리의 식은 빗변을 안 쓰므로 비를 거꾸로 놓는 실수만 본다.
    const mistakes = form === 4 ? [swapped] : [swapped, wrongHyp];
    if (mistakes.some((w) => Math.abs(val(w) - val(ans)) < 1e-9)) return null;
    const distractors = fourWrongs(
      val(ans),
      [
        swapped,
        wrongHyp,
        ...(form === 4 ? [add(vals.tA, vals.tB), vals.tA] : []), // 빼기를 더하기로 · 한쪽만
        ...(form === 3 ? [add(vals.sA, vals.cA), vals.sA] : []),
        mul(ans, rad(2)),
        mul(ans, rad(q(1, 2))),
        add(ans, rad(1)),
      ].map((w) => ({ t: tex(w), v: val(w) })),
    );
    if (!distractors) return null;
    const h2 = mm * mm + nn * nn;
    return {
      key: `${tag}|${group(mm, nn)}`,
      tag,
      group: group(mm, nn),
      body: {
        content: `${ratioHead(mm, nn)}일 때, $${f.t}$의 값을 구하시오.`,
        answer: M(tex(ans)),
        distractors,
        solution: [
          why(mm, nn),
          `${sides(mm, nn)} $${ol("AB")}=\\sqrt{${kk2(mm)}+${kk2(nn)}}=${tex(rad(1, h2))}k$`,
          `$\\sin A=${tex(vals.sA)}$, $\\cos A=${tex(vals.cA)}$, $\\tan A=${tex(vals.tA)}$`,
          `$\\sin B=${tex(vals.sB)}$, $\\cos B=${tex(vals.cB)}$, $\\tan B=${tex(vals.tB)}$`,
          `따라서 $${f.t}=${f.sub(vals)}=${tex(ans)}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { m: mm, n: nn, form },
      },
    };
  }
  if (tag === "per") {
    const [a0, b0, c0] = pick(rng, PYTH);
    const [m, n] = hashOf([a0, b0], 2) ? [a0, b0] : [b0, a0];
    const k = intBetween(rng, 1, 4);
    const per = k * (a0 + b0 + c0);
    const ans = m * k;
    const wrongs: Wrong[] = [
      { t: `${n * k}${CM}`, v: n * k }, // 비를 거꾸로 놓은 값
      { t: `${c0 * k}${CM}`, v: c0 * k }, // 빗변
      { t: `${(per * m) / (m + n)}${CM}`, v: (per * m) / (m + n) }, // 둘레를 두 변만으로 나눈 값
      { t: `${ans + k}${CM}`, v: ans + k },
      { t: `${ans * 2}${CM}`, v: ans * 2 },
    ].filter((w) => Number.isInteger(w.v));
    const distractors = fourWrongs(ans, wrongs);
    if (!distractors) return null;
    return {
      key: `per|${group(m, n)}`,
      tag,
      group: group(m, n),
      body: {
        content: `${ratioHead(m, n)}이고 $\\triangle ABC$의 둘레의 길이가 $${per}${CM}$일 때, $${ol("BC")}$의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          why(m, n),
          `${sides(m, n)} $${ol("AB")}=\\sqrt{${kk2(m)}+${kk2(n)}}=${kk(c0)}$`,
          `둘레의 길이는 $${kk(m)}+${kk(n)}+${kk(c0)}=${a0 + b0 + c0}k=${per}$이므로 $k=${k}$`,
          `따라서 $${ol("BC")}=${m}\\times ${k}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { m, n, form: 5, k },
      },
    };
  }
  if (tag === "area") {
    const [m, n] = pick(rng, PLAIN_PAIRS);
    const [mm, nn] = hashOf([m, n, 6], 2) ? [m, n] : [n, m];
    const k = intBetween(rng, 1, 4);
    const area = (mm * nn * k * k) / 2;
    if (!Number.isInteger(area)) return null;
    const ans = nn * k;
    const wrongs: Wrong[] = [
      { t: `${mm * k}${CM}`, v: mm * k }, // 비를 거꾸로 놓은 값
      { t: `${nn * k * 2}${CM}`, v: nn * k * 2 },
      { t: `${nn * k * k}${CM}`, v: nn * k * k },
      { t: `${ans + nn}${CM}`, v: ans + nn },
      { t: `${ans + 1}${CM}`, v: ans + 1 },
    ];
    const distractors = fourWrongs(ans, wrongs);
    if (!distractors) return null;
    return {
      key: `area|${group(mm, nn)}`,
      tag,
      group: group(mm, nn),
      body: {
        content: `${ratioHead(mm, nn)}이고 $\\triangle ABC$의 넓이가 $${area}\\,\\mathrm{cm}^{2}$일 때, $${ol("AC")}$의 길이를 구하시오.`,
        answer: M(`${ans}${CM}`),
        distractors,
        solution: [
          why(mm, nn),
          `${sides(mm, nn)} 넓이는 $\\dfrac{1}{2}\\times ${kk(mm)}\\times ${kk(nn)}=${area}$`,
          `$k^{2}=${k * k}$이므로 $k=${k}$`,
          `따라서 $${ol("AC")}=${nn}\\times ${k}=${ans}${CM}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { m: mm, n: nn, form: 6, k },
      },
    };
  }
  // alt — 빗변에 내린 수선의 발 H 로 나뉜 빗변의 한 조각(AH 또는 BH).
  // 🔴 CH 는 두 변에 대칭이라 비를 거꾸로 놓아도 맞는다 — 묻지 않는다(fix-mid1b).
  const [a0, b0, c0] = pick(rng, PYTH);
  const [m, n] = hashOf([a0, b0, 7], 2) ? [a0, b0] : [b0, a0];
  const k = intBetween(rng, 1, 3);
  const hyp = c0 * k;
  const atA = hashOf([a0, b0, k], 2) === 0; // AH 를 묻나
  const [adj, opp] = atA ? [n, m] : [m, n]; // 묻는 조각의 꼭짓점에 이웃한 변 · 마주 보는 변(비의 수)
  const piece = q(adj * adj * k, c0); // AH = AC²/AB, BH = BC²/AB
  const other = q(opp * opp * k, c0); // 비를 거꾸로 놓은 값(다른 조각)
  const ch = q(m * n * k, c0);
  const pv = (x: Q) => x.n / x.d;
  if (Math.abs(pv(piece) - pv(other)) < 1e-9) return null;
  const wrongs: Wrong[] = [
    { t: `${qTex(other)}${CM}`, v: pv(other) }, // 비를 거꾸로 놓아 다른 조각을 구한 값
    { t: `${qTex(ch)}${CM}`, v: pv(ch) }, // 높이 CH
    { t: `${qTex(q(hyp, 2))}${CM}`, v: hyp / 2 }, // H 를 빗변의 중점으로 본 값
    { t: `${adj * k}${CM}`, v: adj * k }, // 이웃한 변을 그대로 쓴 값
    {
      t: `${qTex(q(adj * adj * k, m + n))}${CM}`,
      v: (adj * adj * k) / (m + n),
    }, // 빗변을 두 변의 합으로 본 값
  ];
  const distractors = fourWrongs(pv(piece), wrongs);
  if (!distractors) return null;
  const [V, side] = atA ? ["A", "AC"] : ["B", "BC"];
  const H = `${V}H`;
  return {
    key: `alt|${group(m, n)}`,
    tag,
    group: group(m, n),
    body: {
      content: `${ratioHead(m, n)}이고 $${ol("AB")}=${hyp}${CM}$이다. 점 $C$에서 빗변 $AB$에 내린 수선의 발을 $H$라 할 때, $${ol(H)}$의 길이를 구하시오.`,
      answer: M(`${qTex(piece)}${CM}`),
      distractors,
      solution: [
        why(m, n),
        `${sides(m, n)} $${ol("AB")}=\\sqrt{${kk2(m)}+${kk2(n)}}=${kk(c0)}=${hyp}$이므로 $k=${k}$`,
        `$${ol("BC")}=${m * k}$, $${ol("AC")}=${n * k}$`,
        `$\\triangle ABC$에서 $\\cos ${V}=\\dfrac{${ol(side)}}{${ol("AB")}}=\\dfrac{${adj}}{${c0}}$이고, $\\triangle ${V === "A" ? "ACH" : "BCH"}$에서 $\\cos ${V}=\\dfrac{${ol(H)}}{${ol(side)}}$`,
        `따라서 $${ol(H)}=${adj * k}\\times\\dfrac{${adj}}{${c0}}=${qTex(piece)}${CM}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { m, n, form: 7, k, at: atA ? 0 : 1 },
    },
  };
}
/** 식의 값 — 빗변이 자연수인 짝과 아닌 짝을 반씩 */
function coinPair(rng: Rng): readonly [number, number] {
  return rng() < 0.5
    ? (pick(rng, PYTH).slice(0, 2) as [number, number])
    : pick(rng, PLAIN_PAIRS);
}

export const SINE_CATALOG = catalogPicker(() =>
  buildCatalog(sineCandidate, {
    seedBase: 2026122504,
    tries: 4000,
    quotas: { e0: 2, e1: 1, e2: 1, e3: 1, e4: 1, per: 2, area: 2, alt: 2 },
    groupCap: 2,
  }),
);

// ───────────────────────────── M3-114 평행사변형의 대각선이 이루는 각의 삼각비 ─────────────────────────────

type TFn = "cos" | "sin" | "tan";

/** 수선의 발 H 의 자리 — A=60°꼴 AH=c/2, 높이 c√3/2 · A=45°꼴 AH=높이=c */
function footOf(A: number, c: number) {
  const special = A === 45 || A === 135;
  const acute = A < 90;
  return {
    special,
    acute,
    foot: special ? q(c) : q(c, 2),
    height: (special ? rad(c) : rad(q(c, 2), 3)) as Rad,
    base: acute ? A : 180 - A, // 직각삼각형 ABH 의 예각
    abTex: special ? `${c === 1 ? "" : c}\\sqrt{2}` : `${c}`,
    ab: special ? c * Math.SQRT2 : c,
  };
}

const PARA_TAGS = ["easy", "hard", "side"] as const;

/**
 * 열쇠 — 삼각형 ABD 의 모양(∠A 와 두 변 AB : AD 의 비). 준 것과 물은 것을 바꾼 꼴(side)도 같은 열쇠를 쓴다(fix-mid1b — 52 · 53).
 * 두 변과 끼인각이 같으면 같은 삼각형이라 삼각비만 바꾼 물음은 하나로 센다.
 * 변의 길이가 모두 자연수(60° · 120° 꼴)일 때는 두 변을 바꿔도 같은 삼각형이다.
 */
function paraShape(A: number, c: number, ad: number): string {
  const special = A === 45 || A === 135;
  const shape = reduceInts(
    special ? [c, ad] : [Math.min(c, ad), Math.max(c, ad)],
  ).join(",");
  return `tri|${special ? 1 : 0}|${shape}|${A}`;
}

function paraCandidate(rng: Rng): Candidate<MidGapBody> | null {
  const tag = pick(rng, PARA_TAGS);
  const A =
    tag === "easy" ? pick(rng, [60, 45]) : pick(rng, [60, 120, 45, 135]);
  const c = intBetween(rng, 2, 8);
  const F = footOf(A, c);
  if (tag === "side") return paraSide(rng, A, c);
  // 그림에서 갈린 것(fix-mid1a 그림 검토):
  //  · 대각선 AC 를 그으면 ∠A 의 쐐기가 갈려 각의 글자가 밖으로 나가고 AD 치수가 빠진다(예각 · 둔각 모두) → BD 만.
  //  · ∠DBC 를 물으면 x 의 글자가 AB 치수와 부딪혀 치수가 빠진다 → ∠ADB 로 묻는다.
  if (tag === "hard" && F.acute) return null; // 예각은 «easy» 다
  const f: TFn = pick(rng, ["cos", "sin", "tan"]);
  const b = intBetween(rng, 3, 10);
  if (!F.special && c === b) return null;
  // 납작한 평행사변형은 꼭짓점 글자가 치수에 밀려난다.
  if (b > 2.6 * F.ab || F.ab > 2.6 * b) return null;
  const sign = F.acute ? 1 : -1;
  // H 는 B 에서 직선 AD 에 내린 수선의 발, L=HD = b − AB·cosA.
  const { foot, height } = F;
  const L = q(b * foot.d - sign * foot.n, foot.d);
  if (L.n <= 0) return null; // 묻는 각이 둔각 · 직각이면 중학교 범위 밖
  const LL = rad(L);
  const d2v = val(add(mul(LL, LL), mul(height, height)));
  if (Math.abs(d2v - Math.round(d2v)) > 1e-9) return null;
  const dLen = rad(1, Math.round(d2v));
  // 묻는 각이 너무 좁으면 그림의 x 가 들어가지 않는다.
  const xDeg = Math.atan2(val(height), val(LL)) / RAD;
  if (xDeg < 15) return null;
  const of = (fn: TFn, l: Rad, h: Rad, d: Rad): Rad =>
    fn === "cos"
      ? mul(l, inv(d))
      : fn === "sin"
        ? mul(h, inv(d))
        : mul(h, inv(l));
  const ans = of(f, LL, height, dLen);
  const Lother = q(b * foot.d + sign * foot.n, foot.d);
  const wrongRads: Rad[] = [];
  // ⑴ 수선의 발을 반대쪽에 둔 값(더하고 빼기 실수)
  if (Lother.n > 0) {
    const lo = rad(Lother);
    const dd = val(add(mul(lo, lo), mul(height, height)));
    wrongRads.push(of(f, lo, height, rad(1, Math.round(dd))));
  }
  // ⑵ 사인과 코사인을 바꾼 값 · 탄젠트는 거꾸로 놓은 값 — x 가 45° 이면 정답과 같아 판단이 안 드러난다(fix-mid1b).
  const swappedFn =
    f === "tan"
      ? mul(LL, inv(height))
      : of(f === "cos" ? "sin" : "cos", LL, height, dLen);
  if (Math.abs(val(swappedFn) - val(ans)) < 1e-9) return null;
  wrongRads.push(swappedFn);
  // ⑶ HD 대신 AD 를 쓴 값
  wrongRads.push(of(f, rad(b), height, dLen));
  if (f === "tan") wrongRads.push(mul(height, inv(rad(b))));
  wrongRads.push(
    mul(ans, rad(q(1, 2))),
    mul(ans, rad(2)),
    add(ans, rad(q(1, 2))),
  );
  const distractors = fourWrongs(
    val(ans),
    wrongRads.filter((w) => w.size > 0).map((w) => ({ t: tex(w), v: val(w) })),
    f === "tan" ? {} : { max: 1 },
  );
  if (!distractors) return null;
  const ratio =
    f === "tan"
      ? `\\dfrac{${ol("BH")}}{${ol("HD")}}`
      : `\\dfrac{${f === "cos" ? ol("HD") : ol("BH")}}{${ol("BD")}}`;
  // H 의 자리와 직각삼각형의 예각이 나온 까닭
  const where = F.acute
    ? `$\\angle A=${deg(A)}$는 예각이고 $${ol("AD")}=${b}$${iGa(b)} $${ol("AH")}=${qTex(foot)}$보다 길므로 $H$는 변 $AD$ 위에 있고, $\\triangle ABH$에서 $\\angle BAH=${deg(A)}$이다.`
    : `$\\angle A=${deg(A)}$가 둔각이므로 $H$는 변 $DA$의 연장선 위에 있고 $\\angle BAH=180^\\circ-${deg(A)}=${deg(F.base)}$이다.`;
  const solution = [
    "점 $B$에서 직선 $AD$에 내린 수선의 발을 $H$라 하자.",
    where,
    `$${ol("AH")}=${F.abTex}\\cos ${deg(F.base)}=${qTex(foot)}$, $${ol("BH")}=${F.abTex}\\sin ${deg(F.base)}=${tex(height)}$`,
    `$${ol("HD")}=${b}${F.acute ? "-" : "+"}${qTex(foot)}=${qTex(L)}$`,
    ...(f === "tan"
      ? []
      : [`$${ol("BD")}=\\sqrt{${ol("HD")}^{2}+${ol("BH")}^{2}}=${tex(dLen)}$`]),
    `따라서 $\\${f} x=${ratio}=${tex(ans)}$`,
  ];
  return {
    key: paraShape(A, c, b),
    tag,
    // 쉬운 꼴은 45° 와 60° 를 섞는다
    ...(tag === "easy" && { group: `e${A}` }),
    body: {
      content: `그림과 같은 평행사변형 $ABCD$에서 $${ol("AB")}=${F.abTex}${CM}$, $${ol("AD")}=${b}${CM}$, $\\angle A=${deg(A)}$이다. $\\angle ADB=x$라 할 때, $\\${f} x$의 값을 구하시오.`,
      answer: M(tex(ans)),
      distractors,
      solution: solution.join("\n"),
      difficulty: tag === "easy" ? "응용" : "심화중",
      facts: {
        A,
        c,
        b,
        f: ["cos", "sin", "tan"].indexOf(f),
      },
      figureSpec: parallelogramFigure(A, F.ab, b, F.abTex, true),
    },
  };
}

/** 삼각비가 주어지고 변 AD 를 구한다 — tan(∠ADB) 와 ∠A, AB. */
function paraSide(
  rng: Rng,
  A: number,
  c: number,
): Candidate<MidGapBody> | null {
  const F = footOf(A, c);
  const hd = intBetween(rng, 2, 9);
  const ah = F.foot.n / F.foot.d;
  // 예각이면 H 는 A 와 D 사이(∠ADB 가 예각이므로 D 는 H 너머), 둔각이면 H 는 A 쪽 연장선.
  const ad = F.acute ? ah + hd : hd - ah;
  if (!(ad > 0) || !Number.isInteger(ad)) return null;
  if (ad > 2.6 * F.ab || F.ab > 2.6 * ad) return null;
  const other = F.acute ? Math.abs(hd - ah) : ah + hd; // 더하고 빼기를 거꾸로 한 값
  if (other === ad || other <= 0) return null;
  const tanX = mul(F.height, inv(rad(hd)));
  const xDeg = Math.atan(val(tanX)) / RAD;
  if (xDeg < 15) return null;
  const wrongs: Wrong[] = [
    { t: `${other}${CM}`, v: other },
    { t: `${hd}${CM}`, v: hd }, // HD 를 AD 로 본 값
    { t: `${ad + 1}${CM}`, v: ad + 1 },
    { t: `${ad + 2}${CM}`, v: ad + 2 },
    { t: `${ad - 1}${CM}`, v: ad - 1 },
  ].filter((w) => Number.isInteger(w.v));
  const distractors = fourWrongs(ad, wrongs);
  if (!distractors) return null;
  const where = F.acute
    ? `$\\angle A=${deg(A)}$와 $\\angle ADB$가 모두 예각이므로 $H$는 $A$와 $D$ 사이에 있고, $\\triangle ABH$에서 $\\angle BAH=${deg(A)}$이다.`
    : `$\\angle A=${deg(A)}$가 둔각이므로 $H$는 변 $DA$의 연장선 위에 있고 $\\angle BAH=180^\\circ-${deg(A)}=${deg(F.base)}$이다.`;
  return {
    key: paraShape(A, c, ad),
    tag: "side",
    body: {
      content: `그림과 같은 평행사변형 $ABCD$에서 $${ol("AB")}=${F.abTex}${CM}$, $\\angle A=${deg(A)}$이다. $\\angle ADB=x$라 할 때 $\\tan x=${tex(tanX)}$이다. $${ol("AD")}$의 길이를 구하시오.`,
      answer: M(`${ad}${CM}`),
      distractors,
      solution: [
        "점 $B$에서 직선 $AD$에 내린 수선의 발을 $H$라 하자.",
        where,
        `$${ol("AH")}=${F.abTex}\\cos ${deg(F.base)}=${qTex(F.foot)}$, $${ol("BH")}=${F.abTex}\\sin ${deg(F.base)}=${tex(F.height)}$`,
        `$\\tan x=\\dfrac{${ol("BH")}}{${ol("HD")}}$이므로 $${ol("HD")}=${tex(F.height)}\\div ${tex(tanX)}=${hd}$`,
        `따라서 $${ol("AD")}=${F.acute ? `${qTex(F.foot)}+${hd}` : `${hd}-${qTex(F.foot)}`}=${ad}${CM}$`,
      ].join("\n"),
      difficulty: "심화중",
      facts: { A, c, hd, form: 3 },
      figureSpec: parallelogramFigure(A, F.ab, ad, F.abTex, false),
    },
  };
}

function parallelogramFigure(
  A: number,
  a: number,
  b: number,
  abTex: string,
  showAD: boolean,
) {
  const pA: XY = [0, 0];
  const pB = polar(pA, a, A);
  const pD: XY = [b, 0];
  const pC: XY = [pB[0] + b, pB[1]];
  // ∠ADB 의 크기 — 좁으면 x 를 꼭짓점에서 멀리(쐐기가 넓은 쪽으로) 둔다.
  const xDeg = Math.atan2(pB[1], b - pB[0]) / RAD;
  const xDist = xDeg < 26 ? 62 : xDeg < 36 ? 46 : 30;
  const { at } = placer([pA, pB, pC, pD], 220);
  const label = (t: string) => dimText(t);
  return {
    version: 2,
    points: { A: at(pA), B: at(pB), C: at(pC), D: at(pD) },
    segments: {
      s_AB: ["A", "B"],
      s_BC: ["B", "C"],
      s_CD: ["C", "D"],
      s_DA: ["D", "A"],
      s_BD: ["B", "D"],
    },
    angles: {
      aA: {
        vertex: "A",
        points: ["D", "B"],
        label: `${A}°`,
        radius: 14,
        label_distance: A === 45 ? 44 : 30,
      }, // 45° 쐐기는 좁아 글자를 더 안쪽으로
      aX: {
        vertex: "D",
        points: ["A", "B"],
        label: "x",
        radius: 16,
        label_distance: xDist,
      },
    },
    dimensions: {
      dAB: {
        points: ["A", "B"],
        label: label(abTex),
        side: "out",
        bow: 0.14,
        stroke: "dot",
      },
      ...(showAD && {
        // 각 A 의 글자가 아래로 나앉는 그림에서도 치수가 빠지지 않게 글자를 D 쪽으로.
        dAD: {
          points: ["A", "D"],
          label: label(String(b)),
          side: "out",
          bow: 0.12,
          stroke: "dot",
          label_at: 0.62,
        },
      }),
    },
    labels: {
      A: { text: "A", position: "SW" },
      B: { text: "B", position: "NW" },
      C: { text: "C", position: "NE" },
      D: { text: "D", position: "SE" },
    },
  };
}

export const PARA_CATALOG = catalogPicker(() =>
  buildCatalog(paraCandidate, {
    seedBase: 2026122505,
    tries: 6000,
    quotas: { easy: 3, hard: 7, side: 2 },
    groupCap: 2,
  }),
);

export const GAP2_MID_F: TypeEntry[] = [
  midGapEntry(
    "중2",
    "유리수와 소수",
    "M2-111",
    "일차방정식의 해를 유한소수로 나타낼 수 없을 조건",
    FINITE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원주각의 활용",
    "M3-111",
    "내심과 두 각의 이등분선이 외접원에서 자르는 호",
    ARC_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원의 접선",
    "M3-112",
    "한 꼭짓점을 공유하며 이어진 삼각형들의 내접원",
    CHAIN_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-113",
    "두 예각의 사인의 비와 삼각비의 값",
    SINE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 활용",
    "M3-114",
    "평행사변형의 대각선이 이루는 각의 삼각비",
    PARA_CATALOG.pick,
  ),
];
