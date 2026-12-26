import { int, range, res, need } from "../../check";
import { spec } from "../../spec";

function bound(a: number, b: number, k: number) {
  const m = (a + 2 * b) / 3,
    u = k ? Math.round(a / (b + 1)) : m,
    v = k ? a - u : m;
  const h = k ? b * u * u + v * v : -3 * m * m,
    t = Math.abs(5 * u - a);
  return { u, v, h, t };
}
const final = (h: number, x: number, y: number) => `$${h}$, $(${x}, ${y})$`;
type Row = [a: number, b: number, k: number];
const rows: Row[] = [
  [8, 2, 0],
  [17, 4, 1],
  [10, 4, 0],
  [19, 4, 1],
];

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
    "$x+y=@$인 모든 양의 정수 $x$, $y$에 대하여\n$@x^2+y^2\\ge k$",
  ].map(
    (s) =>
      s +
      "가 성립하도록 하는 실수 $k$의 최댓값을 구하고 그 근거를 쓰시오. 또 이때 등호가 성립하는 순서쌍 $(x,y)$를 모두 구하시오.",
  ),
  args: [],
  more: {
    domain: "두 실수의 순서 또는 양의 정수인 두 수의 합",
    when: "제한을 빼고 구한 값은 최선의 하한이 아니다.",
    branch: "두 수의 순서 / 양의 정수",
    load: "제곱항 두 개 이내",
    count: 4,
    each: () => rows,
    test(a, b, k) {
      const { u, v, h, t } = bound(a, b, k);
      if (
        !Number.isInteger(h) ||
        u <= 0 ||
        v <= 0 ||
        (k && (!t || t > 2)) ||
        (!k && a <= b)
      )
        return "경계";
      return (k
        ? [
            (4 * a * a) / 5,
            a * a,
            4 * v * v + u * u,
            u * u + v * v,
            4 * (u + 1) ** 2 + (v - 1) ** 2,
            4 * (u - 1) ** 2 + (v + 1) ** 2,
          ]
        : [-a * a - 2 * b * b, 0, -a * a, -2 * b * b, -h, -((a + b) ** 2)]
      ).includes(h)
        ? "범위 무시"
        : false;
    },
    audit(a, b, k) {
      const { h } = bound(a, b, k);
      return h === (k ? (4 * a * a) / 5 : -a * a - 2 * b * b)
        ? "전체 실수의 경계"
        : false;
    },
    twin: (...v) => v.join(":"),
    same: (...v) => ["admissible:" + v.join(":")],
  },
  make(a, b, k) {
    const { u, v, h, t } = bound(a, b, k),
      d = 2 * (a - u),
      poly = `x^2+2y^2-${2 * a}x-${4 * b}y`;
    return {
      form: k,
      slots: k ? [a, b] : [2 * a, 4 * b],
      answer: final(h, u, v),
      branch: k ? "양의 정수" : "두 수의 순서",
      answerError:
        "등호가 불가능한 하한을 답으로 적었다. 앞서 감점한 수치 오류는 다시 감점하지 않는다. 답만 적으면 상수와 순서쌍이 모두 맞을 때 한 점이다.",
      steps: k
        ? [
            `좌변을 $F$라 하면 $y=${a}-x$에서 $F=5x^2-${2 * a}x+${a * a}$이다.`,
            [
              `$5F-(5x-${a})^2=4\\times ${a * a}=${4 * a * a}$이므로 $5F=(5x-${a})^2+${4 * a * a}$이다. 실수에서는 $x=\\frac{${a}}{5}$에서 제곱이 $0$이지만 이는 정수가 아니다.`,
              "대입하고 전개했지만 완전제곱을 만들지 못했다.",
              "나머지 일차항을 남겨도 다음 단계에서 정수 조건을 적용하면 된다.",
              "실수에서 얻은 값이 그대로 정수에서 달성된다고 보았다.",
              [],
              {
                points: 2,
                evidence: "제곱식으로 변형하고 실수의 등호가 불가능한 까닭",
              },
            ],
            `$${Math.floor(a / 5) * 5}<${a}<${Math.ceil(a / 5) * 5}$이므로 양옆의 $5$의 배수만 비교하면 된다.`,
            [
              `두 거리는 $${a % 5}$와 $${5 - (a % 5)}$이므로 $|5x-${a}|\\ge ${t}$이고 등호는 $x=${u}$일 때만 성립한다. 따라서 $F\\ge \\frac{${4 * a * a}+${t * t}}{5}=${h}$이다.`,
              "두 거리를 비교했으나 하한 계산을 마치지 않았다.",
              "양의 정수인 순서쌍을 모두 확인해도 만점이다.",
              "작은 쪽 배수만 골랐다.",
              undefined,
              { points: 2, evidence: "가능한 두 경계 비교와 전체 하한" },
            ],
            [
              `$x=${u}$, $y=${v}$일 때 $F=${4 * u * u}+${v * v}=${h}$이므로 더 큰 $k$는 불가능하다.`,
              "",
              "두 수의 합까지 확인해도 된다.",
              "두 수의 자리를 바꾸어 넣었다.",
              undefined,
              { points: 1, evidence: "조건에 맞는 등호의 예와 경계 확인" },
            ],
            `최댓값은 $${h}$이고 순서쌍은 $(${u}, ${v})$이다.`,
          ]
        : [
            `좌변은 $(x-${a})^2+2(y-${b})^2-${a * a + 2 * b * b}$이다. 두 제곱이 모두 $0$이면 $x=${a}>${b}=y$이므로 불가능하다.`,
            [
              `$x=y=z$일 때 좌변은 $3z^2-${2 * a + 4 * b}z=3(z-${u})^2-${-h}$이다. $z=${u}$에서 두 수가 같을 때의 최솟값이 나오므로 좌변을 $(x-${u})^2+2(y-${u})^2+${d}(y-x)-${-h}$로 나타낼 수 있다.`,
              "두 수가 같을 때의 하한만 구했다.",
              "두 식의 차를 전개해도 된다.",
              "순서 조건 없이 두 제곱이 동시에 사라진다고 보았다.",
              [],
              { points: 2, evidence: "순서를 반영한 두 제곱과 차의 식" },
            ],
            `이 식을 전개하면 $${poly}$가 된다.`,
            [
              `$y-x\\ge 0$이고 두 제곱도 음이 아니므로 좌변은 $${h}$ 이상이다. 등호는 $x=y=${u}$일 때만 성립한다.`,
              "하한은 밝혔으나 등호가 되는 경우의 근거가 없다.",
              "두 수의 차를 문자로 놓아도 된다.",
              "제곱 중 하나만 $0$이면 등호가 된다고 판단했다.",
              undefined,
              { points: 2, evidence: "모든 경우의 하한과 등호의 필요조건" },
            ],
            [
              `$x=y=${u}$를 넣으면 좌변은 $${3 * u * u}-${2 * a * u}-${4 * b * u}=${h}$이다. 따라서 이보다 큰 $k$는 불가능하다.`,
              "",
              "경계에서 값이 같음을 직접 보여도 된다.",
              "대입할 때 마지막 항을 뺐다.",
              undefined,
              { points: 1, evidence: "순서 조건을 지키는 등호 확인" },
            ],
            `최댓값은 $${h}$이고 순서쌍은 $(${u}, ${u})$이다.`,
          ],
    };
  },
  check(slots, form) {
    const [s, t] = slots.map(int);
    if (form) {
      const candidates = range(1, s - 1).map((x) => [
        t * x * x + (s - x) ** 2,
        x,
        s - x,
      ]);
      candidates.sort(([a], [b]) => a - b);
      const [m, x, y] = candidates[0];
      need(m < candidates[1][0]);
      return res(final(m, x, y), [4 * s * s], [x], [m]);
    }
    const x = (s + t) / 6;
    need(s / 2 > x && x > t / 4);
    const m = x * x * 3 - (s + t) * x;
    return res(final(m, x, x), [x], [m], [m]);
  },
});
