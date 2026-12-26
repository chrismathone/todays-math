import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import { E } from "../../check";
import { read, rational, tex } from "./kit";
type A = [i: number, k: number];
const branches = ["분모를 두 문자의 곱으로", "두 문자의 합을 분모와 약분"];
const common = "세 실수 $a$, $b$, $c$에 대하여 $abc\\ne0$, $a+b+c=0$";
const request = "일 때, 다음 식의 값을 구하시오.\n\n";
const prompts = [
  common +
    request +
    "$\\dfrac{a^2}{a^2-b^2-c^2}+\\dfrac{b^2}{b^2-c^2-a^2}+\\dfrac{c^2}{c^2-a^2-b^2}$",
  common +
    "이고 $a^2+b^2+c^2=@$" +
    request +
    "$\\dfrac{ab(a+b)}{c}+\\dfrac{bc(b+c)}{a}+\\dfrac{ca(c+a)}{b}$",
];
export const zeroTriple = spec<A>({
  key: "rational-sum-from-zero-triple",
  title: "합이 영인 세 수와 순환하는 유리식",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "두 수의 합을 나머지 한 수로 나타내고 분모를 정리한 뒤 대칭적인 세 항을 합친다.",
  why: "두 제곱의 합에서 다른 제곱을 뺀 식과 세 문자의 곱 또는 세 곱의 합을 연결한다.",
  concepts: [4],
  pre: [],
  bundle: "관계식",
  prompt: prompts,
  args: [],
  more: {
    domain:
      "영이 아닌 세 실수의 합은 영이며 주어진 제곱의 합을 만족하는 실수의 순서쌍을 실제로 만든다.",
    when: "분모 부호나 교차항 계수, 세제곱의 합을 영으로 두는 값을 대조한다.",
    branch: branches.join(" / "),
    load: "세 분수의 정리와 곱셈 공식",
    each: (): A[] => [
      [0, 0],
      [1, 10],
    ],
    test: (i, k) => (i && (k % 2 || k < 10) ? "조건" : ""),
    same: (i, k) => ["영합:" + i + ":" + k],
    twin: (...g) => g.join("|"),
    count: 2,
    drop: (i, k) => (i ? tex(-k / 2) : rational(-3, 2)),
  },
  make(i, k) {
    return {
      form: i,
      branch: branches[i]!,
      slots: i ? [k] : [],
      answer: i ? tex(k / 2) : rational(3, 2),
      steps: i
        ? [
            "$a+b=-c$, $b+c=-a$, $c+a=-b$이다. $abc\\ne0$이므로 세 분모는 모두 $0$이 아니다.",
            "주어진 식을 정리하면 $-ab-bc-ca$이다.",
            "$0=(a+b+c)^2=" +
              k +
              "+2(ab+bc+ca)$에서 $ab+bc+ca=" +
              -k / 2 +
              "$이다. 따라서 구하는 값은 $" +
              k / 2 +
              "$이다.",
          ]
        : [
            "$a=-(b+c)$이므로 $a^2-b^2-c^2=2bc$이다. 마찬가지로 나머지 두 분모는 $2ca$, $2ab$이고 $abc\\ne0$이므로 모두 $0$이 아니다.",
            "따라서 세 분수의 합은 $\\dfrac{a^3+b^3+c^3}{2abc}$이다. $a+b+c=0$이므로 $a^3+b^3+c^3=3abc$이다.",
            "따라서 구하는 값은 $\\dfrac{3}{2}$이다.",
          ],
    };
  },
  check([v], i) {
    const k = i ? read(v!) : undefined;
    const vals: number[] = [];
    for (let a = -8; a <= 8; a++)
      for (let b = -8; b <= 8; b++) {
        const c = -a - b;
        if (!a || !b || !c) continue;
        const scale = i ? Math.sqrt(k! / (a * a + b * b + c * c)) : 1;
        const u = a * scale,
          v = b * scale,
          w = c * scale;
        need(
          Math.abs(u + v + w) < 1e-8 &&
            (!i || Math.abs(u * u + v * v + w * w - k!) < 1e-8),
          "부호와 제곱의 합",
        );
        const value = (a: number, b: number, c: number) =>
          i ? (a * b * (a + b)) / c : (a * a) / (a * a - b * b - c * c);
        const z = value(u, v, w) + value(v, w, u) + value(w, u, v);

        need(
          !i ||
            (Math.abs(u * u + v * v + w * w - z) > 1e-6 &&
              Math.abs(-z - z) > 1e-6 &&
              Math.abs(z * 2 - z) > 1e-6),
          "후보 누락",
        );
        vals.push(z);
      }
    need(
      vals.length >= 3 &&
        vals.every((z) => Math.abs(2 * z - Math.round(2 * vals[0]!)) < 1e-8),
      "조건에 맞는 세 수",
    );
    return res(
      n(Math.round(2 * vals[0]!), 2),
      i ? [eq("ab+bc+ca", -k! / 2)] : [eq("a^3+b^3+c^3", E("3abc"))],
    );
  },
});
