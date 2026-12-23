/** HC10102 다항식의 곱셈 */
import {
  E,
  coef,
  degree,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  power,
  product,
  put,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  total,
  val,
  x,
} from "../check";
import { P, p, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../spec";
import { boxed, list, near, pt } from "./kit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const EXP = "m2-01-05-c1"; // 지수법칙
const SUMS = "m2-01-07-c2";
const X = P.v("x");
const terms = (f: P) => [3, 2, 1, 0].filter((e) => !f.at("x", e).zero).length;
/** 1+x+…+x^n */
const run = (k: number) => `1+x+x^2+\\cdots+x^${k > 9 ? `{${k}}` : k}`;
const runTop = (s: string) => {
  const m = /^1\+x\+x\^2\+\\cdots\+x\^\{?(\d+)\}?$/.exec(s);
  if (!m) throw Error("이어지는 식을 읽을 수 없습니다.");
  return Number(m[1]);
};

export const p02: HighLessonSpecs = {
  lesson: "HC10102",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "ends-without-expanding",
      format: "객관식",
      difficulty: "기본",
      title: "전개하지 않고 읽는 곱의 양 끝 항",
      ability: "understanding",
      plan: "곱의 최고차항과 상수항은 각각 두 식의 같은 자리의 항만으로 정해진다.",
      why: "곱의 차수와 양 끝 항이 어떤 항의 곱에서 나오는지 이해하면 바로 구할 수 있다.",
      idle: {
        slots: [0, 1],
        why: "곱의 양 끝 항은 가운데 항과 관계없이 정해진다. 이 점을 알아보는 것이 문항의 목표이다.",
      },
      concepts: [1, 4],
      pre: [EXP, "m2-01-06-c1"],
      prompt:
        "두 다항식 $A=@$, $B=@$의 곱 $AB$의 차수를 $l$, 최고차항의 계수를 $m$, 상수항을 $n$이라 할 때, $l+m+n$의 값은?",
      args: [
        ["2x^2-5x+3", "3x^3+x-2"],
        ["-x^3+4x^2+1", "2x^2-7x+5"],
        ["4x^2+x", "x^3-2x^2+6"],
        ["3x^4-x^2-2", "-2x^2+x+4"],
        ["5x^3+2x^2-x", "-x+8"],
      ],
      make(a, b) {
        const f = p(a).times(p(b));
        const [da, db] = [p(a).deg(), p(b).deg()];
        const lead = f.at("x", da + db).n;
        const [ca, cb] = [p(a).at("x", 0).n, p(b).at("x", 0).n];
        const [la, lb] = [p(a).at("x", da).n, p(b).at("x", db).n];
        const v = da + db + lead + ca * cb;
        return {
          branch: ca * cb ? "상수항이 있음" : "상수항이 없음",
          slots: [a, b],
          answer: `$${v}$`,
          steps: [
            `$AB$의 최고차항은 두 식의 최고차항의 곱이므로 차수는 $l=${da}+${db}=${da + db}$, 계수는 $m=${la}\\times ${wrap(lb)}=${lead}$이다.`,
            `상수항은 두 식의 상수항의 곱이므로 $n=${wrap(ca).replace(/^\((.*)\)$/, "$1")}\\times ${wrap(cb)}=${ca * cb}$이다. 따라서 $l+m+n=${v}$이다.`,
          ],
          wrong: [
            [da * db + lead + ca * cb, "두 차수를 더하지 않고 곱했다."],
            [da + db + la + lb + ca * cb, "최고차항의 계수를 더했다."],
            [da + db + lead + ca + cb, "상수항을 더했다."],
            [lead + ca * cb, "차수를 더하지 않았다."],
            ...near(v, "양 끝 항의 부호를 잘못 읽었다."),
          ],
        };
      },
      check([a, b]) {
        const f = product(E(a), E(b));
        const d = degree(f);
        const [m, c] = [coef(f, "x", d), coef(f, "x", 0)];
        return res(total(n(d), m, c), eq("l", d), eq("m", m), eq("n", c));
      },
    }),
    spec({
      key: "expand-two-letters",
      format: "객관식",
      difficulty: "기본",
      title: "두 문자가 있는 곱의 전개",
      ability: "calculation",
      plan: "앞의 두 항을 뒤의 모든 항에 차례로 곱하고 동류항을 모은다.",
      why: "여섯 곱을 빠짐없이 만들고 두 문자의 동류항을 구별하면 되는 직접 적용이다.",
      concepts: [1],
      pre: [EXPAND, "m2-01-06-c1"],
      prompt: "$(@)(@)$를 전개한 식은?",
      args: [
        ["x+2y", "3x-y+4"],
        ["2x-y", "x+3y-1"],
        ["3x+y", "x-2y+5"],
        ["x-3y", "x+3y+2"],
        ["2x+3y", "2x-3y-1"],
      ],
      make(a, b) {
        const f = p(a).times(p(b));
        const xy = f.at("x", 1).at("y", 1);
        const first = p(a).at("y", 0);
        const second = p(a).minus(first);
        return {
          branch: xy.zero
            ? "두 문자의 곱의 항이 없어짐"
            : "두 문자의 곱의 항이 남음",
          slots: [a, b],
          answer: `$${f.tex}$`,
          steps: [
            `앞의 식의 두 항을 뒤의 식에 차례로 곱하면 $${first.tex}(${b})=${first.times(p(b)).tex}$이고, $${second.tex}(${b})=${second.times(p(b)).tex}$이다.`,
            `두 식을 더하여 동류항을 모으면 $(${a})(${b})=${f.tex}$이다.`,
          ],
          wrong: [
            [
              first.times(p(b)).minus(second.times(p(b))).tex,
              "둘째 항을 곱한 식의 부호를 모두 바꾸었다.",
            ],
            [
              f.minus(second.times(p(b).at("x", 0).at("y", 0))).tex,
              "둘째 항과 상수항의 곱을 빠뜨렸다.",
            ],
            [
              f.minus(first.times(p(b).at("x", 0).at("y", 0))).tex,
              "첫째 항과 상수항의 곱을 빠뜨렸다.",
            ],
            [
              f.minus(
                P.v("x")
                  .times(P.v("y"))
                  .times(xy.zero ? -1 : xy),
              ).tex,
              "두 문자의 곱의 항을 잘못 모았다.",
            ],
            [f.plus(P.v("y").times(P.v("y"))).tex, "제곱의 항을 잘못 곱했다."],
          ],
        };
      },
      check([a, b]) {
        const f = product(E(a), E(b));
        return res(f, f);
      },
    }),
    spec({
      key: "product-minus-product",
      format: "단답형",
      difficulty: "기본",
      title: "곱과 단항식의 곱을 정리하기",
      ability: "calculation",
      plan: "각 곱을 전개한 뒤 빼는 식의 부호를 한꺼번에 바꾼다.",
      why: "두 번의 전개와 한 번의 뺄셈으로 끝나는 직접 계산이다.",
      concepts: [1],
      pre: [EXPAND, "m2-01-07-c3"],
      prompt: "$(@)(@)-@(@)$를 전개하여 정리하시오.",
      args: [
        ["x+2", "x^2-x+3", "x", "x^2+4"],
        ["2x-1", "x^2+3x-2", "x", "x^2-5"],
        ["x-3", "x^2+2x+1", "2x", "x-4"],
        ["3x+1", "x^2-2x+4", "3x", "x^2+x-1"],
        ["x+5", "2x^2-x-3", "x", "x+6"],
      ],
      make(a, b, c, d) {
        const [u, v] = [p(a).times(p(b)), p(c).times(p(d))];
        const r = u.minus(v);
        return {
          branch: r.deg() < 3 ? "삼차항이 없어짐" : "삼차항이 남음",
          slots: [a, b, c, d],
          answer: `$${r.tex}$`,
          steps: [
            `각각 전개하면 $(${a})(${b})=${u.tex}$이고, $${c}(${d})=${v.tex}$이다.`,
            `뒤의 식의 모든 항의 부호를 바꾸어 더하면 $${r.tex}$이다.`,
          ],
        };
      },
      check([a, b, c, d]) {
        const [u, v] = [product(E(a), E(b)), product(E(c), E(d))];
        return res(minus(u, v), u, v);
      },
    }),
    spec({
      key: "sheet-with-square",
      format: "단답형",
      difficulty: "기본",
      title: "정사각형을 잘라 내거나 이어 붙인 종이의 넓이",
      ability: "problem_solving",
      plan: "직사각형의 넓이를 곱으로 쓰고 정사각형의 넓이를 빼거나 더한다.",
      why: "상황을 두 넓이의 합이나 차로 옮긴 뒤 한 번 전개하면 된다.",
      concepts: [1],
      pre: [EXPAND, SUMS],
      prompt: [
        "가로의 길이가 $@$, 세로의 길이가 $@$인 직사각형 모양의 종이에서 한 변의 길이가 $@$인 정사각형을 잘라 내었다. 남은 종이의 넓이를 $x$에 대한 다항식으로 나타내시오. (단, $x>0$)",
        "가로의 길이가 $@$, 세로의 길이가 $@$인 직사각형 모양의 종이에 한 변의 길이가 $@$인 정사각형 모양의 종이를 겹치지 않게 이어 붙였다. 전체 종이의 넓이를 $x$에 대한 다항식으로 나타내시오. (단, $x>0$)",
      ],
      args: [
        [0, "x^2+x+3", "2x+5", "x"],
        [1, "x^2+4", "x+3", "2x"],
        [0, "3x+4", "x^2+2x+1", "x"],
        [1, "x^2+2x+6", "3x+1", "x"],
        [0, "2x^2+x+5", "3x+2", "2x"],
      ],
      make(form, a, b, c) {
        const area = p(a).times(p(b));
        const s = p(c).times(p(c));
        const r = form ? area.plus(s) : area.minus(s);
        return {
          branch: form ? "이어 붙임" : "잘라 냄",
          form,
          slots: [a, b, c],
          answer: `$${r.tex}$`,
          steps: [
            `직사각형의 넓이는 $(${a})(${b})=${area.tex}$이고, 정사각형의 넓이는 $${s.tex}$이다.`,
            `${form ? "두 넓이를 더하면 전체" : "직사각형의 넓이에서 정사각형의 넓이를 빼면 남은"} 종이의 넓이는 $${r.tex}$이다.`,
          ],
        };
      },
      check([a, b, c], form) {
        const [u, v] = [product(E(a), E(b)), product(E(c), E(c))];
        return res(plus(u, v, form ? 1 : -1), u, v);
      },
    }),
    spec({
      key: "distribute-and-verify",
      format: "서술형",
      difficulty: "기본",
      title: "분배법칙으로 전개하고 값으로 확인하기",
      ability: "calculation",
      plan: "일차식의 각 항을 분배하고, 한 값을 대입하여 전개를 확인한다.",
      why: "분배한 두 줄을 쓰고 동류항을 모으는 기본 전개이며 확인할 방법도 주어져 있다.",
      concepts: [1],
      pre: [EXPAND, VALUE],
      prompt:
        "$(@)(@)$를 분배법칙을 이용하여 전개하고, 전개하기 전과 후의 식에 $x=@$를 각각 대입하여 두 값이 같음을 확인하시오.",
      args: [
        ["x+3", "x^2-2x+4", 1],
        ["2x-1", "x^2+x-5", 2],
        ["x-2", "x^2+2x+3", -1],
        ["3x+2", "x^2-x+1", 1],
        ["2x+3", "2x^2-x+3", -1],
      ],
      make(a, b, at) {
        const f = p(a).times(p(b));
        const u = p(a).at("x", 1).times(X);
        const c = p(a).at("x", 0);
        const v = f.put("x", at).n;
        const [va, vb] = [p(a).put("x", at).n, p(b).put("x", at).n];
        return {
          branch: terms(f) < 4 ? "없어지는 항이 있음" : "모든 항이 남음",
          slots: [a, b, at],
          answer: `$${f.tex}$`,
          steps: [
            `$${a}$의 두 항 $${u.tex}$와 $${c.tex}$을 각각 $${b}$에 곱한다.`,
            [
              `분배하면 $${u.tex}(${b})=${u.times(p(b)).tex}$이고, $${c.tex}(${b})=${c.times(p(b)).tex}$이다.`,
              `두 항 가운데 한 항을 바르게 분배하였다.`,
              `뒤의 식의 세 항을 앞의 식에 각각 곱해도 된다.`,
              `상수항을 첫째 항에만 곱하였다.`,
            ],
            [
              `동류항을 모으면 $(${a})(${b})=${f.tex}$이다.`,
              `같은 차수의 항을 모았다.`,
              `차수마다 나올 수 있는 곱을 먼저 적어 계수를 정해도 된다.`,
              `차수가 다른 항을 더하였다.`,
            ],
            [
              `$x=${at}$을 대입하면 처음 식의 값은 $${va}\\times ${wrap(vb)}=${v}$이고, 전개한 식의 값도 $${v}$이다.`,
              `두 식 가운데 하나의 값을 바르게 구하였다.`,
              `다른 수를 하나 더 대입하여 확인해도 된다.`,
              `한쪽 식의 값만 구하고 같다고 하였다.`,
            ],
            `두 값이 같으므로 전개한 결과가 대입한 값에서 처음 식과 맞는다.`,
          ],
        };
      },
      check([a, b, at]) {
        const f = product(E(a), E(b));
        const c = coef(E(a), "x", 0);
        return res(f, product(c, E(b)), f, put(f, "x", int(at)));
      },
    }),
    spec({
      key: "two-groupings",
      format: "서술형",
      difficulty: "기본",
      title: "묶는 차례를 바꾼 세 다항식의 곱",
      ability: "understanding",
      plan: "앞의 둘을 먼저 곱한 결과와 뒤의 둘을 먼저 곱한 결과를 견준다.",
      why: "곱셈의 결합법칙이 뜻하는 바를 두 번의 직접 전개로 확인한다.",
      concepts: [1, 3],
      pre: [EXPAND, "m1-02-04-c3"],
      prompt:
        "세 다항식 $A=@$, $B=@$, $C=@$에 대하여 $(AB)C$와 $A(BC)$를 각각 전개하고, 두 결과를 견주어 알 수 있는 곱셈의 성질을 쓰시오.",
      args: [
        ["x+1", "x-2", "x+3"],
        ["x", "x+4", "2x-1"],
        ["x-1", "x^2+1", "x+2"],
        ["2x+1", "x-3", "x+1"],
        ["x^2", "x-5", "x+2"],
      ],
      make(a, b, c) {
        const [A, B, C] = [a, b, c].map(p);
        const [ab, bc] = [A.times(B), B.times(C)];
        const f = ab.times(C);
        return {
          branch: a.length < 4 ? "단항식이 있음" : "단항식이 없음",
          slots: [a, b, c],
          answer: `$${f.tex}$, 결합법칙`,
          steps: [
            `두 식 모두 곱하는 차례는 그대로이고 먼저 곱하는 두 다항식만 다르다.`,
            [
              `$AB=${ab.tex}$이므로 $(AB)C=(${ab.tex})(${c})=${f.tex}$이다.`,
              `$AB$를 바르게 전개하였다.`,
              `$AB$의 각 항에 $C$를 차례로 곱해도 된다.`,
              `$AB$의 마지막 항에만 $C$를 곱하였다.`,
            ],
            [
              `$BC=${bc.tex}$이므로 $A(BC)=${A.par}(${bc.tex})=${f.tex}$이다.`,
              `$BC$를 바르게 전개하였다.`,
              `$A$의 각 항을 $BC$에 차례로 곱해도 된다.`,
              `앞의 결과를 그대로 옮겨 쓰고 전개하지 않았다.`,
            ],
            `두 결과는 모두 $${f.tex}$으로 같다.`,
            `이처럼 세 다항식을 곱할 때 먼저 곱하는 두 식을 바꾸어도 결과가 같다는 성질이 곱셈의 결합법칙이다.`,
          ],
        };
      },
      check([a, b, c]) {
        const [ab, bc] = [product(E(a), E(b)), product(E(b), E(c))];
        const f = product(ab, E(c));
        need(same(f, product(E(a), bc)));
        const t = range(0, 5)
          .map((e) => [e, val(coef(f, "x", e))] as const)
          .filter(([, v]) => v.n)
          .map(([e, v]) => `(${v})${e ? `x^${e}` : ""}`)
          .join("+");
        return res(`$${t}$, 결합법칙`, [ab, f], [bc, f]);
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "three-factor-total",
      format: "객관식",
      difficulty: "응용",
      title: "세 다항식의 곱의 계수의 합",
      ability: "understanding",
      plan: "전개하지 않고 문자에 1을 대입한 값의 곱으로 바꾼다.",
      why: "계수의 합을 식의 값으로 바꾸어 읽고 상수항을 따로 빼는 두 단계를 거친다.",
      concepts: [1, 2],
      pre: [VALUE, EXPAND],
      prompt:
        "$(@)(@)(@)$를 전개한 식에서 상수항을 뺀 나머지 모든 항의 계수의 합은?",
      args: [
        ["x^2-3x+4", "2x+1", "x^3-x+2"],
        ["3x-1", "x^2+x-3", "x+4"],
        ["x^2+x-3", "5x+3", "x-6"],
        ["2x^2-x+3", "x-3", "x^2+4x-2"],
        ["4x-3", "x^2+5", "2x+1"],
      ],
      make(a, b, c) {
        const f = [a, b, c].map(p);
        const ones = f.map((g) => g.put("x", 1).n);
        const zeros = f.map((g) => g.at("x", 0).n);
        const [s, k] = [
          ones.reduce((u, v) => u * v),
          zeros.reduce((u, v) => u * v),
        ];
        const mul = (v: readonly number[]) =>
          v.map((w, i) => (i ? wrap(w) : w)).join("\\times ");
        const r = s - k;
        return {
          branch: s > 0 ? "대입한 값이 양수" : "대입한 값이 음수",
          slots: [a, b, c],
          answer: `$${r}$`,
          steps: [
            `전개한 식에 $x=1$을 대입한 값은 상수항을 포함한 모든 계수의 합이고, 전개하기 전의 식에 대입한 값과 같다. 그 값은 $${mul(ones)}=${s}$이다.`,
            `상수항은 세 식의 상수항의 곱 $${mul(zeros)}=${k}$이다. 따라서 구하는 합은 $${s}-${wrap(k)}=${r}$이다.`,
          ],
          wrong: [
            [s, "상수항을 빼지 않았다."],
            [s + k, "상수항을 빼지 않고 더했다."],
            [k, "상수항만 구했다."],
            [ones.reduce((u, v) => u + v), "세 값을 곱하지 않고 더했다."],
            [-r, "빼는 차례를 바꾸었다."],
            ...near(r, "대입한 값을 잘못 계산했다."),
          ],
        };
      },
      check([a, b, c]) {
        const f = product(E(a), E(b), E(c));
        const all = range(1, degree(f)).reduce(
          (s, e) => s + int(coef(f, "x", e)),
          0,
        );
        return res(all, put(f, "x", 1), coef(f, "x", 0));
      },
    }),
    spec({
      key: "degree-rules",
      format: "객관식",
      difficulty: "응용",
      title: "차수가 다른 두 다항식의 곱과 합의 차수",
      ability: "understanding",
      plan: "곱의 차수는 더하고 합의 차수는 큰 쪽을 따른다는 두 규칙을 구별한다.",
      why: "곱과 합의 차수를 정하는 규칙이 다르므로 식의 짜임을 먼저 읽고 규칙을 골라야 한다.",
      idle: {
        slots: [2, 3, 4],
        why: "옳지 않은 진술의 차수를 다른 틀린 수로 바꾸어도 그 진술은 여전히 옳지 않다.",
      },
      concepts: [4],
      pre: [EXP, SUMS],
      prompt:
        "두 다항식 $A$, $B$의 차수가 각각 $@$, $@$일 때, <보기>에서 항상 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $A^2B$의 차수는 $@$이다.\nㄴ. $AB+A$의 차수는 $@$이다.\nㄷ. $A^2-B^2$의 차수는 $@$이다.",
      args: [
        [3, 2, 8, 5, 2],
        [4, 1, 9, 9, 8],
        [2, 5, 20, 7, 10],
        [5, 3, 13, 8, 10],
        [3, 4, 10, 7, 1],
      ],
      make(a, b, u, v, w) {
        const real = [2 * a + b, a + b, 2 * Math.max(a, b)];
        const { answer, wrong } = boxed(
          [u === real[0], v === real[1], w === real[2]],
          [
            "거듭제곱의 차수를 잘못 셌다.",
            "합의 차수를 두 식의 차수의 합으로 보았다.",
            "제곱한 두 식의 차수가 다르다는 점을 살피지 않았다.",
          ],
        );
        const big = a > b ? "A" : "B";
        return {
          branch: `옳은 것 ${"영일이삼"[answer.split(", ").length]} 개`,
          slots: [a, b, u, v, w],
          answer,
          steps: [
            `곱의 차수는 각 식의 차수의 합이므로 $A^2B$의 차수는 $2\\times ${a}+${b}=${real[0]}$이다.`,
            `$AB$의 차수는 $${a}+${b}=${real[1]}$이고 $A$의 차수보다 높으므로 $AB+A$의 차수는 $${real[1]}$이다. $A^2$과 $B^2$의 차수는 각각 $${2 * a}$, $${2 * b}$로 서로 다르므로 $A^2-B^2$의 차수는 $${big}^2$의 차수인 $${real[2]}$이다.`,
            `따라서 옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check([a, b, u, v, w]) {
        const real = [1, -2, 3].map((k) => {
          const A = plus(scale(power(x, int(a)), k), n(5));
          const B = plus(scale(power(x, int(b)), k * k), minus(x, n(3)));
          return [
            product(A, A, B),
            plus(product(A, B), A),
            minus(product(A, A), product(B, B)),
          ].map((s) => degree(s));
        });
        const d = [0, 1, 2].map((i) =>
          only([...new Set(real.map((r) => r[i]))]),
        );
        const ok = [int(u), int(v), int(w)].map((t, i) => t === d[i]);
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "), ...d);
      },
    }),
    spec({
      key: "added-instead-of-multiplied",
      format: "단답형",
      difficulty: "응용",
      title: "곱해야 할 식을 더하거나 뺀 계산 바로잡기",
      ability: "reasoning",
      plan: "잘못한 계산에서 처음 다항식을 되찾은 뒤 곱한다.",
      why: "결과에서 처음 식을 되찾는 단계와 바른 곱셈을 하는 단계를 이어야 한다.",
      concepts: [1],
      pre: [EXPAND, "m2-01-07-c3"],
      prompt: [
        "다항식 $A$에 $@$을 곱해야 할 것을 잘못하여 더했더니 $@$이 되었다. 바르게 계산한 결과를 구하시오.",
        "다항식 $A$에 $@$을 곱해야 할 것을 잘못하여 뺐더니 $@$이 되었다. 바르게 계산한 결과를 구하시오.",
      ],
      args: [
        [0, "x-2", "x^2+3x-1"],
        [1, "x+3", "x^2-2x-4"],
        [0, "2x+1", "x^2+5x+4"],
        [1, "x-4", "2x^2+x+7"],
        [0, "3x-1", "-x^2+3x+2"],
      ],
      make(form, b, w) {
        const A = form ? p(w).plus(p(b)) : p(w).minus(p(b));
        const r = A.times(p(b));
        return {
          branch: form ? "잘못하여 뺌" : "잘못하여 더함",
          form,
          slots: [b, w],
          answer: `$${r.tex}$`,
          steps: [
            `잘못 계산한 식 $A${form ? "-" : "+"}(${b})=${w}$에서 $A=${A.tex}$이다.`,
            `바르게 계산하면 $(${A.tex})(${b})=${r.tex}$이다.`,
          ],
        };
      },
      check([b, w], form) {
        const A = plus(E(w), E(b), form ? 1 : -1);
        return res(product(A, E(b)), eq("A", A));
      },
    }),
    spec({
      key: "letters-before-substitution",
      format: "단답형",
      difficulty: "응용",
      title: "문자의 곱을 먼저 정리한 뒤 대입하기",
      ability: "problem_solving",
      plan: "문자로 된 곱을 먼저 전개하여 없어지는 항을 찾고 남은 곱만 계산한다.",
      why: "바로 대입하면 사차식이 여럿 나오므로 문자식을 먼저 전개하는 전략을 골라야 한다.",
      concepts: [1, 3],
      pre: [EXPAND, PUT],
      prompt:
        "두 다항식 $A=@$, $B=@$에 대하여 $(A+B)(A-B)-A(A-@B)$를 $x$에 대한 식으로 나타내시오.",
      args: [
        ["x^2+x", "x+2", 3],
        ["x^2-3", "2x-1", 1],
        ["2x^2+1", "x-3", 2],
        ["x^2+4x-1", "x+1", 1],
        ["x^2-x+5", "x-2", 4],
      ],
      make(a, b, k) {
        const [A, B] = [p(a), p(b)];
        const inner = A.times(k).minus(B);
        const r = B.times(inner);
        return {
          branch: k === 1 ? "배수가 없음" : "배수가 있음",
          slots: [a, b, k],
          answer: `$${r.tex}$`,
          steps: [
            `문자식을 전개하면 $(A+B)(A-B)-A(A-${k}B)=A^2-B^2-A^2+${k}AB=${k}AB-B^2$이고, $${k}AB-B^2=B(${k}A-B)$이다.`,
            `$${k}A-B=${inner.tex}$이므로 구하는 식은 $(${b})(${inner.tex})=${r.tex}$이다.`,
          ],
        };
      },
      check([a, b, k]) {
        const [A, B] = [E(a), E(b)];
        const r = minus(
          product(plus(A, B), minus(A, B)),
          product(A, minus(A, product(E(k), B))),
        );
        return res(r, minus(product(E(k), A), B));
      },
    }),
    spec({
      key: "only-ends-remain",
      format: "서술형",
      difficulty: "응용",
      title: "가운데 항이 모두 없어지는 곱",
      ability: "reasoning",
      plan: "없어진 두 항의 계수를 차례로 0으로 두어 상수를 하나씩 정한다.",
      why: "전개한 식의 꼴을 계수의 조건으로 바꾸고 앞에서 얻은 값을 다음 조건에 써야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m1-02-04-c6"],
      prompt:
        "$(@)(@+bx+c)$를 전개하였더니 $x^2$항과 $x$항이 모두 없었다. 상수 $b$, $c$의 값과 전개한 식을 구하고, 그 과정을 서술하시오.",
      args: [
        ["x+2", "x^2"],
        ["x-3", "x^2"],
        ["2x+1", "4x^2"],
        ["3x-2", "9x^2"],
        ["x+4", "x^2"],
      ],
      make(a, q) {
        const [m, k] = [p(a).at("x", 1).n, p(a).at("x", 0).n];
        const s = p(q).at("x", 2).n;
        const b = (-k * s) / m;
        const c = (-k * b) / m;
        const f = p(a).times(p(q).plus(X.times(b)).plus(c));
        const M = m === 1 ? "" : m;
        return {
          branch: k > 0 ? "상수항이 양수" : "상수항이 음수",
          slots: [a, q],
          answer: `$b=${b}$, $c=${c}$, $${f.tex}$`,
          steps: [
            `전개하여 차수별로 모으면 $${f.at("x", 3).times(X.pow(3)).tex}+(${M}b${sgn(k * s)})x^2+(${M}c${sgn(k).replace(/1$/, "")}b)x${sgn(k).replace(/1$/, "")}c$이다.`,
            [
              `$x^2$항이 없으므로 $${M}b${sgn(k * s)}=0$에서 $b=${b}$이다.`,
              `$x^2$의 계수를 $b$에 대한 식으로 나타내었다.`,
              `$x^2$항을 만드는 두 곱의 합이 $0$이라고 바로 놓아도 된다.`,
              `$x^2$항을 만드는 곱 하나를 빠뜨렸다.`,
            ],
            [
              `$x$항이 없으므로 $${M}c${sgn(k).replace(/1$/, "")}b=0$이고, $b=${b}$를 대입하면 $c=${c}$이다.`,
              `$x$의 계수를 $b$, $c$에 대한 식으로 나타내었다.`,
              `$x$항을 만드는 두 곱의 합이 $0$이라고 바로 놓아도 된다.`,
              `앞에서 구한 $b$의 부호를 바꾸어 대입하였다.`,
            ],
            [
              `남는 항은 $x^3$항과 상수항뿐이고 상수항은 $${k}\\times ${wrap(c)}=${k * c}$이므로 전개한 식은 $${f.tex}$이다.`,
              `상수항을 바르게 구하였다.`,
              `구한 $b$, $c$를 대입하여 처음부터 전개해도 된다.`,
              `상수항을 $c$로만 썼다.`,
            ],
            `따라서 $b=${b}$, $c=${c}$이고 전개한 식은 $${f.tex}$이다.`,
          ],
        };
      },
      check([a, q]) {
        const f = product(E(a), E(`${q}+bx+c`));
        const [b, c] = solve([coef(f, "x", 2), coef(f, "x", 1)], ["b", "c"]);
        const g = put(put(f, "b", rat(b)), "c", rat(c));
        return res(
          `$b=${b}$, $c=${c}$, $${val(coef(g, "x", 3))}x^3+(${val(coef(g, "x", 0))})$`,
          eq("b", b),
          eq("c", c),
          g,
        );
      },
    }),
    spec({
      key: "stretch-and-shrink",
      format: "서술형",
      difficulty: "응용",
      title: "가로를 늘이고 세로를 줄인 넓이의 변화",
      ability: "problem_solving",
      plan: "바뀐 뒤와 앞의 넓이의 차를 전개하여 문자가 없어짐을 보인다.",
      why: "길이의 변화를 식으로 옮기고 넓이의 차가 문자와 관계없다는 뜻을 해석해야 한다.",
      concepts: [1],
      pre: [EXPAND, "m2-01-07-c3"],
      prompt:
        "가로의 길이가 $@$, 세로의 길이가 $@$인 직사각형이 있다. 가로의 길이를 $@$만큼 늘이고 세로의 길이를 $@$만큼 줄이면 넓이가 어떻게 변하는지 구하고, 그 변화가 $x$의 값에 관계없음을 설명하시오. (단, $x>0$)",
      args: [
        ["x+4", "x+9", 2],
        ["x+7", "x+8", 3],
        ["x+3", "x+7", 4],
        ["x+2", "x+10", 5],
        ["x+6", "x+5", 1],
      ],
      make(a, b, k) {
        const [u, v] = [p(a).plus(k), p(b).minus(k)];
        const [before, after] = [p(a).times(p(b)), u.times(v)];
        const d = after.minus(before).n;
        const word = d > 0 ? "늘어난다" : d < 0 ? "줄어든다" : "";
        const say = d ? `$${Math.abs(d)}$만큼 ${word}.` : "변하지 않는다.";
        return {
          branch: d > 0 ? "늘어남" : d < 0 ? "줄어듦" : "그대로임",
          slots: [a, b, k, k],
          answer: say,
          steps: [
            `바뀐 직사각형의 가로의 길이는 $${u.tex}$, 세로의 길이는 $${v.tex}$이다.`,
            [
              `처음 넓이는 $(${a})(${b})=${before.tex}$이다.`,
              `처음 넓이를 두 일차식의 곱으로 나타내었다.`,
              `넓이를 네 조각으로 나누어 더해도 된다.`,
              `두 상수항의 곱만 더하고 $x$항을 빠뜨렸다.`,
            ],
            [
              `바뀐 넓이는 $(${u.tex})(${v.tex})=${after.tex}$이다.`,
              `바뀐 두 변의 길이를 바르게 나타내었다.`,
              `처음 넓이에 늘어난 부분을 더하고 줄어든 부분을 빼도 된다.`,
              `가로와 세로를 모두 늘인 것으로 보았다.`,
            ],
            [
              `바뀐 넓이에서 처음 넓이를 빼면 $${after.tex}-(${before.tex})=${d}$이다.`,
              `두 넓이의 차를 세웠다.`,
              `두 넓이의 $x^2$의 계수와 $x$의 계수가 각각 같음을 먼저 보여도 된다.`,
              `빼는 차례를 바꾸어 늘고 줄어드는 것을 반대로 해석하였다.`,
            ],
            `차에는 $x$가 없으므로 $x$의 값에 관계없이 넓이는 ${say}`,
          ],
        };
      },
      check([a, b, k, k2]) {
        need(k === k2);
        const before = product(E(a), E(b));
        const after = product(plus(E(a), E(k)), minus(E(b), E(k)));
        const d = int(minus(after, before));
        return res(
          d
            ? `$${Math.abs(d)}$만큼 ${d > 0 ? "늘어난다" : "줄어든다"}.`
            : "변하지 않는다.",
          before,
          after,
          d,
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "count-pairs-in-long-product",
      format: "객관식",
      difficulty: "심화하",
      title: "긴 두 식의 곱에서 계수를 세기",
      ability: "reasoning",
      plan: "지수의 합이 정해진 두 항의 쌍을 양 끝 범위까지 센다.",
      why: "전개할 수 없으므로 계수를 쌍의 개수로 바꾸고 두 지수의 범위가 만드는 경계를 살펴야 한다.",
      concepts: [1, 2],
      pre: [EXP, "m2-02-02-c1"],
      prompt: "$(@)(@)$를 전개한 식에서 $x^{@}$의 계수는?",
      args: [
        [12, 7, 5],
        [12, 7, 10],
        [15, 6, 17],
        [11, 8, 14],
        [14, 9, 12],
      ],
      make(a, b, k) {
        const lo = Math.max(0, k - b);
        const hi = Math.min(a, k);
        const r = hi - lo + 1;
        return {
          branch:
            k <= b
              ? "두 경계가 모두 닿지 않음"
              : k <= a
                ? "뒤의 식의 경계"
                : "두 식의 경계",
          slots: [run(a), run(b), k],
          answer: `$${r}$`,
          steps: [
            `앞의 식에서 $x^i$을, 뒤의 식에서 $x^j$를 골라 곱하면 $x^{i+j}$이고 계수는 $1$이다. 따라서 구하는 계수는 $i+j=${k}$인 순서쌍 $(i, j)$의 개수와 같다.`,
            `$i$는 $0$ 이상 $${a}$ 이하이고, $j=${k}-i$는 $0$ 이상 $${b}$ 이하이어야 한다. 두 조건을 함께 만족하는 $i$는 $${lo}$부터 $${hi}$까지의 정수이다.`,
            `그 개수는 $${hi}-${lo}+1=${r}$이므로 계수는 $${r}$이다.`,
          ],
          wrong: [
            [k + 1, "두 지수의 위쪽 범위를 생각하지 않았다."],
            [b + 1, "뒤의 식의 항의 개수만 셌다."],
            [a + 1, "앞의 식의 항의 개수만 셌다."],
            [r - 1, "양 끝의 수를 함께 세지 않았다."],
            [r + 1, "범위를 하나 넓게 잡았다."],
            ...near(r, "범위의 양 끝을 잘못 잡았다."),
          ],
        };
      },
      check([a, b, k]) {
        const c = Array<number>(60).fill(0);
        for (const i of range(0, runTop(a)))
          for (const j of range(0, runTop(b))) c[i + j]++;
        const r = c[int(k)];
        const lo = Math.max(0, int(k) - runTop(b));
        return res(r, r, lo, lo + r - 1, runTop(a), runTop(b));
      },
    }),
    spec({
      key: "outer-coefficients-to-middle",
      format: "객관식",
      difficulty: "심화하",
      title: "두 계수로 정한 상수와 가운데 계수",
      ability: "reasoning",
      plan: "삼차항과 일차항의 계수에서 두 상수를 거꾸로 구해 가운데 계수를 만든다.",
      why: "세 계수가 두 상수로 얽혀 있어 양쪽 계수에서 상수를 되찾은 뒤 가운데 계수의 세 곱을 모아야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m2-03-01-c5"],
      prompt:
        "$(x^2+ax@)(x^2+bx@)$를 전개한 식에서 $x^3$의 계수가 $@$, $x$의 계수가 $@$이다. 이 전개식에서 $x^2$의 계수는? (단, $a$, $b$는 상수이다.)",
      args: [
        [3, -2, 2, 5],
        [1, 4, 3, -1],
        [-5, 2, -4, 3],
        [2, 6, 1, 4],
        [-1, 3, 5, -2],
      ],
      make(c, d, a, b) {
        const [s, t] = [a + b, a * d + b * c];
        const r = c + d + a * b;
        const lin2 = P.v("a").times(d).plus(P.v("b").times(c)).tex;
        return {
          branch: a * b > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
          slots: [sgn(c), sgn(d), s, t],
          answer: `$${r}$`,
          steps: [
            `$x^3$의 계수는 $a+b=${s}$이고, $x$의 계수는 $${lin2}=${t}$이다. 두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
            `$x^2$의 계수는 $x^2$과 상수항의 곱 두 개와 $ax\\times bx$에서 나오므로 $${c}+${wrap(d)}+ab=${r}$이다.`,
          ],
          wrong: [
            [a * b, "상수항과 $x^2$의 곱을 더하지 않았다."],
            [c + d, "두 일차항의 곱을 빠뜨렸다."],
            [c * d + a * b, "두 상수항을 더하지 않고 곱했다."],
            [c + d - a * b, "두 일차항의 곱의 부호를 바꾸었다."],
            [c + d + a + b, "두 일차항의 계수를 곱하지 않고 더했다."],
            ...near(r, "연립방정식의 해를 잘못 구했다."),
          ],
        };
      },
      check([c, d, s, t]) {
        const f = product(E(`x^2+ax${c}`), E(`x^2+bx${d}`));
        const [a, b] = solve(
          [minus(coef(f, "x", 3), E(s)), minus(coef(f, "x", 1), E(t))],
          ["a", "b"],
        );
        const r = coef(put(put(f, "a", rat(a)), "b", rat(b)), "x", 2);
        return res(r, eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "degrees-from-two-products",
      format: "단답형",
      difficulty: "심화하",
      title: "두 곱의 차수로 정하는 합의 차수",
      ability: "reasoning",
      plan: "두 식의 차수를 미지수로 두어 풀고, 거듭제곱의 차수가 서로 다른지 확인한다.",
      why: "차수를 연립방정식으로 거꾸로 구한 뒤, 합에서 최고차항이 없어지지 않는지까지 확인해야 한다.",
      concepts: [4],
      pre: [EXP, "m2-03-01-c5"],
      prompt:
        "두 다항식 $A$, $B$에 대하여 $A^{@}B$의 차수는 $@$이고, $AB^{@}$의 차수는 $@$이다. $A^2+B^3$의 차수를 구하시오.",
      args: [
        [2, 5, 2, 1],
        [3, 2, 4, 2],
        [2, 3, 1, 4],
        [3, 2, 2, 3],
        [2, 4, 5, 2],
      ],
      make(i, j, da, db) {
        const [u, v] = [i * da + db, da + j * db];
        const [s, t] = [2 * da, 3 * db];
        if (s === t) throw Error("두 차수가 같습니다.");
        const r = Math.max(s, t);
        return {
          branch:
            s > t
              ? "앞의 거듭제곱의 차수가 높음"
              : "뒤의 거듭제곱의 차수가 높음",
          slots: [i, u, j, v],
          answer: `$${r}$`,
          steps: [
            `$A$, $B$의 차수를 각각 $m$, $n$이라 하면 곱의 차수는 차수의 합이므로 $${i}m+n=${u}$, $m+${j}n=${v}$이다. 이를 풀면 $m=${da}$, $n=${db}$이다.`,
            `$A^2$의 차수는 $2m=${s}$, $B^3$의 차수는 $3n=${t}$이다. 두 차수가 서로 다르므로 더할 때 최고차항이 없어지지 않는다. 따라서 $A^2+B^3$의 차수는 $${r}$이다.`,
          ],
        };
      },
      check([i, u, j, v]) {
        const [m, k] = solve(
          [minus(E(`${i}m+n`), E(u)), minus(E(`m+${j}n`), E(v))],
          ["m", "n"],
        );
        const [s, t] = [2 * int(rat(m)), 3 * int(rat(k))];
        need(s !== t);
        return res(
          Math.max(s, t),
          eq("m", m),
          eq("n", k),
          eq("2m", s),
          eq("3n", t),
        );
      },
    }),
    spec({
      key: "two-misread-factors",
      format: "단답형",
      difficulty: "심화하",
      title: "서로 다르게 잘못 본 두 전개에서 바른 식 찾기",
      ability: "problem_solving",
      plan: "두 사람이 각각 전개한 식을 세우고 얻은 계수로 상수를 정한다.",
      why: "잘못 본 부분이 서로 달라 조건마다 다른 식을 세워 바른 상수를 거꾸로 구해야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m2-03-01-c5"],
      prompt:
        "$(@x+a)(@x+b)$를 전개하는데, 수아는 $a$의 부호를 반대로 보아 $x$의 계수를 $@$로 얻었고, 민서는 $@x$를 $x$로 잘못 보아 $x$의 계수를 $@$로 얻었다. 주어진 식을 바르게 전개하시오. (단, $a$, $b$는 상수이다.)",
      args: [
        [2, 3, 1, 4],
        [3, 2, -2, 5],
        [2, 5, 3, -1],
        [4, 3, -1, -2],
        [3, 4, 2, 3],
      ],
      make(m, k, a, b) {
        const [u, v] = [m * b - k * a, m * b + a];
        const f = X.times(m).plus(a).times(X.times(k).plus(b));
        return {
          branch: a * b > 0 ? "두 상수의 부호가 같음" : "두 상수의 부호가 다름",
          slots: [m, k, u, k, v],
          answer: `$${f.tex}$`,
          steps: [
            `수아가 전개한 $(${m}x-a)(${k}x+b)$의 $x$의 계수는 $${m}b-${k}a=${u}$이고, 민서가 전개한 $(${m}x+a)(x+b)$의 $x$의 계수는 $${m}b+a=${v}$이다.`,
            `두 식을 변끼리 빼면 $${k + 1}a=${v - u}$이므로 $a=${a}$이고, 이를 대입하면 $b=${b}$이다.`,
            `따라서 바르게 전개하면 $(${m}x${sgn(a)})(${k}x${sgn(b)})=${f.tex}$이다.`,
          ],
        };
      },
      check([m, k, u, k2, v]) {
        need(k === k2);
        const f = product(E(`${m}x-a`), E(`${k}x+b`));
        const g = product(E(`${m}x+a`), E("x+b"));
        const [a, b] = solve(
          [minus(coef(f, "x", 1), E(u)), minus(coef(g, "x", 1), E(v))],
          ["a", "b"],
        );
        const r = product(plus(E(`${m}x`), rat(a)), plus(E(`${k}x`), rat(b)));
        return res(r, eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "natural-pairs-by-middle",
      format: "서술형",
      difficulty: "심화하",
      title: "가운데 계수가 정해진 자연수의 쌍",
      ability: "reasoning",
      plan: "가운데 계수에서 두 자연수의 곱을 얻고 약수의 쌍을 모두 조사한다.",
      why: "한 계수의 조건을 곱의 조건으로 바꾸고 크기 조건 아래에서 경우를 빠짐없이 나누어야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m1-01-02-c5"],
      prompt:
        "$a<b$인 두 자연수 $a$, $b$에 대하여 $(x^2+ax@)(x^2+bx@)$를 전개한 식에서 $x^2$의 계수가 $@$이다. 이 전개식의 $x^3$의 계수로 가능한 값을 모두 구하고, 빠진 경우가 없음을 설명하시오.",
      args: [
        [2, 3, 12],
        [-1, 4, 18],
        [5, 1, 16],
        [-3, -2, 20],
        [1, -6, 30],
      ],
      make(c, d, m) {
        const pairs: [number, number][] = [];
        for (let a = 1; a * a < m; a++) if (m % a === 0) pairs.push([a, m / a]);
        const sums = pairs.map(([a, b]) => a + b);
        const v = m + c + d;
        return {
          branch: `쌍이 ${"영일이삼사오"[pairs.length]} 개`,
          slots: [sgn(c), sgn(d), v],
          answer: list(sums),
          steps: [
            `$x^2$항은 $x^2$과 상수항의 곱 두 개와 $ax\\times bx$에서 나온다.`,
            [
              `$x^2$의 계수는 $ab${sgn(c)}${sgn(d)}$이므로 $ab${sgn(c + d)}=${v}$에서 $ab=${m}$이다.`,
              `$x^2$의 계수를 $a$, $b$에 대한 식으로 나타내었다.`,
              `전체를 전개하여 $x^2$항을 모아도 된다.`,
              `$ax$와 $bx$의 곱을 빠뜨렸다.`,
            ],
            [
              `곱이 $${m}$이고 $a<b$인 두 자연수의 순서쌍 $(a, b)$는 ${list(pairs.map((q) => pt(...q)))}이다.`,
              `조건에 맞는 순서쌍을 하나 이상 찾았다.`,
              `$a<b$이므로 $a^2<${m}$인 $a$만 차례로 넣어 보아도 된다.`,
              `$a=1$인 경우를 빠뜨렸다.`,
            ],
            [
              `$x^3$의 계수는 $a+b$이므로 가능한 값은 차례로 ${list(sums)}이다.`,
              `$x^3$의 계수가 $a+b$임을 밝혔다.`,
              `순서쌍마다 두 이차식을 직접 전개하여 확인해도 된다.`,
              `$x^3$의 계수를 $ab$로 보았다.`,
            ],
            `$${m}$의 약수 가운데 $a^2<${m}$인 것을 모두 조사하였으므로 빠진 경우는 없다.`,
          ],
        };
      },
      check([c, d, v]) {
        const f = product(E(`x^2+ax${c}`), E(`x^2+bx${d}`));
        const mid = coef(f, "x", 2);
        const good: number[] = [];
        for (const a of range(1, 60))
          for (const b of range(a + 1, 60))
            if (int(put(put(mid, "a", a), "b", b)) === int(v)) good.push(a + b);
        const m = int(v) - int(put(put(mid, "a", 0), "b", 0));
        return res(list(good), eq("ab", m), only([...new Set([m])]), good);
      },
    }),
    spec({
      key: "cross-equal-products",
      format: "서술형",
      difficulty: "심화하",
      title: "서로 다른 일차식을 곱해 같아지는 두 일차식",
      ability: "reasoning",
      plan: "두 일차식의 계수를 문자로 두고 곱의 계수를 차수마다 견준다.",
      why: "네 미지수를 계수의 관계로 줄이고 합의 조건으로 남은 하나를 정해야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m2-03-01-c5"],
      prompt:
        "두 일차식 $A$, $B$가 $(@)A=(@)B$를 만족하고 $A+B$의 상수항이 $@$이다. 두 일차식 $A$, $B$를 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 5, 3],
        [1, -4, 2],
        [-3, 4, 5],
        [6, -2, -1],
        [3, 7, -2],
      ],
      make(a, b, m) {
        const [A, B] = [X.plus(b).times(m), X.plus(a).times(m)];
        const c = m * (a + b);
        const s = (k: number, l: string) =>
          `${k < 0 ? "-" : "+"}${Math.abs(k)}${l}`;
        return {
          branch: m > 0 ? "계수가 양수" : "계수가 음수",
          slots: [X.plus(a).tex, X.plus(b).tex, c],
          answer: `$A=${A.tex}$, $B=${B.tex}$`,
          steps: [
            `$A=px+q$, $B=rx+s$라 하고 두 곱을 전개하여 견준다. 이때 $p$와 $r$는 $0$이 아니다.`,
            [
              `$px^2+(q${s(a, "p")})x${s(a, "q")}=rx^2+(s${s(b, "r")})x${s(b, "s")}$이므로 $x^2$의 계수에서 $r=p$이고, $x$의 계수에서 $q-s=${b - a}p$이다.`,
              `두 곱을 전개하고 한 차수의 계수를 바르게 견주었다.`,
              `$x=${-a}$를 대입하면 $B$의 값이 $0$이 됨을 이용해도 된다.`,
              `$A$와 $B$의 상수항이 같다고 놓았다.`,
            ],
            [
              `상수항에서 $${a}q=${b}s$이다. 여기에 $q=s${s(b - a, "p")}$를 대입하면 $${b - a}s=${a * (b - a)}p$이므로 $s=${a}p$, $q=${b}p$이다.`,
              `상수항의 식에 앞의 결과를 대입하였다.`,
              `$x=${-b}$를 대입하면 $A$의 값이 $0$이 됨을 이용해도 된다.`,
              `$q$와 $s$의 비를 반대로 놓았다.`,
            ],
            [
              `$A+B$의 상수항은 $q+s=${a + b}p=${c}$이므로 $p=${m}$이다.`,
              `상수항의 합을 $p$로 나타내었다.`,
              `$q$와 $s$를 먼저 구하여 $p$를 정해도 된다.`,
              `$A+B$의 상수항에서 $q$만 더하였다.`,
            ],
            `따라서 $A=${A.tex}$, $B=${B.tex}$이고, 두 곱은 모두 $${A.times(X.plus(a)).tex}$으로 같다.`,
          ],
        };
      },
      check([u, v, c]) {
        const f = minus(product(E(u), E("px+q")), product(E(v), E("rx+s")));
        const [P0, Q0, R0, S0] = solve(
          [...[0, 1, 2].map((e) => coef(f, "x", e)), minus(E("q+s"), E(c))],
          ["p", "q", "r", "s"],
        );
        const [a, b] = [E(u), E(v)].map((g) => int(coef(g, "x", 0)));
        need(P0.eq(R0));
        return res(
          `$A=${P0}x+(${Q0})$, $B=${R0}x+(${S0})$`,
          eq("q-s", product(n(b - a), E("p"))),
          [eq("s", product(n(a), E("p"))), eq("q", product(n(b), E("p")))],
          eq("p", P0),
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "four-linear-pair-sum",
      format: "객관식",
      difficulty: "심화중",
      title: "네 일차식의 곱에서 두 계수의 관계",
      ability: "problem_solving",
      plan: "상수항들의 합과 두 개씩 곱한 것의 합으로 계수를 읽어 미지수를 정한다.",
      why: "네 식을 모두 전개하지 않고 계수가 상수항들의 합과 곱의 합임을 찾아 두 조건을 이어야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m3-02-01-c6"],
      prompt:
        "$(@)(@)(@)(x+a)$를 전개한 식에서 $x^3$의 계수가 $@$일 때, $x^2$의 계수는? (단, $a$는 상수이다.)",
      args: [
        [1, 2, -4, 4],
        [2, -1, 5, -2],
        [-4, 2, 3, 6],
        [3, -2, -5, 1],
        [1, 4, 2, -7],
      ],
      make(u, v, w, a) {
        const s = u + v + w;
        const e2 = u * v + v * w + w * u;
        const r = e2 + a * s;
        return {
          branch: a > 0 ? "미지수가 양수" : "미지수가 음수",
          slots: [...[u, v, w].map((k) => X.plus(k).tex), s + a],
          answer: `$${r}$`,
          steps: [
            `$x^3$항은 세 식에서 $x$를, 남은 한 식에서 상수항을 골라 곱한 것이므로 $x^3$의 계수는 네 상수항의 합이다. $${u}+${wrap(v)}+${wrap(w)}+a=${s + a}$에서 $a=${a}$이다.`,
            `$x^2$항은 두 식에서 $x$를, 남은 두 식에서 상수항을 골라 곱한 것이다. 앞의 세 상수항에서 두 개를 고른 곱의 합은 $${u}\\times ${wrap(v)}+${wrap(v)}\\times ${wrap(w)}+${wrap(w)}\\times ${wrap(u)}=${e2}$이다.`,
            `$a$와 다른 한 상수항을 고른 곱의 합은 $a\\times ${wrap(s)}=${a * s}$이다. 따라서 $x^2$의 계수는 $${e2}+${wrap(a * s)}=${r}$이다.`,
          ],
          wrong: [
            [e2, "$a$가 든 곱을 빠뜨렸다."],
            [a * s, "$a$가 들지 않은 곱을 빠뜨렸다."],
            [e2 - a * s, "$a$의 부호를 반대로 구했다."],
            [e2 + a, "$a$를 다른 한 상수항과만 곱했다."],
            [u * v * w * a, "네 상수항을 모두 곱했다."],
            ...near(r, "두 개씩 곱한 것의 합을 잘못 계산했다."),
          ],
        };
      },
      check([u, v, w, s]) {
        const f = product(E(u), E(v), E(w), E("x+a"));
        const [a] = solve([minus(coef(f, "x", 3), E(s))], ["a"]);
        const first = coef(product(E(u), E(v), E(w)), "x", 1);
        return res(put(coef(f, "x", 2), "a", rat(a)), eq("a", a), first);
      },
    }),
    spec({
      key: "possible-degree-of-square-gap",
      format: "객관식",
      difficulty: "심화중",
      title: "제곱과 곱의 차가 정한 차수에서 가능한 차수",
      ability: "reasoning",
      plan: "두 곱의 차수를 견주어 같은 때와 다른 때로 나누고 같은 때의 가능한 차수를 살핀다.",
      why: "두 식의 차수가 같을 때 최고차항이 없어질 수 있어 경우를 셋으로 나누고 예가 있는지 확인해야 한다.",
      concepts: [4],
      pre: [EXP, "m2-01-07-c3"],
      prompt:
        "$0$이 아닌 다항식 $P$에 대하여 $P^2-x^{@}P$의 차수가 $@$이다. $P$의 차수로 가능한 모든 값의 합은? (단, $0$이 아닌 상수의 차수는 $0$으로 본다.)",
      args: [
        [2, 3],
        [3, 5],
        [4, 5],
        [3, 8],
        [2, 6],
      ],
      make(k, d) {
        const low = d - k; // 차수가 k보다 낮은 경우
        const hasLow = low >= 0 && low < k;
        const hasMid = d >= k && d <= 2 * k;
        const high = d / 2;
        const hasHigh = Number.isInteger(high) && high > k;
        const found = [
          ...(hasLow ? [low] : []),
          ...(hasMid ? [k] : []),
          ...(hasHigh ? [high] : []),
        ];
        const r = found.reduce((s, v) => s + v, 0);
        return {
          branch: hasHigh
            ? "제곱의 차수가 높은 경우만"
            : "차수가 같은 경우도 가능",
          slots: [k, d],
          answer: `$${r}$`,
          steps: [
            `$P$의 차수를 $n$이라 하면 $P^2$의 차수는 $2n$, $x^{${k}}P$의 차수는 $n+${k}$이다.`,
            `$n>${k}$이면 $P^2$의 차수가 더 높으므로 $2n=${d}$이어야 ${hasHigh ? `하고 $n=${high}$이다` : `하는데, 이를 만족하면서 $${k}$보다 큰 정수 $n$은 없다`}. $n<${k}$이면 $n+${k}=${d}$이어야 ${hasLow ? `하고 $n=${low}$이다` : `하는데, $n=${low}$은 $${k}$보다 작지 않으므로 맞지 않는다`}.`,
            hasMid
              ? `$n=${k}$이면 $P^2-x^{${k}}P=P(P-x^{${k}})$이다. $P=${X.pow(k).plus(X.pow(d - k)).tex}$로 잡으면 이 식의 차수는 $${k}+${d - k}=${d}$이므로 가능하다. 따라서 구하는 합은 $${found.join("+")}=${r}$이다.`
              : `$n=${k}$이면 차수는 $${2 * k}$ 이하이므로 $${d}$가 될 수 없다. 따라서 가능한 값은 $${r}$뿐이고, 구하는 합은 $${r}$이다.`,
          ],
          wrong: [
            [hasLow ? low : low + high, "차수가 같을 때를 잘못 다루었다."],
            [k, "차수가 같은 경우만 생각했다."],
            [high + (hasLow ? low : 0), "제곱의 차수만 견주었다."],
            [d, "주어진 차수를 그대로 썼다."],
            ...near(r, "경우마다의 차수를 잘못 구했다."),
          ].filter(([v]) => Number.isInteger(v)) as Wrong[],
        };
      },
      check([k, d]) {
        const [K, D] = [int(k), int(d)];
        const good = new Set<number>();
        for (const deg of range(0, 9))
          for (const lead of [1, 2])
            for (const low of range(-1, deg - 1)) {
              const P0 = plus(
                scale(power(x, deg), lead),
                low < 0 ? n(0) : power(x, low),
              );
              const s = minus(product(P0, P0), product(power(x, K), P0));
              if (s.size && degree(s) === D) good.add(deg);
            }
        return res(
          [...good].reduce((s, v) => s + v, 0),
          K,
          D,
          ...[...good].filter((v) => v !== K).map((v) => eq("n", v)),
          ...(good.has(K) ? [E(`x^${K}+x^${D - K}`)] : [2 * K]),
        );
      },
    }),
    spec({
      key: "integer-constants-no-square-term",
      format: "단답형",
      difficulty: "심화중",
      title: "전개한 식에서 거꾸로 찾는 정수 상수",
      ability: "reasoning",
      plan: "이차항이 없는 조건으로 문자를 줄이고 상수항의 약수를 모두 대입한다.",
      why: "세 계수의 식을 한 문자로 모은 뒤, 정수라는 조건으로 후보를 유한하게 만들어 남김없이 확인해야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m1-01-02-c5", PUT],
      prompt:
        "정수 $a$, $b$, $c$에 대하여 $(x+a)(x^2+bx+c)$를 전개한 식이 $@$이다. $a$, $b$, $c$의 값을 각각 구하시오.",
      args: [
        [2, 5],
        [-1, 3],
        [3, -1],
        [-2, 5],
        [1, 7],
      ],
      make(a, c) {
        // b=-a. x^3+(c-a^2)x+ac
        const q = a * c;
        const m = c - a * a;
        const f = P.coef([1, 0, m, q]);
        const size = Math.abs(q);
        const div = Array.from({ length: size }, (_, i) => i + 1).filter(
          (d) => size % d === 0,
        );
        return {
          branch: a > 0 ? "일차식의 상수항이 양수" : "일차식의 상수항이 음수",
          slots: [f.tex],
          answer: `$a=${a}$, $b=${-a}$, $c=${c}$`,
          steps: [
            `전개한 식의 $x^2$의 계수는 $a+b$이고 $x^2$항이 없으므로 $b=-a$이다. $x$의 계수는 $ab+c=c-a^2=${m}$, 상수항은 $ac=${q}$이다.`,
            `$c=a^2${sgn(m)}$를 $ac=${q}$에 대입하면 $a(a^2${sgn(m)})=${q}$이다. $a$는 $${q}$의 약수이므로 절댓값이 ${list(div)}인 정수만 조사하면 된다.`,
            `이 정수들을 모두 대입하면 등식이 성립하는 것은 $a=${a}$뿐이다. 따라서 $b=${-a}$, $c=${c}$이다.`,
          ],
        };
      },
      check([t]) {
        const f = E(t);
        const q = int(coef(f, "x", 0));
        const good = range(-Math.abs(q), Math.abs(q)).flatMap((a) => {
          if (!a || q % a) return [];
          const [b, c] = [int(coef(f, "x", 2)) - a, q / a];
          const g = product(plus(x, n(a)), E(`x^2+(${b})x+(${c})`));
          return same(f, g) ? [[a, b, c]] : [];
        });
        const [a, b, c] = only(good);
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$`,
          eq("a", a),
          eq("b", b),
          eq("c", c),
          eq("ac", q),
        );
      },
    }),
    spec({
      key: "lower-degree-by-relation",
      format: "단답형",
      difficulty: "심화중",
      title: "조건식으로 곱의 차수를 낮추기",
      ability: "problem_solving",
      plan: "이차항을 일차식으로 바꾸는 일을 인수와 곱에 거듭 적용한다.",
      why: "값을 구하지 않고 조건식을 차수를 낮추는 도구로 쓰며, 곱한 뒤 다시 나타나는 이차항까지 처리해야 한다.",
      concepts: [1, 3],
      pre: [PUT, VALUE, EXPAND],
      prompt:
        "$x^2=@$일 때, $(@)(@)$를 $x$에 대한 일차식으로 나타내시오. (단, $x^2$을 $@$로 바꾸는 방법으로 구한다.)",
      args: [
        ["x+1", "x^2+2x-1", "x^2-x+3"],
        ["2x+1", "x^2-x+2", "x^2+x-4"],
        ["-x+3", "x^2+3x-2", "x^2+2x+1"],
        ["3x-1", "x^2-2x+4", "x^2-x-1"],
        ["-2x+5", "x^2+x-1", "x^2+4x-3"],
      ],
      make(r, a, b) {
        const low = (f: P) =>
          f.minus(f.at("x", 2).times(X.pow(2))).plus(f.at("x", 2).times(p(r)));
        const [u, v] = [low(p(a)), low(p(b))];
        const w = u.times(v);
        const out = low(w);
        return {
          branch:
            p(r).at("x", 1).n > 0
              ? "바꿀 식의 계수가 양수"
              : "바꿀 식의 계수가 음수",
          slots: [r, a, b, r],
          answer: `$${out.tex}$`,
          steps: [
            `$x^2=${r}$를 각 인수에 대입하면 $${a}=${u.tex}$이고, $${b}=${v.tex}$이다.`,
            w.deg() === 2
              ? `두 일차식을 곱하면 $${u.par}${v.par.startsWith("(") ? v.par : `(${v.tex})`}=${w.tex}$이다. 다시 나타난 $x^2$에 $${r}$를 대입하면 $${out.tex}$이다.`
              : `두 식을 곱하면 $${w.tex}$이다.`,
          ],
        };
      },
      check([r, a, b, r2]) {
        need(r === r2);
        // 먼저 모두 전개한 뒤 높은 차수부터 낮춘다.
        let f = product(E(a), E(b));
        for (let d = degree(f); d >= 2; d = Math.min(d - 1, degree(f))) {
          const c = coef(f, "x", d);
          f = plus(
            minus(f, product(c, power(x, d))),
            product(c, power(x, d - 2), E(r)),
          );
        }
        need(degree(f) === 1);
        return res(f, f);
      },
    }),
    spec({
      key: "constant-positive-gap",
      format: "서술형",
      difficulty: "심화중",
      title: "두 곱의 차가 양의 상수가 되는 자연수의 쌍",
      ability: "reasoning",
      plan: "차에서 문자가 없어질 조건으로 합을 정하고 남은 상수의 부호로 쌍을 가른다.",
      why: "항상 일정하다는 조건과 양수라는 조건을 차례로 적용하고 가능한 쌍을 모두 견주어야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m2-02-01-c7"],
      prompt:
        "$a\\le b$인 두 자연수 $a$, $b$에 대하여 $(x+a)(x+b)-(@)(@)$의 값이 $x$의 값에 관계없이 일정한 양수이다. 순서쌍 $(a, b)$를 모두 구하고, 다른 순서쌍이 없는 이유를 설명하시오.",
      args: [
        [1, 7],
        [2, 7],
        [1, 6],
        [2, 9],
        [3, 9],
      ],
      make(c, d) {
        const s = c + d;
        const all: [number, number][] = [];
        for (let a = 1; a <= s - a; a++) all.push([a, s - a]);
        const good = all.filter(([a, b]) => a * b > c * d);
        return {
          branch: s % 2 ? "합이 홀수" : "합이 짝수",
          slots: [X.plus(c).tex, X.plus(d).tex],
          answer: list(good.map((q) => pt(...q))),
          steps: [
            `두 곱을 전개하여 빼면 $(a+b-${s})x+ab-${c * d}$이다.`,
            [
              `이 값이 $x$에 관계없이 일정하려면 $x$의 계수가 $0$이어야 하므로 $a+b=${s}$이다.`,
              `두 곱의 차에서 $x$의 계수를 바르게 구하였다.`,
              `$x=0$과 $x=1$을 대입한 두 값이 같다고 놓아도 된다.`,
              `$x$의 계수를 살피지 않고 상수항만 견주었다.`,
            ],
            [
              `일정한 값은 $ab-${c * d}$이고 이것이 양수이므로 $ab>${c * d}$이다.`,
              `남는 상수가 양수라는 부등식을 세웠다.`,
              `$a+b$가 일정할 때 두 수의 차가 작을수록 곱이 커짐을 이용해도 된다.`,
              `일정한 값이 $0$인 경우를 넣었다.`,
            ],
            [
              `합이 $${s}$이고 $a\\le b$인 순서쌍마다 $ab$의 값을 구하면 ${all.map(([a, b]) => `$${pt(a, b)}$일 때 $${a * b}$`).join(", ")}이다. 이 가운데 $${c * d}$보다 큰 것은 ${list(good.map((q) => pt(...q)))}이다.`,
              `합의 조건에 맞는 순서쌍을 하나 이상 조사하였다.`,
              `$a$를 하나로 정하고 $b=${s}-a$를 대입하여 부등식을 확인해도 된다.`,
              `$a$와 $b$가 같은 경우 또는 끝의 경우를 빠뜨렸다.`,
            ],
            `$x$의 계수의 조건에서 합이 정해지고 그 합을 가지는 순서쌍을 모두 조사하였으므로 다른 순서쌍은 없다.`,
          ],
        };
      },
      check([u, v]) {
        const good: [number, number][] = [];
        for (const a of range(1, 40))
          for (const b of range(a, 40)) {
            const g = minus(
              product(plus(x, n(a)), plus(x, n(b))),
              product(E(u), E(v)),
            );
            if (degree(g) === 0 && int(g) > 0) good.push([a, b]);
          }
        const base = product(E(u), E(v));
        const [s, m] = [int(coef(base, "x", 1)), int(coef(base, "x", 0))];
        return res(list(good.map((q) => pt(...q))), eq("a+b", s), m, [
          m,
          ...good.map(([a, b]) => a * b),
        ]);
      },
    }),
    spec({
      key: "mirrored-coefficients",
      format: "서술형",
      difficulty: "심화중",
      title: "양 끝의 계수가 같은 두 이차식의 곱",
      ability: "reasoning",
      plan: "문자로 전개하여 삼차항과 일차항의 계수가 같음을 보이고 두 정수를 정한다.",
      why: "일반적인 성질을 문자로 증명한 뒤 합과 곱의 조건을 만족하는 정수를 남김없이 찾아야 한다.",
      concepts: [1, 2, 3],
      pre: [EXPAND, "m3-03-01-c4"],
      prompt:
        "상수 $a$, $b$에 대하여 $(x^2+ax+1)(x^2+bx+1)$을 전개한 식에서 $x^3$의 계수와 $x$의 계수가 항상 같음을 설명하시오. 또 이 식이 $@$이 되는 정수 $a$, $b$를 구하시오. (단, $a<b$)",
      args: [
        [1, 3],
        [-2, 5],
        [-4, -1],
        [-3, 6],
        [2, 5],
      ],
      make(a, b) {
        const f = P.coef([1, a, 1]).times(P.coef([1, b, 1]));
        const [s, m] = [a + b, a * b];
        return {
          branch: m < 0 ? "두 수의 부호가 다름" : "두 수의 부호가 같음",
          slots: [f.tex],
          answer: `$a=${a}$, $b=${b}$`,
          steps: [
            `두 식을 전개하면 $x^4+(a+b)x^3+(ab+2)x^2+(a+b)x+1$이다.`,
            [
              `$x^3$의 계수는 $x^2\\times bx$와 $ax\\times x^2$에서 나온 $a+b$이고, $x$의 계수는 $ax\\times 1$과 $1\\times bx$에서 나온 $a+b$이다. 따라서 두 계수는 $a$, $b$의 값에 관계없이 같다.`,
              `두 계수 가운데 하나를 $a$, $b$로 나타내었다.`,
              `두 이차식의 계수를 거꾸로 써도 같은 식이므로 곱의 계수도 거꾸로 써서 같다고 설명해도 된다.`,
              `한 예에서만 확인하고 항상 같다고 하였다.`,
            ],
            [
              `주어진 식과 계수를 견주면 $a+b=${s}$, $ab+2=${m + 2}$이므로 $ab=${m}$이다.`,
              `두 계수 가운데 하나를 바르게 견주었다.`,
              `$b=${s}-a$를 대입하여 한 문자의 식으로 나타내도 된다.`,
              `$x^2$의 계수를 $ab$로 보았다.`,
            ],
            [
              `$b=${s}-a$를 $ab=${m}$에 대입하여 정리하면 $a^2${sgn(-s).replace(/1$/, "")}${s ? "a" : ""}${sgn(m)}=0$, 곧 $(a${sgn(-a)})(a${sgn(-b)})=0$이다. $a<b$이므로 $a=${a}$, $b=${b}$이다.`,
              `합과 곱의 조건을 한 문자의 식으로 나타내었다.`,
              `곱이 $${m}$인 정수의 쌍을 모두 적고 합이 $${s}$인 것을 골라도 된다.`,
              `$a<b$라는 조건을 쓰지 않고 두 경우를 모두 답하였다.`,
            ],
            `이 값을 대입하여 전개하면 $${f.tex}$이 되므로 조건에 맞는다.`,
          ],
        };
      },
      check([t]) {
        const f = E(t);
        const good: number[][] = [];
        for (const a of range(-25, 25))
          for (const b of range(a + 1, 25))
            if (same(f, product(E(`x^2+(${a})x+1`), E(`x^2+(${b})x+1`))))
              good.push([a, b]);
        const [a, b] = only(good);
        const g = product(E("x^2+ax+1"), E("x^2+bx+1"));
        need(same(coef(g, "x", 3), coef(g, "x", 1)));
        return res(
          `$a=${a}$, $b=${b}$`,
          coef(g, "x", 3),
          [eq("a+b", a + b), eq("ab", a * b)],
          [eq("a", a), eq("b", b)],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "plateau-of-coefficients",
      format: "객관식",
      difficulty: "심화상",
      title: "가장 큰 계수와 그 개수로 되찾는 두 식",
      ability: "reasoning",
      plan: "계수가 늘다가 일정하고 다시 줄어드는 모양을 밝혀 두 식의 차수를 되찾는다.",
      why: "차수를 모르는 채로 계수 전체의 모양을 먼저 밝혀야 하고, 가장 큰 계수와 그 개수를 차수의 조건으로 옮겨야 한다.",
      concepts: [1, 2],
      pre: [EXP, VALUE, "m2-02-02-c1"],
      prompt:
        "$m<n$인 두 자연수 $m$, $n$에 대하여 두 다항식 $A=1+x+x^2+\\cdots+x^m$, $B=1+x+x^2+\\cdots+x^n$의 곱 $AB$를 전개하였다. 전개한 식의 계수 가운데 가장 큰 값은 $@$이고, 계수가 이 값인 항은 모두 $@$개이다. 전개한 식의 모든 계수의 합은? (단, 상수항도 계수로 본다.)",
      args: [
        [4, 3],
        [5, 4],
        [3, 7],
        [6, 2],
        [7, 5],
      ],
      make(M, N) {
        const [m, k] = [M - 1, M + N - 2];
        const r = M * (k + 1);
        return {
          branch: N > M ? "일정한 구간이 긺" : "일정한 구간이 짧음",
          slots: [M, N],
          answer: `$${r}$`,
          steps: [
            `$x^k$의 계수는 $0\\le i\\le m$, $0\\le k-i\\le n$을 만족하는 정수 $i$의 개수이다. $i$는 $m+1$개의 값만 가질 수 있으므로 계수는 $m+1$보다 클 수 없다.`,
            `계수가 $m+1$이 되려면 $i=0$과 $i=m$이 모두 가능해야 하므로 $m\\le k\\le n$이어야 한다. 거꾸로 $m\\le k\\le n$이면 $0$부터 $m$까지의 모든 $i$가 가능하다. 따라서 계수가 가장 큰 항은 $n-m+1$개이다.`,
            `$m+1=${M}$에서 $m=${m}$이고, $n-m+1=${N}$에서 $n=${k}$이다. 모든 계수의 합은 $x=1$을 대입한 값이므로 $(m+1)(n+1)=${M}\\times ${k + 1}=${r}$이다.`,
          ],
          wrong: [
            [M * N, "가장 큰 계수가 아닌 항을 더하지 않았다."],
            [m * k, "항의 개수 대신 차수를 곱했다."],
            [M + k + 1, "두 식에 $1$을 대입한 값을 곱하지 않고 더했다."],
            [M * (k + 2), "계수가 가장 큰 항의 개수를 $n-m$으로 보았다."],
            [(M + 1) * (k + 2), "가장 큰 계수를 $m$으로 보았다."],
            ...near(r, "두 차수를 잘못 구했다."),
          ],
        };
      },
      check([M, N]) {
        // 두 차수를 모두 넣어 계수를 직접 세고 조건에 맞는 한 쌍을 찾는다.
        const good: number[][] = [];
        for (const m of range(1, 25))
          for (const k of range(m + 1, 25)) {
            const c = Array<number>(m + k + 1).fill(0);
            for (const i of range(0, m))
              for (const j of range(0, k)) c[i + j]++;
            const top = Math.max(...c);
            if (top === int(M) && c.filter((v) => v === top).length === int(N))
              good.push([m, k, c.reduce((s, v) => s + v, 0)]);
          }
        const [m, k, r] = only(good);
        return res(r, eq("m", m), eq("n", k));
      },
    }),
    spec({
      key: "prime-coefficient-total",
      format: "객관식",
      difficulty: "심화상",
      title: "계수의 합이 소수인 곱의 분해",
      ability: "reasoning",
      plan: "문자에 1을 대입한 값이 소수임을 이용하여 한 인수가 거듭제곱 하나뿐임을 밝힌다.",
      why: "인수분해를 직접 시도하지 않고 계수의 합이 소수라는 낯선 성질에서 한 인수의 꼴을 이끌어 내야 한다.",
      concepts: [1, 3],
      pre: [VALUE, "m1-01-01-c1", EXP],
      prompt:
        "계수와 상수항이 모두 음이 아닌 정수인 두 다항식 $A$, $B$에 대하여 $AB=@$일 때, 가능한 순서쌍 $(A, B)$의 개수는?",
      args: [
        ["2x^5+3x^3"],
        ["4x^3+x^2+2x"],
        ["x^4+x^2"],
        ["7x^2+4x+2"],
        ["3x^6+5x^5+3x^4"],
      ],
      make(t) {
        const f = p(t);
        const s = f.put("x", 1).n;
        const low = [0, 1, 2, 3, 4, 5].find((e) => !f.at("x", e).zero)!;
        const r = 2 * (low + 1);
        const pw = (e: number) => X.pow(e).tex;
        return {
          branch: low ? "문자를 인수로 가짐" : "문자를 인수로 가지지 않음",
          slots: [t],
          answer: `$${r}$`,
          steps: [
            `$x=1$일 때의 $A$, $B$의 값을 각각 $m$, $n$이라 하면 $m$, $n$은 음이 아닌 정수이고 $mn=${s}$이다. $${s}$은 소수이므로 $m$과 $n$ 가운데 하나는 $1$이다.`,
            `계수가 모두 음이 아닌 정수이고 그 합이 $1$인 다항식은 $x$의 거듭제곱 하나 또는 상수 $1$이다. $AB$의 가장 낮은 차수의 항은 $${low}$차이므로 이 인수로 가능한 것은 ${low ? `${list(Array.from({ length: low + 1 }, (_, e) => pw(e)))}의 $${low + 1}$가지` : "$1$의 한 가지"}이고, 이 인수를 정하면 다른 인수도 하나로 정해진다.`,
            `이 인수가 $A$인 경우와 $B$인 경우가 있고 두 경우는 겹치지 않으므로 순서쌍의 개수는 $2\\times ${low + 1}=${r}$이다.`,
          ],
          wrong: [
            [low + 1, "두 인수의 순서를 구별하지 않았다."],
            [2 * low, "상수 $1$이 인수인 경우를 빠뜨렸다."],
            [2, "$x$의 거듭제곱이 인수인 경우를 생각하지 않았다."],
            [2 * (f.deg() + 1), "가장 높은 차수까지 나눌 수 있다고 보았다."],
            [r + 2, "나눌 수 없는 거듭제곱까지 셌다."],
            ...near(r, "거듭제곱의 개수를 잘못 셌다."),
          ],
        };
      },
      check([t]) {
        const f = E(t);
        const s = int(put(f, "x", 1));
        need(s > 1 && range(2, s - 1).every((d) => s % d));
        // 한쪽의 계수의 합이 1이면 그 식은 x의 거듭제곱이다. 나누어지는 거듭제곱을 센다.
        const ways = range(0, degree(f)).filter((k) =>
          range(0, k - 1).every((e) => !coef(f, "x", e).size),
        );
        return res(2 * ways.length, eq("mn", s), 2 * ways.length);
      },
    }),
    spec({
      key: "sparse-exponents-recover",
      format: "단답형",
      difficulty: "심화상",
      title: "지수가 겹치지 않는 네 인수의 상수 되찾기",
      ability: "problem_solving",
      plan: "각 지수가 네 인수의 지수의 합으로 한 가지로만 나타남을 이용한다.",
      why: "전개식의 항마다 한 가지 곱만 대응한다는 구조를 찾고, 이웃한 곱의 공약수로 자연수를 정해야 한다.",
      concepts: [1, 2],
      pre: [EXP, "m1-01-02-c1"],
      prompt:
        "$1$보다 큰 네 자연수 $a$, $b$, $c$, $d$에 대하여 $(1+ax)(1+bx^2)(1+cx^4)(1+dx^8)$을 전개한 식에서 $x^3$의 계수가 $@$, $x^6$의 계수가 $@$, $x^{12}$의 계수가 $@$이다. $x^{13}$의 계수를 구하시오.",
      args: [
        [2, 3, 5, 7],
        [4, 5, 3, 2],
        [6, 7, 2, 5],
        [3, 2, 7, 4],
        [5, 3, 2, 9],
      ],
      make(a, b, c, d) {
        const [u, v, w] = [a * b, b * c, c * d];
        const r = a * c * d;
        const divs = (m: number, k: number) =>
          Array.from({ length: m }, (_, i) => i + 1).filter(
            (e) => e > 1 && m % e === 0 && k % e === 0,
          );
        const common = divs(u, v);
        const left = common.filter(
          (e) => u / e > 1 && v / e > 1 && w % (v / e) === 0 && w / (v / e) > 1,
        );
        if (left.length !== 1) throw Error("자연수가 하나로 정해지지 않음");
        return {
          branch:
            r > (u * w) / b
              ? "큰 계수"
              : a < c
                ? "첫 상수가 작음"
                : "첫 상수가 큼",
          slots: [u, v, w],
          answer: `$${r}$`,
          steps: [
            `$1$, $2$, $4$, $8$에서 서로 다른 수를 골라 더해 만든 합은 모두 다르다. 따라서 전개식의 각 항은 한 가지 곱에서만 나온다. $3=1+2$, $6=2+4$, $12=4+8$이므로 $ab=${u}$, $bc=${v}$, $cd=${w}$이다.`,
            `$b$는 $${u}$과 $${v}$의 공약수이고 $1$보다 크므로 $b$로 가능한 수는 ${list(common)}이다. $a$, $c$, $d$도 $1$보다 큰 자연수이어야 하므로 $b=${b}$이고, $a=${a}$, $c=${c}$, $d=${d}$이다.`,
            `$13=1+4+8$이므로 $x^{13}$의 계수는 $acd=${a}\\times ${c}\\times ${d}=${r}$이다.`,
          ],
        };
      },
      check([u, v, w]) {
        const [U, V, W] = [u, v, w].map(int);
        const good = range(2, U).flatMap((a) => {
          if (U % a) return [];
          const b = U / a;
          const c = V / b;
          const d = W / c;
          return [b, c, d].every((t) => Number.isInteger(t) && t > 1)
            ? [[a, b, c, d]]
            : [];
        });
        const [a, b, c, d] = only(good);
        const f = product(
          E(`1+${a}x`),
          E(`1+${b}x^2`),
          E(`1+${c}x^4`),
          E(`1+${d}x^8`),
        );
        need(
          int(coef(f, "x", 3)) === U &&
            int(coef(f, "x", 6)) === V &&
            int(coef(f, "x", 12)) === W,
        );
        return res(
          coef(f, "x", 13),
          eq("a", a),
          eq("b", b),
          eq("c", c),
          eq("d", d),
          eq("ab", U),
          eq("bc", V),
          eq("cd", W),
        );
      },
    }),
    spec({
      key: "square-with-unknown-coefficients",
      format: "단답형",
      difficulty: "심화상",
      title: "어떤 다항식의 제곱이 되는 모든 경우",
      ability: "reasoning",
      plan: "제곱하기 전의 이차식을 문자로 두고 상수항의 두 부호를 모두 따진다.",
      why: "제곱하기 전의 식을 스스로 세우고, 상수항의 부호에 따라 갈라지는 두 경우를 모두 찾아야 한다.",
      concepts: [1, 2],
      pre: ["m3-02-01-c3", "m3-01-01-c1", PUT],
      prompt:
        "다항식 $x^4+ax^3+bx^2@x@$가 어떤 다항식의 제곱이 되도록 하는 상수 $a$, $b$에 대하여 $a+b$의 값을 모두 구하시오.",
      args: [
        [2, 3],
        [-3, 2],
        [1, 5],
        [-4, 1],
        [-1, 4],
      ],
      make(m, q) {
        // (x^2+mx+q)^2 과 (x^2-mx-q)^2 의 일차항과 상수항이 같다.
        const one = [2 * m, m * m + 2 * q];
        const two = [-2 * m, m * m - 2 * q];
        const sums = [one[0] + one[1], two[0] + two[1]];
        if (sums[0] === sums[1]) throw Error("두 값이 같음");
        return {
          branch: m > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
          slots: [sgn(2 * m * q), sgn(q * q)],
          answer: `$${sums[0]}$ 또는 $${sums[1]}$`,
          steps: [
            `제곱하여 사차식이 되는 식은 이차식이고, 부호를 모두 바꾸어도 제곱은 같으므로 $x^2$의 계수를 $1$로 하여 $x^2+px+q$로 둘 수 있다. 전개하면 $x^4+2px^3+(p^2+2q)x^2+2pqx+q^2$이다.`,
            `계수를 견주면 $q^2=${q * q}$, $2pq=${2 * m * q}$이다. $q=${q}$이면 $p=${m}$이고, $q=${-q}$이면 $p=${-m}$이다.`,
            `$a=2p$, $b=p^2+2q$이므로 첫째 경우에는 $a=${one[0]}$, $b=${one[1]}$이고 둘째 경우에는 $a=${two[0]}$, $b=${two[1]}$이다. 따라서 $a+b$의 값은 $${sums[0]}$ 또는 $${sums[1]}$이다.`,
          ],
        };
      },
      check([l, c]) {
        const [L, C] = [int(l), int(c)];
        const good = range(-20, 20).flatMap((q) =>
          range(-20, 20).flatMap((m) => {
            const f = power(E(`x^2+(${m})x+(${q})`), 2);
            return int(coef(f, "x", 0)) === C && int(coef(f, "x", 1)) === L
              ? [[m, q, int(coef(f, "x", 3)), int(coef(f, "x", 2))]]
              : [];
          }),
        );
        need(good.length === 2);
        return res(
          good.map((g) => `$${g[2] + g[3]}$`).join(" 또는 "),
          eq("q^2", C),
          eq("2pq", L),
          ...good.flatMap((g) => [eq("p", g[0]), eq("a", g[2]), eq("b", g[3])]),
        );
      },
    }),
    spec({
      key: "mirror-criterion",
      format: "서술형",
      difficulty: "심화상",
      title: "곱의 계수가 앞뒤로 같기 위한 조건",
      ability: "reasoning",
      plan: "곱을 문자로 전개하여 얻은 조건이 필요하고 또 그것으로 충분함을 차례로 보인다.",
      why: "성질을 스스로 식으로 옮기고 양쪽 방향을 모두 증명한 뒤 남은 조건으로 식을 하나로 정해야 한다.",
      concepts: [1, 2, 3],
      pre: [EXPAND, VALUE],
      prompt:
        "이차식 $Q=ax^2+bx+c$에 대하여 $(@)Q$를 전개한 식의 계수를 높은 차수부터 쓴 것과 낮은 차수부터 쓴 것이 같다고 한다. 이렇게 되기 위한 $a$, $b$, $c$의 조건을 구하고, 그 조건에서는 언제나 이렇게 됨을 설명하시오. 또 전개한 식의 최고차항의 계수가 $@$이고 $x=1$일 때의 값이 $@$인 $Q$를 구하시오.",
      args: [
        [3, 2, 5],
        [-4, 1, -4],
        [4, 3, -2],
        [2, -1, 6],
        [-3, 2, -7],
      ],
      make(k, a, b) {
        const M = P.coef([1, k, 1]);
        const Q = P.coef([a, b, a]);
        const f = M.times(Q);
        const at = f.put("x", 1).n;
        const s = 2 + k;
        const K = (l: string) =>
          `${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${l}`;
        return {
          branch: s > 0 ? "대입한 값이 양수" : "대입한 값이 음수",
          slots: [M.tex, a, at],
          answer: `$a=c$, $Q=${Q.tex}$`,
          steps: [
            `곱을 전개하면 $ax^4+(b${K("a")})x^3+(a+c${K("b")})x^2+(b${K("c")})x+c$이다.`,
            [
              `계수를 앞뒤로 쓴 것이 같으려면 $x^4$의 계수와 상수항이 같아야 하므로 $a=c$이어야 한다.`,
              `곱의 $x^4$의 계수와 상수항을 구하였다.`,
              `$x^3$의 계수와 $x$의 계수를 견주어 같은 조건을 얻어도 된다.`,
              `$a$와 $b$가 같아야 한다고 하였다.`,
            ],
            [
              `거꾸로 $a=c$이면 $x^4$의 계수와 상수항이 같고, $x^3$의 계수 $b${K("a")}$와 $x$의 계수 $b${K("c")}$도 같다. $x^2$의 계수는 가운데에 있으므로 언제나 조건에 맞는다.`,
              `얻은 조건에서 $x^3$의 계수와 $x$의 계수를 견주었다.`,
              `$c$에 $a$를 대입하여 전개한 식을 직접 써도 된다.`,
              `필요한 조건만 구하고 그 조건으로 충분한지 확인하지 않았다.`,
            ],
            [
              `최고차항의 계수가 $${a}$이므로 $a=${a}$, $c=${a}$이다. $x=1$을 대입하면 $${s}(a+b+c)=${at}$이므로 $a+b+c=${at / s}$이고 $b=${b}$이다.`,
              `최고차항의 계수에서 $a$, $c$의 값을 구하였다.`,
              `전개한 식의 모든 계수의 합이 $${at}$임을 이용해도 된다.`,
              `$x=1$을 대입할 때 $${M.tex}$의 값을 곱하지 않았다.`,
            ],
            `따라서 조건은 $a=c$이고, 구하는 식은 $Q=${Q.tex}$이다.`,
          ],
        };
      },
      check([m, a, at]) {
        const f = product(E(m), E("ax^2+bx+c"));
        const gaps = [
          minus(coef(f, "x", 4), coef(f, "x", 0)),
          minus(coef(f, "x", 3), coef(f, "x", 1)),
        ];
        need(gaps.every((g) => !put(g, "c", E("a")).size) && gaps[0].size > 0);
        const [A, B, C] = solve(
          [gaps[0], minus(coef(f, "x", 4), E(a)), minus(put(f, "x", 1), E(at))],
          ["a", "b", "c"],
        );
        return res(
          `$a=c$, $Q=${A}x^2+(${B})x+(${C})$`,
          eq("a", E("c")),
          [coef(f, "x", 3), coef(f, "x", 1)],
          [eq("a", A), eq("c", C), eq("b", B)],
        );
      },
    }),
    spec({
      key: "constant-equals-linear-plus",
      format: "서술형",
      difficulty: "심화상",
      title: "두 계수의 관계를 만족하는 모든 정수의 쌍",
      ability: "reasoning",
      plan: "합과 곱이 섞인 등식을 두 정수의 곱으로 고쳐 약수의 경우를 모두 조사한다.",
      why: "등식의 양변에 같은 수를 더해 곱의 꼴로 만드는 발상이 필요하고 음의 약수까지 남김없이 다루어야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, "m1-01-02-c5", "m1-02-04-c6"],
      prompt:
        "$a\\le b$인 두 정수 $a$, $b$에 대하여 $(x+a)(x+b)$를 전개한 식의 상수항이 $x$의 계수보다 $@$만큼 크다. 순서쌍 $(a, b)$를 모두 구하고, 다른 순서쌍이 없음을 설명하시오.",
      args: [[1], [2], [3], [5], [7]],
      make(k) {
        const m = k + 1;
        const div: [number, number][] = [];
        for (let u = 1; u * u <= m; u++)
          if (m % u === 0) div.push([u, m / u], [-m / u, -u]);
        const good = div.map(([u, v]) => [u + 1, v + 1] as const);
        const square = Number.isInteger(Math.sqrt(m));
        return {
          branch: square ? "두 수가 같은 쌍이 있음" : "두 수가 서로 다름",
          slots: [k],
          answer: list(good.map((q) => pt(...q))),
          steps: [
            `전개한 식은 $x^2+(a+b)x+ab$이다.`,
            [
              `상수항이 $x$의 계수보다 $${k}$만큼 크므로 $ab=a+b+${k}$, 곧 $ab-a-b=${k}$이다.`,
              `상수항과 $x$의 계수를 $a$, $b$로 나타내었다.`,
              `$b$에 대하여 정리하여 $(a-1)b=a+${k}$로 써도 된다.`,
              `크다는 관계를 반대로 놓았다.`,
            ],
            [
              `양변에 $1$을 더하면 $ab-a-b+1=(a-1)(b-1)$이므로 $(a-1)(b-1)=${m}$이다.`,
              `양변에 같은 수를 더해 곱의 꼴을 만들려고 하였다.`,
              `$a-1$과 $b-1$을 새 문자로 두고 정리해도 된다.`,
              `좌변에만 $1$을 더하였다.`,
            ],
            [
              `$a-1\\le b-1$이고 두 정수의 곱이 $${m}$이므로 순서쌍 $(a-1, b-1)$은 ${list(div.map((q) => pt(...q)))}이다. 따라서 $(a, b)$는 ${list(good.map((q) => pt(...q)))}이다.`,
              `양의 약수로 이루어진 경우를 바르게 찾았다.`,
              `$a-1$에 $${m}$의 약수를 차례로 넣어 $b-1$을 구해도 된다.`,
              `두 수가 모두 음수인 경우를 빠뜨렸다.`,
            ],
            `곱이 $${m}$인 두 정수는 부호가 같으므로 양의 약수와 음의 약수를 모두 조사하면 충분하다. 그러므로 다른 순서쌍은 없다.`,
          ],
        };
      },
      check([k]) {
        const good: number[][] = [];
        for (const a of range(-40, 40))
          for (const b of range(a, 40)) {
            const f = product(plus(x, n(a)), plus(x, n(b)));
            if (int(coef(f, "x", 0)) - int(coef(f, "x", 1)) === int(k))
              good.push([a, b]);
          }
        const m = int(k) + 1;
        return res(
          list(good.map((q) => pt(...q))),
          eq("ab-a-b", int(k)),
          eq("(a-1)(b-1)", m),
          m,
        );
      },
    }),
  ],
};
