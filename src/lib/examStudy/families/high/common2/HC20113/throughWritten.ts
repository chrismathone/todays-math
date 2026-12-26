/**
 * 13-9 두 원의 교점과 한 점을 지나는 원(과정) (응용 · 서술형 · 그림 없음). 설계 §3 · 묶음 «f + kg».
 *
 * 판단: 두 원의 교점을 지나는 도형 f + kg = 0 — k = −1 이면 이차항이 지워진 직선이라 원은 k ≠ −1(해설에 한 번, 총괄 1) →
 * 점을 넣어 k → 1 + k 로 나눈 일반형 → 완전제곱식. 점은 두 원 · 공통현 위에 있지 않아 k ≠ 0, −1 이고 구하는 원은 주어진 원과 다르다.
 * 묻는 것: 반지름의 길이의 제곱 / 중심의 좌표의 합(갈래 — 고르기의 «갈래당 절반»).
 * 채점(HC20111 첫 검토의 규칙): 부분 점수 칸에 «점수를 주지 않는다» 없음 · 앞 기준의 틀린 값을 바르게 이어 간 답은 다시 깎지 않는다.
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): ③ k 의 부호를 바꿈 · 1 + k 로 나누지 않음.
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:`(차시 공용).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  pairKey,
  poly,
  pt,
  readEq,
  samplePairs,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "two-circle-point-circle-written";
/** 묻는 것(0 반지름의 제곱 · 1 중심의 좌표의 합) · 두 원 · 점 */
type Args = [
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
const BRANCH = ["반지름의 길이의 제곱", "중심의 좌표의 합"] as const;
const ASK = [
  "이 원의 반지름의 길이를 $r$라 할 때, $r^{2}$의 값을 구하는 과정을 서술하시오.",
  "이 원의 중심의 좌표를 $(a, b)$라 할 때, $a+b$의 값을 구하는 과정을 서술하시오.",
] as const;

type Circle = { A: number; B: number; C: number };
const askOf = (ask: number, A: number, B: number, C: number) =>
  ask ? -A / 2 - B / 2 : (A * A) / 4 + (B * B) / 4 - C;

/** 두 원(인쇄된 글에서 읽은 것과 같은 꼴)과 점으로 k · 구하는 원 · 실수의 값 */
function core(f: Circle, g: Circle, p: number, q: number, ask: number) {
  const at = (e: Circle) => p * p + q * q + e.A * p + e.B * q + e.C;
  const [F, G] = [at(f), at(g)];
  const k = -F / G;
  const of = (kk: number) =>
    [f.A + kk * g.A, f.B + kk * g.B, f.C + kk * g.C, 1 + kk] as const;
  const [a, b, c, d] = of(k);
  const [A, B, C] = [a / d, b / d, c / d];
  const [X, Y] = [-A / 2, -B / 2];
  const r2 = X * X + Y * Y - C;
  const answer = askOf(ask, A, B, C);
  const [sa, sb, sc, sd] = of(-k);
  const slips = [
    sd === 0 ? NaN : askOf(ask, sa / sd, sb / sd, sc / sd),
    askOf(ask, a, b, c),
  ];
  // 검토 HC20113a 가 — 핵심 실수: 두 식을 더하기만(k = 1) · 구한 k 를 반대 식에 붙임(kf + g) · 주어진 원의 값을 그대로
  const on = (x: Circle, y: Circle, kk: number) =>
    1 + kk === 0
      ? NaN
      : askOf(
          ask,
          (x.A + kk * y.A) / (1 + kk),
          (x.B + kk * y.B) / (1 + kk),
          (x.C + kk * y.C) / (1 + kk),
        );
  const core2 = [
    on(f, g, 1),
    on(g, f, k),
    askOf(ask, f.A, f.B, f.C),
    askOf(ask, g.A, g.B, g.C),
  ];
  return { F, G, k, a, b, c, d, A, B, C, X, Y, r2, answer, slips, core2 };
}

const asGeneral = (h: number, k: number, R: number): Circle => {
  const [A, B, C] = general(h, k, R);
  return { A, B, C };
};
const solve = (...g: Args) => {
  const [ask, h1, k1, R1, h2, k2, R2, p, q] = g;
  return core(asGeneral(h1, k1, R1), asGeneral(h2, k2, R2), p, q, ask);
};

function bad(...g: Args): string | false {
  const [, h1, k1, R1, h2, k2, R2, p, q] = g;
  const s = solve(...g);
  if (s.F === 0 || s.G === 0) return "점이 주어진 원 위";
  if (s.F === s.G) return "점이 공통현 위(k = −1)";
  if (!Number.isInteger(s.k)) return "k 가 정수가 아님";
  if (![s.A / 2, s.B / 2, s.C].every(Number.isInteger))
    return "구하는 원의 중심 · 상수항이 정수가 아님";
  if (!(s.r2 > 0)) return "원이 아님";
  if (usedBefore(s.X, s.Y, s.r2)) return "앞 차시가 쓴 원";
  if (p === 0 && q === 0) return "원점(13-3 에서 다룬다)";
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  if ([A1, B1, C1, A2, B2, C2, s.A, s.B, s.C].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (s.answer === 0 || Math.abs(s.answer) > 99) return "답이 0 이거나 큼";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if (s.core2.some((v) => Math.abs(v - s.answer) < 1e-9))
    return "핵심 실수의 값이 정답과 같다";
  // 검토 HC20113b 가 — 구하는 값이 k 와 관계없이 정해지면 k 를 틀려도 정답이 나온다
  const at = (kk: number) =>
    askOf(
      g[0],
      (A1 + kk * A2) / (1 + kk),
      (B1 + kk * B2) / (1 + kk),
      (C1 + kk * C2) / (1 + kk),
    );
  if (
    [s.k + 1, s.k + 2, s.k - 2]
      .filter((kk) => kk !== -1)
      .every((kk) => Math.abs(at(kk) - s.answer) < 1e-9)
  )
    return "구하는 값이 k 와 관계없이 정해짐";
  if ([A1, B1, C1, A2, B2, C2, p, q].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

/** 검토(HC20113a)를 지난 조건. 66 · 67 은 k 가 −2 에 몰려(여섯 가운데 다섯) 양수 k(2 · 3)의 새 수로 바꿨다. 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [0, 4, 1, 11, -4, 3, 29, -3, -4],
  [1, -2, 3, 21, 3, 2, 7, 2, -2],
  [0, -1, 3, 4, -4, 0, 19, -4, -2],
  [1, 4, 3, 11, 4, -1, 11, 2, -2],
  [0, -3, -1, 15, -1, -3, 18, -5, -4],
  [1, -2, 3, 14, -1, -3, 7, -5, -2],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const c of samplePairs(KEY, 150, 15)) {
      const [f, g] = [asGeneral(c[0], c[1], c[2]), asGeneral(c[3], c[4], c[5])];
      for (const p of span(-5, 5))
        for (const q of span(-5, 5)) {
          const F = p * p + q * q + f.A * p + f.B * q + f.C;
          const G = p * p + q * q + g.A * p + g.B * q + g.C;
          if (G === 0 || F === G || F % G !== 0) continue;
          for (const ask of [0, 1]) {
            const a: Args = [ask, ...c, p, q];
            if (!bad(...a)) list.push(a);
          }
        }
    }
    const lanes = [0, 1].map((ask) =>
      list.filter((a) => a[0] === ask).slice(0, 400),
    );
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const throughWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "두 원의 교점과 한 점을 지나는 원(과정)",
  ability: "calculation",
  plan: "두 원의 교점을 지나는 도형을 f + kg = 0 으로 놓고 주어진 점을 넣어 k 를 구한다. x², y² 의 계수 1 + k 로 나누어 일반형으로 쓰고 완전제곱식으로 고친다.",
  why: "f = 0 과 g = 0 을 모두 만족시키는 점은 f + kg = 0 도 만족시킨다 — k ≠ −1 이면 이 식은 원이므로, 두 교점과 다른 한 점을 지나는 원은 그 점으로 k 를 정하면 하나로 정해진다.",
  concepts: [1, 3],
  pre: [],
  bundle: "f + kg",
  prompt: ASK.map(
    (qq) => `두 원 $@$, $@$의 두 교점과 점 $@$를 지나는 원이 있다. ${qq}`,
  ),
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 점은 원점이 아닌 -5 ~ 5 의 정수 좌표로 두 원과 공통현 위에 있지 않다 · k 는 정수 · 구하는 원의 중심과 상수항이 정수 · 계수 30 이하",
    when: "k 의 부호를 바꾼 값 · 1 + k 로 나누지 않고 읽은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "f + kg = 0 · 점 넣어 k · 1 + k 로 나눔 · 완전제곱식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 6,
    audit(...a) {
      const [ask, h1, k1, R1, h2, k2, R2, p, q] = a;
      const got = core(
        readEq(circleText(h1, k1, R1)),
        readEq(circleText(h2, k2, R2)),
        p,
        q,
        ask,
      );
      return got.answer !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(f + kg = 0)을 빼면 1 + k 로 나누지 않고 읽은 값
    drop: (...a) => `$${ft(solve(...a).slips[1]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [ask, h1, k1, R1, h2, k2, R2, p, q] = g;
    const s = solve(...g);
    const f = circleText(h1, k1, R1);
    const gg = circleText(h2, k2, R2);
    const raw = `${poly([
      [s.d, "x^{2}"],
      [s.d, "y^{2}"],
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    const last = ask
      ? `따라서 중심의 좌표는 $${pt(s.X, s.Y)}$이므로 $a+b=${ft(s.answer)}$이다.`
      : `따라서 $r^{2}=${ft(s.r2)}$이다.`;
    return scrub({
      branch: BRANCH[ask]!,
      form: ask,
      slots: [f, gg, pt(p, q)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 원의 교점을 지나는 도형을 $f+kg=0$ 꼴로 놓고 주어진 점으로 $k$를 정한 뒤, $x^{2}$, $y^{2}$의 계수로 나누어 완전제곱식으로 고친다.`,
        [
          `두 원의 교점을 지나는 도형의 방정식은 $(${f.replace("=0", "")})+k(${gg.replace("=0", "")})=0$ ($k$는 실수)으로 놓을 수 있다. $k=-1$이면 이차항이 지워져 직선이 되므로 구하는 원은 $k\\neq-1$인 경우이다. 이 식은 둘째 원을 나타내지 못하지만, 주어진 점이 둘째 원 위에 있지 않으므로 구하는 원은 둘째 원이 아니다. 점 $${pt(p, q)}$를 넣으면 $${ft(s.F)}${s.G < 0 ? "" : "+"}${ft(s.G)}k=0$이므로 $k=${ft(s.k)}$이다.`,
          `$f+kg=0$으로 놓고 점을 넣었으나 $k$의 값을 잘못 구하였다.`,
          `두 식에 점을 넣은 값을 먼저 구하여 $k$에 대한 식을 세워도 되고, $f+k\\times(\\text{공통현의 식})=0$으로 놓아도 된다. 두 교점의 좌표를 구하여 세 점을 지나는 원의 방정식을 연립하여 세우거나, 중심을 두 원의 중심을 잇는 직선 위의 점으로 놓고 교점과 주어진 점까지의 거리가 같음을 써도 된다. 식을 바르게 세우면 이 기준, 원을 정하는 값을 바르게 구하면 다음 기준의 점수를 준다. $k\\neq-1$임이나 구하는 원이 둘째 원이 아님을 적지 않아도 만점이다.`,
          `점을 넣어 얻은 식에서 $k$의 부호를 바꾸었다.`,
          undefined,
          { evidence: "f + kg 에 점을 넣어 구한 k" },
        ],
        [
          `$k=${ft(s.k)}$를 넣어 정리하면 $${raw}$이고, 양변을 $${ft(s.d)}$로 나누면 $x^{2}+y^{2}${tail(s.A, s.B, s.C)}=0$이다.`,
          `$k$를 넣어 정리했으나 $${ft(s.d)}$로 나누는 과정에서 일차항이나 상수항의 값을 잘못 구하였다. 앞 기준의 $k$가 틀렸어도 그 값으로 바르게 정리했으면 여기서 다시 깎지 않는다.`,
          `$x^{2}$, $y^{2}$의 계수로 나누지 않고 바로 완전제곱식으로 고쳐도 된다. 앞 기준의 다른 풀이로 원을 정하는 값을 바르게 구했으면 이 기준의 점수를 준다.`,
          `$x^{2}$, $y^{2}$의 계수 $${ft(s.d)}$로 나누지 않고 일차항과 상수항을 그대로 읽었다.`,
          undefined,
          { evidence: "계수로 나눈 원의 방정식" },
        ],
        [
          `완전제곱식으로 고치면 $${standard(s.X, s.Y, s.r2)}$이므로 중심은 $${pt(s.X, s.Y)}$, 반지름의 길이의 제곱은 $${ft(s.r2)}$이다.`,
          `완전제곱식으로 고쳤으나 중심의 부호나 반지름의 길이의 제곱을 잘못 읽었다. 앞 기준의 식이 틀렸어도 그 식에서 바르게 읽었으면 여기서 다시 깎지 않는다.`,
          ask
            ? `일반형의 계수에서 중심을 바로 읽어도 된다. 반지름의 길이를 따로 적지 않아도 만점이다.`
            : `일반형의 계수에서 반지름의 길이의 제곱을 바로 구해도 된다. 중심의 좌표를 따로 적지 않아도 만점이다.`,
          ask
            ? `중심의 좌표를 일차항의 계수의 부호만 바꾼 값으로 읽었다.`
            : `반지름의 길이의 제곱을 반지름의 길이로 보았다.`,
          undefined,
          { evidence: "원의 중심과 반지름의 길이" },
        ],
        last,
      ],
    });
  },
  check([c1, c2, P0], form) {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(
      String(P0).replace(/\\left|\\right/g, ""),
    );
    need(!!m, "점을 읽을 수 없습니다.");
    const got = core(
      readEq(String(c1)),
      readEq(String(c2)),
      Number(m![1]),
      Number(m![2]),
      form,
    );
    need(Number.isInteger(got.k) && got.d !== 0, "k 가 알맞지 않습니다.");
    need(Number.isInteger(got.answer), "정수가 아닙니다.");
    // 채점 줄마다의 사실: k · 나눈 일반형 · 표준형의 좌변
    return res(
      num(got.answer),
      [eq("k", num(got.k))],
      [E(`x^{2}+y^{2}+(${got.A})x+(${got.B})y+(${got.C})`)],
      [E(`(x-(${got.X}))^{2}+(y-(${got.Y}))^{2}`)],
    );
  },
});
