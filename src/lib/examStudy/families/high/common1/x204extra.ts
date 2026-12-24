/**
 * HC10204 i의 거듭제곱 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다. 새 유형은 네
 * 문항(갈래 둘에 둘씩 — 갈래의 상한이 절반이다)이고, 문항 수는 유형의 수로 늘린다(총괄 2026-12-24).
 * 오답 설명은 그 보기의 값을 실제로 계산한 잘못이고(`highExpansionHC10204.test.ts`가 설명대로 다시 계산해 견준다),
 * 채점의 오류는 정답에 이르지 않으며 대안은 정답에 이른다.
 *
 * 세제곱하여 1이 되는 허수와 음수의 제곱근은 뒤 차시라 쓰지 않는다. 검산(check)은 풀이와 다른 길로 값을 구한다:
 * 지수의 나머지를 쓰지 않고 i를 지수만큼 실제로 곱하고, 1/i^k는 i^{3k}로 구한다.
 */
import { int, need, only, range, res } from "../check";
import { aim, seat } from "../more";
import { spec, type HighSpec, type Wrong } from "../spec";
import { gadd, gi, gmul, gpow, gs, gsame, type G } from "./equations/check";
import { flip, zadd, zmul, zp, zsub, zt, type Z } from "./equations/kit";
import { grid, nonzero, span, spread } from "./grid";

const EXP_ADD = "m2-01-05-c4";
const EXP_MUL = "m2-01-05-c5";
const DIVIDE = "h1-02-02-c1";
const ADD = "h1-02-02-c2";
const MULTIPLY = "h1-02-02-c3";
const CONJ_PAIR = "h1-02-03-c4";
const COMMON = "m3-02-02-c3";

/* ── 저작 쪽 계산: 지수를 4로 나눈 나머지로 값을 정한다. ── */
const UNITS: readonly Z[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const mod = (k: number, m = 4) => ((k % m) + m) % m;
const ip = (k: number): Z => UNITS[mod(k)];
const real = (v: number): Z => [v, 0];
const total = (zs: readonly Z[]) => zs.reduce<Z>(zadd, real(0));
const zpow = (z: Z, k: number): Z =>
  span(1, k).reduce<Z>((v) => zmul(v, z), real(1));
const withRest = (N: number, r: number) =>
  span(1, N).filter((k) => mod(k) === mod(r));
const firstSum = (N: number) => total(span(1, mod(N)).map(ip));
/** 첫 수 first부터 d씩 건너 N 이하에서 센 개수(«간격을 d로 보았다»는 오답의 값) */
const stride = (N: number, first: number, d: number) =>
  first > N ? 0 : Math.floor((N - first) / d) + 1;
/** 계수를 앞에 붙이는 글: 1은 «+», -1은 «-» */
export const cf = (c: number) =>
  c === 1 ? "+" : c === -1 ? "-" : c > 0 ? `+${c}` : `${c}`;
const coefOf = (s: string) => (s === "+" ? 1 : s === "-" ? -1 : int(s));
const w = (v: number) => (v < 0 ? `(${v})` : `${v}`);
const quot = (k: number) =>
  mod(k) ? `4\\times ${Math.floor(k / 4)}+${mod(k)}` : `4\\times ${k / 4}`;
const WORD = ["", "한", "두", "세"];
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(
    ([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))),
  );
};

/* ── 검산 쪽: 지수만큼 실제로 곱한다. ── */
const iv = (k: number) => gpow([0, 1], k);
const sc = (c: number, z: G): G => [c * z[0], c * z[1]];
/** 1/i^k = i^{4k}/i^k = i^{3k} */
const inv = (k: number) => iv(3 * k);

/* ── 기본 객관식: 계수가 붙은 연속한 세 거듭제곱 ── */
function threeWrongs(a: number, p: number, q: number) {
  const A = ip(a);
  const inner: Z = [1 - q, p];
  const v = zmul(A, inner);
  const list: Wrong[] = [
    [zt(zmul(A, [1 + q, p])), "괄호 안에서 $i^2$을 $1$로 계산했다."],
    [
      zt(zmul(ip(Math.floor(a / 4)), inner)),
      "지수를 $4$로 나눈 몫을 새 지수로 썼다.",
    ],
    [
      zt(zadd(A, [-q, p])),
      "뒤의 두 항을 묶지 않고 지수를 $1$, $2$로 보아 $i$, $i^2$으로 계산했다.",
    ],
    [
      zt(zmul(A, [1 - q, -p])),
      `둘째 항을 묶을 때 $i^{${a + 1}}=i^{${a}}\\times(-i)$로 보았다.`,
    ],
    [zt(zsub(real(0), v)), "묶어 낸 거듭제곱의 부호를 반대로 정했다."],
  ];
  return { A, inner, v, wrong: distinct(zt(v), list) };
}
const threeConsecutive = spec({
  key: "three-consecutive-with-coefficients",
  format: "객관식",
  difficulty: "기본",
  title: "계수가 붙은 연속한 세 거듭제곱의 합",
  ability: "calculation",
  plan: "가장 낮은 거듭제곱으로 묶어 괄호 안을 간단히 한 뒤 그 거듭제곱의 값을 곱한다.",
  why: "지수가 큰 세 항을 하나씩 구하지 않고 공통인 거듭제곱으로 묶어 한 번만 나머지를 따져야 한다.",
  concepts: [1, 2],
  pre: [EXP_ADD, ADD],
  prompt: "$i^{@}@i^{@}@i^{@}$의 값은?",
  args: [],
  more: {
    domain: "첫 지수 20~121, 둘째 · 셋째 항의 계수 ±1~4",
    when: "실제로 그렇게 계산한 오답이 넷 이상이다.",
    branch: "첫 거듭제곱이 실수 / 허수",
    load: "지수 121 이하",
    each: () =>
      spread(
        grid(
          [
            22, 23, 25, 28, 34, 37, 41, 47, 54, 56, 63, 69, 74, 85, 90, 97, 103,
            108, 118, 121,
          ],
          nonzero(4),
          nonzero(4),
        ).map(([a, p, q]) => [a, p, q] as [number, number, number]),
        "three-consecutive-with-coefficients",
      ),
    test: (a, p, q) => threeWrongs(a, p, q).wrong.length < 4 && "오답이 모자람",
    twin: (a, p, q) => [mod(a), p, q].join(","),
    count: 4,
  },
  make(a: number, p: number, q: number) {
    const { A, inner, v, wrong } = threeWrongs(a, p, q);
    const minusOne =
      q === 1 ? "+(-1)" : q === -1 ? "-(-1)" : `${cf(q)}\\times (-1)`;
    return {
      branch: A[1] ? "첫 거듭제곱이 허수" : "첫 거듭제곱이 실수",
      slots: [a, cf(p), a + 1, cf(q), a + 2],
      answer: `$${zt(v)}$`,
      steps: [
        `세 항을 $i^{${a}}$로 묶으면 $i^{${a}}(1${cf(p)}i${cf(q)}i^2)$이다.`,
        `$i^2=-1$이므로 괄호 안은 $1${cf(p)}i${minusOne}=${zt(inner)}$이다.`,
        `$i^4=1$이고 $${a}=${quot(a)}$이므로 $i^{${a}}=${zt(A)}$이다.`,
        `따라서 구하는 값은 $${zp(A)}\\times ${zp(inner)}=${zt(v)}$이다.`,
      ],
      wrong,
    };
  },
  check([a, cp, b, cq, c]) {
    const A = int(a);
    need(int(b) === A + 1 && int(c) === A + 2);
    const v = gadd(iv(A), sc(coefOf(cp), iv(A + 1)), sc(coefOf(cq), iv(A + 2)));
    return res(gs(v), { name: `i^{${A}}`, value: gs(iv(A)) });
  },
});

/* ── 기본 서술형: 역수의 거듭제곱의 합 ── */
function reciprocalSum(s: number, N: number) {
  const m = N - s + 1;
  const [q, r] = [Math.floor(m / 4), m % 4];
  const rest = span(N - r + 1, N);
  const v = total(rest.map((k) => ip(-k)));
  // 오류 «남은 항을 i^k로»가 정답과 같으면 쓰지 않는다.
  const slip = total(rest.map((k) => ip(k)));
  return { m, q, r, rest, v, slip };
}
const reciprocalPowers = spec({
  key: "sum-of-reciprocal-powers",
  format: "서술형",
  difficulty: "기본",
  title: "거듭제곱의 역수의 합",
  ability: "reasoning",
  plan: "1/i=-i임을 밝혀 역수를 -i의 거듭제곱으로 고치고, 연속한 네 항의 합이 0임을 이용하여 남은 항만 더한다.",
  why: "분모의 허수단위를 없애는 일과 거듭제곱의 주기를 이어서 써야 한다.",
  concepts: [2, 3],
  pre: [DIVIDE, COMMON],
  prompt:
    "$\\dfrac{1}{i^{@}}+\\dfrac{1}{i^{@}}+\\cdots+\\dfrac{1}{i^{@}}$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "첫 지수 2~12, 항의 수 9~40(4의 배수가 아님)",
    when: "남은 항을 i^k로 잘못 계산한 값이 정답과 다르다(채점 기준의 오류가 정답에 이르지 않게).",
    branch: "남는 항이 두 개 / 한 개 또는 세 개",
    load: "마지막 지수 51 이하",
    each: () =>
      spread(
        grid(span(2, 12), span(9, 40))
          .filter(([, m]) => m % 4 !== 0)
          .map(([s, m]) => [s, s + m - 1] as [number, number]),
        "sum-of-reciprocal-powers",
      ),
    test: (s, N) => {
      const { v, slip } = reciprocalSum(s, N);
      return zt(v) === zt(slip) && "오류가 정답과 같음";
    },
    twin: (s, N) => [mod(N), (N - s + 1) % 4].join(","),
    count: 4,
  },
  make(s: number, N: number) {
    const { m, q, r, rest, v } = reciprocalSum(s, N);
    const vs = rest.map((k) => ip(-k));
    return {
      branch: r === 2 ? "남는 항이 두 개" : "남는 항이 한 개 또는 세 개",
      slots: [s, s + 1, N],
      answer: `$${zt(v)}$`,
      steps: [
        [
          `$\\dfrac{1}{i}=\\dfrac{i}{i^2}=-i$이므로 $\\dfrac{1}{i^k}=(-i)^k$이다.`,
          `$\\dfrac{1}{i}=-i$는 구했으나 $\\dfrac{1}{i^k}=(-i)^k$로 이어 쓰지 않았다.`,
          `$i^4=1$에서 $\\dfrac{1}{i^k}=\\dfrac{i^{4k}}{i^k}=i^{3k}$로 고쳐도 된다.`,
          `$\\dfrac{1}{i}$을 $i$로 보았다.`,
        ],
        [
          `연속한 네 항의 합은 $(-i)^k\\{1+(-i)+(-i)^2+(-i)^3\\}=(-i)^k(1-i-1+i)=0$이다.`,
          // 검토 39~42: 부분 점수는 만점보다 덜 한 상태로 적는다.
          `까닭을 쓰지 않고 연속한 네 항의 합이 $0$이라고만 썼다.`,
          `$\\dfrac{1}{i^k}$을 공통인수로 묶어 $\\dfrac{1}{i^k}\\left(1+\\dfrac{1}{i}+\\dfrac{1}{i^2}+\\dfrac{1}{i^3}\\right)=\\dfrac{1}{i^k}(1-i-1+i)=0$으로 보아도 된다.`,
          `$k$에 한 수만 넣어 보고 모든 자연수에 대하여 성립한다고 했다.`,
        ],
        [
          `항의 수는 $${N}-${s}+1=${m}$이고, $${m}=4\\times ${q}+${r}$이다.`,
          `항의 수는 바르게 구했으나 $4$로 나눈 나머지를 잘못 구했다.`,
          `첫 항의 지수부터 $4$씩 건너뛰며 묶음의 첫 항을 세어도 된다.`,
          `항의 수를 $${N}-${s}=${m - 1}$로 세었다.`,
        ],
        `앞에서부터 네 항씩 묶으면 $${q}$묶음의 합이 모두 $0$이므로, 마지막 ${WORD[r]} 항만 남는다.`,
        [
          // 남은 항의 값에도 까닭을 적는다(검토 39~42 — (-i)⁴=1).
          `$(-i)^4=1$이므로 $(-i)^k$의 값은 $k$를 $4$로 나눈 나머지로 정해진다. 남은 항의 값은 ${rest.map((k) => `$\\dfrac{1}{i^{${k}}}=(-i)^{${k}}=${zt(ip(-k))}$`).join(", ")}이다.`,
          `남은 항이 무엇인지는 찾았으나 그 값을 잘못 구했다.`,
          `뒤에서부터 네 항씩 묶고 앞에 남은 항으로 계산해도 된다.`,
          `남은 항을 $\\dfrac{1}{i^k}$ 대신 $i^k$로 계산했다.`,
        ],
        r === 1
          ? `따라서 구하는 값은 남은 한 항의 값인 $${zt(v)}$이다.`
          : `따라서 구하는 값은 $${[
              vs
                .map(
                  (z, j) =>
                    (j && (zt(z).startsWith("-") ? `(${zt(z)})` : zt(z))) ||
                    zt(z),
                )
                .join("+"),
              zt(v),
            ]
              // 남은 항을 이은 식이 값과 글자까지 같으면 한 번만 쓴다(검토 40 — «-1+i=-1+i»).
              .filter((t, j, all) => all.indexOf(t) === j)
              .join("=")}$이다.`,
      ],
    };
  },
  check([s, s1, N]) {
    const [a, M] = [int(s), int(N)];
    need(int(s1) === a + 1 && M > a + 2);
    const ks = range(a, M);
    const rest = ks.slice(ks.length - (ks.length % 4));
    return res(
      gs(gadd(...ks.map(inv))),
      { name: "\\dfrac{1}{i}", value: gs(inv(1)) },
      0,
      ks.length,
      rest.map((k) => ({ name: `\\dfrac{1}{i^{${k}}}`, value: gs(inv(k)) })),
    );
  },
});

/* ── 응용 객관식: 거듭제곱과 그 역수의 합 ── */
function reciprocalWrongs(c: number, N: number) {
  const F = firstSum(N);
  const Gs = flip(F);
  const v = zadd(F, zmul(real(c), Gs));
  const F1 = firstSum(N - 1);
  const list: Wrong[] = [
    [zt(zmul(real(1 + c), F)), "$\\dfrac{1}{i^n}$을 $i^n$으로 보았다."],
    [
      zt(zsub(F, zmul(real(c), Gs))),
      "뒤의 합에 계수를 곱할 때 부호를 반대로 했다.",
    ],
    [zt(F), "역수의 합을 $0$으로 보았다."],
    [zt(zmul(real(c), Gs)), "거듭제곱의 합을 $0$으로 보았다."],
    [
      zt(zadd(F1, zmul(real(c), flip(F1)))),
      `마지막 항 $f(${N})$을 빠뜨리고 더했다.`,
    ],
    [zt(zsub(F, zmul(real(c), F))), "$\\dfrac{1}{i^n}$을 $-i^n$으로 보았다."],
  ];
  return { F, Gs, v, wrong: distinct(zt(v), list) };
}
const powerAndReciprocal = spec({
  key: "sum-of-power-and-reciprocal",
  format: "객관식",
  difficulty: "응용",
  title: "거듭제곱과 그 역수를 더한 식의 합",
  ability: "calculation",
  plan: "역수가 켤레복소수임을 이용해 두 합을 따로 구하고 계수를 곱해 더한다.",
  why: "1/i^n을 (-i)^n으로 바꾸어 두 거듭제곱의 합을 각각 네 항씩 묶어야 한다.",
  concepts: [2, 3],
  pre: [DIVIDE, CONJ_PAIR],
  prompt:
    "자연수 $n$에 대하여 $f(n)=i^n@\\dfrac{@}{i^n}$일 때, $f(1)+f(2)+f(3)+\\cdots+f(@)$의 값은?",
  args: [],
  more: {
    domain:
      "역수의 계수 ±2~5, 마지막 수 21~118에서 4로 나눈 나머지가 1 또는 2(나머지가 3이면 보기가 모두 실수라 작은 차례로 놓여 정답 자리가 쏠린다)",
    when: "실제로 그렇게 계산한 오답이 넷 이상이다.",
    branch: "남는 항이 하나 / 둘",
    load: "마지막 수 120 이하",
    each: () =>
      spread(
        grid(
          [2, 3, 4, 5, -2, -3, -4, -5],
          span(21, 118).filter((N) => N % 4 === 1 || N % 4 === 2),
        ),
        "sum-of-power-and-reciprocal",
      ),
    test: (c, N) => reciprocalWrongs(c, N).wrong.length < 4 && "오답이 모자람",
    twin: (c, N) => [c, mod(N)].join(","),
    count: 4,
  },
  make(c: number, N: number) {
    const { F, Gs, v, wrong } = reciprocalWrongs(c, N);
    const r = mod(N);
    const rest = span(N - r + 1, N);
    return {
      branch: mod(N) === 1 ? "남는 항이 하나" : "남는 항이 둘",
      slots: [c > 0 ? "+" : "-", Math.abs(c), N],
      answer: `$${zt(v)}$`,
      steps: [
        `$\\dfrac{1}{i}=\\dfrac{i}{i^2}=-i$이므로 $\\dfrac{1}{i^n}=(-i)^n$이다.`,
        `$i+i^2+i^3+i^4=0$이고 $(-i)+(-i)^2+(-i)^3+(-i)^4=0$이므로 두 합 모두 연속한 네 항의 합이 $0$이다.`,
        `$${N}=${quot(N)}$이므로 남는 것은 지수가 ${rest.map((k) => `$${k}$`).join(", ")}인 항이다. 따라서 $i+i^2+\\cdots+i^{${N}}=${zt(F)}$이고, $\\dfrac{1}{i}+\\dfrac{1}{i^2}+\\cdots+\\dfrac{1}{i^{${N}}}=${zt(Gs)}$이다.`,
        `그러므로 구하는 값은 $${zt(F)}${c > 0 ? "+" : "-"}${Math.abs(c)}\\times ${zp(Gs)}=${zt(v)}$이다.`,
      ],
      wrong,
    };
  },
  check([sg, ac, N]) {
    const c = (sg === "-" ? -1 : 1) * int(ac);
    const ks = range(1, int(N));
    const F = gadd(...ks.map(iv));
    const Gs = gadd(...ks.map(inv));
    return res(gs(gadd(F, sc(c, Gs))), gs(F), gs(Gs));
  },
});

/* ── 응용 단답형: 거듭제곱의 값에서 지수 찾기 ── */
const exponentFromValue = spec({
  key: "exponent-from-a-power-value",
  format: "단답형",
  difficulty: "응용",
  title: "거듭제곱의 값에서 지수 찾기",
  ability: "reasoning",
  plan: "네제곱이 -4임을 이용해 지수를 4로 나눈 나머지에 따라 값의 꼴(실수 · 순허수 · 그 밖)을 가르고, 몫을 정한다.",
  why: "값을 보고 지수의 나머지를 거꾸로 정한 뒤 몫까지 정해야 한다.",
  concepts: [4, 1],
  pre: [MULTIPLY, EXP_MUL],
  prompt: "$(@)^n=@$을 만족하는 자연수 $n$의 값을 구하시오.",
  args: [],
  more: {
    domain: "밑은 ±1±i, 지수는 짝수 4~18",
    when: "제곱이 ±2i, 네제곱이 -4라 값의 꼴과 크기로 지수가 하나로 정해진다.",
    branch: "값이 실수 / 순허수",
    load: "값의 절댓값 512 이하",
    each: () =>
      spread(
        grid(
          [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ] as Z[],
          [4, 6, 8, 10, 12, 14, 16, 18],
        ),
        "exponent-from-a-power-value",
      ),
    // -z는 짝수 제곱이 z와 같다.
    twin: (z, n) => [zt(zmul(z, z)), n].join(","),
    count: 4,
  },
  make(z: Z, n: number) {
    const sq = zmul(z, z);
    const V = zpow(z, n);
    const k = Math.floor(n / 4);
    const isReal = n % 4 === 0;
    return {
      branch: isReal ? "값이 실수" : "값이 순허수",
      slots: [zt(z), zt(V)],
      answer: `$${n}$`,
      steps: [
        `$(${zt(z)})^2=${zt(sq)}$이고 $(${zt(z)})^4=(${zt(sq)})^2=-4$이다.`,
        // 지수 0은 아직 배우지 않았다(검토 67~70): n이 1, 2, 3인 경우를 먼저 버리고 몫 k를 자연수로 둔다.
        `$n=1$, $2$, $3$일 때의 값은 차례로 $${zt(z)}$, $${zt(sq)}$, $${zt(zpow(z, 3))}$이므로 찾는 값이 아니다. 따라서 $n\\ge 4$이고, $n$을 $4$로 나눈 몫을 자연수 $k$라 하면 $(${zt(z)})^{4k}=(-4)^k$는 실수이다. 나머지가 $1$, $2$, $3$이면 여기에 차례로 $${zt(z)}$, $${zt(sq)}$, $${zt(zpow(z, 3))}$을 곱하므로, 값은 나머지가 $0$이면 실수, $2$이면 순허수이고, $1$이나 $3$이면 실수부분과 허수부분이 모두 $0$이 아니다.`,
        isReal
          ? `$${zt(V)}$는 실수이므로 $n=4k$이고, $(-4)^k=${V[0]}$에서 $k=${k}$이다.`
          : `$${zt(V)}$는 순허수이므로 $n=4k+2$이고, $(-4)^k\\times ${zp(sq)}=${zt(V)}$에서 $(-4)^k=${V[1] / sq[1]}$이므로 $k=${k}$이다.`,
        `따라서 $n=${isReal ? `4\\times ${k}` : `4\\times ${k}+2`}=${n}$이다.`,
      ],
    };
  },
  check([zs, Vs]) {
    const z = gi(String(zs));
    const V = gi(String(Vs));
    const n = only(range(1, 40).filter((k) => gsame(gpow(z, k), V)));
    return res(
      n,
      { name: `(${zs})^2`, value: gs(gmul(z, z)) },
      { name: `(${zs})^4`, value: gs(gpow(z, 4)) },
    );
  },
});

/* ── 응용 서술형: 켤레인 두 수의 짝수 제곱의 합이 0 이하인 지수의 개수 ── */
const conjugateEvenPowers = spec({
  key: "count-where-conjugate-even-powers-are-not-positive",
  format: "서술형",
  difficulty: "응용",
  title: "켤레인 두 수의 짝수 제곱의 합의 부호로 정하는 지수의 개수",
  ability: "reasoning",
  plan: "두 수를 제곱하여 ±2i의 거듭제곱의 합으로 고치고, n이 홀수인 경우와 짝수인 경우를 나누어 부호를 정한다.",
  why: "값이 0인 경우와 음수 · 양수인 경우를 가르고, 짝수인 경우는 다시 4로 나눈 나머지로 갈라 묻는 부호에 맞는 경우만 세어야 한다.",
  concepts: [4, 1],
  pre: [MULTIPLY, EXP_MUL],
  // 검토 71~74: 범위의 끝만 다른 넷이었다. 묻는 부호(0 이하 · 음수 · 양수)를 갈라 세는 경우가 다르게 한다.
  prompt: [
    "$(1+i)^{2n}+(1-i)^{2n}$의 값이 $0$ 이하가 되는 $@$ 이하의 자연수 $n$의 개수를 구하고, 그 과정을 서술하시오.",
    "$(1+i)^{2n}+(1-i)^{2n}$의 값이 음수가 되는 $@$ 이하의 자연수 $n$의 개수를 구하고, 그 과정을 서술하시오.",
    "$(1+i)^{2n}+(1-i)^{2n}$의 값이 양수가 되는 $@$ 이하의 자연수 $n$의 개수를 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "범위는 21~99. 0 이하는 4로 나눈 나머지가 1 · 2, 음수는 1, 양수는 3인 범위",
    when: "범위를 하나 키우면 개수가 하나 는다(그렇지 않은 범위는 빼었다). 채점 기준의 오류가 정답과 다르다.",
    branch: "묻는 부호가 0 이하 / 음수 / 양수",
    load: "범위 99 이하",
    each: () =>
      spread(
        grid([0, 1, 2], span(21, 99)).filter(([f, N]) =>
          f === 0 ? N % 4 === 1 || N % 4 === 2 : N % 4 === (f === 1 ? 1 : 3),
        ),
        "count-where-conjugate-even-powers-are-not-positive",
      ),
    // 묻는 부호와 범위의 나머지가 같으면 범위의 끝만 다른 같은 계산이다.
    twin: (f, N) => [f, N % 4].join(","),
    count: 4,
  },
  make(f: number, N: number) {
    const odd = Math.ceil(N / 2);
    const two = withRest(N, 2).length;
    const four = withRest(N, 0).length;
    const v = [odd + two, two, four][f];
    return {
      branch: ["묻는 부호가 0 이하", "묻는 부호가 음수", "묻는 부호가 양수"][f],
      form: f,
      slots: [N],
      answer: `$${v}$`,
      steps: [
        [
          `$(1+i)^2=2i$, $(1-i)^2=-2i$이므로 $(1+i)^{2n}+(1-i)^{2n}=(2i)^n+(-2i)^n=2^n\\{i^n+(-i)^n\\}$이다.`,
          `두 수의 제곱을 바르게 구했다.`,
          `$(1-i)^{2n}$이 $(1+i)^{2n}$의 켤레복소수임을 이용하여 실수부분의 두 배로 보아도 된다.`,
          `$i^2$을 $1$로 계산하여 $(1+i)^2=2+2i$로 보았다.`,
        ],
        [
          `$n$이 홀수이면 $(-i)^n=-i^n$이므로 값은 $0$이다.`,
          `$n$이 홀수일 때 $(-i)^n=-i^n$은 썼으나 값을 $0$으로 정리하지 않았다.`,
          `$n=1$, $n=3$을 넣어 값이 $0$임을 확인하고 지수가 $4$씩 커져도 같음을 밝혀도 되고, 실수부분의 두 배로 보았으면 $n$이 홀수일 때 $(2i)^n$이 순허수라 실수부분이 $0$임을 밝혀도 된다.`,
          f === 0
            ? `$n$이 홀수일 때 $(-i)^n=i^n$으로 보았다.`
            : `$n$이 홀수일 때도 값이 ${f === 1 ? "음수" : "양수"}가 될 수 있다고 보아 함께 세었다.`,
        ],
        [
          // 재검토 67~70: 나머지로 i^n을 정하는 까닭(i⁴=1)이 없었다.
          `$n$이 짝수이면 $(-i)^n=i^n$이므로 값은 $2^{n+1}i^n$이다. $i^4=1$이므로 $n$을 $4$로 나눈 나머지가 $0$이면 $i^n=1$이라 양수이고, $2$이면 $i^n=i^2=-1$이라 음수이다.`,
          `$n$이 짝수일 때 값을 $2^{n+1}i^n$으로 나타냈다.`,
          `$n=2$, $n=4$를 넣어 부호를 확인하고 지수가 $4$씩 커져도 부호가 같음을 밝혀도 되고, 실수부분의 두 배로 보았으면 $n$이 짝수일 때 $(2i)^n=2^ni^n$이 실수라 값이 $2^{n+1}i^n$임을 밝혀도 된다.`,
          `$n$이 짝수이면 값이 언제나 양수라고 보았다.`,
        ],
        f === 0
          ? [
              `$${N}$ 이하에서 홀수는 $${odd}$개이고, $4$로 나눈 나머지가 $2$인 수는 $2$, $6$, …, $${4 * two - 2}$의 $${two}$개이다.`,
              `두 경우 가운데 하나의 개수를 바르게 구했다.`,
              `자연수를 네 개씩 끊어 묶음마다 조건에 맞는 수를 세어도 된다.`,
              N % 4 === 1
                ? `홀수의 개수를 $${N}$의 절반을 버림한 값으로 세었다.`
                : `나머지가 $2$인 수의 개수를 $${N}$을 $4$로 나눈 몫으로 세었다.`,
            ]
          : f === 1
            ? [
                `값이 음수인 것은 $n$을 $4$로 나눈 나머지가 $2$일 때뿐이다. $${N}$ 이하에서 이러한 수는 $2$, $6$, …, $${4 * two - 2}$의 $${two}$개이다.`,
                `나머지가 $2$인 경우만 세어야 함을 알았으나 그 개수를 잘못 셌다.`,
                `자연수를 네 개씩 끊어 묶음마다 조건에 맞는 수를 세어도 된다.`,
                // 재검토 68: 범위를 4로 나눈 나머지가 1이면 «몫으로 센» 값이 정답과 같았다.
                `$n$이 짝수이면 값이 언제나 음수라고 보아 짝수 $${Math.floor(N / 2)}$개를 모두 세었다.`,
              ]
            : [
                `값이 양수인 것은 $n$이 $4$의 배수일 때뿐이다. $${N}$ 이하에서 이러한 수는 $4$, $8$, …, $${4 * four}$의 $${four}$개이다.`,
                `$4$의 배수만 세어야 함을 알았으나 그 개수를 잘못 셌다.`,
                `자연수를 네 개씩 끊어 묶음마다 조건에 맞는 수를 세어도 된다.`,
                `값이 $0$인 홀수의 경우까지 세었다.`,
              ],
        f === 0
          ? `따라서 구하는 개수는 $${odd}+${two}=${v}$이다.`
          : `따라서 구하는 개수는 $${v}$이다.`,
      ],
    };
  },
  check([N], form) {
    const M = int(N);
    // 2^n은 양수이므로 i^n+(-i)^n의 부호만 본다.
    const sign = (n: number) => gadd(iv(n), gpow([0, -1], n));
    const odd = range(1, M).filter((n) => gsame(sign(n), [0, 0]));
    const neg = range(1, M).filter((n) => sign(n)[1] === 0 && sign(n)[0] < 0);
    const pos = range(1, M).filter((n) => sign(n)[1] === 0 && sign(n)[0] > 0);
    const rows = [
      [odd.length + neg.length, [odd.length, neg.length]],
      [neg.length, [neg.length]],
      [pos.length, [pos.length]],
    ] as const;
    const [v, last] = rows[form ?? 0];
    return res(
      v,
      [
        { name: "(1+i)^2", value: gs(gmul([1, 1], [1, 1])) },
        { name: "(1-i)^2", value: gs(gmul([1, -1], [1, -1])) },
      ],
      0,
      // 값의 부호를 정하는 i^n의 값(나머지 2에서 -1, 4의 배수에서 1)
      { name: "i^n", value: gs(iv(form === 2 ? 4 : 2)) },
      [...last],
    );
  },
});

/* ── 심화하 객관식: i^n + c·i^{2n} + i^{3n}의 값이 주어진 수인 지수의 개수 ── */
/** i^n + c·i^{2n} + i^{3n} = T인 N 이하의 자연수의 개수(저작 쪽: 나머지로 값을 정한다) */
const sumHits = (c: number, T: number, N: number) =>
  span(1, N).filter((n) => {
    const x = ip(n);
    return (
      zt(zadd(zadd(x, zmul(real(c), zmul(x, x))), zmul(x, zmul(x, x)))) ===
      zt(real(T))
    );
  }).length;
/** 간격을 잘못 본 오답의 글 — 셈을 시작한 지수와 잘못 본 간격 */
const START = (first: number, d: number) =>
  `주어진 식의 값이 처음으로 주어진 값과 같아지는 지수 $${first}$에서 시작해 $${d}$씩 커질 때마다 주어진 값과 같아진다고 보았다.`;
/** 발문의 수 하나를 바꾼 식(절댓값을 1 키움 · 부호를 바꿈)의 개수가 정답과 같으면 그 문항은 쓰지 않는다. */
const grow = (v: number) => Math.sign(v) * (Math.abs(v) + 1);
function cubicSumCount(c: number, t: number, N: number) {
  // t=1: 값이 c-2(나머지 2), t=2: 값이 c+2(4의 배수). 값이 -c인 경우(나머지 1 · 3)는 오답이 겹쳐 쓰지 않는다.
  const T = t === 1 ? c - 2 : c + 2;
  const rest = t === 1 ? 2 : 0;
  const v = sumHits(c, T, N);
  const list: Wrong[] =
    t === 1
      ? [
          [
            withRest(N, 0).length,
            "$x=-1$일 때의 값과 $x=1$일 때의 값을 서로 바꾸었다.",
          ],
          [
            Math.floor(N / 2),
            "$i^n=-1$이 되는 경우를 $n$이 짝수인 경우로 보았다.",
          ],
          [
            Math.floor(N / 4),
            "나머지가 $2$인 수의 개수를 범위를 $4$로 나눈 몫으로 세었다.",
          ],
          [v - 1, "$n=2$를 빠뜨리고 세었다."],
          [
            Math.ceil(N / 2),
            "$x=-1$일 때의 값과 $x=i$, $x=-i$일 때의 값을 서로 바꾸었다.",
          ],
          [N - v, "조건에 맞지 않는 자연수의 개수를 세었다."],
          // 정답의 위 · 아래에 실제로 잘못 센 값이 고루 있어야 정답 자리가 쏠리지 않는다.
          [
            v + withRest(N, 0).length,
            "$x=-1$일 때와 $x=1$일 때를 모두 세었다.",
          ],
          // 간격을 잘못 본 값은 조건에 맞는 첫 수부터 센다(검토 83 — 2, 10, …).
          // 총괄 12-24: 72 ④처럼 셈을 시작한 지수를 적는다(값은 그대로).
          [stride(N, 2, 8), START(2, 8)],
        ]
      : [
          [
            withRest(N, 2).length,
            "$x=1$일 때의 값과 $x=-1$일 때의 값을 서로 바꾸었다.",
          ],
          [
            Math.floor(N / 2),
            "$i^n=1$이 되는 경우를 $n$이 짝수인 경우로 보았다.",
          ],
          [
            Math.ceil(N / 2),
            "$x=1$일 때의 값과 $x=i$, $x=-i$일 때의 값을 서로 바꾸었다.",
          ],
          [v + 1, "$n=0$도 $4$의 배수로 보아 세었다."],
          [N - v, "조건에 맞지 않는 자연수의 개수를 세었다."],
          [v - 1, "$n=4$를 빠뜨리고 세었다."],
          [stride(N, 4, 8), START(4, 8)],
        ];
  const fragile = [
    sumHits(c, T, N + 1),
    sumHits(grow(c), T, N),
    sumHits(-c, T, N),
    sumHits(c, grow(T), N),
    sumHits(c, -T, N),
  ].includes(v);
  return {
    T,
    rest,
    v,
    fragile,
    wrong: distinct(
      String(v),
      list.filter(([x]) => Number(x) > 0),
    ),
  };
}
const cubicSumOfPowers = spec({
  key: "count-of-exponents-for-a-power-sum-value",
  format: "객관식",
  difficulty: "심화하",
  title: "세 거듭제곱의 합이 주어진 값이 되는 지수의 개수",
  ability: "problem_solving",
  plan: "i^n을 한 문자로 놓아 네 경우의 값을 모두 구하고, 주어진 값이 나오는 나머지를 찾아 범위 안의 수를 센다.",
  why: "세 거듭제곱을 한 문자의 식으로 바꾸고, 네 경우의 값을 모두 구해 주어진 값이 나오는 경우만 골라야 한다.",
  concepts: [1, 2],
  pre: [EXP_MUL, ADD],
  prompt: "$i^n@i^{2n}+i^{3n}=@$을 만족하는 $@$ 이하의 자연수 $n$의 개수는?",
  args: [],
  more: {
    domain:
      "가운데 계수 ±2~6, 주어진 값은 c-2(나머지 2) 또는 c+2(4의 배수), 범위 30~120의 홀수(짝수면 «짝수 · 홀수로 봄» 두 오답이 같다)",
    when: "가운데 계수가 ±1이면 두 경우의 값이 겹쳐 빼었다. 범위 · 계수 · 값을 하나 바꾸면 개수가 달라진다. 실제로 그렇게 센 오답이 넷 이상이다.",
    branch: "값이 나머지가 2인 지수에서 나옴 / 4의 배수인 지수에서 나옴",
    load: "범위 120 이하",
    each: () =>
      spread(
        grid(
          [2, 3, 4, 5, 6, -2, -3, -4, -5, -6],
          [1, 2],
          span(30, 120).filter((N) => N % 2 === 1),
        ).map(
          ([c, t, N]) =>
            [c, t, N, seat([c, t, N])] as [number, number, number, number],
        ),
        "count-of-exponents-for-a-power-sum-value",
      ),
    test: (c, t, N) => {
      const { wrong, fragile } = cubicSumCount(c, t, N);
      return (
        (wrong.length < 4 && "오답이 모자람") ||
        (fragile && "발문의 수를 바꾸어도 개수가 같음")
      );
    },
    twin: (c, t, N) => [c, t, mod(N)].join(","),
    count: 4,
  },
  make(c: number, t: number, N: number, under: number) {
    const { T, rest, v, wrong } = cubicSumCount(c, t, N);
    const desc =
      rest === 0 ? "$n$이 $4$의 배수" : "$n$을 $4$로 나눈 나머지가 $2$";
    const hits = withRest(N, rest);
    return aim(
      {
        branch:
          rest === 2
            ? "값이 나머지가 2인 지수에서 나옴"
            : "값이 4의 배수인 지수에서 나옴",
        slots: [cf(c), T, N],
        answer: `$${v}$`,
        steps: [
          `$i^n=x$라 하면 $i^{2n}=x^2$, $i^{3n}=x^3$이고, $i^4=1$이므로 $x$의 값은 $n$을 $4$로 나눈 나머지가 $1$, $2$, $3$, $0$일 때 차례로 $i$, $-1$, $-i$, $1$이다.`,
          `$x=i$이면 $i+${w(c)}\\times (-1)+(-i)=${-c}$이고, $x=-1$이면 $-1+${w(c)}\\times 1+(-1)=${c - 2}$이다.`,
          `$x=-i$이면 $-i+${w(c)}\\times (-1)+i=${-c}$이고, $x=1$이면 $1+${w(c)}+1=${c + 2}$이다.`,
          `따라서 값이 $${T}$인 것은 ${desc}일 때이다.`,
          `$${N}$ 이하에서 이러한 자연수는 ${hits
            .slice(0, 3)
            .map((k) => `$${k}$`)
            .join(", ")}, …, $${hits.at(-1)}$의 $${v}$개이다.`,
        ],
        wrong,
      },
      under,
    );
  },
  check([cs, T, N]) {
    const c = coefOf(String(cs));
    const goal: G = [int(T), 0];
    const hit = range(1, int(N)).filter((n) =>
      gsame(gadd(iv(n), sc(c, iv(2 * n)), iv(3 * n)), goal),
    );
    return res(hit.length, -c, c - 2, c + 2);
  },
});

/* ── 기본 단답형: 두 거듭제곱의 합의 제곱 ── */
const squareOfTwo = spec({
  key: "square-of-a-sum-of-two-powers",
  format: "단답형",
  difficulty: "기본",
  title: "두 거듭제곱의 합의 제곱",
  ability: "calculation",
  plan: "두 거듭제곱의 값을 지수를 4로 나눈 나머지로 먼저 구해 괄호 안을 복소수 하나로 만든 뒤 제곱한다.",
  why: "지수가 큰 거듭제곱을 간단히 하고, 복소수의 제곱을 i²=-1로 정리해야 한다.",
  concepts: [1, 2],
  pre: [EXP_ADD, MULTIPLY],
  prompt: "$(i^{@}@i^{@})^2$의 값을 구하시오.",
  args: [],
  more: {
    domain: "두 지수 10~99, 둘째 항의 계수 ±1~3",
    when: "두 지수의 홀짝이 달라 괄호 안이 실수부분과 허수부분을 모두 갖는다.",
    branch: "첫 거듭제곱이 실수 / 허수",
    load: "지수 99 이하",
    each: () =>
      spread(
        grid(
          [14, 23, 30, 37, 41, 46, 55, 62, 67, 73, 78, 85, 90, 97],
          [19, 26, 32, 39, 44, 51, 57, 64, 70, 75, 83, 88, 94],
          nonzero(3),
        ),
        "square-of-a-sum-of-two-powers",
      ),
    test: (a, b) => mod(a) % 2 === mod(b) % 2 && "두 거듭제곱이 같은 꼴",
    twin: (a, b, p) => [mod(a), mod(b), p].join(","),
    count: 4,
  },
  make(a: number, b: number, p: number) {
    const [X, Y] = [ip(a), ip(b)];
    const inner = zadd(X, zmul(real(p), Y));
    const v = zmul(inner, inner);
    return {
      branch: X[1] ? "첫 거듭제곱이 허수" : "첫 거듭제곱이 실수",
      slots: [a, cf(p), b],
      answer: `$${zt(v)}$`,
      steps: [
        `$i^4=1$이고 $${a}=${quot(a)}$이므로 $i^{${a}}=${zt(X)}$이다.`,
        `같은 까닭으로 $${b}=${quot(b)}$에서 $i^{${b}}=${zt(Y)}$이다.`,
        `괄호 안은 $${[
          `${zt(X)}${Math.abs(p) === 1 ? cf(p) : `${cf(p)}\\times `}${zp(Y)}`,
          zt(inner),
        ]
          .filter((t, j, all) => all.indexOf(t) === j)
          .join("=")}$이다.`,
        `따라서 구하는 값은 $(${zt(inner)})^2=${zt(v)}$이다.`,
      ],
    };
  },
  check([a, cp, b]) {
    const [A, B] = [int(a), int(b)];
    const inner = gadd(iv(A), sc(coefOf(String(cp)), iv(B)));
    return res(
      gs(gmul(inner, inner)),
      { name: `i^{${A}}`, value: gs(iv(A)) },
      { name: `i^{${B}}`, value: gs(iv(B)) },
    );
  },
});

/* ── 심화하 단답형: 제곱수를 지수로 하는 거듭제곱의 합 ── */
const squareExponents = spec({
  key: "sum-of-powers-with-square-exponents",
  format: "단답형",
  difficulty: "심화하",
  title: "제곱수를 지수로 하는 거듭제곱의 합",
  ability: "reasoning",
  plan: "지수 k²을 4로 나눈 나머지가 k의 홀짝에 따라 0 또는 1임을 밝히고, 홀수와 짝수의 개수를 센다.",
  why: "지수가 규칙적으로 커지지 않아 네 항씩 묶을 수 없으므로, 제곱수를 4로 나눈 나머지를 직접 따져야 한다.",
  concepts: [1, 4],
  pre: [EXP_MUL, ADD],
  prompt: "$i^{@^2}+i^{@^2}+i^{@^2}+\\cdots+i^{@^2}$의 값을 구하시오.",
  args: [],
  more: {
    domain: "첫 수 2~9, 끝 수 30~80",
    when: "첫 수와 끝 수를 하나 바꾸면 값이 달라진다.",
    branch: "끝 수가 홀수 / 짝수",
    load: "끝 수 80 이하",
    each: () =>
      spread(
        grid(span(2, 9), span(30, 80)),
        "sum-of-powers-with-square-exponents",
      ),
    twin: (s, N) => [s % 2, N % 2].join(","),
    count: 4,
  },
  make(s: number, N: number) {
    const ks = span(s, N);
    const o = ks.filter((k) => k % 2).length;
    const e = ks.length - o;
    const v: Z = [e, o];
    return {
      branch: N % 2 ? "끝 수가 홀수" : "끝 수가 짝수",
      slots: [s, s + 1, s + 2, N],
      answer: `$${zt(v)}$`,
      steps: [
        `자연수 $k$가 짝수이면 $k=2m$으로 놓을 때 $k^2=4m^2$이므로 $i^{k^2}=(i^4)^{m^2}=1$이다.`,
        `$k$가 홀수이면 $k=2m+1$로 놓을 때 $k^2=4(m^2+m)+1$이므로 $i^{k^2}=i$이다.`,
        `$${s}$부터 $${N}$까지의 자연수 가운데 홀수는 $${o}$개, 짝수는 $${e}$개이다.`,
        `따라서 구하는 값은 $${e}\\times 1+${o}\\times i=${zt(v)}$이다.`,
      ],
    };
  },
  check([s, s1, s2, N]) {
    const [a, M] = [int(s), int(N)];
    need(int(s1) === a + 1 && int(s2) === a + 2 && M > a + 3);
    const ks = range(a, M);
    const odd = ks.filter((k) => k % 2).length;
    return res(gs(gadd(...ks.map((k) => iv(k * k)))), odd, ks.length - odd);
  },
});

export const x204Extra: readonly HighSpec[] = [
  squareOfTwo,
  squareExponents,
  threeConsecutive,
  reciprocalPowers,
  powerAndReciprocal,
  exponentFromValue,
  conjugateEvenPowers,
  cubicSumOfPowers,
];
