import { int, range, res, need } from "../../check";
import { spec } from "../../spec";

type Row = [id: number];
const rows: Row[] = [[0], [1], [2], [3]];
const candidates = [
  {
    slots: [16, 8],
    branch: "두 수의 순서",
    ans: -48,
    wrong: [-72, -64, -8, -36],
  },
  {
    slots: [18, 5, 3],
    branch: "경계에서 자연수 한 쌍",
    ans: 369,
    wrong: [368, 367.5, 381, 370],
  },
  {
    slots: [1, 20, 16],
    branch: "간격까지 지정한 순서",
    ans: -298 / 3,
    wrong: [-108, -132, -99],
  },
  {
    slots: [27, 5],
    branch: "같은 값을 주는 두 쌍",
    ans: 609,
    wrong: [608, 607.5, 610],
  },
];
function final(k: number, pairs: number[][], fraction = false) {
  const val = fraction
    ? "-\\frac{" + Math.abs(Math.round(k * 3)) + "}{3}"
    : String(k);
  return (
    "$" +
    val +
    "$, " +
    pairs
      .map(([x, y]) =>
        fraction
          ? `$(\\frac{${Math.round(x * 3)}}{3}, \\frac{${Math.round(y * 3)}}{3})$`
          : `$(${x}, ${y})$`,
      )
      .join(", ")
  );
}
export const admissible = spec<Row>({
  key: "admissible",
  title: "주어진 범위에서 항상 성립하는 상수의 최댓값",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [4],
  pre: ["h2-02-14-c4"],
  plan: "범위 안에서 음이 아닌 항을 남기고 경계에서 식의 값을 확인한다.",
  why: "제한을 풀었을 때의 등호가 가능한지 먼저 확인한다.",
  prompt: [
    "$x\\le y$인 모든 실수 $x$, $y$에 대하여\n$x^2+2y^2-@x-@y\\ge k$",
    "$x+y=@$인 모든 양의 정수 $x$, $y$에 대하여\n$@(x+@)^2+y^2\\ge k$",
    "$x+@\\le y$인 모든 실수 $x$, $y$에 대하여\n$x^2+2y^2-@x-@y\\ge k$",
    "$x+y=@$인 모든 양의 정수 $x$, $y$에 대하여\n$@x^2+y^2\\ge k$",
  ].map(
    (s) =>
      s +
      "가 성립하도록 하는 실수 $k$의 최댓값을 구하고 그 근거를 쓰시오. 또 이때 등호가 성립하는 순서쌍 $(x,y)$를 모두 구하시오.",
  ),
  args: [],
  more: {
    domain: "두 실수의 순서나 간격 또는 양의 정수 조건",
    when: "범위를 무시하면 얻는 경계가 실제 답과 다르다.",
    branch: candidates.map((x) => x.branch).join(" / "),
    load: "두 제곱 또는 정수 경계 둘",
    count: 4,
    each: () => rows,
    test(id) {
      const { ans, slots, wrong } = candidates[id];
      return [...slots, ...wrong, 0].includes(ans) ? "범위 누락" : false;
    },
    audit(id) {
      const { ans, wrong } = candidates[id];
      return wrong.includes(ans) ? "실수의 경계만 적용" : false;
    },
    twin: (i) => String(i),
    same: (i) => ["admissible:" + candidates[i].slots.join(":")],
  },
  make(id) {
    const { slots, branch, ans } = candidates[id],
      k = id % 2;
    const tuples = [
      [[4, 4]],
      [[1, 17]],
      [[16 / 3, 19 / 3]],
      [
        [4, 23],
        [5, 22],
      ],
    ][id];
    const method = k
      ? "가능한 모든 후보를 비교하거나 차를 인수분해해 정수별 부호를 확인한 풀이도 이 기준에 따라 채점한다."
      : "순서 조건을 반영한 다른 동치 변형도 이 기준에 따라 채점한다.";
    const init = [
      "$x=y=z$일 때 좌변은 $3z^2-24z=3(z-4)^2-48$이다. 이때 등호 후보는 $x=y=4$이다.",
      "좌변을 $F$라 하면 $1\\le x\\le 17$이고 $F=5(x+3)^2+(18-x)^2=6x^2-6x+369$이다.",
      "$x+1=y$일 때 좌변은 $3x^2-32x-14$이다. 이 식을 $3$배하면 $(3x-16)^2-298$이므로 등호 후보는 $3x=16$, $3y=19$이다.",
      "좌변을 $F$라 하면 $1\\le x\\le 26$이고 $F=5x^2+(27-x)^2=6x^2-54x+729$이다.",
    ][id];
    const start = [
      "$x=y=4$를 후보로 삼아 원래 식에서 $(x-4)^2+2(y-4)^2-48$을 빼면 $8(y-x)$가 남는다.",
      "$2F-3(2x-1)^2=738-3=735$이므로 $2F=3(2x-1)^2+735$이다. 실수에서는 $x=\\frac{1}{2}$일 때 최소이지만 정수에서는 이 값이 허용되지 않는다.",
      "$3x=16$을 후보로 보아 좌변을 $F$로 놓고 두 제곱과 상수를 빼면 $3F+298-3(x-\\frac{16}{3})^2-6(y-\\frac{19}{3})^2=28(y-x-1)$이다.",
      "$2F-3(2x-9)^2=1458-243=1215$이므로 $2F=3(2x-9)^2+1215$이다. 실수에서는 $x=\\frac{9}{2}$일 때 최소이지만 정수에서는 이 값이 허용되지 않는다.",
    ][id];
    const detail = [
      "따라서 좌변은 $(x-4)^2+2(y-4)^2+8(y-x)-48$이다.",
      "$2x-1$은 홀수이다. $x=0$도 $F=369$를 주지만 양의 정수가 아니다.",
      "두 제곱은 음이 아니고 $x+1\\le y$에서 $28(y-x-1)\\ge 0$이다.",
      "$2x-9$는 홀수이므로 절댓값이 $1$ 이상이다.",
    ][id];
    const bound = [
      "$y-x\\ge 0$이고 두 제곱도 음이 아니므로 좌변은 $-48$ 이상이다. 등호가 성립하려면 두 제곱이 모두 $0$이어야 하므로 $x=y=4$이다.",
      "$x\\ge 1$이므로 $2x-1\\ge 1$이고 등호는 $x=1$일 때만 성립한다. 따라서 $F\\ge \\frac{3+735}{2}=369$이다.",
      "따라서 $3F\\ge -298$에서 $F\\ge -\\frac{298}{3}$이다. 등호는 $3x=16$, $3y=19$일 때만 성립한다.",
      "따라서 $F\\ge \\frac{3+1215}{2}=609$이다. 등호는 $2x-9=\\pm 1$, 즉 $x=4$ 또는 $x=5$일 때만 성립한다.",
    ][id];
    const reaches = [
      "$x=y=4$를 대입하면 좌변은 $48-64-32=-48$이므로 더 큰 $k$는 불가능하다.",
      "$(x,y)=(1,17)$은 합이 $18$이고 $F=5\\times 16+289=369$이므로 더 큰 $k$는 불가능하다.",
      "$x=\\frac{16}{3}$, $y=\\frac{19}{3}$은 $y-x=1$을 만족하고 두 제곱도 모두 $0$이다. $3F=-298$이므로 더 큰 $k$는 불가능하다.",
      "$(4,23)$과 $(5,22)$는 모두 합이 $27$이다. 첫 값은 $80+529=609$이고 둘째 값은 $125+484=609$이므로 더 큰 $k$는 불가능하다.",
    ][id];
    return {
      form: id,
      branch,
      slots,
      answer: final(ans, tuples, id === 2),
      answerError:
        "등호가 불가능한 값을 적었다. 앞서 감점한 수치 오류는 다시 감점하지 않는다. 답만 쓴 경우 상수와 모든 순서쌍이 옳으면 한 점이다.",
      steps: [
        init,
        [
          start,
          k
            ? "한 문자로 정리했지만 범위 조건을 빠뜨렸다."
            : "경계에서 후보만 정하고 식 전체를 바꾸지 않았다.",
          method,
          "범위를 벗어나도 등호를 허용했다.",
          [],
          {
            points: 2,
            evidence: k
              ? "가능한 범위와 한 문자 식 또는 모든 후보의 구성"
              : "조건을 반영한 동치 변형",
          },
        ],
        detail,
        [
          bound,
          "전체에 적용할 수 있는 경계는 보였지만 등호 조건을 일부 빠뜨렸다.",
          method,
          "한 쌍만 대입해 모든 경우를 결론지었다.",
          undefined,
          {
            points: 2,
            evidence:
              "모든 경우의 하한과 등호 조건 전부. 한 쌍만 넣어 하한의 근거가 없으면 이 줄은 $0$점",
          },
        ],
        [
          reaches,
          "",
          "변형식에서 등호와 주어진 조건을 함께 확인해도 된다. " + method,
          "합만 확인하고 식의 값은 확인하지 않았다.",
          undefined,
          {
            points: 1,
            evidence: "허용된 수에서 등호를 확인하고 더 큰 상수 배제",
          },
        ],
        [
          "따라서 최댓값은 $-48$이고 순서쌍은 $(4,4)$이다.",
          "따라서 최댓값은 $369$이고 순서쌍은 $(1,17)$이다.",
          "따라서 최댓값은 $-\\frac{298}{3}$이고 순서쌍은 $(\\frac{16}{3},\\frac{19}{3})$이다.",
          "따라서 최댓값은 $609$이고 순서쌍은 $(4,23)$과 $(5,22)$이다.",
        ][id],
      ],
    };
  },
  check(slots, form) {
    const [s, t, u] = slots.map(int);
    if (form % 2) {
      const xs = range(1, s - 1).map((x) => ({
        x,
        y: s - x,
        val: t * (x + (u ?? 0)) ** 2 + (s - x) ** 2,
      }));
      const h = Math.min(...xs.map((r) => r.val)),
        pairs = xs.filter((r) => r.val === h).map((r) => [r.x, r.y]);
      return res(final(h, pairs), [2 * h - 3], [h], [h]);
    }
    const d = form ? s : 0,
      a = form ? t : s,
      b = form ? u : t;
    const x = (a + b - 4 * d) / 6,
      y = x + d;
    need(a > 2 * x && 4 * y > b);
    const h = x * x + 2 * y * y - a * x - b * y;
    return res(
      final(h, [[x, y]], !!form),
      [form ? 16 : x],
      [form ? Math.round(h * 3) : h],
      [form ? Math.round(h * 3) : h],
    );
  },
});
