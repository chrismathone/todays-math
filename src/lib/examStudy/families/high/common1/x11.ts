/**
 * HC10111 인수분해(곱셈공식의 역) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p11.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x11extra.ts`에
 * 둔다. 이 차시의 조건은 «공식에 넣는 두 · 세 밑»이어서 문자의 이름을 바꾸거나(x↔y, y↔z), 한 문자를 -y로 바꾸거나,
 * 식 전체에 -1을 곱하거나 같은 배로 늘이는 것만으로 같은 문항이 된다. 그래서 유형 안의 열쇠(`twin`)는 이 바꿈을
 * 지운 밑의 짝으로 짓고, 차시 전체의 «같은 수» 열쇠(`same`)는 «어느 공식에 어떤 밑을 넣었나»로 짓는다.
 *
 * 늘리지 않는 공개 유형
 * - common-factor-before-cubes: x를 -x로 바꾸면 b의 부호가, 공통인수의 계수 a는 식 전체의 배수라서 남는 열쇠가 |b|
 *   하나인데 공개한 판이 1~5를 다 썼다.
 * - not-a-factor-of-sixth-powers: 인수가 아닌 보기의 꼴 셋과 밑의 짝이 공개한 판과 거의 다 겹친다.
 * - shifted-cube-has-one-zero: 평행이동과 x를 -x로 바꾸는 것을 지우면 열쇠가 |b|뿐인데 공개한 판이 2~5를 썼다.
 * - never-prime-sum-of-cubes, naturals-with-cubes-over-the-sum: 조건의 수가 하나라 공용 «배수» 열쇠(`Taken.scaled`)가
 *   공개한 판의 단위 1에 걸려 모든 후보를 같은 문항으로 본다.
 * - chain-of-fourth-power-fractions: 괄호 셋 이하에서 갈래 상한이 남기는 «앞에 남는 인수가 1»인 짝을 공개한 판이
 *   다 썼다.
 * - explain-the-fourth-power-formula: 남는 네제곱식(f4)을 새 구조 common-factor-of-cube-and-fourth-power가 먼저 쓰고,
 *   남은 짝은 공개한 판의 갈래 상한에 걸린다.
 * - lattice-line-and-a-lone-point: 공개한 판 다섯 가운데 넷이 «외딴 순서쌍이 있음»이라 합친 갈래가 이미 절반을
 *   넘는다. «범위 밖» 갈래는 오답이 겹쳐 보기 넷을 못 채우는 것이 많아, 몇 개를 더해도 절반 아래로 못 내린다.
 * - sixth-power-gap-of-naturals: 6 이하에서 서로소이고 공개한 판과 다른 짝은 다섯뿐인데, 남는 짝이 모두 «두 수의
 *   홀짝이 다름» 갈래라 공개한 판과 합치면 그 갈래가 절반을 넘는다.
 * - least-sum-of-weighted-cubes: positive-numbers-forced-equal과 같은 식(x³+p³y³+k³z³ ≥ 3pk·xyz)에서 다른 값을
 *   묻는 것이라 «같은 수» 열쇠를 함께 쓰고, 남는 (p, k)가 없다.
 */
import { more, type HighExpansion } from "../spec";
import { prime, primeFactors } from "./factor";
import { grid, nonzero, span, spread } from "./grid";
import { x11Extra } from "./x11extra";
import { gcd, least, turn } from "./x10kit";

/** 두 수의 짝을 이름 바꾸기(순서) · 부호 바꾸기로 지운 열쇠 */
const pairKey = (a: number, b: number) =>
  least(`${a},${b}`, `${b},${a}`, `${-a},${-b}`, `${-b},${-a}`);
const sorted = (...vs: number[]) => [...vs].sort((x, y) => x - y).join(",");

export const x11: HighExpansion = {
  lesson: "HC10111",
  more: {
    "factor-of-two-cubes": more<[number, number]>({
      domain: "x의 계수 p는 1~4, y의 계수 k는 ±1~5",
      when: "p와 |k|가 서로소이다(아니면 식 전체의 배수).",
      branch: "세제곱의 합 / 차",
      load: "세제곱의 계수 125 이하",
      each: () => spread(grid(span(1, 4), nonzero(5)), "factor-of-two-cubes"),
      test: (p, k) => gcd(p, k) !== 1 && "식 전체의 배수",
      // 밑의 짝(c3)을 새 구조 coefficients-of-cube-factors와 나눠 쓴다(새 구조를 먼저 고른다).
      count: 5,
      // x와 y를 맞바꾸면 두 밑이 바뀌고, 차는 -1을 곱한 식이 된다.
      twin: (p, k) => `${sorted(p, Math.abs(k))}|${Math.sign(k)}`,
      same: (p, k) => [`c3:${sorted(p, Math.abs(k))}|${Math.sign(k)}`],
    }),
    "four-terms-into-one-cube": more<[number, number, number]>({
      domain: "두 밑 a, b는 ±1~4",
      when: "a와 b가 서로소이고 a+b≠0(합이 0이면 부호를 바꾼 오답이 정답과 같다).",
      branch: "네 항의 부호가 같음 / 번갈아 바뀜",
      load: "계수 192 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4)).map(
            ([a, b]) => [a, b, 0] as [number, number, number],
          ),
          "four-terms-into-one-cube",
        ),
      test: (a, b) =>
        (gcd(a, b) !== 1 && "식 전체의 배수") || (a + b === 0 && "합이 0"),
      // 밑의 짝(c1)을 새 구조 one-cube-from-ends · value-of-a-four-term-cube가 먼저 쓴다.
      count: 1,
      twin: (a, b) => pairKey(a, b),
      same: (a, b) => [`c1:${pairKey(a, b)}`],
      patch: turn,
    }),
    "six-terms-into-one-square": more<[number, number]>({
      domain: "y, z의 계수 a, b는 ±1~5",
      when: "a≠b(답이 0이 아니다).",
      branch: "두 계수의 부호가 같음 / 다름",
      load: "계수 50 이하",
      each: () =>
        spread(grid(nonzero(5), nonzero(5)), "six-terms-into-one-square"),
      test: (a, b) => a === b && "답이 0",
      count: 5,
      // y와 z를 맞바꾸면 답의 부호만 바뀌고, y, z를 -y, -z로 바꾸면 두 계수의 부호가 바뀐다.
      twin: (a, b) => pairKey(a, b),
      same: (a, b) => [`s3:${pairKey(a, b)}`],
    }),
    "match-the-three-letter-formula": more<[number, number]>({
      domain: "y의 계수 p는 ±2~3, 상수 k는 ±1~4",
      when: "-3abc의 항이 남는다(p, k가 0이 아님). p가 ±1이면 풀이에 $(y)^3$이 찍혀 뺀다.",
      branch: "두 문자의 곱의 계수가 음수 / 양수",
      load: "계수 64 이하",
      each: () =>
        spread(grid(nonzero(3), nonzero(4)), "match-the-three-letter-formula"),
      test: (p) => Math.abs(p) === 1 && "문자 하나에 괄호",
      count: 3,
      // y를 -y로 바꾸면 p의 부호만 바뀐다.
      twin: (p, k) => `${Math.abs(p)},${k}`,
      same: (p, k) => [`t3:${Math.abs(p)},${k}`],
    }),
    "gap-of-two-linear-cubes": more<[number, number, number]>({
      domain: "두 일차식 2x+a, x+b에서 a는 ±1~7, b는 ±1~5",
      when: "a≠b(일차식인 인수의 상수항이 0이 아님), 실제 잘못 넷이 서로 다르다.",
      branch: "일차식인 인수의 상수항이 양수 / 음수",
      load: "답의 절댓값 99 이하",
      each: () =>
        spread(
          grid(nonzero(7), nonzero(5)).map(
            ([a, b]) => [a, b, 0] as [number, number, number],
          ),
          "gap-of-two-linear-cubes",
        ),
      test: (a, b) => a === b && "상수항이 0",
      count: 3,
      // x를 x+h로 옮기면 a, b가 2h, h만큼 바뀐다 — a-2b가 남는다.
      twin: (a, b) => `${a - 2 * b}`,
      same: (a, b) => [`g3:${a - 2 * b}`],
      patch: turn,
    }),
    "group-cubes-with-linear-terms": more<[number, number]>({
      domain: "y의 계수 p는 ±1~4, 일차식의 계수 m은 ±1~9",
      when: "p, m이 0이 아니다.",
      branch: "세제곱의 합을 묶음 / 차를 묶음",
      load: "계수 64 이하",
      each: () =>
        spread(grid(nonzero(4), nonzero(9)), "group-cubes-with-linear-terms"),
      count: 5,
      // y를 -y로 바꾸면 p의 부호만 바뀐다.
      twin: (p, m) => `${Math.abs(p)},${m}`,
      same: (p, m) => [`gl:${Math.abs(p)},${m}`],
    }),
    "three-cubes-with-zero-sum": more<[number, number]>({
      domain: "x+a의 a는 ±1~8, 2x+b의 b는 홀수 ±1~15",
      when: "공개한 판처럼 b가 홀수이고 a+b가 3의 배수가 아니다(일차식에서 묶어 낼 공약수가 없음).",
      branch: "두 상수항의 곱이 양수 / 음수",
      load: "상수항 19 이하",
      each: () =>
        spread(
          grid(
            nonzero(8),
            span(-15, 15).filter((v) => v % 2 !== 0),
          ),
          "three-cubes-with-zero-sum",
        ),
      test: (a, b) =>
        ((a + b) % 3 === 0 && "셋째 인수의 꼴이 다름") ||
        (Math.abs(a + b) > 19 && "값이 큼"),
      count: 5,
      // x를 x+h로 옮기면 a, b가 h, 2h만큼 바뀐다 — b-2a가 남는다.
      twin: (a, b) => `${b - 2 * a}`,
      same: (a, b) => [`z3:${b - 2 * a}`],
    }),
    "split-a-number-by-the-fourth-power": more<[number]>({
      domain: "n은 5~40",
      when: "n이 공개한 판과 다르다. 공개한 판에 «견주어 찾음»이 셋이라 갈래 상한으로 그쪽은 하나만 더 고른다.",
      branch: "자릿값에서 수가 바로 보임 / 네제곱수를 견주어 수를 찾음",
      load: "수 2561601 이하",
      each: () =>
        spread(
          span(5, 40).map((v) => [v] as [number]),
          "split-a-number-by-the-fourth-power",
        ),
      count: 3,
      twin: (v) => `${v}`,
      same: (v) => [`n4:${v}`],
    }),
    "box-with-the-volume-of-two-cubes": more<[number, number, number]>({
      domain: "x의 계수 p는 1~3, 상수 k는 ±1~5, x의 값 v는 1~6",
      when: "두 모서리의 길이가 양수이고, 빼는 경우에는 앞의 길이가 더 길다.",
      branch: "부피를 더하는 경우 / 빼는 경우",
      load: "부피 2000 이하",
      each: () =>
        spread(
          grid(span(1, 3), nonzero(5), span(1, 6)),
          "box-with-the-volume-of-two-cubes",
        ),
      test: (p, k, v) => {
        if (k < 0 && p * v <= -k) return "앞의 길이가 더 짧음";
        if (p * v + k <= 0) return "높이가 양수가 아님";
        const vol = (p * v) ** 3 + (k > 0 ? 1 : -1) * Math.abs(k) ** 3;
        return (
          (vol > 2000 && "값이 큼") || (gcd(p, k) !== 1 && "식 전체의 배수")
        );
      },
      count: 3,
      twin: (p, k) => `${p},${k}`,
      same: (p, k) => [`bx:${p},${k}`],
    }),
    "signs-inside-a-three-term-square": more<[number, number, number, number]>({
      domain: "두 계수의 절댓값 p<k는 1~6, 최솟값만 · 최댓값과 최솟값의 합",
      when: "p<k(y와 z를 맞바꾸면 같은 문항).",
      branch: "최댓값과 최솟값을 모두 구함 / 최솟값만 구함",
      load: "계수 36 이하",
      each: () =>
        spread(
          grid(span(1, 6), span(1, 6), [0, 1])
            .filter(([p, k]) => p < k)
            .map(
              ([p, k, f]) => [p, k, f, 0] as [number, number, number, number],
            ),
          "signs-inside-a-three-term-square",
        ),
      count: 3,
      twin: (p, k, f) => `${p},${k}|${f}`,
      same: (p, k, f) => [`sg:${p},${k}|${f}`],
      patch: turn,
    }),
    "positive-numbers-forced-equal": more<[number, number, number, number]>({
      domain: "두 계수 p≤k는 1~4, a의 값 t는 p, k의 공배수",
      when: "t를 바꾸는 것은 세 수를 같은 배로 늘이는 것이라 (p, k)마다 하나만 쓴다.",
      branch: "두 문자의 값이 같음 / 세 문자의 값이 모두 다름",
      load: "a+b+c 30 이하",
      each: () =>
        spread(
          grid(span(1, 4), span(1, 4), span(1, 24))
            .filter(([p, k, t]) => p <= k && t % p === 0 && t % k === 0)
            .map(
              ([p, k, t]) => [p, k, t, 0] as [number, number, number, number],
            ),
          "positive-numbers-forced-equal",
        ),
      test: (p, k, t) =>
        (p === 1 && k === 1 && "세 수가 모두 같은 자명한 식") ||
        (t + t / p + t / k > 30 && "값이 큼"),
      // (p, k)가 1~4이고 공개한 판이 다섯 짝을 써서 남는 짝이 적다.
      count: 1,
      twin: (p, k) => `${p},${k}`,
      same: (p, k) => [`pf:${p},${k}`],
      patch: turn,
    }),
    "prime-factors-of-sixth-power-gap": more<[number]>({
      domain: "밑 k는 3~12",
      when: "k가 공개한 판과 다르다.",
      branch: "밑이 홀수 / 짝수",
      load: "수 12^6 이하",
      each: () =>
        spread(
          span(3, 12).map((v) => [v] as [number]),
          "prime-factors-of-sixth-power-gap",
        ),
      // 네 인수가 모두 소수이면 소인수분해를 할 것이 없다.
      test: (k) =>
        [k - 1, k + 1, k * k + k + 1, k * k - k + 1].every(
          (v) => v === 1 || prime(v),
        ) && "소인수분해할 인수가 없음",
      count: 3,
      twin: (k) => `${k}`,
      same: (k) => [`p6:${k}`, `ps:${primeFactors(k ** 6 - 1).join(",")}`],
    }),
    "sum-from-gaps-and-cubes": more<[number, number, number]>({
      domain: "두 차 p, k는 ±1~5, 합 S는 ±1~9",
      when: "S를 바꾸는 것은 조건의 수를 같은 배로 늘이는 것이라 (p, k)마다 하나만 쓴다.",
      branch: "세 수가 차례로 놓임 / 가운데 문자가 가장 크거나 작음",
      load: "S(p²+pk+k²) 300 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(9)),
          "sum-from-gaps-and-cubes",
        ),
      test: (p, k, S) =>
        Math.abs(S * (p * p + p * k + k * k)) > 300 && "값이 큼",
      count: 5,
      // a와 c를 맞바꾸면 (p, k)가 (-k, -p)로, 세 수의 부호를 바꾸면 (-p, -k)로 바뀐다.
      twin: (p, k) =>
        least(`${p},${k}`, `${-k},${-p}`, `${-p},${-k}`, `${k},${p}`),
      same: (p, k) => [
        `gp:${least(`${p},${k}`, `${-k},${-p}`, `${-p},${-k}`, `${k},${p}`)}`,
      ],
    }),
    "hidden-difference-in-cubes": more<[number, number, number]>({
      domain: "두 수의 차 k는 1~5, 작은 수 y는 1~6",
      when: "k와 y가 서로소이다(아니면 두 수를 같은 배로 늘인 것).",
      branch: "두 수의 차가 홀수 / 짝수",
      load: "xy 60 이하",
      each: () =>
        spread(
          grid(span(1, 5), span(1, 6)).map(
            ([k, y]) => [k, y, 0] as [number, number, number],
          ),
          "hidden-difference-in-cubes",
        ),
      test: (k, y) =>
        (gcd(k, y) !== 1 && "같은 배로 늘인 두 수") ||
        ((y + k) * y > 60 && "값이 큼"),
      count: 3,
      twin: (k, y) => `${k},${y}`,
      same: (k, y) => [`hd:${k},${y}`],
      // 세 문항의 정답 자리가 셋으로 갈리도록 자리를 정하는 해시에 유형의 이름을 섞는다.
      patch: (item, ...a) => turn(item, ...a, "hd"),
    }),
    "integer-valued-cubic-fraction": more<[number, number, number]>({
      domain: "분모의 상수 b는 1~4, 분자의 상수 a는 ±1~120",
      when: "남는 수 a-b³이 0이 아니고, 약수 가운데 b 이하인 것과 b보다 큰 것이 모두 있다.",
      branch: "남는 수가 양수 / 음수",
      load: "남는 수의 절댓값 120 이하",
      each: () =>
        spread(
          grid(span(1, 4), nonzero(120)).map(
            ([b, a]) => [b, a, 0] as [number, number, number],
          ),
          "integer-valued-cubic-fraction",
        ),
      test: (b, a) => {
        const D = a - b ** 3;
        if (D === 0 || Math.abs(D) > 120) return "남는 수가 0이거나 큼";
        const ds = span(1, Math.abs(D)).filter((v) => D % v === 0);
        const good = ds.filter((v) => v > b).length;
        // 답이 셋 이상이어야 정답보다 작은 오답이 있어 정답 자리가 한쪽에 몰리지 않는다.
        return (
          (good === ds.length && "빠지는 약수가 없음") ||
          ((good < 3 || ds.length < 4) && "세는 수가 적음")
        );
      },
      // 공개 유형의 오답이 대개 정답보다 커서 정답 자리가 ①②에 몰린다. 자리가 셋으로 갈리지 않아 셋을 두지
      // 않고, 둘을 고르면 같은 답의 상한에 걸려 하나만 남는다.
      count: 1,
      twin: (b, a) => `${b}|${a - b ** 3}`,
      same: (b, a) => [`iv:${b}|${a - b ** 3}`],
      // 세 문항의 정답 자리가 셋으로 갈리도록 자리를 정하는 해시에 유형의 이름을 섞는다.
      patch: (item, ...a) => turn(item, ...a, "iv"),
    }),
    "cubes-from-the-mean": more<[number, number, number]>({
      domain: "평균 m은 ±1~3, 옮긴 두 수 u, w는 ±1~4",
      when: "옮긴 세 수 u, w, -u-w의 곱이 0이 아니다.",
      branch: "세 수의 평균이 양수 / 음수",
      load: "답의 절댓값 400 이하",
      each: () =>
        spread(grid(nonzero(3), nonzero(4), nonzero(4)), "cubes-from-the-mean"),
      test: (m, u, w) => {
        if (u + w === 0) return "곱이 0";
        const as = [u, w, -u - w].map((v) => v + m);
        return Math.abs(as.reduce((s, v) => s + v ** 3, 0)) > 400 && "값이 큼";
      },
      count: 3,
      // 세 수의 이름을 바꾸거나 모두 부호를 바꾸면(평균의 부호도 바뀜) 같은 문항이다.
      twin: (m, u, w) =>
        least(`${m}|${sorted(u, w, -u - w)}`, `${-m}|${sorted(-u, -w, u + w)}`),
      same: (m, u, w) => [
        `cm:${least(`${m}|${sorted(u, w, -u - w)}`, `${-m}|${sorted(-u, -w, u + w)}`)}`,
      ],
    }),
    "three-reals-with-one-cubic-relation": more<[number, number]>({
      domain: "두 근 r<s는 ±1~5",
      when: "세 근 r, s, -r-s가 서로 다르고 0이 아니다.",
      branch: "세 수의 곱이 양수 / 음수",
      load: "계수 75 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5)).filter(([r, s]) => r < s),
          "three-reals-with-one-cubic-relation",
        ),
      test: (r, s) => {
        const t = -r - s;
        return (t === 0 || t === r || t === s) && "세 근이 서로 다르지 않음";
      },
      count: 3,
      // 세 근의 이름을 바꾸거나 모두 부호를 바꾸면 같은 문항이다.
      twin: (r, s) => least(sorted(r, s, -r - s), sorted(-r, -s, r + s)),
      same: (r, s) => [
        `tr:${least(sorted(r, s, -r - s), sorted(-r, -s, r + s))}`,
      ],
    }),
    "triangles-from-cubes-of-gaps": more<[number]>({
      domain: "둘레의 길이는 7~40",
      when: "삼각형이 둘 이상이다.",
      branch: "정삼각형이 들어 있음 / 없음",
      load: "개수 10 이하",
      each: () =>
        spread(
          span(7, 40).map((v) => [v] as [number]),
          "triangles-from-cubes-of-gaps",
        ),
      test: (L) => {
        const n = Math.ceil(L / 2) - 1 - (Math.floor(L / 4) + 1) + 1;
        return (n < 2 || n > 10) && "개수가 맞지 않음";
      },
      count: 5,
      twin: (L) => `${L}`,
      same: (L) => [`tg:${L}`],
    }),
    "three-integers-from-gaps": more<[number, number, number]>({
      domain: "가장 작은 수 a는 -4~4, 두 차 p, q는 1~5",
      when: "세 정수가 하나로 정해진다.",
      branch: "세 정수의 합이 양수 / 음수",
      load: "곱의 절댓값 200 이하",
      each: () =>
        spread(
          grid(span(-4, 4), span(1, 5), span(1, 5)).map(
            ([a, p, q]) => [a, a + p, a + p + q] as [number, number, number],
          ),
          "three-integers-from-gaps",
        ),
      test: (a, b, c) => {
        const S = a + b + c;
        if (S === 0) return "합이 0";
        if (Math.abs(a * b * c) > 200 || a * b * c === 0)
          return "곱이 0이거나 큼";
        const T = (b - a) ** 2 + (b - a) * (c - b) + (c - b) ** 2;
        const hits = span(1, 20).flatMap((u) =>
          span(1, 20).filter(
            (w) => u * u + u * w + w * w === T && (S - 2 * u - w) % 3 === 0,
          ),
        );
        return hits.length !== 1 && "세 정수가 하나로 정해지지 않음";
      },
      count: 3,
      // 세 수에 같은 수를 더하거나 부호를 바꾸어 뒤집으면 두 차의 짝만 남는다.
      twin: (a, b, c) => sorted(b - a, c - b),
      same: (a, b, c) => [`ti:${sorted(b - a, c - b)}`],
    }),
    "zero-sum-integers-with-cube-sum": more<[number]>({
      domain: "세 정수의 곱 m은 ±2~90",
      when: "pq(p+q)=|m|인 자연수 p≤q가 있다.",
      branch: "세 정수의 곱이 양수 / 음수",
      load: "|m| 90 이하",
      each: () =>
        spread(
          nonzero(90).map((v) => [v] as [number]),
          "zero-sum-integers-with-cube-sum",
        ),
      test: (m) => {
        const abs = Math.abs(m);
        const ok = span(1, 10).some((p) =>
          span(p, 60).some((q) => p * q * (p + q) === abs),
        );
        return !ok && "세 정수가 없음";
      },
      count: 3,
      // 세 정수의 부호를 모두 바꾸면 m의 부호만 바뀐다.
      twin: (m) => `${Math.abs(m)}`,
      same: (m) => [`zs:${Math.abs(m)}`],
    }),
  },
  extra: x11Extra,
  same: {},
};
