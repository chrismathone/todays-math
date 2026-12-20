import {
  calculation,
  family,
  list,
  math,
  only,
  pair,
  range,
  ratio,
  requireCondition,
  result,
} from "./shared";

export const orderedRatios = [
  family({
    key: "catalog-remainder",
    guide: [
      "각 비에서 ‘어떤 수에 대한’이라는 말로 주어진 양이 기준이 된다.",
      "음성 자료 수는 두 비교에 공통으로 들어간다. 서로 다른 것은 앞에 놓을 자료의 범위이다.",
    ],
    lesson: 2,
    level: 0,
    title: "목록 규격에 따라 다시 적은 비",
    insight:
      "부분끼리의 기록에서 빠진 부분을 복원하고 보고 목적에 따라 두 비의 기준을 구분한다.",
    prerequisites: ["e6-1-4-1-c1"],
    prompt:
      "자료실에 지도, 사진, 음성 자료만 모두 $@$개 있다. 사진 수에 대한 지도 수의 비를 실제 자료 수로 적으면 $@:@$이다. 음성 자료 수에 대한 전체 자료 수의 비와 음성 자료 수에 대한 지도 수의 비를 각각 실제 수로 쓰고 앞뒤에 놓은 양의 뜻을 설명하시오.",
    editions: [
      [38, 9, 12],
      [41, 13, 10],
      [52, 11, 19],
      [47, 14, 9],
    ],
    solve([total, maps, photos]) {
      const audio = total - maps - photos;
      const all = ratio(total, audio),
        part = ratio(maps, audio);
      requireCondition(audio > 0 && maps !== photos);
      return result(
        `전체와 음성은 ${all}, 지도와 음성은 ${part}`,
        [
          ratio(maps, photos),
          `사진 수를 비교의 기준으로 삼은 비 ${ratio(maps, photos)}에서 앞의 수는 지도, 뒤의 수는 사진 자료 수이다.`,
          "앞 또는 뒤 한 수의 뜻을 맞게 읽는다.",
          "비를 대를 넣어 읽고 비교하는 양을 앞에 적는다.",
          "사진 수에 대한이라는 말을 사진이 앞이라는 뜻으로 읽는다.",
        ],
        [
          math(audio),
          `전체 ${math(total)}개에서 지도 ${math(maps)}개와 사진 ${math(photos)}개를 빼면 음성 자료는 ${math(audio)}개이다 (${calculation`${total}-${maps}-${photos}=${audio}`}).`,
          "음성 자료를 제외한 자료의 합을 구한다.",
          "세 종류의 합이 전체가 되도록 음성 자료 수를 채운다.",
          "사진과 지도 중 한 종류만 빼서 음성 자료 수를 구한다.",
        ],
        [
          part,
          `두 비 모두 음성 자료가 기준이므로 ${math(audio)}를 뒤에 둔다. 앞에 전체를 두면 ${all}, 지도를 두면 ${part}이다.`,
          "공통으로 뒤에 올 양을 밝힌다.",
          "두 비를 소리 내 읽고 무엇을 무엇과 비교하는지 확인한다.",
          "전체 수가 항상 기준이므로 항상 뒤에 적는다.",
        ],
      );
    },
  }),
  family({
    key: "bundle-versus-piece",
    guide: [
      "상자 수와 물병 수를 비교할 때 모두 나 창고를 기준으로 삼는다.",
      "앞뒤의 창고 순서는 동일하므로 앞뒤 수의 크기 변화는 한 상자에 든 병 수에서 생긴다.",
    ],
    lesson: 2,
    level: 0,
    title: "상자 수의 비와 병 수의 비",
    insight:
      "물건별 포장 수와 실제 병 수가 다르므로 같은 비교 방향에서 항의 크기 순서가 바뀔 수 있다.",
    prerequisites: ["e5-1-3-3-c2", "e6-1-4-1-c1"],
    prompt:
      "가 창고에는 상자 $@$개에 물병이 상자마다 $@$병씩 있고, 나 창고에는 상자 $@$개에 물병이 상자마다 $@$병씩 있다. 나 창고에 대한 가 창고의 비를 실제 상자 수로 한 번, 실제 물병 수로 한 번 나타내시오. 두 비에서 더 큰 수가 놓인 자리가 달라지는 까닭을 설명하시오.",
    editions: [
      [3, 12, 5, 6],
      [4, 10, 7, 5],
      [6, 9, 8, 6],
      [5, 11, 9, 4],
    ],
    solve([a, perA, b, perB]) {
      const bottlesA = a * perA,
        bottlesB = b * perB;
      const boxes = ratio(a, b),
        bottles = ratio(bottlesA, bottlesB);
      requireCondition(a < b && bottlesA > bottlesB);
      return result(
        `상자 수의 비 ${boxes}, 물병 수의 비 ${bottles}`,
        [
          boxes,
          `나 창고 수를 기준으로 가 창고 수를 견주므로 상자 수의 비는 ${boxes}이다. 상자 수는 뒤의 수가 더 크다.`,
          "상자 수를 알맞은 방향으로 적는다.",
          "가를 앞, 나를 뒤에 고정하여 두 수를 차례로 넣는다.",
          "큰 수가 반드시 앞에 와야 한다고 생각해 비를 뒤집는다.",
        ],
        [
          pair(bottlesA, bottlesB),
          `창고마다 상자 수와 상자 하나에 든 병 수를 곱한다. 물병 수는 가, 나 순으로 ${pair(bottlesA, bottlesB)}병이다 (${calculation`${a}\times ${perA}=${bottlesA}`}).`,
          "한 창고의 실제 물병 수를 구한다.",
          "상자 하나에 든 병 수를 상자 수만큼 거듭 더한다.",
          "상자 하나에 든 병 수를 그대로 창고의 전체 병 수로 본다.",
        ],
        [
          bottles,
          `물병 수의 비는 같은 방향으로 ${bottles}이다. 가 창고는 상자가 적어도 상자마다 더 많이 들어 실제 물병 수가 더 많으므로 이번에는 앞의 수가 더 크다.`,
          "물병 수의 비와 더 큰 항을 확인한다.",
          "두 비를 읽은 뒤 각 비에서 가와 나 중 어느 수가 큰지 따진다.",
          "앞뒤가 바뀌었다는 이유로 기준 창고도 바뀌었다고 본다.",
        ],
      );
    },
  }),
  family({
    key: "strip-cartons",
    guide: [
      "처음 두 통의 양을 알려면 사용한 후의 양과 쓴 양을 다시 합쳐야 한다.",
      "두 번째 비교에서는 통의 이름 대신 조각을 쓴 경우와 남긴 경우로 분류한다.",
    ],
    lesson: 2,
    level: 1,
    title: "포장 원단에서 남긴 조각의 비",
    insight:
      "남긴 조각 수와 쓴 조각 수에서 각 통의 포장 전 수를 서로 다른 방향으로 복원한 뒤 새 기준을 잡는다.",
    prerequisites: ["e5-1-3-3-c2", "e6-1-4-1-c1"],
    prompt:
      "원단 조각이 가 통과 나 통에 있다. 가에서 쓴 조각 수에 대한 가에 남은 조각 수의 비를 실제 수로 적으면 $@:@$이고, 나에서는 $@$조각씩 $@$묶음을 쓰고 $@$조각이 남았다. 처음 나 통 전체에 대한 처음 가 통 전체의 비와 쓴 조각 전체에 대한 남은 조각 전체의 비를 각각 실제 수로 쓰시오.",
    editions: [
      [5, 12, 4, 3, 8],
      [6, 14, 5, 4, 9],
      [7, 16, 6, 3, 11],
      [9, 15, 7, 4, 12],
    ],
    solve([leftA, usedA, unit, bundles, leftB]) {
      const usedB = unit * bundles,
        sumA = usedA + leftA,
        sumB = usedB + leftB;
      const initial = ratio(sumA, sumB),
        after = ratio(leftA + leftB, usedA + usedB);
      return result(
        `처음 두 통 ${initial}, 남은 조각과 쓴 조각 ${after}`,
        [
          math(sumA),
          `가 통 기록에서 앞은 남은 수, 뒤는 쓴 수이다. 두 수를 더하면 처음 가 통에는 ${math(sumA)}조각이 있었다.`,
          "가에서 남은 조각 수와 쓴 조각 수를 알맞게 읽는다.",
          "가에 남은 조각 옆에 쓴 조각을 다시 모아 전체를 나타낸다.",
          "가 통의 두 기록을 빼서 처음 양을 구한다.",
        ],
        [
          math(sumB),
          `나에서 쓴 조각은 ${math(unit)}조각씩 ${math(bundles)}묶음이므로 ${math(usedB)}조각이다. 남은 조각을 더하면 처음 나 통에는 ${math(sumB)}조각이 있었다 (${calculation`${unit}\times ${bundles}+${leftB}=${sumB}`}).`,
          "묶음 수로 나 통에서 쓴 조각 수를 구한다.",
          "쓴 조각과 남긴 조각을 따로 세어 처음 나 통 전체를 복원한다.",
          "나 통에서 쓴 묶음 수를 조각 수로 그대로 쓴다.",
        ],
        [
          after,
          `처음 양의 비는 가를 앞에 놓은 ${initial}이다. 용도를 기준으로 다시 모으면 남긴 것은 ${math(leftA + leftB)}조각, 쓴 것은 ${math(usedA + usedB)}조각이다. 쓴 양이 기준이므로 남긴 양과 쓴 양의 비는 ${after}이다.`,
          "두 비 중 한 비를 알맞게 쓴다.",
          "전체를 통으로 나눈 기록과 용도로 나눈 기록을 따로 표에 놓고 읽는다.",
          "두 번째 비도 가 통과 나 통을 비교한 것으로 읽는다.",
        ],
      );
    },
  }),
  family({
    key: "one-mislabeled-ratio",
    guide: [
      "실제 표본 수로 적은 기록에서는 같은 재료를 가리키는 숫자가 두 표찰에서 서로 같아야 한다.",
      "바로잡은 표찰을 포함하여 세 표찰에서 재료 하나씩을 따라가면 숫자가 서로 이어지는지 확인할 수 있다.",
    ],
    lesson: 2,
    level: 1,
    title: "앞뒤 이름을 잘못 단 전시 표찰",
    insight:
      "한 표찰만 거꾸로 적혔다는 제약을 양쪽에 반복해서 나타나는 수와 출발점의 값으로 판별한다.",
    prerequisites: ["e5-1-3-1-c3"],
    prompt:
      "나무, 금속, 천으로 만든 표본 수는 서로 다르다. 나무 표본은 $@$개이다. 표찰에는 순서대로 ‘나무 대 금속 $@:@$’, ‘금속 대 천 $@:@$’, ‘천 대 나무 $@:@$’라고 적혀 있다. 실제 개수를 썼으나 표찰 한 장에서만 두 수를 서로 바꾸어 적었다. 잘못된 표찰을 바로잡고 금속과 천 표본 수를 설명하시오.",
    editions: [
      [8, 11, 8, 11, 15, 15, 8],
      [9, 9, 14, 18, 14, 18, 9],
      [10, 10, 13, 13, 21, 10, 21],
      [12, 17, 12, 17, 22, 22, 12],
    ],
    solve([wood, a, b, c, d, e, g]) {
      const options = [
        [a, b],
        [c, d],
        [e, g],
      ] as const;
      const records = ["나무 대 금속", "금속 대 천", "천 대 나무"];
      const valid = [0, 1, 2].map((reversed) =>
        options.map(([front, back], i) =>
          i === reversed ? [back, front] : [front, back],
        ),
      );
      const hit = only(
        [0, 1, 2].filter((i) => {
          const [[first, metal], [checkMetal, cloth], [checkCloth, last]] =
            valid[i];
          return (
            first === wood &&
            last === wood &&
            metal === checkMetal &&
            cloth === checkCloth &&
            new Set([wood, metal, cloth]).size === 3
          );
        }),
      );
      const [[, metal], [, cloth]] = valid[hit];
      const fixed = ratio(valid[hit][0][0], valid[hit][0][1]);
      const correct = ratio(valid[hit][hit][0], valid[hit][hit][1]);
      return result(
        `${records[hit]} ${correct}, 금속 ${math(metal)}개, 천 ${math(cloth)}개`,
        [
          math(wood),
          `나무 수 ${math(wood)}는 나무 대 금속의 앞과 천 대 나무의 뒤에 있어야 한다. 두 자리 중 한 곳이 맞지 않으면 그 표찰만 뒤집어야 하고, 두 곳이 맞으면 가운데 표찰만 뒤집을 수 있다.`,
          "나무 수가 들어갈 두 자리 중 한 자리를 찾는다.",
          "나무가 등장하는 표찰을 꺼내 기준인지 비교하는 수인지 표시한다.",
          "나무 수가 앞과 뒤 중 한 곳에만 있으면 된다고 본다.",
        ],
        [
          correct,
          `이 원칙을 적용하면 바로잡을 표찰은 ${records[hit]}이고 바른 비는 ${correct}이다. 나무 대 금속의 바른 비는 ${fixed}이다.`,
          "뒤집어야 할 표찰을 찾는다.",
          "세 표찰을 하나씩 뒤집어 보며 나무 수가 두 자리에 맞는 경우만 남긴다.",
          "두 표찰의 수를 바꾸어 일치시키려 한다.",
        ],
        [
          pair(metal, cloth),
          `나무 대 금속의 뒤와 금속 대 천의 앞에서 금속 수가 같고, 금속 대 천의 뒤와 천 대 나무의 앞에서 천 수가 같다. 금속, 천 순으로 ${pair(metal, cloth)}개이다.`,
          "금속과 천 중 한 수를 두 표찰에서 확인한다.",
          "표본 종류별로 표찰의 바로잡은 수를 모아 일치하는지 확인한다.",
          "표찰에 적힌 숫자를 고친 뒤 종류의 순서를 바꾸어 읽는다.",
        ],
      );
    },
  }),
  family({
    key: "comparison-tags",
    guide: [
      "세 표찰에서 가와 라의 수는 한 번씩, 나와 다의 수는 두 번씩 나타난다. 앞과 뒤를 구분하여 세 표찰을 고른다.",
      "가와 라는 반복되는 나와 다 이외의 두 수이다. 이 두 수를 마지막에 요청한 순서로 바꾸어 적는다.",
    ],
    lesson: 2,
    level: 2,
    title: "대상이 지워진 수집함 표찰",
    insight:
      "방향이 있는 연결로 세 표찰의 가능한 순서를 모두 만들고 처음과 끝의 차로 방향을 확정한다.",
    prerequisites: ["e6-1-4-1-c1", "e5-1-3-1-c3"],
    prompt:
      "수집함 가, 나, 다, 라에 각각 다른 수의 표본이 있다. 표찰에는 ‘나에 대한 가’, ‘나에 대한 다’, ‘라에 대한 다’의 비와 다른 수집함에서 가져온 비 한 개를 실제 수로 적었다. 이름이 지워져 $@:@$, $@:@$, $@:@$, $@:@$만 남았다. 가와 라의 표본 수의 차는 $@$개이다. 가, 나, 다, 라 순서의 표본 수와 가에 대한 라의 비를 실제 수로 구하시오.",
    editions: [
      [18, 11, 23, 11, 23, 15, 30, 11, 3],
      [19, 8, 19, 16, 27, 16, 31, 16, 19],
      [21, 15, 28, 18, 28, 15, 32, 15, 3],
      [24, 9, 31, 14, 31, 9, 35, 9, 10],
    ],
    solve([a, b, c, d, e, g, extraA, extraB, gap]) {
      const tags = [
        [a, b],
        [c, d],
        [e, g],
        [extraA, extraB],
      ];
      const entries = tags.flatMap(([front, back], mid) => {
        const remains = tags.filter((_, i) => i !== mid);
        return remains.flatMap(([ga, na], i) =>
          remains.flatMap(([da, ra], j) =>
            i !== j &&
            na === back &&
            da === front &&
            new Set([ga, na, da, ra]).size === 4
              ? [[ga, na, da, ra]]
              : [],
          ),
        );
      });
      requireCondition(entries.length === 2);
      const [ga, na, da, ra] = only(
        entries.filter(([first, , , last]) => Math.abs(first - last) === gap),
      );
      const middle = ratio(da, na);
      const other = ratio(ra, ga);
      const tagList = [ratio(ga, na), middle, ratio(da, ra)].join(", ");
      return result(
        `가, 나, 다, 라 순으로 ${list([ga, na, da, ra])}개, 가에 대한 라 ${other}`,
        [
          middle,
          `‘나에 대한 다’는 앞의 다가 ‘라에 대한 다’의 앞과 같고, 뒤의 나가 ‘나에 대한 가’의 뒤와 같다. 앞과 뒤가 각각 다른 표찰에 반복되는 비를 찾으면 ${middle}이다.`,
          "다 또는 나가 두 번 나오는 자리를 찾는다.",
          "같은 수끼리 앞자리와 뒷자리를 구분하여 선으로 연결한다.",
          "앞에 있는 수와 뒤에 있는 수가 같다는 이유만으로 연결한다.",
        ],
        [
          tagList,
          `앞이 ${math(da)}인 남은 표찰에서 라는 ${math(ra)}이다. 뒤가 ${math(na)}인 표찰로 가를 찾으면 ${list(entries.map(([value]) => value))}가 가능하다. 이 가운데 라와의 차가 ${math(gap)}개인 수는 ${math(ga)}뿐이다. 따라서 세 비는 ${tagList}이다 (${calculation`\left|${ga}-${ra}\right|=${gap}`}).`,
          "나머지 두 표찰 중 하나의 이름을 맞춘다.",
          "가·나·다·라 네 칸에 확정된 수를 넣고 세 비를 다시 써 본다.",
          "라가 세 번째 비의 앞에 나온다고 본다.",
        ],
        [
          other,
          `따라서 가, 나, 다, 라는 ${list([ga, na, da, ra])}개이다. 가에 대해 라를 견주므로 라를 앞에 둔 ${other}가 답이다.`,
          "가와 라의 수를 알맞게 찾아 쓴다.",
          "라의 수를 먼저 읽고 이어서 기준인 가의 수를 읽는다.",
          "이름을 가, 라 순서대로 보았다는 이유로 가를 앞에 넣는다.",
        ],
      );
    },
  }),
  family({
    key: "shared-count-change",
    guide: [
      "한 상자에서 다른 상자로 조각이 이동하므로 전체 수는 일정하다.",
      "다는 두 상자에 똑같은 양을 주었으므로 가에서 확인한 증가량을 나에도 적용한다.",
    ],
    lesson: 2,
    level: 2,
    title: "중간 기록이 없는 세 재료 상자",
    insight:
      "개별 수로 적은 비의 방향을 보존하며 전체 합과 공통 항목을 사용해 두 변화의 크기를 설정한다.",
    prerequisites: ["e6-1-4-1-c1", "e5-1-3-1-c3"],
    prompt:
      "가, 나, 다 세 상자에 장식 조각이 들어 있다. 처음 전체는 $@$개이고, 처음 가와 나의 비를 실제 수로 적은 기록에 $@:@$가 남았으나 어느 쪽을 먼저 썼는지 모른다. 다에서 가와 나에 같은 수씩 옮긴 뒤 가와 다의 비를 실제 수로 적은 기록에는 $@:@$가 남았고 이 기록도 순서를 모른다. 처음 다에 든 조각 수와 가와 나가 각각 받은 수를 구하시오. 지금 나에 대한 전체의 비도 실제 수로 쓰시오.",
    editions: [
      [51, 9, 12, 16, 22],
      [66, 12, 16, 21, 28],
      [69, 17, 14, 28, 22],
      [64, 14, 17, 22, 23],
    ],
    solve([total, first, second, third, fourth]) {
      const beforeDa = total - first - second;
      const trials = [
        [first, second],
        [second, first],
      ].flatMap(([ga, na]) =>
        [
          [third, fourth],
          [fourth, third],
        ].map(([finalGa, finalDa]) => ({
          ga,
          na,
          finalGa,
          finalDa,
          move: finalGa - ga,
        })),
      );
      const { ga, na, finalGa, finalDa, move } = only(
        trials.filter((t) => t.move > 0 && beforeDa - 2 * t.move === t.finalDa),
      );
      const finalNa = na + move,
        last = ratio(total, finalNa);
      const candidates = [third, fourth]
        .map((da, i) => {
          const sent = beforeDa - da;
          if (sent % 2 !== 0)
            return `다에 ${math(da)}개가 남으면 준 수 ${math(sent)}개를 똑같이 둘로 나눌 수 없다.`;
          const gaAfter = i === 0 ? fourth : third;
          return `다에 ${math(da)}개가 남으면 각각 ${math(sent / 2)}개를 받으므로 처음 가는 ${math(gaAfter - sent / 2)}개여야 한다.`;
        })
        .join(" ");
      return result(
        `처음 다 ${math(beforeDa)}개, 가와 나에 각각 ${math(move)}개, 나에 대한 전체 ${last}`,
        [
          math(beforeDa),
          `처음 기록에서 두 수의 순서를 몰라도 가와 나의 합은 ${math(first + second)}개로 정해진다. 전체에서 그 합을 빼면 처음 다에는 ${math(beforeDa)}개가 있었다.`,
          "처음 가와 나의 합을 구한다.",
          "처음 세 수의 합이 전체가 되도록 다의 수를 채운다.",
          "기록의 순서를 모른다는 이유로 처음 가와 나의 합도 구할 수 없다고 판단한다.",
        ],
        [
          math(move),
          `다의 새 수는 나중 기록의 두 수 중 하나이다. ${candidates} 처음 기록과 맞는 것은 다가 ${math(finalDa)}개 남고 처음 가가 ${math(ga)}개인 경우뿐이다. 따라서 각각 ${math(move)}개를 받았다 (${calculation`${beforeDa}-2\times ${move}=${finalDa}`}).`,
          "다에서 준 전체 수가 짝수여야 하는 까닭을 밝힌다.",
          "두 기록에서 가가 될 수 있는 수의 짝을 모두 써 이동 수가 다에서 줄어든 수의 절반과 같은지 확인한다.",
          "다에서 줄어든 수를 가가 전부 받았다고 본다.",
        ],
        [
          last,
          `나도 같은 수를 받아 ${math(finalNa)}개가 되지만 전체는 ${math(total)}개 그대로이다. 나를 뒤에 둔 새 비는 ${last}이다.`,
          "나의 새 조각 수를 구한다.",
          "새 가, 나, 다의 합으로 전체를 확인하고 나를 기준으로 비를 쓴다.",
          "전체를 뒤에 두어 나와 전체의 비를 쓴다.",
        ],
      );
    },
  }),
];
