import { int, need, res } from "../../check";
import { counts, guard, ratio } from "./cells";
import { spec } from "../../spec";

function slips(u: number, a: number, b: number, c: number, k: number) {
  const [x, y, z] = k ? [a, b, c] : [u - a, u - b, u - c],
    lo = u - x - y - z,
    hi = u - x;
  if (!(x > y && y > z && z > 0 && lo > 0)) return "배치";
  return guard(
    hi * lo,
    [u, a, b, c],
    [
      0,
      hi + lo,
      (u - z) * lo,
      hi * (u - x - y),
      hi * (u - x - z),
      hi * (u - y - z),
      hi * (u - x - y - (u - z)),
      hi * hi,
      lo * lo,
      x * Math.max(0, x + y + z - 2 * u),
      x * lo,
    ],
  );
}

type Row = [u: number, a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [30, 18, 22, 25, 0],
  [28, 10, 8, 7, 1],
  [36, 23, 28, 31, 0],
  [33, 12, 9, 6, 1],
];

export const tripleRange = spec<Row>({
  key: "triple-range",
  title: "세 집합에 모두 속하는 원소 수의 두 한계",
  format: "서술형",
  difficulty: "심화중",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-04-c5", "h2-02-05-c2"],
  plan: "세 여집합의 합집합이 가장 클 때와 작을 때를 각각 구성한다.",
  why: "세 여집합의 크기를 더해 공통 부분의 하한을 구한 다음 두 경계를 실제로 이루는 예를 구성해야 한다.",
  prompt: ["", "^{C}"].map(
    (pow) =>
      "원소가 $@$개인 전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 $n(A" +
      pow +
      ")=@$, $n(B" +
      pow +
      ")=@$, $n(C" +
      pow +
      ")=@$이다. $n(A\\cap B\\cap C)$의 최댓값과 최솟값의 곱을 구하고, 두 값이 각각 가능함을 풀이 과정에 보이시오.",
  ),
  args: [],
  more: {
    domain:
      "전체 원소 수는 28 이상 36 이하이며 세 여집합의 크기의 합은 전체보다 작다.",
    when: "최솟값은 양수이고 세 집합의 크기가 서로 다르며 두 집합만 쓴 오류를 가린다.",
    branch: "집합의 크기에서 여집합을 구함 / 여집합에서 가장 작은 집합을 찾음",
    load: "세 차례의 뺄셈과 두 끝의 곱",
    count: 4,
    each: () => rows,
    test(u, a, b, c, k) {
      return slips(u, a, b, c, k);
    },
    audit: slips,
    twin: (u, a, b, c) => ratio(u, a, b, c),
    same: (u, a, b, c, k) => [
      "triple:" + ratio(u, ...(k ? [u - a, u - b, u - c] : [a, b, c])),
    ],
  },
  make(u, a, b, c, k) {
    const [x, y, z] = k ? [a, b, c] : [u - a, u - b, u - c];
    const sum = x + y + z,
      low = u - sum,
      high = u - x,
      ans = low * high;
    return {
      form: k,
      branch: k ? "여집합으로 제시" : "세 집합으로 제시",
      slots: [u, a, b, c],
      answer: `$${ans}$`,
      steps: [
        "세 집합에 모두 속하는 원소는 세 여집합 중 어느 곳에도 속하지 않는 원소이다.",
        [
          k
            ? `가장 큰 여집합은 $A^{C}$이고 $n(A)=${u}-${x}=${high}$이다.`
            : `세 여집합의 원소 수는 $n(A)=${a}$ 등에서 차례로 $${u}-${a}=${x}$, $${u}-${b}=${y}$, $${u}-${c}=${z}$이다.`,
          k
            ? "여집합의 크기 순서는 맞았으나 가장 작은 원래 집합의 크기를 잘못 구했다."
            : "두 여집합의 크기만 옳게 구했다.",
          "원래 집합의 크기와 빠진 수를 표로 맞춰도 된다.",
          k
            ? `여집합의 크기를 그대로 읽어 $n(A)=${x}$로 보았다.`
            : `$C$의 크기를 그대로 써서 $n(C^{C})=${c}$로 보았다.`,
          [],
          { points: 2, evidence: "가장 작은 집합과 여집합의 크기" },
        ],
        `세 여집합의 합집합에는 많아야 $${x}+${y}+${z}=${sum}$개가 들어간다.`,
        [
          `$${sum}<${u}$이므로 세 여집합을 서로 겹치지 않게 놓을 수 있다. 이때 최솟값은 $${u}-${sum}=${low}$이다.`,
          "하한을 구했으나 이를 이루는 배치를 빠뜨렸다.",
          "전체에서 각 집합에 빠진 원소를 차례로 다르게 잡아도 된다.",
          `셋째 여집합을 빠뜨려 최솟값을 $${u - x - y}$로 구했다.`,
          undefined,
          { points: 2, evidence: "세 여집합을 겹치지 않게 놓을 근거와 하한" },
        ],
        [
          `교집합은 $A$의 부분집합이므로 $${high}$개를 넘지 못한다. $A$를 $B$와 $C$에 모두 포함시키면 최댓값은 $${high}$이다.`,
          "상한은 맞았으나 이를 이루는 배치를 빠뜨렸다.",
          "세 여집합을 가장 큰 여집합 안에 포개도 된다.",
          `가장 큰 집합의 크기 $${u - z}$를 최댓값으로 썼다.`,
          [0],
          { points: 2, evidence: "상한과 포함관계에 따른 배치" },
        ],
        `따라서 두 값의 곱은 $${high}\\times ${low}=${ans}$이다.`,
      ],
      answerError: `두 값의 합 $${high + low}$을 썼다.`,
    };
  },
  check(slots, form) {
    const [u, a, b, c] = slots.map(int);
    const [p, q, r] = [a, b, c].map((v) => (form ? u - v : v));
    need(0 < p && p < q && q < r && r < u && u <= 100);
    const common = counts(u).flatMap((i) => {
      if (p + q - i > u || i > p) return [];
      return counts(i).filter((j) => j <= r && r - j <= u - i);
    });
    const hi = Math.max(...common),
      lo = Math.min(...common);
    return res(hi * lo, [p], [lo], [hi]);
  },
});
