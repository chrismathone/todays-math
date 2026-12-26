/**
 * 18-8 옮긴 직선이 원에 접할 때 (심화하 · 단답형 · 그림 없음). 설계 §2 · 묶음 «결합» · 총괄 HC20118 지시 7.
 *
 * 판단: 직선 px + qy + c = 0 을 (m, n) 만큼 옮긴 직선은 px + qy + c − pm − qn = 0 이다. 한 성분이 모르는 상수일 때, 옮긴 직선이 원에 접하면
 * 중심과 직선 사이의 거리가 반지름의 길이와 같아 절댓값 식 하나에서 상수가 둘 나온다. 원은 일반형으로 주어 완전제곱식으로 고치게 한다.
 * 갈래: 곱(두 값을 다 구해야 한다) / 한 값(양수 · 음수 — 한쪽만 풀어도 맞으므로 절반까지).
 * 지시 7: 계수 (3, 4) · (4, 3) 직선 없음 · 앞 차시(HC20114 ~ 117)가 쓴 원을 피한다 · 접선의 방정식을 묻지 않는다(설계 §2 끝).
 * 핵심 실수(`test`): 거꾸로 옮김(x 대신 x + m) · 일반형의 중심 부호를 바꿔 읽음 · 알려진 옮김을 빠뜨림 · 지름으로 셈함 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: r² · 직선 계수의 절댓값 · 알려진 옮김 뒤 중심과 직선의 어긋남 — `h2f18:lt:…` · 같은 원은 한 번.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  gcd2,
  general,
  lineOf,
  minusText,
  pick,
  poly,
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

const KEY = "translate-line-tangent";
/** 꼴(0 곱 · 1 양수 · 2 음수) · 모르는 성분(0 x 쪽 m · 1 y 쪽 n) · 알려진 옮김 · 중심 (h, k) · r² · 직선 p, q, c */
type Args = [
  form: number,
  side: number,
  w: number,
  h: number,
  k: number,
  R: number,
  p: number,
  q: number,
  c: number,
];
const BRANCH = ["곱", "한 값"] as const;

type Way = { known: number; flip: number; rr: number; dir: number };
const PLAIN: Way = { known: 1, flip: 1, rr: 1, dir: 1 };

/** 옮긴 직선의 식에서 모르는 상수 t 의 계수와 상수항: 중심을 넣은 값 = D − ca·t */
function parts(g: Args, way: Way = PLAIN) {
  const [, side, w, h0, k0, , p, q, c] = g;
  const [h, k] = [way.flip * h0, way.flip * k0];
  const [ca, cf] = side === 0 ? [p, q] : [q, p];
  const D = p * h + q * k + c - way.dir * cf * way.known * w;
  return { ca: way.dir * ca, D };
}

/** 상수의 두 값(작은 것 먼저 · 정수가 아니면 빈 목록) */
function roots(g: Args, way: Way = PLAIN): number[] {
  const [, , , , , R, p, q] = g;
  const { ca, D } = parts(g, way);
  const T2 = way.rr * way.rr * R * (p * p + q * q);
  const T = Math.round(Math.sqrt(T2));
  if (T * T !== T2) return [];
  // |D − ca·t| = T
  const out = [(D - T) / ca, (D + T) / ca];
  return out.every(Number.isInteger) ? out.sort((x, y) => x - y) : [];
}

function askOf(form: number, r: number[]): number {
  if (r.length !== 2 || r.includes(0)) return NaN;
  const [r1, r2] = r as [number, number];
  if (form === 0) return r1 * r2;
  const one = r.filter((x) => (form === 1 ? x > 0 : x < 0));
  return one.length === 1 ? one[0]! : NaN;
}

function solve(...g: Args) {
  const r = roots(g);
  const value = askOf(g[0], r);
  const v = (way: Partial<Way>) => askOf(g[0], roots(g, { ...PLAIN, ...way }));
  const slips: [string, number][] = [
    ["reverse", v({ dir: -1 })],
    ["flip", v({ flip: -1 })],
    ["known", v({ known: 0 })],
    ["diameter", v({ rr: 2 })],
  ];
  return { r, value, slips };
}

function bad(...g: Args): string | false {
  const [form, side, w, h, k, R, p, q, c] = g;
  if (form < 0 || form > 2) return "꼴";
  if (side !== 0 && side !== 1) return "모르는 성분";
  if (w === 0) return "알려진 옮김이 0";
  if (h === 0 || k === 0) return "중심이 축 위";
  if (p <= 0 || q === 0 || gcd2(p, Math.abs(q)) !== 1) return "직선의 꼴";
  if (p * p + q * q === 25) return "계수 (3, 4)";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (general(h, k, R)[2] === 0) return "일반형의 상수항이 0";
  // |−ca·t| 꼴이면 «|−2m|» 처럼 정리되지 않은 식이 남고 두 값이 ±로 맞선다
  if (parts(g).D === 0) return "상수항이 0";
  const s = solve(...g);
  if (!Number.isFinite(s.value)) return "값이 정해지지 않거나 0 이 섞임";
  if (s.r.some((x) => Math.abs(x) > 12)) return "상수가 큼";
  if (s.value === 0 || Math.abs(s.value) > 60) return "답이 0 이거나 큼";
  for (const [key, x] of s.slips)
    if (x === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = [w, p, q, c, ...general(h, k, R)].map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const p of span(1, 3))
      for (const q of span(-3, 3)) {
        if (!q) continue;
        const n2 = p * p + q * q;
        const Rs = span(2, 30).filter((R) => {
          const T = Math.round(Math.sqrt(R * n2));
          return T * T === R * n2;
        });
        for (const form of [0, 1, 2])
          for (const R of Rs)
            for (const side of [0, 1])
              for (const w of span(-3, 3))
                for (const h of span(-5, 5))
                  for (const k of span(-5, 5))
                    for (const c of span(-9, 9)) {
                      if (!w || !h || !k) continue;
                      const g: Args = [form, side, w, h, k, R, p, q, c];
                      if (!bad(...g)) list.push(g);
                    }
      }
    const lane = (form: number, tag: string) =>
      pick(
        list.filter((g) => g[0] === form),
        `${KEY}:${tag}`,
        30,
      );
    // 곱 셋 · 한 값 셋(양수 둘 · 음수 하나)
    const lanes = [
      lane(0, "x"),
      lane(1, "p"),
      lane(0, "x2"),
      lane(2, "n"),
      lane(0, "x3"),
      lane(1, "p2"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const generalText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const unknownOf = (side: number) => (side === 0 ? "m" : "n");

function slotsOf(...g: Args): string[] {
  const [, side, w, h, k, R, p, q, c] = g;
  const t = unknownOf(side);
  return [
    lineOf(p, q, c),
    side === 0 ? t : String(w),
    side === 0 ? String(w) : t,
    generalText(h, k, R),
    t,
  ];
}

const HEAD =
  "직선 $@$를 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 직선이 원 $@$에 접할 때,";

export const lineTangent = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "옮긴 직선이 원에 접할 때",
  ability: "reasoning",
  plan: "원을 완전제곱식으로 고쳐 중심과 반지름을 읽고, 옮긴 직선의 식을 모르는 상수로 나타낸 뒤 중심과 직선 사이의 거리가 반지름의 길이와 같다는 절댓값 식을 푼다.",
  why: "직선을 옮기면 기울기는 그대로이고 상수항만 바뀌므로, 접하는 직선은 원의 양쪽에 하나씩 있어 상수가 둘 나온다.",
  concepts: [3],
  pre: [],
  bundle: "결합",
  prompt: [
    `${HEAD} 모든 상수 $@$의 값의 곱을 구하시오.`,
    `${HEAD} 양수 $@$의 값을 구하시오.`,
    `${HEAD} 음수 $@$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "직선 px + qy + c = 0(1 ≤ p ≤ 3 · q ≠ 0 · 서로소 · (3, 4) 꼴 없음 · |c| ≤ 9) · 원은 일반형(중심 −5 ~ 5, 축 위가 아님 · r²(p² + q²) 이 제곱수 · 앞 차시가 쓴 원은 뺀다) · 알려진 옮김 −3 ~ 3(0 아님) · 상수의 두 값은 0 이 아닌 정수(절댓값 12 이하)",
    when: "거꾸로 옮긴 값 · 일반형의 중심 부호를 바꿔 읽은 값 · 알려진 옮김을 빠뜨린 값 · 지름으로 셈한 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 원의 방정식의 일반형 · 점과 직선 사이의 거리",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , w, h, k, R, p, q] = a;
      const [u, v] = [Math.abs(p), Math.abs(q)].sort((x, y) => x - y);
      const off = Math.abs(parts(a).D);
      return [
        `h2f18:lt:${R}|${u}|${v}|${off}|${Math.abs(w)}`,
        `h2f18:lt:o|${h}|${k}|${R}`,
        // 한 갈래 안에서 반지름마다 한 문항
        `h2f18:lt:r|${a[0] === 0 ? 0 : 1}|${R}`,
      ];
    },
    count: 6,
    audit(...a) {
      const got = byText(a[0], slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(옮긴 직선의 식)을 빼면 거꾸로 옮긴 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, side, w, h, k, R, p, q, c] = g;
    const s = solve(...g);
    const t = unknownOf(side);
    const { ca, D } = parts(g);
    const n2 = p * p + q * q;
    const T = Math.round(Math.sqrt(R * n2));
    // 옮긴 직선: px + qy + (c − cf·w) − ca·t = 0
    const cf = side === 0 ? q : p;
    const moved = poly([
      [p, "x"],
      [q, "y"],
      [-ca, t],
      [c - cf * w, ""],
    ]);
    // |−X| = |X| — 절댓값 안은 상수의 계수를 양수로 쓴다
    const sg = -ca < 0 ? -1 : 1;
    const lin = poly([
      [-ca * sg, t],
      [D * sg, ""],
    ]);
    const [xs, ys] =
      side === 0 ? ["x-m", minusText("y", w)] : [minusText("x", w), "y-n"];
    const [r1, r2] = s.r as [number, number];
    const steps = [
      `$${generalText(h, k, R)}$를 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $r=${rootText(R)}$이다.`,
      `직선 $${lineOf(p, q, c)}$에 $x$ 대신 $${xs}$, $y$ 대신 $${ys}$를 넣어 정리하면 옮긴 직선은 $${moved}=0$이다. 기울기는 그대로이고 상수항만 바뀐다.`,
      `접하려면 중심 $${pt(h, k)}$와 이 직선 사이의 거리가 반지름의 길이와 같아야 하므로 $\\dfrac{|${lin}|}{${rootText(n2)}}=${rootText(R)}$, 곧 $|${lin}|=${T}$이다.`,
      `$${lin}=${T}$ 또는 $${lin}=${-T}$에서 $${t}=${r1}$ 또는 $${t}=${r2}$이다.`,
      form === 0
        ? `따라서 모든 $${t}$의 값의 곱은 $${r1}\\times ${r2 < 0 ? `(${r2})` : r2}=${s.value}$이다.`
        : `이 가운데 ${form === 1 ? "양수" : "음수"}는 $${t}=${s.value}$이다.`,
    ];
    return scrub({
      branch: BRANCH[form === 0 ? 0 : 1]!,
      form,
      slots: slotsOf(...g),
      answer: `$${s.value}$`,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return res(
      num(got.answer),
      [eq("r", E(rootText(got.R)))],
      ...got.r.map((x) => [eq(got.t, x)]),
    );
  },
});

/** 인쇄된 직선 · 옮김 · 원으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const [p, q, c] = readLine(slots[0]!);
  const t = slots[4]!.trim();
  need(t === "m" || t === "n", "모르는 상수를 읽을 수 없습니다.");
  const side = t === "m" ? 0 : 1;
  need(slots[side === 0 ? 1 : 2]!.trim() === t, "옮김을 읽을 수 없습니다.");
  const w = Number(slots[side === 0 ? 2 : 1]);
  need(Number.isInteger(w), "알려진 옮김을 읽을 수 없습니다.");
  const C = readEq(slots[3]!.trim());
  const [ca, cf] = side === 0 ? [p, q] : [q, p];
  const D = p * C.h + q * C.k + c - cf * w;
  const T = Math.sqrt(C.r2 * (p * p + q * q));
  const r = [(D - T) / ca, (D + T) / ca].sort((x, y) => x - y);
  const answer =
    form === 0 ? r[0]! * r[1]! : form === 1 ? Math.max(...r) : Math.min(...r);
  return { answer, r, R: C.r2, t };
}
