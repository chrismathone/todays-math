/**
 * 16-1 기울기가 주어진 접선 — 원점 중심 (기본 · 객관식 · 그림 없음). 설계 §3 · 묶음 «기울기».
 *
 * 판단: 원 x² + y² = r² 에 접하고 기울기가 m 인 직선은 y = mx ± r√(m² + 1)(중심과 직선 사이의 거리 = r) → 발문이 고른 쪽
 * (y절편이 양수인 것 / 음수인 것) 하나.
 * 갈래: 기울기가 정수 / 분수. 3 : 4 : 5 닮음꼴의 기울기는 절반 아래(총괄 HC20116 지시 5) · y절편이 근호인 문항과 유리수인 문항이 섞인다.
 * 오답 꼴(첫 검토 1-1): 다른 쪽 접선 −x · 실수 a · 부호까지 다른 −a · 실수 b — 부호로 지워지는 보기가 없다. 실수의 차례는 r|m|(근호 안의 1 을 빠뜨림) ·
 * 오답(같은 기울기의 직선 — 기울기만 보고 지워지는 보기는 없다, 지시 3): 다른 쪽 접선(y절편의 부호가 반대) · 근호를 빠뜨려 r(m² + 1) ·
 * r 자리에 r² · √(m² + 1) 을 곱하지 않고 나눔 · y절편을 r 로. 보기가 수가 아니라 정답의 자리는 공용 코드가 문항 차례로 돌린다.
 * 같은 문항 열쇠: `slopeKey(r², |p|, |q|)` — 기울기의 부호를 바꾼 짝 · 역수(x 와 y 를 바꿈)는 같은 문항(16-3 · 16-4 · 16-8 과 함께).
 */
import { E, eq, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  is345,
  pick,
  rootText,
  scrub,
  slopeKey,
  slopeLine,
  slopeScaled,
  slopeText,
  span,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-slope-origin";
/** 갈래(0 정수 기울기 · 1 분수 기울기) · 묻는 쪽(0 y절편이 양수 · 1 음수) · 반지름의 제곱 · 기울기 p/q */
type Args = [br: number, ask: number, R: number, p: number, q: number];
const BRANCH = ["기울기가 정수", "기울기가 분수"] as const;
const ASK = ["양수", "음수"] as const;

const INT_SLOPES: [number, number][] = [1, -1, 2, -2, 3, -3].map((p) => [p, 1]);
const FRAC_SLOPES: [number, number][] = [
  [1, 2],
  [-1, 2],
  [1, 3],
  [-1, 3],
  [2, 3],
  [-2, 3],
  [3, 2],
  [-3, 2],
  [3, 4],
  [-3, 4],
  [4, 3],
  [-4, 3],
  [5, 12],
  [-5, 12],
  [1, 4],
  [-1, 4],
];

type Cand = { n: ReturnType<typeof surd>; why: string };
type Slip = { mag: (s: number) => ReturnType<typeof surd>; stem: string };
/**
 * 보기는 «정답 x · 다른 쪽 접선 −x · 실수 a · 부호까지 다른 −a · 실수 b» — 부호가 다른 보기가 둘이고 둘 다 짝이 있어 부호로는
 * 지워지지 않는다(첫 검토 1-1). 바른 부호의 세 보기(x, a, b) 가운데 정답의 크기 자리는 `rankOf` 가 문항마다 돌린다.
 * `stem` 은 «…았/었» 까지 — 바른 부호면 «다.», 부호까지 다르면 «고, 부호도 …».
 */
const solve = (...g: Args) => build(g, rankOf(...g));
/** 정답의 크기 자리를 `want` 로 두고 보기를 고른다(닿지 않으면 첫 짝) */
export function build(g: Args, want: number) {
  const [, ask, R, p, q] = g;
  const s = ask ? -1 : 1;
  const S = p * p + q * q;
  const answer = surd(s, q, R * S);
  const slips: Slip[] = [
    {
      mag: (t) => surd(t * Math.abs(p), q, R),
      stem: "$\\sqrt{m^{2}+1}$에서 $1$을 빠뜨려 $y$절편의 크기를 $r|m|$으로 놓았",
    },
    {
      mag: (t) => surd(t * S, q * q, R),
      stem: "근호를 빠뜨려 $y$절편의 크기를 $r(m^{2}+1)$로 놓았",
    },
    {
      mag: (t) => surd(t * R, q, S),
      stem: "반지름의 길이 $r$ 자리에 $r^{2}$을 넣었",
    },
    {
      mag: (t) => surd(t * q, S, R * S),
      stem: "$\\dfrac{|n|}{\\sqrt{m^{2}+1}}=r$에서 $\\sqrt{m^{2}+1}$을 곱하지 않고 나누었",
    },
    {
      mag: (t) => surd(t, 1, R),
      stem: "$y$절편의 크기를 반지름의 길이 $r$로 놓았",
    },
  ];
  const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;
  const found: { wrongs: Cand[]; rank: number }[] = [];
  for (let i = 0; i < slips.length; i++)
    for (let j = 0; j < slips.length; j++) {
      if (i === j) continue;
      const a = slips[i]!.mag(s);
      const b = slips[j]!.mag(s);
      const mags = [answer.value, a.value, b.value].map(Math.abs);
      if (
        near(mags[0]!, mags[1]!) ||
        near(mags[0]!, mags[2]!) ||
        near(mags[1]!, mags[2]!)
      )
        continue;
      const rank = mags.filter((m) => m < mags[0]! - 1e-9).length;
      const wrongs: Cand[] = [
        {
          n: surd(-s, q, R * S),
          why: `두 접선 가운데 $y$절편이 ${ASK[1 - ask]}인 것을 골랐다.`,
        },
        { n: a, why: `${slips[i]!.stem}다.` },
        {
          n: slips[i]!.mag(-s),
          why: `${slips[i]!.stem}고, $y$절편의 부호도 발문과 반대인 것을 골랐다.`,
        },
        { n: b, why: `${slips[j]!.stem}다.` },
      ];
      found.push({ wrongs, rank });
    }
  // 원하는 자리가 없으면 r|m| 을 먼저 쓰는 첫 짝
  const best = found.find((f) => f.rank === want) ?? found[0];
  return { answer, wrongs: best?.wrongs ?? [], rank: best?.rank ?? -1, S };
}

/** 바른 부호의 세 보기 가운데 정답이 설 크기 자리(0 가장 작음 · 1 가운데 · 2 가장 큼) — 문항마다 돌린다 */
const rankOf = (...g: Args) => (((g[2] + g[3] + g[4]) % 3) + 3) % 3;

/**
 * 부호 가드(첫 검토 1-1 · 총괄): 정답과 부호가 다른 보기가 하나뿐이거나, 부호가 다른 보기 가운데 크기가 같은 바른 부호의 짝이 없는
 * 것이 있으면 부호만 보고 정답이 남는다.
 */
export function signLeak(
  answer: number,
  wrongs: readonly number[],
): string | false {
  const s = Math.sign(answer);
  const all = [answer, ...wrongs];
  const flip = wrongs.filter((w) => Math.sign(w) === -s);
  if (flip.length < 2) return "부호가 다른 보기가 하나뿐";
  const paired = (w: number) =>
    all.some(
      (v) => Math.sign(v) === s && Math.abs(Math.abs(v) - Math.abs(w)) < 1e-9,
    );
  if (!flip.every(paired)) return "짝이 없는 부호 보기";
  return false;
}

function bad(...g: Args): string | false {
  const [br, ask, R, , q] = g;
  if (br !== (q === 1 ? 0 : 1)) return "갈래와 기울기가 맞지 않음";
  if (ask !== 0 && ask !== 1) return "묻는 쪽";
  if (R < 2) return "반지름이 1";
  if (usedBefore(0, 0, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.wrongs.length < 4) return "서로 다른 오답 넷이 없다";
  const leak = signLeak(
    s.answer.value,
    s.wrongs.map((w) => w.n.value),
  );
  if (leak) return leak;
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const radii = span(2, 30).filter((R) => !usedBefore(0, 0, R));
    const lane = (
      br: number,
      ask: number,
      slopes: [number, number][],
      tag: string,
      rational?: boolean,
    ) => {
      const list: Args[] = [];
      for (const R of radii)
        for (const [p, q] of slopes) {
          const g: Args = [br, ask, R, p, q];
          if (bad(...g)) continue;
          if (
            rational !== undefined &&
            solve(...g).answer.rational !== rational
          )
            continue;
          list.push(g);
        }
      return pick(list, `${KEY}:${tag}`, 40);
    };
    const frac345 = FRAC_SLOPES.filter(([p, q]) => is345(p, q));
    const fracRest = FRAC_SLOPES.filter(([p, q]) => !is345(p, q));
    // 갈래 · 묻는 쪽을 번갈아 · 분수 갈래는 3 : 4 : 5 를 셋째 자리마다만
    const lanes = [
      lane(0, 0, INT_SLOPES, "i0"),
      lane(1, 1, fracRest, "f1"),
      lane(0, 1, INT_SLOPES, "i1"),
      lane(1, 0, fracRest, "f0"),
      lane(0, 0, INT_SLOPES, "i0b", true),
      lane(1, 1, frac345, "t1"),
      lane(0, 1, INT_SLOPES, "i1b"),
      lane(1, 0, fracRest, "f0b", true),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const lineFor = (p: number, q: number, n: ReturnType<typeof surd>) =>
  slopeLine(p, q, n);

export const slopeTangent = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "기울기가 주어진 원의 접선",
  ability: "understanding",
  plan: "기울기가 m 인 직선을 y = mx + n 으로 두고, 중심 (0, 0) 과 직선 사이의 거리가 반지름과 같다는 식에서 n = ±r√(m² + 1) 을 구해 발문이 고른 쪽을 고른다.",
  why: "원의 접선은 중심과 직선 사이의 거리가 반지름과 같은 직선이다 — 기울기가 정해지면 y절편이 부호만 다른 두 값으로 정해진다.",
  concepts: [1],
  pre: [],
  bundle: "기울기",
  prompt: ASK.map(
    (w) =>
      `원 $x^{2}+y^{2}=@$에 접하고 기울기가 $@$인 직선 가운데 $y$절편이 ${w}인 것은?`,
  ),
  args: [],
  more: {
    domain:
      "반지름의 제곱 2 ~ 30(앞 차시가 쓴 원점 중심의 원은 뺀다) · 기울기는 ±1, ±2, ±3 또는 분모가 2 · 3 · 4 · 12 인 분수",
    when: "오답 넷(설명대로 끝까지 셈한 y절편)이 서로 다르고 정답과도 다르다. 오답의 기울기는 정답과 같다.",
    branch: BRANCH.join(" / "),
    load: "점과 직선 사이의 거리 · 기울기가 주어진 접선의 방정식 · 근호의 계산",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => [
      slopeKey(a[2], a[3], a[4]),
      slopeScaled(KEY, a[2], a[3], a[4]),
    ],
    count: 8,
    audit(...a) {
      const [, ask, R, p, q] = a;
      const got = byText(ask, String(R), slopeText(p, q));
      if (got.line !== lineFor(p, q, solve(...a).answer))
        return "인쇄된 수로 다시 구한 접선이 정답과 다르다";
      return false;
    },
    // 묶음의 바탕(√(m² + 1) 을 곱함)을 빼면 나눈 값
    drop: (...a) => {
      const [, , , p, q] = a;
      const w = solve(...a).wrongs.find((x) => x.why.includes("나누었"));
      return `$${lineFor(p, q, (w ?? solve(...a).wrongs[1]!).n)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, R, p, q] = g;
    const s = solve(...g);
    const wrong: Wrong[] = s.wrongs.map((w) => [
      `$${lineFor(p, q, w.n)}$`,
      w.why,
    ]);
    const m = slopeText(p, q);
    const r = rootText(R);
    const m2 = q === 1 ? `${p * p}` : `\\dfrac{${p * p}}{${q * q}}`;
    const root = surd(1, q, s.S).text;
    const c = surd(1, q, R * s.S).text;
    const mx = slopeText(p, q, true);
    return scrub({
      branch: BRANCH[br]!,
      form: ask,
      slots: [String(R), m],
      answer: `$${lineFor(p, q, s.answer)}$`,
      wrong,
      steps: [
        `원 $x^{2}+y^{2}=${R}$의 중심은 원점이고 반지름의 길이는 $r=${r}$이다.`,
        `기울기 $m=${m}$인 직선을 $y=${mx}x+n$이라 하면, 원에 접할 때 중심 $(0, 0)$과 이 직선 사이의 거리가 $r$이므로 $\\dfrac{|n|}{\\sqrt{m^{2}+1}}=r$, 곧 $n=\\pm r\\sqrt{m^{2}+1}$이다.`,
        `$m^{2}+1=${m2}+1$이므로 $\\sqrt{m^{2}+1}=${root}$이고, $r\\sqrt{m^{2}+1}=${r}\\times ${root}=${c}$이다. 곧 $n=${c}$ 또는 $n=-${c}$이다.`,
        `따라서 $y$절편이 ${ASK[ask]}인 접선은 $${lineFor(p, q, s.answer)}$이다.`,
      ],
    });
  },
  check([R0, m0], form) {
    const got = byText(form, String(R0), String(m0));
    // 사실: 반지름의 길이 · y절편의 크기
    return res(`$${got.line}$`, [eq("r", E(got.r)), E(got.c)]);
  },
});

/** 인쇄된 반지름의 제곱과 기울기로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, R0: string, m0: string) {
  const R = Number(R0.trim());
  need(Number.isInteger(R) && R > 0, "반지름의 제곱을 읽을 수 없습니다.");
  const t = m0.trim();
  const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
  const i = /^-?\d+$/.exec(t);
  need(!!f || !!i, "기울기를 읽을 수 없습니다.");
  const [p, q] = f
    ? [(f[1] ? -1 : 1) * Number(f[2]), Number(f[3])]
    : [Number(t), 1];
  const S = p * p + q * q;
  const n = surd(ask ? -1 : 1, q, R * S);
  return {
    line: slopeLine(p, q, n),
    r: rootText(R),
    c: surd(1, q, R * S).text,
  };
}
