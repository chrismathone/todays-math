/**
 * 17-9 원 밖의 점에서 그은 접선의 방정식(과정) (기본 · 서술형 · 그림 없음). 설계 §2 · 묶음 «접선».
 *
 * 판단: 점 P(a, b) 를 지나는 직선을 기울기 m 으로 두고 중심과의 거리 = 반지름 → (u² − r²)m² − 2uv·m + (v² − r²) = 0
 *   (u, v 는 중심에서 P 까지) → 두 기울기 → 두 접선.
 * 세 길 모두 만점: 거리 · 판별식(직선을 원에 넣어 D = 0) · 접점을 (x₁, y₁) 로 두기.
 * 세로 접선 갈래(한두 문항): u² = r² 이면 m² 의 계수가 0 이라 m 이 하나뿐 — 기울기가 없는 직선 x = a 를 따로 살펴야 한다.
 *   채점 기준 하나를 «x = a 를 살핌»에 둔다.
 * 갈래: 원점 중심 / 중심이 원점이 아님. 기울기는 유리수(r²·l² 가 제곱수).
 * 채점: 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다 · 앞 기준의 틀린 값을 바르게 이어 간 답은 뒤에서 다시 깎지 않는다.
 * 같은 문항 열쇠: 17-1 · 17-5 의 `h2f17:out:…` · `h2f17:len:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import { lineThrough, polyLin } from "./axisTangent";
import { canon } from "./slopeSum";
import {
  circleText,
  gcd2,
  pick,
  poly,
  pt,
  readEq,
  rootText,
  scrub,
  slopeText,
  span,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-out-written";
/** 중심 · 중심에서 점까지 (u, v) · 반지름의 제곱 */
type Args = [h: number, k: number, u: number, v: number, R: number];
const BRANCH = ["원점 중심", "중심이 원점이 아님", "세로 접선"] as const;
const isSq = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n));

/** 기울기 [분자, 분모](분모 양수 · 약분) */
function frac(p: number, q: number): [number, number] {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd2(Math.abs(p), q) || 1;
  return [p / g, q / g];
}

function solve(...g: Args) {
  const [h, k, u, v, R] = g;
  const [a, b] = [h + u, k + v];
  const A = u * u - R;
  const B = -2 * u * v;
  const C = v * v - R;
  const vertical = A === 0;
  const slopes: [number, number][] = vertical
    ? [frac(-C, B)]
    : (() => {
        const s = Math.sqrt(B * B - 4 * A * C);
        // 작은 기울기 먼저
        const r = [frac(-B - s, 2 * A), frac(-B + s, 2 * A)];
        return r.sort((x, y) => x[0] / x[1] - y[0] / y[1]);
      })();
  const lines = slopes.map(([p, q]) => lineThrough(a, b, p, q));
  if (vertical) lines.unshift(`x=${a}`);
  return { a, b, A, B, C, vertical, slopes, lines };
}

function bad(...g: Args): string | false {
  const [h, k, u, v, R] = g;
  if (u === 0 || v === 0) return "점이 중심과 가로 · 세로로 나란함";
  const d2 = u * u + v * v;
  if (d2 <= R) return "점이 원 밖에 있지 않음";
  if (d2 - R < 2) return "접선의 길이가 1";
  if (d2 > 80) return "점이 멂";
  if (v * v === R) return "가로 접선(17-5 의 갈래)";
  const [a, b] = [h + u, k + v];
  if (Math.abs(a) > 9 || Math.abs(b) > 9) return "점의 좌표가 큼";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (u * u !== R && !isSq(R * (d2 - R))) return "기울기가 무리수";
  const s = solve(...g);
  for (const [p, q] of s.slopes) {
    if (p === 0) return "기울기가 0";
    if (Math.abs(p) > 12 || q > 12) return "기울기의 수가 큼";
    const top = b * q - p * a;
    if (q / (gcd2(Math.abs(top), q) || q) > 12) return "y절편의 분모가 큼";
  }
  if (!s.vertical && s.slopes[0]![0] * s.slopes[0]![1] === 0) return "기울기";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const R of span(2, 30))
      for (const u of span(-8, 8))
        for (const v of span(-8, 8)) {
          const o: Args = [0, 0, u, v, R];
          if (!bad(...o)) list.push(o);
          for (const h of span(-3, 3))
            for (const k of span(-3, 3)) {
              if (h === 0 && k === 0) continue;
              const m: Args = [h, k, u, v, R];
              if (!bad(...m)) list.push(m);
            }
        }
    // 세로 접선은 r² 가 제곱수인 원뿐이라 앞 차시 · 앞 유형과 겹치기 쉽다 — r = 6 과 중심 ±4 까지 넓힌다
    for (const r of [2, 3, 4, 5, 6])
      for (const u of [r, -r])
        for (const v of span(-8, 8))
          for (const h of span(-4, 4))
            for (const k of span(-4, 4)) {
              if (Math.max(Math.abs(h), Math.abs(k)) < 4 && r < 6) continue;
              const g: Args = [h, k, u, v, r * r];
              if (!bad(...g)) list.push(g);
            }
    const moved = (g: Args) => g[0] !== 0 || g[1] !== 0;
    const vert = (g: Args) => g[2] * g[2] === g[4];
    const lane = (f: (g: Args) => boolean, tag: string, n = 30) =>
      pick(list.filter(f), `${KEY}:${tag}`, n);
    const lanes = [
      lane((g) => !moved(g) && !vert(g), "o"),
      lane((g) => moved(g) && !vert(g), "m"),
      lane((g) => moved(g) && vert(g), "mv"),
      lane((g) => !moved(g) && !vert(g), "o2"),
      lane((g) => moved(g) && !vert(g), "m2"),
      lane((g) => !moved(g) && vert(g), "ov"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    // 첫 검토(총괄 msg_14fe587ccf6c 7): 원 x² + y² = 18 이 차시에 여섯 번 — 이 유형의 한 문항을 다른 원으로(다른 문항은 그대로)
    // 바꾼 문항이 막던 같은 꼴(r² = 18 · |u|, |v| = 2, 4)은 고르는 차례에서 뺀다 — 막힘이 풀려 다른 문항이 끼어들지 않게
    const oldShape = (g: Args) =>
      g[4] === 18 &&
      [Math.abs(g[2]), Math.abs(g[3])].sort((x, y) => x - y).join() === "2,4";
    return out
      .map((g) => REPLACED.get(g.join(",")) ?? g)
      .filter((g) => !oldShape(g));
  })());
const REPLACED = new Map<string, Args>([["0,0,2,-4,18", [0, -1, -5, -5, 10]]]);

/** 세로 접선이 없는 문항의 해설에 꼭 드는 글 */
export const NO_VERTICAL =
  "원 밖의 점에서 그은 접선은 두 개이므로 이 두 기울기가 전부이고, 세로선은 접선이 아니다.";

const answerOf = (lines: string[]) => lines.map((l) => `$${l}$`).join(", ");
/** y − b 의 글 */
const minus = (v: string, w: number) =>
  w === 0 ? v : w > 0 ? `${v}-${w}` : `${v}+${-w}`;
const mText = ([p, q]: [number, number]) => slopeText(p, q);

export const tangentWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  // 첫 검토(총괄 msg_14fe587ccf6c 4): 식을 세워 이차방정식을 푸는 것이므로 응용
  difficulty: "응용",
  title: "원 밖의 점에서 그은 접선의 방정식(과정)",
  ability: "reasoning",
  plan: "원 밖의 점을 지나는 직선을 기울기 m 으로 두고, 중심과 이 직선 사이의 거리가 반지름의 길이와 같다는 식에서 m 의 이차방정식을 얻어 두 기울기를 구한다. m² 의 계수가 0 이면 기울기가 없는 직선을 따로 살핀다.",
  why: "원 밖의 한 점에서 그은 접선은 둘이다 — 기울기로 둔 직선의 식은 세로선을 나타내지 못하므로, 기울기의 방정식에서 근이 하나만 나오면 남은 접선은 세로선이다.",
  concepts: [1],
  pre: [],
  bundle: "접선",
  prompt: [
    "점 $\\mathrm{P}@$에서 원 $@$에 그은 접선의 방정식을 모두 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −3 ~ 3) · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 점의 좌표 −9 ~ 9 · 중심과 점 사이 거리의 제곱 80 이하 · 기울기는 0 이 아닌 유리수(분자 · 분모 12 이하) · y절편의 분모 12 이하 · 가로 접선은 17-5 에 두고, 세로 접선은 한두 문항",
    when: "두 접선이 모두 기울기를 가지면 m 의 이차방정식의 두 근, 하나가 세로선이면 m 의 일차방정식의 근과 x = a 가 답이다.",
    branch: BRANCH.join(" / "),
    load: "점과 직선 사이의 거리 · 판별식 · 이차방정식의 근의 공식 · 기울기가 없는 직선",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , u, v, R] = a;
      const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
      return [`h2f17:out:${canon(u, v, R)}`, `h2f17:len:${R}|${p}|${q}`];
    },
    count: 6,
    audit(...a) {
      const s = solve(...a);
      const got = byText(pt(s.a, s.b), circleText(a[0], a[1], a[4]));
      return (
        got.answer !== answerOf(s.lines) && "다시 구한 접선이 정답과 다르다"
      );
    },
    // 묶음의 바탕(거리 = 반지름)을 빼면 기울기가 하나인 접선 하나
    drop: (...a) => `$${solve(...a).lines.at(-1)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [h, k, u, v, R] = g;
    const s = solve(...g);
    const moved = h !== 0 || k !== 0;
    const P = pt(s.a, s.b);
    const r = rootText(R);
    const answer = answerOf(s.lines);
    // 점의 x좌표가 0 이면 m(x) 가 아니라 mx(첫 검토 9)
    const lineM = `${minus("y", s.b)}=${s.a === 0 ? "mx" : `m(${minus("x", s.a)})`}`;
    const top = polyLin(-u, v);
    const quad = `${poly([
      [s.A, "m^{2}"],
      [s.B, "m"],
      [s.C, ""],
    ])}=0`;
    // 공약수로 나누고 첫 계수를 양수로 한 꼴(같으면 쓰지 않는다)
    const g0 = [s.A, s.B, s.C].reduce((x, y) => gcd2(x, Math.abs(y)), 0) || 1;
    const sg = (s.A || s.B) < 0 ? -1 : 1;
    const reduced = `${poly([
      [(sg * s.A) / g0, "m^{2}"],
      [(sg * s.B) / g0, "m"],
      [(sg * s.C) / g0, ""],
    ])}=0`;
    const quadShown = reduced === quad ? quad : `${quad}$, 곧 $${reduced}`;
    const centre = moved ? `중심 $\\mathrm{C}${pt(h, k)}$` : "원점";
    const c1: (string | undefined | { evidence: string })[] = [
      `기울기가 $m$인 접선을 $${lineM}$이라 하면 ${centre}과 이 직선 사이의 거리가 $${r}$이므로 $\\dfrac{|${top}|}{\\sqrt{m^{2}+1}}=${r}$이고, 제곱하여 정리하면 $${quadShown}$이다.`,
      `직선의 식과 거리의 조건은 세웠으나 정리한 식의 계수를 잘못 구하였다.`,
      `직선을 원의 방정식에 넣어 판별식 $=0$으로 세워도 같다. 접점을 $(x_{1}, y_{1})$로 두어 두 접점을 바르게 구하면 이 기준과 다음 기준의 점수를 준다.`,
      `제곱할 때 우변을 $${R}$이 아니라 $${r}$로 두었다.`,
      undefined,
      { evidence: "기울기의 방정식" },
    ];
    let c2: typeof c1;
    if (s.vertical) {
      const [m1] = s.slopes;
      c2 = [
        `$m^{2}$의 계수가 $0$이라 $m=${mText(m1!)}$ 하나뿐이다. 세로선은 기울기로 나타낼 수 없어 따로 보면, $x=${s.a}$와 ${centre} 사이의 거리가 $${Math.abs(u)}$이므로 $x=${s.a}$도 접선이다.`,
        `$m$은 바르게 구하였으나 $x=${s.a}$를 살피지 않았다. 앞의 식이 틀려도 그 식으로 바르게 풀었으면 다시 깎지 않는다.`,
        `접점으로 구한 풀이는 두 접점을 바르게 구하면 이 기준의 점수를 준다. 세로선이 접선임을 먼저 확인하고 나머지 하나를 구해도 된다.`,
        `$x=${s.a}$를 빠뜨려 접선을 하나만 구하였다.`,
        undefined,
        { evidence: "기울기가 없는 접선" },
      ];
    } else {
      const [m1, m2] = s.slopes;
      c2 = [
        `이 이차방정식을 풀면 $m=${mText(m1!)}$ 또는 $m=${mText(m2!)}$이다.`,
        `이차방정식은 세웠으나 근을 잘못 구하였다. 앞의 식이 틀려도 그 식으로 바르게 풀었으면 다시 깎지 않는다.`,
        `인수분해나 근의 공식 어느 쪽으로 풀어도 된다. 접점으로 구한 풀이는 두 접점을 바르게 구하면 이 기준의 점수를 준다.`,
        `두 근 가운데 하나만 구하여 접선을 하나만 구하였다.`,
        undefined,
        { evidence: "두 기울기" },
      ];
    }
    const slopeLines = s.slopes.map((m) => `$${lineThrough(s.a, s.b, ...m)}$`);
    const c3: typeof c1 = [
      `${s.slopes.length === 2 ? "각각" : "이 기울기를"} $${lineM}$에 넣으면 ${slopeLines.join(", ")}이다.`,
      `기울기는 바르게 구하였으나 $y$절편을 잘못 구하였다. 앞의 기울기가 틀려도 그 값으로 바르게 이어 썼으면 다시 깎지 않는다.`,
      `접점으로 구한 풀이는 접점과 점 $\\mathrm{P}$를 지나는 직선으로 써도 된다.`,
      // 점의 x좌표가 0 이면 m × 0 의 부호는 답을 바꾸지 않는다 — y 쪽 상수를 옮길 때의 부호로(첫 검토의 막는 흠)
      s.a === 0
        ? `$${lineM}$에서 $${Math.abs(s.b)}$를 옮길 때 부호를 바꾸지 않아 $y=mx${s.b < 0 ? `+${-s.b}` : `-${s.b}`}$로 썼다.`
        : `$y$절편을 구할 때 $m\\times ${s.a < 0 ? `(${s.a})` : s.a}$의 부호를 반대로 더하였다.`,
      undefined,
      // 세로선을 빠뜨린 것은 앞 기준에서 깎으므로 여기서는 기울기가 있는 접선만 본다(첫 검토 5)
      {
        evidence: s.vertical
          ? "기울기가 있는 접선의 방정식"
          : "두 접선의 방정식",
      },
    ];
    const steps = [
      s.vertical
        ? `기울기를 $m$으로 두어 거리 조건으로 $m$을 구하고, 기울기가 없는 직선도 따로 살핀다.`
        : `점 $\\mathrm{P}$를 지나는 직선의 기울기를 $m$으로 두고 중심과의 거리가 반지름의 길이와 같다는 조건으로 $m$을 구한다.`,
      c1 as never,
      c2 as never,
      // 세로선이 없는 까닭(총괄 HC20117 지시 8 · 첫 검토 4) — 해설에만 두고 만점 조건에는 넣지 않는다
      ...(s.vertical ? [] : [NO_VERTICAL]),
      c3 as never,
      `따라서 접선의 방정식은 ${answer}이다.`,
    ];
    need(
      s.vertical || steps.includes(NO_VERTICAL),
      "세로선이 없는 문항의 해설에 그 까닭이 없습니다.",
    );
    return scrub({
      branch: !s.vertical ? BRANCH[moved ? 1 : 0] : BRANCH[2],
      slots: [P, circleText(h, k, R)],
      answer,
      steps,
    });
  },
  check([P0, C0]) {
    const got = byText(String(P0), String(C0));
    return res(got.answer, ...got.facts);
  },
});

/** 인쇄된 점과 원으로(저작 쪽 셈을 부르지 않는다) */
function byText(P0: string, C0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [a, b] = [Number(m![1]), Number(m![2])];
  const s = solve(c.h, c.k, a - c.h, b - c.k, c.r2);
  const quad = poly([
    [s.A, "m^{2}"],
    [s.B, "m"],
    [s.C, ""],
  ]);
  const second = s.vertical
    ? [eq("m", num(...s.slopes[0]!)), eq("x", a)]
    : s.slopes.map(([p, q]) => eq("m", num(p, q)));
  return {
    answer: answerOf(s.lines),
    facts: [
      [E(quad)],
      second,
      s.slopes.map((sl) =>
        eq("y", E(lineThrough(a, b, ...sl).replace(/^y=/, ""))),
      ),
    ],
  };
}
