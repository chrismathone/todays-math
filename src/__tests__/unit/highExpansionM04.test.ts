// @vitest-environment node
/**
 * HC10404 행렬의 곱셈의 성질 — 확장 판(`common1/matrices/x04.ts` · `x04extra.ts`)만 지킨다.
 * 공용 시험(`highExpansion.test.ts`)이 모든 차시에 거는 검산 · 변조 · 겹침 · 상한 · 표기 · 오답 설명의 검산(`audit`)
 * 위에, 이 차시의 칸 표 · 조사 · «같은 수» 열쇠 · 쓰지 않는 도구를 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import { add, eye, kx, mul, pow } from "@/lib/examStudy/families/high/common1/matrices/kit";
import { x04 } from "@/lib/examStudy/families/high/common1/matrices/x04";
import { sameKeys } from "@/lib/examStudy/families/high/more";
import { fitJosa } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10404";
const sizeOf = (f: { paramDomain: { kind: string; size?: number } }) =>
  f.paramDomain.kind === "finite" ? (f.paramDomain.size ?? 0) : 0;
const drafts = (fs: ReturnType<typeof highItemFamilies>) =>
  fs
    .filter((f) => f.high.lesson === LESSON)
    .map((f) => ({ f, items: Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v)) }));
const v1 = drafts(highItemFamilies());
const xs = drafts(highExpansionFamilies());
const fresh = xs.filter(({ f }) => !f.id.includes("~2"));

/** 칸마다 공개한 문항과 합친 수. 바꾸면 보고서의 표도 고친다. */
const CELLS = {
  "기본 객관식": 20,
  "기본 단답형": 16,
  "기본 서술형": 16,
  "응용 객관식": 20,
  "응용 단답형": 24,
  "응용 서술형": 20,
  "심화하 객관식": 15,
  "심화하 단답형": 20,
  "심화하 서술형": 20,
  "심화중 객관식": 16,
  "심화중 단답형": 24,
  "심화중 서술형": 20,
  "심화상 객관식": 15,
  "심화상 단답형": 22,
  "심화상 서술형": 18,
};

const textOf = (f: (typeof xs)[number]["f"], d: (typeof xs)[number]["items"][number], v: number) => {
  const note = [...f.high.notes.values()][v];
  return [d.content, d.answer, d.solution, JSON.stringify(d.rubric ?? ""), ...(note?.distractors ?? [])].join("\n");
};
const sameOf = (key: string) => (args: unknown[]) => sameKeys({ key: `${key}~2`, more: x04.more[key] } as never, args);

describe("HC10404 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...xs]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  it("새 구조는 응용 · 심화중 · 심화상에 있고 한 유형이 다섯 문항을 넘지 않는다", () => {
    const levels = new Set(fresh.filter(({ items }) => items.length).map(({ f }) => f.difficulties[0]));
    expect([...levels].sort()).toEqual(["심화상", "심화중", "응용"].sort());
    for (const { f, items } of xs) expect(items.length, f.id).toBeLessThanOrEqual(5);
  });

  it("조사와 맺음이 깨진 곳이 없다", () => {
    const broken = /([가-힣])(를|을)는|방향를|이다이므로|다로 답|이다이다|이다\.이다|하였다했다|[을를]을|[을를]를 /;
    const doubled = /[가-힣](?<![길넓높깊])이가 /;
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const t = textOf(f, d, v);
        const hit = broken.exec(t) ?? doubled.exec(t);
        if (hit) bad.push(`${f.id} ${v + 1}: ${t.slice(Math.max(0, hit.index - 20), hit.index + 20)}`);
        if (fitJosa(d.content) !== d.content) bad.push(`${f.id} ${v + 1}: 발문의 조사`);
      }
    expect(bad).toEqual([]);
  });

  it("기계 표기(1x, +-, + -, 물음표)가 없다", () => {
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const t = textOf(f, d, v);
        // 행렬의 줄바꿈 «1\\»은 표기가 아니므로 계수 1은 문자 앞에서만 본다.
        const hit = /(?<![\d.^{])1[a-zA-Z](?![a-z])|\+-|\+ -|-\s*-\d/.exec(t);
        if (t.split("$").some((s, i) => i % 2 === 1 && s.includes("?"))) bad.push(`${f.id} ${v + 1}: 수식 안의 물음표`);
        if (hit) bad.push(`${f.id} ${v + 1}: ${t.slice(Math.max(0, hit.index - 15), hit.index + 15)}`);
      }
    expect(bad).toEqual([]);
  });

  it("역행렬 · 행렬식 · 케일리-해밀턴 정리 · 일차변환 · 이항정리를 쓰지 않는다", () => {
    const banned = /역행렬|행렬식|케일리|해밀턴|일차변환|이항정리|이항계수|\\binom|\{\}_\{?\d|ad-bc/;
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const hit = banned.exec(textOf(f, d, v));
        if (hit) bad.push(`${f.id} ${v + 1}: ${hit[0]}`);
      }
    expect(bad).toEqual([]);
  });

  it("객관식 새 구조는 오답 설명을 계산으로 확인한다", () => {
    for (const s of x04.extra ?? []) if (s.format === "객관식") expect(typeof s.more?.audit, s.key).toBe("function");
  });

  it("한 유형의 객관식 정답 번호 하나가 문항의 삼분의 일을 넘지 않는다(넷이면 둘까지)", () => {
    const bad: string[] = [];
    for (const { f, items } of xs) {
      if (f.formats[0] !== "객관식" || items.length < 3) continue;
      const at = new Map<string, number>();
      for (const d of items) at.set(d.answer, (at.get(d.answer) ?? 0) + 1);
      for (const [m, c] of at) if (c > Math.ceil(items.length / 3)) bad.push(`${f.id} ${m} ${c}/${items.length}`);
    }
    expect(bad).toEqual([]);
  });

  it("«같은 수» 열쇠는 단위행렬의 실수배를 더한 것 · 두 행렬을 맞바꾼 것 · 묻는 자리를 같은 것으로 본다", () => {
    const A = [
      [1, 2],
      [3, -1],
    ];
    const B = [
      [2, -1],
      [1, 3],
    ];
    const cm = sameOf("commutator-entry");
    // AB-BA는 A+kE, B+lE로 바꾸어도, A와 B를 맞바꾸어도(부호만 바뀐다) 같다.
    expect(cm([A, B, [0, 0], 0])).toEqual(cm([add(A, kx(2, eye())), add(B, kx(-3, eye())), [1, 0], 4]));
    expect(cm([A, B, [0, 1], 1])).toEqual(cm([B, A, [0, 1], 2]));
    // 두 유형이 같은 행렬의 짝을 쓰지 않게 열쇠를 나눈다.
    expect(cm([A, B, [0, 1], 0])).toEqual(sameOf("square-of-sum-gap")([A, B, [1, 1]]));
    expect(cm([A, B, [0, 0], 0])).not.toEqual(cm([A, [[2, -1], [1, 4]], [0, 0], 0]));
    // A³=E인 행렬은 지수를 3으로 나눈 나머지가 같으면 같은 문항이고, -A는 부호만 다른 같은 문항이다.
    const C = [
      [0, -1],
      [1, -1],
    ];
    const cup = sameOf("cube-unit-power");
    expect(pow(C, 3)).toEqual(eye());
    expect(cup([C, 20])).toEqual(cup([C, 35]));
    expect(cup([C, 20])).toEqual(cup([kx(-1, C), 20]));
    expect(cup([C, 20])).not.toEqual(cup([C, 21]));
    // 계산하는 곱 (A-kE)B가 같으면 같은 문항이다.
    const sp = sameOf("shift-product-entry");
    expect(sp([A, B, 2, [0, 0], 0])).toEqual(sp([add(A, eye()), B, 3, [1, 1], 2]));
  });

  it("새 구조의 «같은 수» 열쇠는 답을 정하는 수만 본다", () => {
    const spec = (key: string) => (x04.extra ?? []).find((s) => s.key === key)!;
    const same = (key: string, args: unknown[]) => sameKeys(spec(key) as never, args);
    // 대각 성분의 부호, 남은 성분, 위 / 아래 삼각은 답의 부호 · 배수만 바꾼다.
    expect(same("equal-diagonal-power", [2, 3, 1, 5])).toEqual(same("equal-diagonal-power", [-2, -1, 0, 5]));
    expect(same("equal-diagonal-power", [2, 3, 1, 5])).not.toEqual(same("equal-diagonal-power", [2, 3, 1, 6]));
    // m²의 약수의 개수가 같으면(2와 3) 같은 계산이다.
    expect(same("nilpotent-entry-count", [2, 0])).toEqual(same("nilpotent-entry-count", [3, 1]));
    expect(same("nilpotent-entry-count", [2, 0])).not.toEqual(same("nilpotent-entry-count", [6, 0]));
  });

  it("A²=O인 행렬의 개수는 성분을 넣어 센 수와 같고, b=0인 경우를 버려야 한다", () => {
    for (const m of [2, 4, 6]) {
      let all = 0;
      let positive = 0;
      for (let b = -m * m; b <= m * m; b++)
        for (let d = -2 * m; d <= 2 * m; d++)
          for (let c = -m * m; c <= m * m; c++) {
            const A = [
              [m, b],
              [c, d],
            ];
            if (mul(A, A).flat().some((v) => v !== 0)) continue;
            all++;
            if (b + c > 0) positive++;
          }
      const divisors = Array.from({ length: m * m }, (_, i) => i + 1).filter((k) => (m * m) % k === 0).length;
      expect(all, `m=${m}`).toBe(2 * divisors);
      expect(positive, `m=${m}`).toBe(divisors - 1);
    }
  });

  it("관계식의 거듭제곱은 두 지수가 같은 꼴이거나 부호만 다르면 쓰지 않는다", () => {
    const s = (x04.extra ?? []).find((t) => t.key === "relation-power-combination")!;
    const test = s.more!.test as (...a: number[]) => string | false;
    // A³=E이면 A^10과 A^13은 같은 A이다.
    expect(test(-1, 10, 13, 1)).toBeTruthy();
    // A³=-E이면 A^10=-A, A^13=A로 부호만 다르다.
    expect(test(1, 10, 13, 1)).toBeTruthy();
    for (const { f, items } of xs.filter(({ f }) => f.id.endsWith("relation-power-combination")))
      for (const d of items) expect(d.answer, f.id).not.toBe("$0$");
  });
});
