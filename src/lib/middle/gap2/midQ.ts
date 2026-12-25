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

/** 난도를 한 단계 낮춘다(«응용» → «기본») */
const basic = (b: Built): Built => ({
  ...b,
  body: { ...b.body, difficulty: "기본" },
});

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
    const triple =
      ps.length === 3 ? Math.floor(N / (ps[0]! * ps[1]! * ps[2]!)) : 0;
    // 보기는 크기로 지워지지 않게 — 소인수가 둘이면 «작은 소인수의 배수만 뺌»(답보다 크다),
    // 셋이면 «세 수 모두의 배수를 빼지 않음»(답 바로 위) (검토 MID11a 라)
    const named: Named[] = [
      { name: core, v: N - single },
      { name: "서로소가 아닌 수의 개수를 답함", v: N - ans },
      ...(ps.length === 3
        ? [
            { name: "겹치는 배수를 한 번 더 뺌", v: N - single - pairSum },
            {
              name: "세 수 모두의 배수를 마지막에 빼지 않음",
              v: N - single + pairSum,
            },
          ]
        : [
            { name: `$${ps[0]}$의 배수만 뺌`, v: N - Math.floor(N / ps[0]!) },
            { name: `$${b}$의 약수의 개수를 뺌`, v: N - divisorCount(b) },
          ]),
    ].filter((x) => x.v > 0);
    const multLines = ps
      .map((p) => `$${p}$의 배수는 $${Math.floor(N / p)}$개`)
      .join(", ");
    const pairLines = pairs
      .map(([p, q]) => `$${p * q}$의 배수는 $${Math.floor(N / (p * q))}$개`)
      .join(", ");
    const singles = ps.map((p) => Math.floor(N / p));
    const pairCounts = pairs.map(([p, q]) => Math.floor(N / (p! * q!)));
    const sumTex = (xs: number[]) =>
      xs.length === 1 ? `${xs[0]}` : `(${xs.join("+")})`;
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
        `따라서 서로소인 수의 개수는 $${N}-${sumTex(singles)}+${sumTex(pairCounts)}${ps.length === 3 ? `-${triple}` : ""}=${ans}$이다.`,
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
    // p³ 까지 있으면 «p² · p³ 의 배수를 두 번씩 더 셈»이 답 바로 위에 선다(크기로 안 지워짐, 검토 MID11a 라)
    ...(parts.length >= 3
      ? [
          {
            name: `$${p}^{2}$ 이상의 거듭제곱의 배수를 두 번씩 더 셈`,
            v: ans + parts.slice(1).reduce((s, x) => s + x.c, 0),
          },
        ]
      : row.form === "zero"
        ? [{ name: "$10$의 배수의 개수만 셈", v: Math.floor(n / 10) }]
        : [{ name: `$${n}\\div${p}$의 몫에 $1$을 더함`, v: parts[0]!.c + 1 }]),
  ];
  const lines = parts.map(
    ({ k, c }) =>
      `$${k === 1 ? p : `${p}^{${k}}`}$의 배수는 $${c}$개이다.${k >= 2 ? ` ${c === 1 ? "이 수는" : "이 수들은"} $${p}$${jo(p, "을", "를")} $${k}$번 이상 가지고 있으므로, 앞에서 센 것에 더하여 ${c === 1 ? "한 번" : "한 번씩"} 더 센다.` : ""}`,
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
  | { form: "div3pairs"; N: number }
  | { form: "div3sums"; S: number };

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
    const rs = [...new Set(ok.map(([, r]) => r))].sort((x, y) => x - y);
    const core = "몫과 나머지가 같은 경우도 셈";
    if (same.length === 0)
      throw new Error("몫과 나머지가 같은 경우가 있어야 핵심 실수가 선다");
    // 상한이 하는 일 — 몫이 같은 줄의 끝까지 세면 답이 달라져야 한다(검토 MID11a 가)
    const upTo = (u: number) => {
      let c = 0;
      for (let n = 1; n <= u; n++) {
        const q = Math.floor(n / k);
        const r = n % k;
        if (isPrime(q) && isPrime(r) && q !== r) c += 1;
      }
      return c;
    };
    const blockEnd = k * Math.floor(U / k) + k - 1;
    if (upTo(blockEnd) === ans) throw new Error("상한이 하는 일이 없다");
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
  // 약수가 3개인 수는 (소수)² — 차 하나만 주면 a = 1 로 끝나 소수로 잘못 알아도 맞는다.
  // 그래서 «짝을 모두 센다(같은 두 수 포함)» · «합이 될 수 있는 값을 모두 더한다»로 묻는다(검토 MID11a 가).
  const primesTo = (m: number) =>
    Array.from({ length: m }, (_, i) => i + 1).filter(isPrime);
  if (row.form === "div3pairs") {
    const { N } = row;
    const sq = primesTo(N).filter((p) => p * p <= N);
    if (sq.length < 2) throw new Error("소수의 제곱이 둘 이상이어야 한다");
    const ans = 2 * sq.length;
    const core = "같은 두 수의 곱 $p\\times p$를 빠뜨림";
    const pr = primesTo(N).length;
    const named: Named[] = [
      { name: core, v: sq.length },
      { name: "약수가 $3$개인 수를 소수로 봄", v: pr },
      { name: "$a$, $b$의 자리를 바꾼 짝도 따로 셈", v: 3 * sq.length },
    ];
    const sqT = sq.map((p) => `$${p * p}$`).join(", ");
    return finish(
      `prime|div3pairs|${N}`,
      `prime-div3pairs|${N}`,
      "div3pairs",
      ans,
      named,
      core,
      `두 자연수 $a$, $b$에 대하여 $a$는 $b$보다 작거나 같고, $a\\times b$는 $${N}$ 이하이며 약수가 $3$개이다. $a$, $b$의 짝은 모두 몇 개인지 구하시오.`,
      [
        DIV3_LINE,
        `$${N}$ 이하인 소수의 제곱은 ${sqT}의 $${sq.length}$개이다.`,
        `$p^{2}$을 두 자연수의 곱 $a\\times b$($a$는 $b$보다 작거나 같다)로 나타내는 방법은 $1\\times p^{2}$과 $p\\times p$의 두 가지이다. $a$와 $b$가 같아도 되므로 $a=b=p$도 센다.`,
        `따라서 짝의 개수는 $${sq.length}\\times2=${ans}$이다.`,
      ],
    );
  }
  const { S } = row;
  const ps = primesTo(S).filter((p) => 1 + p * p <= S);
  if (!ps.some((p) => 1 + p * p === S))
    throw new Error("상한 S 가 값 하나와 같아야 «이하»가 하는 일이 있다");
  const sums = ps.map((p) => 1 + p * p);
  const ans = sums.reduce((s, x) => s + x, 0);
  const core = "약수가 $3$개인 수를 소수로 봄";
  // 소수로 보면 a = 1, b = (소수) — 1 + q ≤ S 인 소수 q 의 합
  const primeSums = primesTo(S)
    .filter((q) => 1 + q <= S)
    .map((q) => 1 + q);
  const named: Named[] = [
    { name: core, v: primeSums.reduce((s, x) => s + x, 0) },
    {
      name: "$a=b=p$인 경우도 넣음",
      v:
        ans +
        primesTo(S)
          .filter((p) => 2 * p <= S)
          .reduce((s, p) => s + 2 * p, 0),
    },
    { name: "합이 상한과 같은 경우를 뺌", v: ans - S },
  ];
  return finish(
    `prime|div3sums|${S}`,
    `prime-div3sums|${S}`,
    "div3sums",
    ans,
    named,
    core,
    `두 자연수 $a$, $b$에 대하여 $a<b$이고, $a\\times b$의 약수는 $3$개이며, $a+b$는 $${S}$ 이하이다. $a+b$의 값이 될 수 있는 수를 모두 더한 값을 구하시오.`,
    [
      DIV3_LINE,
      `$p^{2}$을 두 자연수의 곱으로 나타내는 방법은 $1\\times p^{2}$과 $p\\times p$뿐이고, $a<b$이므로 $a=1$, $b=p^{2}$이다.`,
      `$a+b=1+p^{2}$이 $${S}$ 이하이므로 $p^{2}$은 $${S - 1}$ 이하이고, $p$는 ${ps.map((p) => `$${p}$`).join(", ")}이다. 이때 $a+b$는 ${sums.map((x) => `$${x}$`).join(", ")}이다.`,
      `따라서 구하는 값은 $${sums.join("+")}=${ans}$이다.`,
    ],
  );
}

const DIV3_LINE =
  "약수가 $3$개인 수는 소수 $p$의 제곱인 $p^{2}$뿐이고, 그 약수는 $1$, $p$, $p^{2}$이다. 소수는 약수가 $2$개이므로 해당하지 않는다.";

/** 나머지만 소수이고 몫은 아무 수 */
function countR(k: number, U: number): number {
  let c = 0;
  for (let n = 1; n <= U; n++)
    if (isPrime(n % k) && Math.floor(n / k) >= 1) c += 1;
  return c;
}

const PRIME_ROWS: readonly PrimeRow[] = [
  // 소수인 나머지의 개수(2 · 3 · 4)와 몫의 범위가 갈리는 줄만 — 상한은 마지막 몫의 줄 가운데를 자른다
  { form: "quot", k: 7, U: 37 },
  { form: "quot", k: 4, U: 46 },
  { form: "quot", k: 6, U: 45 },
  { form: "quot", k: 8, U: 60 },
  { form: "div2", d: 6 },
  { form: "div2", d: 12 },
  { form: "div3pairs", N: 100 },
  { form: "div3sums", S: 50 },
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
      // 약수의 개수(6)는 나올 실수가 아니다 — 후보를 확인하지 않고 모두 셈(검토 MID11a 라)
      {
        name: `$a$의 후보 $${n + 1}$부터 $${2 * n - 1}$까지를 확인하지 않고 모두 셈`,
        v: n - 1,
      },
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
        `$a$에 $${tries[0]}$부터 $${tries[tries.length - 1]}$까지 넣어 $\\dfrac{1}{${n}}-\\dfrac{1}{a}$을 약분하였을 때 분자가 $1$이 되는지 본다.`,
        `분자가 $1$이 되는 경우는 ${pairs.map(([a, b]) => `$a=${a}$이면 $b=${b}$`).join(", ")}이다. 두 분모가 모두 $${2 * n}$인 경우는 두 수가 같아 $a<b$를 만족하지 않으므로 세지 않는다.`,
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
    { name: "두 분모의 차를 답함", v: b - a },
    { name: "$b$만 답함", v: b },
    // 두 분모의 곱은 크기로 지워진다 — 분자끼리 · 분모끼리 더한 실수로 바꾼다(검토 MID11a 라)
    {
      name: `$\\dfrac{1}{a}+\\dfrac{1}{b}$을 $\\dfrac{2}{a+b}$로 봄`,
      v: (2 * n) / m,
    },
    { name: "두 분모의 곱을 답함", v: a * b },
  ];
  return finish(
    `unit|${m}|${n}`,
    `unit|${m}/${n}`,
    `m${m}`,
    ans,
    named,
    core,
    `두 자연수 $a$, $b$에 대하여 $a<b$이고 $\\dfrac{1}{a}+\\dfrac{1}{b}=\\dfrac{${m}}{${n}}$일 때, $a+b$의 값을 구하시오.`,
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
    // 약분하지 않고 n 을 den 의 배수로 두면 답이 달라야 «약분»이 하는 일이 있다(검토 MID11a 가)
    let nRaw = 0;
    for (let x = den; x <= 1000000 && !nRaw; x += den)
      if (isSquare((num * x) / den)) nRaw = x;
    if (nRaw === n) throw new Error("약분하지 않아도 같은 n 이 나온다");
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
      `$${row.dec}$에 자연수 $n$을 곱하여 어떤 자연수 $m$의 제곱이 되게 하려고 한다. $n$이 가장 작을 때, $n+m$의 값을 구하시오.`,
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
    const sf = sqFree(c);
    const cands: number[] = [];
    for (let k = 1; sf * k * k <= 216; k++) cands.push(sf * k * k);
    const miss = cands.filter((v) => !list.includes(v));
    // 후보를 확인하지 않아도 맞으면 «나올 수 있는가»가 하는 일이 없다(검토 MID11a 가)
    if (miss.length === 0)
      throw new Error("후보가 모두 나와 확인이 하는 일이 없다");
    const dice = (r: number) => {
      for (let u = 1; u <= 6; u++)
        if (r % u === 0 && r / u >= u && r / u <= 6) return true;
      return false;
    };
    const why = (v: number) => {
      const big = [...factor(v).keys()].filter((q) => q > 5);
      if (big.length)
        return `$${v}=${factorTex(v)}$${jo(v, "은", "는")} 눈에 없는 소인수 $${big[0]}$${jo(big[0]!, "이", "가")} 있어 나올 수 없다`;
      const ds = [6, 5, 4, 3, 2, 1].filter((d) => v % d === 0);
      if (ds.some((d) => dice(v / d)))
        throw new Error(`해설이 거짓이 된다 ${v}`);
      return `$${v}$${jo(v, "은", "는")} 한 눈을 ${ds.map((d) => `$${d}$`).join(", ")}${ro(ds[ds.length - 1]!)} 두면 나머지 두 눈의 곱이 ${ds.map((d) => `$${v / d}$`).join(", ")}이어야 하는데, 이 가운데 두 눈의 곱으로 나오는 수가 없다`;
    };
    const rep = (v: number) => {
      for (let x = 1; x <= 6; x++)
        for (let y = x; y <= 6; y++)
          for (let z = y; z <= 6; z++)
            if (x * y * z === v) return `$${v}=${x}\\times${y}\\times${z}$`;
      return "";
    };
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
        `${factorTex(c) === `${c}` ? `$${c}$${jo(c, "은", "는")} 소수이므로` : `$${c}=${factorTex(c)}$이므로`} $x\\times y\\times z$는 $${sf}\\times(\\text{제곱수})$ 꼴이어야 한다.`,
        `세 눈의 곱은 $216$ 이하이므로 후보는 ${cands.map((v) => `$${v}$`).join(", ")}이다.`,
        `${miss.map(why).join(". ")}.`,
        `나머지는 ${list.map(rep).join(", ")}처럼 세 눈의 곱으로 나온다.`,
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
    // 최소공배수 대신 두 수의 곱에서 시작해도 같은 z 가 나오면 최소공배수가 하는 일이 없다(검토 MID11a 가)
    let t2 = 0;
    for (let t = a * b; !t2; t += a * b) if (isSquare(t)) t2 = t;
    if (t2 === z2) throw new Error("두 수의 곱에서 시작해도 같은 답이 나온다");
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
  // m² 이 N 의 배수 ⇔ m 이 (소인수마다 지수를 반 올림한) mBase 의 배수
  const mBase = [...factor(N)].reduce(
    (s, [p, e]) => s * p ** Math.ceil(e / 2),
    1,
  );
  if (ms[0] !== mBase) throw new Error("가장 작은 m 이 mBase 가 아니다");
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
      `또, $n$이 자연수이려면 $m^{2}$이 $${N}=${factorTex(N)}$의 배수이어야 하므로, $m$은 $${factorTex(mBase)}=${mBase}$의 배수이어야 한다.`,
      `두 조건을 모두 만족하는 $m$은 ${ms.map((m) => `$${m}$`).join(", ")}이고, 이때 $\\dfrac{m}{n}$은 차례로 ${ratios.map((v) => `$${v}$`).join(", ")}이다.`,
      `따라서 구하는 합은 $${ratios.join("+")}=${ans}$이다.`,
    ],
  );
}

const SQ_ROWS: readonly SqRow[] = [
  { form: "dec", dec: "0.48" },
  { form: "dec", dec: "0.72" },
  { form: "dec", dec: "0.96" },
  { form: "dice", c: 3 },
  { form: "dice", c: 10 },
  { form: "dice", c: 15 },
  { form: "two", a: 12, b: 20 },
  // 두 수를 곱해서 시작해도 · 따로 맞춰도 답이 갈리는 짝만(검토 MID11a 의 18 · 24 는 따로 맞춘 값이 답과 같다)
  { form: "two", a: 8, b: 12 },
  { form: "two", a: 18, b: 45 },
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
// k 가 있으면 «서로 다른 소인수가 k 개» — 그 조건이 답을 바꿀 때만 둔다(검토 MID11a 가: 지워도 답이 같던 150 은 조건을 뺌).
type ExpRow =
  | { form: "mult"; N: number; ps: readonly number[] }
  | { form: "common"; N: number; k?: number; c: number };

/** 058 — 최대공약수 후보 g 마다, g 의 배수이고 (gcd 를 지키면) gcd(x, N) = g 이며 서로 다른 소인수가 k 개인 가장 작은 x */
export function expCommonCands(
  N: number,
  k: number | undefined,
  c: number,
  keepGcd = true,
) {
  const out: { g: number; x: number }[] = [];
  for (let g = 1; g <= N; g++) {
    if (N % g !== 0 || divisorCount(g) !== c) continue;
    let x = 0;
    for (let y = g; y < 100000 && !x; y += g)
      if (
        (!keepGcd || gcd(y, N) === g) &&
        (k === undefined || factor(y).size === k)
      )
        x = y;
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
    if (k !== undefined) {
      // 조건이 하는 일 — 소인수 개수 조건을 지우면 답이 달라져야 한다
      const free = Math.min(...expCommonCands(N, undefined, c).map((x) => x.x));
      if (free === ans) throw new Error("소인수 개수 조건을 지워도 답이 같다");
    }
    let mis = 0;
    for (let x = 2; x < 100000 && !mis; x++)
      if ((k === undefined || factor(x).size === k) && divisorCount(x) === c)
        mis = x;
    const loose = Math.min(...expCommonCands(N, k, c, false).map((x) => x.x));
    // 소인수 개수를 정해 두면 x 자신의 약수가 c 개일 수 없을 때가 있다 — 그때 핵심은 «최대공약수가 커지는 것을 놓침»
    const core =
      k !== undefined && !mis
        ? "곱한 소인수가 최대공약수를 키우는 것을 놓침"
        : "공약수의 개수를 $x$의 약수의 개수로 봄";
    const named: Named[] = [
      ...(mis
        ? [{ name: "공약수의 개수를 $x$의 약수의 개수로 봄", v: mis }]
        : []),
      { name: "곱한 소인수가 최대공약수를 키우는 것을 놓침", v: loose },
      {
        name: "$" + N + "$의 약수 중 약수가 " + c + "개인 가장 큰 수를 답함",
        v: Math.max(...cands.map((x) => x.g)),
      },
    ];
    const kHead = k === undefined ? "" : `서로 다른 소인수가 $${k}$개인 `;
    const kTail = k === undefined ? "" : `서로 다른 소인수가 $${k}$개인 `;
    return finish(
      `exp|common|${N}|${k ?? "-"}|${c}`,
      `exp-common|${N}|${k ?? "-"}|${c}`,
      "common",
      ans,
      named,
      core,
      `${kHead}자연수 $x$와 $${N}$의 공약수가 $${c}$개일 때, $x$가 될 수 있는 수 중 가장 작은 수를 구하시오.`,
      [
        `두 수의 공약수는 두 수의 최대공약수의 약수이므로, $x$와 $${N}$의 최대공약수는 약수가 $${c}$개인 수이다. $x$ 자신의 약수가 $${c}$개인 것이 아니다.`,
        `$${N}=${factorTex(N)}$의 약수 가운데 약수가 $${c}$개인 수는 ${cands.map((x) => `$${x.g}$`).join(", ")}이다.`,
        `${cands
          .map((x) =>
            x.x === x.g && k === undefined
              ? `최대공약수가 $${x.g}$이면 $x$는 $${x.g}$의 배수이므로 가장 작은 $x$는 $${x.g}$ 자신이다`
              : `최대공약수가 $${x.g}$이면 $x$는 $${x.g}$의 배수이고 $${N}$${jo(N, "과", "와")}의 최대공약수가 $${x.g}$보다 커지지 않아야 하므로, ${kTail}가장 작은 $x$는 $${x.x}$이다`,
          )
          .join(". ")}.`,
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
      // 소인수의 이름만 다르고 지수의 짜임이 같으면 같은 문항이다(검토 MID11a 막는 흠 — 98 과 45)
      `exp-mult|${ps.length}|${ps
        .map((p) => f.get(p) ?? 0)
        .sort((u, v) => u - v)
        .join(",")}`,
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
  { form: "mult", N: 288, ps: [2, 3, 5] },
  { form: "common", N: 90, k: 3, c: 6 },
  { form: "common", N: 150, c: 6 },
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
// add — 첫째와 넷째 식만 주고, 둘째나 셋째 한 식을 통째로 ax+b 로 둔다(나머지 하나는 □).
// 가운데 식의 계수를 주면 넷째 식을 안 보고 풀려 «더한 횟수 3»의 판단이 사라진다(검토 MID11a 가).
// 처음과 끝의 차를 3 으로도 4 로도 나누어떨어지게 잡아, 간격을 4 로 세어도 정수가 나와 스스로 알아챌 수 없게 한다.
type SeqRow =
  | { form: "add"; p1: number; q1: number; dp: number; dq: number; pos: 2 | 3 }
  | { form: "fib"; p1: number; a: number; b: number; q2: number };

function seqFrom(row: SeqRow): Built {
  if (row.form === "add") {
    const { p1, q1, dp, dq, pos } = row;
    const A = [0, 1, 2, 3].map((i) => [p1 + i * dp, q1 + i * dq]);
    if (A.some(([p, q]) => p === 0 || q === 0))
      throw new Error("넷 모두 x 항과 상수항이 있어야 한다");
    const [a, b] = A[pos - 1]! as [number, number];
    const ans = a + b;
    const [P4, Q4] = A[3]! as [number, number];
    const DP = P4 - p1;
    const DQ = Q4 - q1;
    if (DP % 4 !== 0 || DQ % 4 !== 0)
      throw new Error("간격을 4 로 세어도 정수가 나와야 한다");
    const at = (gaps: number) =>
      p1 + ((pos - 1) * DP) / gaps + q1 + ((pos - 1) * DQ) / gaps;
    const core = "처음과 끝의 차를 식의 개수 $4$로 나눔";
    const named: Named[] = [
      { name: core, v: at(4) },
      { name: "처음과 끝의 차를 $2$로 나눔", v: at(2) },
      { name: "$a$만 답함", v: a },
    ];
    const show = [0, 1, 2, 3].map((i) =>
      i === 0 || i === 3 ? linTex(A[i]!) : i === pos - 1 ? "ax+b" : "\\square",
    );
    const ord = pos === 2 ? "둘째" : "셋째";
    return finish(
      `seq|add|${p1}|${q1}|${dp}|${dq}|${pos}`,
      `seq-add|${dp}|${dq}|${a}|${b}`,
      "add",
      ans,
      named,
      core,
      `다음은 일차식 하나에 같은 일차식을 차례로 더하여 만든 네 일차식을 차례로 늘어놓은 것이다.\n$${show[0]}$, $${show[1]}$, $${show[2]}$, $${show[3]}$\n상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
      [
        `첫째 식에서 넷째 식까지는 같은 식을 $3$번 더하였다. 식은 넷이지만 더한 횟수는 그 사이의 $3$번이다.`,
        `$(${linTex(A[3]!)})-(${linTex(A[0]!)})=${linTex([DP, DQ])}$이므로 한 번 더한 식은 $${linTex([dp, dq])}$이다.`,
        `${ord} 식은 첫째 식에 이 식을 $${pos - 1}$번 더한 $${linTex(A[pos - 1]!)}$이므로 $a=${a}$, $b=${b}$이다.`,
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
  // 넷째 식을 «첫째 두 번 + 둘째 한 번»으로 거꾸로 세어도 a+b 가 같으면 a+b 가 실수를 가린다(검토 MID11a 가)
  const swapB = A4[0]! - 2 * p1;
  const swapA = (A4[1]! - q2) / 2;
  if (near(swapA + swapB, ans))
    throw new Error("첫째 · 둘째를 바꿔 세어도 a+b 가 같다");
  named.push({
    name: "넷째 식을 첫째 식 두 번과 둘째 식 한 번의 합으로 봄",
    v: swapA + swapB,
  });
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
  { form: "add", p1: 1, q1: 9, dp: 4, dq: -8, pos: 2 },
  { form: "add", p1: 2, q1: -7, dp: 8, dq: 4, pos: 3 },
  { form: "add", p1: -5, q1: 3, dp: 4, dq: 4, pos: 2 },
  { form: "add", p1: 6, q1: -11, dp: -4, dq: 8, pos: 3 },
  { form: "fib", p1: 2, a: 5, b: 4, q2: -1 },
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
      `우변의 $${rhs}$${josa(numFinal(Math.abs(rhs)), "은", "는")} 좌변의 분수 $${k}$개에 $${unit > 0 ? "1" : "-1"}$을 하나씩 나누어 준 $${ss.map((v) => (v * unit > 0 ? "1" : "(-1)")).join("+")}$이다.${posAll ? "" : " 앞의 부호가 $-$인 분수에는 $-1$을 준다."} 그래서 ${form === "minus" ? `양변에서 $${rhs}$${josa(numFinal(Math.abs(rhs)), "을", "를")} 빼면` : `양변에 $${-rhs}$${josa(numFinal(Math.abs(rhs)), "을", "를")} 더하면`} 분수마다 $1$을 ${verb} 것과 같고, 우변은 $0$이 된다.`,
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
    // 한 가게의 연속 할인만 — 두 가게를 견주는 cmp 보다 한 단계 짧아 «기본»(검토 MID11a 마)
    return basic(
      finish(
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
      ),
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
    `정가가 $a$원인 같은 물건을 가 가게는 $${a}\\%$ 할인하여 팔고, 나 가게는 $${b}\\%$ 할인한 가격에서 다시 $${c}\\%$ 할인하여 판다. 두 가게의 판매 가격의 차는 정가의 몇 $\\%$인지 구하시오.`,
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
  /** s(A)+t(B) — 1 · −1 은 숫자를 안 쓴다. 항이 하나뿐인 양의 식에 ±1 을 곱할 때는 괄호를 안 쓴다(검토 MID11a 다 77) */
  const terms = (A: V2) => A.filter((v) => v !== 0).length;
  const part = (s: number, A: V2, first: boolean) => {
    const bare =
      Math.abs(s) === 1 && terms(A) === 1 && A.find((v) => v !== 0)! > 0;
    const sign = s < 0 ? "-" : first ? "" : "+";
    const k = Math.abs(s) === 1 ? "" : Math.abs(s);
    return bare
      ? `${sign}${linTex(A, vars)}`
      : `${sign}${k}(${linTex(A, vars)})`;
  };
  const two = (s: number, A: V2, t: number, B: V2) =>
    `${part(s, A, true)}${part(t, B, false)}`;
  /** 음수를 두 항짜리 식에 곱하는 줄에만 붙인다 */
  const negNote = (s: number, A: V2, t: number, B: V2) =>
    (s < 0 && terms(A) === 2) || (t < 0 && terms(B) === 2)
      ? " 음수를 곱할 때는 괄호 안의 두 항의 부호를 모두 바꾼다."
      : "";
  const innerArgs: [number, V2, number, V2] =
    form === "left" ? [m, P, n, Q] : [p, Q, q, R];
  const outerArgs: [number, V2, number, V2] =
    form === "left" ? [p, inner, q, R] : [m, P, n, inner];
  const innerDef = two(...innerArgs);
  const outerDef = two(...outerArgs);
  return finish(
    `ops|${form}|${m},${n},${p},${q}|${P}|${Q}|${R}`,
    `ops|${form}|${m},${n},${p},${q}|${P}|${Q}|${R}`,
    form,
    ans,
    named,
    core,
    `두 다항식 $A$, $B$에 대하여 $A\\ast B=${opTex(m, n)}$, $A\\star B=${opTex(p, q)}$라 하자. $P=${linTex(P, vars)}$, $Q=${linTex(Q, vars)}$, $R=${linTex(R, vars)}$일 때, $${expr}$을 계산하면 $ax+by$이다. 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    [
      `괄호 안을 먼저 계산한다. $${innerTex}=${innerDef}=${linTex(inner, vars)}$이다.${negNote(...innerArgs)}`,
      `${form === "left" ? `$(P\\ast Q)\\star R` : `$P\\ast (Q\\star R)`}=${outerDef}=${linTex(res, vars)}$이다.${negNote(...outerArgs)}`,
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
      (() => {
        const base = form === "in" ? A : B;
        const add: V2 = [P[0] - base[0], P[1] - base[1]];
        return `따라서 $P$가 나타내는 수는 $(${linTex(base)})+(${linTex(add)})=${linTex(P)}$이고 $a+b=${ans}$이다.`;
      })(),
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

// ───────────────────────── M1-156 항등식 ─────────────────────────

/**
 * blank — (p1x+q1)/d1 − (p2x+q2)/d2 + □ = (우변) 이 항등식, □ = ux+w.
 * coef — a(x+p)+q = cx+b 가 항등식 → a, b → 방정식 ax+b = k(x−1) 의 해가 x=h 일 때 k.
 * (은행 «항등식이 되는 조건» · 교과서 Q01 은 두 상수를 맞대는 데서 끝난다 — 여기는 빈칸의 식을 통분해 찾거나,
 *  맞댄 상수를 다른 방정식에 넣는 데까지 간다.)
 */
type IdRow =
  | {
      form: "blank";
      f1: readonly [number, number, number];
      f2: readonly [number, number, number];
      box: V2;
    }
  | { form: "coef"; c: number; p: number; q: number; h: number };

function idFrom(row: IdRow): Built {
  if (row.form === "blank") {
    const [p1, q1, d1] = row.f1;
    const [p2, q2, d2] = row.f2;
    const L = (d1 * d2) / gcd(d1, d2);
    const rest = [(L / d1) * p1 - (L / d2) * p2, (L / d1) * q1 - (L / d2) * q2];
    const [u, w] = row.box;
    const rhs = [rest[0]! + L * u, rest[1]! + L * w];
    if (rhs.some((v) => v === 0) || rest.some((v) => v === 0))
      throw new Error("통분한 식에 두 항이 있어야 한다");
    // a+b 를 물으면 x=1 을 넣는 것만으로 답이 나와 통분이 하는 일이 없다(MID12a) — ab 를 묻는다
    const ans = u * w;
    const core = "분모를 없앨 때 빈칸의 식에 최소공배수를 곱하지 않음";
    const slipRest = [rest[0]!, (L / d1) * q1 + (L / d2) * q2];
    const named: Named[] = [
      { name: core, v: L * u * L * w },
      {
        name: "빼는 분수의 분자 둘째 항의 부호를 바꾸지 않음",
        v: (((rhs[0]! - slipRest[0]!) / L) * (rhs[1]! - slipRest[1]!)) / L,
      },
      { name: "$a+b$의 값을 답함", v: u + w },
    ];
    const f = (p: number, q: number, d: number) =>
      `\\dfrac{${linTex([p, q])}}{${d}}`;
    const lhs = `${f(p1, q1, d1)}-${f(p2, q2, d2)}+\\square`;
    return finish(
      `id|blank|${row.f1}|${row.f2}|${row.box}`,
      `id-blank|${row.f1}|${row.f2}|${row.box}`,
      "blank",
      ans,
      named,
      core,
      `등식 $${lhs}=${f(rhs[0]!, rhs[1]!, L)}$이 $x$에 대한 항등식일 때, $\\square$ 안에 알맞은 식을 $ax+b$라 하자. 상수 $a$, $b$에 대하여 $ab$의 값을 구하시오.`,
      [
        `항등식이므로 $\\square$는 우변에서 나머지 좌변을 뺀 식과 같다.`,
        `나머지 좌변을 통분하면 $${f(p1, q1, d1)}-${f(p2, q2, d2)}=\\dfrac{${L / d1 === 1 ? "" : L / d1}(${linTex([p1, q1])})-${L / d2 === 1 ? "" : L / d2}(${linTex([p2, q2])})}{${L}}=${f(rest[0]!, rest[1]!, L)}$이다. 빼는 분수는 분자 전체를 뺀다.`,
        `$\\square=${f(rhs[0]!, rhs[1]!, L)}-${f(rest[0]!, rest[1]!, L)}=${f(L * u, L * w, L)}=${linTex([u, w])}$이다.`,
        `따라서 $a=${u}$, $b=${w}$이고 $ab=${u < 0 ? `(${u})` : u}\\times${w < 0 ? `(${w})` : w}=${ans}$이다.`,
      ],
    );
  }
  const { c, p, q, h } = row;
  const a = c;
  const b = c * p + q;
  const kOf = (bb: number) => (a * h + bb) / (h - 1);
  const ans = kOf(b);
  if (!Number.isInteger(ans) || ans === 0)
    throw new Error("k 가 0 아닌 정수가 아니다");
  if (b === 0) throw new Error("b 가 0");
  const core = "상수항을 견줄 때 괄호 안의 수에 곱한 값을 빠뜨림";
  const named: Named[] = [
    { name: core, v: kOf(q) },
    { name: "해를 넣을 때 우변의 $-1$을 빠뜨림", v: (a * h + b) / h },
    { name: "$b$의 값을 답함", v: b },
  ];
  const inner = `x${p < 0 ? "" : "+"}${p}`;
  const pa = `${p === 1 ? "+" : p === -1 ? "-" : p < 0 ? p : `+${p}`}a`;
  const qs = `${q < 0 ? "" : "+"}${q}`;
  const kLine =
    h - 1 === 1
      ? `$k=${a * h + b}$이다`
      : `$${a * h + b}=${h - 1}k$이므로 $k=${ans}$이다`;
  return finish(
    `id|coef|${c}|${p}|${q}|${h}`,
    `id-coef|${c}|${p}|${q}|${h}`,
    "coef",
    ans,
    named,
    core,
    `등식 $a(${inner})${q < 0 ? "" : "+"}${q}=${linTex([c, 0])}+b$가 $x$에 대한 항등식이다. $x$에 대한 일차방정식 $ax+b=k(x-1)$의 해가 $x=${h}$일 때, 상수 $k$의 값을 구하시오.`,
    [
      `좌변을 정리하면 $ax${pa}${qs}$이다. 항등식이므로 $x$의 계수와 상수항이 각각 같다.`,
      `$x$의 계수에서 $a=${c}$, 상수항에서 $b=${p === 1 ? "" : `${p}\\times`}${c < 0 ? `(${c})` : c}${qs}=${b}$이다.`,
      `방정식 $${linTex([a, b])}=k(x-1)$에 $x=${h}$${jo(h, "을", "를")} 넣으면 ${kLine}.`,
    ],
  );
}

const ID_ROWS: readonly IdRow[] = [
  { form: "blank", f1: [1, -1, 2], f2: [2, 1, 3], box: [2, -1] },
  { form: "blank", f1: [3, 1, 4], f2: [1, -2, 6], box: [-1, 3] },
  { form: "blank", f1: [2, 3, 3], f2: [1, -1, 2], box: [3, 2] },
  { form: "blank", f1: [5, -2, 6], f2: [3, 1, 4], box: [1, 4] },
  { form: "coef", c: 2, p: 1, q: 1, h: 2 },
  { form: "coef", c: 2, p: 2, q: 3, h: 4 },
  { form: "coef", c: 3, p: -3, q: 5, h: 2 },
];
export const ID_CATALOG = fixedCatalog(ID_ROWS, idFrom);

// ───────────────────────── M1-160 두 종류를 덜어 내는 저울 ─────────────────────────

/**
 * one — 왼쪽 큰 공 a · 작은 공 b, 오른쪽 큰 공 c · 작은 공 d · 추 W g. 작은 공이 s g 일 때 큰 공은 몇 g.
 * two — 저울 하나에서 큰 공 p = 작은 공 q, 다른 저울에서 큰 공 m + 작은 공 n = W g. 작은 공은 몇 g.
 */
type ScaleRow =
  | {
      form: "one";
      a: number;
      b: number;
      c: number;
      d: number;
      W: number;
      s: number;
    }
  | { form: "two"; p: number; q: number; m: number; n: number; W: number };

function scaleFrom(row: ScaleRow): Built {
  if (row.form === "one") {
    const { a, b, c, d, W, s } = row;
    if (!(a > c && d > b)) throw new Error("양쪽에서 덜어 낼 수 있어야 한다");
    const ans = ((d - b) * s + W) / (a - c);
    if (!Number.isInteger(ans)) throw new Error("큰 공의 무게가 정수가 아니다");
    const core = "작은 공을 한쪽 접시에서만 덜어 냄";
    const named: Named[] = [
      { name: core, v: (d * s + W) / (a - c) },
      { name: "큰 공을 한쪽 접시에서만 덜어 냄", v: ((d - b) * s + W) / a },
      { name: "덜어 낸 뒤 남은 무게를 그대로 답함", v: (d - b) * s + W },
    ];
    return finish(
      `scale|one|${a},${b},${c},${d}|${W}|${s}`,
      `scale-one|${a},${b},${c},${d}|${W}|${s}`,
      "one",
      ans,
      named,
      core,
      `양팔 저울의 왼쪽 접시에 무게가 같은 큰 공 $${a}$개와 무게가 같은 작은 공 $${b}$개를, 오른쪽 접시에 큰 공 $${c}$개와 작은 공 $${d}$개와 $${W}\\,\\mathrm{g}$짜리 추 한 개를 올렸더니 저울이 평형을 이루었다. 작은 공 한 개의 무게가 $${s}\\,\\mathrm{g}$일 때, 큰 공 한 개의 무게는 몇 $\\mathrm{g}$인지 구하시오.`,
      [
        `양쪽 접시에서 작은 공을 $${b}$개씩 덜어 내도 평형이다. 오른쪽에는 작은 공이 $${d - b}$개 남는다.`,
        `양쪽 접시에서 큰 공을 $${c}$개씩 덜어 내도 평형이다. 왼쪽에는 큰 공이 $${a - c}$개 남는다.`,
        `따라서 큰 공 $${a - c}$개의 무게는 $${s}\\times${d - b}+${W}=${(d - b) * s + W}\\,(\\mathrm{g})$이고, 큰 공 한 개는 $${(d - b) * s + W}\\div${a - c}=${ans}\\,(\\mathrm{g})$이다.`,
      ],
    );
  }
  const { p, q, m, n, W } = row;
  // 큰 공이 작은 공보다 가벼우면 읽는 학생이 제 풀이를 의심한다(MID12a)
  if (q <= p) throw new Error("큰 공이 작은 공보다 무거워야 한다");
  // 큰 공 1 개 = 작은 공 q/p 개 — m 개는 작은 공 mq/p 개
  if ((m * q) % p !== 0)
    throw new Error("큰 공을 작은 공으로 바꾼 수가 자연수가 아니다");
  const smalls = (m * q) / p + n;
  const ans = W / smalls;
  if (!Number.isInteger(ans)) throw new Error("작은 공의 무게가 정수가 아니다");
  const core = "큰 공 한 개를 작은 공 $" + q + "$개로 봄";
  const named: Named[] = [
    { name: core, v: W / (m * q + n) },
    { name: "작은 공의 개수로만 나눔", v: W / n },
    { name: "큰 공의 무게를 답함", v: (ans * q) / p },
  ];
  return finish(
    `scale|two|${p},${q}|${m},${n}|${W}`,
    `scale-two|${p},${q}|${m},${n}|${W}`,
    "two",
    ans,
    named,
    core,
    `양팔 저울의 한쪽 접시에 무게가 같은 큰 공 $${p}$개를, 다른 쪽 접시에 무게가 같은 작은 공 $${q}$개를 올렸더니 평형을 이루었다. 또, 큰 공 $${m}$개와 작은 공 $${n}$개의 무게의 합은 $${W}\\,\\mathrm{g}$이다. 작은 공 한 개의 무게는 몇 $\\mathrm{g}$인지 구하시오.`,
    [
      `큰 공 $${p}$개의 무게는 작은 공 $${q}$개의 무게와 같다.`,
      `큰 공 $${m}$개는 큰 공 $${p}$개의 $${fracTex(m, p)}$배이므로 작은 공 $${q}\\times${fracTex(m, p)}=${(m * q) / p}$개의 무게와 같다.`,
      `그러므로 작은 공 $${(m * q) / p}+${n}=${smalls}$개의 무게가 $${W}\\,\\mathrm{g}$이고, 작은 공 한 개는 $${W}\\div${smalls}=${ans}\\,(\\mathrm{g})$이다.`,
    ],
  );
}

const SCALE_ROWS: readonly ScaleRow[] = [
  { form: "one", a: 5, b: 2, c: 2, d: 6, W: 30, s: 15 },
  { form: "one", a: 4, b: 3, c: 1, d: 8, W: 60, s: 12 },
  { form: "one", a: 6, b: 1, c: 2, d: 4, W: 40, s: 20 },
  { form: "two", p: 2, q: 3, m: 4, n: 5, W: 220 },
  { form: "two", p: 3, q: 5, m: 6, n: 2, W: 300 },
  { form: "two", p: 3, q: 4, m: 6, n: 2, W: 150 },
];
export const SCALE_CATALOG = fixedCatalog(SCALE_ROWS, scaleFrom);

// ───────────────────────── M1-162 서로의 높이 차를 한 기준으로 ─────────────────────────

/**
 * rels — [x, y, d] : x 는 y 보다 d 만큼 높다(d<0 이면 |d| 만큼 낮다). 다섯 건물 A ~ E.
 * gap — 가장 높은 것과 가장 낮은 것의 차 · pair — 지정한 두 건물의 차(앞이 몇 m 높은가).
 * (036 증감량 → 첫날은 은행 «덧셈과 뺄셈의 활용 ⑴» 을 거꾸로 셈할 뿐이라 안 만든다.)
 */
type RelHRow = {
  form: "gap" | "pair";
  rels: readonly (readonly [string, string, number])[];
  ask?: readonly [string, string];
};

/** 높이를 하나씩 정한 차례 — [정한 건물, 이미 아는 높이, 더한 수, 정한 높이] */
type HStep = readonly [string, number, number, number];
function heightsOf(
  rels: RelHRow["rels"],
  flipFirstLow = false,
  steps: HStep[] = [],
) {
  const h = new Map<string, number>([[rels[0]![1], 0]]);
  let flipped = false;
  for (let guard = 0; guard < 10; guard++)
    for (const [x, y, d0] of rels) {
      let d = d0;
      if (flipFirstLow && !flipped && d0 < 0 && !h.has(x) && h.has(y)) {
        d = -d0;
        flipped = true;
      }
      if (h.has(y) && !h.has(x)) {
        h.set(x, h.get(y)! + d);
        steps.push([x, h.get(y)!, d, h.get(x)!]);
      } else if (h.has(x) && !h.has(y)) {
        h.set(y, h.get(x)! - d);
        steps.push([y, h.get(x)!, -d, h.get(y)!]);
      }
    }
  return h;
}

/** 관계 하나를 지웠을 때 두 건물이 아직 이어지는가 */
function linkedWithout(
  rels: RelHRow["rels"],
  drop: number,
  [p, q]: readonly [string, string],
) {
  const seen = new Set([p]);
  for (let guard = 0; guard < 10; guard++)
    rels.forEach(([x, y], i) => {
      if (i === drop) return;
      if (seen.has(x)) seen.add(y);
      if (seen.has(y)) seen.add(x);
    });
  return seen.has(q);
}

function relHFrom(row: RelHRow): Built {
  const { form, rels } = row;
  const steps: HStep[] = [];
  const h = heightsOf(rels, false, steps);
  if (h.size !== 5) throw new Error("다섯 건물이 모두 이어져야 한다");
  // 묻는 두 건물 사이를 잇지 않는 관계는 하는 일이 없다(MID12a — 19)
  if (form === "pair")
    rels.forEach((_, i) => {
      if (linkedWithout(rels, i, row.ask!))
        throw new Error(`관계 ${i + 1} 을 지워도 답이 같다`);
    });
  const vals = [...h.values()];
  if (new Set(vals).size !== 5) throw new Error("높이가 같은 건물이 있다");
  const valOf = (hh: Map<string, number>) =>
    form === "gap"
      ? Math.max(...hh.values()) - Math.min(...hh.values())
      : hh.get(row.ask![0])! - hh.get(row.ask![1])!;
  const ans = valOf(h);
  if (ans <= 0) throw new Error("묻는 차는 양수여야 한다");
  const core = "«낮다»를 «높다»로 읽음";
  const flip = heightsOf(rels, true);
  const named: Named[] = [
    { name: core, v: valOf(flip) },
    ...(form === "gap"
      ? [
          {
            name: "처음 나온 건물과 마지막에 나온 건물의 차를 답함",
            v: Math.abs(
              h.get(rels[0]![0])! - h.get(rels[rels.length - 1]![0])!,
            ),
          },
        ]
      : [
          {
            name: "두 건물이 직접 나온 조건의 수만 더함",
            v: Math.abs(
              rels
                .filter(
                  ([x, y]) => row.ask!.includes(x) || row.ask!.includes(y),
                )
                .reduce((s, r) => s + r[2], 0),
            ),
          },
        ]),
  ];
  const say = ([x, y, d]: readonly [string, string, number]) =>
    `$${x}$는 $${y}$보다 $${Math.abs(d)}\\,\\mathrm{m}$ ${d > 0 ? "높다" : "낮다"}`;
  const base = rels[0]![1];
  const order = [...h.entries()].sort((u, v) => v[1] - u[1]);
  const ask =
    form === "gap"
      ? "가장 높은 건물과 가장 낮은 건물의 높이의 차는 몇 $\\mathrm{m}$인지 구하시오."
      : `건물 $${row.ask![0]}$는 건물 $${row.ask![1]}$보다 몇 $\\mathrm{m}$ 높은지 구하시오.`;
  const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);
  return finish(
    `relh|${form}|${rels.map((r) => r.join("")).join(",")}|${row.ask?.join("") ?? ""}`,
    `relh|${form}|${rels.map((r) => r.join("")).join(",")}|${row.ask?.join("") ?? ""}`,
    form,
    ans,
    named,
    core,
    `다섯 건물 $A$, $B$, $C$, $D$, $E$의 높이에 대하여 다음을 알고 있다.\n${rels.map((r) => `${say(r)}.`).join("\n")}\n${ask}`,
    [
      `건물 $${base}$의 높이를 기준 $0$으로 하고, 다른 건물의 높이를 기준보다 높으면 $+$, 낮으면 $-$로 나타낸다.`,
      `${steps
        .map(
          ([k, from, d, v]) =>
            `$${k}$: $${from === 0 ? "0" : `(${signed(from)})`}${d > 0 ? "+" : "-"}${Math.abs(d)}=${v === 0 ? "0" : signed(v)}$`,
        )
        .join(", ")}이다.`,
      `정리하면 ${order.map(([k, v]) => `$${k}$: $${k === base ? "0" : signed(v)}$`).join(", ")}이다.`,
      form === "gap"
        ? `가장 높은 것은 $${order[0]![0]}$, 가장 낮은 것은 $${order[4]![0]}$이므로 차는 $(${signed(order[0]![1])})-(${order[4]![1]})=${ans}\\,(\\mathrm{m})$이다.`
        : `따라서 $(${signed(h.get(row.ask![0])!)})-(${signed(h.get(row.ask![1])!)})=${ans}$이므로 $${row.ask![0]}$는 $${row.ask![1]}$보다 $${ans}\\,\\mathrm{m}$ 높다.`,
    ],
  );
}

const RELH_ROWS: readonly RelHRow[] = [
  {
    form: "gap",
    rels: [
      ["A", "B", 3],
      ["C", "A", -5],
      ["D", "C", 4],
      ["E", "B", -4],
    ],
  },
  {
    form: "gap",
    rels: [
      ["B", "D", -6],
      ["A", "B", 4],
      ["E", "D", 3],
      ["C", "E", -8],
    ],
  },
  {
    form: "gap",
    rels: [
      ["C", "A", 7],
      ["B", "C", -3],
      ["D", "A", -2],
      ["E", "B", -8],
    ],
  },
  {
    form: "pair",
    rels: [
      ["A", "C", -4],
      ["B", "A", 6],
      ["D", "B", -3],
      ["E", "C", 5],
    ],
    ask: ["E", "D"],
  },
  {
    form: "pair",
    rels: [
      ["E", "A", 5],
      ["B", "E", -7],
      ["C", "B", 3],
      ["D", "A", -6],
    ],
    ask: ["C", "D"],
  },
  {
    form: "pair",
    rels: [
      ["B", "C", 8],
      ["D", "B", -5],
      ["A", "D", -2],
      ["E", "C", -2],
    ],
    ask: ["A", "E"],
  },
];
export const RELH_CATALOG = fixedCatalog(RELH_ROWS, relHFrom);

// ───────────────────────── M1-163 중간에 되돌아온 뒤 다시 다녀온 시간 ─────────────────────────

/**
 * part — 전체 거리의 num/den 만큼 간 지점에서 되돌아옴(되돌아온 길도 x 에 비례).
 * km — 정해진 km 만큼 간 지점에서 되돌아옴(되돌아온 길은 수 — 이항해 우변으로 옮긴다).
 * (은행 «속력이 바뀌는 경우» · «두 구간의 속력이 다른 경우» 는 한 방향으로 가는 길만 나눈다 —
 *  여기는 되돌아온 길을 두 번 세고 머문 시간을 빼는 판단이 더해진다.)
 */
type TripRow = {
  /** 처음 가는 속력 · 되돌아오는 속력(같다) */
  v1: number;
  /** 되돌아선 지점 — 전체 거리의 num/den 또는 km */
  turn: { num: number; den: number } | { km: number };
  /** 집에서 머문 분 · 목적지에서 머문 분 */
  stay1: number;
  stay2: number;
  v2: number;
  v3: number;
  /** 전체 걸린 분 */
  total: number;
};

function tripFrom(row: TripRow): Built {
  const { v1, turn, stay1, stay2, v2, v3, total } = row;
  const mv = total - stay1 - stay2;
  const hm = (m: number) =>
    `${Math.floor(m / 60) ? `$${Math.floor(m / 60)}$시간` : ""}${m % 60 ? ` $${m % 60}$분` : ""}`.trim();
  const tail = 1 / v2 + 1 / v3;
  const isPart = "num" in turn;
  let ans: number;
  let named: Named[];
  const core = "되돌아온 길을 빼고 간 길만 셈";
  let turnTex: string;
  let lines: string[];
  if (isPart) {
    const { num, den } = turn;
    const f = num / den;
    const per = (2 * f) / v1 + tail;
    ans = mv / 60 / per;
    named = [
      { name: core, v: mv / 60 / (f / v1 + tail) },
      { name: "머문 시간을 빼지 않음", v: total / 60 / per },
      { name: "처음 간 길을 셈하지 않음", v: mv / 60 / tail },
    ];
    const g1 = gcd(2 * num, den * v1);
    const [n1, d1] = [(2 * num) / g1, (den * v1) / g1];
    const firstX = `\\dfrac{${n1 === 1 ? "" : n1}x}{${d1}}`;
    const walked =
      fracTex(2 * num, den) === "1" ? "x" : `${fracTex(2 * num, den)}x`;
    const L = [d1, v2, v3, 60 / gcd(mv, 60)].reduce(
      (l, b) => (l * b) / gcd(l, b),
      1,
    );
    turnTex = `집에서 도서관까지 거리의 $\\dfrac{${num}}{${den}}$만큼 간 지점`;
    lines = [
      `집에서 도서관까지의 거리를 $x\\,\\mathrm{km}$라 하자. 처음에는 $\\dfrac{${num}}{${den}}x\\,\\mathrm{km}$를 갔다가 같은 거리를 되돌아왔으므로 시속 $${v1}\\,\\mathrm{km}$로 $${walked}\\,\\mathrm{km}$를 걸었다.`,
      `머문 시간은 모두 $${stay1 + stay2}$분이므로 오가는 데 걸린 시간은 $${total}-${stay1 + stay2}=${mv}$분, 곧 $${fracTex(mv, 60)}$시간이다.`,
      `$${firstX}+\\dfrac{x}{${v2}}+\\dfrac{x}{${v3}}=${fracTex(mv, 60)}$의 양변에 $${L}$${jo(L, "을", "를")} 곱하여 풀면 $x=${Math.round(ans)}$이다.`,
    ];
  } else {
    const { km } = turn;
    const back = (120 * km) / v1; // 되돌아오기까지 걸은 분
    if (!Number.isInteger(back))
      throw new Error("되돌아오기까지의 분이 자연수가 아니다");
    const rest = mv - back;
    ans = rest / 60 / tail;
    named = [
      { name: core, v: (mv - back / 2) / 60 / tail },
      { name: "머문 시간을 빼지 않음", v: (total - back) / 60 / tail },
      { name: "처음 간 길을 셈하지 않음", v: mv / 60 / tail },
    ];
    const L = [v2, v3, 60 / gcd(rest, 60)].reduce(
      (l, b) => (l * b) / gcd(l, b),
      1,
    );
    turnTex = `집에서 $${km}\\,\\mathrm{km}$ 간 지점`;
    lines = [
      `집에서 도서관까지의 거리를 $x\\,\\mathrm{km}$라 하자. 처음에는 $${km}\\,\\mathrm{km}$를 갔다가 같은 거리를 되돌아왔으므로 시속 $${v1}\\,\\mathrm{km}$로 $${2 * km}\\,\\mathrm{km}$를 걸었고, 여기에 $${back}$분이 걸렸다.`,
      `머문 시간은 모두 $${stay1 + stay2}$분이므로 도서관에 다녀오는 데 걸린 시간은 $${total}-${stay1 + stay2}-${back}=${rest}$분, 곧 $${fracTex(rest, 60)}$시간이다.`,
      `$\\dfrac{x}{${v2}}+\\dfrac{x}{${v3}}=${fracTex(rest, 60)}$의 양변에 $${L}$${jo(L, "을", "를")} 곱하여 풀면 $x=${Math.round(ans)}$이다.`,
    ];
  }
  if (!isInt(ans) || ans <= 0) throw new Error("거리가 자연수가 아니다");
  const tag = isPart ? "part" : "km";
  const sig = isPart ? `${turn.num}/${turn.den}` : `${turn.km}km`;
  return finish(
    `trip|${v1}|${sig}|${stay1},${stay2}|${v2},${v3}|${total}`,
    `trip|${tag}|${v1}|${sig}|${stay1},${stay2}|${v2},${v3}|${total}`,
    tag,
    Math.round(ans),
    named,
    core,
    `집에서 도서관을 향해 시속 $${v1}\\,\\mathrm{km}$로 걷다가, ${turnTex}에서 같은 속력으로 집에 되돌아왔다. 집에서 $${stay1}$분 동안 머문 뒤 시속 $${v2}\\,\\mathrm{km}$로 도서관까지 가서 $${stay2}$분 동안 머물고, 시속 $${v3}\\,\\mathrm{km}$로 집에 돌아왔다. 처음 집을 나설 때부터 마지막에 집에 도착할 때까지 ${hm(total)}이 걸렸을 때, 집에서 도서관까지의 거리는 몇 $\\mathrm{km}$인지 구하시오.`,
    [...lines, `따라서 거리는 $${Math.round(ans)}\\,\\mathrm{km}$이다.`],
  );
}

const TRIP_ROWS: readonly TripRow[] = [
  {
    v1: 4,
    turn: { num: 1, den: 3 },
    stay1: 10,
    stay2: 20,
    v2: 6,
    v3: 4,
    total: 100,
  },
  {
    v1: 3,
    turn: { num: 1, den: 4 },
    stay1: 10,
    stay2: 20,
    v2: 8,
    v3: 6,
    total: 195,
  },
  {
    v1: 3,
    turn: { num: 1, den: 2 },
    stay1: 10,
    stay2: 20,
    v2: 6,
    v3: 4,
    total: 165,
  },
  { v1: 4, turn: { km: 1 }, stay1: 10, stay2: 20, v2: 6, v3: 4, total: 160 },
  { v1: 4, turn: { km: 1 }, stay1: 10, stay2: 20, v2: 8, v3: 6, total: 165 },
  { v1: 3, turn: { km: 1 }, stay1: 10, stay2: 20, v2: 6, v3: 3, total: 220 },
];
export const TRIP_CATALOG = fixedCatalog(TRIP_ROWS, tripFrom);

// ───────────────────────── M1-165 일하고 쉬는 주기가 다른 두 사람 ─────────────────────────

type CycleRow = { wa: number; ra: number; wb: number; rb: number; N: number };

function cycleFrom(row: CycleRow): Built {
  const { wa, ra, wb, rb, N } = row;
  const pa = wa + ra;
  const pb = wb + rb;
  const L = (pa * pb) / gcd(pa, pb);
  const works = (d: number, w: number, p: number) => (d - 1) % p < w;
  const both = (from: number, to: number) => {
    let c = 0;
    for (let d = from; d <= to; d++)
      if (works(d, wa, pa) && works(d, wb, pb)) c += 1;
    return c;
  };
  const per = both(1, L);
  const q = Math.floor(N / L);
  const r = N % L;
  if (r === 0) throw new Error("나머지 날이 있어야 핵심 실수가 선다");
  const ans = both(1, N);
  const tail = both(1, r);
  if (tail === 0) throw new Error("나머지 날에 함께 일하는 날이 있어야 한다");
  let restBoth = 0;
  for (let d = 1; d <= N; d++)
    if (!works(d, wa, pa) && !works(d, wb, pb)) restBoth += 1;
  // 남은 날을 다르게 셈해도 맞으면 남은 날을 세는 판단이 하는 일이 없다(MID12a — 26 · 28 · 30)
  const slips = [
    ["남은 날을 한 주기로 셈", per * (q + 1)],
    ["남은 날을 모두 함께 일하는 날로 셈", per * q + r],
    ["비율로 셈", (N * per) / L],
  ] as const;
  for (const [what, v] of slips)
    if (near(v, ans)) throw new Error(`${what} 해도 맞는다`);
  const bothDays = (to: number) =>
    Array.from({ length: to }, (_, i) => i + 1).filter(
      (d) => works(d, wa, pa) && works(d, wb, pb),
    );
  const dayList = (ds: readonly number[]) => ds.map((d) => `$${d}$`).join(", ");
  const core = "주기의 몫만 곱하고 남은 날을 세지 않음";
  const named: Named[] = [
    { name: core, v: per * q },
    { name: "두 사람이 함께 쉬는 날을 셈", v: restBoth },
    { name: "한 주기에 함께 일하는 날을 답함", v: per },
  ];
  const gwa = jo(pa, "과", "와");
  return finish(
    `cycle|${wa},${ra}|${wb},${rb}|${N}`,
    `cycle|${wa},${ra}|${wb},${rb}|${N}`,
    L === pa * pb ? "coprime" : "shared",
    ans,
    named,
    core,
    `갑은 $${wa}$일 동안 일하고 $${ra}$일 동안 쉬기를, 을은 $${wb}$일 동안 일하고 $${rb}$일 동안 쉬기를 되풀이한다. 두 사람이 같은 날 함께 일을 시작하였고, 그날을 $1$일째로 센다. $1$일째부터 $${N}$일째까지 두 사람이 모두 일하는 날은 며칠인지 구하시오.`,
    [
      `갑은 $${pa}$일마다, 을은 $${pb}$일마다 같은 일정을 되풀이하므로 두 사람의 일정은 $${pa}$${gwa} $${pb}$의 최소공배수인 $${L}$일마다 되풀이된다.`,
      `갑은 $${pa}$일 가운데 처음 $${wa}$일, 을은 $${pb}$일 가운데 처음 $${wb}$일을 일한다. $1$일째부터 $${L}$일째까지 두 사람이 모두 일하는 날은 ${dayList(bothDays(L))}일째의 $${per}$일이다.`,
      `$${N}=${L}\\times${q}+${r}$이므로 $${L}$일씩 $${q}$번 되풀이한 뒤 $${r}$일이 남는다. 남은 $${r}$일은 $1$일째부터 $${r}$일째까지와 같고, 그 가운데 모두 일하는 날은 ${dayList(bothDays(r))}일째의 $${tail}$일이다.`,
      `따라서 구하는 날은 $${per}\\times${q}+${tail}=${ans}$일이다.`,
    ],
  );
}

const CYCLE_ROWS: readonly CycleRow[] = [
  { wa: 3, ra: 1, wb: 4, rb: 2, N: 57 },
  { wa: 5, ra: 2, wb: 3, rb: 1, N: 100 },
  { wa: 4, ra: 2, wb: 6, rb: 3, N: 50 },
  { wa: 2, ra: 1, wb: 3, rb: 2, N: 37 },
  { wa: 6, ra: 2, wb: 4, rb: 2, N: 61 },
];
export const CYCLE_CATALOG = fixedCatalog(CYCLE_ROWS, cycleFrom);

// ───────────────────────── M1-169 물과 소금을 함께 넣어 농도가 몇 배 ─────────────────────────

/** add — 물 w g 과 소금 s g 을 넣음 · evap — 물 w g 을 증발시킨 뒤 소금 s g 을 넣음 */
type SaltRow = {
  form: "add" | "evap";
  B: number;
  w: number;
  s: number;
  k: number;
};

const gTex = (n: number) => `$${n}\\,\\mathrm{g}$`;

function saltFrom(row: SaltRow): Built {
  const { form, B, w, s, k } = row;
  const T = form === "add" ? B + w + s : B - w + s;
  const den = k * T - B;
  if (den <= 0) throw new Error("나중 농도가 서지 않는다");
  const ans = (100 * s) / den;
  if (!isInt(ans) || ans < 1) throw new Error("처음 농도가 자연수가 아니다");
  // 소금은 물에 26 % 남짓까지만 녹는다 — 처음과 나중 모두 25 % 를 넘지 않게(MID12a — 35)
  if (k * ans > 25) throw new Error("나중 농도가 25% 를 넘는다");
  // 물과 소금이 같은 양이면 전체 양의 변화를 안 보아도 맞는다(MID12a — 36)
  if (w === s) throw new Error("물과 소금의 양이 같다");
  if ((ans * B) % 100 !== 0)
    throw new Error("처음 소금의 양이 자연수가 아니다");
  const core = "넣은 소금을 소금물 전체의 양에 더하지 않음";
  const named: Named[] = [
    { name: core, v: (100 * s) / (k * (T - s) - B) },
    {
      name:
        form === "add"
          ? "넣은 물을 소금물 전체의 양에 더하지 않음"
          : "증발시킨 물을 소금물 전체의 양에서 빼지 않음",
      v: (100 * s) / (k * (B + s) - B),
    },
    { name: "처음 소금물에 든 소금의 양을 답함", v: (ans * B) / 100 },
  ];
  const kTex = `$${k}$배`;
  const did =
    form === "add"
      ? `${gTex(B)}에 물 ${gTex(w)}과 소금 ${gTex(s)}을 넣었더니`
      : `${gTex(B)}에서 물 ${gTex(w)}을 증발시킨 뒤 소금 ${gTex(s)}을 넣었더니`;
  const totalTex =
    form === "add" ? `${B}+${w}+${s}=${T}` : `${B}-${w}+${s}=${T}`;
  return finish(
    `salt|${form}|${B}|${w}|${s}|${k}`,
    `salt|${form}|${k}|${ans}`,
    form,
    ans,
    named,
    core,
    `농도를 모르는 소금물 ${did} 처음 소금물 농도의 ${kTex}인 소금물이 되었다. 처음 소금물의 농도는 몇 $\\%$인지 구하시오.`,
    [
      `처음 소금물의 농도를 $x\\%$라 하면 처음 소금물에 든 소금은 $\\dfrac{x}{100}\\times${B}=${fracTex(B, 100)}x$ $(\\mathrm{g})$이다.`,
      `${form === "add" ? "물과 소금을 넣은" : "물을 증발시키고 소금을 넣은"} 뒤 소금은 $\\left(${fracTex(B, 100)}x+${s}\\right)\\,\\mathrm{g}$이고, 소금물은 $${totalTex}$ $(\\mathrm{g})$이다. 넣은 소금도 소금물의 양에 들어간다.`,
      `나중 농도는 $${k}x\\%$이므로 $${fracTex(B, 100)}x+${s}=\\dfrac{${k}x}{100}\\times${T}$이다.`,
      `양변에 $100$을 곱하면 $${B}x+${100 * s}=${k * T}x$이므로 $${den}x=${100 * s}$, $x=${ans}$이다.`,
      `따라서 처음 소금물의 농도는 $${ans}\\%$이다.`,
    ],
  );
}

const SALT_ROWS: readonly SaltRow[] = [
  { form: "add", B: 300, w: 60, s: 40, k: 2 },
  { form: "add", B: 200, w: 150, s: 50, k: 3 },
  { form: "add", B: 200, w: 100, s: 50, k: 2 },
  { form: "evap", B: 600, w: 100, s: 50, k: 2 },
  { form: "evap", B: 400, w: 120, s: 20, k: 3 },
  { form: "evap", B: 700, w: 160, s: 60, k: 2 },
];
export const SALT_CATALOG = fixedCatalog(SALT_ROWS, saltFrom);

// ───────────────────────── M1-173 평행하게 여러 번 자른 직육면체의 겉넓이 ─────────────────────────

/**
 * 가로 a · 세로 b · 높이 c. 밑면(a×b)에 평행하게 자르면 한 번에 2ab 가 는다.
 * times — 겉넓이 합이 처음의 k 배가 되는 횟수 · expr — 밑면에 n 번, 세로 · 높이 면에 m 번 → (An+B) 의 A+B
 */
type CutRow =
  | { form: "times"; a: number; b: number; c: number; k: number }
  | { form: "expr"; a: number; b: number; c: number; m: number };

const cmTex = (n: number) => `$${n}\\,\\mathrm{cm}$`;

function cutFrom(row: CutRow): Built {
  const { a, b, c } = row;
  if (a === b && b === c) throw new Error("정육면체면 치수가 하는 일이 없다");
  const ab = a * b;
  const bc = b * c;
  const S0 = 2 * (ab + bc + c * a);
  const box = `가로 ${cmTex(a)}, 세로 ${cmTex(b)}, 높이 ${cmTex(c)}인 직육면체`;
  const S0Line = `처음 직육면체의 겉넓이는 $2\\times(${a}\\times${b}+${b}\\times${c}+${c}\\times${a})=${S0}$ $(\\mathrm{cm}^{2})$이다.`;
  const oneCut = `밑면에 평행하게 한 번 자를 때마다 가로 ${cmTex(a)}, 세로 ${cmTex(b)}인 단면이 두 조각에 하나씩 생기므로 겉넓이의 합은 $2\\times${a}\\times${b}=${2 * ab}$ $(\\mathrm{cm}^{2})$씩 늘어난다.`;
  if (row.form === "times") {
    const { k } = row;
    const grow = (k - 1) * S0;
    if (grow % (2 * ab) !== 0) throw new Error("자른 횟수가 자연수가 아니다");
    const ans = grow / (2 * ab);
    const core = "한 번 자를 때 단면이 하나만 생긴다고 봄";
    const named: Named[] = [
      { name: core, v: grow / ab },
      { name: "세로와 높이로 된 면의 넓이만큼 는다고 봄", v: grow / (2 * bc) },
      { name: "늘어난 겉넓이를 답함", v: grow },
    ];
    return finish(
      `cut|times|${a},${b},${c}|${k}`,
      `cut-times|${a},${b},${c}|${k}`,
      "times",
      ans,
      named,
      core,
      `${box}를 밑면에 평행하게 여러 번 잘라 여러 개의 직육면체로 나누었다. 나누어진 직육면체들의 겉넓이의 합이 처음 직육면체의 겉넓이의 $${k}$배가 되었을 때, 자른 횟수를 구하시오.`,
      [
        S0Line,
        oneCut,
        `겉넓이의 합이 $${k}$배가 되려면 $${S0}\\times${k - 1}=${grow}$ $(\\mathrm{cm}^{2})$만큼 늘어야 한다.`,
        `늘어나야 하는 넓이를 한 번에 늘어나는 넓이로 나누면 $${grow}\\div${2 * ab}=${ans}$이다.`,
        `따라서 자른 횟수는 $${ans}$번이다.`,
      ],
    );
  }
  const { m } = row;
  const A = 2 * ab;
  const Bc = S0 + 2 * bc * m;
  const ans = A + Bc;
  const core = "한 번 자를 때 단면이 하나만 생긴다고 봄";
  const named: Named[] = [
    { name: core, v: ab + S0 + bc * m },
    {
      name: "나중 자름을 조각마다 따로 셈",
      v: A + 2 * bc * m + Bc,
    },
    { name: "처음 직육면체의 겉넓이를 빠뜨림", v: A + 2 * bc * m },
  ];
  return finish(
    `cut|expr|${a},${b},${c}|${m}`,
    `cut-expr|${a},${b},${c}|${m}`,
    "expr",
    ans,
    named,
    core,
    `${box}를 밑면에 평행하게 $n$번 자른 뒤, 조각들을 그대로 붙여 둔 채 세로와 높이로 된 면에 평행하게 $${m}$번 더 잘랐다. 나누어진 직육면체들의 겉넓이의 합을 $n$을 사용한 식으로 나타내면 $(An+B)\\,\\mathrm{cm}^{2}$이다. 상수 $A$, $B$에 대하여 $A+B$의 값을 구하시오.`,
    [
      S0Line,
      oneCut,
      `세로와 높이로 된 면에 평행하게 한 번 자를 때 여러 조각에 생기는 단면을 모두 합하면 세로 ${cmTex(b)}, 높이 ${cmTex(c)}인 면과 같고, 잘린 양쪽에 하나씩 생기므로 겉넓이의 합은 $2\\times${b}\\times${c}=${2 * bc}$ $(\\mathrm{cm}^{2})$씩 늘어난다. 조각의 수와는 상관없다.`,
      `따라서 겉넓이의 합은 $${S0}+${A}n+${2 * bc}\\times${m}=${A}n+${Bc}$ $(\\mathrm{cm}^{2})$이다.`,
      `$A=${A}$, $B=${Bc}$이므로 $A+B=${ans}$이다.`,
    ],
  );
}

const CUT_ROWS: readonly CutRow[] = [
  { form: "times", a: 4, b: 3, c: 6, k: 3 },
  { form: "times", a: 5, b: 4, c: 10, k: 3 },
  { form: "times", a: 6, b: 3, c: 2, k: 2 },
  { form: "expr", a: 6, b: 4, c: 3, m: 2 },
  { form: "expr", a: 5, b: 4, c: 2, m: 3 },
  { form: "expr", a: 8, b: 5, c: 3, m: 1 },
];
export const CUT_CATALOG = fixedCatalog(CUT_ROWS, cutFrom);

// ───────────────────────── M1-175 두 종류 물건의 과부족을 잇기 ─────────────────────────

/**
 * total — 사과는 a 개씩 담으면 r 개 남고, 귤은 b 개씩 담으면 s 개 모자라며 모두 T 개 → 사과의 수
 * link — 사과의 과부족으로 상자 수를 정하고, 귤(사과보다 d 개 많음)을 b 개씩 담으면 남는 수
 */
type BoxRow =
  | { form: "total"; a: number; b: number; r: number; s: number; n: number }
  | {
      form: "link";
      a1: number;
      r1: number;
      a2: number;
      m1: number;
      d: number;
      b: number;
    };

function boxFrom(row: BoxRow): Built {
  if (row.form === "total") {
    const { a, b, r, s, n } = row;
    if (r >= a || s >= n * b) throw new Error("남거나 모자라는 수가 어색하다");
    const T = a * n + r + (b * n - s);
    const ans = a * n + r;
    const nCore = (T - r - s) / (a + b);
    const core = "모자라는 귤의 수를 더해서 식을 세움";
    const named: Named[] = [
      { name: core, v: a * nCore + r },
      { name: "상자의 수를 답함", v: n },
      { name: "귤의 수를 답함", v: b * n - s },
    ];
    return finish(
      `box|total|${a},${r}|${b},${s}|${n}`,
      `box-total|${a},${r}|${b},${s}|${n}`,
      "total",
      ans,
      named,
      core,
      `사과와 귤을 같은 상자들에 나누어 담으려고 한다. 사과를 한 상자에 $${a}$개씩 담으면 사과가 $${r}$개 남고, 귤을 한 상자에 $${b}$개씩 담으면 귤이 $${s}$개 모자란다. 사과와 귤이 모두 $${T}$개일 때, 사과는 몇 개인지 구하시오.`,
      [
        `상자를 $x$개라 하면 사과는 $(${a}x+${r})$개, 귤은 $(${b}x-${s})$개이다. 귤은 $${s}$개가 모자라므로 $${b}x$개보다 $${s}$개 적다.`,
        `사과와 귤이 모두 $${T}$개이므로 $(${a}x+${r})+(${b}x-${s})=${T}$, $${a + b}x=${T - r + s}$, $x=${n}$이다.`,
        `따라서 사과는 $${a}\\times${n}+${r}=${ans}$(개)이다.`,
      ],
    );
  }
  const { a1, r1, a2, m1, d, b } = row;
  if ((r1 + m1) % (a2 - a1) !== 0) throw new Error("상자 수가 자연수가 아니다");
  const n = (r1 + m1) / (a2 - a1);
  const A = a1 * n + r1;
  const P = A + d;
  const ans = P - b * n;
  if (ans <= 0) throw new Error("귤이 남아야 한다");
  const nCore = Math.abs(m1 - r1) / (a2 - a1);
  const core = "남는 수와 모자라는 수의 차로 상자 수를 구함";
  const named: Named[] = [
    { name: core, v: a1 * nCore + r1 + d - b * nCore },
    { name: "귤의 수를 답함", v: P },
    { name: "사과를 귤처럼 담고 남는 수를 답함", v: A - b * n },
  ].filter((x) => x.name === core || x.v > 0);
  return finish(
    `box|link|${a1},${r1}|${a2},${m1}|${d}|${b}`,
    `box-link|${a1},${r1}|${a2},${m1}|${d}|${b}`,
    "link",
    ans,
    named,
    core,
    `사과를 상자들에 나누어 담는데, 한 상자에 $${a1}$개씩 담으면 사과가 $${r1}$개 남고, $${a2}$개씩 담으면 사과가 $${m1}$개 모자란다. 귤은 사과보다 $${d}$개 많다. 같은 상자들에 귤을 한 상자에 $${b}$개씩 담으면 귤은 몇 개가 남는지 구하시오.`,
    [
      `상자를 $x$개라 하면 사과의 수는 $${a1}x+${r1}$${jo(r1, "과", "와")} $${a2}x-${m1}$${ro(m1)} 같다.`,
      `$${a1}x+${r1}=${a2}x-${m1}$에서 $${a2 - a1}x=${r1 + m1}$, $x=${n}$이다. 남는 $${r1}$개와 모자라는 $${m1}$개를 합한 $${r1 + m1}$개가 상자마다 $${a2 - a1}$개씩 더 담는 데 드는 수이다.`,
      `사과는 $${a1}\\times${n}+${r1}=${A}$(개), 귤은 $${A}+${d}=${P}$(개)이다.`,
      `귤을 $${n}$개의 상자에 $${b}$개씩 담으면 $${b * n}$개가 들어가므로 $${P}-${b * n}=${ans}$(개)가 남는다.`,
    ],
  );
}

const BOX_ROWS: readonly BoxRow[] = [
  { form: "total", a: 4, b: 3, r: 3, s: 7, n: 10 },
  { form: "total", a: 5, b: 2, r: 4, s: 7, n: 9 },
  { form: "total", a: 3, b: 5, r: 2, s: 4, n: 12 },
  { form: "link", a1: 3, r1: 4, a2: 5, m1: 6, d: 7, b: 4 },
  { form: "link", a1: 4, r1: 3, a2: 7, m1: 9, d: 6, b: 5 },
  { form: "link", a1: 2, r1: 3, a2: 5, m1: 9, d: 12, b: 4 },
];
export const BOX_CATALOG = fixedCatalog(BOX_ROWS, boxFrom);

// ───────────────────────── M1-164 시간 단위를 맞춘 반비례 · 정비례와 반비례를 함께 ─────────────────────────

/**
 * rate — 1분에 p L 씩 h 시간 m 분 걸려 채우는 물통을 t 분에 채우려면 1분에 몇 L 더
 * mix — 인쇄기 a 대로 b 쪽에 c 분 → 인쇄기 d 대로 e 쪽에 몇 분
 */
type InvRow =
  | { form: "rate"; p: number; h: number; m: number; t: number }
  | { form: "mix"; a: number; b: number; c: number; d: number; e: number };

const hmTex = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `$${h}$시간` : "", m ? `$${m}$분` : ""].filter(Boolean).join(" ");
};

function invFrom(row: InvRow): Built {
  if (row.form === "rate") {
    const { p, h, m, t } = row;
    const total = 60 * h + m;
    const V = p * total;
    if (V % t !== 0) throw new Error("새 빠르기가 자연수가 아니다");
    const q = V / t;
    const ans = q - p;
    if (ans <= 0) throw new Error("더 빨리 넣어야 한다");
    if (t % 60 === 0 && t / 60 === h && m === 0) throw new Error("시간이 같다");
    const core = "$1$시간을 $100$분으로 봄";
    const named: Named[] = [
      {
        name: core,
        v: (p * (100 * h + m)) / (100 * Math.floor(t / 60) + (t % 60)) - p,
      },
      { name: "새로 넣는 양을 답함", v: q },
      { name: "물통의 들이를 답함", v: V },
    ];
    return finish(
      `inv|rate|${p}|${h}:${m}|${t}`,
      `inv-rate|${p}|${h}:${m}|${t}`,
      "rate",
      ans,
      named,
      core,
      `빈 물통에 $1$분에 $${p}\\,\\mathrm{L}$씩 물을 넣으면 가득 채우는 데 ${hmTex(total)}이 걸린다. 이 물통을 ${hmTex(t)} 만에 가득 채우려면 $1$분에 넣는 물의 양을 처음보다 몇 $\\mathrm{L}$ 늘려야 하는지 구하시오.`,
      [
        `${hmTex(total)}은 $${total}$분이므로 물통의 들이는 $${p}\\times${total}=${V}$ $(\\mathrm{L})$이다.`,
        `$1$분에 넣는 물의 양을 $y\\,\\mathrm{L}$, 가득 채우는 데 걸리는 시간을 $x$분이라 하면 $x\\times y=${V}$이므로 $y=\\dfrac{${V}}{x}$이고, $y$는 $x$에 반비례한다.`,
        `${hmTex(t)}은 $${t}$분이므로 $x=${t}$일 때 $y=\\dfrac{${V}}{${t}}=${q}$이다.`,
        `따라서 $1$분에 넣는 물의 양을 $${q}-${p}=${ans}$ $(\\mathrm{L})$ 늘려야 한다.`,
      ],
    );
  }
  const { a, b, c, d, e } = row;
  // 한 대가 1분에 몇 쪽밖에 못 찍으면 지나치게 느리다(MID12a — 51 · 52 · 54)
  if (b / (a * c) < 5) throw new Error("인쇄기 한 대가 1분에 5쪽도 못 찍는다");
  if ((c * e) % b !== 0) throw new Error("쪽수만 바꾼 시간이 자연수가 아니다");
  const T1 = (c * e) / b;
  if ((T1 * a) % d !== 0) throw new Error("걸리는 시간이 자연수가 아니다");
  const ans = (T1 * a) / d;
  const core = "인쇄기 수에도 정비례한다고 봄";
  const named: Named[] = [
    { name: core, v: (T1 * d) / a },
    { name: "쪽수만 바꾸고 인쇄기 수를 반영하지 않음", v: T1 },
    { name: "인쇄기 수만 바꾸고 쪽수를 반영하지 않음", v: (c * a) / d },
  ];
  return finish(
    `inv|mix|${a},${b},${c}|${d},${e}`,
    `inv-mix|${a},${b},${c}|${d},${e}`,
    "mix",
    ans,
    named,
    core,
    `빠르기가 모두 같은 인쇄기 $${a}$대로 $${b}$쪽을 인쇄하는 데 $${c}$분이 걸린다. 같은 인쇄기 $${d}$대로 $${e}$쪽을 인쇄하는 데 몇 분이 걸리는지 구하시오.`,
    [
      `인쇄기 수가 같으면 걸리는 시간은 쪽수에 정비례하므로, 인쇄기 $${a}$대로 $${e}$쪽을 인쇄하는 데 $${c}\\times\\dfrac{${e}}{${b}}=${T1}$(분)이 걸린다.`,
      `쪽수가 같으면 걸리는 시간은 인쇄기 수에 반비례한다. 인쇄기 수를 $x$대, 걸리는 시간을 $y$분이라 하면 $x\\times y=${a}\\times${T1}=${a * T1}$이다.`,
      `$x=${d}$일 때 $y=\\dfrac{${a * T1}}{${d}}=${ans}$이다.`,
      `따라서 $${ans}$분이 걸린다.`,
    ],
  );
}

const INV_ROWS: readonly InvRow[] = [
  { form: "rate", p: 12, h: 1, m: 40, t: 80 },
  { form: "rate", p: 8, h: 2, m: 15, t: 90 },
  { form: "rate", p: 15, h: 1, m: 20, t: 60 },
  { form: "mix", a: 3, b: 600, c: 20, d: 5, e: 1500 },
  { form: "mix", a: 4, b: 2000, c: 30, d: 6, e: 3600 },
  { form: "mix", a: 2, b: 900, c: 45, d: 3, e: 1200 },
];
export const INV_CATALOG = fixedCatalog(INV_ROWS, invFrom);

// ───────────────────────── M1-174 문자 좌표의 사분면 → 다른 점의 사분면 ─────────────────────────

type F2 = (a: number, b: number) => number;
/**
 * 점 P 의 한 좌표(pw 번째)는 거듭제곱이 든 곱이라 한 문자의 부호만 정한다. 다른 좌표는 두 문자의 차라
 * 크기 관계만 정하고, 나머지 한 문자의 부호는 정해지지 않는다. Q 의 좌표는 정해진 것만으로 부호가 선다.
 */
type QuadRow = {
  form: "even" | "odd";
  P: readonly [F2, F2];
  Ptex: string;
  qP: 1 | 2 | 3 | 4;
  pw: 0 | 1;
  Q: readonly [F2, F2];
  Qtex: string;
  /** 해설 — P 에서 읽는 줄 둘, Q 의 두 좌표 */
  lines: readonly string[];
};

const QSIGN: Record<number, readonly [number, number]> = {
  1: [1, 1],
  2: [-1, 1],
  3: [-1, -1],
  4: [1, -1],
};
const quadOf = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;

function quadFrom(row: QuadRow): Built {
  const [sx, sy] = QSIGN[row.qP]!;
  const pairs: [number, number][] = [];
  for (let a = -9; a <= 9; a++)
    for (let b = -9; b <= 9; b++) if (a && b && a !== b) pairs.push([a, b]);
  const sgn = (v: number) => Math.sign(v);
  const inP = ([a, b]: [number, number]) =>
    sgn(row.P[0](a, b)) === sx && sgn(row.P[1](a, b)) === sy;
  const truth = pairs.filter(inP);
  if (!truth.length) throw new Error("점 P 가 설 수 없다");
  const qs = new Set(
    truth.map(([a, b]) => quadOf(row.Q[0](a, b), row.Q[1](a, b))),
  );
  if (
    qs.size !== 1 ||
    [...truth].some(([a, b]) => !row.Q[0](a, b) || !row.Q[1](a, b))
  )
    throw new Error("점 Q 의 사분면이 하나로 정해지지 않는다");
  const ans = [...qs][0]!;
  // 거듭제곱이 정하는 문자 · 정해지지 않는 문자
  const aS = new Set(truth.map(([a]) => sgn(a)));
  const bS = new Set(truth.map(([, b]) => sgn(b)));
  if (aS.size + bS.size !== 3)
    throw new Error("한 문자의 부호만 정해져야 한다");
  // 핵심 실수 — 제2사분면과 제4사분면에서 두 좌표의 부호를 바꿔 읽음
  // (거듭제곱 · 차의 조건을 둘 다 거꾸로 세운다 — 한쪽만 거꾸로면 Q 가 하나로 서지 않는다)
  if (row.qP !== 2 && row.qP !== 4)
    throw new Error("핵심 실수는 제2 · 제4사분면에서만 선다");
  const slip = pairs.filter(
    ([a, b]) => sgn(row.P[0](a, b)) === -sx && sgn(row.P[1](a, b)) === -sy,
  );
  const sq = new Set(
    slip.map(([a, b]) => quadOf(row.Q[0](a, b), row.Q[1](a, b))),
  );
  if (sq.size !== 1) throw new Error("핵심 실수의 사분면이 하나로 서지 않는다");
  const core = "제$2$사분면과 제$4$사분면에서 두 좌표의 부호를 바꿔 읽음";
  const named: Named[] = [
    { name: core, v: [...sq][0]! },
    { name: "점 $P$의 사분면을 그대로 답함", v: row.qP },
  ];
  // 같은 문항의 열쇠 — 문자 이름을 바꾸거나(a ↔ b) 부호를 뒤집고(a → −a),
  // Q 의 좌표에 − 를 붙인 것까지 같은 문항으로 본다(MID12a — 56 = 57 · 58 = 59).
  const maps: readonly ((a: number, b: number) => [number, number])[] = [
    (a, b) => [a, b],
    (a, b) => [b, a],
    (a, b) => [-a, -b],
    (a, b) => [-b, -a],
  ];
  const prints: string[] = [];
  for (const g of maps)
    for (const fx of [1, -1])
      for (const fy of [1, -1])
        prints.push(
          pairs
            .map(([a, b]) => {
              const [u, v] = g(a, b);
              return `${inP([u, v]) ? 1 : 0}${sgn(row.Q[0](u, v)) * fx}${sgn(row.Q[1](u, v)) * fy}`;
            })
            .join(""),
        );
  const canon = prints.sort()[0]!;
  let hash = 2166136261;
  for (let i = 0; i < canon.length; i++)
    hash = Math.imul(hash ^ canon.charCodeAt(i), 16777619) >>> 0;
  return finish(
    `quad|${row.Ptex}|${row.qP}|${row.Qtex}`,
    `quad|짜임|${hash.toString(16)}`,
    row.form,
    ans,
    named,
    core,
    `$0$이 아닌 두 수 $a$, $b$에 대하여 좌표가 $(${row.Ptex})$인 점 $P$가 제$${row.qP}$사분면 위에 있을 때, 좌표가 $(${row.Qtex})$인 점 $Q$는 제 몇 사분면 위에 있는지 구하시오.`,
    [
      `점 $P$가 제$${row.qP}$사분면 위에 있으므로 $x$좌표는 ${sx > 0 ? "양수" : "음수"}, $y$좌표는 ${sy > 0 ? "양수" : "음수"}이다.`,
      ...row.lines,
      `따라서 점 $Q$는 제$${ans}$사분면 위에 있다.`,
    ],
    `제$${ans}$사분면`,
  );
}

const QUAD_ROWS: readonly QuadRow[] = [
  {
    form: "even",
    P: [(a, b) => a * a * b, (a, b) => a - b],
    Ptex: "a^{2}b,\\,a-b",
    qP: 4,
    pw: 0,
    Q: [(a, b) => a - 2 * b, (a, b) => b * (b - a)],
    Qtex: "a-2b,\\,b(b-a)",
    lines: [
      "$a^{2}$은 양수이므로 $a^{2}b$가 양수이려면 $b$는 양수이다. $a-b$는 음수이므로 $a$는 $b$보다 작고, $a$의 부호는 정해지지 않는다.",
      "$a-2b=(a-b)+(-b)$이고 $a-b$와 $-b$가 모두 음수이므로 $a-2b$는 음수이다.",
      "$b$와 $b-a$가 모두 양수이므로 $b(b-a)$는 양수이다.",
    ],
  },
  {
    form: "even",
    P: [(a, b) => a * b * b, (a, b) => b - a],
    Ptex: "ab^{2},\\,b-a",
    qP: 2,
    pw: 0,
    Q: [(a, b) => b - 2 * a, (a) => a * a * a],
    Qtex: "b-2a,\\,a^{3}",
    lines: [
      "$b^{2}$은 양수이므로 $ab^{2}$이 음수이려면 $a$는 음수이다. $b-a$는 양수이므로 $b$는 $a$보다 크고, $b$의 부호는 정해지지 않는다.",
      "$b-2a=(b-a)+(-a)$이고 $b-a$와 $-a$가 모두 양수이므로 $b-2a$는 양수이다.",
      "$a$가 음수이므로 $a^{3}$은 음수이다.",
    ],
  },
  {
    form: "even",
    P: [(a, b) => a - b, (a, b) => a * a * b],
    Ptex: "a-b,\\,a^{2}b",
    qP: 4,
    pw: 1,
    Q: [(a, b) => a - 2 * b, (a, b) => (a - b) * b * b],
    Qtex: "a-2b,\\,(a-b)b^{2}",
    lines: [
      "$a^{2}$은 양수이므로 $a^{2}b$가 음수이려면 $b$는 음수이다. $a-b$는 양수이므로 $a$는 $b$보다 크고, $a$의 부호는 정해지지 않는다.",
      "$a-2b=(a-b)+(-b)$이고 $a-b$와 $-b$가 모두 양수이므로 $a-2b$는 양수이다.",
      "$a-b$와 $b^{2}$이 모두 양수이므로 $(a-b)b^{2}$은 양수이다.",
    ],
  },
  {
    form: "odd",
    P: [(a) => a * a * a, (a, b) => b - 2 * a],
    Ptex: "a^{3},\\,b-2a",
    qP: 4,
    pw: 0,
    Q: [(a, b) => b - 3 * a, (a, b) => a * a * (b - 2 * a)],
    Qtex: "b-3a,\\,a^{2}(b-2a)",
    lines: [
      "$a^{3}$이 양수이려면 $a$는 양수이다. $b-2a$는 음수이므로 $b$는 $2a$보다 작고, $b$의 부호는 정해지지 않는다.",
      "$b-3a=(b-2a)+(-a)$이고 $b-2a$와 $-a$가 모두 음수이므로 $b-3a$는 음수이다.",
      "$a^{2}$은 양수, $b-2a$는 음수이므로 $a^{2}(b-2a)$는 음수이다.",
    ],
  },
  {
    form: "odd",
    P: [(a, b) => a - b, (_a, b) => b * b * b],
    Ptex: "a-b,\\,b^{3}",
    qP: 4,
    pw: 1,
    Q: [(a, b) => b * (a - b), (a, b) => a - 3 * b],
    Qtex: "b(a-b),\\,a-3b",
    lines: [
      "$b^{3}$이 음수이려면 $b$는 음수이다. $a-b$는 양수이므로 $a$는 $b$보다 크고, $a$의 부호는 정해지지 않는다.",
      "$b$는 음수, $a-b$는 양수이므로 $b(a-b)$는 음수이다.",
      "$a-3b=(a-b)+(-2b)$이고 $a-b$와 $-2b$가 모두 양수이므로 $a-3b$는 양수이다.",
    ],
  },
  {
    form: "odd",
    P: [(a) => -a * a * a, (a, b) => a - b],
    Ptex: "-a^{3},\\,a-b",
    qP: 2,
    pw: 0,
    Q: [(a, b) => 3 * a - 2 * b, (a, b) => -a * b * b],
    Qtex: "3a-2b,\\,-ab^{2}",
    lines: [
      "$-a^{3}$이 음수이려면 $a^{3}$이 양수이므로 $a$는 양수이다. $a-b$는 양수이므로 $b$는 $a$보다 작고, $b$의 부호는 정해지지 않는다.",
      "$3a-2b=a+2(a-b)$이고 $a$와 $a-b$가 모두 양수이므로 $3a-2b$는 양수이다.",
      "$b$는 $0$이 아니므로 $b^{2}$은 양수이고, $a$가 양수이므로 $-ab^{2}$은 음수이다.",
    ],
  },
];
export const QUAD_CATALOG = fixedCatalog(QUAD_ROWS, quadFrom);

// ───────────────────────── M1-167 해가 자연수(정수)가 되는 미정계수 ─────────────────────────

/**
 * pairs — 방정식 ax+p=q 와 비례식 b:c=(y+e):y 의 해가 모두 자연수 → 순서쌍 (a, b) 의 개수
 * neg — ax-m=kx+p 의 해가 정수인 자연수 a 의 합(a-k 는 음수일 수 있다)
 */
type RootRow =
  | { form: "pairs"; p: number; q: number; c: number; e: number }
  | { form: "neg"; k: number; m: number; p: number };

const divisorsOf = (n: number) => {
  const out: number[] = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
  return out;
};
const listM = (xs: readonly number[]) => xs.map((x) => `$${x}$`).join(", ");

function rootFrom(row: RootRow): Built {
  if (row.form === "pairs") {
    const { p, q, c, e } = row;
    const N1 = q - p;
    const ce = c * e;
    const as = divisorsOf(N1);
    const ds = divisorsOf(ce);
    const bs = ds.map((d) => c + d);
    // a<b 를 더해 «b−c 대신 b 를 약수로 봄» 이 답과 갈리게 한다(MID12a — 61 · 62 · 65)
    const countLess = (bb: readonly number[]) =>
      as.map((a) => bb.filter((b) => a < b).length);
    const per = countLess(bs);
    const ans = per.reduce((s, v) => s + v, 0);
    const core = `$b-${c}$ 대신 $b$를 $${ce}$의 약수로 봄`;
    const named: Named[] = [
      { name: core, v: countLess(ds).reduce((s, v) => s + v, 0) },
      { name: "$a<b$ 조건을 빠뜨림", v: as.length * bs.length },
      { name: "$a$의 개수와 $b$의 개수를 더함", v: as.length + bs.length },
    ];
    for (const x of named)
      if (x.v === ans) throw new Error(`${x.name} 해도 맞는다`);
    return finish(
      `root|pairs|${p},${q}|${c},${e}`,
      `root-pairs|${as}|${bs}`,
      "pairs",
      ans,
      named,
      core,
      `자연수 $a$, $b$에 대하여 $x$에 대한 일차방정식 $ax+${p}=${q}$의 해와 $y$에 대한 비례식 $b:${c}=(y+${e}):y$를 만족하는 $y$의 값이 모두 자연수이고 $a<b$일 때, 순서쌍 $(a,\\,b)$의 개수를 구하시오.`,
      [
        `$ax+${p}=${q}$에서 $ax=${N1}$, $x=\\dfrac{${N1}}{a}$이다. $x$가 자연수이려면 $a$는 $${N1}$의 약수이므로 $a$는 ${listM(as)}의 $${as.length}$개이다.`,
        `비례식에서 외항의 곱과 내항의 곱은 같으므로 $by=${c}(y+${e})$, $(b-${c})y=${ce}$이다. $y$가 자연수이려면 $b-${c}$${jo(c, "은", "는")} $${ce}$의 약수이어야 하고, 양수이어야 한다.`,
        `$b-${c}$${jo(c, "은", "는")} ${listM(ds)}이므로 $b$는 ${listM(bs)}의 $${bs.length}$개이다.`,
        `$a<b$인 것만 세면 ${as.map((a, i) => `$a=${a}$일 때 $${per[i]}$개`).join(", ")}이다.`,
        `따라서 순서쌍은 $${per.filter((v) => v > 0).join("+")}=${ans}$(개)이다.`,
      ],
    );
  }
  const { k, m, p } = row;
  const n = m + p;
  const ds = divisorsOf(n);
  const pos = ds.map((d) => k + d);
  const neg = ds.map((d) => k - d).filter((a) => a >= 1);
  if (!neg.length) throw new Error("음수 쪽 약수가 하는 일이 없다");
  const all = [...neg].sort((x, y) => x - y).concat(pos);
  const ans = all.reduce((s, v) => s + v, 0);
  const posSum = pos.reduce((s, v) => s + v, 0);
  const core = "$a-" + k + "$이 음수인 경우를 빠뜨림";
  const named: Named[] = [
    { name: core, v: posSum },
    { name: "$a$의 개수를 답함", v: all.length },
    { name: `$a=${k}$도 넣음`, v: ans + k },
  ];
  return finish(
    `root|neg|${k}|${m}|${p}`,
    `root-neg|${k}|${n}`,
    "neg",
    ans,
    named,
    core,
    `자연수 $a$에 대하여 $x$에 대한 일차방정식 $ax-${m}=${k}x+${p}$의 해가 정수가 되도록 하는 $a$의 값을 모두 더한 값을 구하시오.`,
    [
      `$ax-${k}x=${m}+${p}$이므로 $(a-${k})x=${n}$이다. $a=${k}$이면 좌변이 $0$이 되어 해가 없으므로 $a$는 $${k}$${jo(k, "이", "가")} 아니고, $x=\\dfrac{${n}}{a-${k}}$이다.`,
      `$x$가 정수이려면 $a-${k}$${jo(k, "은", "는")} $${n}$의 약수이거나 그 약수에 $-$를 붙인 수이다. $a-${k}$${jo(k, "은", "는")} 음수일 수도 있다.`,
      `$a-${k}$${jo(k, "이", "가")} ${listM(ds)}이면 $a$는 ${listM(pos)}이다.`,
      `$a-${k}$${jo(k, "이", "가")} ${listM(ds.map((d) => -d))}이면 $a$는 $${k}$보다 작은데, 자연수인 것은 ${listM(neg)}이다.`,
      `따라서 구하는 합은 $${all.join("+")}=${ans}$이다.`,
    ],
  );
}

const ROOT_ROWS: readonly RootRow[] = [
  { form: "pairs", p: 3, q: 15, c: 3, e: 2 },
  { form: "pairs", p: 5, q: 13, c: 2, e: 5 },
  { form: "pairs", p: 4, q: 13, c: 2, e: 6 },
  { form: "neg", k: 4, m: 2, p: 4 },
  { form: "neg", k: 5, m: 3, p: 5 },
  { form: "neg", k: 3, m: 4, p: 6 },
];
export const ROOT_CATALOG = fixedCatalog(ROOT_ROWS, rootFrom);

// ───────────────────────── M1-168 직각으로 꺾으며 늘이는 선분 ─────────────────────────

/**
 * k 단계에서 길이 a+(k-1)d 인 선분을 두 번 그린다.
 * len — N 단계까지 그린 선의 길이의 합 · first — 길이의 합이 처음으로 L 을 넘는 단계
 */
type TurnRow =
  | { form: "len"; a: number; d: number; N: number }
  | { form: "first"; a: number; d: number; L: number };

function turnFrom(row: TurnRow): Built {
  const { a, d } = row;
  const seg = (k: number) => a + (k - 1) * d;
  const upTo = (k: number) => {
    let s = 0;
    for (let i = 1; i <= k; i++) s += 2 * seg(i);
    return s;
  };
  const rule = `점 $\\mathrm{O}$에서 시작하여 길이가 $${a}\\,\\mathrm{cm}$인 선분을 그리고, 그 끝에서 왼쪽으로 직각이 되게 꺾어 같은 길이의 선분을 하나 더 그린다. 이렇게 같은 길이의 선분 두 개를 그리는 것을 $1$단계로 하고, 단계마다 선분의 길이를 $${d}\\,\\mathrm{cm}$씩 늘리며 계속 왼쪽으로 직각이 되게 꺾어 이어 그린다.`;
  const stepLine = `$k$단계에서는 길이가 $${a}+(k-1)\\times${d}$ $(\\mathrm{cm})$인 선분을 두 번 그리므로, 그 단계에서 그리는 선의 길이는 이 길이의 $2$배이다.`;
  if (row.form === "len") {
    const { N } = row;
    const lens = Array.from({ length: N }, (_, i) => seg(i + 1));
    const half = lens.reduce((s, v) => s + v, 0);
    const ans = 2 * half;
    const core = "단계마다 선분을 한 번만 그린다고 봄";
    const named: Named[] = [
      { name: core, v: half },
      { name: `$${N}$단계에서 그린 선의 길이만 답함`, v: 2 * seg(N) },
      { name: "마지막 단계의 선분을 하나만 셈", v: ans - seg(N) },
    ];
    return finish(
      `turn|len|${a},${d}|${N}`,
      `turn-len|${a},${d}|${N}`,
      "len",
      ans,
      named,
      core,
      `${rule} $${N}$단계까지 그린 선의 길이의 합은 몇 $\\mathrm{cm}$인지 구하시오.`,
      [
        stepLine,
        `$1$단계부터 $${N}$단계까지 선분의 길이는 차례로 ${listM(lens)}이고, 그 합은 $${lens.join("+")}=${half}$ $(\\mathrm{cm})$이다.`,
        `선분을 단계마다 두 번씩 그리므로 길이의 합은 $${half}\\times2=${ans}$ $(\\mathrm{cm})$이다.`,
      ],
    );
  }
  const { L } = row;
  let ans = 1;
  while (upTo(ans) <= L) ans += 1;
  for (let k = 1; k <= ans; k++)
    if (upTo(k) === L) throw new Error("«넘는» 과 «이상» 이 갈린다");
  let one = 1;
  while (upTo(one) / 2 <= L) one += 1;
  const core = "합이 넘지 않는 마지막 단계를 답함";
  const named: Named[] = [
    { name: core, v: ans - 1 },
    { name: "단계마다 선분을 한 번만 그린다고 봄", v: one },
  ];
  const sums = Array.from({ length: ans }, (_, i) => upTo(i + 1));
  return finish(
    `turn|first|${a},${d}|${L}`,
    `turn-first|${a},${d}|${L}`,
    "first",
    ans,
    named,
    core,
    `${rule} 그린 선의 길이의 합이 처음으로 $${L}\\,\\mathrm{cm}$를 넘는 것은 몇 단계까지 그렸을 때인지 구하시오.`,
    [
      stepLine,
      `단계마다 그리는 선의 길이는 차례로 ${listM(sums.map((_, i) => 2 * seg(i + 1)))} $(\\mathrm{cm})$이다.`,
      `이것을 차례로 더하면 $1$단계까지 ${sums.map((s, i) => `${i ? `$${i + 1}$단계까지 ` : ""}$${s}$`).join(", ")} $(\\mathrm{cm})$이다.`,
      `$${ans - 1}$단계까지는 $${sums[ans - 2]}\\,\\mathrm{cm}$로 $${L}\\,\\mathrm{cm}$를 넘지 않고, $${ans}$단계까지는 $${sums[ans - 1]}\\,\\mathrm{cm}$로 처음 넘는다.`,
      `따라서 $${ans}$단계까지 그렸을 때이다.`,
    ],
  );
}

const TURN_ROWS: readonly TurnRow[] = [
  { form: "len", a: 2, d: 3, N: 6 },
  { form: "len", a: 3, d: 1, N: 8 },
  { form: "len", a: 1, d: 2, N: 7 },
  { form: "first", a: 2, d: 2, L: 100 },
  { form: "first", a: 3, d: 2, L: 150 },
  { form: "first", a: 1, d: 3, L: 200 },
];
export const TURN_CATALOG = fixedCatalog(TURN_ROWS, turnFrom);

// ───────────────────────── M1-161 서로 다른 수를 골라 만드는 식의 극값 ─────────────────────────

type Rat = readonly [number, number];
/**
 * frame — 네 수 가운데 서로 다른 셋을 a × b² ÷ c 에 넣은 값의 최댓값
 * pair — 다섯 수에서 세 수의 곱의 최댓값 M, 두 수의 몫의 최솟값 m → M − m
 */
type ExtRow = { form: "frame" | "pair"; S: readonly Rat[] };

const rv = (r: Rat) => r[0] / r[1];
const rTex = (r: Rat) => fracTex(r[0], r[1]);
const rPar = (r: Rat) => (r[0] < 0 ? `\\left(${rTex(r)}\\right)` : rTex(r));
/** 값 → TeX(분모 12 이하의 분수까지) */
const vTex = (x: number) => {
  for (let q = 1; q <= 144; q++)
    if (isInt(x * q)) return fracTex(Math.round(x * q), q);
  throw new Error(`분수로 못 적는 값 ${x}`);
};

function extFrom(row: ExtRow): Built {
  const S = row.S;
  const n = S.length;
  const xs = S.map(rv);
  const sTex = S.map((r) => `$${rTex(r)}$`).join(", ");
  const perms: number[][] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++)
        if (i !== j && j !== k && i !== k) perms.push([i, j, k]);
  if (row.form === "frame") {
    if (n !== 4) throw new Error("네 수");
    const f = ([a, b, c]: number[]) => (xs[a!]! * xs[b!]! * xs[b!]!) / xs[c!]!;
    let arg = perms[0]!;
    for (const p of perms) if (f(p) > f(arg) + 1e-9) arg = p;
    const ans = f(arg);
    if (!isInt(ans) || ans <= 0) throw new Error("최댓값이 자연수가 아니다");
    // 풀이의 차례대로 고른 것과 같은가 — b 는 절댓값이 가장 큰 수, c 는 절댓값이 가장 작은 양수, a 는 남은 가장 큰 수
    const byAbs = [...xs.keys()].sort(
      (p, q) => Math.abs(xs[q]!) - Math.abs(xs[p]!),
    );
    const b = byAbs[0]!;
    if (xs[b]! > 0) throw new Error("제곱 자리에 음수가 와야 판단이 선다");
    if (near(Math.abs(xs[byAbs[1]!]!), Math.abs(xs[b]!)))
      throw new Error("절댓값이 가장 큰 수가 둘이다");
    const posRest = [...xs.keys()].filter((i) => i !== b && xs[i]! > 0);
    const c = posRest.reduce((p, q) => (xs[q]! < xs[p]! ? q : p));
    const aCands = posRest.filter((i) => i !== c);
    if (!aCands.length) throw new Error("남은 양수가 없다");
    const a = aCands.reduce((p, q) => (xs[q]! > xs[p]! ? q : p));
    if (!near(f([a, b, c]), ans))
      throw new Error("풀이의 고름과 최댓값이 다르다");
    if (isInt(xs[c]!)) throw new Error("나누는 수가 분수여야 한다");
    // 제곱 자리에 다른 수를 넣은 가장 큰 값 — 해설에서 견준다(MID12a — 73 · 76 · 77)
    let alt: number[] | null = null;
    for (const p of perms)
      if (p[1] !== b && (!alt || f(p) > f(alt) + 1e-9)) alt = p;
    if (!alt || f(alt) >= ans - 1e-9)
      throw new Error("제곱 자리를 바꾼 값이 더 작아야 한다");
    const [aa, bb, cc] = alt as [number, number, number];
    let slip = -Infinity;
    for (const [p, q, r] of perms)
      slip = Math.max(slip, (xs[p!]! * xs[q!]! * Math.abs(xs[q!]!)) / xs[r!]!);
    let noFrac = -Infinity;
    for (const p of perms)
      if (isInt(xs[p[2]!]!)) noFrac = Math.max(noFrac, f(p));
    const core = "음수를 제곱해도 음수라고 봄";
    const named: Named[] = [
      { name: core, v: slip },
      { name: "나누는 자리에 분수를 넣지 않음", v: noFrac },
    ];
    return finish(
      `ext|frame|${S.map((r) => r.join("/")).join(",")}`,
      `ext-frame|${S.map((r) => r.join("/")).join(",")}`,
      "frame",
      ans,
      named,
      core,
      `네 수 ${sTex} 가운데 서로 다른 세 수를 골라 $\\square\\times(\\square)^{2}\\div\\square$의 세 $\\square$에 하나씩 넣을 때, 계산 결과 중 가장 큰 값을 구하시오.`,
      [
        `세 $\\square$에 넣는 수를 차례로 $a$, $b$, $c$라 하면 계산 결과는 $a\\times b^{2}\\div c=a\\times b^{2}\\times\\dfrac{1}{c}$이다.`,
        `$b^{2}$은 $b$가 음수이어도 양수이므로, $b$에는 절댓값이 가장 큰 $${rTex(S[b]!)}$${josa(numFinal(Math.abs(S[b]![0])), "을", "를")} 넣는다. 이때 $b^{2}=${vTex(xs[b]! * xs[b]!)}$이다.`,
        `결과가 양수이려면 $a$와 $c$의 부호가 같아야 하고, $\\dfrac{1}{c}$이 클수록 결과가 커지므로 $c$에는 절댓값이 가장 작은 양수 $${rTex(S[c]!)}$, $a$에는 남은 양수 $${rTex(S[a]!)}$${josa(numFinal(Math.abs(S[a]![0])), "을", "를")} 넣는다.`,
        `제곱 자리에 $${rTex(S[b]!)}$ 말고 다른 수를 넣으면 가장 큰 값이 $${rPar(S[aa]!)}\\times${rPar(S[bb]!)}^{2}\\div ${rPar(S[cc]!)}=${vTex(f(alt))}$이므로 더 작다.`,
        `따라서 가장 큰 값은 $${rTex(S[a]!)}\\times${rPar(S[b]!)}^{2}\\div ${rTex(S[c]!)}=${vTex(ans)}$이다.`,
      ],
    );
  }
  if (n !== 5) throw new Error("다섯 수");
  let M = -Infinity;
  for (const [i, j, k] of perms) M = Math.max(M, xs[i!]! * xs[j!]! * xs[k!]!);
  let m = Infinity;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) if (i !== j) m = Math.min(m, xs[i]! / xs[j]!);
  const ans = M - m;
  if (!isInt(ans) || !isInt(M) || !isInt(m))
    throw new Error("값이 정수가 아니다");
  const neg = [...xs.keys()]
    .filter((i) => xs[i]! < 0)
    .sort((p, q) => xs[p]! - xs[q]!);
  const pos = [...xs.keys()]
    .filter((i) => xs[i]! > 0)
    .sort((p, q) => xs[q]! - xs[p]!);
  if (neg.length < 2 || pos.length < 3) throw new Error("음수 둘 · 양수 셋");
  const M2 = xs[neg[0]!]! * xs[neg[1]!]! * xs[pos[0]!]!;
  const M3 = xs[pos[0]!]! * xs[pos[1]!]! * xs[pos[2]!]!;
  if (!near(Math.max(M2, M3), M) || !(M2 > M3))
    throw new Error("음수 둘의 곱이 이겨야 한다");
  const m1 = xs[neg[0]!]! / xs[pos[pos.length - 1]!]!;
  const m2 = xs[pos[0]!]! / xs[neg[neg.length - 1]!]!;
  if (!near(Math.min(m1, m2), m))
    throw new Error("몫의 최솟값이 두 후보 밖에 있다");
  const core = "음수 두 개의 곱이 양수임을 놓쳐 양수 셋만 곱함";
  const named: Named[] = [
    { name: core, v: M3 - m },
    { name: "$M+m$을 계산함", v: M + m },
    {
      name: "몫의 최솟값으로 가장 작은 양수의 몫을 씀",
      v: M - xs[pos[pos.length - 1]!]! / xs[pos[0]!]!,
    },
  ];
  const t = (i: number) => rTex(S[i]!);
  const p = (i: number) => rPar(S[i]!);
  return finish(
    `ext|pair|${S.map((r) => r.join("/")).join(",")}`,
    `ext-pair|${S.map((r) => r.join("/")).join(",")}`,
    "pair",
    ans,
    named,
    core,
    `다섯 수 ${sTex} 가운데 서로 다른 세 수를 골라 곱한 값 중 가장 큰 값을 $M$, 서로 다른 두 수를 골라 앞의 수를 뒤의 수로 나눈 값 중 가장 작은 값을 $m$이라 할 때, $M-m$의 값을 구하시오.`,
    [
      `세 수의 곱이 양수이려면 음수를 $0$개 또는 $2$개 골라야 한다. 양수 셋의 곱은 $${t(pos[0]!)}\\times${t(pos[1]!)}\\times${t(pos[2]!)}=${vTex(M3)}$이고, 절댓값이 큰 음수 둘과 가장 큰 양수의 곱은 $${p(neg[0]!)}\\times${p(neg[1]!)}\\times${t(pos[0]!)}=${vTex(M2)}$이다. 따라서 $M=${vTex(M)}$이다.`,
      `몫이 가장 작으려면 음수이면서 절댓값이 커야 하므로 부호가 다른 두 수를 고른다. $${p(neg[0]!)}\\div ${t(pos[pos.length - 1]!)}=${vTex(m1)}$, $${t(pos[0]!)}\\div ${p(neg[neg.length - 1]!)}=${vTex(m2)}$이므로 $m=${vTex(m)}$이다.`,
      `따라서 $M-m=${vTex(M)}-${m < 0 ? `(${vTex(m)})` : vTex(m)}=${vTex(ans)}$이다.`,
    ],
  );
}

const EXT_ROWS: readonly ExtRow[] = [
  {
    form: "frame",
    S: [
      [-4, 1],
      [-3, 1],
      [1, 2],
      [2, 1],
    ],
  },
  {
    form: "frame",
    S: [
      [-4, 1],
      [-2, 1],
      [1, 2],
      [3, 1],
    ],
  },
  {
    form: "frame",
    S: [
      [-4, 1],
      [-3, 1],
      [1, 3],
      [3, 2],
    ],
  },
  {
    form: "pair",
    S: [
      [-4, 1],
      [-3, 1],
      [1, 2],
      [2, 1],
      [3, 1],
    ],
  },
  {
    form: "pair",
    S: [
      [-4, 1],
      [-3, 1],
      [1, 2],
      [1, 3],
      [2, 1],
    ],
  },
  {
    form: "pair",
    S: [
      [-4, 1],
      [-3, 1],
      [1, 2],
      [4, 1],
      [1, 4],
    ],
  },
];
export const EXT_CATALOG = fixedCatalog(EXT_ROWS, extFrom);

// ───────────────────────── M1-170 다섯 혼합 계산식의 크기순 ─────────────────────────

/** 식 하나 — 지면 글 · 값 · 풀이 줄 · 실수했을 때의 값 */
type Ex = { tex: string; v: number; work: string; sq?: number; cube?: number };
const EX = {
  /** -a²×k — 실수: (-a)² 으로 봄 */
  negSq: (a: number, k: number): Ex => {
    const t = `-${a}^{2}${k === 1 ? "" : `\\times${k}`}`;
    const v = -a * a * k;
    return {
      tex: t,
      v,
      work: k === 1 ? `${t}=${v}` : `${t}=-${a * a}\\times${k}=${v}`,
      sq: a * a * k,
    };
  },
  /** (-p/q)³ ÷ (1/r) */
  fracCubeDiv: (p: number, q: number, r: number): Ex => {
    const t = `\\left(-\\dfrac{${p}}{${q}}\\right)^{3}\\div\\dfrac{1}{${r}}`;
    const v = (-(p ** 3) / q ** 3) * r;
    return {
      tex: t,
      v,
      work: `${t}=${fracTex(-(p ** 3), q ** 3)}\\times${r}=${vTex(v)}`,
    };
  },
  /** d×m + c (d 는 소수) */
  decMulAdd: (d: string, m: number, c: number): Ex => {
    const t = `${d}\\times${m < 0 ? `(${m})` : m}${c < 0 ? c : `+${c}`}`;
    const v = Number(d) * m + c;
    return {
      tex: t,
      v,
      work: `${t}=${vTex(Number(d) * m)}${c < 0 ? c : `+${c}`}=${vTex(v)}`,
    };
  },
  /** c − (−b)³ ÷ k — 실수: (−b)³ 을 양수로 봄 */
  subCubeDiv: (c: number, b: number, k: number): Ex => {
    const t = `${c}-(-${b})^{3}\\div${k}`;
    const v = c + b ** 3 / k;
    return {
      tex: t,
      v,
      work: `${t}=${c}-(-${b ** 3})\\div${k}=${c}+${vTex(b ** 3 / k)}=${vTex(v)}`,
      cube: c - b ** 3 / k,
    };
  },
  /** p/q ÷ (−r/s) */
  fracDivNeg: (p: number, q: number, r: number, s: number): Ex => {
    const t = `\\dfrac{${p}}{${q}}\\div\\left(-\\dfrac{${r}}{${s}}\\right)`;
    const v = (p / q) * (-s / r);
    return {
      tex: t,
      v,
      work: `${t}=\\dfrac{${p}}{${q}}\\times\\left(${fracTex(-s, r)}\\right)=${vTex(v)}`,
    };
  },
  /** k × (1/a − 1/b) — 분배법칙 */
  distrib: (k: number, a: number, b: number): Ex => {
    const t = `${k}\\times\\left(\\dfrac{1}{${a}}-\\dfrac{1}{${b}}\\right)`;
    const v = k / a - k / b;
    return {
      tex: t,
      v,
      work: `${t}=${vTex(k / a)}-${vTex(k / b)}=${vTex(v)}`,
    };
  },
};

type MixRow = { form: "mid" | "gap"; xs: readonly Ex[] };
const KO5 = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ"] as const;

function mixFrom(row: MixRow): Built {
  const xs = row.xs;
  if (xs.length !== 5) throw new Error("다섯 식");
  const vals = xs.map((x) => x.v);
  if (new Set(vals.map((v) => v.toFixed(6))).size !== 5)
    throw new Error("값이 겹친다");
  const ask = (vs: readonly number[]) => {
    const s = [...vs].sort((p, q) => p - q);
    return row.form === "mid" ? s[2]! : s[4]! - s[0]!;
  };
  const ans = ask(vals);
  if (!isInt(ans)) throw new Error("답이 정수가 아니다");
  const sqI = xs.findIndex((x) => x.sq !== undefined);
  const cuI = xs.findIndex((x) => x.cube !== undefined);
  if (sqI < 0 || cuI < 0) throw new Error("실수가 걸릴 식이 없다");
  const swap = (i: number, v: number) => vals.map((x, j) => (j === i ? v : x));
  const core = "$-a^{2}$을 $(-a)^{2}$으로 계산함";
  const named: Named[] = [
    { name: core, v: ask(swap(sqI, xs[sqI]!.sq!)) },
    { name: "$(-b)^{3}$을 양수로 계산함", v: ask(swap(cuI, xs[cuI]!.cube!)) },
    // 늘어놓지 않고 적힌 차례로 읽음(MID12a — 83)
    {
      name: "식을 늘어놓지 않고 적힌 차례로 읽음",
      v: row.form === "mid" ? vals[2]! : vals[4]! - vals[0]!,
    },
  ];
  // 실수를 해도 답이 같으면 그 판단이 하는 일이 없다(MID12a — 84)
  for (const x of named)
    if (near(x.v, ans)) throw new Error(`${x.name} 해도 맞는다`);
  const order = [...xs.keys()].sort((p, q) => vals[p]! - vals[q]!);
  const lo = order[0]!;
  const hi = order[4]!;
  return finish(
    `mix|${row.form}|${xs.map((x) => x.tex).join("|")}`,
    `mix|${row.form}|${xs.map((x) => x.tex).join("|")}`,
    row.form,
    ans,
    named,
    core,
    [
      row.form === "mid"
        ? "다음 다섯 식을 계산한 값을 작은 것부터 차례로 늘어놓을 때, 세 번째에 오는 값을 구하시오."
        : "다음 다섯 식을 계산한 값 가운데 가장 큰 값에서 가장 작은 값을 뺀 값을 구하시오.",
      ...xs.map((x, i) => `${KO5[i]}. $${x.tex}$`),
    ].join("\n"),
    [
      ...xs.map((x, i) => `${KO5[i]}. $${x.work}$`),
      `$${xs[sqI]!.tex.split("\\times")[0]}$은 $${xs[sqI]!.tex.split("^")[0]!.slice(1)}^{2}$에 $-$를 붙인 수이고, $(-${xs[cuI]!.tex.split("(-")[1]!.split(")")[0]})^{3}$은 음수이다.`,
      `작은 것부터 늘어놓으면 ${order.map((i) => `$${vTex(vals[i]!)}$`).join(", ")}이다.`,
      row.form === "mid"
        ? `따라서 세 번째에 오는 값은 $${vTex(ans)}$이다.`
        : `따라서 가장 큰 값 $${vTex(vals[hi]!)}$에서 가장 작은 값 $${vTex(vals[lo]!)}$${josa(numFinal(Math.abs(Math.round(vals[lo]!))), "을", "를")} 빼면 $${vTex(vals[hi]!)}-(${vTex(vals[lo]!)})=${vTex(ans)}$이다.`,
    ],
    `$${vTex(ans)}$`,
  );
}

const MIX_ROWS: readonly MixRow[] = [
  {
    form: "mid",
    xs: [
      EX.negSq(2, 3),
      EX.fracCubeDiv(1, 2, 16),
      EX.decMulAdd("0.5", -6, 4),
      EX.subCubeDiv(1, 2, 2),
      EX.fracDivNeg(2, 3, 1, 6),
    ],
  },
  {
    form: "mid",
    xs: [
      EX.distrib(12, 3, 4),
      EX.negSq(3, 2),
      EX.fracCubeDiv(2, 3, 27),
      EX.decMulAdd("1.5", -4, 2),
      EX.subCubeDiv(2, 3, 3),
    ],
  },
  {
    form: "mid",
    xs: [
      EX.decMulAdd("0.2", -5, 3),
      EX.fracDivNeg(3, 4, 3, 8),
      EX.subCubeDiv(2, 2, 4),
      EX.negSq(2, 2),
      EX.distrib(6, 2, 3),
    ],
  },
  {
    form: "gap",
    xs: [
      EX.negSq(3, 2),
      EX.distrib(12, 2, 3),
      EX.decMulAdd("0.5", 8, -1),
      EX.subCubeDiv(4, 2, 2),
      EX.fracDivNeg(1, 2, 1, 4),
    ],
  },
  {
    form: "gap",
    xs: [
      EX.fracCubeDiv(1, 2, 8),
      EX.subCubeDiv(1, 3, 3),
      EX.negSq(2, 5),
      EX.decMulAdd("2.5", -2, 1),
      EX.distrib(20, 4, 5),
    ],
  },
  {
    form: "gap",
    xs: [
      EX.fracDivNeg(5, 6, 5, 12),
      EX.decMulAdd("0.4", -5, 6),
      EX.distrib(30, 5, 6),
      EX.subCubeDiv(6, 2, 4),
      EX.negSq(4, 1),
    ],
  },
];
export const MIX_CATALOG = fixedCatalog(MIX_ROWS, mixFrom);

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
  idFrom,
  scaleFrom,
  relHFrom,
  tripFrom,
  cycleFrom,
  saltFrom,
  cutFrom,
  boxFrom,
  invFrom,
  quadFrom,
  rootFrom,
  turnFrom,
  extFrom,
  mixFrom,
  EX,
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
  midGapEntry(
    "중1",
    "방정식과 그 해",
    "M1-156",
    "항등식의 빈칸과 맞댄 상수",
    ID_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "등식의 성질",
    "M1-160",
    "두 종류의 공을 덜어 내는 저울",
    SCALE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "유리수의 덧셈과 뺄셈",
    "M1-162",
    "서로의 높이 차를 한 기준으로",
    RELH_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차방정식의 활용(거리, 속력, 시간)",
    "M1-163",
    "중간에 되돌아온 뒤 다시 다녀온 시간",
    TRIP_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "최대공약수와 최소공배수의 활용",
    "M1-165",
    "일하고 쉬는 주기가 다른 두 사람",
    CYCLE_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차방정식의 활용(도형, 농도, 일)",
    "M1-169",
    "물과 소금을 함께 넣어 농도가 몇 배",
    SALT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "문자의 사용과 식의 값",
    "M1-173",
    "평행하게 여러 번 자른 직육면체의 겉넓이",
    CUT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차방정식의 활용(나이, 과부족, 예금)",
    "M1-175",
    "두 종류 물건의 과부족을 잇기",
    BOX_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "반비례 관계 y=a/x의 그래프",
    "M1-164",
    "시간 단위를 맞춘 반비례 · 정비례와 반비례를 함께",
    INV_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "순서쌍과 좌표평면(응용)",
    "M1-174",
    "문자 좌표의 사분면으로 다른 점의 사분면",
    QUAD_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차방정식의 활용(해의 응용)",
    "M1-167",
    "해가 자연수(정수)가 되는 미정계수",
    ROOT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "일차방정식의 활용(비율, 시계, 규칙)",
    "M1-168",
    "직각으로 꺾으며 늘이는 선분",
    TURN_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "유리수의 나눗셈",
    "M1-161",
    "서로 다른 수를 골라 만드는 식의 극값",
    EXT_CATALOG.pick,
  ),
  midGapEntry(
    "중1",
    "유리수의 나눗셈",
    "M1-170",
    "다섯 혼합 계산식의 크기순",
    MIX_CATALOG.pick,
  ),
];
