/**
 * HC20201 집합의 뜻과 표현 — 기본 · 응용 유형의 저작 쪽 순수 함수(설계 `high-common2-design-20201-20204.md` 3절).
 *
 * 유형마다 `each()` 가 후보의 수를 모두 내고(조건에 맞는 것만), `branch` 는 풀이가 갈라지는 갈래, `twin` 은
 * 겹침 열쇠(평행이동 · 배수 · 부호 · 맞바꿈으로 같아지는 후보는 열쇠가 같다), `answer` 는 답, `wrongs` 는
 * 객관식 오답과 그 오답이 나오는 잘못된 생각이다 — 오답은 그 생각대로 다시 계산한 값이다.
 * 공용 틀(spec.ts)에 기대지 않는다. 바탕이 올라오면 spec 으로 옮긴다. 검산은 `h20201check.ts`.
 */
import {
  divisors,
  g,
  gAdd,
  gcd,
  gTex,
  iPow,
  keyOf,
  opSet,
  setOf,
  span,
  sum,
  nums,
  type Gauss,
} from "./core";

export type Wrong = readonly [value: string | number, because: string];
export type Pure<A extends readonly unknown[]> = {
  key: string;
  each: () => A[];
  branch: (...a: A) => string;
  twin: (...a: A) => string;
  answer: (...a: A) => string | number;
  wrongs?: (...a: A) => Wrong[];
};
const pure = <A extends readonly unknown[]>(p: Pure<A>) => p;
/** 서로 다르고 정답과도 다른 오답만 남긴다(값이 같으면 앞의 것). */
export function distinctWrongs(answer: string | number, list: Wrong[]): Wrong[] {
  const seen = new Set([String(answer)]);
  return list.filter(([v]) => !seen.has(String(v)) && !!seen.add(String(v)));
}

// ── B1 집합인 것 고르기 ──────────────────────────────────────────────
/** 기준이 분명한 모임(집합). 갈래(kind)마다 꼴 둘 */
export const SET_PHRASES: readonly (readonly ((k: number) => string)[])[] = [
  [(k) => `$${k}$보다 작은 자연수의 모임`, (k) => `$${k}$의 약수의 모임`],
  [
    (k) => `꼭짓점이 $${k}$개인 다각형의 모임`,
    (k) => `둘레의 길이가 $${4 * k}$인 정사각형의 모임`,
  ],
  [
    (k) => `제곱하여 $${k * k}$ 이하가 되는 자연수의 모임`,
    (k) => `$2x+1=${2 * k + 1}$을 만족시키는 실수 $x$의 모임`,
  ],
];
/** 기준이 사람마다 다른 모임(집합이 아님)과 그것을 집합으로 보는 잘못된 생각 */
export const NOT_SET_PHRASES: readonly (readonly [
  (k: number) => string,
  string,
])[] = [
  [(k) => `$${k}$에 가까운 자연수의 모임`, "«가깝다»의 기준을 스스로 정해 원소가 정해진다고 보았다."],
  [(k) => `$${k}$보다 훨씬 큰 자연수의 모임`, "«훨씬 크다»를 «크다»로 읽어 기준이 분명하다고 보았다."],
  [(k) => `둘레가 긴 $${k}$각형의 모임`, "«길다»의 기준이 분명하다고 보았다."],
  [(k) => `$${k}$의 배수 가운데 큰 수의 모임`, "«배수»라는 말만 보고 기준이 분명하다고 보았다."],
  [(k) => `$${k}$에 가까운 분수의 모임`, "«분수»라는 말만 보고 원소를 정할 수 있다고 보았다."],
];
/** [묻는 것(0 집합인 것 · 1 집합이 아닌 것), 갈래, 꼴, k] */
export const collectionIsASet = pure<[number, number, number, number]>({
  key: "collection-is-a-set",
  each: () =>
    [0, 1].flatMap((ask) =>
      [0, 1, 2].flatMap((kind) => [0, 1].map((form) => [ask, kind, form, 5 + ((kind * 2 + form + ask * 3) % 6)] as [number, number, number, number])),
    ),
  branch: (ask, kind) =>
    `${ask ? "집합이 아닌 것" : "집합인 것"} · ${["수의 조건", "도형의 조건", "식의 조건"][kind]}`,
  // k 는 판단을 바꾸지 않는다 — 묻는 것 · 갈래 · 꼴이 열쇠
  twin: (ask, kind, form) => `${ask},${kind},${form}`,
  answer: (ask, kind, form, k) =>
    ask ? NOT_SET_PHRASES[(kind * 2 + form) % NOT_SET_PHRASES.length][0](k) : SET_PHRASES[kind][form](k),
  wrongs: (ask, kind, form, k) => {
    if (!ask)
      return NOT_SET_PHRASES.filter((_, i) => i !== 4)
        .slice(0, 4)
        .map(([text, why]) => [text(k), why] as const);
    // 집합인 넷: 정답의 갈래 · 꼴과 겹치지 않게 여섯 가운데 넷
    const sets = SET_PHRASES.flatMap((row, r) => row.map((f, c) => ({ r, c, f })))
      .filter(({ r, c }) => !(r === kind && c === form))
      .slice(0, 4);
    return sets.map(({ f }) => [f(k), "기준이 분명한 모임인데 원소가 많아 보여 집합이 아니라고 보았다."] as const);
  },
});

// ── B2 ∈ · ∉ 의 참 거짓 ─────────────────────────────────────────────
/** 집합을 이루는 꼴: 0 N 의 약수 · 1 {2k+c ∣ k 는 자연수} · 2 {x ∣ x² < N, x 는 정수} */
export function membersB2(kind: number, n: number): (v: number) => boolean {
  if (kind === 0) return (v) => v > 0 && n % v === 0;
  if (kind === 1) return (v) => v >= 2 + n && (v - n) % 2 === 0;
  return (v) => Number.isInteger(v) && v * v < n;
}
/** 문장의 후보 — [값, 속하나, 그 값에서 생기는 잘못된 생각] */
export function poolB2(kind: number, n: number): [number, string][] {
  if (kind === 0)
    return [
      [n, "자기 자신은 약수가 아니라고 보았다."],
      [1, "1 은 약수가 아니라고 보았다."],
      [0, "0 을 약수로 보았다."],
      [2 * n, "배수를 약수로 보았다."],
      [divisors(n).find((d) => d > 1 && d < n)!, "약수를 배수로 보았다."],
      [n - 1, "N 보다 작은 수를 모두 약수로 보았다."],
    ];
  if (kind === 1)
    return [
      [n, "k 에 0 을 넣었다."],
      [n + 2, "k=1 일 때를 빠뜨렸다."],
      [n + 1, "짝수와 홀수를 가르지 않았다."],
      [n + 20, "큰 수는 원소가 아니라고 보았다."],
      [n - 2, "k 에 음수를 넣었다."],
    ];
  const r = Math.floor(Math.sqrt(n - 1));
  return [
    [-r, "음의 정수를 넣지 않았다."],
    [r + 1, "제곱이 N 과 같아도 된다고 보았다."],
    [0, "0 은 원소가 아니라고 보았다."],
    [r, "부등호의 등호를 반대로 읽었다."],
    [-(r + 1), "음수의 제곱을 음수로 보았다."],
  ];
}
/** [꼴, N, 묻는 것(0 옳은 것 · 1 옳지 않은 것), 정답 문장 차례] */
export const membershipTrue = pure<[number, number, number, number]>({
  key: "membership-true",
  each: () => {
    const out: [number, number, number, number][] = [];
    const ns = [[12, 18, 20], [1, 3, 4], [10, 17, 26]];
    for (const kind of [0, 1, 2])
      for (const n of ns[kind])
        for (const ask of [0, 1])
          for (let at = 0; at < 5; at += 1) {
            const pool = poolB2(kind, n);
            if (at >= pool.length) continue;
            out.push([kind, n, ask, at]);
          }
    return out.filter((a) => statementsB2(...a) !== undefined);
  },
  branch: (kind, _n, ask) =>
    `${["약수", "자연수 k 로 만든 수", "제곱의 부등식"][kind]} · ${ask ? "옳지 않은 것" : "옳은 것"}`,
  // N 을 바꾸어도 판단은 같다 — 꼴 · 묻는 것 · 정답 문장의 생각이 열쇠
  twin: (kind, _n, ask, at) => `${kind},${ask},${at}`,
  answer: (...a) => statementsB2(...a)!.answer,
  wrongs: (...a) => statementsB2(...a)!.wrongs,
});
/** 문장 다섯: 정답 하나(묻는 것이 «옳은 것»이면 참인 문장) */
export function statementsB2(kind: number, n: number, ask: number, at: number) {
  const member = membersB2(kind, n);
  const pool = poolB2(kind, n);
  const say = (v: number, inside: boolean) =>
    `$${v}${inside ? "\\in" : "\\notin"} A$`;
  // 문장의 참 거짓: 값이 속하면 «∈» 가 참. 오답 문장은 잘못된 생각대로 쓴 기호.
  const truth = (v: number) => member(v);
  const right = pool[at];
  if (new Set(pool.map(([v]) => v)).size !== pool.length) return undefined;
  const answer = ask ? say(right[0], !truth(right[0])) : say(right[0], truth(right[0]));
  const wrongs = pool
    .filter((_, i) => i !== at)
    .map(([v, why]) => [ask ? say(v, truth(v)) : say(v, !truth(v)), why] as const);
  if (wrongs.length < 4) return undefined;
  return { answer, wrongs: wrongs.slice(0, 4) as Wrong[] };
}

// ── B3 조건제시법 → 원소의 합 ────────────────────────────────────────
/** [꼴, p, q, r]: 0 p 의 약수 · 1 q 이상 r 이하의 p 의 배수 · 2 q < 2x+1 ≤ r 인 자연수 x */
export const rosterSumFromCondition = pure<[number, number, number, number]>({
  key: "roster-sum-from-condition",
  each: () => [
    ...[12, 18, 20, 28, 30].map((p) => [0, p, 0, 0] as [number, number, number, number]),
    ...[3, 4, 6, 7].flatMap((p) => [[1, p, 10, 40], [1, p, 15, 50]] as [number, number, number, number][]),
    ...[[2, 0, 3, 13], [2, 0, 4, 15], [2, 0, 6, 20], [2, 0, 1, 11]] as [number, number, number, number][],
  ],
  branch: (form) => ["약수", "범위 안의 배수", "일차부등식의 자연수 해"][form],
  twin: (form, p, q, r) => {
    if (form === 0) return `0,${p}`;
    if (form === 1) {
      const xs = span(q, r).filter((x) => x % p === 0);
      return `1,${p},${xs.length},${q % p === 0},${r % p === 0}`;
    }
    return `2,${r - q},${q % 2},${r % 2}`;
  },
  answer: (form, p, q, r) => sum(rosterB3(form, p, q, r)),
});
export function rosterB3(form: number, p: number, q: number, r: number): number[] {
  if (form === 0) return divisors(p);
  if (form === 1) return span(q, r).filter((x) => x % p === 0);
  return span(1, r).filter((x) => q < 2 * x + 1 && 2 * x + 1 <= r);
}

// ── B4 근이 원소일 때 다른 원소 ──────────────────────────────────────
/** [c, r, s]: A = {x ∣ cx²+ax+crs=0} 에 r 이 들어 있다 — a 를 구하고 다른 원소 s */
export const rootIsAnElement = pure<[number, number, number]>({
  key: "root-is-an-element",
  each: () => {
    const out: [number, number, number][] = [];
    for (const c of [1, 2, 3])
      for (const r of [-3, -2, -1, 1, 2, 3, 4])
        for (const s of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map((v) => v / c))
          if (r !== s && r + s !== 0 && Number.isInteger(c * r * s) && Math.abs(c * r * s) <= 24)
            out.push([c, r, s]);
    return out;
  },
  branch: (c, r, s) => (!Number.isInteger(s) ? "다른 근이 분수" : s < 0 ? "다른 근이 음수" : "다른 근이 양의 정수"),
  // x 를 -x 로(부호) · 근을 함께 몇 배(배수)로 바꾼 것은 같은 문항
  twin: (c, r, s) => {
    const [x, y] = [r * c, s * c];
    const k = gcd(x, y) * Math.sign(x);
    return `${c > 1 ? "f" : "i"},${x / k},${y / k}`;
  },
  answer: (_c, _r, s) => (Number.isInteger(s) ? s : fracTex(s)),
});
export function fracTex(v: number): string {
  for (let d = 2; d <= 12; d += 1)
    if (Math.abs(v * d - Math.round(v * d)) < 1e-9) {
      const nn = Math.round(v * d);
      return `${nn < 0 ? "-" : ""}\\dfrac{${Math.abs(nn)}}{${d}}`;
    }
  throw Error("분수로 쓸 수 없습니다.");
}

// ── B5 조건을 풀어 원소를 나열하고 합(서술) ───────────────────────────
/** [꼴, p, q, n]: 0 {pk+q ∣ k 는 n 이하의 자연수} · 1 {k²+q ∣ k 는 n 이하의 자연수} · 2 {x ∣ p < 2x+1 ≤ q, x 는 정수} */
export const conditionToRosterExplain = pure<[number, number, number, number]>({
  key: "condition-to-roster-explain",
  each: () => [
    ...[2, 3, 4].flatMap((p) => [4, 5].map((n) => [0, p, p === 3 ? -1 : 1, n] as [number, number, number, number])),
    ...[3, 4, 5].map((n) => [1, 0, n === 4 ? -2 : 1, n] as [number, number, number, number]),
    // 왼쪽 끝 x=(p−1)/2 가 0 이 아니어야 «끝을 포함한» 오류가 다른 합이 된다
    ...[[2, -5, 9, 0], [2, -3, 12, 0], [2, 3, 14, 0]] as [number, number, number, number][],
  ],
  branch: (form) => ["일차식 pk+q", "제곱 k²+q", "일차부등식의 정수"][form],
  twin: (form, p, q, n) => (form === 0 ? `0,${p},${n}` : form === 1 ? `1,${n}` : `2,${q - p},${p % 2}`),
  answer: (...a) => sum(rosterB5(...a)),
});
export function rosterB5(form: number, p: number, q: number, n: number): number[] {
  if (form === 0) return span(1, n).map((k) => p * k + q);
  if (form === 1) return span(1, n).map((k) => k * k + q);
  return span(-40, 40).filter((x) => p < 2 * x + 1 && 2 * x + 1 <= q);
}
/** 기준 1 의 흔한 오류(끝까지 이어진 답): k 에 0 을 넣음 · 왼쪽 끝을 포함함 */
export function errorB5(form: number, p: number, q: number, n: number): number {
  if (form === 0) return sum(span(0, n).map((k) => p * k + q));
  if (form === 1) return sum(span(0, n).map((k) => k * k + q));
  return sum(span(-40, 40).filter((x) => p <= 2 * x + 1 && 2 * x + 1 <= q));
}

// ── B6 원소나열 → 조건제시법 ─────────────────────────────────────────
/** 조건의 꼴: 식 f(k) 와 k 의 범위 [lo, hi] */
export type Rule = { tex: (k: string) => string; f: (k: number) => number; lo: number; hi: number; range: string };
/** [꼴, p, n]: 0 {p, 2p, …, np} · 1 {1, 4, …, n²} · 2 {p, p², …, pⁿ} */
export const rosterToCondition = pure<[number, number, number]>({
  key: "roster-to-condition",
  each: () => [
    ...[4, 5, 6, 7].map((n, i) => [0, [2, 3, 5, 4][i], n] as [number, number, number]),
    ...[4, 5, 6, 7].map((n) => [1, 1, n] as [number, number, number]),
    ...[[2, 2, 5], [2, 3, 4], [2, 2, 6], [2, 3, 5]] as [number, number, number][],
  ],
  branch: (form) => ["배수", "제곱수", "거듭제곱"][form],
  // p 를 바꾼 배수의 꼴은 같은 문항(배수) — 꼴과 n 이 열쇠
  twin: (form, p, n) => (form === 2 ? `2,${p},${n}` : `${form},${n}`),
  answer: (...a) => rulesB6(...a)[0].text,
  wrongs: (...a) => rulesB6(...a).slice(1).map(({ text, why }) => [text, why] as const),
});
export function targetB6(form: number, p: number, n: number): number[] {
  return span(1, n).map((k) => (form === 0 ? p * k : form === 1 ? k * k : p ** k));
}
/** 정답 조건 하나와 오답 조건 넷 — 오답은 그 조건이 만드는 원소가 목표와 다르다 */
export function rulesB6(form: number, p: number, n: number) {
  const f =
    form === 0 ? (k: number) => p * k : form === 1 ? (k: number) => k * k : (k: number) => p ** k;
  const g2 =
    form === 0 ? (k: number) => p * k + p : form === 1 ? (k: number) => 2 * k : (k: number) => p * k;
  const tex =
    form === 0 ? (k: string) => `${p}${k}` : form === 1 ? (k: string) => `${k}^2` : (k: string) => `${p}^${k}`;
  const tex2 =
    form === 0 ? (k: string) => `${p}${k}+${p}` : form === 1 ? (k: string) => `2${k}` : (k: string) => `${p}${k}`;
  const rule = (t: (k: string) => string, ff: (k: number) => number, lo: number, hi: number, range: string, why: string) => ({
    text: `$\\{${t("k")}\\mid k\\text{는 }${range}\\}$`,
    roster: span(lo, hi).map(ff),
    why,
  });
  return [
    rule(tex, f, 1, n, `${n}\\text{ 이하의 자연수}`, ""),
    rule(tex, f, 1, n - 1, `${n - 1}\\text{ 이하의 자연수}`, "마지막 원소를 세지 않아 범위를 하나 작게 잡았다."),
    rule(tex, f, 1, n + 1, `${n + 1}\\text{ 이하의 자연수}`, "원소의 개수와 마지막 원소를 헷갈려 범위를 하나 크게 잡았다."),
    rule(tex, f, 0, n - 1, `${n}\\text{보다 작은 음이 아닌 정수}`, "k 를 0 부터 세어 첫 원소를 바꾸었다."),
    rule(tex2, g2, 1, n, `${n}\\text{ 이하의 자연수}`, form === 0 ? "첫 원소를 식에 한 번 더 더했다." : "거듭제곱과 곱을 헷갈렸다."),
  ];
}

// ── A1 두 원의 벤다이어그램 읽기 ─────────────────────────────────────
/** [A 에만, 겹친 칸, B 에만, 묻는 것(0 A · 1 B)] — 원소는 1 부터 차례로 칸에 나누어 놓는다 */
export const vennReadTwo = pure<[number, number, number, number]>({
  key: "venn-read-two",
  each: () => {
    const out: [number, number, number, number][] = [];
    for (const p of [1, 2, 3]) for (const q of [1, 2, 3]) for (const r of [1, 2, 3]) out.push([p, q, r, 0]);
    return out.filter(([p, q, r]) => p + q + r <= 7);
  },
  branch: (_p, q) => `겹친 칸의 원소 ${q}개`,
  // A, B 를 맞바꾸면 같은 문항 — 묻는 쪽을 앞으로 놓은 칸의 수가 열쇠
  twin: (p, q, r, ask) => (ask ? `${r},${q},${p}` : `${p},${q},${r}`),
  answer: (...a) => vennCells(...a).ask.tex,
  wrongs: (...a) => vennCells(...a).wrongs,
});
/** 칸마다의 원소와 보기 — 원소의 자리는 겹친 칸이 늘 가운데 값이 되도록 섞는다 */
export function vennCells(p: number, q: number, r: number, ask: number) {
  const all = span(1, p + q + r).map((k) => 2 * k + 1);
  // 겹친 칸이 맨 앞 · 맨 뒤가 되지 않게: A 에만 → 겹친 칸 → B 에만 을 번갈아
  const order = [...all.filter((_, i) => i % 2 === 0), ...all.filter((_, i) => i % 2 === 1)];
  const onlyA = order.slice(0, p);
  const both = order.slice(p, p + q);
  const onlyB = order.slice(p + q);
  const A = setOf([...onlyA, ...both]);
  const B = setOf([...onlyB, ...both]);
  const want = ask ? B : A;
  const mine = ask ? onlyB : onlyA;
  const other = ask ? onlyA : onlyB;
  const tex = (xs: readonly number[]) => `$\\{${nums(setOf(xs)).join(", ")}\\}$`;
  const list: Wrong[] = [
    [tex(mine), "겹친 칸의 원소를 빠뜨렸다."],
    [tex(both), "겹친 칸만 그 집합의 원소로 보았다."],
    [tex([...other, ...both]), "다른 원을 읽었다."],
    [tex([...onlyA, ...both, ...onlyB]), "그림에 있는 원소를 모두 적었다."],
    [tex([...mine, ...other]), "겹친 칸을 빼고 두 원의 나머지를 적었다."],
  ];
  return { cells: { onlyA, both, onlyB }, ask: { set: want, tex: tex(nums(want)) }, wrongs: distinctWrongs(tex(nums(want)), list).slice(0, 4) };
}

// ── A2 · A6 연산으로 만든 집합 ───────────────────────────────────────
export const OPS: readonly (readonly [string, (x: number, y: number) => number])[] = [
  ["+", (x, y) => x + y],
  ["\\times", (x, y) => x * y],
  ["-", (x, y) => x - y],
];
/** 합 · 차는 평행이동, 곱은 부호로 같아지는 짝을 하나로 */
export function opTwin(op: number, a: readonly number[], b: readonly number[]): string {
  const norm = (xs: readonly number[]) => xs.map((x) => x - Math.min(...xs)).join(" ");
  if (op === 1) {
    const sgn = (xs: readonly number[]) => [...xs].map(Math.abs).sort((x, y) => x - y).join(" ") + `|${xs.filter((x) => x < 0).length}`;
    return `×:${[sgn(a), sgn(b)].sort().join("/")}`;
  }
  const pair = [norm(a), norm(b)];
  return `${op === 0 ? "+" : "-"}:${op === 0 ? pair.sort().join("/") : pair.join("/")}`;
}
const SMALL: readonly (readonly number[])[] = [
  [0, 1, 2], [1, 2, 3], [-1, 0, 1], [1, 3, 5], [0, 2, 4], [1, 2, 4], [-1, 1, 2], [0, 1, 3], [-2, 0, 2], [1, 3],
  [2, 4], [0, 1], [-1, 1], [1, 2],
];
/** [연산, A 의 차례, B 의 차례] — 같은 값이 하나 이상 겹치는 것만 */
function opCandidates(ops: readonly number[]): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const op of ops)
    for (let i = 0; i < SMALL.length; i += 1)
      for (let j = 0; j < SMALL.length; j += 1) {
        const { values, set } = opSet(SMALL[i], SMALL[j], OPS[op][1]);
        // 같은 값을 다시 더한 합이 정답과 같으면(대칭인 집합) «같은 값» 판단을 안 재므로 뺀다
        if (values.length - set.set.length >= 2 && set.set.length >= 4 && sum(values) !== sum(nums(set)))
          out.push([op, i, j]);
      }
  return out;
}
export const smallSet = (i: number) => SMALL[i];
/** A2 오답: 같은 값을 여러 번 더함 · A 끼리만 · B 끼리만 · x≠y 인 짝만 */
export function opWrongs(op: number, i: number, j: number): Wrong[] {
  const [a, b, f] = [SMALL[i], SMALL[j], OPS[op][1]];
  const s = (xs: readonly number[]) => sum(xs);
  const right = s(nums(opSet(a, b, f).set));
  return distinctWrongs(right, [
    [s(opSet(a, b, f).values), "같은 값을 나올 때마다 다시 더했다."],
    [s(nums(opSet(a, a, f).set)), "B 대신 A 의 원소끼리 계산했다."],
    [s(nums(opSet(b, b, f).set)), "A 대신 B 의 원소끼리 계산했다."],
    [s(nums(setOf(a.flatMap((x) => b.filter((y) => y !== x).map((y) => f(x, y)))))), "x 와 y 가 같은 짝을 뺐다."],
    ...(op === 2
      ? ([
          [s(nums(opSet(b, a, f).set)), "y−x 로 뺐다."],
          [s(nums(opSet(a, b, (x, y) => Math.abs(x - y)).set)), "뺀 값의 절댓값만 적었다."],
        ] as Wrong[])
      : []),
  ]);
}
export const operationSetPick = pure<[number, number, number]>({
  key: "operation-set-pick",
  each: () => opCandidates([0, 1, 2]).filter((a) => opWrongs(...a).length >= 4),
  branch: (op) => `연산 ${OPS[op][0]}`,
  twin: (op, i, j) => opTwin(op, SMALL[i], SMALL[j]),
  answer: (op, i, j) => sum(nums(opSet(SMALL[i], SMALL[j], OPS[op][1]).set)),
  wrongs: (...a) => opWrongs(...a).slice(0, 4),
});
export const operationSetExplain = pure<[number, number, number]>({
  key: "operation-set-explain",
  each: () => opCandidates([0, 1, 2]),
  branch: (op) => `연산 ${OPS[op][0]}`,
  twin: (op, i, j) => opTwin(op, SMALL[i], SMALL[j]),
  answer: (op, i, j) => sum(nums(opSet(SMALL[i], SMALL[j], OPS[op][1]).set)),
});

// ── A3 이차부등식의 정수해 ───────────────────────────────────────────
/** [꼴, p, q, u]: 0 (x−p)(x−q) ≤ 0 · 1 (x−p)(x−q) < 0 · 2 (2x−u)(x−q) ≤ 0 (u 는 홀수) */
export const integerSolutionsRoster = pure<[number, number, number, number]>({
  key: "integer-solutions-roster",
  each: () => {
    const out: [number, number, number, number][] = [];
    // 구간의 길이 3 ~ 8 — 평행이동은 열쇠가 같으므로 길이를 바꾼다
    for (const [p, q] of [[-1, 2], [-1, 3], [-2, 3], [-1, 5], [-2, 5], [1, 9]])
      for (const form of [0, 1]) if (p + q !== 0 && p * q !== 0) out.push([form, p, q, 0]);
    for (const [u, q] of [[1, 3], [-1, 3], [3, 7], [-5, 2], [1, 7]]) out.push([2, 0, q, u]);
    return out;
  },
  branch: (form) => ["끝을 포함(≤)", "끝을 뺌(<)", "한 근이 분수"][form],
  // 평행이동은 같은 문항 — 구간의 길이와 끝의 꼴이 열쇠
  twin: (form, p, q, u) => (form === 2 ? `2,${2 * q - u}` : `${form},${q - p}`),
  answer: (...a) => sum(rosterA3(...a)),
});
export function rosterA3(form: number, p: number, q: number, u: number): number[] {
  if (form === 0) return span(p, q);
  if (form === 1) return span(p + 1, q - 1);
  return span(Math.ceil(u / 2), q);
}

// ── A4 i 의 거듭제곱으로 만든 집합 ───────────────────────────────────
/**
 * 식 ±iᵃⁿ ± iᵇⁿ (± iᶜⁿ) — 항마다 부호 × 지수의 배수(1 ~ 4)로 적고 0 은 항이 없음. 첫 항은 늘 +.
 * n 은 자연수.
 */
export function powSet(...terms: readonly number[]): Gauss[] {
  const vals = span(1, 8).map((n) =>
    terms
      .filter((t) => t !== 0)
      .map((t) => {
        const z = iPow(Math.abs(t) * n);
        return t > 0 ? z : g(-z.re, -z.im);
      })
      .reduce(gAdd, g(0)),
  );
  const keyed = new Map(vals.map((v) => [keyOf(v), v]));
  return [...keyed.values()];
}
export const powersOfIRoster = pure<[number, number, number]>({
  key: "powers-of-i-roster",
  each: () => {
    const out: [number, number, number][] = [];
    const seen = new Set<string>();
    const signed = [1, 2, 3, 4].flatMap((e) => [e, -e]);
    for (const a of [1, 2, 3]) for (const b of signed) for (const c of [0, ...signed])
      if (Math.abs(b) > a && (c === 0 || Math.abs(c) > Math.abs(b))) {
        const set = powSet(a, b, c);
        const k = powersOfIRoster.twin(a, b, c);
        if (set.length >= 3 && !seen.has(k)) {
          seen.add(k);
          out.push([a, b, c]);
        }
      }
    return out;
  },
  branch: (_a, b, c) =>
    `항 ${c ? "셋" : "둘"} · ${b < 0 || c < 0 ? "뺄셈이 있음" : "덧셈만"}`,
  // 같은 집합(또는 부호만 다른 집합)을 내는 식은 같은 문항
  twin: (a, b, c) => {
    const set = powSet(a, b, c);
    const neg = set.map((v) => g(-v.re, -v.im));
    return [keyOf(setOf(set)), keyOf(setOf(neg))].sort()[0];
  },
  answer: (a, b, c) => gTex(powSet(a, b, c).reduce(gAdd, g(0))),
});

// ── A5 절댓값으로 만든 집합 ──────────────────────────────────────────
/** [꼴(0 합 · 1 차), a, b, lo, hi]: {|x−a| ± |x−b| ∣ x 는 lo 이상 hi 이하의 정수} */
export const absValuesSet = pure<[number, number, number, number, number]>({
  key: "abs-values-set",
  each: () => {
    const out: [number, number, number, number, number][] = [];
    for (const form of [0, 1]) for (const [a, b] of [[1, 3], [0, 4], [2, 5], [-1, 2], [1, 6]])
      for (const [lo, hi] of [[-1, 6], [0, 4], [2, 7], [-2, 3], [-1, 3]])
        if (hi - lo <= 8) out.push([form, a, b, lo, hi]);
    // 같은 값을 다시 더한 합이 정답과 같으면 «같은 값» 판단을 안 재므로 뺀다
    return out.filter((x) => absBranch(...x) !== "" && sum(valuesA5(...x)) !== sum(nums(setOf(valuesA5(...x)))));
  },
  branch: (...x) => absBranch(...x),
  // 평행이동 · 좌우 뒤집기(x → a+b−x)로 같아지는 것은 같은 문항
  twin: (form, a, b, lo, hi) => {
    const left = `${b - a},${lo - a},${hi - a}`;
    const right = `${b - a},${b - hi},${b - lo}`;
    return `${form}:${[left, right].sort()[0]}`;
  },
  answer: (...x) => sum(nums(setOf(valuesA5(...x)))),
});
export function valuesA5(form: number, a: number, b: number, lo: number, hi: number): number[] {
  return span(lo, hi).map((x) => Math.abs(x - a) + (form ? -1 : 1) * Math.abs(x - b));
}
function absBranch(form: number, a: number, b: number, lo: number, hi: number): string {
  if (form === 1) return lo < a && b < hi ? "차 — 양쪽 바깥에서 같은 값" : "";
  if (lo < a && b < hi) return "합 — 가운데를 덮음";
  if (lo < a && a < hi && hi < b) return "합 — 한 끝만 덮음";
  return "";
}

// ── A7 몫이 정수가 되는 집합 ─────────────────────────────────────────
/** [꼴, N, c]: 0 N/(x+c) 가 정수 · 1 N/(2x+c) 가 정수(c 는 홀수) · 2 N/(x+c) 가 자연수 */
export const integerQuotientSet = pure<[number, number, number]>({
  key: "integer-quotient-set",
  each: () => [
    ...[6, 8, 10, 12, 15, 20].map((n, i) => [0, n, [1, -2, 3, -1, 2, -3][i]] as [number, number, number]),
    ...[[1, 12, 1], [1, 18, -1], [1, 20, 3], [1, 15, 1]] as [number, number, number][],
    ...[[2, 12, -1], [2, 18, 2], [2, 8, -3]] as [number, number, number][],
  ],
  branch: (form) => ["x+c 가 N 의 약수(음수도)", "2x+c 가 N 의 약수 — 홀수만", "x+c 가 N 의 양의 약수"][form],
  // c 는 평행이동이다 — 꼴과 N 이 열쇠
  twin: (form, n) => `${form},${n}`,
  answer: (...a) => sum(rosterA7(...a)),
});
export function rosterA7(form: number, n: number, c: number): number[] {
  const ds = divisors(n);
  const all = form === 2 ? ds : [...ds, ...ds.map((d) => -d)];
  if (form === 1) return all.filter((d) => (d - c) % 2 === 0).map((d) => (d - c) / 2);
  return all.map((d) => d - c);
}
/** 기준 1 의 흔한 오류 — 꼴 0 · 1 은 «양의 약수만», 꼴 2 는 «음의 약수도 넣음» */
export function errorA7(form: number, n: number, c: number): number {
  const ds = divisors(n);
  if (form === 2) return sum([...ds, ...ds.map((d) => -d)].map((d) => d - c));
  if (form === 1) return sum(ds.filter((d) => (d - c) % 2 === 0).map((d) => (d - c) / 2));
  return sum(ds.map((d) => d - c));
}

export const H20201_BASIC_APPLIED = [
  collectionIsASet,
  membershipTrue,
  rosterSumFromCondition,
  rootIsAnElement,
  conditionToRosterExplain,
  rosterToCondition,
  vennReadTwo,
  operationSetPick,
  integerSolutionsRoster,
  powersOfIRoster,
  absValuesSet,
  operationSetExplain,
  integerQuotientSet,
] as const;
