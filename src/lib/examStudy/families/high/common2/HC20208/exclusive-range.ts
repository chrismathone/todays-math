import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { askBounds, extremes, limit, quote } from "./attain";
import { ratio } from "./cells";

type Row = [u: number, a: number, b: number, k: number];
const rows: Row[] = [
  [38, 11, 21, 0],
  [37, 18, 25, 1],
  [31, 8, 13, 2],
  [27, 14, 19, 3],
];
const setup =
  "원소가 $@$개인 전체집합 $U$의 두 부분집합 $A$, $B$가 $n(A)=@$, $n(B)=@$를 만족시킨다. ";
const expr = "$n(A\\cap B)+n((A\\cup B)^{C})$";
const prompt = [
  "",
  "",
  "",
  "어느 쪽에도 속하지 않는 원소가 적어도 $@$개 있다. ",
].map(
  (extra, i) =>
    setup +
    extra +
    expr +
    (i === 2
      ? "의 가능한 값 중 $@$의 배수를 모두 쓰고 그 개수를 구하시오. 각 배치를 보이고 다른 배수가 불가능한 까닭을 쓰시오."
      : "의 " + askBounds),
);
function calc(u: number, a: number, b: number, k: number) {
  const s = a + b,
    lo = Math.max(0, s - u + (k === 3 ? 3 : 0)),
    small = u - s + 2 * lo,
    big = u - b + a;
  return { s, lo, small, big };
}
function slips(u: number, a: number, b: number, k: number) {
  const { s, big, small, lo } = calc(u, a, b, k);
  if (!(a < b && b < u && lo < a)) return "공통 칸";
  if (k === 2) {
    // 항목도 대조한다. 잘못 센 두 갈래도 배수의 개수만은 같다.
    const cnt = (xs: number[]) => xs.filter((x) => x % 5 === 0).join(":");
    const vals = range(0, a).map((x) => u - s + 2 * x);
    return [
      cnt(range(small, big)),
      cnt([small]),
      cnt(range(0, a).map((x) => u - s + x)),
      cnt(range(0, a).map((x) => u - s + 3 * x)),
      cnt(vals.filter((x) => x !== small)),
    ].includes(cnt(vals))
      ? "간격 실수"
      : false;
  }
  const wrongLow = [lo ? u - s : u - s + 2, k === 3 ? s - u : small + 2];
  if (
    (u - s + lo === small && u - s + a === big) ||
    (lo === small && a === big)
  )
    return "한 칸만 셈";
  const wrongHigh = [u - a + b, u - b, a];
  return wrongLow.includes(small) ||
    wrongHigh.includes(big) ||
    u - s + a === big
    ? "한 끝의 실수"
    : false;
}
export const exclusiveRange = spec<Row>({
  key: "exclusive-range",
  title: "두 집합 안팎의 공통 원소 수와 배치",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "교집합의 크기를 바꾸며 바깥의 수와의 합을 비교하고, 양 끝이나 배수 조건에 맞는 실제 배치를 제시한다.",
  why: "전체 크기와 바깥 칸의 제약을 함께 읽어 가능한 겹침을 제한하고 실제로 놓을 수 있는지 따진다.",
  prompt,
  args: [],
  more: {
    domain: "전체 원소 수는 27 이상 38 이하, 두 부분집합의 크기는 서로 다르다.",
    when: "두 경계가 다르며 배수에서는 간격을 무시한 개수가 달라진다.",
    branch: "서로소 가능 / 겹침 필수 / 배수 / 바깥 칸 하한",
    load: "정수의 범위와 두 자리 덧셈",
    count: 4,
    each: () => rows,
    test: slips,
    audit: slips,
    twin: (u, a, b) => ratio(u, a, b),
    same: (u, a, b) => ["range:" + ratio(u, a, b)],
  },
  make(u, a, b, k) {
    const { s, small, big, lo } = calc(u, a, b, k),
      m = k === 2;
    const target = m
      ? "따라서 합집합 밖의 원소 수는 $31-(21-x)=10+x$이다. 합은 $10+2x$이고 $0\\le x\\le 8$이므로 $10$ 이상 $26$ 이하의 짝수만 가능하다. 따라서 $15$와 $25$는 제외된다."
      : `따라서 전체 $${u}$개 중 합집합 밖의 원소 수는 $${u}-(${s}-x)$이다. 구하는 합은 $${u}-${s}+2x$로 $x$가 하나 늘 때마다 둘씩 늘어난다.`;
    const bottom =
      k === 3
        ? `바깥이 $3$개 이상이므로 $x\\ge ${lo}$이다. $B$ 밖에서 $${a - lo}$개, 안에서 $${lo}$개로 $A$를 만들면 최솟값은 $${u}-${s}+2\\times ${lo}=${small}$이다.`
        : lo
          ? `$${s}-x\\le ${u}$에서 $x\\ge ${lo}$이다. $B$ 밖의 $${u - b}$개와 안의 $${lo}$개로 $A$를 만들면 최솟값은 $${u}-${s}+2\\times ${lo}=${small}$이다.`
          : `$x\\ge 0$이고 $B$ 밖에 $${u - b}$개가 있어 $A$를 $B$와 겹치지 않게 놓으면 최솟값은 $${u}-${s}=${small}$이다.`;
    const top = `$x\\le ${a}$이고 $B$ 안의 $${a}$개로 $A$를 만들면 바깥에 $${u - b}$개가 남는다. 이때 최댓값은 $${u}-${s}+2\\times ${a}=${big}$이다.`;
    const answer = m ? "$10$, $20$의 두 개" : extremes(big, small);
    return {
      form: k,
      branch: ["서로소 가능", "겹침 필수", "배수", "바깥 칸의 하한"][k],
      slots: [u, a, b, ...(m ? [5] : k === 3 ? [3] : [])],
      answer,
      answerError: m
        ? "범위 안의 배수 $10,15,20,25$를 모두 세어 $4$개로 답했다."
        : `최댓값과 최솟값을 뒤바꾸어 ${extremes(small, big)}${quote(big)} 썼다.`,
      steps: [
        `$x=n(A\\cap B)$라 하면 $n(A\\cup B)=${a}+${b}-x=${s}-x$이다. 전체는 $${u}$개이다.`,
        [
          target,
          "필요한 부분 하나는 옳게 나타냈지만 합이나 두 끝을 비교할 근거가 부족하다.",
          "정수인 네 칸을 열거하거나 한쪽에만 속한 두 부분을 전체에서 빼거나 공통 부분과 바깥의 차가 일정함을 써도 된다.",
          `공통 부분을 빼고 바깥만 세어 $${u}-(${s}-x)$를 썼다.`,
          [],
          {
            points: 2,
            evidence: "$x=n(A\\cap B)$일 때 바깥 원소 수와 합의 간격",
          },
        ],

        limit(
          "최솟값",
          m
            ? "가장 작은 배수는 $10$이다. $A$와 $B$를 겹치지 않게 두면 된다."
            : bottom,
          m
            ? "$x=0$을 제외하여 $10$을 놓치고 $20$ 한 개만 셌다."
            : k === 3
              ? "바깥의 제한을 빼고 최솟값을 $6$으로 보았다."
              : lo
                ? `겹침을 무시하여 최솟값을 $${u - s}$로 두었다.`
                : `공통 원소가 적어도 한 개라고 잘못 보아 $x=1$을 넣고 $${small + 2}$를 얻었다.`,
        ),
        limit(
          "최댓값",
          m
            ? "가장 큰 배수는 $20$이다. $10+2x=20$에서 $x=5$이므로 $B$ 안에서 $5$개, 밖에서 $3$개를 골라 $A$로 둔다."
            : top,
          m
            ? "합이 짝수라는 점을 놓쳐 $25$도 된다고 보았다."
            : `큰 집합의 크기까지 겹칠 수 있다고 보고 $${u - a + b}$를 얻었다.`,
        ),
        m ? "가능한 배수는 $10$, $20$의 두 개이다." : `따라서 ${answer}이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, a, b, extra] = slots.map(int);
    need(a > 0 && a < b && b < u && u <= 100);
    const allowed = range(0, u).flatMap((left) => {
      const z = a - left,
        y = b - z,
        out = u - left - y - z;
      return Math.min(z, y, out) >= 0 && (form !== 3 || out >= extra)
        ? [out + z]
        : [];
    });
    need(allowed.length > 0);
    if (form === 2) {
      const values = allowed
        .filter((v) => v % extra === 0)
        .sort((x, y) => x - y);
      return res(
        values.map((v) => `$${v}$`).join(", ") +
          "의 " +
          (values.length === 2 ? "두" : String(values.length)) +
          " 개",
        [Math.max(...allowed)],
        [values[0]],
        [values.at(-1)!],
      );
    }
    const lo = Math.min(...allowed),
      hi = Math.max(...allowed);
    return res(extremes(hi, lo), [u], [lo], [hi]);
  },
});
