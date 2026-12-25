/**
 * 13-8 공통현의 길이(과정) (기본 · 서술형 · 그림 없음). 설계 §3 · 묶음 «길이».
 *
 * 판단: 두 식을 빼서 공통현의 방정식 → 첫 원의 중심에서 공통현까지의 거리 d → 중심에서 공통현에 내린 수선이 공통현을 이등분하므로
 * (공통현의 길이의 절반)² = r² − d² → 길이 $2\sqrt{r^{2}-d^{2}}$. 근호가 든 길이는 서술형에서만(설계 §2).
 * 채점(HC20111 첫 검토의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다 · 앞 기준의 틀린 값을 바르게 이어 간 답은 뒤 기준에서
 * 다시 깎지 않는다 · 교점을 직접 구해 두 점 사이의 거리로 구하는 풂 · 둘째 원의 중심과 반지름으로 구하는 풂도 받는다.
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): ① 두 식을 뺄 때 상수항을 더함 · ④ 2 배를 빠뜨림 · ⑤ 거리는 첫 원의 중심에서,
 * 반지름은 둘째 원의 것 · 거리에서 √(a² + b²) 로 나누지 않음.
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:` — 13-1 · 13-5 · 13-8 이 함께 쓴다(총괄 8).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  chordOnAxis,
  ft,
  gcd,
  general,
  pairKey,
  poly,
  pt,
  readEq,
  rootText,
  samplePairs,
  scrub,
  standard,
  tail,
} from "./kit";

const KEY = "common-chord-length-written";
/** 꼴(0 일반형 둘 · 1 둘째는 표준형) · 두 원 */
type Args = [
  form: number,
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
];

type Circle = {
  A: number;
  B: number;
  C: number;
  h: number;
  k: number;
  r2: number;
};
const asCircle = (h: number, k: number, R: number): Circle => {
  const [A, B, C] = general(h, k, R);
  return { A, B, C, h, k, r2: R };
};
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const isInt = (v: number) => Number.isFinite(v) && close(v, Math.round(v));

/** 공통현(공약수로 나누고 첫 계수 양수) · 거리 · 길이의 제곱 · 실수대로 끝까지 셈한 길이의 제곱 */
function core(c1: Circle, c2: Circle) {
  const [a0, b0, c0] = [c1.A - c2.A, c1.B - c2.B, c1.C - c2.C];
  const g0 =
    gcd(gcd(a0, b0), c0) * (a0 < 0 || (a0 === 0 && b0 < 0) ? -1 : 1) || 1;
  const [a, b, c] = [a0 / g0, b0 / g0, c0 / g0];
  const s = a * a + b * b;
  const n1 = a * c1.h + b * c1.k + c;
  const d2 = (n1 * n1) / s;
  const half2 = c1.r2 - d2;
  const L2 = 4 * half2;
  // ① 상수항을 더한 공통현 · ④ 절반 · ⑤ 둘째 원의 반지름 · √(a² + b²) 로 나누지 않음
  const nAdd = a0 * c1.h + b0 * c1.k + (c1.C + c2.C);
  // 검토 HC20113a 가 — 두 중심의 중점을 공통현의 중점으로 · 작은 원의 지름 · 제곱근을 빠뜨림(m² 을 m 으로 보아 2m² 을 길이로)
  const D2 = (c1.h - c2.h) ** 2 + (c1.k - c2.k) ** 2;
  const slips = [
    4 * (c1.r2 - (nAdd * nAdd) / (a0 * a0 + b0 * b0)),
    half2,
    4 * (c2.r2 - d2),
    4 * (c1.r2 - n1 * n1),
    4 * (c1.r2 - D2 / 4),
    4 * Math.min(c1.r2, c2.r2),
    (2 * half2) ** 2,
  ];
  return { a, b, c, s, n1, d2, half2, L2, slips };
}

const BRANCH = ["두 원 모두 일반형", "한 원은 표준형"] as const;

const solve = (...g: Args) => {
  const [, h1, k1, R1, h2, k2, R2] = g;
  return core(asCircle(h1, k1, R1), asCircle(h2, k2, R2));
};

function bad(...g: Args): string | false {
  const [form, h1, k1, R1, h2, k2, R2] = g;
  if (form === 1 && h2 === 0 && k2 === 0) return "표준형이 x²+y²=r² 꼴";
  // (표준형) 전개할 때 우변을 옮기지 않으면 상수항이 h² + k² + r² 이다 — 그 값이 정답과 같으면 거른다
  if (form === 1) {
    const wrongC = h2 * h2 + k2 * k2 + R2;
    const g2 = asCircle(h2, k2, R2);
    const w = core(asCircle(h1, k1, R1), { ...g2, C: wrongC });
    if (w.half2 > 0 && close(w.L2, solve(...g).L2))
      return "실수의 값이 정답과 같다";
  }
  if (chordOnAxis(h1, k1, R1, h2, k2, R2)) return "공통현이 좌표축";
  const s = solve(...g);
  if (!(s.half2 > 0)) return "공통현이 없음";
  if (!isInt(s.L2)) return "길이의 제곱이 정수가 아님";
  if (!isInt(s.d2 * s.s) || s.s === 1)
    return "공통현이 좌표축에 평행(거리 공식이 쓰이지 않음)";
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  if ([A1, B1, C1, A2, B2, C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (s.slips.some((v) => close(v, s.L2))) return "실수의 값이 정답과 같다";
  if (
    isInt(Math.sqrt(s.L2)) &&
    [A1, B1, C1, A2, B2, C2].map(Math.abs).includes(Math.sqrt(s.L2))
  )
    return "답이 발문의 수와 같다";
  return false;
}

/** 검토(HC20113a)를 지난 조건. 28(두 중심의 중점으로 보아도 정답) · 32(작은 원의 지름 · 중심의 부호로도 정답)를 검토의 새 수로 바꿨다. 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [0, 4, 0, 6, 0, 3, 11],
  [1, 0, 1, 8, -4, -2, 23],
  [0, 3, 0, 7, 0, -4, 27],
  [1, -2, 0, 24, 2, 3, 19],
  [0, -2, 2, 30, 0, 0, 26],
  [1, -2, 3, 8, -3, 4, 14],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list = samplePairs(KEY, 200, 25).flatMap((c) =>
      [0, 1].map((form): Args => [form, ...c]),
    );
    const lanes = [0, 1].map((form) =>
      list.filter((a) => a[0] === form && !bad(...a)),
    );
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const chordWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title: "공통현의 길이(과정)",
  ability: "calculation",
  plan: "두 원의 방정식을 빼서 공통현의 방정식을 구한다. 한 원의 중심에서 공통현까지의 거리 d 를 점과 직선 사이의 거리로 구하고, 중심에서 공통현에 내린 수선이 공통현을 이등분함을 써서 길이를 구한다.",
  why: "원의 중심에서 현에 내린 수선은 현을 이등분한다 — 반지름 · 거리 · 현의 절반이 직각삼각형을 이루므로 공통현의 길이는 한 원의 반지름과 그 중심에서 공통현까지의 거리로 정해진다.",
  concepts: [2, 4],
  pre: [],
  bundle: "길이",
  prompt: ["두 원 $@$, $@$의 공통현의 길이를 구하는 과정을 서술하시오."],
  args: [],
  more: {
    domain:
      "둘째 원은 일반형 또는 표준형 · 두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 공통현은 좌표축에 평행하지 않다 · 공통현의 길이의 제곱이 정수 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "상수항을 더한 값 · 2 배를 빠뜨린 값 · 둘째 원의 반지름을 쓴 값 · √(a² + b²) 로 나누지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 식 빼기 · 점과 직선 사이의 거리 · 현의 수직이등분 · 피타고라스 정리",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 6,
    audit(...a) {
      const [form, h1, k1, R1, h2, k2, R2] = a;
      const got = core(
        readEq(circleText(h1, k1, R1)),
        readEq(form ? standard(h2, k2, R2) : circleText(h2, k2, R2)),
      );
      return !close(got.L2, solve(...a).L2) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(현의 수직이등분)을 빼면 두 배를 하지 않은 값
    drop: (...a) => {
      const s = solve(...a);
      return `$${isInt(s.half2) ? rootText(Math.round(s.half2)) : `\\dfrac{${rootText(Math.round(s.L2))}}{2}`}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, h1, k1, R1, h2, k2, R2] = g;
    const s = solve(...g);
    const first = circleText(h1, k1, R1);
    const second = form ? standard(h2, k2, R2) : circleText(h2, k2, R2);
    const unit = circleText(h2, k2, R2);
    const line = `${poly([
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    const L = rootText(Math.round(s.L2));
    const r = Math.round(Math.sqrt(s.s));
    const dist =
      r * r === s.s
        ? `$d=\\dfrac{|${s.n1}|}{${r}}=${ft(Math.abs(s.n1) / r)}$이므로 $d^{2}=${ft(s.d2)}$`
        : `$d=\\dfrac{|${s.n1}|}{\\sqrt{${s.s}}}$이므로 $d^{2}=${ft(s.d2)}$`;
    return scrub({
      branch: BRANCH[form]!,
      form: 0,
      slots: [first, second],
      answer: `$${L}$`,
      steps: [
        `두 식을 빼서 공통현의 방정식을 구하고, 한 원의 중심에서 공통현까지의 거리와 반지름으로 공통현의 길이를 구한다.`,
        [
          `${form ? `둘째 원의 방정식을 전개하면 $${unit}$이다. ` : ""}두 원의 교점은 두 방정식을 모두 만족시키므로 두 식을 변끼리 빼어 정리하면 공통현의 방정식은 $${line}$이다.`,
          form
            ? `둘째 원을 전개할 때 우변의 $${R2}$를 옮기지 않았거나 두 식을 변끼리 뺄 때 한 항의 계산을 잘못하였다.`
            : `두 식을 변끼리 뺐으나 한 항의 계산을 잘못하였다.`,
          `두 원의 방정식을 연립하여 두 교점의 좌표를 직접 구해도 된다. 그때는 이 기준과 다음 기준의 점수를 함께 준다. 공통현의 방정식을 구하지 않고 두 중심 사이의 거리와 두 반지름으로 한 중심에서 공통현까지의 거리를 바르게 구한 경우에도 이 기준과 다음 기준의 점수를 함께 준다.`,
          `두 식을 변끼리 뺄 때 상수항은 더하였다.`,
          undefined,
          { evidence: "공통현의 방정식" },
        ],
        [
          `첫 원의 방정식을 완전제곱식으로 고치면 $${standard(h1, k1, R1)}$이므로 중심은 $${pt(h1, k1)}$, 반지름의 길이는 $r=${rootText(R1)}$이다. 중심과 공통현 사이의 거리를 $d$라 하면 ${dist}이다.`,
          `점과 직선 사이의 거리의 식을 바르게 세웠으나 분자의 값을 잘못 구하였다. 앞 기준의 공통현이 틀렸어도 그 직선까지의 거리를 바르게 구했으면 여기서 다시 깎지 않는다.`,
          `둘째 원의 중심에서 공통현까지의 거리를 구해도 된다. 그때는 다음 기준에서 둘째 원의 반지름을 쓴다.`,
          `점과 직선 사이의 거리를 구할 때 $${Number.isInteger(Math.sqrt(s.s)) ? Math.sqrt(s.s) : `\\sqrt{${s.s}}`}$로 나누지 않았다.`,
          undefined,
          { evidence: "중심과 공통현 사이의 거리" },
        ],
        [
          `중심에서 공통현에 내린 수선은 공통현을 이등분하므로 공통현의 길이의 절반을 $m$이라 하면 $m^{2}=r^{2}-d^{2}=${R1}-${ft(s.d2)}=${ft(s.half2)}$이다.`,
          `$m^{2}=r^{2}-d^{2}$을 바르게 세웠으나 $m^{2}$의 값을 잘못 구하였다. 앞 기준의 거리가 틀렸어도 그 값으로 바르게 구했으면 여기서 다시 깎지 않는다.`,
          `두 교점의 좌표를 구한 경우에는 두 점 사이의 거리로 구해도 된다.`,
          `첫 원의 중심에서 구한 거리에 둘째 원의 반지름을 썼다.`,
          undefined,
          { evidence: "공통현의 길이의 절반" },
        ],
        `따라서 공통현의 길이는 $2m=${L}$이다.`,
      ],
    });
  },
  check([c1, c2]) {
    const got = core(readEq(String(c1)), readEq(String(c2)));
    need(got.half2 > 0, "공통현이 없습니다.");
    need(isInt(got.L2), "정수가 아닙니다.");
    // 채점 줄마다의 사실: 공통현의 방정식(좌변) · 거리의 제곱 · 절반의 제곱
    return res(
      E(rootText(Math.round(got.L2))),
      [E(`(${got.a})x+(${got.b})y+(${got.c})`)],
      [eq("d^{2}", num(Math.round(got.d2 * got.s), got.s))],
      [eq("r^{2}-d^{2}", num(Math.round(got.L2), 4))],
    );
  },
});
