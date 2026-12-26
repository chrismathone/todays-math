/**
 * 15-11 원과 직선이 만나는 두 점과 중심이 만드는 삼각형의 넓이(과정) (심화 · 서술형 · 그림 없음). 설계 §3 · 묶음 «현».
 *
 * 판단: 중심과 직선 ax + by + k = 0 사이의 거리 d → 중심에서 현에 내린 수선이 현을 이등분하므로 현의 절반 m = √(r² − d²) →
 * 넓이 = ½ · 2m · d = d√(r² − d²) → 조건으로 d² → |k + n| = d√(a² + b²) → 가장 큰 k.
 * 갈래: 넓이를 줌(d²(r² − d²) = S² 의 두 근 가운데 큰 쪽에서 k 가 가장 크다) / 넓이가 최대(d²(r² − d²) = −(d² − r²/2)² + r⁴/4 → d² = r²/2 ·
 * 작은 k 를 묻는다 — 절댓값의 한쪽만 풀어 맞는 문항을 유형의 절반까지, 첫 검토 81 ~ 86).
 * 채점(HC20111 첫 검토의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다 · 앞 기준의 틀린 값을 바르게 이어 간 답은 뒤 기준에서
 * 다시 깎지 않는다 · d² 을 t 로 놓고 이차방정식(이차함수)으로 푸는 풂 · k 의 값을 모두 구해 가장 큰 것을 고르는 풂도 받는다.
 * 핵심 실수(`test` — 끝까지 셈한 k 가 정답과 다름): ④ ½ 을 빠뜨림 · 높이를 r 로 · √(a² + b²) 로 나누지 않음 · 중심의 부호 반대 ·
 * (최대) d = r/2 로 놓음.
 * 같은 문항 열쇠: `triangleKey(r², d²)` — 15-5 · 15-6 과 함께(총괄 지시 4). HC20113 이 쓴 삼각형과 3 : 4 : 5 닮음꼴은 뺀다.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec, type Marked } from "../../spec";
import {
  chordBefore,
  ft,
  general,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  scrub,
  span,
  standard,
  tail,
  triangleKey,
  usedBefore,
} from "./kit";

const KEY = "circle-line-area-written";
/** 갈래(0 넓이를 줌 · 1 넓이가 최대) · 원 · 직선 ax + by + k = 0 의 방향 · 넓이 S(갈래 1 은 0) */
type Args = [
  br: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  S: number,
];
const BRANCH = ["넓이를 줌", "넓이가 최대"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isInt = (v: number) => Number.isFinite(v) && close(v, Math.round(v));
const isSq = (v: number) =>
  v > EPS && isInt(v) && Math.round(Math.sqrt(v)) ** 2 === Math.round(v);

type Rule = "" | "half" | "height" | "nodiv" | "sign" | "quarter" | "small";
/** 채점 기준의 흔한 오류로 적은 실수 — 끝까지 셈해 답이 나와야 한다(재검토 1) */
const NAMED: Rule[][] = [
  ["sign", "half", "small", "nodiv"],
  ["sign", "quarter", "nodiv"],
];
/** d² 의 값(가장 큰 k 를 주는 쪽) · 가장 큰 k */
function core(
  br: number,
  h0: number,
  k0: number,
  R: number,
  a: number,
  b: number,
  S: number,
  rule: Rule = "",
) {
  const [h, k] = rule === "sign" ? [-h0, -k0] : [h0, k0];
  const s = a * a + b * b;
  const n0 = a * h + b * k;
  let D2: number;
  let lo = NaN;
  if (br === 0) {
    if (rule === "height") D2 = R - (S * S) / R;
    else {
      const SS = rule === "half" ? (S * S) / 4 : S * S;
      const disc = R * R - 4 * SS;
      if (!(disc > 0))
        return { s, n0, D2: NaN, lo, kMax: NaN, Q: NaN, ans: NaN };
      D2 = (R + Math.sqrt(disc)) / 2;
      lo = (R - Math.sqrt(disc)) / 2;
      // d² 의 두 값 가운데 작은 값만 구함
      if (rule === "small") D2 = lo;
    }
  } else D2 = rule === "height" ? 0 : rule === "quarter" ? R / 4 : R / 2;
  const Q = Math.sqrt(rule === "nodiv" ? D2 : D2 * s);
  // 넓이를 주면 가장 큰 값 · 최대 갈래는 작은 값을 묻는다(절댓값의 한쪽만 풀어 맞는 문항을 절반까지 — 첫 검토 81 ~ 86)
  return { s, n0, D2, lo, Q, kMax: Q - n0, ans: br ? -Q - n0 : Q - n0 };
}

/** 3 : 4 : 5 와 닮은 직각삼각형 */
const like345 = (R: number, d2: number) =>
  close((d2 * 25) / R, 9) || close((d2 * 25) / R, 16);

function bad(...g: Args): string | false {
  const [br, h, k, R, a, b, S] = g;
  if (h === 0 || k === 0) return "중심의 좌표에 0 이 있음";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (br === 1 && S !== 0) return "최대 갈래에 넓이가 있음";
  if (br === 0 && S <= 0) return "넓이가 없음";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C, a, b].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  const s = core(...g);
  if (s.s === 1) return "나누는 수가 1";
  if (!Number.isFinite(s.D2) || !(s.D2 > 0 && s.D2 < R))
    return "두 점에서 만나지 않음";
  if (
    br === 0 &&
    !(isInt(s.D2) && isInt(s.lo) && s.lo > 0 && !close(s.lo, s.D2))
  )
    return "d² 의 두 값이 서로 다른 자연수가 아님";
  if (!isSq(s.D2 * s.s)) return "k 가 정수가 아님";
  if (s.n0 === 0) return "중심의 부호를 바꿔도 같음";
  if (chordBefore(R, s.D2)) return "HC20113 이 쓴 삼각형";
  if (like345(R, s.D2) || (br === 0 && like345(R, s.lo)))
    return "3 : 4 : 5 와 닮은 삼각형";
  if (Math.abs(s.ans) > 40) return "답이 큼";
  const rules: Rule[] =
    br === 0
      ? ["half", "height", "nodiv", "sign", "small"]
      : ["height", "nodiv", "sign", "quarter"];
  for (const rule of rules) {
    const v = core(...g, rule).ans;
    if (Number.isFinite(v) && close(v, s.ans))
      return `실수(${rule})의 값이 정답과 같다`;
  }
  for (const rule of NAMED[br]!)
    if (!Number.isFinite(core(...g, rule).ans))
      return `흔한 오류(${rule})로 셈한 답이 나오지 않는다`;
  const printed = [A, B, C, a, b, ...(br ? [] : [S])].filter((v) => v !== 0);
  if (printed.map(Math.abs).includes(Math.abs(s.ans)))
    return "답이 발문의 수와 같다";
  return false;
}

const DIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [1, 2],
  [2, 1],
  [1, -2],
  [2, -1],
  [1, 3],
  [3, 1],
  [3, 4],
  [4, 3],
  [3, -4],
  [4, -3],
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lanes: Args[][] = [[], []];
    for (const h of span(-4, 4))
      for (const k of span(-4, 4))
        for (const R of span(2, 30)) {
          if (h === 0 || k === 0 || usedBefore(h, k, R)) continue;
          for (const [a, b] of DIRS) {
            for (const S of span(1, 15)) {
              const g: Args = [0, h, k, R, a, b, S];
              if (!bad(...g)) lanes[0]!.push(g);
            }
            const g: Args = [1, h, k, R, a, b, 0];
            if (!bad(...g)) lanes[1]!.push(g);
          }
        }
    const picked = [0, 1].map((i) => pick(lanes[i]!, `${KEY}:${i}`, 40));
    const out: Args[] = [];
    for (let i = 0; picked.some((l) => i < l.length); i++)
      for (const l of picked) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const lineK = (a: number, b: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
  ])}+k=0`;
const rootS = (s: number) =>
  isSq(s) ? `${Math.round(Math.sqrt(s))}` : `\\sqrt{${s}}`;
const HEAD =
  "원 $@$와 직선 $@$가 서로 다른 두 점 $\\mathrm{A}$, $\\mathrm{B}$에서 만나고, 원의 중심을 $\\mathrm{C}$라 하자.";

export const areaWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "두 교점과 원의 중심이 만드는 삼각형의 넓이(과정)",
  ability: "reasoning",
  plan: "중심과 직선 사이의 거리 d 를 k 의 식으로 쓰고, 중심에서 현에 내린 수선이 현을 이등분함을 써서 넓이를 d√(r² − d²) 로 나타낸다. 넓이의 조건으로 d² 을 구한 뒤 거리의 식으로 k 를 구한다.",
  why: "중심에서 현에 내린 수선은 현을 이등분하고 그 길이가 중심과 직선 사이의 거리 d 이므로, 삼각형의 밑변은 2√(r² − d²) · 높이는 d 이다 — 넓이가 d 하나의 식이 되어 넓이의 조건이 d 를 정하고, d 가 상수를 정한다.",
  concepts: [2, 4],
  pre: [],
  bundle: "현",
  prompt: [
    `${HEAD} 삼각형 $\\mathrm{ABC}$의 넓이가 $@$일 때, 상수 $k$의 값 가운데 가장 큰 값을 구하는 과정을 서술하시오.`,
    `${HEAD} 삼각형 $\\mathrm{ABC}$의 넓이가 최대가 되도록 하는 상수 $k$의 값 가운데 작은 값을 구하는 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "중심은 -4 ~ 4 의 정수 좌표(두 좌표 모두 0 아님) · 반지름의 제곱 2 ~ 30 · 직선 ax + by + k = 0 의 방향 열둘(a² + b² ≠ 1) · 넓이 1 ~ 15 · (넓이를 줌) d² 의 두 값은 r² 보다 작은 서로 다른 자연수 · 가장 큰 k 는 정수 · 계수 30 이하 · 답 40 이하 · 앞 차시가 쓴 원 · HC20113 이 쓴 삼각형 · 3 : 4 : 5 닮음꼴은 뺀다",
    when: "½ 을 빠뜨린 값 · 높이를 r 로 놓은 값 · √(a² + b²) 로 나누지 않은 값 · 중심의 부호를 반대로 한 값 · (최대) d = r/2 로 놓은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "점과 직선 사이의 거리 · 현의 수직이등분 · 넓이를 d 의 식으로 · d² 에 대한 이차방정식(이차함수의 최대) · 절댓값",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const s = core(...a);
      return [triangleKey(a[3], s.D2)];
    },
    count: 6,
    audit(...a) {
      const [br, h, k, R, aa, bb, S] = a;
      const got = byText(
        br,
        circleText(h, k, R),
        lineK(aa, bb),
        br ? "" : String(S),
      );
      return !close(got.ans, core(...a).ans) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(현의 수직이등분)을 빼면 높이를 r 로 놓은 값 — 정수가 아니면 √(a² + b²) 로 나누지 않은 값
    drop: (...a) => {
      for (const rule of ["height", "nodiv", "sign"] as Rule[]) {
        const v = core(...a, rule).ans;
        if (isInt(v)) return `$${ft(v)}$`;
      }
      const s = core(...a);
      return `$${ft(a[0] ? s.Q - s.n0 : -s.Q - s.n0)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, R, a, b, S] = g;
    const s = core(...g);
    const u = poly([
      [1, "k"],
      [s.n0, ""],
    ]);
    const kLo = -s.Q - s.n0;
    const third: Marked = br
      ? [
          `넓이의 제곱은 $d^{2}(${R}-d^{2})=-\\left(d^{2}-${ft(R / 2)}\\right)^{2}+${ft((R * R) / 4)}$이고 $0<d^{2}<${R}$에 $${ft(R / 2)}$이 들므로 $d^{2}=${ft(R / 2)}$일 때 넓이가 최대이다.`,
          `꼭짓점을 잘못 구하였다. 앞 기준이 틀려도 그 식의 최댓값이 바르면 깎지 않는다.`,
          `$\\angle\\mathrm{ACB}=90^{\\circ}$일 때 최대임을 밝혀도 된다.`,
          `넓이가 최대일 때 $d=\\dfrac{r}{2}$로 놓았다.`,
          undefined,
          { evidence: "넓이가 최대일 때의 d²" },
        ]
      : [
          `넓이가 $${S}$이므로 $d^{2}(${R}-d^{2})=${S * S}$에서 $(d^{2}-${ft(s.lo)})(d^{2}-${ft(s.D2)})=0$, 곧 $d^{2}=${ft(s.lo)}$ 또는 $d^{2}=${ft(s.D2)}$이다(둘 다 $r^{2}$보다 작다).`,
          `근을 잘못 구하였다.`,
          `$k$의 방정식을 바로 풀어 $(${u})^{2}$을 구해도 이 기준의 점수를 준다.`,
          `$d^{2}$의 두 값 가운데 작은 값만 구하였다.`,
          undefined,
          { evidence: "d² 의 값" },
        ];
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      slots: br
        ? [circleText(h, k, R), lineK(a, b)]
        : [circleText(h, k, R), lineK(a, b), String(S)],
      answer: `$${ft(s.ans)}$`,
      steps: [
        `넓이를 $d$의 식으로 나타내어 $d^{2}$, $k$의 차례로 구한다.`,
        [
          `완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $\\mathrm{C}${pt(h, k)}$이고 $r^{2}=${R}$이다. 중심과 직선 사이의 거리를 $d$라 하면 $d=\\dfrac{|${u}|}{${rootS(s.s)}}$이다.`,
          `중심, 반지름, 거리의 식 가운데 하나를 잘못 구하였다.`,
          `수선의 발로 거리를 나타내도 된다.`,
          `중심의 좌표의 부호를 바꿔 거리의 식을 세웠다.`,
          undefined,
          { evidence: "중심 · 반지름 · 거리의 식" },
        ],
        [
          `중심에서 현에 내린 수선은 현을 이등분하므로 현의 길이의 절반 $m$은 $m^{2}=r^{2}-d^{2}=${R}-d^{2}$이고, 넓이는 $\\dfrac{1}{2}\\times2m\\times d=d\\sqrt{${R}-d^{2}}$이다.`,
          `넓이의 식에서 계수를 잘못 놓았다.`,
          `두 반지름을 두 변으로 하는 삼각형이나 두 근의 차로 구한 현으로 넓이를 세워도 된다.`,
          br
            ? `피타고라스 정리를 쓰지 않고 현의 길이의 절반을 $m=r-d$로 놓았다.`
            : `$\\dfrac{1}{2}$을 빠뜨려 넓이를 $2md$로 놓았다.`,
          undefined,
          { evidence: "넓이의 식" },
        ],
        third,
        [
          `${br ? "" : `$d^{2}$이 클수록 $|${u}|$이 크므로 `}$d^{2}=${ft(s.D2)}$일 때 $${u}=\\pm ${ft(s.Q)}$, 곧 $k=${ft(s.kMax)}$ 또는 $k=${ft(kLo)}$이다.`,
          `$|${u}|$의 값은 바르나 $k$를 잘못 셈하였${br ? "거나 한쪽 값만 구하였" : ""}다. 고르기만 틀리면 답에서만 깎는다.`,
          br
            ? `$k$에 대한 방정식을 바로 풀어도 된다.`
            : `$k$의 네 값을 모두 구해 고르거나 $k$의 방정식을 바로 풀어도 된다.`,
          `$${rootS(s.s)}$를 곱하지 않고 $|${u}|=d$로 놓았다.`,
          undefined,
          { evidence: "k 의 값" },
        ],
        `따라서 구하는 $k$의 값은 $${ft(s.ans)}$이다.`,
      ],
    });
  },
  check([c1, c2, c3], form) {
    const got = byText(form, String(c1), String(c2), c3 ? String(c3) : "");
    need(isInt(got.ans), "k 가 정수가 아닙니다.");
    // 채점 줄마다의 사실: 반지름의 제곱 · 현의 절반의 제곱 · d² · k + n
    return res(
      num(Math.round(got.ans)),
      [eq("r^{2}", num(Math.round(got.R)))],
      [E(`${Math.round(got.R)}-d^{2}`)],
      [eq("d^{2}", num(Math.round(got.D2 * 2), 2))],
      [E(`k+(${got.n0})`)],
    );
  },
});

/** 인쇄된 원 · 직선 · 넓이로(저작 쪽 셈을 부르지 않는다). 상수 k 는 0 으로 읽는다. */
function byText(form: number, circle: string, line: string, area: string) {
  need(/\+k=0$/.test(line), "직선의 상수항을 읽을 수 없습니다.");
  const p = readEq(circle);
  const [a, b, c0] = readLine(line.replace("k", "0"));
  need(c0 === 0, "직선의 상수항을 읽을 수 없습니다.");
  const S = form ? 0 : Number(area);
  need(
    form === 1 || (Number.isInteger(S) && S > 0),
    "넓이를 읽을 수 없습니다.",
  );
  const t = core(form, p.h, p.k, p.r2, a, b, S);
  need(Number.isFinite(t.kMax), "넓이를 만족시키는 k 가 없습니다.");
  return { ...t, R: p.r2 };
}
