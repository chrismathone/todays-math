// @vitest-environment node
/**
 * HC10404 행렬의 곱셈의 성질 — 확장 판(`common1/matrices/x04.ts` · `x04extra.ts`)만 지킨다.
 * 공용 시험(`highExpansion.test.ts`)이 모든 차시에 거는 검산 · 변조 · 겹침 · 상한 · 표기 · 오답 설명의 검산(`audit`)
 * 위에, 이 차시의 칸 표 · 조사 · «같은 수» 열쇠 · 쓰지 않는 도구를 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import { add, eye, kx, mat, mul, pow, same, sub, type M } from "@/lib/examStudy/families/high/common1/matrices/kit";
import { x04 } from "@/lib/examStudy/families/high/common1/matrices/x04";
import { diagKey, m2, squareKey } from "@/lib/examStudy/families/high/common1/matrices/xkit";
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
  "기본 서술형": 26,
  "응용 객관식": 26,
  "응용 단답형": 24,
  "응용 서술형": 20,
  "심화하 객관식": 15,
  "심화하 단답형": 30,
  "심화하 서술형": 18,
  "심화중 객관식": 12,
  "심화중 단답형": 29,
  "심화중 서술형": 16,
  "심화상 객관식": 15,
  "심화상 단답형": 18,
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

  it("새 구조는 응용 · 심화중에 있고 한 유형이 다섯 문항을 넘지 않는다", () => {
    // relation-power-combination은 경우 나누기가 하나라 심화상에서 심화중으로(검토 125~128), 다시 심화하로 옮겼다
    // (재검토 6).
    const levels = new Set(fresh.filter(({ items }) => items.length).map(({ f }) => f.difficulties[0]));
    // 기본은 x2의 product-square-fix(틀린 풀이 고치기).
    expect([...levels].sort()).toEqual(["기본", "심화중", "심화하", "응용"].sort());
    // x2의 새 유형(`x04.late`)은 한 유형 열까지.
    const late = new Set((x04.late ?? []).map((s) => s.key));
    for (const { f, items } of xs)
      expect(items.length, f.id).toBeLessThanOrEqual(late.has(f.high.spec.key) ? 10 : 5);
  });

  it("x2 새 유형 commuting-natural-count: 판단 하나를 빠뜨린 풀이는 정답과 다른 값에 닿는다(발문의 수로 따로 계산)", () => {
    const found = fresh.find(({ f }) => f.high.spec.key === "commuting-natural-count");
    expect(found).toBeDefined();
    const args = found!.f.high.spec.args as unknown as number[][];
    expect(args.length).toBe(10);
    const bad: string[] = [];
    for (const [p, q, r, s, M, N] of args) {
      // x, y는 M 이하, z, w는 N 이하(독립 검토 8). 네 성분을 모두 견준 바른 셈 · 둘째 등식(1, 2)을 빠뜨린 셈 ·
      // w-x의 부호를 거꾸로 쓴 셈
      const count = (useSecond: boolean, sign = 1) => {
        let n = 0;
        for (let x = 1; x <= M; x++)
          for (let y = 1; y <= M; y++)
            for (let z = 1; z <= N; z++)
              for (let w = 1; w <= N; w++) {
                const first = q * z === r * y;
                const second = q * sign * (w - x) === (s - p) * y;
                n += Number(first && (!useSecond || second));
              }
        return n;
      };
      const right = count(true);
      if (M === N) bad.push(`${[p, q, r, s, M, N]}: 범위가 하나`);
      if (count(false) === right) bad.push(`${[p, q, r, s, M, N]}: 둘째 등식`);
      if (count(true, -1) === right) bad.push(`${[p, q, r, s, M, N]}: w-x의 부호`);
      // x를 고르면 w가 정해진다고 보아 y마다 M가지로 센 셈
      let allN = 0;
      for (let y = 1; y <= M; y++) {
        const z = (r * y) / q;
        const d = ((s - p) * y) / q;
        const ok = [...Array(M).keys()].some((i) => i + 1 + d >= 1 && i + 1 + d <= N);
        if (Number.isInteger(z) && z >= 1 && z <= N && Number.isInteger(d) && ok) allN += M;
      }
      if (allN === right) bad.push(`${[p, q, r, s, M, N]}: (x, w)의 개수`);
      if (right < 4) bad.push(`${[p, q, r, s, M, N]}: 개수`);
    }
    expect(bad).toEqual([]);
  });

  it("x2 새 유형 square-relation-count: a+d≠p인 경우와 a+d=p인 경우를 모두 써야 답이 나온다(발문의 수로 따로 계산)", () => {
    const found = fresh.find(({ f }) => f.high.spec.key === "square-relation-count");
    expect(found).toBeDefined();
    const args = found!.f.high.spec.args as unknown as number[][];
    expect(args.length).toBe(10);
    const bad: string[] = [];
    for (const [r1, r2, M] of args) {
      const [p, q] = [r1 + r2, -r1 * r2];
      let [all, scalar, diag] = [0, 0, 0];
      for (let a = -M; a <= M; a++)
        for (let b = -M; b <= M; b++)
          for (let c = -M; c <= M; c++)
            for (let d = -M; d <= M; d++) {
              const ok =
                a * a + b * c === p * a + q &&
                b * (a + d) === p * b &&
                c * (a + d) === p * c &&
                d * d + b * c === p * d + q;
              if (!ok) continue;
              all++;
              if (a + d !== p) scalar++;
              if (!b && !c) diag++;
            }
      // a+d≠p인 경우를 빠뜨림 · a+d=p인 경우를 빠뜨림 · b=c=0인 것만 셈
      if (!scalar || scalar === all || diag === all) bad.push(`${[r1, r2, M]}`);
    }
    expect(bad).toEqual([]);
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
    // 행렬 하나에 한 문항: 전치하거나 지수만 바꾼 것도 같은 문항이다(검토 23 · 27).
    expect(cup([C, 20])).toEqual(cup([C, 21]));
    expect(cup([C, 20])).toEqual(cup([[[0, 1], [-1, -1]], 22]));
    // 계산하는 곱 (A-kE)B가 같으면 같은 문항이다.
    const sp = sameOf("shift-product-entry");
    expect(sp([A, B, 2, [0, 0], 0])).toEqual(sp([add(A, eye()), B, 3, [1, 1], 2]));
  });

  it("새 구조의 «같은 수» 열쇠는 답을 정하는 수만 본다", () => {
    const spec = (key: string) => (x04.extra ?? []).find((s) => s.key === key)!;
    const same = (key: string, args: unknown[]) => sameKeys(spec(key) as never, args);
    // 대각 성분의 부호, 남은 성분, 위 / 아래 삼각은 답의 부호 · 배수만 바꾼다.
    expect(same("equal-diagonal-power", [2, 3, 1, 5])[0]).toEqual(same("equal-diagonal-power", [-2, -1, 0, 5])[0]);
    expect(same("equal-diagonal-power", [2, 3, 1, 5])[0]).not.toEqual(same("equal-diagonal-power", [2, 3, 1, 6])[0]);
    // 둘째 열쇠는 행렬: 전치하고 부호를 바꾼 행렬은 지수가 달라도 같은 문항이다(검토 44 · 45).
    expect(same("equal-diagonal-power", [3, -1, 1, 5])[1]).toEqual(same("equal-diagonal-power", [-3, -1, 0, 4])[1]);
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

  it("조건을 만족시키는 행렬이 실제로 있다(늘린 문항은 전부, 공개 문항은 센다)", () => {
    // 행렬이 발문에 그대로 있거나 성분 몇 개만 감춘 유형은 공용 시험의 독립 검산(check)이 감춘 성분을 구해 모든 조건을
    // 다시 확인한다. 여기서는 행렬을 관계식으로만 주는 유형을 본다.
    const argsOf = (key: string, fs: typeof v1) =>
      fs.filter(({ f }) => f.high.spec.key === key).flatMap(({ f }) => f.high.spec.args as unknown[][]);
    const bad = (key: string, fs: typeof v1, ok: (a: unknown[]) => boolean) => argsOf(key, fs).filter((a) => !ok(a)).length;
    // 세제곱의 합과 차: A±B=M, AB=N, AB=BA. B는 M과 바꿀 수 있어 M의 일차식이고, M의 고윳값 λ마다 B의 고윳값 b가
    // 실수인 이차방정식(합 b²-λb+μ=0, 차 b²+λb-μ=0, μ는 N의 고윳값)을 풀어야 한다.
    const realPair = ([form, M, N]: unknown[]) => {
      const [m, n] = [M as number[][], N as number[][]];
      const n1 = m[0][1] !== 0 ? n[0][1] / m[0][1] : n[1][0] / m[1][0];
      const n0 = n[0][0] - n1 * m[0][0];
      if (![0, 1].every((i) => [0, 1].every((j) => Math.abs(n[i][j] - (n0 * (i === j ? 1 : 0) + n1 * m[i][j])) < 1e-9)))
        return false;
      const [t, d] = [m[0][0] + m[1][1], m[0][0] * m[1][1] - m[0][1] * m[1][0]];
      const s = form ? 1 : -1;
      const D = (l: number) => l * l + 4 * s * (n0 + n1 * l);
      const disc = t * t - 4 * d;
      if (disc < 0) return true;
      if (disc > 0) return [-1, 1].every((e) => D((t + e * Math.sqrt(disc)) / 2) >= -1e-9);
      const g = D(t / 2);
      return g > 1e-9 || (Math.abs(g) < 1e-9 && Math.abs(n1 + (s * t) / 4) < 1e-9);
    };
    // 검토의 114(A-B=(3, -1; 1, -2), AB=(8, -2; 2, -2))는 실수 행렬이 없고, 검토의 예는 있다.
    expect(realPair([1, [[3, -1], [1, -2]], [[8, -2], [2, -2]]])).toBe(false);
    const [A, B] = [[[5, -2], [2, -5]], [[2, -1], [1, -3]]];
    expect(realPair([1, sub(A, B), mul(A, B)])).toBe(true);
    expect(bad("commuting-cube-identity~2", xs, realPair)).toBe(0);
    expect(argsOf("commuting-cube-identity~2", xs).length).toBe(5);
    // 공개 문항: 다섯 모두 실수 행렬이 있다(세어 본 값).
    expect(bad("commuting-cube-identity", v1, realPair)).toBe(0);
    // AB=A, BA=B, A+B=S: S²=2S이면 A=B=S/2가 조건을 만족시킨다(AB=S²/4=S/2=A).
    const absorbing = ([S]: unknown[]) => same(mul(S as M, S as M), kx(2, S as M));
    expect(bad("absorbing-pair~2", xs, absorbing)).toBe(0);
    expect(bad("absorbing-pair", v1, absorbing)).toBe(0);
    // A+B=E, AB=O: A²=A이면 B=E-A가 조건을 만족시킨다.
    const split = ([P]: unknown[]) => same(mul(P as M, P as M), P as M) && same(mul(P as M, sub(eye(), P as M)), kx(0, eye()));
    expect(bad("complementary-idempotent~2", xs, split)).toBe(0);
    expect(bad("complementary-idempotent", v1, split)).toBe(0);
    // A²±A+E=O인 행렬: (0, -1; 1, ∓1).
    for (const s of [1, -1]) {
      const R = [[0, -1], [1, s]];
      expect(add(add(mul(R, R), kx(-s, R)), eye())).toEqual([[0, 0], [0, 0]]);
    }
  });

  it("검토의 해설 · 보기 고침이 들어 있다", () => {
    const of = (key: string) => xs.filter(({ f }) => f.high.spec.key === key);
    const bad: string[] = [];
    // 57~61: 버리는 값을 밝히고, 인수의 차례를 x(x+1)로, 정답과 부호만 다른 보기를 넣는다.
    for (const { f } of of("involution-product-power~2"))
      for (const a of f.high.spec.args as [M, number, number, number, number, [number, number]][]) {
        const item = f.high.spec.make(...a);
        const t = item.steps.join("\n");
        if (/않아 버린다|\(x[+-]\d+\)x=0/.test(t)) bad.push(`버리는 문장 ${JSON.stringify(a)}`);
        const [Am, fq, g, x0, n] = a;
        const P = mul(Am, [[x0, fq], [g, x0]]);
        const c = mul(P, P)[0][0] ** Math.floor(n / 2);
        if (!(item.wrong ?? []).some((w) => w[0] === mat(kx(-c, P)))) bad.push(`부호만 다른 보기 ${JSON.stringify(a)}`);
      }
    // 82~86: 버릴 a가 든 보기가 둘 이상이다.
    for (const { f } of of("cube-condition-power~2"))
      for (const a of f.high.spec.args as [M, [number, number], number, number][]) {
        const item = f.high.spec.make(...a);
        const right = Number(/a=(-?\d+)/.exec(item.answer)![1]);
        const other = (item.wrong ?? []).filter((w) => /^\$a=(-?\d+)\$/.test(String(w[0])) && Number(/a=(-?\d+)/.exec(String(w[0]))![1]) !== right);
        if (other.length < 2) bad.push(`버릴 a ${JSON.stringify(a)}`);
      }
    // 102 · 103 · 105: (1, 1) · (2, 2) 성분만 묻는다. 117~119: 홀수 지수, (2, 1) 성분은 묻지 않는다.
    for (const { f, items } of of("nilpotent-shift-power~2"))
      for (const d of items) if (!/\$\((1, 1|2, 2)\)\$ 성분을 구하고/.test(d.content)) bad.push(`${f.id} 묻는 자리`);
    for (const { f, items } of of("anticommuting-power~2"))
      for (const d of items) {
        const n = Number(/\(A\+B\)\^\{(\d+)\}/.exec(d.content)![1]);
        if (n % 2 === 0 || d.content.includes("$(2, 1)$ 성분")) bad.push(`${f.id} ${n}`);
      }
    // 47~51: 따로 계산하는 풀이를 네 기준 모두가 받는다. 111: 거듭제곱 기준의 다른 풀이는 직접 곱하는 것이다.
    for (const { f, items } of of("difference-of-squares-unknown~2"))
      for (const d of items) if ((JSON.stringify(d.rubric).match(/따로 계산하는 풀이/g) ?? []).length < 4) bad.push(`${f.id} 채점`);
    for (const { f, items } of of("rank-one-power~2"))
      for (const d of items) {
        const r = JSON.stringify(d.rubric);
        if (!r.includes("직접 거듭 곱하여") || r.includes("거듭 넣어도")) bad.push(`${f.id} 채점`);
      }
    expect(bad).toEqual([]);
  });

  it("재검토(9c55df53b)의 흔한 오류는 그대로 이어 가면 정답과 다른 답 하나에 닿는다", () => {
    const of = (key: string) => xs.filter(({ f }) => f.high.spec.key === key);
    const errs = (d: (typeof xs)[number]["items"][number]) => JSON.stringify(d.rubric ?? "");
    const bad: string[] = [];
    const num = (t: string) => Number(t.replace(/\\frac\{(\d+)\}\{(\d+)\}/, (_, a, b) => `${Number(a) / Number(b)}`));
    // 1: rank-one-power — a+b=k/p로 놓은 오류의 끝이 적혀 있고 정답과 다르다.
    for (const { f, items } of of("rank-one-power~2"))
      for (const d of items) {
        const m = /구하는 성분을 \$(-?[\d\\{}frac-]+)\$으?로 구한다/.exec(errs(d).replace(/\\\\/g, "\\"));
        if (!m || num(m[1]) === num(d.answer.replace(/\$/g, ""))) bad.push(`${f.id} ${d.answer} ${m?.[1]}`);
      }
    // 2: commuting-form — 기준 1의 오류가 w=-x이고 정답은 0이 아니다(오류의 끝은 0).
    for (const { f, items } of of("commuting-form~2"))
      for (const d of items) {
        const r = errs(d);
        if (!r.includes("w=-x") || r.includes("늘 성립한다고") || d.answer === "$0$") bad.push(`${f.id} ${d.answer}`);
      }
    // 2: difference-of-squares-unknown — 기준 1은 AB+BA=O로 정답과 다른 x, 기준 3은 x=0.
    for (const { f, items } of of("difference-of-squares-unknown~2"))
      for (const d of items) {
        const r = errs(d).replace(/\\\\/g, "\\");
        const m = /AB\+BA=O\$로 세웠다\. .*?x=(-?[\d\\{}frac]+)\$이 된다/.exec(r);
        if (!m || num(m[1]) === num(d.answer.replace(/\$/g, ""))) bad.push(`${f.id} 기준 1 ${m?.[1]}`);
        if (!r.includes("$x=0$이 된다") || r.includes("늘 성립한다고") || r.includes("$BA$의 성분도")) bad.push(`${f.id} 기준 3`);
      }
    expect(bad).toEqual([]);
  });

  it("재검토(HC10404z) 1~3: AB=A, BA=B의 흔한 오류 넷은 끝까지 이으면 적힌 합에 닿고 그 합은 정답이 아니다", () => {
    const bad: string[] = [];
    const sum = (X: M) => X.flat().reduce((a, b) => a + b, 0);
    const list = xs.filter(({ f }) => f.high.spec.key === "absorbing-pair~2");
    expect(list.length).toBeGreaterThan(0);
    for (const { f, items } of list)
      for (const [v, a] of (f.high.spec.args as [M, number, number, number[]][]).entries()) {
        const [S, form, p, ks] = a;
        const E = eye();
        // 기준 1 «B=E» · 기준 2 «A=E»: 남은 행렬은 S-E. 식을 두 행렬로 직접 계산한다.
        const value = (A: M, B: M) => {
          const rest = form === 0 ? add(pow(A, ks[0]), pow(B, ks[1])) : add(mul(pow(A, ks[0]), pow(B, ks[1])), mul(pow(B, ks[2]), pow(A, ks[3])));
          return sum(add(pow(add(A, B), p), rest));
        };
        const right = value(kx(0.5, S), kx(0.5, S)); // A=B=S/2는 조건을 만족시킨다.
        const t = sum(S);
        const ends = [value(sub(S, E), E), value(E, sub(S, E)), p === 2 ? 2 * t : (2 ** p + 1) * t, 2 ** (p - 1) * t];
        const d = items[v];
        if (d.answer !== `$${right}$`) bad.push(`${f.id} ${v + 1}: 정답 ${d.answer} ≠ ${right}`);
        const text = JSON.stringify(d.rubric ?? "");
        for (const [k, e] of ends.entries()) {
          if (e === right) bad.push(`${f.id} ${v + 1}: 기준 ${k + 1}의 오류가 정답 ${right}`);
          if (!text.includes(`$${e}$`)) bad.push(`${f.id} ${v + 1}: 기준 ${k + 1}의 끝 ${e}가 글에 없음`);
        }
        if (text.includes("3A+B") || text.includes("2AB=2A")) bad.push(`${f.id} ${v + 1}: 옛 오류 글`);
      }
    expect(bad).toEqual([]);
  });

  it("재검토(HC10404z) 4: 세제곱의 합과 차에서 준 A±B가 한 성분만 다른 두 문항이 없다(공개 문항 포함)", () => {
    const given = (t: string) => {
      const m = /A[+-]B=\\begin\{pmatrix\}(-?\d+)&(-?\d+)\\\\(-?\d+)&(-?\d+)\\end\{pmatrix\}/.exec(t);
      return m ? m.slice(1).map(Number) : undefined;
    };
    const all = [...v1, ...xs]
      .filter(({ f }) => f.high.spec.key.startsWith("commuting-cube-identity"))
      .flatMap(({ f, items }) => items.map((d) => ({ x: given(d.content)!, wide: f.id.includes("~2") })));
    expect(all.every((a) => a.x)).toBe(true);
    expect(all.filter((a) => a.wide).length).toBe(5);
    const variants = (x: number[]) => [x, [x[0], x[2], x[1], x[3]]].flatMap((y) => [y, y.map((u) => -u)]);
    const bad: string[] = [];
    // 공개 문항끼리는 견주지 않는다(공개한 글은 바꾸지 않는다).
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++)
        if ((all[i].wide || all[j].wide) && variants(all[j].x).some((y) => y.filter((u, k) => u !== all[i].x[k]).length <= 1))
          bad.push(`${all[i].x} · ${all[j].x}`);
    expect(bad).toEqual([]);
  });

  it("재검토 4: 대각선 밖의 수만 배수인 행렬 · A가 같은 문항을 한 유형에 두지 않는다(공개 문항 포함)", () => {
    const firstA = (t: string) => {
      const m = /A=\\begin\{pmatrix\}(-?\d+)&(-?\d+)\\\\(-?\d+)&(-?\d+)\\end\{pmatrix\}/.exec(t);
      return m ? m2(...(m.slice(1).map(Number) as [number, number, number, number])) : undefined;
    };
    const bad: string[] = [];
    for (const key of ["equal-diagonal-power", "anticommuting-power"]) {
      // 공개 문항끼리의 짝은 고칠 수 없어 견주지 않는다 — 늘린 문항이 든 짝만 본다.
      const seen = new Map<string, { name: string; wide: boolean }>();
      for (const [wide, fs] of [
        [false, v1],
        [true, xs],
      ] as const)
        for (const { f, items } of fs.filter(({ f }) => f.high.spec.key.replace(/~2$/, "") === key))
          for (const [v, d] of items.entries()) {
            const A = firstA(d.content);
            if (!A) continue;
            const name = `${f.id} ${v + 1}`;
            for (const k of [squareKey(A), diagKey(A)]) {
              const was = seen.get(k);
              if (was && (was.wide || wide)) bad.push(`${key}: ${was.name} · ${name}`);
              if (!was) seen.set(k, { name, wide });
            }
          }
    }
    expect(bad).toEqual([]);
    // 대각선 밖의 수만 배수 · 전치 · 대각선 밖의 부호를 같은 것으로 본다.
    expect(diagKey(m2(-2, 0, 1, -2))).toBe(diagKey(m2(-2, 0, 2, -2)));
    expect(diagKey(m2(3, -4, 0, 3))).toBe(diagKey(m2(3, 0, -1, 3)));
    expect(diagKey(m2(1, -4, 3, -1))).toBe(diagKey(m2(1, 4, -3, -1)));
    expect(diagKey(m2(-2, 0, 1, -2))).not.toBe(diagKey(m2(-3, 0, 1, -3)));
    // 98: 세제곱의 합과 차의 두 행렬은 서로 다르다(A=B이면 A±B와 AB로 A가 바로 정해진다).
    for (const [form, Mx, N] of xs.filter(({ f }) => f.high.spec.key === "commuting-cube-identity~2").flatMap(({ f }) => f.high.spec.args as [number, M, M][]))
      if (form === 0) expect(same(mul(kx(0.5, Mx), kx(0.5, Mx)), N), JSON.stringify(Mx)).toBe(false);
  });

  it("교환법칙과 제곱의 두 성분: AB=BA가 없으면 B가 정해지지 않는다", () => {
    const s = (x04.extra ?? []).find((t) => t.key === "commuting-root-entries")!;
    const sums = (u: number, w: number, at: [number, number], A?: M) => {
      const out = new Set<number>();
      for (let x = -6; x <= 6; x++)
        for (let y = -6; y <= 6; y++)
          for (let z = -6; z <= 6; z++)
            for (let d = -6; d <= 6; d++) {
              const B = [[x, y], [z, d]];
              if (A && !same(mul(A, B), mul(B, A))) continue;
              const S = mul(B, B);
              if (S[0][0] === u && S[at[0]][at[1]] === w) out.add(x + y + z + d);
            }
      return out;
    };
    for (const { f } of xs.filter(({ f }) => f.high.spec.key === "commuting-root-entries"))
      for (const [p, q, up, m, t] of f.high.spec.args as number[][]) {
        const A = up ? [[p, q], [0, p]] : [[p, 0], [q, p]];
        const at: [number, number] = up ? [0, 1] : [1, 0];
        expect(sums(m * m, 2 * m * t, at, A).size, JSON.stringify([p, q, up, m, t])).toBe(2);
        expect(sums(m * m, 2 * m * t, at).size).toBeGreaterThan(2);
      }
    expect(s.difficulty).toBe("심화중");
  });

  it("두 차시의 늘린 문항에 «A^k이면 A^(k+1)도» 꼴의 줄과 뜻을 정하지 않은 «대각 성분»이 없다", () => {
    const bad: string[] = [];
    for (const f of highExpansionFamilies().filter((g) => g.high.lesson === "HC10403" || g.high.lesson === LESSON))
      for (let v = 0; v < sizeOf(f); v++) {
        const d = f.generate(0, v);
        const t = [d.content, d.solution, JSON.stringify(d.rubric ?? "")].join("\n");
        const hit = /A\^k|A\^\{k\+1\}|\^\{k-1\}|다음 거듭제곱에도|대각 성분/.exec(t);
        if (hit) bad.push(`${f.id} ${v + 1}: ${hit[0]}`);
      }
    expect(bad).toEqual([]);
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
