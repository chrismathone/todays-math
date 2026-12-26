/**
 * 17-1 원 밖의 점에서 그은 두 접선의 기울기의 합 · 곱 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «접선».
 *
 * 판단: 접선을 y − b = m(x − a) 로 두면 중심과의 거리가 반지름 → 양변을 제곱해 m 의 이차방정식 (u² − r²)m² − 2uv·m + (v² − r²) = 0
 * (u, v 는 중심에서 점까지) → 두 근이 두 접선의 기울기 → 근과 계수의 관계.
 * 접선이 세로가 되는 점(u² = r²)은 이차방정식이 아니므로 뺀다(총괄 HC20117 지시 2). 점은 축과 나란한 곳에 있지 않다(u, v ≠ 0).
 * 갈래: 원점 중심 / 중심이 원점이 아님. 묻는 것: 합 / 곱을 고르게 — 원점 중심의 곱은 점의 부호를 반대로 보아도 같으므로 절반 아래.
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): √(m² + 1) 을 빠뜨림 · 합의 부호(−B/A 를 B/A) · 두 계수를 맞바꿈(C/A 를 A/C) ·
 * (중심 이동) 중심의 부호를 반대로 · (반지름이 정수) r² 자리에 r.
 * 같은 문항 열쇠: r² 과 (|u|, |v|) 를 배수 · 맞바꿈으로 지운 꼴 `h2f17:out:…`(옮긴 것도 같은 문항).
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  gcd2,
  pick,
  poly,
  pt,
  readEq,
  rootText,
  scrub,
  span,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-out-slopes";
/** 묻는 것(0 합 · 1 곱) · 중심 · 중심에서 원 밖의 점까지 (u, v) · 반지름의 제곱 */
type Args = [
  ask: number,
  h: number,
  k: number,
  u: number,
  v: number,
  R: number,
];
const ASK = ["합", "곱"] as const;
const BRANCH = ["원점 중심", "중심이 원점이 아님"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;

/** 합 2uv/(u² − R) · 곱 (v² − R)/(u² − R) 의 [분자, 분모] */
function ratio(ask: number, u: number, v: number, R: number): [number, number] {
  return ask ? [v * v - R, u * u - R] : [2 * u * v, u * u - R];
}
const val = ([p, q]: [number, number]) => p / q;

function solve(...g: Args) {
  const [ask, h, k, u, v, R] = g;
  const ans = ratio(ask, u, v, R);
  const r = Math.sqrt(R);
  const slips: Record<string, number> = {
    // √(m² + 1) 을 빠뜨림: (v − um)² = R → u²m² − 2uv·m + v² − R = 0
    noRoot: ask ? (v * v - R) / (u * u) : (2 * u * v) / (u * u),
    sign: ask ? NaN : -val(ans),
    swap: ask ? (u * u - R) / (v * v - R) : (2 * u * v) / (v * v - R),
    centre: h || k ? val(ratio(ask, 2 * h + u, 2 * k + v, R)) : NaN,
    root: Number.isInteger(r) ? val(ratio(ask, u, v, r)) : NaN,
  };
  return { ans, value: val(ans), slips };
}

function bad(...g: Args): string | false {
  const [ask, h, k, u, v, R] = g;
  if (ask !== 0 && ask !== 1) return "묻는 것";
  if (u === 0 || v === 0) return "점이 중심과 가로 · 세로로 나란함";
  if (u * u === R) return "접선 하나가 세로선(이차방정식이 아님)";
  if (u * u + v * v <= R) return "점이 원 밖에 있지 않음";
  if (u * u + v * v > 80) return "점이 멂";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const s = solve(...g);
  const g0 = gcd2(Math.abs(s.ans[0]), Math.abs(s.ans[1])) || 1;
  const den = Math.abs(s.ans[1]) / g0;
  if (s.value === 0) return "답이 0";
  if (den > 9) return "답의 분모가 큼";
  if (Math.abs(s.value) > 20) return "답이 큼";
  for (const [key, w] of Object.entries(s.slips))
    if (Number.isFinite(w) && close(w, s.value))
      return `실수(${key})의 값이 정답과 같다`;
  if (den === 1) {
    const printed = [h, k, h + u, k + v, R].map(Math.abs);
    if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  }
  return false;
}

/** 배수 · 부호 · 맞바꿈을 지운 꼴(17-2 도 같은 열쇠를 쓴다 — 같은 원 · 같은 점은 유형을 바꾸어도 같은 문항) */
export function canon(u: number, v: number, R: number) {
  let g = gcd2(Math.abs(u), Math.abs(v)) || 1;
  while (g > 1 && R % (g * g) !== 0) g--;
  while (g > 1 && (u % g !== 0 || v % g !== 0 || R % (g * g) !== 0)) g--;
  const [p, q] = [Math.abs(u) / g, Math.abs(v) / g].sort((x, y) => x - y);
  return `${R / (g * g)}|${p}|${q}`;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const ask of [0, 1])
      for (const R of span(2, 30))
        for (const u of span(-8, 8))
          for (const v of span(-8, 8)) {
            const o: Args = [ask, 0, 0, u, v, R];
            if (!bad(...o)) list.push(o);
            for (const h of span(-3, 3))
              for (const k of span(-3, 3)) {
                if (h === 0 || k === 0) continue;
                const m: Args = [ask, h, k, u, v, R];
                if (!bad(...m)) list.push(m);
              }
          }
    const moved = (g: Args) => g[1] !== 0;
    // 합 · 곱을 번갈아 · 원점 중심의 곱은 한 줄에서만(점의 부호를 반대로 보아도 같은 답)
    const lanes = [
      pick(
        list.filter((g) => g[0] === 0 && !moved(g)),
        `${KEY}:s0`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 1 && moved(g)),
        `${KEY}:p1`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 0 && moved(g)),
        `${KEY}:s1`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 1 && moved(g)),
        `${KEY}:p1b`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 0 && !moved(g)),
        `${KEY}:s0b`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 1 && !moved(g)),
        `${KEY}:p0`,
        30,
      ).slice(0, 2),
      pick(
        list.filter((g) => g[0] === 0 && moved(g)),
        `${KEY}:s1b`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 1 && moved(g)),
        `${KEY}:p1c`,
        30,
      ),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    // 첫 검토(총괄 msg_14fe587ccf6c 7): 원 x² + y² = 18 이 차시에 여섯 번 — 이 유형의 한 문항을 다른 원으로(다른 문항은 그대로).
    // 바꾼 문항이 막던 같은 꼴(canon 18|3|7)은 고르는 차례에서 뺀다 — 막힘이 풀려 다른 문항이 끼어들지 않게
    return out
      .map((g) => REPLACED.get(g.join(",")) ?? g)
      .filter((g) => canon(g[3], g[4], g[5]) !== "18|3|7");
  })());
const REPLACED = new Map<string, Args>([
  // 같은 갈래(곱 · 원점 중심)로 — 갈래가 바뀌면 고르는 차례가 흔들려 다른 문항이 바뀐다
  ["1,0,0,-3,7,18", [1, 0, 0, 5, -3, 19]],
]);

/** x − a 의 글(음수를 빼면 더하기로) */
const shift = (x: string, w: number) =>
  w === 0 ? x : w > 0 ? `${x}-${w}` : `${x}+${-w}`;
/** 분수 안의 음수는 괄호로 */
const paren = (n: number) => (n < 0 ? `(${n})` : `${n}`);
const quad = (u: number, v: number, R: number) =>
  poly([
    [u * u - R, "m^{2}"],
    [-2 * u * v, "m"],
    [v * v - R, ""],
  ]);

export const slopeSum = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "원 밖의 점에서 그은 두 접선의 기울기의 합 · 곱",
  ability: "calculation",
  plan: "접선을 점을 지나고 기울기가 m 인 직선으로 두고, 중심과 이 직선 사이의 거리가 반지름과 같다는 식을 제곱해 m 의 이차방정식을 세운 뒤, 두 근이 두 접선의 기울기이므로 근과 계수의 관계로 합 · 곱을 구한다.",
  why: "원 밖의 점에서는 접선이 두 개 그어진다 — 두 접선의 기울기는 «중심과의 거리 = 반지름»을 만족하는 m 의 값이므로 한 이차방정식의 두 근이다.",
  concepts: [1],
  pre: [],
  bundle: "접선",
  prompt: ASK.map(
    (w) => `점 $@$에서 원 $@$에 그은 두 접선의 기울기의 ${w}을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −3 ~ 3, 축 위가 아님) · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 중심에서 점까지의 가로 · 세로가 0 이 아니고 가로의 제곱이 r² 가 아님(세로 접선이 없음) · 점까지 거리의 제곱 80 이하 · 답은 0 이 아니고 분모 9 이하",
    when: "√(m² + 1) 을 빠뜨린 값 · 합의 부호를 바꾼 값 · 두 계수를 맞바꾼 값 · 중심의 부호를 반대로 본 값 · r² 자리에 r 을 쓴 값이 정답과 다르다.",
    branch: ASK.flatMap((w) => BRANCH.map((b) => `${w} · ${b}`)).join(" / "),
    load: "점을 지나는 직선의 방정식 · 점과 직선 사이의 거리 · 이차방정식의 근과 계수의 관계",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => [`h2f17:out:${canon(a[3], a[4], a[5])}`],
    count: 8,
    audit(...a) {
      const [ask, h, k, u, v, R] = a;
      const got = byText(ask, pt(h + u, k + v), circleText(h, k, R));
      return !close(got.value, solve(...a).value) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(√(m² + 1) 로 나눈 거리)을 빼면 근호를 빠뜨린 값
    drop: (...a) => {
      const [ask, , , u, v, R] = a;
      return `$${surd(ask ? v * v - R : 2 * u * v, u * u, 1).text}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [ask, h, k, u, v, R] = g;
    const s = solve(...g);
    const [a, b] = [h + u, k + v];
    const ans = surd(s.ans[0], s.ans[1], 1).text;
    const A = u * u - R;
    const top = ask ? v * v - R : 2 * u * v;
    const xPart = a === 0 ? "x" : `(${shift("x", a)})`;
    return scrub({
      // 갈래는 «묻는 것 · 중심» 넷 — 고르기가 합 · 곱을 반씩 둔다
      branch: `${ASK[ask]} · ${BRANCH[h || k ? 1 : 0]}`,
      form: ask,
      slots: [pt(a, b), circleText(h, k, R)],
      answer: `$${ans}$`,
      steps: [
        `점 $${pt(a, b)}$에서 그은 접선의 기울기를 $m$이라 하면 접선은 $${shift("y", b)}=m${xPart}$이다.`,
        `중심 $${pt(h, k)}$에서 이 직선까지의 거리가 반지름의 길이와 같으므로 $\\dfrac{|${poly(
          [
            [-u, "m"],
            [v, ""],
          ],
        )}|}{\\sqrt{m^{2}+1}}=${rootText(R)}$이다.`,
        `양변을 제곱하여 정리하면 $${quad(u, v, R)}=0$이다. 점이 원 밖에 있으므로 이 이차방정식은 서로 다른 두 실근을 갖고, 그 두 근이 두 접선의 기울기이다. 세로선 $x=${a}$에서 중심까지의 거리는 $${Math.abs(u)}$이고 반지름의 길이와 다르므로 접선이 아니다.`,
        ask
          ? // 약분할 것이 없으면 같은 값을 두 번 쓰지 않는다(첫 검토 10)
            `\\dfrac{${top}}{${A}}` === ans
            ? `근과 계수의 관계에서 두 기울기의 곱은 $${ans}$이다.`
            : `근과 계수의 관계에서 두 기울기의 곱은 $\\dfrac{${paren(top)}}{${paren(A)}}=${ans}$이다.`
          : `근과 계수의 관계에서 두 기울기의 합은 $-\\dfrac{${paren(-top)}}{${paren(A)}}=${ans}$이다.`,
      ],
    });
  },
  check([P0, C0], form) {
    const got = byText(form, String(P0), String(C0));
    // 사실: m 의 이차방정식의 좌변
    return res(num(got.ans[0], got.ans[1]), [E(got.quad)]);
  },
});

/** 인쇄된 점과 원으로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, P0: string, C0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [u, v] = [Number(m![1]) - c.h, Number(m![2]) - c.k];
  need(u * u + v * v > c.r2, "점이 원 밖에 있지 않습니다.");
  need(u * u !== c.r2, "세로 접선이 있습니다.");
  const ans = ratio(ask, u, v, c.r2);
  return { ans, value: val(ans), quad: quad(u, v, c.r2) };
}
