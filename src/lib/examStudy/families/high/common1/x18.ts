/**
 * HC10218(허근 ω의 성질 x³=±1) 확장 판 — 공개한 유형을 같은 판단 안에서 늘린다.
 *
 * 늘리는 기준(대장 msg_5b18ad2b60cd): 유형마다 다섯. 같은 판단의 묶음은 상수만 다른 것이므로 다섯을 넘기지 않고,
 * 문항 수는 유형 수로 늘린다. 갈래 이름은 공개한 `make`의 것을 그대로 쓴다(공개 포함 절반 · 같은 답 삼분의 일은
 * `pickMore`가 지킨다).
 *
 * 객관식은 조건마다 바라는 정답 자리 0~4를 붙여(`seated`) 내고, 공개한 `make`가 그 자리에 놓지 못하면(가장 가까운
 * 자리로 옮기면) 그 후보를 버린다. 한 조건이 같은 자리로 다섯 번 후보에 들어 고르기의 여섯 후보를 채우지 않게 한다.
 *
 * 개수 문제(«n의 개수», «모든 n의 합», «f(1)+…+f(N)»)는 끝 N만 바뀌므로, 답이 같은 두 N은 한 문항으로 본다
 * (`twin` = 답). 끝 N이 공개한 판의 N과 같은 갈래(3 · 6으로 나눈 나머지)이면 판단도 같다 — 다섯까지만 늘린다.
 *
 * 늘리지 않는 유형과 까닭:
 * - judge-signed-power-statements-and-identity-for-all-naturals: ㄱ · ㄴ · ㄷ 세 진술의 일곱 수가 서로 묶여 있어,
 *   참 · 거짓이 고르게 갈리는 조건을 고르는 일이 새 구조를 짓는 일과 같다. 이번 판에서는 늘리지 않는다.
 * - sum-of-two-powers-for-cube-root-of-minus-one: 값(0, ±1, ±2)이 지수를 6으로 나눈 나머지로만 정해지고, 공개한
 *   다섯이 그 값을 나눠 써 같은 답 상한(삼분의 일)에 걸린다. 남는 후보는 정답 수가 발문의 지수에 들어 있다.
 * - sum-of-powers-and-conjugate-powers-for-minus-one: 값(0, ±1, ±2, ±3, ±4)이 두 지수를 6으로 나눈 나머지로만
 *   정해지고, 공개한 다섯이 «두 묶음의 부호가 같음» 갈래를 이미 절반까지 써 하나를 더하면 그 갈래가 절반을 넘는다.
 * - sum-of-even-powers-of-one-minus-root-and-conjugate: 공개한 지수 2~6이 이미 한 갈래(지수의 절반이 3의 배수가
 *   아님)에 셋을 써 그 갈래가 절반에 닿았고, 지수 9 이상은 답이 3⁹ 꼴(수만 단위)로 커져 계산 부담만 늘어난다.
 */
import { reline, remark, rewrong } from "../more";
import { fitJosa, more, type HighCase, type HighExpansion } from "../spec";
import { c18 } from "./cubics";
import { poly, sgn, tm, wrap } from "./cubics/kit";
import { grid, spread } from "./grid";
import { nonzero, seated, span } from "./xcubic";
import { x18Extra } from "./x18extra";

/** 공개한 유형 */
const PUB = new Map(c18.specs.map((s) => [s.key, s]));
/** 공개한 조건(유형 · 글) */
const PUBLISHED = new Set(c18.specs.flatMap((s) => s.args.map((a) => `${s.key}|${JSON.stringify(a)}`)));
/** 앞에서 n개(후보가 너무 많으면 고르는 단계가 모두 만들어 보느라 느리다. 섞은 뒤 앞의 것만 쓴다) */
const few = <T>(list: readonly T[], n = 400) => list.slice(0, n);
/** 보기의 값(정수 · 분수). 그 밖은 null */
function numOf(v: unknown): number | null {
  const t = String(v).replace(/\$/g, "").trim();
  if (/^-?\d+$/.test(t)) return Number(t);
  const m = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
  return m ? (m[1] ? -1 : 1) * (Number(m[2]) / Number(m[3])) : null;
}
/** 앞에서부터 고른 오답 넷 가운데 정답보다 작은 것의 수(정답 자리). 값으로 읽을 수 없으면 null */
function placeOf(item: HighCase): number | null {
  const a = numOf(item.answer);
  if (a === null || !item.wrong) return null;
  const seen = new Set([a]);
  let below = 0;
  let k = 0;
  for (const w of item.wrong) {
    const v = numOf(w[0]);
    if (v === null) return null;
    if (seen.has(v)) continue;
    seen.add(v);
    if (v < a) below++;
    if (++k === 4) break;
  }
  return below;
}
/**
 * 객관식 확장 조건의 마지막 칸(바라는 자리)에 정답이 놓이지 않으면 버린다(던진다). 공개한 조건은 고르기가 갈래를
 * 세느라 다시 만들 뿐이므로 그대로 둔다.
 */
const seat =
  (key: string) =>
  (item: HighCase, ...args: unknown[]): HighCase => {
    if (PUBLISHED.has(`${key}|${JSON.stringify(args)}`)) return item;
    const want = args[args.length - 1];
    const at = placeOf(item);
    if (at !== null && at !== want) throw Error(`정답을 ${Number(want) + 1}번 자리에 둘 수 없습니다.`);
    return item;
  };
/** 공개한 `make`가 낸 답(개수 문제의 `twin`). 만들 수 없으면 조건 그대로 */
const answerOf =
  (key: string) =>
  (...args: unknown[]): string => {
    try {
      return PUB.get(key)!.make(...(args as never[])).answer;
    } catch {
      return JSON.stringify(args);
    }
  };
/**
 * 끝 N을 하나 늘려도 답이 같으면(늘린 수가 세는 수가 아니면) 끝 수가 답을 정하지 않는다 — 공개한 검산은 끝 수를
 * 중간값으로 보지 않으므로, 그런 끝은 고르지 않는다(변조 시험).
 */
const endMatters = (key: string) => (N: number) =>
  answerOf(key)(N) === answerOf(key)(N + 1) && "끝을 하나 늘려도 답이 같음";
/* ── HC10218 독립 검토(msg_f2a8912e1835) 뒤의 손질 ── */

/** 채점 줄 `at`의 대안 칸 끝에 한 문장을 더한다. */
const alsoAlt = (item: HighCase, at: number, text: string): HighCase => {
  const line = item.steps[at];
  if (typeof line === "string") throw Error(`${at}번 줄은 채점 줄이 아닙니다.`);
  return remark(item, at, 2, `${line[2]} ${text}`);
};
/**
 * 채점 줄이 아닌 줄 `from`을 `keep`(그 줄에 남길 앞부분)과 나머지로 갈라, 나머지를 다음 채점 줄 `from+1`의 만점 문장
 * 앞에 붙인다(그 판단을 기준이 보게 한다). 서술형은 풀이가 다섯 줄 아래로 줄면 안 되므로 줄을 지우지 않는다.
 */
const foldInto = (item: HighCase, from: number, keep: string, moved: string): HighCase => {
  const [line, next] = [item.steps[from], item.steps[from + 1]];
  if (typeof line !== "string" || typeof next === "string") throw Error(`${from}번 줄을 접을 수 없습니다.`);
  return reline(remark(item, from + 1, 0, `${moved} ${next[0]}`), from, keep);
};
/** 거듭제곱을 줄인 줄 «…이므로 좌변은 X이다.»를 줄이는 부분과 좌변의 결과로 가른다. */
function splitReduced(line: string): [keep: string, moved: string] {
  const m = /^(.*?)(이고 \$\\omega\^2=-\\omega-1\$이므로|이므로) 좌변은 (\$[^$]+\$)이다\.$/.exec(line);
  if (!m) throw Error(`좌변을 줄인 줄을 읽을 수 없습니다: ${line}`);
  return [`${m[1]}이다.`, `${m[2] === "이므로" ? "따라서" : "$\\omega^2=-\\omega-1$이므로"} 좌변은 ${m[3]}이다.`];
}
/** 첫 문장과 나머지로 가른다. */
function splitFirst(line: string): [string, string] {
  const at = line.indexOf("이다. ");
  if (at < 0) throw Error(`문장을 가를 수 없습니다: ${line}`);
  return [line.slice(0, at + 3), line.slice(at + 4)];
}
/** b ≠ 0 일 때 «y=pω+q 에서 ω=…» 의 오른쪽 */
const omegaOf = (p: number, q: number) => {
  const top = `y${sgn(-q)}`;
  if (p === 1) return top;
  if (p === -1) return `-(${top})`;
  return `${p < 0 ? "-" : ""}\\dfrac{${top}}{${Math.abs(p)}}`;
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/**
 * 두 근 pω+q, pω̄+q 의 열쇠. ω̄=−1−ω 이므로 (p, q)와 (−p, q−p)는 같은 두 근이고(이름만 바뀜), 두 근을 함께 몇 배
 * 한 것(부호 포함)도 판단이 같다 — 검토 55: −2ω+2 = 2(ω̄+2) 는 공개-52 의 두 근의 2배였다.
 */
const rootsKey = (p: number, q: number) =>
  [
    [p, q],
    [-p, q - p],
  ]
    .map(([u, v]) => {
      const g = gcd(u, v) || 1;
      const s = Math.sign(u) || Math.sign(v);
      return `${(s * u) / g},${(s * v) / g}`;
    })
    .sort()[0];
/** x²+x+1 로 나눌 다항식 x^a + x^b + c 를 x³=1 로 줄인 식(높은 차수부터) */
const reducedPoly = (a: number, b: number, c: number) => {
  const cs = [0, 0, c];
  cs[2 - (a % 3)] += 1;
  cs[2 - (b % 3)] += 1;
  return poly(cs);
};
/** x²+x+1=0의 허근 ω에서 ωᵏ = [상수, ω의 계수] */
const cycleOf = (k: number): [number, number] => [[1, 0], [0, 1], [-1, -1]][k % 3] as [number, number];
/**
 * «나머지를 상수로 놓은» 잘못을 끝까지 따라간 글: 상수 n으로 놓으면 좌변의 ω항을 맞출 수 없는데, 그 항을 버리고
 * 상수항만 맞추면 나머지가 상수 n0이 된다(정답 mx+n0과 다르다 — 나머지가 상수가 아닌 조건만 쓴다).
 */
const constantSlip = (n0: number) =>
  fitJosa(`나머지를 상수 $n$으로 놓고 좌변의 $\\omega$의 항을 버려 나머지를 $${n0}$으로 구했다.`);
/** 차례 `drop`의 줄(채점 줄이 아닌 해설 줄)을 뺀다. */
const dropLine = (item: HighCase, drop: number): HighCase => {
  if (typeof item.steps[drop] !== "string") throw Error(`${drop}번 줄은 채점 줄입니다.`);
  return { ...item, steps: item.steps.filter((_, i) => i !== drop) };
};
/** a + b·x 꼴 두 짝 가운데 차례가 앞선 것(이름만 바뀐 두 조건을 한 열쇠로) */
const first = (...keys: string[]) => [...keys].sort()[0];

/** 공개한 make 에 더하는 채점 기준의 다른 풀이(검토 5) */
const ALT = {
  threeTerm: "$\\omega$에 대하여 정리한 식에 $\\omega^2+\\omega=-1$을 넣어 하나의 수로 정리해도 된다.",
  realPair:
    "$\\omega^3=1$에서 $\\dfrac{1}{\\omega}=\\omega^2=-1-\\omega$, $\\dfrac{1}{\\overline{\\omega}}=\\omega$를 얻어도 된다.",
  weighted:
    "지수를 $3$으로 나눈 나머지에 따라 $\\omega$, $\\omega^2$, $1$로 바꾸고 그 계수를 따로 모은 풀이는 묶음의 합을 구하지 않아도 이 기준의 점수를 준다.",
  shiftedSquare: "$(1+\\omega)^2=1+2\\omega+\\omega^2=\\omega$를 구해 지수를 줄여도 된다.",
  shiftedReduce:
    "$(1+\\omega)^2=\\omega$로 줄인 풀이는 남은 $\\omega$의 거듭제곱을 $\\omega^3=1$로 줄여 같은 값을 얻으면 이 기준의 점수를 준다.",
  sixCases:
    "나머지가 $0$부터 $5$까지인 여섯 경우에 $\\omega^{2n}-\\omega^{n}+1$을 직접 계산해 $0$인지 가린 풀이는 여섯 값이 서로 다름을 따로 밝히지 않아도 이 기준의 점수를 준다. $(\\omega^{n}+1)(\\omega^{2n}-\\omega^{n}+1)=\\omega^{3n}+1=(-1)^{n}+1$을 써도 된다.",
  cubeSum:
    "$\\omega^{n}=-1$이면 $\\omega^{2n}-\\omega^{n}+1=3$이므로, 앞의 식에서 조건은 $(-1)^{n}=-1$이고 $\\omega^{n}\\ne -1$인 것과 같다고 밝혀도 된다.",
  cubeSumResidue:
    "앞의 풀이에서는 $n$은 홀수이고, $\\omega^{n}=-1$이 되는 수($6$으로 나눈 나머지가 $3$인 수)는 아니라고 정해도 된다.",
  cubeStart:
    "$\\omega^{3n}=(-1)^{n}$을 쓰는 풀이는 $\\omega^3=-1$만 밝히면 이 기준의 점수를 준다.",
  divisibleMiss:
    "인수정리로 $\\omega^{n}=\\omega^2$을 세웠으나 세 값이 서로 다름이나 $P(\\overline{\\omega})=0$도 됨을 밝히지 않았다.",
};

/** 세 수의 차(평행이동 · 부호 · 차례를 지운 열쇠) — a²+b²+c²−ab−bc−ca는 셋의 차만으로 정해진다 */
const diffKey = (a: number, b: number, c: number) => {
  const s = [a, b, c].sort((u, v) => u - v);
  const d = [s[1] - s[0], s[2] - s[1]];
  return [d.join(","), [...d].reverse().join(",")].sort()[0];
};

export const x18: HighExpansion = {
  lesson: "HC10218",
  more: {
    /* ── 기본 ── */
    "power-sum-plus-constant-by-cycle": more<[number, number, number, number]>({
      domain: "두 지수 a, b는 4~60, 더하는 수 c는 ±1~9, 정답 자리 0~4",
      when: "두 지수를 3으로 나눈 나머지가 모두 0이거나 1과 2이다(그래야 합이 실수).",
      branch: "나머지가 모두 0 / 1과 2 — 줄인 뒤 쓰는 식이 다르다",
      load: "지수 60 이하",
      each: () =>
        seated(
          few(
            spread(
              grid(span(4, 60), span(4, 60), nonzero(9)).filter(
                ([a, b]) => a < b && (a % 3 === 0 ? b % 3 === 0 : a % 3 + (b % 3) === 3),
              ),
              "x18-power-sum",
            ),
            300,
          ),
        ),
      twin: (a, b, c) => `${a % 3},${b % 3},${c}`,
      patch: seat("power-sum-plus-constant-by-cycle"),
      count: 5,
    }),
    "product-with-conjugate-shifted": more<[number, number]>({
      domain: "더하는 수 p는 ±2~20, 정답 자리 0~4",
      when: "p가 0, 1이면 한 인수가 ω 꼴이라 곱이 바로 나온다.",
      branch: "더하는 수가 홀수 / 짝수",
      load: "곱 p²−p+1이 400 이하",
      each: () => seated(spread([...span(2, 20), ...span(-20, -2)].map((p) => [p]), "x18-conj-shift")),
      // ω+ω̄=−1 이라 (1−p+ω)(1−p+ω̄)=(p+ω̄)(p+ω): p 와 1−p 는 같은 문항이다.
      twin: (p) => `${Math.max(p, 1 - p)}`,
      patch: seat("product-with-conjugate-shifted"),
      count: 5,
    }),
    "count-of-exponents-giving-one": more<[number]>({
      domain: "끝 N은 10~300",
      when: "답은 N을 3으로 나눈 몫이다.",
      branch: "3의 배수가 아닌 끝 / 3의 배수인 끝",
      load: "N 300 이하",
      each: () => spread(span(10, 300).map((N) => [N] as [number]), "x18-count-one"),
      twin: answerOf("count-of-exponents-giving-one"),
      count: 5,
    }),
    "product-of-three-term-and-its-conjugate-form": more<[number, number, number]>({
      domain: "세 계수 a, b, c는 ±1~5",
      when: "a²+b²+c²−ab−bc−ca는 세 수의 차로만 정해지므로, 차가 같은 두 조건은 한 문항으로 본다.",
      branch: "두 수씩 곱한 합이 양수 / 음수",
      load: "계수 5 이하",
      each: () => few(spread(grid(nonzero(5), nonzero(5), nonzero(5)), "x18-three-term"), 300),
      twin: (a, b, c) => diffKey(a, b, c),
      patch: (item) => alsoAlt(item, 3, ALT.threeTerm),
      count: 5,
    }),
    /* ── 응용 ── */
    "real-coefficients-of-reduced-power-expression": more<[number, number, number, number]>({
      domain: "두 지수 a, b는 4~30, 곱하는 수 p는 ±1~6, 정답 자리 0~4",
      when: "공개한 `make`가 m, n이 실수인 조건만 낸다.",
      branch: "나머지가 0인 지수가 있음 / 없음",
      load: "지수 30 이하",
      each: () =>
        seated(few(spread(grid(span(4, 30), span(4, 30), nonzero(6)).filter(([a, b]) => a !== b), "x18-reduced"), 300)),
      twin: (a, b, p) => `${a % 3},${b % 3},${p}`,
      // 줄인 식에 ω²이 없으면 «ω²=−ω−1을 넣어 정리하면» 줄은 하지 않은 일이다(검토 6) — 그 줄을 뺀다.
      patch: (item, a, b, p, place) => {
        const x = seat("real-coefficients-of-reduced-power-expression")(item, a, b, p, place);
        if (PUBLISHED.has(`real-coefficients-of-reduced-power-expression|${JSON.stringify([a, b, p, place])}`)) return x;
        return a % 3 === 2 || b % 3 === 2 ? x : dropLine(x, 2);
      },
      count: 5,
    }),
    "sum-of-reciprocals-of-shifted-root-and-conjugate": more<[number, number]>({
      domain: "더하는 수 p는 ±2~15, 정답 자리 0~4",
      when: "p=1이면 분모가 −ω²로 바뀌어 다른 판단이다.",
      branch: "더하는 수가 양수 / 음수",
      load: "분모 p²−p+1이 250 이하",
      each: () => seated(spread([...span(2, 15), ...span(-15, -2)].map((p) => [p]), "x18-reciprocal")),
      // ω+ω̄=−1 이라 (1−p)+ω=−(p+ω̄): p 와 1−p 는 부호만 다른 같은 문항이다(검토 2 · 3).
      twin: (p) => `${Math.min(p, 1 - p)}`,
      patch: (item, p, place) =>
        rewrong(
          seat("sum-of-reciprocals-of-shifted-root-and-conjugate")(item, p, place),
          `분자를 통분할 때 $${wrap(p)}$를 한 번만 더했다.`,
          fitJosa(`통분한 분자에서 $${p}$를 한 번만 더했다.`),
        ),
      // 보기를 분모 60 이하의 분수로 쓸 수 있는 p 는 −9~10 이고, p 와 1−p 를 묶으면 공개한 다섯이 쓰지 않은 짝은 셋이다.
      count: 3,
    }),
    "product-of-one-plus-consecutive-powers": more<[number]>({
      domain: "마지막 지수 N은 3의 배수 21~39",
      when: "N이 3의 배수여야 세 개씩 묶인다.",
      branch: "묶음의 수가 홀수 / 짝수",
      load: "답 2^(N/3)이 8192 이하",
      each: () => spread(span(7, 13).map((m) => [3 * m] as [number]), "x18-one-plus"),
      twin: answerOf("product-of-one-plus-consecutive-powers"),
      count: 5,
    }),
    "count-of-exponents-making-three-term-zero": more<[number]>({
      domain: "끝 N은 10~200",
      when: "답은 1~N에서 3의 배수가 아닌 수의 개수이다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 200 이하",
      each: () => spread(span(10, 200).map((N) => [N] as [number]), "x18-three-zero"),
      test: endMatters("count-of-exponents-making-three-term-zero"),
      twin: answerOf("count-of-exponents-making-three-term-zero"),
      count: 5,
    }),
    "quadratic-with-shifted-root-and-conjugate": more<[number, number]>({
      domain: "p는 ±1~6, 더하는 수 q는 ±1~6",
      when: "공개한 `make`가 실수인 계수를 내는 조건만 낸다.",
      branch: "더하는 수가 양수 / 음수",
      load: "계수 6 이하",
      each: () => spread(grid(nonzero(6), nonzero(6)), "x18-quad-shift"),
      twin: (p, q) => rootsKey(p, q),
      patch: (item, p, q) => {
        const z = `${tm(p, "\\omega", true)}${sgn(q)}`;
        const [a, b] = [p - 2 * q, p * p - p * q + q * q];
        let x = alsoAlt(
          item,
          0,
          "뒤 기준의 다른 풀이처럼 $\\omega^2+\\omega+1=0$에 바로 넣어 풀면, 켤레복소수도 근임을 밝힌 것으로 이 기준의 점수를 준다.",
        );
        x = alsoAlt(
          x,
          1,
          fitJosa(
            `$y=${z}$로 놓으면 $\\omega=${omegaOf(p, q)}$이고, 이를 $\\omega^2+\\omega+1=0$에 넣어 정리한 $y^2${tm(a, "y")}+${b}=0$은 $\\overline{\\omega}$로 만든 수도 근으로 가지므로, 그 일차항의 계수에서 $a=${a}$를 얻으면 이 기준의 점수를 준다. 한 근 $${z}$를 $x^2+ax+b=0$에 넣고 $\\omega^2=-\\omega-1$로 정리해 $\\omega$의 계수가 $0$임에서 $a=${a}$를 얻어도 된다.`,
          ),
        );
        return alsoAlt(
          x,
          2,
          fitJosa(
            `앞의 풀이에서 얻은 식의 상수항에서 $b=${b}$를 얻거나, 한 근을 넣어 정리한 식의 실수부분이 $0$임에서 $b=${b}$를 얻으면 이 기준의 점수를 준다.`,
          ),
        );
      },
      count: 5,
    }),
    "remainder-of-power-polynomial-by-quadratic-factor": more<[number, number, number]>({
      domain: "두 지수 a>b는 3~30, 상수항 c는 ±1~9",
      when: "나머지가 상수가 아닌 조건(공개한 `make`가 거른다).",
      branch: "일차항의 계수가 양수 / 음수",
      load: "지수 30 이하",
      each: () => few(spread(grid(span(3, 30), span(3, 30), nonzero(9)).filter(([a, b]) => a > b), "x18-remainder"), 300),
      twin: (a, b, c) => `${a % 3},${b % 3},${c}`,
      // 좌변을 줄인 결과를 계수 비교 기준의 만점에 넣고, 줄인 다항식을 직접 나누는 길을 대안에 둔다(검토 8).
      // 줄인 다항식이 이미 일차 이하이면 나눌 것이 없다(재검토 3). 기준 1의 «나머지를 상수로 놓았다»는 그대로 하면
      // 식이 맞지 않아 답에 이르지 않으므로, 끝까지 이어져 다른 답이 나오는 잘못으로 바꾼다(재검토 4).
      patch: (item, a, b, c) => {
        const reduced = reducedPoly(a, b, c);
        const x = alsoAlt(
          foldInto(item, 2, ...splitReduced(item.steps[2] as string)),
          3,
          fitJosa(
            reduced.includes("x^2")
              ? `줄인 다항식 $${reduced}$를 $x^2+x+1$로 직접 나누어도 된다.`
              : `줄인 다항식 $${reduced}$는 차수가 $2$보다 작으므로 그대로 나머지로 읽어도 된다.`,
          ),
        );
        return remark(x, 0, 3, constantSlip(cycleOf(a)[0] + cycleOf(b)[0] + c));
      },
      count: 5,
    }),
    /* ── 심화하 ── */
    "sum-of-power-over-one-plus-double-power": more<[number, number]>({
      domain: "끝 N은 5~60, 정답 자리 0~4",
      when: "세 항씩 묶은 합과 남는 항으로 답이 정해진다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 60 이하",
      each: () => seated(spread(span(5, 60).map((N) => [N]), "x18-over-double")),
      twin: (N) => answerOf("sum-of-power-over-one-plus-double-power")(N, 0),
      patch: seat("sum-of-power-over-one-plus-double-power"),
      count: 5,
    }),
    "ordered-pairs-with-power-times-conjugate-power-one": more<[number, number]>({
      domain: "끝 N은 3~30, 정답 자리 0~4",
      when: "m≡n(mod 3)인 순서쌍의 개수이다.",
      branch: "끝을 3으로 나눈 나머지가 1 / 1이 아님",
      load: "N 30 이하",
      each: () => seated(spread(span(3, 30).map((N) => [N]), "x18-ordered-pairs")),
      twin: (N) => `${N}`,
      patch: seat("ordered-pairs-with-power-times-conjugate-power-one"),
      count: 5,
    }),
    "sum-of-squared-power-pairs-for-minus-one": more<[number]>({
      domain: "끝 N은 5~60",
      when: "여섯 항씩 같은 값이 되풀이된다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 60 이하",
      each: () => spread(span(5, 60).map((N) => [N] as [number]), "x18-squared-pairs"),
      twin: answerOf("sum-of-squared-power-pairs-for-minus-one"),
      count: 5,
    }),
    "conjugate-weighted-reciprocal-sum-for-minus-one": more<[number]>({
      domain: "더하는 수 p는 ±2~15",
      when: "p=±1이면 분모가 ω의 거듭제곱으로 바뀌어 다른 판단이다.",
      branch: "더하는 수가 양수 / 음수",
      load: "분모 p²+p+1이 250 이하",
      each: () => spread([...span(2, 15), ...span(-15, -2)].map((p) => [p] as [number]), "x18-weighted-recip"),
      twin: (p) => `${p}`,
      count: 5,
    }),
    "exponents-for-divisibility-by-quadratic-factor": more<[number]>({
      domain: "끝 N은 10~200",
      when: "n≡2(mod 3)인 n의 개수이다.",
      branch: "끝이 홀수 / 짝수",
      load: "N 200 이하",
      each: () => spread(span(10, 200).map((N) => [N] as [number]), "x18-divisible"),
      test: endMatters("exponents-for-divisibility-by-quadratic-factor"),
      twin: answerOf("exponents-for-divisibility-by-quadratic-factor"),
      // «켤레에서도 0»(충분성) 줄을 인수정리 기준의 만점에 넣는다(검토 7).
      patch: (item) => remark(foldInto(item, 1, ...splitFirst(item.steps[1] as string)), 2, 1, ALT.divisibleMiss),
      count: 5,
    }),
    "real-pair-from-reciprocals-of-root-and-conjugate": more<[number, number]>({
      domain: "우변 p+qω의 p, q는 ±1~8",
      when: "공개한 `make`가 실수인 a, b를 내는 조건만 낸다.",
      branch: "실수부분이 양수 / 음수",
      load: "계수 8 이하",
      each: () => spread(grid(nonzero(8), nonzero(8)), "x18-real-pair"),
      // ω 와 ω̄ 의 이름을 바꾸면 p+qω̄=(p−q)−qω 이고 a, b 가 자리를 바꾼다: (p, q)와 (p−q, −q)는 같은 문항이다.
      twin: (p, q) => first(`${p},${q}`, `${p - q},${-q}`),
      patch: (item) => alsoAlt(item, 0, ALT.realPair),
      count: 5,
    }),
    /* ── 심화중 ── */
    "count-where-one-plus-root-power-is-real": more<[number, number]>({
      domain: "끝 N은 20~150, 정답 자리 0~4",
      when: "1+ω=−ω²이므로 (1+ω)ⁿ이 실수인 것은 n이 3의 배수일 때이다.",
      branch: "끝이 3의 배수가 아님 / 3의 배수",
      load: "N 150 이하",
      each: () => seated(spread(span(20, 150).map((N) => [N]), "x18-one-plus-real")),
      twin: (N) => answerOf("count-where-one-plus-root-power-is-real")(N, 0),
      patch: seat("count-where-one-plus-root-power-is-real"),
      count: 5,
    }),
    "fourth-power-sum-of-two-real-numbers-from-norm-and-sum": more<[number, number, number]>({
      domain: "합 s는 1~9, 곱의 식의 값 k는 1~60, 정답 자리 0~4",
      when: "두 실수가 있고(판별식 ≥ 0) 네제곱의 합이 정수이다(공개한 `make`가 거른다).",
      branch: "곱이 양수 / 음수",
      load: "k 60 이하",
      each: () => seated(spread(grid(span(1, 9), span(1, 60)), "x18-fourth-power")),
      twin: (s, k) => `${s},${k}`,
      patch: seat("fourth-power-sum-of-two-real-numbers-from-norm-and-sum"),
      count: 5,
    }),
    "remainder-by-quadratic-for-minus-one-evaluated": more<[number, number, number, number]>({
      domain: "두 지수 a, b는 2~14, c는 ±1~6, 넣는 수 p는 ±1~5",
      when: "나머지가 상수가 아닌 조건(공개한 `make`가 거른다).",
      branch: "일차항의 계수가 양수 / 음수",
      load: "지수 14 이하",
      each: () => few(spread(grid(span(2, 14), span(1, 14), nonzero(6), nonzero(5)), "x18-remainder-minus"), 300),
      // P(p)=R(p)이면 나머지를 구하지 않고 P(p)만 계산해도 답이 나온다(검토 후반 1) — 그런 넣는 수는 쓰지 않는다.
      test: (a, b, c, p) =>
        (p - 1) ** a + p ** b + c === Number(answerOf("remainder-by-quadratic-for-minus-one-evaluated")(a, b, c, p).replaceAll("$", "")) &&
        "P(p)=R(p)",
      twin: (a, b, c, p) => `${a % 6},${b % 6},${c},${p}`,
      count: 5,
    }),
    "sum-of-exponents-where-power-and-conjugate-power-sum-is-minus-one": more<[number]>({
      domain: "끝 N은 10~80",
      when: "n≡2, 4(mod 6)인 n의 합이다.",
      branch: "짝이 없는 수가 남음 / 모두 짝지어짐",
      load: "N 80 이하",
      each: () => spread(span(10, 80).map((N) => [N] as [number]), "x18-minus-one-sum"),
      twin: answerOf("sum-of-exponents-where-power-and-conjugate-power-sum-is-minus-one"),
      count: 5,
    }),
    "remainder-by-cube-minus-one-from-two-remainders": more<[number, number, number]>({
      domain: "x−1로 나눈 나머지 r는 −12~12, x²+x+1로 나눈 나머지 mx+n의 m, n은 ±1~6",
      when: "나머지의 계수가 정수인 조건(공개한 `make`가 거른다).",
      branch: "이차항의 계수가 양수 / 음수",
      load: "계수 12 이하",
      each: () => few(spread(grid(span(-12, 12), nonzero(6), nonzero(6)), "x18-two-remainders"), 300),
      // 이차항의 계수가 0이면 «나머지를 일차식으로 놓은» 풀이가 맞는 풀이가 된다.
      test: (r, m, nn) => r - m - nn === 0 && "이차항이 없음",
      patch: (item, r, m, nn) => {
        const form = `a(x^2+x+1)${m < 0 ? "" : "+"}${poly([m, nn])}`;
        const x = alsoAlt(
          item,
          2,
          fitJosa(
            `$x^3-1$이 $x^2+x+1$로 나누어떨어지므로 $P(x)$를 $x^3-1$로 나눈 나머지를 다시 $x^2+x+1$로 나눈 나머지는 $${poly([m, nn])}$이다. 이것으로 나머지를 $${form}$로 놓은 까닭을 밝히면 이 기준의 점수를 준다.`,
          ),
        );
        // 기준 1의 «나머지를 일차식으로 놓았다»는 그대로 하면 b+c가 맞지 않아 답에 이르지 않는다(재검토 4). ω를 넣은
        // 식만으로 b, c를 정하고 x=1의 조건을 쓰지 않은 잘못으로 바꾼다(이차항의 계수가 0이 아니라 정답과 다르다).
        return remark(
          alsoAlt(
            x,
            3,
            fitJosa(
              `나머지를 $${form}$로 놓은 풀이는 $x=1$을 넣은 $3a${sgn(m + nn)}=${r}$을 풀어 $a=${(r - m - nn) / 3}$를 구하고 나머지를 정리해도 된다.`,
            ),
          ),
          0,
          3,
          fitJosa(
            `나머지를 일차식 $bx+c$로 놓고 $\\omega$를 넣은 식만으로 $b=${m}$, $c=${nn}$을 정해, $x=1$의 조건을 쓰지 않고 나머지를 $${poly([m, nn])}$로 구했다.`,
          ),
        );
      },
      count: 5,
    }),
    "count-of-exponents-making-minus-one-quadratic-zero": more<[number]>({
      domain: "끝 N은 10~120",
      when: "n이 3의 배수가 아니면서 짝수 · 홀수에 따라 값이 갈린다(공개한 `make`가 거른다).",
      branch: "끝이 6의 배수가 아님 / 6의 배수",
      load: "N 120 이하",
      each: () => spread(span(10, 120).map((N) => [N] as [number]), "x18-minus-quad-zero"),
      test: endMatters("count-of-exponents-making-minus-one-quadratic-zero"),
      twin: answerOf("count-of-exponents-making-minus-one-quadratic-zero"),
      patch: (item, N) =>
        alsoAlt(
          alsoAlt(alsoAlt(alsoAlt(alsoAlt(item, 0, ALT.cubeStart), 1, ALT.sixCases), 2, ALT.cubeSum), 3, ALT.cubeSumResidue),
          4,
          fitJosa(`$${N}$ 이하의 홀수의 개수에서 $6$으로 나눈 나머지가 $3$인 수의 개수를 빼어 세어도 된다.`),
        ),
      count: 5,
    }),
    /* ── 심화상 ── */
    "sum-of-shifted-root-powers-with-conjugate": more<[number, number, number]>({
      domain: "첫 지수 M은 2~20, 끝 N은 M+5~60, 정답 자리 0~4",
      when: "(1+ω)ⁿ+(1+ω̄)ⁿ은 여섯 항마다 되풀이된다.",
      branch: "앞의 합에 남는 항이 있음 / 없음",
      load: "N 60 이하",
      each: () =>
        seated(few(spread(grid(span(2, 20), span(7, 60)).filter(([M, N]) => N >= M + 5), "x18-shifted-sum"), 300)),
      twin: (M, N) => `${M},${N}`,
      patch: seat("sum-of-shifted-root-powers-with-conjugate"),
      count: 5,
    }),
    "sum-of-coefficients-of-quadratics-with-power-roots": more<[number]>({
      domain: "끝 N은 5~60",
      when: "ωⁿ이 허수인 n마다 이차방정식이 하나씩 있다.",
      branch: "남는 항이 있음 / 없음",
      load: "N 60 이하",
      each: () => spread(span(5, 60).map((N) => [N] as [number]), "x18-power-roots"),
      twin: answerOf("sum-of-coefficients-of-quadratics-with-power-roots"),
      count: 5,
    }),
    "weighted-sum-of-powers-in-linear-form": more<[number]>({
      domain: "끝 N은 5~40",
      when: "세 항씩 묶은 합이 일정하게 늘고, 남는 항이 있으면 따로 더한다.",
      branch: "남는 항이 있음 / 없음",
      load: "N 40 이하",
      each: () => spread(span(5, 40).map((N) => [N] as [number]), "x18-weighted-sum"),
      twin: (N) => `${N}`,
      patch: (item) => alsoAlt(item, 1, ALT.weighted),
      count: 5,
    }),
    "remainder-of-shifted-power-by-quadratic-factor": more<[number]>({
      domain: "지수 N은 5~40",
      when: "x+1=−x²(mod x²+x+1)이므로 (x+1)ᴺ은 ±x^(2N) 꼴로 줄어든다.",
      branch: "지수가 홀수 / 짝수",
      load: "N 40 이하",
      each: () => spread(span(5, 40).map((N) => [N] as [number]), "x18-shifted-remainder"),
      twin: (N) => `${N}`,
      // 기준 1의 «나머지를 상수로 놓았다»를 끝까지 이어지는 잘못으로(재검토 4). (1+ω)ᴺ=(−1)ᴺω²ᴺ의 상수항이 n0이다.
      patch: (item, N) => {
        const x = alsoAlt(alsoAlt(item, 2, ALT.shiftedSquare), 3, ALT.shiftedReduce);
        const [n0, m] = cycleOf(2 * N).map((v) => (N % 2 ? -v : v));
        return m === 0 ? x : remark(x, 0, 3, constantSlip(n0));
      },
      count: 5,
    }),
  },
  extra: x18Extra,
};
