/**
 * 15-10 위치 관계에 따른 상수의 범위(과정) (기본 · 서술형 · 그림 없음). 설계 §3 · 묶음 «거리».
 *
 * 판단: 원의 중심과 반지름 → 중심과 직선 ax + by + k = 0 사이의 거리 d = |k + n|/√(a² + b²) → d < r(두 점) 또는 d > r(만나지 않음) →
 * 절댓값 부등식을 풀어 k 의 범위.
 * 채점(HC20111 첫 검토의 규칙): 부분 점수 칸에 «점수를 주지 않는다»를 쓰지 않는다 · 앞 기준의 틀린 값을 바르게 이어 간 답은 뒤 기준에서
 * 다시 깎지 않는다 · 직선의 식을 원의 방정식에 넣어 판별식으로 푸는 풂도 만점(총괄 HC20115 지시 1).
 * 갈래: 서로 다른 두 점에서 만남 / 만나지 않음. 범위의 끝은 정수(r²(a² + b²) 가 제곱수).
 * 핵심 실수(설계의 ⑤ · ①): 부등호의 방향을 반대로(다른 갈래의 범위) · 끝에 등호를 넣음 · √(a² + b²) 로 나누지 않음 · 중심의 부호 반대.
 * 같은 문항 열쇠: 15-2 의 직선 갈래와 함께 `rangeKey(r², a² + b²)`(총괄 지시 1).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  pick,
  poly,
  pt,
  rangeKey,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "circle-line-range-written";
/** 갈래(0 두 점 · 1 만나지 않음) · 원 · 직선 ax + by + k = 0 의 방향 */
type Args = [br: number, h: number, k: number, R: number, a: number, b: number];
const BRANCH = ["서로 다른 두 점에서 만남", "만나지 않음"] as const;
const isSq = (v: number) =>
  v > 0 && Math.round(Math.sqrt(v)) ** 2 === Math.round(v);

function core(h: number, k: number, R: number, a: number, b: number) {
  const s = a * a + b * b;
  const n0 = a * h + b * k;
  const q = Math.sqrt(R * s);
  return { s, n0, q, lo: -q - n0, hi: q - n0, Q: R * s };
}
/** 완전제곱식에서 상수항을 우변으로 옮길 때 부호를 바꾸지 않은 r²: (x − h)² + (y − k)² = h² + k² + C(바르게는 − C) */
export const signSlipR = (h: number, k: number, R: number) => {
  const C = h * h + k * k - R;
  return h * h + k * k + C;
};
/** 수 뒤의 «로 / 으로»(끝자리 0 · 3 · 6 은 받침이 있어 «으로») */
const josaRo = (v: number) =>
  [0, 3, 6].includes(Math.abs(v) % 10) ? "으로" : "로";
const rangeText = (br: number, lo: number, hi: number) =>
  br ? `$k<${ft(lo)}$ 또는 $k>${ft(hi)}$` : `$${ft(lo)}<k<${ft(hi)}$`;

function bad(...g: Args): string | false {
  const [, h, k, R, a, b] = g;
  if (h === 0 || k === 0) return "중심의 좌표에 0 이 있음";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (b === 0 || a === 0) return "직선이 좌표축에 평행";
  const s = core(h, k, R, a, b);
  if (s.s === 1) return "나누는 수가 1";
  if (!isSq(s.Q)) return "범위의 끝이 정수가 아님";
  if (s.n0 === 0) return "중심의 부호를 바꿔도 같은 범위";
  if (isSq(R) && R * R === s.Q) return "r² 를 r 로 써도 같은 범위";
  // 기준 1 의 흔한 오류(상수항의 부호를 바꾸지 않음)는 끝까지 셈해 반지름이 나오고 범위가 정답과 달라야 한다(첫 검토 33 ~ 38)
  const slipR = signSlipR(h, k, R);
  if (!(slipR > 0) || slipR === R) return "상수항의 부호 실수로 반지름이 없음";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C, a, b].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  if (Math.abs(s.lo) > 40 || Math.abs(s.hi) > 40) return "범위의 끝이 큼";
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
        for (const R of span(2, 50))
          for (const [a, b] of DIRS)
            for (const br of [0, 1]) {
              const g: Args = [br, h, k, R, a, b];
              if (!bad(...g)) lanes[br]!.push(g);
            }
    const picked = [1, 0].map((i) => pick(lanes[i]!, `${KEY}:${i}`, 40));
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

export const rangeWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "위치 관계에 따른 상수의 범위(과정)",
  ability: "calculation",
  plan: "원의 중심과 반지름을 구하고, 중심과 직선 사이의 거리를 상수 k 의 식으로 쓴 뒤 위치 관계에 맞는 d 와 r 의 대소를 세워 절댓값 부등식을 푼다.",
  why: "원과 직선의 위치 관계는 중심과 직선 사이의 거리 d 와 반지름 r 의 대소로 정해진다 — d < r 이면 두 점에서 만나고 d > r 이면 만나지 않는다. 직선을 원의 방정식에 넣은 이차방정식의 판별식으로도 같은 범위가 나온다.",
  concepts: [2, 3],
  pre: [],
  bundle: "거리",
  prompt: [
    "원 $@$와 직선 $@$가 서로 다른 두 점에서 만나도록 하는 실수 $k$의 값의 범위를 구하는 과정을 서술하시오.",
    "원 $@$와 직선 $@$가 만나지 않도록 하는 실수 $k$의 값의 범위를 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심은 -4 ~ 4 의 정수 좌표(두 좌표 모두 0 아님) · 반지름의 제곱 2 ~ 50 · 직선 ax + by + k = 0 의 방향 열둘(a² + b² ≠ 1) · r²(a² + b²) 가 제곱수(범위의 끝이 정수) · 계수 30 이하 · 범위의 끝 40 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "부등호의 방향을 반대로 한 범위 · √(a² + b²) 로 나누지 않은 범위 · 중심의 부호를 반대로 한 범위 · r² 를 r 로 쓴 범위가 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 점과 직선 사이의 거리 · d 와 r 의 대소 · 절댓값 부등식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , R, aa, bb] = a;
      return [rangeKey(R, aa * aa + bb * bb)];
    },
    count: 6,
    audit(...a) {
      const [br, h, k, R, aa, bb] = a;
      const got = byText(circleText(h, k, R), lineK(aa, bb));
      const s = core(h, k, R, aa, bb);
      return (
        rangeText(br, got.lo, got.hi) !== rangeText(br, s.lo, s.hi) &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(거리와 반지름의 대소)을 빼면 부등호의 방향을 반대로
    drop: (...a) => {
      const s = core(
        ...(a.slice(1) as [number, number, number, number, number]),
      );
      return rangeText(1 - a[0], s.lo, s.hi);
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, R, a, b] = g;
    const s = core(h, k, R, a, b);
    const u = poly([
      [1, "k"],
      [s.n0, ""],
    ]);
    const answer = rangeText(br, s.lo, s.hi);
    const rel = br ? ">" : "<";
    const solved = br
      ? `$${u}<${-s.q}$ 또는 $${u}>${s.q}$`
      : `$${-s.q}<${u}<${s.q}$`;
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      slots: [circleText(h, k, R), lineK(a, b)],
      answer,
      steps: [
        `원의 중심과 반지름을 구하고, 중심과 직선 사이의 거리 $d$를 $k$의 식으로 써서 $d$와 반지름 $r$의 대소로 $k$의 값의 범위를 구한다.`,
        [
          `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $r=${rootText(R)}$이고 $r^{2}=${R}$이다.`,
          `완전제곱식으로 고쳤으나 중심의 좌표나 반지름 가운데 하나를 잘못 구하였다.`,
          `직선의 방정식을 $y$에 대하여 풀어 원의 방정식에 넣고 판별식으로 풀어도 된다. 그때는 $x$에 대한 이차방정식을 바르게 세운 것으로 이 기준의 점수를 준다.`,
          `상수항을 우변으로 옮길 때 부호를 바꾸지 않아 반지름의 길이의 제곱을 $${signSlipR(h, k, R)}$${josaRo(signSlipR(h, k, R))} 보았다.`,
          undefined,
          { evidence: "중심과 반지름" },
        ],
        [
          `중심과 직선 사이의 거리를 $d$라 하면 $d=\\dfrac{|${u}|}{${rootS(s.s)}}$이다. ${br ? "만나지 않으려면" : "서로 다른 두 점에서 만나려면"} $d${rel}r$이어야 하므로 $\\dfrac{|${u}|}{${rootS(s.s)}}${rel}${rootText(R)}$, 곧 $|${u}|${rel}${s.q}$이다.`,
          `$d${rel}r$을 바르게 세웠으나 거리의 식이나 우변의 값을 잘못 구하였다. 앞 기준의 중심이나 반지름이 틀렸어도 그 값으로 바르게 세웠으면 여기서 다시 깎지 않는다.`,
          `판별식으로 푸는 경우에는 이차방정식의 판별식 $D$에 대하여 ${br ? "$D<0$" : "$D>0$"}을 바르게 세우면 이 기준의 점수를 준다.`,
          `점과 직선 사이의 거리를 구할 때 $${rootS(s.s)}$로 나누지 않았다.`,
          undefined,
          { evidence: "거리와 반지름의 대소" },
        ],
        [
          `절댓값 부등식을 풀면 ${solved}이므로 ${answer}이다. 끝에서는 $d=r$이 되어 원과 직선이 접하므로 등호는 들지 않는다.`,
          `한쪽 끝의 값을 잘못 구하였거나, 경계의 값은 바르게 구하였으나 등호를 넣었다. 앞 기준의 부등식이 틀렸어도 그 부등식을 바르게 풀었으면 여기서 다시 깎지 않는다.`,
          `양변을 제곱하여 $(${u})^{2}${rel}${s.Q}$을 풀어도 된다. $D$의 부호에서 얻은 $k$에 대한 이차부등식을 풀어도 된다.`,
          `부등호의 방향을 반대로 하여 ${br ? "두 점에서 만나는" : "만나지 않는"} 범위를 구하였다.`,
          undefined,
          { evidence: "k 의 값의 범위" },
        ],
        `따라서 구하는 $k$의 값의 범위는 ${answer}이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const got = byText(String(c1), String(c2));
    // 채점 줄마다의 사실: 반지름의 제곱 · |k + n| 의 상한 · k + n
    return res(
      rangeText(form, got.lo, got.hi),
      [eq("r^{2}", num(Math.round(got.R)))],
      [num(Math.round(got.q))],
      [E(`k+(${got.n0})`)],
    );
  },
});

/** 인쇄된 원과 직선으로(저작 쪽 셈을 부르지 않는다). 상수 k 는 0 으로 읽는다. */
function byText(circle: string, line: string) {
  need(/\+k=0$/.test(line), "직선의 상수항을 읽을 수 없습니다.");
  const p = readEq(circle);
  const [a, b, c0] = readLine(line.replace("k", "0"));
  need(c0 === 0, "직선의 상수항을 읽을 수 없습니다.");
  const t = core(p.h, p.k, p.r2, a, b);
  need(isSq(t.Q), "범위의 끝이 정수가 아닙니다.");
  return { ...t, R: p.r2 };
}
