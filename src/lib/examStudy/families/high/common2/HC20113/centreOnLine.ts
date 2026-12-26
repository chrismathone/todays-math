/**
 * 13-4 두 원의 교점을 지나고 중심이 직선 위에 있는 원 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «f + kg».
 *
 * 판단: 두 원의 교점을 지나는 원은 f + kg = 0(k ≠ −1) → 양변을 (1 + k) 로 나눈 일반형에서 중심의 좌표를 k 의 분수식으로 →
 * 직선의 방정식에 넣어 k 의 일차방정식 → 그 원의 반지름의 제곱이나 중심.
 * 이 꼴은 원 g = 0 을 나타내지 못한다(총괄 1) — k 는 정수이고 0, −1 이 아니어서 구하는 원은 두 원과 다르다. 두 원의 중심이 모두 직선 위에
 * 있으면 k 가 정해지지 않아 뺀다.
 * 갈래: 직선이 좌표축에 평행 / 기울어짐. 묻는 것: 반지름의 길이의 제곱 / 중심의 좌표의 합.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): 중심의 부호를 바꿔 직선에 넣음 · (1 + k) 로 나누지 않고 중심을 읽음.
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

const KEY = "two-circle-centre-on-line";
/** 갈래(0 축에 평행 · 1 기울어짐) · 묻는 것(0 반지름의 제곱 · 1 중심의 좌표의 합) · 두 원 · 직선 lx + my + c = 0 */
type Args = [
  br: number,
  ask: number,
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
  l: number,
  m: number,
  c: number,
];
const BRANCH = ["직선이 좌표축에 평행", "직선이 기울어짐"] as const;
const ASK = [
  "이 원의 반지름의 길이를 $r$라 할 때, $r^{2}$의 값을 구하시오.",
  "이 원의 중심의 좌표를 $(a, b)$라 할 때, $a+b$의 값을 구하시오.",
] as const;

const askOf = (ask: number, A: number, B: number, C: number) =>
  ask ? -A / 2 - B / 2 : (A * A) / 4 + (B * B) / 4 - C;

/** f + kg 의 k 에서 (1 + k) 로 나눈 일반형의 묻는 값(k = −1 이면 NaN) */
function valueAt(
  ask: number,
  f: readonly number[],
  g: readonly number[],
  k: number,
) {
  const d = 1 + k;
  if (!Number.isFinite(k) || d === 0) return NaN;
  return askOf(
    ask,
    (f[0]! + k * g[0]!) / d,
    (f[1]! + k * g[1]!) / d,
    (f[2]! + k * g[2]!) / d,
  );
}

function solve(...g: Args) {
  const [, ask, h1, k1, R1, h2, k2, R2, l, m, c] = g;
  const f = general(h1, k1, R1);
  const gg = general(h2, k2, R2);
  // 중심 (−(A₁ + kA₂)/(2(1 + k)), …) 을 lx + my + c = 0 에 넣고 −2(1 + k) 를 곱하면 l(A₁ + kA₂) + m(B₁ + kB₂) − 2c(1 + k) = 0
  const top = l * f[0] + m * f[1] - 2 * c;
  const bottom = l * gg[0] + m * gg[1] - 2 * c;
  const k = bottom === 0 ? NaN : -top / bottom;
  const answer = valueAt(ask, f, gg, k);
  // 중심의 부호를 바꿔 넣음: l(A₁ + kA₂) + m(B₁ + kB₂) + 2c(1 + k) = 0 · (1 + k) 로 나누지 않음: l(A₁ + kA₂) + m(B₁ + kB₂) − 2c = 0
  const signK = (() => {
    const b = l * gg[0] + m * gg[1] + 2 * c;
    return b === 0 ? NaN : -(l * f[0] + m * f[1] + 2 * c) / b;
  })();
  const undivK = (() => {
    const b = l * gg[0] + m * gg[1];
    return b === 0 ? NaN : -(l * f[0] + m * f[1] - 2 * c) / b;
  })();
  const slips = [valueAt(ask, f, gg, signK), valueAt(ask, f, gg, undivK)];
  // 검토 HC20113a 가 — 핵심 실수: 두 식을 더하기만(k = 1) · 구한 k 를 반대 식에 붙임(kf + g) · 주어진 원의 값을 그대로
  const core = [
    valueAt(ask, f, gg, 1),
    valueAt(ask, gg, f, k),
    askOf(ask, f[0], f[1], f[2]),
    askOf(ask, gg[0], gg[1], gg[2]),
  ];
  return { f, gg, top, bottom, k, answer, slips, signK, undivK, core };
}

function bad(...g: Args): string | false {
  const [br, , h1, k1, R1, h2, k2, R2, l, m, c] = g;
  if ((br === 0) !== (l === 0 || m === 0)) return "갈래와 직선이 맞지 않음";
  if (l === 0 && m === 0) return "직선이 아님";
  if (h1 === h2 && k1 === k2) return "중심이 같음";
  if (!meetTwice(h1, k1, R1, h2, k2, R2)) return "두 점에서 만나지 않음";
  if (usedBefore(h1, k1, R1) || usedBefore(h2, k2, R2))
    return "앞 차시가 쓴 원";
  // 두 원의 중심의 x (y) 좌표가 모두 0 이면 중심의 그 좌표가 늘 0 이라 직선의 그 계수가 답에 쓰이지 않는다(변조)
  if ((l !== 0 && h1 === 0 && h2 === 0) || (m !== 0 && k1 === 0 && k2 === 0))
    return "직선의 계수가 답에 쓰이지 않음";
  if (l * h1 + m * k1 + c === 0 || l * h2 + m * k2 + c === 0)
    return "주어진 원의 중심이 직선 위";
  const s = solve(...g);
  if (!Number.isInteger(s.k) || s.k === 0 || s.k === -1)
    return "k 가 0, −1 이 아닌 정수가 아님";
  const d = 1 + s.k;
  const [A, B, C] = [0, 1, 2].map((i) => (s.f[i]! + s.k * s.gg[i]!) / d) as [
    number,
    number,
    number,
  ];
  if (![A / 2, B / 2, C].every(Number.isInteger))
    return "구하는 원의 중심 · 상수항이 정수가 아님";
  const r2 = (A * A) / 4 + (B * B) / 4 - C;
  if (r2 <= 0) return "원이 아님";
  if (usedBefore(-A / 2, -B / 2, r2)) return "앞 차시가 쓴 원";
  if (
    [...s.f, ...s.gg].some((v) => Math.abs(v) > 30) ||
    [A, B, C].some((v) => Math.abs(v) > 30)
  )
    return "계수가 큼";
  if (s.answer === 0 || Math.abs(s.answer) > 99) return "답이 0 이거나 큼";
  // 직선의 계수 하나를 바꿔도 답이 같으면 그 수가 답에 쓰이지 않는다(변조 — 두 중심의 한 좌표가 같을 때 생긴다)
  for (const [dl, dm, dc] of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0, -2 * m, 0],
  ] as const) {
    if (dl === 0 && dm === 0 && dc === 0) continue;
    // 축에 평행한 직선은 x = v · y = v 로 인쇄되어 v 만 발문에 나온다
    if ((l === 0 || m === 0) && dc === 0) continue;
    const t = solve(br, g[1], h1, k1, R1, h2, k2, R2, l + dl, m + dm, c + dc);
    if (Number.isFinite(t.answer) && Math.abs(t.answer - s.answer) < 1e-9)
      return "직선의 계수가 답에 쓰이지 않음";
  }
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if (s.core.some((v) => Math.abs(v - s.answer) < 1e-9))
    return "핵심 실수의 값이 정답과 같다";
  // 검토 HC20113b 가 — 구하는 값이 k 와 관계없이 정해지면 k 를 틀려도 정답이 나온다. 축에 평행한 직선은 중심의 한 좌표를
  // 직선에서 바로 읽으므로, 다른 좌표가 k 와 관계없으면(두 중심의 그 좌표가 같으면) 중심의 좌표의 합이 k 없이 나온다.
  const wrong = [s.k + 1, s.k + 2, s.k - 2].filter((kk) => kk !== -1);
  if (
    wrong.every(
      (kk) => Math.abs(valueAt(g[1], s.f, s.gg, kk) - s.answer) < 1e-9,
    )
  )
    return "구하는 값이 k 와 관계없이 정해짐";
  if (g[1] === 1 && (l === 0 || m === 0)) {
    const read = (kk: number) =>
      m === 0
        ? -c / l - (s.f[1]! + kk * s.gg[1]!) / (2 * (1 + kk))
        : -c / m - (s.f[0]! + kk * s.gg[0]!) / (2 * (1 + kk));
    if (wrong.every((kk) => Math.abs(read(kk) - s.answer) < 1e-9))
      return "직선에서 읽은 좌표로 k 없이 답이 나옴";
  }
  if ([...s.f, ...s.gg, l, m, c].map(Math.abs).includes(Math.abs(s.answer)))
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
/** 직선 lx + my + c = 0: 축에 평행은 x = v · y = v(계수 1), 기울어짐은 l > 0 이고 공약수가 1 */
const LINES: [number, number, number][] = [
  ...span(-6, 6).flatMap((v): [number, number, number][] => [
    [1, 0, -v],
    [0, 1, -v],
  ]),
  ...span(1, 3)
    .flatMap((l) =>
      span(-3, 3)
        .filter((m) => m !== 0)
        .flatMap((m) =>
          span(-6, 6).map((c): [number, number, number] => [l, m, c]),
        ),
    )
    .filter(([l, m, c]) => {
      const gcd = (a: number, b: number): number =>
        b ? gcd(b, a % b) : Math.abs(a);
      return gcd(gcd(l, m), c) === 1;
    }),
];
/** 검토(HC20113a)를 지난 조건. 48(두 식을 더하기만 해도 정답 — 검토의 새 원 (x+3)²+y²=20 은 앞 차시가 쓴 원이라 다른 수) · 50 · 52(k 가 −2 에 몰림 — 양수 k)를 바꿨다. 기울어진 직선 쪽 49 도 양수 k 로 바꿔 보았으나 두 중심의 x 좌표가 같아 직선의 y 계수가 답에 쓰이지 않아(변조) 되돌리고 축에 평행한 50 을 바꿨다. 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [1, 0, 0, -2, 8, 2, 3, 11, 1, -1, 4],
  [0, 0, 0, 2, 8, -3, -4, 26, 1, 0, 2],
  [1, 0, -4, 4, 25, 2, 4, 26, 1, -3, 4],
  [0, 1, -1, 0, 7, 2, 3, 7, 1, 0, -1],
  [1, 0, 4, -2, 23, 4, 1, 18, 1, -2, 4],
  [0, 1, -1, -4, 17, 0, 4, 24, 1, 0, -1],
  [1, 1, -4, 0, 5, -2, 2, 15, 3, -1, 6],
  [0, 0, -1, -4, 17, 4, 1, 22, 1, 0, -3],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    samplePairs(KEY, 100, 5)
      .flatMap((cc) => {
        // k 가 정수인 직선만 `bad` 에 넘긴다(같은 결과 · 범위 시험의 시간)
        const [A1, B1] = general(cc[0], cc[1], cc[2]);
        const [A2, B2] = general(cc[3], cc[4], cc[5]);
        return LINES.flatMap(([l, m, c]) => {
          const bottom = l * A2 + m * B2 - 2 * c;
          return bottom !== 0 && (l * A1 + m * B1 - 2 * c) % bottom === 0
            ? [0, 1].map((ask): Args => [
                l === 0 || m === 0 ? 0 : 1,
                ask,
                ...cc,
                l,
                m,
                c,
              ])
            : [];
        });
      })
      .filter((a) => !bad(...a)),
  ));

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const lineText = (l: number, m: number, c: number) =>
  m === 0
    ? `x=${ft(-c / l)}`
    : l === 0
      ? `y=${ft(-c / m)}`
      : `${poly([
          [l, "x"],
          [m, "y"],
          [c, ""],
        ])}=0`;
/** 분수식의 글: 분자 p + qk, 분모 r(1 + k) — 공약수로 약분한다(검토 HC20113a 마) */
const gcd3 = (a: number, b: number): number =>
  b ? gcd3(b, a % b) : Math.abs(a);
const frac = (p0: number, q0: number, r0: number) => {
  if (p0 === 0 && q0 === 0) return "0";
  const g = gcd3(gcd3(p0, q0), r0) || 1;
  const [p, q, r] = [p0 / g, q0 / g, r0 / g];
  // 분자가 분모의 배수(p + pk)이면 k 와 관계없는 수다(검토 HC20113b 마)
  if (p === q) return ft(p / r);
  return `\\dfrac{${poly([
    [p, ""],
    [q, "k"],
  ])}}{${r === 1 ? "1+k" : r === -1 ? "-(1+k)" : `${r}(1+k)`}}`;
};

export const centreOnLine = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 원의 교점을 지나고 중심이 직선 위에 있는 원",
  ability: "calculation",
  plan: "두 원의 교점을 지나는 원을 f + kg = 0 (k ≠ −1) 으로 놓고 양변을 1 + k 로 나눠 중심의 좌표를 k 의 식으로 쓴다. 중심을 주어진 직선의 방정식에 넣어 k 를 구하고 원을 정한다.",
  why: "f + kg = 0 의 중심은 k 에 따라 움직인다 — 그 중심이 주어진 직선 위에 있다는 조건이 k 에 대한 방정식 하나가 되어 원이 하나로 정해진다. x², y² 의 계수가 1 + k 이므로 중심을 읽기 전에 1 + k 로 나눠야 한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "f + kg",
  prompt: ASK.map(
    (q) =>
      `두 원 $@$, $@$의 두 교점을 지나고 중심이 직선 $@$ 위에 있는 원이 있다. ${q}`,
  ),
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 직선은 x = v, y = v(−6 ~ 6) 또는 lx + my + c = 0(l 1 ~ 3, m −3 ~ 3, c −6 ~ 6) · 두 원의 중심은 직선 위에 있지 않다 · k 는 0, −1 이 아닌 정수 · 구하는 원의 중심과 상수항이 정수 · 계수 30 이하",
    when: "중심의 부호를 바꿔 넣은 값 · (1 + k) 로 나누지 않고 중심을 읽은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "f + kg = 0 · (1 + k) 로 나눠 중심을 k 의 식으로 · 직선에 넣어 k · 완전제곱식",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(1).join("|"),
    same: (...a) => {
      const [, , h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 8,
    audit(...a) {
      const [, ask, h1, k1, R1, h2, k2, R2, l, m, c] = a;
      const got = byText(
        circleText(h1, k1, R1),
        circleText(h2, k2, R2),
        lineText(l, m, c),
        ask,
      );
      return got.value !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(1 + k 로 나눔)을 빼면 나누지 않고 중심을 읽은 값, 없으면 부호를 바꾼 값
    drop: (...a) => {
      const [sign, undiv] = solve(...a).slips as [number, number];
      return `$${ft(Number.isFinite(undiv) ? undiv : sign)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, h1, k1, R1, h2, k2, R2, l, m, c] = g;
    const s = solve(...g);
    const ft1 = circleText(h1, k1, R1);
    const ft2 = circleText(h2, k2, R2);
    const line = lineText(l, m, c);
    const d = 1 + s.k;
    const [A, B, C] = [0, 1, 2].map((i) => (s.f[i]! + s.k * s.gg[i]!) / d) as [
      number,
      number,
      number,
    ];
    const [X, Y] = [-A / 2, -B / 2];
    const r2 = X * X + Y * Y - C;
    // 중심 (−(A₁ + kA₂)/(2(1 + k)), −(B₁ + kB₂)/(2(1 + k)))
    const cx = frac(-s.f[0], -s.gg[0], 2);
    const cy = frac(-s.f[1], -s.gg[1], 2);
    const centre = `\\left(${cx}, ${cy}\\right)`;
    const into =
      m === 0
        ? `$${cx}=${ft(-c / l)}$`
        : l === 0
          ? `$${cy}=${ft(-c / m)}$`
          : `$${[
              [l, cx],
              [m, cy],
            ]
              .filter(([, t]) => t !== "0")
              .map(([v, t], i) => {
                const sign = (v as number) < 0 ? "-" : i ? "+" : "";
                const mag = Math.abs(v as number);
                return `${sign}${mag === 1 ? "" : `${mag}\\times`}${t}`;
              })
              .join("")}${c === 0 ? "" : c > 0 ? `+${c}` : c}=0$`;
    // 중심의 좌표는 늘 분모가 1 + k 로 약분된다(A = −2h) — 양변에 1 + k 를 곱한 식(검토 HC20113b 마)
    const lin = `${poly([
      [-s.top / 2, ""],
      [-s.bottom / 2, "k"],
    ])}=0`;
    const last = ask
      ? `따라서 중심의 좌표는 $${pt(X, Y)}$이므로 $a+b=${ft(s.answer)}$이다.`
      : `따라서 $r^{2}=${ft(r2)}$이다.`;
    return scrub({
      branch: BRANCH[br]!,
      form: ask,
      slots: [ft1, ft2, line],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `두 원의 교점을 지나는 원의 방정식은 $(${ft1.replace("=0", "")})+k(${ft2.replace("=0", "")})=0$ ($k\\neq-1$)으로 놓을 수 있다. $k=-1$이면 이차항이 지워져 직선이 되기 때문이다. 이 식은 둘째 원을 나타내지 못하지만, 둘째 원의 중심은 주어진 직선 위에 있지 않으므로 구하는 원은 둘째 원이 아니다.`,
        `$x^{2}$, $y^{2}$의 계수가 $1+k$이므로 양변을 $1+k$로 나누어 중심을 읽으면 중심의 좌표는 $${centre}$이다.`,
        `중심이 직선 $${line}$ 위에 있으므로 ${into}이고, 양변에 $1+k$를 곱하여 정리하면 $${lin}$, 곧 $k=${ft(s.k)}$이다.`,
        `$k=${ft(s.k)}$를 넣고 양변을 $${ft(d)}$로 나누면 $x^{2}+y^{2}${tail(A, B, C)}=0$이고, 완전제곱식으로 고치면 $${standard(X, Y, r2)}$이다.`,
        last,
      ],
    });
  },
  check([c1, c2, L], form) {
    const got = byText(String(c1), String(c2), String(L), form);
    // 사실: k · 구하는 원(일반형의 좌변)
    return res(num(got.value), [
      eq("k", num(got.k)),
      E(`x^{2}+y^{2}+(${got.A})x+(${got.B})y+(${got.C})`),
    ]);
  },
});

/** 인쇄된 직선 «x=v» · «y=v» · «lx+my+c=0» 을 (l, m, c) 로 */
function readLine(text: string): [number, number, number] {
  const [left, right] = text.split("=");
  need(right !== undefined, "직선을 읽을 수 없습니다.");
  const out = [0, 0, -Number(right)] as [number, number, number];
  need(Number.isFinite(out[2]), "직선을 읽을 수 없습니다.");
  const terms = left!.match(/[+-]?[^+-]+/g) ?? [];
  for (const t of terms) {
    const m = /^([+-]?)(\d*)([xy]?)$/.exec(t);
    need(!!m && (m[2] !== "" || m[3] !== ""), "직선을 읽을 수 없습니다.");
    const v = (m![1] === "-" ? -1 : 1) * (m![2] === "" ? 1 : Number(m![2]));
    out[m![3] === "x" ? 0 : m![3] === "y" ? 1 : 2] += v;
  }
  return out;
}

/** 인쇄된 두 원과 직선으로(저작 쪽 셈을 부르지 않는다): f + kg 의 중심 (−(A₁ + kA₂)/(2(1 + k)), …) 이 직선 위에 있는 k */
function byText(c1: string, c2: string, line: string, ask: number) {
  const [f, g] = [readEq(c1), readEq(c2)];
  const [l, m, c] = readLine(line);
  // l·X + m·Y + c = 0, X = −(f.A + k g.A)/(2(1 + k)) … → k(l g.A + m g.B − 2c) = −(l f.A + m f.B − 2c)
  const bottom = l * g.A + m * g.B - 2 * c;
  need(bottom !== 0, "k 가 정해지지 않습니다.");
  const k = -(l * f.A + m * f.B - 2 * c) / bottom;
  need(Number.isInteger(k) && k !== -1, "k 가 알맞지 않습니다.");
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
