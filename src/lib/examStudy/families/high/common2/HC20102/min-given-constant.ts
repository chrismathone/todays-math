/**
 * 2-3 PA²+PB² 의 최솟값이 주어질 때 상수 — 서술 (심화중 · 서술형 · 그림 없음). 설계 §2 #32(★ HC10212 · HC10206).
 *
 * 묶음 J «거리의 제곱의 합의 최솟값». 더해지는 판단: 최솟값을 상수 k 의 식으로 나타낸 뒤, 그 값이 주어진 수와 같다는 k 의
 * 이차방정식을 풀어 두 근을 얻고(경우 둘), 묻는 것에 맞게 고른다. 점 A 의 한 좌표가 k 이다.
 * 갈래:
 * - x축 위의 P · 두 근을 모두(곱): k 가 꼭짓점의 t 를 옮기고, 최솟값에는 (k−b)²/2 로 든다.
 * - x축 위의 P · 양수 조건으로 하나: 같은 식에서 두 근의 부호가 갈려 하나를 버린다.
 * - y축 위의 P · 두 근을 모두(곱): k 는 꼭짓점을 옮기지 않고 최솟값의 상수항에 k² 로만 든다.
 * 그림은 두지 않는다(좌표가 발문에 다 있다 — 이 차시의 다른 유형과 같다).
 *
 * 같은 수: x축 갈래는 a² · c² · s(근의 차의 절반)가 같으면 B 의 x좌표만 옮긴 것이고, 두 물음(곱 · 양수)도 같은 식이라
 * 하나로 센다. y축 갈래는 b² · (a−c)² · s 가 같으면 y축 방향으로 옮긴 것이다.
 *
 * 재검토 HC20102a:
 * - 겹침: 70 · 71 은 (k−2)²=16 과 근이 같고 묻는 말만 다르다. 74 · 76 · 73 · 75 도 같은 식이라 70 · 74 · 73 만 남긴다(뺀 자리는
 *   채우지 않는다 — 5문항).
 * - y축 갈래의 «½ 을 빠뜨림»은 해설의 식에 ½ 이 보이지 않아 그 자리((a−c)²/2)를 적는다. 꼭짓점의 t 는 괄호 없이 쓴다.
 * - 채점: 기준 2 는 기준 1 의 식에, 기준 3 은 기준 2 의 식에 기댄다 — 앞의 식에서 바르게 이어 구했으면 만점이다. 기준 2 에
 *   이차식의 축을 바로 구한 풀이를 허용하고, 중점 · 중선정리의 풀이는 뒤 차시의 것이라 뺀다.
 */
import { E, eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { ft, P, minus, quad, seg, square, wr } from "./kit";

const KEY = "min-given-constant";
/** form 0 x축 · 곱 · 1 x축 · 양수 k · 2 y축 · 곱. A(k, a), B(b, c), 최솟값 m — s 는 두 근의 차의 절반 */
type Args = [form: number, a: number, b: number, c: number, s: number];
const BRANCH = [
  "x축 위의 점 · 두 근을 모두",
  "x축 위의 점 · 양수 조건으로 하나",
  "y축 위의 점 · 두 근을 모두",
];

/** 무리수가 될 수 있는 k 의 값 `b+√v` 의 글 */
const rootText = (b: number, v: number) => {
  const r = Math.round(Math.sqrt(v));
  if (r * r === v) return `${b + r}`;
  // √v 를 a√b 로 정리한다
  let out = 1;
  let rest = v;
  for (let f = 2; f * f <= rest; f++)
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  const sq = `${out === 1 ? "" : out}\\sqrt{${rest}}`;
  return b === 0 ? sq : `${b}+${sq}`;
};

function parts(form: number, a: number, b: number, c: number, s: number) {
  if (form < 2) {
    const C = a * a + c * c;
    const m = C + (s * s) / 2;
    const [k1, k2] = [b + s, b - s];
    return {
      m,
      C,
      k1,
      k2,
      answer: form === 0 ? k1 * k2 : k1,
      // 기준 1: a² 을 빠뜨림 — (k−b)² = s² + 2a²
      w1:
        form === 0
          ? `${b * b - s * s - 2 * a * a}`
          : rootText(b, s * s + 2 * a * a),
      // 기준 2: 최솟값에서 ½ 을 빠뜨림 — (k−b)² = s²/2
      w2: form === 0 ? `${b * b - (s * s) / 2}` : rootText(b, (s * s) / 2),
      // 기준 3: 곱은 한 근만, 양수 조건은 두 근을 모두
      w3: form === 0 ? `${k1}` : `${k1}, ${k2}`,
    };
  }
  const C = b * b + (a - c) ** 2 / 2;
  const m = s * s + C;
  return {
    m,
    C,
    k1: s,
    k2: -s,
    answer: -s * s,
    // 기준 1: b² 을 빠뜨림 — k² = s² + b²
    w1: `${-(s * s + b * b)}`,
    // 기준 2: ½ 을 빠뜨림 — k² = s² − (a−c)²/2
    w2: `${-(s * s - (a - c) ** 2 / 2)}`,
    w3: `${s}`,
  };
}

function bad(...x: Args): string | false {
  const [form, a, b, c, s] = x;
  const p = parts(...x);
  if (form < 2) {
    if (s % 2) return "최솟값이 정수가 아니다";
    if (b === 0) return "B 가 y축 위에 있다";
    if (form === 0 && p.answer === 0) return "곱이 0 이다";
    if (form === 1 && !(p.k2 < 0 && p.k1 > 0))
      return "두 근의 부호가 갈리지 않는다";
    if (form === 0 && p.k1 * p.k2 > 0 && Math.abs(b) > s)
      return "두 근이 모두 한쪽이다";
  } else {
    if ((a - c) % 2 || a === c) return "최솟값이 정수가 아니다";
    if (s * s - (a - c) ** 2 / 2 <= 0) return "½ 을 빠뜨린 풀이에 실근이 없다";
  }
  if (p.m > 60) return "최솟값이 크다";
  const wrong = [p.w1, p.w2, p.w3];
  if (wrong.includes(`${p.answer}`)) return "틀린 풀이의 값이 정답과 같다";
  if (new Set(wrong).size < 3) return "틀린 풀이의 값이 서로 같다";
  return false;
}

/** 같은 수: x축 갈래는 a² · c² · s, y축 갈래는 b² · (a−c)² · s */
function keyOf(form: number, a: number, b: number, c: number, s: number) {
  return form < 2
    ? `mgc:x:${a * a}:${c * c}:${s}`
    : `mgc:y:${b * b}:${(a - c) ** 2}:${s}`;
}

export const minGivenConstant = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "거리의 제곱의 합의 최솟값이 주어질 때 상수 — 과정 서술",
  ability: "reasoning",
  plan: "축 위의 점 P 의 좌표를 문자로 놓아 PA²+PB² 을 이차식으로 정리하고, 완전제곱식으로 고쳐 최솟값을 상수 k 의 식으로 나타낸 뒤, 주어진 최솟값과 같다는 k 의 이차방정식을 풀어 묻는 값을 구한다.",
  why: "최솟값이 상수에 따라 바뀌므로, 최솟값을 그 상수의 식으로 나타내고 주어진 값과 같게 놓는 이차방정식의 두 근을 물음에 맞게 가려야 한다.",
  concepts: [1],
  pre: ["h1-02-12-c1", "h1-02-06-c1"],
  bundle: "거리의 제곱의 합의 최솟값",
  prompt: [
    `두 점 $${P("A")}(k, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값이 $@$일 때, 모든 실수 $k$의 값의 곱을 구하고, 그 과정을 서술하시오.`,
    `두 점 $${P("A")}(k, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값이 $@$일 때, 양수 $k$의 값을 구하고, 그 과정을 서술하시오.`,
    `두 점 $${P("A")}(k, @)$, $${P("B")}(@, @)$와 $y$축 위의 점 $${P("P")}$에 대하여 $${seg("PA")}^2+${seg("PB")}^2$의 최솟값이 $@$일 때, 모든 실수 $k$의 값의 곱을 구하고, 그 과정을 서술하시오.`,
  ],
  args: [],
  more: {
    domain:
      "A(k, a) · B(b, c) 의 a, c 는 0 이 아닌 -4 ~ 4, b 는 -4 ~ 4, 두 근의 차의 절반 s 는 x축 갈래 2 · 4 · 6, y축 갈래 1 ~ 5",
    when: "최솟값이 60 이하의 정수이고, 기준마다의 틀린 풀이(상수항을 빠뜨림 · ½ 을 빠뜨림 · 근을 고르지 못함)를 끝까지 하면 정답과 다른 서로 다른 값이 된다. 양수 조건의 갈래는 두 근의 부호가 갈린다.",
    branch: BRANCH.join(" / "),
    load: "최솟값 60 이하",
    each: (): Args[] => [
      [2, -3, 4, -1, 3],
      [0, 1, 2, 2, 4],
      [2, 4, -2, 2, 4],
      [0, 2, 2, -2, 6],
      [1, 2, 3, -3, 4],
    ],
    test: (...x) => bad(...x),
    // 최솟값만 다르고 두 점의 짜임(x축은 a² · c², y축은 b² · (a−c)²)이 같은 것은 한 번만 쓴다
    twin: (...x) => [
      keyOf(...x),
      keyOf(...x).replace(/:\d+$/, ""),
      `mgc-ans:${x[0]}:${parts(...x).answer}`,
    ],
    same: (...x) => [keyOf(...x), keyOf(...x).replace(/:\d+$/, "")],
    count: 8,
    // 묶음의 바탕(최솟값을 k 의 식으로)만 하고 근을 가리지 않은 값 — 곱은 한 근만, 양수 조건은 두 근을 모두
    drop: (...x) => {
      const p = parts(...x);
      return x[0] === 1 ? `$${p.k1}$, $${p.k2}$` : `$${p.k1}$`;
    },
    audit: (...x) => {
      const [form, a, b, c] = x;
      const p = parts(...x);
      // 다른 길: k 마다 t 를 촘촘히 움직여 최솟값을 재어 m 과 같은지 본다
      const at = (k: number, t: number) =>
        form < 2
          ? (t - k) ** 2 + a * a + (t - b) ** 2 + c * c
          : k * k + (t - a) ** 2 + b * b + (t - c) ** 2;
      for (const k of [p.k1, p.k2]) {
        const top = form < 2 ? (k + b) / 2 : (a + c) / 2;
        if (Math.abs(at(k, top) - p.m) > 1e-9)
          return "꼭짓점에서 잰 값이 최솟값과 다르다";
        if (!(at(k, top - 0.01) > p.m && at(k, top + 0.01) > p.m))
          return "꼭짓점이 가장 작은 자리가 아니다";
      }
      return false;
    },
  },
  make(...x) {
    const [form, a, b, c, s] = x;
    const p = parts(...x);
    const onX = form < 2;
    const PA = seg("PA");
    const PB = seg("PB");
    const kb = b === 0 ? "k" : `k${b > 0 ? "+" : "-"}${Math.abs(b)}`;
    const sum2 = `${PA}^2+${PB}^2`;
    const first = onX
      ? `점 $${P("P")}(t, 0)$이라 하면 $${PA}^2=(t-k)^2+${a * a}$, $${PB}^2=(${minus("t", b)})^2+${c * c}$이므로 $${sum2}=2t^2-2${b === 0 ? "k" : `(${kb})`}t+k^2+${a * a + b * b + c * c}$이다.`
      : `점 $${P("P")}(0, t)$라 하면 $${PA}^2=k^2+(${minus("t", a)})^2$, $${PB}^2=${b * b}+(${minus("t", c)})^2$이므로 $${sum2}=${quad("t", 2, -2 * (a + c), 0)}+k^2+${a * a + b * b + c * c}$이다.`;
    const minText = onX
      ? `\\dfrac{(${minus("k", b)})^2}{2}+${p.C}`
      : `k^2+${p.C}`;
    const second = onX
      ? `$${sum2}=2\\left(t-\\dfrac{${kb}}{2}\\right)^2+${minText}$이므로 $t=\\dfrac{${kb}}{2}$일 때 최솟값은 $${minText}$이다.`
      : `$${sum2}=${square("t", 2, (a + c) / 2, 0)}+${minText}$이므로 $t=${ft((a + c) / 2)}$일 때 최솟값은 $${minText}$이다.`;
    const third = onX
      ? `$${minText}=${p.m}$에서 $(${minus("k", b)})^2=${s * s}$이므로 $k=${p.k1}$ 또는 $k=${p.k2}$이다.${form === 1 ? ` $k>0$이므로 $k=${p.k1}$이다.` : ""}`
      : `$${minText}=${p.m}$에서 $k^2=${s * s}$이므로 $k=${p.k1}$ 또는 $k=${p.k2}$이다.`;
    const last =
      form === 1
        ? `따라서 구하는 양수 $k$의 값은 $${p.k1}$이다.`
        : `따라서 모든 실수 $k$의 값의 곱은 $${wr(p.k1)}\\times ${wr(p.k2)}=${p.answer}$이다.`;
    const lostSq = onX ? `${a * a}` : `${b * b}`;
    return {
      branch: BRANCH[form]!,
      form,
      slots: [a, b, c, p.m],
      answer: `$${p.answer}$`,
      steps: [
        `${onX ? "$x$축" : "$y$축"} 위의 점 $${P("P")}$의 좌표를 문자로 놓고, $${sum2}$의 최솟값을 $k$의 식으로 나타낸다.`,
        [
          first,
          "두 거리의 제곱을 썼으나 더해 정리하지 않았다.",
          "두 거리의 제곱을 전개하여 $t$에 관한 항끼리 묶어 정리해도 된다.",
          `${onX ? `$${PA}^2$을 $(t-k)^2$으로만 두어` : `$${PB}^2$을 $(${minus("t", c)})^2$으로만 두어`} $${lostSq}$을 빠뜨렸다. 끝까지 풀어 ${form === 1 ? `$k=${p.w1}$` : `곱을 $${p.w1}$`}로 답했다.`,
          [],
          { evidence: `$${sum2}$을 $t$의 이차식으로 정리한 식` },
        ],
        [
          second,
          "완전제곱식으로 고쳤으나 최솟값을 $k$의 식으로 나타내지 않았다. 앞의 식에서 바르게 이어 구했으면 만점이다.",
          "완전제곱식으로 고치지 않고 꼭짓점의 $t$를 구해 대입해도 된다.",
          `${onX ? "최솟값에서" : `최솟값의 $\\dfrac{(${a * c > 0 ? `${Math.max(Math.abs(a), Math.abs(c))}-${Math.min(Math.abs(a), Math.abs(c))}` : minus(`${a}`, c)})^2}{2}$에서`} $\\dfrac{1}{2}$을 빠뜨렸다. 끝까지 풀어 ${form === 1 ? `$k=${p.w2}$` : `곱을 $${p.w2}$`}로 답했다.`,
          [0],
          { evidence: "최솟값을 $k$의 식으로 나타낸 식" },
        ],
        [
          third,
          form === 1
            ? "두 값을 구했으나 양수 조건으로 하나를 고르지 않았다. 앞의 식에서 바르게 이어 구했으면 만점이다."
            : "$k$의 방정식을 세웠으나 두 값을 모두 구하지 못했다. 앞의 식에서 바르게 이어 구했으면 만점이다.",
          form === 1
            ? "$k$의 이차방정식을 전개하여 인수분해하거나 근의 공식으로 풀어도 된다."
            : "두 값을 구하지 않고 $k$의 이차방정식에서 근과 계수의 관계로 곱을 구해도 된다.",
          form === 1
            ? `양수 조건을 쓰지 않아 $k=${p.k1}$, $k=${p.k2}$를 모두 답했다.`
            : `$k=${p.k1}$만 구해 그 값을 답했다.`,
          [1],
          {
            evidence:
              form === 1
                ? "$k$의 두 값과 양수 조건으로 고른 값"
                : "$k$의 두 값",
          },
        ],
        last,
      ],
    };
  },
  check(slots, form) {
    const [a, b, c, m] = slots.map(int);
    need(form >= 0 && form <= 2, "꼴을 모릅니다.");
    const t2 = (x: number) => (x < 0 ? `(${x})` : `${x}`);
    if (form < 2) {
      // 다른 길: 중점 M 에 대하여 PA²+PB² = 2PM² + AB²/2 이고, x축 위에서 PM² 의 최솟값은 M 의 y좌표의 제곱이다.
      // 그래서 최솟값은 ((a+c)² + (a−c)² + (k−b)²)/2 — (k−b)² = 2m − (a+c)² − (a−c)².
      const sq = 2 * m - (a + c) ** 2 - (a - c) ** 2;
      need(sq > 0, "실근이 없습니다.");
      const r = Math.round(Math.sqrt(sq));
      need(r * r === sq, "근이 정수가 아닙니다.");
      const [k1, k2] = [b + r, b - r];
      need(form === 0 || (k1 > 0 && k2 <= 0), "양수인 근이 하나가 아닙니다.");
      return res(
        form === 0 ? k1 * k2 : k1,
        [E(`(t-k)^2+${t2(a)}^2+(t-${t2(b)})^2+${t2(c)}^2`)],
        [E(`\\dfrac{(k-${t2(b)})^2}{2}+${a * a + c * c}`)],
        [eq("k", n(k1))],
      );
    }
    // y축: 같은 길에서 PM² 의 최솟값은 M 의 x좌표의 제곱 — 최솟값은 ((k+b)² + (k−b)² + (a−c)²)/2 = k² + b² + (a−c)²/2
    const sq = m - b * b - (a - c) ** 2 / 2;
    need(sq > 0, "실근이 없습니다.");
    return res(
      -sq,
      [E(`k^2+(t-${t2(a)})^2+${t2(b)}^2+(t-${t2(c)})^2`)],
      [E(`k^2+${b * b + (a - c) ** 2 / 2}`)],
      [eq("k", n(Math.sqrt(sq)))],
    );
  },
});
