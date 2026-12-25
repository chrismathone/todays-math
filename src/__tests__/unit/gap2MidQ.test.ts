/**
 * 중학 보강 4차 4차 — 중1-1 수 단원 M1-148 · 150 · 152 · 153 · 154.
 *
 * 정답은 **발문의 글자만** 읽어 생성기와 다른 길(전부 대어 보기)로 구해 견준다 — 곱은 BigInt 로 실제로 곱하고,
 * 서로소 · 몫과 나머지 · 단위분수 · 주사위 · 제곱수는 범위 안의 수를 하나씩 넣어 본다.
 * 조건 하나를 바꾸면 가드가 막는지도 본다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  DISC_CATALOG,
  EXP_CATALOG,
  FACT_CATALOG,
  LINE_CATALOG,
  ONE_CATALOG,
  OPS_CATALOG,
  SEQ_CATALOG,
  WRONG_CATALOG,
  GAP2_MID_Q,
  MID_Q_TEST,
  PRIME_CATALOG,
  SQ_CATALOG,
  UNIT_CATALOG,
  ID_CATALOG,
  SCALE_CATALOG,
  RELH_CATALOG,
  TRIP_CATALOG,
  CYCLE_CATALOG,
  SALT_CATALOG,
  CUT_CATALOG,
  BOX_CATALOG,
  INV_CATALOG,
  QUAD_CATALOG,
  ROOT_CATALOG,
  TURN_CATALOG,
  EXT_CATALOG,
  MIX_CATALOG,
} from "@/lib/middle/gap2/midQ";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan11 from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r11.json";
import plan12 from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r12.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const CATALOGS = {
  "M1-148": FACT_CATALOG,
  "M1-150": PRIME_CATALOG,
  "M1-152": UNIT_CATALOG,
  "M1-153": SQ_CATALOG,
  "M1-154": EXP_CATALOG,
  "M1-149": SEQ_CATALOG,
  "M1-151": ONE_CATALOG,
  "M1-155": WRONG_CATALOG,
  "M1-157": DISC_CATALOG,
  "M1-158": OPS_CATALOG,
  "M1-159": LINE_CATALOG,
  "M1-156": ID_CATALOG,
  "M1-160": SCALE_CATALOG,
  "M1-162": RELH_CATALOG,
  "M1-163": TRIP_CATALOG,
  "M1-165": CYCLE_CATALOG,
  "M1-169": SALT_CATALOG,
  "M1-173": CUT_CATALOG,
  "M1-175": BOX_CATALOG,
  "M1-164": INV_CATALOG,
  "M1-174": QUAD_CATALOG,
  "M1-167": ROOT_CATALOG,
  "M1-168": TURN_CATALOG,
  "M1-161": EXT_CATALOG,
  "M1-170": MIX_CATALOG,
} as const;
// r11 · r12 는 같은 씨앗 바탕 — 한 계획처럼 본다
const plan = {
  seedBase: plan11.seedBase,
  targets: [...plan11.targets, ...plan12.targets],
};
if (plan12.seedBase !== plan11.seedBase)
  throw new Error("r11 · r12 씨앗 바탕이 다르다");
type Id = keyof typeof CATALOGS;
const IDS = Object.keys(CATALOGS) as Id[];
const capOf = (id: Id) => CATALOGS[id].built().length;
describeGapPages(
  "midQ",
  GAP2_MID_Q,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(capOf(id) * 0.8)])),
);

const entryOf = (id: string) => {
  const e = GAP2_MID_Q.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 37 + 1);
const plannedMemo = new Map<string, GapProblem[]>();
const planned = (id: string): GapProblem[] => {
  const got = plannedMemo.get(id);
  if (got) return got;
  const list = collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  ) as GapProblem[];
  plannedMemo.set(id, list);
  return list;
};
const problems = (id: string): GapProblem[] => [
  ...SEEDS.map((s) => makeGap(entryOf(id), s)),
  ...planned(id),
];

const MARKS = ["①", "②", "③", "④", "⑤"];
const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;
const valueOf = (t: string) => latexValue(t.trim().replace(/^\$|\$$/g, ""));
const choices = (content: string) =>
  content
    .split("\n")
    .filter((l) => MARKS.some((m) => l.startsWith(m)))
    .map((l) => /\$([^$]+)\$/.exec(l)![1]!);
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};
const num = (re: RegExp, s: string) => Number(grab(re, s)[1]);

type Item = {
  key: string;
  tag: string;
  answer: number;
  body: { content: string; answer: string };
};
const items = (id: Id) => CATALOGS[id].built() as unknown as Item[];

describe("midQ — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 유형 12 이하 · 적재기가 모두 모은다 · 지면 문항은 목록 안",
    (id) => {
      const cat = CATALOGS[id].catalog();
      const cap = capOf(id);
      expect(cap).toBeLessThanOrEqual(12);
      expect(cat.items).toHaveLength(cap);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(perTag.size).toBeGreaterThanOrEqual(2);
      expect(targetOf(id).variants).toBe(cap);
      expect(planned(id)).toHaveLength(cap);
      const listed = new Set(items(id).map((b) => b.body.content));
      for (const p of problems(id))
        expect(listed.has(p.content), p.content).toBe(true);
    },
  );
});

describe("midQ — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 보기는 이름 붙은 실수의 값뿐 · 양의 정수",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        for (const x of b.named)
          expect(near(x.v, b.answer), `${b.key} ${x.name}`).toBe(false);
        for (const d of b.body.distractors ?? []) {
          const v = valueOf(d);
          expect(
            b.named.some((x) => near(x.v, v)),
            `${b.key} ${d}`,
          ).toBe(true);
          expect(Number.isInteger(v) && v > 0, `${b.key} ${d}`).toBe(true);
        }
      }
    },
  );
  it("적재기가 내는 행 — 오답이 넷이 안 되면 객관식이 없고, 파생 객관식의 보기는 이름 붙은 실수의 값뿐", () => {
    const rows = plan.targets.flatMap((t) =>
      buildTargetRows(t as Target, plan.seedBase),
    );
    const mcq = rows.filter((r) => hasChoices(r.content));
    let single = 0;
    let derivedN = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        expect(hasChoices(b.body.content), b.key).toBe(false);
        const derived = mcq.filter((r) =>
          r.content.startsWith(`${b.body.content}\n`),
        );
        if ((b.body.distractors ?? []).length < 4) {
          single += 1;
          expect(derived, b.key).toEqual([]);
          continue;
        }
        derivedN += 1;
        expect(derived, b.key).toHaveLength(1);
        const vals = choices(derived[0]!.content).map((c) => valueOf(c));
        // 보기 다섯은 모두 다른 값(검토 MID11a 라)
        expect(new Set(vals).size, b.key).toBe(5);
        expect(
          vals.filter((v) => near(v, b.answer)),
          b.key,
        ).toHaveLength(1);
        for (const v of vals.filter((x) => !near(x, b.answer)))
          expect(
            b.named.some((x) => near(x.v, v)),
            `${b.key} ${v}`,
          ).toBe(true);
      }
    expect(rows).toHaveLength(single + derivedN * 2);
  });
});

describe("midQ — 글 · 단원의 도구", () => {
  it.each(IDS)(
    "%s — 수식 밖 TeX · 중1-1 밖의 도구 · 겹친 조사가 없다",
    (id) => {
      for (const p of problems(id))
        for (const t of [
          p.content,
          p.answer,
          p.solution,
          ...(p.distractors ?? []),
        ]) {
          expect(strayTex(t), t).toEqual([]);
          expect(t).not.toMatch(
            /유한소수|순환소수|연립|부등식|\\sqrt|제곱근|G\.C\.D|L\.C\.M|\\leq?\b|\\geq?\b|\$\$|NaN|undefined|Infinity|e-\d|!/,
          );
          expect(t).not.toMatch(/\$(?:는는|은은|이이|가가|를를|을을)/);
          // 수 뒤 조사 — 받침 있는 수(0 1 3 6 7 8)에 «를 · 는 · 와», 받침 없는 수(2 4 5 9)에 «을 · 은 · 과»
          expect(t, t).not.toMatch(/[013678]\$(?:를|는|와) /);
          expect(t, t).not.toMatch(/[2459]\$(?:을|은|과) /);
          // «으로»는 ㄹ 아닌 받침(0 3 6) 뒤에만 — 1 7 8(ㄹ)과 받침 없는 수 뒤는 «로»
          expect(t, t).not.toMatch(/[124579]\$으로|8\$으로/);
          expect(t, t).not.toMatch(/[036]\$로 /);
        }
    },
  );
  it("단원 자리", () => {
    const want: Record<Id, string> = {
      "M1-148": "소인수분해",
      "M1-150": "소수와 거듭제곱",
      "M1-152": "소인수분해",
      "M1-153": "소인수분해",
      "M1-154": "공약수와 최대공약수",
      "M1-149": "일차식의 뜻Ⅱ",
      "M1-151": "일차방정식의 풀이",
      "M1-155": "일차식의 뜻Ⅱ",
      "M1-157": "문자의 사용과 식의 값",
      "M1-158": "일차식의 뜻Ⅱ",
      "M1-159": "일차식의 뜻Ⅱ",
      "M1-156": "방정식과 그 해",
      "M1-160": "등식의 성질",
      "M1-162": "유리수의 덧셈과 뺄셈",
      "M1-163": "일차방정식의 활용(거리, 속력, 시간)",
      "M1-165": "최대공약수와 최소공배수의 활용",
      "M1-169": "일차방정식의 활용(도형, 농도, 일)",
      "M1-173": "문자의 사용과 식의 값",
      "M1-175": "일차방정식의 활용(나이, 과부족, 예금)",
      "M1-164": "반비례 관계 y=a/x의 그래프",
      "M1-174": "순서쌍과 좌표평면(응용)",
      "M1-167": "일차방정식의 활용(해의 응용)",
      "M1-168": "일차방정식의 활용(비율, 시계, 규칙)",
      "M1-161": "유리수의 나눗셈",
      "M1-170": "유리수의 나눗셈",
    };
    for (const id of IDS) {
      expect(entryOf(id).unitSection).toBe(want[id]);
      expect(entryOf(id).grade).toBe("중1");
    }
  });
});

// ── 따로 푸는 쪽 — 발문의 수만 읽는다 ──

const gcdT = (a: number, b: number): number => (b ? gcdT(b, a % b) : a);
const primeT = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const divCountT = (n: number) => {
  let c = 0;
  for (let d = 1; d <= n; d++) if (n % d === 0) c += 1;
  return c;
};
const squareT = (n: number) => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
};
const primeSetT = (n: number) => {
  const s = new Set<number>();
  for (let d = 2; d <= n; d++) if (n % d === 0 && primeT(d)) s.add(d);
  return s;
};

function solve148(c: string): number {
  if (c.includes("서로소")) {
    const N = num(/\$1\$부터 \$(\d+)\$까지/, c);
    const b = num(/중 \$(\d+)\$[과와] 서로소/, c);
    let n = 0;
    for (let x = 1; x <= N; x++) if (gcdT(x, b) === 1) n += 1;
    return n;
  }
  const n = num(/\$1\$부터 \$(\d+)\$까지/, c);
  let f = BigInt(1);
  for (let i = 2; i <= n; i++) f *= BigInt(i);
  if (c.includes("일의 자리부터")) {
    const s = f.toString();
    return s.length - s.replace(/0+$/, "").length;
  }
  const p = BigInt(num(/\$(\d+)\^\{k\}\$/, c));
  let k = 0;
  while (f % p === BigInt(0)) {
    f /= p;
    k += 1;
  }
  return k;
}

function solve150(c: string): number {
  if (c.includes("몫과 나머지")) {
    const U = num(/^\$(\d+)\$ 이하/, c);
    const k = num(/중 \$(\d+)\$으?로 나누었을/, c);
    let n = 0;
    for (let x = 1; x <= U; x++) {
      const [q, r] = [Math.floor(x / k), x % k];
      if (primeT(q) && primeT(r) && q !== r) n += 1;
    }
    return n;
  }
  if (c.includes("짝은 모두")) {
    // a ≤ b, ab ≤ N, ab 의 약수가 3 개 — 하나씩 넣어 센다
    const N = num(/a\\times b\$는 \$(\d+)\$ 이하/, c);
    let n = 0;
    for (let a = 1; a <= N; a++)
      for (let b = a; a * b <= N; b++) if (divCountT(a * b) === 3) n += 1;
    return n;
  }
  if (c.includes("모두 더한 값")) {
    const S = num(/a\+b\$는 \$(\d+)\$ 이하/, c);
    const vals = new Set<number>();
    for (let a = 1; a <= S; a++)
      for (let b = a + 1; a + b <= S; b++)
        if (divCountT(a * b) === 3) vals.add(a + b);
    return [...vals].reduce((s, v) => s + v, 0);
  }
  const cnt = num(/약수는 \$(\d+)\$개/, c);
  const d = num(/b-a=(\d+)/, c);
  const sums: number[] = [];
  for (let a = 1; a <= 500; a++)
    if (divCountT(a * (a + d)) === cnt) sums.push(2 * a + d);
  expect(sums, c).toHaveLength(1);
  return sums[0]!;
}

function solve152(c: string): number {
  const m = grab(/=\\dfrac\{(\d+)\}\{(\d+)\}\$일 때/, c);
  const [p, q] = [Number(m[1]), Number(m[2])];
  const pairs: [number, number][] = [];
  // 1/a + 1/b = p/q ⇔ q(a+b) = p·a·b
  for (let a = 1; a <= 600; a++)
    for (let b = a + 1; b <= 4000; b++)
      if (q * (a + b) === p * a * b) pairs.push([a, b]);
  if (c.includes("짝은 모두")) return pairs.length;
  expect(pairs, c).toHaveLength(1);
  return pairs[0]![0] + pairs[0]![1];
}

function solve153(c: string): number {
  if (c.includes("주사위")) {
    const k = num(/\$(\d+)\\times x\\times y\\times z\$가/, c);
    const s = new Set<number>();
    for (let x = 1; x <= 6; x++)
      for (let y = 1; y <= 6; y++)
        for (let z = 1; z <= 6; z++)
          if (squareT(k * x * y * z)) s.add(x * y * z);
    return s.size;
  }
  if (c.includes("z^{2}")) {
    const m = grab(/\$(\d+)\\times x=(\d+)\\times y=z\^\{2\}\$/, c);
    const [a, b] = [Number(m[1]), Number(m[2])];
    for (let z = 1; ; z++)
      if ((z * z) % a === 0 && (z * z) % b === 0)
        return (z * z) / a + (z * z) / b + z;
  }
  if (c.includes("\\dfrac{m}{n}")) {
    const N = num(/\$(\d+)\\times n=m\^\{2\}\$/, c);
    let sum = 0;
    for (let n = 1; n <= N; n++)
      for (let m = 1; m <= N * N; m++) {
        if (m * m > N * n) break;
        if (m * m === N * n && m % n === 0) sum += m / n;
      }
    return sum;
  }
  // 소수에 곱하기 — 분자 · 분모를 정수로 다룬다
  const dec = grab(/^\$([\d.]+)\$에 자연수 \$n\$을 곱하여/, c)[1]!;
  const [i, f = ""] = dec.split(".");
  const top = Number(i + f);
  const den = 10 ** f.length;
  for (let n = 1; n < 100000; n++)
    if ((top * n) % den === 0 && squareT((top * n) / den))
      return n + Math.round(Math.sqrt((top * n) / den));
  throw new Error("못 찾음");
}

function solve154(c: string): number {
  if (c.includes("공약수가")) {
    const km = /소인수가 \$(\d+)\$개/.exec(c);
    const k = km ? Number(km[1]) : undefined;
    const N = num(/\$x\$와 \$(\d+)\$의 공약수/, c);
    const cnt = num(/공약수가 \$(\d+)\$개/, c);
    for (let x = 2; ; x++) {
      if (k !== undefined && primeSetT(x).size !== k) continue;
      let common = 0;
      for (let d = 1; d <= Math.min(x, N); d++)
        if (x % d === 0 && N % d === 0) common += 1;
      if (common === cnt) return x;
    }
  }
  const N = num(/\$(\d+)\$의 배수일 때/, c);
  const ps = [...c.matchAll(/(\d+)\^\{[a-d]\}/g)].map((m) => Number(m[1]));
  let best = Infinity;
  const walk = (i: number, prod: number, sum: number) => {
    if (sum >= best) return;
    if (i === ps.length) {
      if (prod % N === 0) best = sum;
      return;
    }
    for (let e = 1; e <= 8; e++) walk(i + 1, prod * ps[i]! ** e, sum + e);
  };
  walk(0, 1, 0);
  return best;
}

/** 일차식 TeX → [x 의 계수, 상수항] (또는 [x, y]) */
function lin(t: string, vars = ["x", ""]): number[] {
  const out = vars.map(() => 0);
  const s = t.replace(/\s/g, "");
  const re = /([+-]?)(\d*)([xy]?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) && m[0] !== "") {
    const sign = m[1] === "-" ? -1 : 1;
    const v = m[3] ?? "";
    const k = m[2] ? Number(m[2]) : 1;
    const i = vars.indexOf(v);
    if (i < 0) throw new Error(`모르는 항 ${m[0]} in ${t}`);
    out[i]! += sign * k;
  }
  return out;
}
const mathOf = (c: string) => [...c.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]!);

function solve149(c: string): number {
  const ex = mathOf(c.split("\n")[1]!);
  if (c.includes("같은 일차식을 차례로")) {
    const e1 = lin(ex[0]!);
    const e4 = lin(ex[3]!);
    // 가운데 두 식 가운데 ax+b 인 자리(1 또는 2 칸 뒤) — 다른 하나는 □
    const pos = ex.indexOf("ax+b");
    expect([1, 2]).toContain(pos);
    expect(ex[3 - pos]).toBe("\\square");
    // 첫째에서 넷째까지 더한 횟수 3 — 직접 한 번씩 더해 본다
    let cur = e1;
    const step = [(e4[0]! - e1[0]!) / 3, (e4[1]! - e1[1]!) / 3];
    for (let i = 0; i < pos; i++)
      cur = [cur[0]! + step[0]!, cur[1]! + step[1]!];
    let end = cur;
    for (let i = pos; i < 3; i++)
      end = [end[0]! + step[0]!, end[1]! + step[1]!];
    expect(end).toEqual(e4);
    return cur[0]! + cur[1]!;
  }
  const p1 = lin(ex[0]!.replace("+a", ""))[0]!;
  const q2 = lin(ex[1]!.replace("bx", ""))[1]!;
  const e4 = lin(ex[3]!);
  const hits: number[] = [];
  for (let a = -30; a <= 30; a++)
    for (let b = -30; b <= 30; b++) {
      const A3 = [p1 + b, a + q2];
      if (b + A3[0]! === e4[0] && q2 + A3[1]! === e4[1]) hits.push(a + b);
    }
  expect(hits, c).toHaveLength(1);
  return hits[0]!;
}

function solve151(c: string): number {
  const eq = grab(/일차방정식 \$(.+)\$의 해/, c)[1]!;
  const [lhs, rhs] = eq.split("=");
  // Σ s(x+e)/b = R  →  x·Σ s/b = R − Σ s·e/b
  let S = 0;
  let E = 0;
  for (const m of lhs!.matchAll(/([+-]?)\\dfrac\{x([+-]\d+)\}\{(\d+)\}/g)) {
    const s = m[1] === "-" ? -1 : 1;
    S += s / Number(m[3]);
    E += (s * Number(m[2])) / Number(m[3]);
  }
  expect(Math.abs(S), c).toBeGreaterThan(1e-9);
  return (Number(rhs) - E) / S;
}

function solve155(c: string): number {
  const m = grab(/일차식에 \$(-?\d+|\\dfrac\{1\}\{(\d)\})\(([^)]+)\)\$/, c);
  const k = m[2] ? 1 / Number(m[2]) : Number(m[1]);
  const op = lin(m[3]!).map((v) => v * k);
  const got = lin(grab(/뺐더니 \$([^$]+)\$/, c)[1]!);
  // 잘못 뺀 결과에 상수배한 식을 두 번 더한다
  return got[0]! + 2 * op[0]! + got[1]! + 2 * op[1]!;
}

function solve157(c: string): number {
  const ps = [...c.matchAll(/\$(\d+)\\%\$/g)].map((m) => Number(m[1]));
  if (c.includes("가 가게")) {
    const [a, b, cc] = ps as [number, number, number];
    return Math.round(Math.abs((100 - a) * 100 - (100 - b) * (100 - cc))) / 100;
  }
  const [b, cc] = ps as [number, number];
  // 정가 10000 으로 실제로 깎아 본다
  const price = (10000 * (100 - b)) / 100;
  const final = (price * (100 - cc)) / 100;
  return 100 - final / 100;
}

function solve158(c: string): number {
  const def = (sym: string) => {
    const t = grab(new RegExp(`A\\\\${sym} B=([^$]+)\\$`), c)[1]!;
    const co = lin(t.replace(/A/g, "x").replace(/B/g, "y"), ["x", "y"]);
    return (A: number[], B: number[]) =>
      A.map((v, i) => co[0]! * v + co[1]! * B[i]!);
  };
  const ast = def("ast");
  const star = def("star");
  const vec = (n: string) =>
    lin(grab(new RegExp(`\\$${n}=([^$]+)\\$`), c)[1]!, ["x", "y"]);
  const [P, Q, R] = [vec("P"), vec("Q"), vec("R")];
  const res = c.includes("(P\\ast Q)\\star R")
    ? star(ast(P, Q), R)
    : ast(P, star(Q, R));
  return res[0]! + res[1]!;
}

function solve159(c: string): number {
  const ex = mathOf(c);
  const A = lin(ex[2]!);
  const B = lin(ex[3]!);
  const r = grab(/=(\d+):(\d+)\$/, c);
  const [u, v] = [Number(r[1]), Number(r[2])];
  // 안쪽 — (v·A + u·B)/(u+v) · 바깥 — P−B 와 B−A 가 같은 방향, 길이의 비 v:u
  const P = c.includes("선분 $AB$ 위의 점")
    ? A.map((x, i) => (v * x + u * B[i]!) / (u + v))
    : B.map((x, i) => x + ((x - A[i]!) * v) / u);
  return P[0]! + P[1]!;
}

/** 분자 일차식 · 분모를 x 에서 값으로 */
const fracsAt = (tex: string, x: number) =>
  [...tex.matchAll(/([+-]?)\\dfrac\{([^}]+)\}\{(\d+)\}/g)].map((m) => {
    const [p, q] = lin(m[2]!);
    return ((m[1] === "-" ? -1 : 1) * (p! * x + q!)) / Number(m[3]);
  });

function solve156(c: string): number {
  if (c.includes("\\square")) {
    const eq = mathOf(c)[0]!;
    const [left, right] = eq.split("=") as [string, string];
    // □ = 우변 − 나머지 좌변 · b 는 □ 에 x = 0, a 는 x = 1 과 x = 0 의 차
    const at = (x: number) =>
      fracsAt(right, x).reduce((s, v) => s + v, 0) -
      fracsAt(left.replace("+\\square", ""), x).reduce((s, v) => s + v, 0);
    expect(c).toContain("$ab$의 값");
    return (at(1) - at(0)) * at(0);
  }
  const m = grab(/\$a\(x([+-]\d+)\)([+-]\d+)=(-?\d*)x\+b\$/, c);
  const [p, q] = [Number(m[1]), Number(m[2])];
  const a = m[3] === "" ? 1 : m[3] === "-" ? -1 : Number(m[3]);
  const h = num(/해가 \$x=(-?\d+)\$/, c);
  // 항등식은 모든 x 에서 성립 — x = 0 을 넣어 b
  const b = a * p + q;
  for (let k = -200; k <= 200; k++) if (a * h + b === k * (h - 1)) return k;
  throw new Error("k 없음");
}

function solve160(c: string): number {
  const ns = mathOf(c).map((t) => Number(t.replace(/\\,\\mathrm\{g\}/, "")));
  if (c.includes("작은 공 한 개의 무게가")) {
    const [a, b, cc, d, W, s] = ns as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    for (let L = 1; L <= 2000; L++)
      if (a * L + b * s === cc * L + d * s + W) return L;
    throw new Error("없음");
  }
  const [p, q, m, n, W] = ns as [number, number, number, number, number];
  // 작은 공 s g → 큰 공 q·s/p g
  for (let s = 1; s <= 2000; s++) if (m * q * s + n * p * s === W * p) return s;
  throw new Error("없음");
}

function solve162(c: string): number {
  const rels = [
    ...c.matchAll(
      /\$([A-E])\$는 \$([A-E])\$보다 \$(\d+)\\,\\mathrm\{m\}\$ (높다|낮다)/g,
    ),
  ].map(
    (m) => [m[1]!, m[2]!, (m[4] === "높다" ? 1 : -1) * Number(m[3])] as const,
  );
  // A = 0 에서 조건의 그래프를 너비 우선으로 따라가 높이를 매기고, 모든 조건을 다시 대어 본다
  const h: Record<string, number> = { A: 0 };
  const queue = ["A"];
  while (queue.length) {
    const u = queue.shift()!;
    for (const [x, y, d] of rels) {
      if (x === u && h[y] === undefined) ((h[y] = h[u]! - d), queue.push(y));
      if (y === u && h[x] === undefined) ((h[x] = h[u]! + d), queue.push(x));
    }
  }
  expect(Object.keys(h)).toHaveLength(5);
  expect(rels.every(([x, y, d]) => h[x]! - h[y]! === d)).toBe(true);
  if (c.includes("가장 높은")) {
    const v = Object.values(h);
    return Math.max(...v) - Math.min(...v);
  }
  const m = grab(/건물 \$([A-E])\$는 건물 \$([A-E])\$보다 몇/, c);
  return h[m[1]!]! - h[m[2]!]!;
}

function solve163(c: string): number {
  const v = [...c.matchAll(/시속 \$(\d+)\\,\\mathrm\{km\}\$/g)].map((m) =>
    Number(m[1]),
  );
  const [v1, v2, v3] = v as [number, number, number];
  const stays = [...c.matchAll(/\$(\d+)\$분 동안 머/g)].map((m) =>
    Number(m[1]),
  );
  const hm = grab(/(?:\$(\d+)\$시간)? ?(?:\$(\d+)\$분)?이 걸렸/, c);
  const total = Number(hm[1] ?? 0) * 60 + Number(hm[2] ?? 0);
  const part = /거리의 \$\\dfrac\{(\d+)\}\{(\d+)\}\$만큼/.exec(c);
  const km = /집에서 \$(\d+)\\,\\mathrm\{km\}\$ 간 지점/.exec(c);
  for (let x = 1; x <= 100; x++) {
    const turn = part
      ? (x * Number(part[1])) / Number(part[2])
      : Number(km![1]);
    const minutes =
      (60 * 2 * turn) / v1 +
      (60 * x) / v2 +
      (60 * x) / v3 +
      stays[0]! +
      stays[1]!;
    if (near(minutes, total)) return x;
  }
  throw new Error("없음");
}

function solve165(c: string): number {
  const m = grab(
    /갑은 \$(\d+)\$일 동안 일하고 \$(\d+)\$일 동안 쉬기를, 을은 \$(\d+)\$일 동안 일하고 \$(\d+)\$일 동안 쉬기를/,
    c,
  );
  const [wa, ra, wb, rb] = m.slice(1, 5).map(Number) as [
    number,
    number,
    number,
    number,
  ];
  const N = num(/\$1\$일째부터 \$(\d+)\$일째까지/, c);
  // 날마다 일정표를 따라가 본다
  let n = 0;
  let [ia, ib] = [0, 0];
  for (let d = 1; d <= N; d++) {
    if (ia < wa && ib < wb) n += 1;
    ia = (ia + 1) % (wa + ra);
    ib = (ib + 1) % (wb + rb);
  }
  return n;
}

/** 농도 — 처음 농도를 0.01% 걸음으로 넣어 보아 나중 농도가 k 배인 것을 찾는다 */
function solve169(c: string): number {
  const B = num(/소금물 \$(\d+)\\,\\mathrm\{g\}\$에/, c);
  const w = num(/(?:에|에서) 물 \$(\d+)\\,\\mathrm\{g\}\$/, c);
  const s = num(/소금 \$(\d+)\\,\\mathrm\{g\}\$/, c);
  const k = num(/농도의 \$(\d+)\$배/, c);
  const evap = c.includes("증발");
  const hits: number[] = [];
  for (let i = 1; i <= 9999; i++) {
    const x = i / 100;
    const salt = (B * x) / 100 + s;
    const total = B + (evap ? -w : w) + s;
    if (Math.abs((salt / total) * 100 - k * x) < 1e-9) hits.push(x);
  }
  expect(hits, c).toHaveLength(1);
  return hits[0]!;
}

/** 직육면체 — 조각을 실제로 나누어 겉넓이를 모두 더한다 */
function solve173(c: string): number {
  const m = grab(
    /가로 \$(\d+)\\,\\mathrm\{cm\}\$, 세로 \$(\d+)\\,\\mathrm\{cm\}\$, 높이 \$(\d+)\\,\\mathrm\{cm\}\$/,
    c,
  );
  const [a, b, h] = m.slice(1, 4).map(Number) as [number, number, number];
  const area = (nH: number, nV: number) => {
    // 밑면에 평행하게 nH 번 → 높이가 nH+1 조각, 세로 · 높이 면에 평행하게 nV 번 → 가로가 nV+1 조각
    const x = a / (nV + 1);
    const z = h / (nH + 1);
    return (nH + 1) * (nV + 1) * 2 * (x * b + b * z + z * x);
  };
  if (c.includes("자른 횟수")) {
    const k = num(/겉넓이의 \$(\d+)\$배/, c);
    for (let n = 1; n <= 500; n++)
      if (near(area(n, 0), k * area(0, 0))) return n;
    throw new Error("없음");
  }
  const mv = num(/평행하게 \$(\d+)\$번 더/, c);
  const A = area(2, mv) - area(1, mv);
  const Bc = area(1, mv) - A;
  return A + Bc;
}

/** 과부족 — 상자 수를 1 부터 넣어 본다 */
function solve175(c: string): number {
  if (c.includes("모두")) {
    const m = grab(
      /사과를 한 상자에 \$(\d+)\$개씩 담으면 사과가 \$(\d+)\$개 남고, 귤을 한 상자에 \$(\d+)\$개씩 담으면 귤이 \$(\d+)\$개 모자란다\. 사과와 귤이 모두 \$(\d+)\$개/,
      c,
    );
    const [a, r, b, s, T] = m.slice(1, 6).map(Number) as number[];
    for (let x = 1; x <= 500; x++)
      if (a! * x + r! + b! * x - s! === T) return a! * x + r!;
    throw new Error("없음");
  }
  const m = grab(
    /한 상자에 \$(\d+)\$개씩 담으면 사과가 \$(\d+)\$개 남고, \$(\d+)\$개씩 담으면 사과가 \$(\d+)\$개 모자란다\. 귤은 사과보다 \$(\d+)\$개 많다\. 같은 상자들에 귤을 한 상자에 \$(\d+)\$개씩/,
    c,
  );
  const [a1, r1, a2, m1, d, b] = m.slice(1, 7).map(Number) as number[];
  for (let x = 1; x <= 500; x++)
    if (a1! * x + r1! === a2! * x - m1!) return a1! * x + r1! + d! - b! * x;
  throw new Error("없음");
}

/** «$1$시간 $40$분» → 분 */
const minutesOf = (t: string) => {
  const h = /\$(\d+)\$시간/.exec(t);
  const m = /\$(\d+)\$분/.exec(t);
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
};

function solve164(c: string): number {
  if (c.includes("물통")) {
    const p = num(/\$1\$분에 \$(\d+)\\,\\mathrm\{L\}\$씩/, c);
    const before = grab(/가득 채우는 데 (.+?)이 걸린다/, c)[1]!;
    const after = grab(/이 물통을 (.+?) 만에/, c)[1]!;
    const V = p * minutesOf(before);
    return V / minutesOf(after) - p;
  }
  const m = grab(
    /인쇄기 \$(\d+)\$대로 \$(\d+)\$쪽을 인쇄하는 데 \$(\d+)\$분이 걸린다\. 같은 인쇄기 \$(\d+)\$대로 \$(\d+)\$쪽/,
    c,
  );
  const [a, b, t, d, e] = m.slice(1, 6).map(Number) as number[];
  const perMachinePerMin = b! / (a! * t!);
  return e! / (d! * perMachinePerMin);
}

function solve174(c: string): number {
  const P = grab(/좌표가 \$\(([^$]+)\)\$인 점 \$P\$가 제\$(\d)\$사분면/, c);
  const Q = grab(/좌표가 \$\(([^$]+)\)\$인 점 \$Q\$는/, c)[1]!;
  const qP = Number(P[2]);
  const [p1, p2] = P[1]!.split(",\\,");
  const [q1, q2] = Q.split(",\\,");
  const quad = (x: number, y: number) =>
    x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
  const got = new Set<number>();
  for (let a = -7; a <= 7; a += 0.5)
    for (let b = -7; b <= 7; b += 0.5) {
      if (!a || !b) continue;
      const env = { a, b };
      const px = latexValue(p1!, env);
      const py = latexValue(p2!, env);
      if (!px || !py || quad(px, py) !== qP) continue;
      got.add(quad(latexValue(q1!, env), latexValue(q2!, env)));
    }
  expect(got.size, c).toBe(1);
  return [...got][0]!;
}

function solve167(c: string): number {
  if (c.includes("순서쌍")) {
    const m = grab(/\$ax\+(\d+)=(\d+)\$/, c);
    const [p, q] = [Number(m[1]), Number(m[2])];
    const r = grab(/\$b:(\d+)=\(y\+(\d+)\):y\$/, c);
    const [cc, e] = [Number(r[1]), Number(r[2])];
    expect(c).toContain("$a<b$일 때");
    let n = 0;
    for (let a = 1; a <= 200; a++)
      for (let b = a + 1; b <= 200; b++) {
        const x = (q - p) / a;
        if (!Number.isInteger(x) || x < 1) continue;
        // y 를 1 부터 넣어 비례식을 만족하는지 본다
        let ok = false;
        for (let y = 1; y <= 500 && !ok; y++)
          if (b * y === cc * (y + e)) ok = true;
        if (ok) n += 1;
      }
    return n;
  }
  const m = grab(/\$ax-(\d+)=(\d+)x\+(\d+)\$/, c);
  const [mm, k, p] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let sum = 0;
  for (let a = 1; a <= 300; a++) {
    if (a === k) continue;
    const x = (mm + p) / (a - k);
    if (Number.isInteger(x)) sum += a;
  }
  return sum;
}

/** 선분을 하나씩 그려 본다 — i 번째 선분의 길이는 a + ⌊(i−1)/2⌋d */
function solve168(c: string): number {
  const a = num(/길이가 \$(\d+)\\,\\mathrm\{cm\}\$인 선분을 그리고/, c);
  const d = num(/\$(\d+)\\,\\mathrm\{cm\}\$씩 늘리며/, c);
  const seg = (i: number) => a + Math.floor((i - 1) / 2) * d;
  if (c.includes("단계까지 그린 선의 길이의 합은")) {
    const N = num(/\$(\d+)\$단계까지 그린/, c);
    let s = 0;
    for (let i = 1; i <= 2 * N; i++) s += seg(i);
    return s;
  }
  const L = num(/처음으로 \$(\d+)\\,\\mathrm\{cm\}\$를 넘는/, c);
  let s = 0;
  for (let i = 1; ; i++) {
    s += seg(i);
    if (i % 2 === 0 && s > L) return i / 2;
    if (i > 1000) throw new Error("없음");
  }
}

function solve161(c: string): number {
  const head = c.split("가운데")[0]!;
  const xs = mathOf(head).map((t) => latexValue(t));
  const n = xs.length;
  if (n === 4) {
    let best = -Infinity;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        for (let k = 0; k < n; k++)
          if (i !== j && j !== k && i !== k)
            best = Math.max(best, (xs[i]! * xs[j]! ** 2) / xs[k]!);
    return best;
  }
  let M = -Infinity;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++)
        if (i !== j && j !== k && i !== k)
          M = Math.max(M, xs[i]! * xs[j]! * xs[k]!);
  let m = Infinity;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) if (i !== j) m = Math.min(m, xs[i]! / xs[j]!);
  return M - m;
}

function solve170(c: string): number {
  const vs = c
    .split("\n")
    .filter((l) => /^[ㄱㄴㄷㄹㅁ]\. /.test(l))
    .map((l) => latexValue(mathOf(l)[0]!))
    .sort((p, q) => p - q);
  expect(vs).toHaveLength(5);
  return c.includes("세 번째") ? vs[2]! : vs[4]! - vs[0]!;
}

const SOLVE: Record<Id, (c: string) => number> = {
  "M1-169": solve169,
  "M1-173": solve173,
  "M1-175": solve175,
  "M1-164": solve164,
  "M1-174": solve174,
  "M1-167": solve167,
  "M1-168": solve168,
  "M1-161": solve161,
  "M1-170": solve170,
  "M1-156": solve156,
  "M1-160": solve160,
  "M1-162": solve162,
  "M1-163": solve163,
  "M1-165": solve165,
  "M1-149": solve149,
  "M1-151": solve151,
  "M1-155": solve155,
  "M1-157": solve157,
  "M1-158": solve158,
  "M1-159": solve159,
  "M1-148": solve148,
  "M1-150": solve150,
  "M1-152": solve152,
  "M1-153": solve153,
  "M1-154": solve154,
};

describe("midQ — 발문만 읽고 따로 푼다", () => {
  it.each(IDS)("%s — 정답", (id) => {
    for (const b of items(id)) {
      const got = SOLVE[id](b.body.content);
      expect(near(got, b.answer), `${b.key} ${got}`).toBe(true);
      // «제$2$사분면» 처럼 글이 붙은 답은 수식 조각만 읽는다
      const ansTex = /\$([^$]+)\$/.exec(b.body.answer)?.[1] ?? b.body.answer;
      expect(near(latexValue(ansTex), got), b.key).toBe(true);
    }
  });
  it("M1-148 — 끝자리 0 은 소인수 2 가 5 보다 많아 5 의 개수다(2 의 개수를 따로 센다)", () => {
    for (const b of items("M1-148").filter((x) => x.tag === "zero")) {
      const n = num(/\$1\$부터 \$(\d+)\$까지/, b.body.content);
      let two = 0;
      let five = 0;
      for (let i = 1; i <= n; i++) {
        for (let x = i; x % 2 === 0; x /= 2) two += 1;
        for (let x = i; x % 5 === 0; x /= 5) five += 1;
      }
      expect(two).toBeGreaterThan(five);
      expect(b.answer).toBe(five);
    }
  });
  it("M1-152 · 150 — 두 수가 같은 경우를 넣으면 답이 달라진다(핵심 실수가 실제로 갈린다)", () => {
    for (const b of items("M1-152").filter((x) => x.tag === "count")) {
      const n = num(/=\\dfrac\{1\}\{(\d+)\}\$일 때/, b.body.content);
      let withEq = 0;
      for (let a = 1; a <= 600; a++)
        for (let c = a; c <= 4000; c++) if (n * (a + c) === a * c) withEq += 1;
      expect(withEq, b.key).toBe(b.answer + 1);
    }
    for (const b of items("M1-150").filter((x) => x.tag === "quot")) {
      const U = num(/^\$(\d+)\$ 이하/, b.body.content);
      const k = num(/중 \$(\d+)\$으?로/, b.body.content);
      let same = 0;
      for (let x = 1; x <= U; x++)
        if (primeT(Math.floor(x / k)) && Math.floor(x / k) === x % k) same += 1;
      expect(same, b.key).toBeGreaterThan(0);
    }
  });
});

describe("midQ — 변이", () => {
  const T = MID_Q_TEST;
  it("M1-148 — 소인수가 하나인 기준 수 · p² 의 배수가 없는 범위는 막는다", () => {
    expect(() => T.factFrom({ form: "coprime", N: 100, b: 8 })).toThrow();
    expect(() => T.factFrom({ form: "fact", n: 3, p: 2 })).toThrow();
    expect(() => T.factFrom({ form: "zero", n: 20 })).toThrow();
  });
  it("M1-150 — 몫과 나머지가 같은 경우가 없거나 · 큰 수가 소수가 아니거나 · p 가 소수가 아니면 막는다", () => {
    expect(() => T.primeFrom({ form: "quot", k: 7, U: 10 })).toThrow();
    expect(() => T.primeFrom({ form: "div2", d: 8 })).toThrow();
    expect(() => T.primeFrom({ form: "div3pairs", N: 8 })).toThrow();
    expect(() => T.primeFrom({ form: "div3sums", S: 49 })).toThrow(/이하/);
    // 상한이 몫의 줄 끝과 같으면 «이하»가 하는 일이 없다(검토 MID11a 가)
    expect(() => T.primeFrom({ form: "quot", k: 6, U: 50 })).toThrow(/상한/);
  });
  it("M1-152 — 짝이 하나가 아니거나 · 짝이 둘 미만이면 막는다", () => {
    expect(() => T.unitFrom({ form: "one", m: 2, n: 9 })).toThrow();
    expect(() => T.unitFrom({ form: "count", n: 1 })).toThrow();
    expect(T.unitPairs(2, 9)).toHaveLength(2);
  });
  it("M1-153 — 따로 맞춰도 같은 제곱수가 되거나 · 경우가 하나뿐이면 막는다", () => {
    expect(() => T.sqFrom({ form: "two", a: 12, b: 18 })).toThrow();
    expect(() => T.sqFrom({ form: "ratio", N: 2 })).toThrow();
  });
  it("M1-149 — 계수가 0 인 식이 생기면 막는다", () => {
    expect(() =>
      T.seqFrom({ form: "add", p1: 3, q1: 1, dp: -1, dq: 4, pos: 2 }),
    ).toThrow();
    expect(() =>
      T.seqFrom({ form: "fib", p1: 1, a: 2, b: -1, q2: 3 }),
    ).toThrow();
    // 간격을 4 로 세면 정수가 안 나와 스스로 알아챌 수 있는 줄 · 넷째 식을 거꾸로 세어도 a+b 가 같은 줄(검토 MID11a 가)
    expect(() =>
      T.seqFrom({ form: "add", p1: 2, q1: -7, dp: 3, dq: 4, pos: 2 }),
    ).toThrow(/4 로/);
    expect(() => T.seqFrom({ form: "fib", p1: 2, a: 3, b: 4, q2: -1 })).toThrow(
      /바꿔 세어도/,
    );
  });
  it("M1-151 — 묶인 수의 합이 0 이거나 · 우변이 0 이면 막는다", () => {
    expect(() =>
      T.oneFrom({ form: "minus", bs: [2, 3, 6], ss: [1, -1, -1], c: 5 }),
    ).toThrow(/합이 0/);
    expect(() =>
      T.oneFrom({ form: "minus", bs: [2, 3], ss: [1, -1], c: 5 }),
    ).toThrow();
  });
  it("M1-151 — 해설이 1 을 빼는 까닭과 묶인 수가 0 이 아님을 말한다", () => {
    for (const b of items("M1-151")) {
      const s = (b.body as { solution?: string }).solution ?? "";
      expect(s, b.key).toMatch(/분수마다 \$1\$을 (빼는|더하는) 것과 같고/);
      expect(s, b.key).toMatch(/\$0\$이 아니다/);
    }
  });
  it("M1-155 — 상수배한 식의 계수가 정수가 아니면 막는다", () => {
    expect(() => T.wrongFrom({ k: "half", op: [3, 1], got: [1, 1] })).toThrow();
  });
  it("M1-157 — 연속 할인 뒤가 정수 % 가 아니거나 · 두 가격이 같으면 막는다", () => {
    expect(() => T.discFrom({ form: "eq", b: 15, c: 15 })).toThrow();
    expect(() => T.discFrom({ form: "cmp", a: 28, b: 20, c: 10 })).toThrow();
  });
  it("M1-158 — 괄호의 자리와 상관없이 값이 같은 연산은 막는다", () => {
    expect(() =>
      T.opsFrom({
        m: 1,
        n: 1,
        p: 1,
        q: 1,
        P: [1, 2],
        Q: [3, -1],
        R: [-1, 4],
        form: "left",
      }),
    ).toThrow(/으로도 맞는다/);
  });
  it("M1-159 — 점 P 의 식의 계수가 정수가 아니면 막는다", () => {
    expect(() =>
      T.lineFrom({ form: "in", A: [2, -1], B: [5, 8], u: 1, v: 1 }),
    ).toThrow();
  });
  it("M1-156 — 통분한 식의 항이 사라지거나 · k 가 정수가 아니면 막는다", () => {
    expect(() =>
      T.idFrom({ form: "blank", f1: [1, 1, 2], f2: [1, 1, 2], box: [1, 1] }),
    ).toThrow();
    expect(() => T.idFrom({ form: "coef", c: 2, p: 1, q: 1, h: 3 })).toThrow();
  });
  it("M1-160 — 덜어 낼 수 없거나 · 무게가 정수가 아니면 막는다", () => {
    expect(() =>
      T.scaleFrom({ form: "one", a: 2, b: 2, c: 3, d: 6, W: 30, s: 15 }),
    ).toThrow();
    expect(() =>
      T.scaleFrom({ form: "two", p: 2, q: 3, m: 4, n: 5, W: 221 }),
    ).toThrow();
  });
  it("M1-162 — 높이가 같은 건물이 있거나 · 묻는 차가 양수가 아니면 막는다", () => {
    const rels = [
      ["A", "B", 3],
      ["C", "A", -5],
      ["D", "C", 2],
      ["E", "B", -4],
    ] as const;
    expect(() => T.relHFrom({ form: "gap", rels })).toThrow(/같은/);
    expect(() =>
      T.relHFrom({
        form: "pair",
        rels: [
          ["A", "C", -4],
          ["B", "A", 6],
          ["D", "B", -3],
          ["E", "C", 5],
        ],
        ask: ["D", "E"],
      }),
    ).toThrow(/양수/);
  });
  it("M1-163 — 거리가 자연수가 아니면 막는다", () => {
    expect(() =>
      T.tripFrom({
        v1: 4,
        turn: { num: 1, den: 3 },
        stay1: 10,
        stay2: 20,
        v2: 6,
        v3: 4,
        total: 171,
      }),
    ).toThrow();
    expect(() =>
      T.tripFrom({
        v1: 7,
        turn: { km: 1 },
        stay1: 10,
        stay2: 20,
        v2: 6,
        v3: 4,
        total: 160,
      }),
    ).toThrow();
  });
  it("M1-165 — 남는 날이 없거나 · 남는 날에 함께 일하는 날이 없으면 막는다(핵심 실수가 갈리지 않는다)", () => {
    expect(() => T.cycleFrom({ wa: 3, ra: 1, wb: 4, rb: 2, N: 60 })).toThrow();
  });
  it("M1-154 — 식 밖의 소인수 · 핵심 실수가 정답과 같은 줄은 막는다", () => {
    expect(() => T.expFrom({ form: "mult", N: 72, ps: [3, 5] })).toThrow();
    // 90 · 소인수 2개 · 공약수 4개 — 핵심 실수가 정답과 같고, 소인수 개수 조건도 하는 일이 없다
    expect(() => T.expFrom({ form: "common", N: 90, k: 2, c: 4 })).toThrow(
      /으로도 맞는다|지워도/,
    );
    // 소인수 개수 조건을 지워도 답이 같으면 조건이 하는 일이 없다(검토 MID11a 가 — 150)
    expect(() => T.expFrom({ form: "common", N: 150, k: 2, c: 6 })).toThrow(
      /지워도/,
    );
    // 소인수의 이름만 다르고 지수의 짜임이 같으면 같은 문항(막는 흠 — 98 과 45)
    expect(T.expFrom({ form: "mult", N: 98, ps: [2, 3, 7] }).distinct).toEqual(
      T.expFrom({ form: "mult", N: 45, ps: [2, 3, 5] }).distinct,
    );
  });
  it("MID12a — 검토가 찾은 흠은 생성기가 막는다", () => {
    // 35 — 나중 농도 40 %
    expect(() =>
      T.saltFrom({ form: "evap", B: 400, w: 50, s: 100, k: 2 }),
    ).toThrow(/25%/);
    // 36 — 증발한 물과 넣은 소금이 같은 양
    expect(() =>
      T.saltFrom({ form: "evap", B: 500, w: 50, s: 50, k: 3 }),
    ).toThrow(/같다/);
    // 26 · 28 · 30 — 남은 날을 한 주기로 · 그대로 · 비율로 세어도 맞는다
    expect(() => T.cycleFrom({ wa: 6, ra: 2, wb: 4, rb: 2, N: 70 })).toThrow(
      /한 주기로/,
    );
    expect(() => T.cycleFrom({ wa: 3, ra: 1, wb: 4, rb: 2, N: 50 })).toThrow(
      /그대로|함께 일하는 날로/,
    );
    expect(() => T.cycleFrom({ wa: 2, ra: 1, wb: 3, rb: 2, N: 40 })).toThrow(
      /비율로/,
    );
    // 19 — 묻는 두 건물을 잇지 않는 관계
    expect(() =>
      T.relHFrom({
        form: "pair",
        rels: [
          ["B", "C", 8],
          ["D", "B", -5],
          ["A", "D", -4],
          ["E", "C", -2],
        ],
        ask: ["D", "E"],
      }),
    ).toThrow(/지워도/);
    // 8 — 큰 공이 더 가볍다
    expect(() =>
      T.scaleFrom({ form: "two", p: 4, q: 3, m: 8, n: 4, W: 150 }),
    ).toThrow(/무거워야/);
    // 84 — (−2)³ 을 양수로 보아도 세 번째 값이 같다
    const E = T.EX;
    expect(() =>
      T.mixFrom({
        form: "mid",
        xs: [
          E.decMulAdd("0.2", -5, 3),
          E.fracDivNeg(3, 4, 3, 8),
          E.subCubeDiv(2, 2, 8),
          E.negSq(2, 2),
          E.distrib(6, 2, 3),
        ],
      }),
    ).toThrow(/해도 맞는다/);
    // 61 · 62 · 65 — a<b 가 없으면 «b 를 약수로 봄» 이 같은 답(지금 생성기는 a<b 를 늘 단다)
    for (const b of ROOT_CATALOG.built().filter((x) => x.tag === "pairs"))
      expect(b.body.content).toContain("$a<b$일 때");
    // 56 = 57 · 58 = 59 — 이름을 바꾸거나 부호를 뒤집은 짝은 같은 문항
    type F2 = (a: number, b: number) => number;
    const q = (P: [F2, F2], qP: 2 | 4, Q: [F2, F2], tex: string) =>
      T.quadFrom({
        form: "odd",
        P,
        Ptex: tex,
        qP,
        pw: 0,
        Q,
        Qtex: tex,
        lines: [],
      }).distinct;
    // 옛 59 에 (a, b) → (−b, −a) 를 넣으면 58 — Q 의 x좌표만 부호가 반대
    expect(
      q(
        [(a) => a * a * a, (a, b) => b - a],
        4,
        [(a, b) => b - 2 * a, (a, b) => a * a * (b - a)],
        "옛59",
      ),
    ).toEqual(
      q(
        [(a, b) => a - b, (a, b) => a * a * b],
        4,
        [(a, b) => a - 2 * b, (a, b) => (a - b) * b * b],
        "58",
      ),
    );
    // 옛 57 의 a, b 를 바꾸면 56 — Q 의 두 좌표가 부호만 반대
    expect(
      q(
        [(a) => -a * a * a, (a, b) => a - b],
        2,
        [(a, b) => 2 * a - b, (a, b) => a * (b - a)],
        "옛57",
      ),
    ).toEqual(
      q(
        [(a, b) => a * a * b, (a, b) => a - b],
        4,
        [(a, b) => a - 2 * b, (a, b) => b * (b - a)],
        "56",
      ),
    );
  });
  it("M1-169 — 처음 농도가 자연수가 아니면 막는다", () => {
    expect(() =>
      T.saltFrom({ form: "add", B: 300, w: 60, s: 45, k: 2 }),
    ).toThrow(/자연수/);
  });
  it("M1-173 — 정육면체이거나 자른 횟수가 자연수가 아니면 막는다", () => {
    expect(() => T.cutFrom({ form: "expr", a: 4, b: 4, c: 4, m: 1 })).toThrow(
      /정육면체/,
    );
    expect(() => T.cutFrom({ form: "times", a: 4, b: 3, c: 6, k: 2 })).toThrow(
      /자연수/,
    );
  });
  it("M1-175 — 남는 수가 한 상자 몫 이상이거나 귤이 남지 않으면 막는다", () => {
    expect(() =>
      T.boxFrom({ form: "total", a: 4, b: 3, r: 5, s: 7, n: 10 }),
    ).toThrow(/어색/);
    expect(() =>
      T.boxFrom({ form: "link", a1: 3, r1: 4, a2: 5, m1: 6, d: 1, b: 5 }),
    ).toThrow(/남아야/);
  });
  it("M1-164 — 새 빠르기나 걸리는 시간이 자연수가 아니면 막는다", () => {
    expect(() =>
      T.invFrom({ form: "rate", p: 12, h: 1, m: 40, t: 70 }),
    ).toThrow(/자연수/);
    expect(() =>
      T.invFrom({ form: "mix", a: 3, b: 600, c: 20, d: 7, e: 1500 }),
    ).toThrow(/자연수/);
    // 한 대가 1분에 1쪽 — 지나치게 느리다(MID12a)
    expect(() =>
      T.invFrom({ form: "mix", a: 3, b: 60, c: 20, d: 5, e: 150 }),
    ).toThrow(/5쪽/);
  });
  it("M1-174 — 제1사분면 · 제3사분면이거나 Q 가 하나로 서지 않으면 막는다", () => {
    expect(() =>
      T.quadFrom({
        form: "odd",
        P: [(a, b) => a - b, (_a, b) => -b * b * b],
        Ptex: "a-b,\\,-b^{3}",
        qP: 1,
        pw: 1,
        Q: [(a, b) => b * (a - b), (a, b) => a - 3 * b],
        Qtex: "b(a-b),\\,a-3b",
        lines: [],
      }),
    ).toThrow(/제2/);
    expect(() =>
      T.quadFrom({
        form: "even",
        P: [(a, b) => a * a * b, (a, b) => a - b],
        Ptex: "a^{2}b,\\,a-b",
        qP: 4,
        pw: 0,
        Q: [(a) => a, (a, b) => b * (b - a)],
        Qtex: "a,\\,b(b-a)",
        lines: [],
      }),
    ).toThrow(/하나로/);
  });
  it("M1-167 — a-k 가 음수일 자리가 없으면 막는다", () => {
    expect(() => T.rootFrom({ form: "neg", k: 1, m: 2, p: 4 })).toThrow(/음수/);
  });
  it("M1-168 — 길이의 합이 기준과 꼭 같은 단계가 있으면 막는다(«넘는» 과 «이상» 이 갈린다)", () => {
    expect(() => T.turnFrom({ form: "first", a: 2, d: 2, L: 84 })).toThrow(
      /넘는/,
    );
  });
  it("M1-161 — 절댓값이 가장 큰 수가 둘이면 막는다", () => {
    expect(() =>
      T.extFrom({
        form: "frame",
        S: [
          [-4, 1],
          [-3, 1],
          [1, 2],
          [4, 1],
        ],
      }),
    ).toThrow(/둘이다/);
  });
  it("M1-170 — 값이 겹치거나 -a² 실수가 걸릴 식이 없으면 막는다", () => {
    const E = T.EX;
    expect(() =>
      T.mixFrom({
        form: "mid",
        xs: [
          E.negSq(2, 3),
          E.fracCubeDiv(1, 2, 16),
          E.decMulAdd("0.5", -6, 4),
          E.subCubeDiv(3, 2, 4),
          E.decMulAdd("0.5", -6, 4),
        ],
      }),
    ).toThrow(/겹친다/);
    expect(() =>
      T.mixFrom({
        form: "mid",
        xs: [
          E.distrib(12, 2, 3),
          E.fracCubeDiv(1, 2, 16),
          E.decMulAdd("0.5", -6, 4),
          E.subCubeDiv(3, 2, 4),
          E.fracDivNeg(2, 3, 1, 6),
        ],
      }),
    ).toThrow(/실수가 걸릴/);
  });
});
