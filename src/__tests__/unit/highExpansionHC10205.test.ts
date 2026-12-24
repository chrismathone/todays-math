// @vitest-environment node
/**
 * HC10205 음수의 제곱근 — 확장 판(`common1/x205.ts` · `x205extra.ts`)의 차시 시험.
 * 공통 검사(검산 · 변조 · 겹침 · 상한 · 표기)는 `highExpansion.test.ts`가 모든 차시에 돌린다. 여기서는 이 차시의
 * 칸별 문항 수, 깨진 조사 · 어미, 오답을 고쳐 지은 객관식의 오답을 설명대로 다시 계산한 값, 뒤 차시 도구가 없음을 지킨다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";

const LESSON = "HC10205";
const sizeOf = (f: ReturnType<typeof highItemFamilies>[number]) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const drafts = (fs: ReturnType<typeof highItemFamilies>) =>
  fs
    .filter((f) => f.high.lesson === LESSON)
    .map((f) => ({
      f,
      items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)),
    }));
const v1 = drafts(highItemFamilies());
const wide = drafts(highExpansionFamilies());
/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const CELLS = {
  "기본 객관식": 18,
  "기본 단답형": 20,
  "기본 서술형": 20,
  "응용 객관식": 24,
  "응용 단답형": 18,
  "응용 서술형": 15,
  "심화하 객관식": 10,
  "심화하 단답형": 22,
  "심화하 서술형": 15,
  "심화중 객관식": 16,
  "심화중 단답형": 20,
  "심화중 서술형": 20,
  "심화상 객관식": 10,
  "심화상 단답형": 20,
  "심화상 서술형": 13,
};
const noteOf = (f: (typeof wide)[number]["f"], v: number) =>
  [...f.high.notes.values()][v];
const textOf = (
  f: (typeof wide)[number]["f"],
  d: (typeof wide)[number]["items"][number],
  v: number,
) =>
  [
    d.content,
    d.answer,
    d.solution,
    JSON.stringify(d.rubric ?? ""),
    ...(noteOf(f, v)?.distractors ?? []),
  ].join("\n");

/* ── 오답을 다시 계산하는 쪽: 근호를 실수의 제곱근으로 바꾸어 복소수로 계산한다(저작 쪽의 부호 규칙을 쓰지 않는다). ── */
type C = [number, number];
const add = (...zs: C[]): C =>
  zs.reduce<C>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
const mul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const sc = (k: number, z: C): C => [k * z[0], k * z[1]];
const div = (a: C, b: C): C => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
const sqrtc = (v: number): C =>
  v >= 0 ? [Math.sqrt(v), 0] : [0, Math.sqrt(-v)];
const pow = (z: C, n: number) =>
  Array.from({ length: n }).reduce<C>((s) => mul(s, z), [1, 0]);
/** 제곱인 인수 k²를 꺼낸 k */
const outside = (v: number) => {
  let [k, rest] = [1, v];
  for (let d = 2; d * d <= rest; d++)
    while (rest % (d * d) === 0) [k, rest] = [k * d, rest / (d * d)];
  return k;
};
/** «$-7\sqrt{7}i$», «$3-5i$» 꼴의 보기를 복소수로 읽는다. */
function readC(text: string): C {
  const t = text.replace(/\$/g, "").replace(/\s/g, "");
  const terms = t.match(/[+-]?[^+-]+/g) ?? [];
  return terms.reduce<C>(
    (s, term) => {
      const m = /^([+-]?)(\d*)(?:\\sqrt\{(\d+)\})?(i?)$/.exec(term);
      if (!m) throw Error(`읽을 수 없는 보기 ${text}`);
      const v =
        (m[1] === "-" ? -1 : 1) *
        (m[2] ? Number(m[2]) : 1) *
        (m[3] ? Math.sqrt(Number(m[3])) : 1);
      return add(s, m[4] ? [0, v] : [v, 0]);
    },
    [0, 0],
  );
}
const choicesOf = (content: string) =>
  new Map([...content.matchAll(/^([①②③④⑤]) (.+)$/gm)].map((m) => [m[1], m[2]]));
const coef = (s: string) =>
  s === "+" || s === "" ? 1 : s === "-" ? -1 : Number(s);
const dropI = (r: C, z: C): C => add(r, sc(-1, z), [z[1], 0]);

/** 규칙은 오답 설명(«어느 근호 · 어느 쌍»까지 적은 글)을 받아 그대로 다시 계산한다(재검토 «가»). */
const RECOMPUTE: Record<
  string,
  (content: string) => [RegExp, (because: string) => C][]
> = {
  "sum-of-roots-of-negatives~2": (content) => {
    const m = /\$\\sqrt\{(-\d+)\}([+-]\d*)\\sqrt\{(-\d+)\}\$의 값은/.exec(
      content,
    )!;
    const [a, c, b] = [Number(m[1]), coef(m[2]), Number(m[3])];
    const r = add(sqrtc(a), sc(c, sqrtc(b)));
    const [ka, kb] = [outside(-a), outside(-b)];
    const unit = Math.sqrt(-a) / ka;
    return [
      [/^\$i\$를 빠뜨렸다/, () => [r[1], 0]],
      [/^뒤의 항의 부호를 반대로/, () => add(sqrtc(a), sc(-c, sqrtc(b)))],
      [/^전체의 부호를 반대로/, () => sc(-1, r)],
      [/^\$\\sqrt\{-a\}\$를 \$-\\sqrt\{a\}\$로/, () => [-r[1], 0]],
      [
        /^두 근호 모두에서 근호 안의 제곱인 인수를 꺼낼 때/,
        () => [0, (ka * ka + c * kb * kb) * unit],
      ],
    ];
  },
  "product-quotient-and-multiple~2": (content) => {
    const m =
      /\$\\sqrt\{(-?\d+)\}\\sqrt\{(-?\d+)\}\+\\dfrac\{\\sqrt\{(-?\d+)\}\}\{\\sqrt\{(-?\d+)\}\}([+-]\d*)\\sqrt\{(-?\d+)\}\$/.exec(
        content,
      )!;
    const [a, b, c, d, k, e] = [m[1], m[2], m[3], m[4], m[5], m[6]].map(
      (s, j) => (j === 4 ? coef(s) : Number(s)),
    );
    const A = mul(sqrtc(a), sqrtc(b));
    const B = div(sqrtc(c), sqrtc(d));
    const D = sc(k, sqrtc(e));
    const r = add(A, B, D);
    return [
      [/^곱의 부호를 반대로/, () => add(r, sc(-2, A))],
      [/^몫의 부호를 반대로/, () => add(r, sc(-2, B))],
      [/^곱과 몫의 부호를 모두/, () => add(r, sc(-2, add(A, B)))],
      [/^마지막 항의 부호를 반대로/, () => add(r, sc(-2, D))],
      [/^마지막 항에서 \$i\$를/, () => dropI(r, D)],
      [/^몫에서 \$i\$를/, () => dropI(r, B)],
      [/^곱에서 \$i\$를/, () => dropI(r, A)],
    ];
  },
  "power-of-a-root-of-negative": (content) => {
    const m = /\$\(\\sqrt\{(-\d+)\}\)\^\{(\d+)\}\$의 값은/.exec(content)!;
    const [a, n] = [Number(m[1]), Number(m[2])];
    const z = sqrtc(a);
    const r = pow(z, n);
    return [
      [/^\$i\^\{\d+\}\$의 부호를 반대로/, () => sc(-1, r)],
      [/^\$i\$를 빠뜨렸다/, () => [r[1], 0]],
      [/^근호 안에서 먼저 거듭제곱하여/, () => sqrtc(a ** n)],
      [/^\$\\sqrt\{-\d+\}\$을 한 번 적게/, () => pow(z, n - 1)],
      [/^\$\\sqrt\{-\d+\}\$을 한 번 많게/, () => pow(z, n + 1)],
    ];
  },
  "root-number-times-conjugate~2": (content) => {
    const m =
      /\$z=\\sqrt\{(-?\d+)\}\\sqrt\{(-?\d+)\}([+-]\d*)\\sqrt\{(-\d+)\}\$/.exec(
        content,
      )!;
    const [a, b, k, e] = [Number(m[1]), Number(m[2]), coef(m[3]), Number(m[4])];
    const A = mul(sqrtc(a), sqrtc(b));
    const D = sc(k, sqrtc(e));
    const z = add(A, D);
    const norm = (w: C): C => [w[0] * w[0] + w[1] * w[1], 0];
    const t = outside(-e);
    return [
      [/^\$i\^2=-1\$을 쓰지 않아/, () => sc(-1, norm(z))],
      [/^허수부분의 두 항을 하나로/, () => add(norm(A), norm(D))],
      [/^한 수만 음수인 곱에도/, () => norm(add(sc(-1, sqrtc(a * b)), D))],
      // 설명이 가리킨 근호에서만 제곱인 인수를 그대로 꺼낸 값이다. 다른 근호를 가리키면 맞지 않게 한다.
      [
        /^\$\\sqrt\{-\d+\}\$에서 근호 안의 제곱인 인수 \$\d+\$[을를] 꺼낼 때/,
        (because) =>
          Number(/\\sqrt\{(-\d+)\}/.exec(because)![1]) === e
            ? norm(add(A, sc(k * t, sqrtc(e))))
            : [Number.NaN, 0],
      ],
      [/^허수부분의 제곱을 더하지 않고 뺐다/, () => [z[0] ** 2 - z[1] ** 2, 0]],
      [
        /^\$\\sqrt\{-\d+\}\$ 앞의 수를 제곱하지 않았다/,
        () => [z[0] ** 2 + Math.abs(k) * (z[1] / k) ** 2, 0],
      ],
      [
        /^\$\(\\sqrt\{\d+\}\)\^2\$을/,
        () => [z[0] ** 2 + z[1] ** 2 * (-e / (t * t)), 0],
      ],
    ];
  },
  "sums-from-signs-and-product~2": (content) => {
    const form = content.includes("dfrac") ? 1 : 0;
    const v = Number(/ab=(-?\d+)\$/.exec(content)![1]);
    const N = Math.abs(v);
    const signs = (ok: (a: number, b: number) => boolean) => {
      const out: number[] = [];
      for (let a = -N; a <= N; a++)
        for (let b = -N; b <= N; b++)
          if (a * b === v && ok(a, b)) out.push(form ? a - b : a + b);
      return out;
    };
    const right = (a: number, b: number) =>
      form ? a > 0 && b < 0 : a < 0 && b < 0;
    const ordered = signs(right);
    const values = [...new Set(ordered)];
    const sum = (xs: number[]) => xs.reduce((p, q) => p + q, 0);
    const t = sum(values);
    const withOne = values.find((x) => Math.abs(x) === N + 1)!;
    return [
      [
        /^두 수의 부호를 반대로/,
        () => [
          sum([...new Set(signs((a, b) => !right(a, b) && right(-a, -b)))]),
          0,
        ],
      ],
      // 설명이 적은 쌍(p, q)을 뺀 값이다. 그 쌍의 값은 두 수의 부호를 붙여 다시 구한다.
      [
        /^약수의 쌍 가운데 \$\d+\$[과와] \$\d+\$의 쌍을 빠뜨렸다/,
        (because) => {
          const [p, q] = [...because.matchAll(/\$(\d+)\$/g)].map((m) =>
            Number(m[1]),
          );
          const pair = values.find((x) => Math.abs(x) === p + q && p * q === N);
          return pair === undefined ? [Number.NaN, 0] : [t - pair, 0];
        },
      ],
      [/^1이 들어 있는 약수의 쌍을|^\$1\$이 들어 있는/, () => [t - withOne, 0]],
      [/^순서를 바꾼 쌍의 값을 두 번/, () => [sum(ordered), 0]],
      [/^\$1\$과 \$\d+\$의 쌍만/, () => [withOne, 0]],
    ];
  },
  "zero-cases-in-product-rule~2": (content) => {
    const m =
      /\$\\sqrt\{([^{}]+)\}\\sqrt\{([^{}]+)\}=.*절댓값이 \$(\d+)\$ 이하/.exec(
        content,
      )!;
    const lin = (s: string) => {
      const x = /^x([+-]\d+)$/.exec(s);
      if (x) return (v: number) => v + Number(x[1]);
      const c = /^(-?\d+)-x$/.exec(s)!;
      return (v: number) => Number(c[1]) - v;
    };
    const [f, g, N] = [lin(m[1]), lin(m[2]), Number(m[3])];
    const count = (ok: (p: number, q: number) => boolean) =>
      Array.from({ length: 2 * N + 1 }, (_, j) => j - N).filter((x) =>
        ok(f(x), g(x)),
      ).length;
    const holds = (p: number, q: number) =>
      (p < 0 && q < 0) || p === 0 || q === 0;
    return [
      [
        /^떨어져 있는 정수 하나를/,
        () => [count((p, q) => p <= 0 && q <= 0), 0],
      ],
      [
        /^값이 \$?0\$?이 되는 두 정수를/,
        () => [count((p, q) => p < 0 && q < 0), 0],
      ],
      [
        /^두 식이 모두 양수일 때에도/,
        () => [count((p, q) => holds(p, q) || (p > 0 && q > 0)), 0],
      ],
      [
        /^한 식만 음수일 때에도/,
        () => [count((p, q) => holds(p, q) || p * q < 0), 0],
      ],
      [/^부호의 조건을 살피지 않고/, () => [2 * N + 1, 0]],
    ];
  },
};
const close = (a: C, b: C) =>
  Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

describe("HC10205 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...wide]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });
  it("깨진 조사 · 어미가 없다(«방향를», «두 점이다이므로», «없다로 답했다» 꼴)", () => {
    const bad: string[] = [];
    const broken =
      /[가-힣](?:이다|다)(?:이므로|이고|이며)|없다로|있다로|이다로|\$\$|를를|을를|를을|은는|는은/;
    const josa = /([가-힣])(를|을)(?=[\s.,])/g;
    const hasCoda = (ch: string) => (ch.charCodeAt(0) - 0xac00) % 28 !== 0;
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v);
        const hit = broken.exec(text);
        if (hit)
          bad.push(
            `${f.id} ${v + 1}: ${text.slice(Math.max(0, hit.index - 20), hit.index + 20)}`,
          );
        for (const m of text.replace(/\$[^$]*\$/g, " ").matchAll(josa)) {
          const [, ch, j] = m;
          if ((j === "를") === hasCoda(ch))
            bad.push(`${f.id} ${v + 1}: ${ch}${j}`);
        }
      }
    expect(bad).toEqual([]);
  });
  it("오답을 고쳐 지은 객관식은 오답을 그 까닭대로 다시 계산한 값이 보기와 같다", () => {
    const bad: string[] = [];
    let seen = 0;
    for (const { f, items } of wide) {
      const key = Object.keys(RECOMPUTE).find((k) => f.id.endsWith(k));
      if (!key) continue;
      for (const [v, d] of items.entries()) {
        const rules = RECOMPUTE[key](d.content);
        const choices = choicesOf(d.content);
        for (const line of noteOf(f, v)?.distractors ?? []) {
          const [mark, ...rest] = line.split(" ");
          const because = rest.join(" ");
          const rule = rules.find(([re]) => re.test(because));
          if (!rule) {
            bad.push(
              `${f.id} ${v + 1}: 다시 계산할 규칙이 없는 까닭 «${because}»`,
            );
            continue;
          }
          seen++;
          const [want, shown] = [rule[1](because), choices.get(mark)!];
          if (!close(readC(shown), want))
            bad.push(
              `${f.id} ${v + 1} ${mark}: ${shown} ≠ ${JSON.stringify(want)} «${because}»`,
            );
        }
      }
    }
    expect(seen).toBeGreaterThan(40);
    expect(bad).toEqual([]);
  });
  it("새 구조 둘(실수가 되는 정수 · 잘못 쓴 성질)의 답을 발문에서 다시 구한다", () => {
    const bad: string[] = [];
    let seen = 0;
    const lin = (s: string) => {
      const x = /^x([+-]\d+)$/.exec(s);
      if (x) return (v: number) => v + Number(x[1]);
      const c = /^(-?\d+)-x$/.exec(s)!;
      return (v: number) => Number(c[1]) - v;
    };
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        if (f.id.endsWith("integers-making-a-root-product-real")) {
          const m = /\$\\sqrt\{([^{}]+)\}\\sqrt\{([^{}]+)\}\$의 값이 실수/.exec(
            d.content,
          )!;
          const N = /절댓값이 \$(\d+)\$ 이하/.exec(d.content)?.[1];
          const [p, q] = [lin(m[1]), lin(m[2])];
          const xs = N
            ? Array.from({ length: 2 * Number(N) + 1 }, (_, j) => j - Number(N))
            : Array.from({ length: 121 }, (_, j) => j - 60);
          const count = xs.filter(
            (x) => Math.abs(mul(sqrtc(p(x)), sqrtc(q(x)))[1]) < 1e-9,
          ).length;
          seen++;
          if (d.answer !== `$${count}$`)
            bad.push(`${f.id} ${v + 1}: ${d.answer} ≠ ${count}`);
        }
        if (f.id.endsWith("find-the-misused-root-rule")) {
          const m =
            /^다음은 \$(?:\\sqrt\{(-?\d+)\}\\times \\sqrt\{(-?\d+)\}|\\dfrac\{\\sqrt\{(-?\d+)\}\}\{\\sqrt\{(-?\d+)\}\})\$/.exec(
              d.content,
            )!;
          const r = m[1]
            ? mul(sqrtc(Number(m[1])), sqrtc(Number(m[2])))
            : div(sqrtc(Number(m[3])), sqrtc(Number(m[4])));
          const shown = /=\\sqrt\{(-?\d+)\}=([^$]+)\$\n/.exec(d.content)!;
          const naive = sqrtc(Number(shown[1]));
          seen++;
          const got = readC(/\$([^$]+)\$$/.exec(d.answer)![1]);
          if (
            !close(got, r) ||
            close(naive, r) ||
            !close(readC(shown[2]), naive)
          )
            bad.push(`${f.id} ${v + 1}: ${d.answer} / ${JSON.stringify(r)}`);
        }
      }
    // 재검토(12-24 셋째): «잘못 쓴 성질 찾기»(넷)를 뺐다 — 남은 것은 정수의 개수를 세는 넷이다.
    expect(seen).toBe(4);
    expect(bad).toEqual([]);
  });
  it("정답의 분수는 모두 기약분수다(검토 44)", () => {
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    const bad: string[] = [];
    let seen = 0;
    for (const { f, items } of wide)
      for (const [v, d] of items.entries())
        for (const m of d.answer.matchAll(
          /\\dfrac\{(\d*)(?:\\sqrt\{\d+\})?\}\{(\d+)\}/g,
        )) {
          seen++;
          const [top, bottom] = [Number(m[1] || 1), Number(m[2])];
          if (gcd(top, bottom) !== 1 || bottom === 1)
            bad.push(`${f.id} ${v + 1}: ${m[0]}`);
        }
    expect(seen).toBeGreaterThan(5);
    expect(bad).toEqual([]);
  });
  it("검토(2026-12-24)가 찾은 글의 흠이 다시 나지 않는다", () => {
    const bad: string[] = [];
    const rules: [string, RegExp][] = [
      // 두 수가 모두 음수인 곱(prove-sign-rule-then-use)의 «두 제곱근을 각각 i로»는 맞는 말이다.
      ["양수의 제곱근을 i로", /앞의 식은 제곱근을 각각 \$i\$로/],
      ["x=0이 빠진 부호 판단", /순허수이다\. \$x\$가 음수이면/],
      ["작은 줄임표", /1\+2\+(?:3\+)?\\cdots\+[1-4](?!\d)/],
      ["두 수의 범위", /\$(\d+)\$부터 \$(\d+)\$까지일 때/],
      ["i를 1번", /\$1\$번 곱한다|i\^\{1\}=i\$이다/],
      ["예를 들어", /예를 들어/],
      ["뜻을 정하지 않은 z", /z\^2-\(/],
      ["지수를 하나", /지수를 하나 (?:적게|많게)/],
      ["3=4×0+3", /4\\times 0\+/],
    ];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v).replaceAll("\\\\", "\\");
        for (const [name, re] of rules) {
          const hit = re.exec(text);
          if (!hit) continue;
          // 범위는 끝이 시작보다 하나 클 때만 흠이다(«1, 2일 때»로 쓴다).
          if (name === "두 수의 범위" && Number(hit[2]) - Number(hit[1]) !== 1)
            continue;
          bad.push(`${f.id} ${v + 1}: ${name}`);
        }
        // 두 값이 같은데 «앞의 식과 같은 값이라고 여겼다»를 오류로 두면 그 오류가 정답이다(검토 21 · 23 · 24).
        if (/서로 같다/.test(d.answer) && /계산하지 않았다/.test(text))
          bad.push(`${f.id} ${v + 1}: 정답에 이르는 오류`);
        // 1/i=-i를 적었으면 양수를 음수의 제곱근으로 나누는 몫이 있다(검토 11~14 · 26 · 28).
        if (
          d.solution.includes("\\dfrac{1}{i}=") &&
          !/\\dfrac\{\\sqrt\{\d+\}\}\{\\sqrt\{-\d+\}\}/.test(d.content)
        )
          bad.push(`${f.id} ${v + 1}: 쓰지 않는 1/i`);
      }
    expect(bad).toEqual([]);
  });
  it("재검토(12-24 둘째): 증명 · 까닭 · 두 식을 보는 기준이 있고, 흔한 오류로는 정답이 나오지 않는다", () => {
    const bad: string[] = [];
    const rubricOf = (d: (typeof wide)[number]["items"][number]) =>
      JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\");
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const r = rubricOf(d);
        const at = `${f.id} ${v + 1}`;
        // 93~97: 발문이 증명을 요구하면 기준에 증명의 결론이 있다.
        if (
          /임을 증명하고/.test(d.content) &&
          // 재검토(12-24 셋째): 결론만이 아니라 증명의 두 단계(놓은 문자로 구한 값 · mn=ab)가 만점에 있다.
          !/"expected":"[^"]*(?:\$a=-m\$, \$b=-n\$으로 놓아 구한 \$\\sqrt\{a\}\\sqrt\{b\}=-\\sqrt\{mn\}\$에서 \$mn=\(-m\)\(-n\)=ab|\$b=-n\$으로 놓아 구한 두 값)/.test(
            r,
          )
        )
          bad.push(`${at}: 증명을 보는 기준 없음`);
        // 117~121: 두 수가 모두 음수인 까닭(곱이 양수 · 합이 음수)이 기준 1에 있다.
        if (
          /x\+y=-\d+\$, \$xy=\d+\$일 때/.test(d.content) &&
          !/"expected":"\$xy=\d+\$[는은] 양수이므로 \$x\$, \$y\$의 부호는 같다\. 그런데 \$x\+y=-\d+\$[는은] 음수이므로 \$x\$, \$y\$는 모두 음수이다\. 그러므로/.test(
            r,
          )
        )
          bad.push(`${at}: 두 음수의 까닭 없음`);
        // 72~76: 두 식을 세우는 단계가 기준에 있다.
        if (
          /x\(\\sqrt/.test(d.content) &&
          !/"expected":"[^"]*실수부분에서[^"]*허수부분에서/.test(r)
        )
          bad.push(`${at}: 두 식을 세우는 기준 없음`);
        // 98~102: 확인을 빠뜨린 것은 오류가 아니라 부분 점수다. 켤레와의 합은 z가 0이 아닌 조건과 함께.
        if (
          /허수부분이 \$0\$이 아님을 확인하지 않았다\."\]/.test(r) ||
          /켤레복소수의 합이 \$0\$이라는 조건을/.test(r)
        )
          bad.push(`${at}: 순허수 기준`);
        // 74 · 76: 분모가 양수이면 «분자와 분모를 허수단위로»가 아니다. 대안은 «분모와 같은 수를 곱하여».
        if (/분모의 제곱근을 곱하여/.test(r)) bad.push(`${at}: 분모의 제곱근`);
        const q = /\\dfrac\{\\sqrt\{-\d+\}\}\{\\sqrt\{(\d+)\}\}/.exec(
          d.content,
        );
        if (q && /분자와 분모를 허수단위로/.test(r))
          bad.push(`${at}: 분모는 실수`);
        // 69 · 71: 한 수가 0인 경우.
        if (
          /의 값이 실수가 되는 정수 \$x\$/.test(d.content) &&
          !/한 수가 \$0\$이면/.test(d.solution)
        )
          bad.push(`${at}: 0인 경우`);
        // 44: 양의 순허수를 곱할 때의 괄호. 119 · 121: «제곱을 먼저 구한 뒤 i를 곱해도».
        if (/\\times \(\d*i\)/.test(d.solution))
          bad.push(`${at}: 필요 없는 괄호`);
        if (/의 제곱을 먼저 구한 뒤 \$i\$를 곱해도/.test(r))
          bad.push(`${at}: 대안의 글`);
      }
    expect(bad).toEqual([]);
    // 27 · 29: «잘못 쓴 성질 찾기»와 «두 방법으로 곱하기»가 같은 비의 두 음수를 쓰지 않는다.
    const ratio = (a: number, b: number) => {
      let [x, y] = [Math.abs(a), Math.abs(b)];
      while (y) [x, y] = [y, x % y];
      return [Math.abs(a) / x, Math.abs(b) / x].sort((p, q) => p - q).join(":");
    };
    const pairs = (key: string, re: RegExp) =>
      wide
        .filter(({ f }) => f.id.endsWith(key))
        .flatMap(({ items }) => items)
        .map((d) => re.exec(d.content))
        .filter((m): m is RegExpExecArray => !!m)
        .map((m) => ratio(Number(m[1]), Number(m[2])));
    // 재검토(12-24 셋째) 24: 공개 판의 두 방법으로 곱하기와 같은 두 수가 다시 나와 «잘못 쓴 성질 찾기»를 통째로 뺐다.
    // 그 유형이 다시 들어오면 공개 판까지 견준다.
    const misused = pairs(
      "find-the-misused-root-rule",
      /\$\\sqrt\{(-\d+)\}\\times \\sqrt\{(-\d+)\}\$의 값을/,
    );
    const twoWays = [...v1, ...wide]
      .filter(({ f }) => /two-ways-of-multiplying-roots(~2)?$/.test(f.id))
      .flatMap(({ items }) => items)
      .map((d) => /^\$\\sqrt\{(-\d+)\}\\sqrt\{(-\d+)\}\$/.exec(d.content))
      .filter((m): m is RegExpExecArray => !!m)
      .map((m) => ratio(Number(m[1]), Number(m[2])));
    expect(
      wide.some(({ f }) => f.id.endsWith("find-the-misused-root-rule")),
    ).toBe(false);
    expect(twoWays.length).toBeGreaterThan(3);
    expect(misused.filter((k) => twoWays.includes(k))).toEqual([]);
  });
  it("재검토(12-24 셋째): 부호를 걷거나 두 수를 맞바꾼 문항이 없고, 증명 · 부분 점수 · 까닭이 고쳐졌다", () => {
    const bad: string[] = [];
    const all = [...v1, ...wide];
    const keysOf = (key: string, sign: (c: string) => string | null) => {
      const seen = new Map<string, string>();
      for (const { f, items } of all.filter(({ f }) =>
        new RegExp(`${key}(~2)?$`).test(f.id),
      ))
        for (const [v, d] of items.entries()) {
          const k = sign(d.content);
          if (!k) continue;
          const at = `${f.id} ${v + 1}`;
          if (seen.has(k) && wide.some((w) => w.f === f))
            bad.push(`${at} = ${seen.get(k)} («${k}»)`);
          if (!seen.has(k)) seen.set(k, at);
        }
      return seen.size;
    };
    // 93 · 97: 분모가 같고 분자의 두 수가 자리만 바뀐 몫.
    const quotients = keysOf("prove-sign-rule-then-use", (c) => {
      const m =
        /\\dfrac\{\\sqrt\{(-?\d+)\}\+\\sqrt\{(-?\d+)\}\}\{\\sqrt\{(-?\d+)\}\}/.exec(
          c,
        );
      return m
        ? [
            m[3],
            ...[m[1], m[2]]
              .map((x) => Math.abs(Number(x)))
              .sort((p, q) => p - q),
          ].join(",")
        : null;
    });
    // 101 · 102(공개-118 · 119): 둘째 인수 전체의 부호를 걷으면 근호 안의 m만 다른 식.
    const free = (n: number) => {
      let m = n;
      for (let k = 2; k * k <= m; k++) while (m % (k * k) === 0) m /= k * k;
      return m;
    };
    const roots = keysOf("real-or-imaginary-with-roots", (c) => {
      const m =
        /z=\(x\+\\sqrt\{-(\d+)\}\)\((-?\d+)([+-])\\sqrt\{-(\d+)\}\)/.exec(c);
      if (!m) return null;
      const [A, C, D] = [Number(m[1]), Number(m[2]), Number(m[4])];
      const r = free(A);
      const e = (m[3] === "+" ? 1 : -1) * Math.sign(C);
      return [Math.sqrt(A / r), Math.sqrt(D / r), Math.abs(C), e].join(",");
    });
    // 몫은 공개 판 둘과 늘린 판 둘이다.
    expect(quotients).toBe(4);
    expect(roots).toBeGreaterThan(5);
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const at = `${f.id} ${v + 1}`;
        const rubric = JSON.stringify(d.rubric ?? "");
        if (f.id.endsWith("prove-sign-rule-then-use~2")) {
          // 기준 1의 만점은 증명의 두 단계를 적는다(발문이 준 결론을 옮긴 «따라서 …이다»만으로는 안 된다).
          if (!/으로 놓아 구한/.test(rubric)) bad.push(`${at}: 증명의 단계`);
          if (!/구했으나 주어진 식의 값을 구하지 못했다/.test(rubric))
            bad.push(`${at}: 기준 2의 부분 점수`);
        }
        if (
          f.id.endsWith("real-or-imaginary-with-roots~2") &&
          !/세웠으나 \$x\$의 값을 구하지 못했다/.test(rubric)
        )
          bad.push(`${at}: 기준 2의 부분 점수`);
        if (
          f.id.endsWith("two-ways-of-multiplying-roots~2") &&
          !/나타냈으나 곱의 값을 구하지 못했다/.test(rubric)
        )
          bad.push(`${at}: 기준 1의 부분 점수`);
        if (f.id.endsWith("roots-from-sum-and-product~2")) {
          // 117~119: 두 수가 모두 음수인 까닭은 한 번만(기준 1에) 적는다.
          if ((d.solution.match(/모두 음수/g) ?? []).length !== 1)
            bad.push(`${at}: 까닭이 두 번`);
          if (
            /\\dfrac\{\\sqrt\{y\}\}/.test(d.content) &&
            !/고쳤으나 식의 값을 구하지 못했다/.test(rubric)
          )
            bad.push(`${at}: 기준 2의 부분 점수`);
        }
      }
    expect(bad).toEqual([]);
  });
  it("뒤 차시의 도구(판별식 · 이차부등식 · 근의 공식)를 쓰지 않는다", () => {
    const bad: string[] = [];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v);
        if (/판별식|이차부등식|근의 공식|b\^2-4ac/.test(text))
          bad.push(`${f.id} ${v + 1}`);
      }
    expect(bad).toEqual([]);
  });
});
