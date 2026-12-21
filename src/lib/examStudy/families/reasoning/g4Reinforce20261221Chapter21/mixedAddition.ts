import {
  family,
  judged,
  line,
  list,
  mixed,
  mixedSlots,
  n,
  only,
  pieces,
  range,
  regroup,
  requireCondition,
  slots,
  whole,
} from "./shared";

const d = 10;
const amount = mixedSlots(d);
const part = slots(d);
const toPieces = (units: number, rest: number) => units * d + rest;
const readMixed = "e3-2-4-5-c2";
const regroupMixed = "e3-2-4-5-c3";
const compareMixed = "e3-2-4-6-c2";

export const mixedAddition = [
  family({
    key: "container-overflow-or-room",
    lesson: 3,
    difficulty: "심화하",
    title: "두 병을 비울 때 공간이 남는지 넘치는지 판단하기",
    insight:
      "두 대분수의 합을 올림까지 처리한 뒤 통의 용량과 비교한다. 합의 위치에 따라 남는 공간과 넘친 양의 뜻이 달라진다.",
    prerequisites: [compareMixed, regroupMixed],
    prompt: `빈 통의 용량은 ${amount} L이다. ${amount} L와 ${amount} L가 들어 있는 두 병을 이 통에 모두 비운다. 두 병 전체의 양을 구하고 그릇에 딱 맞게 채워지는지, 덜 차는지, 넘치는지를 판단하시오. 덜 차면 남은 공간의 양을, 넘치면 넘친 양을 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [5, 2, 2, 7, 2, 6],
      [6, 5, 2, 8, 3, 4],
      [5, 4, 1, 6, 3, 8],
      [7, 1, 3, 9, 3, 5],
    ],
    work([w, r, a, b, c, e]) {
      const capacity = toPieces(w, r),
        x = toPieces(a, b),
        y = toPieces(c, e);
      const total = x + y;
      const gap = Math.abs(total - capacity);
      const ending =
        gap === 0
          ? "딱 맞음"
          : `${total > capacity ? "넘친 양" : "남은 공간"} ${mixed(gap, d)} L`;
      const direction = total === capacity ? "=" : total > capacity ? ">" : "<";
      return judged(
        `합 ${mixed(total, d)} L, ${ending}`,
        line(
          `두 병을 합친다. ${regroup(x, y, d)} 이 수가 통에 부으려는 전체 양이다.`,
          "두 분수 부분의 조각 수를 합친다.",
          "두 병을 각각 작은 조각의 수로 바꿔 더한다.",
          "올림 후에도 모였던 작은 조각을 모두 남겨 두었다.",
        ),
        line(
          `전체 양 ${mixed(total, d)} L와 통의 용량 ${mixed(capacity, d)} L를 같은 크기의 조각으로 세면 각각 ${n(total)}개와 ${n(capacity)}개이다. ${n(`${total}${direction}${capacity}`)}이므로 ${total === capacity ? "통에 딱 맞는다" : total > capacity ? "통에서 넘친다" : "통에 공간이 남는다"}.`,
          "합과 통의 용량을 비교할 두 양으로 찾는다.",
          "올림이 끝난 대분수의 자연수 부분부터 비교한다.",
          "각 병이 통보다 작으므로 두 병을 모두 부어도 넘치지 않는다고 한다.",
        ),
        line(
          `${gap === 0 ? `두 조각 수의 차가 ${n(0)}이므로 남는 공간도 넘치는 물도 없다.` : `큰 조각 수에서 작은 수를 빼면 ${n(`${Math.max(total, capacity)}-${Math.min(total, capacity)}=${gap}`)}조각이다. 따라서 ${total > capacity ? "넘치는 양" : "남은 공간"}은 ${mixed(gap, d)} L이다.`}`,
          "차의 조각 수는 구하나 그 양의 뜻을 설명하지 못한다.",
          "한 통을 정확히 채울 때까지 필요한 양 또는 넘은 양을 하나씩 센다.",
          "전체 양이 넘친 양이라고 한다.",
        ),
      );
    },
  }),
  family({
    key: "whole-roll-share",
    lesson: 3,
    difficulty: "심화하",
    title: "두 상자의 끈을 모아 온전한 두루마리씩 나누기",
    insight:
      "작은 조각까지 모아 온전한 두루마리를 먼저 최대한 만들고, 완성된 두루마리 수를 인원수로 나누어 나누지 못한 두 종류의 양을 구한다.",
    prerequisites: [regroupMixed, "e3-2-2-3-c3"],
    prompt: `두 상자에 같은 끈이 두루마리 ${amount}개 분량, ${amount}개 분량 있다. 각 수의 자연수 부분은 온전한 두루마리 수이다. 나머지 조각은 이어서 온전한 한 두루마리 길이가 되면 온전한 두루마리로 쳐 준다. 모든 양을 모아 $@$모둠에 온전한 두루마리를 같은 수만큼 되도록 많이 나누어 준다. 모둠마다 받는 온전한 두루마리 수와 나누어 준 뒤 남은 끈 전체가 두루마리 몇 개 분량인지 쓰시오. 풀이 과정도 쓰시오.`,
    editions: [
      [3, 8, 4, 6, 3],
      [4, 3, 5, 9, 4],
      [2, 7, 2, 8, 5],
      [5, 6, 7, 7, 4],
    ],
    work([a, b, c, e, groups]) {
      const x = toPieces(a, b),
        y = toPieces(c, e);
      const total = x + y,
        full = whole(total, d),
        loose = total % d;
      const each = Math.floor(full / groups),
        leftover = full % groups;
      return judged(
        `모둠마다 ${n(each)}개, 남은 끈 ${mixed(leftover * d + loose, d)}개 분량`,
        line(
          `두 상자의 끈을 합친다. ${regroup(x, y, d)} 온전한 두루마리가 ${n(full)}개이고 작은 조각이 ${n(loose)}개이다.`,
          "온전한 두루마리와 작은 조각을 따로 합친다.",
          "전체를 작은 조각으로 세어 열 조각씩 한 두루마리로 묶는다.",
          "각 상자의 작은 조각이 한 두루마리보다 짧으므로 합쳐도 한 두루마리가 될 수 없다고 한다.",
        ),
        line(
          `온전한 두루마리 ${n(full)}개를 ${n(groups)}모둠에 나누면 한 모둠에 ${n(each)}개씩 주고 ${n(leftover)}개가 남는다. ${n(String.raw`${groups}\times${each}+${leftover}=${full}`)}이고 남은 ${n(leftover)}개는 모둠 수보다 작아 한 개씩 더 줄 수 없다.`,
          "모둠마다 줄 수 있는 두루마리 수는 찾으나 남은 개수를 못 구한다.",
          "모든 모둠에 한 개씩 돌려 주다가 더 돌릴 수 없을 때 멈춘다.",
          "분수 부분의 조각도 한 모둠에 온전한 두루마리 하나로 준다.",
        ),
        line(
          `나누고 남은 것은 온전한 두루마리 ${n(leftover)}개와 작은 조각 ${n(loose)}개이다. 그러므로 남은 끈 전체는 ${mixed(leftover * d + loose, d)}개 분량이다.`,
          "남은 온전한 두루마리나 작은 조각 중 한쪽만 쓴다.",
          "처음 합에서 나눈 온전한 두루마리 수만 덜어 낸다.",
          "작은 조각을 앞에서 나누어 주었다고 보고 남은 양에서 빼 버린다.",
        ),
      );
    },
  }),
  family({
    key: "whole-only-vs-exact-estimate",
    lesson: 3,
    difficulty: "심화중",
    title: "자연수 부분만 적은 표가 바꾸는 비교 결과",
    insight:
      "각 항목에서 분수 부분을 버린 표와 실제의 합을 따로 만든다. 기록의 차이와 실제 차이가 뒤집히거나 동률이 풀리는 원인을 올림으로 밝힌다.",
    prerequisites: [compareMixed, regroupMixed],
    prompt: `작업실 가에서 사용한 두 양은 ${amount} L와 ${amount} L이고 작업실 나의 두 양은 ${amount} L와 ${amount} L이다. 담당자는 각 양의 자연수 부분만 표에 적어 작업실마다 두 수를 더했다. 표에 따르면 어느 작업실이 더 많이 썼는지 또는 같은지, 실제로는 어느 쪽이 얼마나 더 많이 썼는지 구하시오. 표와 실제 판단의 관계도 설명하시오.`,
    editions: [
      [1, 8, 2, 7, 2, 1, 2, 2],
      [2, 2, 2, 1, 1, 9, 2, 7],
      [2, 6, 1, 8, 1, 3, 2, 8],
      [3, 7, 2, 6, 2, 9, 3, 8],
    ],
    work([a, b, c, e, g, h, i, j]) {
      const estimateA = a + c,
        estimateB = g + i;
      const x = toPieces(a, b),
        y = toPieces(c, e),
        u = toPieces(g, h),
        v = toPieces(i, j);
      const actualA = x + y,
        actualB = u + v;
      requireCondition(actualA !== actualB);
      const estimate =
        estimateA === estimateB ? "같음" : estimateA > estimateB ? "가" : "나";
      const actual = actualA > actualB ? "가" : "나";
      const gap = Math.abs(actualA - actualB);
      return judged(
        `표는 ${estimate}, 실제는 ${actual}가 ${mixed(gap, d)} L 더 사용`,
        line(
          `표에서는 가가 ${n(`${a}+${c}=${estimateA}`)}, 나가 ${n(`${g}+${i}=${estimateB}`)}이다. 분수 부분을 입력하지 않았으므로 표의 판단은 ${estimate}이다.`,
          "한 작업실의 표에 적힌 두 수를 더한다.",
          "각 사용량에서 자연수 부분만 골라 두 줄로 적는다.",
          "분수 부분을 먼저 합쳐 올린 뒤 표에 반영한다.",
        ),
        line(
          `실제 가의 양을 합친다. ${regroup(x, y, d)} 실제 나의 양도 합친다. ${regroup(u, v, d)} 두 합은 각각 ${mixed(actualA, d)} L와 ${mixed(actualB, d)} L이다.`,
          "한 작업실의 실제 합을 올림까지 바르게 계산한다.",
          "작은 조각으로 통일해 두 합을 구한 다음 대분수로 바꾼다.",
          "두 합에서 분수 부분을 빼고 자연수 부분만 비교한다.",
        ),
        line(
          `실제 가와 나의 양은 각각 ${n(actualA)}조각과 ${n(actualB)}조각이다. ${actual}가 ${n(`${Math.max(actualA, actualB)}-${Math.min(actualA, actualB)}=${gap}`)}조각, 곧 ${mixed(gap, d)} L 더 썼다. 표에서 뺀 작은 조각이 가는 ${n(b + e)}개, 나는 ${n(h + j)}개이다. 이 조각을 모아 온전한 단위로 올리고 나머지도 비교해야 실제 판단을 할 수 있다.`,
          "더 많이 쓴 작업실을 찾으나 차이가 생긴 이유를 설명하지 못한다.",
          "표의 합을 조각 수로 바꿔 버린 조각을 각각 더한 뒤 실제 두 양을 뺀다.",
          "표의 합이 같으면 실제 사용량도 같다고 본다.",
        ),
      );
    },
  }),
  family({
    key: "pooling-separate-leftovers",
    lesson: 3,
    difficulty: "심화중",
    title: "따로 채운 뒤 남은 물을 모아 얻는 온전한 병",
    insight:
      "각 작업대의 두 양을 합칠 때 생기는 올림과 작업대 두 곳의 나머지를 다시 합칠 때 생기는 올림을 구분한다.",
    prerequisites: ["e4-2-1-1-c2", regroupMixed],
    prompt: `가 작업대에서는 ${amount} L와 ${amount} L를 합치고, 나 작업대에서는 ${amount} L와 ${amount} L를 합쳐 작업대마다 ${n(1)} L 병을 가능한 많이 채운다. 그다음 두 작업대에서 병을 채우고 남은 물만 따로 모은다. 모으기 전에 각 작업대에서 온전히 채운 병의 수와, 모은 물로 새로 채운 병의 수 및 그 뒤에도 남는 물의 양을 구하시오. 풀이 과정도 쓰시오.`,
    editions: [
      [1, 8, 2, 6, 2, 9, 2, 8],
      [2, 3, 3, 2, 1, 2, 3, 4],
      [1, 8, 3, 8, 2, 7, 3, 9],
      [4, 3, 3, 4, 2, 7, 1, 5],
    ],
    work([a, b, c, e, g, h, i, j]) {
      const x = toPieces(a, b),
        y = toPieces(c, e),
        u = toPieces(g, h),
        v = toPieces(i, j);
      const A = x + y,
        B = u + v;
      const partialA = A % d,
        partialB = B % d;
      const extra = partialA + partialB;
      const after = extra % d;
      return judged(
        `가 ${n(whole(A, d))}병, 나 ${n(whole(B, d))}병, 새로 ${n(whole(extra, d))}병, 남은 양 ${mixed(after, d)} L`,
        line(
          `가 작업대의 두 양을 합친다. ${regroup(x, y, d)} 따라서 ${n(whole(A, d))}병을 채우고 ${mixed(partialA, d)} L가 남는다.`,
          "가 작업대의 작은 조각 수를 합친다.",
          "작은 조각 수로 바꾸고 열 개씩 병에 묶는다.",
          "작은 조각을 별도 병으로 세되 병이 꽉 찼는지는 확인하지 않는다.",
        ),
        line(
          `나 작업대의 두 양을 합친다. ${regroup(u, v, d)} 따라서 ${n(whole(B, d))}병을 채우고 ${mixed(partialB, d)} L가 남는다.`,
          "나 작업대에서 채운 병 수 또는 남은 양을 하나만 구한다.",
          "크기가 같은 작은 조각을 병 단위로 모아 남은 조각을 센다.",
          "온전히 채운 병에 넣은 물까지 나머지로 다시 센다.",
        ),
        line(
          `합치는 것은 채운 병의 물이 아니라 두 곳의 나머지이다. ${regroup(partialA, partialB, d)} 그러므로 ${n(whole(extra, d))}병을 새로 채우고, 그 뒤 ${mixed(after, d)} L가 남는다.`,
          "두 나머지를 더하나 새로 채운 병과 마지막 물을 구분하지 못한다.",
          "나머지 전체의 조각 수를 열로 나누어 새 병 수와 남는 조각 수를 구한다.",
          "온전히 채운 병 수의 합만 칸에 써서 새로 채운 병을 누락한다.",
        ),
      );
    },
  }),
  family({
    key: "fewest-jugs-exactly",
    lesson: 3,
    difficulty: "심화상",
    title: "큰 병의 수가 제한될 때 정확히 맞추는 최소 병 수",
    insight:
      "큰 병 수를 기준으로 서로 다른 행을 만들고, 남은 목표량이 작은 병의 반복 합으로 정확히 되는지를 대조한다. 가능한 행에서 전체 개수가 가장 작은 것을 고른다.",
    prerequisites: [readMixed, regroupMixed, "e3-2-2-3-c3"],
    prompt: `작은 병 하나의 물은 ${amount} L이고 큰 병 하나의 물은 ${amount} L이다. 작은 병은 충분하고 큰 병은 $@$개까지 쓸 수 있다. 병을 고르면 그 병의 물을 전부 부어야 한다. 정확히 ${amount} L를 만들면서 병을 가장 적게 쓰려면 작은 병과 큰 병을 각각 몇 개 써야 하는지 구하시오. 다른 가능한 병 수와 비교하여 설명하시오.`,
    editions: [
      [1, 2, 1, 8, 4, 10, 8],
      [1, 4, 2, 1, 5, 13, 3],
      [1, 6, 2, 4, 5, 16, 8],
      [1, 8, 2, 7, 6, 21, 6],
    ],
    work([a, b, c, e, cap, w, r]) {
      const small = toPieces(a, b),
        big = toPieces(c, e),
        goal = toPieces(w, r);
      const rows = range(0, cap).map((bigCount) => {
        const rest = goal - big * bigCount;
        return {
          bigCount,
          rest,
          smallCount: rest >= 0 && rest % small === 0 ? rest / small : null,
        };
      });
      const valid = rows.flatMap(({ bigCount, smallCount }) =>
        smallCount === null
          ? []
          : [{ bigCount, smallCount, count: bigCount + smallCount }],
      );
      requireCondition(
        valid.length >= 2 && rows.some(({ smallCount }) => smallCount === null),
      );
      const best = only(
        valid.filter(
          ({ count }) => count === Math.min(...valid.map((row) => row.count)),
        ),
      );
      return judged(
        `작은 병 ${n(best.smallCount)}개, 큰 병 ${n(best.bigCount)}개, 모두 ${n(best.count)}개`,
        line(
          `한 조각을 ${part.replace("@", "1")} L로 세면 작은 병은 ${pieces(a, b, d)}조각, 큰 병은 ${pieces(c, e, d)}조각이다. 목표는 ${pieces(w, r, d)}조각이다. 큰 병을 ${n(0)}개부터 ${n(cap)}개까지 쓰는 모든 경우를 따로 살핀다.`,
          "작은 병과 큰 병을 같은 크기의 조각으로 나타낸다.",
          "대분수의 자연수 부분과 작은 조각 부분을 병별로 표에 적는다.",
          "큰 병 수의 제한을 전체 병 수의 제한으로 읽는다.",
        ),
        line(
          `큰 병에서 나온 조각은 ${n(big)}개씩 더해진다. ${rows
            .map(({ bigCount, rest, smallCount }) => {
              if (rest < 0)
                return `큰 병 ${n(bigCount)}개만으로 목표량을 넘는다.`;
              const q = Math.floor(rest / small);
              const div = n(
                String.raw`${rest}=${small}\times${q}+${rest % small}`,
              );
              return `큰 병 ${n(bigCount)}개이면 목표에서 ${n(`${goal}-${big * bigCount}=${rest}`)}조각이 남고, ${div}이므로 ${smallCount === null ? "작은 병으로 정확히 맞출 수 없다" : `작은 병 ${n(smallCount)}개로 맞춘다`}.`;
            })
            .join(" ")} 맞출 수 있는 경우는 ${n(valid.length)}가지이다.`,
          "큰 병 수에 따라 남은 조각을 구하나 모든 행의 나머지를 살피지 못한다.",
          "큰 병과 작은 병의 반복 합을 각각 써 놓고 합이 목표가 되는 짝을 표시한다.",
          "나눌 때 나머지가 남아도 마지막 작은 병을 조금만 쓴다고 한다.",
        ),
        line(
          `맞는 짝의 전체 병 수는 큰 병 수가 작은 경우부터 ${list(valid.map(({ count }) => count))}개이다. 가장 적은 ${n(best.count)}개인 경우는 작은 병 ${n(best.smallCount)}개와 큰 병 ${n(best.bigCount)}개이다. ${n(`${best.smallCount * small}+${best.bigCount * big}=${goal}`)}조각으로 목표에 맞는다.`,
          "맞는 짝을 찾으나 병 수를 모두 비교하지 않는다.",
          "전체 병 수를 작은 것부터 늘리면서 가능한 큰 병 수를 조사한다.",
          "큰 병 수만 가장 적은 경우를 골라 전체 병 수도 가장 적다고 한다.",
        ),
      );
    },
  }),
  family({
    key: "two-fill-limits",
    lesson: 3,
    difficulty: "심화상",
    title: "두 물통의 허용 범위를 함께 지키는 보충량",
    insight:
      "같은 양을 서로 다른 처음 양에 보탠다. 표시된 보충 후보를 두 범위에 각각 대조하여 한쪽만 맞는 후보와 두 곳에서 모두 맞는 후보를 나눈다.",
    prerequisites: [readMixed, compareMixed, regroupMixed],
    prompt: `각각 물이 ${amount} L, ${amount} L 든 가와 나 통에 똑같은 양을 따로 보충한다. 보충할 양의 후보는 모두 $@$ L에 ${part} L부터 ${part} L까지 ${part.replace("@", "1")} L씩 늘려서 더한 양이다. 보충한 뒤 가는 ${amount} L 이상 ${amount} L 이하, 나는 ${amount} L 이상 ${amount} L 이하여야 한다. 두 통의 조건을 모두 만족하는 보충량을 빠짐없이 쓰시오. 풀이 과정도 쓰시오.`,
    editions: [
      [2, 7, 4, 9, 1, 2, 6, 4, 1, 4, 5, 6, 2, 6, 4],
      [3, 6, 2, 8, 2, 3, 7, 6, 1, 6, 5, 5, 1, 5, 4],
      [4, 9, 3, 8, 1, 1, 6, 6, 1, 6, 5, 4, 8, 5, 2],
      [2, 8, 3, 7, 2, 2, 7, 5, 1, 5, 5, 5, 9, 6, 2],
    ],
    work([a, b, c, e, units, from, to, w, r, p, q, s, t, u, v]) {
      const left = toPieces(a, b),
        right = toPieces(c, e);
      const minA = toPieces(w, r),
        maxA = toPieces(p, q),
        minB = toPieces(s, t),
        maxB = toPieces(u, v);
      const rows = range(from, to).map((k) => {
        const fill = toPieces(units, k),
          A = left + fill,
          B = right + fill;
        return {
          fill,
          A,
          B,
          okA: minA <= A && A <= maxA,
          okB: minB <= B && B <= maxB,
        };
      });
      const valid = rows.filter(({ okA, okB }) => okA && okB);
      requireCondition(
        valid.length >= 2 &&
          rows.some(({ okA, okB }) => okA && !okB) &&
          rows.some(({ okA, okB }) => !okA && okB),
      );
      const fills = valid.map(({ fill }) => mixed(fill, d)).join(", ");
      const rowText = (which: "A" | "B") =>
        rows.map((row) => mixed(row[which], d)).join(", ");
      const fits = (key: "okA" | "okB") =>
        rows
          .filter((row) => row[key])
          .map(({ fill }) => mixed(fill, d))
          .join(", ");
      return judged(
        `${fills} L`,
        line(
          `작은 조각을 ${n(d)}개 모으면 ${n(1)} L이다. 예를 들어 가장 적은 보충량 ${mixed(rows[0].fill, d)} L를 가에 더한다. ${regroup(left, rows[0].fill, d)} 보충량이 매번 한 조각씩 늘므로 가의 양은 차례로 ${rowText("A")} L이다. 가의 양이 허용 범위에 드는 보충량은 ${fits("okA")} L이다.`,
          "가의 첫 합을 올림까지 구한다.",
          "가의 처음 양과 보충 후보를 모두 작은 조각 수로 바꿔 더한다.",
          "범위의 끝과 같은 양을 제외한다.",
        ),
        line(
          `같은 방식으로 가장 적은 보충량을 나에 더한다. ${regroup(right, rows[0].fill, d)} 이후 한 조각씩 더하면 나의 양은 차례로 ${rowText("B")} L이다. 나의 양이 허용 범위에 드는 보충량은 ${fits("okB")} L이다.`,
          "나의 첫 합과 후보 하나의 합을 구한다.",
          "나에 들어갈 보충량에 따라 같은 조각 단위로 덧셈표를 만든다.",
          "가의 처음 양을 나에도 그대로 쓴다.",
        ),
        line(
          `두 표에 공통으로 남는 보충량은 ${fills} L이다. 다른 후보는 가 또는 나에서 적어도 한 범위를 벗어나므로 이 양들만 두 조건을 모두 만족한다.`,
          "두 조건을 확인한 후보를 하나 찾는다.",
          "보충량마다 두 조건의 맞음과 틀림을 나란히 표시한다.",
          "둘 중 한 통에만 맞아도 가능한 양으로 센다.",
        ),
      );
    },
  }),
];
