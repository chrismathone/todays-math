/**
 * 13-3 두 원의 교점과 한 점을 지나는 원 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «f + kg».
 *
 * 판단: 두 원 f = 0 · g = 0 의 교점을 지나는 도형은 f + kg = 0(k 는 실수) — k = −1 이면 이차항이 지워진 직선(공통현), 그 밖에는 원.
 * 주어진 점을 넣어 k → (1 + k) 로 나눠 일반형 → 완전제곱식.
 * 이 꼴은 원 g = 0 을 나타내지 못한다(총괄 1) — 점은 두 원 위에도 공통현 위에도 있지 않게 골라 구하는 원은 늘 두 원과 다르고 k ≠ 0, −1 이다.
 * 갈래: 원점을 지남(상수항만으로 k — 가벼워 절반까지, 총괄 2) / 다른 점. 묻는 것: 반지름의 길이의 제곱 / 중심의 좌표의 합.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ③ k 의 부호를 바꿈 · (1 + k) 로 나누지 않고 계수를 읽음.
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:`(차시 공용).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  samplePairs,
  meetTwice,
  pairKey,
  poly,
  pt,
  readEq,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "two-circle-point-circle";
/** 갈래(0 원점 · 1 다른 점) · 묻는 것(0 반지름의 제곱 · 1 중심의 좌표의 합) · 두 원 · 점 */
type Args = [
  br: number,
  ask: number,
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
  p: number,
  q: number,
];
const BRANCH = ["원점을 지남", "원점이 아닌 점을 지남"] as const;
const ASK = [
  "이 원의 반지름의 길이를 $r$라 할 때, $r^{2}$의 값을 구하시오.",
  "이 원의 중심의 좌표를 $(a, b)$라 할 때, $a+b$의 값을 구하시오.",
] as const;

/** 일반형 x² + y² + Ax + By + C = 0 의 묻는 값 */
const askOf = (ask: number, A: number, B: number, C: number) =>
  ask ? -A / 2 - B / 2 : (A * A) / 4 + (B * B) / 4 - C;

function solve(...g: Args) {
  const [, ask, h1, k1, R1, h2, k2, R2, p, q] = g;
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  const F = p * p + q * q + A1 * p + B1 * q + C1;
  const G = p * p + q * q + A2 * p + B2 * q + C2;
  const k = -F / G;
  const of = (kk: number) =>
    [A1 + kk * A2, B1 + kk * B2, C1 + kk * C2, 1 + kk] as const;
  const [a, b, c, d] = of(k);
  const [A, B, C] = [a / d, b / d, c / d];
  const answer = askOf(ask, A, B, C);
  // ③ k 의 부호를 바꿈 · (1 + k) 로 나누지 않음
  const [sa, sb, sc, sd] = of(-k);
  const slips = [
    sd === 0 ? NaN : askOf(ask, sa / sd, sb / sd, sc / sd),
    askOf(ask, a, b, c),
  ];
  // 검토 HC20113a 가 — 핵심 실수: 두 식을 더하기만(k = 1) · 구한 k 를 반대 식에 붙임(kf + g) · 주어진 원의 값을 그대로
  const [ra, rb, rc, rd] = [k * A1 + A2, k * B1 + B2, k * C1 + C2, k + 1];
  const core = [
    askOf(ask, (A1 + A2) / 2, (B1 + B2) / 2, (C1 + C2) / 2),
    rd === 0 ? NaN : askOf(ask, ra / rd, rb / rd, rc / rd),
    askOf(ask, A1, B1, C1),
    askOf(ask, A2, B2, C2),
  ];
  return {
    A1,
    B1,
    C1,
    A2,
    B2,
    C2,
    F,
    G,
    k,
    a,
    b,
    c,
    d,
    A,
    B,
    C,
    answer,
    slips,
    core,
  };
}

function bad(...g: Args): string | false {
  const [br, , h1, k1, R1, h2, k2, R2, p, q] = g;
  if ((br === 0) !== (p === 0 && q === 0)) return "갈래와 점이 맞지 않음";
  if (h1 === h2 && k1 === k2) return "중심이 같음";
  if (!meetTwice(h1, k1, R1, h2, k2, R2)) return "두 점에서 만나지 않음";
  if (usedBefore(h1, k1, R1) || usedBefore(h2, k2, R2))
    return "앞 차시가 쓴 원";
  const s = solve(...g);
  if (s.F === 0 || s.G === 0) return "점이 주어진 원 위";
  if (s.F === s.G) return "점이 공통현 위(k = −1)";
  if (!Number.isInteger(s.k)) return "k 가 정수가 아님";
  if (![s.A / 2, s.B / 2, s.C].every(Number.isInteger))
    return "구하는 원의 중심 · 상수항이 정수가 아님";
  const r2 = (s.A * s.A) / 4 + (s.B * s.B) / 4 - s.C;
  if (r2 <= 0) return "원이 아님";
  if (usedBefore(-s.A / 2, -s.B / 2, r2)) return "앞 차시가 쓴 원";
  if ([s.A1, s.B1, s.C1, s.A2, s.B2, s.C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if ([s.A, s.B, s.C].some((v) => Math.abs(v) > 30))
    return "구하는 원의 계수가 큼";
  if (s.answer === 0 || Math.abs(s.answer) > 99) return "답이 0 이거나 큼";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if (s.core.some((v) => v === s.answer)) return "핵심 실수의 값이 정답과 같다";
  // 검토 HC20113b 가 — 구하는 값이 k 와 관계없이 정해지면 k 를 틀려도 정답이 나온다
  const at = (kk: number) =>
    askOf(
      g[1],
      (s.A1 + kk * s.A2) / (1 + kk),
      (s.B1 + kk * s.B2) / (1 + kk),
      (s.C1 + kk * s.C2) / (1 + kk),
    );
  if (
    [s.k + 1, s.k + 2, s.k - 2]
      .filter((kk) => kk !== -1)
      .every((kk) => Math.abs(at(kk) - s.answer) < 1e-9)
  )
    return "구하는 값이 k 와 관계없이 정해짐";
  if (
    [s.A1, s.B1, s.C1, s.A2, s.B2, s.C2, p, q]
      .map(Math.abs)
      .includes(Math.abs(s.answer))
  )
    return "답이 발문의 수와 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [1, 0].flatMap((br) =>
    [0, 1].map((ask) => list.filter((a) => a[0] === br && a[1] === ask)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 검토(HC20113a)를 지난 조건. 21 · 22 · 25 를 바꿨다(핵심 실수로도 정답 · k 가 −2 에 몰림) — 21 은 검토의 새 원 (x−3)²+y²=29 가 앞 차시가 쓴 원이라 다른 수(k = 4). 22 는 검토의 새 수(점 (2, 1))로 두면 «원점이 아닌 점» 갈래가 절반을 넘어 원점을 지나는 다른 수(k = −4)로 바꿨다. 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [1, 0, -1, -1, 12, 4, -1, 27, -1, -3],
  [0, 0, 0, 3, 21, 3, 0, 12, 0, 0],
  [1, 1, -2, -3, 21, 3, 1, 24, -2, 2],
  [0, 1, 0, 3, 21, 1, -4, 23, 0, 0],
  [1, 0, 2, 3, 7, -2, -1, 19, -4, 1],
  [0, 0, 0, 4, 19, -2, 0, 5, 0, 0],
  [1, 1, -4, 1, 22, 2, 2, 14, 0, -1],
  [0, 1, -1, -1, 12, 1, 0, 6, 0, 0],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    samplePairs(KEY, 100, 15)
      .flatMap((c) => {
        // k = −F/G 가 정수인 점만 `bad` 에 넘긴다(같은 결과 · 범위 시험의 시간)
        const [A1, B1, C1] = general(c[0], c[1], c[2]);
        const [A2, B2, C2] = general(c[3], c[4], c[5]);
        return span(-5, 5).flatMap((p) =>
          span(-5, 5).flatMap((q) => {
            const F = p * p + q * q + A1 * p + B1 * q + C1;
            const G = p * p + q * q + A2 * p + B2 * q + C2;
            return G !== 0 && F !== G && F % G === 0
              ? [0, 1].map((ask): Args => [
                  p === 0 && q === 0 ? 0 : 1,
                  ask,
                  ...c,
                  p,
                  q,
                ])
              : [];
          }),
        );
      })
      .filter((a) => !bad(...a)),
  ));

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const throughPoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 원의 교점과 한 점을 지나는 원",
  ability: "calculation",
  plan: "두 원의 교점을 지나는 도형을 f + kg = 0 으로 놓고 주어진 점을 넣어 k 를 구한다. x², y² 의 계수 1 + k 로 나누어 일반형으로 쓰고 완전제곱식으로 고친다.",
  why: "f = 0 과 g = 0 을 모두 만족시키는 점은 f + kg = 0 도 만족시킨다 — k ≠ −1 이면 이 식은 원이므로, 두 교점과 다른 한 점을 지나는 원은 그 점으로 k 를 정하면 하나로 정해진다.",
  concepts: [1, 3],
  pre: [],
  bundle: "f + kg",
  prompt: ASK.map(
    (q) => `두 원 $@$, $@$의 두 교점과 점 $@$를 지나는 원이 있다. ${q}`,
  ),
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 점은 -5 ~ 5 의 정수 좌표로 두 원과 공통현 위에 있지 않다 · k 는 정수 · 구하는 원의 중심과 상수항이 정수 · 계수 30 이하",
    when: "k 의 부호를 바꾼 값 · (1 + k) 로 나누지 않고 읽은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "f + kg = 0 으로 놓기 · 점 넣어 k · (1 + k) 로 나눔 · 완전제곱식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(1).join("|"),
    same: (...a) => {
      const [, , h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 8,
    audit(...a) {
      const [, ask, h1, k1, R1, h2, k2, R2, p, q] = a;
      const got = byText(
        circleText(h1, k1, R1),
        circleText(h2, k2, R2),
        pt(p, q),
        ask,
      );
      return got.value !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(f + kg = 0)을 빼면 k 의 부호를 바꾼다
    drop: (...a) => {
      const [sign, undivided] = solve(...a).slips as [number, number];
      // k = 1 이면 부호를 바꾼 −1 에서 이차항이 지워진다 — 그때는 나누지 않은 값
      return `$${ft(Number.isFinite(sign) ? sign : undivided)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, h1, k1, R1, h2, k2, R2, p, q] = g;
    const s = solve(...g);
    const f = circleText(h1, k1, R1);
    const gg = circleText(h2, k2, R2);
    const [X, Y] = [-s.A / 2, -s.B / 2];
    const r2 = X * X + Y * Y - s.C;
    const put = br
      ? `$${ft(s.F)}${s.G < 0 ? "" : "+"}${ft(s.G)}k=0$`
      : `$${ft(s.C1)}${s.C2 < 0 ? "" : "+"}${ft(s.C2)}k=0$`;
    const raw = `${poly([
      [s.d, "x^{2}"],
      [s.d, "y^{2}"],
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    const last = ask
      ? `따라서 중심의 좌표는 $${pt(X, Y)}$이므로 $a+b=${ft(s.answer)}$이다.`
      : `따라서 $r^{2}=${ft(r2)}$이다.`;
    return scrub({
      branch: BRANCH[br]!,
      form: ask,
      slots: [f, gg, pt(p, q)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 원의 교점을 지나는 도형의 방정식은 $(${f.replace("=0", "")})+k(${gg.replace("=0", "")})=0$ ($k$는 실수)으로 놓을 수 있다. $k=-1$이면 이차항이 지워져 직선이 되므로, 구하는 원은 $k\\neq-1$인 경우이다. 이 식은 둘째 원을 나타내지 못하지만, 주어진 점이 둘째 원 위에 있지 않으므로 구하는 원은 둘째 원이 아니다.`,
        `이 원이 점 $${pt(p, q)}$를 지나므로 $x=${p}$, $y=${q}$를 넣으면 ${put}이고 $k=${ft(s.k)}$이다.`,
        `$k=${ft(s.k)}$를 넣어 정리하면 $${raw}$이고, 양변을 $${ft(s.d)}$로 나누면 $x^{2}+y^{2}${tail(s.A, s.B, s.C)}=0$이다.`,
        `완전제곱식으로 고치면 $${standard(X, Y, r2)}$이다.`,
        last,
      ],
    });
  },
  check([c1, c2, P0], form) {
    const got = byText(String(c1), String(c2), String(P0), form);
    // 사실: k · 구하는 원(일반형의 좌변)
    return res(num(got.value), [
      eq("k", num(got.k)),
      E(`x^{2}+y^{2}+(${got.A})x+(${got.B})y+(${got.C})`),
    ]);
  },
});

/** 인쇄된 두 원과 점으로(저작 쪽 셈을 부르지 않는다): f + kg 에 점을 넣어 k → (1 + k) 로 나눈 원 */
function byText(c1: string, c2: string, point: string, ask: number) {
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(point);
  need(!!m, "점을 읽을 수 없습니다.");
  const [p, q] = [Number(m![1]), Number(m![2])];
  const [f, g] = [readEq(c1), readEq(c2)];
  const at = (e: { A: number; B: number; C: number }) =>
    p * p + q * q + e.A * p + e.B * q + e.C;
  const [F, G] = [at(f), at(g)];
  need(G !== 0 && F !== G, "점이 원 위이거나 공통현 위입니다.");
  const k = -F / G;
  need(Number.isInteger(k), "k 가 정수가 아닙니다.");
  const d = 1 + k;
  const [A, B, C] = [
    (f.A + k * g.A) / d,
    (f.B + k * g.B) / d,
    (f.C + k * g.C) / d,
  ];
  const value = askOf(ask, A, B, C);
  need(Number.isInteger(value), "정수가 아닙니다.");
  return { k, A, B, C, value };
}
