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
 * - factor-of-two-cubes: «다음 중 인수인 것은»이라 x, y에 수를 넣어 주어진 식의 값이 보기의 값으로
 *   나누어떨어지는지만 보면 정답이 남는다(HC10111 검토 7 — 5~9). 보기는 공개한 판의 그리기가 정하고, 흔한 잘못에서
 *   나온 보기로는 이 길을 막지 못한다. 같은 공식의 계수를 묻는 새 구조 coefficients-of-cube-factors가 남는다.
 * - hidden-difference-in-cubes: 공개한 판의 그리기가 두 수가 자연수인 것만 그려, xy를 두 자연수의 곱으로 나누어
 *   넣어 보기만 해도 정답이 남는다(HC10111 검토 7). 두 수가 무리수인 새 구조
 *   hidden-difference-with-an-irrational-sum이 이 자리를 맡는다.
 */
import { aim, reline, remark, rewrong } from "../more";
import { frac, num } from "../mp";
import { more, type HighExpansion } from "../spec";
import { prime, primeFactors } from "./factor";
import { grid, nonzero, span, spread } from "./grid";
import { pt } from "./kit";
import { markProcessOnly } from "./processOnly";
import { x11Extra } from "./x11extra";
import { gcd, least, turn } from "./x10kit";

/** 두 수의 짝을 이름 바꾸기(순서) · 부호 바꾸기로 지운 열쇠 */
const pairKey = (a: number, b: number) =>
  least(`${a},${b}`, `${b},${a}`, `${-a},${-b}`, `${-b},${-a}`);
const sorted = (...vs: number[]) => [...vs].sort((x, y) => x - y).join(",");
/** 2로 나누어지지 않을 때까지 나눈 수(x를 ±2t로 바꾸어 같은 꼴이 되는 것을 지운다) */
const oddPart = (v: number) => {
  let n = v;
  while (n > 0 && n % 2 === 0) n /= 2;
  return n;
};
/** 계수 c를 문자 앞에 붙인다(1이면 생략). */
const cf = (c: number, rest: string) => (c === 1 ? rest : `${c}${rest}`);
/** 합이 0인 세 정수를 이름 바꾸기 · 부호 바꾸기 · 같은 배로 늘이기로 지운 열쇠 */
const prim = (...vs: number[]) => {
  const g = vs.reduce((s, v) => gcd(s, v), 0) || 1;
  const ws = vs.map((v) => v / g);
  return least(sorted(...ws), sorted(...ws.map((v) => -v)));
};

export const x11: HighExpansion = {
  lesson: "HC10111",
  more: markProcessOnly(
    {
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
        // HC10111 검토(10 ②): «두 수의 덧셈을 잘못했다»는 까닭이 없어 되짚을 수 없다 — b를 더하지 않은 값으로 바꾼다.
        patch: (item, a, b, u) =>
          turn(
            rewrong(item, "두 수의 덧셈을 잘못했다.", () => [
              a,
              `$b$를 더하지 않고 $a$의 값만 답했다.`,
            ]),
            a,
            b,
            u,
          ),
      }),
      "six-terms-into-one-square": more<[number, number]>({
        domain: "y, z의 계수 a, b는 ±1~5",
        when: "a≠b(답이 0이 아니다).",
        branch: "두 계수의 부호가 같음 / 다름",
        load: "계수 50 이하",
        each: () =>
          spread(grid(nonzero(5), nonzero(5)), "six-terms-into-one-square"),
        // y, z를 함께 같은 배로 바꾸면 두 계수가 같은 배가 되므로 서로소인 짝만 둔다(공개한 판도 모두 서로소).
        // 열쇠가 부호를 지우므로 두 갈래가 같은 짝을 나눠 쓴다. 공개한 판이 쓰지 않은 서로소인 짝은 {1, 2}, {1, 3},
        // {1, 5}, {3, 4}, {4, 5}이다({1, 1}과 부호가 같은 {1, 3}은 답 ±2가 발문의 2xy에 그대로 있다). 부호가 같은
        // 갈래가 {1, 2}, {3, 4}, {4, 5}를 쓰도록 부호가 다른 갈래는 {1, 3}, {1, 5}만 쓴다.
        test: (a, b) =>
          (a === b && "답이 0") ||
          (gcd(a, b) !== 1 && "같은 배로 늘인 두 계수") ||
          (a * b < 0 &&
            !["1,3", "1,5"].includes(sorted(Math.abs(a), Math.abs(b))) &&
            "부호가 같은 갈래의 몫"),
        count: 5,
        // y와 z를 맞바꾸면 답의 부호만 바뀌고, y나 z 하나만 -y, -z로 바꾸어도 계수 하나의 부호만 바뀐다(HC10111 검토 3:
        // 16과 공개-20은 z의 부호만 다르다) — 두 계수의 절댓값만 남는다.
        twin: (a, b) => sorted(Math.abs(a), Math.abs(b)),
        same: (a, b) => [`s3:${sorted(Math.abs(a), Math.abs(b))}`],
      }),
      "match-the-three-letter-formula": more<[number, number]>({
        domain: "y의 계수 p는 ±2~3, 상수 k는 ±1~4",
        when: "-3abc의 항이 남는다(p, k가 0이 아님). p가 ±1이면 풀이에 $(y)^3$이 찍혀 뺀다.",
        branch: "두 문자의 곱의 계수가 음수 / 양수",
        load: "계수 64 이하",
        each: () =>
          spread(
            grid(nonzero(3), nonzero(4)),
            "match-the-three-letter-formula",
          ),
        test: (p) => Math.abs(p) === 1 && "문자 하나에 괄호",
        count: 3,
        // y를 -y로 바꾸면 p의 부호만 바뀐다.
        twin: (p, k) => `${Math.abs(p)},${k}`,
        same: (p, k) => [`t3:${Math.abs(p)},${k}`],
        // HC10111 검토 2(막는 흠): 공개 판 기준 1의 대안 «한 문자에 대하여 정리한 뒤 일차식인 인수를 찾아도 된다»는
        // 여러 문자의 정리(HC10113)이고 발문이 요구한 b, c를 밝히지 않는다 — b, c를 맞추는 다른 길로 바꾼다. 두 세제곱이
        // 모두 양수이면 «부호를 빠뜨렸다»는 일어날 수 없다.
        patch: (item, p, k) => {
          const out = remark(
            item,
            0,
            2,
            `남은 항 $-3abc$와 견주어 $bc$를 먼저 구한 뒤 $b$, $c$를 정해도 된다.`,
          );
          return p > 0 && k > 0
            ? remark(out, 0, 3, `$${p ** 3}y^3$의 밑을 $${p ** 3}y$로 놓았다.`)
            : out;
        },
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
        // HC10111 검토 3: 평행이동과 x를 -x로 바꾸기를 지우면 d=|a-2b| 하나가 남고, x를 λx로 바꾸면 d가 λ배가 된다.
        // 공개한 판의 d는 1, 5라 모든 d가 1의 배수이므로 «1의 배수»는 겹침으로 세지 않고, 공개한 5와 서로의 배수가
        // 되지 않게 d를 5가 아닌 소수로 둔다.
        test: (a, b) =>
          (a === b && "상수항이 0") ||
          ((!prime(Math.abs(a - 2 * b)) || Math.abs(a - 2 * b) === 5) &&
            "공개한 판이나 다른 문항의 배수"),
        count: 3,
        // 마지막 재검토 막는 흠(28): (2x-6)³-(x-2)³에 x=2t를 넣으면 공개-35의 8배, x=-2t이면 공개-31의 -8배다. d가
        // 짝수이면 a가 짝수라 평행이동으로 a, b를 모두 짝수로 만든 뒤 x=±2t로 d를 반으로 줄일 수 있다 — 열쇠는 d의 홀수 부분.
        twin: (a, b) => `${oddPart(Math.abs(a - 2 * b))}`,
        same: (a, b) => [`g3:${oddPart(Math.abs(a - 2 * b))}`],
        // 오답 설명의 «AB»를 수식으로 적는다(HC10111 검토). «동류항을 정리하는 계산이 틀렸다»(정답+1)는 10 ②와 같은
        // 흠이라(어떤 계산인지 되짚을 수 없다) d를 더하지 않은 값으로 바꾼다.
        patch: (item, a, b, u) => {
          // 둘째 인수 A²+AB+B²의 x=1, x=0에서의 값으로 b+c+d와 d를 얻는다.
          const mate = (x: number) =>
            (2 * x + a) ** 2 + (2 * x + a) * (x + b) + (x + b) ** 2;
          const bc = mate(1) - mate(0);
          let next = rewrong(
            item,
            "가운데 항 AB의 부호를 반대로 썼다.",
            "가운데 항 $AB$의 부호를 반대로 썼다.",
          );
          next = rewrong(
            next,
            "가운데 항 AB를 빠뜨렸다.",
            "가운데 항 $AB$를 빠뜨렸다.",
          );
          next = rewrong(next, "동류항을 정리하는 계산이 틀렸다.", () => [
            bc,
            `$d$를 더하지 않고 $b+c$의 값만 구했다.`,
          ]);
          return turn(next, a, b, u);
        },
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
        // HC10111 검토 3: x를 x+h로 옮기면 a, b가 h, 2h만큼 바뀌고 x를 -x로 바꾸면 부호가 바뀐다 — e=|b-2a|가 남고,
        // x를 λx로 바꾸면 e가 λ배가 된다. 공개한 판의 e는 5, 7이라 e를 5, 7이 아닌 소수로 두어 서로의 배수도 막는다.
        test: (a, b) =>
          ((a + b) % 3 === 0 && "셋째 인수의 꼴이 다름") ||
          (Math.abs(a + b) > 19 && "값이 큼") ||
          ((!prime(Math.abs(b - 2 * a)) ||
            [5, 7].includes(Math.abs(b - 2 * a))) &&
            "공개한 판이나 다른 문항의 배수") ||
          // 곱이 양수인 갈래에 남는 e는 11, 13뿐이라(e가 3의 배수이면 a+b도 3의 배수) 음수인 갈래는 17 이상을 쓴다.
          (a * b < 0 && Math.abs(b - 2 * a) < 17 && "곱이 양수인 갈래의 몫"),
        count: 5,
        twin: (a, b) => `${Math.abs(b - 2 * a)}`,
        same: (a, b) => [`z3:${Math.abs(b - 2 * a)}`],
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
        // 마지막 확인 뒤 총괄: «완전제곱식으로 보았다»는 인수분해가 되지 않아 막힌다 — 빼야 할 항을 잘못 잡아
        // (n²+1)²-(2n)²으로 쓰면 두 인수가 (n+1)², (n-1)²이 되어 끝까지 가고 답이 다르다.
        patch: (item) =>
          remark(
            item,
            0,
            3,
            `$n^4+n^2+1=(n^2+1)^2-(2n)^2$으로 써서 빼야 할 항을 $n^2$ 대신 $4n^2$으로 보았다.`,
          ),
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
          // HC10111 검토 5(66): 높이가 x의 값과 같거나 1이면 «밑넓이에 높이를 넣은» 잘못과 «밑넓이만 답한» 잘못이
          // 정답과 같아진다.
          const h = p * v + k;
          return (
            (vol > 2000 && "값이 큼") ||
            (gcd(p, k) !== 1 && "식 전체의 배수") ||
            ((h === v || h === 1) && "잘못 풀어도 정답")
          );
        },
        count: 3,
        twin: (p, k) => `${p},${k}`,
        same: (p, k) => [`bx:${p},${k}`],
        // HC10111 검토(64~66 기준 1의 대안, 66 기준 4의 오류): 수를 넣어 본 것만으로는 부피의 식이 나오지 않는다.
        // 오류는 어느 값을 넣었는지 적는다.
        patch: (item, p, k, v) => {
          const h = p * v + k;
          const next = remark(
            item,
            0,
            2,
            `문자에 수를 넣어 부피의 관계를 먼저 살핀 뒤 두 부피를 ${k > 0 ? "더한" : "뺀"} 식으로 나타내면 이 기준의 점수를 준다.`,
          );
          return remark(
            next,
            3,
            3,
            `밑넓이의 식에 $x=${v}$ 대신 높이 $${h}$를 넣었다.`,
          );
        },
      }),
      "signs-inside-a-three-term-square": more<
        [number, number, number, number]
      >({
        // 마지막 재검토(80): 합을 묻는 꼴은 p가 열쇠라 1~6에서는 p가 모자란다 — z의 계수를 8까지.
        domain:
          "두 계수의 절댓값 p<k는 1~6(합을 묻는 꼴의 k는 8까지), 최솟값만 · 최댓값과 최솟값의 합",
        when: "p<k(y와 z를 맞바꾸면 같은 문항).",
        branch: "최댓값과 최솟값을 모두 구함 / 최솟값만 구함",
        load: "계수 64 이하",
        each: () =>
          spread(
            grid(span(1, 6), span(1, 8), [0, 1])
              .filter(([, k, f]) => k <= 6 || f === 1)
              .filter(([p, k]) => p < k)
              .map(
                ([p, k, f]) => [p, k, f, 0] as [number, number, number, number],
              ),
            "signs-inside-a-three-term-square",
          ),
        // HC10111 검토 3: 79와 공개-70은 다항식이 글자까지 같고 묻는 것만 다르다 — 묻는 꼴(f)을 열쇠에서 뺀다. y, z를
        // 같은 배로 바꾸면 두 계수가 같은 배가 되므로 서로소인 짝만 둔다.
        test: (p, k) => gcd(p, k) !== 1 && "같은 배로 늘인 두 계수",
        count: 3,
        // 마지막 재검토 고칠 흠(80): 최댓값과 최솟값의 합은 2p+2pk+2k와 2p-2pk-2k의 합 4p라 z²의 계수와 상관없다 —
        // 그 꼴(f)은 p가 같으면 같은 문항이다(78과 80은 y²의 계수가 모두 1, 답 4).
        twin: (p, k, f) => (f ? [`${p},${k}`, `sum:${p}`] : `${p},${k}`),
        same: (p, k) => [`sg:${p},${k}`],
        // HC10111 검토(79 ① · 80 ③ · 81 ①, 81 ⑤): «한 경우만»은 어느 경우인지 적고, «모두 견주지 않았다»는
        // 최댓값만 답한 것으로 적는다. «네 경우의 값을 잘못 계산했다»(정답+2)도 되짚을 수 없어 한 경우의 값으로 바꾼다.
        patch: (item, p, k, f, u) => {
          const v0 = 2 * p + 2 * p * k + 2 * k;
          let next = rewrong(
            item,
            "네 경우 가운데 한 경우만 계산했다.",
            "$(m, n)$의 부호가 $(-, +)$인 경우만 계산했다.",
          );
          next = rewrong(
            next,
            "네 경우의 값을 모두 견주지 않았다.",
            f
              ? "최솟값을 구하지 않고 최댓값만 답했다."
              : "$(m, n)$의 부호가 $(+, -)$인 경우만 계산했다.",
          );
          next = rewrong(next, "네 경우의 값을 잘못 계산했다.", () => [
            v0,
            "두 계수가 모두 양수인 경우만 살폈다.",
          ]);
          if (!f) return turn(next, p, k, f, u);
          // 최댓값과 최솟값의 합을 묻는 문항은 정답보다 큰 잘못이 최댓값 하나뿐이어서 정답이 ④에 몰렸다(공개한 판
          // ②③④③④와 합쳐 ④가 넷). 실제 잘못 셋을 더하고 자리를 조건으로 정한다.
          const vs = [
            v0,
            2 * p - 2 * p * k - 2 * k,
            -2 * p - 2 * p * k + 2 * k,
            -2 * p + 2 * p * k - 2 * k,
          ];
          const [lo, hi] = [Math.min(...vs), Math.max(...vs)];
          next = {
            ...next,
            wrong: [
              ...(next.wrong ?? []),
              [lo, "최댓값을 구하지 않고 최솟값만 답했다."],
              [hi - lo, "최댓값과 최솟값의 차를 구했다."],
              [vs[0] + vs[3], "두 계수의 부호가 같은 두 경우만 견주었다."],
            ],
          };
          return aim(next, (p + k) % 2 ? 1 : 4);
        },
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
        // HC10111 검토(78 ⑤ · ②): t³은 «세 문자가 같다»가 아니라 a=pb=kc=t를 a=b=c=t로 본 값이다. «반으로» ·
        // «두 배로»는 까닭이 없어 b, c 가운데 하나를 다른 하나와 같게 놓은 값으로 바꾼다.
        patch: (item, p, k, t, u) => {
          const [B, D] = [cf(p, "b"), cf(k, "c")];
          let next = rewrong(
            item,
            "세 문자의 값이 모두 같다고 보았다.",
            `$a=${B}=${D}=${t}$을 $a=b=c=${t}$로 보았다.`,
          );
          next = rewrong(next, "한 문자의 값을 반으로 보았다.", () => [
            t * (t / p) * (t / p),
            `$c$의 값을 $b$의 값과 같게 $${t / p}$로 놓았다.`,
          ]);
          next = rewrong(next, "한 문자의 값을 두 배로 보았다.", () => [
            t * (t / k) * (t / k),
            `$b$의 값을 $c$의 값과 같게 $${t / k}$로 놓았다.`,
          ]);
          return turn(next, p, k, t, u);
        },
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
        // HC10111 검토(109 ① · ④): «가장 큰 약수나 가장 작은 약수»는 작은 쪽을 빠뜨리면 정답이 된다 — 가장 큰 약수로
        // 적는다. «약수가 아닌 수를 함께 세었다»(정답+3)와 «경계에 있는 약수를 잘못 세었다»(정답+1)는 무엇을 세었는지
        // 없어 세는 대상이 보이는 잘못으로 바꾼다.
        patch: (item, b, a, u) => {
          const D = a - b ** 3;
          const ds = span(1, Math.abs(D)).filter((v) => D % v === 0);
          const aim = Math.abs(a);
          let next = rewrong(
            item,
            "가장 큰 약수나 가장 작은 약수를 빠뜨렸다.",
            `$n+${b}=${Math.abs(D)}$인 경우를 빠뜨렸다.`,
          );
          next = rewrong(next, "약수가 아닌 수를 함께 세었다.", () => [
            span(1, aim).filter((v) => aim % v === 0 && v > b).length,
            `$${Math.abs(D)}$ 대신 분자의 상수항 $${aim}$의 약수 가운데 $${b + 1}$ 이상인 것을 세었다.`,
          ]);
          next = rewrong(next, "경계에 있는 약수를 잘못 세었다.", () => [
            ds.filter((v) => v >= b).length,
            `$n$을 $0$ 이상으로 보아 $${b}$ 이상인 약수를 세었다.`,
          ]);
          // 다시 계산한 잘못이 정답과 같아지면 그 잘못은 답을 가르지 못하므로 뺀다.
          const right = ds.filter((v) => v > b).length;
          next = {
            ...next,
            wrong: (next.wrong ?? []).filter(
              ([v]) => Number(String(v).replaceAll("$", "")) !== right,
            ),
          };
          return turn(next, b, a, u, "iv");
        },
      }),
      "cubes-from-the-mean": more<[number, number, number]>({
        domain: "평균 m은 ±1~3, 옮긴 두 수 u, w는 ±1~4",
        when: "옮긴 세 수 u, w, -u-w의 곱이 0이 아니다.",
        branch: "세 수의 평균이 양수 / 음수",
        load: "답의 절댓값 400 이하",
        each: () =>
          spread(
            grid(nonzero(3), nonzero(4), nonzero(4)),
            "cubes-from-the-mean",
          ),
        test: (m, u, w) => {
          if (u + w === 0) return "곱이 0";
          const as = [u, w, -u - w].map((v) => v + m);
          return (
            Math.abs(as.reduce((s, v) => s + v ** 3, 0)) > 400 && "값이 큼"
          );
        },
        count: 3,
        // HC10111 검토 3: 평균을 뺀 세 수로 견주면 평균을 바꾸는 것은 평행이동이고, 세 수를 같은 배로 늘이거나 부호를
        // 바꾸거나 이름을 바꾸어도 같은 문항이다(110~112가 공개-106~110과 그렇게 겹쳤다) — 평균을 뺀 세 수의 꼴만 남긴다.
        twin: (_m, u, w) => prim(u, w, -u - w),
        same: (_m, u, w) => [`cm:${prim(u, w, -u - w)}`],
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
        // 세 근의 이름을 바꾸거나 모두 부호를 바꾸거나 같은 배로 늘이면 같은 문항이다(HC10111 검토 3: 115와 공개-111은
        // a를 -a/2로 바꾼 것 — 세 수가 (1, 2, -3)과 (-2, -4, 6)).
        twin: (r, s) => prim(r, s, -r - s),
        same: (r, s) => [`tr:${prim(r, s, -r - s)}`],
        // HC10111 검토(113~115): a, b, c는 x³-px-k=0의 서로 다른 세 근이라 인수정리(앞 차시)로 세 수를 바로 정하는
        // 맞는 풀이가 기준 1~3에서 점수를 잃었다 — 그 풀이를 허용한다. 기준 3의 «곱하거나»는 abc의 세제곱이 든 식이
        // 되어 값이 바로 정해지지 않으므로 빼고, 더한 식을 3abc와 같게 놓는다고 적는다.
        patch: (item, r, s) => {
          const p = r * r + r * s + s * s;
          const k = -r * s * (r + s);
          const t = -r - s;
          const roots = [r, s, t].sort((x, y) => x - y);
          const poly = `x^3-${p}x${k > 0 ? `-${k}` : `+${-k}`}`;
          const lin = roots
            .map((v) => `(x${v > 0 ? `-${v}` : `+${-v}`})`)
            .join("");
          const tf = `세 수는 $${poly}=0$을 만족시키는 서로 다른 세 실수이고, 인수정리로 인수분해하면 $${poly}=${lin}$이므로 세 수는 ${roots.map((v) => `$${v}$`).join(", ")}이다. 이렇게 세 수를 구해도`;
          let next = remark(
            item,
            0,
            2,
            `$a=b+t$로 놓고 $t$로 나누어도 된다. ${tf} 이 기준의 점수를 준다.`,
          );
          next = remark(
            next,
            1,
            2,
            `$a^2+ab+b^2=c^2+bc+b^2$으로 놓고 정리하여도 된다. 세 수를 인수정리로 구한 풀이는 세 수를 더하여 $a+b+c=0$을 얻으면 이 기준의 점수를 준다.`,
          );
          return remark(
            next,
            2,
            2,
            `세 식을 변끼리 더하면 $a^3+b^3+c^3=${p}(a+b+c)${k > 0 ? "+" : "-"}${3 * Math.abs(k)}=${3 * k}$이고, 이를 $a+b+c=0$일 때의 $a^3+b^3+c^3=3abc$와 같게 놓아 $abc$를 구해도 된다. 세 수를 인수정리로 구한 풀이는 세 수를 곱하여 $abc=${k}$를 얻으면 이 기준의 점수를 준다.`,
          );
        },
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
          // HC10111 검토 5(116): 둘레가 7이면 삼각형이 둘 다 이등변이라 등식을 지워도 답이 같다 — 등식이 답을 가르게 한다.
          const all = span(1, L).reduce(
            (t, a) =>
              t +
              span(a, L).filter((b) => {
                const c = L - a - b;
                return c >= b && a + b > c;
              }).length,
            0,
          );
          return (
            ((n < 2 || n > 10) && "개수가 맞지 않음") ||
            (all === n && "등식을 지워도 답이 같음")
          );
        },
        count: 5,
        twin: (L) => `${L}`,
        same: (L) => [`tg:${L}`],
        // HC10111 검토(116, 117, 119, 120 기준 4): 둘레가 홀수이면 경계 L/2, L/4가 자연수가 아니라 «경계의 값을
        // 포함하여 세었다»는 정답과 같다 — 아래쪽 조건을 빠뜨린 잘못으로 바꾼다.
        patch: (item, L) =>
          L % 2
            ? remark(
                item,
                3,
                3,
                `$x>${num(frac(L, 4))}$인 조건을 빠뜨려 $x$를 $1$부터 세었다.`,
              )
            : item,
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
        // HC10111 검토(124~126): 버린 p마다 까닭(나누어떨어지지 않음 / 이웃한 두 곱 사이에 낌)을 적고, 끝 문장은 «대입
        // 확인»(구한 것이 맞다)과 «p의 범위를 모두 살폈다»(빠진 것이 없다)를 나눈다. p가 1뿐이면 기준 4의 오류 ·
        // 부분 점수를 그 문항에 맞춘다.
        patch: (item, m) => {
          const abs = Math.abs(m);
          const rows = span(1, 40)
            .filter((p) => 2 * p ** 3 <= abs)
            .map((p) => {
              const w = abs / p;
              const k = Number.isInteger(w)
                ? span(p, 200).find((v) => v * (v + p) === w)
                : undefined;
              return { p, w, k };
            });
          const triples = rows.flatMap(({ p, k }) =>
            k === undefined ? [] : [m > 0 ? [-k, -p, p + k] : [-p - k, p, k]],
          );
          const text = triples.map((t) => `$${pt(...t)}$`).join(", ");
          const say = ({ p, w, k }: (typeof rows)[number]) => {
            if (k !== undefined)
              return `$p=${p}$이면 $q(q+${p})=${w}$이므로 $q=${k}$이다`;
            if (!Number.isInteger(w))
              return `$p=${p}$이면 $q(q+${p})=\\dfrac{${abs}}{${p}}$의 우변이 자연수가 아니어서(나누어떨어지지 않으므로) 자연수 $q$가 없다`;
            const q0 = span(p, 200).find((v) => (v + 1) * (v + 1 + p) > w)!;
            return `$p=${p}$이면 $q(q+${p})=${w}$이어야 하는데, $q=${q0}$일 때 $${q0 * (q0 + p)}$, $q=${q0 + 1}$일 때 $${(q0 + 1) * (q0 + 1 + p)}$이고 $q$가 커지면 $q(q+${p})$도 커지므로 $${w}$인 자연수 $q$가 없다`;
          };
          const line = `$p\\leq q$이므로 $2p^3\\leq ${abs}$이고, $p$는 $${rows.length}$ 이하의 자연수이다. ${rows.map(say).join(". ")}. 따라서 구하는 순서쌍은 ${text}이다.`;
          let next = remark(item, 3, 0, line);
          if (rows.length === 1) {
            next = remark(next, 3, 1, `$p$의 범위만 정하였다.`);
            next = remark(
              next,
              3,
              3,
              `$p$의 범위를 정하지 않고 $p=1$인 경우만 살폈다.`,
            );
          }
          return reline(
            next,
            4,
            `구한 정수를 $a+b+c=0$과 $abc=${m}$에 대입하면 모두 성립하므로 구한 순서쌍은 맞다. 또 $p$가 될 수 있는 값을 모두 살폈으므로 빠진 순서쌍은 없다.`,
          );
        },
      }),
    },
    {
      // 마지막 확인 뒤 총괄: 과정만 틀리고 답이 같은 오류에는 «답이 맞아도 …»를 붙인다.
      "match-the-three-letter-formula": [
        "남은 항을 확인하지 않고 공식을 썼다.",
      ],
      "split-a-number-by-the-fourth-power": [
        "$n$의 값을 어림하고 확인하지 않았다.",
      ],
      "three-reals-with-one-cubic-relation": [
        "$a-b$가 $0$이 아님을 밝히지 않고 나누었다.",
      ],
      "zero-sum-integers-with-cube-sum": [
        "몇 가지 예를 확인하고 항상 성립한다고 보았다.",
      ],
      "triangles-from-cubes-of-gaps": ["삼각형이 될 조건을 쓰지 않았다."],
    },
  ),
  extra: x11Extra,
  same: {},
};
