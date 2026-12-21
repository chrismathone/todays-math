import {
  addColumns,
  carries,
  eq,
  family,
  hundreds,
  list,
  m,
  mark,
  only,
  p,
  range,
  requireCondition,
  tens,
  units,
} from "./shared";

const lesson = 2;

export const chainedCarryFamilies = [
  family({
    key: "common-supply-choices",
    lesson,
    difficulty: "심화하",
    title: "공통 꾸러미를 받는 두 작업장",
    insight:
      "두 작업장에 똑같이 들어오는 공통 수량을 빼고 저울질한 뒤 각각에서 연속 받아올림을 확인한다.",
    prerequisites: [p.compare, p.same, p.carry],
    prompt:
      "가 작업장에 종이컵 $@$개, 나 작업장에 $@$개가 있다. 두 작업장 모두 새 종이컵을 $@$개씩 받는다. 받은 뒤 두 곳의 종이컵 수가 얼마나 차이 나는지 처음의 차이를 이용해 설명하시오. 두 곳의 합과 각각의 받아올림 횟수도 쓰시오.",
    editions: [
      [286, 758, 376],
      [287, 746, 458],
      [375, 769, 487],
      [264, 683, 548],
    ],
    answer: ([left, right, difference, c, d]) =>
      `가 ${m(left)}개와 ${m(c)}번, 나 ${m(right)}개와 ${m(d)}번, 차이는 ${m(difference)}개이다.`,
    explain([a, b, common]) {
      return [
        [a + common, b + common, b - a, carries(a, common), carries(b, common)],
        mark(
          `두 곳에 새로 들어온 ${m(common)}개씩은 서로 짝지을 수 있다. 새 종이컵을 빼고 처음 들어 있던 것끼리 비교하면 나가 ${eq(`${b}-${a}`, b - a)}개 더 많고 그 차이는 그대로이다.`,
          "똑같이 보탠 부분을 비교에서 제외한다.",
          "나와 가에서 각각 새 종이컵을 떼어 놓고 차를 본다.",
          "차이에도 새로 온 수량을 보탠다.",
        ),
        mark(
          `가는 처음의 ${m(a)}에 ${m(common)}을 더한다. ${addColumns(a, common)} 따라서 ${eq(`${a}+${common}`, a + common)}개이고 ${m(carries(a, common))}번 받아올린다.`,
          "가 작업장에서 자리마다 받아올린 수를 반영한다.",
          "묶음 모형을 써서 교환마다 표시한다.",
          "아래에서 올라온 하나를 빼고 센다.",
        ),
        mark(
          `나는 처음의 ${m(b)}에 ${m(common)}을 더한다. ${addColumns(b, common)} 따라서 ${eq(`${b}+${common}`, b + common)}개이고 ${m(carries(b, common))}번 받아올린다. 두 합의 차는 여전히 ${eq(`${b + common}-${a + common}`, b - a)}개이다.`,
          "나 작업장의 올림을 세고 두 합의 차를 확인한다.",
          "가와 나의 세로셈을 나란히 놓고 비교한다.",
          "가와 같은 횟수라고 추측한다.",
        ),
      ];
    },
    check([a, b, k]) {
      const x = a + k,
        y = b + k,
        c = carries(a, k),
        d = carries(b, k);
      requireCondition(c === 2 && d === 3);
      return [
        [x, y, y - x, c, d],
        eq(`${b}-${a}`, y - x),
        eq(`${a}+${k}`, x),
        eq(`${b}+${k}`, y),
      ];
    },
  }),
  family({
    key: "loose-stock-repacked",
    lesson,
    difficulty: "심화하",
    title: "남은 낱개까지 모아 다시 포장하기",
    insight:
      "따로 포장한 작은 묶음이 한곳에서는 차례로 더 큰 묶음으로 바뀌는 까닭을 추적한다.",
    prerequisites: [p.place, p.split, p.carry],
    prompt:
      "가 작업대와 나 작업대에서 나무 단추를 각각 $@$개, $@$개 세었다. 두 곳은 각각 낱개 열 개를 십 묶음 하나로, 십 묶음 열 개를 백 묶음 하나로 이미 바꾸었다. 두 곳 물량을 한곳에 모아 같은 방법으로 다시 묶고 백 묶음 열 개로 천 묶음도 만든다. 모은 뒤 새로 생긴 십 묶음, 백 묶음, 천 묶음의 수를 각각 쓰고 최종 단추 수를 설명하시오.",
    editions: [
      [578, 467],
      [486, 378],
      [659, 586],
      [397, 485],
    ],
    answer: ([a, b, c, total]) =>
      `새 십 묶음 ${m(a)}개, 새 백 묶음 ${m(b)}개, 새 천 묶음 ${m(c)}개, 단추 ${m(total)}개`,
    explain([a, b]) {
      const u = units(a) + units(b),
        t = tens(a) + tens(b) + 1,
        h = hundreds(a) + hundreds(b) + 1,
        k = Math.floor(h / 10);
      return [
        [1, 1, k, a + b],
        mark(
          `처음에 남아 있던 낱개를 모으면 ${eq(`${units(a)}+${units(b)}`, u)}개이다. 이 가운데 열 개로 십 묶음 하나를 새로 만들고 낱개 ${eq(`${u}-10`, u - 10)}개가 남는다.`,
          "두 작업대에서 낱개로 남은 것만 모은다.",
          "낱개 교환 전과 후의 표를 만들어도 된다.",
          "이미 묶어 놓은 단추까지 새 십 묶음으로 센다.",
        ),
        mark(
          `두 곳의 십 묶음에 방금 만든 하나를 더하면 ${eq(`${tens(a)}+${tens(b)}+1`, t)}개이다. 열 개를 백 묶음 하나로 바꾸고 십 묶음 ${eq(`${t}-10`, t - 10)}개가 남는다.`,
          "새 십 묶음도 포함해 백 묶음을 만든다.",
          "십 묶음을 열 개씩 지워 백 묶음에 하나를 적어도 된다.",
          "새로 들어온 십 묶음을 빠뜨린다.",
        ),
        mark(
          `백 묶음은 새로 만든 하나까지 ${eq(`${hundreds(a)}+${hundreds(b)}+1`, h)}개이다. ${h >= 10 ? `천 묶음 하나로 바꾸고 백 묶음 ${eq(`${h}-10`, h - 10)}개가 남는다.` : "열 개가 되지 않아 천 묶음은 생기지 않는다."} 남은 묶음과 낱개를 읽으면 ${m(a + b)}개이다.`,
          "백 묶음 수로 천 묶음이 생기는지 정한다.",
          "처음 두 수의 합에서 각 자리의 묶음 수를 대조한다.",
          "새 백 묶음을 만들면 언제나 천 묶음도 생긴다고 본다.",
        ),
      ];
    },
    check([a, b]) {
      const c = carries(a, b);
      requireCondition(
        c >= 2 && (a % 10) + (b % 10) >= 10 && (a % 100) + (b % 100) >= 100,
      );
      const savedUnits = (a + b) % 10,
        savedTens = Math.floor(((a + b) % 100) / 10);
      return [
        [1, 1, c - 2, a + b],
        eq(`${10 + savedUnits}-10`, savedUnits),
        eq(`${10 + savedTens}-10`, savedTens),
        m(a + b),
      ];
    },
  }),
  family({
    key: "forgotten-handoff",
    lesson,
    difficulty: "심화중",
    title: "받아올린 하나가 도착하지 않은 자리",
    insight:
      "빠진 묶음의 실제 값으로 두 누락 가능성을 구별하고 연속 올림으로 기록을 복구한다.",
    prerequisites: [p.place, p.inverse, p.carry],
    prompt:
      "창고에서 재료 $@$개와 $@$개를 더해 $@$개라고 기록했다. 받아올림 표시 하나는 했지만, 올려 보낸 하나를 다음 자리에 더하지 않은 곳이 딱 한 군데 있었다. 그 자리는 십의 자리 또는 백의 자리이다. 어디에서 빠뜨렸는지 밝히고 그 자리를 고쳐 바른 합을 설명하시오.",
    editions: [
      [378, 456, 824],
      [486, 378, 764],
      [659, 586, 1235],
      [397, 485, 782],
    ],
    answer: ([n, place]) =>
      `받아올린 하나를 ${place === 10 ? "십의 자리" : "백의 자리"}에 빼먹었으며, 바른 합은 ${m(n)}개이다.`,
    explain([a, b, wrong]) {
      const sum = a + b,
        missed = sum - wrong;
      return [
        [sum, missed],
        mark(
          `바르게 계산할 때에는 아래에서 올라온 하나를 바로 다음 자리의 합에 넣는다. ${addColumns(a, b)} 따라서 바른 합은 ${eq(`${a}+${b}`, sum)}개이다.`,
          "각 자리에서 올라온 하나를 다음 합에 넣는다.",
          "묶음 수를 따로 세어 각 자리의 값을 확인한다.",
          "한 자리에서 올라온 수를 다시 빠뜨린다.",
        ),
        mark(
          `기록과 바른 합의 차는 ${eq(`${sum}-${wrong}`, missed)}개이다. 십의 자리에서 하나를 빠뜨리면 ${m(10)}개, 백의 자리라면 ${m(100)}개가 모자라므로 빠진 곳은 ${missed === 10 ? "십의 자리" : "백의 자리"}이다.`,
          "올라온 하나가 가리키는 자리값을 비교한다.",
          "십 묶음 또는 백 묶음 하나를 복구하여 두 경우의 합을 확인한다.",
          "십과 백에서 빠뜨린 하나를 모두 낱개 하나로 본다.",
        ),
        mark(
          `기록 ${m(wrong)}개에 빠진 묶음의 값만 더하면 ${eq(`${wrong}+${missed}`, sum)}개가 되어 바르게 계산한 합과 같다.`,
          "판정한 묶음만 복구하여 기록과 대조한다.",
          "바른 합에서 해당 묶음을 제거해 기록과 같은지 확인한다.",
          "빠진 묶음과 원래 있던 묶음까지 합쳐 두 번 반영한다.",
        ),
      ];
    },
    check([a, b, wrong]) {
      const t = Number((a % 10) + (b % 10) >= 10),
        h = Number((a % 100) + (b % 100) >= 100);
      const misses = only(
        [...(t ? [10] : []), ...(h ? [100] : [])].filter(
          (n) => wrong + n === a + b,
        ),
      );
      return [
        [wrong + misses, misses],
        eq(`${a}+${b}`, wrong + misses),
        eq(`${a + b}-${wrong}`, misses),
        eq(`${wrong}+${misses}`, a + b),
      ];
    },
  }),
  family({
    key: "switched-delivery-notes",
    lesson,
    difficulty: "심화중",
    title: "천 개가 넘은 곳으로 납품표 맞추기",
    insight:
      "서로 뒤바뀔 수 있는 두 납품을 두 창고의 천 단위 기록과 함께 대조한다.",
    prerequisites: [p.count, p.compare, p.carry],
    prompt:
      "가 창고에는 캔이 $@$개, 나 창고에는 $@$개 있었다. $@$개와 $@$개가 적힌 두 납품표가 있는데, 각 창고에 한 묶음씩 모두 보냈으며 어느 표가 어느 창고 것인지 지워졌다. 가는 납품 뒤 천 개가 넘었고 나는 천 개보다 적었다. 어느 묶음이 어느 창고에 도착했는지, 두 창고의 합과 받아올림 횟수를 설명하시오.",
    editions: [
      [458, 379, 486, 675],
      [367, 485, 376, 684],
      [487, 368, 455, 583],
      [376, 264, 487, 758],
    ],
    answer: ([large, small, x, y, c, d]) =>
      `가에 ${m(large)}개가 와서 ${m(x)}개와 ${m(c)}번, 나에 ${m(small)}개가 와서 ${m(y)}개와 ${m(d)}번이다.`,
    explain([a, b, small, large]) {
      const x = a + large,
        y = b + small,
        c = carries(a, large),
        d = carries(b, small);
      return [
        [large, small, x, y, c, d],
        mark(
          `두 묶음 중 작은 것이 가에 갔다면 ${eq(`${a}+${small}`, a + small)}개로 천 개보다 적다. 가의 기록과 맞지 않으므로 작은 것은 나에, 큰 ${m(large)}개 묶음은 가에 갔다.`,
          "작은 묶음이 가에 가는 경우를 먼저 제외한다.",
          "가에서 천 개를 넘기기 위해 필요한 최소 수부터 구한다.",
          "나의 조건만 확인하고 가의 조건을 확인하지 않는다.",
        ),
        mark(
          `가에서는 ${addColumns(a, large)} 합은 ${eq(`${a}+${large}`, x)}개로 천 개를 넘으며 받아올림은 ${m(c)}번이다.`,
          "정해진 가의 덧셈과 천의 자리 생성을 확인한다.",
          "가의 합을 계산하고 올린 자리에 표시한다.",
          "천 개를 넘는지 확인할 때 원래 묶음 수를 누락한다.",
        ),
        mark(
          `나에서는 ${addColumns(b, small)} 합은 ${eq(`${b}+${small}`, y)}개로 천 개보다 적으며 받아올림은 ${m(d)}번이다. 두 창고의 관찰이 함께 맞는다.`,
          "남은 묶음으로 나의 조건까지 확인한다.",
          "반대 배치의 두 합을 함께 적어도 된다.",
          "가를 정한 뒤 나의 합과 조건을 점검하지 않는다.",
        ),
      ];
    },
    check([a, b, s, l]) {
      const [x, y] = only(
        [
          [l, s],
          [s, l],
        ].filter(([x, y]) => a + x > 1000 && b + y < 1000),
      );
      requireCondition(
        carries(a, x) >= 2 && carries(b, y) >= 2 && a + s < 1000,
      );
      return [
        [x, y, a + x, b + y, carries(a, x), carries(b, y)],
        eq(`${a}+${s}`, a + s),
        eq(`${a}+${x}`, a + x),
        eq(`${b}+${y}`, b + y),
      ];
    },
  }),
  family({
    key: "balanced-double-loads",
    lesson,
    difficulty: "심화상",
    title: "세 번씩 올려 더하는 두 상자 짝",
    insight:
      "네 상자의 완전한 짝짓기를 열거하고 양쪽의 세 번 올림을 검사한 뒤 합의 차를 최소화한다.",
    prerequisites: [p.compare, p.count, p.carry],
    prompt:
      "자재 상자 네 개에 나무 자가 $@$개, $@$개, $@$개, $@$개 들어 있다. 두 상자씩 짝지어 덧셈 문제 두 개를 만들고, 각 덧셈에서 세 자리 모두 받아올림이 생기게 한다. 가능한 방법 중 두 덧셈의 합이 가장 가깝게 상자를 짝짓고 그 차와 다른 짝짓기를 제외한 이유를 쓰시오.",
    editions: [
      [393, 488, 649, 722],
      [567, 632, 668, 788],
      [468, 472, 568, 749],
      [509, 569, 594, 765],
    ],
    answer: ([a, b, c, d, gap]) =>
      `${m(a)}개와 ${m(b)}개, ${m(c)}개와 ${m(d)}개를 각각 짝짓고, 합의 차이는 ${m(gap)}개이다.`,
    explain([a, b, c, d]) {
      const rows = [
        [a, b, c, d],
        [a, c, b, d],
        [a, d, b, c],
      ];
      const tally = (x: number, y: number) => {
        const u = units(x) + units(y),
          t = tens(x) + tens(y) + Number(u >= 10),
          h = hundreds(x) + hundreds(y) + Number(t >= 10);
        return `${eq(`${x}+${y}`, x + y)}에서 낱개, 십, 백의 합은 올린 수까지 넣어 차례로 ${list([u, t, h])}이고 올림은 ${m(carries(x, y))}번이다.`;
      };
      const valid = rows.filter(
        ([i, j, k, l]) => carries(i, j) === 3 && carries(k, l) === 3,
      );
      const gap = ([i, j, k, l]: number[]) => Math.abs(i + j - k - l);
      const best = valid.reduce((best, row) =>
        gap(row) < gap(best) ? row : best,
      );
      return [
        [...best, gap(best)],
        mark(
          `나무 자가 가장 적게 든 상자는 ${m(a)}개가 든 것이다. 이 상자의 짝을 고르면 나머지 두 상자는 자동으로 짝이 된다. ${m(b)}개가 든 상자를 짝으로 고르는 경우부터 본다. ${tally(a, b)} ${tally(c, d)}`,
          "가장 적은 상자의 짝을 기준으로 모든 분할을 찾는다.",
          "중복을 피하도록 한 상자를 첫 짝에 고정한다.",
          "두 덧셈의 순서만 바꾼 것을 새 짝으로 센다.",
        ),
        mark(
          `나머지 두 짝짓기도 살핀다. ${tally(a, c)} ${tally(b, d)} ${tally(a, d)} ${tally(b, c)} 두 합이 모두 세 번씩 올라간 짝짓기만 남긴다.`,
          "두 번째와 세 번째 짝짓기에서 양쪽 올림을 확인한다.",
          "각 짝의 세로셈에 올린 자리를 표시한다.",
          "두 합 중 한쪽에서만 세 번 올려도 된다고 본다.",
        ),
        mark(
          `조건에 맞는 짝짓기의 합 차이는 ${valid.map(([i, j, k, l]) => eq(`${Math.max(i + j, k + l)}-${Math.min(i + j, k + l)}`, gap([i, j, k, l]))).join(", ")}이다. 그중 가장 작은 차는 ${m(gap(best))}이고 이때 짝은 ${m(best[0])}과 ${m(best[1])}, ${m(best[2])}과 ${m(best[3])}이다.`,
          "조건을 모두 통과한 합의 차이만 비교한다.",
          "네 상자의 합이 일정하므로 두 합 중 작은 것이 가장 큰 짝짓기를 골라도 된다.",
          "조건에 어긋난 짝까지 합의 차이만으로 비교한다.",
        ),
      ];
    },
    check([a, b, c, d]) {
      const rows = [
        [a, b, c, d],
        [a, c, b, d],
        [a, d, b, c],
      ].filter(([i, j, k, l]) =>
        [10, 100, 1000].every(
          (base) =>
            (i % base) + (j % base) >= base && (k % base) + (l % base) >= base,
        ),
      );
      const gap = (r: number[]) => Math.abs(r[0] + r[1] - r[2] - r[3]);
      requireCondition(rows.length >= 1 && rows.length <= 2);
      const best = Math.min(...rows.map(gap)),
        row = only(rows.filter((r) => gap(r) === best));
      return [
        [...row, best],
        eq(`${a}+${b}`, a + b),
        eq(`${row[0]}+${row[1]}`, row[0] + row[1]),
        m(best),
      ];
    },
  }),
  family({
    key: "transfer-with-three-carries",
    lesson,
    difficulty: "심화상",
    title: "세 자리에서 다 올리는 최소 이동",
    insight:
      "두 양이 역전되는 최소 이동량부터 좁혀 총합의 보존과 세 자리의 올림 조건을 함께 검사한다.",
    prerequisites: [p.same, p.compare, p.carry, p.count],
    prompt:
      "가 상자에 스티커 $@$장, 나 상자에 $@$장이 있다. 나에서 가로 여러 장 옮기고, 두 상자에 남은 장수는 모두 세 자리 수이다. 가가 나 이상이면서 두 수를 세로로 더할 때 세 자리에서 모두 받아올리도록 하려면 최소 몇 장을 옮겨야 하는지, 그보다 적은 양이 안 되는 까닭과 옮긴 뒤의 두 수를 쓰시오.",
    editions: [
      [486, 514],
      [575, 625],
      [685, 715],
      [597, 703],
    ],
    answer: ([k, x, y]) => `${m(k)}장, 가 ${m(x)}장, 나 ${m(y)}장`,
    explain([a, b]) {
      const first = Math.ceil((b - a) / 2);
      const end = range(first, Math.min(b - 100, 999 - a)).find(
        (k) => carries(a + k, b - k) === 3,
      )!;
      const rejected = range(first, end - 1);
      const x = a + end,
        y = b - end;
      return [
        [end, x, y],
        mark(
          `한 장을 옮길 때마다 가는 한 장 늘고 나는 한 장 줄어 두 상자의 차가 두 장씩 줄어든다. 처음 차 ${eq(`${b}-${a}`, b - a)}장을 없애려면 적어도 ${m(first)}장을 옮겨야 한다. ${m(first - 1)}장만 옮기면 차가 ${eq(`${b - a}-${first - 1}-${first - 1}`, b - a - 2 * (first - 1))}장 남아서 가가 아직 더 적다.`,
          "두 상자의 차가 한 번에 두 장씩 줄어듦을 찾는다.",
          "두 상자의 수가 처음으로 같아지거나 가가 더 커지는 때를 표로 찾는다.",
          "가가 늘어나는 만큼 나에서 줄어드는 점을 놓친다.",
        ),
        mark(
          `옮겨도 합은 ${eq(`${a}+${b}`, a + b)}장으로 그대로이다. ${rejected.map((k) => `${m(k)}장을 옮기면 두 수가 ${m(a + k)}과 ${m(b - k)}이고 낱개 합 ${eq(`${units(a + k)}+${units(b - k)}`, units(a + k) + units(b - k))}에서 올리지 못한다.`).join(" ")}`,
          "가의 장수가 충분해진 첫 후보부터 더 작은 이동 후보를 하나씩 살핀다.",
          "올림이 없는 일의 자리의 짝을 먼저 찾는다.",
          "합이 천 이상이면 세 번 올린다고 생각한다.",
        ),
        mark(
          `${m(end)}장을 옮기면 가는 ${m(x)}장, 나는 ${m(y)}장으로 가가 더 많다. ${addColumns(x, y)} 세 자리에서 모두 받아올린다. 더 적게 옮기는 경우를 이미 제외했으므로 ${m(end)}장이 최소이다.`,
          "첫 성공에서 세 번의 받아올림을 모두 확인한다.",
          "두 수의 물량과 세 곳의 올림을 표에 함께 적는다.",
          "성공은 확인했지만 앞 후보를 검토하지 않는다.",
        ),
      ];
    },
    check([a, b]) {
      const feasible = range(1, b - 100).filter(
        (k) => a + k <= 999 && a + k >= b - k && carries(a + k, b - k) === 3,
      );
      const min = Math.min(...feasible);
      requireCondition(
        min > Math.ceil((b - a) / 2) &&
          min <= Math.ceil((b - a) / 2) + 3 &&
          range(Math.ceil((b - a) / 2), min - 1).every(
            (k) => units(a + k) + units(b - k) < 10,
          ),
      );
      return [
        [min, a + min, b - min],
        eq(`${b}-${a}`, b - a),
        eq(`${a}+${b}`, a + b),
        m(min),
      ];
    },
  }),
];
