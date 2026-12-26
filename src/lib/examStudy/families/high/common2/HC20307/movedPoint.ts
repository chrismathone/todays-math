import { n, eq, res, need } from "../../check";
import { spec } from "../../spec";
import {
  read,
  expr,
  span,
  grid,
  nonzero,
  spread,
  signed,
  wrap,
  tex,
  ratio,
  wrong,
} from "./kit";
type A = [i: number, a: number, h: number, x: number, y: number];
const lanes = ["가로로 이동", "세로로 이동"];
const forms = ["f^{-1}(@)", "f^{-1}(x)@"].map(
  (s) =>
    "일차함수 $f(x)=@$에 대하여 함수 $y=" +
    s +
    "$의 그래프가 점 $(@, @)$을 지난다. 상수 $b$의 값을 구하시오.",
);
function calc(i: number, a: number, h: number, x: number, y: number) {
  const p = i ? x : x + h,
    q = i ? y - h : y;
  return {
    p,
    q,
    answer: p - a * q,
    errors: [
      q - a * p,
      x - a * y,
      p + a * q,
      -p + a * q,
      i ? x - a * (y + h) : x - h - a * y,
      i ? x + h - a * y : x - a * (y - h),
      y - a * x,
    ],
  };
}
export const movedPoint = spec<A>({
  key: "read-moved-inverse-point",
  title: "이동한 역함수의 그래프 위의 점에서 구하는 상수",
  format: "단답형",
  difficulty: "기본",
  ability: "understanding",
  plan: "이동을 되돌려 역함수 그래프의 점을 찾고 두 좌표를 맞바꾸어 주어진 식에 넣는다.",
  why: "입력 안의 더하기와 출력 밖의 더하기가 각각 어느 좌표를 바꾸는지 구분한다.",
  concepts: [1, 2],
  pre: [],
  bundle: "대응점",
  prompt: forms,
  args: [],
  more: {
    domain: "기울기의 절댓값 2 이상 4 이하, 이동량과 좌표의 절댓값 5 이하",
    when: "좌표를 맞바꾸지 않거나 방향을 거꾸로 읽은 값과 답이 다르다.",
    branch: lanes.join(" / "),
    load: "좌표 한 번 보정과 일차식 대입",
    each: () =>
      spread(
        grid([0, 1], [-4, -3, -2, 2, 3, 4], nonzero(5), nonzero(5), nonzero(5)),
        "이동 점",
      ).slice(0, 300),
    test: (...g) => {
      if (g.slice(3).some((x) => Math.abs(x) === Math.abs(g[2])))
        return "옮긴 양과 좌표의 절댓값이 같다";
      const s = calc(...g);
      return !s.p || !s.q || s.p === s.q || !s.answer || Math.abs(s.answer) > 34
        ? "점의 위치"
        : wrong(s.answer, s.errors);
    },
    same: (i, a, h, x, y) => [
      "이동입력:" + Math.abs(a) + ":" + ratio(h, x, y),
      "대입점:" + ratio(calc(i, a, h, x, y).p, calc(i, a, h, x, y).q),
    ],
    twin: (...g) => g.join("|"),
    count: 4,
    drop: (...g) => tex(calc(...g).errors[0]!),
  },
  make(...g) {
    const [i, a, h, x, y] = g;
    const { p, q, answer } = calc(...g);
    return {
      branch: lanes[i]!,
      form: i,
      slots: i
        ? [expr(a, 0) + "+b", signed(h), x, y]
        : [expr(a, 0) + "+b", expr(1, h), x, y],
      answer: tex(answer),
      steps: [
        "점 $(" +
          x +
          ", " +
          y +
          ")$를 지나므로 $f^{-1}(" +
          (i ? x : x + signed(h)) +
          ")" +
          (i ? signed(h) : "") +
          "=" +
          y +
          "$에서 $f^{-1}(" +
          p +
          ")=" +
          q +
          "$이다.",
        "따라서 원래 함수의 그래프는 점 $(" +
          q +
          ", " +
          p +
          ")$를 지나므로 $f(" +
          q +
          ")=" +
          p +
          "$이다.",
        "$" +
          a +
          "\\times " +
          wrap(q) +
          "+b=" +
          p +
          "$이므로 $b=" +
          answer +
          "$이다.",
      ],
    };
  },
  check([f, u, x, y], form) {
    need(f!.endsWith("+b"), "일차식");
    const slope = read(f!.slice(0, -3)),
      X = read(x!),
      Y = read(y!),
      h = read(form ? u! : u!.replace(/^x/, ""));
    const b = span(-40, 40).filter((v) =>
      form ? (X - v) / slope + h === Y : (X + h - v) / slope === Y,
    );
    need(b.length === 1 && slope !== 0, "절편");
    return res(n(b[0]!), [
      eq("f(" + (form ? Y - h : Y) + ")", form ? X : X + h),
    ]);
  },
});
