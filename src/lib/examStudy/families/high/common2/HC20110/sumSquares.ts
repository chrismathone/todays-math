/**
 * 10-14 원 위의 점 P 와 두 정점의 PA²+PB² 의 최대 · 최소 (심화중 · 객관식 · 그림 없음). 설계 §3 · 묶음 Z.
 *
 * 판단 하나: 선분 AB 의 중점 M 을 잡으면 PA²+PB² = 2PM² + 2AM²(중선의 등식 — HC20109) 이므로, P 가 원 위를 움직일 때
 * PM 의 최대 · 최소 = CM ± r(M 이 원 밖) · r ± CM(M 이 원 안)을 쓴다.
 * 총괄 ⑨: M 이 원 밖 · 안 둘 다 싣고, M 이 중심인 문항은 없다. 갈래: 최댓값 / 최솟값.
 * 핵심 실수(실수대로 끝까지 셈한 값이 보기 · `audit` 이 인쇄된 수로 다시 셈해 견준다):
 * ① AM² 의 항을 빠뜨림 ② 계수 2 를 빠뜨림 ③ (CM ± r)² 을 CM² ± r² 으로 ④ 최대 · 최소를 바꿈 ⑤ PM 을 CM 으로(중심에서의 값).
 * 검산은 인쇄된 원을 다시 읽어(`readCircle`) 중심 · 반지름을 구하고, 중점 방향의 원 위의 두 점에서 PA²+PB² 을 좌표로 직접 잰다(중선의 등식을 쓰지 않는다).
 */
import { n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  circleKey,
  ft,
  general,
  pick,
  pt,
  readCircle,
  scrub,
  span,
  standard,
  tail,
} from "./kit";

const KEY = "circle-sum-of-squares";
/** 중심 (h, k), 반지름 r, CM = (cx, cy), AM = (vx, vy), 물음 ask(0 최대 · 1 최소), 정답 자리 pos */
type Args = [
  h: number,
  k: number,
  r: number,
  cx: number,
  cy: number,
  vx: number,
  vy: number,
  ask: number,
  pos: number,
];
const BRANCH = ["최댓값", "최솟값"] as const;
const LENS: [number, number][] = [
  ...span(1, 7).flatMap((d): [number, number][] => [
    [d, 0],
    [-d, 0],
    [0, d],
    [0, -d],
  ]),
  ...[1, -1].flatMap((sx) =>
    [1, -1].flatMap((sy): [number, number][] => [
      [3 * sx, 4 * sy],
      [4 * sx, 3 * sy],
    ]),
  ),
];

function geo(...[h, k, r, cx, cy, vx, vy]: Args) {
  const d = Math.hypot(cx, cy);
  const M = [h + cx, k + cy] as const;
  const A = [M[0] + vx, M[1] + vy] as const;
  const B = [M[0] - vx, M[1] - vy] as const;
  const am2 = vx * vx + vy * vy;
  return { d, M, A, B, am2, r };
}

function values(...a: Args) {
  const { d, am2, r } = geo(...a);
  const ask = a[7];
  const far = d + r;
  const near = Math.abs(d - r);
  const pm = ask ? near : far;
  const other = ask ? far : near;
  const answer = 2 * pm * pm + 2 * am2;
  const sg = ask ? -1 : 1;
  const list = [
    {
      v: 2 * pm * pm,
      why: `중점까지의 거리만 쓰고 $2\\overline{\\mathrm{AM}}^{2}$의 항을 빠뜨렸다.`,
    },
    {
      v: pm * pm + 2 * am2,
      why: `중선의 등식에서 $\\overline{\\mathrm{PM}}^{2}$의 계수 $2$를 빠뜨렸다.`,
    },
    {
      v: 2 * (d * d + sg * r * r) + 2 * am2,
      why: `$(\\overline{\\mathrm{CM}}${ask ? "-" : "+"}r)^{2}$을 $\\overline{\\mathrm{CM}}^{2}${ask ? "-" : "+"}r^{2}$으로 전개했다.`,
    },
    {
      v: 2 * other * other + 2 * am2,
      why: `${ask ? "최댓값" : "최솟값"}을 구했다.`,
    },
    {
      v: 2 * d * d + 2 * am2,
      why: `점 $\\mathrm{P}$ 대신 원의 중심에서의 값을 구했다.`,
    },
    {
      v: 2 * pm * pm + 8 * am2,
      why: `중선의 등식에서 $\\overline{\\mathrm{AM}}^{2}$ 대신 $\\overline{\\mathrm{AB}}^{2}$을 넣었다.`,
    },
    {
      v: 2 * (ask ? Math.abs(d - 2 * r) : d + 2 * r) ** 2 + 2 * am2,
      why: `반지름의 길이 대신 지름의 길이를 썼다.`,
    },
  ];
  return { answer, list };
}

function chosen(
  answer: number,
  list: { v: number; why: string }[],
  pos: number,
) {
  const seen = new Set([answer]);
  const uniq = list.filter(
    (w) => w.v > 0 && !seen.has(w.v) && (seen.add(w.v), true),
  );
  const low = uniq.filter((w) => w.v < answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > answer).slice(0, 4 - pos);
  return low.length === pos && high.length === 4 - pos
    ? [...low, ...high]
    : undefined;
}

function bad(...a: Args): string | false {
  const [h, k, r, cx, cy, vx, vy] = a;
  const g = geo(...a);
  if (!g.d) return "M 이 중심";
  if (g.d === r) return "M 이 원 위";
  if (!vx && !vy) return "A 와 B 가 같음";
  if ([...g.A, ...g.B].some((x) => Math.abs(x) > 8)) return "좌표가 큼";
  if (!h && !k) return "중심이 원점";
  // 선분 AB 가 중심을 지나면(A, B 가 중심에 대하여 대칭) 10-11 과 판단이 겹친다
  if (cx * vy - cy * vx === 0) return "A, B, M, 중심이 한 직선 위";
  const v = values(...a);
  if (!chosen(v.answer, v.list, a[8]))
    return "그 자리에 정답을 두는 서로 다른 핵심 실수 넷이 없다";
  return false;
}

const inside = (a: Args) => geo(...a).d < a[2];
function byPlace(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((p) =>
    [true, false].flatMap((ins) =>
      [0, 1].map((ask) =>
        list.filter((a) => a[8] === p && a[7] === ask && inside(a) === ins),
      ),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= byPlace(
    pick(
      span(-3, 3).flatMap((h) =>
        span(-3, 3).flatMap((k) =>
          [2, 3, 4, 5].flatMap((r) =>
            LENS.flatMap(([cx, cy]) =>
              span(-3, 3).flatMap((vx) =>
                span(-3, 3).flatMap((vy) =>
                  [0, 1].flatMap((ask) =>
                    span(0, 4)
                      .map((pos): Args => [h, k, r, cx, cy, vx, vy, ask, pos])
                      .filter((a) => !bad(...a)),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
      `${KEY}:pool`,
      3000,
    ),
  ));

export const sumSquares = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "원 위의 점과 두 정점의 거리의 제곱의 합",
  ability: "reasoning",
  plan: "선분 AB 의 중점 M 을 잡아 PA²+PB² = 2PM²+2AM² 으로 바꾸고, 원의 중심과 M 사이의 거리를 반지름과 견주어 PM 의 최대 · 최소를 구한다.",
  why: "두 정점까지의 거리의 제곱의 합은 중점 하나까지의 거리로 바뀐다 — 원 위의 점과 한 점 사이의 거리는 중심을 지나는 직선 위에서 최대 · 최소이다.",
  concepts: [2, 3],
  pre: [],
  bundle: "Z",
  prompt: BRANCH.map(
    (b) =>
      `원 $x^{2}+y^{2}@=0$ 위의 점 $\\mathrm{P}$와 두 점 $\\mathrm{A}(@, @)$, $\\mathrm{B}(@, @)$에 대하여 $\\overline{\\mathrm{PA}}^{2}+\\overline{\\mathrm{PB}}^{2}$의 ${b}은?`,
  ),
  args: [],
  more: {
    domain:
      "중심은 원점이 아닌 -3 ~ 3 의 정수 좌표, 반지름 2 ~ 5 의 자연수, 중심과 M 사이의 거리는 자연수(중심 · 원 위가 아님), A · B 는 M 에 대하여 대칭인 -8 ~ 8 의 정수 좌표",
    when: "M 이 중심이 아니고, 선분 AB 가 중심을 지나는 직선 위에 있지 않으며, 핵심 실수 넷의 값이 정답과도 서로도 다르고 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "완전제곱식 · 중점 · 중선의 등식 · 거리의 최대 · 최소",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => `${values(...a).answer}`,
    same: (...a) => {
      const [h, k, r, cx, cy, vx, vy, ask] = a;
      const d = Math.hypot(cx, cy);
      return [
        `h2f10:z14:${ask}|${d}|${r}|${vx * vx + vy * vy}`,
        circleKey(h, k, r * r),
      ];
    },
    count: 8,
    audit(...a) {
      const [h, k, r] = a;
      const g = geo(...a);
      const v = values(...a);
      const got = byText(
        tail(...general(h, k, r * r)),
        [...g.A],
        [...g.B],
        a[7],
      );
      if (got !== v.answer) return "원 위의 점에서 직접 잰 값과 다르다";
      // 오답마다 까닭대로 인쇄될 수로 다시 셈한다
      const d = Math.hypot(g.M[0] - h, g.M[1] - k);
      const am2 = (g.A[0] - g.M[0]) ** 2 + (g.A[1] - g.M[1]) ** 2;
      const far = d + r;
      const near = Math.abs(d - r);
      const pm = a[7] ? near : far;
      const other = a[7] ? far : near;
      const redo = new Map<string, number>([
        ["중심에서의 값", 2 * d * d + 2 * am2],
        ["항을 빠뜨렸다", 2 * pm * pm],
        ["계수 $2$를", pm * pm + 2 * am2],
        ["으로 전개했다", 2 * (d * d + (a[7] ? -1 : 1) * r * r) + 2 * am2],
        ["을 넣었다", 2 * pm * pm + 8 * am2],
        [
          "지름의 길이를",
          2 * (a[7] ? Math.abs(d - 2 * r) : d + 2 * r) ** 2 + 2 * am2,
        ],
        ["을 구했다.", 2 * other * other + 2 * am2],
      ]);
      for (const w of chosen(v.answer, v.list, a[8]) ?? []) {
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || hit[1] !== w.v)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(중심까지의 거리 ± r)을 빼면 중심에서의 값을 구한다
    drop: (...a) => {
      const { d, am2 } = geo(...a);
      return `$${ft(2 * d * d + 2 * am2)}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [h, k, r, , , , , ask, pos] = a;
    const g = geo(...a);
    const v = values(...a);
    const t = tail(...general(h, k, r * r));
    const ins = g.d < r;
    const far = `${ins ? `${r}+${g.d}` : `${g.d}+${r}`}`;
    const near = ins ? `${r}-${g.d}` : `${g.d}-${r}`;
    const pmText = ask ? near : far;
    const pmVal = ask ? Math.abs(g.d - r) : g.d + r;
    const wrong: Wrong[] = chosen(v.answer, v.list, pos)!.map((w) => [
      `$${ft(w.v)}$`,
      w.why,
    ]);
    return scrub({
      branch: BRANCH[ask],
      form: ask,
      slots: [t, ...g.A, ...g.B],
      answer: `$${ft(v.answer)}$`,
      wrong,
      steps: [
        `$x^{2}+y^{2}${t}=0$을 완전제곱식으로 나타내면 $${standard(h, k, r * r)}$이므로 중심은 $\\mathrm{C}${pt(h, k)}$, 반지름의 길이는 $r=${r}$이다.`,
        `선분 $\\mathrm{AB}$의 중점을 $\\mathrm{M}$이라 하면 $\\mathrm{M}${pt(g.M[0], g.M[1])}$이고 $\\overline{\\mathrm{AM}}^{2}=${g.am2}$이므로, 중선의 등식에서 $\\overline{\\mathrm{PA}}^{2}+\\overline{\\mathrm{PB}}^{2}=2(\\overline{\\mathrm{PM}}^{2}+\\overline{\\mathrm{AM}}^{2})=2\\overline{\\mathrm{PM}}^{2}+${2 * g.am2}$이다.`,
        `$\\overline{\\mathrm{CM}}=${g.d}$이고 ${ins ? `$${g.d}<${r}$이므로 점 $\\mathrm{M}$은 원의 안쪽에 있다` : `$${g.d}>${r}$이므로 점 $\\mathrm{M}$은 원의 바깥쪽에 있다`}. 따라서 $\\overline{\\mathrm{PM}}$의 ${BRANCH[ask]}은 $${pmText}=${pmVal}$이다.`,
        `$\\overline{\\mathrm{PA}}^{2}+\\overline{\\mathrm{PB}}^{2}$의 ${BRANCH[ask]}은 $2\\times${pmVal}^{2}+${2 * g.am2}=${ft(v.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const t = String(slots[0]);
    const [ax, ay, bx, by] = slots.slice(1).map((x) => Number(x));
    const got = byText(t, [ax!, ay!], [bx!, by!], form);
    const am2 = ((ax! - bx!) ** 2 + (ay! - by!) ** 2) / 4;
    const c = readCircle(`x^{2}+y^{2}${t}`);
    const [h, k, r2] = [c.a, c.b, c.r2].map((v) => Number(v.n) / Number(v.d));
    const d = Math.hypot((ax! + bx!) / 2 - h!, (ay! + by!) / 2 - k!);
    return res(n(got), [
      n(am2),
      { name: "r", value: n(Math.sqrt(r2!)) },
      { name: "\\overline{\\mathrm{CM}}", value: n(d) },
    ]);
  },
});

/** 인쇄된 원과 두 점으로 중점 방향의 원 위의 두 점에서 PA²+PB² 의 최대(0) · 최소(1) — 정수로 맞아야 한다 */
function byText(t: string, A: number[], B: number[], ask: number): number {
  const c = readCircle(`x^{2}+y^{2}${t}`);
  const [h, k, r2] = [c.a, c.b, c.r2].map((v) => Number(v.n) / Number(v.d));
  need(r2! > 0, "원이 아닙니다.");
  const r = Math.sqrt(r2!);
  // PA²+PB² = 2|P|² − 2P·(A+B) + |A|²+|B|² 는 P 의 방향에 대한 코사인 꼴 — 극값은 중점 방향에서
  const mx = (A[0]! + B[0]!) / 2;
  const my = (A[1]! + B[1]!) / 2;
  const f = (x: number, y: number) =>
    (x - A[0]!) ** 2 + (y - A[1]!) ** 2 + (x - B[0]!) ** 2 + (y - B[1]!) ** 2;
  const d = Math.hypot(mx - h!, my - k!);
  need(d > 0, "중점이 중심입니다.");
  const ux = (mx - h!) / d;
  const uy = (my - k!) / d;
  const at = [1, -1].map((s) => f(h! + s * r * ux, k! + s * r * uy));
  const v = ask ? Math.min(...at) : Math.max(...at);
  const out = Math.round(v);
  need(Math.abs(v - out) < 1e-6, "값이 정수가 아닙니다.");
  return out;
}
