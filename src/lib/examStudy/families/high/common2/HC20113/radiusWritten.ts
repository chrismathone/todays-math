/**
 * 13-12 두 원의 교점을 지나고 반지름이 정해진 두 원(과정) (심화중 · 서술형 · 그림 없음). 설계 §3 · 묶음 «길이».
 *
 * 판단: 두 식을 빼서 공통현 → 첫 원의 중심과의 거리 d · 공통현의 절반 m(m² = r² − d²) → 두 점 A, B 를 지나는 원의 중심은 A, B 에서 같은
 * 거리에 있어 선분 AB 의 수직이등분선 위에 있고, 주어진 두 원의 중심도 그렇다 — 두 원의 중심을 잇는 직선이 공통현을 수직이등분한다(총괄 3 —
 * 해설에 한 줄) → 구하는 원의 중심과 선분 AB 의 중점 사이의 거리 t(t² = R − m²) → 중점의 양쪽에 하나씩이라 PQ = 2t.
 * f + kg 의 반지름의 제곱이 R 이 되는 k 의 이차방정식으로 푸는 길도 만점(설계 §6-3).
 * 채점(HC20111 첫 검토의 규칙 · 총괄 7): 한쪽 원만 · k 하나만 구한 답은 부분 점수 · 앞 기준의 틀린 값을 이어 간 답은 다시 깎지 않는다 ·
 * 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다.
 * 반지름의 제곱 R 은 주어진 두 원의 것과 다르다(구하는 원이 주어진 원이 되지 않게 — 총괄 1).
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:` · 두 반지름 · 중심 사이의 거리(합동인 그림)와 R.
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  seg,
  ft,
  gcd,
  general,
  meetTwice,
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

const KEY = "two-circle-given-radius-written";
/** 두 원 · 구하는 원의 반지름의 제곱 */
type Args = [
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
  R: number,
];
const BRANCH = ["반지름의 길이가 정수", "반지름의 길이에 근호"] as const;
const isSq = (v: number) => Math.round(Math.sqrt(v)) ** 2 === v;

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
const isInt = (v: number) =>
  Number.isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9;

/** 공통현(공약수로 나누고 첫 계수 양수) · 거리의 제곱 · 절반의 제곱 · t² · 답 */
function core(c1: Circle, c2: Circle, R: number) {
  const [a0, b0, c0] = [c1.A - c2.A, c1.B - c2.B, c1.C - c2.C];
  const g0 =
    gcd(gcd(a0, b0), c0) * (a0 < 0 || (a0 === 0 && b0 < 0) ? -1 : 1) || 1;
  const [a, b, c] = [a0 / g0, b0 / g0, c0 / g0];
  const s = a * a + b * b;
  const n1 = a * c1.h + b * c1.k + c;
  const d2 = (n1 * n1) / s;
  const m2 = c1.r2 - d2;
  const t2 = R - m2;
  const answer = 2 * Math.sqrt(t2);
  return { a, b, c, s, n1, d2, m2, t2, answer };
}
const solve = (...g: Args) => {
  const [h1, k1, R1, h2, k2, R2, R] = g;
  return core(asCircle(h1, k1, R1), asCircle(h2, k2, R2), R);
};

function bad(...g: Args): string | false {
  const [h1, k1, R1, h2, k2, R2, R] = g;
  if (!meetTwice(h1, k1, R1, h2, k2, R2)) return "두 점에서 만나지 않음";
  if (R === R1 || R === R2) return "구하는 원 하나가 주어진 원";
  const s = solve(...g);
  if (!(s.m2 > 0) || !isInt(s.m2)) return "공통현의 절반의 제곱이 정수가 아님";
  if (s.d2 === 0) return "공통현이 첫 원의 중심을 지남(거리 0)";
  if (!(s.t2 > 0) || !isInt(s.answer)) return "중심 사이의 거리가 정수가 아님";
  if (s.s === 1 || s.a === 0 || s.b === 0)
    return "공통현이 축에 평행(거리 공식이 쓰이지 않음)";
  // 일차항 하나의 부호를 바꾼 원(중심의 한 좌표를 뒤집음)에서도 답이 같으면 그 수가 답에 쓰이지 않는다
  const flips: [number, number, number, number, number, number][] = [
    [-h1, k1, R1, h2, k2, R2],
    [h1, -k1, R1, h2, k2, R2],
    [h1, k1, R1, -h2, k2, R2],
    [h1, k1, R1, h2, -k2, R2],
  ];
  for (const f of flips) {
    if (!meetTwice(...f)) continue;
    const t = core(asCircle(f[0], f[1], f[2]), asCircle(f[3], f[4], f[5]), R);
    if (t.t2 > 0 && Math.abs(t.answer - s.answer) < 1e-9)
      return "부호를 바꾼 식에서도 답이 같음";
  }
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  if ([A1, B1, C1, A2, B2, C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if (R > 60) return "반지름이 큼";
  // 실수: 한쪽 원만(t) · 중점까지의 거리를 √R 로(2√R) · t² = R + m² 로 · 제곱근을 빠뜨림(2t² — 검토 HC20113a) 본 값이 정답과 같으면 거른다
  const slips = [
    s.answer / 2,
    2 * Math.sqrt(R),
    2 * Math.sqrt(R + s.m2),
    2 * s.t2,
    s.t2,
  ];
  if (slips.some((v) => Math.abs(v - s.answer) < 1e-9))
    return "실수의 값이 정답과 같다";
  if ([A1, B1, C1, A2, B2, C2, R].map(Math.abs).includes(s.answer))
    return "답이 발문의 수와 같다";
  return false;
}

/** 검토(HC20113a)를 지난 조건. 80 은 t² = 2t 라 제곱근을 빠뜨려도 정답이었다. 검토의 새 수(반지름 √15 · 정답 6)는 정답 6 이 발문의 계수 6 과 같아 가드에 걸려, 반지름 √17 · 정답 8 의 다른 두 원으로 바꿨다(공통현이 첫 원의 중심을 지나 d = 0 인 수는 «0 을 뺌»이 지면에 나와 막았고, 반지름 2√6 · 정답 6 은 근호 안의 6 이 정답과 겹쳤다). 이 목록의 차례가 고른 차례다. */
/** 재검토(HC20113b 나): 공통현의 절반의 제곱 11 · 반지름 6 이 [4, 13, 3, −3, 19, 36] 과 같아 첫 줄을 바꿨다 — 권한 반지름 2√15 는
 * 근호 갈래가 넷이 되어(갈래 상한 셋) 반지름이 정수로 남는 다른 두 원(m² = 7, t = 3 · 답 6 — 반지름 6 으로는 m² = 11 이 아닌 정수 길이가 이 범위에 없고, 답 8 은 셋째가 되어 답 상한에 걸린다)으로. */
const REVIEWED: Args[] = [
  [-4, -4, 20, -1, -2, 7, 16],
  [1, 2, 21, 3, 1, 6, 17],
  [4, -2, 13, 3, -3, 19, 36],
  [-3, 1, 20, 2, -4, 30, 48],
  [-1, 3, 21, -2, 4, 15, 49],
  [-2, 2, 17, -3, 3, 15, 31],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const out: Args[] = [];
    for (const c of samplePairs(KEY, 150, 20)) {
      const s = core(asCircle(c[0], c[1], c[2]), asCircle(c[3], c[4], c[5]), 0);
      if (!(s.m2 > 0) || !isInt(s.m2)) continue;
      // 구하는 원의 중심까지의 거리 t 는 1 ~ 6 의 정수
      for (const t of [1, 2, 3, 4, 5, 6]) {
        const a: Args = [...c, Math.round(s.m2) + t * t];
        if (!bad(...a)) out.push(a);
      }
    }
    // 갈래(반지름의 길이가 정수 / 근호)를 번갈아
    const lanes = [true, false].map((sq) =>
      out.filter((a) => isSq(a[6]) === sq),
    );
    const mixed: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) mixed.push(l[i]!);
    return mixed;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const radiusWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "두 원의 교점을 지나고 반지름이 정해진 두 원(과정)",
  ability: "reasoning",
  plan: "두 식을 빼서 공통현의 방정식을 구하고 공통현의 길이의 절반 m 을 구한다. 두 교점을 지나는 원의 중심은 공통현의 수직이등분선 위에 있으므로, 구하는 원의 중심과 공통현의 중점 사이의 거리 t 를 t² = R − m² 로 구한다. 중심은 중점의 양쪽에 하나씩이다.",
  why: "두 점 A, B 를 지나는 원의 중심은 A, B 에서 같은 거리에 있어 선분 AB 의 수직이등분선 위에 있다 — 주어진 두 원의 중심도 그렇기 때문에 두 원의 중심을 잇는 직선이 공통현을 수직이등분하고, 반지름이 정해진 원은 그 직선 위 중점의 양쪽에 하나씩 있다.",
  concepts: [2, 4],
  pre: [],
  bundle: "길이",
  prompt: [
    `두 원 $C_{1}: @$, $C_{2}: @$의 두 교점을 지나고 반지름의 길이가 $@$인 두 원의 중심을 각각 $${P("P")}$, $${P("Q")}$라 할 때, 선분 $${seg("PQ")}$의 길이를 구하는 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 두 점에서 만남(저작 쪽 확인) · 공통현은 좌표축에 평행하지 않다 · 공통현의 길이의 절반의 제곱이 정수 · 구하는 원의 반지름의 제곱 R 은 60 이하로 주어진 두 원의 것과 다르다 · 구하는 원의 중심과 공통현의 중점 사이의 거리는 1 ~ 6 의 정수 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "한쪽 원만 본 값 · 중점까지의 거리를 반지름으로 본 값 · t² = R + m² 로 본 값이 정답과 다르다 · 일차항 하나의 부호를 바꾼 원에서 답이 달라진다.",
    branch: BRANCH.join(" / "),
    load: "두 식 빼기 · 현의 수직이등분 · 중심을 잇는 직선 · 피타고라스 정리 · 양쪽 두 원",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [h1, k1, R1, h2, k2, R2, R] = a;
      return [
        pairKey(h1, k1, R1, h2, k2, R2),
        `h2f13:radius:${Math.min(R1, R2)}|${Math.max(R1, R2)}|${(h1 - h2) ** 2 + (k1 - k2) ** 2}|${R}`,
      ];
    },
    count: 6,
    audit(...a) {
      const [h1, k1, R1, h2, k2, R2, R] = a;
      const got = core(
        readEq(circleText(h1, k1, R1)),
        readEq(circleText(h2, k2, R2)),
        lengthSq(rootText(R)),
      );
      return (
        Math.abs(got.answer - solve(...a).answer) > 1e-9 &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(현의 수직이등분과 양쪽 두 원)을 빼면 한쪽 원만 본 값
    drop: (...a) => `$${ft(solve(...a).answer / 2)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [h1, k1, R1, h2, k2, R2, R] = g;
    const s = solve(...g);
    const line = `${poly([
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    const rs = Math.round(Math.sqrt(s.s));
    const dist =
      rs * rs === s.s
        ? `$d=\\dfrac{|${s.n1}|}{${rs}}$이므로 $d^{2}=${ft(s.d2)}$`
        : `$d=\\dfrac{|${s.n1}|}{\\sqrt{${s.s}}}$이므로 $d^{2}=${ft(s.d2)}$`;
    const t = s.answer / 2;
    const r = rootText(R);
    const AB = P("AB");
    return scrub({
      branch: BRANCH[isSq(R) ? 0 : 1]!,
      form: 0,
      slots: [circleText(h1, k1, R1), circleText(h2, k2, R2), r],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `공통현의 절반을 구하고, 구하는 원의 중심이 공통현의 수직이등분선 위에 있음을 쓴다.`,
        [
          `두 교점을 $${P("A")}$, $${P("B")}$라 하면 두 식을 변끼리 빼어 직선 $${AB}$의 방정식 $${line}$을 얻는다. 원 $C_{1}$은 $${standard(h1, k1, R1)}$이므로 중심 $${pt(h1, k1)}$과 직선 $${AB}$ 사이의 거리를 $d$라 하면 ${dist}이다. 선분 $${AB}$의 길이의 절반을 $m$이라 하면 $m^{2}=r^{2}-d^{2}=${R1}-${ft(s.d2)}=${ft(s.m2)}$이다.`,
          `공통현의 방정식이나 거리를 바르게 세웠으나 $m^{2}$의 값을 잘못 구하였다.`,
          `원 $C_{2}$로 구하거나 두 교점을 직접 구해도 된다. $f+kg=0$으로 푼 경우에는 반지름의 길이의 제곱을 $k$의 식으로 바르게 나타내면 이 기준의 점수를 준다.`,
          `$m^{2}$을 구할 때 $r^{2}$에 $d^{2}$을 더하였다.`,
          undefined,
          { evidence: "공통현의 길이의 절반" },
        ],
        [
          `두 점 $${P("A")}$, $${P("B")}$를 지나는 원의 중심은 $${P("A")}$, $${P("B")}$에서 같은 거리에 있으므로 선분 $${AB}$의 수직이등분선 위에 있다. 구하는 원의 중심과 선분 $${AB}$의 중점 사이의 거리를 $t$라 하면, 반지름 $${r}$, $t$, $m$이 이루는 직각삼각형에서 피타고라스 정리에 의해 $t^{2}=${R}-m^{2}=${R}-${ft(s.m2)}=${ft(s.t2)}$이고 $t=${ft(t)}$이다.`,
          `구하는 원의 중심이 수직이등분선 위에 있음을 썼으나 $t^{2}$을 잘못 구하였다. 앞 기준의 $m^{2}$이 틀렸어도 그 값으로 바르게 구했으면 여기서 다시 깎지 않는다.`,
          `$f+kg=0$의 반지름의 길이의 제곱이 $${R}$인 $k$의 이차방정식을 풀어 두 원을 구해도 된다($k=-1$은 직선이라 뺀다).`,
          `구하는 원의 중심과 공통현의 중점 사이의 거리를 반지름의 길이 $${r}$로 보았다.`,
          undefined,
          { evidence: "중점과 구하는 원의 중심 사이의 거리" },
        ],
        [
          `구하는 원의 중심은 중점의 양쪽에 하나씩 있으므로 $${seg("PQ")}=2t=${ft(s.answer)}$이다.`,
          `한쪽 원의 중심만 구하여 $${seg("PQ")}=t$로 답하였거나, $f+kg=0$으로 풀 때 $k$의 값 하나만 구하였다. 앞 기준의 $t$가 틀렸어도 그 값의 $2$배를 바르게 답했으면 여기서 다시 깎지 않는다.`,
          `두 중심의 좌표로 구해도 된다.`,
          `반지름이 정해진 원은 하나뿐이라고 보았다.`,
          undefined,
          { evidence: "두 원의 중심 사이의 거리" },
        ],
        `따라서 $${seg("PQ")}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([c1, c2, Rt]) {
    const got = core(
      readEq(String(c1)),
      readEq(String(c2)),
      lengthSq(String(Rt)),
    );
    need(got.m2 > 0 && got.t2 > 0, "구하는 원이 없습니다.");
    need(isInt(got.answer), "정수가 아닙니다.");
    // 채점 줄마다의 사실: 절반의 제곱 · t² · 답
    return res(
      num(Math.round(got.answer)),
      [eq("r^{2}-d^{2}", num(Math.round(got.m2)))],
      [eq("t^{2}", num(Math.round(got.t2)))],
      [eq("2t", num(Math.round(got.answer)))],
    );
  },
});

/** 인쇄된 반지름의 길이(정수 · √n · k√n)의 제곱 */
function lengthSq(text: string): number {
  const m = /^(\d*)(?:\\sqrt\{(\d+)\})?$/.exec(text.replace(/\$/g, "").trim());
  need(!!m && (m[1] !== "" || m[2] !== undefined), "길이를 읽을 수 없습니다.");
  const k = m![1] === "" ? 1 : Number(m![1]);
  return m![2] === undefined ? k * k : k * k * Number(m![2]);
}
