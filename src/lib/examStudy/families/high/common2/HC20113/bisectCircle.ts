/**
 * 13-7 다른 원의 둘레를 이등분하는 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «빼기».
 *
 * 판단: 원 C₁ 이 원 C₂ 의 둘레의 길이를 이등분 ⇔ 두 원의 공통현이 원 C₂ 의 지름 ⇔ 공통현이 원 C₂ 의 중심을 지난다 →
 * 두 식을 빼서 얻은 공통현의 방정식에 C₂ 의 중심을 넣는다. 발문에 «원 C₁ 이 원 C₂ 의 둘레의 길이를 이등분»을 적고(총괄 4), 거꾸로 읽어
 * C₁ 의 중심을 넣은 값이 정답과 다른지 시험한다.
 * 갈래: 미지수 하나(C₁ 의 상수항 a) / 지나는 점과 함께(C₁ 의 일차항의 계수 a, b — 묻는 것 a + b, 총괄 9 의 절반).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 거꾸로 C₁ 의 중심을 넣음 · C₂ 의 중심의 부호를 바꿈 · 두 식을 뺄 때 상수항을 더함.
 * 같은 문항 열쇠: 정해진 두 원의 짝 `h2f13:pair:`(차시 공용).
 */
import { E, coef, eq, int, minus, n as num, need, put, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  pairKey,
  pick,
  poly,
  pt,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "bisect-other-circle";
/** 갈래(0 상수항 a · 1 점과 a, b) · C₁ 의 중심 · C₁ 의 상수항(갈래 1) · C₂ · 점(갈래 1) */
type Args = [
  br: number,
  h1: number,
  k1: number,
  C1: number,
  h2: number,
  k2: number,
  R2: number,
  p: number,
  q: number,
];
const BRANCH = ["미지수 하나", "지나는 점과 함께"] as const;

/** 갈래 0: 상수항 a — 공통현 (A1 − A2)x + (B1 − B2)y + a − C2 = 0 이 점 (x0, y0) 을 지날 때의 a(상수항을 더하면 sign = 1) */
const constAt = (
  A1: number,
  B1: number,
  A2: number,
  B2: number,
  C2: number,
  x0: number,
  y0: number,
  sign = -1,
) => -((A1 - A2) * x0 + (B1 - B2) * y0) - sign * C2;

/** 갈래 1: a, b — 공통현이 (x0, y0) 을 지나고 C₁ 이 점 (p, q) 를 지남(상수항을 더하면 sign = 1) */
function abAt(
  C1: number,
  A2: number,
  B2: number,
  C2: number,
  x0: number,
  y0: number,
  p: number,
  q: number,
  sign = -1,
) {
  // (a − A2)x0 + (b − B2)y0 + C1 + sign·C2 = 0 · ap + bq = −(p² + q² + C1)
  const [r1, s1, t1] = [x0, y0, A2 * x0 + B2 * y0 - C1 - sign * C2];
  const [r2, s2, t2] = [p, q, -(p * p + q * q + C1)];
  const det = r1 * s2 - r2 * s1;
  if (det === 0) return undefined;
  return [(t1 * s2 - t2 * s1) / det, (r1 * t2 - r2 * t1) / det] as const;
}

/** 갈래 1 을 거꾸로 읽음: 공통현이 C₁ 의 중심 (−a/2, −b/2) 을 지남 — 점의 식으로 b 를 a 로 놓은 이차방정식의 근마다 a + b */
function reversedSums(
  C1: number,
  A2: number,
  B2: number,
  C2: number,
  p: number,
  q: number,
): number[] {
  // a² + b² − A2·a − B2·b = 2(C1 − C2) · b = u + v·a (점의 식)
  if (q === 0) return [];
  const [u, v] = [-(p * p + q * q + C1) / q, -p / q];
  const [A, B, C] = [
    1 + v * v,
    2 * u * v - A2 - B2 * v,
    u * u - B2 * u - 2 * (C1 - C2),
  ];
  const D = B * B - 4 * A * C;
  if (D < 0) return [];
  return [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)].map(
    (a) => a + u + v * a,
  );
}

function solve(...g: Args) {
  const [br, h1, k1, C1g, h2, k2, R2, p, q] = g;
  const [A2, B2, C2] = general(h2, k2, R2);
  if (br === 0) {
    const [A1, B1] = [-2 * h1, -2 * k1];
    const a = constAt(A1, B1, A2, B2, C2, h2, k2);
    const r1 = h1 * h1 + k1 * k1 - a;
    const slips = [
      constAt(A1, B1, A2, B2, C2, h1, k1),
      constAt(A1, B1, A2, B2, C2, -h2, -k2),
      constAt(A1, B1, A2, B2, C2, h2, k2, 1),
    ];
    return {
      A1,
      B1,
      C1: a,
      A2,
      B2,
      C2,
      a,
      b: B1,
      r1,
      answer: a,
      slips,
      unknowns: [a],
    };
  }
  const [A1, B1] = [-2 * h1, -2 * k1];
  const r1 = h1 * h1 + k1 * k1 - C1g;
  const flip = abAt(C1g, A2, B2, C2, -h2, -k2, p, q);
  const add = abAt(C1g, A2, B2, C2, h2, k2, p, q, 1);
  const slips = [
    ...reversedSums(C1g, A2, B2, C2, p, q),
    flip ? flip[0] + flip[1] : NaN,
    add ? add[0] + add[1] : NaN,
  ];
  return {
    A1,
    B1,
    C1: C1g,
    A2,
    B2,
    C2,
    a: A1,
    b: B1,
    r1,
    answer: A1 + B1,
    slips,
    unknowns: [A1, B1],
  };
}

function bad(...g: Args): string | false {
  const [br, h1, k1, C1g, h2, k2, R2, p, q] = g;
  if (br === 0 && (C1g !== 0 || p !== 0 || q !== 0))
    return "갈래 0 은 상수항 · 점을 쓰지 않음";
  // 중심의 한 좌표가 0 이면 C₁ 의 그 계수가 답에 쓰이지 않는다(변조)
  if (h2 === 0 || k2 === 0) return "C₂ 의 중심이 축 위";
  if (h1 === 0 || k1 === 0) return "C₁ 의 중심이 축 위";
  if (h1 === h2 && k1 === k2) return "중심이 같음";
  if (usedBefore(h2, k2, R2)) return "앞 차시가 쓴 원";
  const s = solve(...g);
  if (!(s.r1 > 0)) return "C₁ 이 원이 아님";
  if (usedBefore(h1, k1, s.r1)) return "앞 차시가 쓴 원";
  if (br === 1) {
    if (p * p + q * q + s.A1 * p + s.B1 * q + C1g !== 0)
      return "점이 C₁ 위에 있지 않음";
    if ((p - h2) ** 2 + (q - k2) ** 2 === R2) return "점이 C₂ 위";
    if (h2 * q - k2 * p === 0) return "a, b 가 하나로 정해지지 않음";
    // C₂ 의 중심이 (c, c) 이면 중심을 넣은 식만으로 a + b 가 정해져 점이 쓰이지 않는다
    if (h2 === k2) return "중심을 넣은 식만으로 a + b";
    if (p === 0 || q === 0) return "점의 한 좌표가 0";
    if (C1g === 0) return "C₁ 의 상수항이 0";
    // 공통현이 C₂ 의 중심을 지나는지(저작 쪽 확인)
    if ((s.A1 - s.A2) * h2 + (s.B1 - s.B2) * k2 + C1g - s.C2 !== 0)
      return "공통현이 C₂ 의 중심을 지나지 않음";
  }
  if ([s.A1, s.B1, s.C1, s.A2, s.B2, s.C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (s.answer === 0) return "답이 0";
  if (
    !s.slips.some(
      (x) =>
        Number.isFinite(x) &&
        x !== s.answer &&
        Math.abs(x * 60 - Math.round(x * 60)) < 1e-9,
    )
  )
    return "끝까지 셈한 실수의 값이 없음";
  if (s.slips.some((v) => Number.isFinite(v) && Math.abs(v - s.answer) < 1e-9))
    return "실수의 값이 정답과 같다";
  const printed = br
    ? [s.C1, s.A2, s.B2, s.C2, p, q]
    : [s.A1, s.B1, s.A2, s.B2, s.C2];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

/** 검토(HC20113a)를 지난 조건(통과 — 바꾼 것 없음). 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [1, 4, -2, -29, 4, 3, 24, -3, -2],
  [0, -1, -4, 0, -3, -2, 12, 0, 0],
  [1, 2, 2, -29, -3, 3, 11, -4, 3],
  [0, 1, 4, 0, -3, 4, 18, 0, 0],
  [1, -1, 4, 1, -4, 4, 7, -5, 4],
  [0, -2, 3, 0, -2, -1, 23, 0, 0],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const zero: Args[] = [];
    const one: Args[] = [];
    for (const h2 of span(-4, 4))
      for (const k2 of span(-4, 4))
        for (const R2 of span(2, 30))
          for (const h1 of span(-4, 4))
            for (const k1 of span(-4, 4)) {
              const z: Args = [0, h1, k1, 0, h2, k2, R2, 0, 0];
              if (!bad(...z)) zero.push(z);
              // 갈래 1: C₁ 의 상수항은 공통현이 C₂ 의 중심을 지나도록 정해진다
              const [A2, B2, C2] = general(h2, k2, R2);
              const C1 = C2 - (-2 * h1 - A2) * h2 - (-2 * k1 - B2) * k2;
              const r1 = h1 * h1 + k1 * k1 - C1;
              if (!(r1 > 0)) continue;
              const R = Math.floor(Math.sqrt(r1));
              for (const dx of span(-R, R)) {
                const dy2 = r1 - dx * dx;
                const dy = Math.round(Math.sqrt(dy2));
                if (dy * dy !== dy2) continue;
                for (const sy of dy ? [dy, -dy] : [0]) {
                  const o: Args = [1, h1, k1, C1, h2, k2, R2, h1 + dx, k1 + sy];
                  if (
                    Math.abs(h1 + dx) <= 6 &&
                    Math.abs(k1 + sy) <= 6 &&
                    !bad(...o)
                  )
                    one.push(o);
                }
              }
            }
    const [a, b] = [pick(zero, `${KEY}:0`, 400), pick(one, `${KEY}:1`, 400)];
    const out: Args[] = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (i < b.length) out.push(b[i]!);
      if (i < a.length) out.push(a[i]!);
    }
    return out;
  })());

const c2Text = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const sgnTerm = (v: number, t: string) =>
  v === 0
    ? ""
    : `${v < 0 ? "-" : "+"}${Math.abs(v) === 1 && t ? "" : Math.abs(v)}${t}`;
const c1Text = (br: number, A1: number, B1: number, C1: number) =>
  br
    ? `x^{2}+y^{2}+ax+by${sgnTerm(C1, "")}=0`
    : `x^{2}+y^{2}${sgnTerm(A1, "x")}${sgnTerm(B1, "y")}+a=0`;

export const bisectCircle = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "다른 원의 둘레를 이등분하는 원",
  ability: "calculation",
  plan: "원 C₁ 이 원 C₂ 의 둘레의 길이를 이등분하면 두 원의 공통현이 원 C₂ 의 지름이므로 공통현이 C₂ 의 중심을 지난다. 두 식을 빼서 공통현의 방정식을 구하고 C₂ 의 중심을 넣는다.",
  why: "공통현은 두 원에 공통인 현이다 — 그 현이 원 C₂ 의 둘레를 똑같이 둘로 나누려면 C₂ 의 지름이어야 하고, 지름은 중심을 지난다. 이등분되는 원이 C₂ 이므로 넣는 중심은 C₂ 의 것이다.",
  concepts: [2],
  pre: [],
  bundle: "빼기",
  prompt: [
    "두 원 $C_{1}: @$, $C_{2}: @$에 대하여 원 $C_{1}$이 원 $C_{2}$의 둘레의 길이를 이등분할 때, 상수 $a$의 값을 구하시오.",
    "원 $C_{1}: @$이 점 $@$를 지나고 원 $C_{2}: @$의 둘레의 길이를 이등분할 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "C₁ · C₂ 의 중심은 -4 ~ 4 의 정수 좌표(두 중심 모두 축 위에 있지 않다) · C₂ 의 반지름의 제곱 2 ~ 30 · 점은 -6 ~ 6 의 정수 좌표로 두 좌표가 0 이 아니다 · C₁ 은 반지름의 제곱이 양수인 원 · 계수 30 이하",
    when: "거꾸로 C₁ 의 중심을 넣은 값 · C₂ 의 중심의 부호를 바꾼 값 · 상수항을 더한 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "둘레를 이등분 = 공통현이 중심을 지남 · 두 식 빼기 · 중심 넣기",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h1, k1, , h2, k2, R2] = a;
      const s = solve(...a);
      return [pairKey(h1, k1, s.r1, h2, k2, R2)];
    },
    count: 6,
    audit(...a) {
      const [br, h1, k1, C1, h2, k2, R2, p, q] = a;
      const s = solve(...a);
      const got = byText(
        br,
        c1Text(br, -2 * h1, -2 * k1, C1),
        c2Text(h2, k2, R2),
        pt(p, q),
      );
      return got.value !== s.answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(두 식을 빼면 공통현)을 빼면 거꾸로 C₁ 의 중심을 넣은 값, 없으면 C₂ 의 중심의 부호를 바꾼 값
    drop: (...a) => {
      const s = solve(...a);
      const v = s.slips.find(
        (x) =>
          Number.isFinite(x) &&
          x !== s.answer &&
          Math.abs(x * 60 - Math.round(x * 60)) < 1e-9,
      )!;
      return `$${ft(v)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h1, k1, C1g, h2, k2, R2, p, q] = g;
    const s = solve(...g);
    const first = c1Text(br, s.A1, s.B1, C1g);
    const second = c2Text(h2, k2, R2);
    const why = `원 $C_{1}$이 원 $C_{2}$의 둘레의 길이를 이등분하려면 두 원의 공통현이 원 $C_{2}$의 지름이어야 한다. 곧 공통현은 이등분되는 원 $C_{2}$의 중심을 지난다.`;
    const centre = `원 $C_{2}$의 방정식을 완전제곱식으로 고치면 $${standard(h2, k2, R2)}$이므로 중심은 $${pt(h2, k2)}$이다.`;
    if (br === 0) {
      const line = `${poly([
        [s.A1 - s.A2, "x"],
        [s.B1 - s.B2, "y"],
      ])}+a${sgnTerm(-s.C2, "")}=0`;
      const put0 = (s.A1 - s.A2) * h2 + (s.B1 - s.B2) * k2 - s.C2;
      return scrub({
        branch: BRANCH[0],
        form: 0,
        slots: [first, second],
        answer: `$${ft(s.answer)}$`,
        steps: [
          why,
          `두 식을 변끼리 빼면 공통현의 방정식은 $${line}$이다.`,
          centre,
          `공통현이 점 $${pt(h2, k2)}$를 지나므로 $x=${h2}$, $y=${k2}$를 넣으면 $${put0 === 0 ? "" : put0}+a=0$이고 $a=${ft(s.a)}$이다.`,
          `이때 원 $C_{1}$은 $${standard(h1, k1, s.r1)}$이므로 원이다. 따라서 $a=${ft(s.answer)}$이다.`,
        ],
      });
    }
    const ax = `(a${s.A2 === 0 ? "" : s.A2 < 0 ? `+${-s.A2}` : `-${s.A2}`})x`;
    const by = `(b${s.B2 === 0 ? "" : s.B2 < 0 ? `+${-s.B2}` : `-${s.B2}`})y`;
    const cc = C1g - s.C2;
    const chord = `${ax}+${by}${sgnTerm(cc, "")}=0`;
    // 중심을 넣은 식: h2(a − A2) + k2(b − B2) + cc = 0 → h2·a + k2·b = h2·A2 + k2·B2 − cc
    const eq1 = `${poly([
      [h2, "a"],
      [k2, "b"],
    ])}=${h2 * s.A2 + k2 * s.B2 - cc}`;
    const eq2 = `${poly([
      [p, "a"],
      [q, "b"],
    ])}=${-(p * p + q * q + C1g)}`;
    return scrub({
      branch: BRANCH[1],
      form: 1,
      slots: [first, pt(p, q), second],
      answer: `$${ft(s.answer)}$`,
      steps: [
        why,
        `두 식을 변끼리 빼면 공통현의 방정식은 $${chord}$이다.`,
        `${centre} 공통현이 이 점을 지나므로 $x=${h2}$, $y=${k2}$를 넣어 정리하면 $${eq1}$이다.`,
        `원 $C_{1}$이 점 $${pt(p, q)}$를 지나므로 $x=${p}$, $y=${q}$를 넣어 정리하면 $${eq2}$이다.`,
        `두 식을 연립하여 풀면 $a=${ft(s.a)}$, $b=${ft(s.b)}$이고, 이때 원 $C_{1}$은 $${standard(h1, k1, s.r1)}$이므로 원이다. 따라서 $a+b=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const [c1, x, y] = slots.map(String);
    const got = form ? byText(1, c1!, y!, x!) : byText(0, c1!, x!, "");
    // 사실: 미지수의 값
    return res(num(got.value), got.facts);
  },
});

/** 인쇄된 두 원(과 점)으로(저작 쪽 셈을 부르지 않는다): 두 식의 차에 C₂ 의 중심(과 점)을 넣어 미지수 */
function byText(br: number, c1: string, c2: string, point: string) {
  const side = (t: string) => {
    const [l, r = "0"] = t.split("=");
    return minus(E(l!), E(r));
  };
  const S2 = side(c2);
  const S1 = side(c1);
  // 두 식 모두 x², y² 의 계수가 1 이고 세제곱 항이 없는 원의 꼴
  for (const S of [S1, S2])
    need(
      int(coef(coef(S, "x", 2), "y", 0)) === 1 &&
        int(coef(coef(S, "y", 2), "x", 0)) === 1 &&
        int(coef(coef(S, "x", 3), "y", 0)) === 0 &&
        int(coef(coef(S, "y", 3), "x", 0)) === 0 &&
        int(coef(coef(S, "x", 1), "y", 1)) === 0,
      "원의 방정식이 아닙니다.",
    );
  const A2 = int(coef(coef(S2, "x", 1), "y", 0));
  const B2 = int(coef(coef(S2, "y", 1), "x", 0));
  const [h2, k2] = [-A2 / 2, -B2 / 2];
  const D = minus(S1, S2);
  const at = put(put(D, "x", h2), "y", k2);
  if (br === 0) {
    const [lin, con] = [int(coef(at, "a", 1)), int(coef(at, "a", 0))];
    need(lin !== 0, "a 가 지워집니다.");
    const value = -con / lin;
    need(Number.isInteger(value), "정수가 아닙니다.");
    return { value, facts: [eq("a", num(value))] };
  }
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(point.replace(/\\left|\\right/g, ""));
  need(!!m, "점을 읽을 수 없습니다.");
  const [p, q] = [Number(m![1]), Number(m![2])];
  const onP = put(put(side(c1), "x", p), "y", q);
  const row = (S: ReturnType<typeof E>) =>
    [
      int(coef(coef(S, "a", 1), "b", 0)),
      int(coef(coef(S, "b", 1), "a", 0)),
      -int(put(put(S, "a", 0), "b", 0)),
    ] as const;
  const [r1, s1, t1] = row(at);
  const [r2, s2, t2] = row(onP);
  const det = r1 * s2 - r2 * s1;
  need(det !== 0, "a, b 가 하나로 정해지지 않습니다.");
  const [a, b] = [(t1 * s2 - t2 * s1) / det, (r1 * t2 - r2 * t1) / det];
  need(Number.isInteger(a) && Number.isInteger(b), "정수가 아닙니다.");
  return { value: a + b, facts: [eq("a", num(a)), eq("b", num(b))] };
}
