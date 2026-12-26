import { res, n, eq, need } from "../../check";
import { spec } from "../../spec";
import { bounded, read, signed, expr, tex, ratio } from "./kit";
type A = [a: number, d: number, c: number, t: number];
const branches = ["양수 또는 하나인 근", "음수 또는 정수 조건"];
const forms = ["양수", "음수"].map(
  (sign, i) =>
    "두 함수 $f(x)=ax+b$, $g(x)=\\dfrac{a@}{@}x@$에 대하여 $" +
    (i ? "g\\circ f" : "f\\circ g") +
    "$가 항등함수이다. $a$의 값이 " +
    sign +
    "일 때, $f(@)$의 값을 구하시오. (단, $a$, $b$는 상수이다.)",
);
forms.push(
  "두 함수 $f(x)=ax+b$, $g(x)=\\dfrac{@-a}{@}x@$에 대하여 $f\\circ g$가 항등함수이다. $b>@$일 때, $f(@)$의 값을 구하시오. (단, $a$, $b$는 상수이다.)",
  "두 함수 $f(x)=ax+b$, $g(x)=\\dfrac{@-a}{@}x@$에 대하여 $g\\circ f$가 항등함수일 때, $f(@)$의 값을 구하시오. (단, $a$, $b$는 상수이다.)",
  "두 함수 $f(x)=ax+b$, $g(x)=\\dfrac{a@}{@}x+b@$에 대하여 $f\\circ g$가 항등함수이다. $b$가 정수일 때, $f(@)$의 값을 구하시오. (단, $a$, $b$는 상수이다.)",
);
function solve(a: number, d: number, c: number, t: number) {
  const r = a * (a + d),
    other = -d - a,
    b = -a * c;
  return {
    b,
    r,
    answer: a * t + b,
    errors: [
      other * (t - c),
      a * t,
      a * t + c,
      a * t - c,
      a * t + a * c,
      t - c,
      a * t - r * c,
      a * t - c * (a + d),
      a * t + b * r,
      a * t + b / a,
    ],
  };
}
function slot(a: number, d: number, c: number, t: number) {
  return [signed(d), a * (a + d), signed(c), t];
}
export const identityPair = spec<A>({
  key: "identity-composition-constants",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  title: "합성함수가 항등함수일 때의 두 상수",
  plan: "기울기의 곱이 1이고 합성식의 상수항이 0임을 이용한다. 중근인지 확인하고 후보가 둘이면 주어진 조건으로 하나를 고른다.",
  why: "항등함수의 일차항과 상수항을 모두 비교하고 상수에 관한 조건을 확인해야 한다.",
  concepts: [2, 5],
  pre: ["h2-03-02-c3"],
  bundle: "계수 조건",
  prompt: forms,
  args: [],
  more: {
    domain: "부호, 상수항의 범위, 중근, 정수 조건 중 하나가 미지수를 결정한다.",
    when: "다른 근이나 상수항을 빠뜨린 값이 정답과 다르다.",
    branch: branches.join(" / "),
    load: "이차방정식의 근과 상수항 조건",
    each: (): A[] => [
      [-6, 3, 2, -3],

      [-4, 2, -5, 1],
      [3, 2, 4, 7],
      [8, 12, -2, 5],
      [4, 4, -3, 6],
      [-6, 4, 5, 4],
    ],
    test: (...g) => {
      const [a, d] = g;
      if (a === 8) return bounded(42, [14, 30, 12, 2, 6, 18, 10, -42]);
      if (a === 4) return bounded(18, [6, 12, 2, -6, 9, 15]);
      if (a === -6 && d === 4)
        return bounded(-30, [14 / 3, -24, -6, -54, 6, 18, 30, 26]);
      const { r, answer, errors } = solve(...g);
      if (Math.abs(a) < 2 || r < 4 || r > 24 || Math.abs(a + d) < 2)
        return "기울기";
      return bounded(answer, errors);
    },
    same: (a, d, c, t) =>
      a === 8 || a === 4 || (a === -6 && d === 4)
        ? ["항등조건:" + a]
        : [
            "항등:" + [Math.abs(a), Math.abs(a + d)].sort().join("/"),
            "항등입력:" + ratio(t, c),
          ],
    twin: (...g) => g.join("|"),
    count: 6,
    drop: (a, d, c, t) =>
      tex(
        a === 8
          ? 14
          : a === 4
            ? 12
            : a === -6 && d === 4
              ? -24
              : solve(a, d, c, t).errors[1]!,
      ),
  },
  make(...g) {
    const [a, d, c, t] = g;
    if (a === 8 || a === 4 || (a === -6 && d === 4)) {
      const form = a === 8 ? 2 : a === 4 ? 3 : 4;
      const items = [
        {
          slots: [8, 12, -2, 7, 5],
          answer: 42,
          steps: [
            "$(f\\circ g)(x)=\\dfrac{a(8-a)}{12}x-2a+b$이므로 $a(8-a)=12$이고 $b=2a$이다.",
            "$a^2-8a+12=(a-2)(a-6)=0$이므로 $(a,b)=(2,4)$ 또는 $(6,12)$이다.",
            "$b>7$에 맞는 것은 $a=6$, $b=12$이다. 따라서 $f(5)=6\\times 5+12=42$이다.",
          ],
        },
        {
          slots: [4, 4, -3, 6],
          answer: 18,
          steps: [
            "$(g\\circ f)(x)=\\dfrac{4-a}{4}(ax+b)-3$이므로 일차항에서 $a(4-a)=4$이다.",
            "$(a-2)^2=0$에서 $a=2$이다. 상수항에서 $\\dfrac{b}{2}-3=0$이므로 $b=6$이다.",
            "따라서 $f(6)=2\\times 6+6=18$이다.",
          ],
        },
        {
          slots: ["+4", 12, "+5", 4],
          answer: -30,
          steps: [
            "$(f\\circ g)(x)=\\dfrac{a(a+4)}{12}x+a(b+5)+b$이므로 $a(a+4)=12$, $(a+1)b=-5a$이다.",
            "$a^2+4a-12=(a-2)(a+6)=0$에서 $a=2$ 또는 $a=-6$이다.",
            "$a=2$이면 $3b=-10$이므로 $b=-\\dfrac{10}{3}$은 정수가 아니다. $a=-6$이면 $-5b=30$에서 $b=-6$이다.",
            "따라서 $f(4)=-6\\times 4-6=-30$이다.",
          ],
        },
      ];
      return {
        ...items[form - 2]!,
        form,
        branch: branches[Number(form === 4)]!,
        answer: tex(items[form - 2]!.answer),
      };
    }
    const { r, b, answer } = solve(...g);
    const side = Number(a < 0);
    const fac = (k: number) => "(a" + signed(k) + ")";
    const slope = "\\dfrac{a" + signed(d) + "}{" + r + "}";
    const m = "\\dfrac{a(a+" + d + ")}{" + r + "}";
    return {
      slots: slot(...g),
      form: side,
      branch: branches[side]!,
      answer: tex(answer),
      steps: [
        side
          ? "$(g\\circ f)(x)=" + slope + "(ax+b)" + signed(c) + "$이다."
          : "$(f\\circ g)(x)=a\\left(" +
            slope +
            "x" +
            signed(c) +
            "\\right)+b$이다.",
        "항등함수이므로 $x$의 계수가 $1$이고 상수항은 $0$이다. 따라서 $" +
          m +
          "=1$에서 $a^2+" +
          d +
          "a-" +
          r +
          "=0$이다.",
        "$" +
          fac(-a) +
          fac(a + d) +
          "=0$이므로 $a=" +
          a +
          "$ 또는 $a=" +
          (-a - d) +
          "$이다. 부호 조건에 맞는 값은 $a=" +
          a +
          "$이다.",
        (side
          ? "상수항에서 $\\dfrac{" +
            (a + d) +
            "b}{" +
            r +
            "}" +
            signed(c) +
            "=0$"
          : "상수항에서 $" + a * c + "+b=0$") +
          "이므로 $b=" +
          b +
          "$이다.",
        "따라서 $f(x)=" +
          expr(a, b) +
          "$이므로 $f(" +
          t +
          ")=" +
          answer +
          "$이다.",
      ],
    };
  },
  check(slots, form) {
    if (form >= 2) {
      const [d0, r0, c0, t0, k] = slots.map((v) => read(v.replace(/^\+/, "")));
      const D = d0!,
        R = r0!,
        C = c0!,
        T = form === 2 ? k! : t0!;
      need(R > 0 && D > 0, "기울기의 분모");
      const roots = Array.from({ length: 2 * R + 1 }, (_, j) => j - R).filter(
        (a) => a * (form === 4 ? a + D : D - a) === R,
      );
      const valid = roots.flatMap((a) => {
        const b = form === 4 ? (-a * C) / (a + 1) : -a * C;
        return (form === 2 ? b > t0! : form === 4 ? Number.isInteger(b) : true)
          ? [{ a, b }]
          : [];
      });
      need(valid.length === 1, "기울기의 후보 하나");
      const { a, b } = valid[0]!;
      return res(
        n(a * T + b),
        [eq("a", a)],
        [eq("b", b)],
        ...(form === 2 ? [[n(t0!)]] : []),
      );
    }
    const [ds, rs, cs, ts] = slots;
    const [d, r, c, t] = [ds, rs, cs, ts].map((v) =>
      read(v!.replace(/^\+/, "")),
    ) as [number, number, number, number];
    need(d > 0 && r > 0, "양수 조건");
    const a = (-d + (form ? -1 : 1) * Math.sqrt(d * d + 4 * r)) / 2;
    need(Number.isInteger(a) && a !== 0 && a + d !== 0, "기울기");
    const b = form ? (-r * c) / (a + d) : -a * c;
    return res(n(a * t + b), [eq("a", a)], [eq("b", b)]);
  },
});
