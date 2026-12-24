// @vitest-environment node
/**
 * HC10403 행렬의 곱셈 — 확장 판(`common1/matrices/x03.ts` · `x03extra.ts`)만 지킨다.
 * 공용 시험(`highExpansion.test.ts`)이 모든 차시에 거는 검산 · 변조 · 겹침 · 상한 · 표기 · 오답 설명의 검산(`audit`)
 * 위에, 이 차시의 칸 표 · 조사 · 서술형 채점의 짜임 · «같은 수» 열쇠 · 뒤 차시 도구를 본다.
 */
import { describe, expect, it } from "vitest";
import { highExpansionFamilies, highItemFamilies } from "@/lib/examStudy/families/high";
import { x03 } from "@/lib/examStudy/families/high/common1/matrices/x03";
import { pairKey, squareKey, tableKey } from "@/lib/examStudy/families/high/common1/matrices/xkit";
import { sameKeys } from "@/lib/examStudy/families/high/more";
import { fitJosa } from "@/lib/examStudy/families/high/spec";

const LESSON = "HC10403";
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
  "기본 객관식": 22,
  "기본 단답형": 20,
  "기본 서술형": 20,
  "응용 객관식": 26,
  "응용 단답형": 34,
  "응용 서술형": 24,
  "심화하 객관식": 21,
  "심화하 단답형": 32,
  "심화하 서술형": 20,
  "심화중 객관식": 28,
  "심화중 단답형": 36,
  "심화중 서술형": 20,
  "심화상 객관식": 21,
  "심화상 단답형": 20,
  "심화상 서술형": 10,
};

const textOf = (f: (typeof xs)[number]["f"], d: (typeof xs)[number]["items"][number], v: number) => {
  const note = [...f.high.notes.values()][v];
  return [d.content, d.answer, d.solution, JSON.stringify(d.rubric ?? ""), ...(note?.distractors ?? [])].join("\n");
};

describe("HC10403 확장 판", () => {
  it("칸마다의 문항 수는 보고서의 표와 같다", () => {
    const cells = new Map<string, number>();
    for (const { f, items } of [...v1, ...xs]) {
      const k = `${f.difficulties[0]} ${f.formats[0]}`;
      cells.set(k, (cells.get(k) ?? 0) + items.length);
    }
    expect(Object.fromEntries(cells)).toEqual(CELLS);
  });

  it("새 구조는 기본 · 응용 · 심화하 · 심화중 · 심화상에 있다(심화중은 x2의 product-entry-always-positive · 심화상은 x2의 square-entry-zero-count)", () => {
    const levels = new Set(fresh.filter(({ items }) => items.length).map(({ f }) => f.difficulties[0]));
    expect([...levels].sort()).toEqual(["기본", "심화상", "심화중", "심화하", "응용"].sort());
  });

  it("늘린 판이 모든 칸에 있고 심화중 · 심화상도 비지 않는다(심화상 서술형은 공개한 판만 — 검토 뒤 뺐다)", () => {
    const cells = new Set(xs.filter(({ items }) => items.length).map(({ f }) => `${f.difficulties[0]} ${f.formats[0]}`));
    for (const k of Object.keys(CELLS)) if (k !== "심화상 서술형") expect(cells.has(k), k).toBe(true);
  });

  it("검토가 고친 글이 남아 있다(y마다 아래 끝의 까닭 · 자연수 · AB의 기준 · 대입법)", () => {
    const of = (key: string) => xs.find(({ f }) => f.id.endsWith(key))!;
    const texts = (key: string) => of(key).items.map((d, v) => textOf(of(key).f, d, v));
    for (const t of texts("exact-cost-pairs~2")) {
      expect(t).not.toMatch(/아래 끝은 열량의 조건에서,/);
      expect(t).toMatch(/열량의 조건에서 얻은 수와 \$1\$ 가운데 큰 쪽/);
    }
    for (const t of texts("unknown-counts-sold~2")) expect(t).toMatch(/\(단, \$x\$, \$y\$는 자연수이다\.\)/);
    for (const d of of("unknown-count-calories~2").items) expect(JSON.stringify(d.rubric)).toMatch(/"expected":"\$AB=/);
    for (const d of of("square-root-integer~2").items) expect(JSON.stringify(d.rubric)).toMatch(/"expected":"\$a=-?\d+\$, \$b=-?\d+\$에서 \$A=/);
    for (const t of texts("unknown-column-system")) expect(t).toMatch(/넣어 정리하면|대입법/);
    for (const t of texts("three-tables-cost")) expect(t).not.toMatch(/유부초밥/);
  });

  it("새 구조 한 유형은 다섯 문항을 넘지 않고, 늘린 판 한 유형도 다섯을 넘지 않는다(x2 새 유형은 열까지)", () => {
    const late = new Set((x03.late ?? []).map((s) => s.key));
    for (const { f, items } of xs)
      expect(items.length, f.id).toBeLessThanOrEqual(late.has(f.high.spec.key) ? 10 : 5);
  });

  it("조사와 맺음이 깨진 곳이 없다", () => {
    // «$a^2=1$이 $c^2=4$보다»는 바른 글이라 «$이 $»는 보지 않는다(공개한 판 square-given-whole의 글).
    // «없고이다»처럼 이음씨끝 뒤에 «이다»가 붙은 깨진 맺음(HC10403x 검토 136, 138, 140)도 본다.
    const broken = /([가-힣])(를|을)는|방향를|이다이므로|다로 답|이다이다|이다\.이다|하였다했다|[을를]을|[을를]를 |[가-힣]고이다|[가-힣]다이다/;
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
        const hit = /(?<![\d.])1[a-z](?![a-z])|\+-|\+ -|-\s*-\d/.exec(t);
        if (t.split("$").some((s, i) => i % 2 === 1 && s.includes("?"))) bad.push(`${f.id} ${v + 1}: 수식 안의 물음표`);
        if (hit) bad.push(`${f.id} ${v + 1}: ${t.slice(Math.max(0, hit.index - 15), hit.index + 15)}`);
      }
    expect(bad).toEqual([]);
  });

  it("뒤 차시(HC10404)의 도구를 풀이 · 채점 · 오답 설명에 쓰지 않는다", () => {
    const later = /단위행렬|교환법칙|결합법칙|분배법칙|영행렬|역행렬|행렬식|케일리|AB=BA|A\(BC\)|A\^\{?n\}?/;
    const bad: string[] = [];
    for (const { f, items } of xs)
      for (const [v, d] of items.entries()) {
        const hit = later.exec(textOf(f, d, v));
        if (hit) bad.push(`${f.id} ${v + 1}: ${hit[0]}`);
      }
    expect(bad).toEqual([]);
  });

  it("서술형 새 구조는 기준마다 다른 풀이 · 부분 점수 · 오류가 있고, 부분 점수가 만점과 다르다", () => {
    type Crit = {
      role?: string;
      expected: string;
      alternatives?: string[];
      errors?: string[];
      scoring?: { partial?: { condition: string }[] };
    };
    const bad: string[] = [];
    for (const { f, items } of fresh) {
      if (f.formats[0] !== "서술형") continue;
      for (const [v, d] of items.entries()) {
        const cs = (((d.rubric as { criteria?: Crit[] } | undefined)?.criteria ?? []) as Crit[]).filter(
          (c) => c.role !== "answer",
        );
        if (cs.length < 2) bad.push(`${f.id} ${v + 1}: 기준 ${cs.length}`);
        for (const [i, c] of cs.entries()) {
          if (!c.alternatives?.length) bad.push(`${f.id} ${v + 1}: 기준 ${i + 1}에 다른 풀이 없음`);
          if (!c.errors?.length) bad.push(`${f.id} ${v + 1}: 기준 ${i + 1}에 오류 없음`);
          const part = (c.scoring?.partial ?? []).map((p) => p.condition);
          if (!part.length) bad.push(`${f.id} ${v + 1}: 기준 ${i + 1}에 부분 점수 없음`);
          for (const p of part) if (p === c.expected) bad.push(`${f.id} ${v + 1}: 부분 = 만점`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("객관식 새 구조와 늘린 객관식은 오답 설명을 계산으로 확인하거나 공개한 판의 계산을 그대로 쓴다", () => {
    for (const s of x03.extra) if (s.format === "객관식") expect(typeof s.more?.audit, s.key).toBe("function");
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

  it("«같은 수» 열쇠는 실수배 · 부호 · 전치 · 성분 맞바꿈을 같은 것으로 본다", () => {
    const A = [
      [2, -1],
      [3, 4],
    ];
    // 실수배, 전치, 같은 차례로 행과 열을 맞바꿈, 대각선 밖의 부호를 함께 바꿈
    expect(squareKey(A)).toBe(squareKey(A.map((r) => r.map((v) => -3 * v))));
    expect(squareKey(A)).toBe(squareKey([[2, 3], [-1, 4]]));
    expect(squareKey(A)).toBe(squareKey([[4, 3], [-1, 2]]));
    expect(squareKey(A)).toBe(squareKey([[2, 1], [-3, 4]]));
    expect(squareKey(A)).not.toBe(squareKey([[2, -1], [3, 5]]));
    const B = [
      [1, 2],
      [-2, 3],
    ];
    // 두 행렬 각각의 실수배, A의 행끼리 · B의 열끼리 맞바꿈, A의 열과 B의 행을 함께 맞바꿈, (Bᵀ, Aᵀ)
    expect(pairKey(A, B)).toBe(pairKey(A.map((r) => r.map((v) => 2 * v)), B.map((r) => r.map((v) => -v))));
    expect(pairKey(A, B)).toBe(pairKey([A[1], A[0]], B));
    expect(pairKey(A, B)).toBe(pairKey(A, B.map((r) => [r[1], r[0]])));
    expect(pairKey(A, B)).toBe(pairKey(A.map((r) => [r[1], r[0]]), [B[1], B[0]]));
    expect(pairKey(A, B)).toBe(pairKey([[1, -2], [2, 3]], [[2, 3], [-1, 4]]));
    expect(pairKey(A, B)).not.toBe(pairKey(B, A));
    expect(tableKey([[1, 2, 3]])).toBe(tableKey([[3], [1], [2]]));
  });

  it("늘린 판의 «같은 수» 열쇠는 묻는 성분 · 정답 자리를 보지 않는다(묻는 값만 다른 문항을 막는다)", () => {
    const s = { key: "product-entry~2", more: x03.more["product-entry"] } as never;
    const A = [
      [1, 2],
      [3, 4],
    ];
    const B = [
      [2, -1],
      [1, 3],
    ];
    expect(sameKeys(s, [A, B, [0, 0], 0])).toEqual(sameKeys(s, [A, B, [1, 1], 3]));
    const c = { key: "cube-entry~2", more: x03.more["cube-entry"] } as never;
    expect(sameKeys(c, [A, [0, 1]])).toEqual(sameKeys(c, [[[4, 3], [2, 1]], [1, 1]]));
  });

  it("재검토(9c55df53b): 판매 개수의 흔한 오류 넷은 끝까지 이어져 정답과 다른 합 하나에 닿는다", () => {
    const bad: string[] = [];
    for (const { f } of xs.filter(({ f }) => f.high.spec.key === "unknown-counts-sold~2"))
      for (const a of f.high.spec.args as [string[], number, number[][], number, number, number, string][]) {
        const [, k, B, x0, y0, T, op] = a;
        const item = f.high.spec.make(...a);
        const errors = item.steps.filter((l) => typeof l !== "string").map((l) => String((l as readonly string[])[3]));
        // 오류의 끝을 발문의 수로 다시 따라가 본다(풀이 함수의 계산을 쓰지 않는다).
        const [p1, p2, p3] = B.map((r) => r[0] - r[1]);
        const G = p1 * x0 + p2 * y0 + p3 * k;
        const nat = (u: number, w: number, s: number) => {
          const out: [number, number][] = [];
          for (let y = 1; w * y < s; y++) if ((s - w * y) % u === 0) out.push([(s - w * y) / u, y]);
          return out;
        };
        const cost = ([x, y]: [number, number]) => B[0][1] * x + B[1][1] * y + B[2][1] * k;
        const fits = (q: [number, number]) => (op === "이상" ? cost(q) >= T : cost(q) <= T);
        const ord = ([x, y]: [number, number]) => (x0 > y0 ? x > y : x < y);
        const sols = nat(p1, p2, G - p3 * k);
        if (sols.some((q) => cost(q) === T)) bad.push(`${JSON.stringify(a)} 한계가 원가와 같음`);
        // 기준 1은 셋째 상품의 개수를 곱하지 않은 오류, 그것이 끝까지 안 가면 두 상품의 이익을 바꾸어 곱한 오류다.
        const noK = nat(p1, p2, G - p3).filter(fits).filter(ord);
        const ends = [
          noK.length === 1 ? noK : nat(p2, p1, G - p3 * k).filter(fits).filter(ord),
          sols.map(([x, y]): [number, number] => [y, x]).filter(fits).filter(ord),
          sols.filter((q) => !fits(q)).filter(ord),
          sols.filter(fits).filter((q) => !ord(q)),
        ];
        ends.forEach((e, i) => {
          const said = /개수의 합을 \$(\d+)\$로 구했다\.$/.exec(errors[i]);
          if (e.length !== 1 || e[0][0] + e[0][1] === x0 + y0 || !said || Number(said[1]) !== e[0][0] + e[0][1])
            bad.push(`${JSON.stringify(a)} 기준 ${i + 1}: ${e.length}쌍, ${errors[i].slice(-40)}`);
        });
      }
    expect(bad).toEqual([]);
  });

  it("재검토(9c55df53b): 제곱의 세 성분은 첫 단계가 공개 문항과 다르고, 정수 조건의 두 문항은 답이 되풀이되지 않는다", () => {
    const step = (a: number, b: number, c: number) => `${b},${a + c}`;
    const pubs = v1.filter(({ f }) => f.high.spec.key === "square-given-whole").flatMap(({ f }) => f.high.spec.args as number[][]);
    const wide = xs.filter(({ f }) => f.high.spec.key === "square-given-whole~2").flatMap(({ f }) => f.high.spec.args as number[][]);
    const all = [...pubs, ...wide].map(([a, b, c]) => step(a, b, c));
    expect(new Set(all).size).toBe(all.length);
    const answers = xs
      .filter(({ f }) => f.high.spec.key === "square-root-integer~2")
      .flatMap(({ f }) => (f.high.spec.args as number[][]).map(([p, b, a]) => `${Math.abs(p)},${Math.abs(a * (p * p + p * b + b * b))}`));
    expect(new Set(answers).size).toBe(answers.length);
  });

  it("버리는 경우가 있는 새 구조는 그 조건을 빼면 답이 둘이 되고, 두 답이 다르다", () => {
    const spec = (key: string) => {
      const found = xs.find(({ f }) => f.id.endsWith(key))!.f.high.spec;
      expect(found.args.length, key).toBeGreaterThan(0);
      return found;
    };
    for (const [p, q, r] of spec("row-column-both-orders").args as unknown as number[][]) {
      const r2 = -(p + q) - r;
      expect(Math.sign((p + q) * r)).not.toBe(Math.sign((p + q) * r2));
      expect(r * r).not.toBe(r2 * r2);
    }
    for (const [a1, a2] of spec("square-equals-multiple").args as unknown as number[][]) {
      const k = a1 + a2;
      expect(k * a1).not.toBe(k * a2);
    }
  });

  it("x2 새 유형: 판단 하나를 빠뜨린 풀이는 정답과 다른 값에 닿는다(발문의 수로 따로 계산)", () => {
    const argsOf = (key: string) => {
      const found = fresh.find(({ f }) => f.high.spec.key === key);
      expect(found, key).toBeDefined();
      return found!.f.high.spec.args as unknown as number[][];
    };
    const bad: string[] = [];
    // entry-equation-union-sum: A=(x, a; b, x), B=(x, c; d, e). (1, 1)=(2, 2)는 x²-ex+ad-bc=0,
    // 모든 성분의 합이 s는 x²+(b+c+d+e)x+ad+ae+bc-s=0.
    const roots = (p: number, q: number) => {
      const D = p * p - 4 * q;
      return D < 0 ? [] : D === 0 ? [-p / 2] : [(-p - Math.sqrt(D)) / 2, (-p + Math.sqrt(D)) / 2];
    };
    const us = argsOf("entry-equation-union-sum");
    expect(us.length).toBe(10);
    for (const [a, b, c, d, e, s] of us) {
      const [p0, q0, p2, q2] = [-e, a * d - b * c, b + c + d + e, a * d + a * e + b * c - s];
      const [r0, r2] = [roots(p0, q0), roots(p2, q2)];
      const all = [...r0, ...r2.filter((t) => !r0.some((r) => Math.abs(r - t) < 1e-9))];
      const right = all.reduce((t, r) => t + r, 0);
      const sum = (rs: number[]) => rs.reduce((t, r) => t + r, 0);
      // 판별식 · 공통근을 보지 않음 / 한 조건을 빠뜨림 / 실근이 없는 방정식이 없다
      const slips = { loose: -p0 - p2, onlyD: sum(r0), onlyS: sum(r2) };
      for (const [k, w] of Object.entries(slips)) if (Math.abs(w - right) < 1e-9) bad.push(`union ${[a, b, c, d, e, s]}: ${k}`);
      if (!r0.length || !r2.length) bad.push(`union ${[a, b, c, d, e, s]}: 실근이 없는 방정식`);
    }
    // 공통근이 있는 문항이 다섯 이상(독립 검토 3)
    const common = us.filter(([a, b, c, d, e, s]) => {
      const r0 = roots(-e, a * d - b * c);
      const r2 = roots(b + c + d + e, a * d + a * e + b * c - s);
      return r0.some((r) => r2.some((t) => Math.abs(r - t) < 1e-9));
    }).length;
    if (common < 5) bad.push(`union 공통근 ${common}`);
    // product-entry-always-positive: x²의 계수에 k가 들고, «양수»와 «0 이상»을 바꾸어 읽으면 개수가 다르다.
    const ap = argsOf("product-entry-always-positive");
    expect(ap.length).toBe(10);
    for (const [u, v, m1, n1, m2, n2, w, d, s] of ap) {
      if (!u) bad.push(`always ${[u, v]}: x²의 계수가 수`);
      const count = (strict: boolean, discOnly = false) => {
        let n = 0;
        for (let k = -500; k <= 500; k++) {
          const [A, B, C] = [u * k + v, (m1 + m2) * k + n1 + n2, w * k + d];
          const D = B * B - 4 * A * C;
          const inD = strict ? D < 0 : D <= 0;
          n += Number(discOnly ? inD : A === 0 ? B === 0 && (strict ? C > 0 : C >= 0) : A > 0 && inD);
        }
        return n;
      };
      const right = count(s === 1);
      if (right === count(s !== 1)) bad.push(`always ${[u, v, m1, n1, m2, n2, w, d, s]}: 끝점`);
      // 판별식의 부등식만 푼 개수는 정답과 다르다(독립 검토 4)
      if (right === count(s === 1, true)) bad.push(`always ${[u, v, m1, n1, m2, n2, w, d, s]}: 판별식만`);
    }
    // computable-product-pairs: 같은 행렬을 두 번 고르는 판단과 차례의 판단이 모두 답을 바꾼다.
    const pp = argsOf("computable-product-pairs") as unknown as [number[][], number, number, number?][];
    expect(pp.length).toBe(10);
    // 곱의 행의 수와 열의 수를 견주는 문항(form 3)이 다섯 이상이고, 비교를 거꾸로 하거나 곱의 크기를 거꾸로 읽은
    // 개수가 정답과 다르다(독립 검토 1).
    if (pp.filter(([, form]) => form === 3).length < 5) bad.push("pairs 곱의 크기 다섯 미만");
    for (const [sz, form, , dir] of pp) {
      if (form !== 3) continue;
      const big = (a: number, b: number) => (dir ? b > a : a > b);
      const cnt = (f: (x: number[], y: number[]) => boolean) => {
        let c = 0;
        for (let i = 0; i < sz.length; i++) for (let j = 0; j < sz.length; j++) c += Number(i !== j && f(sz[i], sz[j]));
        return c;
      };
      const right = cnt((x, y) => x[1] === y[0] && big(x[0], y[1]));
      const rev = cnt((x, y) => x[0] === y[1] && big(x[1], y[0]));
      const flip = cnt((x, y) => x[1] === y[0] && big(y[1], x[0]));
      if (rev === right || flip === right) bad.push(`pairs ${JSON.stringify(sz)} 거꾸로`);
    }
    for (const [sz, form] of pp) {
      if (form === 3) continue;
      const n = (self: boolean, ordered: boolean, both: boolean) => {
        let c = 0;
        for (let i = 0; i < 5; i++)
          for (let j = ordered ? 0 : i; j < 5; j++) {
            if (i === j && !self) continue;
            const xy = sz[i][1] === sz[j][0];
            const yx = sz[j][1] === sz[i][0];
            c += Number(both ? xy && yx : ordered ? xy : xy || yx);
          }
        return c;
      };
      const right = form === 2 ? n(false, false, true) : n(form === 1, true, false);
      const slips =
        form === 2
          ? [n(false, false, false), 2 * right]
          : [n(form !== 1, true, false), n(form === 1, false, false)];
      if (slips.includes(right)) bad.push(`pairs ${JSON.stringify(sz)} ${form}`);
    }
    // two-town-flow: 행과 열을 바꾼 행렬 · 한 해에서 멈춤은 정답과 다르다.
    const tf = argsOf("two-town-flow");
    expect(tf.length).toBe(10);
    for (const [a, b, x, y, ask] of tf as unknown as number[][]) {
      const [n, who] = [[2, 2, 3][ask], [0, 1, 0][ask]];
      const go = (m: number[][]) => {
        let v = [x, y] as number[];
        const all = [v];
        for (let i = 0; i < n; i++) {
          v = [(m[0][0] * v[0] + m[0][1] * v[1]) / 100, (m[1][0] * v[0] + m[1][1] * v[1]) / 100];
          all.push(v);
        }
        return all;
      };
      const right = go([
        [100 - a, b],
        [a, 100 - b],
      ]);
      const flipped = go([
        [100 - a, a],
        [b, 100 - b],
      ]);
      if ([flipped[n][who], right[1][who]].includes(right[n][who])) bad.push(`town ${[a, b, x, y, ask]}`);
    }
    expect(bad).toEqual([]);
  });
});
