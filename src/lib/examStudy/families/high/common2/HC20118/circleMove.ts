/**
 * 18-4 원의 평행이동 (기본 · 단답형 · 그림 없음). 설계 §2 · 묶음 «도형» · 총괄 HC20118 지시 4.
 *
 * 판단: 원을 평행이동하면 중심만 (m, n) 만큼 옮겨지고 반지름의 길이는 그대로다. 일반형으로 주면 먼저 완전제곱식으로 고쳐 중심과 반지름을
 * 읽은 뒤 옮긴다.
 * 갈래: 표준형(옮긴 원을 일반형 x² + y² + Ax + By + C = 0 으로 쓰고 A + B + C) / 일반형(완전제곱식으로 고친 뒤 옮긴 원을 (x − a)² + (y − b)² = c
 * 로 쓰고 abc — 합 a + b + c 는 m, n 을 맞바꿔도 같아 그 실수를 못 가린다). 반지름만 묻는 문항은 두지 않는다 — 답에 중심과 반지름이 함께 든다.
 * 핵심 실수(`test`): 옮기지 않음 · 거꾸로 옮김 · x 쪽만 · y 쪽만 · m, n 을 맞바꿈 · 중심의 부호를 바꿔 읽음 — 그 값이 정답과 같으면 뺀다.
 * 같은 문항 열쇠: 옮김과 중심을 함께 부호 · 맞바꿈으로 지운 꼴과 r² — `h2f18:cr:…`.
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  general,
  moveKey,
  moveText,
  par,
  pick,
  plusText,
  pt,
  readEq,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "translate-circle";
/** 갈래(0 표준형 · 1 일반형) · 옮김 (m, n) · 중심 (h, k) · r² */
type Args = [br: number, m: number, n: number, h: number, k: number, R: number];
const BRANCH = ["표준형", "일반형"] as const;

/** 중심 (h, k) 를 (dm, dn) 만큼 옮긴 원으로 셈한 답 */
function valueAt(
  br: number,
  h: number,
  k: number,
  R: number,
  dm: number,
  dn: number,
) {
  const [a, b] = [h + dm, k + dn];
  if (br === 0) {
    const [A, B, C] = general(a, b, R);
    return A + B + C;
  }
  return a * b * R;
}

function solve(...g: Args) {
  const [br, m, n, h, k, R] = g;
  const v = (dm: number, dn: number, sh = h, sk = k) =>
    valueAt(br, sh, sk, R, dm, dn);
  const value = v(m, n);
  const slips: [string, number][] = [
    ["still", v(0, 0)],
    ["reverse", v(-m, -n)],
    ["xOnly", v(m, 0)],
    ["yOnly", v(0, n)],
    ["swap", v(n, m)],
    ["center", v(m, n, -h, -k)],
  ];
  return { value, slips, a: h + m, b: k + n };
}

function bad(...g: Args): string | false {
  const [br, m, n, h, k, R] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (m === 0 || n === 0) return "한 성분이 0";
  if (h === 0 || k === 0) return "중심이 축 위(0 을 더하는 식)";
  const [a, b] = [h + m, k + n];
  if (a === 0 || b === 0) return "옮긴 중심이 축 위";
  if (Math.abs(a) > 6 || Math.abs(b) > 6) return "옮긴 중심이 멂";
  if (usedBefore(h, k, R) || usedBefore(a, b, R)) return "앞 차시의 원";
  if (br === 1 && general(h, k, R)[2] === 0) return "일반형의 상수항이 0";
  if (br === 0 && general(a, b, R)[2] === 0) return "옮긴 원의 상수항이 0";
  const s = solve(...g);
  if (s.value === 0) return "답이 0";
  if (Math.abs(s.value) > (br === 0 ? 40 : 120)) return "답이 큼";
  for (const [key, w] of s.slips)
    if (w === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = [m, n, h, k, R, ...general(h, k, R)].map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const br of [0, 1])
      for (const m of span(-4, 4))
        for (const n of span(-4, 4))
          for (const h of span(-4, 4))
            for (const k of span(-4, 4))
              for (const R of span(2, 30)) {
                const g: Args = [br, m, n, h, k, R];
                if (!bad(...g)) list.push(g);
              }
    const lane = (br: number, tag: string) =>
      pick(
        list.filter((g) => g[0] === br),
        `${KEY}:${tag}`,
        30,
      );
    const lanes = [lane(0, "s"), lane(1, "g")];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const generalText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
function slotsOf(...g: Args): string[] {
  const [br, m, n, h, k, R] = g;
  return [
    br === 0 ? circleText(h, k, R) : generalText(h, k, R),
    String(m),
    String(n),
  ];
}

const HEAD =
  "원 $@$를 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 원의 방정식이";

export const circleMove = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "원의 평행이동",
  ability: "calculation",
  plan: "원의 중심과 반지름의 길이를 읽고(일반형이면 완전제곱식으로 고쳐서), 중심만 옮기고 반지름의 길이는 그대로 둔 원의 방정식을 쓴다.",
  why: "평행이동은 도형의 모양과 크기를 바꾸지 않는다 — 원은 중심만 옮겨지고 반지름의 길이는 그대로다.",
  concepts: [2],
  pre: [],
  bundle: "도형",
  prompt: [
    `${HEAD} $x^{2}+y^{2}+Ax+By+C=0$일 때, 상수 $A$, $B$, $C$에 대하여 $A+B+C$의 값을 구하시오.`,
    `${HEAD} $(x-a)^{2}+(y-b)^{2}=c$일 때, 상수 $a$, $b$, $c$에 대하여 $abc$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain:
      "옮김 (m, n) 은 −4 ~ 4 이고 0 이 아니다 · 중심 −4 ~ 4 이고 축 위가 아니다 · 옮긴 중심은 축 위가 아니고 −6 ~ 6 · r² 2 ~ 30(처음 원 · 옮긴 원 모두 앞 차시가 쓴 원은 뺀다) · 답은 0 이 아니고 절댓값 40 이하",
    when: "옮기지 않은 값 · 거꾸로 옮긴 값 · x 쪽만 · y 쪽만 옮긴 값 · m, n 을 맞바꾼 값 · 중심의 부호를 바꿔 읽은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 원의 표준형과 일반형",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, m, n, h, k, R] = a;
      return [`h2f18:cr:${moveKey(m, n, [h, k])}|${R}`];
    },
    count: 8,
    audit(...a) {
      const got = byText(a[0], slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(옮김)을 빼면 처음 원으로 셈한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, m, n, h, k, R] = g;
    const s = solve(...g);
    const { a, b } = s;
    const steps: string[] = [];
    if (br === 1)
      steps.push(
        `$${generalText(h, k, R)}$를 완전제곱식으로 고치면 $${standard(h, k, R)}$이므로 중심은 $${pt(h, k)}$, 반지름의 길이는 $${rootText(R)}$이다.`,
      );
    else
      steps.push(
        `원 $${circleText(h, k, R)}$의 중심은 $${pt(h, k)}$, 반지름의 길이는 $${rootText(R)}$이다.`,
      );
    steps.push(
      `${moveText(m, n)} 평행이동하면 중심은 $(${plusText(h, m)}, ${plusText(k, n)})$, 곧 $${pt(a, b)}$로 옮겨지고 반지름의 길이는 그대로이므로 옮긴 원은 $${standard(a, b, R)}$이다.`,
    );
    if (br === 0) {
      const [A, B, C] = general(a, b, R);
      steps.push(
        `전개하여 정리하면 $${generalText(a, b, R)}$이므로 $A=${A}$, $B=${B}$, $C=${C}$이다.`,
        `따라서 $A+B+C=${s.value}$이다.`,
      );
    } else
      steps.push(
        `$a=${a}$, $b=${b}$, $c=${R}$이므로 $abc=${a}\\times ${par(b)}\\times ${R}=${s.value}$이다.`,
      );
    return scrub({
      branch: BRANCH[br]!,
      form: br,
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
    return form === 0
      ? res(
          num(got.answer),
          [eq("A", got.A)],
          [eq("B", got.B)],
          [eq("C", got.C)],
        )
      : res(
          num(got.answer),
          [eq("a", got.a)],
          [eq("b", got.b)],
          [eq("c", got.r2)],
        );
  },
});

/** 인쇄된 원 · 옮김으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const c = readEq(slots[0]!.trim());
  const [m, n] = [Number(slots[1]), Number(slots[2])];
  need(Number.isInteger(m) && Number.isInteger(n), "옮김을 읽을 수 없습니다.");
  const [a, b] = [c.h + m, c.k + n];
  const [A, B, C] = [-2 * a, -2 * b, a * a + b * b - c.r2];
  const answer = form === 0 ? A + B + C : a * b * c.r2;
  return { answer, A, B, C, a, b, r2: c.r2 };
}
