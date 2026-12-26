import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import type { Marked } from "../../spec";
import { extremes, limit, askBounds, quote } from "./attain";
import { ratio } from "./cells";

type Row = [u: number, a: number, b: number, c: number, k: number];
const rows: Row[] = [
  [36, 28, 31, 23, 0],
  [33, 6, 12, 9, 1],
  [30, 18, 22, 25, 2],
  [28, 8, 13, 10, 3],
];
const expr = "$n(A\\cap B\\cap C)$";
const prompt = ["", "^{C}", "", "^{C}"].map(
  (pow, k) =>
    "원소가 $@$개인 전체집합 $U$의 세 부분집합 $A$, $B$, $C$에 대하여 $n(A" +
    pow +
    ")=@$, $n(B" +
    pow +
    ")=@$, $n(C" +
    pow +
    ")=@$이다. " +
    [
      expr + "의 ",
      expr + "의 ",
      "$n((A\\cap B)-C)=@$이다. " + expr + "의 ",
      "$A\\cup B\\cup C=U$이다. 세 집합 중 정확히 두 집합에 속하는 원소 수의 ",
    ][k] +
    askBounds,
);
function parts(u: number, a: number, b: number, c: number, k: number) {
  const [x, y, z] = k % 2 ? [u - a, u - b, u - c] : [a, b, c];
  const low = Math.max(0, x + y + z - 2 * u),
    high = Math.min(x, y, z);
  return { x, y, z, low, high };
}
function slips(u: number, a: number, b: number, c: number, k: number) {
  const { x, y, z, low, high } = parts(u, a, b, c, k);
  if (k === 2) {
    const ends = [high - 2, x + y - u - 2];
    return [
      [high, low],
      [high + 2, low + 2],
      [high - 2, 0],
      [high, low - 2],
      [high - 2, low],
    ].some((pair) => pair.join() === ends.join())
      ? "추가 조건이 빠져도 같은 값"
      : false;
  }
  if (k === 3) {
    const extra = x + y + z - u;
    if (extra <= 0 || extra % 2 === 0 || high <= Math.floor(extra / 2))
      return "두 판단 분리";
    return [0, extra - Math.floor(extra / 2), extra - 2 * high].includes(
      extra % 2,
    )
      ? "최소 오류"
      : false;
  }
  return [
    [Math.max(x, y, z), low],
    [high, 0],
    [high, Math.max(x + y, x + z, y + z) - u],
    [Math.min(u - x, u - y, u - z), Math.max(0, u - x - y - z)],
  ].some(([h, l]) => h === high && l === low)
    ? "여집합 또는 한 집합 누락"
    : false;
}
export const tripleRange = spec<Row>({
  key: "triple-range",
  title: "세 집합의 겹침 조건과 두 끝의 실현",
  format: "서술형",
  difficulty: "심화중",
  ability: "reasoning",
  concepts: [5],
  pre: ["h2-02-04-c5", "h2-02-05-c2"],
  plan: "공통인 원소와 나머지를 분리해 가능한 두 한계를 정하고 실제 배치를 구성한다.",
  why: "세 영역의 관계와 전체 크기를 함께 사용해 한계를 얻고 주어진 크기를 모두 만족하는 배치를 양쪽에서 따로 보여야 한다.",
  prompt,
  args: [],
  more: {
    domain: "전체 원소 수 28 이상 36 이하, 여집합 또는 각 집합의 크기로 제시",
    when: "포함과 중복, 빠진 조건을 각각 따져 두 경계를 모두 실현할 수 있다.",
    branch: "원래 크기 / 여집합 크기 / 두 곳만 정함 / 합집합 고정",
    load: "세 집합의 원소 수 합과 여덟 부분의 배치",
    count: 4,
    each: () => rows,
    test: slips,
    audit: slips,
    twin: (u, a, b, c) => ratio(u, a, b, c),
    same: (u, a, b, c, k) => {
      const { x, y, z } = parts(u, a, b, c, k);
      return ["triple:" + ratio(u, ...[x, y, z].sort((v, w) => v - w))];
    },
  },
  make(u, a, b, c, k) {
    const { x, y, z, low, high } = parts(u, a, b, c, k);
    const h = [high, high, Math.min(x, y) - 2, 25][k],
      l = [low, low, x + y - u - 2, 1][k];
    const answer = extremes(h, l);
    const rel = `$t=n(A\\cap B\\cap C)$라 하면 $t$는 세 집합의 원소 수 중 가장 작은 수 이하이다. 세 집합 공통 부분은 세 여집합의 합집합 밖에 있다.`;
    const known =
      k % 2
        ? `$n(A)=${u}-${a}=${x}$, $n(B)=${u}-${b}=${y}$, $n(C)=${u}-${c}=${z}$이다.`
        : `세 여집합의 원소 수는 차례로 $${u}-${a}=${u - a}$, $${u}-${b}=${u - b}$, $${u}-${c}=${u - c}$이다.`;
    const criterion: Marked =
      k === 2
        ? [
            "$x=n(A\\cap B)$라 하면 이 중 $C$ 밖에 $2$개가 있어 세 집합 공통은 $x-2$개이다. $40-x\\le 30$이므로 $x\\ge 10$이고 $A\\cap B$가 $A$에 포함되므로 $x\\le 18$이다.",
            "교집합의 범위나 두 원소 수의 관계 중 하나만 옳게 구했다.",
            "각 부분의 수로 겹침과 한계를 나타내도 된다.",
            "두 집합 공통 부분에서 $2$개를 빼지 않아 양 끝을 $18$, $10$으로 정했다.",
            [],
            {
              points: 2,
              evidence: "두 집합의 겹침과 세 곳의 공통 부분의 관계",
            },
          ]
        : k === 3
          ? [
              "세 집합 공통 원소를 $t$개라 하면 두 집합에만 속하는 원소는 $25-2t$개이다. 이는 전체를 한 번씩 제외한 $53-28=25$에서 세 곳 공통을 두 번씩 뺀 수이다.",
              "집합별 합과 전체의 차는 맞으나 세 곳 공통의 중복 횟수를 반영하지 못했다.",
              "각 영역의 수를 따로 세어 식을 얻어도 된다.",
              "세 곳 공통을 한 번만 빼서 $25-t$로 보았다.",
              [],
              { points: 2, evidence: "정확히 두 곳의 수와 세 곳의 수의 관계" },
            ]
          : [
              `${rel} 여집합들을 합치면 중복을 한 번씩만 세므로 그 크기는 세 크기의 합 $${u - x}+${u - y}+${u - z}=${u - low}$ 이하이다.`,
              "한쪽 한계의 관계만 옳게 세웠고 다른 관계는 세우지 못했다.",
              "세 집합의 크기 합이 전체 크기의 두 배에 공통 수를 더한 값 이하이고 교집합은 각 집합에 포함됨을 밝혀도 된다.",
              k
                ? "여집합의 원소 수가 가장 적은 $A$가 원래 세 집합 중에서도 가장 작다고 보았다."
                : "공통 원소가 들어갈 가장 작은 집합의 크기를 거꾸로 정했다.",
              [],
              {
                points: 2,
                evidence: "세 집합 공통 부분의 두 한계에 쓰는 관계",
              },
            ];
    const lowLine = [
      "세 여집합의 합집합은 $26$개 이하이므로 $t\\ge 36-26=10$이다. 여집합을 둘씩 서로소로 두면 합이 전체 크기 이하이므로 최솟값 $10$이 가능하다.",
      "세 여집합의 합집합은 $27$개 이하이므로 $t\\ge 33-27=6$이다. 전체에서 $6$개, $12$개, $9$개를 서로 겹치지 않게 골라 세 여집합으로 놓으면 최솟값은 $6$이다.",
      "$x\\ge 10$이므로 $x-2\\ge 8$이다. 공통 원소를 $10$개로 두고 남은 $20$개로 두 차집합을 채운다. 공통에서 $8$개, 나머지에서 $17$개로 $C$를 만들면 최솟값은 $8$이다.",
      "구하는 수는 음이 아닌 홀수이므로 적어도 $1$이다. 세 집합 공통에 $12$개, $B$, $C$에만 $1$개, 각 집합에만 차례로 $8, 2, 5$개를 두면 최솟값 $1$이 된다.",
    ][k];
    const highLine = [
      "공통 부분은 $C$에 포함되어 $23$개 이하이다. $C$를 $A$와 $B$에 모두 넣고 나머지 $13$개 중 각각 $5$개와 $8$개를 추가하면 최댓값 $23$이 된다.",
      "공통 부분은 $B$에 포함되어 $21$개 이하이다. $B$를 $A$, $C$ 안에 넣고 남은 $12$개에서 각각 $6$개와 $3$개를 추가하면 최댓값 $21$이 된다.",
      "$x\\le 18$이므로 $x-2\\le 16$이다. $A$를 $B$ 안에 둔다. $C$에서 빠질 $30-25=5$개를 $A$ 안의 $2$개와 밖의 $3$개로 정하면 최댓값은 $16$이다.",
      "$t\\ge 0$이므로 $25$개 이하이다. 세 곳 공통을 비우고 $A$, $B$에만 $7$개, $A$, $C$에만 $10$개, $B$, $C$에만 $8$개, $A$에만 $3$개를 두면 최댓값 $25$가 된다.",
    ][k];
    return {
      form: k,
      branch: [
        "세 크기",
        "여집합으로 제시",
        "두 집합만의 겹침 고정",
        "전체를 덮는 세 집합",
      ][k],
      slots: k === 2 ? [u, a, b, c, 2] : [u, a, b, c],
      answer,
      answerError: `두 끝을 바꾸어 ${extremes(l, h)}${quote(h)} 썼다.`,
      steps: [
        ...(k === 2 ? [] : [known]),
        criterion,
        k === 2
          ? "두 한계에서 $C$의 원소를 공통 부분 안팎으로 나눈다."
          : k === 3
            ? "소속 횟수의 합은 $20+15+18=53$이다. 한 원소씩 빼면 정확히 두 곳에 속한 원소는 한 번, 세 곳에 속한 원소는 두 번 남는다."
            : "공통 원소 수의 두 한계가 실제로 가능한지 확인한다.",
        limit(
          "최솟값",
          lowLine,
          [
            "두 여집합만 빼서 $36-8-5=23$으로 정했다.",
            "가장 큰 여집합의 크기 $12$를 최솟값으로 삼았다.",
            "빼야 할 수를 더해 $10+2=12$로 구했다.",
            "홀수인 조건을 놓쳐 $0$도 된다고 보았다.",
          ][k],
          true,
        ),
        limit(
          "최댓값",
          highLine,
          [
            "가장 큰 집합의 크기 $31$을 썼다.",
            "가장 큰 원래 집합의 크기 $27$을 썼다.",
            "공통이 아닌 원소까지 더해 $18+2=20$을 썼다.",
            "공통 부분이 한 개 이상이라 보고 $25-2=23$으로 보았다.",
          ][k],
          true,
        ),
        `따라서 ${answer}이다.`,
      ],
    };
  },
  check(slots, form) {
    const [u, a, b, c, extra] = slots.map(int);
    need(u <= 60 && Math.min(a, b, c) > 0 && Math.max(a, b, c) < u);
    const [x, y, z] = [a, b, c].map((v) => (form % 2 ? u - v : v));
    const possible = new Set<number>();
    // 세 집합 공통, 두 집합에만 있는 세 칸을 정하고 단독 세 칸과 바깥이 모두 가능한지 본다.
    for (const t of range(0, Math.min(x, y, z)))
      for (const ab of range(0, Math.min(x, y) - t)) {
        if (form === 2 && ab !== extra) continue;
        for (const ac of range(0, Math.min(x - t - ab, z - t)))
          for (const bc of range(0, Math.min(y - t - ab, z - t - ac))) {
            const outside =
              u -
              (x -
                t -
                ab -
                ac +
                (y - t - ab - bc) +
                (z - t - ac - bc) +
                ab +
                ac +
                bc +
                t);
            if (outside < 0 || (form === 3 && outside !== 0)) continue;
            possible.add(form === 3 ? ab + ac + bc : t);
          }
      }
    need(possible.size > 0);
    return res(
      extremes(Math.max(...possible), Math.min(...possible)),
      [[26, 27, a + b - u, 25][form]],
      [Math.min(...possible)],
      form === 2 ? [Math.max(...possible), u - z] : [Math.max(...possible)],
    );
  },
});
