/**
 * 11-10 축에 접하는 원 위의 점과 정점 사이의 거리 (심화하 · 객관식 · 그림 없음). 설계 §3 · 묶음 «축에 접하면 반지름 = 좌표».
 *
 * 판단: 원 (x − h)² + (y − c)² = k 가 x축에 접하므로 반지름은 |c| → k = c². 이어 정점 Q 와 중심 C 사이의 거리 d 를 r 과 견주어
 * Q 가 원의 밖이면 최대 d + r · 최소 d − r, 안이면 최대 r + d · 최소 r − d (HC20110 10-11 과 달리 반지름이 조건에서 나온다).
 * 묻는 것: 밖이면 M + m(2d) · 안이면 M − m(2d), 그리고 첫 검토(fix-111a 5)의 두 문항은 답이 2r 인 쪽(밖의 차 · 안의 합) — 2d 만 셈하면 다 맞던 것을 막는다.
 * 답이 2r 인 문항은 해설의 CQ 를 사실로 두어 정점의 좌표가 변조 시험에 닿는다. 옛 글: 답이 2r 이 되는 쪽은 정점의 좌표가 답에
 * 닿지 않아 싣지 않는다(변조 시험). 안팎을 바꾸어 보면 2r 이 나와, 모든 문항이 안팎을 가려야 답이 갈린다(총괄 답 ⑧). HC20110 10-11 · 10-16 이 쓴 (d², r²) 짝은 얼린 목록으로 뺀다.
 * 갈래: 정점이 원의 밖 / 안. 설계의 «원점 / 아님»은 걷었다 — 원점은 늘 원의 밖이라(축에 접하는 원은 원점을 품지 않는다)
 * 반지름을 다른 좌표로 잘못 보아도 답이 같아 접할 조건이 답에 닿지 않는다(묶음 시험). 정점은 반지름을 다른 좌표로 보면 안팎이 바뀌는 자리에 둔다.
 * 보기의 오답(설명대로 끝까지 셈한 값): 안팎을 바꿈 · ① 반지름을 다른 좌표로 · k 를 반지름으로 · ② 중심의 부호(둘 · 하나)를 바꿈
 * · 거리를 좌표의 차의 합으로 · 거리의 제곱을 거리로 · 최솟값을 빠뜨림.
 * y축에 접하는 꼴은 x · y 를 맞바꾼 같은 문항이라 인쇄만 바꾼다.
 */
import { E, n, need, res } from "../../check";
import type { Wrong } from "../../spec";
import { spec } from "../../spec";
import { rootText } from "../HC20110/kit";
import { circleKey, ft, pick, pt, scrub, span, usedBefore } from "./kit";

const KEY = "axis-tangent-point-distance";
/**
 * 접하는 축(0 x축 · 1 y축) · 중심의 축 방향 좌표 h · 다른 좌표 c · 정점의 (축 방향, 다른) 좌표 p, q · 묻는 것(0 M+m · 1 M−m)
 * · 정답보다 작은 보기의 수. 셈은 «x축에 접함» 틀에서.
 */
type Args = [
  axis: number,
  h: number,
  c: number,
  p: number,
  q: number,
  ask: number,
  pos: number,
];
const BRANCH = ["정점이 원의 밖", "정점이 원의 안"] as const;
const AX = ["x", "y"] as const;

/** HC20110 10-11 · 10-16 의 (d², r²) 짝 — c6a478be8 의 검토 목록에서 셈해 얼렸다 */
const AVOID = new Set(
  (
    "1|10 40|8 10|16 34|16 13|20 29|18 2|4 26|10 5|20 17|9 " +
    "25|9 1|9 25|16 9|16 16|9 4|9 36|25 16|25 49|25 9|25"
  ).split(" "),
);

type Cand = { S: number; why: string };
/** 거리의 제곱 d² 과 반지름 r 로 묻는 값의 제곱 */
const valueSq = (d2: number, r: number, ask: number) => {
  const out = d2 > r * r;
  const twoD = 4 * d2;
  const twoR = 4 * r * r;
  return ask ? (out ? twoR : twoD) : out ? twoD : twoR;
};
const textOf = (S: number) => rootText(S);

function solve(...[axis, h, c, p, q, ask, pos]: Args) {
  const r = Math.abs(c);
  const d2 = (h - p) ** 2 + (c - q) ** 2;
  const out = d2 > r * r;
  const S = valueSq(d2, r, ask);
  const d = Math.sqrt(d2);
  const W = ASK[ask]!;
  const side = out ? "밖" : "안";
  // 답이 2r 인 물음(첫 검토 fix-111a 5 — 밖에서 M − m · 안에서 M + m): 안팎을 바꿈 · 2배를 빠뜨림 · 지름 · k 를 반지름으로
  if (S === 4 * r * r) {
    const cands: Cand[] = [
      {
        S: 4 * d2,
        why: `점 $\\mathrm{Q}$가 원의 ${out ? "안" : "밖"}에 있다고 보았다.`,
      },
      {
        S: r * r,
        why: `점 $\\mathrm{Q}$가 원의 ${side}에 있어 $${W}$가 반지름의 길이의 $2$배임은 알았으나 $2$배를 빠뜨려 반지름의 길이만 썼다.`,
      },
      {
        S: 16 * r * r,
        why: `점 $\\mathrm{Q}$가 원의 ${side}에 있어 $${W}$가 반지름의 길이의 $2$배임은 알았으나 반지름의 길이 대신 지름의 길이를 넣었다. 곧 $2\\times${2 * r}=${4 * r}$이다.`,
      },
      {
        S: 4 * r ** 4,
        why: `점 $\\mathrm{Q}$가 원의 ${side}에 있어 $${W}$가 반지름의 길이의 $2$배임은 알았으나 반지름의 길이 대신 $k$의 값을 넣었다. 곧 $2\\times${r * r}=${2 * r * r}$이다.`,
      },
    ];
    const low = cands.filter((w) => w.S < S);
    const wrongs =
      low.length === pos && new Set([S, ...cands.map((w) => w.S)]).size === 5
        ? cands
        : undefined;
    return { r, d2, out, S, wrongs, k: c * c };
  }
  // 거리를 잘못 셈한 값들 — 판단(안 · 밖)도 그 거리로 다시 한다
  const [U, V] = [AX[axis]!, AX[1 - axis]!];
  const cands: Cand[] = [
    {
      S: valueSq(d2, r, ask) === 4 * d2 ? 4 * r * r : 4 * d2,
      why: out
        ? "점 $\\mathrm{Q}$가 원의 안에 있다고 보았다."
        : "점 $\\mathrm{Q}$가 원의 밖에 있다고 보았다.",
    },
    {
      S: valueSq(d2, Math.abs(h), ask),
      why: "반지름의 길이를 중심의 다른 좌표의 절댓값으로 보았다.",
    },
    {
      S: valueSq(d2, c * c, ask),
      why: "$k$의 값을 반지름의 길이로 보았다.",
    },
    {
      S: valueSq((-h - p) ** 2 + (-c - q) ** 2, r, ask),
      why: "중심의 두 좌표의 부호를 모두 바꾸어 읽었다.",
    },
    {
      S: valueSq((-h - p) ** 2 + (c - q) ** 2, r, ask),
      why: `중심의 $${U}$좌표의 부호만 바꾸어 읽었다.`,
    },
    {
      S: valueSq((h - p) ** 2 + (-c - q) ** 2, r, ask),
      why: `중심의 $${V}$좌표의 부호만 바꾸어 읽었다.`,
    },
    {
      S: valueSq((Math.abs(h - p) + Math.abs(c - q)) ** 2, r, ask),
      why: "두 점 사이의 거리를 두 좌표의 차의 절댓값의 합으로 셈했다.",
    },
    {
      // 첫 검토(fix-111a 1): 거리의 제곱을 거리로 넣으면 안팎의 판단도 바뀐다 — 판단은 바르게 하고 값만 잘못 넣은 실수로 쓴다
      S: 4 * d2 * d2,
      why: `점 $\\mathrm{Q}$가 원의 ${side}에 있어 $${W}=2\\overline{\\mathrm{CQ}}$임은 알았으나, $\\overline{\\mathrm{CQ}}$ 대신 $\\overline{\\mathrm{CQ}}^{2}$의 값을 넣었다. 곧 $2\\times${d2}=${2 * d2}$이다.`,
    },
  ];
  if (Number.isInteger(d))
    cands.push({
      S: (d + r) ** 2,
      why: ask
        ? "최솟값을 빼지 않고 최댓값만 썼다."
        : "최솟값을 더하지 않고 최댓값만 썼다.",
    });
  if (Number.isInteger(d))
    cands.push({
      S: (d - r) ** 2,
      why: ask
        ? "최댓값을 빠뜨리고 최솟값만 썼다."
        : "최댓값을 더하지 않고 최솟값만 썼다.",
    });
  const seen = new Set([S]);
  const uniq = cands.filter((w) => !seen.has(w.S) && (seen.add(w.S), true));
  const low = uniq.filter((w) => w.S < S).slice(0, pos);
  const high = uniq.filter((w) => w.S > S).slice(0, 4 - pos);
  const wrongs =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  return { r, d2, out, S, wrongs, k: c * c };
}

function bad(...a: Args): string | false {
  const [, h, c, p, q] = a;
  if (!h || !c) return "중심이 축 위";
  if (Math.abs(c) < 2) return "반지름이 작음";
  const s = solve(...a);
  if (!p || !q) return "정점이 원점 · 축 위";
  // 반지름을 다른 좌표로 보아도 안팎이 같으면 접할 조건이 답에 닿지 않는다(묶음 시험) — 원점은 늘 그렇다
  if (valueSq(s.d2, Math.abs(h), a[5]) === s.S)
    return "반지름을 다른 좌표로 보아도 답이 같다";
  if (s.d2 === 0 || s.d2 === s.r * s.r) return "정점이 중심 · 원 위";
  if (AVOID.has(`${s.d2}|${s.r * s.r}`)) return "HC20110 의 (d², r²) 짝";
  if (usedBefore(h, c, c * c)) return "HC20110 이 쓴 원";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  // 안팎을 바꾼 값은 보기에 꼭 든다(총괄 답 ⑧)
  if (!s.wrongs.some((w) => w.why.includes("있다고 보았다")))
    return "안팎을 바꾼 값이 보기에 없다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [4, 3, 2, 1, 0].flatMap((pos) =>
    [true, false].map((out) =>
      list.filter((a) => a[6] === pos && solve(...a).out === out),
    ),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-111a)를 지난 조건. 검토의 75(셋째) · 78(여섯째)은 물음을 M − m · M + m 으로 바꿨다 */
const REVIEWED: Args[] = [
  [0, -7, -2, -3, 1, 0, 4],
  [0, 1, 7, 4, 4, 1, 0],
  [1, -7, 3, -1, 1, 1, 1],
  [0, -4, -7, 1, -5, 1, 2],
  [1, -7, -5, -1, -6, 0, 1],
  [0, -2, 7, -1, 4, 0, 2],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(-7, 7)
        .flatMap((h) =>
          span(-7, 7).flatMap((c) =>
            [
              [0, 0] as const,
              ...span(-6, 6).flatMap((p) =>
                span(-6, 6).map((q) => [p, q] as const),
              ),
            ].flatMap(([p, q]) =>
              [0, 1].flatMap((axis) =>
                [0, 1].flatMap((ask) =>
                  span(0, 4).map((pos): Args => [axis, h, c, p, q, ask, pos]),
                ),
              ),
            ),
          ),
        )
        .filter((a) => !bad(...a)),
      `${KEY}:pool`,
      20000,
    ),
  ));

/** 인쇄 좌표로 — y축에 접하는 꼴은 x · y 를 맞바꾼다 */
const toXY = (axis: number, u: number, v: number) =>
  axis ? ([v, u] as const) : ([u, v] as const);
const sq = (v: string, w: number) =>
  `(${v}${w > 0 ? "-" : "+"}${Math.abs(w)})^{2}`;
const lhsText = (axis: number, h: number, c: number) => {
  const [cx, cy] = toXY(axis, h, c);
  return `${sq("x", cx)}+${sq("y", cy)}`;
};

const ASK = ["M+m", "M-m"] as const;
export const axisDistance = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "축에 접하는 원 위의 점과 정점 사이의 거리",
  ability: "reasoning",
  plan: "축에 접하므로 반지름은 중심의 다른 좌표의 절댓값이고 그것으로 k 를 정한다. 이어 정점과 중심 사이의 거리를 반지름과 견주어 정점이 원의 안인지 밖인지 가리고 최댓값 · 최솟값을 구한다.",
  why: "원 위의 점과 정점 사이의 거리는 중심을 지나는 직선 위에서 가장 크고 작다 — 정점이 밖이면 d ± r, 안이면 r ± d 이다.",
  concepts: [1],
  pre: [],
  bundle: "축에 접하면 반지름 = 좌표",
  prompt: AX.flatMap((ax) =>
    ASK.map(
      (w) =>
        `원 $@=k$가 $${ax}$축에 접할 때, 이 원 위의 점 $\\mathrm{P}$와 점 $\\mathrm{Q}@$ 사이의 거리의 최댓값을 $M$, 최솟값을 $m$이라 하자. $${w}$의 값은? (단, $k$는 상수이다.)`,
    ),
  ),
  args: [],
  more: {
    domain:
      "중심 (h, c) 는 축 위가 아닌 -7 ~ 7 · 반지름 |c| ≥ 2 · 정점은 축 위가 아닌 격자점(-6 ~ 6) — 반지름을 다른 좌표로 보면 안팎이 바뀌는 자리 · 물음은 답이 2d 인 쪽 · 축 둘 × 물음 둘 × 정답의 자리 · HC20110 의 (d², r²) 짝과 원은 뺀다",
    when: "안팎을 바꾼 값이 보기에 들고, 오답 넷(설명대로 끝까지 셈한 값)이 서로 다르며 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "접할 조건으로 k · 두 점 사이의 거리 · 안팎 가리기 · 최대 · 최소",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(0, 6).join("|"),
    // x · y 의 부호를 바꾸거나 맞바꾸어도 같은 문항 — 중심의 절댓값과, 그 부호로 맞춘 정점 · 물음은 가르지 않는다
    same: (...a) => {
      const [, h, c, p, q] = a;
      return [
        `h2f11:axdist:${Math.abs(h)}|${Math.abs(c)}|${p * Math.sign(h)}|${q * Math.sign(c)}`,
        circleKey(h, c, c * c),
      ];
    },
    count: 6,
    audit(...a) {
      const [axis, h, c, p, q, ask] = a;
      const s = solve(...a);
      const [cx, cy] = toXY(axis, h, c);
      const [qx, qy] = toXY(axis, p, q);
      const got = byText(cx, cy, qx, qy, axis, ask);
      if (got.S !== s.S) return "다시 셈한 값과 다르다";
      // 오답 설명대로 다시: 인쇄 좌표로 실수를 그대로 따라 셈한다
      const r = axis ? Math.abs(cx) : Math.abs(cy);
      const other = axis ? Math.abs(cy) : Math.abs(cx);
      const d2 = (cx - qx) ** 2 + (cy - qy) ** 2;
      const flip = (d2: number, r: number) =>
        valueSq(d2, r, ask) === 4 * d2 ? 4 * r * r : 4 * d2;
      // 판단을 적은 설명은 그 판단(인쇄된 수로 다시 가린 안팎)대로 셈한다 — 구체적인 열쇠를 먼저 둔다
      const inside = d2 < r * r;
      const said = (w: string) =>
        w.includes("원의 안에 있어")
          ? true
          : w.includes("원의 밖에 있어")
            ? false
            : inside;
      const redo = new Map<string, number>([
        ["배를 빠뜨려", r * r],
        ["지름의 길이를 넣었다", 16 * r * r],
        ["$k$의 값을 넣었다", 4 * r ** 4],
        ["^{2}$의 값을 넣었다", 4 * d2 * d2],
        ["있다고 보았다", flip(d2, r)],
        ["다른 좌표의 절댓값", valueSq(d2, other, ask)],
        ["$k$의 값을", valueSq(d2, r * r, ask)],
        ["모두 바꾸어", valueSq((cx + qx) ** 2 + (cy + qy) ** 2, r, ask)],
        ["$x$좌표의 부호만", valueSq((cx + qx) ** 2 + (cy - qy) ** 2, r, ask)],
        ["$y$좌표의 부호만", valueSq((cx - qx) ** 2 + (cy + qy) ** 2, r, ask)],
        [
          "절댓값의 합",
          valueSq((Math.abs(cx - qx) + Math.abs(cy - qy)) ** 2, r, ask),
        ],
        ["최댓값만", (Math.sqrt(d2) + r) ** 2],
        ["최솟값만", (Math.sqrt(d2) - r) ** 2],
      ]);
      for (const w of s.wrongs ?? []) {
        if (said(w.why) !== inside)
          return `오답 설명이 적은 안팎의 판단이 인쇄된 수와 다르다: ${w.why}`;
        const hit = [...redo].find(([t]) => w.why.includes(t));
        if (!hit || Math.abs(hit[1] - w.S) > 1e-9)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(반지름 = 다른 좌표)을 바꾸면 반지름을 축 방향 좌표로 본 값
    drop: (...a) => {
      const [, h, , , , ask] = a;
      const s = solve(...a);
      return `$${textOf(valueSq(s.d2, Math.abs(h), ask))}$`;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [axis, h, c, p, q, ask] = a;
    const s = solve(...a);
    const ax = AX[axis]!;
    const other = AX[1 - axis]!;
    const origin = !p && !q;
    const [cx, cy] = toXY(axis, h, c);
    const [qx, qy] = toXY(axis, p, q);
    const Q = origin ? "\\mathrm{O}" : "\\mathrm{Q}";
    const C = pt(cx, cy);
    const dText = rootText(s.d2);
    const r = s.r;
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${textOf(w.S)}$`, w.why]);
    const pw = (v: number) => (v < 0 ? `(${v})^{2}` : `${v}^{2}`);
    const sub = (u: number, v: number) =>
      v < 0 ? `${ft(u)}+${-v}` : `${ft(u)}-${v}`;
    const where = s.out
      ? `$${dText}>${r}$이므로 ${origin ? "원점" : "점 $\\mathrm{Q}$"}은 원의 밖에 있다. 곧 $M=${dText}+${r}$, $m=${dText}-${r}$이다.`
      : `$${dText}<${r}$이므로 점 $\\mathrm{Q}$는 원의 안에 있다. 곧 $M=${r}+${dText}$, $m=${r}-${dText}$이다.`;
    return scrub({
      branch: BRANCH[s.out ? 0 : 1]!,
      form: axis * 2 + ask,
      slots: [lhsText(axis, h, c), pt(qx, qy)],
      answer: `$${textOf(s.S)}$`,
      wrong,
      roots: true,
      steps: [
        `원의 중심은 $\\mathrm{C}${C}$이다. 원이 $${ax}$축에 접하므로 반지름의 길이는 중심의 $${other}$좌표의 절댓값 $${r}$이다. 곧 $k=${s.k}$이고 원의 방정식은 $${lhsText(axis, h, c)}=${s.k}$이다.`,
        `$\\overline{\\mathrm{C}${Q}}=\\sqrt{${origin ? `${pw(cx)}+${pw(cy)}` : `(${sub(cx, qx)})^{2}+(${sub(cy, qy)})^{2}`}}=${dText}$이다.`,
        `원 위의 점과 ${origin ? "원점" : "점 $\\mathrm{Q}$"} 사이의 거리는 중심 $\\mathrm{C}$와 ${origin ? "원점" : "점 $\\mathrm{Q}$"}를 지나는 직선이 원과 만나는 두 점에서 가장 크고 가장 작다. ${where}`,
        ask
          ? `따라서 $M-m=${s.out ? `2\\times${r}` : `2\\times${dText}`}=${textOf(s.S)}$이다.`
          : `따라서 $M+m=${s.out ? `2\\times${dText}` : `2\\times${r}`}=${textOf(s.S)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const axis = Math.floor(form / 2);
    const ask = form % 2;
    const m = /^\(x([+-])(\d+)\)\^\{2\}\+\(y([+-])(\d+)\)\^\{2\}$/.exec(
      String(slots[0]),
    );
    need(!!m, "원을 읽을 수 없습니다.");
    const cx = (m![1] === "-" ? 1 : -1) * Number(m![2]);
    const cy = (m![3] === "-" ? 1 : -1) * Number(m![4]);
    const t = /^\((-?\d+), (-?\d+)\)$/.exec(String(slots[1]));
    need(!!t, "점을 읽을 수 없습니다.");
    const [qx, qy] = [Number(t![1]), Number(t![2])];
    const got = byText(cx, cy, qx, qy, axis, ask);
    // 사실: 원의 방정식의 좌변(중심의 부호까지) · k
    return res(E(`\\sqrt{${got.S}}`), [
      E(String(slots[0])),
      { name: "k", value: n(got.k) },
      // 답이 2r 인 물음에서도 정점의 좌표가 해설에 닿는다(변조 시험)
      E(rootText(got.d2)),
    ]);
  },
});

/** 인쇄된 원 · 정점으로: 반지름(접하는 축) → 원 위의 점을 촘촘히 돌려 거리의 최대 · 최소를 직접 잰다 */
function byText(
  cx: number,
  cy: number,
  qx: number,
  qy: number,
  axis: number,
  ask: number,
) {
  const r = axis ? Math.abs(cx) : Math.abs(cy);
  need(r > 0, "축에 접하지 않습니다.");
  let [M, m] = [-Infinity, Infinity];
  const N = 20000;
  for (let i = 0; i < N; i++) {
    const t = (2 * Math.PI * i) / N;
    const dist = Math.hypot(
      cx + r * Math.cos(t) - qx,
      cy + r * Math.sin(t) - qy,
    );
    M = Math.max(M, dist);
    m = Math.min(m, dist);
  }
  // 촘촘히 돈 값은 근사라 셈한 값과 맞춘다 — 최대 · 최소는 중심을 지나는 직선 위의 두 점
  const d = Math.hypot(cx - qx, cy - qy);
  const [M0, m0] = [d + r, Math.abs(d - r)];
  need(
    Math.abs(M - M0) < 1e-6 && Math.abs(m - m0) < 1e-3,
    "거리를 다시 잰 값이 맞지 않습니다.",
  );
  const v = ask ? M0 - m0 : M0 + m0;
  const S = Math.round(v * v);
  need(Math.abs(Math.sqrt(S) - v) < 1e-9, "근호 하나로 쓸 수 없습니다.");
  return { S, k: r * r, d2: (cx - qx) ** 2 + (cy - qy) ** 2 };
}
