/**
 * 중학 보강 4차 — 중1-1 수 단원 (midQ).
 *
 * | 번호 | 소단원 | 줄기 |
 * | M1-148 | 소인수분해 | 1부터 n까지의 곱이 p 의 몇 제곱으로 나누어떨어지나 · 끝자리 0 의 개수 · 범위 안 서로소의 개수 |
 * | M1-150 | 소수와 거듭제곱 | 몫과 나머지가 서로 다른 소수 · 곱의 약수가 둘(셋)인 두 자연수 |
 * | M1-152 | 소인수분해 | 두 단위분수의 합이 주어진 분수 |
 * | M1-153 | 소인수분해 | 곱해서 제곱수 — 소수 · 주사위 · 두 수에 같은 제곱수 · 비가 자연수 |
 * | M1-154 | 공약수와 최대공약수 | 배수가 되는 지수 합의 최솟값 · 공약수 개수로 정하는 가장 작은 수 |
 *
 * 중1-1 이라 «유한소수» 라는 말(중2)을 쓰지 않는다. 부등식 · 연립방정식도 쓰지 않는다.
 * 모든 값은 생성기가 직접 센다 — 줄마다 적은 수는 문제의 조건뿐이다.
 */
import { M } from "../chooseShared";
import { numFinal } from "../m1Stat";
import type { TypeEntry } from "../types";
import { type Built, fixedCatalog, type Named, near, wrongs4 } from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────── 공용 ─────────────────────────

/** 수 뒤 조사 — 읽기가 받침으로 끝나면 앞 것 */
const jo = (n: number, withFinal: string, without: string) =>
  numFinal(n) ? withFinal : without;
/** 수 뒤 «로/으로» — 받침이 ㄹ(일 · 칠 · 팔)이거나 없으면 «로» */
const ro = (n: number) => {
  const d = n % 10;
  return d === 3 || d === 6 || d === 0 ? "으로" : "로";
};

function factor(n: number): Map<number, number> {
  const out = new Map<number, number>();
  let x = n;
  for (let p = 2; p * p <= x; p++)
    while (x % p === 0) {
      out.set(p, (out.get(p) ?? 0) + 1);
      x /= p;
    }
  if (x > 1) out.set(x, (out.get(x) ?? 0) + 1);
  return out;
}
const isPrime = (n: number) => n >= 2 && factor(n).get(n) === 1;
const divisorCount = (n: number) =>
  [...factor(n).values()].reduce((s, e) => s * (e + 1), 1);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));
/** 소인수분해 꼴 — `2^{3}\times 3` */
const factorTex = (n: number) =>
  [...factor(n)]
    .map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`))
    .join("\\times ");

function finish(
  key: string,
  distinct: string,
  tag: string,
  ans: number,
  allNamed: Named[],
  core: string,
  content: string,
  solution: string[],
  answerTex = M(ans),
): Built {
  if (!allNamed.some((x) => x.name === core))
    throw new Error(`핵심 실수 없음 ${key}`);
  for (const x of allNamed)
    if (x.name === core && near(x.v, ans))
      throw new Error(`«${x.name}» 으로도 맞는다 ${key}`);
  // 핵심이 아닌 실수가 그 줄에서 우연히 정답과 같으면 실수로 세지 않는다(보기에도 안 쓴다)
  const named = allNamed.filter((x) => !near(x.v, ans));
  return {
    key,
    distinct: [`같은 짜임|${distinct}`],
    tag,
    answer: ans,
    named,
    core: [core],
    body: {
      content,
      answer: answerTex,
      distractors: wrongs4(ans, named),
      solution: solution.join("\n"),
      difficulty: "응용",
      facts: { ans },
    },
  };
}

// ───────────────────────── M1-148 곱 속의 소인수 · 서로소 세기 ─────────────────────────

type FactRow =
  | { form: "fact"; n: number; p: number }
  | { form: "zero"; n: number }
  | { form: "coprime"; N: number; b: number };

function factFrom(row: FactRow): Built {
  if (row.form === "coprime") {
    const { N, b } = row;
    const ps = [...factor(b).keys()];
    if (ps.length < 2) throw new Error("소인수가 둘 이상이어야 겹침이 생긴다");
    let ans = 0;
    for (let x = 1; x <= N; x++) if (gcd(x, b) === 1) ans += 1;
    const single = ps.reduce((s, p) => s + Math.floor(N / p), 0);
    const pairs: number[][] = [];
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) pairs.push([ps[i]!, ps[j]!]);
    const pairSum = pairs.reduce(
      (s, [p, q]) => s + Math.floor(N / (p! * q!)),
      0,
    );
    const core = "겹치는 배수를 다시 더하지 않음";
    const named: Named[] = [
      { name: core, v: N - single },
      { name: "서로소가 아닌 수의 개수를 답함", v: N - ans },
      { name: "겹치는 배수를 한 번 더 뺌", v: N - single - pairSum },
      { name: `$${b}$의 약수의 개수를 뺌`, v: N - divisorCount(b) },
    ].filter((x) => x.v > 0);
    const multLines = ps
      .map((p) => `$${p}$의 배수는 $${Math.floor(N / p)}$개`)
      .join(", ");
    const pairLines = pairs
      .map(([p, q]) => `$${p * q}$의 배수는 $${Math.floor(N / (p * q))}$개`)
      .join(", ");
    const triple =
      ps.length === 3 ? Math.floor(N / (ps[0]! * ps[1]! * ps[2]!)) : 0;
    return finish(
      `fact|coprime|${N}|${b}`,
      `coprime|${N}|${ps.join(",")}`,
      "coprime",
      ans,
      named,
      core,
      `$1$부터 $${N}$까지의 자연수 중 $${b}$${jo(b, "과", "와")} 서로소인 수의 개수를 구하시오.`,
      [
        `$${b}=${factorTex(b)}$이므로 $${b}$${jo(b, "과", "와")} 서로소인 수는 ${ps.map((p) => `$${p}$`).join(", ")}의 배수가 아닌 수이다.`,
        `${multLines}이다.`,
        `두 수의 배수인 수는 두 번 빠졌으므로 다시 센다. ${pairLines}이다.${ps.length === 3 ? ` 세 수 모두의 배수인 $${ps[0]! * ps[1]! * ps[2]!}$의 배수 $${triple}$개는 세 번 빠지고 세 번 다시 세어졌으므로 한 번 더 뺀다.` : ""}`,
        `따라서 서로소인 수의 개수는 $${N}-${single}+${pairSum}${ps.length === 3 ? `-${triple}` : ""}=${ans}$이다.`,
      ],
    );
  }
  const p = row.form === "zero" ? 5 : row.p;
  const { n } = row;
  const parts: { k: number; c: number }[] = [];
  for (let k = 1; p ** k <= n; k++)
    parts.push({ k, c: Math.floor(n / p ** k) });
  if (parts.length < 2) throw new Error("p² 의 배수가 있어야 한다");
  const ans = parts.reduce((s, x) => s + x.c, 0);
  // 끝자리 0 — 2 가 5 보다 많아 5 의 개수가 답이다(시험이 2 의 개수를 따로 센다)
  const core =
    row.form === "zero"
      ? "$5$의 배수의 개수만 셈"
      : `$${p}$의 배수의 개수만 셈`;
  const named: Named[] = [
    { name: core, v: parts[0]!.c },
    ...(parts.length >= 3
      ? [{ name: `$${p}^{3}$의 배수를 빠뜨림`, v: parts[0]!.c + parts[1]!.c }]
      : []),
    { name: `$${p}^{2}$의 배수를 한 번 더 셈`, v: ans + parts[1]!.c },
    ...(row.form === "zero"
      ? [{ name: "$10$의 배수의 개수만 셈", v: Math.floor(n / 10) }]
      : [{ name: `$${n}\\div${p}$의 몫에 $1$을 더함`, v: parts[0]!.c + 1 }]),
  ];
  const lines = parts.map(
    ({ k, c }) =>
      `$${k === 1 ? p : `${p}^{${k}}`}$의 배수는 $${c}$개이다.${k >= 2 ? ` 이 수들은 $${p}$${jo(p, "을", "를")} $${k}$번 이상 가지고 있으므로, 앞에서 센 것에 더하여 한 번씩 더 센다.` : ""}`,
  );
  const content =
    row.form === "zero"
      ? `$1$부터 $${n}$까지의 자연수를 모두 곱한 수를 계산하면 일의 자리부터 $0$이 연속하여 몇 개 나오는지 구하시오.`
      : `$1$부터 $${n}$까지의 자연수를 모두 곱한 수가 $${p}^{k}$으로 나누어떨어질 때, 자연수 $k$의 값 중 가장 큰 것을 구하시오.`;
  const head =
    row.form === "zero"
      ? [
          `일의 자리부터 이어지는 $0$의 개수는 $10=2\\times5$가 곱해진 횟수이다. $2$는 $5$보다 많이 들어 있으므로 곱한 수에 들어 있는 소인수 $5$의 개수를 센다.`,
        ]
      : [`곱한 수를 소인수분해할 때 소인수 $${p}$의 지수를 구한다.`];
  return finish(
    `fact|${row.form}|${n}|${p}`,
    `fact|${p}|${parts.map((x) => x.c).join(",")}`,
    row.form,
    ans,
    named,
    core,
    content,
    [
      ...head,
      ...lines,
      `따라서 구하는 값은 $${parts.map((x) => x.c).join("+")}=${ans}$이다.`,
    ],
  );
}

const FACT_ROWS: readonly FactRow[] = [
  { form: "fact", n: 30, p: 2 },
  { form: "fact", n: 50, p: 3 },
  { form: "fact", n: 60, p: 5 },
  { form: "fact", n: 100, p: 7 },
  { form: "zero", n: 100 },
  { form: "zero", n: 75 },
  { form: "zero", n: 130 },
  { form: "coprime", N: 100, b: 12 },
  { form: "coprime", N: 120, b: 15 },
  { form: "coprime", N: 150, b: 10 },
  { form: "coprime", N: 300, b: 21 },
  // 소인수 셋 — 2 · 3 · 5 는 배수의 수만 더해도 N 을 넘어 핵심 실수가 서지 않는다
  { form: "coprime", N: 210, b: 105 },
];
export const FACT_CATALOG = fixedCatalog(FACT_ROWS, factFrom);

// ───────────────────────── M1-150 소수 조건으로 수 정하기 ─────────────────────────

type PrimeRow =
  | { form: "quot"; k: number; U: number }
  | { form: "div2"; d: number }
  | { form: "div3"; p: number };

function primeFrom(row: PrimeRow): Built {
  if (row.form === "quot") {
    const { k, U } = row;
    const ok: [number, number][] = [];
    const same: [number, number][] = [];
    for (let n = 1; n <= U; n++) {
      const q = Math.floor(n / k);
      const r = n % k;
      if (isPrime(q) && isPrime(r)) (q === r ? same : ok).push([q, r]);
    }
    const ans = ok.length;
    const rs = [...new Set(ok.map(([, r]) => r))];
    const core = "몫과 나머지가 같은 경우도 셈";
    if (same.length === 0)
      throw new Error("몫과 나머지가 같은 경우가 있어야 핵심 실수가 선다");
    const withOne = (() => {
      let c = 0;
      for (let n = 1; n <= U; n++) {
        const q = Math.floor(n / k);
        const r = n % k;
        const pr = (x: number) => x === 1 || isPrime(x);
        if (pr(q) && pr(r) && q !== r) c += 1;
      }
      return c;
    })();
    const named: Named[] = [
      { name: core, v: ans + same.length },
      { name: "$1$도 소수로 셈", v: withOne },
      { name: "나머지만 소수인 수를 셈", v: countR(k, U) },
    ];
    const smallPrimes = [2, 3, 5, 7, 11, 13].filter((x) => x < k);
    const byR = rs
      .map((r) => {
        const qs = ok.filter(([, x]) => x === r).map(([q]) => q);
        return `나머지가 $${r}$일 때 몫은 ${qs.map((q) => `$${q}$`).join(", ")}${ro(qs[qs.length - 1]!)} $${qs.length}$개`;
      })
      .join(", ");
    return finish(
      `prime|quot|${k}|${U}`,
      `prime-quot|${k}|${ans}`,
      "quot",
      ans,
      named,
      core,
      `$${U}$ 이하의 자연수 중 $${k}$${ro(k)} 나누었을 때의 몫과 나머지가 서로 다른 소수인 수의 개수를 구하시오.`,
      [
        `$${k}$${ro(k)} 나눈 나머지는 $${k - 1}$ 이하이므로, 소수인 나머지는 ${smallPrimes.map((x) => `$${x}$`).join(", ")}이다.`,
        `수는 $${k}\\times(\\text{몫})+(\\text{나머지})$이고 $${U}$ 이하이다. 몫과 나머지가 서로 달라야 하므로 같은 경우는 뺀다.`,
        `${byR}이다.`,
        `따라서 구하는 수의 개수는 $${ans}$이다.`,
      ],
    );
  }
  if (row.form === "div2") {
    const { d } = row;
    const b = d + 1;
    if (!isPrime(b)) throw new Error(`큰 수가 소수가 아니다 ${b}`);
    // 두 소수의 차가 d 인 가장 작은 짝 — «둘 다 소수» 로 본 실수
    let twin = 0;
    for (let x = 2; x < 100 && !twin; x++)
      if (isPrime(x) && isPrime(x + d)) twin = 2 * x + d;
    const ans = 1 + b;
    const core = "두 수가 모두 소수라고 봄";
    const named: Named[] = [
      { name: core, v: twin },
      { name: "두 수의 곱을 답함", v: b },
      { name: "두 수의 차에 $1$을 더함", v: d + 1 },
    ];
    return finish(
      `prime|div2|${d}`,
      `prime-div2|${d}`,
      "div2",
      ans,
      named,
      core,
      `두 자연수 $a$, $b$에 대하여 $a<b$이고, $a\\times b$의 약수는 $2$개이며, $b-a=${d}$이다. $a+b$의 값을 구하시오.`,
      [
        `약수가 $2$개인 수는 소수이다. 두 자연수의 곱이 소수이려면 한 수는 $1$이고 다른 수는 소수이어야 한다.`,
        `$a<b$이므로 $a=1$이고, $b=1+${d}=${b}$이다. $${b}$${jo(b, "은", "는")} 소수이므로 조건에 맞는다.`,
        `따라서 $a+b=1+${b}=${ans}$이다.`,
      ],
    );
  }
  const { p } = row;
  if (!isPrime(p)) throw new Error("p 는 소수");
  const ans = 1 + p * p;
  const core = "두 수를 모두 $p$로 봄";
  const named: Named[] = [
    { name: core, v: 2 * p },
    { name: "두 수의 곱을 답함", v: p * p },
    { name: "$a=p$, $b=p^{2}$으로 봄", v: p + p * p },
  ];
  const d = p * p - 1;
  return finish(
    `prime|div3|${p}`,
    `prime-div3|${p}`,
    "div3",
    ans,
    named,
    core,
    `두 자연수 $a$, $b$에 대하여 $a<b$이고, $a\\times b$의 약수는 $3$개이며, $b-a=${d}$이다. $a+b$의 값을 구하시오.`,
    [
      `약수가 $3$개인 수는 $(\\text{소수})^{2}$ 꼴이다. 이 수를 두 자연수의 곱으로 나타내는 방법은 $1\\times p^{2}$과 $p\\times p$뿐이다.`,
      `$a<b$이므로 두 수는 같을 수 없다. 따라서 $a=1$, $b=p^{2}$이다.`,
      `$b-a=p^{2}-1=${d}$에서 $p^{2}=${p * p}$이므로 $b=${p * p}$이다.`,
      `따라서 $a+b=1+${p * p}=${ans}$이다.`,
    ],
  );
}

/** 나머지만 소수이고 몫은 아무 수 */
function countR(k: number, U: number): number {
  let c = 0;
  for (let n = 1; n <= U; n++)
    if (isPrime(n % k) && Math.floor(n / k) >= 1) c += 1;
  return c;
}

const PRIME_ROWS: readonly PrimeRow[] = [
  // 소수인 나머지의 개수(2 · 3 · 4)와 몫의 범위가 갈리는 줄만 — div2 · div3 은 수만 바뀌므로 둘씩
  { form: "quot", k: 7, U: 40 },
  { form: "quot", k: 4, U: 50 },
  { form: "quot", k: 6, U: 50 },
  { form: "quot", k: 8, U: 60 },
  { form: "div2", d: 6 },
  { form: "div2", d: 12 },
  { form: "div3", p: 3 },
  { form: "div3", p: 5 },
];
export const PRIME_CATALOG = fixedCatalog(PRIME_ROWS, primeFrom);

// ───────────────────────── M1-152 두 단위분수의 합 ─────────────────────────

/**
 * one — 1/a + 1/b = m/n 인 서로 다른 a<b 가 하나뿐 — a+b.
 * count — 1/a + 1/b = 1/n 인 a<b 짝의 개수(a 를 n+1 부터 2n−1 까지 넣어 본다).
 */
type UnitRow =
  { form: "one"; m: number; n: number } | { form: "count"; n: number };

/** 1/a + 1/b = m/n 이고 a<b 인 자연수 짝 */
function unitPairs(m: number, n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a <= 400; a++) {
    // 1/b = m/n − 1/a = (ma − n)/(na)
    const num = m * a - n;
    if (num <= 0) continue;
    if ((n * a) % num !== 0) continue;
    const b = (n * a) / num;
    if (b > a) out.push([a, b]);
  }
  return out;
}

function unitFrom(row: UnitRow): Built {
  if (row.form === "count") {
    const { n } = row;
    const pairs = unitPairs(1, n);
    const ans = pairs.length;
    if (ans < 2) throw new Error(`짝이 둘 이상이어야 한다 ${n}`);
    const core = "두 분모가 같은 경우도 셈";
    const named: Named[] = [
      { name: core, v: ans + 1 },
      { name: "$a$와 $b$를 바꾼 짝도 따로 셈", v: 2 * ans },
      { name: "순서를 바꾼 짝과 같은 경우를 모두 셈", v: 2 * ans + 1 },
      { name: `$${n}$의 약수의 개수를 답함`, v: divisorCount(n) },
    ];
    const tries = Array.from({ length: n - 1 }, (_, i) => n + 1 + i);
    return finish(
      `unit|count|${n}`,
      `unit-count|${n}`,
      "count",
      ans,
      named,
      core,
      `두 자연수 $a$, $b$에 대하여 $a<b$이고 $\\dfrac{1}{a}+\\dfrac{1}{b}=\\dfrac{1}{${n}}$일 때, $a$, $b$의 짝은 모두 몇 개인지 구하시오.`,
      [
        `$\\dfrac{1}{a}$, $\\dfrac{1}{b}$은 모두 $\\dfrac{1}{${n}}$보다 작으므로 $a$, $b$는 $${n}$보다 크다. 또, $a<b$이므로 $\\dfrac{1}{a}$은 합의 절반인 $\\dfrac{1}{${2 * n}}$보다 크고, $a$는 $${2 * n}$보다 작다.`,
        `$a$에 $${tries[0]}$부터 $${tries[tries.length - 1]}$까지 넣어 $\\dfrac{1}{${n}}-\\dfrac{1}{a}$의 분자가 $1$이 되는지 본다.`,
        `분자가 $1$이 되는 경우는 ${pairs.map(([a, b]) => `$a=${a}$, $b=${b}$`).join(", ")}이다. 두 분모가 모두 $${2 * n}$인 경우는 두 수가 같아 $a<b$를 만족하지 않으므로 세지 않는다.`,
        `따라서 구하는 짝은 $${ans}$개이다.`,
      ],
    );
  }
  const { m, n } = row;
  if (gcd(m, n) !== 1) throw new Error("기약분수로 준다");
  const pairs = unitPairs(m, n);
  if (pairs.length !== 1)
    throw new Error(`짝이 하나가 아니다 ${m}/${n} ${JSON.stringify(pairs)}`);
  const [a, b] = pairs[0]!;
  const ans = a + b;
  // 핵심 실수 — «서로 다른» 을 놓치면 a = b = 2n/m 도 답이 된다(그때의 합)
  if ((2 * n) % m !== 0)
    throw new Error(`두 분모가 같은 경우가 자연수로 서지 않는다 ${m}/${n}`);
  const core = "두 분모가 같은 경우를 답함";
  const named: Named[] = [
    { name: core, v: (4 * n) / m },
    { name: "두 분모의 곱을 답함", v: a * b },
    { name: "두 분모의 차를 답함", v: b - a },
    { name: "$b$만 답함", v: b },
  ];
  return finish(
    `unit|${m}|${n}`,
    `unit|${m}/${n}`,
    `m${m}`,
    ans,
    named,
    core,
    `서로 다른 두 자연수 $a$, $b$에 대하여 $a<b$이고 $\\dfrac{1}{a}+\\dfrac{1}{b}=\\dfrac{${m}}{${n}}$일 때, $a+b$의 값을 구하시오.`,
    (() => {
      // 1/a 는 합의 절반보다 크고 합보다 작다 — n/m < a < 2n/m
      const frac = (p: number, q: number) => {
        const g = gcd(p, q);
        return q / g === 1 ? `${p / g}` : `\\dfrac{${p / g}}{${q / g}}`;
      };
      const lo = Math.floor(n / m) + 1;
      const hi = Math.ceil((2 * n) / m) - 1;
      const range = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
      const rest = (x: number) => frac(m * x - n, n * x);
      return [
        `$a<b$이므로 $\\dfrac{1}{a}>\\dfrac{1}{b}$이다. 그러므로 $\\dfrac{1}{a}$은 합의 절반인 $${frac(m, 2 * n)}$보다 크고, 합 $\\dfrac{${m}}{${n}}$보다 작다.`,
        `따라서 $a$는 $${frac(n, m)}$보다 크고 $${frac(2 * n, m)}$보다 작은 자연수이므로 ${range.map((x) => `$${x}$`).join(", ")} 가운데 하나이다.`,
        `${range.map((x) => `$a=${x}$이면 $\\dfrac{${m}}{${n}}-\\dfrac{1}{${x}}=${rest(x)}$`).join(", ")}이다. 분자가 $1$인 것은 $a=${a}$일 때뿐이다.`,
        `따라서 $a=${a}$, $b=${b}$이고 $a+b=${ans}$이다.`,
      ];
    })(),
  );
}

// one 꼴은 m = 2, n 이 홀수인 소수일 때만 짝이 하나뿐이다 — 수만 바꾼 줄을 늘리지 않는다
const UNIT_ROWS: readonly UnitRow[] = [
  { form: "one", m: 2, n: 5 },
  { form: "one", m: 2, n: 7 },
  { form: "count", n: 4 },
  { form: "count", n: 6 },
  { form: "count", n: 8 },
  { form: "count", n: 12 },
];
export const UNIT_CATALOG = fixedCatalog(UNIT_ROWS, unitFrom);

// ───────────────────────── M1-153 곱해서 제곱인 수 만들기 ─────────────────────────

type SqRow =
  | { form: "dec"; dec: string }
  | { form: "dice"; c: number }
  | { form: "two"; a: number; b: number }
  | { form: "ratio"; N: number };

/** n 이하로 곱해 제곱수가 되는 가장 작은 수 */
const sqFree = (n: number) =>
  [...factor(n)].reduce((s, [p, e]) => (e % 2 ? s * p : s), 1);

function sqFrom(row: SqRow): Built {
  if (row.form === "dec") {
    const [int, frac = ""] = row.dec.split(".");
    const den = 10 ** frac.length;
    const num = Number(int + frac);
    const g = gcd(num, den);
    const [p, q] = [num / g, den / g];
    // p/q × n = m² — n 은 q 의 배수이고 p·(n/q) 가 제곱수
    let n = 0;
    for (let x = q; x <= 100000 && !n; x += q) if (isSquare((p * x) / q)) n = x;
    const m = Math.sqrt((p * n) / q);
    const ans = n + m;
    const nNum = sqFree(num);
    const core = "분모를 빼고 분자만 제곱수로 맞춤";
    const named: Named[] = [
      { name: core, v: nNum + Math.sqrt(num * nNum) },
      { name: "곱하는 수만 답함", v: n },
      { name: "제곱하기 전의 자연수만 답함", v: m },
    ];
    return finish(
      `sq|dec|${row.dec}`,
      `sq-dec|${p}/${q}`,
      "dec",
      ans,
      named,
      core,
      `$${row.dec}$에 가장 작은 자연수 $n$을 곱하였더니 어떤 자연수 $m$의 제곱이 되었다. $n+m$의 값을 구하시오.`,
      [
        `$${row.dec}=\\dfrac{${num}}{${den}}=\\dfrac{${p}}{${q}}$이다.`,
        `$\\dfrac{${p}}{${q}}\\times n$이 자연수가 되려면 $n$은 $${q}$의 배수이어야 한다. $n=${q}\\times k$라 하면 $\\dfrac{${p}}{${q}}\\times n=${p}\\times k$이다.`,
        `$${p}=${factorTex(p)}$이므로 $${p}\\times k$가 제곱수가 되는 가장 작은 $k$는 $${n / q}$이다.`,
        `따라서 $n=${n}$이고, $${row.dec}\\times${n}=${m * m}=${m}^{2}$에서 $m=${m}$이다. $n+m=${ans}$이다.`,
      ],
    );
  }
  if (row.form === "dice") {
    const { c } = row;
    const prods = new Set<number>();
    let triples = 0;
    for (let x = 1; x <= 6; x++)
      for (let y = 1; y <= 6; y++)
        for (let z = 1; z <= 6; z++)
          if (isSquare(x * y * z * c)) {
            prods.add(x * y * z);
            triples += 1;
          }
    const list = [...prods].sort((u, v) => u - v);
    const ans = list.length;
    const core = "세 눈의 순서쌍의 개수를 셈";
    const named: Named[] = [
      { name: core, v: triples },
      { name: `$${c}$에 곱하는 가장 작은 수 하나만 셈`, v: 1 },
      {
        name: "곱이 제곱수인 경우만 셈",
        v: (() => {
          const s = new Set<number>();
          for (let x = 1; x <= 6; x++)
            for (let y = 1; y <= 6; y++)
              for (let z = 1; z <= 6; z++)
                if (isSquare(x * y * z)) s.add(x * y * z);
          return s.size;
        })(),
      },
    ];
    return finish(
      `sq|dice|${c}`,
      `sq-dice|${sqFree(c)}`,
      "dice",
      ans,
      named,
      core,
      `주사위 한 개를 세 번 던져 나온 눈의 수를 차례로 $x$, $y$, $z$라 하자. $${c}\\times x\\times y\\times z$가 어떤 자연수의 제곱이 될 때, $x\\times y\\times z$의 값이 될 수 있는 수는 모두 몇 개인지 구하시오.`,
      [
        `$${c}=${factorTex(c)}$이므로 $x\\times y\\times z$는 $${sqFree(c)}\\times(\\text{제곱수})$ 꼴이어야 한다.`,
        (() => {
          const s = sqFree(c);
          const cands: number[] = [];
          for (let k = 1; s * k * k <= 216; k++) cands.push(s * k * k);
          const miss = cands.filter((v) => !list.includes(v));
          return `세 눈의 곱은 $216$ 이하이므로 후보는 ${cands.map((v) => `$${v}$`).join(", ")}이다. ${miss.length ? `이 가운데 ${miss.map((v) => `$${v}$`).join(", ")}${jo(miss[miss.length - 1]!, "은", "는")} $6$ 이하인 세 수의 곱으로 나타낼 수 없고, ${list.map((v) => `$${v}$`).join(", ")}${jo(list[list.length - 1]!, "은", "는")} 세 눈의 곱으로 나올 수 있다.` : "이 후보는 모두 $6$ 이하인 세 수의 곱으로 나타낼 수 있다."}`;
        })(),
        `같은 곱이 여러 순서로 나와도 값은 하나로 센다. 따라서 구하는 수는 $${ans}$개이다.`,
      ],
    );
  }
  if (row.form === "two") {
    const { a, b } = row;
    // a·x = b·y = z² — z² 는 a, b 의 공배수인 가장 작은 제곱수
    const l = (a * b) / gcd(a, b);
    let z2 = 0;
    for (let t = l; !z2; t += l) if (isSquare(t)) z2 = t;
    const z = Math.sqrt(z2);
    const [x, y] = [z2 / a, z2 / b];
    const ans = x + y + z;
    const ax = sqFree(a);
    const by = sqFree(b);
    const core = "두 수를 따로 가장 작은 제곱수로 맞춤";
    const named: Named[] = [
      { name: core, v: ax + by + Math.sqrt(a * ax) + Math.sqrt(b * by) },
      { name: "최소공배수를 제곱수로 봄", v: l / a + l / b + l },
      { name: "$x+y$만 답함", v: x + y },
    ];
    if (a * ax === b * by)
      throw new Error("따로 맞춰도 같은 제곱수가 되면 핵심 실수가 서지 않는다");
    return finish(
      `sq|two|${a}|${b}`,
      `sq-two|${sqFree(a)}|${sqFree(b)}|${l / gcd(l, 1)}`,
      "two",
      ans,
      named,
      core,
      `세 자연수 $x$, $y$, $z$에 대하여 $${a}\\times x=${b}\\times y=z^{2}$이다. $z$가 될 수 있는 가장 작은 수일 때, $x+y+z$의 값을 구하시오.`,
      [
        `$z^{2}$은 $${a}$의 배수이면서 $${b}$의 배수이므로 두 수의 공배수이다. $${a}=${factorTex(a)}$, $${b}=${factorTex(b)}$이므로 최소공배수는 $${factorTex(l)}=${l}$이다.`,
        `$z^{2}$은 $${l}$의 배수인 제곱수 가운데 가장 작은 것이므로, 소인수의 지수를 모두 짝수로 올리면 $z^{2}=${factorTex(z2)}=${z2}$이고 $z=${z}$이다.`,
        `$x=${z2}\\div${a}=${x}$, $y=${z2}\\div${b}=${y}$이다.`,
        `따라서 $x+y+z=${x}+${y}+${z}=${ans}$이다.`,
      ],
    );
  }
  const { N } = row;
  // N × n = m² 이고 m ÷ n 이 자연수 — m 은 N 의 약수이고 m² 은 N 의 배수
  const ms: number[] = [];
  for (let m = 1; m <= N; m++) if (N % m === 0 && (m * m) % N === 0) ms.push(m);
  const ratios = ms.map((m) => m / ((m * m) / N));
  const ans = ratios.reduce((s, v) => s + v, 0);
  const core = "$\\dfrac{n}{m}$을 셈";
  const named: Named[] = [
    { name: "가능한 경우의 개수를 답함", v: ratios.length },
    { name: "가장 큰 비만 답함", v: Math.max(...ratios) },
    {
      name: core,
      v: ms.map((m) => (m * m) / N / m).reduce((s, v) => s + v, 0),
    },
    { name: "$m$의 값의 합을 답함", v: ms.reduce((s, v) => s + v, 0) },
  ];
  if (ratios.length < 2) throw new Error("경우가 둘 이상");
  return finish(
    `sq|ratio|${N}`,
    `sq-ratio|${N}`,
    "ratio",
    ans,
    named,
    core,
    `두 자연수 $n$, $m$에 대하여 $${N}\\times n=m^{2}$이고 $\\dfrac{m}{n}$이 자연수이다. $\\dfrac{m}{n}$의 값이 될 수 있는 수를 모두 더한 값을 구하시오.`,
    [
      `$n=\\dfrac{m^{2}}{${N}}$이므로 $\\dfrac{m}{n}=\\dfrac{${N}}{m}$이다. 이것이 자연수이려면 $m$은 $${N}$의 약수이어야 한다.`,
      `또, $n$이 자연수이려면 $m^{2}$이 $${N}=${factorTex(N)}$의 배수이어야 한다.`,
      `두 조건을 모두 만족하는 $m$은 ${ms.map((m) => `$${m}$`).join(", ")}이고, 이때 $\\dfrac{m}{n}$은 차례로 ${ratios.map((v) => `$${v}$`).join(", ")}이다.`,
      `따라서 구하는 합은 $${ratios.join("+")}=${ans}$이다.`,
    ],
  );
}

const SQ_ROWS: readonly SqRow[] = [
  { form: "dec", dec: "0.48" },
  { form: "dec", dec: "0.72" },
  { form: "dec", dec: "1.2" },
  { form: "dice", c: 6 },
  { form: "dice", c: 10 },
  { form: "dice", c: 15 },
  { form: "two", a: 12, b: 20 },
  { form: "two", a: 20, b: 45 },
  { form: "two", a: 24, b: 27 },
  { form: "ratio", N: 72 },
  { form: "ratio", N: 96 },
  { form: "ratio", N: 200 },
];
export const SQ_CATALOG = fixedCatalog(SQ_ROWS, sqFrom);

// ───────────────────────── M1-154 소인수의 지수로 정하는 가장 작은 수 ─────────────────────────

// 은행의 가까운 갈래 «최대공약수 · 최소공배수의 지수 조건»(교과서 F05)은 주어진 최대공약수 · 최소공배수와 지수를
// 맞대는 일이다. 071 은 «N 에 없는 소인수도 지수가 1 이상», 058 은 «공약수의 개수 = 최대공약수의 약수의 개수»를
// 판단하는 일이라 핵심 판단이 다르다.
// 058 은 핵심 실수(공약수의 개수를 x 의 약수의 개수로 봄)가 서고 정답과 갈리는 조건이 드물다 — 서로 다른 소인수
// 둘 · 공약수 여섯 개뿐이라 두 줄만 둔다(수만 바꾼 줄을 늘리지 않는다).
type ExpRow =
  | { form: "mult"; N: number; ps: readonly number[] }
  | { form: "common"; N: number; k: number; c: number };

/** 058 — 최대공약수 후보 g 마다, g 의 배수이고 gcd(x, N) = g 이며 서로 다른 소인수가 k 개인 가장 작은 x */
export function expCommonCands(N: number, k: number, c: number) {
  const out: { g: number; x: number }[] = [];
  for (let g = 1; g <= N; g++) {
    if (N % g !== 0 || divisorCount(g) !== c) continue;
    let x = 0;
    for (let y = g; y < 100000 && !x; y += g)
      if (gcd(y, N) === g && factor(y).size === k) x = y;
    if (x) out.push({ g, x });
  }
  return out;
}

function expFrom(row: ExpRow): Built {
  if (row.form === "common") {
    const { N, k, c } = row;
    const cands = expCommonCands(N, k, c);
    if (!cands.length) throw new Error("최대공약수 후보가 없다");
    const ans = Math.min(...cands.map((x) => x.x));
    let mis = 0;
    for (let x = 2; x < 100000 && !mis; x++)
      if (factor(x).size === k && divisorCount(x) === c) mis = x;
    const core = "공약수의 개수를 $x$의 약수의 개수로 봄";
    const named: Named[] = [
      { name: core, v: mis },
      {
        name: "$" + N + "$의 약수 중 약수가 " + c + "개인 가장 큰 수를 답함",
        v: Math.max(...cands.map((x) => x.g)),
      },
    ];
    return finish(
      `exp|common|${N}|${k}|${c}`,
      `exp-common|${N}|${k}|${c}`,
      "common",
      ans,
      named,
      core,
      `서로 다른 소인수가 $${k}$개인 자연수 $x$와 $${N}$의 공약수가 $${c}$개일 때, $x$가 될 수 있는 수 중 가장 작은 수를 구하시오.`,
      [
        `두 수의 공약수는 두 수의 최대공약수의 약수이므로, $x$와 $${N}$의 최대공약수는 약수가 $${c}$개인 수이다. $x$ 자신의 약수가 $${c}$개인 것이 아니다.`,
        `$${N}=${factorTex(N)}$의 약수 가운데 약수가 $${c}$개인 수는 ${cands.map((x) => `$${x.g}$`).join(", ")}이다.`,
        `${cands.map((x) => `최대공약수가 $${x.g}$이면 $x$는 $${x.g}$의 배수이고 $${N}$과의 최대공약수가 $${x.g}$보다 커지지 않아야 하므로, 서로 다른 소인수가 $${k}$개인 가장 작은 $x$는 $${x.x}$이다`).join(". ")}.`,
        `따라서 구하는 수는 $${ans}$이다.`,
      ],
    );
  }
  {
    const { N, ps } = row;
    const f = factor(N);
    for (const p of f.keys())
      if (!ps.includes(p)) throw new Error("N 의 소인수는 식 안에");
    const need = ps.map((p) => Math.max(1, f.get(p) ?? 0));
    const ans = need.reduce((s, v) => s + v, 0);
    const core = "$N$에 없는 소인수의 지수를 $0$으로 봄";
    const zeroed = ps.map((p) => f.get(p) ?? 0).reduce((s, v) => s + v, 0);
    const named: Named[] = [
      { name: core, v: zeroed },
      { name: "약수의 개수와 혼동함", v: divisorCount(N) },
      { name: "지수를 모두 곱함", v: need.reduce((s, v) => s * v, 1) },
    ];
    const vars = ["a", "b", "c", "d"].slice(0, ps.length);
    const expr = ps.map((p, i) => `${p}^{${vars[i]}}`).join("\\times ");
    return finish(
      `exp|mult|${N}|${ps.join(",")}`,
      `exp-mult|${ps.map((p) => f.get(p) ?? 0).join(",")}`,
      "mult",
      ans,
      named,
      core,
      `자연수 ${vars.map((v) => `$${v}$`).join(", ")}에 대하여 $${expr}$이 $${N}$의 배수일 때, $${vars.join("+")}$의 값 중 가장 작은 것을 구하시오.`,
      [
        `$${N}=${factorTex(N)}$이다. $${N}$의 배수가 되려면 각 소인수의 지수가 $${N}$의 소인수분해에서의 지수보다 크거나 같아야 한다.`,
        (() => {
          const has = ps.map((p, i) => ({ p, v: vars[i]!, e: f.get(p) ?? 0 }));
          const inN = has.filter((x) => x.e > 0);
          const out = has.filter((x) => x.e === 0);
          return `${inN.map((x) => `$${x.v}$는 $${x.e}$ 이상`).join(", ")}이어야 한다. $${N}$${jo(N, "은", "는")} 소인수 ${out.map((x) => `$${x.p}$`).join(", ")}${jo(out[out.length - 1]!.p, "을", "를")} 갖지 않으므로 ${out.map((x) => `$${x.v}$`).join(", ")}에는 이 조건이 없지만, ${out.map((x) => `$${x.v}$`).join(", ")}도 자연수이므로 $1$ 이상이다.`;
        })(),
        `따라서 가장 작은 값은 ${vars.map((v, i) => `$${v}=${need[i]}$`).join(", ")}일 때 $${need.join("+")}=${ans}$이다.`,
      ],
    );
  }
}

const EXP_ROWS: readonly ExpRow[] = [
  { form: "mult", N: 72, ps: [2, 3, 5] },
  { form: "mult", N: 360, ps: [2, 3, 5, 7] },
  { form: "mult", N: 98, ps: [2, 3, 7] },
  { form: "mult", N: 45, ps: [2, 3, 5] },
  { form: "common", N: 90, k: 2, c: 6 },
  { form: "common", N: 150, k: 2, c: 6 },
];
export const EXP_CATALOG = fixedCatalog(EXP_ROWS, expFrom);

// ───────────────────────── 일차식 공용 ─────────────────────────

/** 계수 [x 의 계수, 상수항] 또는 [x, y] 를 TeX 로 — 0 인 항은 빼고, 1 · −1 은 숫자를 안 쓴다 */
function linTex(
  cs: readonly number[],
  vars: readonly string[] = ["x", ""],
): string {
  const parts: string[] = [];
  cs.forEach((c, i) => {
    if (c === 0) return;
    const v = vars[i] ?? "";
    const abs = Math.abs(c);
    const body = v ? `${abs === 1 ? "" : abs}${v}` : `${abs}`;
    parts.push(`${c < 0 ? "-" : parts.length ? "+" : ""}${body}`);
  });
  return parts.length ? parts.join("") : "0";
}
/** TeX 식 끝 수의 받침 — 끝이 문자면 그 문자의 읽기(x 엑스 · y 와이 : 받침 없음) */
const endsFinal = (
  cs: readonly number[],
  vars: readonly string[] = ["x", ""],
) => {
  for (let i = cs.length - 1; i >= 0; i--)
    if (cs[i] !== 0) return vars[i] ? false : numFinal(Math.abs(cs[i]!));
  return true; // 0 — 영
};
const josa = (fin: boolean, a: string, b: string) => (fin ? a : b);
const isInt = (v: number) => Number.isInteger(Math.round(v * 1e9) / 1e9);

// ───────────────────────── M1-149 규칙대로 늘어놓은 일차식 ─────────────────────────

/**
 * add — 같은 일차식을 차례로 더한 네 식, 처음과 끝을 알고 가운데 둘에 미정계수(간격은 셋).
 * fib — 셋째 식부터 앞의 두 식의 합, 넷째 식을 알고 첫째 · 둘째에 미정계수.
 */
type SeqRow =
  | { form: "add"; p1: number; q1: number; dp: number; dq: number }
  | { form: "fib"; p1: number; a: number; b: number; q2: number };

function seqFrom(row: SeqRow): Built {
  if (row.form === "add") {
    const { p1, q1, dp, dq } = row;
    const A = [0, 1, 2, 3].map((i) => [p1 + i * dp, q1 + i * dq]);
    if (A.some(([p, q]) => p === 0 || q === 0))
      throw new Error("넷 모두 x 항과 상수항이 있어야 한다");
    const a = A[1]![0]!;
    const b = A[2]![1]!;
    const ans = a + b;
    const [P4, Q4] = A[3]!;
    const core = "처음과 끝의 차를 식의 개수 $4$로 나눔";
    const named: Named[] = [
      { name: core, v: p1 + (P4! - p1) / 4 + q1 + (2 * (Q4! - q1)) / 4 },
      { name: "$b$를 한 번만 더해 구함", v: a + q1 + dq },
      { name: "$a$를 두 번 더해 구함", v: p1 + 2 * dp + b },
    ];
    const q2 = A[1]![1]!;
    const show = [
      linTex(A[0]!),
      `ax${q2 < 0 ? "" : "+"}${q2}`,
      `${linTex([A[2]![0]!, 0])}+b`,
      linTex(A[3]!),
    ];
    return finish(
      `seq|add|${p1}|${q1}|${dp}|${dq}`,
      `seq-add|${dp}|${dq}|${a}|${b}`,
      "add",
      ans,
      named,
      core,
      `다음은 일차식 하나에 같은 일차식을 차례로 더하여 만든 네 일차식을 차례로 늘어놓은 것이다.\n$${show[0]}$, $${show[1]}$, $${show[2]}$, $${show[3]}$\n상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
      [
        `첫째 식에서 넷째 식까지는 같은 식을 $3$번 더하였다. 식은 넷이지만 더한 횟수는 그 사이의 $3$번이다.`,
        `$(${linTex(A[3]!)})-(${linTex(A[0]!)})=${linTex([3 * dp, 3 * dq])}$이므로 한 번 더한 식은 $${linTex([dp, dq])}$이다.`,
        `둘째 식은 $${linTex(A[1]!)}$이므로 $a=${a}$, 셋째 식은 $${linTex(A[2]!)}$이므로 $b=${b}$이다.`,
        `따라서 $a+b=${ans}$이다.`,
      ],
    );
  }
  const { p1, a, b, q2 } = row;
  const A1 = [p1, a];
  const A2 = [b, q2];
  const A3 = [A1[0]! + A2[0]!, A1[1]! + A2[1]!];
  const A4 = [A2[0]! + A3[0]!, A2[1]! + A3[1]!];
  if ([...A3, ...A4].some((v) => v === 0))
    throw new Error("셋째 · 넷째 식에 두 항이 있어야 한다");
  const ans = a + b;
  const core = "넷째 식을 첫째 식과 둘째 식의 합으로 봄";
  const named: Named[] = [
    { name: core, v: A4[0]! - p1 + (A4[1]! - q2) },
    {
      name: "넷째 식을 첫째 식과 셋째 식의 합으로 봄",
      v: A4[0]! - 2 * p1 + (A4[1]! - q2) / 2,
    },
    { name: "$a$와 $b$ 가운데 하나만 답함", v: b },
  ];
  return finish(
    `seq|fib|${p1}|${a}|${b}|${q2}`,
    `seq-fib|${p1}|${a}|${b}|${q2}`,
    "fib",
    ans,
    named,
    core,
    `다음은 셋째 식부터 바로 앞의 두 식을 더하여 만든 네 일차식을 차례로 늘어놓은 것이다.\n$${linTex([p1, 0])}+a$, $bx${q2 < 0 ? "" : "+"}${q2}$, $\\square$, $${linTex(A4)}$\n상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    [
      `셋째 식은 $(${linTex([p1, 0])}+a)+(bx${q2 < 0 ? "" : "+"}${q2})$이다.`,
      `넷째 식은 둘째 식과 셋째 식의 합이므로 첫째 식 한 번과 둘째 식 두 번의 합이다. 곧 $(${linTex([p1, 0])}+a)+2(bx${q2 < 0 ? "" : "+"}${q2})=${linTex([p1, 0])}+2bx+a${2 * q2 < 0 ? "" : "+"}${2 * q2}$이다.`,
      `이것이 $${linTex(A4)}$${josa(endsFinal(A4), "과", "와")} 같으므로 $x$의 계수에서 $${p1}+2b=${A4[0]}$, 곧 $b=${b}$이고, 상수항에서 $a${2 * q2 < 0 ? "" : "+"}${2 * q2}=${A4[1]}$, 곧 $a=${a}$이다.`,
      `따라서 $a+b=${ans}$이다.`,
    ],
  );
}

const SEQ_ROWS: readonly SeqRow[] = [
  { form: "add", p1: 2, q1: -7, dp: 3, dq: 4 },
  { form: "add", p1: 1, q1: 9, dp: 4, dq: -5 },
  { form: "add", p1: -4, q1: 3, dp: 3, dq: 5 },
  { form: "add", p1: 5, q1: -12, dp: -1, dq: 7 },
  { form: "fib", p1: 2, a: 3, b: 4, q2: -1 },
  { form: "fib", p1: 1, a: 5, b: 3, q2: -2 },
  { form: "fib", p1: 3, a: 4, b: 2, q2: -3 },
  { form: "fib", p1: -1, a: 6, b: 4, q2: -5 },
];
export const SEQ_CATALOG = fixedCatalog(SEQ_ROWS, seqFrom);

// ───────────────────────── M1-151 항마다 1 을 빼면 묶이는 방정식 ─────────────────────────

/**
 * 항 s_i·(x+e_i)/b_i. minus — 항마다 1 을 빼면 (x−c)/b_i, 우변은 Σ s_i.
 * plus — 항마다 1 을 더하면 (x−c)/b_i, 우변은 −Σ s_i. 묶인 수 Σ s_i/b_i 가 0 이면 막는다.
 */
type OneRow = {
  form: "minus" | "plus";
  bs: readonly number[];
  ss: readonly (1 | -1)[];
  c: number;
};

const fracTex = (p: number, q: number) => {
  const g = gcd(Math.abs(p), Math.abs(q));
  const [a, b] = [p / g, q / g];
  if (b === 1) return `${a}`;
  return `${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${b}}`;
};

function oneFrom(row: OneRow): Built {
  const { form, bs, ss, c } = row;
  if (bs.length !== ss.length) throw new Error("항과 부호의 수");
  const L = bs.reduce((l, b) => (l * b) / gcd(l, b), 1);
  const Snum = bs.reduce((s, b, i) => s + (ss[i]! * L) / b, 0); // S = Snum / L
  if (Snum === 0)
    throw new Error("묶인 수의 합이 0 — 해가 하나로 정해지지 않는다");
  const unit = form === "minus" ? 1 : -1;
  const es = bs.map((b) => (form === "minus" ? b - c : -c - b));
  const rhs = ss.reduce((s: number, v) => s + v * unit, 0);
  if (rhs === 0) throw new Error("우변이 0 이면 1 을 빼는 까닭이 서지 않는다");
  const ans = c;
  // 핵심 — 우변을 그대로 둔 채 항에서만 1 을 뺌(더함): (x−c)·S = rhs
  const core =
    form === "minus"
      ? "항에서만 $1$을 빼고 우변은 그대로 둠"
      : "항에서만 $1$을 더하고 우변은 그대로 둠";
  const S = Snum / L;
  const noMul =
    (rhs - bs.reduce((s, b, i) => s + (ss[i]! * L * es[i]!) / b, 0)) / Snum;
  const named: Named[] = [
    { name: core, v: c + rhs / S },
    { name: "분모를 없앨 때 우변에 최소공배수를 곱하지 않음", v: noMul },
  ];
  const term = (i: number) => {
    const e = es[i]!;
    const num = `x${e < 0 ? "" : "+"}${e}`;
    const sign = ss[i]! < 0 ? "-" : i ? "+" : "";
    return `${sign}\\dfrac{${num}}{${bs[i]}}`;
  };
  const after = (i: number) => {
    const sign = ss[i]! < 0 ? "-" : i ? "+" : "";
    return `${sign}\\dfrac{x-${c}}{${bs[i]}}`;
  };
  const lhs = bs.map((_, i) => term(i)).join("");
  const k = bs.length;
  const verb = form === "minus" ? "빼는" : "더하는";
  const one = form === "minus" ? "-1" : "+1";
  const sumTex = bs
    .map((b, i) => `${ss[i]! < 0 ? "-" : i ? "+" : ""}\\dfrac{1}{${b}}`)
    .join("");
  const posAll = ss.every((v) => v > 0);
  return finish(
    `one|${form}|${bs.join(",")}|${ss.join(",")}|${c}`,
    `one|${form}|${bs.join(",")}|${ss.join(",")}|${c}`,
    ss.every((v) => v > 0) ? form : "mixed",
    ans,
    named,
    core,
    `일차방정식 $${lhs}=${rhs}$의 해를 구하시오.`,
    [
      `우변의 $${rhs}$${josa(numFinal(Math.abs(rhs)), "은", "는")} 좌변의 분수 $${k}$개마다 ${posAll ? "" : "앞에 붙은 부호대로 "}하나씩 대응시킨 $${ss.map((v) => (v * unit > 0 ? "1" : "(-1)")).join("+")}$이다. 그래서 ${form === "minus" ? `양변에서 $${rhs}$${josa(numFinal(Math.abs(rhs)), "을", "를")} 빼면` : `양변에 $${-rhs}$${josa(numFinal(Math.abs(rhs)), "을", "를")} 더하면`} 분수마다 $1$을 ${verb} 것과 같고, 우변은 $0$이 된다.`,
      `${bs
        .map(
          (b, i) =>
            `$\\dfrac{x${es[i]! < 0 ? "" : "+"}${es[i]}}{${b}}${one}=\\dfrac{x-${c}}{${b}}$`,
        )
        .join(
          ", ",
        )}이므로 방정식은 $${bs.map((_, i) => after(i)).join("")}=0$이다.`,
      `$x-${c}$${ro(c)} 묶으면 $(x-${c})\\left(${sumTex}\\right)=0$이다. 괄호 안의 값은 $${fracTex(Snum, L)}$이고 ${posAll ? "양수끼리의 합이므로 " : ""}$0$이 아니다. 따라서 양변을 이 수로 나누면 $x-${c}=0$이다.`,
      `따라서 $x=${c}$이다.`,
    ],
  );
}

const ONE_ROWS: readonly OneRow[] = [
  { form: "minus", bs: [2, 3, 6], ss: [1, 1, 1], c: 5 },
  { form: "minus", bs: [3, 4, 6], ss: [1, 1, 1], c: 7 },
  { form: "minus", bs: [2, 4, 6, 12], ss: [1, 1, 1, 1], c: 13 },
  { form: "plus", bs: [2, 3, 6], ss: [1, 1, 1], c: 4 },
  { form: "plus", bs: [3, 4, 6], ss: [1, 1, 1], c: 2 },
  { form: "minus", bs: [2, 3, 4], ss: [1, 1, -1], c: 9 },
  { form: "minus", bs: [2, 3, 12], ss: [1, -1, -1], c: 6 },
];
export const ONE_CATALOG = fixedCatalog(ONE_ROWS, oneFrom);

// ───────────────────────── M1-155 상수배한 식을 더할 것을 잘못 뺌 ─────────────────────────

type WrongRow = {
  k: number | "half" | "third";
  op: readonly [number, number];
  got: readonly [number, number];
};

function wrongFrom(row: WrongRow): Built {
  const { op, got } = row;
  const k = row.k === "half" ? 1 / 2 : row.k === "third" ? 1 / 3 : row.k;
  const kTex =
    row.k === "half"
      ? "\\dfrac{1}{2}"
      : row.k === "third"
        ? "\\dfrac{1}{3}"
        : `${k}`;
  const add = [k * op[0], k * op[1]];
  if (!add.every(isInt)) throw new Error("상수배한 식의 계수가 정수가 아니다");
  const orig = [got[0] + add[0]!, got[1] + add[1]!];
  const right = [orig[0]! + add[0]!, orig[1]! + add[1]!];
  if (right.some((v) => v === 0) || orig.some((v) => v === 0))
    throw new Error("두 항이 다 있어야 한다");
  const ans = right[0]! + right[1]!;
  const core = "괄호 앞의 수를 첫째 항에만 곱함";
  const once = [k * op[0], op[1]];
  const named: Named[] = [
    { name: core, v: got[0] + 2 * once[0]! + got[1] + 2 * once[1]! },
    { name: "처음 식을 답함", v: orig[0]! + orig[1]! },
    {
      name: "괄호 앞의 수를 곱하지 않음",
      v: got[0] + 2 * op[0] + got[1] + 2 * op[1],
    },
  ];
  const opTex = `${kTex}(${linTex(op)})`;
  return finish(
    `wrong|${row.k}|${op.join(",")}|${got.join(",")}`,
    `wrong|${row.k}|${op.join(",")}|${got.join(",")}`,
    typeof row.k === "number" ? (k > 0 ? "pos" : "neg") : "frac",
    ans,
    named,
    core,
    `어떤 일차식에 $${opTex}$${josa(numFinal(Math.abs(op[1])), "을", "를")} 더해야 할 것을 잘못하여 뺐더니 $${linTex(got)}$${josa(endsFinal(got), "이", "가")} 되었다. 바르게 계산한 식을 $ax+b$라 할 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    [
      `먼저 괄호를 풀면 $${opTex}=${linTex(add)}$이다. 괄호 앞의 수는 괄호 안의 두 항에 모두 곱한다.`,
      `어떤 일차식에서 $${linTex(add)}$${josa(endsFinal(add), "을", "를")} 뺀 것이 $${linTex(got)}$이므로 어떤 일차식은 $(${linTex(got)})+(${linTex(add)})=${linTex(orig)}$이다.`,
      `바르게 계산한 식은 $(${linTex(orig)})+(${linTex(add)})=${linTex(right)}$이다.`,
      `따라서 $a=${right[0]}$, $b=${right[1]}$이고 $a+b=${ans}$이다.`,
    ],
  );
}

const WRONG_ROWS: readonly WrongRow[] = [
  { k: 3, op: [2, -1], got: [1, 4] },
  { k: 2, op: [3, 5], got: [-4, 1] },
  { k: -2, op: [3, -1], got: [5, -3] },
  { k: -3, op: [-1, 2], got: [-2, 9] },
  { k: "half", op: [4, -6], got: [1, 7] },
  { k: "third", op: [6, 9], got: [-5, -2] },
];
export const WRONG_CATALOG = fixedCatalog(WRONG_ROWS, wrongFrom);

// ───────────────────────── M1-157 한 번 할인과 연속 할인 ─────────────────────────

type DiscRow =
  | { form: "cmp"; a: number; b: number; c: number }
  | { form: "eq"; b: number; c: number };

function discFrom(row: DiscRow): Built {
  const { b, c } = row;
  const after2 = (100 - b) * (100 - c); // 정가의 after2 / 10000
  if (after2 % 100 !== 0) throw new Error("연속 할인 뒤 값이 정수 % 가 아니다");
  const pct2 = after2 / 100;
  const r2 = (100 - b) / 100;
  const r3 = (100 - c) / 100;
  if (row.form === "eq") {
    const ans = 100 - pct2;
    const core = "두 할인율을 더함";
    const named: Named[] = [
      { name: core, v: b + c },
      { name: "할인한 뒤의 가격이 정가의 몇 %인지를 답함", v: pct2 },
      { name: "두 할인율의 곱을 더함", v: b + c + (b * c) / 100 },
    ];
    return finish(
      `disc|eq|${b}|${c}`,
      `disc-eq|${b}|${c}`,
      "eq",
      ans,
      named,
      core,
      `정가가 $a$원인 물건을 $${b}\\%$ 할인한 뒤, 그 가격에서 다시 $${c}\\%$ 할인하여 팔았다. 이 가격은 정가 $a$원에서 몇 $\\%$를 한 번 할인한 가격과 같은지 구하시오.`,
      [
        `$${b}\\%$ 할인한 가격은 $${r2}a$원이다.`,
        `그 가격에서 다시 $${c}\\%$ 할인하면 $${r2}a\\times${r3}=${pct2 / 100}a$원이다. 둘째 할인은 정가가 아니라 첫 할인 뒤의 가격에 한다.`,
        `$${pct2 / 100}a$원은 정가의 $${pct2}\\%$이므로 한 번에 $${100 - pct2}\\%$ 할인한 가격과 같다.`,
        `따라서 구하는 값은 $${ans}$이다.`,
      ],
    );
  }
  const { a } = row;
  const pct1 = 100 - a;
  const ans = Math.abs(pct1 - pct2);
  if (ans === 0) throw new Error("두 가격이 같다");
  const core = "연속 할인을 두 할인율의 합만큼 한 번 할인한 것으로 봄";
  const named: Named[] = [
    { name: core, v: Math.abs(a - (b + c)) },
    {
      name: "두 할인율의 곱을 더한 만큼 할인한 것으로 봄",
      v: Math.abs(a - (b + c + (b * c) / 100)),
    },
  ];
  return finish(
    `disc|cmp|${a}|${b}|${c}`,
    `disc-cmp|${a}|${b}|${c}`,
    "cmp",
    ans,
    named,
    core,
    `정가가 $a$원인 같은 물건을 가 가게는 $${a}\\%$ 할인하여 팔고, 나 가게는 $${b}\\%$ 할인한 가격에서 다시 $${c}\\%$ 할인하여 판다. 두 가게의 판매 가격을 $a$를 사용한 식으로 나타낼 때, 두 판매 가격의 차는 정가의 몇 $\\%$인지 구하시오.`,
    [
      `가 가게의 판매 가격은 $${pct1 / 100}a$원이다.`,
      `나 가게의 판매 가격은 $${r2}a\\times${r3}=${pct2 / 100}a$원이다. 둘째 할인은 첫 할인 뒤의 가격에 하므로 $${b + c}\\%$ 할인과 다르다.`,
      `두 가격의 차는 $${Math.abs(pct1 - pct2) / 100}a$원이므로 정가의 $${ans}\\%$이다.`,
      `따라서 구하는 값은 $${ans}$이다.`,
    ],
  );
}

const DISC_ROWS: readonly DiscRow[] = [
  { form: "cmp", a: 35, b: 20, c: 10 },
  { form: "cmp", a: 30, b: 20, c: 15 },
  { form: "cmp", a: 40, b: 20, c: 30 },
  { form: "cmp", a: 50, b: 30, c: 30 },
  { form: "eq", b: 20, c: 10 },
  { form: "eq", b: 25, c: 20 },
  { form: "eq", b: 10, c: 10 },
  { form: "eq", b: 30, c: 10 },
];
export const DISC_CATALOG = fixedCatalog(DISC_ROWS, discFrom);

// ───────────────────────── M1-158 기호로 정한 두 연산 ─────────────────────────

type V2 = readonly [number, number];
type OpsRow = {
  /** A∗B = m·A + n·B */
  m: number;
  n: number;
  /** A⋆B = p·A + q·B */
  p: number;
  q: number;
  P: V2;
  Q: V2;
  R: V2;
  /** left — (P∗Q)⋆R · right — P∗(Q⋆R) */
  form: "left" | "right";
};
const comb = (s: number, A: V2, t: number, B: V2): V2 => [
  s * A[0] + t * B[0],
  s * A[1] + t * B[1],
];
/** 음수배를 첫째 항에만 곱한 실수 — 둘째 항은 부호 없이 */
const combSlip = (s: number, A: V2, t: number, B: V2): V2 => [
  s * A[0] + t * B[0],
  s * A[1] + Math.abs(t) * B[1],
];

function opsFrom(row: OpsRow): Built {
  const { m, n, p, q, P, Q, R, form } = row;
  const star = (A: V2, B: V2) => comb(m, A, n, B);
  const tri = (A: V2, B: V2) => comb(p, A, q, B);
  const left = tri(star(P, Q), R);
  const right = star(P, tri(Q, R));
  const res = form === "left" ? left : right;
  const other = form === "left" ? right : left;
  const ans = res[0] + res[1];
  const core = "괄호를 무시하고 다른 쪽 연산을 먼저 함";
  const slip =
    form === "left"
      ? comb(p, combSlip(m, P, n, Q), q, R)
      : combSlip(m, P, n, tri(Q, R));
  const named: Named[] = [
    { name: core, v: other[0] + other[1] },
    {
      name: "음수를 곱할 때 둘째 항의 부호를 바꾸지 않음",
      v: slip[0] + slip[1],
    },
    { name: "$x$의 계수만 답함", v: res[0] },
  ];
  const vars = ["x", "y"];
  const opTex = (s: number, t: number) =>
    `${s === 1 ? "" : s === -1 ? "-" : s}A${t < 0 ? "-" : "+"}${Math.abs(t) === 1 ? "" : Math.abs(t)}B`;
  const expr = form === "left" ? "(P\\ast Q)\\star R" : "P\\ast (Q\\star R)";
  const inner = form === "left" ? star(P, Q) : tri(Q, R);
  const innerTex = form === "left" ? "P\\ast Q" : "Q\\star R";
  /** s(A)+t(B) — 1 · −1 은 숫자를 안 쓴다 */
  const two = (s: number, A: V2, t: number, B: V2) =>
    `${s === 1 ? "" : s === -1 ? "-" : s}(${linTex(A, vars)})${t < 0 ? "-" : "+"}${Math.abs(t) === 1 ? "" : Math.abs(t)}(${linTex(B, vars)})`;
  const innerDef = form === "left" ? two(m, P, n, Q) : two(p, Q, q, R);
  const outerDef = form === "left" ? two(p, inner, q, R) : two(m, P, n, inner);
  return finish(
    `ops|${form}|${m},${n},${p},${q}|${P}|${Q}|${R}`,
    `ops|${form}|${m},${n},${p},${q}|${P}|${Q}|${R}`,
    form,
    ans,
    named,
    core,
    `두 다항식 $A$, $B$에 대하여 $A\\ast B=${opTex(m, n)}$, $A\\star B=${opTex(p, q)}$라 하자. $P=${linTex(P, vars)}$, $Q=${linTex(Q, vars)}$, $R=${linTex(R, vars)}$일 때, $${expr}$을 계산하면 $ax+by$이다. 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    [
      `괄호 안을 먼저 계산한다. $${innerTex}=${innerDef}=${linTex(inner, vars)}$이다.`,
      `${form === "left" ? `$(P\\ast Q)\\star R` : `$P\\ast (Q\\star R)`}=${outerDef}=${linTex(res, vars)}$이다. 음수를 곱할 때는 괄호 안의 두 항의 부호를 모두 바꾼다.`,
      `따라서 $a=${res[0]}$, $b=${res[1]}$이고 $a+b=${ans}$이다.`,
    ],
  );
}

const OPS_ROWS: readonly OpsRow[] = [
  { m: 2, n: -1, p: 1, q: 3, P: [1, 2], Q: [3, -1], R: [-1, 4], form: "left" },
  { m: 3, n: -2, p: 2, q: 1, P: [2, -1], Q: [1, 3], R: [4, -2], form: "left" },
  { m: 1, n: -3, p: -1, q: 2, P: [5, 1], Q: [1, -2], R: [-3, 1], form: "left" },
  { m: 2, n: -1, p: 1, q: 3, P: [1, 2], Q: [3, -1], R: [-1, 4], form: "right" },
  { m: 3, n: -2, p: 2, q: 1, P: [2, -1], Q: [1, 3], R: [4, -2], form: "right" },
  {
    m: 1,
    n: -3,
    p: -1,
    q: 2,
    P: [5, 1],
    Q: [1, -2],
    R: [-3, 1],
    form: "right",
  },
];
export const OPS_CATALOG = fixedCatalog(OPS_ROWS, opsFrom);

// ───────────────────────── M1-159 수직선 위의 일차식 점과 길이의 비 ─────────────────────────

/** in — 선분 AB 위 AP:PB = u:v · out — 점 B 의 오른쪽 AB:BP = u:v */
type LineRow = { form: "in" | "out"; A: V2; B: V2; u: number; v: number };

function lineFrom(row: LineRow): Built {
  const { form, A, B, u, v } = row;
  const D: V2 = [B[0] - A[0], B[1] - A[1]];
  const at = (base: V2, t: number): V2 => [
    base[0] + t * D[0],
    base[1] + t * D[1],
  ];
  const P = form === "in" ? at(A, u / (u + v)) : at(B, v / u);
  if (!P.every(isInt)) throw new Error("점 P 의 식의 계수가 정수가 아니다");
  if (P[0] === 0 || P[1] === 0)
    throw new Error("P 의 식에 두 항이 있어야 한다");
  const ans = P[0] + P[1];
  const core =
    form === "in"
      ? "점 $B$ 쪽에서부터 비를 잼"
      : "점 $A$의 왼쪽에 점 $P$를 잡음";
  const wrongP = form === "in" ? at(A, v / (u + v)) : at(A, -v / u);
  const mid = at(A, 1 / 2);
  const named: Named[] = [
    { name: core, v: wrongP[0] + wrongP[1] },
    { name: "점 $P$를 선분 $AB$의 중점으로 봄", v: mid[0] + mid[1] },
    ...(form === "out"
      ? [
          {
            name: "$AP:PB$로 보고 선분 위에 잡음",
            v: at(A, u / (u + v)).reduce((s, x) => s + x, 0),
          },
        ]
      : []),
  ];
  const cond =
    form === "in"
      ? `선분 $AB$ 위의 점 $P$에 대하여 $\\overline{AP}:\\overline{PB}=${u}:${v}$`
      : `점 $B$의 오른쪽에 있는 점 $P$에 대하여 $\\overline{AB}:\\overline{BP}=${u}:${v}$`;
  const step =
    form === "in"
      ? `$\\overline{AP}$는 $\\overline{AB}$의 $\\dfrac{${u}}{${u + v}}$이므로 $P$는 $A$에 $(${linTex(D)})\\times\\dfrac{${u}}{${u + v}}=${linTex([(D[0] * u) / (u + v), (D[1] * u) / (u + v)])}$${josa(endsFinal([(D[0] * u) / (u + v), (D[1] * u) / (u + v)]), "을", "를")} 더한 수이다.`
      : `$\\overline{BP}$는 $\\overline{AB}$의 $\\dfrac{${v}}{${u}}$이므로 $P$는 $B$에 $(${linTex(D)})\\times\\dfrac{${v}}{${u}}=${linTex([(D[0] * v) / u, (D[1] * v) / u])}$${josa(endsFinal([(D[0] * v) / u, (D[1] * v) / u]), "을", "를")} 더한 수이다.`;
  return finish(
    `line|${form}|${A}|${B}|${u}:${v}`,
    `line|${form}|${A}|${B}|${u}:${v}`,
    form,
    ans,
    named,
    core,
    `수직선 위의 두 점 $A$, $B$가 나타내는 수가 각각 $${linTex(A)}$, $${linTex(B)}$이고, 점 $A$는 점 $B$의 왼쪽에 있다. ${cond}일 때, 점 $P$가 나타내는 수를 $ax+b$라 하자. 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    [
      `점 $A$가 점 $B$의 왼쪽에 있으므로 $\\overline{AB}=(${linTex(B)})-(${linTex(A)})=${linTex(D)}$이다.`,
      step,
      `따라서 $P$가 나타내는 수는 $${linTex(P)}$이고 $a+b=${ans}$이다.`,
    ],
  );
}

const LINE_ROWS: readonly LineRow[] = [
  { form: "in", A: [2, -1], B: [5, 8], u: 1, v: 2 },
  { form: "in", A: [1, -3], B: [9, 5], u: 3, v: 1 },
  { form: "in", A: [3, 2], B: [-3, 17], u: 2, v: 1 },
  { form: "out", A: [2, 1], B: [5, 7], u: 3, v: 1 },
  { form: "out", A: [-2, 3], B: [2, -5], u: 2, v: 1 },
  { form: "out", A: [1, -4], B: [3, 2], u: 2, v: 3 },
];
export const LINE_CATALOG = fixedCatalog(LINE_ROWS, lineFrom);

/** 시험용 */
export const MID_Q_TEST = {
  factFrom,
  primeFrom,
  unitFrom,
  sqFrom,
  expFrom,
  unitPairs,
  seqFrom,
  oneFrom,
  wrongFrom,
  discFrom,
  opsFrom,
  lineFrom,
};

export const GAP2_MID_Q: TypeEntry[] = [
  midGapEntry(
    "중1",
    "소인수분해",
    "M1-148",
    "연속한 자연수의 곱의 소인수 지수 · 서로소인 수의 개수",
    FACT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "소수와 거듭제곱",
    "M1-150",
    "몫과 나머지가 소수인 수 · 곱의 약수의 개수로 두 수 찾기",
    PRIME_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "소인수분해",
    "M1-152",
    "두 단위분수의 합으로 분모 찾기",
    UNIT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "소인수분해",
    "M1-153",
    "곱하거나 나누어 제곱인 수 만들기",
    SQ_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "공약수와 최대공약수",
    "M1-154",
    "배수가 되는 지수의 합 · 공약수의 개수로 가장 작은 수",
    EXP_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차식의 뜻Ⅱ",
    "M1-149",
    "규칙대로 늘어놓은 일차식의 미정계수",
    SEQ_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차방정식의 풀이",
    "M1-151",
    "분수마다 1 을 빼면 같은 식으로 묶이는 방정식",
    ONE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차식의 뜻Ⅱ",
    "M1-155",
    "상수배한 식을 더할 것을 잘못 뺀 계산",
    WRONG_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "문자의 사용과 식의 값",
    "M1-157",
    "한 번 할인과 연속 두 번 할인",
    DISC_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차식의 뜻Ⅱ",
    "M1-158",
    "기호로 정한 두 연산에 다항식 넣기",
    OPS_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차식의 뜻Ⅱ",
    "M1-159",
    "수직선 위 일차식 두 점과 길이의 비",
    LINE_CATALOG.pick,
  ),
];
