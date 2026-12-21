import { requireCondition } from "../foundations/shared";
import {
  add,
  div,
  family,
  list,
  math,
  method,
  model,
  mul,
  only,
  prior,
  range,
  sub,
} from "./shared";

export const exactDivision = [
  family({
    key: "missing-row-piece",
    lesson: 5,
    difficulty: "심화하",
    title: "앞뒤 칸에 잇는 이름표",
    insight:
      "서로 다른 두 줄의 인원 기록을 한 줄 정원으로 합친 뒤, 실제 총수가 그 정원의 정확한 몇 배인지 확인한다.",
    prerequisites: [prior.grouping, prior.inverse, prior.tensProduct],
    prompt:
      "입장 줄마다 문 안쪽에 $@$명, 바깥쪽에 $@$명이 서도록 배치한다. 참가자는 $@$명이고, 문에 걸쳐 선 각 줄의 두 부분을 빈자리 없이 모두 채웠다. 입장 줄이 몇 줄인지 구하고, 안쪽 줄의 수와 바깥쪽 줄의 수를 따로 더하면 왜 안 되는지 설명하시오.",
    editions: [
      [8, 13, 147],
      [9, 17, 208],
      [12, 19, 279],
      [14, 22, 432],
    ],
    solve([inside, outside, stock]) {
      const d = inside + outside,
        q = stock / d;
      requireCondition(Number.isInteger(q));
      return model(
        `${math(q)}줄`,
        method(
          `안쪽과 바깥쪽은 같은 줄의 두 부분이다. 따라서 입장 줄 하나에 ${add(inside, outside)}명이 선다.`,
          "두 구역이 한 줄에 함께 속한다고 밝힌다.",
          "안쪽에 선 사람과 바깥쪽에 선 사람을 각 줄마다 짝지어 생각한다.",
          "둘 중 큰 쪽만 한 줄의 인원으로 삼는다.",
        ),
        method(
          `전체 ${math(stock)}명을 한 줄의 인원으로 나누면 ${div(stock, d)}이다. ${mul(d, q)}로 확인하면 남는 사람이 없다.`,
          "전체를 어떤 수로 나누는지 맞게 쓴다.",
          "한 줄 인원의 몇 배가 전체인지 곱셈으로 찾는다.",
          "참가자 전체를 두 구역의 인원으로 각각 나눈다.",
        ),
        method(
          `안쪽 부분 ${math(q)}개와 바깥쪽 부분 ${math(q)}개는 서로 한 줄씩 이어져 있다. 따로 더하면 같은 줄을 두 번 세므로 입장 줄은 ${math(q)}줄이다.`,
          "두 부분을 따로 세면 같은 줄이 중복됨을 설명한다.",
          "안쪽 인원과 바깥쪽 인원을 각각 구해 합이 전체와 맞는지 확인한다.",
          "두 부분의 개수를 더한 수를 입장 줄 수로 답한다.",
        ),
      );
    },
  }),
  family({
    key: "spare-seat-row",
    lesson: 5,
    difficulty: "심화하",
    title: "새 구역에 그대로 옮기는 온전한 줄",
    insight:
      "전체에서 운영하지 않는 구역을 빼고, 남은 좌석을 몇십몇씩 두 구역에 정확히 옮겨 마지막 줄까지 확인한다.",
    prerequisites: [prior.exact, prior.inverse, prior.tensProduct],
    prompt:
      "강당에 방석이 $@$장 있다. 이 중 $@$장은 전시용으로 빼고, 나머지를 한 줄에 $@$장씩 놓아 빈자리 없이 정확히 나누어 놓는다. 모든 줄을 그대로 두 구역에 옮기는데 앞 구역에는 $@$줄만 들어간다. 뒤 구역의 줄 수와 뒤 구역에 놓인 방석 수를 구하시오.",
    editions: [
      [254, 24, 23, 4],
      [394, 58, 28, 5],
      [491, 29, 33, 6],
      [608, 38, 38, 7],
    ],
    solve([total, keep, size, first]) {
      const available = total - keep,
        q = available / size,
        last = q - first;
      requireCondition(Number.isInteger(q) && last > 0);
      return model(
        `${math(last)}줄, ${math(last * size)}장`,
        method(
          `전시 용도를 빼면 배열할 방석은 ${sub(total, keep)}장이다.`,
          "전시용 방석을 제외함을 설명한다.",
          "전시용과 실제 배치용을 두 부분으로 구분한다.",
          "전시용 방석을 한 줄마다 같은 수씩 빼는 것으로 본다.",
        ),
        method(
          `사용할 방석을 한 줄의 장수로 나누면 ${div(available, size)}줄이다. ${mul(size, q)}이므로 남는 방석 없이 정확히 놓였다.`,
          "나눗셈의 몫이나 되곱 중 하나를 맞게 구한다.",
          "한 줄 장수에 알맞은 줄 수를 곱하여 배치용 방석 수가 되는지 확인한다.",
          "전시용 방석을 뺀 값을 그대로 줄 수로 쓴다.",
        ),
        method(
          `뒤 구역에는 ${sub(q, first)}줄을 옮긴다. 줄당 장수를 곱한 ${mul(size, last)}장이 뒤 구역에 놓인다.`,
          "뒤 구역 줄 수 또는 방석 수를 구한다.",
          "앞 구역에 놓인 방석을 먼저 구해 배치용 장수에서 뺀다.",
          "앞 구역 줄 수를 뒤 구역에도 그대로 사용한다.",
        ),
      );
    },
  }),
  family({
    key: "relay-lines",
    lesson: 5,
    difficulty: "심화중",
    title: "인솔자를 빼고 다시 짜는 경기 조",
    insight:
      "인솔자까지 포함한 한 조와 실제 경기 인원을 구별하여, 먼저 출발 조 수를 복원하고 두 번째 정확한 나눗셈을 적용한다.",
    prerequisites: [prior.inverse, prior.exact, prior.twoDigitProduct],
    prompt:
      "운동 행사 참가자 $@$명에는 인솔자가 포함되어 있다. 출발할 때 한 조는 선수 $@$명과 인솔자 한 명으로, 빠지는 사람 없이 꾸렸다. 경기장에서는 인솔자를 모두 빼고 선수만 $@$명씩 새 조를 꾸렸으며 남는 선수가 없었다. 출발 조 수, 선수 수, 경기 조 수를 구하시오.",
    editions: [
      [216, 17, 34],
      [220, 21, 15],
      [275, 24, 22],
      [360, 29, 12],
    ],
    solve([total, playerSize, gameSize]) {
      const q = total / (playerSize + 1),
        players = total - q,
        games = players / gameSize;
      requireCondition(Number.isInteger(q) && Number.isInteger(games));
      return model(
        `출발 ${math(q)}조, 선수 ${math(players)}명, 경기 ${math(games)}조`,
        method(
          `출발할 때 한 조는 인솔자를 합쳐 ${add(playerSize, 1)}명이다. ${div(total, playerSize + 1)}조가 정확히 만들어진다.`,
          "출발할 때 한 조 전체의 인원을 구한다.",
          "선수 수에 하나를 더한 수의 곱으로 전체를 맞춘다.",
          "인솔자가 들어 있는 전체를 선수의 조당 인원으로 나눈다.",
        ),
        method(
          `출발 조마다 인솔자가 한 명이어서 인솔자는 모두 ${math(q)}명이다. 선수는 ${sub(total, q)}명이다.`,
          "전체에서 어떤 수를 빼야 하는지 설명한다.",
          "출발 조 수에 한 조의 선수 수를 곱한다.",
          "전체에서 인솔자 한 명만 뺀다.",
        ),
        method(
          `선수만 다시 나누면 ${div(players, gameSize)}조이다. ${mul(gameSize, games)}로 원래 선수 수가 되므로 모두 정확히 나누어졌다.`,
          "경기 조를 구하는 나눗셈을 바르게 세운다.",
          "경기 조의 가능한 수를 곱셈으로 확인한다.",
          "경기 조를 셀 때 인솔자도 다시 포함한다.",
        ),
      );
    },
  }),
  family({
    key: "interval-catalog",
    lesson: 5,
    difficulty: "심화중",
    title: "오래된 출석부에서 맞는 묶음 찾기",
    insight:
      "두 자리 묶음 크기의 이웃한 곱으로 범위 안의 가능한 전체를 제한하고, 번호 끝자리 기록으로 정답을 확정한다.",
    prerequisites: [prior.inverse, prior.exact, prior.comparePlaces],
    prompt:
      "동아리 회원은 $@$명 이상 $@$명 이하이다. 회원을 $@$명씩 같은 모둠으로 나누니 아무도 남지 않았다. 명단에는 회원 수의 일의 자리 숫자가 $@$로 적혀 있다. 회원 수와 모둠 수를 구하고 가능한 다른 회원 수가 제외되는 이유를 설명하시오.",
    editions: [
      [190, 272, 23, 0],
      [238, 330, 28, 8],
      [314, 423, 34, 4],
      [380, 498, 39, 8],
    ],
    solve([lo, hi, size, digit]) {
      const first = Math.ceil(lo / size),
        last = Math.floor(hi / size);
      const products = range(first, last).map((n) => n * size);
      const stock = only(products.filter((n) => n % 10 === digit)),
        q = stock / size;
      requireCondition(products.length >= 3);
      return model(
        `${math(stock)}명, ${math(q)}모둠`,
        method(
          `범위 바로 아래의 곱은 ${mul(size, first - 1)}이고, 범위 바로 위의 곱은 ${mul(size, last + 1)}이다. 따라서 가능한 모둠 수는 ${math(first)}에서 ${math(last)}까지다.`,
          "범위에 들지 않는 이웃 곱을 한쪽에서 찾는다.",
          "범위 양 끝을 모둠 크기로 나눈 뒤 범위 안에 온전한 곱만 찾는다.",
          "범위의 양 끝이 모두 나누어떨어진다고 가정한다.",
        ),
        method(
          `그 모둠 수를 차례로 곱하면 회원 수 후보는 ${list(products)}명이다. 이 중 일의 자리 숫자가 ${math(digit)}인 수는 ${math(stock)}뿐이다.`,
          "범위 안의 회원 수 후보를 두 가지 이상 정확히 구한다.",
          "일의 자리가 같은 인원부터 기록하고 실제 모둠으로 정확히 나뉘는지 검사한다.",
          "인원수가 아닌 모둠 수의 일의 자리를 확인한다.",
        ),
        method(
          `알맞은 인원으로 확인하면 ${div(stock, size)}로 ${math(q)}모둠이며, ${mul(size, q)}가 되어 모두 참여한다.`,
          "찾은 인원에서 모둠 수를 정확히 구한다.",
          "후보 표에서 정해진 회원 수에 대응하는 모둠 수를 읽어 확인한다.",
          "모둠 수와 총인원을 서로 바꾸어 쓴다.",
        ),
      );
    },
  }),
  family({
    key: "digit-total-pairs",
    lesson: 5,
    difficulty: "심화상",
    title: "편대 정원 카드에 붙은 세 가지 기록",
    insight:
      "정확히 나뉘는 편대 후보를 먼저 모두 찾고 편대 수의 범위와 정원·몫의 자리 기록을 함께 검증한다.",
    prerequisites: [prior.inverse, prior.exact, prior.comparePlaces],
    prompt:
      "참가자 $@$명을 한 편대에 $@$명부터 $@$명 사이의 같은 자연수 인원으로 나눈다. 남는 사람은 없고, 편대 수는 $@$개 이상이다. 정원과 편대 수의 일의 자리 숫자를 더하면 $@$이다. 한 편대의 정원과 편대 수를 구하고 다른 정원을 제외한 근거를 쓰시오.",
    editions: [
      [240, 12, 26, 13, 2],
      [336, 12, 28, 15, 8],
      [360, 12, 31, 16, 9],
      [420, 13, 35, 18, 13],
    ],
    solve([stock, lo, hi, least, digitSum]) {
      const bySize = range(lo, hi)
        .filter((d) => stock % d === 0)
        .map((d) => ({ d, q: stock / d }));
      const byCount = bySize.filter(({ q }) => q >= least);
      const sum = ({ d, q }: { d: number; q: number }) => (d % 10) + (q % 10);
      const { d, q } = only(byCount.filter((pair) => sum(pair) === digitSum));
      requireCondition(byCount.length > 1 && byCount.length < bySize.length);
      const rows = (pairs: typeof bySize) =>
        pairs.map((p) => math(`(${p.d},${p.q})`)).join(", ");
      return model(
        `정원 ${math(d)}명, ${math(q)}편대`,
        method(
          `정원에 편대 수를 곱한 값이 ${math(stock)}이어야 한다. 주어진 정원 범위에서 나머지가 없는 수를 찾아 정원과 편대 수의 짝을 쓰면 ${rows(bySize)}이다.`,
          "후보 하나가 나누어떨어지는 것을 구체적으로 확인한다.",
          "가장 작은 정원부터 각 수를 곱하는 수 후보와 짝지어 정확한 곱을 찾는다.",
          "몫을 어림한 값만 맞으면 나누어떨어진 것으로 본다.",
        ),
        method(
          `그중 편대 수가 ${math(least)} 이상인 짝은 ${rows(byCount)}이다. 이 짝들의 일의 자리 숫자 합은 차례로 ${list(byCount.map(sum))}이다.`,
          "편대 수 조건이나 일의 자리 합 조건 한 가지를 모두 적용한다.",
          "먼저 일의 자리 합을 대조하고 남은 짝의 편대 수를 비교한다.",
          "정원과 편대 수 전체를 더해 주어진 자리 숫자 합과 비교한다.",
        ),
        method(
          `자리 숫자의 합이 ${math(digitSum)}인 짝은 정원 ${math(d)}명과 ${math(q)}편대뿐이다. ${mul(d, q)}이어서 참가자도 남지 않는다.`,
          "찾은 짝이 자리나 곱 조건에 맞음을 확인한다.",
          "세 조건을 후보별로 나란히 적고 모두 통과하는 한 행을 찾는다.",
          "정원 범위 안에서 몫이 충분하지 않은 짝을 고른다.",
        ),
      );
    },
  }),
  family({
    key: "minimum-two-halls",
    lesson: 5,
    difficulty: "심화상",
    title: "어느 강당을 써도 줄 끝이 비지 않는 날",
    insight:
      "한 강당에 정확히 맞는 인원만 증가순으로 만들고, 두 번째 강당의 정확한 나눗셈으로 탈락을 증명해 최소 총원을 찾는다.",
    prerequisites: [prior.inverse, prior.exact, prior.twoDigitProduct],
    prompt:
      "현재 공연 참가자는 $@$명이다. 가 강당은 한 줄에 $@$명, 나 강당은 한 줄에 $@$명씩 앉혀야 한다. 어느 강당을 택해도 쓰는 줄을 모두 채우고 남는 사람이 없어야 한다. 참가자는 최대 $@$명까지 더 받을 수 있다. 최소 몇 명을 더 받아야 하며 그때 두 강당에서 각각 몇 줄을 쓰는지 구하시오.",
    editions: [
      [179, 18, 24, 53],
      [183, 14, 21, 61],
      [220, 16, 24, 69],
      [279, 20, 30, 87],
    ],
    solve([initial, a, b, extra]) {
      const start = Math.ceil(initial / a),
        end = Math.floor((initial + extra) / a);
      const trials = range(start, end).map((q) => a * q);
      const found = trials.find((n) => n % b === 0);
      requireCondition(found !== undefined && found > initial);
      const earlier = trials.filter((n) => n < found);
      requireCondition(earlier.length > 0);
      const leftovers = earlier.map((n) => n % b);
      return model(
        `${math(found - initial)}명 추가, 가 ${math(found / a)}줄, 나 ${math(found / b)}줄`,
        method(
          `가 강당부터 맞추면 현재부터 증원 한도 ${add(initial, extra)}명 사이에서 전체 인원 후보는 줄을 하나씩 늘려 ${list(trials)}명이다. 나머지 인원에서는 가 강당의 한 줄이 차지 않는다.`,
          "가 강당에서 온전히 나뉘는 인원 후보를 일부 찾는다.",
          "가 강당의 줄 수 범위를 구하고 그 구간의 곱을 나열한다.",
          "두 강당에 참가자를 나누어 앉히는 문제로 해석한다.",
        ),
        method(
          `${math(found)}명보다 적은 가 강당 후보는 ${list(earlier)}명이고, 이를 나 강당 줄에 앉힐 때 나머지는 각각 ${list(leftovers)}명이다. 모두 남는 사람이 있으므로 나 강당의 조건에 맞지 않는다.`,
          "작은 후보가 나 강당에서 맞지 않는 까닭을 하나 이상 보인다.",
          "나 강당에서 먼저 후보를 나열하여 더 작은 가 강당 후보가 겹치지 않는지 확인한다.",
          "처음 찾은 맞는 인원보다 적은 후보를 확인하지 않는다.",
        ),
        method(
          `${math(found)}명이면 가는 ${div(found, a)}줄, 나는 ${div(found, b)}줄에 정확히 앉는다. 이것이 가능한 첫 인원이므로 최소 ${sub(found, initial)}명을 더 받는다.`,
          "맞는 인원의 줄 수나 추가 인원 수를 구한다.",
          "두 강당의 정원과 줄 수를 되곱해 첫 공통의 전체 인원을 확인한다.",
          "가능한 전체 인원을 추가할 인원으로 쓴다.",
        ),
      );
    },
  }),
];
