/**
 * 15-7 원 위의 점과 직선 사이의 거리의 최대 · 최소 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «원 위의 점».
 *
 * 판단: 원의 중심과 반지름 → 중심과 직선 사이의 거리 d → d > r 이므로 만나지 않음(총괄 HC20115 지시 5 — 만나지 않는 직선만 · 해설에 적는다) →
 * 원 위의 점과 직선 사이의 거리는 중심을 지나 직선에 수직인 직선 위의 두 점에서 최대 d + r · 최소 d − r.
 * 갈래(묻는 값): 최댓값 / 최솟값 / 최댓값과 최솟값의 곱(d² − r²). 합은 2d 라 반지름을 안 써도 나오므로 묻지 않는다.
 * d 와 r 은 같은 √m 의 정수배(답이 a√m 꼴 하나).
 * 핵심 실수(`test` — 정답과 다름): 반지름을 더하거나 빼지 않음(d) · √(a² + b²) 로 나누지 않음 · 중심의 부호 반대 · 최대와 최소를 바꿈 ·
 * r 대신 r² 을 씀.
 * 같은 문항 열쇠: `h2f15:onpoint:r²|d²` — 15-12(넓이의 최대 · 최소, 높이가 d ± r)와 함께 쓴다.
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

const KEY = "circle-point-line-far";
/** 묻는 값(0 최댓값 · 1 최솟값 · 2 곱) · 원 · 직선 ax + by + c = 0 */
type Args = [
  form: number,
  h: number,
  k: number,
  R: number,
  a: number,
  b: number,
  c: number,
];
const BRANCH = ["최댓값", "최솟값", "최댓값과 최솟값의 곱"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isInt = (v: number) => Number.isFinite(v) && close(v, Math.round(v));

type Rule = "" | "nor" | "nodiv" | "sign" | "swap" | "rsq";
/** 거리 · 반지름 · 묻는 값 */
function core(
  form: number,
  h0: number,
  k0: number,
  R: number,
  a: number,
  b: number,
  c: number,
  rule: Rule = "",
) {
  const [h, k] = rule === "sign" ? [-h0, -k0] : [h0, k0];
  const s = a * a + b * b;
  const n1 = a * h + b * k + c;
  const d2 = rule === "nodiv" ? n1 * n1 : (n1 * n1) / s;
  const d = Math.sqrt(d2);
  const r = rule === "nor" ? 0 : rule === "rsq" ? R : Math.sqrt(R);
  const f = rule === "swap" && form < 2 ? 1 - form : form;
  const value = f === 0 ? d + r : f === 1 ? d - r : (d + r) * (d - r);
  return { s, n1, d2, d, r, value };
}

/** a√m 꼴로 같은 √m 의 정수배인가 — d² = t²m, r² = u²m 의 (t, u, m) */
function share(d2: number, R: number) {
  if (!isInt(d2)) return undefined;
  const D = Math.round(d2);
  for (let m = 1; m <= Math.min(D, R); m++) {
    if (D % m || R % m) continue;
    const t = Math.sqrt(D / m);
    const u = Math.sqrt(R / m);
    if (isInt(t) && isInt(u)) {
      // m 은 제곱 인수가 없는 수
      if ([...Array(m).keys()].some((q) => q > 1 && m % (q * q) === 0))
        continue;
      return { t: Math.round(t), u: Math.round(u), m };
    }
  }
  return undefined;
}

/** 묻는 값을 글로(정수이거나 a√m) */
function valueText(form: number, d2: number, R: number) {
  const w = share(d2, R)!;
  if (form === 2) return ft(d2 - R);
  const k = form === 0 ? w.t + w.u : w.t - w.u;
  return rootText(k * k * w.m);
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
  [5, 12],
  [12, 5],
  [5, -12],
  [12, -5],
];

function bad(...g: Args): string | false {
  const [form, h, k, R, a, b, c] = g;
  if (h === 0 && k === 0) return "중심이 원점";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C, a, b, c].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  const s = core(...g);
  if (!(s.d2 > R)) return "원과 직선이 만난다";
  const w = share(s.d2, R);
  if (!w) return "d 와 r 이 같은 √m 의 정수배가 아님";
  if (w.t - w.u < 1) return "최솟값이 작음";
  if (form === 2 && w.m === 1) return "곱은 근호가 든 경우에만 묻는다";
  if (form < 2 && w.m > 1 && w.u === 0) return "반지름이 0";
  if (s.value > 18) return "답이 큼";
  for (const rule of [
    "nor",
    "nodiv",
    "sign",
    ...(form < 2 ? ["swap"] : []),
    "rsq",
  ] as Rule[]) {
    const v = core(...g, rule).value;
    if (Number.isFinite(v) && close(v, s.value))
      return `실수(${rule})의 값이 정답과 같다`;
  }
  // 변조: 찍힌 수 하나의 부호를 바꾸거나 1 바꿔도 답이 같으면 그 수가 답에 쓰이지 않는다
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
      if (!(RR > 0)) continue;
      const t = core(form, hh, kk, RR, q[3]!, q[4]!, q[5]!);
      if (t.d2 > RR && close(t.value, s.value))
        return "찍힌 수를 바꿔도 답이 같음";
    }
  if (isInt(s.value) && P.map(Math.abs).includes(Math.round(s.value)))
    return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lanes: Args[][] = [[], [], []];
    for (const h of span(-4, 4))
      for (const k of span(-4, 4))
        for (const R of span(1, 30)) {
          if ((h === 0 && k === 0) || usedBefore(h, k, R)) continue;
          for (const [a, b] of DIRS)
            for (const c of span(-20, 20))
              for (const form of [0, 1, 2]) {
                const g: Args = [form, h, k, R, a, b, c];
                if (!bad(...g)) lanes[form]!.push(g);
              }
        }
    const picked = [0, 1, 2].map((i) => pick(lanes[i]!, `${KEY}:${i}`, 60));
    const out: Args[] = [];
    for (let i = 0; picked.some((l) => i < l.length); i++)
      for (const l of picked) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;

export const pointFar = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원 위의 점과 직선 사이의 거리의 최대 · 최소",
  ability: "calculation",
  plan: "원의 중심과 반지름을 읽고 중심과 직선 사이의 거리 d 를 구해 d > r 로 원과 직선이 만나지 않음을 확인한 뒤, 원 위의 점과 직선 사이의 거리의 최댓값 d + r · 최솟값 d − r 을 쓴다.",
  why: "원 위의 점과 직선 사이의 거리는 중심을 지나 직선에 수직인 직선이 원과 만나는 두 점에서 가장 크고 가장 작다 — 중심까지의 거리에 반지름을 더하거나 뺀 값이다.",
  concepts: [2, 5],
  pre: [],
  bundle: "원 위의 점",
  prompt: BRANCH.map(
    (w) =>
      `원 $@$ 위의 점 $\\mathrm{P}$와 직선 $@$ 사이의 거리의 ${w}을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "중심 -4 ~ 4 의 정수 좌표(원점 아님) · 반지름의 제곱 1 ~ 30 · 직선의 방향 열여섯 · 상수항 -20 ~ 20 · 원과 직선은 만나지 않는다 · d 와 r 은 같은 √m 의 정수배이고 d − r ≥ √m · 곱은 근호가 든 경우에만 · 계수 30 이하 · 답 18 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "반지름을 더하거나 빼지 않은 값 · √(a² + b²) 로 나누지 않은 값 · 중심의 부호를 반대로 한 값 · 최대와 최소를 바꾼 값 · r 대신 r² 을 쓴 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 점과 직선 사이의 거리 · 원 위의 점과 직선 사이의 거리의 최대 · 최소",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h, k, R, aa, bb, c] = a;
      const d2 = core(0, h, k, R, aa, bb, c).d2;
      // 크기만 다르고 반지름 : 거리가 같은 그림은 같은 문항(첫 검토 61 ~ 68)
      return [
        `h2f15:onpoint:${R}|${ft(d2)}`,
        `h2f15:far-ratio:${+(d2 / R).toFixed(6)}`,
      ];
    },
    count: 8,
    audit(...a) {
      const [form, h, k, R, aa, bb, c] = a;
      const p = readEq(circleText(h, k, R));
      const [l, m, n] = readLine(lineText(aa, bb, c));
      const got = core(form, p.h, p.k, p.r2, l, m, n);
      return !close(got.value, core(...a).value) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(반지름을 더하고 뺀다)을 빼면 중심과 직선 사이의 거리 d 그대로
    drop: (...a) => {
      const s = core(...a);
      return `$${a[0] === 2 ? ft(s.d2) : rootText(Math.round(s.d2))}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, h, k, R, a, b, c] = g;
    const s = core(...g);
    const d = rootText(Math.round(s.d2));
    const r = rootText(R);
    const hi = valueText(0, s.d2, R);
    const lo = valueText(1, s.d2, R);
    return scrub({
      branch: BRANCH[form]!,
      form,
      slots: [circleText(h, k, R), lineText(a, b, c)],
      answer: `$${valueText(form, s.d2, R)}$`,
      steps: [
        `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $r=${r}$이다.`,
        `중심과 직선 사이의 거리를 $d$라 하면 ${distText(s.n1, s.s, s.d2, ft)}${isInt(Math.sqrt(s.s)) ? "" : `, 곧 \$d=${d}\$`}이다. $d>r$이므로 원과 직선은 만나지 않는다.`,
        `원 위의 점 $\\mathrm{P}$와 직선 사이의 거리는 중심을 지나 직선에 수직인 직선이 원과 만나는 두 점 가운데 직선에서 먼 점에서 최대, 가까운 점에서 최소이므로, 최댓값은 $d+r=${d}+${r}=${hi}$, 최솟값은 $d-r=${d}-${r}=${lo}$이다.`,
        form === 2
          ? `따라서 최댓값과 최솟값의 곱은 $(d+r)(d-r)=d^{2}-r^{2}=${ft(s.d2)}-${R}=${ft(s.d2 - R)}$이다.`
          : `따라서 구하는 ${BRANCH[form]}은 $${form === 0 ? hi : lo}$이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const p = readEq(String(c1));
    const [a, b, c] = readLine(String(c2));
    const got = core(form, p.h, p.k, p.r2, a, b, c);
    need(got.d2 > p.r2, "원과 직선이 만납니다.");
    need(!!share(got.d2, p.r2), "답이 a√m 꼴이 아닙니다.");
    // 사실: 중심과 직선 사이의 거리 · 반지름
    return res(
      form === 2
        ? num(Math.round(got.value))
        : E(valueText(form, got.d2, p.r2)),
      [eq("d", E(rootText(Math.round(got.d2)))), eq("r", E(rootText(p.r2)))],
    );
  },
});
