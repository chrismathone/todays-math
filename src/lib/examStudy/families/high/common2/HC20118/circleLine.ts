/**
 * 18-7 옮긴 원과 직선 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «규칙» · 총괄 HC20118 지시 7.
 *
 * 판단: 원을 옮기면 중심만 옮겨지고 반지름의 길이는 그대로다. 옮긴 원의 넓이가 직선에 의하여 이등분되면 직선이 중심을 지나고,
 * 옮긴 원이 직선에 접하면 중심과 직선 사이의 거리가 반지름의 길이와 같다.
 * 갈래: 이등분(중심을 직선에 넣어 상수 하나) / 접함(거리 = 반지름 — 절댓값이라 상수가 둘. 발문이 «양수» · «합» · «곱» 가운데 하나를 정한다).
 * 옮김의 한 성분이 상수 a 다(x 쪽 또는 y 쪽).
 * 지시 7: 한쪽만 풀어도 맞는 «양수»는 접함 갈래의 절반 아래 · 계수 (3, 4) · (4, 3) 인 직선은 쓰지 않는다 · 앞 차시가 쓴 원(처음 · 옮긴 원)을 피한다.
 * 핵심 실수(`test`): 중심의 부호를 바꿔 읽음 · 알려진 옮김을 빠뜨림 · (접함) 반지름 대신 지름 · 거꾸로 옮김 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 갈래 · r² · 직선 계수의 절댓값 · 처음 중심과 직선의 어긋남 · 알려진 옮김의 크기 — `h2f18:cl:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  gcd2,
  lineOf,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  rootText,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "translate-circle-line";
/** 꼴(0 이등분 · 1 접함 양수 · 2 접함 합 · 3 접함 곱) · 상수의 자리(0 x 쪽 · 1 y 쪽) · 알려진 옮김 · 중심 (h, k) · r² · 직선 p, q, c */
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
const BRANCH = ["이등분", "접함"] as const;

type Way = { known: number; flip: number; rr: number; dir: number };
const PLAIN: Way = { known: 1, flip: 1, rr: 1, dir: 1 };

/** 상수 a 의 값들(정수가 아니면 빈 목록) */
function roots(g: Args, way: Way = PLAIN): number[] {
  const [form, side, w, h0, k0, R, p, q, c] = g;
  const [h, k] = [way.flip * h0, way.flip * k0];
  // 옮긴 중심: 상수 쪽은 (중심 + dir·a), 다른 쪽은 (중심 + dir·known·w)
  const [ca, cf] = side === 0 ? [p, q] : [q, p];
  const [base, other] = side === 0 ? [h, k] : [k, h];
  const fixed = other + way.dir * way.known * w;
  // ca·(base + dir·a) + cf·fixed + c = ±T
  const rest = ca * base + cf * fixed + c;
  const solve1 = (rhs: number) => {
    const top = rhs - rest;
    const den = ca * way.dir;
    return top % den === 0 ? top / den : NaN;
  };
  if (form === 0) {
    const v = solve1(0);
    return Number.isFinite(v) ? [v] : [];
  }
  const T2 = way.rr * way.rr * R * (p * p + q * q);
  const T = Math.round(Math.sqrt(T2));
  if (T * T !== T2) return [];
  const out = [solve1(-T), solve1(T)];
  return out.every(Number.isFinite) ? out.sort((x, y) => x - y) : [];
}

function askOf(form: number, r: number[]): number {
  if (form === 0) return r.length === 1 ? r[0]! : NaN;
  if (r.length !== 2) return NaN;
  const [r1, r2] = r as [number, number];
  if (form === 1) {
    const pos = r.filter((x) => x > 0);
    return pos.length === 1 && r.every((x) => x !== 0) ? pos[0]! : NaN;
  }
  return form === 2 ? r1 + r2 : r1 * r2;
}

function solve(...g: Args) {
  const r = roots(g);
  const value = askOf(g[0], r);
  const v = (way: Partial<Way>) => askOf(g[0], roots(g, { ...PLAIN, ...way }));
  const slips: [string, number][] = [
    ["flip", v({ flip: -1 })],
    ["known", v({ known: 0 })],
    ["reverse", v({ dir: -1 })],
  ];
  if (g[0] > 0) slips.push(["diameter", v({ rr: 2 })]);
  return { r, value, slips };
}

function bad(...g: Args): string | false {
  const [form, side, w, h, k, R, p, q, c] = g;
  if (form < 0 || form > 3) return "꼴";
  if (side !== 0 && side !== 1) return "상수의 자리";
  if (w === 0) return "알려진 옮김이 0";
  if (h === 0 || k === 0) return "중심이 축 위";
  if (p <= 0 || q === 0 || gcd2(p, Math.abs(q)) !== 1) return "직선의 꼴";
  if (p * p + q * q === 25) return "계수 (3, 4)";
  const fixed = side === 0 ? k + w : h + w;
  if (fixed === 0) return "옮긴 중심의 한 좌표가 0";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  // 접함에서 |pa + 0| 꼴이면 «|−a|» 처럼 정리되지 않은 식이 남고 두 값이 ±로 맞선다
  if (form > 0) {
    const [ca, cf] = side === 0 ? [p, q] : [q, p];
    const [base, other] = side === 0 ? [h, k] : [k, h];
    if (ca * base + cf * (other + w) + c === 0) return "상수항이 0";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value) || s.value === 0)
    return "값이 정해지지 않거나 0";
  if (s.r.some((x) => x === 0 || Math.abs(x) > 12))
    return "a 의 값이 0 이거나 큼";
  // 옮긴 원도 앞 차시의 원이 아니어야 한다
  for (const a of s.r) {
    const [H, K] = side === 0 ? [h + a, k + w] : [h + w, k + a];
    if (usedBefore(H, K, R)) return "옮긴 원이 앞 차시의 원";
  }
  // 직선이 처음 원의 중심을 지나거나 처음 원에 접하면 옮김이 필요 없다
  const d0 = p * h + q * k + c;
  if (d0 === 0 || d0 * d0 === R * (p * p + q * q))
    return "처음 원이 이미 조건을 만족";
  if (Math.abs(s.value) > 40) return "답이 큼";
  for (const [key, x] of s.slips)
    if (x === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = [w, h, k, R, p, q, c].map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    // 이등분은 r² 를 몇 개만(답이 r² 에 기대지 않는다) · 접함은 r²(p² + q²) 이 제곱수인 짝만
    const BISECT_R = [5, 6, 8, 10, 11, 12, 13, 15, 17, 19, 20, 23, 26, 29];
    for (const p of span(1, 3))
      for (const q of span(-3, 3)) {
        if (!q) continue;
        const n2 = p * p + q * q;
        const tangentR = span(2, 30).filter((R) => {
          const T = Math.round(Math.sqrt(R * n2));
          return T * T === R * n2;
        });
        // 접함은 r² 가 몇 안 되어 작은 중심이 앞 차시의 원에 다 걸린다 — 중심을 −5 ~ 5 로 넓힌다
        for (const form of [0, 1, 2, 3]) {
          const C = form === 0 ? span(-3, 3) : span(-5, 5);
          for (const R of form === 0 ? BISECT_R : tangentR)
            for (const side of [0, 1])
              for (const w of span(-3, 3))
                for (const h of C)
                  for (const k of C)
                    for (const c of span(-9, 9)) {
                      if (!w || !h || !k) continue;
                      const g: Args = [form, side, w, h, k, R, p, q, c];
                      if (!bad(...g)) list.push(g);
                    }
        }
      }
    const lane = (form: number, tag: string) =>
      pick(
        list.filter((g) => g[0] === form),
        `${KEY}:${tag}`,
        30,
      );
    // 이등분 넷 · 접함 넷(합 둘 · 곱 하나 · 양수 하나 — «양수»는 절반 아래)
    const lanes = [
      lane(0, "b"),
      lane(2, "t+"),
      lane(0, "b2"),
      lane(3, "t*"),
      lane(0, "b3"),
      lane(1, "tp"),
      lane(0, "b4"),
      lane(2, "t+2"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

function slotsOf(...g: Args): string[] {
  const [, side, w, h, k, R, p, q, c] = g;
  return [
    circleText(h, k, R),
    side === 0 ? "a" : String(w),
    side === 0 ? String(w) : "a",
    lineOf(p, q, c),
  ];
}

const HEAD =
  "원 $@$를 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 원";

export const circleLine = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "옮긴 원과 직선",
  ability: "reasoning",
  plan: "옮긴 원의 중심을 상수 a 로 나타내고 반지름의 길이는 그대로 둔다. 넓이의 이등분은 직선이 중심을 지나는 것, 접함은 중심과 직선 사이의 거리가 반지름의 길이와 같은 것으로 바꾼다.",
  why: "평행이동은 원의 크기를 바꾸지 않으므로 옮긴 원과 직선의 관계는 옮긴 중심과 처음 반지름만으로 정해진다.",
  concepts: [3],
  pre: [],
  bundle: "규칙",
  prompt: [
    `${HEAD}의 넓이가 직선 $@$에 의하여 이등분될 때, 상수 $a$의 값을 구하시오.`,
    `${HEAD}이 직선 $@$에 접할 때, 양수 $a$의 값을 구하시오.`,
    `${HEAD}이 직선 $@$에 접할 때, 모든 상수 $a$의 값의 합을 구하시오.`,
    `${HEAD}이 직선 $@$에 접할 때, 모든 상수 $a$의 값의 곱을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "중심 −3 ~ 3 · 접함은 −5 ~ 5(축 위가 아님) · r² 2 ~ 30(처음 원 · 옮긴 원 모두 앞 차시가 쓴 원은 뺀다) · 알려진 옮김 −3 ~ 3(0 아님) · 직선 px + qy + c = 0(1 ≤ p ≤ 3 · q ≠ 0 · 서로소 · (3, 4) 꼴 없음 · |c| ≤ 9) · 접함은 r²(p² + q²) 이 제곱수 · 처음 원이 이미 조건을 만족하면 뺀다 · a 는 0 이 아닌 정수",
    when: "중심의 부호를 바꿔 읽은 값 · 알려진 옮김을 빠뜨린 값 · 거꾸로 옮긴 값 · (접함) 지름으로 셈한 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 점과 직선 사이의 거리 · 원과 직선의 위치 관계",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      // 그림 전체를 옮기거나 뒤집어도 같은 것: r² · 계수의 절댓값 · 처음 중심과 직선의 어긋남 |ph + qk + c| · 알려진 옮김의 크기
      const [form, , w, h, k, R, p, q, c] = a;
      const [u, v] = [Math.abs(p), Math.abs(q)].sort((x, y) => x - y);
      const off = Math.abs(p * h + q * k + c);
      // 같은 처음 원을 두 번 쓰지 않는다
      return [
        `h2f18:cl:${form === 0 ? 0 : 1}|${R}|${u}|${v}|${off}|${Math.abs(w)}`,
        `h2f18:cl:o|${h}|${k}|${R}`,
        // 접함은 반지름마다 한 문항 — 같은 |…| = T 셈이 되풀이되지 않게
        ...(form > 0 ? [`h2f18:cl:t|${R}`] : []),
      ];
    },
    count: 8,
    audit(...a) {
      const got = byText(a[0], slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(옮김)을 빼면 알려진 옮김을 빠뜨린 값
    drop: (...a) => `$${solve(...a).slips[1]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, side, w, h, k, R, p, q, c] = g;
    const s = solve(...g);
    const fixed = side === 0 ? k + w : h + w;
    // 상수 쪽은 «a + 중심의 좌표»(중심의 좌표는 0 이 아니다)
    const aPlus = (v: number) => `a${v > 0 ? `+${v}` : v}`;
    const center =
      side === 0 ? `(${aPlus(h)}, ${fixed})` : `(${fixed}, ${aPlus(k)})`;
    const [ca, cf] = side === 0 ? [p, q] : [q, p];
    const [base] = side === 0 ? [h] : [k];
    const rest = ca * base + cf * fixed + c;
    // |−X| = |X| — 절댓값 안은 a 의 계수를 양수로 쓴다(이등분의 식은 그대로)
    const sg = form > 0 && ca < 0 ? -1 : 1;
    const lin = poly([
      [ca * sg, "a"],
      [rest * sg, ""],
    ]);
    const steps: string[] = [
      `원 $${circleText(h, k, R)}$의 중심은 $${pt(h, k)}$, 반지름의 길이는 $r=${rootText(R)}$이다. 옮긴 원의 중심은 $${center}$이고 반지름의 길이는 그대로 $${rootText(R)}$이다.`,
    ];
    if (form === 0)
      steps.push(
        `넓이가 이등분되려면 직선 $${lineOf(p, q, c)}$가 옮긴 원의 중심을 지나야 하므로 중심의 좌표를 넣으면 $${lin}=0$이다.`,
        `따라서 $a=${s.value}$이다.`,
      );
    else {
      const n2 = p * p + q * q;
      const T = Math.round(Math.sqrt(R * n2));
      const [r1, r2] = s.r as [number, number];
      steps.push(
        `접하려면 중심과 직선 $${lineOf(p, q, c)}$ 사이의 거리가 반지름의 길이와 같아야 하므로 $\\dfrac{|${lin}|}{\\sqrt{${n2}}}=${rootText(R)}$, 곧 $|${lin}|=${T}$이다.`,
        `$${lin}=${T}$ 또는 $${lin}=${-T}$에서 $a=${r1}$ 또는 $a=${r2}$이다.`,
        form === 1
          ? `이 가운데 양수는 $a=${s.value}$이다.`
          : form === 2
            ? `따라서 모든 $a$의 값의 합은 $${r1}+${r2 < 0 ? `(${r2})` : r2}=${s.value}$이다.`
            : `따라서 모든 $a$의 값의 곱은 $${r1}\\times ${r2 < 0 ? `(${r2})` : r2}=${s.value}$이다.`,
      );
    }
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
    // 반지름은 이등분의 답에 안 들어가도 해설이 쓰는 값이다 — 원을 바꾸면 사실이 바뀐다
    return res(
      num(got.answer),
      [eq("r", E(rootText(got.R)))],
      ...got.r.map((x) => [eq("a", x)]),
    );
  },
});

/** 인쇄된 원 · 옮김 · 직선으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const C = readEq(slots[0]!.trim());
  const side = slots[1] === "a" ? 0 : 1;
  const w = Number(side === 0 ? slots[2] : slots[1]);
  need(
    Number.isInteger(w) && slots[side === 0 ? 1 : 2] === "a",
    "옮김을 읽을 수 없습니다.",
  );
  const [p, q, c] = readLine(slots[3]!);
  const [ca, cf] = side === 0 ? [p, q] : [q, p];
  const [base, other] = side === 0 ? [C.h, C.k] : [C.k, C.h];
  const rest = ca * base + cf * (other + w) + c;
  let r: number[];
  if (form === 0) r = [-rest / ca];
  else {
    const T = Math.sqrt(C.r2 * (p * p + q * q));
    r = [(-T - rest) / ca, (T - rest) / ca].sort((x, y) => x - y);
  }
  const answer =
    form === 0
      ? r[0]!
      : form === 1
        ? Math.max(...r)
        : form === 2
          ? r[0]! + r[1]!
          : r[0]! * r[1]!;
  return { answer, r, R: C.r2 };
}
