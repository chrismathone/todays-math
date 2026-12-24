/**
 * HC10110 나머지와 인수정리(2) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p10.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x10extra.ts`에
 * 둔다. 이 차시의 조건은 대부분 «나누는 식이 0이 되는 값과 그 값에서의 함숫값»이어서 x를 -x로 바꾸거나(두 근의
 * 부호를 모두 바꿈), 모든 근에 같은 수를 더하거나(평행이동), 함숫값을 모두 같은 배로 늘이는 것만으로 같은 문항이
 * 된다. 그래서 유형 안의 열쇠(`twin`)는 평행이동과 x를 -x로 바꾸는 것을 지우고, 차시 전체의 «같은 수» 열쇠
 * (`same`)는 «근과 함숫값의 점들»(`points`)에서 평행이동 · 뒤집기 · 배수를 지운 것으로 짓는다.
 *
 * 늘리지 않는 공개 유형
 * - shared-factor-links-two-remainders: 갈래가 발문에 없는 조건값(마지막 수의 부호)으로 정해져 늘린 판의 갈래를 셀 수
 *   없다.
 * - multipliers-and-remainders: ㄱㄴㄷ의 주장을 손으로 적은 유형이어서 조건을 넓힐 수 없다.
 */
import { remark, reline, retext } from "../more";
import {
  more,
  type HighCase,
  type HighExpansion,
  type More,
  type Wrong,
} from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { C, X, chain, expand, value } from "./linear";
import { markProcessOnly } from "./processOnly";
import { x10Extra } from "./x10extra";
import { distinct, gcd, least, points, turn } from "./x10kit";

export { points };

export const x10: HighExpansion = {
  lesson: "HC10110",
  more: branchJosa(
    markProcessOnly(
      {
        "value-from-a-quadratic-remainder": more<
          [number, number, [number, number], number]
        >({
          domain:
            "두 근 r는 ±1~5, s는 -5~5, 나머지 mx+b에서 m은 ±1~4, b는 ±1~9",
          when: "r≠0(부호를 바꾼 오답이 정답과 다름), s≠±r, 실제 잘못 넷(R(-r), R(s), b, m)이 서로 다르고 정답과 다르다.",
          branch: "대입하는 값이 양수 / 음수",
          load: "답의 절댓값 50 이하",
          each: () =>
            spread(
              grid(nonzero(5), span(-5, 5), nonzero(4), nonzero(9)).map(
                ([r, s, m, b]) =>
                  [r, s, [m, b], 0] as [
                    number,
                    number,
                    [number, number],
                    number,
                  ],
              ),
              "value-from-a-quadratic-remainder",
            ),
          test: (r, s, [m, b]) => {
            const out = m * r + b;
            return (
              (Math.abs(s) === Math.abs(r) && "다른 근이 ±r") ||
              (Math.abs(out) > 50 && "값이 큼") ||
              (!distinct([out, -m * r + b, m * s + b, b, m]) && "오답이 겹침")
            );
          },
          count: 5,
          // 평행이동하면 나머지의 상수항과 근이 함께 바뀌고 답은 그대로다. x를 -x로 바꾸면 m의 부호만 바뀐다.
          twin: (r, _s, [m, b]) => `${Math.abs(m)}|${m * r + b}`,
          same: (r, s, [m, b]) => [points([r, s], [m * r + b, m * s + b])],
          patch: turn,
        }),
        "which-is-divisible-by-a-quadratic": more<[number, number, number]>({
          domain: "나누는 식의 두 근 r, s는 ±1~4, 남은 인수의 근 t는 -4~4",
          when: "r, s, t가 서로 다르고 r≠-s이다(한 근의 부호만 바꾼 오답이 나누어떨어지지 않는다).",
          branch: "두 근의 곱이 양수 / 음수",
          load: "삼차식의 계수 60 이하",
          each: () =>
            spread(
              grid(nonzero(4), nonzero(4), span(-4, 4)),
              "which-is-divisible-by-a-quadratic",
            ),
          test: (r, s, t) =>
            (r >= s && "같은 나누는 식(순서)") ||
            (r === -s && "근이 ±r") ||
            (!distinct([r, s, t]) && "근이 겹침") ||
            (t === -r || t === -s ? "부호를 바꾼 오답과 근이 겹침" : false),
          count: 5,
          twin: (r, s, t) => least(`${r},${s}|${t}`, `${-s},${-r}|${-t}`),
          // 공개한 판의 «상수항을 확인하지 않았다»는 어느 값을 대입했는지 말하지 않는다. 늘린 판은 실제로 대입해 본
          // 값이 무엇인지로 오답을 짓는다(설명대로 그 값에서만 0이 된다).
          patch: (item, r, s, t) => {
            const F = expand([r, s]).times(X.minus(t));
            return {
              ...item,
              wrong: [
                [
                  F.plus(X.minus(r)).tex,
                  `$x=${r}$를 대입한 값만 확인하고 $x=${s}$를 대입한 값은 확인하지 않았다.`,
                ],
                [
                  F.plus(X.minus(s)).tex,
                  `$x=${s}$를 대입한 값만 확인하고 $x=${r}$를 대입한 값은 확인하지 않았다.`,
                ],
                [
                  expand([r, -s]).times(X.minus(t)).tex,
                  `나누는 식을 인수분해할 때 한 일차식의 부호를 반대로 보아 $x=${-s}$를 대입했다.`,
                ],
                [
                  expand([-r, -s]).times(X.minus(t)).tex,
                  `나누는 식이 $0$이 되는 값을 $x=${-r}$, $x=${-s}$로 보았다.`,
                ],
              ],
            };
          },
        }),
        "one-unknown-in-the-remainder": more<[number, number, number, number]>({
          domain:
            "두 근 r, s는 ±1~5, 나머지 mx+k에서 m은 ±1~4, 숨은 상수 b는 ±1~8",
          when: "r≠s, 답 f(s)가 발문의 수와 겹치지 않는다.",
          branch: "나머지의 일차항의 계수가 양수 / 음수",
          load: "답의 절댓값 40 이하",
          each: () =>
            spread(
              grid(nonzero(5), nonzero(5), nonzero(4), nonzero(8)),
              "one-unknown-in-the-remainder",
            ),
          test: (r, s, m, b) =>
            (r === s && "같은 근") || (Math.abs(m * s + b) > 40 && "값이 큼"),
          count: 5,
          // 두 점 (r, f(r)), (s, f(s))만 답에 쓰인다. 평행이동과 x를 -x로 바꾼 것을 지운다.
          twin: (r, s, m, b) =>
            least(
              `${s - r}|${m * r + b}|${m * s + b}`,
              `${r - s}|${m * r + b}|${m * s + b}`,
            ),
          same: (r, s, m, b) => [points([r, s], [m * r + b, m * s + b])],
        }),
        "rebuild-a-value-from-the-quotient": more<
          [[number, number, number], [number, number], number, number]
        >({
          domain:
            "나누는 식 x²+px+q에서 p는 -4~4, q는 ±1~5, 나머지 ax+b에서 a는 ±1~5, b는 ±1~6, 대입하는 값 t는 ±1~3, Q(t)는 ±1~5",
          when: "나누는 식의 값이 0이 아니어야 몫의 값이 답에 닿는다.",
          branch: "몫의 값이 양수 / 음수",
          load: "답의 절댓값 80 이하",
          each: () =>
            spread(
              grid(
                span(-3, 3),
                nonzero(4),
                nonzero(3),
                nonzero(4),
                nonzero(2),
                nonzero(4),
              ).map(
                ([p, q, a, b, t, k]) =>
                  [[1, p, q], [a, b], t, k] as [
                    [number, number, number],
                    [number, number],
                    number,
                    number,
                  ],
              ),
              "rebuild-a-value-from-the-quotient",
            ),
          test: (ds, rs, t, q) => {
            const d = value(C(...ds), t);
            const out = d * q + value(C(...rs), t);
            return (
              (Math.abs(d) < 2 && "나누는 식의 값이 0 · ±1") ||
              (Math.abs(out) > 80 && "값이 큼")
            );
          },
          count: 5,
          twin: (ds, rs, t, q) =>
            `${value(C(...ds), t)}|${q}|${value(C(...rs), t)}`,
        }),
        "two-zeros-make-a-quadratic-factor": more<[number, number, number]>({
          domain: "두 근 r, s는 ±1~4, 몫의 근 t는 -4~4",
          when: "rs≠0(상수항을 비교해 몫을 정한다), 음수인 근이 있다(채점 기준의 «음수를 대입한 거듭제곱»이 뜻이 있다), 세 근이 다르다.",
          branch: "두 근의 곱이 양수 / 음수",
          load: "삼차식의 계수 60 이하",
          each: () =>
            spread(
              grid(nonzero(4), nonzero(4), span(-4, 4)),
              "two-zeros-make-a-quadratic-factor",
            ),
          test: (r, s, t) =>
            (r >= s && "같은 나누는 식(순서)") ||
            (!distinct([r, s, t]) && "근이 겹침") ||
            (Math.min(r, s) > 0 && "음수인 근이 없음"),
          count: 5,
          // 나누어떨어짐을 설명하는 부분(9점 가운데 4점)은 나누는 식의 두 근만 쓴다. 남은 근 t만 다른 두 문항은 설명이
          // 글자까지 같다(재검토 5: 52와 53) — 열쇠에 t를 넣지 않는다.
          twin: (r, s) => least(`${r},${s}`, `${-s},${-r}`),
          same: (r, s, t) => [points([r, s, t], [0, 0, 0]).replace("p:", "z:")],
          patch: (item, r, s, t) => {
            const D = chain([r, s]);
            // 마지막 확인 뒤 총괄: «나머지를 상수로 놓았다»는 같은 결론(나머지 0)에 닿아 답이 같다 — 나누는 식의 상수항
            // 부호를 바꾸어 놓은 잘못으로(몫의 상수항이 t가 되어 답이 다르다). t=0이면 답이 같아 옛 글을 둔다.
            const first =
              t === 0
                ? item
                : remark(
                    item,
                    0,
                    3,
                    `나누는 식을 전개할 때 상수항의 부호를 바꾸어 $f(x)=(${C(1, -(r + s), -r * s).tex})Q(x)+ax+b$로 놓았다.`,
                  );
            // 재검토 2: 발문이 «나머지를 ax+b로 놓아» 설명하라고 하므로 몫을 다시 나누는 풀이는 대안에서 뺀다. 기준 2의
            // 만점에 «나머지가 0이므로 나누어떨어진다»는 결론을 넣는다.
            const out = remark(
              remark(
                remark(
                  first,
                  0,
                  2,
                  `나머지의 차수가 나누는 식의 차수보다 낮다는 까닭을 밝혔으면 일차 이하의 나머지를 다른 문자로 놓아도 된다.`,
                ),
                1,
                0,
                `${(item.steps[1] as readonly string[])[0]} 따라서 나머지가 $0$이므로 $f(x)$는 $${D}$로 나누어떨어진다.`,
              ),
              1,
              1,
              `두 값을 대입한 식을 바르게 세웠으나 $a$, $b$의 값을 구하지 않았거나 나누어떨어진다는 결론을 쓰지 않았다.`,
            );
            // 둘째 기준으로 옮긴 결론 줄은 해설에서 한 번만 쓴다(해설은 다섯 줄 이상이어야 하므로 잇는 말로 바꾼다).
            return {
              ...out,
              steps: out.steps.map((l) =>
                typeof l === "string" &&
                l.startsWith("따라서 나머지가 $0$이므로")
                  ? "이 결과를 이용하여 주어진 다항식의 몫을 구한다."
                  : l,
              ),
            };
          },
        }),
        "equal-remainders-give-the-quotient": more<
          [number, number, number, number, number]
        >({
          domain:
            "삼차항의 계수 k는 ±2~3, 세 근 r, s, t는 -3~4, 같은 나머지 K는 ±1~8",
          when: "|k|≥2(«삼차항의 계수를 곱하지 않았다»가 답을 바꾼다), 세 근이 다르고 K≠0이다.",
          branch: "삼차항의 계수가 양수 / 음수",
          load: "계수 100 이하",
          each: () =>
            spread(
              grid(
                [-3, -2, 2, 3],
                span(-3, 4),
                span(-3, 4),
                span(-3, 4),
                nonzero(8),
              ),
              "equal-remainders-give-the-quotient",
            ),
          test: (_k, r, s, t) =>
            (r >= s && "같은 나누는 식(순서)") ||
            (!distinct([r, s, t]) && "근이 겹침"),
          count: 5,
          // 모든 근에 같은 수를 더한 것, x를 -x로 바꾼 것, 식 전체를 몇 배 한 것(k), 같은 나머지 K만 다른 것은 같은
          // 문항이다 — 열쇠는 세 근의 간격과 나누는 식의 짝만 쓴다(재검토 1: 44는 공개-22를 옮기고 k만 바꾼 것, 43은
          // 공개-23을 x→-2-x로 옮긴 것).
          twin: (_k, r, s, t) =>
            least(
              ...[1, -1].map((d) => {
                const [a, b, c] = [d * r, d * s, d * t];
                const lo = Math.min(a, b, c);
                return `${[a - lo, b - lo].sort((x, y) => x - y)}|${c - lo}`;
              }),
            ),
        }),
        "treat-the-square-as-one-letter": more<[number[], number]>({
          domain:
            "x²-c에서 c는 ±1~3, 식은 오차 ~ 칠차의 계수 -3~3(최고차항의 계수 1~2)",
          when: "두 묶음의 나머지 u, v가 0이 아니고 서로 다르다(바꾼 오답이 다름).",
          branch: "제곱을 바꾸는 수가 양수 / 음수",
          load: "나머지의 계수 60 이하",
          each: () => {
            const out: [number[], number][] = [];
            for (const [lead, a, b, c, d, e, f] of grid(
              [1, 2],
              [-1, 0, 1],
              [-2, -1, 1, 2, 3],
              [-1, 0, 1],
              [-2, -1, 1, 2, 3],
              [-1, 0, 1],
              [-2, -1, 1, 2, 3],
            ))
              for (const k of nonzero(3))
                out.push([[lead, a, b, c, d, e, f], k]);
            return spread(out, "treat-the-square-as-one-letter").slice(0, 4000);
          },
          test: (cs, c) => {
            const deg = cs.length - 1;
            const pick = (odd: number) =>
              cs.filter((_, i) => (deg - i) % 2 === odd);
            const at = (list: number[], t: number) =>
              list.reduce((s, k) => s * t + k, 0);
            const [u, v] = [at(pick(0), c), at(pick(1), c)];
            return (
              (cs.filter((k) => k !== 0).length < 4 && "항이 적음") ||
              (!u || !v || u === v ? "나머지의 계수가 0이거나 같음" : false) ||
              (Math.max(Math.abs(u), Math.abs(v)) > 60 && "값이 큼")
            );
          },
          count: 5,
          twin: (cs, c) => `${c}|${cs}`,
          // 공개한 판의 «홀수 차수의 묶음의 부호를 잘못 계산했다» · «일차항을 한 번 더 더했다»는 그 값이 나오는 계산이
          // 아니다. 늘린 판은 설명대로 계산한 값만 쓴다.
          wrong: (cs, c) => {
            const deg = cs.length - 1;
            const pick = (odd: number) =>
              cs.filter((_, i) => (deg - i) % 2 === odd);
            const at = (list: number[], t: number) =>
              list.reduce((s, k) => s * t + k, 0);
            const [u, v] = [at(pick(0), c), at(pick(1), c)];
            return [
              [
                `${u + v}`,
                "홀수 차수의 묶음에 곱해진 $x$를 빠뜨려 두 나머지를 더했다.",
              ],
              [
                `${u}`,
                "짝수 차수의 묶음만 나누고 홀수 차수의 묶음을 빠뜨렸다.",
              ],
            ];
          },
          patch: (item) => {
            const out = {
              ...item,
              wrong: (item.wrong ?? []).filter(
                ([, w]) =>
                  ![
                    "홀수 차수의 묶음의 부호를 잘못 계산했다.",
                    "짝수 차수의 묶음의 부호를 잘못 계산했다.",
                    "일차항을 한 번 더 더했다.",
                  ].includes(w),
              ),
            };
            // 재검토 6 (78): 홀수 차수의 묶음이 상수 c이면 «x(c)»로 찍힌다 — cx로 쓰고 x×c로 본다고 적는다.
            const first = out.steps[0];
            const hit =
              typeof first === "string" &&
              first.match(/\$x\((-?\d+)\)\$의 합이다\./);
            if (!hit) return out;
            const c = Number(hit[1]);
            const cx = c === 1 ? "x" : c === -1 ? "-x" : `${c}x`;
            return reline(
              out,
              0,
              (first as string).replace(
                hit[0],
                `$${cx}$의 합이다(홀수 차수의 묶음은 $${cx}=x\\times ${c < 0 ? `(${c})` : c}$로 본다).`,
              ),
            );
          },
        }),
        "sum-and-product-of-two-values": more<[number, number, number, number]>(
          {
            domain: "두 근 r<s는 -3~4, 두 함숫값 u, v는 ±1~8",
            when: "a=(v-u)/(s-r)가 양의 정수, uv≠0, s-r≥2(«차로 나누지 않았다»가 답을 바꿈), r, s≠0(상수항의 오답이 다름).",
            branch: "두 함숫값의 곱이 양수 / 음수",
            load: "합과 곱의 절댓값 70 이하",
            each: () =>
              spread(
                grid(nonzero(3), nonzero(4), nonzero(8), nonzero(8)),
                "sum-and-product-of-two-values",
              ),
            test: (r, s, u, v) =>
              (s - r < 2 && "근의 차가 2보다 작음") ||
              (u + v === 0 && "합이 0(이차방정식의 일차항이 없음)") ||
              ((v - u) % (s - r) !== 0 && "a가 정수가 아님") ||
              (v <= u && "a가 양수가 아님") ||
              (Math.abs(u * v) > 70 && "값이 큼"),
            count: 5,
            twin: (r, s, u, v) => `${s - r}|${u}|${v}`,
            same: (r, s, u, v) => [points([r, s], [u, v])],
            // 공개한 판의 «두 값의 차로 나누지 않았다»는 a만 바꾸고 b는 바른 a로 구한 값이다. 늘린 판은 그 a로 b까지 구한다.
            patch: (item, r, s, u, v) => {
              const m = (v - u) / (s - r);
              return {
                ...item,
                wrong: [
                  [
                    C(-m, v + m * r).tex,
                    `$a>0$인 조건을 쓰지 않고 $f(${r})=${v}$, $f(${s})=${u}$로 놓았다.`,
                  ],
                  [
                    C(m, u).tex,
                    `$b$를 구할 때 $f(${r})=${u}$를 그대로 $b$로 보았다.`,
                  ],
                  [
                    C(m, u + m * r).tex,
                    `$${r}a+b=${u}$에서 $b$를 구할 때 $${r}a$를 빼지 않고 더했다.`,
                  ],
                  [
                    C(v - u, u - (v - u) * r).tex,
                    `$f(${s})-f(${r})=${s - r}a$에서 $${s - r}$로 나누지 않았다.`,
                  ],
                  [
                    C(m, v + m * s).tex,
                    `$${s}a+b=${v}$에서 $b$를 구할 때 $${s}a$를 빼지 않고 더했다.`,
                  ],
                ] as Wrong[],
              };
            },
          },
        ),
        "product-of-two-remainders": more<
          [[number, number, number], [number, number], [number, number]]
        >({
          domain:
            "나누는 식 x²+px+q에서 p는 -3~3, q는 ±1~5, 두 나머지의 계수는 ±1~3, 상수항 ±1~5",
          when: "두 나머지가 다르고 구한 나머지가 0이 아니다.",
          branch: "두 나머지의 곱의 이차항의 계수가 양수 / 음수",
          load: "나머지의 계수 60 이하",
          each: () =>
            spread(
              grid(
                span(-3, 3),
                nonzero(4),
                nonzero(2),
                nonzero(4),
                nonzero(2),
                nonzero(4),
              ).map(
                ([p, q, a, b, c, d]) =>
                  [
                    [1, p, q],
                    [a, b],
                    [c, d],
                  ] as [
                    [number, number, number],
                    [number, number],
                    [number, number],
                  ],
              ),
              "product-of-two-remainders",
            ),
          test: (ds, us, vs) => {
            const R = C(...us)
              .times(C(...vs))
              .div(C(...ds))[1];
            const big = [R.at("x", 1).n, R.at("x", 0).n].some(
              (v) => Math.abs(v) > 60,
            );
            return (
              (us[0] * vs[1] === vs[0] * us[1] && "두 나머지가 같은 배") ||
              (R.zero && "나머지가 0") ||
              (big && "값이 큼")
            );
          },
          count: 5,
          // 두 나머지의 곱만 답에 쓰인다(한 나머지를 배로 하고 다른 나머지를 나눈 것, 두 나머지의 이름을 바꾼 것). 곱
          // 전체를 같은 배로 한 것도 같은 문항이다.
          twin: (ds, us, vs) => {
            const M = [
              us[0] * vs[0],
              us[0] * vs[1] + us[1] * vs[0],
              us[1] * vs[1],
            ];
            const g = M.reduce((a, v) => gcd(a, v), 0) || 1;
            const k = Math.sign(M[0]) * g;
            return least(
              `${ds}|${M.map((v) => v / k)}`,
              `${[ds[0], -ds[1], ds[2]]}|${[M[0], -M[1], M[2]].map((v) => v / k)}`,
            );
          },
        }),
        "factor-theorem-used-twice": more<[number, number]>({
          domain: "겹근 r은 ±1~3, q는 ±1~9",
          when: "x²의 계수 q-3r², a=2r(r²-q), b=r²q가 모두 0이 아니다.",
          branch: "대입하는 값이 양수 / 음수",
          load: "b의 절댓값 90 이하",
          each: () =>
            spread(grid(nonzero(3), nonzero(9)), "factor-theorem-used-twice"),
          test: (r, q) =>
            (q === 3 * r * r && "x²항이 없음") ||
            (q === r * r && "a가 0") ||
            (Math.abs(r * r * q) > 90 && "값이 큼"),
          count: 5,
          twin: (r, q) => `${Math.abs(r)}|${q}`,
          patch: (item, r, q) => {
            const Lr = X.minus(r).tex;
            const sq = `(${Lr})^2`;
            const E2 = expand([r, r]).tex;
            // 재검토 2: 기준 1에서 허용한 «몫을 이차식으로 놓고 계수 비교»와 «전개한 제곱으로 직접 나누기»의 짝을 기준
            // 2 · 3에 두고, 기준 3에 «몫도 같은 인수를 갖는다»는 근거를 넣는다. 기준 4의 대안은 검산이 아니라 b를 구하는 법.
            // 마지막 글 고침 2: 두 풀이의 짝을 네 기준 모두에 둔다. 계수를 비교하면 삼차항 · 이차항의 계수에서 c, d가
            // 바로 수로 정해지고(c=2r, d=q), 일차항 · 상수항의 계수에서 a, b가 나온다.
            let out = remark(
              item,
              0,
              2,
              `몫을 이차식 $x^2+cx+d$로 놓고 $f(x)=${sq}(x^2+cx+d)$로 써도 되고, $f(x)$를 $${E2}$로 직접 나누어도 된다. 어느 쪽이든 나눗셈의 식을 바르게 세웠으면 이 기준의 점수를 준다.`,
            );
            out = remark(
              out,
              1,
              2,
              `조립제법이나 직접 나눗셈으로 몫을 구하여도 된다. 계수를 비교하는 풀이는 네 항의 계수를 비교한 식을 세웠으면, $f(x)$를 $${E2}$로 직접 나누는 풀이는 나머지를 $a$, $b$의 식으로 구했으면 이 기준의 점수를 준다.`,
            );
            const [why, three] = [out.steps[2], out.steps[3]];
            if (typeof why !== "string" || typeof three === "string")
              throw Error("factor-theorem: 해설의 꼴이 다르다");
            out = remark(out, 3, 0, `${why} ${three[0]}`);
            // 마지막 확인 뒤 총괄: «처음 식에 다시 대입하여 같은 식을 얻었다»는 a를 못 구해 막힌다 — 몫에 부호가 반대인
            // 값을 넣은 잘못으로(a=0이 되고 뒤 기준의 b도 정답과 다르다).
            out = remark(
              out,
              3,
              3,
              `몫에 $x=${-r}$를 대입하여 $a=0$으로 구하였다.`,
            );
            out = remark(
              out,
              3,
              2,
              `조립제법을 한 번 더 써서 나머지가 $0$임을 이용해도 된다. 계수를 비교하는 풀이는 삼차항과 이차항의 계수에서 $c=${2 * r}$, $d=${q}$를 구하고 일차항의 계수에서 $a$를 구했으면, $${E2}$로 직접 나누는 풀이는 나머지의 일차항의 계수가 $0$임에서 $a$를 구했으면 이 기준의 점수를 준다.`,
            );
            out = remark(
              out,
              4,
              2,
              `$f(${r})=0$에 $a$의 값을 넣어 $b$를 구해도 된다. 계수를 비교하는 풀이는 상수항을 비교한 식에 $d=${q}$를 넣어, 직접 나누는 풀이는 나머지의 상수항이 $0$임에서 $b$를 구해도 이 기준의 점수를 준다.`,
            );
            // 해설의 «몫도 인수로 갖는다» 줄은 셋째 기준으로 옮겼다(해설은 다섯 줄 이상이어야 하므로 잇는 말로 바꾼다).
            return {
              ...out,
              steps: out.steps.map((l) =>
                l === why ? "이제 몫에 인수정리를 한 번 더 쓴다." : l,
              ),
            };
          },
        }),
        "remainder-with-a-known-factor": more<
          [number, number, number, [number, number, number]]
        >({
          domain:
            "두 근 r, s는 ±1~4, 나머지 k(x-r)에서 k는 ±1~3, 더하는 식 ax²+bx에서 a는 ±1~2, b는 -3~3",
          when: "r≠s이다.",
          branch: "나머지의 일차항의 계수가 양수 / 음수",
          load: "f(s)의 절댓값 30 이하",
          each: () =>
            spread(
              grid(
                nonzero(4),
                nonzero(4),
                nonzero(3),
                nonzero(2),
                span(-3, 3),
              ).map(
                ([r, s, k, a, b]) =>
                  [r, s, k, [a, b, 0]] as [
                    number,
                    number,
                    number,
                    [number, number, number],
                  ],
              ),
              "remainder-with-a-known-factor",
            ),
          test: (r, s) => r === s && "같은 근",
          // 두 근과 나머지의 값(같은 수 열쇠)이 새 구조 · 공개한 판과 거의 다 겹친다 — 남는 것은 하나뿐이다.
          count: 1,
          twin: (r, s, k, hs) =>
            least(
              `${r},${s},${k}|${hs}`,
              `${-r},${-s},${-k}|${[hs[0], -hs[1], hs[2]]}`,
            ),
          same: (r, s, k) => [points([r, s], [0, k * (s - r)])],
          patch: (item, r, s, k, hs) => {
            const sum = X.minus(r)
              .times(k)
              .plus(C(...hs));
            // 재검토 2: R(x)에 더한 식을 합친 이차식을 한꺼번에 나누는 풀이도 같은 점수로 둔다.
            // 마지막 글 고침 3: «나머지를 상수로 놓았다»는 R(r)=0과 맞지 않아 뒤로 이어지지 않는다 — 인수의 부호를 바꾼 잘못으로.
            // 마지막 재검토 고칠 흠 2: 인수의 부호를 바꾸면 R(s)=0이 되어 다음 기준(f(s)=R(s))과 바로 어긋난다 —
            // 254~258과 같은 꼴(나누어떨어짐을 쓰지 않아 미지수가 둘 남음)으로.
            const wrong = remark(
              item,
              0,
              3,
              `$R(x)$가 $${X.minus(r).tex}$로 나누어떨어짐을 쓰지 않고 $R(x)=ax+b$로만 놓아 미지수가 둘 남았다.`,
            );
            // 마지막 확인 고칠 흠 2(119): «f(r)의 값을 A로 보았다»는 R(r)=0과 바로 모순이다 — R(s)를 구할 때 x-r에
            // x=s를 넣은 값을 s로 계산한 잘못으로(k가 정해지고 정답과 다르다).
            const A = k * (s - r);
            const sw = s === 0 ? r : s;
            const wrong2 = remark(
              wrong,
              1,
              3,
              `$${X.minus(r).tex}$에 $x=${s}$를 넣은 값을 $${sw}$로 계산하여 $${sw === 1 ? "" : sw === -1 ? "-" : sw}k=${A}$로 썼다.`,
            );
            return remark(
              wrong2,
              3,
              2,
              `더한 식에 $x=${r}$, $x=${s}$를 대입하여 나머지를 구해도 된다. $R(x)$와 더한 식을 합친 $${sum.tex}$를 한꺼번에 $${expand([r, s]).tex}$로 나누어 나머지를 구해도 되고, 그 나머지가 맞으면 다음 기준의 점수도 준다.`,
            );
          },
        }),
        "divisor-from-matching-values": more<
          [number[], [number, number], number[]]
        >({
          domain:
            "네 값은 -3~5에서 넷, 나머지 mx+b에서 m은 ±1~3, b는 ±1~4, 맞지 않는 두 곳의 차는 ±1~3",
          when: "네 값이 다르고 맞는 곳이 꼭 둘이다.",
          branch: "나머지의 일차항의 계수가 양수 / 음수",
          load: "함숫값의 절댓값 30 이하",
          each: () => {
            const out: [number[], [number, number], number[]][] = [];
            const xsAll = grid(
              span(-3, 5),
              span(-3, 5),
              span(-3, 5),
              span(-3, 5),
            ).filter(([a, b, c, d]) => a < b && b < c && c < d);
            const offs = grid([0, 1, 2, 3], [0, 1, 2, 3]).filter(
              ([i, j]) => i < j,
            );
            for (const xs of xsAll)
              for (const [m, b] of grid(nonzero(2), [-3, -1, 2, 4]))
                for (const [i, j] of offs)
                  for (const [p, q] of grid([-2, 1, 2], [-1, 1, 3])) {
                    const rest = [0, 1, 2, 3].filter((k) => k !== i && k !== j);
                    out.push([
                      xs,
                      [m, b],
                      [0, 1, 2, 3].map((k) =>
                        k === rest[0] ? p : k === rest[1] ? q : 0,
                      ),
                    ]);
                  }
            return spread(out, "divisor-from-matching-values").slice(0, 6000);
          },
          test: (xs, [m, b], off) =>
            (off.filter((v) => v === 0).length !== 2 &&
              "맞는 곳이 둘이 아님") ||
            (xs.some((x, i) => Math.abs(m * x + b + off[i]) > 30) && "값이 큼"),
          count: 5,
          // 평행이동하면 나머지의 상수항이 바뀌고 나머지는 그대로다. 맞지 않는 곳의 차는 답에 쓰이지 않는다.
          twin: (xs, [m], off) =>
            least(
              `${xs.map((x) => x - xs[0])}|${off.map((v) => +!v)}|${m}`,
              `${[...xs].reverse().map((x) => xs[3] - x)}|${[...off].reverse().map((v) => +!v)}|${-m}`,
            ),
        }),
        "when-the-remainder-is-constant": more<
          [number, number, number, number, number]
        >({
          domain: "나누는 식의 근 r와 남은 두 근 u, w는 -4~4, 상수 K는 ±1~9",
          when: "u≠w, w≠r, u+w≠0(부호를 바꾼 오답이 다름). u=r이면 같은 인수가 겹치는 경우이다.",
          branch: "같은 인수가 겹치는 경우가 있음 / 세 인수가 다름",
          load: "계수 60 이하",
          each: () =>
            spread(
              grid(span(-4, 4), span(-4, 4), span(-4, 4), nonzero(9)).map(
                ([r, u, w, K]) =>
                  [r, u, w, K, 0] as [number, number, number, number, number],
              ),
              "when-the-remainder-is-constant",
            ),
          test: (r, u, w, K) => {
            if (u === w) return "남은 두 근이 같음";
            if (w === r) return "겹침이 둘째 근";
            if (u + w === 0) return "합이 0";
            // 보기에서 «정답과 그 부호를 바꾼 값»만 짝을 이루면 풀지 않고 고를 수 있다 — 다른 짝이 하나 더 있어야 한다.
            const out = u + w;
            const vals = [out, u === r ? w : out + r, -out, u * w, K];
            if (new Set(vals).size < 5) return "보기가 겹침";
            const pairs = vals.filter((v) => v > 0 && vals.includes(-v)).length;
            return pairs < 2 && "부호만 다른 짝이 정답 하나";
          },
          count: 5,
          // 더하는 상수 K는 답에 쓰이지 않는다. 세 근을 함께 옮긴 것(x 대신 x+c)과 뒤집은 것은 같은 문항이다 — 세 근의
          // 간격만 열쇠로 쓴다(독립 검토 (나) 3: 169는 공개-69를, 170은 공개-68을 옮긴 것, 171은 170을 뒤집어 옮긴 것).
          twin: (r, u, w) =>
            least(
              ...[1, -1].map((d) => {
                const xs = [d * r, d * u, d * w];
                const lo = Math.min(...xs);
                return xs
                  .map((x) => x - lo)
                  .sort((a, b) => a - b)
                  .join(",");
              }),
            ),
          patch: turn,
        }),
        "powers-by-a-squared-linear": more<number[][]>({
          domain: "항 둘(지수 5~20과 1~19) 또는 셋(상수항 포함), 계수 ±1~4",
          when: "나머지의 일차항의 계수 Σc·e가 0이 아니다.",
          branch: "상수항이 있음 / 없음",
          load: "나머지의 계수 80 이하",
          each: () => {
            const out: number[][][] = [];
            for (const [e1, e2, c1, c2] of grid(
              span(5, 20),
              span(1, 19),
              nonzero(4),
              nonzero(4),
            ))
              if (e2 < e1) {
                out.push([
                  [c1, e1],
                  [c2, e2],
                ]);
                for (const c3 of [-3, -1, 2, 5])
                  out.push([
                    [c1, e1],
                    [c2, e2],
                    [c3, 0],
                  ]);
              }
            return spread(out, "powers-by-a-squared-linear");
          },
          test: (...terms) => {
            const m = terms.reduce((s, [c, e]) => s + c * e, 0);
            const S = terms.reduce((s, [c]) => s + c, 0);
            return (
              (m === 0 && "일차항이 없음") ||
              (Math.max(Math.abs(m), Math.abs(S - m)) > 80 && "값이 큼")
            );
          },
          count: 5,
          // 답은 Σc·e와 Σc로만 정해진다.
          twin: (...terms) =>
            `${terms.reduce((s, [c, e]) => s + c * e, 0)}|${terms.reduce((s, [c]) => s + c, 0)}`,
        }),
        "three-divisions-in-a-row": more<
          [number, number, number, number, number, number]
        >({
          domain: "세 근 a, b, c는 ±1~4, 세 나머지 u, v, w는 ±1~6",
          when: "세 근이 다르다.",
          branch: "마지막 나머지가 양수 / 음수",
          load: "나머지의 계수 80 이하",
          each: () =>
            spread(
              grid(
                nonzero(3),
                nonzero(3),
                nonzero(3),
                [-3, -1, 2, 5],
                nonzero(4),
                nonzero(4),
              ),
              "three-divisions-in-a-row",
            ),
          test: (a, b, c, u, v, w) => {
            if (!distinct([a, b, c])) return "근이 겹침";
            const out = expand([a, b])
              .times(w)
              .plus(X.minus(a).times(v))
              .plus(u);
            return (
              [2, 1, 0].some((e) => Math.abs(out.at("x", e).n) > 80) &&
              "값이 큼"
            );
          },
          count: 5,
          // 첫 나머지 u는 답에 더해질 뿐이다(더하는 상수만 다른 문항).
          twin: (a, b, c, _u, v, w) => `${a},${b},${c}|${v},${w}`,
        }),
        "remainder-positive-on-an-interval": more<
          [number, number, number, number, number]
        >({
          domain:
            "r는 -2~2, s-r는 1~4, 범위의 양 끝은 r-3~r-1과 r+1~r+4, f(r)=A는 1~8",
          when: "lo<r<hi(그래야 k의 범위가 양쪽으로 막힘), A>0(범위 안의 r에서 R(r)=A), 경계 가운데 정수가 있다(«경계까지 세었다»가 답을 바꿈).",
          branch: "두 경계가 모두 정수 / 정수가 아닌 경계가 있음",
          load: "정수 k의 개수 1~30",
          each: () =>
            spread(
              grid(
                span(-2, 2),
                span(1, 8),
                span(1, 4),
                span(1, 3),
                span(1, 4),
              ).map(
                ([r, A, d, a, b]) =>
                  [r, A, r + d, r - a, r + b] as [
                    number,
                    number,
                    number,
                    number,
                    number,
                  ],
              ),
              "remainder-positive-on-an-interval",
            ),
          test: (r, A, s, lo, hi) => {
            const d = s - r;
            const cut = (v: number) => [A * (v - r) - A * d, v - r] as const;
            const [un, ud] = cut(lo);
            const [ln, ld] = cut(hi);
            const top = Math.ceil(un / ud) - 1;
            const low = Math.floor(ln / ld) + 1;
            const out = top - low + 1;
            return (
              (out < 1 && "정수가 없음") ||
              (out > 30 && "개수가 큼") ||
              (un % ud !== 0 && ln % ld !== 0 && "정수인 경계가 없음")
            );
          },
          count: 5,
          twin: (r, A, s, lo, hi) => `${A}|${s - r}|${lo - r}|${hi - r}`,
          patch: (item, r, A, s, lo, hi) => {
            // 재검토 5: «R(x)가 일차 이하이므로 양 끝에서 양수이면 사이에서도 양수»가 어느 기준에도 없었다 — 해설의
            // 이 줄을 기준 3의 만점 글 앞에 넣는다.
            const reason = item.steps[2];
            if (typeof reason !== "string" || typeof item.steps[3] === "string")
              throw Error("remainder-positive: 해설의 꼴이 다르다");
            const three = item.steps[3];
            // 해설은 다섯 줄 이상이어야 하므로 까닭 줄은 잇는 말로 바꾸어 남긴다.
            let out: typeof item = {
              ...item,
              steps: [
                item.steps[0],
                item.steps[1],
                "이제 범위의 양 끝에서 $R(x)$의 값을 살핀다.",
                [
                  `${reason} ${three[0]}`,
                  three[1],
                  three[2],
                  three[3],
                  ...three.slice(4),
                ] as unknown as typeof three,
                ...item.steps.slice(4),
              ],
            };
            out = remark(
              out,
              3,
              1,
              `양 끝 값 가운데 하나만 $k$로 나타냈거나, $R(x)$가 일차 이하이므로 양 끝에서 양수이면 사이에서도 양수라는 까닭을 밝히지 않았다.`,
            );
            // 마지막 글 고침 3: «나머지를 상수로 놓았다»는 k의 범위로 이어지지 않는다 — 이어지는 잘못으로.
            // 마지막 재검토 막는 흠 1 · 고칠 흠 1: «두 값을 맞바꿈»은 범위의 가운데가 두 점의 가운데와 같으면 정답이
            // 나오고(175), 아니면 k가 한쪽만 막혀 개수가 없다(174 · 176 · 177). 둘째 식의 a의 계수를 잘못 쓴 것으로 —
            // 계수 1(첫째 식의 계수이면 -s)로 써서 끝까지 이어지고 개수가 정답과 다른 것을 고른다.
            const wrongC = [1, -s, -1, s + 1, s - 1, 2 * s].find(
              (c) =>
                c !== r &&
                c !== s &&
                wrongCount(r, A, c, lo, hi) !== countOf(r, A, s, lo, hi),
            );
            if (wrongC === undefined)
              throw Error("remainder-positive: 이어지는 잘못을 찾지 못했다");
            const lhs = (c: number) =>
              c === 0 ? "b" : `${c === 1 ? "" : c === -1 ? "-" : c}a+b`;
            out = remark(
              out,
              0,
              3,
              `$f(${s})=R(${s})$에서 $${lhs(s)}=k$를 $${lhs(wrongC)}=k$로 써서 $a$의 계수를 잘못 썼다.`,
            );
            const right = countOf(r, A, s, lo, hi);
            // 재검토 막는 흠 1: x의 차가 1이면 «두 값의 차로 나누지 않았다»는 값을 바꾸지 않는다.
            // 마지막 확인 막는 흠 1(177): «빼는 순서를 바꾸어 a의 부호를 반대로»는 k를 2A-k로 바꾸는 것과 같아 개수가
            // 늘 같다 — a의 계수의 차를 잘못 계산한 것으로(차를 두 계수의 절댓값의 합 등으로).
            if (Math.abs(s - r) === 1) {
              const D = s - r;
              const Dw = [Math.abs(s) + Math.abs(r), s + r, 2 * D, 3 * D].find(
                (v) =>
                  v !== 0 &&
                  Math.abs(v) !== Math.abs(D) &&
                  ![-1, right].includes(countWith(A, v, lo - r, hi - r)),
              );
              if (Dw === undefined)
                throw Error(
                  "remainder-positive: 기준 2의 이어지는 잘못을 찾지 못했다",
                );
              const ka = `k${A < 0 ? `+${-A}` : `-${A}`}`;
              out = remark(
                out,
                1,
                3,
                `두 식을 변끼리 뺄 때 $${aTerm(s)}-(${aTerm(r)})$를 $${aTerm(Dw)}$로 계산하여 $a=${Dw < 0 ? "-" : ""}\\dfrac{${ka}}{${Math.abs(Dw)}}$로 구하였다.`,
              );
            }
            // 마지막 확인 고칠 흠 1(173~177): «음수로 나눌 때 부등호의 방향을 바꾸지 않았다»는 두 부등식이 모두 k의
            // 아래쪽만 막아 개수가 끝없다 — 왼쪽 끝의 값 R(lo)를 잘못 계산한 것으로(x-r의 값을 잘못 넣음).
            const el = lo - r;
            const ew = [lo + r, el + 1, el - 1, el + 2].find(
              (v) =>
                v !== el &&
                v < 0 &&
                ![-1, right].includes(countWith(A, s - r, v, hi - r)),
            );
            if (ew === undefined)
              throw Error(
                "remainder-positive: 기준 3의 이어지는 잘못을 찾지 못했다",
              );
            out = remark(
              out,
              3,
              3,
              `$R(${lo})$를 구할 때 $${aTerm(el)}+${A}$를 $${aTerm(ew)}+${A}$로 계산하였다.`,
            );
            return out;
          },
        }),
        "coefficients-trade-places": more<
          [number, number, number, number, number]
        >({
          domain:
            "x²-m, x²-h에서 m, h는 -3~5, 삼차항의 계수 k는 ±1~3, 대입하는 값 t는 -3~3, a는 ±1~6",
          when: "m≠h, t≠1, t²≠m(몫이 있는 부분의 값이 0이 아니어야 «빠뜨렸다»가 답을 바꿈).",
          branch: "삼차항의 계수가 양수 / 음수",
          load: "f(t)의 절댓값 99 이하",
          each: () =>
            spread(
              grid(
                span(-3, 5),
                span(-3, 5),
                nonzero(3),
                span(-3, 3),
                nonzero(6),
              ),
              "coefficients-trade-places",
            ),
          test: (m, h, k, t, a) => {
            const F = C(1, 0, -m)
              .times(X.times(k).minus(k))
              .plus(C(a, a + (h - m) * k));
            return (
              (m === h && "같은 나누는 식") ||
              (t === 1 && "몫의 값이 0") ||
              (t === -1 && "f(t)에서 a가 지워짐") ||
              (t * t === m && "나누는 식의 값이 0") ||
              (Math.abs(value(F, t)) > 99 && "값이 큼")
            );
          },
          count: 5,
          twin: (m, h, k, _t, a) => `${m},${h},${k},${a}`,
          // 공개한 판의 «대입한 뒤의 상수항을 잘못 계산하였다» · «전개할 때 부호를 잘못 썼다»는 어떤 잘못인지 말하지 않는다.
          patch: (item, m, h, k, t) => {
            const D = C(1, 0, -m);
            const G = C(1, 0, -h);
            const Q = X.times(k).minus(k);
            const cubic = `${X.pow(3).times(k).tex}+px^2+qx+e`;
            let out = remark(
              remark(
                item,
                3,
                3,
                `$f(${t})$를 구할 때 $(${D.tex})(${Q.tex})$에 $x=${t}$를 대입한 값을 빠뜨렸다.`,
              ),
              4,
              3,
              `구한 $a$, $b$의 값을 서로 바꾸어 넣었다.`,
            );
            // 마지막 재검토 고칠 흠 3: «두 나머지의 계수를 바꾸지 않고 견주었다»는 일차항에서 a+…=a가 되어 c를 구할
            // 수 없다 — c가 정해지는 잘못으로. 두 나머지를 견주면 언제나 c=-k이다.
            out = remark(
              out,
              2,
              3,
              `앞의 식을 뒤의 식에 대입할 때 상수의 부호를 틀려 $c=${k}$로 구하였다.`,
            );
            // 마지막 확인 고칠 흠 3(164~168): «몫에 곱해진 수를 나머지에 더하지 않았다»는 둘째 나머지가 ax+b로 남아
            // a=b만 나오고 c가 정해지지 않는다 — 더할 식을 뺀 잘못으로(a, b가 정해지고 정답과 다르다).
            out = remark(
              out,
              1,
              3,
              `몫에 수를 곱한 식을 나머지에 더하지 않고 뺐다.`,
            );
            // 고칠 흠 4: 삼차항의 계수가 1이면 «계수를 몫에 나타내지 않음»은 잘못이 아니다.
            if (k === 1)
              out = remark(
                out,
                0,
                3,
                `몫의 일차항의 계수가 $1$임을 쓰지 않고 몫을 $rx+c$로 놓아 미지수가 하나 더 남았다.`,
              );
            // 재검토 (가): f(x)를 미정계수로 놓고 두 이차식으로 직접 나누는 풀이도 기준 1 · 2에 짝을 둔다. 기준 5의
            // «두 나눗셈을 직접 해서 확인»은 검산이지 다른 풀이가 아니라 뺀다.
            out = remark(
              out,
              0,
              2,
              `둘째 나눗셈의 식을 먼저 세워도 된다. $f(x)=${cubic}$로 놓고 두 이차식으로 각각 직접 나누어도 된다.`,
            );
            out = remark(
              out,
              1,
              2,
              `두 나눗셈의 식을 같다고 놓고 계수를 비교하여도 된다. $f(x)=${cubic}$를 $${D.tex}$, $${G.tex}$로 각각 직접 나누어 두 나머지를 $p$, $q$, $e$로 나타내었으면 이 기준의 점수를 준다.`,
            );
            // 마지막 글 고침 3: 기준 3도 미정계수 풀이의 짝을 둔다 — $x^2$의 계수 p가 몫의 상수항 c와 같은 일을 한다.
            out = remark(
              out,
              2,
              2,
              `두 식을 변끼리 더하여 $c$를 구하여도 된다. 미정계수로 놓은 풀이는 두 나머지의 계수를 견준 식에서 $x^2$의 계수 $p$의 값을 구했으면 이 기준의 점수를 준다.`,
            );
            out = remark(
              out,
              4,
              2,
              `미정계수로 놓은 풀이에서는 구한 계수를 모두 넣어 $f(x)$를 나타내면 된다.`,
            );
            // 재검토 (마) 158: «x²-4=(x²)-4»는 좌우가 같은 식이다 — 괄호 없이 f(x)=x²(…)-4(…)+ax+b로 바로 쓴다.
            out = retext(out, "(x^2)(", "x^2(");
            return retext(out, /\$[^$]*=\(x\^2\)[-+]\d+\$이므로 /, "");
          },
        }),
        "largest-value-from-a-square": more<
          [number, number, number, number, number, number]
        >({
          domain:
            "두 근 r<s는 -2~3, 대입하는 값 t>s, 두 함숫값의 절댓값 u, v는 1~5",
          when: "t-s, t-r가 s-r로 나누어떨어지고(가중치가 정수), u≠v(나머지가 일차식), 나머지의 계수가 정수이다.",
          branch: "제곱의 나머지의 일차항의 계수가 양수 / 음수",
          load: "답의 절댓값 99 이하",
          each: () =>
            spread(
              grid(
                span(-2, 3),
                span(1, 3),
                span(1, 5),
                span(1, 5),
                span(1, 4),
              ).map(
                ([r, d, u, v, e]) =>
                  [r, r + d, u, v, r + d + e * d, 0] as [
                    number,
                    number,
                    number,
                    number,
                    number,
                    number,
                  ],
              ),
              "largest-value-from-a-square",
            ),
          test: (r, s, u, v, t) => {
            const d = s - r;
            const out =
              (t - r) * (t - s) + ((t - r) / d) * v + ((t - s) / d) * u;
            return (
              (u === v && "나머지가 상수") ||
              ((v * v - u * u) % d !== 0 && "나머지의 계수가 정수가 아님") ||
              (out > 99 && "값이 큼")
            );
          },
          count: 5,
          twin: (r, s, u, v, t) => `${s - r}|${t - s}|${u}|${v}`,
          // 공개 유형의 오답 설명 셋은 그대로 하면 보기의 값이 나오지 않거나 어느 항인지 없다(HC10110 독립 검토 (다) 1,
          // 2.3). 늘린 판에서는 그 보기의 값에 이르는 설명으로 덮는다. 공개한 문항의 글은 그대로 둔다.
          patch: (item, ...args) => {
            const [r, s, , , t] = args;
            const d = s - r;
            const [wr, ws] = [(t - s) / d, (t - r) / d];
            // 계수 c를 붙인 항의 글(1, -1이면 수를 쓰지 않는다)
            const term = (c: number, name: string) =>
              c === 1 ? name : c === -1 ? `-${name}` : `${c}${name}`;
            const fix: Record<string, string> = {
              "두 함숫값의 부호를 반대로 골랐다.":
                "두 함숫값을 모두 음수로만 보았다.",
              "한 함숫값만 더했다.": `$${term(-wr, `f(${r})`)}$의 항을 빠뜨리고 $${term(ws, `f(${s})`)}$만 더했다.`,
              "한 함숫값을 두 번 더했다.": `$${term(-wr, `f(${r})`)}$의 항을 두 번 더했다.`,
            };
            return turn(
              {
                ...item,
                wrong: item.wrong?.map(
                  ([w, why]) => [w, fix[why] ?? why] as const,
                ),
              },
              ...args,
            );
          },
        }),
        "product-with-the-reflection": more<[number, number, number]>({
          domain:
            "x²의 계수 u는 -12~12, 상수항 w²에서 w는 1~6, 대입하는 값 t는 ±1~4",
          when: "b=±w마다 a²=2b-u가 음수이거나 0 이상인 제곱수이고, 가능한 f(x)가 둘 이상이다.",
          branch: "두 경우에서 모두 둘씩 / 한 경우에서 하나 / 한 경우는 없음",
          load: "답의 절댓값 99 이하",
          each: () =>
            spread(
              grid(span(-12, 12), span(1, 6), nonzero(4)),
              "product-with-the-reflection",
            ),
          test: (u, w, t) => {
            const sq = (b: number) => 2 * b - u;
            const ok = (b: number) =>
              sq(b) < 0 || Number.isInteger(Math.sqrt(sq(b)));
            const count = [w, -w].reduce(
              (s, b) => s + (sq(b) > 0 ? 2 : sq(b) === 0 ? 1 : 0),
              0,
            );
            const sum = [w, -w].reduce(
              (s, b) => s + (sq(b) > 0 ? 2 : sq(b) === 0 ? 1 : 0) * (t * t + b),
              0,
            );
            return (
              (!ok(w) || !ok(-w) ? "a가 정수가 아님" : false) ||
              (count < 2 && "f(x)가 하나 이하") ||
              (Math.abs(sum) > 99 && "값이 큼")
            );
          },
          // 정수 조건을 지나는 (u, w)가 적다 — 셋까지만 남는다.
          count: 3,
          // 같은 f(x)f(-x)에서 나누는 값만 다른 것은 묻는 값만 다른 문항이다.
          twin: (u, w) => `${u}|${w}`,
        }),
        "divide-one-by-the-other": more<
          [number, number, number, number, number]
        >({
          domain:
            "나머지 mx+k에서 m은 ±1~6, k는 -8~8, 두 근 r, s는 -3~3, 대입하는 값 t는 -3~4",
          when: "R(r)이 짝수, R(s)≠0, 두 g(x)의 계수가 정수, t는 r, s와 다르다.",
          branch: "나머지의 일차항의 계수가 양수 / 음수",
          load: "답의 절댓값 99 이하",
          each: () =>
            spread(
              grid(
                nonzero(6),
                span(-8, 8),
                span(-3, 3),
                span(-3, 3),
                span(-3, 4),
              ),
              "divide-one-by-the-other",
            ),
          test: (m, k, r, s, t) => {
            const R = (x: number) => m * x + k;
            if (r === s || t === r || t === s) return "값이 겹침";
            if (R(r) % 2 !== 0 || R(s) === 0) return "나머지의 값";
            const gr = -R(r) / 2;
            const as = [0, -R(s)].map((w) => (w - gr) / (s - r));
            if (!as.every(Number.isInteger)) return "계수가 정수가 아님";
            const fs = as.map(
              (a) => (t - r) * (t - s) + a * t + gr - a * r + R(t),
            );
            return Math.abs(fs[0] + fs[1]) > 99 && "값이 큼";
          },
          count: 5,
          twin: (m, k, r, s) => `${m},${k},${r},${s}`,
        }),
        "four-possible-remainders": more<[number, number, number, number]>({
          domain: "두 근 r<s는 -2~3, 합의 나머지 mx+k에서 m은 ±1~4, k는 -6~6",
          when: "합의 두 값 u, v가 0이 아니고 s-r로 나누어떨어진다(네 나머지의 계수가 정수).",
          branch: "합의 두 값의 곱이 양수 / 음수",
          load: "계수 30 이하",
          each: () =>
            spread(
              grid(span(-2, 3), span(-2, 3), nonzero(4), span(-6, 6)),
              "four-possible-remainders",
            ),
          test: (r, s, m, k) => {
            const [u, v] = [m * r + k, m * s + k];
            return (
              (r >= s && "근의 순서") ||
              (!u || !v ? "합의 값이 0" : false) ||
              ((u % (s - r) !== 0 || v % (s - r) !== 0) && "계수가 정수가 아님")
            );
          },
          count: 5,
          twin: (r, s, m, k) =>
            least(
              `${s - r}|${m * r + k}|${m * s + k}`,
              `${s - r}|${m * s + k}|${m * r + k}`,
            ),
          same: (r, s, m, k) => [points([r, s], [m * r + k, m * s + k])],
        }),
        "least-slope-of-a-remainder": more<[number, number, number, number]>({
          domain:
            "f(x)=x³+px²+qx+c에서 p는 -9~9, q는 -9~9, c는 ±1~9, 두 근의 차 d는 -4~4(0, 1 제외)",
          when: "k의 최솟값을 주는 값과 최솟값이 정수, d≠1(«d를 곱하지 않았다»가 답을 바꿈).",
          branch: "두 근의 차가 양수 / 음수",
          load: "최솟값의 절댓값 60 이하",
          each: () =>
            spread(
              grid(
                span(-9, 9),
                span(-9, 9),
                nonzero(9),
                [-4, -3, -2, -1, 2, 3, 4],
              ),
              "least-slope-of-a-remainder",
            ),
          test: (p2, p1, _p0, d) => {
            const num = -(3 * d + 2 * p2);
            if (num % 6 !== 0) return "정수가 아님";
            const k0 = num / 6;
            const low =
              3 * k0 * k0 + 3 * k0 * d + d * d + p2 * (2 * k0 + d) + p1;
            return Math.abs(low) > 60 && "값이 큼";
          },
          count: 5,
          // 평행이동하면 k의 값만 바뀌고 최솟값은 그대로다. 상수항은 답에 쓰이지 않는다.
          twin: (p2, p1, _p0, d) => {
            const k0 = -(3 * d + 2 * p2) / 6;
            return `${d}|${3 * k0 * k0 + 3 * k0 * d + d * d + p2 * (2 * k0 + d) + p1}`;
          },
          patch: (item, p2, p1, _p0, d) => {
            const k0 = -(3 * d + 2 * p2) / 6;
            const low =
              3 * k0 * k0 + 3 * k0 * d + d * d + p2 * (2 * k0 + d) + p1;
            // 재검토 (가): 기준 1에서 허용한 «직접 나누기»의 뒷부분을 기준 2 · 3에 둔다.
            let out = remark(
              item,
              1,
              2,
              `두 점을 지나는 직선의 기울기로 보아도 된다. 첫째 기준에서 $f(x)$를 직접 나누었으면 나머지의 일차항의 계수를 $k$의 식으로 얻은 것으로 이 기준의 점수를 준다.`,
            );
            out = remark(
              out,
              2,
              2,
              `세제곱의 차를 인수분해하여 계산하여도 된다. 직접 나누어 얻은 일차항의 계수를 정리하여 $m$을 구해도 된다.`,
            );
            // 마지막 글 고침 3: «나머지를 상수로 놓았다»는 m이 없어져 뒤 기준으로 이어지지 않는다 — 이어지는 잘못으로.
            const off = (v: number) => (v < 0 ? `${v}` : `+${v}`);
            out = remark(
              out,
              0,
              3,
              `나누는 식이 $0$이 되는 값 $k${off(d)}$를 $k${off(-d)}$로 잘못 보고 대입하였다.`,
            );
            if (k0 !== 0) return out;
            // 재검토 막는 흠 2: k의 최소가 0이면 m=3k²+c가 이미 완전제곱식이라 «고치면»에 새로 할 일이 없다.
            const tail = low < 0 ? `${low}` : low > 0 ? `+${low}` : "";
            return remark(
              remark(
                remark(
                  remark(
                    out,
                    3,
                    0,
                    `$m=3k^2${tail}$에서 $k^2\\geq 0$이므로 $m\\geq ${low}$이고, 등호는 $k=0$일 때 성립한다.`,
                  ),
                  3,
                  1,
                  `$3k^2\\geq 0$임을 밝혔으나 등호가 성립하는 $k$의 값을 밝히지 않았다.`,
                ),
                3,
                2,
                `이차함수 $m=3k^2${tail}$의 그래프의 꼭짓점이 $(0, ${low})$임을 이용해도 된다.`,
              ),
              3,
              3,
              `$3k^2$의 최솟값을 $3$으로 보아 최솟값을 $${low + 3}$으로 구하였다.`,
            );
          },
        }),
        "rearranged-remainders": more<
          [number[], number, number[], number, number, number]
        >({
          domain:
            "세 근 a<b<c(이웃한 차 1~2, a는 -2~2), 대입하는 값 t는 -3~6, 세 나머지는 -3~7, 삼차항의 계수 ±1~2",
          when: "가중치가 정수이고, 최대(최소)인 배치가 하나뿐이며, 실제 잘못 넷의 값이 서로 다르다.",
          branch: "가장 큰 값 / 가장 작은 값",
          load: "답의 절댓값 99 이하",
          each: () => {
            const out: [number[], number, number[], number, number, number][] =
              [];
            for (const [a, p, q, t, v1, v2, v3, k, form] of grid(
              span(-1, 1),
              [1, 2],
              [1, 2],
              span(-3, 6),
              span(-2, 6),
              span(-2, 6),
              span(-2, 6),
              [-2, -1, 1, 2],
              [0, 1],
            ))
              if (v1 < v2 && v2 < v3)
                out.push([[a, a + p, a + p + q], t, [v1, v2, v3], k, form, 0]);
            return spread(out, "rearranged-remainders").slice(0, 8000);
          },
          test: (xs, t, vs, k, form) => {
            if (xs.includes(t)) return "대입하는 값이 근";
            const w = weights(xs, t);
            if (!w.every(Number.isInteger)) return "가중치가 정수가 아님";
            const base = k * xs.reduce((s, a) => s * (t - a), 1);
            const all = orders(vs).map(
              (as) => base + as.reduce((s, v, i) => s + v * w[i], 0),
            );
            const best = form ? Math.min(...all) : Math.max(...all);
            return (
              (all.filter((v) => v === best).length !== 1 &&
                "최대인 배치가 둘") ||
              (Math.abs(best) > 99 && "값이 큼")
            );
          },
          count: 5,
          // 모든 근과 t에 같은 수를 더한 것, 세 나머지에 같은 수를 더한 것(가중치의 합이 1이어서 답도 같은 수만큼
          // 바뀐다)은 같은 문항이다. 같은 자료에서 최댓값을 최솟값으로만 바꾼 것, 식 전체의 부호를 바꾼 것(k와 세 나머지의
          // 부호가 바뀌고 최대 · 최소가 바뀜)도 같은 문항으로 본다(독립 검토 (다) 2: 314는 공개-130의 나머지에 1을 더하고
          // 최댓값을 최솟값으로 바꾼 것).
          twin: (xs, t, vs, k) =>
            least(
              ...[1, -1].map((s) => {
                const ws = vs.map((v) => s * v).sort((a, b) => a - b);
                return `${xs.map((x) => x - xs[0])}|${t - xs[0]}|${ws.map((v) => v - ws[0])}|${s * k}`;
              }),
            ),
          // 공개한 판의 «배치한 수 둘을 서로 바꾸었다»(정답±2) · «일차식의 값을 잘못 계산했다»는 그 값이 나오는 계산이
          // 아니다. 바꾼 배치의 실제 값으로 바꾼다.
          wrong: (xs, t, vs, k, form) => {
            const w = weights(xs, t);
            const base = k * xs.reduce((s, a) => s * (t - a), 1);
            const value = (as: number[]) =>
              base + as.reduce((s, v, i) => s + v * w[i], 0);
            const all = orders(vs);
            const best = all.reduce((x, y) =>
              (form ? value(y) < value(x) : value(y) > value(x)) ? y : x,
            );
            const swapped = (i: number, j: number) =>
              best.map((v, q) => (q === i ? best[j] : q === j ? best[i] : v));
            return [
              [
                value(swapped(0, 1)),
                "가장 알맞은 배치에서 첫째 나머지와 둘째 나머지를 서로 바꾸었다.",
              ],
              [
                value(swapped(1, 2)),
                "가장 알맞은 배치에서 둘째 나머지와 셋째 나머지를 서로 바꾸었다.",
              ],
            ];
          },
          patch: (item, ...args) =>
            turn(
              {
                ...item,
                wrong: (item.wrong ?? []).filter(
                  ([, w]) =>
                    w !== "배치한 수 둘을 서로 바꾸었다." &&
                    w !== "일차식의 값을 잘못 계산했다.",
                ),
              },
              ...args,
            ),
        }),
        "integer-product-of-two-values": more<[number, number, number, number]>(
          {
            domain: "두 근 r, s는 -3~5, 함숫값의 곱 N은 ±2~40",
            when: "|r-s|≥2이고 차가 r-s의 배수인 짝이 있다.",
            branch: "두 함숫값의 곱이 양수 / 음수",
            load: "N의 절댓값 40 이하",
            each: () =>
              spread(
                grid(span(-3, 5), span(-3, 5), span(-40, 40)).map(
                  ([r, s, N]) =>
                    [r, s, N, 0] as [number, number, number, number],
                ),
                "integer-product-of-two-values",
              ),
            test: (r, s, N) => {
              if (Math.abs(r - s) < 2 || Math.abs(N) < 2 || r <= s)
                return "조건";
              const good = divisorPairs(N).filter(
                ([u, v]) => (u - v) % (r - s) === 0,
              );
              return good.length === 0 && "가능한 짝이 없음";
            },
            count: 5,
            twin: (r, s, N) => `${Math.abs(r - s)}|${N}`,
            // 공개한 판의 «조건에 맞지 않는 짝을 더 세었다»(정답+1, +2)는 어느 짝인지 말하지 않는다. 실제로 세어 본 수로 바꾼다.
            wrong: (r, s, N) => {
              const all = divisorPairs(N);
              const d = r - s;
              return [
                [
                  all.filter(([u, v]) => (u + v) % d === 0).length,
                  `두 값의 차가 아니라 합이 $${d}$의 배수인 짝을 세었다.`,
                ],
                [
                  all.filter(([u, v]) => (u - v) % d === 0 && u <= v).length,
                  "순서쌍이 아니라 두 수의 묶음으로 세었다.",
                ],
              ];
            },
            // «양의 약수의 짝만 모두 세었다»는 곱이 음수이면 그대로 셀 수 없다(독립 검토 (라) 3). 보기의 값(모든 순서쌍의
            // 절반)에 이르는 설명으로 덮는다.
            patch: (item, ...args) => {
              const N = args[2] as number;
              const half =
                N < 0
                  ? `곱의 부호를 보지 않고 $${-N}$을 두 양의 정수의 곱으로 나타낸 순서쌍을 모두 세었다.`
                  : "두 수가 모두 양수인 순서쌍만 세었다.";
              return turn(
                {
                  ...item,
                  wrong: (item.wrong ?? [])
                    .filter(([, w]) => w !== "조건에 맞지 않는 짝을 더 세었다.")
                    .map(
                      ([v, w]) =>
                        [
                          v,
                          w === "양의 약수의 짝만 모두 세었다." ? half : w,
                        ] as const,
                    ),
                },
                ...args,
              );
            },
          },
        ),
        "symmetry-doubles-the-factors": more<
          [number, number, number, number, number, number]
        >({
          domain:
            "사차항의 계수 k는 ±1~3, 대칭축의 두 배 h는 -4~6, 두 값 a, b는 -3~5, 같은 나머지 K는 ±1~9, 대입하는 값 t는 -3~6",
          when: "네 값 a, h-a, b, h-b가 다르고, t는 그 넷과 다르다.",
          branch: "사차항의 계수가 양수 / 음수",
          load: "답의 절댓값 300 이하",
          each: () =>
            spread(
              grid(
                [-2, -1, 1, 2],
                span(-2, 6),
                span(-2, 4),
                span(-2, 4),
                [-5, -3, -1, 2, 4, 7],
                span(-2, 6),
              ),
              "symmetry-doubles-the-factors",
            ),
          test: (k, h, a, b, K, t) => {
            const rs = [a, h - a, b, h - b];
            if (a >= b || !distinct(rs) || rs.includes(t)) return "값이 겹침";
            // 발문의 x-a에서 수 하나나 부호를 바꾼 값이 h-a이면 같은 네 값이 되어 그 조건이 답에 닿지 않는다(변조 시험).
            if ([a, b].some((v) => [v + 1, v - 1, -v].includes(h - v)))
              return "바꾼 값이 짝과 같음";
            return (
              Math.abs(k * rs.reduce((s, r) => s * (t - r), 1) + K) > 300 &&
              "값이 큼"
            );
          },
          count: 5,
          // 대칭축을 옮긴 것, 축에 대해 뒤집은 것, 같은 나머지 K만 다른 것, 식 전체에 수를 곱한 것(k), 묻는 곳 t만 다른
          // 것은 같은 문항이다 — 네 근의 간격만 열쇠로 쓴다(독립 검토 (다) 2: 340은 공개-139를 옮겨 2배 한 것, 338은
          // 공개-137과 네 근이 같고 부호 · 상수 · 묻는 곳만 다르다).
          twin: (_k, h, a, b) =>
            `${[Math.abs(2 * a - h), Math.abs(2 * b - h)].sort((x, y) => x - y)}`,
        }),
        "recover-the-divisor": more<[number, number, number, number]>({
          domain:
            "첫 나머지 ax+b에서 a는 ±1~3, b는 ±1~5, g(x)=x²+px+q에서 p는 -4~4, q는 ±1~6",
          when: "둘째 나머지의 일차항이 0이 아니고 구하는 나머지가 0이 아니다.",
          branch: "첫 나머지의 일차항의 계수가 양수 / 음수",
          load: "나머지의 계수 80 이하",
          each: () =>
            spread(
              grid(nonzero(3), nonzero(5), span(-4, 4), nonzero(6)),
              "recover-the-divisor",
            ),
          test: (a, b, g1, g0) => {
            const G = C(1, g1, g0);
            const S = C(a, b).times(X).div(G)[1];
            const T = S.times(X).div(G)[1];
            return (
              (S.at("x", 1).n === 0 && "둘째 나머지가 상수") ||
              (T.zero && "나머지가 0") ||
              // 답이 발문에 준 나머지와 같으면 g(x)를 구하지 않고도 답이 나온다(독립 검토 (라) 334).
              (new Set([C(a, b).tex, S.tex, T.tex]).size < 3 &&
                "답이나 나머지가 발문의 나머지와 같음") ||
              ([S, T].some((f) =>
                [0, 1].some((e) => Math.abs(f.at("x", e).n) > 80),
              ) &&
                "값이 큼")
            );
          },
          count: 5,
          // 첫 나머지를 같은 배로 하면 모든 나머지가 같은 배가 된다. x를 -x로 바꾸면 p와 a의 부호가 바뀐다.
          twin: (a, b, g1, g0) => {
            const g = gcd(a, b) * Math.sign(a);
            return least(
              `${a / g},${b / g}|${g1},${g0}`,
              `${-a / g},${b / g}|${-g1},${g0}`,
            );
          },
        }),
        "every-quadratic-that-divides": more<[number, number]>({
          domain: "x⁴+ux²+v에서 u는 -20~20, v는 1~36",
          when: "나누는 정수 계수 이차식이 있다.",
          branch:
            "두 경우에 모두 있음 / 일차항이 없는 경우에만 있음 / 일차항이 있는 경우에만 있음",
          load: "v 36 이하",
          each: () =>
            spread(
              grid(span(-20, 20), span(1, 36)),
              "every-quadratic-that-divides",
            ),
          test: (u, v) => {
            const ds = span(-v, v).filter((e) => e && v % e === 0);
            const zero = ds.filter((b) => b + v / b === u);
            const w = Math.round(Math.sqrt(v));
            const pairs =
              w * w === v
                ? [w, -w].filter((b) => {
                    const sq = 2 * b - u;
                    return sq > 0 && Number.isInteger(Math.sqrt(sq));
                  })
                : [];
            return zero.length + pairs.length === 0 && "나누는 이차식이 없음";
          },
          count: 5,
          // x를 cx로 바꾸면 u는 c²배, v는 c⁴배가 된다.
          twin: (u, v) => {
            const g = gcd(u * u, v) || 1;
            return `${Math.sign(u)}|${(u * u) / g}/${v / g}`;
          },
          patch: (item, _u, v) => {
            const never = "(답이 맞아도 이 기준의 점수를 주지 않는다)";
            const square = Number.isInteger(Math.sqrt(v));
            // 재검토 (가) · (다): 직접 나누기의 뒷부분을 기준 2에 두고, 경우를 빠뜨리면 답이 맞아도 그 기준의 점수를
            // 주지 않는다고 적는다. 막는 흠 3: b²=v인 정수 b가 없으면 «b가 음수인 경우를 빠뜨렸다»는 일어날 수 없다.
            let out = remark(
              item,
              1,
              2,
              `상수항의 약수로 $b$의 값을 먼저 나누어도 된다. 첫째 기준에서 직접 나누었으면 나머지의 두 계수가 $0$이라는 식을 세운 것으로 이 기준의 점수를 준다.`,
            );
            out = remark(
              out,
              1,
              3,
              `$a(d-b)=0$에서 한 경우만 생각하였다${never}.`,
            );
            out = remark(out, 2, 3, `이 경우를 살피지 않았다${never}.`);
            return remark(
              out,
              3,
              3,
              square
                ? `$b$가 음수인 경우를 빠뜨렸다${never}.`
                : `$b$가 정수가 아님을 밝히지 않고 이 경우를 버렸다.`,
            );
          },
        }),
        "a-prime-above-the-common-remainder": more<
          [number, number, number, number, number]
        >({
          domain: "세 근 a<b<c는 -3~12, 같은 나머지 K는 ±1~9, 소수 q는 2~13",
          when: "차가 2인 두 근이 있고, 그 가운데 수에서 남은 근까지의 거리가 q이다(풀이의 «남은 정수가 q의 약수»가 참).",
          branch: "가능한 값이 둘 / 하나",
          load: "f(n)의 절댓값 30 이하",
          each: () =>
            spread(
              grid(
                span(-3, 12),
                span(-3, 12),
                span(-3, 12),
                nonzero(9),
                [2, 3, 5, 7, 11, 13],
              ).filter(([a, b, c]) => a < b && b < c),
              "a-prime-above-the-common-remainder",
            ),
          test: (a, b, c, K, q) => {
            const rs = [a, b, c];
            const ns = rs.flatMap((r) => (rs.includes(r + 2) ? [r + 1] : []));
            if (!ns.length) return "차가 2인 두 근이 없음";
            const third = (v: number) =>
              rs.filter((r) => r !== v - 1 && r !== v + 1)[0];
            if (!ns.every((v) => Math.abs(v - third(v)) === q))
              return "남은 근이 약수가 아님";
            const all = span(-60, 60).filter((v) => {
              const m = rs.reduce((s, r) => s * (v - r), 1);
              return m !== 0 && q % m === 0;
            });
            return (
              (all.join() !== ns.join() && "다른 해가 있음") ||
              (Math.abs(K + q) > 30 && "값이 큼")
            );
          },
          // 세 근의 간격과 소수가 공개한 판과 다른 조건이 없다(차가 2인 짝 · 남은 근까지의 거리가 소수인 꼴이 좁다) — 늘리지 않는다.
          count: 0,
          twin: (a, b, c, _K, q) =>
            least(`${b - a},${c - b}|${q}`, `${c - b},${b - a}|${q}`),
        }),
      },
      {
        // 마지막 확인 뒤 총괄: 과정만 틀리고 답이 같은 오류에는 «답이 맞아도 …»를 붙인다.
        "four-possible-remainders": [
          "구한 식이 실제로 가능한지 확인하지 않았다.",
        ],
      },
    ),
  ),
  extra: x10Extra,
  same: {},
};

/** 받침에 따라 «이 / 가»를 고른다. */
const batchim = (ch: string) => {
  const c = ch.charCodeAt(0) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 !== 0;
};
/**
 * 공개한 판의 갈래 이름은 공용 `kit.ts`의 `sign`이 «${이름}이 양수»로 지어 «계수이 양수» · «나머지이 음수» · «두 근의
 * 차이 음수»로 찍힌다(재검토 (마)). 늘린 판의 갈래 이름만 받침에 맞게 고친다. 공개한 문항과 늘린 문항이 같은 `make`를
 * 지나므로(`pickMore`의 갈래 세기) 갈래 상한은 그대로 함께 센다. 공개한 문항의 글은 바뀌지 않는다.
 */
function branchJosa(
  all: Record<string, More<never>>,
): Record<string, More<never>> {
  const fix = (b: string) =>
    b.replace(
      /([가-힣])(이|가) (양수|음수|0)/g,
      (_, w: string, _j: string, rest: string) =>
        `${w}${batchim(w) ? "이" : "가"} ${rest}`,
    );
  return Object.fromEntries(
    Object.entries(all).map(([k, m]) => {
      const p = m.patch as
        ((item: HighCase, ...a: unknown[]) => HighCase) | undefined;
      return [
        k,
        {
          ...m,
          patch: (item: HighCase, ...a: unknown[]) => {
            const out = p ? p(item, ...a) : item;
            return { ...out, branch: fix(out.branch) };
          },
        } as unknown as More<never>,
      ];
    }),
  );
}

/**
 * remainder-positive-on-an-interval: R(x)=ax+b에서 ra+b=A, ca+b=k로 놓았을 때 lo≤x≤hi에서 R(x)>0인 정수 k의 개수.
 * c=s이면 바른 풀이, 다른 c는 «둘째 식의 a의 계수를 잘못 쓴» 풀이다. lo<r<hi이므로 k는 양쪽으로 막힌다.
 */
export function wrongCount(
  r: number,
  A: number,
  c: number,
  lo: number,
  hi: number,
): number {
  return countWith(A, c - r, lo - r, hi - r);
}
/**
 * R(x)=a(x-r)+A, a=(k-A)/D에서 R(lo)=a·el+A>0, R(hi)=a·eh+A>0인 정수 k의 개수. 바른 풀이는 D=s-r, el=lo-r,
 * eh=hi-r이다. 개수가 끝없이 많으면(한쪽만 막힘) -1.
 */
export function countWith(
  A: number,
  D: number,
  el: number,
  eh: number,
): number {
  const ok = (k: number) =>
    [el, eh].every((e) => {
      const top = A * D + (k - A) * e;
      return top !== 0 && Math.sign(top) === Math.sign(D);
    });
  const ks = span(-3000, 3000).filter(ok);
  return ks.includes(-3000) || ks.includes(3000) ? -1 : ks.length;
}
const countOf = wrongCount;
/** 일차식의 a의 계수 글(1 · -1은 숫자를 지운다) */
const aTerm = (c: number) => (c === 1 ? "a" : c === -1 ? "-a" : `${c}a`);

/** 세 근 xs에서 x=t의 값을 세 나머지로 나타낼 때의 계수(라그랑주 가중치) */
function weights(xs: readonly number[], t: number): number[] {
  return xs.map((a, i) => {
    const o = xs.filter((_, j) => j !== i);
    return (
      o.reduce((s, b) => s * (t - b), 1) / o.reduce((s, b) => s * (a - b), 1)
    );
  });
}
/** 세 수의 여섯 가지 배치 */
function orders(vs: readonly number[]): number[][] {
  return [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ].map((o) => o.map((i) => vs[i]));
}
/** 곱이 N인 두 정수의 순서쌍 */
function divisorPairs(N: number): [number, number][] {
  return span(-Math.abs(N), Math.abs(N))
    .filter((v) => v && N % v === 0)
    .map((v) => [v, N / v]);
}
