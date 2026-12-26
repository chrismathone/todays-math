import { int, need, res } from "../../check";
import { counts, guard, ratio } from "./cells";
import { spec } from "../../spec";

function bounds(u: number, a: number, b: number) {
  const s = a + b,
    lo = Math.max(0, s - u),
    hi = a,
    small = Math.abs(u - s),
    big = u - b + a;
  return { s, lo, hi, small, big, ans: big * small };
}
function wrong(u: number, a: number, b: number) {
  const { s, lo, hi, small, big, ans } = bounds(u, a, b);
  if (!(a < b && b < u && s !== u)) return "경계";
  return guard(
    ans,
    [u, a, b],
    [
      big + small,
      (u - s + lo) * (u - s + hi),
      (u - s + 2 * b) * small,
      (lo ? u - s : u - s + 2) * big,
      big * big,
      small * small,
      (s - 2 * lo) * (s - 2 * hi),
    ],
  );
}

type Row = [u: number, a: number, b: number];
const rows: Row[] = [
  [31, 8, 13],
  [27, 14, 19],
  [38, 11, 21],
  [37, 18, 25],
];

export const exclusiveRange = spec<Row>({
  key: "exclusive-range",
  title: "두 집합에 모두 속하거나 어느 쪽에도 속하지 않는 원소 수의 범위",
  format: "서술형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "공통 원소의 수가 변할 때 두 집합에 공통이거나 두 집합 밖에 있는 원소의 수가 얼마나 달라지는지 살피고 양 끝을 이루는 배치를 찾는다.",
  why: "전체집합에 두 집합을 겹치지 않게 놓을 수 있는지 가린 뒤 겹침의 두 한계를 실제로 이루어야 한다.",
  prompt:
    "원소가 $@$개인 전체집합 $U$의 두 부분집합 $A$, $B$가 $n(A)=@$, $n(B)=@$를 만족시킨다. $n(A\\cap B)+n((A\\cup B)^{C})$의 최댓값과 최솟값의 곱을 구하고, 두 값이 각각 어떤 배치에서 얻어지는지 풀이 과정에 쓰시오.",
  args: [],
  more: {
    domain: "전체는 27개 이상 38개 이하, 첫 집합이 둘째보다 작다.",
    when: "크기의 합과 전체의 크기가 다르고 두 끝의 곱이 잘못 센 값과 다르다.",
    branch: "겹침 없이 배치 / 겹침이 필수",
    load: "정수의 범위와 두 자리 수의 곱",
    count: 4,
    each: () => rows,
    test(u, a, b) {
      return wrong(u, a, b);
    },
    audit: wrong,
    twin: (u, a, b) => ratio(u, a, b),
    same: (u, a, b) => ["range:" + ratio(u, a, b)],
  },
  make(u, a, b) {
    const { s, lo, hi, small, big, ans } = bounds(u, a, b);
    return {
      branch: lo ? "겹침 필수" : "서로소 가능",
      slots: [u, a, b],
      answer: `$${ans}$`,
      steps: [
        `$x=n(A\\cap B)$라 하면 $n(A\\cup B)=${a}+${b}-x=${s}-x$이다.`,
        [
          `전체 원소가 $${u}$개이고 합집합 밖에 $${u}-(${s}-x)$개가 있으므로 구하는 합은 $${u}-${s}+2x$로 $x$가 커질수록 커진다.`,
          "합집합의 크기를 옳게 나타냈으나 그 밖의 원소 수를 구하지 못했다.",
          "세 칸을 따로 세어 한쪽에만 속한 수를 전체에서 빼도 된다.",
          `공통 원소를 빠뜨려 $${u}-(${s}-x)$로 놓았다.`,
          [],
          { points: 2, evidence: "두 집합의 합과 교집합의 관계" },
        ],
        lo
          ? `$n(A\\cup B)=${s}-x\\le ${u}$이므로 $x\\ge ${lo}$이다.`
          : `$${s}<${u}$이므로 두 집합이 겹치지 않게 놓을 수 있다.`,
        [
          lo
            ? `$B$ 밖의 $${u - b}$개와 안의 $${lo}$개로 $A$를 만들면 최솟값은 $${u}-${s}+2\\times ${lo}=${small}$이다.`
            : `$B$ 밖에서 $${a}$개를 골라 $A$로 두면 $x=0$이므로 최솟값은 $${u}-${s}=${small}$이다.`,
          "겹침의 하한을 옳게 구했으나 배치나 최솟값을 빠뜨렸다.",
          "벤다이어그램의 각 칸에 수를 적어도 된다.",
          lo
            ? `겹침을 무시해 최솟값을 $${u - s}$로 정했다.`
            : `두 집합이 반드시 겹친다고 보아 최솟값을 $${u - s + 2}$로 정했다.`,
          undefined,
          { points: 2, evidence: "최소 겹침의 근거와 배치" },
        ],
        [
          `$x\\le ${hi}$이고 $B$ 안에서 $${a}$개를 골라 $A$로 두면 $x=${hi}$이므로 최댓값은 $${u}-${s}+2\\times ${hi}=${big}$이다.`,
          "겹침의 상한은 맞았으나 배치나 최댓값이 빠졌다.",
          "작은 집합을 큰 집합에 넣은 그림도 된다.",
          `교집합의 크기를 큰 집합의 크기로 보아 $${u}-${s}+2\\times ${b}=${u - a + b}$로 구했다.`,
          [0],
          { points: 2, evidence: "최대 겹침의 근거와 배치" },
        ],
        `따라서 두 값의 곱은 $${big}\\times ${small}=${ans}$이다.`,
      ],
      answerError: `두 값의 곱 대신 합 $${big + small}$을 썼다.`,
    };
  },
  check(slots) {
    const [u, a, b] = slots.map(int);
    need(a > 0 && a < b && b < u && u <= 200);
    const values = counts(u)
      .filter((left) => left <= a && left + b <= u)
      .map((left) => u - b - left + (a - left));
    const low = Math.min(...values),
      high = Math.max(...values);
    return res(low * high, [u], [low], [high]);
  },
});
