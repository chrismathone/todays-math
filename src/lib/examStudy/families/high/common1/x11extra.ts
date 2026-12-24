/**
 * HC10111 인수분해(곱셈공식의 역) — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p11.ts`의 유형과 «주어진 것 → 묻는 것»이 다른 구조를 둔다. `args`는 비우고 `more`로 조건을 고른다. 각
 * 구조의 머리 주석에 «무엇이 새로운가»와 가까운 공개 유형을 적는다. 부분 점수는 «덜 된 상태», 흔한 오류는 정답에
 * 이르지 않는 값, 대안은 정답에 이르는 다른 길, 오답 설명은 그 보기의 값을 계산한 까닭이다.
 *
 * 도구: 세 항의 합의 제곱, 세제곱의 합과 차, 일차식의 세제곱, 세 문자의 세제곱 공식, a⁴+a²b²+b⁴의 인수분해와 이를
 * 쓴 수의 성질. 인수정리로 하는 인수분해(HC10113)와 조립제법(HC10106)은 쓰지 않는다.
 *
 * 열쇠: 같은 식을 다른 값으로 묻는 문항은 «같은 수» 열쇠를 공개 유형과 함께 쓴다 — 일차식의 세제곱은 `c1:`
 * (four-terms-into-one-cube), 세제곱의 합과 차는 `c3:`(factor-of-two-cubes), 네제곱식은 `f4:`
 * (explain-the-fourth-power-formula), 이웃한 두 차는 `gp:`(sum-from-gaps-and-cubes).
 */
import {
  E,
  coef,
  cubeRoot,
  eq,
  int,
  need,
  only,
  put,
  range,
  res,
  same,
  squareRoot,
  times,
} from "../check";
import { P, sgn, wrap } from "../mp";
import { seat, signSafe } from "../more";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { sign } from "./kit";
import { V, X } from "./linear";
import { squareFreePart } from "./same";
import { gcd, least, turn } from "./x10kit";

const EXPAND = "m2-01-08-c1";
const GAP = "m3-02-02-c6";
const ZERO = "m3-03-01-c4";
const DIVISORS = "m1-01-02-c5";

const Y = V("y");
const sorted = (...vs: number[]) => [...vs].sort((x, y) => x - y).join(",");
/** 두 수의 짝을 순서 · 부호 바꾸기로 지운 열쇠(`x11.ts`의 것과 같다) */
const pairKey = (a: number, b: number) =>
  least(`${a},${b}`, `${b},${a}`, `${-a},${-b}`, `${-b},${-a}`);
/** 이웃한 두 차의 열쇠(sum-from-gaps-and-cubes와 같다) */
const gapKey = (p: number, k: number) =>
  `gp:${least(`${p},${k}`, `${-k},${-p}`, `${-p},${-k}`, `${k},${p}`)}`;
/** 정답과 다르고 서로 다른 잘못의 수 */
const real = (out: unknown, ws: readonly (readonly [unknown, string])[]) =>
  new Set(ws.map(([v]) => v).filter((v) => v !== out)).size;
/** 계수 c를 문자 앞에 붙인다(1이면 생략, -1이면 -만). */
const cf = (c: number, rest: string) =>
  c === 1 ? rest : c === -1 ? `-${rest}` : `${c}${rest}`;

const drafted: HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 양 끝 항(세제곱수)만 주고 가운데 두 계수를 묻는다. 공개한 four-terms-into-one-cube는 네 항을 다 주고
   * 밑을 묻는다(같은 밑은 «같은 수» 열쇠 c1이 막는다). */
  spec<[number, number]>({
    key: "one-cube-from-ends",
    format: "객관식",
    difficulty: "기본",
    title: "양 끝 항으로 정하는 일차식의 세제곱",
    ability: "understanding",
    plan: "양 끝 항을 세제곱으로 고쳐 일차식을 정하고, 펼친 식의 가운데 두 계수를 읽는다.",
    why: "세제곱근으로 일차식을 정하고 일차식의 세제곱 공식을 거꾸로 쓴다.",
    concepts: [3],
    pre: [EXPAND, "m3-02-02-c1"],
    prompt:
      "다항식 $@$가 정수 $m$, $n$에 대하여 $(mx+n)^3$으로 인수분해될 때, 상수 $a$, $b$에 대하여 $a+b$의 값은?",
    args: [],
    more: {
      domain: "x의 계수 p는 2~4, 상수 q는 ±1~5",
      when: "p와 q가 서로소이고(아니면 식 전체의 배수) 실제 잘못 넷 이상이 서로 다르고 정답과 다르다.",
      branch: "상수항이 양수 / 음수",
      load: "답의 절댓값 400 이하",
      each: () => spread(grid(span(2, 4), nonzero(5)), "one-cube-from-ends"),
      test: (p, q) =>
        (gcd(p, q) !== 1 && "식 전체의 배수") ||
        (real(3 * p * q * (p + q), ends(p, q)) < 4 && "오답이 겹침"),
      // 밑의 짝(c1)을 four-terms-into-one-cube · value-of-a-four-term-cube와 나눠 쓴다.
      count: 4,
      // x를 -x로 바꾸고 식 전체에 -1을 곱하면 q의 부호만 바뀐다.
      twin: (p, q) => `${p},${Math.abs(q)}`,
      same: (p, q) => [`c1:${pairKey(p, q)}`],
    },
    make(p, q) {
      const [a, b] = [3 * p * p * q, 3 * p * q * q];
      const out = a + b;
      // 정답과 그 부호를 바꾼 값만 짝으로 남으면 그 오답을 걷는다(HC10104 재검토 5).
      return signSafe(
        {
          branch: sign(q, "상수항"),
          slots: [`${p ** 3}x^3+ax^2+bx${sgn(q ** 3)}`],
          answer: `$${out}$`,
          steps: [
            `$${p ** 3}x^3=(${p}x)^3$, $${q ** 3}=${wrap(q)}^3$이고 정수의 세제곱이 같으면 두 정수가 같으므로 $m=${p}$, $n=${q}$이다.`,
            `$(${p}x${sgn(q)})^3=${p ** 3}x^3+3\\times ${p}^2\\times ${wrap(q)}x^2+3\\times ${p}\\times ${wrap(q)}^2x${sgn(q ** 3)}$이므로 $a=${a}$, $b=${b}$이다.`,
            `따라서 $a+b=${a}${sgn(b)}=${out}$이다.`,
          ],
          wrong: ends(p, q),
        },
        seat([p, q]),
      );
    },
    check([F]) {
      const f = E(F);
      const p = cubeRoot(int(coef(f, "x", 3)));
      const q = cubeRoot(int(coef(f, "x", 0)));
      const g = E(`(${p}x+(${q}))^3`);
      const [a, b] = [int(coef(g, "x", 2)), int(coef(g, "x", 1))];
      need(same(put(put(f, "a", a), "b", b), g));
      return res(a + b, eq("m", p), eq("n", q), eq("a", a), eq("b", b));
    },
  }),

  /* 새로운 것: 세제곱의 합과 차를 인수분해한 두 인수의 계수의 합을 묻는다. 공개한 factor-of-two-cubes는 인수를
   * 고른다(같은 식은 «같은 수» 열쇠 c3이 막는다). */
  spec<[number, number]>({
    key: "coefficients-of-cube-factors",
    format: "객관식",
    difficulty: "기본",
    title: "세제곱의 합과 차를 인수분해한 두 인수의 계수",
    ability: "understanding",
    plan: "두 항을 세제곱으로 고쳐 공식에 넣고, 두 인수의 계수를 읽어 더한다.",
    why: "공식의 일차식과 이차식 인수의 부호를 바르게 정한다.",
    concepts: [2],
    pre: [EXPAND, "m3-02-02-c1"],
    prompt:
      "다항식 $@$를 인수분해하면 $(ax+by)(cx^2+dxy+ey^2)$일 때, 정수 $a$, $b$, $c$, $d$, $e$에 대하여 $a+b+c+d+e$의 값은? (단, $a>0$)",
    args: [],
    more: {
      // x의 계수가 1이면 합과 차의 공식을 맞바꾸어 써도, x²의 계수를 제곱하지 않아도 정답이 나온다(HC10111 검토 5 —
      // x³+y³은 차의 공식으로 풀어도 3). 그래서 2부터 둔다.
      domain: "x의 계수 p는 2~4, y의 계수 k는 ±1~5",
      when: "p와 |k|가 서로소이고, 실제 잘못 넷이 서로 다르고 정답과 다르다.",
      branch: "세제곱의 합 / 차",
      load: "계수 125 이하",
      each: () =>
        spread(grid(span(2, 4), nonzero(5)), "coefficients-of-cube-factors"),
      test: (p, k) =>
        (gcd(p, k) !== 1 && "식 전체의 배수") ||
        (real(p + k + p * p - p * k + k * k, factors(p, k)) < 4 &&
          "오답이 겹침"),
      // 밑의 짝(c3)을 factor-of-two-cubes와 나눠 쓴다. 풀이의 판단이 같은 묶음은 다섯까지(총괄 기준)이고,
      // 두 갈래에 갈래 상한(절반)이 걸려 넷이다. 이 파일의 다른 새 구조도 같은 까닭으로 넷이다.
      count: 4,
      twin: (p, k) => `${sorted(p, Math.abs(k))}|${Math.sign(k)}`,
      same: (p, k) => [`c3:${sorted(p, Math.abs(k))}|${Math.sign(k)}`],
    },
    make(p, k) {
      const [A, B] = [X.times(p), Y.times(k)];
      const F = A.pow(3).plus(B.pow(3));
      const M = A.pow(2).minus(A.times(B)).plus(B.pow(2));
      const out = p + k + p * p - p * k + k * k;
      return turn(
        {
          branch: k > 0 ? "세제곱의 합" : "세제곱의 차",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            `$${F.tex}=(${A.tex})^3${k > 0 ? "+" : "-"}${Math.abs(k) === 1 ? "y" : `(${Math.abs(k)}y)`}^3$이므로 세제곱의 ${k > 0 ? "합" : "차"}의 공식을 쓴다.`,
            `$${F.tex}=(${A.plus(B).tex})(${M.tex})$이고, 이차식인 인수의 가운데 항의 부호는 일차식의 부호와 반대이다.`,
            `$a=${p}$, $b=${k}$, $c=${p * p}$, $d=${-p * k}$, $e=${k * k}$이므로 $a+b+c+d+e=${out}$이다.`,
          ],
          wrong: factors(p, k),
        },
        p,
        k,
      );
    },
    check([F]) {
      const f = put(E(F), "y", 1);
      const p = cubeRoot(int(coef(f, "x", 3)));
      const k = cubeRoot(int(coef(f, "x", 0)));
      const L1 = E(`${p}x+(${k})y`);
      const M = E(`${p * p}x^2-(${p * k})xy+(${k * k})y^2`);
      need(same(times(L1, M), E(F)));
      return res(
        p + k + p * p - p * k + k * k,
        eq("a", p),
        eq("b", k),
        eq("d", -p * k),
      );
    },
  }),

  /* ── 기본 · 단답형 ──
   * square-of-three-with-a-lead(x의 계수가 정해진 세 항의 합의 제곱)는 걷었다 — six-terms-into-one-square를 넓힌
   * 다섯과 판단이 같다(HC10111 검토 4: 15~23은 다섯만). 비슷한 것으로 채우지 않는다. */

  /* ── 기본 · 서술형 ──
   * 새로운 것: 수의 세제곱의 합과 차가 두 수의 합과 차로 나누어떨어짐을 설명하고 몫을 구한다. 공개한
   * split-a-number-by-the-fourth-power는 네제곱식을 쓴다. */
  spec<[number, number, number]>({
    key: "quotient-of-a-cube-sum",
    format: "서술형",
    difficulty: "기본",
    title: "세제곱의 합과 차를 두 수의 합과 차로 나눈 몫",
    ability: "reasoning",
    plan: "세제곱의 합과 차의 공식에 두 수를 넣어 일차식인 인수가 나누는 수임을 보이고 몫을 계산한다.",
    why: "문자의 공식을 수에 써서 나누어떨어짐과 몫을 함께 밝힌다.",
    concepts: [2, 6],
    pre: [EXPAND, DIVISORS],
    prompt:
      "인수분해 공식을 이용하여 $@^3@^3$이 $@$로 나누어떨어짐을 설명하고, 그 몫을 구하시오.",
    args: [],
    more: {
      domain:
        "합인 경우 두 수의 합은 20, 30, 40, 50, 100이고 작은 수는 1~9, 차인 경우 두 수의 차는 2~9이고 작은 수는 11~49",
      when: "큰 수가 두 자리 수이다.",
      branch: "세제곱의 합 / 차",
      load: "몫 10000 이하",
      each: () =>
        spread(
          [
            ...grid([20, 30, 40, 50, 100], span(1, 9)).map(
              ([D, v]) => [D - v, v, 1] as [number, number, number],
            ),
            ...grid(span(2, 9), span(11, 49)).map(
              ([D, v]) => [v + D, v, -1] as [number, number, number],
            ),
          ],
          "quotient-of-a-cube-sum",
        ),
      test: (m, v, s) =>
        (m < 10 || m > 99 ? "두 자리 수가 아님" : false) ||
        (m * m - s * m * v + v * v > 10000 && "값이 큼"),
      count: 4,
      twin: (m, v, s) => `${m},${v},${s}`,
      same: (m, v, s) => [`qc:${m},${v},${s}`],
    },
    make(m, v, s) {
      const op = s > 0 ? "+" : "-";
      const back = s > 0 ? "-" : "+";
      const D = m + s * v;
      const Q = m * m - s * m * v + v * v;
      const name = s > 0 ? "합" : "차";
      return {
        branch: `세제곱의 ${name}`,
        slots: [m, `${op}${v}`, D],
        answer: `$${Q}$`,
        steps: [
          `세제곱의 ${name}의 인수분해 공식을 수에 쓴다.`,
          [
            `$a^3${op}b^3=(a${op}b)(a^2${back}ab+b^2)$에 $a=${m}$, $b=${v}$를 넣으면 $${m}^3${op}${v}^3=(${m}${op}${v})(${m}^2${back}${m}\\times ${v}+${v}^2)$이다.`,
            `세제곱의 ${name}의 공식을 쓸 수 있음을 밝혔다.`,
            `$x^3${op}${v}^3=(x${op}${v})(x^2${back}${v}x+${v * v})$로 인수분해한 뒤 $x=${m}$을 넣어도 된다.`,
            `이차식인 인수를 $a^2${op}ab+b^2$으로 놓아 가운데 항의 부호를 틀렸다.`,
          ],
          [
            `$${m}${op}${v}=${D}$이고 둘째 인수는 자연수이므로 $${m}^3${op}${v}^3$은 $${D}$로 나누어떨어진다.`,
            `일차식인 인수의 값이 $${D}$임을 밝혔다.`,
            `둘째 인수가 정수이므로 $${m}^3${op}${v}^3$이 $${D}$와 정수의 곱임을 써도 된다.`,
            `둘째 인수가 정수임을 밝히지 않았다(답이 맞아도 이 기준의 점수를 주지 않는다).`,
          ],
          [
            `몫은 둘째 인수 $${m}^2${back}${m}\\times ${v}+${v}^2=${m * m}${back}${m * v}+${v * v}=${Q}$이다.`,
            `몫이 둘째 인수임을 썼으나 값을 구하지 않았다.`,
            `둘째 인수를 $(${m}${op}${v})^2${back}3\\times ${m}\\times ${v}=${D * D}${back}${3 * m * v}$로 계산해도 된다.`,
            `가운데 항을 빠뜨리고 $${m}^2+${v}^2=${m * m + v * v}$로 계산하였다.`,
          ],
          `따라서 $${m}^3${op}${v}^3$은 $${D}$로 나누어떨어지고 그 몫은 $${Q}$이다.`,
        ],
      };
    },
    check([a, b, d]) {
      const [m, w, D] = [int(a), int(E(`0${b}`)), int(d)];
      const V3 = m ** 3 + Math.sign(w) * Math.abs(w) ** 3;
      need(D === m + w && V3 % D === 0);
      const Q = V3 / D;
      return res(Q, eq("b", Math.abs(w)), D, Q);
    },
  }),

  /* 새로운 것: 네 항을 일차식의 세제곱으로 인수분해한 뒤 그 결과로 큰 수를 넣은 값을 구한다. 공개한
   * four-terms-into-one-cube는 밑의 합을 묻는다(같은 밑은 «같은 수» 열쇠 c1이 막는다). */
  spec<[number, number, number, number]>({
    key: "value-of-a-four-term-cube",
    format: "서술형",
    difficulty: "기본",
    title: "일차식의 세제곱으로 인수분해하여 구하는 식의 값",
    ability: "problem_solving",
    plan: "네 항이 일차식의 세제곱을 펼친 꼴임을 보이고, 일차식의 값을 먼저 구해 세제곱한다.",
    why: "인수분해한 꼴이 대입을 간단히 함을 쓴다.",
    concepts: [3],
    pre: [EXPAND, "m3-02-02-c1"],
    prompt:
      "다항식 $@$를 인수분해하고, 이를 이용하여 $x=@$, $y=@$일 때 이 다항식의 값을 구하시오. 그 과정도 서술하시오.",
    args: [],
    more: {
      domain:
        "x의 계수 p는 1~3, y의 계수 q는 ±1~4, 일차식의 값 t는 ±2~5, x의 값은 7~25",
      when: "p와 |q|가 서로소이고 y의 값이 0이 아닌 정수이다.",
      branch: "y의 계수가 양수 / 음수",
      load: "y의 값의 절댓값 80 이하",
      each: () =>
        spread(
          grid(
            span(1, 3),
            nonzero(4),
            [-5, -4, -3, -2, 2, 3, 4, 5],
            span(7, 25),
          ),
          "value-of-a-four-term-cube",
        ),
      test: (p, q, t, x) => {
        const y = (t - p * x) / q;
        return (
          (gcd(p, q) !== 1 && "식 전체의 배수") ||
          (!Number.isInteger(y) || y === 0 ? "y가 정수가 아님" : false) ||
          (Math.abs(y) > 80 && "값이 큼")
        );
      },
      // 밑의 짝(c1)을 four-terms-into-one-cube · one-cube-from-ends와 나눠 쓴다.
      count: 4,
      // y를 -y로 바꾸면 q와 y의 부호가 함께 바뀐다. x, y의 값은 답에 쓰이지 않는다.
      twin: (p, q, t) => `${p},${Math.abs(q)},${t}`,
      same: (p, q) => [`c1:${pairKey(p, q)}`],
    },
    make(p, q, t, x) {
      const y = (t - p * x) / q;
      const A = X.times(p).plus(Y.times(q));
      const F = A.pow(3);
      const [ax, by] = [cf(p, "x"), cf(Math.abs(q), "y")];
      const px = p === 1 ? "x" : `(${ax})`;
      const qy = Math.abs(q) === 1 ? "y" : `(${by})`;
      return {
        branch: q > 0 ? "y의 계수가 양수" : "y의 계수가 음수",
        slots: [F.tex, x, y],
        answer: `$(${A.tex})^3$, $${t ** 3}$`,
        steps: [
          // HC10111 검토 2(막는 흠): 가운데 계수는 세제곱수의 3배가 아니다(6=3×2 …) — 공식의 꼴로 살핀다.
          `처음 항과 끝 항이 세제곱 꼴이고, 가운데 두 항이 $3a^2b$, $3ab^2$ 꼴인지 살핀다.`,
          [
            `처음 항은 $${px}^3$, 끝 항은 ${q < 0 ? "$-1$과 " : ""}$${qy}^3$${q < 0 ? "의 곱" : ""}이고 가운데 두 항이 $3\\times ${px}^2\\times ${qy}$, $3\\times ${px}\\times ${qy}^2$${q < 0 ? "에 부호가 번갈아 붙은 꼴" : "의 꼴"}이다. 따라서 $a=${ax}$, $b=${by}$로 놓으면 $(a${q < 0 ? "-" : "+"}b)^3$을 펼친 꼴이다.`,
            `처음 항과 끝 항을 세제곱으로 나타내었다.`,
            // 주어진 식이 이미 내림차순이라 «정리하고»는 뜻이 없다(HC10111 검토).
            `$(${ax}+ky)^3$을 펼친 식과 계수를 견주어도 된다.`,
            q < 0
              ? `$y^3$의 계수의 부호를 보지 않고 $(${ax}+${by})^3$으로 놓았다.`
              : `가운데 두 항의 계수에 $3$이 곱해져 있음을 보지 않고 견주었다.`,
          ],
          `따라서 주어진 식은 $(${A.tex})^3$으로 인수분해된다.`,
          [
            `$x=${x}$, $y=${y}$이면 $${A.tex}=${p === 1 ? "" : `${p}\\times `}${x}${q === 1 ? "+" : q === -1 ? "-" : `${sgn(q)}\\times `}${q === 1 || q === -1 ? wrap(y) : wrap(y)}=${t}$이므로 구하는 값은 $${wrap(t)}^3=${t ** 3}$이다.`,
            `일차식의 값을 구하였다.`,
            // 발문이 «이를 이용하여»라 인수분해하지 않고 바로 넣는 풀이는 대안이 아니다(HC10111 검토).
            `일차식의 두 항의 값 $${p * x}$, $${q * y}$를 먼저 구해 더한 뒤 세제곱해도 된다.`,
            `일차식의 값 $${t}$를 세제곱하지 않았다.`,
          ],
          `따라서 인수분해한 식은 $(${A.tex})^3$이고, 구하는 값은 $${t ** 3}$이다.`,
        ],
      };
    },
    check([F, xs, ys]) {
      const f = E(F);
      const p = cubeRoot(int(coef(put(f, "y", 1), "x", 3)));
      const q = cubeRoot(int(coef(put(f, "x", 1), "y", 3)));
      const A = E(`${p}x+(${q})y`);
      need(same(f, times(A, times(A, A))));
      const [x, y] = [int(xs), int(ys)];
      const t = p * x + q * y;
      const tex = X.times(p).plus(Y.times(q)).tex;
      return res(`$(${tex})^3$, $${t ** 3}$`, E(`${p ** 3}x^3`), t ** 3);
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 일차식을 넣은 a⁴+a²b²+b⁴의 인수분해 — 일차식을 공식의 A에 그대로 넣는다(공개-31~35가 세제곱
   * 공식에 일차식을 넣는 것과 같은 도구. 치환해서 되돌리는 풀이는 HC10112의 도구라 쓰지 않는다 — HC10111 검토 1).
   * 공개한 explain-the-fourth-power-formula는 문자 하나의 배수를 넣는다. */
  spec<[number, number]>({
    key: "shifted-fourth-power-formula",
    format: "객관식",
    difficulty: "응용",
    title: "일차식을 넣은 네제곱식의 인수분해",
    ability: "understanding",
    plan: "$A^4+A^2B^2+B^4=(A^2+AB+B^2)(A^2-AB+B^2)$에 일차식을 $A$로 그대로 넣고, 두 인수를 전개하여 정리한다.",
    why: "일차식을 공식의 한 밑으로 넣고, 두 인수의 전개까지 바르게 한다.",
    concepts: [5],
    pre: [EXPAND, GAP],
    prompt:
      "다항식 $@$를 인수분해하면 $(x^2+ax+b)(x^2+cx+d)$일 때, 상수 $a$, $b$, $c$, $d$에 대하여 $a+b+c+d$의 값은?",
    args: [],
    more: {
      domain: "안쪽 상수 p는 ±1~4, k는 1~4",
      when: "p≠-1(두 인수를 같은 것으로 놓아도 a+b=c+d라 답이 같아진다 — 검토 40), 실제 잘못 넷이 서로 다르고 정답과 다르다.",
      branch: "안쪽 일차식의 상수항이 양수 / 음수",
      load: "답 100 이하",
      each: () =>
        spread(grid(nonzero(4), span(1, 4)), "shifted-fourth-power-formula"),
      test: (p, k) =>
        (p === -1 && "두 인수를 같게 놓아도 답이 같음") ||
        (real(2 * p * p + 4 * p + 2 * k * k, quartic(p, k)) < 4 &&
          "오답이 겹침"),
      count: 4,
      // x를 옮기면 p만 바뀐다(검토: 39 · 40은 x+3과 x-1의 평행이동) — k만 남는다. 평행이동하면
      // common-factor-of-cube-and-fourth-power의 네제곱식과 같은 식이 되지만 묻는 것이 달라 열쇠를 나누지 않는다
      // (검토: «38의 식은 68의 x⁴+x²+1을 평행이동한 것이고, 묻는 것은 다르다»).
      twin: (_p, k) => `${k}`,
      same: (_p, k) => [`f4s:${k}`],
    },
    make(p, k) {
      const u = `(x${sgn(p)})`;
      const F = `${u}^4${k === 1 ? "+" : `+${k * k}`}${u}^2+${k ** 4}`;
      const [a, b] = [2 * p + k, p * p + p * k + k * k];
      const [c, d] = [2 * p - k, p * p - p * k + k * k];
      const out = a + b + c + d;
      const q1 = P.coef([1, a, b]).tex;
      const q2 = P.coef([1, c, d]).tex;
      return turn(
        {
          branch: sign(p, "안쪽 일차식의 상수항"),
          slots: [F],
          answer: `$${out}$`,
          steps: [
            `주어진 식은 $A^4+A^2B^2+B^4$에 $A=x${sgn(p)}$, $B=${k}$를 넣은 꼴이므로 공식 $A^4+A^2B^2+B^4=(A^2+AB+B^2)(A^2-AB+B^2)$에 의해 주어진 식을 인수분해하면 $\\{${u}^2+${cf(k, u)}+${k * k}\\}\\{${u}^2-${cf(k, u)}+${k * k}\\}$이다.`,
            `두 인수를 전개하면 $${u}^2+${cf(k, u)}+${k * k}=${q1}$, $${u}^2-${cf(k, u)}+${k * k}=${q2}$이다.`,
            `따라서 $a+b+c+d=${a}${sgn(b)}${c === 0 ? "" : sgn(c)}${sgn(d)}=${out}$이다.`,
          ],
          wrong: quartic(p, k),
        },
        p,
        k,
      );
    },
    check([F]) {
      const f = E(F);
      const p = int(coef(f, "x", 3)) / 4;
      need(Number.isInteger(p));
      const g = put(f, "x", E(`x-(${p})`));
      const k = squareRoot(int(coef(g, "x", 2)));
      need(k !== undefined && same(g, E(`x^4+${k! * k!}x^2+${k! ** 4}`)));
      const K = k!;
      const f1 = E(`x^2+(${2 * p + K})x+(${p * p + p * K + K * K})`);
      const f2 = E(`x^2+(${2 * p - K})x+(${p * p - p * K + K * K})`);
      need(same(times(f1, f2), f));
      return res(2 * p * p + 4 * p + 2 * K * K, f1, f2);
    },
  }),

  /* 새로운 것: 세 수의 합 · 제곱의 합 · 곱으로 세제곱의 합을 구한다 — 세 문자의 세제곱 공식을 거꾸로 쓴다. 공개한
   * cubes-from-the-mean은 평균만큼 옮긴 세 수의 곱을 준다. */
  spec<[number, number, number]>({
    key: "three-letter-from-sum-square-product",
    format: "객관식",
    difficulty: "응용",
    title: "합 · 제곱의 합 · 곱으로 구하는 세제곱의 합",
    ability: "problem_solving",
    plan: "합의 제곱으로 두 수씩 곱한 것의 합을 구하고, 세 문자의 세제곱 공식에 넣는다.",
    why: "공식의 둘째 인수를 주어진 값으로 바꾸는 단계가 하나 더 있다.",
    concepts: [4],
    pre: [EXPAND, "m2-02-04-c3"],
    prompt:
      "세 실수 $a$, $b$, $c$가 $a+b+c=@$, $a^2+b^2+c^2=@$, $abc=@$을 만족시킬 때, $a^3+b^3+c^3$의 값은?",
    args: [],
    more: {
      domain: "세 수 a≤b≤c는 -4~5의 정수(세 수 자체는 문제에 나오지 않는다)",
      when: "합과 곱이 0이 아니고, 실제 잘못 넷 이상이 서로 다르고 정답과 다르다.",
      branch: "세 수의 합이 양수 / 음수",
      load: "답의 절댓값 300 이하",
      each: () =>
        spread(
          grid(span(-4, 5), span(-4, 5), span(-4, 5)).filter(
            ([a, b, c]) => a <= b && b <= c,
          ),
          "three-letter-from-sum-square-product",
        ),
      test: (a, b, c) => {
        const S = a + b + c;
        const out = a ** 3 + b ** 3 + c ** 3;
        return (
          (S === 0 || a * b * c === 0 ? "합이나 곱이 0" : false) ||
          (Math.abs(out) > 300 && "값이 큼") ||
          (real(out, sums(a, b, c)) < 4 && "오답이 겹침")
        );
      },
      count: 4,
      // 세 수의 부호를 모두 바꾸면 합과 곱의 부호만 바뀐다.
      twin: (a, b, c) => least(sorted(a, b, c), sorted(-a, -b, -c)),
      same: (a, b, c) => [`sy:${least(sorted(a, b, c), sorted(-a, -b, -c))}`],
    },
    make(a, b, c) {
      const S = a + b + c;
      const Q = a * a + b * b + c * c;
      const R = a * b * c;
      const e2 = (S * S - Q) / 2;
      const out = a ** 3 + b ** 3 + c ** 3;
      return turn(
        {
          branch: sign(S, "세 수의 합"),
          slots: [S, Q, R],
          answer: `$${out}$`,
          steps: [
            `$(a+b+c)^2=a^2+b^2+c^2+2(ab+bc+ca)$이므로 $${wrap(S)}^2=${Q}+2(ab+bc+ca)$, $ab+bc+ca=${e2}$이다.`,
            `$a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)=${wrap(S)}\\times ${wrap(Q - e2)}=${S * (Q - e2)}$이다.`,
            `따라서 $a^3+b^3+c^3=${S * (Q - e2)}+3\\times ${wrap(R)}=${out}$이다.`,
          ],
          wrong: sums(a, b, c),
        },
        a,
        b,
        c,
      );
    },
    check([s, q, r]) {
      const [S, Q, R] = [int(s), int(q), int(r)];
      need((S * S - Q) % 2 === 0);
      const e2 = (S * S - Q) / 2;
      // 세 실수가 있는지: 세 근이 모두 정수로 나오는지 본다.
      const roots = range(-20, 20).filter(
        (v) => v ** 3 - S * v * v + e2 * v - R === 0,
      );
      need(roots.length >= 1);
      const out = S * (Q - e2) + 3 * R;
      return res(out, eq("ab+bc+ca", e2), eq("a^3+b^3+c^3-3abc", S * (Q - e2)));
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: 삼차식을 (x+a)³+b의 꼴로 고친다 — 일차식의 세제곱 공식에서 빠진 계수를 정한다. */
  spec<[number, number]>({
    key: "complete-the-cube",
    format: "단답형",
    difficulty: "응용",
    title: "일차식의 세제곱과 상수의 합으로 고친 삼차식",
    ability: "calculation",
    plan: "x²의 계수로 a를 정하고, 일차식의 세제곱을 펼쳐 일차항과 상수항을 견준다.",
    why: "공식의 계수 셋 가운데 하나로 나머지를 정하고 남는 상수를 따로 구한다.",
    concepts: [3],
    pre: [EXPAND],
    prompt:
      "다항식 $x^3@x^2+kx@$가 상수 $a$, $b$에 대하여 $(x+a)^3+b$로 나타내어질 때, 상수 $k$에 대하여 $k+b$의 값을 구하시오.",
    args: [],
    more: {
      domain: "a는 ±1~4, b는 ±1~30",
      when: "상수항 a³+b가 0이 아니고 b≠0이다.",
      branch: "a가 양수 / 음수",
      load: "상수항의 절댓값 100 이하",
      each: () => spread(grid(nonzero(4), nonzero(30)), "complete-the-cube"),
      test: (a, b) =>
        (a ** 3 + b === 0 && "상수항이 0") ||
        (Math.abs(a ** 3 + b) > 100 && "값이 큼") ||
        (3 * a * a + b === 0 && "답이 0"),
      count: 4,
      twin: (a, b) => `${a},${b}`,
      same: (a, b) => [`cc:${a},${b}`],
    },
    make(a, b) {
      const d = a ** 3 + b;
      const k = 3 * a * a;
      return {
        branch: a > 0 ? "a가 양수" : "a가 음수",
        slots: [sgn(3 * a), sgn(d)],
        answer: `$${k + b}$`,
        steps: [
          `$(x+a)^3+b=x^3+3ax^2+3a^2x+a^3+b$이다.`,
          `$x^2$의 계수를 견주면 $3a=${3 * a}$이므로 $a=${a}$이고, 일차항의 계수를 견주면 $k=3a^2=${k}$이다.`,
          `상수항을 견주면 $a^3+b=${d}$에서 $${wrap(a)}^3+b=${d}$이므로 $b=${b}$이다. 따라서 $k+b=${k}${sgn(b)}=${k + b}$이다.`,
        ],
      };
    },
    check([s2, s0]) {
      const a3 = int(E(`0${s2}`));
      const d = int(E(`0${s0}`));
      need(a3 % 3 === 0);
      const a = a3 / 3;
      const b = d - a ** 3;
      return res(3 * a * a + b, eq("a", a), eq("k", 3 * a * a), eq("b", b));
    },
  }),

  /* 새로운 것: 가까운 세 수를 넣은 a³+b³+c³-3abc의 값 — 합과 이웃한 차로 계산한다. 공개한
   * sum-from-gaps-and-cubes는 이 값과 두 차에서 합을 구한다(같은 차의 짝은 «같은 수» 열쇠 gp가 막는다). */
  spec<[number, number, number]>({
    key: "three-cubes-of-close-numbers",
    format: "단답형",
    difficulty: "응용",
    title: "가까운 세 수의 세 문자의 세제곱 공식 값",
    ability: "problem_solving",
    plan: "세 문자의 세제곱 공식으로 합과 둘째 인수의 곱으로 바꾸고, 둘째 인수를 이웃한 차로 계산한다.",
    why: "큰 수를 직접 세제곱하지 않도록 공식과 차의 꼴을 잇는다.",
    concepts: [4, 6],
    pre: [EXPAND],
    prompt: "$@^3+@^3+@^3-3\\times @\\times @\\times @$의 값을 구하시오.",
    args: [],
    more: {
      domain: "가운데 수 N은 20, 30, 50, 100, 200, 두 차 p, q는 1~4",
      when: "p≠q(같으면 둘째 인수가 3p²으로 바로 보인다).",
      branch: "큰 쪽 차가 위 / 아래",
      load: "답 30000 이하",
      each: () =>
        spread(
          grid([20, 30, 50, 100, 200], span(1, 4), span(1, 4)),
          "three-cubes-of-close-numbers",
        ),
      test: (N, p, q) =>
        (p === q && "두 차가 같음") ||
        ((3 * N + p - q) * (p * p + p * q + q * q) > 30000 && "값이 큼"),
      // 두 차의 짝(gp)을 sum-from-gaps-and-cubes와 나눠 쓴다.
      count: 4,
      twin: (N, p, q) => `${N}|${gapKey(p, q)}`,
      same: (N, p, q) => [gapKey(p, q)],
    },
    make(N, p, q) {
      const [a, b, c] = [N + p, N, N - q];
      const S = a + b + c;
      const T = p * p + p * q + q * q;
      return {
        branch: p > q ? "큰 쪽 차가 위" : "큰 쪽 차가 아래",
        slots: [a, b, c, a, b, c],
        answer: `$${S * T}$`,
        steps: [
          `$a=${a}$, $b=${b}$, $c=${c}$라 하면 $a^3+b^3+c^3-3abc=(a+b+c)\\times \\dfrac{1}{2}\\{(a-b)^2+(b-c)^2+(c-a)^2\\}$이다.`,
          `$a+b+c=${S}$이고 $a-b=${p}$, $b-c=${q}$, $c-a=${-p - q}$이므로 $\\dfrac{1}{2}\\{${p * p}+${q * q}+${(p + q) ** 2}\\}=${T}$이다.`,
          `따라서 구하는 값은 $${S}\\times ${T}=${S * T}$이다.`,
        ],
      };
    },
    check(vs) {
      const [a, b, c, a2, b2, c2] = vs.map((v) => int(v));
      need(a === a2 && b === b2 && c === c2);
      const out = a ** 3 + b ** 3 + c ** 3 - 3 * a * b * c;
      const T = ((a - b) ** 2 + (b - c) ** 2 + (c - a) ** 2) / 2;
      return res(out, eq("a+b+c", a + b + c), T, out);
    },
  }),

  /* ── 응용 · 서술형 ──
   * 새로운 것: 세제곱의 차(합)와 네제곱식을 각각 인수분해해 공통인 인수를 찾는다. 공개한
   * explain-the-fourth-power-formula는 네제곱식 하나를 다룬다(같은 식은 «같은 수» 열쇠 f4가 막는다). */
  spec<[number, number, number]>({
    key: "common-factor-of-cube-and-fourth-power",
    format: "서술형",
    difficulty: "응용",
    title: "세제곱의 합과 차와 네제곱식의 공통인 인수",
    ability: "reasoning",
    plan: "두 식을 각각 공식으로 인수분해하고 인수를 견주어 함께 있는 이차식을 찾는다.",
    why: "두 공식을 따로 쓰고 결과를 견주는 두 단계가 있다.",
    concepts: [2, 5],
    pre: [EXPAND, GAP],
    prompt:
      "두 다항식 $@$, $@$를 각각 인수분해하고, 두 다항식에 공통으로 들어 있는 이차식인 인수를 구하시오. 그 과정도 서술하시오.",
    args: [],
    more: {
      domain: "x의 계수 p는 1~3, 상수 k는 1~5",
      when: "p와 k가 서로소이다.",
      branch: "세제곱의 합 / 차",
      load: "계수 625 이하",
      each: () =>
        spread(
          grid(span(1, 3), span(1, 5), [1, -1]),
          "common-factor-of-cube-and-fourth-power",
        ),
      test: (p, k) => gcd(p, k) !== 1 && "식 전체의 배수",
      count: 4,
      // x를 -x로 바꾸면 세제곱의 합과 차가 맞바뀌고 네제곱식은 그대로이다.
      twin: (p, k) => `${p},${k}`,
      same: (p, k) => [`f4:${p},${k}`],
    },
    make(p, k, s) {
      const A = X.times(p);
      const F1 = A.pow(3).plus(s * k ** 3);
      const F2 = P.coef([p ** 4, 0, p * p * k * k, 0, k ** 4]);
      const lin = A.plus(s * k).tex;
      const U = P.coef([p * p, p * k, k * k]).tex;
      const W = P.coef([p * p, -p * k, k * k]).tex;
      const [common, other] = s > 0 ? [W, U] : [U, W];
      const name = s > 0 ? "합" : "차";
      const a2 = P.coef([p * p, 0, k * k]).tex;
      const mid = P.coef([p * p * k * k, 0, 0]).tex;
      return {
        branch: `세제곱의 ${name}`,
        slots: [F1.tex, F2.tex],
        answer: `$${common}$`,
        steps: [
          `두 식을 각각 공식으로 인수분해한 뒤 인수를 견준다.`,
          [
            `$${F1.tex}=${p === 1 ? "x" : `(${A.tex})`}^3${s > 0 ? "+" : "-"}${k}^3$이므로 세제곱의 ${name}의 공식에 의해 $${F1.tex}=(${lin})(${common})$이고, 이차식인 인수는 $${common}$이다.`,
            `세제곱의 ${name}의 꼴로 나타내었다.`,
            `$${F1.tex}$을 $${lin}$으로 나눈 몫을 구해도 된다.`,
            `이차식인 인수의 가운데 항의 부호를 일차식과 같게 놓아 $${other}$로 썼다.`,
          ],
          [
            `$${F2.tex}=(${a2})^2-${mid}=(${U})(${W})$이므로 이차식인 두 인수는 $${U}$, $${W}$이다.`,
            `완전제곱식을 만들어 제곱의 차의 꼴로 나타내었다.`,
            `$a^4+a^2b^2+b^4=(a^2+ab+b^2)(a^2-ab+b^2)$에 $a=${A.tex}$, $b=${k}$를 넣어도 된다.`,
            `$(${a2})^2$을 펼칠 때 가운데 항이 $2$배임을 놓쳐 빼야 할 항을 틀렸다.`,
          ],
          [
            `두 결과에 함께 있는 이차식인 인수는 $${common}$이다. $${F1.tex}$의 다른 인수 $${lin}$은 이차식이 아니다.`,
            `두 식을 인수분해한 결과를 나란히 견주었다.`,
            `$${F2.tex}$를 $${common}$으로 나누어 나누어떨어짐을 확인해도 된다.`,
            `$${other}$를 공통인 인수로 골랐다.`,
          ],
          `따라서 구하는 인수는 $${common}$이다.`,
        ],
      };
    },
    check([f1, f2]) {
      const [g1, g2] = [E(f1), E(f2)];
      const p = cubeRoot(int(coef(g1, "x", 3)));
      const s3 = int(coef(g1, "x", 0));
      const k = cubeRoot(Math.abs(s3));
      const s = Math.sign(s3);
      need(same(g2, E(`${p ** 4}x^4+${p * p * k * k}x^2+${k ** 4}`)));
      const common = E(`${p * p}x^2-(${s * p * k})x+${k * k}`);
      const other = E(`${p * p}x^2+(${s * p * k})x+${k * k}`);
      need(same(times(E(`${p}x+(${s * k})`), common), g1));
      need(same(times(common, other), g2));
      return res(
        `$${P.coef([p * p, -s * p * k, k * k]).tex}$`,
        common,
        [common, other],
        common,
      );
    },
  }),

  /* 새로운 것: 두 수의 합과 세제곱의 합으로 곱과 제곱의 합을 구한다 — 세제곱의 합을 인수분해해 둘째 인수를
   * 얻는다. 공개한 유형은 두 수의 합과 세제곱의 합을 함께 주지 않는다. */
  spec<[number, number]>({
    key: "sum-and-product-from-a-cube-sum",
    format: "서술형",
    difficulty: "응용",
    title: "합과 세제곱의 합으로 구하는 곱과 제곱의 합",
    ability: "problem_solving",
    plan: "세제곱의 합을 인수분해해 x²-xy+y²의 값을 얻고, 합의 제곱과 견주어 곱을 구한다.",
    why: "인수분해한 식의 둘째 인수를 주어진 값과 이어 다른 값을 끌어낸다.",
    concepts: [2],
    pre: [EXPAND, "m2-02-04-c3"],
    prompt:
      "두 실수 $x$, $y$가 $x+y=@$, $x^3+y^3=@$을 만족시킬 때, $xy$와 $x^2+y^2$의 값을 구하시오. 그 과정도 서술하시오.",
    args: [],
    more: {
      domain: "두 정수 x<y는 -6~7(두 수 자체는 문제에 나오지 않는다)",
      when: "x+y와 xy가 0이 아니다.",
      branch: "두 수의 곱이 양수 / 음수",
      load: "세제곱의 합의 절댓값 400 이하",
      each: () =>
        spread(
          grid(span(-6, 7), span(-6, 7)).filter(([x, y]) => x < y),
          "sum-and-product-from-a-cube-sum",
        ),
      test: (x, y) =>
        (x + y === 0 || x * y === 0 ? "합이나 곱이 0" : false) ||
        (Math.abs(x ** 3 + y ** 3) > 400 && "값이 큼"),
      count: 4,
      // 두 수의 부호를 모두 바꾸면 합과 세제곱의 합의 부호만 바뀐다.
      twin: (x, y) => least(sorted(x, y), sorted(-x, -y)),
      same: (x, y) => [`sp:${least(sorted(x, y), sorted(-x, -y))}`],
    },
    make(x, y) {
      const S = x + y;
      const C3 = x ** 3 + y ** 3;
      const m = x * x - x * y + y * y;
      const xy = x * y;
      const q = x * x + y * y;
      return {
        branch: sign(xy, "두 수의 곱"),
        slots: [S, C3],
        answer: `$xy=${xy}$, $x^2+y^2=${q}$`,
        steps: [
          `세제곱의 합을 인수분해하여 주어진 두 값을 잇는다.`,
          [
            `$x^3+y^3=(x+y)(x^2-xy+y^2)$이므로 $${C3}=${wrap(S)}\\times (x^2-xy+y^2)$, 즉 $x^2-xy+y^2=${m}$이다.`,
            `세제곱의 합을 인수분해하여 주어진 값을 넣었다.`,
            `$x^3+y^3=(x+y)^3-3xy(x+y)$에 넣어 $xy$를 먼저 구해도 된다.`,
            `$x^3+y^3=(x+y)(x^2+xy+y^2)$로 인수분해하였다.`,
          ],
          [
            `$(x+y)^2=x^2+2xy+y^2=${S * S}$이므로 두 식을 변끼리 빼면 $3xy=${S * S}-${m}=${3 * xy}$, $xy=${xy}$이다.`,
            `합의 제곱의 식을 세웠다.`,
            `$x^2+y^2=${S * S}-2xy$를 넣어 $${S * S}-3xy=${m}$으로 풀어도 된다.`,
            `$(x+y)^2=x^2+xy+y^2$으로 보아 $2xy=${S * S - m}$으로 계산하였다.`,
          ],
          [
            `$x^2+y^2=(x^2-xy+y^2)+xy=${m}${sgn(xy)}=${q}$이다.`,
            `$x^2+y^2$을 구하는 식을 세웠다.`,
            `$x^2+y^2=(x+y)^2-2xy=${S * S}-${wrap(2 * xy)}$로 구해도 된다.`,
            `$x^2+y^2=(x^2-xy+y^2)-xy$로 부호를 틀려 $${m - xy}$로 구하였다.`,
          ],
          `이때 $(x-y)^2=x^2+y^2-2xy=${q - 2 * xy}>0$이므로 두 실수 $x$, $y$가 실제로 있다. 따라서 $xy=${xy}$, $x^2+y^2=${q}$이다.`,
        ],
      };
    },
    check([s, c]) {
      const [S, C3] = [int(s), int(c)];
      need(S !== 0 && C3 % S === 0);
      const m = C3 / S;
      need((S * S - m) % 3 === 0);
      const xy = (S * S - m) / 3;
      need(S * S - 4 * xy > 0);
      const q = S * S - 2 * xy;
      return res(
        `$xy=${xy}$, $x^2+y^2=${q}$`,
        eq("x^2-xy+y^2", m),
        eq("xy", xy),
        eq("x^2+y^2", q),
      );
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 세 문자의 세제곱 공식에서 두 인수가 0이 되는 두 경우를 모두 살펴 식의 값을 모은다. 공개한
   * positive-numbers-forced-equal은 양수 조건으로 한 경우를 버린다. */
  spec<[number, number]>({
    key: "two-cases-of-the-three-letter-identity",
    format: "객관식",
    difficulty: "심화하",
    title: "세 문자의 세제곱 공식의 두 경우로 모으는 식의 값",
    ability: "reasoning",
    plan: "주어진 식을 세 문자의 세제곱 공식으로 인수분해하고, 첫째 인수가 0인 경우와 둘째 인수가 0인 경우의 값을 각각 구한다.",
    why: "두 인수 가운데 어느 것이 0인지에 따라 경우를 나누고 두 경우가 모두 가능한지 보아야 한다.",
    concepts: [4],
    pre: [ZERO, "m2-02-04-c3"],
    prompt:
      "$0$이 아닌 세 실수 $x$, $y$, $z$가 $x^3+@y^3+@z^3=@xyz$를 만족시킬 때, $\\dfrac{(x+@y)(@y+@z)(@z+x)}{xyz}$의 값이 될 수 있는 모든 수의 합은?",
    args: [],
    more: {
      domain: "두 계수 p≤q는 1~5",
      when: "p, q가 둘 다 1은 아니고, 실제 잘못 넷 이상이 서로 다르고 정답과 다르다.",
      branch: "두 계수가 같음 / 다름",
      load: "계수 125 이하",
      each: () =>
        spread(
          grid(span(1, 5), span(1, 5)).filter(([p, q]) => p <= q),
          "two-cases-of-the-three-letter-identity",
        ),
      test: (p, q) =>
        (p === 1 && q === 1 && "계수가 모두 1") ||
        (real(7 * p * q, cases(p, q)) < 4 && "오답이 겹침"),
      count: 4,
      twin: (p, q) => `${p},${q}`,
      same: (p, q) => [`tc:${p},${q}`],
    },
    make(p, q) {
      const [Y1, Z1] = [cf(p, "y"), cf(q, "z")];
      const out = 7 * p * q;
      const one = (v: number) => (v === 1 ? "" : v);
      return turn(
        {
          branch: p === q ? "두 계수가 같음" : "두 계수가 다름",
          slots: [one(p ** 3), q ** 3, 3 * p * q, one(p), one(p), q, q],
          answer: `$${out}$`,
          steps: [
            `$a=x$, $b=${Y1}$, $c=${Z1}$로 놓으면 주어진 식은 $a^3+b^3+c^3=3abc$이므로 $(a+b+c)(a^2+b^2+c^2-ab-bc-ca)=0$이다. 둘째 인수는 $\\dfrac{1}{2}\\{(a-b)^2+(b-c)^2+(c-a)^2\\}$이므로 $a+b+c=0$ 또는 $a=b=c$이다.`,
            `$a+b+c=0$이면 $a+b=-c$, $b+c=-a$, $c+a=-b$이므로 $(a+b)(b+c)(c+a)=-abc$이다. $abc=${p * q}xyz$이므로 구하는 식의 값은 $${-p * q}$이다. 이 경우는 예를 들어 $a=1$, $b=1$, $c=-2$일 때 일어나고, 이때 $x$, $y$, $z$는 모두 $0$이 아니다.`,
            `$a=b=c=t$이면 $t\\ne 0$이고 $(a+b)(b+c)(c+a)=8t^3$, $abc=t^3$이므로 구하는 식의 값은 $8\\times ${p * q}=${8 * p * q}$이다. 두 경우가 함께 일어나면 $3t=0$이 되어 $x$, $y$, $z$가 $0$이 아니라는 조건에 어긋나므로 두 값은 따로 나온다.`,
            `따라서 구하는 합은 $${-p * q}+${8 * p * q}=${out}$이다.`,
          ],
          wrong: cases(p, q),
        },
        p,
        q,
      );
    },
    check([a3, b3, k, p1, p2, q1, q2]) {
      const pv = (v: string) => (v === "" ? 1 : int(v));
      const p = cubeRoot(pv(a3));
      const q = cubeRoot(int(b3));
      need(int(k) === 3 * p * q);
      need(pv(p1) === p && pv(p2) === p && int(q1) === q && int(q2) === q);
      // 두 경우의 한 점씩을 수로 넣어 본다.
      const val = (x: number, y: number, z: number) => {
        need(
          Math.abs(
            x ** 3 + p ** 3 * y ** 3 + q ** 3 * z ** 3 - 3 * p * q * x * y * z,
          ) < 1e-9,
        );
        return ((x + p * y) * (p * y + q * z) * (q * z + x)) / (x * y * z);
      };
      const one = Math.round(val(1, 1 / p, -2 / q));
      const two = Math.round(val(1, 1 / p, 1 / q));
      return res(one + two, one, two, one + two);
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: 세제곱의 차가 정해진 수인 두 자연수를 차의 약수로 경우를 나누어 찾는다. 공개한
   * sixth-power-gap-of-naturals는 여섯제곱의 차를 쓴다(두 수가 모두 제곱수인 조건은 뺀다). */
  spec<[number, number]>({
    key: "cube-gap-equals-a-number",
    format: "단답형",
    difficulty: "심화하",
    title: "세제곱의 차로 되찾는 두 자연수",
    ability: "problem_solving",
    plan: "세제곱의 차를 인수분해하고 x-y를 그 수의 약수로 놓아 경우마다 y가 자연수인지 본다.",
    why: "두 인수의 크기를 견주어 경우를 줄이고 남은 경우를 하나씩 따져야 한다.",
    concepts: [2, 6],
    pre: [DIVISORS, GAP],
    prompt:
      "두 자연수 $x$, $y$가 $x^3-y^3=@$을 만족시킬 때, $x+y$의 값을 구하시오.",
    args: [],
    more: {
      domain: "두 자연수 y<x는 1~12",
      when: "조건을 만족시키는 짝이 하나뿐이고, 살필 약수가 둘 이상이며, 두 수가 모두 제곱수가 아니다.",
      branch: "두 수의 차가 홀수 / 짝수",
      load: "수 1728 이하",
      each: () =>
        spread(
          grid(span(2, 12), span(1, 11)).filter(([x, y]) => y < x),
          "cube-gap-equals-a-number",
        ),
      test: (x, y) => {
        const N = x ** 3 - y ** 3;
        const sq = (v: number) => Number.isInteger(Math.sqrt(v));
        return (
          (sq(x) && sq(y) && "여섯제곱의 차와 같은 수") ||
          (gapPairs(N).length !== 1 && "짝이 하나가 아님") ||
          (small(N).length < 2 && "살필 경우가 하나")
        );
      },
      count: 4,
      twin: (x, y) => `${x},${y}`,
      same: (x, y) => [`cg:${x ** 3 - y ** 3}`],
    },
    make(x, y) {
      const N = x ** 3 - y ** 3;
      const ds = small(N);
      // 버리는 경우마다 까닭을 적는다(HC10111 검토 — 3의 배수가 아님 / 이웃한 두 곱 사이에 낌).
      const say = (d: number) => {
        const w = N / d - d * d;
        const ys = span(1, 40).filter((v) => 3 * v * v + 3 * d * v === w);
        const head = `$x-y=${d}$이면 $3y^2+${3 * d}y=${w}$`;
        if (ys.length) return `${head}에서 $y=${ys[0]}$이`;
        if (w % 3)
          return `${head}인데 좌변은 $3$의 배수이고 $${w}\\div 3$은 자연수가 아니므로 자연수 $y$가 없`;
        const W = w / 3;
        if (W < 1 + d)
          return `${head}에서 $y(y+${d})=${W}$이어야 하는데, $y=1$일 때 이미 $${1 + d}$이므로 자연수 $y$가 없`;
        const q = span(1, 40).find((v) => (v + 1) * (v + 1 + d) > W)!;
        return `${head}에서 $y(y+${d})=${W}$이어야 하는데, $y=${q}$일 때 $${q * (q + d)}$, $y=${q + 1}$일 때 $${(q + 1) * (q + 1 + d)}$이고 $y$가 커지면 $y(y+${d})$도 커지므로 자연수 $y$가 없`;
      };
      return {
        branch: (x - y) % 2 ? "두 수의 차가 홀수" : "두 수의 차가 짝수",
        slots: [N],
        answer: `$${x + y}$`,
        steps: [
          `$x^3-y^3=(x-y)(x^2+xy+y^2)=${N}$이고 두 인수는 모두 자연수이다. $x-y=d$라 하면 $x=y+d$이므로 $x^2+xy+y^2=3y^2+3dy+d^2$이다.`,
          `$x^2+xy+y^2$은 $d^2$보다 크므로 $d^3<${N}$이다. 이러한 $${N}$의 양의 약수 $d$는 ${ds.map((d) => `$${d}$`).join(", ")}이고, $3y^2+3dy+d^2=\\dfrac{${N}}{d}$에서 $3y^2+3dy=\\dfrac{${N}}{d}-d^2$이다.`,
          `${ds.map(say).join("고, ")}다.`,
          `따라서 $x=${x}$, $y=${y}$이고 $x+y=${x + y}$이다.`,
        ],
      };
    },
    check([w]) {
      const N = int(w);
      const [x, y] = only(gapPairs(N));
      return res(
        x + y,
        eq("x-y", x - y),
        small(N).map((d) => N / d - d * d),
        eq("y", y),
        x + y,
      );
    },
  }),

  /* 새로운 것: 네제곱식과 그 한 인수의 값을 주고, 다른 인수를 거쳐 곱과 제곱의 합을 구한다 — 네제곱식의 공식을
   * 거꾸로 쓴다. 공개한 chain-of-fourth-power-fractions는 수를 넣는다. */
  spec<[number, number]>({
    key: "fourth-power-formula-backwards",
    format: "단답형",
    // HC10111 검토 6: 공식으로 나눈 뒤 두 식을 더하고 빼면 끝나 경우 나누기 · 조건 해석이 없다 — 응용으로.
    difficulty: "응용",
    title: "네제곱식과 한 인수의 값으로 구하는 식의 값",
    ability: "problem_solving",
    plan: "x⁴+x²y²+y⁴을 두 이차식의 곱으로 나누어 다른 인수의 값을 얻고, 두 인수를 더하고 빼서 x²+y²과 xy를 구한다.",
    why: "공식을 거꾸로 쓴 뒤 두 식을 연립하고 실수가 있는지까지 보아야 한다.",
    concepts: [5],
    pre: [GAP, "m2-02-04-c3"],
    prompt:
      "두 실수 $x$, $y$가 $x^4+x^2y^2+y^4=@$, $x^2+xy+y^2=@$을 만족시킬 때, $x^3y+xy^3$의 값을 구하시오.",
    args: [],
    more: {
      domain: "두 정수 x, y는 ±1~6, |x|<|y|(두 수 자체는 문제에 나오지 않는다)",
      when: "두 수가 서로소이다.",
      branch: "두 수의 곱이 양수 / 음수",
      load: "x⁴+x²y²+y⁴ 3000 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6)).filter(
            ([x, y]) => Math.abs(x) < Math.abs(y),
          ),
          "fourth-power-formula-backwards",
        ),
      test: (x, y) =>
        (x ** 4 + x * x * y * y + y ** 4 > 3000 && "값이 큼") ||
        (gcd(x, y) !== 1 && "같은 배로 늘인 두 수"),
      count: 4,
      // 두 수의 부호를 모두 바꾸거나 맞바꾸면 같은 문항이다.
      twin: (x, y) => least(sorted(x, y), sorted(-x, -y)),
      same: (x, y) => [`fb:${least(sorted(x, y), sorted(-x, -y))}`],
    },
    make(x, y) {
      const A = x ** 4 + x * x * y * y + y ** 4;
      const B = x * x + x * y + y * y;
      const W = A / B;
      const q = (B + W) / 2;
      const xy = (B - W) / 2;
      return {
        branch: sign(x * y, "두 수의 곱"),
        slots: [A, B],
        answer: `$${xy * q}$`,
        steps: [
          `$x^4+x^2y^2+y^4=(x^2+y^2)^2-x^2y^2=(x^2+xy+y^2)(x^2-xy+y^2)$이므로 $${A}=${B}\\times (x^2-xy+y^2)$, 즉 $x^2-xy+y^2=${W}$이다.`,
          `두 식 $x^2+xy+y^2=${B}$, $x^2-xy+y^2=${W}$을 변끼리 더하면 $2(x^2+y^2)=${B + W}$, 빼면 $2xy=${B - W}$이므로 $x^2+y^2=${q}$, $xy=${xy}$이다.`,
          // HC10111 검토 2(막는 흠): xy가 음수이면 (x-y)²≥0만으로는 실수가 있음을 보이지 못한다 — (x+y)²도 함께 본다.
          `이때 $(x+y)^2=x^2+y^2+2xy=${q + 2 * xy}$, $(x-y)^2=x^2+y^2-2xy=${q - 2 * xy}$이 모두 $0$ 이상이므로 $x+y$, $x-y$가 실수로 정해지고 두 실수 $x$, $y$가 실제로 있다. 따라서 $x^3y+xy^3=xy(x^2+y^2)=${wrap(xy)}\\times ${q}=${xy * q}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const [A, B] = [int(a), int(b)];
      need(A % B === 0);
      const W = A / B;
      need((B + W) % 2 === 0);
      const [q, xy] = [(B + W) / 2, (B - W) / 2];
      need(q - 2 * xy >= 0);
      return res(
        xy * q,
        eq("x^2-xy+y^2", W),
        [eq("x^2+y^2", q), eq("xy", xy)],
        xy * q,
      );
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: 서로 다른 두 실수가 같은 삼차 관계식을 만족시킬 때 세제곱의 차로 묶어 둘째 인수를 얻는다. 공개한
   * three-reals-with-one-cubic-relation은 세 수와 세 식을 쓴다. */
  spec<[number, number]>({
    key: "two-reals-with-a-cubic-relation",
    format: "서술형",
    // HC10111 검토 6: 조건 해석이 x≠y 하나뿐이고 나머지는 응용인 sum-and-product-from-a-cube-sum과 같은 계산 —
    // 응용으로. 심화하 서술형에는 공개 유형 둘(never-prime-sum-of-cubes · shifted-cube-has-one-zero)이 남는다.
    difficulty: "응용",
    title: "같은 삼차 관계식을 만족시키는 서로 다른 두 실수",
    ability: "reasoning",
    plan: "식을 한쪽으로 모아 x-y로 묶고, 서로 다르다는 조건으로 둘째 인수가 0임을 얻은 뒤 합과 잇는다.",
    why: "버리는 경우(x=y)의 까닭을 밝히고, 남은 식과 합의 제곱을 이어 두 값을 구하고 실수가 있는지까지 본다.",
    concepts: [2],
    pre: [GAP, ZERO],
    prompt:
      "서로 다른 두 실수 $x$, $y$가 $x^3-@x=y^3-@y$, $x+y=@$을 만족시킬 때, $xy$와 $x^2+y^2$의 값을 구하시오. 그 과정도 서술하시오.",
    args: [],
    more: {
      domain: "두 수의 합 S는 ±1~5, 계수 k는 2~40",
      when: "4k>3S²(서로 다른 두 실수가 있음), k≠S²(곱이 0이 아님)이다.",
      branch: "두 수의 곱이 양수 / 음수",
      load: "k 40 이하",
      each: () =>
        spread(
          grid(nonzero(5), span(2, 40)),
          "two-reals-with-a-cubic-relation",
        ),
      test: (S, k) =>
        (4 * k <= 3 * S * S && "서로 다른 두 실수가 없음") ||
        (S * S === k && "곱이 0"),
      count: 4,
      // 두 수의 부호를 모두 바꾸면 합의 부호만 바뀐다.
      twin: (S, k) => `${Math.abs(S)},${k}`,
      same: (S, k) => [`tw:${Math.abs(S)},${k}`],
    },
    make(S, k) {
      const xy = S * S - k;
      const q = 2 * k - S * S;
      return {
        branch: sign(xy, "두 수의 곱"),
        slots: [k, k, S],
        answer: `$xy=${xy}$, $x^2+y^2=${q}$`,
        steps: [
          `주어진 식을 한쪽으로 모아 인수분해한다.`,
          [
            `$x^3-y^3-${k}(x-y)=0$이므로 $(x-y)(x^2+xy+y^2)-${k}(x-y)=0$, 즉 $(x-y)(x^2+xy+y^2-${k})=0$이다. $x$와 $y$가 서로 다르므로 $x-y\\ne 0$이고, $x^2+xy+y^2=${k}$이다.`,
            `세제곱의 차를 인수분해하여 $x-y$로 묶었다.`,
            `$x^3-y^3=${k}(x-y)$의 양변을 $0$이 아닌 $x-y$로 나누어도 된다.`,
            `$x-y$가 $0$이 아님을 밝히지 않고 나누었다(답이 맞아도 이 기준의 점수를 주지 않는다).`,
          ],
          [
            `$(x+y)^2=x^2+2xy+y^2=${S * S}$이므로 $xy=(x+y)^2-(x^2+xy+y^2)=${S * S}-${k}=${xy}$이다.`,
            `합의 제곱의 식을 세웠다.`,
            `$x^2+y^2=${S * S}-2xy$를 넣어 $${S * S}-xy=${k}$로 풀어도 된다.`,
            `$(x+y)^2=x^2+y^2$으로 보아 $xy=${k - S * S}$로 구하였다.`,
          ],
          [
            `$x^2+y^2=(x^2+xy+y^2)-xy=${k}-${wrap(xy)}=${q}$이다.`,
            `$x^2+y^2$을 구하는 식을 세웠다.`,
            `$x^2+y^2=(x+y)^2-2xy=${S * S}-${wrap(2 * xy)}$로 구해도 된다.`,
            `$x^2+y^2=${k}+xy$로 부호를 틀려 $${k + xy}$로 구하였다.`,
          ],
          `이때 $(x-y)^2=x^2+y^2-2xy=${q - 2 * xy}>0$이므로 서로 다른 두 실수 $x$, $y$가 실제로 있다. 따라서 $xy=${xy}$, $x^2+y^2=${q}$이다.`,
        ],
      };
    },
    check([a, b, s]) {
      const [k, k2, S] = [int(a), int(b), int(s)];
      need(k === k2);
      const xy = S * S - k;
      const q = S * S - 2 * xy;
      need(q - 2 * xy > 0);
      const r = Math.sqrt(S * S - 4 * xy);
      const [x, y] = [(S + r) / 2, (S - r) / 2];
      need(Math.abs(x ** 3 - k * x - (y ** 3 - k * y)) < 1e-6);
      return res(
        `$xy=${xy}$, $x^2+y^2=${q}$`,
        eq("x^2+xy+y^2", k),
        eq("xy", xy),
        eq("x^2+y^2", q),
      );
    },
  }),

  /* ── 심화중 · 객관식 ──
   * hidden-difference-in-cubes를 늘린 자리(HC10111 검토 7). 공개한 판의 그리기는 두 수가 자연수인 것만 그려서, xy를
   * 두 자연수의 곱으로 나누어 첫 식에 넣어 보기만 해도 정답이 남는다(106~108). 여기서는 (x-y)²+4xy가 제곱수가
   * 아니게 두어 두 수가 무리수가 되게 한다 — 보기의 값을 넣어 볼 두 수가 없다. 판단(셋째 문자로 보는 발상 · 양수
   * 조건 · 합의 제곱)은 공개 유형과 같다. */
  spec<[number, number]>({
    key: "hidden-difference-with-an-irrational-sum",
    format: "객관식",
    difficulty: "심화중",
    title: "세제곱의 관계식에 숨은 두 수의 차 — 무리수인 두 수",
    ability: "reasoning",
    plan: "수까지 세제곱으로 보아 세 문자의 공식에 맞추고, 양수 조건으로 두 수의 차를 정한 뒤 합의 제곱으로 잇는다.",
    why: "수를 셋째 문자로 보는 발상과 양수 조건으로 둘째 인수를 버리는 해석, 합의 제곱의 변형이 함께 든다.",
    concepts: [4],
    pre: ["m3-02-01-c9", ZERO, "m3-01-01-c1"],
    prompt:
      "두 양수 $x$, $y$가 $x^3-y^3-@xy=@$, $xy=@$을 만족시킬 때, $x+y$의 값은?",
    args: [],
    more: {
      domain: "두 수의 차 k는 1~5, 두 수의 곱 m은 1~30",
      when: "k²+4m이 제곱수가 아니고(두 수가 무리수), 실제 잘못 넷이 서로 다르고 정답과 다르다.",
      branch: "두 수의 차가 홀수 / 짝수",
      load: "곱 30 이하",
      each: () =>
        spread(
          grid(span(1, 5), span(1, 30)),
          "hidden-difference-with-an-irrational-sum",
        ),
      test: (k, m) =>
        (squareRoot(k * k + 4 * m) !== undefined && "두 수가 유리수") ||
        (real(rad(k * k + 4 * m), gaps(k, m)) < 4 && "오답이 겹침"),
      count: 4,
      // x, y를 같은 배로 늘이면 k는 λ배, m은 λ²배가 된다 — m/k²이 남는다.
      twin: (k, m) => `${m / gcd(m, k * k)}/${(k * k) / gcd(m, k * k)}`,
      same: (k, m) => [`hq:${m / gcd(m, k * k)}/${(k * k) / gcd(m, k * k)}`],
    },
    make(k, m) {
      const D = k * k + 4 * m;
      return turn(
        {
          branch: k % 2 ? "두 수의 차가 홀수" : "두 수의 차가 짝수",
          slots: [3 * k, k ** 3, m],
          answer: `$${rad(D)}$`,
          roots: true,
          steps: [
            `$${k ** 3}=${k}^3$을 좌변으로 옮기면 $x^3+(-y)^3+(-${k})^3-3\\times x\\times (-y)\\times (-${k})=0$이다. $a=x$, $b=-y$, $c=-${k}$로 놓고 $a^3+b^3+c^3-3abc$의 공식을 쓰면 $(x-y-${k})\\times \\dfrac{1}{2}\\{(x+y)^2+(-y+${k})^2+(-${k}-x)^2\\}=0$이다.`,
            `$x$와 $y$가 양수이므로 $(x+y)^2$은 $0$보다 크고, 둘째 인수는 $0$이 될 수 없다. 따라서 $x-y=${k}$이다.`,
            `$(x+y)^2=(x-y)^2+4xy=${k * k}+4\\times ${m}=${D}$이고 $x+y$는 양수이므로 $x+y=${rad(D)}$이다.`,
          ],
          wrong: gaps(k, m),
        },
        k,
        m,
      );
    },
    check([u, w, ms]) {
      const [a, c, m] = [u, w, ms].map((v) => int(v));
      const k = cubeRoot(c);
      need(a === 3 * k && k > 0 && m > 0);
      const D = k * k + 4 * m;
      need(squareRoot(D) === undefined);
      // 두 수를 직접 구해 첫 식을 확인한다.
      const [x, y] = [(Math.sqrt(D) + k) / 2, (Math.sqrt(D) - k) / 2];
      need(y > 0 && Math.abs(x ** 3 - y ** 3 - a * x * y - c) < 1e-6);
      return res(`$${rad(D)}$`, eq("x-y", k), eq("(x+y)^2", D));
    },
  }),

  /* ── 심화상 · 서술형 ──
   * 새로운 것: 정수(음수 포함) 두 수의 세제곱의 합이 주어진 수일 때 순서쌍을 모두 구한다. 둘째 인수가 양수임에서
   * x+y를 양의 약수로 정하고, 둘째 인수와 (x+y)²을 견주어 약수의 범위를 닫고, 약수마다 xy가 정수인지와 (x-y)²이
   * 제곱수인지를 따진다. 공개한 naturals-with-cubes-over-the-sum은 x³+y³=k(x+y)인 자연수(둘째 인수가 k)이고,
   * cube-gap-equals-a-number(이 판의 심화하)는 자연수의 차 하나를 묻는다 — 이 유형은 부호가 다른 짝까지 찾아야 하고
   * 경우가 여럿 남는다. */
  spec<[number]>({
    key: "integer-pairs-with-a-cube-sum",
    format: "서술형",
    difficulty: "심화상",
    title: "세제곱의 합이 주어진 두 정수",
    ability: "problem_solving",
    plan: "세제곱의 합을 인수분해하여 x+y를 양의 약수 d로 놓고, 둘째 인수와 견주어 d의 범위를 줄인 뒤 d마다 xy와 (x-y)²을 따진다.",
    why: "둘째 인수의 부호로 경우를 줄이고, 범위를 닫는 부등식을 스스로 세우며, 남은 약수마다 두 조건을 따져 부호가 다른 짝까지 찾아야 한다.",
    concepts: [2, 6],
    pre: [DIVISORS, GAP, "m2-02-01-c7"],
    prompt:
      "$x^3+y^3=@$을 만족시키는 두 정수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하시오. 그 과정도 서술하시오.",
    args: [],
    more: {
      domain: "세제곱의 합 N은 2~1800",
      when: "x≥y인 짝이 둘 이상이고, 같은 수가 두 번 나오는 짝(x=y)이 없다.",
      branch:
        "부호가 같은 짝과 다른 짝이 섞임 / 부호가 다른 짝만 / 부호가 같은 짝만",
      load: "x+y의 후보 넷 이하",
      each: () =>
        spread(
          span(2, 1800)
            .filter((N) => cubePairs(N).length >= 2)
            .map((N) => [N] as [number]),
          "integer-pairs-with-a-cube-sum",
        ),
      test: (N) =>
        (cubePairs(N).some(([x, y]) => x === y) && "같은 두 수") ||
        (cubeSums(N).length > 4 && "후보가 많음"),
      count: 5,
      // 두 수를 같은 배로 늘이면 N은 세제곱수배가 된다. 세제곱수로 나눈 나머지 수가 같으면 같은 열쇠다.
      twin: (N) => `${cubeFree(N)}`,
      same: (N) => [`x3y3:${cubeFree(N)}`],
    },
    make(N) {
      const pairs = cubePairs(N);
      const ds = cubeSums(N);
      const good = pairs.map(([x, y]) => x + y);
      const mixed = pairs.some(([x, y]) => x * y < 0);
      const alike = pairs.some(([x, y]) => x * y > 0);
      const branch =
        mixed && alike
          ? "부호가 같은 짝과 다른 짝이 섞임"
          : mixed
            ? "부호가 다른 짝만"
            : "부호가 같은 짝만";
      const say = (d: number) => {
        const top = d * d - N / d;
        const frac = `$xy=\\dfrac{${d * d}-${N / d}}{3}$`;
        if (top % 3) return `$d=${d}$이면 ${frac}인데 정수가 아니다`;
        const xy = top / 3;
        const sq = d * d - 4 * xy;
        const line = `$d=${d}$이면 $xy=\\dfrac{${d * d}-${N / d}}{3}=${xy}$이고 $(x-y)^2=d^2-4xy=${d * d}${sgn(-4 * xy)}=${sq}$`;
        if (sq < 0) return `${line}인데 제곱은 음수가 될 수 없다`;
        const r = squareRoot(sq);
        return r === undefined
          ? `${line}인데 정수의 제곱이 아니다`
          : `${line}이므로 $x-y=\\pm ${r}$이다`;
      };
      const list = pairs.flatMap(([x, y]) => [
        `$(${x}, ${y})$`,
        `$(${y}, ${x})$`,
      ]);
      const [fx, fy] = pairs[0];
      const t = fx + fy;
      return {
        branch,
        slots: [N],
        answer: list.join(", "),
        steps: [
          [
            `$x^3+y^3=(x+y)(x^2-xy+y^2)=${N}$이다. $x$, $y$가 모두 $0$은 아니므로 $x^2-xy+y^2=\\dfrac{1}{2}\\{x^2+y^2+(x-y)^2\\}>0$이고, 따라서 $x+y$는 $${N}$의 양의 약수이다.`,
            `인수분해하였으나 $x+y$가 양수인 까닭을 밝히지 않았다.`,
            `$x^2-xy+y^2=\\left(x-\\dfrac{y}{2}\\right)^2+\\dfrac{3}{4}y^2$으로 고쳐 양수임을 보여도 된다.`,
            // 부호가 같은 짝만인 수(1729)는 «자연수만»으로 풀어도 답이 같다 — 그 갈래에는 다른 오류를 둔다.
            mixed
              ? `$x$, $y$를 자연수로만 보고 부호가 다른 짝을 빠뜨렸다.`
              : `둘째 인수를 $x^2+xy+y^2$으로 써서 $xy$를 잘못 구하였다.`,
          ],
          [
            `$x+y=d$라 하면 $x^2-xy+y^2=d^2-3xy=\\dfrac{${N}}{d}$이다. 또 $4(x^2-xy+y^2)-(x+y)^2=3(x-y)^2\\ge 0$이므로 $\\dfrac{${N}}{d}\\ge \\dfrac{d^2}{4}$, 즉 $d^3\\le ${4 * N}$이다. 이러한 $${N}$의 양의 약수 $d$는 ${ds.map((d) => `$${d}$`).join(", ")}이다.`,
            // 마지막 확인 고칠 흠 1(116~120): 범위를 쓰지 않고 양의 약수를 모두 넣어 보는 풀이도 빠짐없는 풀이다 —
            // 대안에 더하고, 부분 점수는 «범위도 없고 버린 까닭도 없는» 것으로 좁힌다.
            `$x^2-xy+y^2$을 $d$와 $xy$로 나타냈으나 $d$의 범위를 밝히지 않았고, 나머지 약수를 버린 까닭도 밝히지 않았다.`,
            `$(x-y)^2=d^2-4xy=\\dfrac{1}{3}\\left(\\dfrac{${4 * N}}{d}-d^2\\right)\\ge 0$에서 $d^3\\le ${4 * N}$을 얻어도 된다. 범위를 쓰지 않고 $${N}$의 양의 약수를 모두 넣어 $xy$가 정수가 아니거나 $(x-y)^2$이 음수가 되는 약수를 버려도 된다.`,
            `$d^2-3xy=\\dfrac{${N}}{d}$에서 $3xy=d^2+\\dfrac{${N}}{d}$로 옮겨 부호를 틀렸다.`,
          ],
          [
            `${ds.map(say).join(". ")}.`,
            `약수마다 $xy$를 구했으나 $(x-y)^2$이 정수의 제곱인지 따지지 않았다.`,
            `$d$마다 $x$, $y$를 두 근으로 하는 식 $t^2-dt+xy$가 계수가 정수인 두 일차식의 곱으로 인수분해되는지 보아도 된다.`,
            `$(x-y)^2$이 정수의 제곱이 되는 $d=${good[0]}$에서 멈추어 다른 경우를 빠뜨렸다.`,
          ],
          [
            `${pairs
              .map(
                ([x, y]) =>
                  `$x+y=${x + y}$, $x-y=\\pm ${x - y}$이면 $x=${x}$, $y=${y}$ 또는 $x=${y}$, $y=${x}$`,
              )
              .join("이고, ")}이다.`,
            `$x+y$와 $x-y$의 값을 구했으나 $x$, $y$를 구하지 않았다.`,
            `$t^2${t === 1 ? "-t" : `-${t}t`}${sgn(fx * fy)}=(t${sgn(-fx)})(t${sgn(-fy)})$처럼 인수분해하여 두 수를 구해도 된다.`,
            `$x-y$의 값으로 양수만 생각하여 $x$와 $y$를 맞바꾼 순서쌍을 빠뜨렸다.`,
          ],
          `따라서 구하는 순서쌍 $(x, y)$는 ${list.join(", ")}의 $${list.length}$개이다.`,
        ],
      };
    },
    check([w]) {
      const N = int(w);
      // 두 정수를 직접 찾는다.
      const found: [number, number][] = [];
      for (const x of range(-60, 60))
        for (const y of range(-60, 60))
          if (x ** 3 + y ** 3 === N) found.push([x, y]);
      need(found.length >= 2);
      const half = found.filter(([x, y]) => x > y);
      return res(
        found.map(([x, y]) => `$(${x}, ${y})$`).join(", "),
        times(E("x+y"), E("x^2-xy+y^2")),
        4 * N,
        half.map(([x, y]) => eq("(x-y)^2", (x - y) ** 2)),
        half.flatMap(([x, y]) => [x, y]),
      );
    },
  }),
];

/** x³+y³=N인 정수의 짝(x>y). x+y가 작은 것부터 */
function cubePairs(N: number): [number, number][] {
  const out: [number, number][] = [];
  for (let x = -60; x <= 60; x++)
    for (let y = -60; y <= x; y++) if (x ** 3 + y ** 3 === N) out.push([x, y]);
  return out.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
}
/** d³ ≤ 4N인 N의 양의 약수 d */
function cubeSums(N: number): number[] {
  return span(1, N).filter((d) => N % d === 0 && d ** 3 <= 4 * N);
}
/** N을 나누는 가장 큰 세제곱수로 나눈 몫 */
function cubeFree(N: number): number {
  let v = N;
  for (let k = 2; k ** 3 <= v; k++) while (v % k ** 3 === 0) v /= k ** 3;
  return v;
}

/* ── 도움 함수 ── */

/** √R을 k√n 꼴로(제곱수이면 정수) */
function rad(R: number): string {
  const n = squareFreePart(R);
  const f = Math.round(Math.sqrt(R / n));
  return n === 1 ? `${f}` : `${f === 1 ? "" : f}\\sqrt{${n}}`;
}

function gaps(k: number, m: number): Wrong[] {
  const ws: Wrong[] = [
    [rad(k * k + 2 * m), `$(x+y)^2=(x-y)^2+2xy$로 계산했다.`],
    [
      rad(k + 4 * m),
      `$(x-y)^2$ 대신 $x-y$의 값 $${k}$를 그대로 더하여 $(x+y)^2=${k + 4 * m}$으로 구했다.`,
    ],
    [rad(k * k + m), `$(x+y)^2=(x-y)^2+xy$로 보아 $4$를 곱하지 않았다.`],
    [`${k * k + 4 * m}`, `$(x+y)^2$의 값을 구한 뒤 제곱근을 구하지 않았다.`],
    [`${k}`, `두 수의 합이 아니라 차를 답했다.`],
    // 정답보다 큰 잘못(정답 자리가 한쪽에 몰리지 않게)
    [rad(9 * k * k + 4 * m), `$xy$의 계수 $${3 * k}$를 $x-y$의 값으로 보았다.`],
    [rad(k ** 6 + 4 * m), `$x-y$의 값을 우변의 $${k ** 3}$으로 보았다.`],
  ];
  if (4 * m > k * k)
    ws.push([rad(4 * m - k * k), `$(x+y)^2=4xy-(x-y)^2$으로 부호를 틀렸다.`]);
  const out = rad(k * k + 4 * m);
  return ws.filter(([v]) => v !== out);
}

function ends(p: number, q: number): Wrong[] {
  const [a, b] = [3 * p * p * q, 3 * p * q * q];
  const ws: Wrong[] = [
    [p * q * (p + q), `이차항과 일차항의 계수에 $3$을 곱하지 않았다.`],
    [
      (p + q) ** 3,
      `$a+b$ 대신 $(${p}x${sgn(q)})^3$의 모든 계수의 합을 구했다.`,
    ],
    [a, `$b$를 구하지 않고 $a$의 값만 답했다.`],
    [b, `$a$를 구하지 않고 $b$의 값만 답했다.`],
  ];
  if (q < 0)
    ws.push([
      3 * p * -q * (p - q),
      `$${q ** 3}$을 $${-q}^3$으로 보아 $n=${-q}$로 놓았다.`,
    ]);
  return ws;
}

function factors(p: number, k: number): Wrong[] {
  const A = p + k + p * p - p * k + k * k;
  // 정답과 같아지는 잘못(예: p=1이면 x²의 계수를 제곱하지 않아도 같다)은 오답으로 두지 않는다.
  const ws: Wrong[] = [
    [A + 2 * p * k, `이차식인 인수의 가운데 항의 부호를 일차식과 같게 놓았다.`],
    [A + p * k, `이차식인 인수의 가운데 항을 빠뜨렸다.`],
    [p + k + (p + k) ** 2, `이차식인 인수를 일차식의 제곱으로 보았다.`],
    [
      p - k + p * p + p * k + k * k,
      `세제곱의 ${k > 0 ? "합" : "차"}에 ${k > 0 ? "차" : "합"}의 공식을 썼다.`,
    ],
    // 아래 셋은 정답의 반대쪽에 놓이는 잘못이다(정답 번호가 한쪽에 몰리지 않게).
    [A - 2 * k, `일차식인 인수의 $y$의 계수의 부호를 반대로 놓았다.`],
    [A - p * k, `이차식인 인수의 가운데 항의 계수를 $2$배로 놓았다.`],
    [A - k * k + k, `이차식인 인수의 $y^2$의 계수를 제곱하지 않았다.`],
    [A - p * p + p, `이차식인 인수의 $x^2$의 계수를 제곱하지 않았다.`],
  ];
  return ws.filter(([v]) => v !== A);
}

function quartic(p: number, k: number): Wrong[] {
  // 일차식을 공식의 A에 그대로 넣는 풀이의 잘못(치환 t를 쓰지 않는다 — HC10111 검토 1).
  const v = `(x${sgn(p)})`;
  const t = `$${v}^2+${cf(k, v)}+${k * k}$`;
  const u = `$${v}^2-${cf(k, v)}+${k * k}$`;
  const A = 2 * p * p + 4 * p + 2 * k * k;
  const ws: Wrong[] = [
    [
      2 * (2 * p + k) + 2 * (p * p + p * k + k * k),
      `두 이차식인 인수를 모두 ${t}로 놓았다.`,
    ],
    [
      2 * (2 * p - k) + 2 * (p * p - p * k + k * k),
      `두 이차식인 인수를 모두 ${u}로 놓았다.`,
    ],
    [2 * k * k, `공식의 $A$에 $x${sgn(p)}$ 대신 $x$를 넣었다.`],
    [2 * p * p + 2 * k * k, `상수항 $b$, $d$만 더하였다.`],
    [2 * p + k + p * p + p * k + k * k, `인수 하나만 보고 $a+b$를 답했다.`],
    [
      2 * p * p - 4 * p + 2 * k * k,
      `공식의 $A$에 $x${sgn(p)}$ 대신 $x${sgn(-p)}$를 넣었다.`,
    ],
    [A + 2, `$x^2$의 계수까지 두 인수의 모든 계수를 더하였다.`],
  ];
  // 정답과 같아지는 잘못은 오답으로 두지 않는다.
  return ws.filter(([v]) => v !== A);
}

function sums(a: number, b: number, c: number): Wrong[] {
  const S = a + b + c;
  const Q = a * a + b * b + c * c;
  const R = a * b * c;
  const e2 = (S * S - Q) / 2;
  return [
    [S * (Q - e2), `$3abc$를 더하지 않았다.`],
    [S * (Q + e2) + 3 * R, `$ab+bc+ca$의 부호를 반대로 구하였다.`],
    [S * (Q - 2 * e2) + 3 * R, `$ab+bc+ca$를 구할 때 $2$로 나누지 않았다.`],
    [S * (Q - e2) - 3 * R, `$3abc$를 더하지 않고 뺐다.`],
    [S ** 3, `$a^3+b^3+c^3$을 $(a+b+c)^3$으로 보았다.`],
  ];
}

function cases(p: number, q: number): Wrong[] {
  return [
    [-p * q, `둘째 인수가 $0$인 경우를 빠뜨렸다.`],
    [8 * p * q, `첫째 인수가 $0$인 경우를 빠뜨렸다.`],
    [9 * p * q, `$a+b+c=0$일 때 $(a+b)(b+c)(c+a)=abc$로 놓아 부호를 틀렸다.`],
    [7, `$abc$를 $xyz$와 같다고 보아 두 값을 $-1$, $8$로 구했다.`],
    [
      8 - p * q,
      `둘째 경우에서만 $abc$를 $xyz$와 같다고 보아 그 값을 $8$로 구했다.`,
    ],
    [
      8 * p * q - 1,
      `첫째 경우에서만 $abc$를 $xyz$와 같다고 보아 그 값을 $-1$로 구했다.`,
    ],
    [
      -p * q + (1 + p) * (p + q) * (q + 1),
      `$a=b=c$를 $x=y=z$로 잘못 보아 둘째 경우의 값을 구해 더했다.`,
    ],
    [-8 * p * p * q * q, `두 값을 곱하였다.`],
  ];
}

/** x³-y³=N인 자연수의 짝 */
function gapPairs(N: number): [number, number][] {
  return range(1, 40).flatMap((x) =>
    range(1, x - 1)
      .filter((y) => x ** 3 - y ** 3 === N)
      .map((y) => [x, y] as [number, number]),
  );
}

/** x-y가 될 수 있는 N의 양의 약수(세제곱이 N보다 작은 것) */
function small(N: number): number[] {
  return span(1, N).filter((d) => N % d === 0 && d ** 3 < N);
}

export const x11Extra: readonly HighSpec[] = drafted;
