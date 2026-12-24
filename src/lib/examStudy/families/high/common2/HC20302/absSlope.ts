/**
 * 응용 · 객관식(통합 — HC10207 절댓값 · HC10223 연립일차부등식) — 절댓값이 든 일차식 f(x) 가 실수 전체에서 실수
 * 전체로의 일대일대응이 되도록 하는 a 의 값의 범위.
 * 결정적인 판단: x=p 의 양쪽에서 f 는 기울기가 다른 두 직선이고 x=p 에서 이어진다. 일대일대응이려면 두 기울기의
 * 부호가 같아야 하고(0 이면 안 된다), «모두 양수» · «모두 음수» 의 두 경우를 푼다.
 * 꼴 0: f(x)=ma|x−p|+bx+c — 기울기 b±ma, 답은 |a|<|b|/m. 꼴 1: f(x)=k|x−p|+max+c — 기울기 ma±k, 답은 |a|>k/m.
 * 오답: 끝값을 넣음(기울기 0) · 부등식을 거꾸로 · 한 경우만(꼴 1 의 a>k/m) · 한쪽 기울기만 · a 를 양수로만.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { fracText } from "./kit";

const FUNC = "h2-03-01-c1";
const ABS = "h1-02-07-c1";
const SYSTEM = "h1-02-23-c4";

/** 꼴, 문자 a 의 계수 m, 다른 계수(꼴 0 은 x 의 계수 b, 꼴 1 은 절댓값의 계수 k), p, c */
type A = [form: number, m: number, b: number, p: number, c: number];
const absPart = (p: number) => `|x${p > 0 ? "-" : "+"}${Math.abs(p)}|`;
const coefA = (m: number) => (m === 1 ? "a" : `${m}a`);
const coefX = (b: number) => (b === 1 ? "x" : b === -1 ? "-x" : `${b}x`);
const tailC = (c: number) => (c > 0 ? `+${c}` : `${c}`);
/** 발문의 네 자리 — 절댓값 앞의 계수 · 절댓값 · x 의 항 · 상수항. 꺾인 점과 상수항은 답을 정하지 않는다(idle). */
function parts(
  form: number,
  m: number,
  b: number,
  p: number,
  c: number,
): string[] {
  if (form === 0) {
    const x = coefX(b);
    return [coefA(m), absPart(p), x.startsWith("-") ? x : `+${x}`, tailC(c)];
  }
  return [`${b}`, absPart(p), `+${coefA(m)}x`, tailC(c)];
}
const exprText = (...a: A) => parts(...a).join("");
/** 문턱 T(꼴 0: |b|/m, 꼴 1: k/m)의 글 */
const tText = (m: number, b: number) => fracText(Math.abs(b), m);
const neg = (t: string) => `-${t}`;
/** 보기의 글과 판정 */
type Range = { text: string; has: (a: number) => boolean };
function ranges(
  form: number,
  m: number,
  b: number,
): { right: Range; wrong: [Range, string][] } {
  const T = Math.abs(b) / m;
  const t = tText(m, b);
  const inside: Range = {
    text: `${neg(t)}<a<${t}`,
    has: (a) => a > -T && a < T,
  };
  const insideEq: Range = {
    text: `${neg(t)}\\le a\\le ${t}`,
    has: (a) => a >= -T && a <= T,
  };
  // «또는» 은 수식 밖에 쓴다 — 글은 «$…$» 로 감싸 찍히므로 안쪽에 «$ 또는 $» 를 둔다.
  const outside: Range = {
    text: `a<${neg(t)}$ 또는 $a>${t}`,
    has: (a) => a < -T || a > T,
  };
  const outsideEq: Range = {
    text: `a\\le ${neg(t)}$ 또는 $a\\ge ${t}`,
    has: (a) => a <= -T || a >= T,
  };
  const pos: Range = { text: `0<a<${t}`, has: (a) => a > 0 && a < T };
  const below: Range = { text: `a<${t}`, has: (a) => a < T };
  const over: Range = { text: `a>${t}`, has: (a) => a > T };
  const under: Range = { text: `a<${neg(t)}`, has: (a) => a < -T };
  const sign = b > 0 ? "양수" : "음수";
  if (form === 0)
    return {
      right: inside,
      wrong: [
        [
          insideEq,
          `$a=\\pm ${t}$이면 한쪽 기울기가 $0$이 되어 그 범위에서 함숫값이 하나뿐인데 끝값을 넣었다.`,
        ],
        [outside, `두 기울기의 부호가 서로 다를 조건을 풀었다.`],
        [
          pos,
          `$a$를 양수로만 보아 $a\\le 0$인 경우를 빠뜨렸다. $a=0$이면 $f$는 일차함수이다.`,
        ],
        [below, `두 기울기가 모두 ${sign}일 조건 가운데 한 부등식만 풀었다.`],
        [outsideEq, `두 기울기의 곱이 $0$ 이하일 조건을 풀었다.`],
      ],
    };
  return {
    right: outside,
    wrong: [
      [
        outsideEq,
        `$a=\\pm ${t}$이면 한쪽 기울기가 $0$이 되어 그 범위에서 함숫값이 하나뿐인데 끝값을 넣었다.`,
      ],
      [inside, `두 기울기의 부호가 서로 다를 조건을 풀었다.`],
      [
        over,
        `두 기울기가 모두 양수인 경우만 풀고 모두 음수인 경우를 빠뜨렸다.`,
      ],
      [
        under,
        `두 기울기가 모두 음수인 경우만 풀고 모두 양수인 경우를 빠뜨렸다.`,
      ],
      [insideEq, `두 기울기의 곱이 $0$ 이하일 조건을 풀었다.`],
    ],
  };
}
/** 보기의 글을 읽어 a 의 판정으로 — check 가 쓴다 */
function readRange(text: string): (a: number) => boolean {
  const num = (s: string) => {
    const m = /^(-?)\\frac\{(\d+)\}\{(\d+)\}$/.exec(s);
    if (m) return (m[1] ? -1 : 1) * (Number(m[2]) / Number(m[3]));
    if (/^-?\d+$/.test(s)) return Number(s);
    throw Error(`수를 읽지 못했다: ${s}`);
  };
  const t = text
    .trim()
    .replace(/^\$|\$$/g, "")
    .trim();
  let m: RegExpExecArray | null;
  if (!t.includes("또는") && (m = /^(.+?)(<|\\le )a(<|\\le )(.+)$/.exec(t))) {
    const [lo, hi] = [num(m[1]!.trim()), num(m[4]!.trim())];
    const [l, h] = [m[2] === "<", m[3] === "<"];
    return (a) => (l ? a > lo : a >= lo) && (h ? a < hi : a <= hi);
  }
  if ((m = /^a(<|\\le )(.+?)\$ 또는 \$a(>|\\ge )(.+)$/.exec(t))) {
    const [lo, hi] = [num(m[2]!.trim()), num(m[4]!.trim())];
    const [l, h] = [m[1] === "<", m[3] === ">"];
    return (a) => (l ? a < lo : a <= lo) || (h ? a > hi : a >= hi);
  }
  if ((m = /^a(<|>)(.+)$/.exec(t))) {
    const v = num(m[2]!.trim());
    return m[1] === "<" ? (a) => a < v : (a) => a > v;
  }
  throw Error(`범위를 읽지 못했다: ${t}`);
}
/** 인쇄된 식을 읽어 두 기울기(a 의 함수) */
function readSlopes(text: string): (a: number) => [number, number] {
  const t = String(text).trim();
  let m: RegExpExecArray | null;
  if ((m = /^(\d*)a\|x([+-]\d+)\|([+-]?\d*)x([+-]\d+)$/.exec(t))) {
    const k = m[1] ? Number(m[1]) : 1;
    const b =
      m[3] === "" || m[3] === "+" ? 1 : m[3] === "-" ? -1 : Number(m[3]);
    return (a) => [b + k * a, b - k * a];
  }
  if ((m = /^(\d*)\|x([+-]\d+)\|\+(\d*)ax([+-]\d+)$/.exec(t))) {
    const k = m[1] ? Number(m[1]) : 1;
    const q = m[3] ? Number(m[3]) : 1;
    return (a) => [q * a + k, q * a - k];
  }
  throw Error(`식을 읽지 못했다: ${t}`);
}

export const absSlope = spec<A>({
  key: "absolute-linear-bijection-range",
  format: "객관식",
  difficulty: "응용",
  title: "절댓값이 든 일차식이 일대일대응이 되는 a 의 값의 범위",
  ability: "reasoning",
  plan: "x=p 를 기준으로 절댓값을 풀어 두 직선의 기울기를 a 로 나타내고, 두 기울기가 모두 양수 · 모두 음수인 경우의 연립부등식을 푼다.",
  why: "절댓값이 든 일차식의 그래프는 꺾인 점에서 이어진 두 직선이다. 일대일대응이려면 꺾인 점 양쪽의 기울기의 부호가 같아야 한다.",
  concepts: [2, 5],
  pre: [FUNC, ABS, SYSTEM],
  bundle: "조각마다 단조 + 이음매",
  idle: {
    slots: [1, 3],
    why: "꺾인 점과 상수항은 그래프를 옮길 뿐 두 기울기를 바꾸지 않는다 — 이것이 묻는 판단(기울기의 부호만 본다)이다. 꺾인 점이나 상수항을 기울기에 넣은 풀이는 오답이 되도록 기울기의 계수와 겹치지 않게 고른다.",
  },
  prompt:
    "함수 $f(x)=@@@@$가 실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응이 되도록 하는 상수 $a$의 값의 범위는?",
  args: [],
  more: {
    domain:
      "꼴 0: a 의 계수 1 · 2, x 의 계수 ±1 ~ ±5. 꼴 1: 절댓값의 계수 2 ~ 5, a 의 계수 1 · 2. 꺾인 점 −3 ~ 3(0 아님), 상수 −4 ~ 4(0 아님) — 둘 다 기울기의 계수와 크기가 다르다",
    when: "문턱이 정수이거나 분모가 2 인 분수이다.",
    branch: "a 가 절댓값의 계수 / a 가 x 의 계수",
    load: "문턱의 절댓값 5 이하",
    each: () => {
      const out: A[] = [];
      for (const form of [0, 1])
        for (const m of [1, 2])
          for (const b of form
            ? [1, 2, 3, 4, 5]
            : [1, 2, 3, 4, 5, -1, -2, -3, -4, -5])
            for (const p of [1, -1, 2, -2, 3, -3])
              for (const c of [-4, -3, -2, -1, 1, 2, 3, 4]) {
                if (m === 2 && b % 2 === 0) continue;
                out.push([form, m, b, p, c]);
              }
      // 꼴과 문턱이 고루 앞에 오게 섞는다.
      return out.sort(
        (x, y) =>
          ((x[3] * 7 + x[4] * 3 + x[2]) % 5) -
          ((y[3] * 7 + y[4] * 3 + y[2]) % 5),
      );
    },
    test: (form, m, b, p, c) =>
      (form === 1 && b < 0 && "절댓값의 계수가 음수") ||
      (form === 1 && b === 1 && "절댓값의 계수가 1(자리가 빈다)") ||
      // 꺾인 점이나 상수항의 크기가 문턱의 분자와 같으면, 그 수를 기울기로 잘못 읽어도 같은 범위가 나온다.
      ([Math.abs(p), Math.abs(c)].includes(Math.abs(b)) &&
        "꺾인 점 · 상수항이 기울기의 계수와 같음"),
    twin: (...a) => a.join("|"),
    // 꺾인 점 · 상수를 옮기거나 x 를 −x 로 바꾸어도 꼴과 문턱이 같으면 같은 문항이다.
    same: (form, m, b) => [`h2f2:abs-slope:${form}|${Math.abs(b) / m}`],
    count: 10,
    drop: (form, m, b) =>
      `$${ranges(form, m, b).wrong[form === 0 ? 3 : 2]![0].text}$`,
    audit: (form, m, b, p, c) => {
      // 인쇄될 식을 다시 읽어, a 를 0.25 간격으로 넣은 판정이 정답 범위와만 맞는지 본다.
      const slopes = readSlopes(exprText(form, m, b, p, c));
      const { right, wrong } = ranges(form, m, b);
      for (let i = -48; i <= 48; i++) {
        const a = i / 4;
        const [u, v] = slopes(a);
        if (right.has(a) !== u * v > 0) return `정답 범위가 a=${a} 에서 어긋남`;
      }
      for (const [w] of wrong) {
        let differs = false;
        for (let i = -48; i <= 48; i++)
          if (w.has(i / 4) !== right.has(i / 4)) differs = true;
        if (!differs) return `오답 ${w.text} 이 정답과 같음`;
      }
      return false;
    },
  },
  make(form, m, b, p, c) {
    const { right, wrong } = ranges(form, m, b);
    const t = tText(m, b);
    const [s1, s2] =
      form === 0
        ? [`${b}+${coefA(m)}`, `${b}-${coefA(m)}`]
        : [`${coefA(m)}+${b}`, `${coefA(m)}-${b}`];
    const steps =
      form === 0
        ? [
            `$x\\ge ${p}$일 때 $${absPart(p)}=x${p > 0 ? "-" : "+"}${Math.abs(p)}$이고, $x<${p}$일 때 $${absPart(p)}=-(x${p > 0 ? "-" : "+"}${Math.abs(p)})$이다. 따라서 $y=f(x)$의 그래프는 $x=${p}$에서 이어진 두 직선이고, 기울기는 $x\\ge ${p}$에서 $${s1}$, $x<${p}$에서 $${s2}$이다.`,
            `일대일대응이려면 두 기울기의 부호가 같아야 한다. 한쪽이 $0$이면 그 범위에서 함숫값이 하나뿐이고, 부호가 다르면 같은 함숫값이 두 번 나온다.`,
            b > 0
              ? `두 기울기가 모두 양수이면 $${s1}>0$, $${s2}>0$에서 $${right.text}$이다. 두 기울기가 모두 음수이면 $a<${neg(t)}$이고 $a>${t}$이어야 하므로 이런 $a$는 없다.`
              : `두 기울기가 모두 음수이면 $${s1}<0$, $${s2}<0$에서 $${right.text}$이다. 두 기울기가 모두 양수이면 $a>${t}$이고 $a<${neg(t)}$이어야 하므로 이런 $a$는 없다.`,
            `따라서 구하는 범위는 $${right.text}$이다.`,
          ]
        : [
            `$x\\ge ${p}$일 때 $${absPart(p)}=x${p > 0 ? "-" : "+"}${Math.abs(p)}$이고, $x<${p}$일 때 $${absPart(p)}=-(x${p > 0 ? "-" : "+"}${Math.abs(p)})$이다. 따라서 $y=f(x)$의 그래프는 $x=${p}$에서 이어진 두 직선이고, 기울기는 $x\\ge ${p}$에서 $${s1}$, $x<${p}$에서 $${s2}$이다.`,
            `일대일대응이려면 두 기울기의 부호가 같아야 한다. 한쪽이 $0$이면 그 범위에서 함숫값이 하나뿐이고, 부호가 다르면 같은 함숫값이 두 번 나온다.`,
            `두 기울기가 모두 양수이면 $${s1}>0$, $${s2}>0$에서 $a>${t}$이고, 두 기울기가 모두 음수이면 $${s1}<0$, $${s2}<0$에서 $a<${neg(t)}$이다.`,
            `따라서 구하는 범위는 $${right.text}$이다.`,
          ];
    return {
      branch: form === 0 ? "a 가 절댓값의 계수" : "a 가 x 의 계수",
      slots: parts(form, m, b, p, c),
      answer: `$${right.text}$`,
      steps,
      wrong: wrong.map(([w, why]) => [`$${w.text}$`, why] as const),
    };
  },
  check(slots, _form, choices) {
    // 인쇄된 식에서 두 기울기를 a 로 읽고, a 를 0.25 간격으로 넣어 부호가 같은 a 의 모임과 같은 보기를 고른다.
    const slopes = readSlopes(slots.map(String).join(""));
    const truth = (a: number) => {
      const [u, v] = slopes(a);
      return u * v > 0;
    };
    const ok = choices.filter((c) => {
      const has = readRange(c);
      for (let i = -48; i <= 48; i++)
        if (has(i / 4) !== truth(i / 4)) return false;
      return true;
    });
    need(ok.length === 1, `맞는 보기가 ${ok.length}개`);
    return res(ok[0]!, []);
  },
});
