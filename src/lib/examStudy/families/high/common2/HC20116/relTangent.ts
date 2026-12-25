/**
 * 16-3 평행 · 수직 조건으로 정한 접선 — 원점 중심 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «기울기».
 *
 * 판단: 주어진 직선 ax + by = 0 의 기울기 −a/b → 평행이면 같은 기울기, 수직이면 기울기의 곱이 −1 → 원 x² + y² = r² 에 접하는
 * 기울기 m 의 직선 y = mx ± r√(m² + 1) → 발문이 고른 쪽(y절편이 큰 것 / 작은 것)의 x절편. 원점 중심이면 y절편은 |m| 으로만
 * 정해지므로 기울기의 부호를 틀려도 y절편은 맞는다 — x절편을 물어 그 실수를 거른다(첫 검토 2-2).
 * 갈래: 평행 / 수직. 묻는 쪽(큰 것 · 작은 것)은 반씩(총괄 HC20116 지시 4 — 한쪽 부호만 구해도 늘 맞는 물음을 막는다).
 * 주어진 직선은 원점을 지난다(상수항이 답에 쓰이지 않는 수가 되지 않게). |m| = 1 은 뺀다(평행 · 수직을 바꿔도 답이 같다).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 평행 · 수직을 바꿈 · 기울기의 부호를 틀림 · r 자리에 r² · 근호를 빠뜨려 r(m² + 1) ·
 * √(m² + 1) 로 나눔 · 다른 쪽 접선 · y절편을 답으로.
 * 같은 문항 열쇠: `slopeKey(r², |p|, |q|)` — 16-1 · 16-4 · 16-8 과 함께.
 */
import { E, eq, need, res } from "../../check";
import { spec } from "../../spec";
import {
  is345,
  lineOf,
  pick,
  readLine,
  rootText,
  scrub,
  slopeKey,
  slopeScaled,
  slopeLine,
  slopeText,
  span,
  surd,
  usedBefore,
  gcd2,
} from "./kit";

const KEY = "circle-tangent-parallel-perp-origin";
/** 관계(0 평행 · 1 수직) · 묻는 쪽(0 y절편이 큰 것 · 1 작은 것) · 반지름의 제곱 · 주어진 직선 ax + by = 0 */
type Args = [rel: number, ask: number, R: number, a: number, b: number];
const REL = ["평행", "수직"] as const;
const ASK = ["큰", "작은"] as const;

/** 접선의 기울기 p/q (q > 0) */
function slopeOf(rel: number, a: number, b: number): [number, number] {
  // 주어진 직선의 기울기 −a/b · 수직이면 b/a
  let [p, q] = rel ? [b, a] : [-a, b];
  if (q < 0) [p, q] = [-p, -q];
  return [p, q];
}

/** 기울기 p/q 이고 y절편이 n(값)인 직선의 x절편 −nq/p */
const xCut = (n: number, p: number, q: number) => (-n * q) / p;

function solve(...g: Args) {
  const [rel, ask, R, a, b] = g;
  const s = ask ? -1 : 1;
  const [p, q] = slopeOf(rel, a, b);
  const S = p * p + q * q;
  const yCut = surd(s, q, R * S);
  // x절편 = −(s r√S / q)·q/p = −s r√S / p
  const answer = surd(-s, p, R * S);
  const [p2, q2] = slopeOf(1 - rel, a, b);
  const slips = {
    rel: xCut(surd(s, q2, R * (p2 * p2 + q2 * q2)).value, p2, q2),
    // 기울기의 부호를 틀림(수직이면 −1 을 곱하지 않음 · 평행이면 주어진 기울기의 부호를 바꿈) — 첫 검토 2-2
    sign: xCut(yCut.value, -p, q),
    square: xCut(surd(s * R, q, S).value, p, q),
    noRoot: xCut(surd(s * S, q * q, R).value, p, q),
    divide: xCut(surd(s * q, S, R * S).value, p, q),
    other: -answer.value,
    // 물음을 y절편으로 읽음
    yCut: yCut.value,
  };
  return { p, q, S, answer, yCut, slips };
}

function bad(...g: Args): string | false {
  const [rel, ask, R, a, b] = g;
  if (rel !== 0 && rel !== 1) return "관계";
  if (ask !== 0 && ask !== 1) return "묻는 쪽";
  if (a <= 0 || b === 0) return "주어진 직선의 꼴";
  if (gcd2(a, Math.abs(b)) !== 1) return "계수가 약분됨";
  if (a === Math.abs(b)) return "기울기가 ±1";
  if (R < 2 || usedBefore(0, 0, R)) return "앞 차시의 원";
  const s = solve(...g);
  // 접점이 정수인 점이면 원 위의 점에서의 접선 · 넓이 유형과 같은 접선이 된다(첫 검토 2-3 — 원 13 과 점 (3, 2))
  const sq = (n: number) =>
    Number.isInteger(n) && Number.isInteger(Math.sqrt(n));
  if (sq((R * s.p * s.p) / s.S) && sq((R * s.q * s.q) / s.S))
    return "접점이 정수인 점";
  for (const [k, v] of Object.entries(s.slips))
    if (Math.abs(v - s.answer.value) < 1e-9)
      return `실수(${k})의 값이 정답과 같다`;
  if (s.answer.rational) {
    const v = Math.abs(s.answer.value);
    if ([R, a, Math.abs(b)].includes(v)) return "답이 발문의 수와 같다";
  }
  if (Math.abs(s.answer.value) > 40) return "답이 큼";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const radii = span(2, 30).filter((R) => !usedBefore(0, 0, R));
    const pairs: [number, number][] = [];
    for (const a of span(1, 4))
      for (const b of span(-4, 4)) if (b !== 0) pairs.push([a, b]);
    const lane = (
      rel: number,
      ask: number,
      tag: string,
      want: (g: Args) => boolean,
    ) => {
      const list: Args[] = [];
      for (const R of radii)
        for (const [a, b] of pairs) {
          const g: Args = [rel, ask, R, a, b];
          if (!bad(...g) && want(g)) list.push(g);
        }
      return pick(list, `${KEY}:${tag}`, 40);
    };
    const rational = (g: Args) => solve(...g).answer.rational;
    const t345 = (g: Args) => {
      const s = solve(...g);
      return is345(s.p, s.q);
    };
    // 관계 · 묻는 쪽을 고르게 · 근호 답과 유리수 답을 섞고 · 3 : 4 : 5 는 넷째 자리마다만
    const lanes = [
      lane(0, 0, "p0", (g) => !rational(g) && !t345(g)),
      lane(1, 1, "v1", (g) => !rational(g) && !t345(g)),
      lane(0, 1, "p1", (g) => rational(g) && !t345(g)),
      lane(1, 0, "v0", (g) => t345(g) && rational(g)),
      lane(1, 0, "v0b", (g) => !rational(g) && !t345(g)),
      lane(0, 1, "p1b", (g) => !rational(g) && !t345(g)),
      lane(1, 1, "v1b", (g) => rational(g) && !t345(g)),
      lane(0, 0, "p0b", (g) => t345(g)),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

export const relTangent = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "평행 · 수직 조건으로 정한 원의 접선",
  ability: "understanding",
  plan: "주어진 직선의 기울기에서 접선의 기울기 m 을 정하고(평행이면 같게, 수직이면 곱이 −1), 중심과 직선 사이의 거리가 반지름과 같다는 식에서 y절편 ±r√(m² + 1) 을 구해 발문이 고른 쪽을 쓴다.",
  why: "평행한 두 직선은 기울기가 같고 수직인 두 직선은 기울기의 곱이 −1 이다 — 기울기가 정해지면 접선의 y절편은 부호만 다른 두 값이다.",
  concepts: [1],
  pre: [],
  bundle: "기울기",
  prompt: REL.flatMap((w) =>
    ASK.map(
      (v) =>
        `원 $x^{2}+y^{2}=@$에 접하고 직선 $@$에 ${w === "평행" ? "평행한" : "수직인"} 두 직선 가운데 $y$절편이 ${v} 직선의 $x$절편을 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "반지름의 제곱 2 ~ 30(앞 차시가 쓴 원점 중심의 원은 뺀다) · 주어진 직선 ax + by = 0 (1 ≤ a ≤ 4 · −4 ≤ b ≤ 4 · b ≠ 0 · 서로소 · |a| ≠ |b|) · 답 40 이하",
    when: "평행 · 수직을 바꾼 값 · r 자리에 r² · 근호를 빠뜨린 값 · √(m² + 1) 로 나눈 값 · 다른 쪽 접선의 y절편이 정답과 다르다.",
    branch: "평행 / 수직",
    load: "평행 · 수직인 두 직선의 기울기 · 점과 직선 사이의 거리 · 기울기가 주어진 접선의 방정식 · 근호의 계산",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const s = solve(...a);
      return [slopeKey(a[2], s.p, s.q), slopeScaled(KEY, a[2], s.p, s.q)];
    },
    count: 8,
    audit(...a) {
      const [rel, ask, R, aa, bb] = a;
      const got = byText(rel * 2 + ask, String(R), lineOf(aa, bb, 0));
      return (
        Math.abs(got.value - solve(...a).answer.value) > 1e-9 &&
        "인쇄된 수로 다시 구한 값이 정답과 다르다"
      );
    },
    // 묶음의 바탕(√(m² + 1) 을 곱함)을 빼면 나눈 값
    drop: (...a) => {
      const s = solve(...a);
      const [, ask, R] = a;
      return `$${surd((ask ? 1 : -1) * s.q * s.q, s.S * s.p, R * s.S).text}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [rel, ask, R, a, b] = g;
    const s = solve(...g);
    const m0 = slopeText(-a, b);
    const m = slopeText(s.p, s.q);
    const r = rootText(R);
    const m2 =
      s.q === 1 ? `${s.p * s.p}` : `\\dfrac{${s.p * s.p}}{${s.q * s.q}}`;
    const root = surd(1, s.q, s.S).text;
    const c = surd(1, s.q, R * s.S).text;
    const chosen = slopeLine(s.p, s.q, s.yCut);
    return scrub({
      branch: REL[rel]!,
      form: rel * 2 + ask,
      slots: [String(R), lineOf(a, b, 0)],
      answer: `$${s.answer.text}$`,
      steps: [
        `직선 $${lineOf(a, b, 0)}$의 기울기는 $${m0}$이므로, ${
          rel
            ? `이 직선에 수직인 직선의 기울기 $m$은 $${m0}\\times m=-1$에서 $m=${m}$이다.`
            : `이 직선에 평행한 직선의 기울기는 $m=${m}$이다.`
        }`,
        `원 $x^{2}+y^{2}=${R}$의 반지름의 길이는 $r=${r}$이다. 기울기가 $m$인 직선을 $y=${slopeText(s.p, s.q, true)}x+n$이라 하면, 원에 접할 때 중심 $(0, 0)$과 이 직선 사이의 거리가 $r$이므로 $\\dfrac{|n|}{\\sqrt{m^{2}+1}}=r$, 곧 $n=\\pm r\\sqrt{m^{2}+1}$이다.`,
        `$m^{2}+1=${m2}+1$이므로 $\\sqrt{m^{2}+1}=${root}$이고, $r\\sqrt{m^{2}+1}=${r}\\times ${root}=${c}$이다. 곧 $n=${c}$ 또는 $n=-${c}$이다.`,
        `따라서 $y$절편이 ${ASK[ask]} 접선은 $${chosen}$이다. $y=0$을 넣으면 이 직선의 $x$절편은 $${s.answer.text}$이다.`,
      ],
    });
  },
  check([R0, L0], form) {
    const got = byText(form, String(R0), String(L0));
    // 사실: 접선의 기울기 · y절편의 크기
    return res(`$${got.text}$`, [eq("m", E(got.m))], [E(got.c)]);
  },
});

/** 인쇄된 반지름의 제곱과 주어진 직선으로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, R0: string, L0: string) {
  const R = Number(R0.trim());
  need(Number.isInteger(R) && R > 0, "반지름의 제곱을 읽을 수 없습니다.");
  const [a, b, c0] = readLine(L0.trim());
  need(
    c0 === 0 && a !== 0 && b !== 0,
    "원점을 지나는 기울어진 직선이 아닙니다.",
  );
  const rel = form >> 1;
  const ask = form & 1;
  let [p, q] = rel ? [b, a] : [-a, b];
  if (q < 0) [p, q] = [-p, -q];
  // y절편 ±r√(p² + q²)/q 의 x절편 ∓r√(p² + q²)/p
  const x = surd(ask ? 1 : -1, p, R * (p * p + q * q));
  return {
    value: x.value,
    text: x.text,
    m: slopeText(p, q),
    c: surd(1, q, R * (p * p + q * q)).text,
  };
}
