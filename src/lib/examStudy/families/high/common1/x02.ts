/**
 * HC10102 다항식의 곱셈 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p02.ts`는 고치지 않는다. 여기에는 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는
 * `x02extra.ts`에 둔다. 갈래가 둘인 유형은 공개한 다섯 문항의 갈래가 3 : 2로 갈려 있어, «한 갈래 절반 이하»를
 * 지키면서 더할 수 있는 수가 9 또는 11이다. 그래서 대부분 9로 둔다.
 */
import { aim, rebox, remark, reline, rewrong, seat } from "../more";
import { P, p } from "../mp";
import { x02Extra } from "./x02extra";
import { more } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import type { HighExpansion } from "../spec";

const q = (...c: number[]) => P.coef(c).tex;
const X = P.v("x");
const Y = P.v("y");
const coefs = (f: P) =>
  Array.from({ length: f.deg() + 1 }, (_, e) => f.at("x", e).n);

/** 계수가 모두 양수인 식(넓이 문항) */
const POS_LIN = ["x+3", "2x+5", "3x+1", "3x+4", "2x+7", "x+6", "4x+3", "3x+2"];
const POS_QUAD = ["x^2+x+3", "x^2+3x+2", "x^2+2x+1", "2x^2+x+5", "x^2+5x+1", "2x^2+3x+1"];

export const x02: HighExpansion = {
  lesson: "HC10102",
  more: {
    "ends-without-expanding": more<[string, string]>({
      domain: "A는 이차~사차식, B는 일차~삼차식(식 표). 상수항이 0인 식이 두 표에 모두 있다.",
      when: "곱의 차수·최고차항·상수항은 늘 정해진다. 어느 한쪽의 상수항이 0이면 n=0이다.",
      branch: "상수항이 있음 / 없음",
      load: "곱의 차수 7 이하",
      each: () =>
        spread(
          grid(
            [q(3, 1, -2), q(-2, 0, 5), q(1, -4, 0), q(2, 5, -1, 0), q(-1, 3, 0, 4), q(5, -2, 3), q(1, 0, -3, 2), q(-3, 2, 0, 0, 1)],
            [q(2, -3), q(-1, 0, 6), q(4, 1, 0), q(1, -2, 5), q(-3, 0, 2, -1), q(2, 7), q(1, 0, -4, 0), q(-2, 1, 3)],
          ),
          "ends-without-expanding",
        ),
      // 답에 쓰이는 값은 두 식의 차수 · 최고차항의 계수 · 상수항뿐이다. 그 셋이 같은 식을 다시 쓰지 않는다
      // (HC10102 검토 x-1 ~ 9: 아홉 문항 중 여섯의 A가 같았다).
      twin: (a, b) => [a, b].map((t, i) => {
        const f = p(t);
        return `${i}:${f.deg()}|${f.at("x", f.deg()).n}|${f.at("x", 0).n}`;
      }),
      count: 3,
      // 채움 보기(«양 끝 항의 부호를 잘못 읽었다» — 정답 ±1~3)는 설명대로 해도 그 값이 나오지 않았다(HC10102 재검토 1).
      // 부호를 실제로 바꾸거나 차수를 높은 쪽으로 본 값을 쓴다.
      wrong: (a, b) => {
        const [A, B] = [p(a), p(b)];
        const [da, db] = [A.deg(), B.deg()];
        const lead = A.at("x", da).n * B.at("x", db).n;
        const c = A.at("x", 0).n * B.at("x", 0).n;
        return [
          [da + db - lead + c, "최고차항의 계수의 부호를 반대로 썼다."],
          ...(c ? [[da + db + lead - c, "상수항의 부호를 반대로 썼다."] as const] : []),
          [Math.max(da, db) + lead + c, "곱의 차수를 차수가 높은 식의 차수로 보았다."],
        ];
      },
      // «차수를 더하지 않았다»는 «두 차수를 곱했다»와 섞여 읽힌다. 실제 값은 l을 합에서 뺀 m+n이다.
      // 세 문항의 정답 자리가 둘에 몰렸다. 조건의 해시로 자리를 돌린다.
      patch: (item, a, b) =>
        aim(rewrong(item, "차수를 더하지 않았다.", "곱의 차수 $l$을 합에 넣지 않았다."), seat([a, b])),
    }),
    "expand-two-letters": more<[string, string]>({
      domain: "앞 식은 px+qy(p는 ±1~3, q는 ±1~3), 뒤 식은 rx+sy+t(r는 -2~3, s는 -3~4, t는 ±1~6)",
      when: "ps+qr=0이면 xy항이 없어진다. 계수가 0인 항은 두지 않는다.",
      branch: "두 문자의 곱의 항이 없어짐 / 남음",
      load: "계수의 절댓값 4 이하",
      each: () =>
        spread(
          grid([1, 2, 3, -1], [-3, -2, -1, 1, 2, 3], [1, 2, 3, -2], [-3, -2, -1, 1, 2, 3, 4], [-5, -3, -1, 2, 4, 6]).map(
            ([a, b, c, d, t]) =>
              [X.times(a).plus(Y.times(b)).tex, X.times(c).plus(Y.times(d)).plus(t).tex] as [string, string],
          ),
          "expand-two-letters",
        ),
      count: 9,
      // «두 문자의 곱의 항을 잘못 모았다»는 xy항이 없어지는 갈래에서 +xy를 내는데 설명이 그 값에 이르지 않는다
      // (HC10102 검토 x-10 ~ 18). 없어지는 갈래는 두 xy항의 크기를 더한 값, 남는 갈래는 xy항을 빠뜨린 값이다.
      patch(item, a, b) {
        const f = p(a).times(p(b));
        const xy = f.at("x", 1).at("y", 1);
        const XY = X.times(Y);
        const part = p(a).at("y", 0).times(p(b)).at("x", 1).at("y", 1).n;
        return rewrong(item, "두 문자의 곱의 항을 잘못 모았다.", () =>
          xy.zero
            ? [f.plus(XY.times(2 * Math.abs(part))).tex, "두 문자의 곱의 항의 부호를 보지 않고 크기만 더했다."]
            : [f.minus(XY.times(xy)).tex, "두 문자의 곱의 항을 빠뜨렸다."],
        );
      },
    }),
    "product-minus-product": more<[string, string, string, string]>({
      domain: "일차식 × 이차식에서 x, 2x, 3x와 이차식 또는 일차식의 곱을 뺀다(식 표).",
      when: "두 곱의 삼차항의 계수가 같으면 삼차항이 없어진다.",
      branch: "삼차항이 없어짐 / 남음",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid(
            ["x+4", "2x-3", "x-5", "3x+2", "x+6", "2x+5", "x-1"],
            ["x^2+2x-3", "x^2-3x+2", "2x^2+x-1", "x^2+4x+5", "x^2-x-6", "2x^2-3x+4"],
            ["x", "2x", "3x"],
            ["x^2+3", "x^2-2x+1", "2x^2+5", "x^2+x-4", "x-7", "x+3", "2x-1"],
          ),
          "product-minus-product",
        ),
      test(a, b, c, d) {
        const r = p(a).times(p(b)).minus(p(c).times(p(d)));
        return (r.zero || coefs(r).some((v) => Math.abs(v) > 30)) && "계수가 큼";
      },
      count: 9,
      // 이차식과 빼는 곱이 같고 일차식의 상수항만 다른 것은 같은 풀이다(검토 x-41/43).
      twin: (a, b, c, d) => `${b}|${c}|${d}`,
    }),
    "sheet-with-square": more<[number, string, string, string]>({
      domain: "가로·세로는 계수가 모두 양수인 일차식 또는 이차식(둘 다 이차식은 아님), 정사각형의 한 변은 x, 2x, 3x",
      when: "잘라 낼 때는 정사각형이 들어가야 하므로 가로와 세로에서 한 변을 뺀 식의 계수가 모두 0 이상이다.",
      branch: "잘라 냄 / 이어 붙임",
      load: "넓이는 삼차 이하",
      each: () =>
        spread(
          grid([0, 1], [...POS_LIN, ...POS_QUAD], [...POS_LIN, ...POS_QUAD], ["x", "2x", "3x"]),
          "sheet-with-square",
        ),
      test(form, a, b, c) {
        if (a === b) return "같은 두 변";
        if (p(a).deg() + p(b).deg() > 3) return "사차식";
        const fits = [a, b].every((s) => {
          const g = p(s).minus(p(c));
          return !g.zero && coefs(g).every((v) => v >= 0);
        });
        return !form && !fits && "정사각형이 들어가지 않음";
      },
      count: 9,
      // 같은 직사각형에서 빼기 · 더하기만 바꾼 것은 같은 풀이다(검토 x-49/56, 50/53, 51/54).
      twin: (form, a, b) => [a, b].sort().join("|"),
    }),
    "distribute-and-verify": more<[string, string, number]>({
      domain: "일차식 mx+c(m은 1~3, c는 ±1~5), 이차식은 x²의 계수 1, 2와 0이 아닌 x의 계수·상수항, 대입하는 값은 ±1, ±2",
      when: "곱에서 x²항이나 x항의 계수가 0이 되면 없어지는 항이 있다.",
      branch: "없어지는 항이 있음 / 모든 항이 남음",
      load: "대입하는 값의 절댓값 2 이하",
      each: () =>
        spread(
          grid([1, 2, 3], [-4, -3, -2, -1, 1, 2, 3, 5], [1, 2], [-3, -2, -1, 1, 2, 3], [-5, -4, -2, 1, 3, 4, 6], [1, -1, 2, -2]).map(
            ([m, c, l, b1, b0, at]) => [q(m, c), q(l, b1, b0), at] as [string, string, number],
          ),
          "distribute-and-verify",
        ),
      test(a, b) {
        const f = p(a).times(p(b));
        return (
          (coefs(f).some((v) => Math.abs(v) > 30) && "계수가 큼") ||
          // 상수항이 1이면 «1×(…)»의 1이 지면에서 지워져 «(x²+2x-2)=x²+2x-2»처럼 뜻 없는 등식이 된다(검토 x-59, 65).
          (p(a).at("x", 0).n === 1 && "상수항이 1")
        );
      },
      count: 9,
      // 부분 «같은 차수의 항을 모았다»는 만점과 가를 수 없다(HC10101 검토와 같은 흠).
      patch: (item) => remark(item, 2, 1, "같은 차수의 항끼리 묶었으나 계수의 계산이 틀렸다."),
    }),
    "two-groupings": more<[string, string, string]>({
      domain: "A는 단항식 또는 길이가 네 글자 이상인 이항식, B와 C는 서로 다른 일차식 또는 x²+1",
      when: "공개한 판의 갈래 이름은 A의 글자 수로 정해진다(세 글자 이하는 «단항식이 있음»). 같은 이름이 되도록 A를 고른다.",
      branch: "단항식이 있음 / 없음",
      load: "곱은 사차 이하",
      each: () =>
        spread(
          grid(
            ["x", "2x", "x^2", "-x", "3x", "2x+1", "3x-2", "x^2+1", "2x-5", "x^2-3", "3x+4"],
            ["x+1", "x-2", "x+3", "x+4", "2x-1", "x-5", "3x+1", "x^2+1"],
            ["x+2", "x-3", "2x+3", "x+5", "x-4", "3x-1"],
          ),
          "two-groupings",
        ),
      test(a, b, c) {
        const f = p(a).times(p(b)).times(p(c));
        return (
          (b === c && "같은 식") ||
          (f.deg() > 4 && "오차식") ||
          (coefs(f).some((v) => Math.abs(v) > 40) && "계수가 큼")
        );
      },
      count: 9,
    }),
    "three-factor-total": more<[string, string, string]>({
      domain: "이차식 × 일차식 × 일차식 또는 이차식(식 표)",
      when: "어느 인수에 1을 대입한 값이 0이면 갈래가 없으므로 뺀다.",
      branch: "대입한 값이 양수 / 음수",
      load: "답의 절댓값 150 이하",
      each: () =>
        spread(
          grid(
            ["x^2-2x+5", "2x^2+x-4", "x^2+3x-1", "3x^2-x+2", "x^2-4x+2"],
            ["3x+2", "x-4", "2x-5", "x+3", "4x-1"],
            ["x+2", "2x-3", "x^2-x+3", "x-5", "x^2+2x-2", "3x+1"],
          ),
          "three-factor-total",
        ),
      test(a, b, c) {
        const f = [a, b, c].map((s) => p(s));
        const s = f.map((g) => g.put("x", 1).n).reduce((u, v) => u * v);
        const k = f.map((g) => g.at("x", 0).n).reduce((u, v) => u * v);
        return (!s && "대입한 값이 0") || (Math.abs(s - k) > 150 && "값이 큼");
      },
      count: 9,
    }),
    "degree-rules": more<[number, number, number, number, number]>({
      domain: "두 차수는 1~6의 서로 다른 수. 세 진술의 차수는 바른 값이거나 실제 실수에서 나오는 값(차수를 곱함, 합을 차수의 합으로 봄, 제곱의 차수를 낮은 쪽으로 봄)",
      when: "두 차수가 같으면 A²-B²의 차수가 정해지지 않으므로 뺀다. 옳은 진술이 하나도 없으면 뺀다.",
      branch: "옳은 것의 개수 하나 / 둘 / 셋",
      load: "차수 36 이하",
      each: () =>
        spread(
          grid(span(1, 6), span(1, 6), [0, 1], [0, 1], [0, 1, 2]).flatMap(([a, b, i, j, l]) => {
            if (a === b) return [];
            const u = [2 * a + b, a * a * b][i];
            const v = [a + b, 2 * a + b][j];
            const w = [2 * Math.max(a, b), 2 * Math.min(a, b), Math.abs(a - b)][l];
            return [[a, b, u, v, w] as [number, number, number, number, number]];
          }),
          "degree-rules",
        ),
      // 틀리게 고른 값이 우연히 바른 값과 같으면 그 진술은 옳은 진술이 될 뿐이다.
      test(a, b, u, v, w) {
        const real = [2 * a + b, a + b, 2 * Math.max(a, b)];
        return [u, v, w].every((t, i) => t !== real[i]) && "옳은 것이 없음";
      },
      // 공개한 판은 오답 설명이 진술에 붙어 있어 참인 묶음에 따라 보기가 모자랐다. 보기를 여섯 묶음에서 짓는다.
      patch: (item, a, b, u, v, w) =>
        rebox(item, [u === 2 * a + b, v === a + b, w === 2 * Math.max(a, b)], [a, b, u, v, w]),
      // 두 차수가 같으면 바른 값 셋이 같아, 틀린 수만 바꾼 문항은 같은 풀이다. <보기>의 세 식은 늘 같으므로
      // 참 · 거짓의 꼴도 한 번씩만 쓴다(검토 x-85 ~ 93: ㄱ, ㄴ, ㄷ이 모두 옳은 것이 셋).
      twin: (a, b, u, v, w) => [
        `${a}|${b}`,
        `참:${[u === 2 * a + b, v === a + b, w === 2 * Math.max(a, b)].join()}`,
      ],
      count: 3,
    }),
    "added-instead-of-multiplied": more<[number, string, string]>({
      domain: "곱할 식은 일차식, 잘못 계산한 결과는 이차식(식 표)",
      when: "처음 식 A는 결과에서 곱할 식을 빼거나 더해 얻고, 늘 이차식이다.",
      branch: "잘못하여 더함 / 뺌",
      load: "계수의 절댓값 30 이하",
      each: () =>
        spread(
          grid([0, 1], ["x+4", "2x-3", "x-5", "3x+2", "x+1", "2x+5", "x-6"], ["x^2+2x-5", "2x^2-x+3", "x^2-4x+1", "-x^2+2x+6", "x^2+5x-2", "3x^2+x-4"]),
          "added-instead-of-multiplied",
        ),
      test(form, b, w) {
        const A = form ? p(w).plus(p(b)) : p(w).minus(p(b));
        return coefs(A.times(p(b))).some((v) => Math.abs(v) > 30) && "계수가 큼";
      },
      count: 9,
      // 잘못 계산한 결과와 «더함 · 뺌»이 같으면 곱할 식만 바꾼 같은 풀이다(검토 x-113/120, 114/116).
      twin: (form, b, w) => `${form}|${w}`,
    }),
    "letters-before-substitution": more<[string, string, number]>({
      domain: "A는 이차식, B는 일차식(식 표), 배수 k는 1~4",
      when: "문자식을 정리하면 늘 kAB-B²이 남는다.",
      branch: "배수가 없음(k=1) / 있음",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(["x^2+2x", "x^2-5", "2x^2-1", "x^2+3x-2", "x^2-2x+4", "3x^2+x"], ["x+3", "2x+1", "x-4", "x+5", "3x-2"], [1, 2, 3, 4]),
          "letters-before-substitution",
        ),
      test(a, b, k) {
        const r = p(b).times(p(a).times(k).minus(p(b)));
        return coefs(r).some((v) => Math.abs(v) > 40) && "계수가 큼";
      },
      count: 9,
      // A와 배수가 같고 B만 다른 것은 같은 풀이다(검토 x-133/134, 136/140).
      twin: (a, b, k) => `${a}|${k}`,
    }),
    "only-ends-remain": more<[string, string]>({
      domain: "일차식 mx+k(m은 1~4, k는 ±1~6), 이차식의 x²의 계수 s는 m², 2m² 또는 m",
      when: "b=-ks/m, c=k²s/m²이 정수일 때만 쓴다(s=m이면 m이 k²의 약수).",
      branch: "상수항이 양수 / 음수",
      load: "전개한 식의 계수의 절댓값 150 이하",
      each: () =>
        spread(
          grid([1, 2, 3, 4], nonzero(6), [0, 1, 2]).flatMap(([m, k, i]) => {
            const s = [m * m, 2 * m * m, m][i];
            if (i === 2 && m === 1) return [];
            return [[q(m, k), X.pow(2).times(s).tex] as [string, string]];
          }),
          "only-ends-remain",
        ),
      test(a, s2) {
        const [m, k] = [p(a).at("x", 1).n, p(a).at("x", 0).n];
        const s = p(s2).at("x", 2).n;
        const b = (-k * s) / m;
        const c = (-k * b) / m;
        return (
          (!Number.isInteger(b) || !Number.isInteger(c)) ? "정수가 아님" :
          (Math.abs(k * c) > 150 || Math.abs(m * s) > 150) && "계수가 큼"
        );
      },
      count: 9,
      // 일차식의 근(-k/m)이 같으면 이차식만 상수배한 같은 풀이다. x를 -x로 바꾼 것도 같다
      // (검토 x-151 = 공개-51의 2배, 153 · 157 = 공개에서 x를 -x로).
      twin: (a) => `${Math.abs(p(a).at("x", 0).n / p(a).at("x", 1).n)}`,
    }),
    "stretch-and-shrink": more<[string, string, number]>({
      domain: "가로 x+α(α는 1~9), 세로 x+β(β는 2~12), 늘이고 줄이는 길이 k는 1~6",
      when: "세로에서 k를 빼도 길이가 양수이어야 하므로 β>k. 넓이의 변화는 k(β-α-k)이고, k=β-α이면 그대로이다.",
      branch: "늘어남 / 줄어듦 / 그대로임",
      load: "변화의 절댓값 40 이하",
      each: () =>
        spread(
          grid(span(1, 9), span(2, 12), span(1, 6)).map(
            ([a, b, k]) => [X.plus(a).tex, X.plus(b).tex, k] as [string, string, number],
          ),
          "stretch-and-shrink",
        ),
      test(a, b, k) {
        const [al, be] = [p(a).at("x", 0).n, p(b).at("x", 0).n];
        return (
          (be <= k && "세로가 양수가 아님") ||
          (Math.abs(k * (be - al - k)) > 40 && "변화가 큼") ||
          // k=β-α이면 바뀐 직사각형은 가로와 세로가 서로 바뀐 것뿐이어서 전개하지 않아도 «그대로»가 보인다
          // (HC10102 검토 x-159, 162, 165, 167).
          (k === be - al && "가로와 세로가 바뀌기만 함")
        );
      },
      // 한 유형은 열 문항까지(HC10101 검토). «그대로» 갈래를 걷어 남은 두 갈래로 고른다.
      count: 8,
      // 같은 가로 · 세로에서 늘이는 길이만 바꾼 것은 같은 풀이다.
      twin: (a, b) => `${a}|${b}`,
      // 채점 기준 1의 흔한 오류를 두 넓이에 똑같이 하면 차가 맞는다(검토 x-158 ~ 167). 한 넓이에서만 한 경우로 좁힌다.
      patch: (item) => remark(item, 1, 3, "처음 넓이를 전개할 때 $x$항을 빠뜨리고 두 상수항의 곱만 더했다."),
    }),
    "count-pairs-in-long-product": more<[number, number, number]>({
      domain: "앞 식의 차수 a는 9~16, 뒤 식의 차수 b는 4~a-1, 구하는 차수 k는 2~a+b-1",
      when: "k≤b이면 경계가 닿지 않고, b<k≤a이면 뒤 식의 경계, k>a이면 두 식의 경계가 범위를 정한다.",
      branch: "두 경계가 모두 닿지 않음 / 뒤의 식의 경계 / 두 식의 경계",
      load: "차수 30 이하",
      each: () =>
        spread(
          grid(span(9, 16), span(4, 15), span(2, 30)).filter(([a, b, k]) => b < a && k < a + b),
          "count-pairs-in-long-product",
        ),
      // b≤k≤a이면 답이 언제나 b+1이어서 k를 하나 바꾸어도 답이 같다. 그런 k는 발문의 수가 풀이에 쓰이지
      // 않으므로 뺀다(변조 시험).
      test(a, b, k) {
        const r = (t: number, A = a, B = b) => Math.min(t, A) - Math.max(0, t - B) + 1;
        return (
          ((r(k + 1) === r(k) || r(k - 1) === r(k)) && "k를 바꾸어도 답이 같음") ||
          // 경계가 닿지 않으면 답이 늘 k+1이어서 준 두 차수가 답에 쓰이지 않는다(HC10102 검토 x-169 ~ 176).
          (r(k, a + 1) === r(k) && r(k, a, b + 1) === r(k) && "두 차수가 답에 닿지 않음")
        );
      },
      // 경계에 닿는 조건 가운데 공개한 판과 풀이가 다른 것은 하나뿐이다.
      count: 1,
      // 공개한 판의 오답은 대부분 정답보다 커서 정답이 늘 ②에 놓였다. 정답보다 작은 실제 오답을 더하고 자리를 돌린다.
      wrong(a, b, k) {
        const r = Math.min(k, a) - Math.max(0, k - b) + 1;
        return [
          [r - 2, "양 끝의 두 경우를 모두 빼고 셌다."],
          [Math.ceil(r / 2), "두 지수를 바꾼 쌍을 같은 것으로 보았다."],
        ];
      },
      // k≤b이면 아래 끝이 0이어서 «k-0+1»이 지면에 찍힌다(기계 표기). 그 줄만 고쳐 쓴다.
      patch: (item, a, b, k) =>
        aim(
          k <= b
            ? reline(item, 2, `$0$부터 $${k}$까지의 정수의 개수는 $${k}+1=${k + 1}$이므로 계수는 $${k + 1}$이다.`)
            : item,
          seat([a, b, k]),
        ),
    }),
    "outer-coefficients-to-middle": more<[number, number, number, number]>({
      domain: "두 이차식의 상수항 c, d는 ±1~5의 서로 다른 수, 두 상수 a, b는 ±1~5",
      when: "c=d이면 연립방정식의 해가 하나로 정해지지 않으므로 뺀다.",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(5), nonzero(5)).filter(([c, d]) => c !== d),
          "outer-coefficients-to-middle",
        ),
      test: (c, d, a, b) => Math.abs(a * d + b * c) > 40 && "계수가 큼",
      count: 9,
      // 두 상수항이 같으면 발문의 식이 같고 준 계수만 다르다(검토 x-188/193, 189 = 공개-68). 두 상수항의 차례도 보지 않는다.
      twin: (c, d) => [c, d].sort((u, v) => u - v).join("|"),
    }),
    "degrees-from-two-products": more<[number, number, number, number]>({
      domain: "거듭제곱의 지수 i, j는 2~5, 두 식의 차수는 1~6",
      when: "A²와 B³의 차수가 같으면 합의 차수가 정해지지 않으므로 뺀다.",
      branch: "앞의 거듭제곱의 차수가 높음 / 뒤의 것이 높음",
      load: "곱의 차수 36 이하",
      each: () =>
        spread(
          grid(span(2, 5), span(2, 5), span(1, 6), span(1, 6)).filter(([, , a, b]) => 2 * a !== 3 * b),
          "degrees-from-two-products",
        ),
      count: 9,
      // 구하는 두 차수가 같으면 지수만 바꾼 같은 풀이다(검토 196과 197).
      twin: (i, j, a, b) => `${a}|${b}`,
    }),
    "two-misread-factors": more<[number, number, number, number]>({
      domain: "두 일차식의 x의 계수 m, k는 2~5, 상수 a, b는 ±1~6",
      when: "두 사람의 식을 빼면 (k+1)a가 나오므로 a, b는 늘 하나로 정해진다.",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "계수의 절댓값 40 이하",
      each: () => spread(grid(span(2, 5), span(2, 5), nonzero(6), nonzero(6)), "two-misread-factors"),
      test: (m, k, a, b) =>
        (Math.abs(m * b - k * a) > 40 && "계수가 큼") ||
        (m * b - k * a === 0 && "계수가 0") ||
        // 두 괄호의 x의 계수가 같으면 «@x를 x로 잘못 보아»가 어느 괄호인지 정해지지 않아 답이 갈린다
        // (HC10102 검토 막는 흠 1 — x-216, 222). 공개한 다섯 문항은 모두 두 계수가 다르다.
        (m === k && "두 괄호의 x의 계수가 같음"),
      // 검산기도 인쇄된 두 괄호의 x의 계수(칸 0과 1)가 다른지 본다.
      guard: (slots) => slots[0] !== slots[1],
      count: 9,
    }),
    "natural-pairs-by-middle": more<[number, number, number]>({
      domain: "두 이차식의 상수항 c, d는 ±1~6(c+d≠0), 두 자연수의 곱 ab는 약수의 쌍이 둘~넷인 수(48 이하)",
      when: "a<b이므로 a²<ab인 약수만 센다. 제곱수이면 a=b인 쌍은 빠진다.",
      branch: "쌍의 개수(둘 / 셋 / 넷)",
      load: "곱 48 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), [6, 8, 10, 14, 15, 18, 20, 21, 22, 24, 26, 28, 30, 32, 33, 36, 40, 42, 44, 45]).filter(
            ([c, d]) => c + d !== 0,
          ),
          "natural-pairs-by-middle",
        ),
      count: 9,
      // 두 자연수의 곱이 같으면 답이 같고(검토 237=239, 238=241=공개-87, 234=공개-86), 두 상수항이 같으면 발문의
      // 식이 같다(233/240).
      twin: (c, d, m) => [`곱:${m}`, `식:${[c, d].sort((u, v) => u - v).join()}`],
    }),
    "cross-equal-products": more<[number, number, number]>({
      domain: "두 일차식 x+a, x+b(a, b는 ±1~6, 서로 다르고 a+b≠0), 배수 m은 ±1~5",
      when: "A=m(x+b), B=m(x+a)일 때만 두 곱이 같다. a+b=0이면 상수항의 합으로 m이 정해지지 않는다.",
      branch: "계수가 양수 / 음수",
      load: "상수항의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(5)).filter(([a, b]) => a !== b && a + b !== 0),
          "cross-equal-products",
        ),
      test: (a, b, m) => Math.abs(m * (a + b)) > 40 && "상수항이 큼",
      count: 9,
      // b-a=1이면 «1s=…p이므로 s=…p»의 1이 지면에서 지워져 같은 식을 까닭과 결론에 되풀이한다(검토 227, 229).
      patch: (item, a, b) =>
        b - a === 1
          ? remark(
              item,
              2,
              0,
              `상수항에서 $${a}q=${b}s$이다. 여기에 $q=s+p$를 대입하여 정리하면 $s=${a}p$이고, $q=${b}p$이다.`,
            )
          : item,
    }),
    "four-linear-pair-sum": more<[number, number, number, number]>({
      domain: "앞의 세 일차식의 상수항은 ±1~5의 서로 다른 수, 미지수 a는 ±1~7",
      when: "x³의 계수는 네 상수항의 합이므로 a는 늘 하나로 정해진다.",
      branch: "미지수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(5), nonzero(7)).filter(
            ([u, v, w]) => u < v && v !== w && u !== w,
          ),
          "four-linear-pair-sum",
        ),
      test(u, v, w, a) {
        const s = u + v + w;
        return Math.abs(u * v + v * w + w * u + a * s) > 60 && "값이 큼";
      },
      count: 9,
      // 보기 «a가 들지 않은 곱의 합 + a»의 설명이 «a를 다른 한 상수항과만 곱했다»여서 값에 이르지 않았다
      // (HC10102 검토 막는 흠 2 — x-264, 265, 268 ~ 270. 공개-91의 보기도 같은 꼴이다).
      patch: (item) =>
        rewrong(item, "$a$를 다른 한 상수항과만 곱했다.", "$a$와 다른 상수항의 합을 곱하지 않고 $a$만 더했다."),
    }),
    // possible-degree-of-square-gap 은 늘리지 않는다: n<k인 경우가 있는 조건은 언제나 n=k도 가능해 답이 d가 되고,
    // n=k만 가능하면 답이 k여서 정답이 발문의 수와 같다. 남는 갈래(제곱의 차수가 높은 경우만)는 공개한 판이 이미
    // 둘이어서 «한 갈래 절반 이하»로 한 문항밖에 더할 수 없다.
    "integer-constants-no-square-term": more<[number, number]>({
      domain: "일차식의 상수항 a는 ±1~4, 이차식의 상수항 c는 ±1~9",
      when: "x의 계수 c-a²이 0이면 뺀다. 상수항의 약수 가운데 다른 정수가 같은 식을 만들면 검산이 뺀다.",
      branch: "일차식의 상수항이 양수 / 음수",
      load: "상수항의 절댓값 36 이하",
      each: () => spread(grid(nonzero(4), nonzero(9)), "integer-constants-no-square-term"),
      test: (a, c) => (c === a * a && "x항이 없음") || (Math.abs(a * c) > 36 && "상수항이 큼"),
      count: 9,
    }),
    "lower-degree-by-relation": more<[string, string, string]>({
      domain: "바꿀 식 x²=px+q(p는 ±1~3), 두 인수는 x²의 계수가 1인 서로 다른 이차식(식 표)",
      when: "두 인수를 바꾼 뒤 곱하면 다시 x²이 나오므로 한 번 더 바꾼다. 결과가 일차식이 아니면 뺀다.",
      branch: "바꿀 식의 계수가 양수 / 음수",
      load: "결과의 계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(
            ["x+2", "2x+1", "-x+3", "3x-1", "-2x+5", "x-3", "2x-3", "-x+4"],
            ["x^2+x-2", "x^2-3x+1", "x^2+2x+4", "x^2-x-3", "x^2+4x+2", "x^2-2x-1", "x^2+3x-4"],
            ["x^2+x-2", "x^2-3x+1", "x^2+2x+4", "x^2-x-3", "x^2+4x+2", "x^2-2x-1", "x^2+3x-4"],
          ).filter(([, a, b]) => a !== b),
          "lower-degree-by-relation",
        ),
      test(r, a, b) {
        const low = (f: P) => f.minus(f.at("x", 2).times(X.pow(2))).plus(f.at("x", 2).times(p(r)));
        const w = low(low(p(a)).times(low(p(b))));
        const [pp, qq] = [p(r).at("x", 1).n, p(r).at("x", 0).n];
        return (
          (w.deg() !== 1 && "일차식이 아님") ||
          (coefs(w).some((v) => Math.abs(v) > 60) && "계수가 큼") ||
          // 이 차시는 복소수보다 앞이다. x²=px+q를 만족하는 실수 x가 없으면 뺀다(검토 283: x²=2x-3).
          (pp * pp + 4 * qq < 0 && "만족하는 실수가 없음")
        );
      },
      count: 9,
    }),
    "constant-positive-gap": more<[number, number]>({
      domain: "뺄 곱의 두 상수항 c<d는 자연수(c는 1~6, d는 c+2~13)",
      when: "d-c≤1이면 합이 같으면서 곱이 더 큰 쌍이 없어 답이 없으므로 뺀다.",
      branch: "합이 짝수 / 홀수",
      load: "합 16 이하",
      each: () => spread(grid(span(1, 6), span(3, 13)).filter(([c, d]) => d - c >= 2 && c + d <= 16), "constant-positive-gap"),
      // 합 하나에 한 문항이고 공개한 판이 갈래 하나를 셋 쓰고 있어, 절반 상한 안에서 셋까지 더한다.
      count: 3,
      // 합이 같으면 조사하는 표가 같다(검토 301/304, 303/307).
      twin: (c, d) => `${c + d}`,
      // 기준 3의 흔한 오류 «a와 b가 같은 경우 또는 끝의 경우»는 합이 홀수이면 a=b가 없고, «끝»이 (1, ·)이면 빠뜨려도
      // 답이 같다(검토 300, 303, 305, 307). 갈래마다 늘 답에 드는 «두 수의 차가 가장 작은 쌍»으로 적는다.
      patch(item, c, d) {
        const s = c + d;
        const near = s % 2 ? `$(${(s - 1) / 2}, ${(s + 1) / 2})$` : `$(${s / 2}, ${s / 2})$`;
        const what = s % 2 ? "두 수의 차가 가장 작은 순서쌍" : "$a$와 $b$가 같은 순서쌍";
        return remark(item, 3, 3, `${what} ${near}를 빠뜨렸다.`);
      },
    }),
    "mirrored-coefficients": more<[number, number]>({
      domain: "a<b인 정수(±1~6)",
      when: "합과 곱으로 a, b가 하나로 정해진다.",
      branch: "두 수의 부호가 같음 / 다름",
      load: "계수의 절댓값 40 이하",
      each: () => spread(grid(nonzero(6), nonzero(6)).filter(([a, b]) => a < b), "mirrored-coefficients"),
      count: 9,
      // x를 -x로 바꾸면 (a, b)가 (-b, -a)가 된다(검토 313과 315).
      twin: (a, b) => [`${a},${b}`, `${-b},${-a}`].sort()[0],
    }),
    "plateau-of-coefficients": more<[number, number]>({
      domain: "가장 큰 계수 M은 2~8, 그 개수 N은 2~9",
      when: "m=M-1, n=M+N-2이고 m<n이 되도록 N≥2.",
      branch: "일정한 구간이 긺(N>M) / 짧음",
      load: "n 24 이하",
      each: () => spread(grid(span(2, 8), span(2, 9)), "plateau-of-coefficients"),
      count: 9,
      // 실제 잘못된 풀이가 정답보다 큰 쪽에 둘뿐이어서 정답이 ③ · ④에만 놓였다. 양쪽에 하나씩 더한다.
      wrong: (M, N) => [
        [M * (2 * M + N - 2), "모든 항의 계수가 가장 큰 값이라고 보았다."],
        [M * (N + 1), "계수가 가장 큰 항의 개수를 $n$으로 보았다."],
      ],
      // 정답이 늘 ④에 놓였다(오답 넷 가운데 셋이 정답보다 작다). 자리를 조건마다 돌린다.
      patch: (item, M, N) => aim(item, seat([M, N])),
    }),
    // prime-coefficient-total 은 늘리지 않는다(HC10102 검토 되풀이 8): 답이 «가장 낮은 차수 + 1»의 두 배로만 정해지고
    // 나머지 수는 쓰이지 않아, 늘린 일곱 문항이 모두 공개-127 ~ 130과 사실상 같았다.
    "sparse-exponents-recover": more<[number, number, number, number]>({
      domain: "네 자연수 a, b, c, d는 2~7",
      when: "ab, bc, cd에서 b가 하나로 정해지지 않으면 풀이 함수가 뺀다.",
      branch: "큰 계수 / 첫 상수가 작음 / 첫 상수가 큼",
      load: "답 200 이하",
      each: () => spread(grid(span(2, 7), span(2, 7), span(2, 7), span(2, 7)), "sparse-exponents-recover"),
      test: (a, b, c, d) => a * c * d > 200 && "값이 큼",
      count: 9,
    }),
    "square-with-unknown-coefficients": more<[number, number]>({
      domain: "제곱하기 전 식 x²+mx+q의 m은 ±1~4, q는 ±1~6",
      when: "(m, q)와 (-m, -q)는 같은 발문이 된다. 두 경우의 a+b가 같으면 풀이 함수가 뺀다.",
      branch: "발문의 x의 계수가 양수 / 음수",
      load: "계수의 절댓값 50 이하",
      each: () => spread(grid(nonzero(4), nonzero(6)), "square-with-unknown-coefficients"),
      count: 9,
      // 일차항의 부호만 반대인 것은 x를 -x로 바꾼 같은 문항이다(검토 372/379, 375 = 공개-140).
      twin: (m, q) => `${Math.abs(m)}|${q}`,
      // 공개한 판의 갈래 이름은 풀이의 p(=m)의 부호인데, 발문의 x의 계수는 2pq라 q<0이면 부호가 반대다(HC10102
      // 재검토 303: 발문은 -48x인데 «일차항의 계수가 양수»). 발문에 보이는 계수로 가른다.
      patch: (item, m, q) => ({
        ...item,
        branch: m * q > 0 ? "발문의 x의 계수가 양수" : "발문의 x의 계수가 음수",
      }),
    }),
    "mirror-criterion": more<[number, number, number]>({
      domain: "곱하는 식 x²+kx+1(k는 ±1~5, k≠-2), Q의 a는 ±1~5, b는 ±1~6",
      when: "k=-2이면 x=1을 대입한 값이 0이어서 b를 정할 수 없으므로 뺀다.",
      branch: "대입한 값이 양수 / 음수",
      load: "대입한 값의 절댓값 60 이하",
      each: () =>
        spread(grid([-5, -4, -3, -1, 1, 2, 3, 4, 5], nonzero(5), nonzero(6)), "mirror-criterion"),
      test: (k, a, b) =>
        (Math.abs((2 + k) * (2 * a + b)) > 60 && "값이 큼") ||
        // 대입한 값이 0이면 b가 a로만 정해져 마지막 줄의 나눗셈이 없어진다.
        (2 * a + b === 0 && "대입한 값이 0") ||
        // k=-1이면 x=1에서 곱하는 식의 값이 1이어서 기준 3의 오류 «그 값을 곱하지 않았다»로도 정답이 나오고
        // «1(a+b+c)»의 1이 지워져 같은 식을 되풀이한다(검토 394).
        (k === -1 && "곱하는 식의 값이 1") ||
        // b=a이면 Q의 세 계수가 같아 기준 1의 오류 «a와 b가 같아야»로도 바른 Q가 나온다(검토 395, 401).
        (b === a && "세 계수가 같음"),
      count: 9,
      // 같은 곱하는 식과 같은 Q는 같은 문항이다(대입한 값만 다른 수는 없다). a, b의 부호만 바꾼 것도 같은 풀이다.
      twin: (k, a, b) => `${k}|${Math.abs(a)}|${a * b > 0}`,
      // 부분 점수가 만점과 같은 상태를 적고 있었다(HC10101 검토와 같은 흠). 미완 상태로 쓴다.
      patch(item) {
        let out = remark(item, 1, 1, "곱의 $x^4$의 계수와 상수항을 구했으나 $a$, $c$의 조건을 쓰지 않았다.");
        out = remark(out, 2, 1, "$x^3$의 계수와 $x$의 계수를 견주었으나 $x^2$의 계수가 언제나 맞음을 밝히지 않았다.");
        out = remark(out, 3, 1, "최고차항의 계수에서 $a$, $c$의 값을 구했으나 $b$를 구하지 못했다.");
        return out;
      },
    }),
    "constant-equals-linear-plus": more<[number]>({
      domain: "상수항과 x의 계수의 차 k. (a-1)(b-1)=k+1이 제곱수인 8, 15, 24와 제곱수가 아닌 4, 6, 9, 10, 11",
      when: "공개한 다섯 문항 가운데 넷이 «서로 다름» 갈래여서, 한 갈래 절반 이하를 지키려면 제곱수 갈래만 더할 수 있다.",
      branch: "두 수가 같은 쌍이 있음 / 서로 다름",
      load: "순서쌍 여섯 개 이하",
      each: () => [[8], [15], [24], [4], [6], [9], [10], [11]],
      count: 3,
      // 기준 3의 대안 «m의 약수를 차례로 넣어»는 중학교의 약수(양수)로 읽으면 음수 쌍이 빠진다(검토 381 ~ 383).
      patch: (item, k) =>
        remark(item, 3, 2, `$a-1$에 $${(k as number) + 1}$의 양의 약수와 음의 약수를 차례로 넣어 $b-1$을 구해도 된다.`),
    }),
  },
  extra: x02Extra,
};
