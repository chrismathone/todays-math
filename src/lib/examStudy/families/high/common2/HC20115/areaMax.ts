/**
 * 15-12 원 위의 점과 두 점이 만드는 삼각형의 넓이의 최대 · 최소 (심화 · 객관식 · 그림 없음). 설계 §3 · 묶음 «원 위의 점».
 *
 * 판단: 밑변 AB 는 고정 — 두 점을 지나는 직선과 그 길이 → 원 위의 점 P 와 직선 AB 사이의 거리(높이)의 최대 d + r · 최소 d − r →
 * 넓이 ½ · AB · (d ± r).
 * 총괄 HC20115 지시 8: 밑변의 두 점은 직선 위(두 점으로 직선을 정한다) · 최솟값은 직선 AB 가 원과 만나지 않을 때만 묻는다
 * (만나면 P 가 직선 위에 올 수 있어 최솟값이 없다) · 보기에 «높이를 d 로만» · «r 을 더하거나 빼지 않음» 값을 넣는다.
 * 갈래: 최댓값(직선이 원과 만나도 · 만나지 않아도) / 최솟값(만나지 않을 때만).
 * 오답(끝까지 셈한 값): 높이를 d 로(반지름을 더하거나 빼지 않음) · 최대와 최소를 바꿈 · ½ 을 빠뜨림 · 높이를 r 로 · 높이를 지름으로.
 * 같은 문항 열쇠: `h2f15:onpoint:r²|d²` — 15-7 · 15-9 와 함께.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  distText,
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  readEq,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "circle-points-area-max";
/** 갈래(0 최댓값 · 1 최솟값) · 원 · 점 A · 방향 (dx, dy) 와 걸음 수 t(B = A + t(dx, dy)) · 정답보다 작은 보기의 수 */
type Args = [
  br: number,
  h: number,
  k: number,
  R: number,
  p: number,
  q: number,
  dx: number,
  dy: number,
  t: number,
  pos: number,
];
const BRANCH = ["최댓값", "최솟값"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isInt = (v: number) => Number.isFinite(v) && close(v, Math.round(v));
const isSq = (v: number) =>
  v > 0 && isInt(v) && Math.round(Math.sqrt(v)) ** 2 === Math.round(v);

type Cand = { v: number; why: string };
/** 직선 AB(ax + by + c = 0) · 길이의 제곱 · 거리 · 넓이와 오답 */
function core(
  br: number,
  h: number,
  k: number,
  R: number,
  p: number,
  q: number,
  p2: number,
  q2: number,
) {
  const [ux, uy] = [p2 - p, q2 - q];
  const g = gcd(Math.abs(ux), Math.abs(uy)) || 1;
  // 직선 AB 의 법선(첫 계수 양수)
  let [a, b] = [uy / g, -ux / g];
  if (a < 0 || (a === 0 && b < 0)) [a, b] = [-a, -b];
  const c = -(a * p + b * q);
  const s = a * a + b * b;
  const AB2 = ux * ux + uy * uy;
  const AB = Math.sqrt(AB2);
  const n1 = a * h + b * k + c;
  const d = Math.abs(n1) / Math.sqrt(s);
  const r = Math.sqrt(R);
  const sign = br ? -1 : 1;
  const area = (H: number) => (AB * H) / 2;
  const answer = area(d + sign * r);
  const cands: Cand[] = [
    {
      v: area(d),
      why: "원 위의 점과 직선 사이의 거리를 중심과 직선 사이의 거리 $d$로만 보고 반지름을 더하거나 빼지 않았다.",
    },
    {
      v: area(d - sign * r),
      why: br
        ? "최솟값을 구할 때 반지름을 빼지 않고 더했다."
        : "최댓값을 구할 때 반지름을 더하지 않고 뺐다.",
    },
    {
      v: AB * (d + sign * r),
      why: "삼각형의 넓이에서 $\\dfrac{1}{2}$을 곱하지 않았다.",
    },
    { v: area(r), why: "삼각형의 높이를 반지름으로 보았다." },
    { v: area(2 * r), why: "삼각형의 높이를 원의 지름으로 보았다." },
  ];
  return { a, b, c, s, AB2, AB, n1, d, r, answer, cands };
}

function solve(...g: Args) {
  const [br, h, k, R, p, q, dx, dy, t, pos] = g;
  const s = core(br, h, k, R, p, q, p + t * dx, q + t * dy);
  const seen = new Set([Math.round(s.answer * 1e6)]);
  const uniq = s.cands.filter((w) => {
    const key = Math.round(w.v * 1e6);
    if (!(w.v > 0) || !isInt(w.v * 2) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const low = uniq.filter((w) => w.v < s.answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > s.answer).slice(0, 4 - pos);
  const wrongs =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  return { ...s, wrongs };
}

function bad(...g: Args): string | false {
  const [br, h, k, R, p, q, dx, dy, t] = g;
  if (h === 0 && k === 0) return "중심이 원점";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (gcd(Math.abs(dx), Math.abs(dy)) !== 1 || dx <= 0)
    return "방향이 기약이 아님";
  if (dx * dx + dy * dy === 1) return "직선이 좌표축에 평행";
  const [p2, q2] = [p + t * dx, q + t * dy];
  if ([p, q, p2, q2].some((v) => Math.abs(v) > 8)) return "점의 좌표가 큼";
  const [A, B, C] = general(h, k, R);
  if ([A, B, C].some((v) => Math.abs(v) > 30)) return "계수가 큼";
  const s = solve(...g);
  if (!isSq(s.s * R)) return "√(a² + b²) · r 이 정수가 아님";
  if (s.n1 === 0) return "직선이 중심을 지남";
  if (close(s.d, s.r)) return "직선이 원에 접함";
  if (br === 1 && !(s.d > s.r)) return "최솟값은 만나지 않을 때만";
  // 원 위의 점이 A 나 B 와 겹쳐도 넓이의 최대 · 최소는 그대로이다 — 그래도 A, B 가 원 위에 있으면 뜻이 흐려 뺀다
  const on = (x: number, y: number) => close((x - h) ** 2 + (y - k) ** 2, R);
  if (on(p, q) || on(p2, q2)) return "A 나 B 가 원 위";
  if (!isInt(s.answer)) return "답이 정수가 아님";
  if (s.answer > 60) return "답이 큼";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  if (!s.wrongs.some((w) => w.why.includes("반지름을 더하거나 빼지 않았다")))
    return "높이를 d 로만 본 값이 보기에 없음";
  if ([A, B, C, p, q, p2, q2].map(Math.abs).includes(s.answer))
    return "답이 발문의 수와 같다";
  return false;
}

const STEPS: [number, number][] = [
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
];

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    const circles = span(-4, 4).flatMap((h) =>
      span(-4, 4).flatMap((k) => span(1, 30).map((R) => [h, k, R] as const)),
    );
    const fresh = circles.filter(
      ([h, k, R]) => !(h === 0 && k === 0) && !usedBefore(h, k, R),
    );
    for (const [h, k, R] of pick(fresh, `${KEY}:circle`, 60))
      for (const [dx, dy] of STEPS) {
        if (!isSq((dx * dx + dy * dy) * R)) continue;
        for (const p of span(-6, 6))
          for (const q of span(-6, 6))
            for (const t of [1, 2, 3])
              for (const br of [0, 1])
                for (const pos of [0, 1, 2, 3, 4]) {
                  const g: Args = [br, h, k, R, p, q, dx, dy, t, pos];
                  if (!bad(...g)) list.push(g);
                }
      }
    // 정답의 자리 · 갈래를 번갈아(⑤ 를 먼저)
    const lanes = [4, 2, 3, 1, 0].flatMap((pos) =>
      [0, 1].map((br) =>
        pick(
          list.filter((a) => a[9] === pos && a[0] === br),
          `${KEY}:${pos}|${br}`,
          30,
        ),
      ),
    );
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const lineOf = (a: number, b: number, c: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
    [c, ""],
  ])}=0`;

export const areaMax = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "원 위의 점과 두 점이 만드는 삼각형의 넓이의 최대 · 최소",
  ability: "reasoning",
  plan: "밑변 AB 가 고정되어 있으므로 넓이는 높이, 곧 원 위의 점 P 와 직선 AB 사이의 거리로 정해진다. 직선 AB 의 방정식과 AB 의 길이를 구하고, 중심과 직선 AB 사이의 거리 d 에 반지름을 더하거나 빼서 높이의 최대 · 최소를 구한다.",
  why: "밑변이 고정된 삼각형의 넓이는 높이에 비례한다 — 원 위의 점과 직선 사이의 거리는 중심과 직선 사이의 거리에 반지름을 더하거나 뺀 값에서 가장 크거나 작다.",
  concepts: [2, 5],
  pre: [],
  bundle: "원 위의 점",
  prompt: BRANCH.map(
    (w) =>
      `원 $@$ 위의 점 $\\mathrm{P}$와 두 점 $\\mathrm{A}@$, $\\mathrm{B}@$에 대하여 삼각형 $\\mathrm{PAB}$의 넓이의 ${w}은?`,
  ),
  args: [],
  more: {
    domain:
      "중심은 -4 ~ 4 의 정수 좌표(원점 아님) · 반지름의 제곱 1 ~ 30 · A 는 -6 ~ 6 의 정수 좌표 · B = A + t(dx, dy)(방향 열 · t = 1 ~ 3) · 좌표 8 이하 · √(dx² + dy²) · r 이 정수 · 직선 AB 는 중심을 지나지 않고 원에 접하지 않는다 · 최솟값은 직선 AB 가 원과 만나지 않을 때만 · A, B 는 원 위에 있지 않다 · 답은 60 이하의 자연수 · 앞 차시가 쓴 원은 뺀다",
    when: "오답 넷(설명대로 끝까지 셈한 값)이 서로 다르고 정답보다 작은 것이 pos 개다. 높이를 d 로만 본 값은 늘 보기에 있다.",
    branch: BRANCH.join(" / "),
    load: "두 점을 지나는 직선 · 두 점 사이의 거리 · 점과 직선 사이의 거리 · 원 위의 점과 직선 사이의 거리의 최대 · 최소",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 9).join("|"),
    same: (...a) => {
      const s = solve(...a);
      return [
        `h2f15:onpoint:${a[3]}|${ft(s.d * s.d)}`,
        `h2f15:am-circle:${a[1]}|${a[2]}|${a[3]}`,
      ];
    },
    count: 6,
    audit(...a) {
      const [br, h, k, R, p, q, dx, dy, t] = a;
      const got = byText(
        br,
        circleText(h, k, R),
        pt(p, q),
        pt(p + t * dx, q + t * dy),
      );
      const s = solve(...a);
      if (!close(got.answer, s.answer)) return "다시 셈한 값과 다르다";
      for (const w of s.wrongs ?? []) {
        const hit = got.cands.find((x) => x.why === w.why);
        if (!hit || !close(hit.v, w.v))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(원 위의 점과 직선 사이의 거리)을 빼면 높이를 d 로만 본 값
    drop: (...a) => {
      const w = solve(...a).wrongs!.find((x) =>
        x.why.includes("반지름을 더하거나 빼지 않았다"),
      )!;
      return `$${ft(w.v)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, R, p, q, dx, dy, t] = g;
    const [p2, q2] = [p + t * dx, q + t * dy];
    const s = solve(...g);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${ft(w.v)}$`, w.why]);
    const sq = Math.round(Math.sqrt(s.s));
    // d 를 분모의 근호를 없앤 꼴로
    const d2 = (s.n1 * s.n1) / s.s;
    const dText =
      sq * sq === s.s
        ? ft(s.d)
        : isInt(d2)
          ? rootText(Math.round(d2))
          : `\\dfrac{${rootText(s.n1 * s.n1 * s.s)}}{${s.s}}`;
    const run = p2 - p;
    const slope = `${run === 1 ? "" : `\\dfrac{${q2 - q}}{${run}}=`}${ft((q2 - q) / run)}`;
    const rr = rootText(R);
    const ab = rootText(s.AB2);
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      slots: [circleText(h, k, R), pt(p, q), pt(p2, q2)],
      answer: `$${ft(s.answer)}$`,
      wrong,
      steps: [
        `원의 방정식을 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $r=${rr}$이다.`,
        `직선 $\\mathrm{AB}$의 기울기는 $${slope}$이므로 직선 $\\mathrm{AB}$의 방정식은 $${lineOf(s.a, s.b, s.c)}$이고, $\\overline{\\mathrm{AB}}=\\sqrt{${(p2 - p) ** 2}+${(q2 - q) ** 2}}=${ab}$이다.`,
        `중심과 직선 $\\mathrm{AB}$ 사이의 거리를 $d$라 하면 ${distText(s.n1, s.s, s.d * s.d, ft)}${sq * sq === s.s ? "" : `, 곧 \$d=${dText}\$`}이다. ${s.d > s.r ? "$d>r$이므로 직선 $\\mathrm{AB}$는 원과 만나지 않는다." : "$d<r$이므로 직선 $\\mathrm{AB}$는 원과 두 점에서 만난다."}`,
        `밑변 $\\overline{\\mathrm{AB}}$가 정해져 있으므로 넓이는 높이, 곧 점 $\\mathrm{P}$와 직선 $\\mathrm{AB}$ 사이의 거리가 ${br ? "가장 작을" : "가장 클"} 때 ${BRANCH[br]}을 가진다. ${br ? "중심을 지나 직선 $\\mathrm{AB}$에 수직인 직선이 원과 만나는 두 점 가운데 직선에 가까운 점에서 이 거리가 최소이고" : "중심을 지나 직선 $\\mathrm{AB}$에 수직인 직선이 원과 만나는 두 점 가운데 중심에 대하여 직선의 반대쪽에 있는 점에서 이 거리가 최대이고"}, 그 값은 $d${br ? "-" : "+"}r=${dText}${br ? "-" : "+"}${rr}$이다.`,
        `따라서 넓이의 ${BRANCH[br]}은 $\\dfrac{1}{2}\\times${ab}\\times\\left(${dText}${br ? "-" : "+"}${rr}\\right)=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check([c1, c2, c3], form) {
    const got = byText(form, String(c1), String(c2), String(c3));
    // 사실: 직선 AB(좌변) · 거리의 제곱
    return res(num(Math.round(got.answer)), [
      E(`(${got.a})x+(${got.b})y+(${got.c})`),
      eq("d^{2}", num(got.n1 * got.n1, got.s)),
    ]);
  },
});

/** 인쇄된 원과 두 점으로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, circle: string, A0: string, B0: string) {
  const e = readEq(circle);
  const read = (s: string) => {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(s.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    return [Number(m![1]), Number(m![2])] as const;
  };
  const [p, q] = read(A0);
  const [p2, q2] = read(B0);
  const got = core(form, e.h, e.k, e.r2, p, q, p2, q2);
  need(isInt(got.answer), "정수가 아닙니다.");
  return got;
}
