/**
 * 15-9 원 위의 점 가운데 직선까지의 거리가 정해진 점의 개수 (심화 · 단답형 · 그림 없음). 설계 §3 · 묶음 «원 위의 점».
 *
 * 판단: 직선 l 까지의 거리가 t 인 점은 l 에 평행하고 l 과의 거리가 t 인 두 직선 위에 있다 → 중심에서 두 직선까지의 거리 d + t · |d − t| →
 * 각각 r 과 견주어 두 점 · 한 점(접함) · 없음 → 개수의 합(0 ~ 4).
 * 총괄 HC20115 지시 7: 경우마다 개수를 해설에 적는다 · 답을 몰지 않는다 · 끝 r − d · r + d(만나지 않으면 d − r)를 넣는다.
 * 갈래: 원과 직선이 만남(경우 셋: t < r − d → 4 · t = r − d → 3 · r − d < t < r + d → 2) /
 * 만나지 않음(경우 셋: t = d − r → 1 · d − r < t < d + r → 2 · t = d + r → 1). 경우마다 한 문항씩 — 갈래는 절반씩 · 답은 4 · 3 · 2 · 1 · 2 · 1.
 * 답 0 은 발문의 «= 0» 과 겹쳐 묻지 않는다(해설에는 «만나지 않는다 → 0 개»를 적는다).
 * 핵심 실수(`test` — 그 실수가 개수를 바꾸는 경우에 셈한 값이 정답과 다름): 한쪽 평행선만 셈 · 접하는 경우를 둘로 셈 ·
 * 거리에서 √(a² + b²) 로 나누지 않음.
 * 변조: 개수는 거칠어 찍힌 수 하나를 바꿔도 그대로이기 쉽다 — 중간값(d · r · d + t)을 사실로 둔다.
 * 같은 문항 열쇠: `h2f15:onpoint:r²|d²` — 15-7 · 15-12 와 함께.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  distText,
  ft,
  general,
  lineText,
  pick,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "circle-line-point-count";
/** 경우(0 ~ 6, 3 은 쓰지 않음) · 원 · 직선 ax + by + c = 0 · t² */
type Args = [
  form: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
  t2: number,
];
const BRANCH = ["원과 직선이 만남", "원과 직선이 만나지 않음"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isInt = (v: number) => Number.isFinite(v) && close(v, Math.round(v));

/** 중심까지의 거리가 e 인 직선과 원의 교점의 개수 */
const meet = (e: number, r: number, twoAtTouch = false) =>
  e < r - EPS ? 2 : close(e, r) ? (twoAtTouch ? 2 : 1) : 0;

type Rule = "" | "one" | "touch" | "nodiv";
function core(
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
  t2: number,
  rule: Rule = "",
) {
  const s = a * a + b * b;
  const n1 = a * h + b * k + c;
  const d2 = rule === "nodiv" ? n1 * n1 : (n1 * n1) / s;
  const d = Math.sqrt(d2);
  const r = Math.sqrt(R);
  const t = Math.sqrt(t2);
  const far = d + t;
  const near = Math.abs(d - t);
  const touch = rule === "touch";
  const nFar = meet(far, r, touch);
  const nNear = meet(near, r, touch);
  // 한쪽 평행선만: 원에 가까운 쪽(중심까지의 거리가 작은 쪽)만 센다
  const count = rule === "one" ? nNear : nFar + nNear;
  return { s, n1, d2, d, r, t, far, near, nFar, nNear, count };
}

/** 경우 */
function caseOf(d: number, r: number, t: number) {
  if (d < r - EPS) {
    if (t < r - d - EPS) return 0;
    if (close(t, r - d)) return 1;
    if (t < r + d - EPS) return 2;
    if (close(t, r + d)) return 3;
    return -1;
  }
  if (d > r + EPS) {
    if (close(t, d - r)) return 4;
    if (t > d - r + EPS && t < d + r - EPS) return 5;
    if (close(t, d + r)) return 6;
  }
  return -1;
}

/** d² · r² · t² 가 같은 √m 의 정수배의 제곱인가 */
function share(...v: number[]) {
  if (!v.every(isInt)) return undefined;
  const w = v.map(Math.round);
  for (let m = 1; m <= Math.min(...w); m++) {
    if (w.some((x) => x % m)) continue;
    if ([...Array(m).keys()].some((q) => q > 1 && m % (q * q) === 0)) continue;
    const u = w.map((x) => Math.sqrt(x / m));
    if (u.every(isInt)) return { m, u: u.map(Math.round) };
  }
  return undefined;
}

function bad(...g: Args): string | false {
  const [form, h, k, R, a, b, c, t2] = g;
  if (h === 0 || k === 0) return "중심의 좌표에 0 이 있음";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C, a, b, c].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  const s = core(h, k, R, a, b, c, t2);
  if (s.s === 1) return "나누는 수가 1";
  if (!share(s.d2, R, t2)) return "d · r · t 가 같은 √m 의 정수배가 아님";
  if (s.d2 < EPS) return "직선이 중심을 지남";
  if (close(s.d, s.t)) return "평행선 하나가 중심을 지남";
  if (close(s.d, s.r)) return "직선이 원에 접함";
  // 변조: 찍힌 수 하나의 부호를 바꾸거나 1 바꿔도 (d², r²) 이 같으면 그 수가 사실에 쓰이지 않는다
  const P = [A, B, C, a, b, c];
  for (let i = 0; i < 6; i++)
    for (const f of [
      (v: number) => -v,
      (v: number) => v + 1,
      (v: number) => v - 1,
    ]) {
      const q = [...P];
      q[i] = f(q[i]!);
      if (q[i] === P[i] || (q[3] === 0 && q[4] === 0)) continue;
      const [hh, kk] = [-q[0]! / 2, -q[1]! / 2];
      const RR = hh * hh + kk * kk - q[2]!;
      const m = core(hh, kk, RR, q[3]!, q[4]!, q[5]!, t2);
      if (close(RR, R) && close(m.d2, s.d2))
        return "찍힌 수를 바꿔도 d 와 r 이 같음";
    }
  if (caseOf(s.d, s.r, s.t) !== form) return "경우가 맞지 않음";
  // 0 인 계수는 찍히지 않는다
  const printed = [A, B, C, a, b, c, ...(isInt(s.t) ? [s.t] : [])].filter(
    (v) => v !== 0,
  );
  if (printed.map(Math.abs).includes(s.count)) return "답이 발문의 수와 같다";
  // 실수는 그것이 개수를 바꾸는 경우에만 견준다
  for (const rule of ["one", "touch", "nodiv"] as Rule[]) {
    if (rule === "one" && s.nFar === 0) continue;
    if (rule === "touch" && !(form === 1 || form === 4 || form === 6)) continue;
    const v = core(h, k, R, a, b, c, t2, rule).count;
    if (v === s.count) return `실수(${rule})의 값이 정답과 같다`;
  }
  return false;
}

const DIRS: [number, number][] = [
  [1, 1],
  [1, -1],
  [1, 2],
  [2, 1],
  [1, -2],
  [2, -1],
  [3, 4],
  [4, 3],
  [3, -4],
  [4, -3],
  [1, 3],
  [3, 1],
  [1, -3],
  [3, -1],
  [5, 12],
  [12, 5],
  [5, -12],
  [12, -5],
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lanes: Args[][] = [[], [], [], [], [], [], []];
    const circles = span(-4, 4).flatMap((h) =>
      span(-4, 4).flatMap((k) => span(1, 45).map((R) => [h, k, R] as const)),
    );
    const fresh = circles.filter(
      ([h, k, R]) => !(h === 0 && k === 0) && !usedBefore(h, k, R),
    );
    for (const [h, k, R] of pick(fresh, `${KEY}:circle`, 260))
      for (const [a, b] of DIRS)
        for (const c of span(-20, 20)) {
          // d 와 r 이 같은 √m 의 정수배일 때만 t² = w²m 을 본다(같은 결과 · 범위 시험의 시간)
          const n1 = a * h + b * k + c;
          const w = share((n1 * n1) / (a * a + b * b), R);
          if (!w) continue;
          for (const t2 of span(1, 9)
            .map((u) => u * u * w.m)
            .filter((v) => v <= 80)) {
            const s = core(h, k, R, a, b, c, t2);
            const f = caseOf(s.d, s.r, s.t);
            if (f < 0) continue;
            const g: Args = [f, h, k, R, a, b, c, t2];
            if (!bad(...g)) lanes[f]!.push(g);
          }
        }
    // 먼 직선이 원과 만나지 않는 꼴(2 · 4 · 5 · 6)은 가까운 직선만 세어도 맞는다 — 유형의 절반까지(첫 검토 69 ~ 74).
    // 두 직선이 모두 원과 만나는 꼴(0 · 1)을 셋 두려고 꼴 1 을 두 줄로 나눈다.
    const one = pick(lanes[1]!, `${KEY}:1`, 60);
    const byForm = (i: number) => pick(lanes[i]!, `${KEY}:${i}`, 30);
    const picked = [
      byForm(0),
      byForm(4),
      one.filter((_, j) => j % 2 === 0),
      byForm(5),
      one.filter((_, j) => j % 2 === 1),
      byForm(6),
    ];
    const out: Args[] = [];
    for (let i = 0; picked.some((l) => i < l.length); i++)
      for (const l of picked) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const cmp = (x: number, y: number) => (close(x, y) ? "=" : x < y ? "<" : ">");
/** 거리와 반지름의 견줌 — 같으면 같은 수를 두 번 적지 않는다(재검토 7) */
const versus = (x: number, xt: string, r: number, rt: string) =>
  close(x, r)
    ? "이 거리가 반지름의 길이와 같으므로"
    : `$${xt}${cmp(x, r)}${rt}$이므로`;
const say = (n: number) =>
  n === 2
    ? "원과 서로 다른 두 점에서 만난다"
    : n === 1
      ? "원에 접하여 한 점에서 만난다"
      : "원과 만나지 않는다";

export const pointCount = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "원 위의 점 가운데 직선까지의 거리가 정해진 점의 개수",
  ability: "reasoning",
  plan: "직선까지의 거리가 t 인 점들이 이루는, 직선에 평행한 두 직선을 떠올린다. 원의 중심에서 두 직선까지의 거리 d + t · |d − t| 를 반지름과 견주어 각 직선과 원의 교점의 개수를 세고 더한다.",
  why: "한 직선까지의 거리가 t 인 점 전체는 그 직선에 평행한 두 직선이다 — 원 위의 그런 점은 이 두 직선과 원의 교점이므로, 두 직선 각각의 위치 관계(중심까지의 거리와 반지름의 대소)로 개수가 정해진다.",
  concepts: [2, 5],
  pre: [],
  bundle: "원 위의 점",
  prompt: [
    "원 $@$ 위의 점 가운데 직선 $@$까지의 거리가 $@$인 점의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심은 -4 ~ 4 의 정수 좌표(두 좌표 모두 0 아님) · 반지름의 제곱 1 ~ 45 · 직선의 방향 열여덟(a² + b² ≠ 1) · 상수항 -20 ~ 20 · 정해진 거리의 제곱 1 ~ 80 · 중심과 직선 사이의 거리 d · 반지름 r · 거리 t 는 같은 √m 의 정수배 · 직선은 원에 접하지 않고 평행선은 중심을 지나지 않는다 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "한쪽 평행선만 센 값(바깥 평행선이 원과 만날 때) · 접하는 경우를 둘로 센 값(접하는 평행선이 있을 때) · √(a² + b²) 로 나누지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "점과 직선 사이의 거리 · 평행한 두 직선 · 위치 관계 둘 · 개수의 합",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h, k, R, aa, bb, c, t2] = a;
      const d2 = core(h, k, R, aa, bb, c, t2).d2;
      return [
        `h2f15:onpoint:${R}|${ft(d2)}`,
        // 경우마다 한 문항(꼴 1 만 두 문항 — 반지름 : 거리가 다르게) · 같은 원은 한 번
        a[0] === 1
          ? `h2f15:pc-case:1|${+(d2 / R).toFixed(6)}`
          : `h2f15:pc-case:${a[0]}`,
        `h2f15:pc-circle:${h}|${k}|${R}`,
      ];
    },
    count: 6,
    audit(...a) {
      const [, h, k, R, aa, bb, c, t2] = a;
      const got = byText(
        circleText(h, k, R),
        lineText(aa, bb, c),
        rootText(t2),
      );
      return (
        got.count !== core(h, k, R, aa, bb, c, t2).count &&
        "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(원 위의 점과 직선 사이의 거리 — 중심에서 가까운 평행선)을 빼면 바깥 평행선만 센다(늘 정답보다 작다)
    drop: (...a) => {
      const [, h, k, R, aa, bb, c, t2] = a;
      return `$${core(h, k, R, aa, bb, c, t2).nFar}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, h, k, R, a, b, c, t2] = g;
    const s = core(h, k, R, a, b, c, t2);
    const w = share(s.d2, R, t2)!;
    const [ud, , ut] = w.u;
    const rt = (n: number) => rootText(n * n * w.m);
    const d = rt(ud!);
    const r = rootText(R);
    const t = rootText(t2);
    const far = rt(ud! + ut!);
    const near = rt(Math.abs(ud! - ut!));
    return scrub({
      branch: BRANCH[form < 4 ? 0 : 1]!,
      form: 0,
      slots: [circleText(h, k, R), lineText(a, b, c), t],
      answer: `$${s.count}$`,
      steps: [
        `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $r=${r}$이다.`,
        `중심과 직선 사이의 거리를 $d$라 하면 ${distText(s.n1, s.s, s.d2, ft)}${isInt(Math.sqrt(s.s)) ? "" : `, 곧 $d=${d}$`}이다. $d${cmp(s.d, s.r)}r$이므로 원과 직선은 ${s.d < s.r ? "서로 다른 두 점에서 만난다" : "만나지 않는다"}.`,
        `직선까지의 거리가 $${t}$인 점은 이 직선에 평행하고 이 직선과의 거리가 $${t}$인 두 직선 위에 있다. 원의 중심에서 두 직선까지의 거리는 각각 $d+${t}=${far}$, $|d-${t}|=${near}$이다.`,
        `중심까지의 거리가 $d+${t}=${far}$인 직선은 ${versus(s.far, far, s.r, r)} ${say(s.nFar)}. 곧 이 직선 위의 점은 $${s.nFar}$개이다.`,
        `중심까지의 거리가 $${near}$인 직선은 ${versus(s.near, near, s.r, r)} ${say(s.nNear)}. 곧 이 직선 위의 점은 $${s.nNear}$개이다.`,
        s.nFar && s.nNear
          ? `따라서 구하는 점의 개수는 $${s.nFar}+${s.nNear}=${s.count}$이다.`
          : s.count
            ? `따라서 구하는 점은 한 직선 위에만 있고, 그 개수는 $${s.count}$이다.`
            : `따라서 직선까지의 거리가 $${rootText(t2)}$인 점은 원 위에 없으므로 구하는 개수는 $0$이다.`,
      ],
    });
  },
  check([c1, c2, c3]) {
    const got = byText(String(c1), String(c2), String(c3));
    // 사실: 거리 d · 반지름 r · 바깥 평행선까지의 거리 d + t
    return res(num(got.count), [
      eq("d", E(rootText(Math.round(got.d2)))),
      eq("r", E(rootText(got.R))),
      eq(`d+${String(c3).trim()}`, E(got.farText)),
    ]);
  },
});

/** 인쇄된 원 · 직선 · 거리로(저작 쪽 셈을 부르지 않는다) */
function byText(circle: string, line: string, dist: string) {
  const p = readEq(circle);
  const [a, b, c] = readLine(line);
  const m = /^(\d*)\\sqrt\{(\d+)\}$|^(\d+)$/.exec(dist.trim());
  need(!!m, "거리를 읽을 수 없습니다.");
  const t2 = m![3]
    ? Number(m![3]) ** 2
    : (m![1] ? Number(m![1]) : 1) ** 2 * Number(m![2]);
  const got = core(p.h, p.k, p.r2, a, b, c, t2);
  const w = share(got.d2, p.r2, t2);
  need(!!w, "거리가 같은 √m 의 정수배가 아닙니다.");
  const farText = rootText((w!.u[0]! + w!.u[2]!) ** 2 * w!.m);
  return { ...got, R: p.r2, farText };
}
