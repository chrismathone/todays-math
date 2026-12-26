/**
 * 16-8 기울기가 주어진 접선의 방정식(과정) — 원점 중심 (기본 · 서술형 · 그림 없음). 설계 §3 · 묶음 «기울기».
 *
 * 판단: 주어진 직선 ax + by = 0 의 기울기 → 평행이면 같은 기울기, 수직이면 곱이 −1 → 기울기 m 인 직선 y = mx + n 이 원 x² + y² = r² 에
 * 접하는 조건(거리 d = r · 판별식 D = 0 · 공식 y = mx ± r√(m² + 1) — 셋 모두 만점, 총괄 HC20116 지시 8) → 두 접선.
 * 채점(HC20111 첫 검토의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다 · 앞 기준의 틀린 값을 바르게 이어 간 답은 뒤 기준에서
 * 다시 깎지 않는다 · 공식을 쓴 답은 공식을 바르게 적은 것이 근거다.
 * 갈래: 평행 / 수직. |m| = 1 은 뺀다(평행 · 수직을 바꿔도 접선의 y절편이 같다).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 평행 · 수직을 바꿈 · 근호를 빠뜨려 r(m² + 1) · r 자리에 r² · √(m² + 1) 로 나눔.
 * 같은 문항 열쇠: `slopeKey(r², |p|, |q|)` — 16-1 · 16-3 · 16-4 와 함께.
 */
import { E, eq, need, res } from "../../check";
import { spec } from "../../spec";
import {
  gcd2,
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
} from "./kit";

const KEY = "circle-tangent-slope-written";
/** 관계(0 평행 · 1 수직) · 반지름의 제곱 · 주어진 직선 ax + by = 0 */
type Args = [rel: number, R: number, a: number, b: number];
const REL = ["평행", "수직"] as const;
const EPS = 1e-9;

/** 접선의 기울기 p/q (q > 0) */
function slopeOf(rel: number, a: number, b: number): [number, number] {
  let [p, q] = rel ? [b, a] : [-a, b];
  if (q < 0) [p, q] = [-p, -q];
  return [p, q];
}

function solve(...g: Args) {
  const [rel, R, a, b] = g;
  const [p, q] = slopeOf(rel, a, b);
  const S = p * p + q * q;
  const c = surd(1, q, R * S);
  const [p2, q2] = slopeOf(1 - rel, a, b);
  const slips = {
    rel: surd(1, q2, R * (p2 * p2 + q2 * q2)).value,
    noRoot: surd(S, q * q, R).value,
    square: surd(R, q, S).value,
    divide: surd(q, S, R * S).value,
  };
  return { p, q, S, c, slips };
}

function bad(...g: Args): string | false {
  const [rel, R, a, b] = g;
  if (rel !== 0 && rel !== 1) return "관계";
  if (a <= 0 || b === 0) return "주어진 직선의 꼴";
  if (gcd2(a, Math.abs(b)) !== 1) return "계수가 약분됨";
  if (a === Math.abs(b)) return "기울기가 ±1";
  if (R < 2 || usedBefore(0, 0, R)) return "앞 차시의 원";
  const s = solve(...g);
  // 접점이 정수인 점이면 원 위의 점에서의 접선 · 넓이 유형과 같은 접선이 된다(첫 검토 2-3 · 16-3 과 같음)
  const sq = (n: number) =>
    Number.isInteger(n) && Number.isInteger(Math.sqrt(n));
  const S = s.p * s.p + s.q * s.q;
  if (sq((R * s.p * s.p) / S) && sq((R * s.q * s.q) / S))
    return "접점이 정수인 점";
  for (const [k, v] of Object.entries(s.slips))
    if (Math.abs(v - s.c.value) < EPS) return `실수(${k})의 값이 정답과 같다`;
  if (s.c.rational && [R, a, Math.abs(b)].includes(s.c.value))
    return "답이 발문의 수와 같다";
  if (s.c.value > 30) return "답이 큼";
  // 근호 안이 큰 답(√273 같은)은 셈이 거칠다
  if (!s.c.rational && /sqrt\{(\d+)\}/.test(s.c.text)) {
    const inside = Number(/sqrt\{(\d+)\}/.exec(s.c.text)![1]);
    if (inside > 30) return "근호 안이 큼";
  }
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const radii = span(2, 30).filter((R) => !usedBefore(0, 0, R));
    const pairs: [number, number][] = [];
    for (const a of span(1, 4))
      for (const b of span(-4, 4)) if (b !== 0) pairs.push([a, b]);
    const lane = (rel: number, tag: string, want: (g: Args) => boolean) => {
      const list: Args[] = [];
      for (const R of radii)
        for (const [a, b] of pairs) {
          const g: Args = [rel, R, a, b];
          if (!bad(...g) && want(g)) list.push(g);
        }
      return pick(list, `${KEY}:${tag}`, 40);
    };
    const rational = (g: Args) => solve(...g).c.rational;
    const t345 = (g: Args) => {
      const s = solve(...g);
      return is345(s.p, s.q);
    };
    // 관계를 번갈아 · 근호 답과 유리수 답을 섞고 · 3 : 4 : 5 는 한 줄에서만
    const lanes = [
      lane(0, "p", (g) => !rational(g) && !t345(g)),
      lane(1, "v", (g) => rational(g) && !t345(g)),
      lane(0, "pr", (g) => rational(g) && !t345(g)),
      lane(1, "vn", (g) => !rational(g) && !t345(g)),
      lane(0, "p5", (g) => t345(g)).slice(0, 1),
      lane(1, "vb", (g) => !rational(g) && !t345(g)),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const answerOf = (p: number, q: number, c: { text: string; value: number }) =>
  `$${slopeLine(p, q, c)}$, $${slopeLine(p, q, { text: `-${c.text}`, value: -c.value })}$`;

export const slopeWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "평행 · 수직 조건으로 정한 원의 접선의 방정식(과정)",
  ability: "calculation",
  plan: "주어진 직선의 기울기에서 접선의 기울기 m 을 정하고(평행이면 같게, 수직이면 곱이 −1), 직선 y = mx + n 이 원에 접하는 조건(중심과 직선 사이의 거리 = 반지름, 또는 판별식 = 0)에서 n 의 두 값을 구해 두 접선을 쓴다.",
  why: "기울기가 정해진 직선이 원에 접하는 것은 중심과 그 직선 사이의 거리가 반지름과 같을 때다 — 직선을 원의 방정식에 넣은 이차방정식이 중근을 가질 때와 같다. 그 조건은 n 의 제곱만 정하므로 접선은 둘이다.",
  concepts: [1],
  pre: [],
  bundle: "기울기",
  prompt: REL.map(
    (w) =>
      `원 $x^{2}+y^{2}=@$에 접하고 직선 $@$에 ${w === "평행" ? "평행한" : "수직인"} 두 직선의 방정식을 구하는 과정을 서술하시오.`,
  ),
  args: [],
  more: {
    domain:
      "반지름의 제곱 2 ~ 30(앞 차시가 쓴 원점 중심의 원은 뺀다) · 주어진 직선 ax + by = 0 (1 ≤ a ≤ 4 · −4 ≤ b ≤ 4 · b ≠ 0 · 서로소 · |a| ≠ |b|) · 접선의 y절편 30 이하",
    when: "평행 · 수직을 바꾼 접선 · 근호를 빠뜨린 접선 · r 자리에 r² 를 쓴 접선 · √(m² + 1) 로 나눈 접선이 정답과 다르다.",
    branch: REL.join(" / "),
    load: "평행 · 수직인 두 직선의 기울기 · 점과 직선 사이의 거리 · 판별식 · 기울기가 주어진 접선의 방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const s = solve(...a);
      // |기울기|가 같거나 역수인 문항은 한 유형에 둘까지 — 평행 하나 · 수직 하나(첫 검토 2-3 · 총괄: 25 · 27 · 30)
      const g = gcd2(Math.abs(s.p), s.q) || 1;
      const [u, v] = [Math.abs(s.p) / g, s.q / g].sort((x, y) => x - y);
      return [
        slopeKey(a[1], s.p, s.q),
        slopeScaled(KEY, a[1], s.p, s.q),
        `h2f16:sclass:${KEY}:${u}|${v}|${a[0]}`,
      ];
    },
    count: 6,
    audit(...a) {
      const [rel, R, aa, bb] = a;
      const got = byText(rel, String(R), lineOf(aa, bb, 0));
      const s = solve(...a);
      return (
        got.answer !== answerOf(s.p, s.q, s.c) &&
        "인쇄된 수로 다시 구한 값이 정답과 다르다"
      );
    },
    // 묶음의 바탕(√(m² + 1) 을 곱함)을 빼면 근호를 빠뜨린 접선
    drop: (...a) => {
      const s = solve(...a);
      return answerOf(s.p, s.q, surd(s.S, s.q * s.q, a[1]));
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [rel, R, a, b] = g;
    const s = solve(...g);
    const L = lineOf(a, b, 0);
    const m0 = slopeText(-a, b);
    const m = slopeText(s.p, s.q);
    const r = rootText(R);
    const root = surd(1, s.q, s.S).text;
    const n2 = surd(R * s.S, s.q * s.q, 1).text;
    const answer = answerOf(s.p, s.q, s.c);
    const [p2, q2] = slopeOf(1 - rel, a, b);
    const swapped = slopeText(p2, q2);
    // 접선을 Ax + By + k = 0 으로 두는 길 · 접점을 두는 길(첫 검토 2-4 — 기준 2 의 허용 풀이)
    const [A, B] = rel ? (b > 0 ? [b, -a] : [-b, a]) : [a, b];
    const T = A * A + B * B;
    const kForm = lineOf(A, B, 0).replace("=0", "");
    const kAbs = surd(1, 1, R * T).text;
    const P1 = `(${surd(A, T, R * T).text}, ${surd(B, T, R * T).text})`;
    const P2 = `(${surd(-A, T, R * T).text}, ${surd(-B, T, R * T).text})`;
    return scrub({
      branch: REL[rel]!,
      form: rel,
      slots: [String(R), L],
      answer,
      steps: [
        `접선의 기울기 $m$을 정하고, $y=mx+n$이 원에 접하는 조건에서 $n$을 구한다.`,
        [
          `직선 $${L}$의 기울기가 $${m0}$이므로 ${
            rel
              ? `기울기의 곱이 $-1$인 수직인 접선은 $m=${m}$이다.`
              : `평행한 접선은 $m=${m}$이다.`
          }`,
          `주어진 직선의 기울기와 ${rel ? "수직" : "평행"} 조건 가운데 하나만 바르게 썼다.`,
          `접선을 $${kForm}+k=0$으로 두어도 이 기준의 점수를 준다.`,
          `${rel ? "수직" : "평행"}인 조건을 ${rel ? "평행" : "수직"}으로 읽어 기울기를 $${swapped}$로 놓았다.`,
          undefined,
          { evidence: "접선의 기울기" },
        ],
        [
          `접선 $y=${slopeText(s.p, s.q, true)}x+n$과 중심 사이의 거리가 반지름 $r=${r}$이므로 $|n|=r\\sqrt{m^{2}+1}=${r}\\times ${root}=${s.c.text}$이다.`,
          `접하는 조건은 세웠으나 $|n|$을 잘못 셈하였다(틀린 기울기로 바르게 셈한 것은 다시 깎지 않는다).`,
          `판별식으로 $n^{2}=${n2}$, 접선을 $${kForm}+k=0$으로 두어 $|k|=${kAbs}$, 접점을 $(x_{1}, y_{1})$로 두어 $${P1}$, $${P2}$을 얻어도 된다. 공식 $y=mx\\pm r\\sqrt{m^{2}+1}$을 바르게 적고 값을 넣었으면 근거로 인정한다.`,
          `근호를 빠뜨려 $|n|=r(m^{2}+1)$로 셈하였다.`,
          undefined,
          { evidence: "접하는 조건" },
        ],
        [
          `$n=${s.c.text}$ 또는 $n=-${s.c.text}$이므로 두 접선은 $y=${slopeText(s.p, s.q, true)}x\\pm ${s.c.text}$이다.`,
          `한 접선만 구하였거나 식을 옮겨 쓰다 틀렸다(틀린 $|n|$으로 바르게 쓴 것은 다시 깎지 않는다).`,
          `같은 두 직선을 $ax+by+c=0$ 꼴로 써도 된다.`,
          `$n$의 두 값 가운데 하나만 써서 접선을 하나만 구하였다.`,
          undefined,
          { evidence: "두 접선" },
        ],
        `따라서 두 접선의 방정식은 ${answer}이다.`,
      ],
    });
  },
  check([R0, L0], form) {
    const got = byText(form, String(R0), String(L0));
    // 채점 줄마다의 사실: 접선의 기울기 · |n| · n 의 음수 쪽 값(두 접선을 다 구했는가)
    return res(
      got.answer,
      [eq("m", E(got.m))],
      [eq("|n|", E(got.c))],
      [eq("n", E(`-${got.c}`))],
    );
  },
});

/** 인쇄된 반지름의 제곱과 주어진 직선으로(저작 쪽 셈을 부르지 않는다) */
function byText(rel: number, R0: string, L0: string) {
  const R = Number(R0.trim());
  need(Number.isInteger(R) && R > 0, "반지름의 제곱을 읽을 수 없습니다.");
  const [a, b, c0] = readLine(L0.trim());
  need(
    c0 === 0 && a !== 0 && b !== 0,
    "원점을 지나는 기울어진 직선이 아닙니다.",
  );
  let [p, q] = rel ? [b, a] : [-a, b];
  if (q < 0) [p, q] = [-p, -q];
  const c = surd(1, q, R * (p * p + q * q));
  return {
    answer: answerOf(p, q, c),
    m: slopeText(p, q),
    c: c.text,
  };
}
