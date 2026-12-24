// @vitest-environment node
/**
 * HC10204 i의 거듭제곱 — 확장 판(`common1/x204.ts` · `x204extra.ts`)의 차시 시험.
 * 공통 검사(검산 · 변조 · 겹침 · 상한 · 표기)는 `highExpansion.test.ts`가 모든 차시에 돌린다. 여기서는 이 차시의
 * 칸별 문항 수, 깨진 조사 · 어미, 새 구조의 오답을 설명대로 다시 계산한 값, 뒤 차시 도구가 없음을 지킨다.
 */
import { describe, expect, it } from "vitest";
import {
  highExpansionFamilies,
  highItemFamilies,
} from "@/lib/examStudy/families/high";

const LESSON = "HC10204";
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
  "기본 객관식": 24,
  "기본 단답형": 24,
  "기본 서술형": 24,
  "응용 객관식": 24,
  "응용 단답형": 20,
  "응용 서술형": 15,
  "심화하 객관식": 22,
  "심화하 단답형": 24,
  "심화하 서술형": 18,
  "심화중 객관식": 16,
  "심화중 단답형": 20,
  "심화중 서술형": 16,
  "심화상 객관식": 16,
  "심화상 단답형": 15,
  "심화상 서술형": 20,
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

/* ── 오답을 다시 계산하는 쪽: 지수만큼 i를 실제로 곱한다(저작 쪽의 나머지 표를 쓰지 않는다). ── */
type C = [number, number];
const mul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const add = (...zs: C[]): C =>
  zs.reduce<C>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
const sc = (k: number, z: C): C => [k * z[0], k * z[1]];
const ipow = (k: number): C => {
  let out: C = [1, 0];
  for (let j = 0; j < k; j++) out = mul(out, [0, 1]);
  return out;
};
const sum = (N: number, f: (n: number) => C) =>
  add(...Array.from({ length: N }, (_, j) => f(j + 1)));
/** «$3-3i$» 꼴의 보기를 두 수로 읽는다. */
function readC(text: string): C {
  const t = text.replace(/\$/g, "").replace(/\s/g, "");
  if (!t.endsWith("i")) return [Number(t), 0];
  const cut = Math.max(t.lastIndexOf("+"), t.lastIndexOf("-"));
  const [re, part] =
    cut > 0 ? [Number(t.slice(0, cut)), t.slice(cut, -1)] : [0, t.slice(0, -1)];
  return [
    re,
    part === "" || part === "+" ? 1 : part === "-" ? -1 : Number(part),
  ];
}
const choicesOf = (content: string) =>
  new Map([...content.matchAll(/^([①②③④⑤]) (.+)$/gm)].map((m) => [m[1], m[2]]));
const coef = (s: string | undefined) =>
  s === undefined || s === "+" || s === "" ? 1 : s === "-" ? -1 : Number(s);

/** 새 구조마다: 발문에서 수를 읽고, 오답의 까닭(앞부분)에 맞는 값을 다시 계산한다. */
const RECOMPUTE: Record<
  string,
  (content: string) => [RegExp, () => C | number][]
> = {
  "three-consecutive-with-coefficients": (content) => {
    const m = /\$i\^\{(\d+)\}([+-]\d*)i\^\{\d+\}([+-]\d*)i\^\{\d+\}\$/.exec(
      content,
    )!;
    const [a, p, q] = [Number(m[1]), coef(m[2]), coef(m[3])];
    const A = ipow(a);
    const inner: C = [1 - q, p];
    return [
      [/^괄호 안에서 \$i\^2\$을 \$1\$로/, () => mul(A, [1 + q, p])],
      [/^지수를 \$4\$로 나눈 몫을/, () => mul(ipow(Math.floor(a / 4)), inner)],
      [/^뒤의 두 항을 묶지 않고/, () => add(A, [0, p], [-q, 0])],
      [/^둘째 항을 묶을 때/, () => mul(A, [1 - q, -p])],
      [/^묶어 낸 거듭제곱의 부호를/, () => sc(-1, mul(A, inner))],
    ];
  },
  "sum-of-power-and-reciprocal": (content) => {
    const m =
      /\$f\(n\)=i\^n([+-])\\dfrac\{(\d+)\}\{i\^n\}\$.+?f\((\d+)\)\$의 값은/.exec(
        content,
      )!;
    const c = (m[1] === "-" ? -1 : 1) * Number(m[2]);
    const N = Number(m[3]);
    const F = (n: number) => sum(n, ipow);
    // 1/i^k = i^{4k}/i^k = i^{3k}
    const G = (n: number) => sum(n, (k) => ipow(3 * k));
    return [
      [/^\$\\dfrac\{1\}\{i\^n\}\$을 \$i\^n\$으로/, () => sc(1 + c, F(N))],
      [/^뒤의 합에 계수를 곱할 때/, () => add(F(N), sc(-c, G(N)))],
      [/^역수의 합을 \$0\$으로/, () => F(N)],
      [/^거듭제곱의 합을 \$0\$으로/, () => sc(c, G(N))],
      [/^마지막 항/, () => add(F(N - 1), sc(c, G(N - 1)))],
      [
        /^\$\\dfrac\{1\}\{i\^n\}\$을 \$-i\^n\$으로/,
        () => add(F(N), sc(-c, F(N))),
      ],
    ];
  },
  "count-of-exponents-for-a-power-sum-value": (content) => {
    const m =
      /\$i\^n([+-]\d+)i\^\{2n\}\+i\^\{3n\}=(-?\d+)\$.+?\$(\d+)\$ 이하/.exec(
        content,
      )!;
    const [c, T, N] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const value = (x: C) => add(x, sc(c, mul(x, x)), mul(x, mul(x, x)));
    const hitList = Array.from({ length: N }, (_, j) => j + 1).filter(
      (n) => value(ipow(n))[1] === 0 && value(ipow(n))[0] === T,
    );
    const hits = hitList.length;
    const withRest = (r: number) =>
      Array.from({ length: N }, (_, j) => j + 1).filter((n) => n % 4 === r)
        .length;
    return [
      [/^\$x=-1\$일 때의 값과 \$x=1\$일/, () => withRest(0)],
      [/^\$x=1\$일 때의 값과 \$x=-1\$일/, () => withRest(2)],
      [/^\$i\^n=-?1\$이 되는 경우를 \$n\$이 짝수/, () => Math.floor(N / 2)],
      [/^나머지가 \$2\$인 수의 개수를 범위를/, () => Math.floor(N / 4)],
      [/^\$n=2\$를 빠뜨리고/, () => hits - 1],
      [/^\$x=(-1|1)\$일 때의 값과 \$x=i\$, \$x=-i\$일/, () => Math.ceil(N / 2)],
      [/^\$n=0\$도/, () => hits + 1],
      [/^\$n=4\$를 빠뜨리고/, () => hits - 1],
      [/^\$x=-1\$일 때와 \$x=1\$일 때를 모두/, () => withRest(2) + withRest(0)],
      // 조건에 맞는 첫 수부터 8씩 건너 센다(검토 83 — 범위를 8로 나눈 몫이 아니다).
      // 총괄 12-24: 적힌 시작 지수가 실제로 처음 맞는 지수일 때만 이 줄이 맞는다(아니면 어느 규칙에도 안 걸려 빨갛다).
      [
        new RegExp(
          `^주어진 식의 값이 처음으로 주어진 값과 같아지는 지수 \\$${hitList[0]}\\$에서 시작해 \\$8\\$씩`,
        ),
        () => stride(N, hitList[0], 8),
      ],
      [/^조건에 맞지 않는/, () => N - hits],
    ];
  },
  // 검토 146~150: 오답 설명대로 n을 다시 구해 더한다. 맞는 n은 z를 실제로 더해 찾는다.
  "size-of-weighted-sum~2": (content) => {
    const V = Number(/z\\overline\{z\}=(\d+)\$/.exec(content)![1]);
    const zOf = (n: number) => sum(n, (k) => sc(k, ipow(k)));
    const hit = Array.from({ length: 100 }, (_, j) => j + 1).filter((n) => {
      const z = zOf(n);
      return z[0] ** 2 + z[1] ** 2 === V;
    });
    const n1 = hit.find((n) => n % 4 === 0)!;
    const n2 = hit.find((n) => n % 4 === 3)!;
    return [
      [/^\$n\$이 \$4\$의 배수인 경우만/, () => n1],
      [/^\$n\$을 \$4\$로 나눈 나머지가 \$3\$인 경우만/, () => n2],
      [/^두 경우의 \$n\$이 같다고/, () => 2 * n1],
      // n2 = 4(k+1)-1을 4(k+1)+1로: n2+2
      [/^나머지가 \$3\$인 경우를 \$n=4\(k\+1\)-1\$ 대신/, () => n1 + n2 + 2],
      // n2 = 4k+3을 4k+1로: n2-2
      [/^나머지가 \$3\$인 경우를 \$n=4k\+1\$로/, () => n1 + n2 - 2],
      // k를 하나 작게: n2-4
      [
        /^나머지가 \$3\$인 경우를 \$n=4k\+3\$의 \$k\$ 대신 \$k-1\$로/,
        () => n1 + n2 - 4,
      ],
      // 8(k+1)²=V를 8k²=V로 풀면 k가 하나 커진다: n2+4
      [/^넷째 경우의/, () => n1 + n2 + 4],
    ];
  },
};
/** 첫 수 first부터 d씩 건너 N 이하에서 센 개수 */
const stride = (N: number, first: number, d: number) =>
  first > N ? 0 : Math.floor((N - first) / d) + 1;

describe("HC10204 확장 판", () => {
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
  it("새 구조의 오답은 그 까닭대로 다시 계산한 값이 보기와 같다", () => {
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
          const want = rule[1]();
          const shown = choices.get(mark)!;
          const got =
            typeof want === "number"
              ? Number(shown.replace(/\$/g, ""))
              : readC(shown);
          if (JSON.stringify(got) !== JSON.stringify(want))
            bad.push(
              `${f.id} ${v + 1} ${mark}: ${shown} ≠ ${JSON.stringify(want)} «${because}»`,
            );
        }
      }
    }
    expect(seen).toBeGreaterThan(30);
    expect(bad).toEqual([]);
  });
  it("개수를 세는 객관식의 오답은 해설의 첫 수와 발문의 범위로 설명대로 다시 센 값이다(검토 80 · 81 · 83 · 118 · 120)", () => {
    const bad: string[] = [];
    let seen = 0;
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const head =
          /\$(\d+)\$ 이하(?:의 자연수 가운데|에서) 이러한 (?:자연)?수는 \$(\d+)\$/.exec(
            d.solution,
          );
        const lines = noteOf(f, v)?.distractors ?? [];
        if (!head || !lines.length) continue;
        const [N, first] = [Number(head[1]), Number(head[2])];
        const answerMark = /^([①②③④⑤])/.exec(d.answer.replace(/\$/g, ""));
        const choices = choicesOf(d.content);
        const answer = Number(
          (answerMark ? choices.get(answerMark[1]) : d.answer)!.replace(
            /\$/g,
            "",
          ),
        );
        for (const line of lines) {
          const [mark, ...rest] = line.split(" ");
          const because = rest.join(" ");
          // 재검토(12-24 셋째) 72 ④: 셈을 시작한 지수를 적은 글은 그 지수부터 센다(적힌 지수가 첫 수와 다르면 빨갛다).
          const from =
            /^(?:\$n\$제곱의 값이 처음으로 우변과 같아지는|\$\([^$]+\)\^n\$이 처음으로 [양음]의 실수가 되는) 지수 \$(\d+)\$에서 시작해 \$(\d+)\$씩/.exec(
              because,
            );
          const step = /^되풀이되는 간격을 \$(\d+)\$/.exec(because);
          const want = from
            ? Number(from[1]) === first
              ? stride(N, first, Number(from[2]))
              : Number.NaN
            : step
              ? stride(N, first, Number(step[1]))
              : /^(?:조건에 맞는 )?처음의 수 하나를 빠뜨/.test(because)
                ? answer - 1
                : /^범위를 넘는 수까지 세었다/.test(because)
                  ? answer + 1
                  : undefined;
          if (want === undefined) continue;
          seen++;
          const shown = Number(choices.get(mark)!.replace(/\$/g, ""));
          if (shown !== want)
            bad.push(
              `${f.id} ${v + 1} ${mark}: ${shown} ≠ ${want} «${because}»`,
            );
        }
      }
    expect(seen).toBeGreaterThan(20);
    expect(bad).toEqual([]);
  });
  it("검토(2026-12-24)가 찾은 글의 흠이 다시 나지 않는다", () => {
    const bad: string[] = [];
    const rules: [string, RegExp][] = [
      ["나머지가 4", /\$4\$로 나눈 나머지는 \$4\$이다/],
      ["같은 식을 두 번", /=([^=$\n]+)=\1\$/],
      ["1을 곱한 표기", /[-+=(]1\\times [a-z(]/],
      ["발문에 없는 n", /i\^\{n\+1\}=i\^n/],
      ["×1", /\\times 1\$/],
      ["지수 0", /\)\^0|\^\{0\}|i\^0/],
      ["되풀이되는 제곱", /따라서 \$\([^)]*\)\^\{?2\}?=/],
      ["x=-1 오류(정답과 같음)", /\$x=-1\$인 경우를 살피지 않았다/],
      // 재검토(12-24 둘째): 몫 · 차가 0일 수 있는 «0 이상의 정수», 4의 배수 지수의 «지워질 허수부분», 끼워 넣어
      // 깨진 문장, 잇달아 두 번 나온 까닭, 같은 식의 되풀이.
      ["0 이상의 정수", /0\$ 이상의 정수 \$d\$|\$0\$부터 차례로/],
      ["몫 q가 0", /몫을 \$q\$라 하면/],
      ["계수는 두 항마다,", /계수는 두 항마다, /],
      ["까닭이 두 번", /\$i\^4=1\$이므로 [^.]*\. \$i\^4=1\$이므로, /],
      ["(-i)^1", /\(-?i\)\^\{1\}/],
    ];
    // 재검토(12-24 셋째) 72 ④: «간격을 2로»는 셈을 시작한 수가 없어 값이 둘로 읽힌다. 총괄 12-24 에 따라 차시
    // 전체(x204 812 · x204extra 572 · 590)를 같은 꼴로 맞췄다.
    for (const { f, items } of wide)
      for (const [v, d] of items.entries())
        if (
          /되풀이되는 간격을 \$\d+\$/.test(
            JSON.stringify([d, noteOf(f, v) ?? null]),
          )
        )
          bad.push(`${f.id} ${v + 1}: 시작 없는 간격`);
    // 재검토(12-24 셋째) 139~143: m=n을 보는 판단이 기준 2의 만점 · 부분 점수에 있다.
    for (const { f, items } of wide.filter(({ f }) =>
      f.id.endsWith("two-exponents-from-given-product~2"),
    ))
      for (const [v, d] of items.entries()) {
        const rubric = JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\");
        if (!/\$m=n\$이면 좌변은[^"]*\$m\\neq n\$이다\./.test(rubric))
          bad.push(`${f.id} ${v + 1}: m=n의 만점 문장`);
        if (!/\$m=n\$인 경우가 우변과 같지 않음을 밝히지 않았다/.test(rubric))
          bad.push(`${f.id} ${v + 1}: m=n의 부분 점수`);
      }
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = [d.solution, JSON.stringify(d.rubric ?? "")].join("\n");
        for (const [name, re] of rules)
          if (re.test(text) || (name === "×1" && re.test(d.content)))
            bad.push(`${f.id} ${v + 1}: ${name}`);
        // 거듭제곱의 주기를 쓰면 까닭(네제곱이 1)을 함께 적는다(검토 11~14 · 25~28 · 39~42 · 78~85).
        if (
          /값이 되풀이|네 항마다 되풀이|나머지로 정해|=4\\times \d+(\+\d)?\$이므로 \$i\^/.test(
            d.solution,
          ) &&
          !/\^4=1|\^\{4\}=1|넷째 값이 \$1\$|\(i\^4\)|1\+i-1-i/.test(d.solution)
        )
          bad.push(`${f.id} ${v + 1}: 주기의 까닭`);
      }
    expect(bad).toEqual([]);
  });
  it("재검토(12-24 둘째): 흔한 오류 · 오답 설명 · 대안이 그 문항에서 성립한다", () => {
    const bad: string[] = [];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const rubric = JSON.stringify(d.rubric ?? "");
        // 68: «범위를 4로 나눈 몫으로 센» 흔한 오류가 정답과 같았다.
        const quot =
          /나머지가 \$2\$인 수의 개수를 \$(\d+)\$을 \$4\$로 나눈 몫으로/.exec(
            rubric,
          );
        if (
          quot &&
          String(Math.floor(Number(quot[1]) / 4)) ===
            d.answer.replace(/\$/g, "")
        )
          bad.push(`${f.id} ${v + 1}: 흔한 오류가 정답`);
        // 98~100: 지수가 4의 배수이면 두 수가 모두 실수라 «지워질 허수부분»이 없다.
        const k = /z\^\{(\d+)\}\+\(\\overline\{z\}\)\^\{\1\}/.exec(d.content);
        if (
          k &&
          Number(k[1]) % 4 === 0 &&
          /허수부분이 서로 지워짐/.test(rubric)
        )
          bad.push(`${f.id} ${v + 1}: 없는 허수부분`);
        // 102 · 104: 홀수 지수는 -1의 거듭제곱만으로 나타낼 수 없고, 세제곱에는 네제곱을 쓸 수 없다.
        if (
          /\$-1\$의 거듭제곱으로 고쳐도/.test(rubric) &&
          /xi\^\{\d*[13579]\}/.test(d.content)
        )
          bad.push(`${f.id} ${v + 1}: 홀수 지수의 대안`);
        if (
          /\(1[+-]i\)\^\{3\}/.test(d.content) &&
          /네제곱이 실수임을 이용하여 계산/.test(rubric)
        )
          bad.push(`${f.id} ${v + 1}: 세제곱의 대안`);
        // 72 ⑤: 우변이 ±1이면 i와 -i의 경우를 «모두 센» 값이 정답의 두 배가 되지 않는다.
        if (/\\right\)\^n=-?1\$/.test(d.content))
          for (const line of noteOf(f, v)?.distractors ?? [])
            if (/\$i\$인 경우와 \$-i\$인 경우를 모두/.test(line))
              bad.push(`${f.id} ${v + 1}: 둘 다 센 값이 정답과 같은 수`);
      }
    expect(bad).toEqual([]);
  });
  it("보기를 넣어 고를 수 있는 크기 문항(맞는 n이 하나)과 짝을 정하지 않는 순서쌍 채점은 없다", () => {
    const bad: string[] = [];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        if (
          f.id.endsWith("size-of-weighted-sum~2") &&
          !/짝수이므로/.test(d.solution)
        )
          bad.push(`${f.id} ${v + 1}: 홀수 값`);
        if (
          f.id.endsWith("exponent-pairs-by-remainder~2") &&
          !/나머지의 짝은/.test(
            (d.rubric?.criteria ?? []).map((c) => c.expected).join("\n"),
          )
        )
          bad.push(`${f.id} ${v + 1}: 짝을 정하는 기준 없음`);
        if (
          f.id.endsWith("conjugate-powers-sum-real~2") &&
          !/실수부분의 두 배/.test(
            (d.rubric?.criteria ?? []).map((c) => c.expected).join("\n"),
          )
        )
          bad.push(`${f.id} ${v + 1}: 실수임을 보는 기준 없음`);
        if (
          f.id.endsWith("real-unknowns-with-powers~2") &&
          !/두 부분을 각각 견주면/.test(
            (d.rubric?.criteria ?? []).map((c) => c.expected).join("\n"),
          )
        )
          bad.push(`${f.id} ${v + 1}: 두 식을 세우는 기준 없음`);
      }
    expect(bad).toEqual([]);
  });
  it("뒤 차시의 도구(세제곱하여 1이 되는 허수 · 음수의 제곱근 · 판별식)를 쓰지 않는다", () => {
    const bad: string[] = [];
    for (const { f, items } of wide)
      for (const [v, d] of items.entries()) {
        const text = textOf(f, d, v);
        if (
          /\\omega|세제곱하여 1|음수의 제곱근|\\sqrt\{-|판별식|근의 공식/.test(
            text,
          )
        )
          bad.push(`${f.id} ${v + 1}`);
      }
    expect(bad).toEqual([]);
  });
});
