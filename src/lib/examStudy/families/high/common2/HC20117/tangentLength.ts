/**
 * 17-3 접선의 길이 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «길이».
 *
 * 판단: 원 밖의 점 P 에서 그은 접선의 접점을 T, 중심을 C 라 하면 반지름 CT 와 접선 PT 가 수직이므로 직각삼각형 CTP 에서
 * l² = CP² − r². 갈래: 표준형(원점 중심 포함) / 일반형 — 일반형은 표준형으로 고쳐 중심과 반지름을 읽는다.
 * 핵심 실수(`test`): 제곱근을 빠뜨림(l² 를 답으로) · 피타고라스를 거꾸로(√(CP² + r²)) · CP − r(점과 원 사이의 가장 짧은 거리) ·
 * (일반형) 중심의 부호를 반대로 · 상수항을 반지름의 제곱으로.
 * 3 : 4 : 5 꼴(정수 길이)은 절반까지 · 근호 답을 섞는다(설계 §5-2).
 * 같은 문항 열쇠: 원과 점을 중심에서 본 (|u|, |v|) · r² 로 지운 꼴 `h2f17:len:…` · (r², l²) 짝 `h2f17:rl:…`(17-7 이 같은 짝을 쓰지 않게).
 */
import { E, need, res, eq } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  pick,
  pt,
  readEq,
  rootText,
  scrub,
  span,
  usedBefore,
} from "./kit";
import { general, tail } from "../HC20115/kit";

const KEY = "circle-tangent-length";
/** 갈래(0 표준형 · 1 일반형) · 중심 · 중심에서 점까지 (u, v) · 반지름의 제곱 */
type Args = [br: number, h: number, k: number, u: number, v: number, R: number];
const BRANCH = ["표준형", "일반형"] as const;
const isSq = (n: number) => Number.isInteger(Math.sqrt(n));

function solve(...g: Args) {
  const [br, h, k, u, v, R] = g;
  const d2 = u * u + v * v;
  const L2 = d2 - R;
  const slips: Record<string, number> = {
    noRoot: L2,
    plus: Math.sqrt(d2 + R),
    gap: Math.sqrt(d2) - Math.sqrt(R),
    // 일반형에서 중심의 부호를 반대로: 중심 (−h, −k) 에서 P 까지
    centre: br
      ? Math.sqrt(Math.max(0, (h + u + h) ** 2 + (k + v + k) ** 2 - R))
      : NaN,
    // 일반형의 상수항을 반지름의 제곱으로
    constant: br
      ? Math.sqrt(Math.max(0, d2 - Math.abs(general(h, k, R)[2])))
      : NaN,
  };
  return { d2, L2, l: Math.sqrt(L2), slips };
}

function bad(...g: Args): string | false {
  const [br, h, k, u, v, R] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (br === 1 && h === 0 && k === 0) return "일반형인데 원점 중심";
  if (u === 0 && v === 0) return "점이 중심";
  const s = solve(...g);
  if (s.L2 <= 0) return "점이 원 밖에 있지 않음";
  if (s.L2 < 2) return "접선의 길이가 1";
  if (s.d2 > 90) return "점이 멂";
  const [a, b] = [h + u, k + v];
  if (Math.abs(a) > 9 || Math.abs(b) > 9) return "점의 좌표가 큼";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (br === 1 && general(h, k, R)[2] === 0) return "일반형의 상수항이 0";
  for (const [key, w] of Object.entries(s.slips))
    if (Number.isFinite(w) && Math.abs(w - s.l) < 1e-9)
      return `실수(${key})의 값이 정답과 같다`;
  if (isSq(s.L2)) {
    const printed = [h, k, a, b, R, ...(br ? general(h, k, R) : [])].map(
      Math.abs,
    );
    if (printed.includes(s.l)) return "답이 발문의 수와 같다";
  }
  return false;
}

const shapeKey = (u: number, v: number, R: number) => {
  const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
  return `${R}|${p}|${q}`;
};

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const R of span(2, 30))
      for (const u of span(-8, 8))
        for (const v of span(-8, 8))
          for (const h of span(-3, 3))
            for (const k of span(-3, 3))
              for (const br of [0, 1]) {
                const g: Args = [br, h, k, u, v, R];
                if (!bad(...g)) list.push(g);
              }
    const whole = (g: Args) => isSq(solve(...g).L2);
    const origin = (g: Args) => g[1] === 0 && g[2] === 0;
    // 표준형(원점 · 이동) · 일반형을 돌리고 정수 길이는 절반 아래
    const lanes = [
      pick(
        list.filter((g) => g[0] === 0 && origin(g) && !whole(g)),
        `${KEY}:o`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 1 && !whole(g)),
        `${KEY}:g`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 0 && !origin(g) && whole(g)),
        `${KEY}:sw`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 1 && whole(g)),
        `${KEY}:gw`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 0 && !origin(g) && !whole(g)),
        `${KEY}:s`,
        30,
      ),
      pick(
        list.filter((g) => g[0] === 1 && !whole(g)),
        `${KEY}:g2`,
        30,
      ),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

export const tangentLength = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "원 밖의 점에서 그은 접선의 길이",
  ability: "calculation",
  plan: "접점을 지나는 반지름과 접선이 수직이므로, 중심 · 접점 · 원 밖의 점이 이루는 직각삼각형에서 (접선의 길이)² = (중심과 점 사이의 거리)² − (반지름)² 으로 구한다.",
  why: "접선의 길이는 원 밖의 점에서 접점까지의 거리 — 반지름과 접선이 수직이라는 성질이 직각삼각형을 만든다.",
  concepts: [2],
  pre: [],
  bundle: "길이",
  prompt: [
    "점 $\\mathrm{P}@$에서 원 $@$에 그은 접선의 접점을 $\\mathrm{T}$라 할 때, 선분 $\\overline{\\mathrm{PT}}$의 길이를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "표준형(원점 중심 포함) · 일반형(중심 −3 ~ 3) · 반지름의 제곱 2 ~ 30(앞 차시가 쓴 원은 뺀다) · 점의 좌표 −9 ~ 9 · 중심과 점 사이 거리의 제곱 90 이하 · 접선의 길이의 제곱 2 이상",
    when: "제곱근을 빠뜨린 값 · 거리의 제곱에 반지름의 제곱을 더한 값 · 거리에서 반지름을 뺀 값 · (일반형) 중심의 부호를 반대로 본 값 · 상수항을 반지름의 제곱으로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 점 사이의 거리 · 원의 방정식의 표준형 · 피타고라스 정리",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => [
      `h2f17:len:${shapeKey(a[3], a[4], a[5])}`,
      `h2f17:rl:${a[5]}|${solve(...a).L2}`,
    ],
    count: 8,
    audit(...a) {
      const [br, h, k, u, v, R] = a;
      const got = byText(pt(h + u, k + v), circleOf(br, h, k, R));
      return got !== solve(...a).L2 && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(제곱근)을 빼면 l²
    drop: (...a) => `$${solve(...a).L2}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, u, v, R] = g;
    const s = solve(...g);
    const [a, b] = [h + u, k + v];
    const C = circleOf(br, h, k, R);
    const steps: string[] = [];
    if (br)
      steps.push(
        `원의 방정식을 고쳐 쓰면 $${circleText(h, k, R)}$이므로 중심은 $\\mathrm{C}${pt(h, k)}$, 반지름의 길이는 $${rootText(R)}$이다.`,
      );
    else
      steps.push(
        `원의 중심은 $\\mathrm{C}${pt(h, k)}$, 반지름의 길이는 $${rootText(R)}$이다.`,
      );
    steps.push(
      `$\\overline{\\mathrm{CP}}^{2}=${sq(a - h)}+${sq(b - k)}=${s.d2}$이다.`,
      `접점을 지나는 반지름 $\\mathrm{CT}$와 접선 $\\mathrm{PT}$는 서로 수직이므로 삼각형 $\\mathrm{CTP}$는 $\\angle \\mathrm{CTP}=90^{\\circ}$인 직각삼각형이다.`,
      `$\\overline{\\mathrm{PT}}^{2}=\\overline{\\mathrm{CP}}^{2}-\\overline{\\mathrm{CT}}^{2}=${s.d2}-${R}=${s.L2}$이므로 $\\overline{\\mathrm{PT}}=${rootText(s.L2)}$이다.`,
    );
    return scrub({
      branch: BRANCH[br]!,
      slots: [pt(a, b), C],
      answer: `$${rootText(s.L2)}$`,
      steps,
    });
  },
  check([P0, C0]) {
    const L2 = byText(String(P0), String(C0));
    return res(E(rootText(L2)), [eq("\\overline{\\mathrm{PT}}^{2}", L2)]);
  },
});

const sq = (n: number) => (n < 0 ? `(${n})^{2}` : `${n}^{2}`);
function circleOf(br: number, h: number, k: number, R: number) {
  if (!br) return circleText(h, k, R);
  const [A, B, C] = general(h, k, R);
  return `x^{2}+y^{2}${tail(A, B, C)}=0`;
}

/** 인쇄된 점과 원으로 l² 를 다시 센다(일반형이면 점을 좌변에 넣은 값) */
function byText(P0: string, C0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [a, b] = [Number(m![1]), Number(m![2])];
  const L2 = a * a + b * b + c.A * a + c.B * b + c.C;
  need(L2 > 0, "점이 원 밖에 있지 않습니다.");
  return L2;
}
