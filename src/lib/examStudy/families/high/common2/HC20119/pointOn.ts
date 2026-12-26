/**
 * 19-2 대칭이동한 점이 도형 위에 있을 조건 (기본 · 객관식 · 그림 없음). 설계 §2 · 묶음 «점» · 총괄 HC20119 지시 3.
 *
 * 판단: 한 좌표가 상수 a 인 점을 x축 · y축 · 원점 · 직선 y = x 에 대하여 대칭이동한 점의 좌표를 쓰고, 그 점을 도형의 방정식에 대입해
 * a 를 구한다. 대칭이동한 점의 좌표는 a 또는 −a 와 주어진 수(부호가 바뀌거나 자리가 바뀐 것)다.
 * 갈래: 직선 위(a 가 하나) / 원 위(a 가 둘 — 물음은 «양수 a» 또는 «음수 a» 로 정한다. 한쪽만 구해도 맞는 물음이라 유형의 절반까지).
 * 원 위에서 «곱» · «합»은 묻지 않는다: a 의 부호만 바꾸는 대칭(점 (a, g) 의 y축 대칭 등)은 두 값의 곱을 바꾸지 않아 대칭을 잘못 고른 값이
 * 늘 정답과 같고, 두 값의 합은 a 가 놓인 자리의 중심 좌표만으로 정해져 다른 좌표를 잘못 옮겨도 같다(만들어 보니 원 위가 0 이었다).
 * 보기(끝까지 셈한 값): 대칭이동하지 않은 점을 대입 · 다른 대칭(축을 바꿈 · 원점 · y = x) · 맞바꾸며 부호까지 바꿈 ·
 * (원) 중심의 부호를 바꿔 읽음 — 앞에서부터 서로 다른 넷. 대칭이동하지 않은 점으로도 맞는 문항은 뺀다(지시 3).
 * 부호만 다른 짝이 보기에 하나뿐이고 그 짝에 정답이 들면 뺀다. «양수 a»에는 음수 보기가, «음수 a»에는 양수 보기가 나오지 않는다
 * (풀지 않고 지워지는 보기 — HC20118 첫 검토 2).
 * 같은 문항 열쇠: 점 · 도형을 함께 부호 뒤집기와 맞바꿈으로 지운 꼴(`pointsKey`) — `h2f19:on:…`.
 */
import { eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  about,
  circleText,
  gcd2,
  lineOf,
  par,
  pick,
  plusText,
  pointsKey,
  poly,
  pt,
  readEq,
  readLine,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "reflect-point-on";
/**
 * 갈래(0 직선 · 1 원) · 상수의 자리(0 x좌표 · 1 y좌표) · 묻는 것(직선 0 · 원 0 곱 · 1 양수) · 대칭(0 x축 · 1 y축 · 2 원점 · 3 y = x) ·
 * 다른 좌표 g · 도형(직선 px + qy + c = 0 의 p, q, c · 원의 중심 h, j 와 r²)
 */
type Args = [
  br: number,
  side: number,
  ask: number,
  k: number,
  g: number,
  f1: number,
  f2: number,
  f3: number,
];
const BRANCH = ["직선 위", "원 위"] as const;
/** a 의 일차식 c1·a + c0 (c1 은 0 · ±1) */
type Lin = [number, number];
type LP = [Lin, Lin];
const STILL = 4;
const ANTI = 5;

const start = (side: number, g: number): LP =>
  side === 0
    ? [
        [1, 0],
        [0, g],
      ]
    : [
        [0, g],
        [1, 0],
      ];
const neg = ([u, v]: Lin): Lin => [-u, -v];
/** 대칭 0 ~ 3 · 4 대칭이동하지 않음 · 5 두 좌표를 맞바꾸며 부호까지 바꿈 */
function mirror(k: number, [X, Y]: LP): LP {
  if (k === 0) return [X, neg(Y)];
  if (k === 1) return [neg(X), Y];
  if (k === 2) return [neg(X), neg(Y)];
  if (k === 3) return [Y, X];
  if (k === STILL) return [X, Y];
  return [neg(Y), neg(X)];
}
/** 좌표의 글: a · −a · 수 */
const linText = ([c1, c0]: Lin) =>
  c1 === 1 ? "a" : c1 === -1 ? "-a" : String(c0);
const pointOf = (P: LP) => `(${linText(P[0])}, ${linText(P[1])})`;

/** 대칭 mk 로 옮긴 점을 대입해 구한 a 의 값들(정수가 아니면 빈 목록 · 원은 작은 것부터) */
function roots(g: Args, mk: number, fig?: [number, number, number]): number[] {
  const [br, side, , , gg] = g;
  const [f1, f2, f3] = fig ?? [g[5], g[6], g[7]];
  const [X, Y] = mirror(mk, start(side, gg));
  if (br === 0) {
    const coefA = f1 * X[0] + f2 * Y[0];
    const cons = f1 * X[1] + f2 * Y[1] + f3;
    if (coefA === 0) return [];
    const a = -cons / coefA;
    return Number.isInteger(a) ? [a] : [];
  }
  const aOnX = X[0] !== 0;
  const [A, C] = aOnX ? [X, Y] : [Y, X];
  const [cA, cC] = aOnX ? [f1, f2] : [f2, f1];
  const w = f3 - (C[1] - cC) ** 2;
  if (w <= 0) return [];
  const s = Math.round(Math.sqrt(w));
  if (s * s !== w) return [];
  // A0·a − cA = ±s
  return [(cA - s) / A[0], (cA + s) / A[0]].sort((x, y) => x - y);
}

function askOf(br: number, ask: number, r: number[]): number {
  if (br === 0) return r.length === 1 ? r[0]! : NaN;
  if (r.length !== 2 || r.some((x) => x === 0)) return NaN;
  // 0 양수 · 1 음수 — 그 부호의 값이 하나일 때만
  const one = r.filter((x) => (ask === 0 ? x > 0 : x < 0));
  return one.length === 1 ? one[0]! : NaN;
}

function solve(...g: Args) {
  const [br, , ask, k, , f1, f2, f3] = g;
  const r = roots(g, k);
  const value = askOf(br, ask, r);
  const v = (mk: number) => askOf(br, ask, roots(g, mk));
  const slips: [string, number][] = [["still", v(STILL)]];
  for (const k2 of [0, 1, 2, 3])
    if (k2 !== k) slips.push([`mirror${k2}`, v(k2)]);
  slips.push(["anti", v(ANTI)]);
  if (br === 1 && r.length === 2)
    slips.push(["center", askOf(br, ask, roots(g, k, [-f1, -f2, f3]))]);
  return { r, value, slips };
}

/** 보기에 들 오답(앞에서부터 서로 다른 넷) */
function shown(...g: Args): [string, number][] {
  const s = solve(...g);
  const seen = new Set([s.value]);
  const out: [string, number][] = [];
  for (const [key, w] of s.slips) {
    if (!Number.isFinite(w) || seen.has(w)) continue;
    seen.add(w);
    out.push([key, w]);
    if (out.length === 4) break;
  }
  return out;
}

function bad(...g: Args): string | false {
  const [br, side, ask, k, gg, f1, f2, f3] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (side !== 0 && side !== 1) return "상수의 자리";
  if (br === 0 ? ask !== 0 : ask !== 0 && ask !== 1) return "묻는 것";
  if (k < 0 || k > 3) return "대칭";
  if (gg === 0) return "주어진 점이 축 위";
  if (br === 0) {
    if (f1 <= 0 || f2 === 0 || gcd2(f1, Math.abs(f2)) !== 1) return "직선의 꼴";
    if (f3 === 0) return "직선이 원점을 지남";
  } else {
    if (usedBefore(f1, f2, f3)) return "앞 차시의 원";
    const [X, Y] = mirror(k, start(side, gg));
    const aOnX = X[0] !== 0;
    const [A, C] = aOnX ? [X, Y] : [Y, X];
    const [cA, cC] = aOnX ? [f1, f2] : [f2, f1];
    if (C[1] === cC) return "0 을 더하는 식";
    if (cA === 0) return "(a)² 꼴";
    void A;
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value)) return "값이 정해지지 않음";
  if (s.value === 0) return "답이 0";
  if (Math.abs(s.value) > 30) return "답이 큼";
  if (s.r.some((x) => x === 0 || Math.abs(x) > 12))
    return "a 의 값이 0 이거나 큼";
  // 대칭이동하지 않은 점의 값이 있어야 하고 정답과 달라야 한다(지시 3)
  const still = s.slips[0]![1];
  if (!Number.isFinite(still)) return "대칭이동하지 않은 점의 값이 없음";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const w = shown(...g);
  if (w.length < 4) return "보기가 넷이 아님";
  if (w.some(([, x]) => Math.abs(x) > 40)) return "보기의 수가 큼";
  const vals = [s.value, ...w.map(([, x]) => x)];
  const pairs = vals.filter((x) => x > 0 && vals.includes(-x));
  if (pairs.length === 1 && pairs[0] === Math.abs(s.value))
    return "부호만 다른 짝이 정답 하나";
  const printed = [gg, f1, f2, f3].map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

/** r² 2 ~ 100 가운데 R − t² 가 양의 제곱수인 양의 정수 t 가 둘 이상인 것 */
const RADII = span(2, 100).filter(
  (R) =>
    span(1, 9).filter((t) => {
      const w = R - t * t;
      return w > 0 && Number.isInteger(Math.sqrt(w));
    }).length >= 2,
);

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const side of [0, 1])
      for (const gg of span(-6, 6))
        for (const k of [0, 1, 2, 3]) {
          if (!gg) continue;
          for (const p of span(1, 4))
            for (const q of span(-4, 4))
              for (const c of span(-9, 9)) {
                const g: Args = [0, side, 0, k, gg, p, q, c];
                if (!bad(...g)) list.push(g);
              }
          // 보기 넷이 모두 끝까지 셈해지려면(다른 대칭의 점도 원과 정수에서 만나야) r² 가 두 양의 제곱수의 합으로 두 가지 이상
          // 나와야 한다 — 그런 r² 만 돈다(중심 −5 ~ 5 · r² 65 이하에서는 원이 셋뿐이었다)
          for (const h of span(-7, 7))
            for (const j of span(-7, 7))
              for (const R of RADII)
                for (const ask of [0, 1]) {
                  const g: Args = [1, side, ask, k, gg, h, j, R];
                  if (!bad(...g)) list.push(g);
                }
        }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    // 직선 넷 · 원 넷(양수 둘 · 음수 둘) — 갈래마다 대칭 넷이 하나씩
    const at = (br: number, k: number, ask = 0) =>
      lane((g) => g[0] === br && g[3] === k && g[2] === ask, `${br}${k}${ask}`);
    const lanes = [
      at(0, 0),
      at(1, 3, 0),
      at(0, 2),
      at(1, 1, 1),
      at(0, 3),
      at(1, 2, 0),
      at(0, 1),
      at(1, 0, 1),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const pointText = (side: number, gg: number) =>
  side === 0 ? `(a, ${gg})` : `(${gg}, a)`;
const figText = (br: number, f1: number, f2: number, f3: number) =>
  br === 0 ? lineOf(f1, f2, f3) : circleText(f1, f2, f3);
function slotsOf(...g: Args): string[] {
  const [br, side, , , gg, f1, f2, f3] = g;
  return [pointText(side, gg), figText(br, f1, f2, f3)];
}
/** 발문의 꼴: 직선 0 ~ 3 · 원 양수 4 ~ 7 · 원 음수 8 ~ 11(대칭의 차례) */
const formOf = (br: number, ask: number, k: number) =>
  br === 0 ? k : 4 + ask * 4 + k;
const FORMS = [0, 1, 2]
  .flatMap((t) => [0, 1, 2, 3].map((k) => [t, k] as const))
  .map(([t, k]) => {
    const head = `점 $@$를 ${about(k)} 대칭이동한 점이`;
    return t === 0
      ? `${head} 직선 $@$ 위에 있을 때, 상수 $a$의 값은?`
      : t === 1
        ? `${head} 원 $@$ 위에 있을 때, 양수 $a$의 값은?`
        : `${head} 원 $@$ 위에 있을 때, 음수 $a$의 값은?`;
  });

export const pointOn = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "대칭이동한 점이 도형 위에 있을 조건",
  ability: "calculation",
  plan: "상수가 든 점을 먼저 대칭이동해 그 점의 좌표를 쓰고, 그 좌표를 도형의 방정식에 대입해 상수를 구한다.",
  why: "도형 위에 있는 것은 대칭이동한 점이다 — 처음 점을 대입하면 대칭이동하지 않은 점과 도형의 관계를 구하게 된다. 대칭의 종류마다 부호가 바뀌는 좌표와 맞바뀌는 자리가 다르다.",
  concepts: [1],
  pre: [],
  bundle: "점",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "점의 다른 좌표 −6 ~ 6(0 아님) · 대칭 넷 · 직선 px + qy + c = 0(1 ≤ p ≤ 4 · q ≠ 0 · 서로소 · c ≠ 0 · |c| ≤ 9) · 원은 중심 −7 ~ 7 · r² 2 ~ 100 가운데 두 양의 제곱수의 합으로 두 가지 이상 나오는 것(앞 차시가 쓴 원은 뺀다 · 0 을 더하는 식 · (a)² 꼴 없음) · a 의 값은 0 이 아닌 정수(절댓값 12 이하) · 답은 0 이 아니고 절댓값 30 이하",
    when: "대칭이동하지 않은 점의 값 · 다른 대칭의 값 · 맞바꾸며 부호까지 바꾼 값 · (원) 중심의 부호를 바꾼 값 가운데 서로 다른 넷이 정답과 다르고, 대칭이동하지 않은 점의 값이 있다.",
    branch: BRANCH.join(" / "),
    load: "점의 대칭이동 · 직선 · 원의 방정식에 대입",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, side, , k, gg, f1, f2, f3] = a;
      // 상수 a 의 자리는 0 으로 적는다(맞바꾸면 자리도 바뀐다)
      const P: [number, number] = side === 0 ? [0, gg] : [gg, 0];
      const keys = [`h2f19:on:${br}|${pointsKey(k, [P, [f1, f2]])}|${f3}`];
      // 같은 원은 한 번(점 · 대칭이 달라도 원이 같으면 풀이의 셈이 겹친다)
      if (br === 1) {
        const [u, v] = [Math.abs(f1), Math.abs(f2)].sort((x, y) => x - y);
        keys.push(`h2f19:onc:${u}|${v}|${f3}`);
      }
      return keys;
    },
    count: 8,
    audit(...a) {
      const got = byText(formOf(a[0], a[2], a[3]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(점을 대칭이동함)을 빼면 처음 점을 대입한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, side, ask, k, gg, f1, f2, f3] = g;
    const s = solve(...g);
    const P = pointText(side, gg);
    const Q = mirror(k, start(side, gg));
    const at = (mk: number) => pointOf(mirror(mk, start(side, gg)));
    const reason: Record<string, string> = {
      still: `대칭이동하기 전의 점 $${P}$를 그대로 대입하였다.`,
      mirror0: `${about(0)} 대칭이동한 점 $${at(0)}$를 대입하였다.`,
      mirror1: `${about(1)} 대칭이동한 점 $${at(1)}$를 대입하였다.`,
      mirror2: `${about(2)} 대칭이동한 점 $${at(2)}$를 대입하였다.`,
      mirror3: `${about(3)} 대칭이동한 점 $${at(3)}$를 대입하였다.`,
      anti: `두 좌표를 맞바꾸면서 부호까지 바꾸어 $${at(ANTI)}$를 대입하였다.`,
      center: `원의 중심을 $${pt(-f1, -f2)}$로 부호를 바꾸어 읽었다.`,
    };
    const wrong: Wrong[] = shown(...g).map(([key, w]) => [
      `$${w}$`,
      reason[key]!,
    ]);
    const steps: string[] = [
      `점 $${P}$를 ${about(k)} 대칭이동한 점은 $${pointOf(Q)}$이다.`,
    ];
    if (br === 0) {
      const [X, Y] = Q;
      const subst = poly([
        [f1 * X[0], "a"],
        [f1 * X[1], ""],
        [f2 * Y[0], "a"],
        [f2 * Y[1], ""],
        [f3, ""],
      ]);
      const coefA = f1 * X[0] + f2 * Y[0];
      const cons = f1 * X[1] + f2 * Y[1] + f3;
      steps.push(
        `이 점이 직선 $${lineOf(f1, f2, f3)}$ 위에 있으므로 $${subst}=0$이다.`,
        `정리하면 $${poly([
          [coefA, "a"],
          [cons, ""],
        ])}=0$이므로 $a=${s.value}$이다.`,
      );
    } else {
      const [X, Y] = Q;
      const aOnX = X[0] !== 0;
      const [A, C] = aOnX ? [X, Y] : [Y, X];
      const [cA, cC] = aOnX ? [f1, f2] : [f2, f1];
      const inner = plusText(linText(A), -cA);
      const u = C[1] - cC;
      const w = f3 - u * u;
      const sr = Math.round(Math.sqrt(w));
      const [r1, r2] = s.r as [number, number];
      const sqPart = `(${inner})^{2}`;
      const uPart = `${par(u)}^{2}`;
      steps.push(
        aOnX
          ? `이 점이 원 $${circleText(f1, f2, f3)}$ 위에 있으므로 $${sqPart}+${uPart}=${f3}$이다.`
          : `이 점이 원 $${circleText(f1, f2, f3)}$ 위에 있으므로 $${uPart}+${sqPart}=${f3}$이다.`,
        `$${sqPart}=${w}$에서 $${inner}=${sr}$ 또는 $${inner}=${-sr}$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
        `이 가운데 ${ask === 0 ? "양수" : "음수"}는 $a=${s.value}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, ask, k),
      slots: slotsOf(...g),
      answer: `$${s.value}$`,
      wrong,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return res(num(got.answer), ...got.roots.map((r) => [eq("a", r)]));
  },
});

/** 인쇄된 점 · 대칭(발문의 꼴) · 도형으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const P = slots[0]!.trim();
  const mx = /^\(a, (-?\d+)\)$/.exec(P);
  const my = /^\((-?\d+), a\)$/.exec(P);
  need(!!mx || !!my, "점을 읽을 수 없습니다.");
  const gg = Number((mx ?? my)![1]);
  const k = form % 4;
  const kind = Math.floor(form / 4);
  // 대칭이동한 점: 상수 쪽의 부호 sa 와 자리, 다른 쪽의 수
  const x0: [number, number] = mx ? [1, 0] : [0, gg];
  const y0: [number, number] = mx ? [0, gg] : [1, 0];
  const t = (q: [number, number], sgn: number): [number, number] => [
    sgn * q[0],
    sgn * q[1],
  ];
  const [X, Y] =
    k === 0
      ? [x0, t(y0, -1)]
      : k === 1
        ? [t(x0, -1), y0]
        : k === 2
          ? [t(x0, -1), t(y0, -1)]
          : [y0, x0];
  let roots: number[];
  if (kind === 0) {
    const [p, q, c] = readLine(slots[1]!);
    const ca = p * X[0] + q * Y[0];
    need(ca !== 0, "상수의 계수가 0 입니다.");
    roots = [-(p * X[1] + q * Y[1] + c) / ca];
  } else {
    const c = readEq(slots[1]!.trim());
    const onX = X[0] !== 0;
    const [A, C] = onX ? [X, Y] : [Y, X];
    const [ch, cf] = onX ? [c.h, c.k] : [c.k, c.h];
    const w = c.r2 - (C[1] - cf) ** 2;
    need(w > 0, "대칭이동한 점이 원 위에 올 수 없습니다.");
    const s = Math.sqrt(w);
    roots = [(ch - s) / A[0]!, (ch + s) / A[0]!].sort((u, v) => u - v);
  }
  const [r1, r2] = roots as [number, number];
  const answer =
    kind === 0 ? r1 : kind === 1 ? Math.max(r1, r2) : Math.min(r1, r2);
  return { answer, roots };
}
