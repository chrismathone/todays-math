import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import {
  nonzero,
  grid,
  signed,
  read,
  tex,
  wrong,
  spread,
  expr,
  ratio,
} from "./kit";

const branches = ["서로 다른 두 수의 대응", "절편에 들어 있는 기울기"];
const intro =
  "실수 전체의 집합에서 자기 자신으로의 일차함수 $f$가 $f=f^{-1}$을 만족시킨다. ";
const forms = [
  intro +
    "$f(x)=a(x@)+b$이고 $f(@)=@$일 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
  intro +
    "$f(x)=ax+a^2@$이고 $f(t)=@$일 때, $t$의 값을 구하시오. (단, $a$는 상수이다.)",
];
type B = [mode: number, u: number, v: number];
function calc(i: number, u: number, v: number) {
  const b = i ? 1 + u : v;
  return i
    ? {
        b,
        answer: b - v,
        errors: [v - b, v - u, -v - u, b, v, 1 / v, b + v, -b - v, -1],
      }
    : {
        b,
        answer: b - 1,
        errors: [
          1 + v - u,
          v - u - 1,
          b,
          b + 1,
          v + u + 1,
          v + u - 1,
          u - v - 1,
          -b - 1,
          -1,
        ],
      };
}
export const linePair = spec<B>({
  key: "self-inverse-line",
  title: "자기 자신이 역함수인 일차식",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  plan: "두 번 적용한 식에서 기울기를 정하고 항등함수가 될 수 없는 까닭을 찾는다.",
  why: "서로 다른 수를 짝짓거나 상수항이 영이 될 수 없어 기울기 한쪽을 버려야 한다.",
  concepts: [4],
  pre: [],
  bundle: "두 번의 대응",
  prompt: forms,
  args: [],
  more: {
    domain: "발문의 두 수는 절댓값 2 이상 9 이하의 정수",
    when: "항등함수로 놓거나 상수항의 일부를 빠뜨린 답을 제외한다.",
    branch: branches.join(" / "),
    load: "계수 두 쌍 비교와 일차방정식 한 번",
    each: () => spread(grid([0, 1], nonzero(9), nonzero(9)), "되돌림"),
    test: (...g) => {
      const [i, u, v] = g,
        { answer, errors } = calc(...g);
      if (
        Math.abs(u) < 2 ||
        Math.abs(v) < 2 ||
        Math.abs(u) === Math.abs(v) ||
        Math.abs(answer) < 3 ||
        [1, Math.abs(u), Math.abs(v)].includes(Math.abs(answer)) ||
        (!i && u === v)
      )
        return "두 수";
      return wrong(answer, errors);
    },
    same: (i, u, v) => [
      i
        ? "제곱절편:" + ratio(u, v)
        : "입력짝:" + ratio(u, v).split(":").sort().join(":"),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(calc(...g).errors[0]!),
  },
  make(...g) {
    const [i, u, v] = g,
      { b, answer } = calc(...g);
    const h = i
      ? "a^2" + signed(u)
      : "b" +
        (u > 0 ? "-" : "+") +
        (Math.abs(u) === 1 ? "" : Math.abs(u)) +
        "a";
    return {
      form: i,
      branch: branches[i]!,
      slots: i ? [signed(u), v] : [signed(-u), u, v],
      answer: tex(answer),
      steps: [
        "$f=f^{-1}$이므로 모든 실수 $x$에 대하여 $f(f(x))=x$이다. $f(x)=ax+c$라 놓으면 $a^2x+(a+1)c=x$에서 $a^2=1$, $(a+1)c=0$이다.",
        "$c=" +
          h +
          "$이다. $a=1$이면 $c=0$이어서 $f$는 항등함수이다. 이는 " +
          (i
            ? "$c=1" + signed(u) + "=" + b + "$와 모순이다."
            : "$f(" + u + ")=" + u + "$를 뜻하므로 조건에 어긋난다."),
        i
          ? "따라서 $a=-1$이고 $f(x)=" +
            expr(-1, b) +
            "$이다. $f(t)=" +
            v +
            "$에서 $t=" +
            answer +
            "$이다."
          : "따라서 $a=-1$이다. $f(" +
            u +
            ")=b=" +
            v +
            "$이므로 $a+b=-1" +
            signed(v) +
            "=" +
            answer +
            "$이다.",
      ],
    };
  },
  check([us, vs, ws], i) {
    const u = read(us!),
      v = read(vs!);
    const ok = [1, -1].flatMap((a) => {
      const c = i ? a * a + u : Number(ws!) - a * v;
      const f = (x: number) => a * x + c;
      if (f(f(0)) !== 0 || f(f(1)) !== 1 || (!i && f(-u) !== Number(ws)))
        return [];
      return [i ? (v - c) / a : a + c - a * u];
    });
    need(ok.length === 1, "기울기 결정");
    return res(n(ok[0]!), [eq("a", -1)]);
  },
});
