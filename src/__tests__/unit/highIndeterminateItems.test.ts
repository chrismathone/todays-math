// @vitest-environment node
/** HC10222 부정방정식의 유형 표 · 표기 · 채점 기준 · 정답 자리 · 독립 검산을 지킨다. 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { describe, expect, it, vi } from "vitest";
import { highItemAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { prepareHighAdoption } from "@/lib/examStudy/adoptHigh";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { indeterminateLessons } from "@/lib/examStudy/families/high/common1/indeterminate";
import {
  numeric,
  onlyRealPoint,
} from "@/lib/examStudy/families/high/common1/indeterminate/kit";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";
import { generate } from "@/lib/examStudy/serve";

vi.mock("server-only", () => ({}));

const specs = indeterminateLessons.flatMap((l) => l.specs);
const families = highItemFamilies().filter((f) => f.high.lesson === "HC10222");
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [item.content, item.answer, item.solution, JSON.stringify(item)].join("\n");
const keyOf = (id: string) => id.replace(/^.*?-0222-/, "");
const byKey = (key: string) => {
  const f = families.find((g) => keyOf(g.id) === key);
  if (!f) throw Error(key);
  return itemsOf(f);
};
/** 수식 안의 정수 */
const nums = (text: string) =>
  [...text.matchAll(/-?\d+/g)].map((m) => Number(m[0]));

/**
 * 겹침 열쇠 — 발문의 등식을 문자의 부호 바꾸기 · 평행이동 · 문자 바꾸기에 대하여 같은 꼴로 모은다.
 * 이차 이하의 등식은 이차 부분의 행렬을 문자의 순열과 부호로 돌린 것 가운데 가장 작은 글과, 이차 부분이 정칙이면
 * 정류점에서의 값(평행이동을 지운 상수)을, 정칙이 아니면 일차항까지 같은 방법으로 돌린 글을 쓴다. 등식 전체에 0이 아닌
 * 수를 곱한 것도 같은 꼴로 본다(가장 큰 계수로 나누고 부호를 둘 다 본다).
 */
type Fn = ReturnType<typeof numeric>;
const PERMS: Record<number, number[][]> = {
  1: [[0]],
  2: [
    [0, 1],
    [1, 0],
  ],
  3: [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ],
};
/**
 * 이차가 아닌 등식(두 제곱의 합의 곱 등)의 열쇠 — 정해 둔 여섯 점에서의 값을, 문자의 순열 · 부호와 전체 부호 ·
 * 크기에 대하여 가장 작은 글로 모은다(평행이동은 보지 않는다).
 */
function sampledKey(f: Fn): string | null {
  const pts = [
    [0.37, 1.21, -0.83],
    [-1.13, 0.59, 1.7],
    [2.03, -0.71, 0.29],
    [0.5, 1.9, -1.4],
    [-0.9, -1.6, 0.77],
    [1.45, 0.33, 2.2],
  ];
  const F = (v: number[]) => f(v[0], v[1], v[2]);
  const used = [0, 1, 2].filter((i) =>
    pts.some(
      (p) =>
        Math.abs(F(p) - F(p.map((v, j) => (j === i ? v + 0.5 : v)))) > 1e-9,
    ),
  );
  const n = used.length;
  if (n === 0) return null;
  let best: string | null = null;
  for (const P of PERMS[n])
    for (let mask = 0; mask < 1 << n; mask++) {
      const vals = pts.map((pt) => {
        const v = [0, 0, 0];
        used.forEach((_, k) => {
          v[used[P[k]]] = ((mask >> k) & 1 ? -1 : 1) * pt[k];
        });
        return F(v);
      });
      const scale = Math.max(...vals.map(Math.abs)) || 1;
      for (const sign of [1, -1]) {
        const text = `S${n}:${vals.map((v) => Math.round((sign * v * 1e6) / scale) / 1e6).join(",")}`;
        if (best === null || text < best) best = text;
      }
    }
  return best;
}
/**
 * 이차 이하의 등식의 열쇠. `noTail`이면 평행이동을 지운 상수까지 버리고 이차 부분만 쓴다 — 상수항을 문자 k로
 * 바꾼 등식(«…+k=0»)은 k에 어떤 값을 넣느냐에 따라 상수가 달라지므로, 이차 부분이 같은 다른 문항과 겹친다.
 */
function shapeKey(math: string, noTail = false): string | null {
  let f: Fn;
  try {
    // 상수 k가 든 등식(«…+k=0»)은 k를 지운 꼴로 견준다
    f = numeric(math.replace(/[+-]k(?![a-z])/g, ""));
  } catch {
    return null;
  }
  return fnKey(f, noTail);
}
function fnKey(f: Fn, noTail = false): string | null {
  const F = (v: number[]) => f(v[0], v[1], v[2]);
  const unit = (i: number) => [0, 1, 2].map((j) => (j === i ? 1 : 0));
  const c0 = F([0, 0, 0]);
  const g = [0, 1, 2].map((i) => (F(unit(i)) - F(unit(i).map((v) => -v))) / 2);
  const A = [0, 1, 2].map((i) =>
    [0, 1, 2].map((j) =>
      i === j
        ? (F(unit(i)) + F(unit(i).map((v) => -v))) / 2 - c0
        : (F(unit(i).map((v, k) => v + unit(j)[k])) -
            F(unit(i)) -
            F(unit(j)) +
            c0) /
          2,
    ),
  );
  const Q = (v: number[]) =>
    c0 +
    v.reduce((s, vi, i) => s + g[i] * vi, 0) +
    v.reduce(
      (s, vi, i) => s + v.reduce((t, vj, j) => t + A[i][j] * vi * vj, 0),
      0,
    );
  // 이차가 아니면(제곱의 합의 곱 · 세제곱 등) 점의 값으로 견준다
  for (const v of [
    [2, 3, -1],
    [-3, 1, 2],
    [1, -2, 5],
  ])
    if (Math.abs(Q(v) - F(v)) > 1e-6) return noTail ? null : sampledKey(f);
  const used = [0, 1, 2].filter((i) => g[i] !== 0 || A[i].some((a) => a !== 0));
  const n = used.length;
  if (n === 0) return null;
  const sub = used.map((i) => used.map((j) => A[i][j]));
  const gs = used.map((i) => g[i]);
  const det =
    n === 1
      ? sub[0][0]
      : n === 2
        ? sub[0][0] * sub[1][1] - sub[0][1] * sub[1][0]
        : sub[0][0] * (sub[1][1] * sub[2][2] - sub[1][2] * sub[2][1]) -
          sub[0][1] * (sub[1][0] * sub[2][2] - sub[1][2] * sub[2][0]) +
          sub[0][2] * (sub[1][0] * sub[2][1] - sub[1][1] * sub[2][0]);
  let tail = "";
  let lin = gs;
  if (Math.abs(det) > 1e-9) {
    // 2A p = −g 를 풀어 정류점의 값을 상수로 쓴다(크라메르)
    const solve = (M: number[][], b: number[]) => {
      const d = (X: number[][]) =>
        X.length === 1
          ? X[0][0]
          : X.length === 2
            ? X[0][0] * X[1][1] - X[0][1] * X[1][0]
            : X[0][0] * (X[1][1] * X[2][2] - X[1][2] * X[2][1]) -
              X[0][1] * (X[1][0] * X[2][2] - X[1][2] * X[2][0]) +
              X[0][2] * (X[1][0] * X[2][1] - X[1][1] * X[2][0]);
      const D = d(M);
      return b.map(
        (_, k) =>
          d(M.map((row, r) => row.map((v, c) => (c === k ? b[r] : v)))) / D,
      );
    };
    const p = solve(
      sub.map((row) => row.map((v) => 2 * v)),
      gs.map((v) => -v),
    );
    const full = [0, 0, 0];
    used.forEach((i, k) => (full[i] = p[k]));
    tail = `c${Math.round(Q(full) * 1e6) / 1e6}`;
    lin = gs.map(() => 0);
  } else tail = `c${c0}`;
  if (noTail) {
    tail = "c0";
    lin = gs.map(() => 0);
  }
  const perms = (k: number): number[][] =>
    k === 1
      ? [[0]]
      : k === 2
        ? [
            [0, 1],
            [1, 0],
          ]
        : [
            [0, 1, 2],
            [0, 2, 1],
            [1, 0, 2],
            [1, 2, 0],
            [2, 0, 1],
            [2, 1, 0],
          ];
  const scale =
    Math.max(...sub.flat().map(Math.abs), ...lin.map(Math.abs)) || 1;
  let best: string | null = null;
  for (const P of perms(n))
    for (let mask = 0; mask < 1 << n; mask++)
      for (const sign of [1, -1]) {
        const s = P.map((_, k) => ((mask >> k) & 1 ? -1 : 1));
        const M = P.map((i, a) =>
          P.map((j, b) => (sign * s[a] * s[b] * sub[i][j]) / scale),
        );
        const L = P.map((i, a) => (sign * s[a] * lin[i]) / scale);
        const t = tail.startsWith("c")
          ? `c${(sign * Number(tail.slice(1))) / scale}`
          : tail;
        const text = JSON.stringify([
          M.map((r) => r.map((v) => Math.round(v * 1e6) / 1e6)),
          L.map((v) => Math.round(v * 1e6) / 1e6),
          t,
        ]);
        if (best === null || text < best) best = text;
      }
  return best;
}

describe("HC10222 부정방정식", () => {
  it("확장 차시로 열려 있고 유형마다 다섯 문항이다", () => {
    const lesson = highLesson("HC10222");
    expect(lesson.scope).toBe("linked");
    expect(lesson.extension).toMatch(/학원 차시 이름/);
    for (const f of families) expect(itemsOf(f), f.id).toHaveLength(5);
    expect(new Set(specs.map((s) => s.key)).size).toBe(specs.length);
  });
  it("뒤 차시의 도구와 쓰지 않는 말이 없다", () => {
    const words = [
      "이차부등식",
      "연립부등식",
      "합동",
      "mod",
      "무한강하",
      "배수판정",
      "\\equiv",
      "\\sqrt{\\sqrt",
      "필요충분",
    ];
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = textOf(item);
        for (const w of words) expect(text, `${f.id} ${w}`).not.toContain(w);
        expect(text.replace(item.content, ""), f.id).not.toMatch(
          /\?(?![^$]*\$)/,
        );
      }
  });
  it("150문항의 발문 등식이 부호 바꾸기 · 평행이동 · 문자 바꾸기로 서로 겹치지 않는다", () => {
    // 등식마다 따로 열쇠를 세운다(한 문항의 열쇠를 이어 붙이면 등식이 둘인 문항은 하나인 문항과 영영 안 겹친다).
    // 여러 단계 문항: a, b만 든 등식은 a, b를 x, y로 읽고, 그 등식이 정하는 a, b(실수인 해가 한 점)를 x, y가 든
    // 등식에 넣어 다시 읽는다. 상수항이 k인 등식은 이차 부분만으로 다른 모든 등식과 견준다.
    const letters = (m: string) => m.replace(/\\[a-zA-Z]+/g, "");
    const full = new Map<string, string>();
    const quad = new Map<string, { name: string; k: boolean }[]>();
    const clash: string[] = [];
    let keyed = 0;
    for (const f of families)
      itemsOf(f).forEach((item, i) => {
        const eqs = [...item.content.matchAll(/\$([^$]+)\$/g)]
          .map((m) => m[1])
          .filter((m) => m.includes("=") && !m.includes(","));
        const name = `${keyOf(f.id)}#${i + 1}「${eqs.join(" · ")}」`;
        const abOnly = eqs.find(
          (m) => /[ab]/.test(letters(m)) && !/[xyz]/.test(letters(m)),
        );
        // a, b만 든 등식이 실수인 해를 한 점으로 정할 때만 그 a, b를 넣는다(«a+b=5» 같은 조건은 아니다)
        let ab: number[] | null = null;
        if (abOnly)
          try {
            const g = numeric(abOnly.replace(/a/g, "x").replace(/b/g, "y"));
            ab = onlyRealPoint(g, 2).map((v) => Math.round(v * 1e9) / 1e9);
          } catch {
            ab = null;
          }
        const keys: { full: string | null; quad: string | null; k: boolean }[] =
          [];
        for (const m of eqs) {
          const bare = letters(m);
          let text = m;
          if (m === abOnly) {
            if (!ab) continue;
            text = m.replace(/a/g, "x").replace(/b/g, "y");
          } else if (/[ab]/.test(bare)) {
            if (!ab || /\\/.test(m)) continue;
            text = m.replace(/a/g, `(${ab[0]})`).replace(/b/g, `(${ab[1]})`);
          } else if (!/[xyz]/.test(bare)) continue;
          keys.push({
            full: shapeKey(text),
            quad: shapeKey(text, true),
            k: /k(?![a-z])/.test(bare),
          });
        }
        if (keys.every((k) => k.full === null)) return;
        keyed++;
        for (const k of new Set(keys.map((k) => k.full))) {
          if (k === null) continue;
          const before = full.get(k);
          if (before && before !== name) clash.push(`${before} = ${name}`);
          else full.set(k, name);
        }
        for (const k of keys) {
          if (k.quad === null) continue;
          const list = quad.get(k.quad) ?? [];
          for (const o of list)
            if (o.name !== name && (o.k || k.k))
              clash.push(`${o.name} ≈ ${name} (이차 부분 · 상수 k)`);
          list.push({ name, k: k.k });
          quad.set(k.quad, list);
        }
      });
    expect(keyed).toBeGreaterThan(60);
    expect([...new Set(clash)]).toEqual([]);
  });
  it("부호를 모두 반대로 쓴 해로는 x+y+z가 정답이 되지 않는다(정답이 0이 아니다)", () => {
    for (const key of [
      "three-reals-from-sum-of-squares",
      "three-reals-from-chained-squares",
      "three-equal-reals-with-a-linear-condition",
    ]) {
      // 객관식의 answer는 보기 번호이므로 값은 저작 함수에서 읽는다
      const s = specs.find((t) => t.key === key)!;
      for (const args of s.args) {
        // 정답은 x+y+z이므로 (−x, −y, −z)로 구한 값은 −(정답)이다
        const answer = s.make(...args).answer;
        const [V] = nums(answer);
        expect(V, `${key} ${answer}`).toBeDefined();
        expect(V, `${key} ${answer}`).not.toBe(0);
      }
      for (const item of byKey(key)) expect(item.content).toMatch(/x\+y\+z/);
    }
  });
  it("서술형은 다섯 단계 이상이고, 부분 점수는 덜 한 상태를, 오류와 다른 풀이는 만점과 다른 글을 쓴다", () => {
    const unfinished =
      /으나|지 않았|지 않고|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const s of specs.filter((t) => t.format === "서술형"))
      for (const a of s.args) {
        const { steps } = s.make(...a);
        expect(steps.length, s.key).toBeGreaterThanOrEqual(5);
        for (const step of steps)
          if (typeof step !== "string") {
            count++;
            expect(step[1], s.key).toMatch(unfinished);
            expect(step[2], s.key).not.toBe(step[0]);
            expect(step[3], s.key).not.toBe(step[0]);
          }
      }
    expect(count).toBeGreaterThan(0);
  });
  it("서술형의 흔한 오류는 끝까지 이어져 결과를 적고, 그 결과는 정답과 다르다", () => {
    /** 글에 적힌 순서쌍 · 세 수 */
    const tuples = (t: string) =>
      [...t.matchAll(/\$\((-?\d+(?:, -?\d+)+)\)\$/g)].map((m) => m[1]);
    /** 마지막 수식의 마지막 «=» 뒤 */
    const lastValue = (t: string) => {
      const ms = [...t.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
      const last = ms[ms.length - 1] ?? "";
      return last.slice(last.lastIndexOf("=") + 1);
    };
    let count = 0;
    for (const s of specs.filter((t) => t.format === "서술형"))
      for (const a of s.args) {
        const item = s.make(...a);
        const answerTuples = tuples(item.answer).join(" ; ");
        for (const step of item.steps) {
          if (typeof step === "string") continue;
          const err = step[3];
          count++;
          expect(err, s.key).toMatch(
            /(구했다|없다고 했다|답에 넣었다|답했다)\.$/,
          );
          if (/구했다\.$/.test(err)) {
            if (answerTuples && /\$\(/.test(err.slice(-40))) {
              // 순서쌍을 구한 오류: 적힌 목록이 정답의 목록과 다르다
              const tail = err.slice(err.lastIndexOf("을 ") + 1);
              expect(tuples(tail).join(" ; "), `${s.key} ${err}`).not.toBe(
                answerTuples,
              );
            } else
              expect(lastValue(err), `${s.key} ${err}`).not.toBe(
                lastValue(item.answer),
              );
          }
        }
      }
    expect(count).toBeGreaterThan(100);
  });
  it("서술형 오류의 결과를 적힌 잘못대로 넓게 넣어 다시 구한다(역수의 합 · 계수가 다른 역수 · 넓이와 둘레)", () => {
    const listOf = (l: number[][]) =>
      l.length ? l.map(([x, y]) => `$(${x}, ${y})$`).join(", ") : "";
    const errorOf = (steps: readonly unknown[], re: RegExp) =>
      steps
        .filter((t): t is string[] => typeof t !== "string")
        .map((t) => t[3])
        .find((t) => re.test(t))!;
    const reci = specs.find(
      (t) => t.key === "all-natural-pairs-of-reciprocal-sum",
    )!;
    for (const args of reci.args) {
      const [form, n] = args as number[];
      const item = reci.make(...args);
      // 상수항의 부호를 반대로 옮긴 식: 합이면 (x−n)(y−n)=−n², 차이면 (x−n)(y+n)=n²
      const out: number[][] = [];
      for (let x = 1; x <= 400; x++)
        for (let y = 1; y <= 400; y++)
          if (form ? (x - n) * (y + n) === n * n : (x - n) * (y - n) === -n * n)
            out.push([x, y]);
      const err = errorOf(item.steps, /상수항의 부호를 반대로/);
      if (out.length) expect(err).toContain(`${listOf(out)}로 구했다`);
      else expect(err).toMatch(/없다고 했다\.$/);
    }
    const weighted = specs.find(
      (t) => t.key === "integer-pairs-of-weighted-reciprocal-sum",
    )!;
    for (const args of weighted.args) {
      const [form, a, b] = args as number[];
      const e = form ? -1 : 1;
      const item = weighted.make(...args);
      // 더할(뺄) ab의 부호를 잘못 쓴 식 (x−a)(y−eb)=−e·ab 의 0이 아닌 정수인 해
      const out: number[][] = [];
      for (let x = -200; x <= 200; x++)
        for (let y = -200; y <= 200; y++)
          if (x !== 0 && y !== 0 && (x - a) * (y - e * b) === -e * a * b)
            out.push([x, y]);
      const err = errorOf(item.steps, /부호를 잘못 써 \$/);
      const got = [...err.matchAll(/\$\((-?\d+), (-?\d+)\)\$/g)].map((m) =>
        [Number(m[1]), Number(m[2])].join(","),
      );
      expect(got.sort()).toEqual(out.map((p) => p.join(",")).sort());
    }
    const tri = specs.find(
      (t) => t.key === "right-triangles-whose-area-is-a-multiple-of-perimeter",
    )!;
    for (const args of tri.args) {
      const [m] = args as number[];
      const item = tri.make(...args);
      // 상수를 잘못 셈한 (a−2m)(b−2m)=4m² 의 양수인 짝에서 c=a+b−2m 으로 구한 둘레의 합
      let V = 0;
      for (let a = 2 * m + 1; a <= 4 * m * m + 2 * m; a++)
        for (let b = a; b <= 4 * m * m + 2 * m; b++)
          if ((a - 2 * m) * (b - 2 * m) === 4 * m * m) V += 2 * (a + b) - 2 * m;
      expect(errorOf(item.steps, /상수를 잘못 셈해/)).toContain(
        `합을 $${V}$로 구했다`,
      );
    }
  });
  it("객관식은 유형마다 정답 자리가 세 곳 이상이고 정답 값 다섯이 서로 다르다", () => {
    for (const f of families.filter((g) => g.id.includes("-mcq-"))) {
      const items = itemsOf(f);
      expect(
        new Set(items.map((i) => i.answer)).size,
        f.id,
      ).toBeGreaterThanOrEqual(3);
      const s = specs.find((t) => t.key === keyOf(f.id))!;
      expect(new Set(s.args.map((a) => s.make(...a).answer)).size, f.id).toBe(
        5,
      );
    }
  });
  it("기본: 정수 · 자연수인 해의 개수를 넓은 격자에서 다시 센다(음의 약수의 짝 포함)", () => {
    for (const item of byKey("count-integer-pairs-of-shifted-product")) {
      const m = /^\$xy([+-]\d*)x([+-]\d*)y=(-?\d+)\$/.exec(item.content)!;
      const co = (t: string) => (t === "+" ? 1 : t === "-" ? -1 : Number(t));
      const [a, b, c] = [co(m[1]), co(m[2]), Number(m[3])];
      let count = 0;
      for (let x = -200; x <= 200; x++)
        for (let y = -200; y <= 200; y++)
          if (x * y + a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
    }
    for (const item of byKey("ways-to-pay-with-two-kinds")) {
      const [a, b, c] = nums(item.content.split("구하시오")[0]).map(
        (v) => v / 100,
      );
      let count = 0;
      for (let x = 1; x <= c; x++)
        for (let y = 1; y <= c; y++) if (a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
    }
  });
  it("기본: 넓이가 둘레보다 큰 직사각형 — 오답은 적힌 잘못대로 다시 세어 나온다", () => {
    const s = specs.find(
      (t) => t.key === "sum-of-perimeters-when-area-exceeds-perimeter",
    )!;
    for (const args of s.args) {
      const item = s.make(...args);
      const c = Number(item.slots[0]);
      const sum = (
        ok: (x: number, y: number) => boolean,
        order = true,
        per = (x: number, y: number) => 2 * (x + y),
      ) => {
        let s = 0;
        for (let x = 1; x <= 300; x++)
          for (let y = order ? x + 1 : 1; y <= 300; y++)
            if (ok(x, y)) s += per(x, y);
        return s;
      };
      const right = sum((x, y) => x * y === 2 * (x + y) + c);
      expect(item.answer).toBe(`$${right}$`);
      const said: Record<string, number> = {
        "합으로 계산": right / 2,
        "바꾼 직사각형": sum((x, y) => x * y === 2 * (x + y) + c, false),
        "더하지 않고": sum((x, y) => (x - 2) * (y - 2) === c),
        "+4$로 보아": sum((x, y) => (x - 2) * (y - 2) === c - 4),
        "x+y$로 써서": sum((x, y) => x * y === x + y + c),
        정사각형도:
          right + sum((x, y) => x === y && x * y === 2 * (x + y) + c, false),
      };
      for (const [value, because] of item.wrong ?? []) {
        const hit = Object.entries(said).find(([k]) => because.includes(k));
        expect(hit, because).toBeDefined();
        expect(Number(value), because).toBe(hit![1]);
      }
    }
  });
  it("응용: 두 근이 정수인 k · 홀짝으로 가리는 정수인 해의 개수를 넓게 넣어 다시 센다", () => {
    for (const item of byKey("count-of-parameters-for-integer-roots")) {
      const m = /x\^2-kx\+(\d*)k([+-]\d+)=0/.exec(item.content)!;
      const [p, c] = [m[1] === "" ? 1 : Number(m[1]), Number(m[2])];
      // 정수 k를 넓게 넣어, 정수 x를 넣었을 때 0이 되는 근을 세어 두 근이 모두 정수인지 본다(중근은 한 근이 두 번).
      let count = 0;
      for (let k = -600; k <= 600; k++) {
        const roots: number[] = [];
        for (let x = -700; x <= 700; x++)
          if (x * x - k * x + p * k + c === 0) roots.push(x);
        if (
          roots.length === 2 ||
          (roots.length === 1 && k * k === 4 * (p * k + c))
        )
          count++;
      }
      expect(item.answer).toBe(`$${count}$`);
    }
    for (const item of byKey("integer-pairs-after-multiplying-to-factor")) {
      const m = /\$3xy([+-]\d*)x([+-]\d*)y=(-?\d+)\$/.exec(item.content)!;
      const co = (t: string) => (t === "+" ? 1 : t === "-" ? -1 : Number(t));
      const [a, b, c] = [co(m[1]), co(m[2]), Number(m[3])];
      let count = 0;
      for (let x = -300; x <= 300; x++)
        for (let y = -300; y <= 300; y++)
          if (3 * x * y + a * x + b * y === c) count++;
      expect(item.answer).toBe(`$${count}$`);
      // 곱하는 수가 정수가 되지 않아 버리는 짝이 있다 — 곱의 짝 수보다 해가 적다
      const N = 3 * c + a * b;
      let pairs = 0;
      for (let u = -Math.abs(N); u <= Math.abs(N); u++)
        if (u !== 0 && N % u === 0) pairs++;
      expect(count).toBeLessThan(pairs);
    }
  });
  it("응용: 두 자리의 자연수의 합 — 정답과 오답을 적힌 대로 다시 구한다", () => {
    const s = specs.find(
      (t) => t.key === "sum-of-two-digit-numbers-by-digit-product",
    )!;
    const prompts = s.prompt as readonly string[];
    for (const args of s.args) {
      const item = s.make(...args);
      // 인쇄되는 발문의 글에서 m과 c를 다시 읽는다.
      let at = 0;
      const t = prompts[item.form ?? 0].replace(/@/g, () =>
        String(item.slots[at++]),
      );
      const nums = [...t.matchAll(/\$(\d+)\$/g)].map((x) => Number(x[1]));
      const m = /배보다/.test(t) ? nums[0] : 1;
      const c = (/작은/.test(t) ? -1 : 1) * nums[nums.length - 1];
      const sumBy = (ok: (a: number, b: number) => boolean) => {
        let s = 0;
        for (let a = 1; a <= 9; a++)
          for (let b = 0; b <= 9; b++) if (ok(a, b)) s += 10 * a + b;
        return s;
      };
      const right = sumBy((a, b) => a * b === m * (a + b) + c);
      expect(item.answer).toBe(`$${right}$`);
      const N = m * m + c;
      const rules: [RegExp, (because: string) => number][] = [
        // 적힌 수들을 빼었다
        [
          /모두 음수인 짝에서는 수가 나오지 않는다/,
          (w) =>
            right -
            [...w.matchAll(/(\d+)/g)]
              .map((x) => Number(x[1]))
              .filter((v) => v >= 10)
              .reduce((p, q) => p + q, 0),
        ],
        [
          /일의 자리의 숫자가 \$9\$보다 큰/,
          (w) => {
            const [a, b] = [...w.matchAll(/\$[ab]=(\d+)\$/g)].map((x) =>
              Number(x[1]),
            );
            expect(b).toBeGreaterThan(9);
            expect((a - m) * (b - m)).toBe(N);
            return right + 10 * a + b;
          },
        ],
        [
          /모두 양수인 짝만 보고 자릿수의 범위를 따지지 않아/,
          () => {
            let s = 0;
            for (let d = 1; d <= N; d++)
              if (N % d === 0) s += 10 * (d + m) + N / d + m;
            return s;
          },
        ],
        [/더하지 않고/, () => sumBy((a, b) => (a - m) * (b - m) === c)],
        [
          /바꾼 두 수는 같은 것으로 보아/,
          () =>
            sumBy(
              (a, b) =>
                a * b === m * (a + b) + c &&
                !(a > b && b * a === m * (a + b) + c && b >= 1),
            ),
        ],
        [
          /부호를 반대로/,
          () => sumBy((a, b) => (a - m) * (b - m) === c - m * m),
        ],
      ];
      for (const [value, because] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(because));
        expect(rule, because).toBeDefined();
        expect(Number(value), because).toBe(rule![1](because));
      }
    }
  });
  it("응용: 역수의 합 · 차와 타일 — 답을 넓게 넣어 다시 구하고, 자연수 · 한 개 이상 조건은 빼면 답이 바뀐다", () => {
    for (const item of byKey("all-natural-pairs-of-reciprocal-sum")) {
      const n = Number(/dfrac\{1\}\{(\d+)\}\$/.exec(item.content)![1]);
      const minus = /\\dfrac\{1\}\{x\}-/.test(item.content);
      const solve = (lo: number) => {
        const out: string[] = [];
        for (let x = lo; x <= 300; x++)
          for (let y = lo; y <= 300; y++)
            if (
              x !== 0 &&
              y !== 0 &&
              (minus ? n * (y - x) : n * (x + y)) === x * y
            )
              out.push(`$(${x}, ${y})$`);
        return out;
      };
      expect(item.answer).toBe(solve(1).join(", "));
      // 정수로 넓히면 해가 늘어난다(자연수 조건이 빼도 되는 조건이 아니다).
      expect(solve(-300).length).toBeGreaterThan(solve(1).length);
    }
    for (const item of byKey("border-and-inner-tiles-of-a-rectangle")) {
      const c =
        (/적었다/.test(item.content) ? -1 : 1) *
        Number(/\$(\d+)\$개 (?:많|적)/.exec(item.content)![1]);
      const solve = (needInner: boolean) => {
        const out: string[] = [];
        for (let m = 1; m <= 50; m++)
          for (let n = m; n <= 200; n++) {
            const inner = Math.max(m - 2, 0) * Math.max(n - 2, 0);
            if (inner - (m * n - inner) === c && (!needInner || inner >= 1))
              out.push(`$(${m}, ${n})$`);
          }
        return out;
      };
      expect(item.answer).toBe(solve(true).join(", "));
      // «한 개 이상»은 적은 쪽(c<0)에만 적었다 — 빼면 답이 바뀌고, 많은 쪽에서는 적지 않는다.
      if (c < 0) {
        expect(item.content).toContain("한 개 이상");
        expect(solve(false)).not.toEqual(solve(true));
      } else {
        expect(item.content).not.toContain("한 개 이상");
        expect(solve(false)).toEqual(solve(true));
      }
    }
  });
  it("심화하: 직각삼각형 — 정답과 오답을 적힌 대로 넓게 세어 다시 구하고, «빗변이 아닌»을 빼면 답이 바뀐다", () => {
    const s = specs.find((t) => t.key === "right-triangles-with-a-given-leg")!;
    for (const args of s.args) {
      const a = Number(args[0]);
      // 빗변이 아닌 한 변이 a인 삼각형: b를 넓게 넣어 c가 자연수인 것
      const legs: [number, number][] = [];
      for (let b = 1; b <= a * a; b++) {
        const c = Math.round(Math.sqrt(a * a + b * b));
        if (c * c === a * a + b * b) legs.push([b, c]);
      }
      let hyp = 0;
      for (let b = 1; b < a; b++) {
        const c = Math.round(Math.sqrt(a * a - b * b));
        if (c * c === a * a - b * b && b < c) hyp++;
      }
      expect(hyp, `${a}는 빗변이 될 수 있다`).toBeGreaterThan(0);
      const S = legs.reduce((t, [, c]) => t + c, 0);
      const item = s.make(...args);
      expect(item.answer).toBe(`$${S}$`);
      const sumC = (ok: (b: number, c: number) => boolean) =>
        legs.filter(([b, c]) => ok(b, c)).reduce((t, [, c]) => t + c, 0);
      const rules: [RegExp, () => number][] = [
        [/^빗변 대신 나머지 한 변/, () => legs.reduce((t, [b]) => t + b, 0)],
        [
          /^\$c\^2-b\^2\$을 \$\d+\$로 놓아/,
          () => {
            let t = 0;
            for (let b = 1; b <= a; b++)
              for (let c = b + 1; c <= a; c++) if (c * c - b * b === a) t += c;
            return t;
          },
        ],
        [/^\$c-b=1\$인 경우를 빠뜨렸다/, () => sumC((b, c) => c - b !== 1)],
        [/\$c-b=2\$인 경우를 빠뜨렸다/, () => sumC((b, c) => c - b !== 2)],
        [/의 약수 가운데서만 찾았다/, () => sumC((b, c) => a % (c - b) === 0)],
        [/\(\$b=0\$\)도 넣어/, () => S + a],
        [/\$2\$로 나누지 않았다/, () => 2 * S],
        [/빗변으로 하는 직각삼각형/, () => S + a * hyp],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
        // 빗변의 합은 주어진 변보다 크므로 그 이하의 보기는 풀지 않고 버릴 수 있다
        expect(Number(w), why).toBeGreaterThan(a);
      }
    }
  });
  it("심화하: 한 근이 정수인 k — 정답과 오답을 적힌 관계대로 k를 넓게 넣어 다시 구하고, «두 근이 정수»로 읽으면 답이 바뀐다", () => {
    const s = specs.find(
      (t) => t.key === "parameter-when-one-root-is-an-integer",
    )!;
    const sum = (l: Iterable<number>) => [...l].reduce((t, v) => t + v, 0);
    for (const args of s.args) {
      const [p, c] = args as number[];
      // 이차방정식 px²−kx+(k+c)=0 의 근을 판별식으로 구해, 정수인 근이 하나라도 / 둘 다 있는 자연수 k(넓은 범위)
      const ks = (both: boolean) => {
        const out: number[] = [];
        for (let k = 1; k <= 3000; k++) {
          const D = k * k - 4 * p * (k + c);
          if (D < 0) continue;
          const r = Math.round(Math.sqrt(D));
          if (r * r !== D) continue;
          const [u, v] = [(k + r) % (2 * p) === 0, (k - r) % (2 * p) === 0];
          if (both ? u && v : u || v) out.push(k);
        }
        return out;
      };
      const S = sum(ks(false));
      const item = s.make(...args);
      expect(item.answer).toBe(`$${S}$`);
      // 이차항의 계수가 1이 아니라 «두 근이 정수»로 읽으면 답이 바뀐다
      expect(sum(ks(true))).not.toBe(S);
      // 정수인 근 α를 넓게 넣어 k=(pα²+r)/(α−1)을 구한다(r은 c 또는 오류의 상수)
      const byRoot = (
        r: number,
        o: { positive?: boolean; any?: boolean; dup?: boolean } = {},
      ) => {
        const got: number[] = [];
        for (let a = -500; a <= 500; a++) {
          if (a === 1 || (o.positive && a <= 1)) continue;
          const top = p * a * a + r;
          if (top % (a - 1) !== 0) continue;
          const k = top / (a - 1);
          if (o.any || k >= 1) got.push(k);
        }
        return o.dup ? sum(got) : sum(new Set(got));
      };
      expect(byRoot(c)).toBe(S);
      // 계산에서 같은 k가 두 번 나오면 «한 번만 더했다»를 적어야 한다(적힌 대로 계산해 그 값이 나오게).
      // 그 말이 있으면 한 번만 더한 합, 없으면 두 번 나온 k가 없어야 한다.
      const rules: [RegExp, (dup: boolean) => number][] = [
        [/양의 약수인 경우만/, (dup) => byRoot(c, { positive: true, dup })],
        [/자연수인지 확인하지 않고/, (dup) => byRoot(c, { any: true, dup })],
        [/두 근이 모두 정수»로 읽어/, () => sum(ks(true))],
        // 나머지를 c로 본 잘못: k=p(α+1)+c/(α−1), 곧 k(α−1)=pα²−p+c
        [/나머지를/, (dup) => byRoot(c - p, { dup })],
        // 나머지 p+c의 부호를 바꾼 잘못: k=p(α+1)−(p+c)/(α−1), 곧 k(α−1)=pα²−2p−c
        [/부호를 반대로/, (dup) => byRoot(-2 * p - c, { dup })],
        [/두 번 더했다/, () => byRoot(c, { dup: true })],
      ];
      expect(item.answer).toBeDefined();
      expect(s.make(...args).steps[0]).toMatch(/적어도 한 근이 정수/);
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1](false));
        expect(Number(w), why).toBeGreaterThan(0);
        if (!/두 번 더했다|두 근이 모두/.test(why))
          expect(/한 번만 더했다/.test(why), why).toBe(
            rule![1](true) !== rule![1](false),
          );
      }
    }
    for (const item of byKey("parameter-when-one-root-is-an-integer"))
      expect(item.content).toMatch(/적어도 한 근이 정수가 되도록/);
  });
  it("심화하: 정수 근과 계수의 관계 · 세 제곱 — 답을 넓게 넣어 다시 구하고, «서로 다른»을 빼면 답이 바뀐다", () => {
    const s = specs.find(
      (t) => t.key === "coefficients-from-integer-roots-and-a-relation",
    )!;
    for (const args of s.args) {
      const [form, c] = args as number[];
      const solve = (distinct: boolean) => {
        const out: string[] = [];
        for (let p = -300; p <= 300; p++)
          for (let q = p + (distinct ? 1 : 0); q <= 300; q++) {
            const [a, b] = [-(p + q), p * q];
            if ((form ? b - a : a + b) === c) out.push(`$(${a}, ${b})$`);
          }
        return out;
      };
      const item = s.make(...args);
      expect(item.answer.split(", $").length).toBe(solve(true).length);
      for (const p of solve(true)) expect(item.answer).toContain(p);
      expect(solve(false).length).toBeGreaterThan(solve(true).length);
    }
    const t = specs.find((x) => x.key === "three-reals-from-chained-squares")!;
    for (const args of t.args) {
      const [a, b, c] = args as number[];
      const item = t.make(...args);
      const [z, y] = [c, b * c];
      const x = a * y;
      // 인쇄된 식에 그 값을 넣으면 0, 한 문자를 1 바꾸면 양수
      const poly = String(item.slots[0]);
      const f = (X: number, Y: number, Z: number) =>
        X * X -
        2 * a * X * Y +
        (a * a + 1) * Y * Y -
        2 * b * Y * Z +
        (b * b + 1) * Z * Z -
        2 * c * Z +
        c * c;
      expect(poly).toContain(`${a * a + 1}y^2`.replace(/^1y/, "y"));
      expect(f(x, y, z)).toBe(0);
      for (const [dx, dy, dz] of [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ])
        expect(f(x + dx, y + dy, z + dz)).toBeGreaterThan(0);
      expect(item.answer).toBe(`$${x + y + z}$`);
    }
  });
  it("심화중: 계수가 다른 세 제곱 — 정답과 오답을 적힌 대로 다시 구하고, 부호를 보지 않으면 답이 바뀐다", () => {
    const s = specs.find(
      (t) => t.key === "three-equal-reals-with-a-linear-condition",
    )!;
    for (const args of s.args) {
      const [a, b, c, p, q, r, K] = args as number[];
      // ax=by=cz 이고 px+qy+rz=K 인 점을 정수 격자에서 찾는다(공식 없이)
      const find = (w: number[]) => {
        const out: number[][] = [];
        for (let x = -80; x <= 80; x++)
          for (let y = -80; y <= 80; y++)
            for (let z = -80; z <= 80; z++)
              if (
                w[0] * x === w[1] * y &&
                w[1] * y === w[2] * z &&
                p * x + q * y + r * z === K
              )
                out.push([x, y, z]);
        return out;
      };
      const [pt] = find([a, b, c]);
      const S = pt[0] + pt[1] + pt[2];
      const item = s.make(...args);
      expect(item.answer).toBe(`$${S}$`);
      // 인쇄된 등식에 그 점을 넣으면 0
      const f = (x: number, y: number, z: number) =>
        (a * x) ** 2 +
        (b * y) ** 2 +
        (c * z) ** 2 -
        a * b * x * y -
        b * c * y * z -
        c * a * z * x;
      expect(f(pt[0], pt[1], pt[2])).toBe(0);
      const abs = find([a, b, c].map(Math.abs));
      const t = a * pt[0];
      const rules: [RegExp, () => number][] = [
        [/부호를 보지 않고/, () => abs[0].reduce((u, v) => u + v, 0)],
        [/x:y:z=/, () => ((a + b + c) * K) / (p * a + q * b + r * c)],
        [/계수를 보지 않고 \$x=y=z\$/, () => (3 * K) / (p + q + r)],
        [/의 값을 답했다/, () => t],
        [/x=y=z=k/, () => 3 * t],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
      expect(abs.length === 0 || abs[0].reduce((u, v) => u + v, 0) !== S).toBe(
        true,
      );
    }
  });
  it("심화중: y에 대하여 일차인 식 — 정답과 오답을 넓은 격자에서 다시 구하고, 음수 · 차례를 바꾼 짝이 끝값을 바꾼다", () => {
    const s = specs.find(
      (t) => t.key === "integer-pairs-of-quadratic-in-one-letter",
    )!;
    for (const args of s.args) {
      const [form, a, b, c] = args as number[];
      const ext = (l: number[]) => (form ? Math.min(...l) : Math.max(...l));
      const sols = (g: (x: number, y: number) => number) => {
        const out: number[][] = [];
        for (let x = -60; x <= 60; x++)
          for (let y = -200; y <= 200; y++) if (g(x, y) === 0) out.push([x, y]);
        return out;
      };
      const all = sols((x, y) => x * x + x * y + a * x + b * y + c);
      const M = ext(all.map(([x, y]) => x * y));
      const item = s.make(...args);
      expect(item.answer).toBe(`$${M}$`);
      // 두 일차식의 값으로 거른 해
      const u = (x: number) => x + b;
      const v = (x: number, y: number) => x + y + a - b;
      const pos = ext(all.filter(([x]) => u(x) > 0).map(([x, y]) => x * y));
      const half = ext(
        all.filter(([x, y]) => u(x) <= v(x, y)).map(([x, y]) => x * y),
      );
      expect(pos !== M || half !== M).toBe(true);
      const N = b * (a - b) - c;
      const other = (n: number) =>
        n === 0
          ? Number.NaN
          : ext(sols((x, y) => u(x) * v(x, y) - n).map(([x, y]) => x * y));
      const rules: [RegExp, () => number][] = [
        [/^양수인 약수의 짝만/, () => pos],
        [/\\leq/, () => half],
        [/부호를 바꾸지 않아/, () => other(b * (a - b) + c)],
        [/생각하지 않아/, () => other(-c)],
        [
          /대신/,
          () => (form ? Math.max : Math.min)(...all.map(([x, y]) => x * y)),
        ],
        [/빼지 않아/, () => ext(all.map(([x, y]) => x * (v(x, y) + b - a)))],
      ];
      expect(N).not.toBe(0);
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
    }
  });
  it("심화중: 역수의 제곱 · 직육면체 — 답을 넓게 넣어 다시 구하고, 두 갈래 · 같은 직육면체 · 나누어떨어짐이 답을 가른다", () => {
    const s = specs.find(
      (t) => t.key === "reals-from-squares-with-reciprocals",
    )!;
    for (const args of s.args) {
      const [form] = args as number[];
      const item = s.make(...args);
      const [M, Py, Q, R] = item.slots as [number, string, number, number];
      const P = Py === "y^2" ? 1 : Number(Py.replace("y^2", ""));
      const f = (x: number, y: number) =>
        x * x + M / (x * x) + P * y * y + Q / (y * y) - R;
      // 0.125 간격의 격자에서 0이 되는 점을 모두 찾는다(좌변은 그 밖에서 양수)
      const hit: number[][] = [];
      for (let i = -96; i <= 96; i++)
        for (let j = -96; j <= 96; j++) {
          const [x, y] = [i / 8, j / 8];
          if (x === 0 || y === 0) continue;
          expect(f(x, y)).toBeGreaterThanOrEqual(-1e-9);
          if (Math.abs(f(x, y)) < 1e-9) hit.push([x, y]);
        }
      expect(hit.length).toBe(4);
      const value = ([x, y]: number[]) => (form ? x - y : x + y);
      const prod = (l: number[][]) => l.reduce((t, p) => t * value(p), 1);
      const kept = hit.filter(([x, y]) => x * y < 0);
      expect(item.answer).toBe(`$${prod(kept)}$`);
      // «xy<0»을 빼면 네 값의 곱이 되어 답이 바뀐다
      expect(prod(hit)).not.toBe(prod(kept));
    }
    for (const item of byKey("reals-from-squares-with-reciprocals"))
      expect(item.content).toContain("xy<0");
    const t = specs.find(
      (x) => x.key === "edges-of-a-box-from-surface-and-volume",
    )!;
    for (const args of t.args) {
      const [h, k, c] = args as number[];
      const boxes = (ordered: boolean) => {
        let V = 0;
        for (let x = 1; x <= 300; x++)
          for (let y = ordered ? 1 : x; y <= 3000; y++)
            if (2 * (x * y + h * x + h * y) === k * h * x * y + c)
              V += h * x * y;
        return V;
      };
      const item = t.make(...args);
      expect(item.answer).toBe(`$${boxes(false)}$`);
      expect(boxes(true)).not.toBe(boxes(false));
      // 나누어떨어짐을 보지 않으면(유리수 변도 넣으면) 짝이 더 있다
      expect(item.steps.join("\n")).toMatch(/나누어떨어지지 않는다/);
    }
  });
  it("심화중: 판별식 · 분모가 0인 짝 — 답을 넓게 넣어 다시 구하고, 실수 조건과 (0, 0)을 버리는 것이 답을 가른다", () => {
    const s = specs.find(
      (t) => t.key === "real-pair-by-discriminant-in-one-letter",
    )!;
    for (const args of s.args) {
      const [form, A, B, C, x0, y0] = args as number[];
      const f = (x: number, y: number) =>
        A * (x - x0) ** 2 + B * (x - x0) * (y - y0) + C * (y - y0) ** 2;
      // 격자의 최솟값은 (x0, y0)에서만 0이다
      for (let x = -12; x <= 12; x += 0.5)
        for (let y = -12; y <= 12; y += 0.5)
          if (x !== x0 || y !== y0) expect(f(x, y)).toBeGreaterThan(0);
      const item = s.make(...args);
      expect(item.answer).toBe(`$${form ? x0 * y0 : x0 + y0}$`);
      // 완전제곱식으로 묶으면 분수가 나온다
      expect(B % (2 * A)).not.toBe(0);
    }
    const t = specs.find(
      (x) => x.key === "integer-pairs-of-weighted-reciprocal-sum",
    )!;
    for (const args of t.args) {
      const [form, a, b] = args as number[];
      const e = form ? -1 : 1;
      const solve = (natural: boolean) => {
        const out: string[] = [];
        for (let x = -100; x <= 100; x++)
          for (let y = -100; y <= 100; y++)
            if (
              x !== 0 &&
              y !== 0 &&
              (!natural || (x > 0 && y > 0)) &&
              a * y + e * b * x === x * y
            )
              out.push(`$(${x}, ${y})$`);
        return out;
      };
      const item = t.make(...args);
      const got = item.answer.split(/,\s(?=\$)/);
      expect([...got].sort()).toEqual([...solve(false)].sort());
      expect(item.answer).not.toContain("(0, 0)");
      expect(solve(true).length).toBeLessThan(solve(false).length);
    }
  });
  it("심화상: 두 제곱의 합의 곱 — 격자에서 해가 두 쌍뿐이고, 오답은 적힌 잘못대로 다시 구해 나온다", () => {
    const s = specs.find(
      (t) => t.key === "reals-from-a-product-of-two-sums-of-squares",
    )!;
    for (const args of s.args) {
      const item = s.make(...args);
      const [P, Q, R] = item.slots as number[];
      const g = (x: number, y: number, r = R) =>
        (x * x + P) * (y * y + Q) - r * x * y;
      // 0.25 간격의 격자에서 g는 0 이상이고, 0이 되는 점은 두 개뿐이다
      const zero = (r: number) => {
        const out: number[][] = [];
        for (let i = -60; i <= 60; i++)
          for (let j = -60; j <= 60; j++) {
            const [x, y] = [i / 4, j / 4];
            expect(g(x, y, r)).toBeGreaterThanOrEqual(-1e-9);
            if (Math.abs(g(x, y, r)) < 1e-9) out.push([x, y]);
          }
        return out;
      };
      const T = ([x, y]: number[]) => x + 2 * y;
      const hit = zero(R);
      expect(hit.length).toBe(2);
      const sums = hit.map(T);
      const V = sums[0] * sums[1];
      expect(item.answer).toBe(`$${V}$`);
      const flipped = zero(-R).map(T);
      const [p, q] = [Math.sqrt(P), Math.sqrt(Q)];
      // y가 양수인 해에서 한 문자의 부호만 바꾼 쌍
      const base = hit.find(([, y]) => y > 0)!;
      const xKeep = T(base) * T([base[0], -base[1]]);
      const yKeep = T(base) * T([-base[0], base[1]]);
      // 둘째 식 qx ∓ py = 0 을 px ∓ qy = 0 으로 잘못 옮긴 연립방정식을 격자에서 푼다
      const e = Math.sign(R);
      const swapped: number[] = [];
      for (let x = -15; x <= 15; x++)
        for (let y = -15; y <= 15; y++)
          if (x * y === e * p * q && p * x - e * q * y === 0)
            swapped.push(T([x, y]));
      expect(swapped.length).toBe(2);
      const rules: [RegExp, () => number][] = [
        [/양수인 것만/, () => T(hit.find(([x]) => x > 0)!)],
        [/반대로 읽어/, () => flipped[0] * flipped[1]],
        [/더했다/, () => sums[0] + sums[1]],
        [/잘못 옮겨/, () => swapped[0] * swapped[1]],
        [/x\$의 부호를 함께 바꾸지 않아/, () => xKeep],
        [/y\$의 부호를 함께 바꾸지 않아/, () => yKeep],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
        // 두 쌍은 서로의 부호를 바꾼 것이라 답은 0 이하 — 양수인 보기는 풀지 않고 버릴 수 있다
        expect(Number(w), why).toBeLessThanOrEqual(0);
      }
    }
  });
  it("심화상: 완전제곱식의 차 — 정답과 오답을 넓은 격자에서 다시 구하고, 음수의 짝이 끝값을 바꾼다", () => {
    const s = specs.find(
      (t) =>
        t.key === "integer-pairs-of-difference-of-squares-with-linear-terms",
    )!;
    for (const args of s.args) {
      const [form, p, q, c] = args as number[];
      const ext = (l: number[]) =>
        l.length === 0 ? Number.NaN : form ? Math.min(...l) : Math.max(...l);
      const sols = (g: (x: number, y: number) => number) => {
        const out: number[][] = [];
        for (let x = -80; x <= 80; x++)
          for (let y = -80; y <= 80; y++) if (g(x, y) === 0) out.push([x, y]);
        return out;
      };
      const all = sols((x, y) => x * x - y * y + 2 * p * x - 2 * q * y + c);
      const M = ext(all.map(([x, y]) => x + y));
      const item = s.make(...args);
      expect(item.answer).toBe(`$${M}$`);
      const N = p * p - q * q - c;
      const at = (n: number, sp = 1) =>
        ext(
          sols((x, y) => (x + sp * p) ** 2 - (y + sp * q) ** 2 - n).map(
            ([x, y]) => x + y,
          ),
        );
      const pos = ext(
        all.filter(([x, y]) => x + p - (y + q) > 0).map(([x, y]) => x + y),
      );
      expect(pos).not.toBe(M);
      const rules: [RegExp, () => number][] = [
        [/양수인 짝만/, () => pos],
        [/부호를 잘못 써서/, () => at(N, -1)],
        [/생각하지 않아/, () => at(-c)],
        [
          /대신/,
          () => (form ? Math.max : Math.min)(...all.map(([x, y]) => x + y)),
        ],
        [/부호를 바꾸어/, () => at(q * q - p * p - c)],
        [/X-Y=m/, () => at(N / 4)],
      ];
      for (const [w, why] of item.wrong ?? []) {
        const rule = rules.find(([re]) => re.test(why));
        expect(rule, why).toBeDefined();
        expect(Number(w), why).toBe(rule![1]());
      }
    }
  });
  it("심화상: 실수 조건으로 정한 계수의 자연수인 해 — a, b를 격자로 찾고 해를 넓게 넣어 다시 구하며, 음수의 짝 · 자연수 조건이 답을 가른다", () => {
    for (const item of byKey(
      "natural-pairs-with-coefficients-from-real-condition",
    )) {
      const [first, second] = [...item.content.matchAll(/\$([^$]+=-?\d+)\$/g)]
        .map((m) => m[1])
        .filter((m) => /[ab]/.test(m) || /xy/.test(m));
      const g = numeric(first.replace(/a/g, "x").replace(/b/g, "y"));
      // 첫 등식: 0.25 간격 격자에서 0 이상이고 0이 되는 점은 하나
      const zero: number[][] = [];
      for (let i = -80; i <= 80; i++)
        for (let j = -80; j <= 80; j++) {
          const [a, b] = [i / 4, j / 4];
          expect(g(a, b)).toBeGreaterThanOrEqual(-1e-9);
          if (Math.abs(g(a, b)) < 1e-9) zero.push([a, b]);
        }
      expect(zero.length).toBe(1);
      const [a, b] = zero[0];
      const c = Number(/=(-?\d+)$/.exec(second)![1]);
      const sols = (natural: boolean, [p, q] = [a, b]) => {
        const out: number[][] = [];
        for (let x = -300; x <= 300; x++)
          for (let y = -300; y <= 300; y++)
            if ((!natural || (x >= 1 && y >= 1)) && x * y + p * x + q * y === c)
              out.push([x, y]);
        return out;
      };
      expect(item.content).toMatch(/x\+2y\$의 값의 합/);
      const total = (l: number[][]) =>
        l.reduce((t, [x, y]) => t + x + 2 * y, 0);
      const nat = sols(true);
      expect(item.answer).toBe(`$${total(nat)}$`);
      // 자연수 조건을 빼면 답이 바뀌고, x+b가 음수인 짝에서 나온 자연수인 해가 있다
      expect(total(sols(false))).not.toBe(total(nat));
      expect(nat.some(([x]) => x + b < 0)).toBe(true);
      // (x+b)(y+a) 대신 (x+a)(y+b)로 잘못 묶으면 a와 b를 맞바꾼 등식을 푼 것이라 답이 달라야 한다
      expect(a).not.toBe(b);
      expect(total(sols(true, [b, a]))).not.toBe(total(nat));
    }
  });
  it("심화하: 이차식의 값이 소수인 정수 — 넓게 넣어 다시 구하고, 두 인수가 모두 음수인 경우 · −1 · 소수인지 확인이 답을 가른다", () => {
    const prime = (v: number) => {
      if (!Number.isInteger(v) || v < 2) return false;
      for (let d = 2; d * d <= v; d++) if (v % d === 0) return false;
      return true;
    };
    const sum = (l: Iterable<number>) =>
      [...new Set(l)].reduce((t, v) => t + v, 0);
    const s = specs.find(
      (t) => t.key === "integers-making-a-factored-quadratic-prime",
    )!;
    const items = byKey("integers-making-a-factored-quadratic-prime");
    s.args.forEach((args) => {
      const [p, a, q, b] = args as number[];
      const item = items.find((it) =>
        it.content.includes(s.make(...args).slots[0] as string),
      )!;
      const poly = /이차식 \$([^$]+)\$/.exec(item.content)![1];
      // 곱의 꼴로 주지 않고, 이차항의 계수가 1이 아니다
      expect(poly).not.toMatch(/\(/);
      const f = numeric(`${poly.replace(/n/g, "x")}=0`);
      const value = (n: number) => Math.round(f(n, 0));
      expect(value(1) + value(-1) - 2 * value(0)).not.toBe(2);
      // 인쇄된 이차식이 두 일차식의 곱과 같다
      for (const n of [-3, 0, 2, 7])
        expect(value(n) === (p * n - a) * (q * n - b), `n=${n}`).toBe(true);
      const hit: number[] = [];
      for (let n = -5000; n <= 5000; n++) if (prime(value(n))) hit.push(n);
      const S = sum(hit);
      expect(item.answer).toBe(`$${S}$`);
      expect(hit.length).toBeGreaterThanOrEqual(2);
      // 두 인수가 모두 음수인 경우에서 나오는 n이 있다
      expect(hit.some((n) => p * n - a < 0 && q * n - b < 0)).toBe(true);
      // 네 경우의 n: 인수가 1인 경우만 보거나, 소수인지 확인하지 않으면 답이 바뀐다
      const four = [(a + 1) / p, (a - 1) / p, (b + 1) / q, (b - 1) / q];
      const ints = four.filter(Number.isInteger);
      expect(sum(ints)).not.toBe(S);
      expect(
        sum(
          [four[0], four[2]].filter(
            (n) => Number.isInteger(n) && prime(value(n)),
          ),
        ),
      ).not.toBe(S);
      // 버리는 경우가 있고, 끝맺음이 깨지지 않는다
      expect(ints.length > hit.length || four.length > ints.length).toBe(true);
      expect(item.solution).toMatch(/버린다/);
      expect(item.solution).not.toMatch(/버린다이다/);
    });
  });
  it("심화상: 세제곱의 차 · 넓이와 둘레 — 답을 넓게 넣어 다시 구하고, 버리는 후보와 제곱하면서 생긴 해가 답을 가른다", () => {
    const s = specs.find((t) => t.key === "natural-pairs-of-cube-difference")!;
    for (const args of s.args) {
      const [N] = args as number[];
      let V = 0;
      let count = 0;
      for (let x = 1; x <= 500; x++)
        for (let y = 1; y < x; y++)
          if (x ** 3 - y ** 3 === N) {
            V += x * y;
            count++;
          }
      const item = s.make(...args);
      expect(item.answer).toBe(`$${V}$`);
      let cands = 0;
      for (let d = 1; d ** 3 < N; d++) if (N % d === 0) cands++;
      expect(cands).toBeLessThanOrEqual(8);
      expect(count).toBeLessThan(cands);
      expect(item.steps.join("\n")).not.toMatch(/[^\d.+\-](\d+)=\1\$/);
    }
    const t = specs.find(
      (x) => x.key === "right-triangles-whose-area-is-a-multiple-of-perimeter",
    )!;
    let fakes = 0;
    for (const args of t.args) {
      const [m] = args as number[];
      let V = 0;
      for (let a = 1; a <= 400; a++)
        for (let b = a; b <= 5000; b++) {
          const c = Math.round(Math.hypot(a, b));
          if (c * c === a * a + b * b && a * b === m * (a + b + c))
            V += a + b + c;
        }
      const item = t.make(...args);
      expect(item.answer).toBe(`$${V}$`);
      // 제곱한 식 (a−2m)(b−2m)=2m²은 만족시키지만 빗변이 0 이하인 자연수 a ≤ b
      for (let a = 1; a < 2 * m; a++)
        for (let b = a; b < 2 * m; b++)
          if ((a - 2 * m) * (b - 2 * m) === 2 * m * m) {
            expect(a + b - 2 * m).toBeLessThanOrEqual(0);
            fakes++;
          }
    }
    expect(fakes).toBeGreaterThan(0);
    for (const item of byKey(
      "right-triangles-whose-area-is-a-multiple-of-perimeter",
    ))
      expect(item.content).not.toMatch(/\$1\$배/);
  });
  it("심화상: 상수가 든 판별식 — k의 끝값을 격자로 다시 구하고, 끝값을 넘으면 해가 없다", () => {
    const s = specs.find(
      (t) => t.key === "real-pair-and-constant-by-discriminant",
    )!;
    for (const args of s.args) {
      const [A, B, C, x0, t] = args as number[];
      const D = -2 * A * x0 - B * t;
      const Ey = -B * x0 - 2 * C * t;
      const f = (x: number, y: number) =>
        A * x * x + B * x * y + C * y * y + D * x + Ey * y;
      // 좌변(k 없이)의 최솟값이 −M이다 — 0.05 간격 격자에서 최솟값과 그 자리를 찾는다
      let low = Infinity;
      let at: number[] = [];
      for (let i = -400; i <= 400; i++)
        for (let j = -400; j <= 400; j++) {
          const [x, y] = [i / 20, j / 20];
          const v = f(x, y);
          if (v < low - 1e-12) {
            low = v;
            at = [x, y];
          }
        }
      const M = -low;
      const item = s.make(...args);
      expect(at).toEqual([x0, t]);
      expect(item.answer).toBe(`$${M + x0 * t}$`);
      expect(B % (2 * A)).not.toBe(0);
    }
  });
  it("150문항이 모두 제품의 생성 길(생성 · 출력 검산 · 채택 준비 — draft-rows.ts 와 같은 길)에서 만들어진다", async () => {
    // `f.generate` 를 직접 부르면 출력 검산(`check`)을 지나지 않는다 — 검산이 던지면 제품에서는 문항이 하나도 안 나오는데
    // 위의 시험은 초록이었다(0bb7aa009 에서 eq 불러오기가 빠진 일). 그래서 scripts/qa/high-items/adoption/manifest.ts 의
    // replay 와 같은 차례로 만든다: 형식마다 유형을 모아 씨앗을 돌리고, 같은 외부 ID 는 한 번만 센다.
    const made = new Set<string>();
    for (const [format, list] of Map.groupBy(families, (f) => f.formats[0]!)) {
      const ids = list.map((f) => f.id);
      const size = Math.max(
        ...list.map((f) =>
          f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
        ),
      );
      for (let seed = 0; seed < size; seed++) {
        const current = await generate(
          new Request("http://localhost/high"),
          {
            course: "공통수학1",
            familyIds: ids,
            seed,
            count: ids.length,
            format: format as "객관식",
            maxPerFamily: 1,
          },
          list,
        );
        expect(current.questions.length, `${format} 씨앗 ${seed}`).toBe(
          ids.length,
        );
        const input = highItemAdoptionRequestSchema.parse({
          recipe: current.recipe,
          expectedDigest: current.digest,
          itemIds: current.questions.map((q) => q.id),
        });
        for (const item of prepareHighAdoption(list, input, current))
          made.add(item.externalId);
      }
    }
    expect(families.length).toBe(30);
    expect(made.size).toBe(150);
  }, 120_000);
});
