import {
  author,
  cm,
  deg,
  eq,
  join,
  list,
  m,
  mark,
  only,
  pair,
  pairs,
  range,
  response,
} from "./shared";

const low = author(4, "심화하");
const middle = author(4, "심화중");
const high = author(4, "심화상");

export const trapezoidFamilies = [
  low({
    key: "sliding-upper-peg",
    title: "평행한 변을 한 쌍만 남기는 윗못",
    insight:
      "가로인 두 변은 고정된다. 좌우 변까지 평행해지는 유일한 너비를 제외하고 윗못을 얼마나 옮겨야 하는지 구한다.",
    prerequisites: ["e4-2-4-2-c1", "e4-1-4-1-c2"],
    prompt:
      "모눈의 서로 다른 가로선 두 줄에서 같은 세로줄을 기준으로 오른쪽 칸 수를 센다. 왼쪽 위와 왼쪽 아래 못은 모두 기준 세로줄에 있다. 오른쪽 아래 못은 기준에서 오른쪽으로 $@$칸이다. 오른쪽 위 못은 처음에 오른쪽으로 $@$칸에 있고, 같은 가로선에서 $@$칸부터 $@$칸까지 중 한 곳에 옮길 수 있다. 네 못을 테두리 순서로 잇는다. 평행한 마주 보는 변이 한 쌍뿐인 사다리꼴이 되도록 오른쪽 위 못을 가장 조금 옮길 때, 가능한 도착 위치를 모두 구하시오. 원래 위치에 둘 수 없다.",
    editions: [
      [6, 5, 5, 9],
      [8, 9, 7, 11],
      [10, 9, 8, 11],
      [12, 12, 10, 14],
    ],
    explain([base, start, a, b]) {
      const allowed = range(a, b).filter((n) => n !== start && n !== base);
      const distances = allowed.map((n) => Math.abs(start - n));
      const least = Math.min(...distances);
      const candidates = allowed.filter((_, i) => distances[i] === least);
      return response(
        `오른쪽 ${list(candidates)}칸 자리`,
        mark(
          `위 두 못을 잇는 변과 아래 두 못을 잇는 변은 서로 다른 가로선에 놓여 평행하다. 따라서 오른쪽 위 못이 허용 자리 어디에 있어도 적어도 한 쌍이 평행하다.`,
          "위아래 변이 한 쌍임을 찾았다.",
          "가로선이 같은 세로줄에 수직임을 들어도 된다.",
          "위아래 변의 길이가 같을 때만 평행하다고 보았다.",
        ),
        mark(
          `왼쪽 변은 세로이다. 오른쪽 아래 못이 ${m(base)}칸 자리에 있으므로 오른쪽 위 못도 거기에 있을 때만 오른쪽 변이 세로가 된다. 이 자리에서는 평행한 쌍이 둘이 되어 조건에 맞지 않는다.`,
          "왼쪽 변이 세로임을 확인했다.",
          "오른쪽 아래 못의 수선이 지나는 윗줄 눈금을 찾아도 된다.",
          "서로 길이가 다른 위아래 변은 평행하지 않다고 보았다.",
        ),
        mark(
          `처음 ${m(start)}칸 자리와 두 쌍이 평행해지는 자리를 제외하면 ${list(allowed)}칸 자리가 남는다. 옮기는 칸 수는 순서대로 ${list(distances)}칸이다. 그중 최소인 ${m(least)}칸을 옮기는 ${list(candidates)}칸 자리가 답이다.`,
          "허용된 후보의 이동 칸 수를 하나 이상 구했다.",
          "처음 자리에서 양쪽으로 한 칸씩 범위를 넓혀 처음 허용되는 자리를 모두 찾아도 된다.",
          "허용 범위 밖의 자리를 포함했다.",
        ),
      );
    },
    check([base, start, a, b]) {
      const qs = range(a, b).filter((x) => x !== base && x !== start);
      const distance = Math.min(...qs.map((x) => Math.abs(x - start)));
      const candidates = qs.filter((x) => Math.abs(x - start) === distance);
      return [
        `오른쪽 ${list(candidates)}칸 자리`,
        "서로 다른 가로선",
        m(base) + "칸",
        list(candidates),
      ];
    },
  }),
  low({
    key: "trim-right-triangle",
    title: "모눈 직각삼각형에서 남기는 사다리꼴",
    insight:
      "모눈에서 짧아지는 가로 폭을 세어 남길 사다리꼴의 위쪽 변 길이를 먼저 정한다. 양옆이 같은 방향을 향하지 않는 이유를 확인한다.",
    prerequisites: ["e3-1-2-3-c1", "e4-2-4-2-c1"],
    prompt:
      "한 칸이 $1$ cm인 모눈 위의 직각삼각형은 밑변이 가로, 왼쪽 변이 세로이고 두 변은 각각 $@$ cm이다. 나머지 비스듬한 변은 위로 한 칸 갈 때마다 왼쪽으로 한 칸 가는 직선 위에 있다. 밑변보다 $@$칸 위에서 가로로 잘라 꼭대기의 삼각형을 떼어 낸다. 남은 사각형에서 평행한 두 변의 길이를 짧은 것부터 쓰고 어떤 사각형인지 설명하시오.",
    editions: [
      [9, 3],
      [11, 4],
      [14, 5],
      [16, 6],
    ],
    explain([n, h]) {
      const top = n - h;
      return response(
        `${cm(top)}, ${cm(n)}, 사다리꼴`,
        mark(
          `비스듬한 변을 따라 밑변에서 위로 ${m(h)}칸 가면 왼쪽으로도 ${m(h)}칸 옮겨진다. 따라서 가로로 자른 윗변은 밑변보다 ${cm(h)} 짧다.`,
          "위로 한 칸 갈 때 가로로도 한 칸 줄어듦을 밝혔다.",
          "비스듬한 변에서 밑변부터 한 줄씩 올라가 폭을 세어도 된다.",
          "잘라 낸 높이를 남은 윗변 길이로 썼다.",
        ),
        mark(
          `아래는 처음 밑변인 ${cm(n)}이고 위는 ${eq(`${n}-${h}`, top)} cm이다. 서로 다른 가로선에 놓인 이 두 변은 평행하다.`,
          "남은 두 가로 변의 길이 중 하나를 구했다.",
          "절단면 위의 작은 직각삼각형 높이로 짧은 변을 확인해도 된다.",
          "위쪽 변과 왼쪽 변을 평행한 짝으로 골랐다.",
        ),
        mark(
          "두 가로 변은 서로 마주 보고 평행하므로 남은 도형은 사다리꼴이다. 왼쪽 변은 세로이고 오른쪽 변은 비스듬하므로 두 옆변은 평행하지 않다.",
          "사다리꼴의 기준인 마주 보는 평행한 변을 짚었다.",
          "옆변을 곧게 이어 처음 삼각형의 꼭대기에서 만남을 보여도 된다.",
          "평행한 변이 두 쌍이어야 사다리꼴이라고 보았다.",
        ),
      );
    },
    check([n, h]) {
      const widths = range(0, n).toReversed();
      return [
        `${cm(widths[h])}, ${cm(widths[0])}, 사다리꼴`,
        m(h) + "칸",
        `=${widths[h]}$`,
        "서로 마주 보고 평행",
      ];
    },
  }),
  middle({
    key: "trapezoids-from-tile-swap",
    title: "사다리꼴의 두 변 기록을 바꾸어 붙인 카드",
    insight:
      "테두리를 유지하면서 카드의 기록 전체가 이동하는 대신 두 장의 한쪽 기록만 뒤섞인 경우를 되돌린다. 평행의 두 짝을 나눠 바뀌는 분류를 설명한다.",
    prerequisites: ["e4-2-4-2-c1", "e4-1-2-2-c1"],
    prompt:
      "사각형의 마주 보는 두 쌍을 위아래와 양옆으로 부른다. 카드 가와 나에는 각 변이 놓인 직선의 방향을 반 바퀴 안의 같은 기준 각도로 적었다. 가의 위·아래 방향은 $@^\\circ$, $@^\\circ$, 양옆은 $@^\\circ$, $@^\\circ$이다. 나의 위·아래 방향은 $@^\\circ$, $@^\\circ$, 양옆은 $@^\\circ$, $@^\\circ$이다. 위쪽 변 기록 두 개가 서로 바뀌어 적혔다. 이 기록을 바로잡기 전과 바로잡은 뒤 각각 사다리꼴로 판정되는 카드를 모두 쓰시오. 방향 눈금이 같은 마주 보는 변은 평행하다.",
    editions: [
      [10, 30, 80, 110, 30, 10, 82, 105],
      [10, 30, 80, 80, 30, 10, 82, 105],
      [10, 45, 80, 110, 45, 32, 89, 99],
      [25, 40, 91, 104, 40, 25, 105, 105],
    ],
    explain([a, b, s, t, c, d, u, v]) {
      const names = ["가", "나"];
      const before = [a === b || s === t, c === d || u === v],
        after = [c === b || s === t, a === d || u === v];
      const show = (mask: readonly boolean[]) =>
        join(names.filter((_, i) => mask[i])) || "없음";
      return response(
        `바로잡기 전 ${show(before)}, 뒤 ${show(after)}`,
        mark(
          `서로 마주 보는 위·아래끼리, 양옆끼리 방향을 대조한다. 바로잡기 전 위·아래는 가에서 ${deg(a)}와 ${deg(b)}, 나에서 ${deg(c)}와 ${deg(d)}로 서로 다르다. 양옆이 같은 카드만 사다리꼴이므로 결과는 ${show(before)}이다.`,
          "분류에 쓸 마주 보는 두 짝을 구별했다.",
          "각 카드의 마주 보는 방향을 두 줄에 정리해 같은 값에 표시해도 된다.",
          "이웃한 변끼리 대조했다.",
        ),
        mark(
          `위쪽 기록만 맞바꾸면 가의 위·아래 방향은 ${deg(c)}와 ${deg(b)}, 나의 위·아래 방향은 ${deg(a)}와 ${deg(d)}가 된다. 양옆 방향은 가가 ${deg(s)}와 ${deg(t)}, 나가 ${deg(u)}와 ${deg(v)}로 그대로이다.`,
          "위쪽 기록만 맞바꿨다.",
          "기록표에서 위쪽 칸 두 개만 위치를 바꾸어도 된다.",
          "아래쪽 또는 양옆 기록까지 맞바꾸었다.",
        ),
        mark(
          `바로잡은 뒤의 가는 ${after[0] ? "적어도 한 쌍이 평행하여 사다리꼴이다" : "두 쌍 다 평행하지 않다"}. 나는 ${after[1] ? "적어도 한 쌍이 평행하여 사다리꼴이다" : "두 쌍 다 평행하지 않다"}. 한 쌍이라도 있는 카드를 모두 고르면 ${show(after)}이다.`,
          "바로잡은 기록에서 평행한 한 쌍을 찾았다.",
          "두 카드의 두 쌍에 각각 표시하고 하나라도 표시된 카드를 골라도 된다.",
          "두 쌍이 모두 평행한 카드를 제외했다.",
        ),
      );
    },
    check([a, b, s, t, c, d, u, v]) {
      function labels(rows: readonly (readonly number[])[]) {
        return (
          join(
            rows.flatMap(([x, y, L, R], i) =>
              new Set([x, y]).size === 1 || new Set([L, R]).size === 1
                ? [["가", "나"][i]]
                : [],
            ),
          ) || "없음"
        );
      }
      const before = labels([
          [a, b, s, t],
          [c, d, u, v],
        ]),
        after = labels([
          [c, b, s, t],
          [a, d, u, v],
        ]);
      return [
        `바로잡기 전 ${before}, 뒤 ${after}`,
        `결과는 ${before}`,
        deg(c),
        `고르면 ${after}`,
      ];
    },
  }),
  middle({
    key: "trapezoid-survey-cards",
    title: "사다리꼴 울타리의 한쪽 변 다시 고르기",
    insight:
      "한 쌍이 평행인 울타리에서 양옆까지 평행할 조건을 거리의 차로 확인한다. 넓이나 각도 대신 변의 이동으로 분류한다.",
    prerequisites: ["e4-1-4-2-c3", "e4-1-4-1-c2"],
    prompt:
      "모눈의 두 가로선에 왼쪽부터 번호가 붙은 칸 간격 눈금이 있다. 아래 두 꼭짓점은 $@$번과 $@$번에 놓인다. 위쪽 왼편 꼭짓점은 $@$번에 놓고, 위쪽 오른편 꼭짓점은 $@$번, $@$번, $@$번 중 하나에 놓는다. 위쪽과 아래쪽에서 각각 좌우 순서대로 이어 사각형을 만든다. 양옆 변이 두 가로선을 지날 때 왼쪽에서 오른쪽으로 기우는 칸 수가 서로 같으면 양옆도 평행하다. 평행한 변이 한 쌍뿐인 사다리꼴을 만드는 위쪽 오른편 눈금을 모두 쓰시오.",
    editions: [
      [3, 9, 5, 10, 11, 13],
      [4, 12, 7, 14, 15, 17],
      [3, 11, 8, 13, 16, 19],
      [5, 15, 7, 13, 17, 20],
    ],
    explain([a, b, c, x, y, z]) {
      const shift = c - a,
        reject = b + shift,
        keep = [x, y, z].filter((n) => n !== reject);
      return response(
        `${list(keep)}번`,
        mark(
          `위와 아래의 변은 서로 다른 가로선 위에 있어 평행이다. 왼쪽 옆변은 아래에서 위로 갈 때 오른쪽으로 ${eq(`${c}-${a}`, shift)}칸 기운다.`,
          "위아래의 평행한 짝을 먼저 확인했다.",
          "아래 왼편과 위 왼편의 세로줄 사이를 세어도 된다.",
          "왼쪽 옆변이 수직이라고 보았다.",
        ),
        mark(
          `오른쪽 옆변도 같은 방향으로 ${m(shift)}칸 기울 때 두 옆변이 평행하다. 아래 오른편이 ${m(b)}번이므로 이때 위 오른편은 ${eq(`${b}+${shift}`, reject)}번이다.`,
          "양옆이 평행하려면 가로 움직임이 같음을 밝혔다.",
          "왼쪽 옆변을 아래 오른편 꼭짓점으로 밀어 끝의 눈금을 찾아도 된다.",
          "위 왼편을 기준으로 오른쪽 옆변의 이동을 셌다.",
        ),
        mark(
          `${m(reject)}번에서는 두 쌍이 모두 평행하다. 나머지 ${list(keep)}번에서는 양옆은 평행하지 않지만 위아래가 평행하므로 한 쌍뿐인 사다리꼴이다.`,
          "후보에서 두 쌍이 평행한 자리를 제외했다.",
          "후보를 하나씩 대입해 양옆의 움직임을 직접 비교해도 된다.",
          "위아래의 평행도 사라진다고 판단했다.",
        ),
      );
    },
    check([a, b, c, x, y, z]) {
      const keep = [x, y, z].filter((k) => k - c !== b - a);
      return [`${list(keep)}번`, `=${c - a}$`, `=${c + (b - a)}$`, list(keep)];
    },
  }),
  high({
    key: "bounded-trapezoid-peg-pairs",
    title: "너비 제한을 지키는 위쪽 두 못의 조합",
    insight:
      "위쪽 양끝을 함께 고르는 문제에서 폭과 평행의 두 조건을 차례로 적용한다. 위쪽을 통째로 민 경우까지 살펴 빠짐없이 센다.",
    prerequisites: ["e4-2-4-2-c1", "e4-1-4-2-c3"],
    prompt:
      "모눈의 아래 가로선에서 왼쪽 못은 $1$번, 오른쪽 못은 $@$번에 있다. 같은 번호 방법을 쓰는 위 가로선에서 우선 왼쪽 못은 $@$번부터 $@$번까지, 오른쪽 못은 $@$번부터 $@$번까지에서 각각 정한다. 각 꼭짓점을 테두리 순서로 잇는다. 위 변은 $@$칸 이상이어야 하고 평행한 변은 한 쌍뿐이어야 한다. 위와 아래 변의 길이가 같으면 양옆은 같은 가로 칸 수로 기울어 서로 평행하다. 위 왼쪽과 오른쪽 못의 번호를 짝지어 가능한 것을 모두 구하시오.",
    editions: [
      [6, 2, 4, 6, 8, 4],
      [7, 3, 5, 8, 10, 5],
      [8, 4, 6, 9, 12, 5],
      [9, 3, 5, 9, 12, 6],
    ],
    explain([bottom, a, b, c, d, min]) {
      const width = bottom - 1;
      const left = range(a, b);
      const pool = left.flatMap((l) =>
        range(c, d)
          .filter((r) => r - l >= min)
          .map((r) => [l, r]),
      );
      const excluded = pool.filter(([l, r]) => r - l === width);
      const keep = pool.filter(([l, r]) => r - l !== width);
      const show = (xs: readonly (readonly number[])[]) =>
        join(xs.map(([l, r]) => pair(l, r)));
      return response(
        show(keep),
        mark(
          `위·아래 변은 가로선 위에 있어 항상 평행이다. 아래 변은 ${eq(`${bottom}-1`, width)}칸이다. 위의 너비가 이와 같으면 양옆도 평행하여 제외한다.`,
          "평행한 한 쌍과 제외해야 할 위쪽 길이를 알아냈다.",
          "아래 변을 위쪽으로 밀어 같은 위치의 양쪽 옆변을 살펴도 된다.",
          "위 변과 아래 변의 길이가 같아야 사다리꼴이라고 보았다.",
        ),
        mark(
          `위 왼쪽 못을 먼저 살핀다. ${left.map((l) => `${m(l)}번이면 오른쪽은 적어도 ${eq(`${l}+${min}`, l + min)}번`).join(", ")}이다. 오른쪽 시작과 끝 범위도 적용하면 ${show(pool)}이 후보이다.`,
          "왼쪽 못 하나에서 오른쪽 못의 최소 번호를 구했다.",
          "오른쪽 못의 번호를 고정하고 가능한 왼쪽 번호를 거꾸로 찾아도 된다.",
          "위 변의 길이가 최소보다 짧은 짝도 적었다.",
        ),
        mark(
          `이 중 두 번호의 차가 아래 폭인 ${m(width)}칸인 ${show(excluded)}을 빼면 ${show(keep)}이 남는다. 왼쪽 못마다 가능한 오른쪽 못을 전부 검사했으므로 빠진 짝은 없다.`,
          "위와 아래 길이가 같은 짝을 한 개 이상 제외했다.",
          "두 옆변이 움직인 가로 칸 수를 직접 비교해 지워도 된다.",
          "평행한 쌍이 둘인 짝을 남겼다.",
        ),
      );
    },
    check([bottom, a, b, c, d, min]) {
      const qs = pairs(range(a, d)).filter(
        ([l, r]) => l <= b && r >= c && r - l >= min,
      );
      const show = (xs: readonly (readonly number[])[]) =>
        join(xs.map(([l, r]) => pair(l, r)));
      return [
        show(qs.filter(([l, r]) => r - bottom !== l - 1)),
        `=${bottom - 1}$`,
        show(qs),
        show(qs.filter(([l, r]) => r - bottom === l - 1)),
      ];
    },
  }),
  high({
    key: "mixed-length-tops",
    title: "막대 재고로 만드는 두 종류의 사다리꼴",
    insight:
      "위아래 길이의 같고 다름을 양옆의 평행으로 연결한다. 같은 길이 짝 선택에 따라 재고가 달라지는 문제에서 아랫변의 합과 너비 차가 따로 후보를 지운다.",
    prerequisites: ["e4-2-4-2-c1", "e4-1-4-1-c2"],
    prompt:
      "길이가 $@$ cm인 막대 두 개와 $@$ cm인 막대 두 개, $@$ cm인 막대 한 개와 $@$ cm인 막대 한 개가 있다. 네 개만 골라 사다리꼴 두 개의 가로 윗변과 가로 아랫변으로 쓴다. 막대는 자르지 않고 한 번만 쓴다. 각 사다리꼴의 왼쪽 두 꼭짓점은 같은 세로선 위에 놓고, 오른쪽 두 꼭짓점도 곧게 잇는다. 아랫변은 윗변보다 짧지 않게 놓는다. 한 도형은 평행한 변이 두 쌍이고, 다른 도형은 한 쌍뿐이다. 아랫변 길이의 합은 $@$ cm이고, 한 쌍뿐인 도형의 윗변과 아랫변의 길이 차는 $@$ cm 이하여야 한다. 두 도형의 윗변과 아랫변을 각각 구하시오.",
    editions: [
      [4, 6, 3, 9, 10, 2],
      [4, 7, 10, 13, 17, 3],
      [6, 9, 2, 12, 15, 4],
      [5, 8, 12, 17, 22, 5],
    ],
    explain([a, b, c, d, total, cap]) {
      const rows = [a, b].flatMap((same) =>
        pairs([same === a ? b : a, c, d].sort((x, y) => x - y)).map(
          ([u, v]) => ({ same, u, v, bottoms: same + v }),
        ),
      );
      const budget = rows.filter((row) => row.bottoms === total);
      const { same, u, v } = only(budget.filter((row) => row.v - row.u <= cap));
      return response(
        `두 쌍 ${pair(same, same)} cm, 한 쌍 ${pair(u, v)} cm`,
        mark(
          `가로인 두 변은 평행하다. 오른쪽 변도 왼쪽 변처럼 세로가 되려면 두 막대가 같은 길이여야 한다. 따라서 두 쌍이 평행한 도형의 윗변과 아랫변을 ${cm(a)}씩, 또는 ${cm(b)}씩으로 정한다. 남은 막대에서 길이가 다른 짝을 골라 짧은 것을 위에 놓는다.`,
          "양옆까지 평행하려면 두 막대 길이가 같음을 밝혔다.",
          "왼쪽 끝을 맞추고 오른쪽 끝이 일치하는지 살펴도 된다.",
          "위아래가 평행한 도형에서는 양옆도 항상 평행하다고 보았다.",
        ),
        mark(
          `두 쌍인 도형의 한 변, 한 쌍인 도형의 윗변과 아랫변 순으로 후보를 적는다. ${rows.map((row) => `${m(`(${row.same}, ${row.u}, ${row.v})`)}의 아랫변 합은 ${eq(`${row.same}+${row.v}`, row.bottoms)} cm`).join(". ")}이다. 이 중 아랫변 합이 ${cm(total)}인 후보의 수는 ${m(budget.length)}이다.`,
          "재고를 고려한 배치에서 아랫변의 합을 검사했다.",
          "두 쌍인 도형의 아랫변을 먼저 정하고 합에서 빼어 다른 아랫변을 찾아도 된다.",
          "쓰고 남은 막대 중 하나를 이미 사용한 길이와 같은 것으로 세었다.",
        ),
        mark(
          `남은 후보의 길이 차는 차례로 ${budget.map((row) => eq(`${row.v}-${row.u}`, row.v - row.u)).join(", ")} cm이다. ${cm(cap)} 이하인 짝은 ${pair(u, v)} cm뿐이고 이때 같은 길이 짝은 ${pair(same, same)} cm이다.`,
          "각 후보에서 길이 차를 따져 조건에 맞는 짝을 골랐다.",
          "아랫변에서 길이 차의 상한을 빼고 윗변이 그 길이 이상인지 비교해도 된다.",
          "길이 차의 상한을 아랫변 길이의 상한으로 읽었다.",
        ),
      );
    },
    check([a, b, c, d, total, cap]) {
      const all = [a, a, b, b, c, d];
      const opts = all.flatMap((x, i) =>
        all.flatMap((y, j) =>
          i < j && x === y
            ? all.flatMap((u, k) =>
                all.flatMap((v, l) =>
                  new Set([i, j, k, l]).size === 4 && u < v && x + v === total
                    ? [[x, u, v]]
                    : [],
                ),
              )
            : [],
        ),
      );
      const unique = [
        ...new Map(opts.map((row) => [row.join(), row])).values(),
      ];
      const [same, u, v] = only(unique.filter(([, u, v]) => v - u <= cap));
      return [
        `두 쌍 ${pair(same, same)} cm, 한 쌍 ${pair(u, v)} cm`,
        "같은 길이",
        m(unique.length) + "이다",
        pair(u, v),
      ];
    },
  }),
];
