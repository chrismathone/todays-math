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
  "기본 객관식": 15,
  "기본 단답형": 20,
  "기본 서술형": 20,
  "응용 객관식": 15,
  "응용 단답형": 20,
  "응용 서술형": 15,
  "심화하 객관식": 14,
  "심화하 단답형": 13,
  "심화하 서술형": 10,
  "심화중 객관식": 10,
  "심화중 단답형": 20,
  "심화중 서술형": 14,
  "심화상 객관식": 10,
  "심화상 단답형": 15,
  "심화상 서술형": 10,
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

const RECOMPUTE: Record<string, (content: string) => [RegExp, () => C][]> = {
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
        /^근호 안의 제곱인 인수를 꺼낼 때/,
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
      [/^지수를 하나 적게/, () => pow(z, n - 1)],
      [/^지수를 하나 많게/, () => pow(z, n + 1)],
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
          const [want, shown] = [rule[1](), choices.get(mark)!];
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
