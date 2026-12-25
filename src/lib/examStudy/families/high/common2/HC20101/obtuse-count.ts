/**
 * 1-18 ★ 각 A 가 둔각이 되도록 하는 정수 a 의 개수 (심화하 · 단답형 · 그림 없음 — 문자가 든 점). 설계 §1 #18.
 *
 * 판단 둘: ① ∠A 가 둔각 ⇔ BC² > AB² + AC²(중학교의 변의 길이에 따른 삼각형의 분류)를 a 의 이차부등식으로 바꾸어 푼다.
 * ② 범위 안의 정수 가운데 세 점 A, B, C 가 한 직선 위에 놓이는 것(AB+AC=BC — 삼각형이 아니다)을 뺀다.
 * 갈래: 일직선인 정수가 범위 안에 있다(뺀다) / 없다 · 경계가 정수 / 없다 · 경계가 무리수.
 *
 * 같은 수: 점 A 가 움직이는 직선을 따른 평행이동 · 그 직선에 수직인 직선에 대한 대칭 · B 와 C 의 맞바꿈 · 두 축의 맞바꿈을
 * 지우면 (B, C 의 축을 따른 차, 직선까지의 두 거리)가 남는다.
 * 흔한 실수: 일직선인 경우를 빼지 않음(+1) · 경계가 정수일 때 등호를 넣음(+2) — 둘 다 늘 정답과 다르다. 직선 BC 가 점 A 의
 * 직선과 선분 BC 안에서 만나는데 그 점이 격자점이 아니면 빼는 판단이 사라지므로 그 조건은 거른다.
 */
import { E, int, need, res } from "../../check";
import { sgn } from "../../mp";
import { spec, type Fact } from "../../spec";
import { P, gcd, isSquare, rt, wr } from "./kit";

const KEY = "obtuse-count";
/** side 0: A(a, k) — B(b, p), C(c, q) · side 1: A(k, a) — B(p, b), C(q, c) */
type Args = [
  side: number,
  k: number,
  b: number,
  p: number,
  c: number,
  q: number,
];
/**
 * 재검토 11: 일직선 확인이 답을 가르는 문항이 절반을 넘게 — 그 갈래를 경계로 둘로 나누고 «없음»은 하나로 둔다
 * (갈래를 고르게 뽑으므로 열 문항 가운데 여섯 이상이 일직선인 정수를 뺀다).
 */
const BRANCH = [
  "일직선인 정수가 범위 안에 있다 · 경계가 정수",
  "일직선인 정수가 범위 안에 있다 · 경계가 무리수",
  "일직선인 정수가 범위 안에 없다",
];

/** (a−b)(a−c) + (k−p)(k−q) < 0 ⇔ a² − (b+c)a + (bc + P) < 0 — 두 배 한 것이 AB²+AC²−BC² */
const coef = (...x: Args) => {
  const [, k, b, p, c, q] = x;
  return {
    S: b + c,
    Q: b * c + (k - p) * (k - q),
    D: (b + c) ** 2 - 4 * (b * c + (k - p) * (k - q)),
  };
};
/** 부등식을 만족하는 정수 a(등호 없음) */
const inside = (...x: Args) => {
  const [, k, b, p, c, q] = x;
  const out: number[] = [];
  for (let a = -40; a <= 40; a++)
    if ((a - b) * (a - c) + (k - p) * (k - q) < 0) out.push(a);
  return out;
};
/** 세 점이 한 직선 위에 놓이는 정수 a(없으면 undefined) — A 가 움직이는 직선과 직선 BC 가 만나는 점 */
const lineA = (...x: Args) => {
  const [, k, b, p, c, q] = x;
  if (p === q) return undefined;
  const num = b * (q - k) + c * (k - p);
  return num % (q - p) === 0 ? num / (q - p) : undefined;
};
const countOf = (...x: Args) => {
  const a0 = lineA(...x);
  return inside(...x).filter((a) => a !== a0).length;
};
const branchOf = (...x: Args) => {
  const a0 = lineA(...x);
  if (a0 !== undefined && inside(...x).includes(a0))
    return isSquare(coef(...x).D) ? 0 : 1;
  return 2;
};
const keyOf = (...x: Args) => {
  const [, k, b, p, c, q] = x;
  const d = Math.abs(b - c);
  const [s, t] = [p - k, q - k];
  // B 와 C 의 맞바꿈 · 직선에 수직인 대칭은 차의 부호를 지운다. 직선에 대한 대칭(두 점을 함께 뒤집기)은 s, t 의 부호를 함께
  const [u, v] = s < 0 || (s === 0 && t < 0) ? [-s, -t] : [s, t];
  const g = gcd(gcd(d, u), v) || 1;
  const pair = [`${u / g}`, `${v / g}`].sort().join(",");
  return `obtuse:${d / g}:${(b - c) * (p - q) > 0 ? "+" : "-"}:${pair}`;
};

export const obtuseCount = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "한 각이 둔각이 되도록 하는 정수의 개수",
  ability: "reasoning",
  plan: "∠A 가 둔각일 조건 BC²>AB²+AC² 를 a 의 이차부등식으로 바꾸어 풀고, 그 범위의 정수 가운데 세 점이 한 직선 위에 놓이는 것을 뺀다.",
  why: "변의 길이로 둔각을 판정하는 조건을 이차부등식으로 옮기는 판단과, 세 점이 한 직선 위에 놓여 삼각형이 되지 않는 경우를 가려 빼는 판단이 함께 든다.",
  concepts: [2],
  pre: ["HC10226"],
  prompt: [
    `좌표평면 위의 세 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $\\angle ${P("A")}$가 둔각이 되도록 하는 정수 $a$의 개수를 구하시오.`,
    `좌표평면 위의 세 점 $${P("A")}(@, a)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$에서 $\\angle ${P("A")}$가 둔각이 되도록 하는 정수 $a$의 개수를 구하시오.`,
  ],
  args: [],
  more: {
    domain: "점의 좌표는 0 이 아닌 -5 ~ 5 의 정수",
    when: "부등식의 해가 있고 정수가 3 ~ 12 개. B, C 가 A 의 직선의 같은 쪽에 있지 않으면 일직선인 점이 범위 안에 있다 — 그 점이 정수인 것과 아닌 것을 함께 낸다. 흔한 실수의 개수가 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "이차부등식의 상수항의 절댓값 30 이하",
    // 재검토 HC20101c-1: 136 은 132 를 180도 돌리고 B, C 를 맞바꾼 것과 같아 뺐다. 검토가 준 A(-1, a), B(-5, -4), C(1, -1)
    // 은 «경계가 무리수» 갈래라, 이미 다섯인 그 갈래의 상한(열의 절반)을 넘는다. 나머지 아홉은 앞 판 그대로다.
    each: () => [
      [1, -2, -4, -5, 5, -3],
      [0, -3, -3, 3, 1, -5],
      [0, 4, -3, 3, 3, 5],
      [1, -1, -5, -2, 5, -5],
      [1, 1, -5, -5, -2, 4],
      [1, -3, -3, 3, 4, -4],
      [0, 4, -4, 5, 4, 1],
      [1, 5, -5, 4, 4, -1],
      [1, 2, 2, 4, 5, 1],
    ],
    test: (...x) => {
      const [, k, b, p, c, q] = x;
      const { Q, D } = coef(...x);
      const n = countOf(...x);
      const all = inside(...x);
      const a0 = lineA(...x);
      const integerRoots =
        isSquare(D) && (x[2] + x[4] + Math.sqrt(D)) % 2 === 0;
      return (
        ((p === k || q === k) && "B 나 C 가 A 의 직선 위에 있다") ||
        (p === q && "직선 BC 가 A 의 직선과 나란하다") ||
        (D <= 0 && "부등식의 해가 없다") ||
        ((n < 3 || n > 12) && "개수가 맞지 않다") ||
        (Math.abs(Q) > 30 && "상수항이 크다") ||
        (all.length === n &&
          (p - k) * (q - k) < 0 &&
          "일직선인 점이 정수가 아니다(빼는 판단이 사라진다)") ||
        (isSquare(D) && !integerRoots && "경계가 정수가 아닌 유리수") ||
        (b === c && "B, C 가 A 의 직선에 수직인 한 직선 위에 있다") ||
        (a0 !== undefined && Math.abs(a0) > 9 && "일직선인 점이 멀다")
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit(...x) {
      // 다른 길: 정수 a 마다 세 변의 제곱으로 둔각을 판정하고, 넓이(신발끈)로 일직선을 가린다
      const [, k, b, p, c, q] = x;
      let n = 0;
      for (let a = -40; a <= 40; a++) {
        const ab = (a - b) ** 2 + (k - p) ** 2;
        const ac = (a - c) ** 2 + (k - q) ** 2;
        const bc = (b - c) ** 2 + (p - q) ** 2;
        const area = (b - a) * (q - k) - (c - a) * (p - k);
        if (bc > ab + ac && area !== 0) n++;
      }
      return n === countOf(...x) ? false : "정답을 다른 길로 센 값과 다르다";
    },
  },
  make(...x) {
    const [side, k, b, p, c, q] = x;
    const { S, Q, D } = coef(...x);
    const all = inside(...x);
    const a0 = lineA(...x);
    const n = countOf(...x);
    const [lo, hi] = [all[0]!, all.at(-1)!];
    const pt = (u: number, v: number) =>
      side === 0 ? `(${u}, ${v})` : `(${v}, ${u})`;
    // 움직이는 좌표 · 고정된 좌표로 쓴 변의 제곱
    const sq = (u: number, v: number) =>
      side === 0
        ? `(a${sgn(-u)})^2+(${k}-${wr(v)})^2`
        : `(${k}-${wr(v)})^2+(a${sgn(-u)})^2`;
    const bc = (b - c) ** 2 + (p - q) ** 2;
    /** c·a 꼴의 항(c 가 0 이면 비움, ±1 이면 숫자 없이) */
    const lin = (c: number) =>
      c === 0 ? "" : c === 1 ? "+a" : c === -1 ? "-a" : `${sgn(c)}a`;
    const quad = (A: number, B: number, C: number) =>
      `${A === 1 ? "" : A}a^2${lin(B)}${C === 0 ? "" : sgn(C)}`;
    const quadA = quad(1, -S, Q);
    const f = Math.floor(Math.sqrt(D));
    const tail = `정수 $a$는 $${lo}$부터 $${hi}$까지 $${all.length}$개이다.`;
    let root: string;
    if (isSquare(D))
      root = `$${quadA}=0$의 두 근은 $${(S - f) / 2}$, $${(S + f) / 2}$이므로 $${(S - f) / 2}<a<${(S + f) / 2}$이고, ${tail}`;
    else if (S % 2 === 0) {
      // 짝수 S: 두 근은 S/2 ± √(D/4)
      const [h, d4] = [S / 2, D / 4];
      const g = Math.floor(Math.sqrt(d4));
      const at = h === 0 ? `\\pm\\sqrt{${d4}}` : `${h}\\pm\\sqrt{${d4}}`;
      root = `$${quadA}=0$의 두 근은 $a=${at}$이므로 $${h === 0 ? "-" : `${h}-`}\\sqrt{${d4}}<a<${h === 0 ? "" : `${h}+`}\\sqrt{${d4}}$이다. $${g}<\\sqrt{${d4}}<${g + 1}$이므로 ${tail}`;
    } else {
      // 홀수 S: 두 근 (S ± √D)/2 를 √D 의 정수 부분으로 반 칸 안에 가둔다
      const half = (v: number) =>
        v % 2 === 0
          ? `${v / 2}`
          : `${v < 0 ? "-" : ""}\\dfrac{${Math.abs(v)}}{2}`;
      root = `$${quadA}=0$의 두 근은 $a=\\dfrac{${S}\\pm\\sqrt{${D}}}{2}$이므로 $a$는 두 근 사이에 있다. $${f}<\\sqrt{${D}}<${f + 1}$이므로 $${half(S - f - 1)}<\\dfrac{${S}-\\sqrt{${D}}}{2}<${half(S - f)}$, $${half(S + f)}<\\dfrac{${S}+\\sqrt{${D}}}{2}<${half(S + f + 1)}$이고, ${tail}`;
    }
    const steps = [
      `$\\angle ${P("A")}$가 둔각이려면 그 대변 $${P("BC")}$가 가장 긴 변이고 $\\overline{${P("BC")}}^2>\\overline{${P("AB")}}^2+\\overline{${P("AC")}}^2$이어야 한다. 거꾸로 이 부등식이 성립하면 $\\angle ${P("A")}$는 둔각이다.`,
      `$\\overline{${P("AB")}}^2=${sq(b, p)}$, $\\overline{${P("AC")}}^2=${sq(c, q)}$, $\\overline{${P("BC")}}^2=${bc}$이므로 부등식을 전개하여 정리하면 $${quad(2, -2 * S, 2 * Q)}<0$, 곧 $${quadA}<0$이다.`,
      root,
    ];
    if (a0 !== undefined && all.includes(a0)) {
      const A0 = side === 0 ? [a0, k] : [k, a0];
      const [B0, C0] =
        side === 0
          ? [
              [b, p],
              [c, q],
            ]
          : [
              [p, b],
              [q, c],
            ];
      const d = (X: number[], Y: number[]) =>
        (X[0]! - Y[0]!) ** 2 + (X[1]! - Y[1]!) ** 2;
      // 재검토 13(해설 16): 일직선인 값을 까닭과 함께 — 선분 BC 위에서 고정된 좌표가 k 인 점은 하나뿐이고 닮음으로 a 가 정해진다
      const [axis, other] = side === 0 ? ["y", "x"] : ["x", "y"];
      const [u, v] = [Math.abs(k - p), Math.abs(q - k)];
      const g0 = gcd(u, v) || 1;
      steps.push(
        `세 점이 한 직선 위에 있으면서 이 부등식을 만족하는 것은 점 $${P("A")}$가 선분 $${P("BC")}$ 위에 있을 때뿐이다. 두 점 $${P("B")}$, $${P("C")}$의 $${axis}$좌표가 $${k}$의 양쪽에 있으므로 선분 $${P("BC")}$ 위에서 $${axis}$좌표가 $${k}$인 점은 하나뿐이다. 점 $${P("A")}$와 두 점 $${P("B")}$, $${P("C")}$의 $${axis}$좌표의 차가 $${u}$, $${v}$이므로 닮음에서 $${other}$좌표의 차도 $${u / g0}:${v / g0}$이고 $a=${a0}$이다.`,
      );
      steps.push(
        `그런데 $a=${a0}$이면 점 $${P("A")}${pt(a0, k)}$에서 $\\overline{${P("AB")}}=${rt(d(A0, B0))}$, $\\overline{${P("AC")}}=${rt(d(A0, C0))}$, $\\overline{${P("BC")}}=${rt(bc)}$이고 $\\overline{${P("AB")}}+\\overline{${P("AC")}}=\\overline{${P("BC")}}$이므로 세 점이 한 직선 위에 있어 삼각형이 되지 않는다.`,
        `따라서 정수 $a$의 개수는 $${all.length}-1=${n}$이다.`,
      );
    } else {
      // 세 점이 한 직선 위에 있으면서 부등식을 만족하려면 A 가 선분 BC 위에 있어야 한다(밖이면 BC 는 AB, AC 의 차)
      const axis = side === 0 ? "y" : "x";
      if ((p - k) * (q - k) <= 0)
        throw new Error(
          "일직선인 점을 빼지 않는 갈래는 B, C 가 같은 쪽일 때뿐이다.",
        );
      const where = p > k ? "크" : "작으";
      steps.push(
        `세 점이 한 직선 위에 있으면서 이 부등식을 만족하는 것은 점 $${P("A")}$가 선분 $${P("BC")}$ 위에 있을 때뿐이다. 그런데 두 점 $${P("B")}$, $${P("C")}$의 $${axis}$좌표가 모두 $${k}$보다 ${where}므로 그런 $a$는 없고, 정수 $a$의 개수는 $${n}$이다.`,
      );
    }
    return {
      branch: BRANCH[branchOf(...x)]!,
      form: side,
      slots: side === 0 ? [k, b, p, c, q] : [k, p, b, q, c],
      answer: `$${n}$`,
      steps,
    };
  },
  check(slots, form) {
    const [K, X1, Y1, X2, Y2] = slots.map(int);
    const [b, p, c, q] = form === 0 ? [X1, Y1, X2, Y2] : [Y1, X1, Y2, X2];
    const args: Args = [form, K!, b!, p!, c!, q!];
    const all = inside(...args);
    need(all.length > 0, "부등식의 해가 없습니다.");
    // 중간값: BC² · 부등식을 만족하는 정수의 양 끝 · (경계가 무리수면) √D 의 정수 부분의 이웃
    const { S, Q, D } = coef(...args);
    // 정리한 이차식(고정된 좌표 k 를 바꾸면 상수항이 바뀐다 — 변조 시험)
    const facts: Fact[] = [
      (b! - c!) ** 2 + (p! - q!) ** 2,
      E(`a^2+(${-S})a+(${Q})`),
      // AB² · AC² — B, C 의 가운데에 대해 k 를 비춰도 정리한 이차식은 같으므로 두 변을 따로 건다
      E(`(a-(${b}))^2+${(K! - p!) ** 2}`),
      E(`(a-(${c}))^2+${(K! - q!) ** 2}`),
      all[0]!,
      all.at(-1)!,
    ];
    if (!isSquare(D)) facts.push(E(`\\sqrt{${S % 2 === 0 ? D / 4 : D}}`));
    return res(E(String(countOf(...args))), facts);
  },
});
