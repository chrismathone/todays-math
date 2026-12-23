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
  "응용 단답형": 24,
  "응용 서술형": 17,
  "심화하 객관식": 24,
  "심화하 단답형": 24,
  "심화하 서술형": 20,
  "심화중 객관식": 20,
  "심화중 단답형": 20,
  "심화중 서술형": 20,
  "심화상 객관식": 20,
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
    const hits = Array.from({ length: N }, (_, j) => j + 1).filter(
      (n) => value(ipow(n))[1] === 0 && value(ipow(n))[0] === T,
    ).length;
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
      [/^되풀이되는 간격을 \$8\$로/, () => Math.floor(N / 8)],
      [/^조건에 맞지 않는/, () => N - hits],
    ];
  },
};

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
