/**
 * 공통수학1 기출 보강 2차 유형의 **새 판** — 1차의 `common1.ts` 와 같은 규칙이다.
 *
 * 발문의 수는 처음 판(`gap2/common1` ~ `3`)의 것을 그대로 쓰고 막힌 까닭만 바로잡는다.
 *
 *  - 오답: 이름 붙은 실수마다 그 실수로 나오는 값을 셈한다. 정답의 수를 흔들지 않는다.
 *  - 해설: 인수를 찾은 셈과 조립제법(H1-036 · 047), 성분끼리의 셈(H1-048)을 모두 보인다.
 *  - 범위: H1-072 는 삼차방정식의 근과 계수의 관계를 공식으로 쓰지 않고 다항식의 나눗셈과 항등식으로 푼다.
 *  - 차시: H1-002 는 이차 이상의 식으로 나눈 나머지를 배우는 «나머지와 인수정리(2)»로 옮긴다.
 *
 * 🔴 아직 등록부에 없다. 문제은행에 나가려면 고등 공통 담당이 등록해야 한다.
 */
import { eul, eun, ga, gwa, ira, ro } from "../josa";
import { type Q, q, qAdd, qMul, qNeg, qSub, surd, surdTex } from "../numbers";
import { divMod, evalAt, factorTex, paren, polyTex } from "../poly";
import type { HighProblem } from "../types";
import {
  fact,
  generateHighGapRevision,
  type Patch,
  read,
  type RevisedProblem,
  type Revision,
  type Wrong,
} from "./common1";

type Wrongs = readonly (readonly [Wrong, string])[];
const num = (p: HighProblem) => Number(p.answer.slice(1, -1));
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

/** 정답이 정수면 정수인 오답을 앞에 두고, 셈하지 않고도 지워질 만큼 큰 값은 뒤로 보낸다. */
function near(answer: number, wrongs: Wrongs): Wrongs {
  const rank = ([v]: readonly [Wrong, string]) => {
    if (typeof v === "string") return 2;
    const [x, whole] =
      typeof v === "number" ? [v, true] : [v.n / v.d, v.d === 1];
    return (
      (whole ? 0 : 1) +
      (Math.abs(x) > 20 * Math.max(5, Math.abs(answer)) ? 2 : 0)
    );
  };
  return wrongs.toSorted((a, b) => rank(a) - rank(b));
}

/** `-\dfrac{2}{3}t^{2}+4t+16` → 낮은 차수부터의 계수. 모르는 글자가 있으면 던진다. */
function qCoefs(text: string, v = "x"): Q[] {
  const out: Q[] = [];
  const re = new RegExp(
    `([+-]?)(?:\\\\dfrac\\{(\\d+)\\}\\{(\\d+)\\}|(\\d*))(${v}?)(?:\\^\\{(\\d)\\})?`,
    "y",
  );
  while (re.lastIndex < text.length) {
    const m = re.exec(text);
    if (!m || m[0] === "" || (!m[2] && !m[4] && !m[5]))
      throw new Error(`다항식을 못 읽음: ${text}`);
    const deg = m[5] ? Number(m[6] ?? 1) : 0;
    const size = m[2] ? q(Number(m[2]), Number(m[3])) : q(Number(m[4] || 1));
    out[deg] = qAdd(out[deg] ?? q(0), m[1] === "-" ? qNeg(size) : size);
  }
  return Array.from(out, (c) => c ?? q(0));
}
function coefs(text: string, v = "x"): number[] {
  return qCoefs(text, v).map((c) => {
    if (c.d !== 1) throw new Error(`정수 계수가 아니다: ${text}`);
    return c.n;
  });
}
const at = (p: readonly number[], i: number) => p[i] ?? 0;

/** `a+b` · `b-a` · `ab` 처럼 두 상수로 묻는 식 */
function askAB(ask: string, a: number, b: number): number {
  const v = { "a+b": a + b, "a-b": a - b, "b-a": b - a, ab: a * b }[ask];
  if (v === undefined) throw new Error(`모르는 물음: ${ask}`);
  return v;
}
const askOf = (p: HighProblem) =>
  read(/대하여 \$([^$]*)\$의 값/, p.content)[0]!;
/** 물음의 부호를 바꾸어 읽은 식 */
const flipAsk = (ask: string) =>
  ask === "a+b" ? "a-b" : ask === "ab" ? "a+b" : "a+b";

// ── 002 완전제곱식과 일차식의 곱으로 나눈 나머지 ──
function squareAndLinear(p: HighProblem): Patch {
  const [u] = read(/\$\(x([+-]\d+)\)\^\{2\}\$으로/, p.content);
  const [line] = read(/나머지는 \$([^$]*)\$이고/, p.content);
  const s = /이고, \$f\((-?\d+)\)=/.exec(p.content);
  const root = s
    ? Number(s[1])
    : -Number(read(/이고, \$x([+-]\d+)\$/, p.content)[0]);
  const [r] = read(/(?:나머지는 \$|=)(-?\d+)\$이다/, p.content);
  const [t] = read(/\$R\((-?\d+)\)\$의 값/, p.content);
  const [h, x, rest] = [-Number(u), Number(t), Number(r)];
  const g = coefs(line!);
  const k = fact(p, "k");
  const tail = evalAt(g, x);
  const square = (x - h) ** 2;
  return {
    branch: "한 갈래",
    mistakes: near(num(p), [
      [tail, "완전제곱식으로 나눈 나머지를 그대로 전체의 나머지로 보았다"],
      [-k * square + tail, "이차항의 계수의 부호를 잘못 구했다"],
      [k * (x - h) + tail, "완전제곱식의 제곱을 빠뜨리고 넣었다"],
      [k * square, "이차식에 더해야 할 일차식을 빠뜨렸다"],
      [k * square + rest, "일차식 자리에 둘째 나머지를 더했다"],
      [
        k * (root - h) ** 2 * square + tail,
        "이차항의 계수를 구할 때 완전제곱식의 값으로 나누지 않았다",
      ],
      [k * 2 * (x - h) + tail, "완전제곱식의 값을 제곱이 아니라 2배로 셈했다"],
    ]),
  };
}

// ── 007 합과 거듭제곱의 합 ──
function powerSums(p: HighProblem): Patch {
  const [s, ab] = [fact(p, "s"), fact(p, "p")];
  const [ask] = read(/일 때, \$\w\^\{(\d)\}/, p.content);
  const p2 = s * s - 2 * ab;
  const by: Record<string, Wrongs> = {
    "2": [
      [s * s + 2 * ab, "합의 제곱에서 두 수의 곱의 2배를 빼지 않고 더했다"],
      [s * s - ab, "두 수의 곱을 2배 하지 않고 뺐다"],
      [s * s, "제곱의 합을 합의 제곱과 같다고 보았다"],
      [s * s - 6 * ab, "두 수의 곱을 구할 때 3으로 나누지 않았다"],
      [s * s - 2 * ab * s, "두 수의 곱을 구할 때 두 수의 합으로 나누지 않았다"],
    ],
    "3": [
      [s ** 3 + 3 * ab * s, "합의 세제곱에서 빼야 할 것을 더했다"],
      [s ** 3 - ab * s, "두 수의 곱에 곱할 3을 빠뜨렸다"],
      [s ** 3 - 3 * ab, "두 수의 합을 곱하지 않고 뺐다"],
      [s ** 3 - 6 * ab * s, "두 수의 곱을 구할 때 2로 나누지 않았다"],
      [s ** 3, "세제곱의 합을 합의 세제곱과 같다고 보았다"],
    ],
    "4": [
      [p2 ** 2, "제곱의 합의 제곱에서 두 수의 곱의 항을 빼지 않았다"],
      [p2 ** 2 - ab ** 2, "두 수의 곱의 제곱을 2배 하지 않고 뺐다"],
      [p2 ** 2 + 2 * ab ** 2, "빼야 할 두 수의 곱의 항을 더했다"],
      [p2 ** 2 - 2 * ab, "두 수의 곱을 제곱하지 않고 뺐다"],
      [p2 ** 2 - 8 * ab ** 2, "두 수의 곱을 구할 때 2로 나누지 않았다"],
    ],
  };
  return {
    branch: `#^{${ask}}+#^{${ask}}`,
    difficulty: "응용",
    mistakes: near(num(p), by[ask!]!),
  };
}

// ── 008 배수인 자연수의 개수 ──
function multiplesFromDigits(p: HighProblem): Patch {
  const [head] = read(/개의 숫자 (.*?) 중에서/, p.content);
  const ds = [...head!.matchAll(/\$(\d)\$/g)].map((m) => Number(m[1]));
  const r = Number(read(/서로 다른 \$(\d)\$개/, p.content)[0]);
  const k = fact(p, "k");
  const count = (ok: (a: number[]) => boolean, repeat = false) => {
    const go = (a: number[]): number =>
      a.length === r
        ? Number(ok(a))
        : sum(ds.map((d) => (repeat || !a.includes(d) ? go([...a, d]) : 0)));
    return go([]);
  };
  const last2 = (a: number[]) => a[r - 2]! * 10 + a[r - 1]!;
  const hit = (a: number[]) => last2(a) % k === 0;
  const answer = num(p);
  return {
    branch: "한 갈래",
    difficulty: "심화하",
    mistakes: near(answer, [
      [count(hit), "맨 앞자리에 0이 오는 경우를 빼지 않았다"],
      [fact(p, "c1"), "끝의 두 자리에 0이 있는 경우를 빠뜨렸다"],
      [
        count((a) => a[0] !== 0 && a[r - 1]! % (k === 4 ? 2 : 5) === 0),
        k === 4
          ? "일의 자리의 숫자가 짝수이면 4의 배수라고 보았다"
          : "일의 자리의 숫자가 0 또는 5이면 25의 배수라고 보았다",
      ],
      [
        count((a) => a[0] !== 0 && hit(a), true),
        "같은 숫자를 여러 번 써도 된다고 보았다",
      ],
      [
        count((a) => a[0] !== 0 && a[r - 2] !== 0 && hit(a)),
        "십의 자리의 숫자가 0인 경우를 빠뜨렸다",
      ],
      [fact(p, "c0"), "끝의 두 자리에 0이 없는 경우를 빠뜨렸다"],
    ]),
  };
}

// ── 009 절댓값 두 개인 부등식 ──
function twoAbsolutes(p: HighProblem): Patch {
  const [body] = read(/부등식 \$([^$]*)\$/, p.content);
  const m = /^(\d*)\|x([+-]\d+)\|\+(\d*)\|x([+-]\d+)\|(<|\\le )(.*)$/.exec(
    body!,
  );
  if (!m) throw new Error(`부등식을 못 읽음: ${body}`);
  const [a, b] = [Number(m[1] || 1), Number(m[3] || 1)];
  const [u, w] = [-Number(m[2]), -Number(m[4])];
  const rhs = coefs(m[6]!);
  const strict = m[5] === "<";
  const [lo, hi] = [Math.min(u, w), Math.max(u, w)];
  const xs = Array.from({ length: 401 }, (_, i) => i - 200);
  const gap = (x: number) =>
    a * Math.abs(x - u) + b * Math.abs(x - w) - evalAt(rhs, x);
  const ok = (x: number) => (strict ? gap(x) < 0 : gap(x) <= 0);
  const count = (f: (x: number) => boolean) => xs.filter(f).length;
  const answer = num(p);
  return {
    branch: "한 갈래",
    difficulty: "응용",
    mistakes: near(answer, [
      [
        count((x) => (strict ? gap(x) <= 0 : gap(x) < 0)),
        strict
          ? "경계가 되는 수까지 해로 세었다"
          : "경계가 되는 수를 해에서 뺐다",
      ],
      [answer - 1, "양 끝의 정수의 차를 그대로 개수로 답했다"],
      [count((x) => ok(x) && x >= lo), "가장 왼쪽 구간의 해를 빠뜨렸다"],
      [count((x) => ok(x) && x < hi), "가장 오른쪽 구간의 해를 빠뜨렸다"],
      [count((x) => ok(x) && x >= lo && x < hi), "가운데 구간의 해만 세었다"],
      [
        count((x) => ok(x) && (x < lo || x >= hi)),
        "가운데 구간에서는 해가 없다고 보았다",
      ],
      [answer + 1, "끝의 정수를 하나 더 세었다"],
      [
        count(
          (x) =>
            Math.abs(x - u) + Math.abs(x - w) <=
            evalAt(rhs, x) - (strict ? 1 : 0),
        ),
        "절댓값 기호 앞의 계수를 빠뜨리고 풀었다",
      ],
    ]).filter(([v]) => v !== 0),
  };
}

// ── 015 · 089 인수분해되는 연립이차방정식 ──
/** 유리수 v2 의 제곱근 — 근호 안이 정수가 아니면 null */
const rootTex = (v2: Q, sign = 1): string | null =>
  v2.d === 1 && v2.n > 0 ? surdTex(surd(0, sign, v2.n)) : null;
function factoredSystem(p: HighProblem): Patch {
  const [second] = read(/\\\\(.*?)=\d+\\end\{cases\}/, p.content);
  const g = /^x\^\{2\}(?:([+-]\d*)xy)?([+-]\d*)y\^\{2\}$/.exec(second!);
  if (!g) throw new Error(`둘째 식을 못 읽음: ${second}`);
  const c = (s?: string) =>
    s === undefined ? 0 : /\d/.test(s) ? Number(s) : s === "-" ? -1 : 1;
  const K = fact(p, "K");
  /** x=ty 를 넣어 얻는 y² */
  const y2 = (t: number): Q | null => {
    const v = t * t + c(g[1]) * t + c(g[2]);
    return v > 0 ? q(K, v) : null;
  };
  const [m, n] = [fact(p, "m"), fact(p, "n")];
  const max = p.content.includes("\\alpha+\\beta");
  const xy = p.content.includes("$xy$의 최솟값");
  const times = (y: Q | null, k: number) => (y ? qMul(y, q(k)) : null);
  const out: [Wrong | null, string][] = [];
  if (xy) {
    const v = (t: number) => times(y2(t), t)!;
    const [low, high] = v(m).n * v(n).d <= v(n).n * v(m).d ? [m, n] : [n, m];
    out.push(
      [v(high), "두 일차식 중 한쪽의 해만 구해 답했다"],
      [qNeg(v(low)), "xy의 부호를 잘못 정했다"],
      [
        times(y2(-low), -low),
        "일차식에서 x를 y로 나타낼 때 부호를 잘못 옮겼다",
      ],
      [times(y2(low), Math.sign(low)), "x가 y의 몇 배인지를 곱하지 않았다"],
      [qAdd(v(low), v(high)), "두 경우의 값을 견주지 않고 더했다"],
      [low * K, "y²의 계수로 나누지 않았다"],
      [times(y2(low), low * low), "xy가 아니라 x²의 값을 답했다"],
      [
        rootTex(times(y2(low), low * low)!, -1),
        "xy의 값이 아니라 x의 값을 답했다",
      ],
    );
    return {
      branch: "이차식의 인수분해 뒤 해 견주기",
      mistakes: near(
        num(p),
        out.flatMap(([v, why]) => (v === null ? [] : [[v, why] as const])),
      ),
    };
  }
  // 묻는 값은 (t±1)y 의 최댓값이나 최솟값이다
  const step = max ? 1 : -1;
  const sign = max ? 1 : -1;
  const size = (t: number, k: number, s = sign) => {
    const v = times(y2(t), k * k);
    return v && k !== 0 ? rootTex(v, s) : null;
  };
  const value = (t: number) => {
    const v = y2(t)!;
    return ((t + step) ** 2 * v.n) / v.d;
  };
  const [best, other] = value(m) >= value(n) ? [m, n] : [n, m];
  const name = max ? "합" : "차";
  out.push(
    [size(other, other + step), "두 일차식 중 한쪽의 해만 구해 답했다"],
    [
      size(best, best + step, -sign),
      max
        ? "최댓값이 아니라 최솟값을 구했다"
        : "최솟값이 아니라 최댓값을 구했다",
    ],
    [
      size(best, best - step),
      `두 수의 ${name}을 구할 때 y의 부호를 잘못 넣었다`,
    ],
    [size(best, best), `두 수의 ${name}이 아니라 x의 값을 답했다`],
    [size(best, 1), `두 수의 ${name}이 아니라 y의 값을 답했다`],
    [size(-best, -best + step), "일차식에서 x를 구할 때 부호를 잘못 옮겼다"],
    [
      qMul(y2(best)!, q(sign * Math.abs(best + step))),
      "y²의 값의 제곱근을 구하지 않고 y의 값으로 썼다",
    ],
  );
  return {
    branch: "이차식의 인수분해 뒤 해 견주기",
    mistakes: out.flatMap(([v, why]) =>
      v === null ? [] : [[v, why] as const],
    ),
  };
}

// ── 018 순열과 조합의 수로 된 등식 ──
function countEquation(p: HighProblem): Patch {
  const [n, mode] = [fact(p, "n"), fact(p, "mode")];
  const [other] = read(/또는 \$n=(-?\d+)\$/, p.solution);
  const neg = Number(other);
  const k = /\{\}_\{n\+(\d+)\}\\mathrm\{C\}_\{2\}/.exec(p.content);
  return {
    branch: ["상수와 한 항", "n개와 n+k개의 조합", "한 항", "P와 C"][mode]!,
    mistakes: near(n, [
      [neg, "n이 자연수라는 조건을 확인하지 않고 음수인 해를 답했다"],
      [-neg, "인수분해한 식에서 해의 부호를 반대로 읽었다"],
      ...(mode === 2
        ? ([
            [n + 1, "구한 해를 n이 아니라 n+1의 값으로 답했다"],
            [n - 1, "조합의 수의 아래 첨자 n-1의 값을 답했다"],
          ] as const)
        : k
          ? ([
              [n + Number(k[1]), `n이 아니라 n+${k[1]}의 값을 답했다`],
              [n - 1, "nC2를 n(n+1)/2로 보았다"],
              [n + 1, "nC2를 (n-1)(n-2)/2로 보았다"],
            ] as const)
          : ([
              [n - 1, "연속한 두 수의 곱에서 작은 수를 n으로 보았다"],
              [n + 1, "2개를 택하는 수를 (n-1)(n-2)로 셈했다"],
              [n + 2, "2개를 택하는 수를 (n-2)(n-3)으로 셈했다"],
            ] as const)),
      [n + 2, "계승을 약분할 때 n과 n-1을 지웠다"],
    ]),
  };
}

// ── 019 약수의 개수 ──
const factorize = (n: number): [prime: number, exp: number][] => {
  const out: [number, number][] = [];
  let rest = n;
  for (let d = 2; d <= rest; d += 1) {
    let e = 0;
    while (rest % d === 0) [rest, e] = [rest / d, e + 1];
    if (e) out.push([d, e]);
  }
  return out;
};
const divisors = (n: number) =>
  factorize(n).reduce((s, [, e]) => s * (e + 1), 1);
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
function divisorCount(p: HighProblem): Patch {
  const [n, m] = [fact(p, "n"), fact(p, "m")];
  const answer = num(p);
  if (p.content.includes("공약수")) {
    const g = gcd(n, m);
    const exps = factorize(g).map(([, e]) => e);
    return {
      branch: "공약수",
      mistakes: near(answer, [
        [answer - 1, "공약수 1을 빠뜨렸다"],
        [divisors(m), "한 수의 약수를 모두 세었다"],
        [divisors(n), "한 수의 약수를 모두 세었다"],
        [
          exps.reduce((s, e) => s * e, 1),
          "소인수의 지수에 1을 더하지 않고 곱했다",
        ],
        [sum(exps.map((e) => e + 1)), "곱의 법칙을 쓸 자리에서 더했다"],
        [
          divisors((n * m) / g),
          "최대공약수가 아니라 최소공배수의 약수를 세었다",
        ],
      ]),
    };
  }
  const odd = fact(p, "odd") === 1;
  const all = divisors(n);
  const fs = factorize(n);
  const kept = odd ? fs.filter(([d]) => d !== 2) : factorize(n / m);
  const [, two] = fs.find(([d]) => d === 2)!;
  const powers = kept.map(([d, e]) =>
    Array.from({ length: e + 1 }, (_, i) =>
      i === 0 ? "$1$" : `$${d}${i === 1 ? "" : `^{${i}}`}$`,
    ).join(", "),
  );
  const what = odd ? "홀수" : m === 2 ? "짝수" : `${m}의 배수`;
  const solution =
    odd && kept.length === 1
      ? [
          ...p.solution.split("\n").slice(0, 1),
          `약수가 홀수이려면 $2$를 인수로 갖지 않아야 하므로 소인수 $2$는 택하지 않는 $1$가지뿐이다.`,
          `소인수 $${kept[0]![0]}$${eun(String(kept[0]![0]))} ${powers[0]} 중 하나를 택하므로 $${kept[0]![1] + 1}$가지이다.`,
          `따라서 곱의 법칙에 의하여 구하는 개수는 $1\\times ${kept[0]![1] + 1}=${answer}$`,
        ].join("\n")
      : undefined;
  return {
    branch: m === 2 ? "짝수 · 홀수" : "배수인 약수",
    ...(solution ? { solution } : {}),
    mistakes: near(answer, [
      [
        all - answer,
        odd ? "짝수인 약수를 세었다" : `${what}가 아닌 약수를 세었다`,
      ],
      [all, "조건을 쓰지 않고 약수를 모두 세었다"],
      [sum(kept.map(([, e]) => e + 1)) || 1, "곱의 법칙을 쓸 자리에서 더했다"],
      [
        kept.reduce((s, [, e]) => s * e, 1),
        "소인수의 지수에 1을 더하지 않고 곱했다",
      ],
      ...(odd
        ? ([
            [answer - 1, "약수 1을 빠뜨렸다"],
            [all / (two + 1) + 1, "약수 2까지 홀수에 넣어 세었다"],
          ] as const)
        : ([
            [
              (all / (two + 1)) * (two + (m === 2 ? -1 : 0)),
              m === 2
                ? "소인수 2의 지수를 하나 적게 세었다"
                : `${m}의 배수를 짝수로만 보고 세었다`,
            ],
            [divisors(m), `주어진 수가 아니라 ${m}의 약수를 세었다`],
            [answer - 1, `가장 작은 ${what}를 빠뜨렸다`],
          ] as const)),
    ]),
  };
}

// ── 023 두 주사위의 합 ──
function diceSums(p: HighProblem): Patch {
  const [s, t] = [fact(p, "s"), fact(p, "t")];
  const ms = [...p.content.matchAll(/\$(\d+)\$의 배수/g)].map((m) =>
    Number(m[1]),
  );
  const pairs = Array.from({ length: s * t }, (_, i) => [
    Math.floor(i / t) + 1,
    (i % t) + 1,
  ]) as [number, number][];
  const count = (f: (a: number, b: number) => boolean) =>
    pairs.filter(([a, b]) => f(a, b)).length;
  const hit = (a: number, b: number) => ms.some((m) => (a + b) % m === 0);
  const sums = [...new Set(pairs.map(([a, b]) => a + b))].filter((v) =>
    hit(v, 0),
  );
  const [low, high] = [Math.min(...sums), Math.max(...sums)];
  const answer = num(p);
  return {
    branch: ms.length > 1 ? "두 배수 중 하나" : "한 배수",
    mistakes: near(answer, [
      ...ms.flatMap((m) =>
        ms.length > 1
          ? [
              [
                count((a, b) => (a + b) % m === 0),
                `합이 ${m}의 배수인 경우만 세었다`,
              ] as const,
            ]
          : [],
      ),
      [
        count((a, b) => hit(a, b) && (a <= b || b > s)),
        "두 주사위를 구별하지 않고 눈의 수가 같은 짝을 하나로 세었다",
      ],
      [
        answer + count((a, b) => hit(a, b) && a === b),
        "두 눈의 수가 같은 경우를 두 번씩 세었다",
      ],
      [
        answer - count((a, b) => a + b === high),
        "가장 큰 합의 경우를 빠뜨렸다",
      ],
      [
        answer - count((a, b) => a + b === low),
        "가장 작은 합의 경우를 빠뜨렸다",
      ],
      [sums.length, "합이 되는 값의 개수만 세었다"],
    ]),
  };
}

// ── 026 음수의 제곱근 ──
function negativeRoots(p: HighProblem): Patch {
  const [body] = read(/^\$(.*?)=a\+bi\$/, p.content);
  const terms = [
    ...body!.matchAll(
      /([+-]?)(?:\\sqrt\{(-?\d+)\}\\sqrt\{(-?\d+)\}|\\dfrac\{\\sqrt\{(-?\d+)\}\}\{\\sqrt\{(-?\d+)\}\})/g,
    ),
  ].map((m) => {
    const mul = m[2] !== undefined;
    const [a, b] = [Number(m[2] ?? m[4]), Number(m[3] ?? m[5])];
    return {
      sign: m[1] === "-" ? -1 : 1,
      size: Math.round(Math.sqrt(Math.abs(mul ? a * b : a / b))),
      power: mul
        ? Number(a < 0) + Number(b < 0)
        : Number(a < 0) - Number(b < 0),
    };
  });
  const ask = askOf(p);
  const value = (
    fix: (power: number) => number,
    signs = true,
    how = ask,
  ): number => {
    const z = [0, 0, 0, 0];
    for (const x of terms)
      z[(fix(x.power) + 4) % 4]! += (signs ? x.sign : 1) * x.size;
    return askAB(how, z[0]! - z[2]!, z[1]! - z[3]!);
  };
  const same = (k: number) => k;
  return {
    branch: "한 갈래",
    mistakes: near(num(p), [
      ...(terms.some((x) => x.power === 2)
        ? ([
            [
              value((k) => (k === 2 ? 0 : k)),
              "음수의 제곱근의 곱을 근호 안의 수끼리 곱해 셈했다",
            ],
          ] as const)
        : []),
      ...(terms.some((x) => x.power === -1)
        ? ([
            [
              value((k) => (k === -1 ? 1 : k)),
              "양수의 제곱근을 음수의 제곱근으로 나눌 때 근호 안의 수끼리 나누었다",
            ],
          ] as const)
        : []),
      [
        value((k) => (k === 2 ? 0 : k === -1 ? 1 : k)),
        "곱셈과 나눗셈을 모두 근호 안의 수끼리 셈했다",
      ],
      [
        value(same, true, flipAsk(ask)),
        "실수부분과 허수부분을 묻는 식의 부호를 바꾸었다",
      ],
      [value(same, false), "빼는 항을 더했다"],
      [value((k) => (k === 1 ? 3 : k)), "i로 나타낸 항의 부호를 잘못 옮겼다"],
      [
        (value(same, true, "a+b") + value(same, true, "a-b")) / 2,
        "허수부분을 빠뜨리고 실수부분만 답했다",
      ],
    ]),
  };
}

// ── 028 직사각형의 둘레 ──
function rectanglePerimeter(p: HighProblem): Patch {
  const [body] = read(/2\$배이므로 \$([^$]*)\$/, p.solution);
  const [C, B, A] = qCoefs(body!, "t") as [Q, Q, Q];
  const over = (a: Q, b: Q) => qMul(a, q(b.d * Math.sign(b.n), Math.abs(b.n)));
  /** At²+Bt+C 의 최댓값 */
  const top = (b: Q) => qSub(C, over(qMul(b, b), qMul(q(4), A)));
  const best = qNeg(over(B, qMul(q(2), A)));
  const M = top(B);
  const branch = p.content.includes("OABC")
    ? "한 꼭짓점이 원점"
    : p.content.includes("둘러싸인")
      ? "축이 y축이 아님"
      : p.content.includes("두 꼭짓점 $C$, $D$는 이차함수")
        ? "두 포물선"
        : "축이 y축";
  return {
    branch,
    difficulty: "심화하",
    mistakes: near(num(p), [
      [C, "완전제곱식으로 고치지 않고 상수항을 최댓값으로 보았다"],
      [
        qSub(qMul(q(2), C), M),
        "완전제곱식으로 고칠 때 상수항에 더할 수를 뺐다",
      ],
      [
        qAdd(C, qMul(best, best)),
        "완전제곱식으로 고칠 때 묶어 낸 계수를 곱하지 않았다",
      ],
      [qMul(M, q(1, 2)), "이웃하는 두 변의 길이의 합을 둘레의 길이로 보았다"],
      ...(branch.includes("원점")
        ? []
        : ([
            [
              top(branch === "축이 y축이 아님" ? qAdd(B, q(2)) : qSub(B, q(2))),
              "가로의 길이를 t의 2배가 아니라 t로 놓았다",
            ],
          ] as const)),
      [best, "둘레의 길이가 아니라 최대가 되는 t의 값을 답했다"],
      [qMul(M, q(2)), "둘레의 길이를 두 번 2배 했다"],
    ]),
  };
}

// ── 036 · 047 인수를 찾아 나누는 과정 ──
/** `$P(-1)=1-6+15-22+12=0$` 의 몸통 — 항마다 셈한 값 */
const plug = (c: readonly number[], r: number) =>
  c
    .map((v, i) => v * r ** i)
    .toReversed()
    .filter((v) => v !== 0)
    .map((v, i) => (i && v > 0 ? `+${v}` : `${v}`))
    .join("");
/** 조립제법의 셈 한 줄 — 내려 쓴 수와 더한 식을 모두 보인다. */
function synthetic(
  c: readonly number[],
  r: number,
  name: string,
): { quotient: number[]; line: string } {
  const down = c.toReversed();
  let acc = down[0]!;
  const steps = [`$${acc}$`];
  for (const v of down.slice(1)) {
    const next = v + acc * r;
    steps.push(acc === 0 ? `$${v}$` : `$${v}+${paren(acc * r)}=${next}$`);
    acc = next;
  }
  if (acc !== 0) throw new Error("나누어떨어지지 않는다");
  const quotient = divMod(c, [-r, 1]).q;
  const rest = steps.pop()!;
  const f = factorTex(r);
  return {
    quotient,
    line: `${name} $${f}$${ro(f)} 조립제법을 써서 나누면 몫의 계수는 차례로 ${steps.join(", ")}이고 나머지는 ${rest}이다.`,
  };
}
const shown = (r: number) => `(${factorTex(r)})`;

function quarticRoots(p: HighProblem): Patch {
  const [b, c, e, u, w] = ["b", "c", "e", "p", "r"].map((k) => fact(p, k)) as [
    number,
    number,
    number,
    number,
    number,
  ];
  const [eq] = read(/사차방정식 \$([^$]*)=0\$/, p.content);
  const P = coefs(eq!);
  const one = synthetic(P, u, "$P(x)$를");
  const two = synthetic(one.quotient, w, "이 몫을");
  const quad = polyTex(two.quotient);
  const keep = p.solution.split("\n").slice(2);
  const [S, m] = [-b, c];
  const real = u ** e + w ** e;
  return {
    branch: `#^{${e}}+#^{${e}}`,
    difficulty: "응용",
    solution: [
      `$P(x)=${eq}$${ira(eq!)} 하면 $P(${u})=${plug(P, u)}=0$이므로 $P(x)$는 $${factorTex(u)}$${eul(factorTex(u))} 인수로 갖는다.`,
      one.line,
      `몫 $${polyTex(one.quotient)}$에 $x=${w}$${eul(String(w))} 대입하면 $${plug(one.quotient, w)}=0$이므로 $${factorTex(w)}$도 인수이다.`,
      two.line,
      `따라서 주어진 방정식은 $${shown(u)}${shown(w)}(${quad})=0$`,
      ...keep,
    ].join("\n"),
    mistakes: near(
      num(p),
      e === 2
        ? [
            [S * S + 2 * m, "합의 제곱에서 두 근의 곱의 2배를 더했다"],
            [S * S - m, "두 근의 곱을 2배 하지 않고 뺐다"],
            [S * S, "제곱의 합을 합의 제곱과 같다고 보았다"],
            [real, "두 허근이 아니라 두 실근으로 셈했다"],
            [S * S - 2 * m + real, "네 근의 제곱을 모두 더했다"],
          ]
        : [
            [-num(p), "두 근의 합의 부호를 반대로 썼다"],
            [S ** 3 + 3 * m * S, "합의 세제곱에서 빼야 할 것을 더했다"],
            [S ** 3 - m * S, "두 근의 곱에 곱할 3을 빠뜨렸다"],
            [S ** 3 - 3 * m, "두 근의 합을 곱하지 않고 뺐다"],
            [S ** 3, "세제곱의 합을 합의 세제곱과 같다고 보았다"],
            [real, "두 허근이 아니라 두 실근으로 셈했다"],
          ],
    ),
  };
}

function quarticFactors(p: HighProblem): Patch {
  // 처음 판의 s · t 는 일차식의 상수항이다 — 여기서는 함숫값을 0으로 만드는 수로 쓴다
  const [s, t] = [-fact(p, "s"), -fact(p, "t")];
  const [c, d, mode] = [fact(p, "c"), fact(p, "d"), fact(p, "mode")];
  const [poly] = read(/다항식 \$([^$]*)\$/, p.content);
  const P = [
    s * t * d,
    s * t * c - (s + t) * d,
    d - (s + t) * c + s * t,
    c - s - t,
    1,
  ];
  const one = synthetic(P, s, "$P(x)$를");
  const two = synthetic(one.quotient, t, "이 몫을");
  const plus = (v: number, first = false) =>
    v < 0 && !first ? `(${v})` : `${v}`;
  const answer = num(p);
  const known = P.toSpliced(3, 1, 0);
  const found =
    mode === 1
      ? [
          `$P(x)=${poly}$${ira(poly!)} 하면 $${factorTex(s)}$${ga(factorTex(s))} $P(x)$의 인수이므로 인수정리에 의하여 $P(${s})=0$이다.`,
          `$P(${s})=${s ** 4}${s ** 3 < 0 ? "-" : "+"}${Math.abs(s) === 1 ? "" : Math.abs(s ** 3)}a${plug(known.slice(0, 3), s).replace(/^(?=\d)/, "+")}=0$에서 $a=${P[3]}$이고, $P(x)=${polyTex(P)}$이다.`,
        ]
      : [
          `$P(x)=${poly}$${ira(poly!)} 하면 $P(${s})=${plug(P, s)}=0$이므로 인수정리에 의하여 $P(x)$는 $${factorTex(s)}$${eul(factorTex(s))} 인수로 갖는다.`,
        ];
  const parts = mode === 1 ? [P[3]!, -t, c, d] : [-s, -t, c, d];
  if (sum(parts) !== answer || (mode !== 1 && polyTex(P) !== poly))
    throw new Error(`해설이 발문의 다항식과 다르다: ${poly}`);
  const roots = mode === 1 ? P[3]! + t : s + t;
  return {
    branch: mode === 1 ? "미정 계수" : "두 근 찾기",
    difficulty: "응용",
    solution: [
      ...found,
      one.line,
      `몫 $${polyTex(one.quotient)}$에 $x=${t}$${eul(String(t))} 대입하면 $${plug(one.quotient, t)}=0$이므로 $${factorTex(t)}$도 인수이다.`,
      two.line,
      `$P(x)=${shown(s)}${shown(t)}(${polyTex(two.quotient)})$이므로 ${mode === 1 ? `$b=${-t}$, $c=${c}$, $d=${d}$` : `$a$, $b$는 $${-s}$, $${-t}$이고 $c=${c}$, $d=${d}$`}`,
      `따라서 $a+b+c+d=${parts.map((v, i) => plus(v, i === 0)).join("+")}=${answer}$`,
    ].join("\n"),
    mistakes: near(answer, [
      [
        roots + c + d,
        "일차식의 상수항에 함숫값을 0으로 만드는 수를 그대로 썼다",
      ],
      [answer - 2 * c, "이차식의 일차항의 계수의 부호를 잘못 옮겼다"],
      [answer - 2 * d, "이차식의 상수항의 부호를 잘못 옮겼다"],
      ...(mode === 1
        ? ([
            [answer - P[3]!, "a의 값을 더하지 않았다"],
            [answer - 2 * P[3]!, "인수정리로 구한 a의 부호를 잘못 옮겼다"],
          ] as const)
        : []),
      [c + d, "일차식의 상수항을 더하지 않았다"],
      [answer - d, "이차식의 상수항을 더하지 않았다"],
      [answer + 2 * t, "일차식 하나의 상수항의 부호를 잘못 옮겼다"],
      [answer - c, "이차식의 일차항의 계수를 더하지 않았다"],
    ]),
  };
}

// ── 037 두 허근을 가질 정수 조건 ──
/** wn+c<0 을 만족시키는 정수 가운데 경계에 가장 가까운 것 */
const edge = (w: number, c: number): number | null =>
  w === 0 ? null : w < 0 ? Math.floor(c / -w) + 1 : Math.ceil(-c / w) - 1;
function complexRoots(p: HighProblem): Patch {
  // 처음 판의 n 은 D/4 의 상수항의 부호를 바꾼 값이다 — 여기서는 D/4 = (w)(문자) + n 으로 쓴다
  const [n, w] = [-fact(p, "n"), fact(p, "w")];
  const answer = num(p);
  const [eq] = read(/이차방정식 \$([^$]*)=0\$/, p.content);
  const out: [number | null, string][] = [
    [
      -n % w === 0 ? -n / w : answer + (w < 0 ? -1 : 1),
      -n % w === 0
        ? "중근을 갖는 경우까지 넣었다"
        : "부등식의 해에 들지 않는 정수를 골랐다",
    ],
  ];
  const linear = /^x\^\{2\}([+-]\d+)x(.*)$/.exec(eq!);
  let branch = "이차항이 지워짐";
  if (linear) {
    branch = "일차";
    const b = Number(linear[1]);
    // D/4 = (b/2)² - (상수항) 이므로 상수항의 수 부분은 (b/2)² - n 이다
    const c0 = (b / 2) ** 2 - n;
    out.push(
      [
        edge(w, b * b - c0),
        "D/4의 식에 일차항의 계수를 반으로 나누지 않고 넣었다",
      ],
      [
        edge(w, (b / 2) ** 2 + c0),
        "상수항의 괄호를 풀 때 부호를 바꾸지 않았다",
      ],
      [edge(w, b / 2 - c0), "일차항의 계수의 반을 제곱하지 않았다"],
    );
  } else {
    const h = /\(\w([+-]\d+)\)x/.exec(eq!);
    const u = h ? Number(h[1]) : 0;
    const d = u * u - n;
    const cm = 2 * u - w;
    out.push(
      [edge(w, u * u + d), "상수항의 괄호를 풀 때 수의 부호를 바꾸지 않았다"],
      [
        edge(2 * u + cm, n),
        "상수항의 괄호를 풀 때 문자의 부호를 바꾸지 않았다",
      ],
      [edge(-cm, n), "완전제곱식을 전개할 때 가운데 항을 빠뜨렸다"],
      [
        edge(w, 2 * u - d),
        "완전제곱식을 전개할 때 상수항을 제곱하지 않고 2배 했다",
      ],
      [edge(w, -d), "완전제곱식을 전개할 때 상수항을 빠뜨렸다"],
    );
  }
  out.push(
    [-answer, "부등식을 풀 때 부호를 잘못 옮겼다"],
    [
      answer + (w < 0 ? 1 : -1),
      "경계에 가장 가까운 정수를 빠뜨리고 그다음 정수를 골랐다",
    ],
    [
      (-n % w === 0 ? -n / w : answer) +
        (w < 0 ? -1 : 1) * (-n % w === 0 ? 1 : 2),
      "서로 다른 두 실근을 가질 조건으로 부등호를 반대로 썼다",
    ],
  );
  return {
    branch,
    mistakes: near(
      answer,
      out.flatMap(([v, why]) => (v === null ? [] : [[v, why] as const])),
    ),
  };
}

// ── 043 제한된 범위에서의 최대 · 최소 ──
function boundedQuadratic(p: HighProblem): Patch {
  const [a, b] = read(/\$(-?\d+)\\le x\\le (-?\d+)\$/, p.content).map(
    Number,
  ) as [number, number];
  const [body] = read(/이차함수 \$y=([^$]*)\$/, p.content);
  const unknown = body!.endsWith("+k");
  const f = coefs(unknown ? body!.slice(0, -2) : body!);
  const h = -at(f, 1) / (2 * at(f, 2));
  const inside = a <= h && h <= b;
  const [l, r, v] = [evalAt(f, a), evalAt(f, b), evalAt(f, h)];
  const all = inside ? [l, r, v] : [l, r];
  const [M, m] = [Math.max(...all), Math.min(...all)];
  /** 꼭짓점이 범위에 드는지를 거꾸로 본 값들 */
  const wrong = inside ? [l, r] : [l, r, v];
  const [WM, Wm] = [Math.max(...wrong), Math.min(...wrong)];
  const why = inside
    ? "꼭짓점의 함숫값을 빼고 양 끝의 함숫값만 견주었다"
    : "꼭짓점이 범위에 들지 않는데 그 함숫값을 견주었다";
  const answer = num(p);
  if (p.content.includes("일 때, 이 범위에서")) {
    const G = fact(p, "max");
    const k = G - M;
    const lowest = m + k;
    return {
      branch: "미정 상수",
      mistakes: near(answer, [
        [G - WM + Wm, why],
        [k, "최솟값이 아니라 상수 k의 값을 답했다"],
        [m, "상수 k의 값을 더하지 않았다"],
        [m - k, "상수 k의 부호를 잘못 옮겼다"],
        [G + (M - m), "최댓값에서 두 값의 차를 빼지 않고 더했다"],
        [
          inside ? [l, r].find((x) => x + k !== lowest && x !== M)! + k : v + k,
          "최솟값이 아닌 다른 함숫값을 답했다",
        ],
        [M - m, "최댓값과 최솟값의 차를 답했다"],
      ]).filter(([x]) => !Number.isNaN(x)),
    };
  }
  const diff = p.content.includes("최솟값의 차");
  return {
    branch: "합 · 차",
    mistakes: near(
      answer,
      diff
        ? [
            [WM - Wm, why],
            [m - M, "최솟값에서 최댓값을 뺐다"],
            [Math.abs(l - v), "한쪽 끝과 꼭짓점의 함숫값만 견주었다"],
            [Math.abs(r - v), "한쪽 끝과 꼭짓점의 함숫값만 견주었다"],
            [M + m, "k를 뺀 두 값의 차가 아니라 합을 구했다"],
            [b - a, "함숫값이 아니라 범위의 양 끝의 차를 구했다"],
            [Math.abs(v), "꼭짓점의 함숫값에서 k를 뺀 수를 답했다"],
          ]
        : [
            [WM + Wm, why],
            [M - m, "최댓값과 최솟값의 차를 구했다"],
            [M, "최댓값만 답했다"],
            [m, "최솟값만 답했다"],
            [l + v, "한쪽 끝과 꼭짓점의 함숫값만 더했다"],
            [r + v, "한쪽 끝과 꼭짓점의 함숫값만 더했다"],
          ],
    ),
  };
}

// ── 044 두 근과 최댓값 · 최솟값 ──
function quadraticFromRoots(p: HighProblem): Patch {
  const [r1, r2] = read(/두 근은 \$(-?\d+)\$, \$(-?\d+)\$/, p.content).map(
    Number,
  ) as [number, number];
  const [lo, hi] = read(/\$(-?\d+)\\le x\\le (-?\d+)\$/, p.content).map(
    Number,
  ) as [number, number];
  const x = Number(read(/\$f\((-?\d+)\)\$의 값/, p.content)[0]);
  const [a, V] = [fact(p, "a"), fact(p, "V")];
  const g = (t: number) => (t - r1) * (t - r2);
  const used = a * g(lo) === V ? lo : hi;
  const answer = num(p);
  return {
    branch: "한 갈래",
    mistakes: near(answer, [
      [
        q(V * g(x), g(lo + hi - used)),
        "최댓값이나 최솟값이 생기는 끝을 반대로 골랐다",
      ],
      [-answer, "최고차항의 계수의 부호를 잘못 정했다"],
      [g(x), "최고차항의 계수를 1로 보았다"],
      [a * (x + r1) * (x + r2), "두 근의 부호를 바꾸어 인수를 썼다"],
      [V, "구한 식에 넣지 않고 주어진 값을 그대로 답했다"],
      [a, "최고차항의 계수를 답했다"],
    ]),
  };
}

// ── 048 행렬의 성분끼리의 셈 ──
type Mat = number[][];
const matTex = (rows: readonly (readonly (number | string)[])[]) =>
  `\\begin{pmatrix}${rows.map((r) => r.join("&")).join("\\\\")}\\end{pmatrix}`;
function matrixSum(p: HighProblem): Patch {
  const mats = [
    ...p.content.matchAll(/([AB])=\\begin\{pmatrix\}(.*?)\\end\{pmatrix\}/g),
  ].map((m) => m[2]!.split("\\\\").map((r) => r.split("&").map(Number)));
  const [A, B] = mats as [Mat, Mat];
  const mode = fact(p, "mode");
  const answer = num(p);
  const [sa, sb] = [sum(A.flat()), sum(B.flat())];
  const zip = (f: (a: number, b: number) => number | string) =>
    A.map((r, i) => r.map((v, j) => f(v, B[i]![j]!)));
  const total = (m: readonly (readonly number[])[]) => {
    const all = m.flat();
    const kept = all.filter((v) => v !== 0);
    const zero =
      kept.length < all.length ? "성분 $0$은 더해도 합이 그대로이므로 " : "";
    return `${zero}모든 성분의 합은 $${kept
      .map((v, i) => (i ? paren(v) : `${v}`))
      .join("+")}=${answer}$`;
  };
  /** 한 성분의 셈 — 더하거나 빼는 수가 0이면 그대로 적는다 */
  const cell = (a: number, b: number, sign: "+" | "-") =>
    b === 0 ? `${a}` : `${a}${sign}${paren(b)}`;
  if (mode === 3) {
    const plus = zip((a, b) => a + b) as Mat;
    const X = plus.map((r) => r.map((v) => v / 2));
    return {
      branch: "X+Y, X-Y",
      solution: [
        "두 식을 변끼리 더하면 $2X=A+B$이다. 같은 자리의 성분끼리 더하면",
        `$A+B=${matTex(zip((a, b) => cell(a, b, "+")))}=${matTex(plus)}$`,
        `$X=\\dfrac{1}{2}(A+B)$이므로 각 성분에 $\\dfrac{1}{2}$${eul("\\dfrac{1}{2}")} 곱하면 $X=${matTex(X)}$`,
        total(X),
      ].join("\n"),
      mistakes: near(answer, [
        [sa + sb, "2X를 구한 뒤 2로 나누지 않았다"],
        [q(sa - sb, 2), "두 식을 빼서 행렬 Y의 성분의 합을 구했다"],
        [sa - sb, "두 식을 뺀 뒤 2로 나누지도 않았다"],
        [sa, "행렬 A의 성분의 합을 답했다"],
        [sb, "행렬 B의 성분의 합을 답했다"],
        [sum(X[0]!), "첫째 행의 성분만 더했다"],
      ]),
    };
  }
  const form = /(-?\d*)A([+-]\d*)B/.exec(
    mode === 0
      ? read(/행렬 \$([^$]*)\$의 모든/, p.content)[0]!
      : read(/X=([^$]*B)\$/, p.solution)[0]!,
  )!;
  const c = (s: string) => (/\d/.test(s) ? Number(s) : s === "-" ? -1 : 1);
  const [ka, kb] = [c(form[1]!), c(form[2]!)];
  const word = (k: number, name: string) =>
    `${Math.abs(k) === 1 ? "" : Math.abs(k)}${name}`;
  // 음수 배는 빼는 쪽으로 돌려 적는다
  const first = ka > 0 ? "A" : "B";
  const [k1, k2] = ka > 0 ? [ka, kb] : [kb, ka];
  const [M1, M2] = first === "A" ? [A, B] : [B, A];
  const second = first === "A" ? "B" : "A";
  const m1 = M1.map((r) => r.map((v) => k1 * v));
  const m2 = M2.map((r) => r.map((v) => Math.abs(k2) * v));
  const minus = k2 < 0;
  const expr = `${word(k1, first)}${minus ? "-" : "+"}${word(k2, second)}`;
  const X = m1.map((r, i) =>
    r.map((v, j) => v + (minus ? -1 : 1) * m2[i]![j]!),
  );
  const scaled = [[k1, first, m1] as const, [k2, second, m2] as const]
    .filter(([k]) => Math.abs(k) !== 1)
    .map(([k, name, m]) => `$${word(k, name)}=${matTex(m)}$`);
  const given = mode === 0 ? "" : read(/대하여 \$([^$]*)\$를/, p.content)[0]!;
  return {
    branch: mode === 0 ? "바로 셈" : "X의 방정식",
    solution: [
      ...(mode === 0
        ? []
        : mode === 1
          ? [`$${given}$에서 $X=${expr}$`]
          : [
              `$${given}$의 괄호를 풀면 $4X-4A=3X${kb < 0 ? "-" : "+"}${word(kb, "B")}$이므로 $X=${expr}$`,
            ]),
      ...(scaled.length
        ? [`각 성분에 실수를 곱하면 ${scaled.join(", ")}`]
        : []),
      `같은 자리의 성분끼리 ${minus ? "빼면" : "더하면"}`,
      `$${expr}=${matTex(m1.map((r, i) => r.map((v, j) => cell(v, m2[i]![j]!, minus ? "-" : "+"))))}=${matTex(X)}$`,
      total(X),
    ].join("\n"),
    mistakes: near(answer, [
      ...(mode === 0
        ? []
        : ([
            [ka * sa - kb * sb, "행렬 B의 항을 옮길 때 부호를 잘못 붙였다"],
            [-ka * sa + kb * sb, "행렬 A의 항을 옮길 때 부호를 바꾸지 않았다"],
          ] as const)),
      ...(Math.abs(ka) > 1
        ? ([
            [Math.sign(ka) * sa + kb * sb, "행렬 A의 실수배를 빠뜨렸다"],
          ] as const)
        : []),
      ...(Math.abs(kb) > 1
        ? ([
            [ka * sa + Math.sign(kb) * sb, "행렬 B의 실수배를 빠뜨렸다"],
          ] as const)
        : []),
      ...(mode === 0
        ? ([[ka * sa - kb * sb, "두 행렬을 빼지 않고 더했다"]] as const)
        : []),
      [sum(X[0]!), "첫째 행의 성분만 더했다"],
      [sum(X.map((r) => r[0]!)), "첫째 열의 성분만 더했다"],
      [sum(X.map((r, i) => r[i]!)), "행과 열의 번호가 같은 성분만 더했다"],
    ]),
  };
}

// ── 054 항등식의 계수의 합 ──
function shiftedIdentity(p: HighProblem): Patch {
  const [left] = read(/등식 \$([^$=]*)=/, p.content);
  const s = -Number(read(/a\(x([+-]\d+)\)/, p.content)[0]);
  const f = coefs(left!);
  const v = (x: number) => evalAt(f, x);
  const twice = askOf(p) === "a+b" && f.length === 3;
  const answer = num(p);
  return {
    branch: twice ? "두 번 넣기" : "한 번 넣기",
    mistakes: near(
      answer,
      twice
        ? [
            [v(s + 1), "상수항을 빼지 않고 세 계수의 합을 답했다"],
            [v(s + 1) + v(s), "상수항을 빼지 않고 더했다"],
            [v(s + 1) - v(0), "좌변의 상수항을 우변의 상수항으로 보았다"],
            [v(1) - v(s), "우변의 괄호가 아니라 x가 1이 되게 넣었다"],
            [v(s), "상수항의 값을 답했다"],
          ]
        : [
            [v(1), "우변의 괄호가 아니라 x가 1이 되게 넣었다"],
            [v(s), "우변의 괄호가 0이 되는 수를 넣어 상수항만 구했다"],
            [v(s - 1), "우변의 괄호가 -1이 되는 수를 넣었다"],
            [v(1 - s), "괄호 안의 부호를 반대로 보고 수를 정했다"],
            [v(0), "x에 0을 넣어 좌변의 상수항을 답했다"],
            [v(s + 1) - v(s), "상수항을 빼고 나머지 계수만 더했다"],
            [v(s + 2), "우변의 괄호가 2가 되는 수를 넣었다"],
            [v(-1), "x에 -1을 넣었다"],
            [v(s + 1) - v(0), "좌변의 상수항을 빼고 답했다"],
            [
              sum(f.map((c, i) => c * (i > 1 ? i * (s + 1) : (s + 1) ** i))),
              "거듭제곱을 지수와의 곱으로 셈했다",
            ],
          ],
    ),
  };
}

// ── 065 한 허근과 이차방정식 ──
function conjugateRoots(p: HighProblem): Patch {
  const [a, b, u, w, lead] = ["a", "b", "u", "w", "lead"].map((k) =>
    fact(p, k),
  ) as [number, number, number, number, number];
  const ask = askOf(p);
  return {
    branch: "한 갈래",
    mistakes: near(num(p), [
      [askAB(ask, -a, b), "두 근의 합에서 a를 구할 때 부호를 바꾸지 않았다"],
      [
        askAB(ask, a, lead * (u * u - w)),
        "두 허근의 곱에서 허수부분의 제곱을 더하지 않고 뺐다",
      ],
      ...(lead > 1
        ? ([
            [
              askAB(ask, a / lead, b / lead),
              "이차항의 계수를 곱하지 않고 합과 곱을 그대로 썼다",
            ],
          ] as const)
        : []),
      [askAB(ask, a / 2, b), "두 근의 합에서 실수부분을 한 번만 더했다"],
      [askAB(ask, b, a), "a와 b의 값을 서로 바꾸었다"],
      [askAB(flipAsk(ask), a, b), "묻는 식을 잘못 읽어 다른 셈을 했다"],
      [askAB(ask, a, lead * u * u), "두 허근의 곱에서 허수부분을 빠뜨렸다"],
    ]),
  };
}

// ── 070 x축과 한 점에서 만날 조건 ──
function tangentAxis(p: HighProblem): Patch {
  const answer = num(p);
  if ("k1" in p.facts) {
    const [lo, hi] = [fact(p, "k1"), fact(p, "k2")].toSorted(
      (x, y) => x - y,
    ) as [number, number];
    const half = /\(k([+-]\d+)\)x\+(\d+)/.exec(p.content);
    const h = half ? -Number(half[1]) : 0;
    const c = half ? Number(half[2]) : 0;
    const product = p.content.includes("값의 곱");
    return {
      branch: "k의 이차방정식",
      mistakes: near(answer, [
        ...(product
          ? ([
              [lo + hi, "두 값의 곱이 아니라 합을 구했다"],
              [-lo * hi, "두 값의 곱의 부호를 잘못 정했다"],
              [hi, "두 값 중 하나만 구해 답했다"],
              [lo, "두 값 중 하나만 구해 답했다"],
              [h * h - c, "판별식에서 상수항에 4를 곱하지 않았다"],
            ] as const)
          : ([
              [lo, "k의 조건을 확인하지 않고 다른 해를 답했다"],
              [-lo, "인수분해한 식에서 해의 부호를 반대로 읽었다"],
              [lo + hi, "두 해를 더했다"],
              ...(half
                ? ([
                    [
                      h + Math.round(Math.sqrt(c)),
                      "판별식에서 상수항에 4를 곱하지 않았다",
                    ],
                    [h + 4 * c, "제곱근을 구하지 않고 그대로 옮겼다"],
                  ] as const)
                : []),
              [-hi, "해의 부호를 반대로 답했다"],
              [hi - lo, "두 해의 차를 답했다"],
            ] as const)),
      ]),
    };
  }
  const f = coefs(read(/\$y=([^$]*)\+k\$/, p.content)[0]!);
  const [a, b] = [at(f, 2), at(f, 1)];
  return {
    branch: "k의 일차방정식",
    mistakes: near(answer, [
      [q(b * b, a), "D/4의 식에 일차항의 계수를 반으로 나누지 않고 넣었다"],
      [-answer, "k의 부호를 잘못 옮겼다"],
      ...(a > 1
        ? ([
            [q(b * b, 4), "이차항의 계수를 곱하지 않고 판별식을 세웠다"],
          ] as const)
        : []),
      [q(Math.abs(b), 2 * a), "일차항의 계수의 반을 제곱하지 않았다"],
      [q(b * b, 2 * a), "판별식에서 상수항에 4가 아니라 2를 곱했다"],
      [Math.abs(b), "일차항의 계수를 그대로 답했다"],
      [q(b * b * a, 4), "이차항의 계수로 나눌 것을 곱했다"],
    ]),
  };
}

// ── 072 한 허근과 삼차방정식 ──
function cubicByQuadratic(p: HighProblem): Patch {
  const [t, u, v] = [fact(p, "t"), fact(p, "u"), fact(p, "v")];
  const [eq] = read(/삼차방정식 \$([^$]*)=0\$/, p.content);
  const [z] = read(/한 근이 \$([^$]*)\$/, p.content);
  const ask = askOf(p);
  const m = u * u + v * v;
  const [e, k] = [-2 * u, -t];
  const cubic = [m * k, e * k + m, k + e, 1];
  const fixed = fact(p, "mode") === 0; // 상수항을 아는 꼴
  const quad = polyTex([m, e, 1]);
  const im = z!.slice(String(u).length).replace(/^\+/, "");
  const [a, b] = fixed ? [cubic[2]!, cubic[1]!] : [cubic[1]!, cubic[0]!];
  const kx = (c: number) => (c < 0 ? `(k${c})` : `(k+${c})`);
  const signed = (c: number) => (c < 0 ? `${c}` : `+${c}`);
  const mid = `${e}k${signed(m)}`;
  const middle = fixed
    ? [
        `상수항을 비교하면 $${m}k=${cubic[0]}$이므로 $k=${k}$`,
        `$x^{2}$의 계수와 $x$의 계수를 비교하면 $a=k${signed(e)}=${a}$, $b=${mid}=${b}$`,
      ]
    : [
        `$x^{2}$의 계수를 비교하면 $k${signed(e)}=${cubic[2]}$이므로 $k=${k}$`,
        `$x$의 계수와 상수항을 비교하면 $a=${mid}=${a}$, $b=${m}k=${b}$`,
      ];
  const other = (M: number, K: number) =>
    fixed ? askAB(ask, K + e, e * K + M) : askAB(ask, e * K + M, M * K);
  const answer = num(p);
  return {
    branch: "한 허근이 주어진 삼차방정식",
    solution: [
      `$x=${z}$에서 $${factorTex(u)}=${im}$이고, 양변을 제곱하면 $(${factorTex(u)})^{2}=${-v * v}$, 즉 $${quad}=0$이다.`,
      `$${eq}$${eul(eq!)} $${quad}$${ro(quad)} 나눈 몫은 $x$의 계수가 $1$인 일차식이므로 몫을 $x+k$, 나머지를 $px+q$라 하면 ($k$, $p$, $q$는 실수)`,
      `$${eq}=(${quad})(x+k)+px+q$`,
      `이 등식에 $x=${z}$${eul(z!)} 대입하면 $p(${z})+q=0$이다. $p$, $q$가 실수이므로 허수부분에서 $p=0$이고, 따라서 $q=0$이다.`,
      `즉, $${eq}=(${quad})(x+k)$는 $x$에 대한 항등식이고, 우변을 전개하면 $x^{3}+${kx(e)}x^{2}+(${mid})x+${m}k$이다.`,
      ...middle,
      `따라서 $${ask}=${answer}$`,
    ].join("\n"),
    mistakes: near(answer, [
      [askAB(ask, -a, b), "a의 부호를 잘못 옮겼다"],
      [askAB(ask, a, -b), "b의 부호를 잘못 옮겼다"],
      [
        fixed ? askAB(ask, a, e * k) : askAB(ask, e * k, b),
        "x의 계수를 비교할 때 이차식의 상수항을 더하지 않았다",
      ],
      [other(u * u - v * v, k), "허수부분을 제곱할 때 i²=-1을 쓰지 않았다"],
      [other(m, -k), "몫의 상수항의 부호를 잘못 정했다"],
      [askAB(flipAsk(ask), a, b), "묻는 식을 잘못 읽어 다른 셈을 했다"],
    ]),
  };
}

// ── 073 값에 관계없이 중근 ──
function alwaysDouble(p: HighProblem): Patch {
  const [a, b, c] = [fact(p, "a"), fact(p, "b"), fact(p, "c")];
  const ask = askOf(p);
  const s = Math.sign(b);
  return {
    branch: "한 갈래",
    difficulty: "응용",
    mistakes: near(num(p), [
      [askAB(ask, -a, b), "a의 부호를 잘못 정했다"],
      [askAB(ask, a, -b), "b의 부호를 잘못 정했다"],
      [askAB(ask, a, s * Math.abs(a)), "b를 구할 때 a를 제곱하지 않았다"],
      [
        askAB(ask, 2 * a, s * 4 * a * a),
        "완전제곱식의 가운데 항을 2배 하지 않았다",
      ],
      [askAB(flipAsk(ask), a, b), "묻는 식을 잘못 읽어 다른 셈을 했다"],
      [askAB(ask, b, a), "a와 b의 값을 서로 바꾸었다"],
      [c, "주어진 식의 일차항의 계수를 그대로 답했다"],
      [a, "묻는 식에 넣지 않고 a의 값만 답했다"],
    ]),
  };
}

// ── 078 x축과 두 점에서 만날 조건 (정수를 묻는 꼴) ──
function crossAxis(p: HighProblem): Patch {
  const f = coefs(read(/\$y=([^$]*)\+k\$/, p.content)[0]!);
  const [a, b] = [at(f, 2), at(f, 1)];
  const answer = num(p);
  // k<b²/4a (a>0) 또는 k>b²/4a (a<0)
  const from = (limit: Q) =>
    a > 0
      ? Math.ceil(limit.n / limit.d) - 1
      : Math.floor(limit.n / limit.d) + 1;
  const limit = (c: number) => q(Math.sign(a) * c, Math.abs(a));
  const out = a > 0 ? 1 : -1;
  return {
    branch: "정수의 최대 · 최소",
    mistakes: near(answer, [
      [answer + out, "한 점에서 만나는 경우까지 넣었다"],
      [-answer, "부등식을 풀 때 부호를 잘못 옮겼다"],
      [answer + 2 * out, "만나지 않을 조건으로 부등호를 반대로 썼다"],
      [
        from(limit(b * b)),
        "D/4의 식에 일차항의 계수를 반으로 나누지 않고 넣었다",
      ],
      [from(limit(Math.abs(b) / 2)), "일차항의 계수의 반을 제곱하지 않았다"],
      [-(answer + out), "경계가 되는 수의 부호를 바꾸어 답했다"],
    ]),
  };
}

// ── 083 특정 항의 계수 ──
function oneCoefficient(p: HighProblem): Patch {
  const mode = fact(p, "mode");
  const [body] = read(/다항식 \$([^$]*)\$의 전개식/, p.content);
  const deg = Number(
    read(/전개식에서 \$x(?:\^\{(\d)\})?\$/, p.content)[0] ?? 1,
  );
  const fs = [...body!.matchAll(/\(([^()]*)\)/g)].map((m) => m[1]!);
  const answer = num(p);
  /** 차수마다 곱해지는 두 계수 */
  const parts = (f: readonly number[], g: readonly number[]) =>
    f.map((c, i) => [c, at(g, deg - i)] as const).filter(([c, d]) => c * d);
  const total = (xs: readonly (readonly [number, number])[]) =>
    sum(xs.map(([c, d]) => c * d));
  if (mode === 2) {
    const f = coefs(fs[0]!.replace(/\+a$/, ""));
    const g = coefs(fs[1]!);
    const V = Number(read(/계수가 \$(-?\d+)\$일 때/, p.content)[0]);
    const xs = parts(f, g);
    const K = at(g, deg);
    return {
      branch: "미정 계수",
      mistakes: near(answer, [
        ...xs.map(
          ([c, d]) =>
            [
              q(V - total(xs) + c * d, K),
              `계수 ${c}${gwa(`${c}`)} ${d}의 곱을 빠뜨렸다`,
            ] as const,
        ),
        [q(V + total(xs), K), "이미 구한 계수를 옮길 때 부호를 바꾸지 않았다"],
        [-answer, "a의 부호를 잘못 옮겼다"],
        [V - total(xs), "a에 곱해진 계수로 나누지 않았다"],
        [V, "주어진 계수를 그대로 답했다"],
        [
          q(V - sum(xs.map(([c, d]) => Math.abs(c * d))), K),
          "음수인 곱을 양수로 셈했다",
        ],
      ]),
    };
  }
  let [f, g] = [coefs(fs[0]!), coefs(fs[1]!)];
  const extra: (readonly [number, string])[] = [];
  if (mode === 0) {
    const [h, k] = [at(f, 0), at(g, 0)];
    g = coefs(fs[2]!);
    f = [h * k, h + k, 1];
    extra.push(
      [
        total(parts([h * k, -(h + k), 1], g)),
        "앞의 두 일차식을 곱할 때 일차항의 부호를 잘못 정했다",
      ],
      [
        total(parts([-h * k, h + k, 1], g)),
        "앞의 두 일차식을 곱할 때 상수항의 부호를 잘못 정했다",
      ],
    );
  }
  const xs = parts(f, g);
  return {
    branch: mode === 0 ? "세 식의 곱" : "두 식의 곱",
    mistakes: near(answer, [
      ...xs.map(
        ([c, d]) =>
          [
            answer - c * d,
            `계수 ${c}${gwa(`${c}`)} ${d}의 곱을 빠뜨렸다`,
          ] as const,
      ),
      ...extra,
      [sum(xs.map(([c, d]) => Math.abs(c * d))), "계수의 부호를 빼고 셈했다"],
      [-answer, "모든 곱의 부호를 반대로 셈했다"],
      [
        total(f.map((c, i) => [c, at(g, deg + 1 - i)] as const)),
        "차수가 하나 높은 항의 계수를 구했다",
      ],
    ]),
  };
}

// ── 086 네 일차식의 곱과 완전제곱식 ──
function squareOfQuadratic(p: HighProblem): Patch {
  const [h, k, s, t] = [fact(p, "h"), fact(p, "k"), fact(p, "s"), fact(p, "t")];
  const both = p.content.includes("$k+f(");
  const value = (S: number, H: number) => t * t + S * t + H;
  const add = both ? k : 0;
  const answer = num(p);
  return {
    branch: "한 갈래",
    mistakes: near(answer, [
      [value(s, 0) + add, "치환한 식에 더해야 할 상수를 빠뜨렸다"],
      [value(-s, h) + add, "이차식의 일차항의 부호를 잘못 옮겼다"],
      [value(s, -h) + add, "완전제곱식의 상수항의 부호를 잘못 정했다"],
      both
        ? [value(s, h), "k의 값을 더하지 않았다"]
        : [value(s, h) + k, "f의 함숫값에 k까지 더했다"],
      [value(s, h) ** 2 + add, "f의 함숫값이 아니라 그 제곱을 구했다"],
      [k, "k의 값만 답했다"],
      [
        value(s, 2 * h) + add,
        "가운데 항의 계수의 반이 아니라 전체를 상수로 썼다",
      ],
    ]),
  };
}

// ── 088 직선과 만나지 않을 조건 ──
function missLine(p: HighProblem): Patch {
  const [fs, ls] = read(
    /이차함수 \$y=([^$]*)\$의 그래프와 직선 \$y=([^$]*)\$/,
    p.content,
  );
  const f = coefs(fs!);
  const [a, b, c] = [at(f, 2), at(f, 1), at(f, 0)];
  const answer = num(p);
  const naturals = (ok: (k: number) => boolean) =>
    Array.from({ length: 200 }, (_, i) => i + 1).filter(ok);
  const least = p.content.includes("최솟값");
  const pick = (ok: (k: number) => boolean) => {
    const ks = naturals(ok);
    return least ? (ks[0] ?? 0) : ks.length;
  };
  const slope = ls!.startsWith("kx");
  if (slope) {
    const d = Number(ls!.slice(2) || 0);
    const D = (k: number, B = b, C = c - d, four = 4) =>
      (B - k) ** 2 - four * a * C;
    return {
      branch: "기울기가 미정",
      mistakes: near(answer, [
        [pick((k) => D(k) <= 0), "한 점에서 만나는 경우까지 넣었다"],
        [
          naturals((k) => D(k) < 0).length +
            naturals((k) => D(1 - k) < 0).length,
          "0 이하의 정수까지 세었다",
        ],
        [
          pick((k) => D(k, 0) < 0),
          "이차함수의 일차항을 옮기지 않고 판별식을 세웠다",
        ],
        [
          pick((k) => D(k, b, c - d, 1) < 0),
          "판별식에서 상수항에 4를 곱하지 않았다",
        ],
        [
          pick((k) => D(k, b, c + d) < 0),
          "직선의 상수항을 옮길 때 부호를 바꾸지 않았다",
        ],
        [pick((k) => D(k, -b) < 0), "일차항을 옮길 때 부호를 바꾸지 않았다"],
        [
          Math.round(2 * Math.sqrt(4 * a * (c - d))),
          "k의 값의 범위의 양 끝의 차를 답했다",
        ],
        [answer + 1, "k의 값의 범위의 끝에 있는 정수를 하나 더 세었다"],
        [answer - 1, "조건을 만족시키는 자연수를 하나 빠뜨렸다"],
      ]).filter(([v]) => v !== 0),
    };
  }
  const m = coefs(ls!.replace(/\+k$/, ""))[1]!;
  const D = (k: number, B: number, four = 4) => B * B - four * a * (c - k);
  const B = b - m;
  return {
    branch: "절편이 미정",
    mistakes: near(answer, [
      [pick((k) => D(k, B) <= 0), "한 점에서 만나는 경우까지 넣었다"],
      [pick((k) => D(k, b) < 0), "직선의 일차항을 옮기지 않고 판별식을 세웠다"],
      [
        pick((k) => D(k, b + m) < 0),
        "직선의 일차항을 옮길 때 부호를 바꾸지 않았다",
      ],
      [pick((k) => D(k, B, 1) < 0), "판별식에서 상수항에 4를 곱하지 않았다"],
      [pick((k) => D(k, B, 2) < 0), "판별식에서 상수항에 2만 곱했다"],
      [
        answer + (least ? -1 : 1),
        least ? "범위에 들지 않는 정수를 골랐다" : "자연수가 아닌 0까지 세었다",
      ],
      [answer + (least ? 1 : -1), "경계에 가장 가까운 자연수를 빠뜨렸다"],
      [Math.abs(c), "이차함수의 상수항을 그대로 답했다"],
    ]).filter(([v]) => v !== 0),
  };
}

/** 유형 번호 → [처음 판의 차시, 새 판으로 고치는 함수, 옮길 차시] */
export const REVISED_ROUND2: Record<string, Revision> = {
  "H1-002": ["나머지와 인수정리(1)", squareAndLinear, "나머지와 인수정리(2)"],
  "H1-007": ["곱셈공식의 변형", powerSums],
  "H1-008": ["순열", multiplesFromDigits],
  "H1-009": ["절댓값 기호를 포함한 일차부등식", twoAbsolutes],
  "H1-015": ["미지수가 2개인 연립이차방정식(2)", factoredSystem],
  "H1-018": ["조합", countEquation],
  "H1-019": ["경우의 수", divisorCount],
  "H1-023": ["경우의 수", diceSums],
  "H1-026": ["음수의 제곱근", negativeRoots],
  "H1-028": ["이차함수의 최대·최소(2)", rectanglePerimeter],
  "H1-036": ["삼차방정식과 사차방정식(1)", quarticRoots],
  "H1-037": ["이차방정식의 판별식", complexRoots],
  "H1-043": ["이차함수의 최대·최소(1)", boundedQuadratic],
  "H1-044": ["이차함수의 최대·최소(1)", quadraticFromRoots],
  "H1-047": ["복잡한 식의 인수분해(2)", quarticFactors],
  "H1-048": ["행렬의 덧셈, 뺄셈과 실수배", matrixSum],
  "H1-054": ["항등식", shiftedIdentity],
  "H1-065": ["이차방정식의 근과 계수의 관계", conjugateRoots],
  "H1-070": ["이차방정식과 이차함수의 관계", tangentAxis],
  // 나눗셈과 계수 비교로 풀므로 근과 계수의 관계(정밀검토 차시 HC10217)가 아니라 HC10215 에 둔다.
  "H1-072": [
    "삼차방정식의 근과 계수의 관계",
    cubicByQuadratic,
    "삼차방정식과 사차방정식(2)",
  ],
  "H1-073": ["이차방정식의 판별식", alwaysDouble],
  "H1-078": ["이차방정식과 이차함수의 관계", crossAxis],
  "H1-083": ["다항식의 곱셈", oneCoefficient],
  "H1-086": ["복잡한 식의 인수분해(1)", squareOfQuadratic],
  "H1-088": ["이차방정식과 이차함수의 관계", missLine],
  "H1-089": ["미지수가 2개인 연립이차방정식(2)", factoredSystem],
};

export const generateHighGapRevisionRound2 = (
  id: string,
  seed: number,
  variant = 0,
): RevisedProblem => generateHighGapRevision(id, seed, variant, REVISED_ROUND2);
