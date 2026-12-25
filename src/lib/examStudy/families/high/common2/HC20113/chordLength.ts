/**
 * 13-5 공통현의 길이 (응용 · 객관식 · 그림 없음). 설계 §3 · 묶음 «길이».
 *
 * 판단: 두 식을 빼서 공통현의 방정식 → 첫 원의 중심에서 공통현까지의 거리 d → 중심에서 공통현에 내린 수선이 공통현을 이등분하므로
 * (공통현의 길이의 절반)² = r² − d² → 길이 $2\sqrt{r^{2}-d^{2}}$.
 * 갈래: 길이를 물음(정수 · 근호가 섞인다 — 검토 HC20113a 나) / 길이에 근호가 들어 길이의 제곱을 묻는다. 작은 원의 지름보다 긴 보기는 하나까지.
 * 오답(끝까지 셈한 값): 2 배를 빠뜨림(④) · 거리는 첫 원의 중심에서, 반지름은 둘째 원의 것(⑤) · 빼지 않고 더함 · 첫 원의 지름 ·
 * 두 중심의 중점이 공통현 위라 봄 · 거리에서 √(a² + b²) 로 나누지 않음 · (제곱을 물을 때) 2 를 제곱하지 않음.
 * 같은 문항 열쇠: 두 원의 짝 `h2f13:pair:` — 13-1 · 13-5 · 13-8 이 함께 쓴다(총괄 8).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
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

const KEY = "common-chord-length";
/** 갈래(0 길이 · 1 길이의 제곱) · 두 원 · 정답보다 작은 보기의 수 */
type Args = [
  br: number,
  h1: number,
  k1: number,
  R1: number,
  h2: number,
  k2: number,
  R2: number,
  pos: number,
];
const BRANCH = ["길이를 물음", "길이의 제곱을 물음"] as const;

type Cand = { v: number; why: string };
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const isInt = (v: number) => Number.isFinite(v) && close(v, Math.round(v));
const len = (sq: number) => (sq > 1e-9 ? 2 * Math.sqrt(sq) : NaN);

/** 인쇄된 두 원(또는 저작 쪽의 같은 값)으로 공통현과 길이의 제곱 · 오답 */
function core(
  c1: { A: number; B: number; C: number; h: number; k: number; r2: number },
  c2: typeof c1,
  br: number,
) {
  // 두 식의 차를 공약수로 나누고 첫 계수를 양수로(거리는 그대로)
  const [a0, b0, c0] = [c1.A - c2.A, c1.B - c2.B, c1.C - c2.C];
  const g0 =
    gcd(gcd(a0, b0), c0) * (a0 < 0 || (a0 === 0 && b0 < 0) ? -1 : 1) || 1;
  const [a, b, c] = [a0 / g0, b0 / g0, c0 / g0];
  const s = a * a + b * b;
  const n1 = a * c1.h + b * c1.k + c;
  const d2 = (n1 * n1) / s;
  const half2 = c1.r2 - d2;
  const L2 = 4 * half2;
  const answer = br ? L2 : Math.sqrt(L2);
  const D2 = (c1.h - c2.h) ** 2 + (c1.k - c2.k) ** 2;
  const asLen = (v: number) => (br ? v * v : v);
  const cands: Cand[] = [
    {
      v: asLen(len(half2) / 2),
      why: "중심에서 공통현까지 내린 수선으로 구한 길이를 두 배 하지 않았다.",
    },
    {
      v: asLen(len(c2.r2 - d2)),
      why: "첫 원의 중심에서 공통현까지의 거리에 둘째 원의 반지름을 썼다.",
    },
    {
      v: asLen(len(c1.r2 + d2)),
      why: "반지름의 제곱에서 거리의 제곱을 빼지 않고 더했다.",
    },
    { v: asLen(len(c1.r2)), why: "공통현을 첫 원의 지름으로 보았다." },
    {
      v: asLen(len(c1.r2 - D2 / 4)),
      why: "두 원의 중심을 잇는 선분의 중점이 공통현 위에 있다고 보아, 두 중심 사이의 거리의 절반을 거리로 썼다.",
    },
    {
      v: asLen(len(c1.r2 - n1 * n1)),
      why: `점과 직선 사이의 거리를 구할 때 $\\sqrt{${s}}$로 나누지 않았다.`,
    },
  ];
  if (br)
    cands.push({
      v: 2 * half2,
      why: "길이를 제곱할 때 앞의 $2$를 제곱하지 않았다.",
    });
  // 검토 HC20113a 가 — 핵심 실수의 길이의 제곱: 둘째 원의 반지름 · 두 중심의 중점 · 작은 원의 지름 · 제곱근을 빠뜨림(2m²)
  const coreL2 = [
    4 * (c2.r2 - d2),
    4 * (c1.r2 - D2 / 4),
    4 * Math.min(c1.r2, c2.r2),
    (2 * half2) ** 2,
  ];
  return {
    a,
    b,
    c,
    s,
    n1,
    d2,
    half2,
    L2,
    answer,
    cands,
    coreL2,
    diam2: 4 * Math.min(c1.r2, c2.r2),
  };
}

/** 거리의 글: 분모가 제곱수이면 약분한 값, 아니면 d 와 d² */
const distText = (n1: number, s: number, d2: number) => {
  const r = Math.round(Math.sqrt(s));
  if (r * r !== s)
    return `$d=\\dfrac{|${n1}|}{\\sqrt{${s}}}$이므로 $d^{2}=${ft(d2)}$`;
  const d = Math.abs(n1) / r;
  return r === 1
    ? `$d=|${n1}|=${ft(d)}$`
    : `$d=\\dfrac{|${n1}|}{${r}}=${ft(d)}$`;
};
/** 보기의 글: 제곱을 물으면 정수, 길이를 물으면 2√k 꼴까지 */
const optText = (br: number, v: number) =>
  br ? ft(v) : rootText(Math.round(v * v));

const asCircle = (h: number, k: number, R: number) => {
  const [A, B, C] = general(h, k, R);
  return { A, B, C, h, k, r2: R };
};

function solve(...g: Args) {
  const [br, h1, k1, R1, h2, k2, R2, pos] = g;
  const s = core(asCircle(h1, k1, R1), asCircle(h2, k2, R2), br);
  // 길이를 물을 때 보기는 제곱이 정수인 길이(2√k 꼴도), 제곱을 물을 때는 정수
  const ok = (v: number) => v > 0 && (br ? isInt(v) : isInt(v * v));
  const key = (v: number) => Math.round(v * v * 1e6);
  const seen = new Set([key(s.answer)]);
  // 검토 HC20113a 나 — 작은 원의 지름보다 긴 보기는 한 문항에 하나까지(공통현은 그보다 길 수 없어 풀지 않고 지워진다)
  const sq = (v: number) => (br ? v : v * v);
  let longer = 0;
  const uniq = s.cands.filter(
    (w) =>
      ok(w.v) &&
      !seen.has(key(w.v)) &&
      (sq(w.v) <= s.diam2 + 1e-9 || longer++ < 1) &&
      (seen.add(key(w.v)), true),
  );
  const low = uniq.filter((w) => w.v < s.answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > s.answer).slice(0, 4 - pos);
  const picked =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  // 길이를 물을 때 정답만 정수이면 풀지 않고 고른다 — 정수인 오답이 둘 이상
  const wrongs =
    picked &&
    (br || !isInt(s.answer) || picked.filter((w) => isInt(w.v)).length >= 2)
      ? picked
      : undefined;
  return { ...s, wrongs };
}

function bad(...g: Args): string | false {
  const [br, h1, k1, R1, h2, k2, R2] = g;
  if (chordOnAxis(h1, k1, R1, h2, k2, R2)) return "공통현이 좌표축";
  const s = solve(...g);
  if (s.b === 0 && s.a === 0) return "중심이 같음";
  if (!(s.half2 > 0)) return "공통현이 없음";
  if (!isInt(s.L2)) return "길이의 제곱이 정수가 아님";
  const whole = isInt(Math.sqrt(s.L2));
  if (br === 1 && whole) return "길이가 정수라 제곱을 묻지 않는다";
  if (br === 0 && !whole && !isInt(s.half2)) return "절반의 제곱이 정수가 아님";
  const [A1, B1, C1] = general(h1, k1, R1);
  const [A2, B2, C2] = general(h2, k2, R2);
  if ([A1, B1, C1, A2, B2, C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if ([A1, B1, C1, A2, B2, C2].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  if (s.coreL2.some((v) => close(v, s.L2)))
    return "핵심 실수의 값이 정답과 같다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((pos) =>
    [0, 1].map((br) => list.filter((a) => a[7] === pos && a[0] === br)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 검토(HC20113a)를 지난 조건. 33 · 35 · 36 · 37 은 검토의 새 수(길이를 묻는 문항의 정답에 근호를 섞음 · 핵심 실수로도 정답이던 35 · 36 · 37). 34 는 작은 원의 지름보다 긴 보기를 하나로 줄이자 그 자리에 오답 넷이 없어 정답의 자리만 ① → ②. 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [1, -1, 1, 18, 2, 4, 12, 4],
  [0, -4, -2, 11, 0, 2, 27, 3],
  [1, -1, 0, 21, 3, 3, 26, 2],
  [0, -2, -4, 22, 1, 0, 17, 2],
  [1, -1, 4, 12, 0, 4, 17, 1],
  [0, 3, -4, 28, 2, -3, 22, 3],
  [1, 4, 0, 27, 0, -3, 22, 2],
  [0, -4, -2, 5, -1, 1, 11, 3],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    samplePairs(KEY, 300, 30)
      .filter((c) => {
        // 길이의 제곱이 정수인 짝만(같은 결과 · 시간)
        const s = core(
          asCircle(c[0], c[1], c[2]),
          asCircle(c[3], c[4], c[5]),
          1,
        );
        return s.half2 > 0 && isInt(s.L2);
      })
      .flatMap((c) =>
        [0, 1].flatMap((br) =>
          [0, 1, 2, 3, 4].map((pos): Args => [br, ...c, pos]),
        ),
      )
      .filter((a) => !bad(...a)),
  ));

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const chordLength = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "공통현의 길이",
  ability: "calculation",
  plan: "두 원의 방정식을 빼서 공통현의 방정식을 구한다. 한 원의 중심에서 공통현까지의 거리 d 를 구하고, 중심에서 공통현에 내린 수선이 공통현을 이등분함을 써서 (절반)² = r² − d² 로 길이를 구한다.",
  why: "원의 중심에서 현에 내린 수선은 현을 이등분한다 — 반지름 · 거리 · 현의 절반이 직각삼각형을 이루므로 공통현의 길이는 한 원의 반지름과 그 중심에서 공통현까지의 거리로 정해진다.",
  concepts: [2, 4],
  pre: [],
  bundle: "길이",
  prompt: [
    "두 원 $@$, $@$의 공통현의 길이는?",
    "두 원 $@$, $@$의 공통현의 길이를 $l$이라 할 때, $l^{2}$의 값은?",
  ],
  args: [],
  more: {
    domain:
      "두 원의 중심은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 서로 다른 두 점에서 만남(저작 쪽 확인) · 공통현의 길이의 제곱이 정수 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "오답 넷(설명대로 끝까지 셈한 값)이 양의 정수로 서로 다르고 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "두 식 빼기 · 점과 직선 사이의 거리 · 현의 수직이등분 · 피타고라스 정리",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 7).join("|"),
    same: (...a) => {
      const [, h1, k1, R1, h2, k2, R2] = a;
      return [pairKey(h1, k1, R1, h2, k2, R2)];
    },
    count: 8,
    audit(...a) {
      const [br, h1, k1, R1, h2, k2, R2] = a;
      const s = solve(...a);
      const got = core(
        readEq(circleText(h1, k1, R1)),
        readEq(circleText(h2, k2, R2)),
        br,
      );
      if (!close(got.answer, s.answer)) return "다시 셈한 값과 다르다";
      for (const w of s.wrongs ?? []) {
        const hit = got.cands.find((x) => x.why === w.why);
        if (!hit || !close(hit.v, w.v))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(현의 수직이등분)을 빼면 두 배를 하지 않은 값, 없으면 지름으로 본 값
    drop: (...a) => {
      const s = solve(...a);
      const w =
        s.wrongs!.find((x) => x.why.includes("두 배")) ??
        s.wrongs!.find((x) => x.why.includes("지름"))!;
      return `$${optText(a[0], w.v)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h1, k1, R1, h2, k2, R2] = g;
    const s = solve(...g);
    const wrong: Wrong[] = s.wrongs!.map((w) => [
      `$${optText(br, w.v)}$`,
      w.why,
    ]);
    const first = circleText(h1, k1, R1);
    const second = circleText(h2, k2, R2);
    const line = `${poly([
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    const L = Math.sqrt(s.L2);
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      roots: br === 0,
      slots: [first, second],
      answer: `$${br ? ft(s.answer) : rootText(Math.round(s.L2))}$`,
      wrong,
      steps: [
        `두 원의 교점은 두 방정식을 모두 만족시키므로 두 식을 변끼리 빼어 정리하면 공통현의 방정식 $${line}$을 얻는다.`,
        `첫 원의 방정식을 완전제곱식으로 고치면 $${standard(h1, k1, R1)}$이므로 중심은 $${pt(h1, k1)}$, 반지름의 길이는 $r=${rootText(R1)}$이다.`,
        `중심 $${pt(h1, k1)}$와 공통현 사이의 거리를 $d$라 하면 ${distText(s.n1, s.s, s.d2)}이다.`,
        `중심에서 공통현에 내린 수선은 공통현을 이등분하므로 공통현의 길이의 절반을 $m$이라 하면 $m^{2}=r^{2}-d^{2}=${R1}-${ft(s.d2)}=${ft(s.half2)}$이다.`,
        br
          ? `따라서 $l=2m$이므로 $l^{2}=4m^{2}=4\\times ${ft(s.half2)}=${ft(s.L2)}$이다.`
          : isInt(L)
            ? `따라서 $m=${ft(L / 2)}$이므로 공통현의 길이는 $2m=${ft(L)}$이다.`
            : `따라서 $m=${rootText(Math.round(s.half2))}$이므로 공통현의 길이는 $2m=${rootText(Math.round(s.L2))}$이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const p = readEq(String(c1));
    const q = readEq(String(c2));
    const got = core(p, q, form);
    need(got.half2 > 0, "공통현이 없습니다.");
    need(isInt(got.L2), "길이의 제곱이 정수가 아닙니다.");
    // 사실: 공통현의 방정식(좌변) · r² − d²(공통현의 길이의 절반의 제곱)
    return res(form ? num(got.answer) : E(rootText(Math.round(got.L2))), [
      E(`(${got.a})x+(${got.b})y+(${got.c})`),
      eq("r^{2}-d^{2}", num(Math.round(got.L2), 4)),
    ]);
  },
});
