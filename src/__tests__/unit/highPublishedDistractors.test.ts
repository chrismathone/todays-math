// @vitest-environment node
/**
 * 공개 문항을 고쳐 바꾸는 판(a75dd82… → 지금 명부)의 객관식 새 행마다, 오답 설명이 말한 잘못을 끝까지 따라가
 * 다시 계산하고 그 값이 설명이 붙은 보기와 같은지 본다. 계산은 이 파일이 발문에서 수를 읽어 따로 한다 — 엔진의
 * 함수를 부르지 않는다. 모르는 설명이 나오면 실패한다(새 설명에는 계산을 함께 적는다).
 *
 * 옛 행 가운데 고치지 않은 것은 여기서 보지 않는다(얼려 있어 바뀌지 않는다 — `highPublishedPins.test.ts`).
 */
import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { readItemManifest } from "../../../scripts/qa/high-items/adoption/entries";
import { replayBatch } from "../../../scripts/qa/high-items/adoption/manifest";
import { readPublished } from "../../../scripts/qa/high-items/adoption/published";
import { diffManifests } from "../../../scripts/qa/high-items/adoption/swap";
import type { PendingAdoptionItem } from "@/lib/examStudy/storePendingAdoption";

const OLD = "a75dd82cfa304ec11afdffa3d0beab26301766edfd1b9c21867948fb4bcb4709";
const MARKS = ["①", "②", "③", "④", "⑤"];

/* ── 다항식(차수 높은 쪽부터의 계수) ─────────────────────────────────── */
type P = number[];
/** «x^3+x^2-5x+3» 꼴. 빠진 차수는 0 */
function poly(s: string): P {
  const terms = s.replace(/\s|\$/g, "").match(/[+-]?[^+-]+/g) ?? [];
  const by = new Map<number, number>();
  for (const t of terms) {
    const m = /^([+-]?)(\d*)(x(?:\^(\d+))?)?$/.exec(t);
    if (!m) throw new Error(`다항식이 아니다: ${s}`);
    const deg = m[3] ? Number(m[4] ?? 1) : 0;
    const c = (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1);
    by.set(deg, (by.get(deg) ?? 0) + c);
  }
  const top = Math.max(0, ...by.keys());
  return Array.from({ length: top + 1 }, (_, i) => by.get(top - i) ?? 0);
}
const trim = (p: P) => {
  const i = p.findIndex((c) => c !== 0);
  return i < 0 ? [0] : p.slice(i);
};
const key = (p: P) => trim(p).join(",");
const pad = (p: P, n: number) => [...Array(Math.max(0, n - p.length)).fill(0), ...p];
const add = (a: P, b: P) => {
  const n = Math.max(a.length, b.length);
  const [x, y] = [pad(a, n), pad(b, n)];
  return x.map((c, i) => c + y[i]!);
};
const neg = (a: P) => a.map((c) => -c);
const sub = (a: P, b: P) => add(a, neg(b));
const mul = (a: P, b: P) => {
  const out = Array(a.length + b.length - 1).fill(0) as number[];
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
  return out;
};
/**
 * 세로셈. `flip` 이면 `step` 번째 뺄셈에서 몫의 항 바로 아래로 `offset` 칸 내려간 항을 빼지 않고 더한다.
 */
function divide(n: P, d: P, flip?: { step: number; offset: number }) {
  const r = [...n];
  const steps = n.length - d.length + 1;
  const q: number[] = [];
  for (let i = 0; i < steps; i++) {
    const c = r[i]! / d[0]!;
    q.push(c);
    d.forEach((x, j) => {
      r[i + j] += (flip?.step === i && flip.offset === j ? 1 : -1) * c * x;
    });
  }
  return { q, r: r.slice(steps) };
}
/** 조립제법 — 왼쪽의 수 `k`. `skipMul` 이면 왼쪽의 수를 곱하지 않고 앞 열의 아래 줄의 수를 그대로 더한다. */
function synthetic(a: P, k: number, skipMul = false) {
  const bottom: number[] = [];
  a.forEach((x, i) => bottom.push(i === 0 ? x : x + (skipMul ? 1 : k) * bottom[i - 1]!));
  return bottom;
}
const at = (p: P, x: number) => p.reduce((s, c) => s * x + c, 0);

/* ── 보기 · 발문 읽기 ──────────────────────────────────────────────── */
function choicesOf(content: string) {
  const out = new Map<string, string>();
  for (const line of content.split("\n")) {
    const m = /^([①②③④⑤])\s*(.+)$/.exec(line.trim());
    if (m) out.set(m[1]!, m[2]!);
  }
  return out;
}
const num = (s: string) => Number(s.replace(/\$/g, "").trim());
/** `\begin{array}…\end{array}` 의 줄과 칸 */
function table(content: string) {
  const body = /\\begin\{array\}\{[^}]*\}([\s\S]*?)\\end\{array\}/.exec(content)![1]!;
  return body
    .split("\\\\")
    .map((row) => row.replace("\\hline", "").split("&").map((c) => c.trim()));
}
const int = (s: string) => Number(s);
/** «+4» · «-» · «» 를 정수로(빈칸은 1) */
const coef = (s: string) => (s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s));

type Calc = (content: string) => Record<string, string | number | P | [P, number]>;
/** 보기의 값과 같은가 */
function same(want: string | number | P | [P, number], choice: string) {
  if (typeof want === "number") return Math.abs(num(choice) - want) < 1e-9;
  if (typeof want === "string") return choice === want;
  if (Array.isArray(want[0])) {
    const m = /^몫은 \$(.+?)\$, 나머지는 \$(.+?)\$$/.exec(choice);
    return !!m && key(poly(m[1]!)) === key(want[0] as P) && num(m[2]!) === want[1];
  }
  return key(poly(choice)) === key(want as P);
}

/* ── 유형마다 잘못을 따라 다시 계산 ─────────────────────────────────── */
const CALCS: Record<string, Calc> = {
  "h1-mcq-0102-four-linear-pair-sum": (c) => {
    const p = [...c.matchAll(/\(x([+-]\d+)\)/g)].map((m) => int(m[1]!));
    const T = int(/계수가 \$(-?\d+)\$/.exec(c)![1]!);
    const s1 = p.reduce((s, x) => s + x, 0);
    const e2 = p[0]! * p[1]! + p[0]! * p[2]! + p[1]! * p[2]!;
    const a = T - s1;
    return {
      정답: e2 + a * s1,
      "$a$가 든 곱을 빠뜨렸다.": e2,
      "$a$가 들지 않은 곱을 빠뜨렸다.": a * s1,
      "$a$와 다른 상수항의 합을 곱하지 않고 $a$만 더했다.": e2 + a,
      "$a$의 부호를 반대로 구했다.": e2 - a * s1,
    };
  },
  "h1-mcq-0105-dividend-from-quotient": (c) => {
    const m = /\$A\$를 \$(.+?)\$(?:으로|로) 나누었을 때의 몫이 \$(.+?)\$이고 나머지가 \$(.+?)\$이다/.exec(c)!;
    const [D, Q, R] = [poly(m[1]!), poly(m[2]!), poly(m[3]!)];
    return {
      정답: add(mul(D, Q), R),
      "나머지를 더하지 않았다.": mul(D, Q),
      "나머지를 더하지 않고 뺐다.": sub(mul(D, Q), R),
      "몫과 나머지의 자리를 바꾸어 썼다.": add(mul(D, R), Q),
      "나머지에도 나누는 식을 곱했다.": mul(D, add(Q, R)),
      "나머지를 나누는 식에 더한 뒤 몫을 곱했다.": mul(add(D, R), Q),
    };
  },
  "h1-mcq-0105-remainder-by-quadratic": (c) => {
    const m = /^\$(.+?)\$(?:을|를) \$(.+?)\$(?:으로|로) 나누었을 때의 나머지는/.exec(c)!;
    const [N, D] = [poly(m[1]!), poly(m[2]!)];
    const ok = divide(N, D);
    return {
      정답: ok.r,
      "나머지가 아니라 몫을 답으로 썼다.": ok.q,
      "첫째 뺄셈에서 $x$의 항을 빼지 않고 더했다.": divide(N, D, { step: 0, offset: 2 }).r,
      "둘째 뺄셈에서 $x$의 항을 빼지 않고 더했다.": divide(N, D, { step: 1, offset: 1 }).r,
      "둘째 뺄셈에서 상수항을 빼지 않고 더했다.": divide(N, D, { step: 1, offset: 2 }).r,
      "마지막 뺄셈에서 빼는 차례를 바꾸어 부호가 모두 반대가 되었다.": neg(ok.r),
    };
  },
  "h1-mcq-0105-divisor-from-quotient": (c) => {
    const m = /^\$(.+?)\$(?:을|를) 다항식 \$B\$로 나누었을 때의 몫이 \$(.+?)\$이고 나머지가 \$(.+?)\$이다/.exec(c)!;
    const [N, Q, R] = [poly(m[1]!), poly(m[2]!), poly(m[3]!)];
    const direct = divide(N, Q).q;
    return {
      정답: divide(sub(N, R), Q).q,
      "나머지를 빼지 않고 처음의 식을 몫으로 바로 나누어 그 몫을 답으로 썼다.": direct,
      "처음의 식을 몫으로 먼저 나누고, 그 몫에서 나머지를 뺐다.": sub(direct, R),
      "처음의 식을 몫으로 먼저 나누고, 그 몫에 나머지를 더했다.": add(direct, R),
      "관계식에서 나머지를 빼지 않고 더한 식을 몫으로 나누었다.": divide(add(N, R), Q).q,
      "첫째 뺄셈에서 $x^2$의 항을 빼지 않고 더했다.": divide(sub(N, R), Q, { step: 0, offset: 1 }).q,
      "둘째 뺄셈에서 $x$의 항을 빼지 않고 더했다.": divide(sub(N, R), Q, { step: 1, offset: 1 }).q,
    };
  },
  "h1-mcq-0105-quadratic-divisors-of-quartic": (c) => {
    const f = poly(`x^4${/\$x\^4(.*?)\$가/.exec(c)![1]!}`);
    const [m, n] = [f[2]!, f[4]!];
    const root = Math.sqrt(n);
    // (x^2+px+q)(x^2-px+q) = x^4 + (2q-p^2)x^2 + q^2 — 자연수 p
    const found = [root, -root].flatMap((q) => {
      const p2 = 2 * q - m;
      const p = Math.sqrt(p2);
      return p2 > 0 && Number.isInteger(p) ? [{ p, q }] : [];
    });
    const sum = (xs: { p: number; q: number }[], f: (x: { p: number; q: number }) => number) =>
      xs.reduce((s, x) => s + f(x), 0);
    return {
      정답: sum(found, (x) => x.p),
      "상수항의 양의 제곱근을 답으로 썼다.": root,
      "몫 $x^2-px+r$의 $x$의 계수의 절댓값도 $p$의 값으로 보아 두 번 더했다.": 2 * sum(found, (x) => x.p),
      "$p$의 값에 $q$의 값을 더했다.": sum(found, (x) => x.p + x.q),
      "$p$의 값의 합에 양수인 $q$의 값을 더했다.":
        sum(found, (x) => x.p) + sum(found.filter((x) => x.q > 0), (x) => x.q),
      "$p^2$의 값을 답으로 썼다.": sum(found, (x) => x.p ** 2),
      "$p$의 값이 아니라 $p^2$의 값을 모두 더했다.": sum(found, (x) => x.p ** 2),
      "상수항이 음수인 경우만 조사했다.": sum(found.filter((x) => x.q < 0), (x) => x.p),
      "상수항이 양수인 경우만 조사했다.": sum(found.filter((x) => x.q > 0), (x) => x.p),
    };
  },
  "h1-mcq-0106-read-the-table": (c) => {
    const [first, second, last] = table(c);
    const a = first!.slice(1).map(int);
    const b = second!.slice(2).map(int);
    const q = last!.slice(1).map(int);
    const r = q.pop()!;
    return {
      정답: [q, r],
      "첫 줄을 아래 줄로 잘못 보고 첫 줄의 수로 몫과 나머지를 읽었다.": [a.slice(0, 3), a[3]!],
      "둘째 줄의 수를 몫의 계수로 읽었다.": [b, r],
      "나머지를 둘째 줄의 마지막 수로 읽었다.": [q, b[2]!],
      "나머지의 부호를 바꾸었다.": [q, -r],
    };
  },
  "h1-mcq-0106-quotient-with-missing-terms": (c) => {
    const m = /^\$(.+?)\$(?:을|를) \$x([+-]\d+)\$(?:으로|로) 나누었을 때의 몫은/.exec(c)!;
    const N = poly(m[1]!);
    const k = -int(m[2]!);
    const ok = synthetic(N, k);
    const r = ok.pop()!;
    const flipped = synthetic(N, -k);
    flipped.pop();
    const skip = synthetic(N, k, true);
    skip.pop();
    return {
      정답: ok,
      "왼쪽에 쓰는 수의 부호를 반대로 하였다.": flipped,
      "첫 줄의 앞의 네 수를 몫의 계수로 읽었다.": N.slice(0, 4),
      "빠진 항의 자리에 $0$을 쓰지 않았고, 아래 줄의 수를 모두 몫의 계수로 읽었다.": synthetic(
        N.filter((x) => x !== 0),
        k,
      ),
      "나머지를 몫의 상수항에 더하였다.": add(ok, [r]),
      "왼쪽의 수를 곱하지 않고 앞 열의 아래 줄의 수를 그대로 더하였다.": skip,
    };
  },
  "h1-mcq-0106-dividend-from-two-rows": (c) => {
    const [, second, last] = table(c);
    const b = second!.slice(2).map(int);
    const bottom = last!.slice(1).map(int);
    const k = b[0]! / bottom[0]!;
    /** 왼쪽의 수가 `h` 라고 보고 둘째 줄을 다시 셈해 첫 줄을 되찾는다. */
    const recover = (h: number) =>
      bottom.map((x, i) => (i === 0 ? x : x - h * bottom[i - 1]!));
    const f = recover(k);
    return {
      정답: at(f, -k),
      "첫 줄을 되찾지 않고 아래 줄의 수를 첫 줄에 써서 조립제법을 하였다.": at(bottom, -k),
      "$f(x)$의 상수항을 나머지로 썼다.": f[3]!,
      "처음의 표에 있는 나머지를 그대로 썼다.": bottom[3]!,
      "처음의 나머지의 부호만 바꾸었다.": -bottom[3]!,
      // 왼쪽의 수를 -k 로 보았으니 «x+k» 는 x-(-k)... 가 아니라 그 학생에게는 x+(-k) = x-k 다.
      "$k$의 부호를 반대로 정하고, 그 수로 둘째 줄을 다시 계산하여 첫 줄을 되찾은 뒤 $x+k$로 나누었다.": at(
        recover(-k),
        k,
      ),
    };
  },
  "h1-mcq-0106-unknowns-on-both-sides": (c) => {
    const m =
      /\$x\^3([+-]\d*)x\^2\+ax([+-]\d+)\$(?:을|를) \$x-k\$로 나누었을 때의 몫이 \$x\^2([+-]\d*)x\+b\$이고 나머지가 \$(-?\d+)\$/.exec(
        c,
      )!;
    const [A, C, P, R] = [coef(m[1]!), int(m[2]!), coef(m[3]!), int(m[4]!)];
    // 조립제법: 1, A+k = P, a + kP = b, C + kb = R
    const k = P - A;
    const b = (R - C) / k;
    const wrongK = A - P;
    const bWrongK = (R - C) / wrongK;
    return {
      정답: b - k * P,
      [`$${A}+k=${P}$에서 이항하면서 부호를 잘못 옮겨 $k=${wrongK}$으로 보았다.`]: bWrongK - wrongK * P,
      [`$${C}+bk=${R}$에서 $${C}$를 옮길 때 부호를 바꾸지 않았다.`]: (R + C) / k - k * P,
      "첫 줄의 수를 구할 때 둘째 줄의 수를 빼지 않고 더했다.": b + k * P,
      "몫의 일차항의 계수에 $k$를 곱하지 않았다.": b - P,
      "아래 줄의 수를 첫 줄의 수로 읽었다.": b,
      // 앞 열의 아래 줄의 수(몫의 일차항의 계수 P) 대신 첫 줄의 수(나뉘는 식의 x^2 의 계수 A)를 곱했다.
      "$x$의 계수의 열에서 몫의 일차항의 계수 대신 $x^2$의 계수를 $k$에 곱하였다.": b - k * A,
    };
  },
  "h1-mcq-0106-least-coefficient-by-divisors": (c) => {
    const m = /bx\+(\d+)\$를 \$x-k\$로 나누면 나누어떨어지고 몫은 \$x\^2\+(\d+)x\+c\$/.exec(
      c.replace("을 $x-k$", "를 $x-k$"),
    )!;
    const [N, P] = [int(m[1]!), int(m[2]!)];
    // k = -m (m은 N의 양의 약수): c = N/m, b = c - kP = N/m + mP
    const ms = Array.from({ length: N }, (_, i) => i + 1).filter((d) => N % d === 0);
    const value = (d: number) => N / d + d * P;
    const best = Math.min(...ms.map(value));
    const argmin = ms.filter((d) => value(d) === best);
    return {
      정답: best,
      [`$b+${P}k=c$에서 $b$를 구할 때 부호를 잘못 옮겨 $b=c+${P}k$로 놓았다.`]: Math.min(
        ...ms.map((d) => N / d - d * P),
      ),
      "$b$가 가장 작아지는 약수 $m$을 빠뜨리고 조사했다.": Math.min(
        ...ms.filter((d) => !argmin.includes(d)).map(value),
      ),
      "$k=-1$인 경우만 조사했다.": value(1),
      "$c=1$인 경우만 조사했다.": value(N),
      // k = m 을 양수로: c = -N/m, b = c - mP
      "$k$를 양의 정수로 보고 $m=k$로 놓았다.": Math.min(...ms.map((d) => -N / d - d * P)),
    };
  },
  "h1-mcq-0106-exact-twice-by-the-same-divisor": (c) => {
    const N = int(/bx\+(\d+)\$/.exec(c)![1]!);
    const divisors = Array.from({ length: N }, (_, i) => i + 1).filter((d) => N % d === 0);
    // (x-k)^2 (x-r) 의 상수항 -k^2 r = N → k^2 이 N 을 나눈다
    const twice = divisors.filter((d) => N % (d * d) === 0);
    return {
      정답: 2 * twice.length,
      "음의 정수를 빠뜨렸다.": twice.length,
      "$k$가 $1$ 또는 $-1$인 경우를 빠뜨렸다.": 2 * twice.length - 2,
      "한 번만 나누어떨어지는 조건으로 보고 양의 약수만 세었다.": divisors.length,
      "한 번만 나누어떨어지는 조건으로 보아 상수항의 약수인 정수를 모두 세었다.": 2 * divisors.length,
    };
  },
  "h1-mcq-0206-real-cube-of-imaginary-root": (c) => {
    const m = /\$b([+-]\d*)a=(-?\d+)\$/.exec(c)!;
    const [s, t] = [coef(m[1]!), int(m[2]!)];
    // z = p+qi, z^3 의 허수부분 0 → q^2 = 3p^2 · a = -2p · b = p^2+q^2 = a^2 → a^2 + s a - t = 0, a ≠ 0
    const roots = (w: number) => {
      // w a^2 + s a - t = 0
      const d = s * s + 4 * w * t;
      if (d < 0) return [];
      const xs = [(-s + Math.sqrt(d)) / (2 * w), (-s - Math.sqrt(d)) / (2 * w)];
      return [...new Set(xs.map((x) => Math.round(x * 1e9) / 1e9))].filter((x) => x !== 0);
    };
    const sum = (xs: number[]) => xs.reduce((u, x) => u + x, 0);
    const a = roots(1);
    const z3 = (x: number) => {
      const p = -x / 2;
      return p ** 3 - 3 * p * 3 * p * p;
    };
    return {
      정답: sum(a),
      "두 값의 합 대신 곱을 구했다.": a.reduce((u, x) => u * x, 1),
      "음수인 값만 답으로 보았다.": sum(a.filter((x) => x < 0)),
      "인수분해한 뒤 근의 부호를 바꾸지 않았다.": -sum(a),
      "두 값의 절댓값을 더했다.": sum(a.map(Math.abs)),
      // q^2 = p^2 → b = 2p^2 = a^2/2
      "$z^3$을 전개할 때 허수부분의 계수 $3$을 빠뜨려 $q^2=p^2$으로 놓았다.": sum(roots(1 / 2)),
      // p^2 = 3q^2 → b = p^2 + p^2/3 = a^2/3
      "$z^3$의 허수부분 대신 실수부분을 $0$으로 놓아 $p^2=3q^2$으로 놓았다.": sum(roots(1 / 3)),
      // b = p^2 = a^2/4
      "$b=p^2+q^2$에서 $q^2$을 빠뜨렸다.": sum(roots(1 / 4)),
      "$a$ 대신 $b$의 값을 더했다.": sum(a.map((x) => x * x)),
      "$a$ 대신 $z^3$의 값을 더했다.": sum(a.map(z3)),
    };
  },
};

it("고쳐 바꾼 객관식 문항마다 정답과 오답 넷을 발문에서 따로 다시 계산한 값이 그 보기와 같다", async () => {
  const swap = diffManifests(readPublished(OLD), readItemManifest());
  const added = new Set(swap.batches.flatMap((s) => s.added.map((r) => r.externalId)));
  const items: PendingAdoptionItem[] = [];
  for (const s of swap.batches)
    if (s.key.endsWith("/객관식"))
      for (const item of await replayBatch(s.next))
        if (added.has(item.externalId)) items.push(item);
  const bad: string[] = [];
  const seen = new Map<string, number>();
  for (const item of items) {
    const details = item.metadata.details as {
      generation: { familyId: string };
      distractorMarks: readonly string[];
    };
    const id = details.generation.familyId;
    const calc = CALCS[id];
    if (!calc) {
      bad.push(`${id}: 계산이 없다`);
      continue;
    }
    seen.set(id, (seen.get(id) ?? 0) + 1);
    const want = calc(item.content);
    const choices = choicesOf(item.content);
    if (!same(want.정답!, choices.get(item.answer)!))
      bad.push(`${id} ${item.externalId.slice(-8)} 정답 ${item.answer}`);
    if (details.distractorMarks.length !== 4) bad.push(`${id}: 오답 설명이 넷이 아니다`);
    for (const d of details.distractorMarks) {
      const [mark, why] = [d.slice(0, 1), d.slice(2)];
      const value = want[why];
      if (value === undefined) bad.push(`${id}: 계산을 모르는 설명 «${why}»`);
      else if (!MARKS.includes(mark) || !same(value, choices.get(mark) ?? ""))
        bad.push(`${id} ${item.externalId.slice(-8)} ${mark} «${why}» → ${JSON.stringify(value)} · 보기 ${choices.get(mark)}`);
    }
  }
  expect(bad).toEqual([]);
  // 고쳐 바꾼 객관식은 열두 유형 마흔세 문항이다(보고서 §1).
  expect(items).toHaveLength(43);
  expect(seen.size).toBe(12);
}, 240_000);

it("다시 계산하는 함수는 잘못을 바꾸면 값도 바뀐다 — 설명과 계산이 서로를 베끼지 않는다", () => {
  const c = "$x^3+x^2+2x+2$를 $x^2-x+3$으로 나누었을 때의 나머지는?";
  const want = CALCS["h1-mcq-0105-remainder-by-quadratic"]!(c);
  expect(key(want.정답 as P)).toBe(key(poly("x-4")));
  expect(key(want["첫째 뺄셈에서 $x$의 항을 빼지 않고 더했다."] as P)).toBe(key(poly("7x-4")));
  expect(key(want["둘째 뺄셈에서 $x$의 항을 빼지 않고 더했다."] as P)).toBe(key(poly("-3x-4")));
  const rows = "$\\begin{array}{r|rrrr}k&\\square&\\square&\\square&\\square\\\\ &&4&-4&8\\\\ \\hline &1&-1&2&3\\end{array}$";
  const two = CALCS["h1-mcq-0106-dividend-from-two-rows"]!(rows);
  expect(two.정답).toBe(-173);
  expect(
    two["$k$의 부호를 반대로 정하고, 그 수로 둘째 줄을 다시 계산하여 첫 줄을 되찾은 뒤 $x+k$로 나누었다."],
  ).toBe(115);
});
