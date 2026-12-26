/**
 * 18-6 두 도형을 겹치게 하는 평행이동 (응용 · 단답형 · 그림 없음). 설계 §2 · 묶음 «규칙» · 총괄 HC20118 지시 6.
 *
 * 판단: 원은 반지름의 길이가 같을 때만 평행이동으로 겹치고, 그때 (m, n) 은 중심의 좌표의 차로 하나다. 직선 ax + by + c₁ = 0 을 (m, n) 만큼
 * 옮긴 직선은 ax + by + c₁ − am − bn = 0 이므로 나란한 직선 ax + by + c₂ = 0 과 겹칠 조건은 am + bn = c₁ − c₂ 하나뿐이다 — (m, n) 은 하나로
 * 정해지지 않는다(직선을 제 방향으로 옮기면 같은 직선). 그래서 직선 갈래는 한 방향으로만 옮기거나 am + bn 의 값을 묻는다(지시 6).
 * 갈래: 원 — 두 원의 중심으로 m + n(일반형으로 준 원은 완전제곱식으로 고친다) · 반지름이 같을 조건으로 상수 k 를 정해 k + m + n /
 * 직선 — x축의 방향으로만 · y축의 방향으로만 · am + bn. 겹칠 직선은 계수의 배수로 주기도 한다.
 * 핵심 실수(`test`): 거꾸로 옮김(부호) · 중심의 부호를 바꿔 읽음 · 배수로 준 직선을 나누지 않음 · 한 방향 갈래에서 다른 계수로 나눔 —
 * 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 원은 옮김과 r² · 직선은 계수와 상수항의 차 — `h2f18:ov:…`.
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  gcd2,
  general,
  lineOf,
  moveKey,
  par,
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

const KEY = "translate-overlap";
/**
 * 꼴(0 원 m + n · 1 원 k + m + n · 2 직선 x 만 · 3 직선 y 만 · 4 직선 am + bn) ·
 * 원: (h₁, k₁) · (h₂, k₂) · r² — 직선: a, b, c₁, c₂, 배수 t
 */
type Args = [
  form: number,
  u1: number,
  u2: number,
  u3: number,
  u4: number,
  u5: number,
];
const BRANCH = ["원", "직선"] as const;

function solve(...g: Args) {
  const [form, u1, u2, u3, u4, u5] = g;
  if (form < 2) {
    const [h1, k1, h2, k2, R] = [u1, u2, u3, u4, u5];
    const [m, n] = [h2 - h1, k2 - k1];
    const K = h2 * h2 + k2 * k2 - R;
    const value = form === 0 ? m + n : K + m + n;
    // 거꾸로(처음 중심에서 뺌) · 일반형의 중심 부호를 바꿔 읽음
    const slips: [string, number][] = [
      ["reverse", form === 0 ? -(m + n) : K - m - n],
      [
        "center",
        form === 0 ? -h2 - h1 + (-k2 - k1) : K + (-h2 - h1) + (-k2 - k1),
      ],
    ];
    if (form === 1) slips.push(["radius", m + n]);
    return { value, slips, m, n, K };
  }
  const [a, b, c1, c2, t] = [u1, u2, u3, u4, u5];
  const d = c1 - c2;
  const by = (v: number, w: number) => (v % w === 0 ? v / w : NaN);
  const value = form === 2 ? by(d, a) : form === 3 ? by(d, b) : d;
  const d2 = c1 - c2 * t;
  const slips: [string, number][] = [
    ["reverse", -value],
    ["noDivide", form === 2 ? by(d2, a) : form === 3 ? by(d2, b) : d2],
    ["other", form === 2 ? by(d, b) : form === 3 ? by(d, a) : NaN],
  ];
  return { value, slips, m: 0, n: 0, K: 0 };
}

function bad(...g: Args): string | false {
  const [form, u1, u2, u3, u4, u5] = g;
  if (form < 0 || form > 4) return "꼴";
  if (form < 2) {
    const [h1, k1, h2, k2, R] = [u1, u2, u3, u4, u5];
    if (h1 === h2 || k1 === k2) return "한 성분이 0";
    if (!h1 || !k1 || !h2 || !k2) return "중심이 축 위";
    if (usedBefore(h1, k1, R) || usedBefore(h2, k2, R)) return "앞 차시의 원";
    if (general(h2, k2, R)[2] === 0) return "일반형의 상수항이 0";
  } else {
    const [a, b, c1, c2, t] = [u1, u2, u3, u4, u5];
    if (a <= 0 || b === 0 || gcd2(a, Math.abs(b)) !== 1) return "직선의 꼴";
    if (c1 === c2) return "같은 직선";
    if (![1, 2, -1].includes(t)) return "배수";
    if (Math.abs(c2 * t) > 18) return "상수항이 큼";
    if (form === 4 && t === 1 && Math.abs(a) === 1 && Math.abs(b) === 1)
      return "계수가 모두 1";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value) || s.value === 0)
    return "답이 정수가 아니거나 0";
  if (Math.abs(s.value) > 30) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (
    form < 2
      ? [u1, u2, u5, ...general(u3, u4, u5).slice(0, form === 0 ? 3 : 2)]
      : [u1, u2, u3, u1 * u5, u2 * u5, u4 * u5]
  ).map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const form of [0, 1])
      for (const h1 of span(-4, 4))
        for (const k1 of span(-4, 4))
          for (const h2 of span(-4, 4))
            for (const k2 of span(-4, 4))
              for (const R of span(2, 30)) {
                const g: Args = [form, h1, k1, h2, k2, R];
                if (!bad(...g)) list.push(g);
              }
    for (const form of [2, 3, 4])
      for (const a of span(1, 4))
        for (const b of span(-4, 4))
          for (const c1 of span(-9, 9))
            for (const c2 of span(-9, 9))
              for (const t of [1, 2, -1]) {
                const g: Args = [form, a, b, c1, c2, t];
                if (!bad(...g)) list.push(g);
              }
    const lane = (form: number, tag: string, t?: number) =>
      pick(
        list.filter((g) => g[0] === form && (t === undefined || g[5] === t)),
        `${KEY}:${tag}`,
        30,
      );
    // 원 넷(m + n 둘 · 반지름이 같을 조건 둘) · 직선 넷(x 만 · y 만 · am + bn 둘 — 배수로 준 직선을 섞는다)
    const lanes = [
      lane(0, "c0"),
      lane(4, "l4", 2),
      lane(1, "c1"),
      lane(2, "l2"),
      lane(0, "c0b"),
      lane(4, "l4b", 1),
      lane(1, "c1b"),
      lane(3, "l3"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const generalText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const kCircle = (h: number, k: number) =>
  `x^{2}+y^{2}${tail(-2 * h, -2 * k, 0)}+k=0`;
/** 직선 a·t x + b·t y + c₂·t = 0 */
const scaled = (a: number, b: number, c: number, t: number) =>
  lineOf(a * t, b * t, c * t);
const amText = (a: number, b: number) =>
  poly([
    [a, "m"],
    [b, "n"],
  ]);

function slotsOf(...g: Args): string[] {
  const [form, u1, u2, u3, u4, u5] = g;
  if (form === 0) return [circleText(u1, u2, u5), generalText(u3, u4, u5)];
  if (form === 1) return [circleText(u1, u2, u5), kCircle(u3, u4)];
  const L1 = lineOf(u1, u2, u3);
  const L2 = scaled(u1, u2, u4, u5);
  return form === 4 ? [L1, L2, amText(u1, u2)] : [L1, L2];
}

const MOVE = "$x$축의 방향으로 $m$만큼, $y$축의 방향으로 $n$만큼 평행이동하면";
/** −c·v 의 글(계수 ±1 은 부호만) */
const lead = (c: number, v: string) =>
  c === 1 ? `+${v}` : c === -1 ? `-${v}` : c > 0 ? `+${c}${v}` : `${c}${v}`;

export const overlapMove = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 도형을 겹치게 하는 평행이동",
  ability: "reasoning",
  plan: "원은 반지름의 길이가 같은지 보고 중심의 좌표의 차로 옮김을 정한다. 직선은 옮긴 식의 상수항이 겹칠 직선의 상수항과 같아지는 조건 am + bn = c₁ − c₂ 를 세운다.",
  why: "평행이동은 크기를 바꾸지 않으므로 원은 반지름이 같아야 겹치고 중심이 중심으로 옮겨진다. 직선은 제 방향으로 옮겨도 같은 직선이라 옮김이 하나로 정해지지 않는다.",
  concepts: [2],
  pre: [],
  bundle: "규칙",
  prompt: [
    `원 $@$를 ${MOVE} 원 $@$와 겹칠 때, $m+n$의 값을 구하시오.`,
    `원 $@$를 ${MOVE} 원 $@$와 겹칠 때, 상수 $k$에 대하여 $k+m+n$의 값을 구하시오.`,
    `직선 $@$를 $x$축의 방향으로만 $m$만큼 평행이동하면 직선 $@$와 겹칠 때, $m$의 값을 구하시오.`,
    `직선 $@$를 $y$축의 방향으로만 $n$만큼 평행이동하면 직선 $@$와 겹칠 때, $n$의 값을 구하시오.`,
    `직선 $@$를 ${MOVE} 직선 $@$와 겹칠 때, $@$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "원: 두 중심 −4 ~ 4(축 위가 아니고 x · y 좌표가 모두 다르다) · r² 2 ~ 30(앞 차시가 쓴 원은 뺀다) / 직선: ax + by + c = 0(1 ≤ a ≤ 4 · b ≠ 0 · 서로소 · |c| ≤ 9) · 겹칠 직선은 1 · 2 · −1 배로 쓴다 · 답은 0 이 아닌 정수(절댓값 30 이하)",
    when: "거꾸로 옮긴 값 · 중심의 부호를 바꿔 읽은 값 · (반지름 조건) k 를 빼고 셈한 값 · 배수로 준 직선을 나누지 않은 값 · 한 방향 갈래에서 다른 계수로 나눈 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 원의 중심과 반지름 · 나란한 직선",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [form, u1, u2, u3, u4, u5] = a;
      if (form < 2) return [`h2f18:ov:c|${moveKey(u3 - u1, u4 - u2)}|${u5}`];
      const [p, q] = [Math.abs(u1), Math.abs(u2)].sort((x, y) => x - y);
      return [`h2f18:ov:l|${p}|${q}|${Math.abs(u3 - u4)}`];
    },
    count: 8,
    audit(...a) {
      const got = byText(a[0], slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(겹침 조건)을 빼면 거꾸로 옮긴 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, u1, u2, u3, u4, u5] = g;
    const s = solve(...g);
    const steps: string[] = [];
    if (form < 2) {
      const [h1, k1, h2, k2, R] = [u1, u2, u3, u4, u5];
      steps.push(
        `원 $${circleText(h1, k1, R)}$의 중심은 $${pt(h1, k1)}$, 반지름의 길이는 $${rootText(R)}$이다.`,
      );
      if (form === 0)
        steps.push(
          `$${generalText(h2, k2, R)}$를 완전제곱식으로 고치면 $${standard(h2, k2, R)}$이므로 중심은 $${pt(h2, k2)}$, 반지름의 길이는 $${rootText(R)}$이다. 두 원의 반지름의 길이가 같으므로 평행이동으로 겹칠 수 있다.`,
        );
      else
        steps.push(
          `$${kCircle(h2, k2)}$를 고치면 $${standard(h2, k2, 1).replace(/=1$/, "")}=${h2 * h2 + k2 * k2}-k$이므로 중심은 $${pt(h2, k2)}$이다. 평행이동은 반지름의 길이를 바꾸지 않으므로 $${h2 * h2 + k2 * k2}-k=${R}$, 곧 $k=${s.K}$이다.`,
        );
      steps.push(
        `중심 $${pt(h1, k1)}$이 $${pt(h2, k2)}$로 옮겨져야 하므로 $m=${h2}-${par(h1)}=${s.m}$, $n=${k2}-${par(k1)}=${s.n}$이다.`,
        form === 0
          ? `따라서 $m+n=${s.value}$이다.`
          : `따라서 $k+m+n=${s.K}+${par(s.m)}+${par(s.n)}=${s.value}$이다.`,
      );
    } else {
      const [a, b, c1, c2, t] = [u1, u2, u3, u4, u5];
      const d = c1 - c2;
      const ax = poly([
        [a, "x"],
        [b, "y"],
      ]);
      steps.push(
        `직선 $${lineOf(a, b, c1)}$를 $x$축의 방향으로 $m$만큼, $y$축의 방향으로 $n$만큼 옮긴 직선은 $${ax}${c1 > 0 ? `+${c1}` : c1}${lead(-a, "m")}${lead(-b, "n")}=0$이다.`,
      );
      if (t !== 1)
        steps.push(
          `직선 $${scaled(a, b, c2, t)}$의 양변을 $${t}$로 나누면 $${lineOf(a, b, c2)}$이다.`,
        );
      steps.push(
        `$x$, $y$의 계수가 같으므로 상수항이 같으면 겹친다. $${c1}${lead(-a, "m")}${lead(-b, "n")}=${c2}$, 곧 $${amText(a, b)}=${d}$이다. 이 식을 만족하는 $(m, n)$은 하나로 정해지지 않는다. 직선을 그 직선 방향으로 옮기면 같은 직선이 되기 때문이다.`,
      );
      if (form === 2)
        steps.push(
          a === 1
            ? `$x$축의 방향으로만 옮기므로 $n=0$이고 $m=${s.value}$이다.`
            : `$x$축의 방향으로만 옮기므로 $n=0$이고 $${a}m=${d}$에서 $m=${s.value}$이다.`,
        );
      else if (form === 3)
        steps.push(
          Math.abs(b) === 1
            ? `$y$축의 방향으로만 옮기므로 $m=0$이고 $${b === 1 ? "n" : "-n"}=${d}$에서 $n=${s.value}$이다.`
            : `$y$축의 방향으로만 옮기므로 $m=0$이고 $${b}n=${d}$에서 $n=${s.value}$이다.`,
        );
      else
        steps.push(
          `그러나 $${amText(a, b)}$의 값은 하나로 정해지고, 그 값은 $${s.value}$이다.`,
        );
    }
    return scrub({
      branch: BRANCH[form < 2 ? 0 : 1]!,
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
    return form < 2
      ? res(num(got.answer), [eq("m", got.m)], [eq("n", got.n)])
      : res(num(got.answer));
  },
});

/** 인쇄된 도형으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  if (form < 2) {
    const c1 = readEq(slots[0]!.trim());
    let h2: number,
      k2: number,
      K = 0;
    if (form === 0) {
      const c2 = readEq(slots[1]!.trim());
      need(c1.r2 === c2.r2, "반지름의 길이가 다릅니다.");
      [h2, k2] = [c2.h, c2.k];
    } else {
      const [lhs, rhs, ...rest] = slots[1]!.trim().split("=");
      need(!rest.length && lhs!.endsWith("+k"), "원을 읽을 수 없습니다.");
      const c2 = readEq(`${lhs!.slice(0, -2)}=${rhs}`);
      [h2, k2] = [c2.h, c2.k];
      // x² + y² + Ax + By + C + k = 0 의 반지름의 제곱 h² + k² − C − k 가 처음 원의 r² 와 같다
      K = c2.r2 - c1.r2;
    }
    const [m, n] = [h2 - c1.h, k2 - c1.k];
    return { answer: (form === 0 ? 0 : K) + m + n, m, n };
  }
  const [a1, b1, c1] = readLine(slots[0]!);
  const [a2, b2, c2] = readLine(slots[1]!);
  need(a2 % a1 === 0 && a2 / a1 === b2 / b1, "나란한 직선이 아닙니다.");
  const t = a2 / a1;
  need(c2 % t === 0, "상수항을 나눌 수 없습니다.");
  const d = c1 - c2 / t;
  let answer: number;
  if (form === 2) answer = d / a1;
  else if (form === 3) answer = d / b1;
  else {
    const [p, q] = [/(-?\d*)m/.exec(slots[2]!), /([+-]\d*)n/.exec(slots[2]!)];
    need(!!p && !!q, "물음의 식을 읽을 수 없습니다.");
    const co = (s: string) =>
      s === "" || s === "+" ? 1 : s === "-" ? -1 : Number(s);
    need(co(p![1]!) === a1 && co(q![1]!) === b1, "물음의 계수가 다릅니다.");
    answer = d;
  }
  return { answer, m: 0, n: 0 };
}
