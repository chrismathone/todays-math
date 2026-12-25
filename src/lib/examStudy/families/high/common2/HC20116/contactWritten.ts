/**
 * 16-10 접선이 주어진 조건을 만족하는 접점(과정) (심화중 · 서술형 · 그림 없음). 설계 §3 · 묶음 «접점».
 *
 * 갈래 0 평행(중심이 원점이 아닌 원): 접선이 직선 ax + by = 0 에 평행 → 반지름 CP 는 접선에 수직이므로 직선 CP 의 기울기 b/a → 원과 연립 →
 * 두 접점.
 * 갈래 1 절편(원점 중심): 접점을 P(x₁, y₁) 로 두면 접선은 x₁x + y₁y = r² → x절편 r²/x₁ 이 주어진 값 → x₁ → y₁ 의 두 값 → 두 접점.
 * 채점(HC20111 첫 검토의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다 · 앞 기준의 틀린 값을 바르게 이어 간 답은 뒤 기준에서
 * 다시 깎지 않는다 · 거리 · 판별식 · 공식 세 길을 모두 만점(총괄 HC20116 지시 8). 해설은 «평행이동»을 쓰지 않는다(지시 1).
 * 핵심 실수(설계 — 접점 둘 중 하나만 · 기울기의 역수): 반지름의 기울기를 부호 없이 역수로(갈래 0) · x절편을 r²/y₁ 로(갈래 1) — 끝까지
 * 셈한 점이 정답과 다르다.
 * 같은 문항 열쇠: 갈래 0 은 16-7 과 함께 `h2f16:tp:r²|u|v`, 갈래 1 은 16-2 · 16-5 와 함께 `h2f16:onpt:r²|u|v`(옮긴 것 · 부호 · 맞바꿈은 같은 문항).
 */
import { n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  gcd2,
  is345,
  lineOf,
  pick,
  pointShape,
  RESERVED_SHAPES,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  slopeText,
  span,
  standard,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-contact-written";
/** 갈래 0: [0, h, k, t, a, b] — 접점은 중심 ± t(a, b) · 갈래 1: [1, 0, 0, R, x₁, y₁] (y₁ > 0) */
type Args = [br: number, h: number, k: number, A: number, B: number, C: number];
const BRANCH = ["평행 조건", "절편 조건"] as const;

function solve(...g: Args) {
  const [br, h, k, A, B, C] = g;
  if (br === 0) {
    const [t, a, b] = [A, B, C];
    const R = t * t * (a * a + b * b);
    const P = [h + t * a, k + t * b] as const;
    const Q = [h - t * a, k - t * b] as const;
    // 반지름의 기울기를 부호 없이 역수로(−b/a): 접점이 중심 ± t(a, −b)
    const slip = [h + t * a, k - t * b] as const;
    return { R, P, Q, slip, d: NaN };
  }
  const [R, x1, y1] = [A, B, C];
  const d = R / x1;
  // x절편을 r²/y₁ 로: y₁ = r²/d = x₁, x₁² = R − y₁²
  const slip = [Math.sqrt(R - x1 * x1), x1] as const;
  return {
    R,
    P: [x1, y1] as const,
    Q: [x1, -y1] as const,
    slip,
    d,
  };
}

function bad(...g: Args): string | false {
  const [br, h, k, A, B, C] = g;
  if (br === 0) {
    const [t, a, b] = [A, B, C];
    if (h === 0 || k === 0) return "중심이 축 위";
    if (t < 1 || a <= 0 || b === 0) return "꼴";
    if (gcd2(a, Math.abs(b)) !== 1) return "약분됨";
    if (a === Math.abs(b)) return "기울기가 ±1(역수 실수가 같은 답)";
  } else {
    const [R, x1, y1] = [A, B, C];
    if (h !== 0 || k !== 0) return "원점 갈래의 중심";
    if (x1 === 0 || y1 <= 0) return "꼴";
    if (x1 * x1 + y1 * y1 !== R) return "원 위에 있지 않음";
    if (R % x1 !== 0) return "x절편이 정수가 아님";
    if (Math.abs(x1) === y1) return "x절편을 r²/y₁ 로 본 실수가 같은 답";
    if (Math.abs(R / x1) > 40) return "x절편이 멂";
  }
  const s = solve(...g);
  if (usedBefore(h, k, s.R)) return "앞 차시의 원";
  if (s.R > 65) return "반지름이 큼";
  if (
    br === 0 &&
    RESERVED_SHAPES.contact.has(pointShape(s.P[0] - h, s.P[1] - k, s.R))
  )
    return "첫 검토로 빠진 16-7 문항의 꼴";
  if ([...s.P, ...s.Q].some((v) => v === 0)) return "접점이 축 위";
  if ([...s.P, ...s.Q].some((v) => Math.abs(v) > 15)) return "접점이 멂";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const par: Args[] = [];
    for (const h of span(-4, 4))
      for (const k of span(-4, 4))
        for (const t of span(1, 3))
          for (const a of span(1, 4))
            for (const b of span(-4, 4)) {
              const g: Args = [0, h, k, t, a, b];
              if (!bad(...g)) par.push(g);
            }
    const cut: Args[] = [];
    for (const x1 of span(-9, 9))
      for (const y1 of span(1, 9)) {
        const g: Args = [1, 0, 0, x1 * x1 + y1 * y1, x1, y1];
        if (!bad(...g)) cut.push(g);
      }
    const t345 = (g: Args) => is345(g[4], g[5]);
    // 갈래를 번갈아 · 3 : 4 : 5 는 갈래마다 한 줄에서만
    const lanes = [
      pick(
        par.filter((g) => !t345(g)),
        `${KEY}:0`,
        30,
      ),
      // 절편 갈래는 x₁ 이 1 이 아닌 것 · 음수인 것을 앞에(x₁ = 1 이면 x절편이 r² 와 같아 셈이 없다)
      pick(
        cut.filter((g) => !t345(g) && g[4] >= 2),
        `${KEY}:1`,
        30,
      ),
      pick(par.filter(t345), `${KEY}:0f`, 30).slice(0, 1),
      pick(
        cut.filter((g) => !t345(g) && g[4] < 0),
        `${KEY}:1b`,
        30,
      ),
      pick(
        par.filter((g) => !t345(g)),
        `${KEY}:0b`,
        30,
      ),
      pick(cut.filter(t345), `${KEY}:1f`, 30).slice(0, 1),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const answerOf = (P: readonly [number, number], Q: readonly [number, number]) =>
  `$${pt(...P)}$, $${pt(...Q)}$`;
/** x − h 의 글(음수를 빼면 더하기로) */
const shift = (x: string, w: number) =>
  w === 0 ? x : w > 0 ? `${x}-${w}` : `${x}+${-w}`;

export const contactWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "접선이 주어진 조건을 만족하는 원 위의 점(과정)",
  ability: "reasoning",
  plan: "평행 조건이면 반지름이 접선에 수직임을 써서 중심을 지나는 직선을 세워 원과 연립하고, 절편 조건이면 접점을 (x₁, y₁) 로 두어 접선 x₁x + y₁y = r² 의 x절편에서 x₁ 을 구한 뒤 원의 방정식에서 y₁ 을 구한다. 조건을 만족하는 점은 둘이다.",
  why: "원 위의 점에서의 접선은 그 점을 지나는 반지름에 수직이다 — 접선의 방향이 정해지면 반지름의 방향이 정해지고, 그 방향의 지름의 양 끝이 접점이다. 접점을 문자로 두면 접선의 식이 그 문자로 쓰이므로 절편 조건이 접점의 좌표에 대한 식이 된다.",
  concepts: [2],
  pre: [],
  bundle: "접점",
  prompt: [
    "원 $@$ 위의 점 $\\mathrm{P}$에서의 접선이 직선 $@$에 평행할 때, 점 $\\mathrm{P}$의 좌표를 모두 구하는 과정을 서술하시오.",
    "원 $@$ 위의 점 $\\mathrm{P}$에서의 접선의 $x$절편이 $@$일 때, 점 $\\mathrm{P}$의 좌표를 모두 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "평행 조건: 중심 −4 ~ 4(축 위가 아님) · 주어진 직선 ax + by = 0(1 ≤ a ≤ 4 · 서로소 · |a| ≠ |b|) · 접점이 중심에서 t(a, b) 만큼(t = 1 ~ 3) · 절편 조건: 원점 중심 · 접점 (x₁, ±y₁) 가 정수 좌표 · x절편 r²/x₁ 이 정수(40 이하) · |x₁| ≠ y₁ · 반지름의 제곱 65 이하 · 접점은 축 위가 아니고 15 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "반지름의 기울기를 부호 없이 역수로 둔 점(평행) · x절편을 r²/y₁ 로 본 점(절편)이 정답과 다르다 · 두 점 가운데 하나만 쓴 답은 기준 3 에서 깎는다.",
    branch: BRANCH.join(" / "),
    load: "원 위의 점에서의 접선 · 반지름과 접선의 수직 · 평행한 두 직선의 기울기 · 절편 · 직선과 원의 연립",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const s = solve(...a);
      const [u, v] = [s.P[0] - a[1], s.P[1] - a[2]];
      const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
      // 16-7 과 같은 원 · 같은 접점은 16-7 이 피한다(kit `LATER_SHAPES`)
      if (a[0]) return [`h2f16:cw1:${s.R}|${p}|${q}`];
      // 같은 방향(배수)의 접점도 같은 문항으로 — 16-7 의 열쇠와 함께
      const g0 = gcd2(p, q) || 1;
      return [`h2f16:tp:${s.R}|${p}|${q}`, `h2f16:cw0dir:${p / g0}|${q / g0}`];
    },
    count: 6,
    audit(...a) {
      const s = solve(...a);
      const got = byText(a[0], ...slotsOf(...a));
      return (
        got.answer !== answerOf(s.P, s.Q) &&
        "인쇄된 수로 다시 구한 값이 정답과 다르다"
      );
    },
    // 묶음의 바탕(반지름 ⟂ 접선 · 접선의 식)을 빼면 실수의 점
    drop: (...a) => {
      const s = solve(...a);
      return `$${pt(...s.slip)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, A, B, C] = g;
    const s = solve(...g);
    const answer = answerOf(s.P, s.Q);
    const slots = slotsOf(...g);
    if (br === 0) {
      const [t, a, b] = [A, B, C];
      const L = lineOf(a, b, 0);
      const mCP = slopeText(b, a);
      const X = shift("x", h);
      const coef = surd(b * b, a * a, 1).text;
      const dx = t * a;
      // 접점을 (x₁, y₁) 로 두는 길(첫 검토 2-5): CP 가 (a, b) 와 나란하다 — b(x₁ − h) = a(y₁ − k)
      const side = (c: number, v: string, w: number) => {
        const inner = w === 0 ? v : `(${shift(v, w)})`;
        if (c === 1) return w === 0 ? v : inner;
        if (c === -1) return `-${inner}`;
        return `${c}${inner}`;
      };
      const cond = `${side(b, "x_{1}", h)}=${side(a, "y_{1}", k)}`;
      return scrub({
        branch: BRANCH[0],
        form: 0,
        slots,
        answer,
        steps: [
          `접점에서의 반지름은 접선에 수직이므로, 중심을 지나고 접선에 수직인 직선과 원의 교점이 $\\mathrm{P}$이다.`,
          [
            `중심은 $\\mathrm{C}${pt(h, k)}$이다. 접선은 직선 $${L}$에 평행하므로 기울기가 $${slopeText(-a, b)}$이고, 반지름 $\\mathrm{CP}$는 접선에 수직이므로 직선 $\\mathrm{CP}$의 기울기는 $${mCP}$이다.`,
            `접선의 기울기는 바르게 구하였으나 직선 $\\mathrm{CP}$의 기울기를 잘못 구하였다. 두 접선을 구하는 풀이에서는 접하는 조건은 세웠으나 접선을 잘못 구하였거나 하나만 구하였다(하나만 구한 답은 마지막 기준에서 다시 깎지 않는다).`,
            `접선을 $y=${slopeText(-a, b, true)}x+n$으로 두고 거리 $=$ 반지름이나 판별식 $=0$으로 두 접선을 구한 뒤 접점을 구해도 된다. 두 접선을 바르게 구하면 이 기준의 점수를 준다. 접점을 $(x_{1}, y_{1})$로 두고 $${cond}$를 세우면 이 기준, 원의 방정식과 연립하면 다음 기준의 점수를 준다.`,
            `접선의 기울기의 역수를 부호를 바꾸지 않고 그대로 써서 $${slopeText(-b, a)}$로 하였다.`,
            undefined,
            { evidence: "직선 $\\mathrm{CP}$의 기울기" },
          ],
          [
            `직선 $\\mathrm{CP}$는 $${shift("y", k)}=${mCP === "1" ? "" : mCP === "-1" ? "-" : mCP}(${X})$이다. 원의 방정식에 넣으면 $\\left(1+${coef}\\right)(${X})^{2}=${s.R}$, 곧 $(${X})^{2}=${dx * dx}$이다.`,
            `원과 연립하였으나 $(${X})^{2}$의 값을 잘못 구하였다. 앞의 기울기가 틀려도 그 값으로 바르게 셈하였으면 다시 깎지 않는다.`,
            `두 접선을 구한 풀이는 각 접선과 원을 연립한 이차방정식의 중근으로 접점을 구해도 된다.`,
            `$(${X})^{2}$의 계수 $1+${coef}$로 나누지 않았다.`,
            undefined,
            { evidence: "원과의 연립" },
          ],
          [
            `$${X}=${dx}$ 또는 $${X}=${-dx}$이므로 $x=${s.P[0]}$ 또는 $x=${s.Q[0]}$이고, 직선 $\\mathrm{CP}$의 식에서 $y=${s.P[1]}$ 또는 $y=${s.Q[1]}$이다.`,
            `한 점만 구하였거나 $y$좌표를 잘못 구하였다. 앞의 값이 틀려도 그 값으로 바르게 셈하였으면 다시 깎지 않는다.`,
            `두 점이 중심에 대하여 대칭임을 써서 다른 한 점을 구해도 된다.`,
            `두 값 가운데 하나만 써서 점 $\\mathrm{P}$를 하나만 구하였다.`,
            undefined,
            { evidence: "두 점의 좌표" },
          ],
          `따라서 점 $\\mathrm{P}$의 좌표는 ${answer}이다.`,
        ],
      });
    }
    const [R, x1, y1] = [A, B, C];
    const d = R / x1;
    return scrub({
      branch: BRANCH[1],
      form: 1,
      slots,
      answer,
      steps: [
        `점 $\\mathrm{P}$의 좌표를 문자로 두고 접선의 방정식을 그 문자로 쓴 뒤, $x$절편의 조건과 원의 방정식으로 두 좌표를 구한다.`,
        [
          `$\\mathrm{P}(x_{1}, y_{1})$이라 하면 $x_{1}^{2}+y_{1}^{2}=${R}$이고, 점 $\\mathrm{P}$에서의 접선은 $x_{1}x+y_{1}y=${R}$이다.`,
          `접선의 방정식을 세웠으나 계수나 우변의 상수를 잘못 놓았다.`,
          `반지름 $\\mathrm{OP}$가 접선에 수직임을 써서 접선의 식을 세워도 된다. 점 $(${d}, 0)$을 지나는 직선의 기울기를 $m$으로 두고 거리나 판별식으로 두 접선을 바르게 구하면 이 기준, 접점의 $x$좌표를 구하면 다음 기준의 점수를 준다.`,
          `우변의 $r^{2}$ 자리에 $r=${rootText(R)}$를 썼다.`,
          undefined,
          { evidence: "접선의 방정식" },
        ],
        [
          `$x$절편이 있으므로 $x_{1}\\ne 0$이고, $y=0$을 넣으면 $x$절편은 $\\dfrac{${R}}{x_{1}}$이므로 $\\dfrac{${R}}{x_{1}}=${d}$, 곧 $x_{1}=${x1}$이다.`,
          `$x$절편의 식은 세웠으나 $x_{1}$을 잘못 셈하였다. 앞의 식이 틀려도 그 식으로 바르게 셈하였으면 다시 깎지 않는다.`,
          `접선이 점 $(${d}, 0)$을 지나므로 $${d}x_{1}=${R}$로 구해도 된다.`,
          `$x$절편을 $\\dfrac{${R}}{y_{1}}$로 보아 $y_{1}$의 값으로 놓았다.`,
          undefined,
          { evidence: "$x_{1}$의 값" },
        ],
        [
          `$y_{1}^{2}=${R}-${x1 * x1}=${y1 * y1}$이므로 $y_{1}=${y1}$ 또는 $y_{1}=${-y1}$이다.`,
          `한 점만 구하였거나 $y_{1}$을 잘못 셈하였다. 앞의 $x_{1}$이 틀려도 그 값으로 바르게 셈하였으면 다시 깎지 않는다.`,
          `두 점이 $x$축에 대하여 대칭임을 써서 다른 한 점을 구해도 된다.`,
          `$y_{1}$의 두 값 가운데 양수만 구하였다.`,
          undefined,
          { evidence: "두 점의 좌표" },
        ],
        `따라서 점 $\\mathrm{P}$의 좌표는 ${answer}이다.`,
      ],
    });
  },
  check([C0, L0], form) {
    const got = byText(form, String(C0), String(L0));
    // 채점 줄마다의 사실 — 평행: 직선 CP 의 기울기 · (x − h)² · 다른 점의 x 좌표 / 절편: r² · x₁ · y₁²
    return res(got.answer, ...got.facts);
  },
});

function slotsOf(...g: Args): [string, string] {
  const [br, h, k, A, B, C] = g;
  if (br === 0) {
    const R = A * A * (B * B + C * C);
    return [standard(h, k, R), lineOf(B, C, 0)];
  }
  return [`x^{2}+y^{2}=${A}`, String(A / B)];
}

/** 인쇄된 원과 조건으로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, C0: string, L0: string) {
  const c = readEq(C0.trim());
  if (form === 0) {
    const [a, b, c0] = readLine(L0.trim());
    need(c0 === 0 && a !== 0 && b !== 0, "직선을 읽을 수 없습니다.");
    // 중심에서 (a, b) 방향으로 반지름만큼
    const t = Math.sqrt(c.r2 / (a * a + b * b));
    need(Number.isInteger(t), "접점이 정수 좌표가 아닙니다.");
    const P = [c.h + t * a, c.k + t * b] as const;
    const Q = [c.h - t * a, c.k - t * b] as const;
    const first = P[0] - c.h > 0 ? [P, Q] : [Q, P];
    const dx = t * Math.abs(a);
    return {
      answer: answerOf(
        first[0] as readonly [number, number],
        first[1] as readonly [number, number],
      ),
      facts: [
        [num(b, a)],
        [num(dx * dx)],
        [num((first[1] as readonly [number, number])[0])],
      ],
    };
  }
  const d = Number(L0.trim());
  need(Number.isInteger(d) && d !== 0, "x절편을 읽을 수 없습니다.");
  need(c.h === 0 && c.k === 0, "원점 중심이 아닙니다.");
  const x1 = c.r2 / d;
  const y2 = c.r2 - x1 * x1;
  const y1 = Math.sqrt(y2);
  need(
    Number.isInteger(x1) && Number.isInteger(y1),
    "접점이 정수 좌표가 아닙니다.",
  );
  return {
    answer: answerOf([x1, y1], [x1, -y1]),
    facts: [[num(c.r2)], [num(x1)], [num(y2)]],
  };
}
