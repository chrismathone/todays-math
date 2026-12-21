import { requireCondition } from "../foundations/shared";
import {
  add,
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

export const tensDivision = [
  family({
    key: "loose-and-tens",
    lesson: 4,
    difficulty: "심화하",
    title: "뜯지 않은 열 장 띠지와 낱장 기록",
    insight:
      "몇십 장을 열 장 단위로 나누어 세고, 마지막에는 남은 띠지와 사용할 수 없는 낱장을 구별해 전체 수를 복원한다.",
    prerequisites: [prior.tens, prior.grouping, prior.remainder],
    prompt:
      "열 장씩 묶은 카드 띠지가 $@$개 있고, 띠지 밖에 낱장 $@$장이 있다. 한 꾸러미에는 카드 $@$장이 들어가며 띠지를 뜯거나 낱장을 쓰지 않는다. 꾸러미를 최대한 만들 때 꾸러미 수와 꾸리지 못한 카드 총 장수를 구하시오.",
    editions: [
      [27, 3, 40],
      [36, 7, 50],
      [43, 6, 60],
      [51, 8, 70],
    ],
    solve([bands, single, size]) {
      const per = size / 10,
        q = Math.floor(bands / per),
        rest = bands % per;
      return model(
        `${math(q)}꾸러미, ${math(rest * 10 + single)}장`,
        method(
          `${math(size)}장은 열 장짜리 띠지 ${math(per)}개이다. 낱장으로는 띠지를 만들거나 꾸러미를 채우지 않으므로 띠지만 센다.`,
          "꾸러미당 띠지 수를 구한다.",
          "꾸러미 한 개를 이루는 열 장 묶음을 하나씩 세어 단위를 맞춘다.",
          "낱장 하나를 띠지 하나와 같은 단위로 센다.",
        ),
        method(
          `띠지 ${math(bands)}개 중 ${mul(per, q)}개로 ${math(q)}꾸러미를 채운다. 띠지가 ${sub(bands, per * q)}개 남아 ${math(per)}개가 필요한 꾸러미를 더 만들 수 없다.`,
          "만들 수 있는 꾸러미 수나 남는 띠지 수를 구한다.",
          "다음 꾸러미까지 필요한 띠지 수를 구해 보유 수를 넘는지 확인한다.",
          "띠지가 남으면 언제나 꾸러미가 하나 더 생긴다고 한다.",
        ),
        method(
          `남은 띠지의 ${mul(rest, 10)}장과 띠지 밖의 ${math(single)}장을 합해 꾸리지 못한 카드는 ${math(rest * 10 + single)}장이다.`,
          "남은 띠지를 낱장 수로 바꾼다.",
          "처음 전체에서 완성 꾸러미에 든 장수를 뺀다.",
          "꾸러미를 만들 때 사용하지 않은 낱장을 답에서 뺀다.",
        ),
      );
    },
  }),
  family({
    key: "same-quotient-loss",
    lesson: 4,
    difficulty: "심화하",
    title: "배송을 늦춰도 상자 수가 같은 한계",
    insight:
      "몇십씩 채운 몫을 먼저 구한 뒤 경계의 곱을 남기고 뺄 수 있는 최대 낱개를 결정한다.",
    prerequisites: [prior.tens, prior.inverse, prior.remainder],
    prompt:
      "공예 구슬 $@$개가 있다. 한 상자에 $@$개씩 최대한 채우기 전에 일부를 늦게 받기로 했다. 처음 계획과 똑같은 수의 상자를 가득 채울 수 있도록 늦게 받을 구슬은 최대 몇 개인지, 한 개 더 늦어지면 상자 수가 어떻게 되는지 설명하시오.",
    editions: [
      [271, 40],
      [384, 50],
      [509, 60],
      [632, 70],
    ],
    solve([stock, size]) {
      const tens = Math.floor(stock / 10),
        per = size / 10,
        q = Math.floor(tens / per),
        used = q * size;
      return model(
        `최대 ${math(stock - used)}개, 한 개 더 늦으면 ${math(q - 1)}상자`,
        method(
          `구슬은 열 개씩 ${math(tens)}묶음과 낱개로 이루어져 있다. 상자당 ${math(per)}묶음을 써서 ${mul(per, q)}묶음으로 ${math(q)}상자를 채울 수 있다. 열 묶음 수에서 그만큼 빼면 다음 상자에 필요한 묶음보다 적게 남는다.`,
          "몇십으로 나눌 때 열 개 묶음으로 단위를 맞춘다.",
          "원래 전체와 이웃한 두 상자 분량을 곱으로 비교한다.",
          "열 개가 못 되는 낱개로 새 상자를 채운다고 한다.",
        ),
        method(
          `처음과 같은 수를 채우려면 ${mul(size, q)}개는 남겨야 한다. 늦게 받아도 되는 최대 수는 ${sub(stock, used)}개이다.`,
          "처음 상자를 유지하는 데 필요한 최소 수를 구한다.",
          "처음 포장 뒤 남는 낱개를 모두 뒤로 미룬다.",
          "완성 상자에 들어가는 구슬도 모두 늦게 받아도 된다고 본다.",
        ),
        method(
          `그보다 한 개 더 늦으면 ${math(used - 1)}개만 남아 ${math(q)}상자는 채울 수 없다. ${mul(size, q - 1)}개는 남아 있으므로 ${math(q - 1)}상자를 채운다.`,
          "상자 하나가 줄어드는 이유를 설명한다.",
          "한 상자가 줄면 상자 하나 분량에서 낱개 한 개만 모자란다는 점으로 확인한다.",
          "낱개 한 개를 줄여도 몫은 언제나 그대로라고 한다.",
        ),
      );
    },
  }),
  family({
    key: "joined-parcels",
    lesson: 4,
    difficulty: "심화중",
    title: "두 작업대가 모아 보낸 포장 재료",
    insight:
      "따로 포장한 나머지를 합쳐 한 상자 기준과 비교하며, 포장의 단위가 달라질 때만 몫이 변하는 이유를 설명한다.",
    prerequisites: [prior.tens, prior.remainder, prior.checkRemainder],
    prompt:
      "두 작업대에서 종이봉투 $@$장과 $@$장을 따로 세었다. 배송 상자에는 $@$장씩 가득 담는다. 두 곳에서 각각 담는 방법과 모든 봉투를 모아 한곳에서 담는 방법을 비교하여, 가득 찬 상자 수에 차이가 있는지 쓰고 한곳에서 담을 때 남는 봉투 수를 구하시오.",
    editions: [
      [173, 186, 40],
      [182, 347, 50],
      [258, 405, 60],
      [327, 394, 70],
    ],
    solve([a, b, size]) {
      const d = size / 10,
        q1 = Math.floor(a / 10 / d),
        q2 = Math.floor(b / 10 / d);
      const r1 = a - size * q1,
        r2 = b - size * q2,
        sum = r1 + r2,
        extra = Math.floor(sum / size);
      return model(
        `따로 ${math(q1 + q2)}상자, 한곳에서 ${math(q1 + q2 + extra)}상자, ${math(sum - extra * size)}장 남음`,
        method(
          `열 장 단위로 보면 상자마다 ${math(d)}묶음이 필요하다. 처음 두 작업대는 ${mul(size, q1)}장과 ${mul(size, q2)}장을 담으므로 각각 ${math(q1)}상자와 ${math(q2)}상자가 찬다.`,
          "각 작업대 중 한 곳에서 몇십으로 나눈 몫을 구한다.",
          "각 작업대에서 같은 크기의 상자 분량을 큰 몫부터 확인한다.",
          "작업대 두 곳의 봉투를 합쳐 나눈 몫을 각각의 몫으로 쓴다.",
        ),
        method(
          `따로 담고 남은 봉투는 ${sub(a, size * q1)}장과 ${sub(b, size * q2)}장으로, 합하면 ${add(r1, r2)}장이다. 이 양은 ${math(size)}장보다 ${
            extra
              ? "적지 않아서 상자 하나를 더 채울 수 있다."
              : "적어서 상자를 더 채울 수 없다."
          }`,
          "남은 양 중 하나 또는 남은 양의 합을 구한다.",
          "각 상자에 쓰인 봉투 합을 전체에서 빼 남은 양을 센다.",
          "따로 포장한 나머지는 서로 함께 쓰지 못한다고 본다.",
        ),
        method(
          `상자 수는 따로 담을 때 ${add(q1, q2)}개, 합칠 때 ${math(q1 + q2 + extra)}개다. 두 작업대를 합쳐 담고 끝에 남는 봉투는 ${math(sum - extra * size)}장이다.`,
          "상자 수가 달라지는지 또는 최종 나머지를 맞게 쓴다.",
          "모은 뒤의 전체 장수를 몇십으로 직접 나누어 비교한다.",
          "추가 상자가 있을 때도 그 안에 담은 양을 나머지에서 빼지 않는다.",
        ),
      );
    },
  }),
  family({
    key: "rescued-label",
    lesson: 4,
    difficulty: "심화중",
    title: "되돌려 담아 읽는 대여 장부",
    insight:
      "현재 상태의 몫과 나머지뿐 아니라 따로 빼 둔 단위가 다른 포장물까지 되돌려 원래 물량을 복원하고 원래 포장 몫을 확인한다.",
    prerequisites: [prior.tens, prior.checkRemainder, prior.inverse],
    prompt:
      "자료 묶음 한 상자에는 공책 $@$권이 들어간다. 공책을 다른 곳으로 보내고 남은 것만 이 상자로 가득 채웠더니 $@$상자와 낱권 $@$권이 있었다. 다른 곳으로 보낸 것은 공책 $@$권씩 든 꾸러미 $@$개였다. 처음에는 모두 몇 권이었으며 그 공책을 모두 자료 상자에 담으면 몇 상자와 몇 권이 되는지 구하시오.",
    editions: [
      [40, 5, 16, 30, 4],
      [50, 6, 19, 40, 5],
      [60, 7, 32, 50, 3],
      [70, 8, 24, 40, 6],
    ],
    solve([size, q, r, sentSize, sentQ]) {
      const available = size * q + r,
        sent = sentSize * sentQ,
        stock = available + sent;
      const originalQ = Math.floor(Math.floor(stock / 10) / (size / 10)),
        originalR = stock - originalQ * size;
      return model(
        `처음 ${math(stock)}권, ${math(originalQ)}상자와 낱권 ${math(originalR)}권`,
        method(
          `자료 상자에 찬 공책은 ${mul(size, q)}권이다. 지금 남은 공책에는 낱권도 있으므로 ${add(size * q, r)}권이다.`,
          "현재 가득 찬 상자에 든 권수를 구한다.",
          "자료 상자 속의 십 묶음을 합한 뒤 낱권을 붙여 읽는다.",
          "낱권을 현재 공책 수에서 빼거나 상자에 한 번 더 넣어 센다.",
        ),
        method(
          `보낸 공책은 ${mul(sentSize, sentQ)}권이다. 남은 공책과 다시 모으면 ${add(available, sent)}권이므로 이것이 처음 수이다.`,
          "보냈던 꾸러미의 전체 권수를 구한다.",
          "보낸 공책과 남은 것의 낱권을 모두 열 권 묶음 기준으로 합친다.",
          "보낸 꾸러미를 자료 상자와 크기가 같다고 계산한다.",
        ),
        method(
          `열 권을 한 묶음으로 세면 자료 상자 한 개에 ${math(size / 10)}묶음이 든다. 처음 수에서 ${mul(size, originalQ)}권으로 상자를 채우면 ${sub(stock, size * originalQ)}권이 남는다. 이 수가 한 상자 분량 미만이므로 ${math(originalQ)}상자이다.`,
          "처음 재고를 몇십으로 나누어 몫과 나머지 중 하나를 구한다.",
          "자료 상자 두 이웃 분량 사이에 처음 권수가 놓이는지 곱셈으로 확인한다.",
          "보낸 꾸러미 수만큼 자료 상자 수가 늘어난다고 한다.",
        ),
      );
    },
  }),
  family({
    key: "tens-remainder-codes",
    lesson: 4,
    difficulty: "심화상",
    title: "수량을 가린 세 종류의 운반 상자",
    insight:
      "묶음 단위로 가능한 전체 범위를 만든 뒤 서로 다른 상자 두 종류의 나머지 기록을 교차하여 하나만 남긴다.",
    prerequisites: [prior.tens, prior.checkRemainder, prior.comparePlaces],
    prompt:
      "물품은 열 개씩 묶여 있다. 묶음을 풀지 않고 한 상자에 $@$개씩 담으면 가득 찬 상자가 $@$개이다. 같은 물품을 처음부터 한 상자에 $@$개씩 담으면 $@$개가 남고, 처음부터 한 상자에 $@$개씩 담으면 $@$개가 남는다. 세 기록에서 가득 채울 수 있는 만큼 담았다. 처음 물품 수를 구하고 다른 수가 될 수 없는 까닭을 설명하시오.",
    editions: [
      [60, 5, 40, 20, 30, 10],
      [70, 5, 50, 10, 40, 10],
      [80, 6, 60, 0, 50, 40],
      [90, 6, 70, 50, 50, 10],
    ],
    solve([first, q, second, r2, third, r3]) {
      const candidates = range(
        (first * q) / 10,
        (first * (q + 1)) / 10 - 1,
      ).map((n) => n * 10);
      const fromSecond = candidates.filter((n) => n % second === r2);
      const fromThird = candidates.filter((n) => n % third === r3);
      const result = only(fromSecond.filter((n) => fromThird.includes(n)));
      requireCondition(fromSecond.length > 1 && fromThird.length > 1);
      return model(
        `${math(result)}개`,
        method(
          `첫 상자 ${math(q)}개를 채우려면 ${mul(first, q)}개 이상 있어야 한다. 다음 상자까지 채우는 ${mul(first, q + 1)}개보다는 적다. 열 개 묶음으로 가능한 수는 ${list(candidates)}개이다.`,
          "첫 기록이 정하는 하한이나 상한 하나를 구한다.",
          "첫 상자에 들어가는 열 묶음 수와 가능한 나머지 묶음을 세어 후보를 만든다.",
          "다음 상자까지 가득 찬 수를 후보에 포함한다.",
        ),
        method(
          `둘째 상자에 담아 ${math(r2)}개가 남는 후보는 ${list(fromSecond)}개다. 셋째 상자에 담아 ${math(r3)}개가 남는 후보는 ${list(fromThird)}개다.`,
          "둘째나 셋째 기록 하나로 후보를 모두 거른다.",
          "열 묶음 단위에서 각 상자의 온전한 배치에 남는 묶음을 더해 가능한 수를 만든다.",
          "두 기록의 나머지를 더한 뒤 첫 상자를 기준으로 계산한다.",
        ),
        method(
          `두 목록에 공통인 수는 ${math(result)}개뿐이다. 첫째 기록은 가능한 수 목록의 범위를 정했으므로 이 수만 세 기록을 모두 만족한다.`,
          "최종 후보의 세 조건 중 두 가지를 확인한다.",
          "후보마다 두 나머지를 나란히 쓰고 둘 다 맞는 행을 고른다.",
          "둘째나 셋째 어느 한 기록에만 맞으면 되는 것으로 본다.",
        ),
      );
    },
  }),
  family({
    key: "maximum-balanced-load",
    lesson: 4,
    difficulty: "심화상",
    title: "같은 수의 배송함을 채우는 최소 이동",
    insight:
      "두 창고 간 이동이 서로 반대 방향으로 몫을 바꿈을 이용해, 열 단위 후보를 비교하고 처음 균형이 되는 양을 증명한다.",
    prerequisites: [prior.tens, prior.remainder, prior.comparePlaces],
    prompt:
      "가 창고에 부품 $@$개, 나 창고에 부품 $@$개가 있다. 가 배송함 하나는 $@$개, 나 배송함 하나는 $@$개가 들어간다. 가에서 나로 열 개짜리 묶음을 많아도 $@$묶음까지 옮길 수 있다. 옮긴 뒤 각 창고에서 가득 채울 수 있는 배송함 수가 같아져야 한다. 최소 몇 묶음을 옮겨야 하며, 그때 각 창고는 배송함을 몇 개씩 채우는지 구하시오.",
    editions: [
      [360, 110, 40, 30, 13],
      [470, 130, 50, 40, 17],
      [510, 142, 50, 40, 19],
      [645, 170, 60, 50, 22],
    ],
    solve([a, b, da, db, cap]) {
      const states = range(0, cap).map((n) => ({
        n,
        qa: Math.floor(Math.floor((a - n * 10) / 10) / (da / 10)),
        qb: Math.floor(Math.floor((b + n * 10) / 10) / (db / 10)),
      }));
      const balanced = states.find(({ qa, qb }) => qa === qb);
      requireCondition(balanced !== undefined && balanced.n > 1);
      const earlier = states[balanced.n - 1];
      return model(
        `${math(balanced.n)}묶음, 각각 ${math(balanced.qa)}개`,
        method(
          `옮기기 전 가와 나는 각각 ${list([states[0].qa, states[0].qb])}개를 채울 수 있다. 한 묶음을 옮길 때 가의 부품은 열 개 줄고 나의 부품은 열 개 늘어난다. 각 창고의 열 묶음 수를 배송함당 열 묶음 수로 나누어 가득 찬 수를 구한다.`,
          "이동할 때 두 창고의 부품이 반대로 바뀌는 것을 설명한다.",
          "배송함 하나에 필요한 부품을 기준으로 각 창고의 다음 변동점을 표시한다.",
          "옮긴 부품을 두 창고에 모두 더한다.",
        ),
        method(
          `질문에 맞는 경계 직전인 ${math(earlier.n)}묶음을 옮기면 가와 나는 각각 ${list([earlier.qa, earlier.qb])}개를 채운다. 그보다 덜 옮기면 가는 이보다 적게 채우지 않고 나는 이보다 많이 채우지 않아 같을 수 없다.`,
          "처음 가능하기 전 후보 한 곳에서 배송함 수를 확인한다.",
          "영 묶음에서 시작하여 두 창고의 몫이 처음 같아질 때까지 표를 만든다.",
          "중간 한 후보만 실패한다고 확인하고 더 작은 이동을 근거 없이 제외한다.",
        ),
        method(
          `${math(balanced.n)}묶음을 옮길 때 가에는 ${sub(a, balanced.n * 10)}개, 나에는 ${add(b, balanced.n * 10)}개가 있다. 이 양으로 두 곳 모두 ${math(balanced.qa)}개씩 가득 채울 수 있으므로 이것이 최소 이동이다.`,
          "최초로 일치하는 이동의 한 창고 몫을 수로 확인한다.",
          "각 창고에서 같은 개수의 배송함에 드는 물량과 그 다음 경계를 곱해 확인한다.",
          "창고의 부품 수 자체가 같아지는 곳을 고른다.",
        ),
      );
    },
  }),
];
