/**
 * 18-9 도형의 평행이동(과정) (기본 · 서술형 · 그림 없음). 설계 §2 · 묶음 «도형» · 총괄 HC20118 지시 8.
 *
 * 판단: 옮긴 도형 위의 점 (x, y) 는 처음 도형 위의 점을 (m, n) 만큼 옮긴 것이므로 옮기기 전의 점은 (x − m, y − n) 이고, 그 점이 처음
 * 도형 위에 있다 — 그래서 처음 식의 x, y 대신 x − m, y − n 을 넣은 식이 옮긴 도형의 방정식이다. 발문이 이 까닭을 쓰라고 한다.
 * 갈래: 원(일반형으로 주고 옮긴 원의 일반형 계수의 합) / 직선(옮긴 직선의 y절편). 셋씩.
 * 채점(지시 8): 기준 1 의 만점은 «옮긴 도형 위의 점 (x, y) 에 대하여 옮기기 전의 점이 (x − m, y − n) 이고, 그 점이 처음 도형 위에 있다» —
 * 결론(넣는다)만 쓴 답은 부분 점수. 중심을 옮긴 풀이(원) · 두 점을 옮긴 풀이(직선)는 기준 1 에서 부분 점수, 기준 2 는 식이 맞으면 점수.
 * 흔한 오류는 그 문항의 수로 실제로 나오는 값만(거꾸로 옮긴 식 · 상수항을 그대로 둔 식 · y 쪽을 빠뜨린 식 — 정답과 같으면 뺀다).
 * 같은 문항 열쇠: 원은 18-4 와 같은 `h2f18:cr:…` · 직선은 `h2f18:lw:…`.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  gcd2,
  general,
  lineOf,
  minusText,
  moveKey,
  par,
  pick,
  plusText,
  pt,
  readEq,
  poly,
  readLine,
  rootText,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "translate-written";
/** 갈래(0 원 · 1 직선) · 원: h, k, r² / 직선: a, b, c · 옮김 (m, n) */
type Args = [
  br: number,
  u1: number,
  u2: number,
  u3: number,
  m: number,
  n: number,
];
const BRANCH = ["원", "직선"] as const;

function solve(...g: Args) {
  const [br, u1, u2, u3, m, n] = g;
  if (br === 0) {
    const [h, k, R] = [u1, u2, u3];
    const [A, B, C] = general(h + m, k + n, R);
    const [rA, rB, rC] = general(h - m, k - n, R);
    const C0 = general(h, k, R)[2];
    return {
      value: A + B + C,
      coefs: [A, B, C],
      slips: [
        ["reverse", rA + rB + rC],
        ["constant", A + B + C0],
      ] as [string, number][],
    };
  }
  const [a, b, c] = [u1, u2, u3];
  const c2 = c - a * m - b * n;
  const yi = -c2 / b;
  return {
    value: yi,
    coefs: [a, b, c2],
    slips: [
      ["reverse", -(c + a * m + b * n) / b],
      ["xOnly", -(c - a * m) / b],
      ["still", -c / b],
    ] as [string, number][],
  };
}

function bad(...g: Args): string | false {
  const [br, u1, u2, u3, m, n] = g;
  if (m === 0 || n === 0) return "한 방향 옮김";
  if (br === 0) {
    const [h, k, R] = [u1, u2, u3];
    if (!h || !k || !(h + m) || !(k + n)) return "중심이 축 위";
    if (usedBefore(h, k, R) || usedBefore(h + m, k + n, R))
      return "앞 차시의 원";
    if (general(h, k, R)[2] === 0 || general(h + m, k + n, R)[2] === 0)
      return "일반형의 상수항이 0";
  } else {
    const [a, b, c] = [u1, u2, u3];
    if (a <= 0 || b === 0 || gcd2(a, Math.abs(b)) !== 1) return "직선의 꼴";
    if (a * a + b * b === 25) return "계수 (3, 4)";
    if (c === 0 || a * m + b * n === 0)
      return "옮겨도 같은 직선이거나 원점을 지남";
    if (c - a * m - b * n === 0) return "옮긴 직선이 원점을 지남";
  }
  const s = solve(...g);
  if (!Number.isInteger(s.value) || s.value === 0)
    return "답이 정수가 아니거나 0";
  if (Math.abs(s.value) > 40) return "답이 큼";
  for (const [key, x] of s.slips)
    if (x === s.value) return `실수(${key})의 값이 정답과 같다`;
  const printed = (
    br === 0 ? [...general(u1, u2, u3), m, n] : [u1, u2, u3, m, n]
  ).map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const h of span(-4, 4))
      for (const k of span(-4, 4))
        for (const R of span(2, 30))
          for (const m of span(-3, 3))
            for (const n of span(-3, 3)) {
              const g: Args = [0, h, k, R, m, n];
              if (!bad(...g)) list.push(g);
            }
    for (const a of span(1, 3))
      for (const b of span(-3, 3))
        for (const c of span(-9, 9))
          for (const m of span(-3, 3))
            for (const n of span(-3, 3)) {
              const g: Args = [1, a, b, c, m, n];
              if (!bad(...g)) list.push(g);
            }
    const lane = (br: number, tag: string) =>
      pick(
        list.filter((g) => g[0] === br),
        `${KEY}:${tag}`,
        30,
      );
    const lanes = [lane(0, "c"), lane(1, "l"), lane(0, "c2"), lane(1, "l2")];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const generalText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
/** 계수 × (안) 의 글(앞에 붙는 부호 포함 · 계수 0 이면 빈 글) */
function times(c: number, inner: string, first = false) {
  if (c === 0) return "";
  const sign = c < 0 ? "-" : first ? "" : "+";
  const abs = Math.abs(c);
  return `${sign}${abs === 1 ? "" : abs}(${inner})`;
}
const constText = (c: number) => (c === 0 ? "" : c > 0 ? `+${c}` : `${c}`);

function slotsOf(...g: Args): string[] {
  const [br, u1, u2, u3, m, n] = g;
  const shape = br === 0 ? generalText(u1, u2, u3) : lineOf(u1, u2, u3);
  return [shape, String(m), String(n)];
}

export const moveWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "도형의 평행이동(과정)",
  ability: "reasoning",
  plan: "옮긴 도형 위의 점 (x, y) 를 옮기기 전으로 되돌린 점 (x − m, y − n) 이 처음 도형 위에 있다는 것으로 처음 식의 x, y 대신 x − m, y − n 을 넣는 까닭을 밝히고, 정리하여 묻는 값을 구한다.",
  why: "평행이동한 도형의 방정식은 «옮긴 도형 위의 점이 무엇을 만족하는가»에서 나온다. 결론만 외우면 x − m 과 x + m 을 헷갈린다.",
  concepts: [2],
  pre: [],
  bundle: "도형",
  prompt: [
    "원 $@$를 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 원의 방정식이 $x^{2}+y^{2}+ax+by+c=0$일 때, 처음 원의 방정식의 $x$, $y$ 대신 무엇을 넣으면 되는지와 그 까닭을 밝혀 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하는 과정을 서술하시오.",
    "직선 $@$를 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 직선의 $y$절편을, 처음 직선의 방정식의 $x$, $y$ 대신 무엇을 넣으면 되는지와 그 까닭을 밝혀 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "원: 일반형으로 주고 처음 · 옮긴 원의 중심은 축 위가 아니다(중심 −4 ~ 4 · r² 2 ~ 30 · 앞 차시가 쓴 원은 뺀다 · 일반형의 상수항은 0 이 아니다) / 직선: ax + by + c = 0(1 ≤ a ≤ 3 · b ≠ 0 · 서로소 · (3, 4) 꼴 없음 · c ≠ 0 · 옮긴 직선이 원점을 지나지 않는다) · 옮김 −3 ~ 3(두 성분 모두 0 이 아님) · 답은 0 이 아닌 정수(절댓값 40 이하)",
    when: "거꾸로 옮긴 값 · (원) 상수항을 그대로 둔 값 · (직선) y 쪽을 빠뜨린 값 · 옮기지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "도형의 평행이동 · 원의 방정식의 일반형 · 직선의 y절편",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, u1, u2, u3, m, n] = a;
      return br === 0
        ? [`h2f18:cr:${moveKey(m, n, [u1, u2])}|${u3}`]
        : [`h2f18:lw:${moveKey(m, n, [u1, u2])}|${Math.abs(u3)}`];
    },
    count: 6,
    audit(...a) {
      const got = byText(a[0], slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(넣는 까닭)을 빼면 거꾸로 옮긴 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, u1, u2, u3, m, n] = g;
    const s = solve(...g);
    const xs = minusText("x", m);
    const ys = minusText("y", n);
    const [xr, yr] = [plusText("x", m), plusText("y", n)];
    const name = br === 0 ? "원" : "직선";
    const reason = `옮긴 ${name} 위의 점을 $(x, y)$라 하면 이 점은 처음 ${name} 위의 점을 $x$축의 방향으로 $${m}$만큼, $y$축의 방향으로 $${n}$만큼 옮긴 것이므로 옮기기 전의 점은 $(${xs}, ${ys})$이고, 그 점이 처음 ${name} 위에 있다.`;
    // 첫 검토: 다른 풀이의 점수 — 처음 도형 위의 점 (x′, y′) 로 둔 풀이는 만점, 중심이나 두 점을 옮긴 풀이는 까닭까지면 만점 · 식만이면 1점
    const altScore = (how: string) =>
      `처음 ${name} 위의 점을 $(x', y')$, 옮긴 점을 $(x, y)$라 하고 $x'=${xs}$, $y'=${ys}$를 처음 식에 넣은 풀이는 만점이다. ${how} 구한 풀이는, 얻은 식이 $x$ 대신 $${xs}$, $y$ 대신 $${ys}$를 넣은 식과 같다는 것과 그 까닭까지 밝히면 만점, 식만 구하면 $1$점이다. 다음 기준은 식이 맞으면 점수를 준다.`;
    const partial = `$x$ 대신 $${xs}$, $y$ 대신 $${ys}$를 넣는다는 것만 쓰고 옮기기 전의 점이 처음 ${name} 위에 있다는 까닭을 쓰지 않았다.`;
    let c1: (string | undefined | { evidence: string })[];
    let c2: typeof c1;
    let last: string;
    let check: string;
    if (br === 0) {
      const [h, k, R] = [u1, u2, u3];
      const [A0, B0, C0] = general(h, k, R);
      const [a, b, c] = s.coefs as [number, number, number];
      const subbed = `${subLeft(0, [A0, B0, C0], m, n)}=0`;
      c1 = [
        `${reason} 따라서 처음 원의 방정식의 $x$ 대신 $${xs}$, $y$ 대신 $${ys}$를 넣은 $${subbed}$이 옮긴 원의 방정식이다.`,
        partial,
        altScore(
          `중심 $${pt(h, k)}$을 $${pt(h + m, k + n)}$으로 옮기고 반지름의 길이가 그대로임을 써서`,
        ),
        `$x$ 대신 $${xr}$, $y$ 대신 $${yr}$를 넣어 거꾸로 옮겨 중심이 $${pt(h - m, k - n)}$인 원을 얻었다.`,
        undefined,
        { evidence: "넣는 식과 그 까닭" },
      ];
      c2 = [
        `전개하여 정리하면 $x^{2}+y^{2}${tail(a, b, c)}=0$이므로 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
        `넣은 식은 바르게 세웠으나 전개하며 계수를 잘못 구하였다. 앞 기준의 식이 틀려도 그 식으로 바르게 정리했으면 다시 깎지 않는다.`,
        `중심 $${pt(h + m, k + n)}$과 반지름의 길이 $${rootText(R)}$로 $${standard(h + m, k + n, R)}$을 세워 전개해도 된다.`,
        `상수항을 처음 식의 $${C0}$ 그대로 두었다.`,
        undefined,
        { evidence: "옮긴 원의 계수" },
      ];
      check = `확인하면 이 원의 중심은 $${pt(h + m, k + n)}$으로 처음 중심 $${pt(h, k)}$을 옮긴 점이고, 반지름의 길이는 그대로 $${rootText(R)}$이다.`;
      last = `따라서 $a+b+c=${a}+${par(b)}+${par(c)}=${s.value}$이다.`;
    } else {
      const [a0, b0, c0] = [u1, u2, u3];
      const [, , c] = s.coefs as [number, number, number];
      const subbed = `${subLeft(1, [a0, b0, c0], m, n)}=0`;
      c1 = [
        `${reason} 따라서 처음 직선의 방정식의 $x$ 대신 $${xs}$, $y$ 대신 $${ys}$를 넣은 $${subbed}$이 옮긴 직선의 방정식이다.`,
        partial,
        altScore("처음 직선 위의 두 점을 옮겨"),
        `$x$ 대신 $${xr}$, $y$ 대신 $${yr}$를 넣어 거꾸로 옮겨 $${lineOf(a0, b0, c0 + a0 * m + b0 * n)}$을 얻었다.`,
        undefined,
        { evidence: "넣는 식과 그 까닭" },
      ];
      c2 = [
        `정리하면 옮긴 직선은 $${lineOf(a0, b0, c)}$이고, $x=0$을 넣으면 $y=${s.value}$이다.`,
        `넣은 식은 바르게 세웠으나 정리하며 상수항 또는 $y$절편을 잘못 구하였다. 앞 기준의 식이 틀려도 그 식으로 바르게 정리했으면 다시 깎지 않는다.`,
        `기울기는 그대로이므로 처음 직선 위의 한 점을 옮긴 점을 지나고 기울기가 같은 직선으로 구해도 된다.`,
        expandSlip(b0, n, lineOf(a0, b0, c0 - a0 * m + b0 * n)),
        undefined,
        { evidence: "옮긴 직선과 y절편" },
      ];
      check = `식을 정리해도 $x$, $y$의 계수는 그대로이고 상수항만 바뀌므로 옮긴 직선의 기울기는 처음 직선과 같다.`;
      last = `따라서 옮긴 직선의 $y$절편은 $${s.value}$이다.`;
    }
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      slots: slotsOf(...g),
      answer: `$${s.value}$`,
      steps: [
        `옮긴 ${name} 위의 점이 처음 ${name}의 어느 점에서 왔는지로 식을 세운다.`,
        c1 as never,
        c2 as never,
        check,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    // 기준 1: 넣은 식(옮긴 도형의 방정식) · 기준 2: 정리한 계수 또는 y절편
    return form === 0
      ? res(
          num(got.answer),
          [E(got.subbed)],
          [
            eq("a", got.coefs[0]!),
            eq("b", got.coefs[1]!),
            eq("c", got.coefs[2]!),
          ],
        )
      : res(num(got.answer), [E(got.subbed)], [eq("y", got.answer)]);
  },
});

/**
 * 직선 기준 2 의 흔한 오류(첫 검토): b(y − n) 을 풀 때 상수의 부호를 잘못 써 얻은 직선.
 * b = 1 이면 «(y − n) 의 −n 을 +n 으로», 아니면 «b(y − n) 을 by + bn 으로».
 */
function expandSlip(b: number, n: number, wrongLine: string) {
  const ys = minusText("y", n);
  if (b === 1)
    return `$(${ys})$의 $${-n > 0 ? "+" : ""}${-n}$을 $${n > 0 ? "+" : ""}${n}$로 써서 $${wrongLine}$을 얻었다.`;
  const coef = b === -1 ? "-" : String(b);
  const wrong = poly([
    [b, "y"],
    [b * n, ""],
  ]);
  return `$${coef}(${ys})$를 $${wrong}$로 풀어 $${wrongLine}$을 얻었다.`;
}

/** 처음 식에 x − m, y − n 을 넣은 식의 좌변 */
function subLeft(form: number, f: readonly number[], m: number, n: number) {
  const [xs, ys] = [minusText("x", m), minusText("y", n)];
  return form === 0
    ? `(${xs})^{2}+(${ys})^{2}${times(f[0]!, xs)}${times(f[1]!, ys)}${constText(f[2]!)}`
    : `${times(f[0]!, xs, true)}${times(f[1]!, ys)}${constText(f[2]!)}`;
}

/** 인쇄된 도형과 옮김으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const [m, n] = [Number(slots[1]), Number(slots[2])];
  need(Number.isInteger(m) && Number.isInteger(n), "옮김을 읽을 수 없습니다.");
  if (form === 0) {
    const C = readEq(slots[0]!.trim());
    const coefs = general(C.h + m, C.k + n, C.r2);
    return {
      answer: coefs[0] + coefs[1] + coefs[2],
      coefs,
      subbed: subLeft(0, general(C.h, C.k, C.r2), m, n),
    };
  }
  const [a, b, c] = readLine(slots[0]!);
  const c2 = c - a * m - b * n;
  return {
    answer: -c2 / b,
    coefs: [a, b, c2],
    subbed: subLeft(1, [a, b, c], m, n),
  };
}
