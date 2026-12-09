/**
 * 수학 없이 푸는 풀이기 — 보기 모양만으로 정답이 새지 않는가(세 검토자 합의 2026-11-26 · 원장님 «해야지. 꼼꼼하게»).
 *
 * 학생이 계산을 하나도 안 하고 쓸 수 있는 규칙들을 문항 꼴마다 돌려, 그 규칙의 기대 정답률이
 * 찍기(25%)보다 많이 높으면 실패로 한다. 규칙이 고를 후보가 여럿이면 그중 무작위로 고른다고 본다.
 *   · 겹침 — 다른 보기들과 낱말이 가장 많이 겹치는 보기(정답에서 한 곳씩만 바꾼 오답이면 정답이 가운데에 모인다)
 *   · 같은 식 · 같은 한 일 — 보기 사이에서 가장 자주 나오는 식 · 한 일
 *   · 홀로 다른 단위 — 단위가 하나만 다른 보기를 지운다
 *   · 크기 자리 — 늘 같은 크기 순서 자리(가장 작은 · 둘째 …)를 고른다
 *   · 외운 틀 — 앞 문항들에서 정답이었던 글의 틀(수식 · 숫자를 뺀 것)과 같은 보기를 고른다
 *   · 앞뒤가 맞는 보기 — «같은 두 값인데 해가 아니에요» 같은 보기를 지운다(해의 뜻)
 * 문턱은 0.375(찍기의 1.5배). 한 꼴에 표본 수백 개라 우연한 흔들림은 0.03 안팎이다.
 */
import { describe, expect, it } from "vitest";
import {
  buildAnswerItem,
  buildGuidedItem,
  buildWhyItem,
  type Tier,
} from "@/lib/stepwise/generate";
import {
  buildDistributeValueItem,
  buildMoveMeaningItem,
  buildSubstituteItem,
} from "@/lib/stepwise/concept";
import { buildWordItem, WORD_KINDS } from "@/lib/stepwise/word";
import { formKey } from "@/lib/stepwise/equation";

const LIMIT = 0.375;
/**
 * 두 규칙을 잇는 결합 규칙(음수 표지로 거른 뒤 길이)은 0.5 까지 — 보기를 «두 갈래의 네 조합»으로 지으면 한 갈래가
 * 눈에 보이는 모양(음수 표지)과 겹칠 때 그 갈래만으로 둘이 남는 것은 피할 수 없다. 끝까지 맞히면(그 이상) 실패.
 */
const COMBINED_LIMIT = 0.5;
const TIERS: Tier[] = [1, 2, 3, 4];
const N = 150;
const SEEDS = Array.from({ length: N }, (_, i) => i * 7919 + 13);

interface Q {
  /** 보기 글(수식 포함). */
  texts: string[];
  answer: number;
  /** 다음 줄 물음 — 보기의 식 열쇠 · 한 일. */
  forms?: string[];
  acts?: string[];
  /** 수로 된 보기의 값(크기 자리 규칙). */
  values?: number[];
}

const hit = (cands: number[], ans: number) =>
  cands.includes(ans) ? 1 / cands.length : 0;
const argmax = (scores: number[]) => {
  const top = Math.max(...scores);
  return scores.flatMap((s, i) => (s === top ? [i] : []));
};
const count = <T>(xs: T[]) => {
  const c = new Map<T, number>();
  for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1);
  return c;
};
/** 낱말 + 붙은 두 낱말 — «11 − x» 와 «x − 11» 은 낱말은 같아도 눈에는 다르다. */
const tokens = (t: string) => {
  const w = t
    .replace(/\$/g, " ")
    .split(/[\s,·:()]+/)
    .filter(Boolean);
  return new Set([...w, ...w.slice(1).map((x, i) => `${w[i]}_${x}`)]);
};
/** 눈에 보이는 길이 — 수식 명령 · 빈칸 · 괄호 기호를 뺀 글자 수. */
const visLen = (t: string) =>
  t.replace(/\\[a-z]+/g, "").replace(/[\s${}]/g, "").length;
const FEATURES: ((t: string) => boolean)[] = [
  (t) => /(^|[^\w])-|−/.test(t.replace(/\$/g, "")),
  (t) => /\\frac|\//.test(t),
  (t) => /\(/.test(t),
];
/** 수식 · 숫자를 뺀 글의 틀 — 수식에 x가 있는지는 남긴다(«양변에서 □x를 뺀다» 와 «양변에서 □를 뺀다»는 다르게 보인다). */
const template = (t: string) =>
  t
    .replace(/\$[^$]*\$/g, (m) => (m.includes("x") ? "□x" : "□"))
    // 수 뒤 조사는 그 수의 받침을 따른다(«7로» · «6으로») — 사람이 쓸 단서가 아니라 수의 분포가 남긴 흔적이라 한 꼴로
    .replace(/□(x?)(을|를)/g, "□$1를")
    .replace(/□(x?)(으로|로)/g, "□$1로")
    .replace(/□(x?)(이|가)(?![가-힣])/g, "□$1가")
    .replace(/□(x?)(은|는)/g, "□$1는")
    .replace(/□(x?)(과|와)/g, "□$1와")
    .replace(/\d+/g, "#")
    .trim();

function overlapScores(q: Q) {
  const ts = q.texts.map(tokens);
  return ts.map((a, i) =>
    ts.reduce(
      (s, b, j) => s + (i === j ? 0 : [...a].filter((x) => b.has(x)).length),
      0,
    ),
  );
}
function overlap(q: Q) {
  return hit(argmax(overlapScores(q)), q.answer);
}
/** 거꾸로 — 다른 보기들과 가장 덜 겹치는 보기(정답을 «튀는 보기»로 만들어도 샌다). */
function leastOverlap(q: Q) {
  return hit(argmax(overlapScores(q).map((v) => -v)), q.answer);
}
function sameFormAndAct(q: Q) {
  if (!q.forms || !q.acts) return 0;
  const fc = count(q.forms);
  const ac = count(q.acts);
  const sc = q.forms.map((f, i) => fc.get(f)! * 10 + ac.get(q.acts![i]!)!);
  return hit(argmax(sc), q.answer);
}
function actOnly(q: Q) {
  if (!q.acts) return 0;
  const ac = count(q.acts);
  return hit(argmax(q.acts.map((a) => ac.get(a)!)), q.answer);
}
function oddUnit(q: Q) {
  // 수 뒤의 단위(«$12$개» · «$300$원»)만 — 문장 끝의 동사는 단위가 아니다
  const units = q.texts.map(
    (t) => (t.match(/\$([가-힣a-zA-Z]+)$/) ?? ["", ""])[1]!,
  );
  const uc = count(units);
  if (uc.size < 2) return hit([0, 1, 2, 3], q.answer);
  const keep = units.flatMap((u, i) => (uc.get(u)! > 1 ? [i] : []));
  return hit(keep.length ? keep : [0, 1, 2, 3], q.answer);
}
/** 크기 자리 — 학생이 «늘 k번째로 작은 것»을 고르는 규칙 가운데 가장 잘 맞는 것. */
function rankRules(qs: Q[]): number {
  const withV = qs.filter((q) => q.values && q.values.length === 4);
  if (withV.length === 0) return 0;
  let best = 0;
  for (let k = 0; k < 4; k++) {
    let s = 0;
    for (const q of withV) {
      const v = q.values!;
      const sorted = [...v].sort((a, b) => a - b);
      const cands = v.flatMap((x, i) => (x === sorted[k] ? [i] : []));
      s += hit(cands, q.answer);
    }
    best = Math.max(best, s / withV.length);
  }
  return best;
}
/** 외운 틀 — 앞 절반에서 정답이었던 틀을 세어, 뒤 절반에서 그 틀과 같은 보기를 고른다. */
function memorized(qs: Q[]): number {
  const half = Math.floor(qs.length / 2);
  const seen = count(
    qs.slice(0, half).map((q) => template(q.texts[q.answer]!)),
  );
  const test = qs.slice(half);
  let s = 0;
  for (const q of test)
    s += hit(argmax(q.texts.map((t) => seen.get(template(t)) ?? 0)), q.answer);
  return s / test.length;
}

/** 하나만 다른 모양 — 음수 표지 · 분수 · 괄호가 넷 중 하나에만 있거나 하나에만 없으면 그것을 고른다. */
function loner(q: Q) {
  let best = 0;
  for (const f of FEATURES) {
    const v = q.texts.map(f);
    const yes = v.flatMap((x, i) => (x ? [i] : []));
    const no = v.flatMap((x, i) => (x ? [] : [i]));
    if (yes.length === 1) best = Math.max(best, hit(yes, q.answer));
    if (no.length === 1) best = Math.max(best, hit(no, q.answer));
  }
  return best;
}
/** 늘 가장 짧은 · 가장 긴 보기를 고르는 규칙 가운데 더 잘 맞는 것(문항 꼴 전체에서). */
function lengthRules(qs: Q[]) {
  const rate = (sign: 1 | -1) =>
    qs.reduce(
      (s, q) => s + hit(argmax(q.texts.map((t) => sign * visLen(t))), q.answer),
      0,
    ) / qs.length;
  return Math.max(rate(1), rate(-1));
}
/** 외운 틀(조건부) — 보기 틀의 묶음마다 정답이었던 틀을 외워 둔다(«곱한다가 보이면 나눈다» 같은 규칙). */
function memorizedBySet(qs: Q[]): number {
  const half = Math.floor(qs.length / 2);
  const key = (q: Q) => [...new Set(q.texts.map(template))].sort().join(" | ");
  const seen = new Map<string, Map<string, number>>();
  for (const q of qs.slice(0, half)) {
    const m = seen.get(key(q)) ?? new Map<string, number>();
    const t = template(q.texts[q.answer]!);
    m.set(t, (m.get(t) ?? 0) + 1);
    seen.set(key(q), m);
  }
  const test = qs.slice(half);
  let s = 0;
  for (const q of test) {
    const m = seen.get(key(q));
    s += hit(argmax(q.texts.map((t) => m?.get(template(t)) ?? 0)), q.answer);
  }
  return s / test.length;
}

/** 보기의 마지막 정수(식이면 오른쪽 값 · 수면 그 값). */
const lastInt = (t: string) => {
  const m = [...t.replace(/\$/g, " ").matchAll(/-?\d+/g)];
  return m.length ? Number(m[m.length - 1]![0]) : NaN;
};
/** 이웃한 수 — 보기의 값이 이웃(±1 · ±10)을 가진 것, 그중 양쪽 이웃을 다 가진 «가운데»를 먼저 고른다(검토 2026-11-27 2차: 96.9%). */
function neighbors(q: Q) {
  const v = q.texts.map(lastInt);
  if (v.some((x) => Number.isNaN(x))) return 0;
  let best = 0;
  for (const step of [1, 10]) {
    const has = (x: number, d: number) => v.includes(x + d);
    const mid = v.flatMap((x, i) => (has(x, step) && has(x, -step) ? [i] : []));
    const any = v.flatMap((x, i) => (has(x, step) || has(x, -step) ? [i] : []));
    const pickSet = mid.length ? mid : any;
    if (pickSet.length) best = Math.max(best, hit(pickSet, q.answer));
  }
  return best;
}
/** 반복 — 같은 수가 두 번 나온 보기들(«28 · 28»)에서 나온 수들로만 이루어진, 서로 다른 두 수의 보기(분배 값 2차: 1,200/1,200). */
function repeats(q: Q) {
  const nums = q.texts.map((t) =>
    [...t.matchAll(/\$(-?\d+)\$/g)].map((m) => m[1]!),
  );
  if (nums.some((n) => n.length !== 2)) return 0;
  const doubled = new Set(nums.filter((n) => n[0] === n[1]).map((n) => n[0]!));
  const c = nums.flatMap((n, i) =>
    n[0] !== n[1] && doubled.has(n[0]!) && doubled.has(n[1]!) ? [i] : [],
  );
  return c.length ? hit(c, q.answer) : 0;
}
/** 결합 — 음수 표지가 있는/없는 보기 안에서 가장 짧은/긴 보기(추격 분배 2차: 600/600). */
function signThenLength(qs: Q[]) {
  let best = 0;
  for (const wantMinus of [true, false])
    for (const sign of [1, -1]) {
      let s = 0;
      for (const q of qs) {
        const idx = q.texts.flatMap((t, i) =>
          FEATURES[0]!(t) === wantMinus ? [i] : [],
        );
        const pool = idx.length ? idx : q.texts.map((_, i) => i);
        const top = Math.max(...pool.map((i) => sign * visLen(q.texts[i]!)));
        s += hit(
          pool.filter((i) => sign * visLen(q.texts[i]!) === top),
          q.answer,
        );
      }
      best = Math.max(best, s / qs.length);
    }
  return best;
}

function measure(qs: Q[]) {
  const mean = (f: (q: Q) => number) =>
    qs.reduce((s, q) => s + f(q), 0) / qs.length;
  return {
    n: qs.length,
    overlap: mean(overlap),
    leastOverlap: mean(leastOverlap),
    sameFormAndAct: mean(sameFormAndAct),
    actOnly: mean(actOnly),
    oddUnit: mean(oddUnit),
    rank: rankRules(qs),
    memorized: memorized(qs),
    memorizedBySet: memorizedBySet(qs),
    loner: mean(loner),
    length: lengthRules(qs),
    neighbors: mean(neighbors),
    repeats: mean(repeats),
    signThenLength: signThenLength(qs),
  };
}

function leaks(
  label: string,
  qs: Q[],
  skip: string[] = [],
  limit = LIMIT,
): string[] {
  const m = measure(qs);
  return Object.entries(m)
    .filter(
      ([k, v]) =>
        k !== "n" &&
        !skip.includes(k) &&
        v > (k === "signThenLength" ? Math.max(limit, COMBINED_LIMIT) : limit),
    )
    .map(([k, v]) => `${label} ${k} ${v.toFixed(3)} (n=${m.n})`);
}
const expectNoLeak = (label: string, qs: Q[], skip: string[] = []) =>
  expect(leaks(label, qs, skip)).toEqual([]);

const numeric = (t: string) => {
  const s = t.match(/^\$?(-?\d+(?:\.\d+)?)\$?[가-힣a-z]*$/);
  return s ? Number(s[1]) : NaN;
};

describe("no answer leaks without math (expected accuracy ≤ 0.375; guessing is 0.25)", () => {
  it("next-line steps", () => {
    const byKind = new Map<string, Q[]>();
    for (const tier of TIERS)
      for (const seed of SEEDS)
        for (const st of buildGuidedItem(tier, seed, new Set()).steps) {
          if (st.autoFilled || st.choices.length < 4 || st.ask !== "next")
            continue;
          const qs = byKind.get(st.kind) ?? [];
          // 화면과 같은 글 — 한 일이 넷 다 같으면 화면은 식만 보인다
          const shared = st.choices.every((c) => c.act === st.choices[0]!.act);
          qs.push({
            texts: st.choices.map((c) =>
              shared ? c.latex : `${c.act} ${c.latex}`,
            ),
            answer: st.answerIndex,
            forms: st.choices.map((c) => formKey(c.eq)),
            acts: st.choices.map((c) => c.act),
          });
          byKind.set(st.kind, qs);
        }
    // x항 옮기기의 «외운 틀»은 «오른쪽에 x가 남은 줄은 늘 틀리다»를 안 것 — 이 단계가 가르치는 바로 그 일이다.
    expect(
      [...byKind].flatMap(([kind, qs]) =>
        leaks(`next:${kind}`, qs, kind === "moveX" ? ["memorized"] : []),
      ),
    ).toEqual([]);
  });

  it("reason (why) steps for brackets — options are parallel, no lone keyword", () => {
    const qs: Q[] = [];
    for (const tier of TIERS)
      for (const seed of SEEDS)
        for (const st of buildGuidedItem(tier, seed, new Set()).steps)
          if (st.ask === "why" && !st.autoFilled)
            qs.push({
              texts: st.choices.map((c) => c.act),
              answer: st.answerIndex,
            });
    expect(qs.length).toBeGreaterThan(100);
    // 바른 까닭은 늘 «… 모든 항에 곱하면»(분배법칙 그 자체)이라 외운 틀로 맞힌다 — 막을 수 없는 단서다.
    // 그래서 이 물음은 기록만 남기고 개념 확인 · 자동 채움의 증거로 쓰지 않는다(round.ts REASON_FORM — 검토 2026-11-27).
    // 나머지 규칙(겹침 · 길이 · 모양)은 막는다 — 보기 넷의 글 길이를 맞췄다.
    expectNoLeak("why", qs, ["memorized", "memorizedBySet"]);
  });

  it("what-was-done items", () => {
    const qs: Q[] = [];
    for (const tier of [2, 3, 4] as Tier[])
      for (const seed of SEEDS) {
        const it = buildWhyItem(tier, seed);
        qs.push({
          texts: it.choices.map((c) => c.text),
          answer: it.answerIndex,
        });
      }
    // 외운 틀 · 길이 — «한쪽만»이 늘 틀리다는 것은 등식의 성질 그 자체이고(«양변»을 아는 학생은 넷에서 둘로 줄인다),
    // 한쪽만 하는 말이 한 글자 길다. 그 둘에서 반(0.5) 남짓 — 2단계 문제는 «더한다»가 나올 수 없어 조금 기운다 — 이라 0.55 로 본다.
    // 바른 일이 뺀다 · 더한다 · 나눈다로 고르게 나뉘는지는 따로 본다.
    expectNoLeak("whatWasDone", qs, [
      "memorized",
      "memorizedBySet",
      "length",
      "signThenLength",
    ]);
    // 단계마다 따로도 — 2단계만 보면 «더한다»가 정답일 수 없었다(검토 2026-11-27 2차: 62%)
    // 단계마다 400 문항 — 외운 틀은 묶음마다 배우므로 표본이 작으면 흔들린다.
    // 문턱 0.6: «양변»을 아는 몫 0.5 에, 4단계 문제의 오른쪽 x 계수가 4번에 3번은 양수(«…x를 뺀다»가 더 자주 정답)라 기운 몫.
    const many = Array.from({ length: 400 }, (_, i) => i * 7919 + 13);
    for (const tier of [2, 3, 4] as Tier[]) {
      const sub = many.map((seed) => {
        const it = buildWhyItem(tier, seed);
        return { texts: it.choices.map((c) => c.text), answer: it.answerIndex };
      });
      expect(
        leaks(`whatWasDone:t${tier}`, sub, [], 0.6).filter((x) =>
          /memorized|length|signThenLength/.test(x),
        ),
      ).toEqual([]);
      expectNoLeak(`whatWasDone:t${tier}`, sub, [
        "memorized",
        "memorizedBySet",
        "length",
        "signThenLength",
      ]);
    }
    expect(
      leaks("whatWasDone", qs, [], 0.55).filter((x) =>
        /memorized|length|signThenLength/.test(x),
      ),
    ).toEqual([]);
    const verbs = qs.map((q) => q.texts[q.answer]!.split(" ").pop());
    for (const v of ["뺀다", "더한다", "나눈다"]) {
      const share = verbs.filter((x) => x === v).length / verbs.length;
      // 2단계 문제는 항이 모두 양수라 «더한다»가 나올 수 없다 — 그래서 아래 문턱이 조금 낮다
      expect(share).toBeGreaterThan(0.15);
      expect(share).toBeLessThan(0.5);
    }
  });

  it("answer items — no size-rank cue, no lone fraction", () => {
    const qs: Q[] = [];
    for (const tier of [3, 4] as Tier[])
      for (const seed of SEEDS) {
        const it = buildAnswerItem(tier, seed);
        qs.push({
          texts: it.choices.map((c) => c.latex),
          answer: it.answerIndex,
          values: it.choices.map((c) => c.value.n / c.value.d),
        });
        expect(it.choices.every((c) => c.value.d === 1)).toBe(true);
      }
    expectNoLeak("answer", qs);
  });

  it("concept items", () => {
    const sub: Q[] = [];
    const mv: Q[] = [];
    const dv: Q[] = [];
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const a = buildSubstituteItem(tier, seed);
        sub.push({
          texts: a.choices.map((c) => c.text),
          answer: a.answerIndex,
        });
        const b = buildMoveMeaningItem(tier, seed);
        mv.push({ texts: b.choices.map((c) => c.text), answer: b.answerIndex });
      }
    for (const seed of SEEDS)
      for (const signed of [false, true]) {
        const c = buildDistributeValueItem(seed, signed);
        dv.push({ texts: c.choices.map((x) => x.text), answer: c.answerIndex });
      }
    expect([
      ...leaks("substitute", sub),
      ...leaks("moveMeaning", mv),
      // 겹침 규칙은 «값이 다른 쌍을 고른다» — 두 식의 값이 다르다는 것이 이 문항이 가르치는 개념이다.
      // 그 뒤 (가, 나)의 순서는 계산해야 가른다(아래 «가 · 나 순서» 시험).
      ...leaks("distributeValue", dv, ["overlap"]),
    ]).toEqual([]);
  });

  it("substitute options are internally consistent and the verdicts are balanced", () => {
    for (const tier of TIERS)
      for (const seed of SEEDS) {
        const it = buildSubstituteItem(tier, seed);
        const parsed = it.choices.map((c) => {
          const m = c.text.match(
            /왼쪽 \$(.+?)\$ · 오른쪽 \$(.+?)\$ · (해예요|해가 아니에요)/,
          )!;
          return { l: m[1], r: m[2], yes: m[3] === "해예요" };
        });
        for (const p of parsed) expect(p.l === p.r).toBe(p.yes);
        expect(parsed.filter((p) => p.yes).length).toBe(2);
      }
  });

  it("distributive-value items — «the bracket one is bigger when the inside adds» does not settle it", () => {
    // 검토 2026-11-27: 값이 다른 보기 가운데 «괄호 안이 +면 괄호 쪽이 큰 보기»를 고르면 1,200/1,200 맞혔다
    let s = 0;
    let n = 0;
    for (const seed of SEEDS)
      for (const signed of [false, true]) {
        const it = buildDistributeValueItem(seed, signed);
        const bi = it.source.findIndex((x) => x.includes("("));
        const plus = /\(x \+/.test(it.source[bi]!);
        const vals = it.choices.map((c) =>
          [...c.text.matchAll(/\$(-?\d+)\$/g)].map((m) => Number(m[1])),
        );
        const cands = vals.flatMap((v, i) =>
          v[0] !== v[1] && v[bi]! > v[1 - bi]! === plus ? [i] : [],
        );
        s += cands.includes(it.answerIndex) ? 1 / cands.length : 0;
        n++;
      }
    expect(s / n).toBeLessThanOrEqual(0.55);
  });

  it("distributive-value items — which expression is first is not a cue", () => {
    let bracketFirst = 0;
    for (const seed of SEEDS)
      for (const signed of [false, true]) {
        const it = buildDistributeValueItem(seed, signed);
        if (it.source[0]!.includes("(")) bracketFirst++;
      }
    const share = bracketFirst / (SEEDS.length * 2);
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.65);
  });

  it("word-problem stages", () => {
    const by = new Map<string, Q[]>();
    for (const kind of WORD_KINDS)
      for (const seed of SEEDS) {
        const it = buildWordItem(kind, seed, new Set());
        for (const g of it.stages) {
          if (g.stage === "solve") {
            const st = g.step;
            if (st.autoFilled || st.choices.length < 4) continue;
            const key = `${kind}:solve:${st.kind}:${st.ask}`;
            const qs = by.get(key) ?? [];
            const shared = st.choices.every(
              (c) => c.act === st.choices[0]!.act,
            );
            qs.push({
              texts: st.choices.map((c) =>
                st.ask === "why"
                  ? c.act
                  : shared
                    ? c.latex
                    : `${c.act} ${c.latex}`,
              ),
              answer: st.answerIndex,
            });
            by.set(key, qs);
            continue;
          }
          const key = `${kind}:${g.stage}`;
          const qs = by.get(key) ?? [];
          const vals = g.choices.map((c) => numeric(c.text));
          qs.push({
            texts: g.choices.map((c) => c.text),
            answer: g.answerIndex,
            values: vals.every((v) => !Number.isNaN(v)) ? vals : undefined,
          });
          by.set(key, qs);
        }
      }
    // 나이 ① 의 «덜 겹치는 보기»는 «빼기가 없는 보기» — «아버지가 더 많다 → 더한다»가 이 단계가 묻는 바로 그 판단이다.
    // (빼기 보기 둘은 «−» 를 함께 가져 서로 더 겹친다. 두 «+» 보기 가운데서는 k 년을 더했나를 봐야 가른다.)
    const skip: Record<string, string[]> = {
      "age:represent": ["leastOverlap"],
    };
    // 식 풀기 단계도 같은 문턱 — 처음에는 유형마다 문장 틀이 하나라 0.5 로 두었으나(Codex 2차: 공개 기준으로 부적절)
    // 계산 실수 오답 · 금액 값의 대소 · 나이 식의 좌우를 섞어 0.375 안으로 넣었다. 까닭 고르기는 위와 같은 까닭으로 외운 틀을 뺀다.
    expect(
      [...by].flatMap(([key, qs]) =>
        leaks(key, qs, [
          ...(skip[key] ?? []),
          ...(key.endsWith(":why") ? ["memorized", "memorizedBySet"] : []),
        ]),
      ),
    ).toEqual([]);
  });
});
