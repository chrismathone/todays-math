/**
 * 17-10 직선 위를 움직이는 점에서 그은 접선의 길이의 최솟값(과정) (심화중 · 서술형 · 그림 없음). 설계 §2 · 묶음 «길이».
 *
 * 판단: 직선 위의 점 P 에서 그은 접선의 접점을 T 라 하면 PT² = CP² − r² 이므로 PT 가 최소 ⇔ CP 가 최소. CP 의 최솟값은 중심과 직선
 *   사이의 거리 δ 이고, 그때 P 는 중심에서 직선에 내린 수선의 발 H 다. 따라서 PT 의 최솟값은 √(δ² − r²).
 * 갈래 «최솟값»: PT 의 최솟값. 갈래 «그때의 점과 넓이»: 최소일 때의 점 P 의 좌표와 그때 사각형 CAPB 의 넓이(r · l).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): δ − r 로 · √(δ² + r²) 로 · 근호를 빠뜨림 · (중심 이동) 원점과 직선 사이의 거리로 ·
 *   (점) 수선의 발의 부호를 반대로 · (넓이) 삼각형 하나.
 * 직선은 원과 만나지 않는다(δ > r). 수선의 발은 정수 좌표 — 중심에서 직선까지 t·(p, q) 만큼(t 는 0 이 아닌 정수).
 * 같은 문항 열쇠: (r², δ²) 짝 `h2f17:min:…` · 17-3 · 17-4 · 17-7 과 같은 (r², l²) 짝 `h2f17:rl:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  gcd2,
  lineOf,
  pick,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-min-length";
/** 갈래(0 최솟값 · 1 그때의 점과 넓이) · 중심 · 직선의 법선 (p, q) · 중심에서 수선의 발까지 −t(p, q) · r² */
type Args = [
  br: number,
  h: number,
  k: number,
  p: number,
  q: number,
  t: number,
  R: number,
];
const BRANCH = ["최솟값", "그때의 점과 넓이"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isSq = (n: number) => n > 0 && Number.isInteger(Math.sqrt(n));

function solve(...g: Args) {
  const [, h, k, p, q, t, R] = g;
  const n2 = p * p + q * q;
  // 직선 px + qy + c = 0 과 중심 사이의 (부호 있는) 거리 × √n2 = t·n2
  const c = t * n2 - p * h - q * k;
  const d2 = t * t * n2;
  const L2 = d2 - R;
  const H = [h - t * p, k - t * q] as const;
  const area = surd(1, 1, R * L2);
  return { n2, c, d2, L2, H, area };
}

function bad(...g: Args): string | false {
  const [br, h, k, p, q, t, R] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (p <= 0 || q === 0 || gcd2(p, Math.abs(q)) !== 1) return "직선의 꼴";
  if (t === 0) return "직선이 중심을 지남";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.L2 < 2) return "직선이 원과 만나거나 최솟값이 1 이하";
  if (s.d2 > 90) return "직선이 멂";
  if (Math.abs(s.c) > 20) return "직선의 상수항이 큼";
  if (s.H.some((v) => Math.abs(v) > 9 || v === 0))
    return "수선의 발이 멀거나 축 위";
  const l = Math.sqrt(s.L2);
  const d = Math.sqrt(s.d2);
  const r = Math.sqrt(R);
  if (br === 0) {
    // 발문의 수 하나의 부호를 바꿔도 거리가 같으면 검산이 변조를 못 잡는다(답이 그 부호에 기대지 않는다)
    const top = Math.abs(p * h + q * k + s.c);
    const flips = [
      -p * h + q * k + s.c,
      p * h - q * k + s.c,
      p * h + q * k - s.c,
    ];
    if (flips.some((v) => Math.abs(v) === top))
      return "부호를 바꿔도 거리가 같음";
    // 원점 중심이면 «원점과 직선 사이의 거리»가 같은 값이라 실수가 아니다
    const fromO = h || k ? (s.c * s.c) / s.n2 - R : NaN;
    const slips = [d - r, Math.sqrt(s.d2 + R), s.L2, Math.sqrt(fromO)];
    if (slips.some((w) => Number.isFinite(w) && close(w, l)))
      return "실수의 값이 정답과 같다";
    if (isSq(s.L2) && [h, k, p, q, s.c, R].map(Math.abs).includes(l))
      return "답이 발문의 수와 같다";
  } else {
    if (h === 0 && k === 0) return "점과 넓이는 중심 이동만";
    // 넓이의 근호 안이 작게
    const m = /\\sqrt\{(\d+)\}/.exec(s.area.text);
    if (m && Number(m[1]) > 30) return "넓이의 근호 안이 큼";
    if (close(s.area.value / 2, s.area.value)) return "넓이";
  }
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const R of span(2, 30))
      for (const h of span(-3, 3))
        for (const k of span(-3, 3))
          for (const p of span(1, 3))
            for (const q of span(-3, 3))
              for (const t of [-3, -2, -1, 1, 2, 3])
                for (const br of [0, 1]) {
                  const g: Args = [br, h, k, p, q, t, R];
                  if (!bad(...g)) list.push(g);
                }
    const origin = (g: Args) => g[1] === 0 && g[2] === 0;
    const whole = (g: Args) => isSq(solve(...g).L2);
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    const lanes = [
      lane((g) => g[0] === 0 && !origin(g) && !whole(g), "m"),
      lane((g) => g[0] === 1, "p"),
      lane((g) => g[0] === 0 && origin(g), "o"),
      lane((g) => g[0] === 1, "p2"),
      lane((g) => g[0] === 0 && !origin(g) && whole(g), "mw"),
      lane((g) => g[0] === 1, "p3"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const sq = (n: number) => (n < 0 ? `(${n})^{2}` : `${n}^{2}`);

/** 중심과 직선 사이의 거리의 글: |ph + qk + c| / √(p² + q²) = δ */
function distText(h: number, k: number, p: number, q: number, c: number) {
  const n2 = p * p + q * q;
  const top = Math.abs(p * h + q * k + c);
  const parts = [
    p * h === 0
      ? ""
      : `${p === 1 ? "" : `${p}\\times `}${h < 0 ? `(${h})` : h}`,
    q * k === 0
      ? ""
      : `${q === 1 ? "" : q === -1 ? "-" : `${q}\\times `}${k < 0 ? `(${k})` : k}`,
  ].filter(Boolean);
  let inner = parts.join("+").replace("+-", "-");
  inner = !inner
    ? String(c)
    : c === 0
      ? inner
      : `${inner}${c < 0 ? c : `+${c}`}`;
  return `\\dfrac{|${inner}|}{\\sqrt{${sq(p)}+${sq(q)}}}=\\dfrac{${top}}{\\sqrt{${n2}}}=${surd(top, n2, n2).text}`;
}

export const minLength = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "직선 위의 점에서 그은 접선의 길이의 최솟값(과정)",
  ability: "reasoning",
  plan: "접선의 길이를 중심과 점 사이의 거리로 나타내어(PT² = CP² − r²) 접선의 길이가 최소인 것을 CP 가 최소인 것으로 바꾸고, CP 의 최솟값인 중심과 직선 사이의 거리에서 최솟값과 그때의 점을 구한다.",
  why: "반지름이 일정하므로 접선의 길이는 중심과 점 사이의 거리만으로 정해진다 — 직선 위의 점 가운데 중심에 가장 가까운 것은 중심에서 내린 수선의 발이다.",
  concepts: [2],
  pre: [],
  bundle: "길이",
  prompt: [
    "직선 $@$ 위의 점 $\\mathrm{P}$에서 원 $@$에 그은 접선의 접점을 $\\mathrm{T}$라 할 때, $\\overline{\\mathrm{PT}}$의 최솟값을 구하는 과정을 서술하시오.",
    "직선 $@$ 위의 점 $\\mathrm{P}$에서 원 $@$에 그은 두 접선의 접점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 할 때, $\\overline{\\mathrm{PA}}$가 최소가 되는 점 $\\mathrm{P}$의 좌표와 그때 사각형 $\\mathrm{CAPB}$의 넓이를 구하는 과정을 서술하시오. (단, $\\mathrm{C}$는 원의 중심이다.)",
  ],
  args: [],
  more: {
    domain:
      "중심 −3 ~ 3 · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 직선 px + qy + c = 0(1 ≤ p ≤ 3 · q ≠ 0 · 서로소 · |c| ≤ 20)이 원과 만나지 않음 · 중심과 직선 사이 거리의 제곱 90 이하 · 수선의 발은 축 위가 아닌 정수 좌표(9 이하) · 최솟값의 제곱 2 이상 · 점과 넓이는 중심이 원점이 아닌 원 · 넓이의 근호 안 30 이하",
    when: "δ − r · √(δ² + r²) · 근호를 빠뜨린 값 · 원점과 직선 사이의 거리로 셈한 값(중심 이동)이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "접선의 길이 · 점과 직선 사이의 거리 · 수선의 발 · 직각삼각형의 합동 · 근호의 계산",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const R = a[6];
      const s = solve(...a);
      return [`h2f17:min:${R}|${s.d2}`, `h2f17:rl:${R}|${s.L2}`];
    },
    count: 6,
    audit(...a) {
      const [br, h, k, p, q, , R] = a;
      const s = solve(...a);
      const got = byText(br, lineOf(p, q, s.c), circleText(h, k, R));
      return got.answer !== answerOf(...a) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(PT² = CP² − r²)을 빼면 δ − r
    drop: (...a) => {
      const s = solve(...a);
      const v = Math.sqrt(s.d2) - Math.sqrt(a[6]);
      return `$${Math.round(v * 1000) / 1000}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, p, q, t, R] = g;
    const s = solve(...g);
    const L = lineOf(p, q, s.c);
    const Ctext = circleText(h, k, R);
    const answer = answerOf(...g);
    const l = rootText(s.L2);
    // 발문이 정한 접점의 이름(최솟값은 T · 점과 넓이는 A, B)
    const PT = `\\overline{\\mathrm{P${br === 0 ? "T" : "A"}}}`;
    const c1 = [
      `원의 중심은 $\\mathrm{C}${pt(h, k)}$, 반지름의 길이의 제곱은 $${R}$이고, 반지름과 접선이 수직이므로 $${PT}^{2}=\\overline{\\mathrm{CP}}^{2}-${R}$이다. 곧 $${PT}$는 $\\overline{\\mathrm{CP}}$가 최소일 때 최소이다.`,
      `피타고라스 정리의 식은 세웠으나 $\\overline{\\mathrm{CP}}$의 최소로 바꾸지 못하였다.`,
      `$${PT}^{2}$을 완전제곱식으로 고쳐 최솟값을 구해도 이 기준과 다음 기준의 점수를 준다.`,
      `거리에서 반지름의 길이를 빼어 접선의 길이로 보았다.`,
      undefined,
      { evidence: "접선의 길이와 중심까지의 거리" },
    ];
    // 원점과 직선 사이의 거리로 셈하면 접선 길이의 제곱이 0 이하가 되는 문항은 그 실수를 쓸 수 없다 — 분모를 빠뜨린 실수로(첫 검토 3)
    const top = Math.abs(p * h + q * k + s.c);
    const originSlip = (h || k) && (s.c * s.c) / s.n2 - R > 0;
    const c2 = [
      // 첫 검토 1: «직선은 원과 만나지 않는다»는 기준 밖(해설에만) · «수선의 발일 때 최소»는 기준에
      `$\\overline{\\mathrm{CP}}$는 $\\mathrm{P}$가 수선의 발일 때 최소이고, 그 값은 $\\mathrm{C}$와 직선 $${L}$ 사이의 거리 $${distText(h, k, p, q, s.c)}$이다.`,
      `중심과 직선 사이의 거리 또는 완전제곱식의 셈이 틀렸다.`,
      `수선의 발을 먼저 구해 두 점 사이의 거리로 구해도 된다.`,
      originSlip
        ? `원점과 직선 사이의 거리를 구하였다.`
        : `거리의 분모 $\\sqrt{${s.n2}}$을 빠뜨려 거리를 $${top}$로 구하였다.`,
      undefined,
      { evidence: "중심과 직선 사이의 거리" },
    ];
    const apart = `$${s.d2}>${R}$이므로 직선은 원과 만나지 않는다.`;
    if (br === 0) {
      const c3 = [
        `그때 $\\overline{\\mathrm{PT}}^{2}=\\overline{\\mathrm{CP}}^{2}-${R}=${s.d2}-${R}=${s.L2}$이므로 $\\overline{\\mathrm{PT}}$의 최솟값은 $${l}$이다.`,
        `최솟값의 셈이 틀렸다. 앞의 거리가 틀려도 그 값으로 바르게 셈하였으면 다시 깎지 않는다.`,
        `최솟값을 이차식의 완전제곱으로 구한 풀이는 그 값이 맞으면 이 기준의 점수를 준다.`,
        `근호를 씌우지 않고 $${s.L2}$를 답으로 썼다.`,
        undefined,
        { evidence: "최솟값" },
      ];
      return scrub({
        branch: BRANCH[0],
        form: 0,
        slots: [L, Ctext],
        answer,
        steps: [
          `접선의 길이를 중심과 점 사이의 거리로 나타내어, 중심과 직선 사이의 거리에서 최솟값을 구한다.`,
          c1 as never,
          c2 as never,
          apart,
          c3 as never,
        ],
      });
    }
    const [hx, hy] = s.H;
    /** 계수 × (문자 − 중심 좌표)의 글 — 계수 1 · −1 과 괄호 하나짜리를 적지 않는다 */
    const term = (c: number, v: string, m: number) => {
      const inner = m === 0 ? v : m > 0 ? `${v}-${m}` : `${v}+${-m}`;
      const wrap = inner === v ? v : `(${inner})`;
      if (c === 1) return inner;
      if (c === -1) return `-${wrap}`;
      return `${c}${wrap}`;
    };
    // 첫 검토 11: y 를 왼쪽에
    const perp = `${term(p, "y", k)}=${term(q, "x", h)}`;
    const c3 = [
      `$\\mathrm{C}$를 지나고 직선에 수직인 직선 $${perp}$과 연립하면 수선의 발은 $x=${hx}$, $y=${hy}$이다.`,
      `연립의 셈이 틀렸다.`,
      `점 $\\mathrm{P}$를 문자로 둔 풀이는 최소일 때의 값에서 좌표를 구해도 된다.`,
      `반대쪽의 점 $${pt(h + t * p, k + t * q)}$을 구하였다.`,
      undefined,
      { evidence: "최소일 때의 점" },
    ];
    const c4 = [
      `그때 $\\overline{\\mathrm{PA}}^{2}=\\overline{\\mathrm{CP}}^{2}-${R}=${s.d2}-${R}=${s.L2}$에서 $\\overline{\\mathrm{PA}}=${l}$이고, 넓이는 합동인 두 직각삼각형의 합 $2\\times \\dfrac{1}{2}\\times ${rootText(R)}\\times ${l}=${s.area.text}$이다.`,
      `넓이의 셈이 틀렸다.`,
      `넓이를 $\\dfrac{1}{2}\\times \\overline{\\mathrm{CP}}\\times \\overline{\\mathrm{AB}}$로 구해도 된다.`,
      `삼각형 $\\mathrm{CAP}$ 하나의 넓이만 구하였다.`,
      undefined,
      { evidence: "사각형의 넓이" },
    ];
    return scrub({
      branch: BRANCH[1],
      form: 1,
      slots: [L, Ctext],
      answer,
      steps: [
        `접선의 길이를 중심까지의 거리로 바꾸어 수선의 발에서 최소임을 쓴다.`,
        c1 as never,
        c2 as never,
        apart,
        c3 as never,
        c4 as never,
        `따라서 점 $\\mathrm{P}$의 좌표는 $${pt(hx, hy)}$, 넓이는 $${s.area.text}$이다.`,
      ],
    });
  },
  check([L0, C0], form) {
    const got = byText(form, String(L0), String(C0));
    return res(got.answer, ...got.facts);
  },
});

function answerOf(...g: Args) {
  const s = solve(...g);
  return g[0] === 0
    ? `$${rootText(s.L2)}$`
    : `$${pt(...s.H)}$, $${s.area.text}$`;
}

/** 인쇄된 직선과 원으로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, L0: string, C0: string) {
  const c = readEq(C0.trim());
  const [p, q, k0] = readLine(L0.trim());
  const n2 = p * p + q * q;
  const top = p * c.h + q * c.k + k0;
  const d2 = (top * top) / n2;
  const L2 = d2 - c.r2;
  need(L2 > 0, "직선이 원과 만납니다.");
  const dist = E(surd(Math.abs(top), n2, n2).text);
  if (form === 0)
    return {
      answer: `$${rootText(L2)}$`,
      facts: [[num(c.r2)], [dist], [num(L2)]],
    };
  const H = [c.h - (top / n2) * p, c.k - (top / n2) * q] as const;
  need(H.every(Number.isInteger), "수선의 발이 정수 좌표가 아닙니다.");
  const area = surd(1, 1, c.r2 * L2).text;
  return {
    answer: `$${pt(...H)}$, $${area}$`,
    facts: [[num(c.r2)], [dist], [eq("x", H[0]), eq("y", H[1])], [E(area)]],
  };
}
