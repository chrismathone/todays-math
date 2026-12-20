import {
  family,
  list,
  mark,
  math,
  only,
  proof,
  range,
  requireCondition,
  response,
  result,
  tex,
} from "./shared";

const delivery = family({
  key: "delivery-source-reconciliation",
  lesson: 3,
  difficulty: "심화하",
  title: "최종 장부로 두 납품처 중 실제 납품을 판별",
  insight:
    "장부의 받은 양을 먼저 복원해 두 납품처의 상자 단위 총수와 나눈 몫을 대조한다.",
  prerequisites: ["e3-1-3-2-c2", "e5-1-1-2-c2", "e4-1-6-5-c2"],
  prompt:
    "한 교실에 준비한 물감이 $@$통 있었습니다. 가 업체에서 왔다면 상자에 $@$통씩 든 $@$상자를 $@$개 교실에, 나 업체에서 왔다면 상자에 $@$통씩 든 $@$상자를 $@$개 교실에 남김없이 똑같이 나눕니다. 우리 교실은 받는 교실 중 하나이며 두 업체 중 한 곳에서만 물감을 받았습니다. 물감 $@$통을 쓰고 보니 $@$통이 남았습니다. 어느 업체에서 몇 통을 받았는지 두 납품 방식과 장부를 비교하는 풀이 과정과 답을 쓰시오.",
  editions: [
    [16, 12, 3, 6, 10, 4, 8, 7, 15],
    [19, 14, 4, 7, 15, 6, 9, 8, 21],
    [13, 15, 6, 10, 12, 4, 8, 5, 17],
    [21, 18, 4, 12, 18, 6, 9, 9, 24],
  ],
  explain([stock, sa, ba, ga, sb, bb, gb, used, end]) {
    const grant = end + used - stock,
      a = (sa * ba) / ga,
      b = (sb * bb) / gb;
    const winner = a === grant ? "가" : "나";
    const issued =
      winner === "가"
        ? tex`${sa}\times${ba}\div${ga}`
        : tex`${sb}\times${bb}\div${gb}`;
    return response(
      `${winner} 업체, ${math(grant)}통`,
      mark(
        `쓰고 남은 ${math(end)}통에 쓴 ${math(used)}통을 더하면 사용 직전에는 ${math(end + used)}통이었다. 이 수에서 처음 준비한 ${math(stock)}통을 빼면 받은 양은 ${math(`${end + used}-${stock}=${grant}`)}통이다.`,
        "남은 수에 사용한 수를 되돌려 더했다.",
        "처음 준비한 양과 마지막 양의 변화를 먼저 구하고 사용량을 그 변화에 합쳐도 된다.",
        "받아 온 물감과 처음 준비한 물감을 구별하지 않음",
      ),
      mark(
        `가 업체의 전체는 ${math(tex`${sa}\times${ba}=${sa * ba}`)}통이고 우리 교실 몫은 ${math(tex`${sa * ba}\div${ga}=${a}`)}통이다. 나 업체의 전체는 ${math(tex`${sb}\times${bb}=${sb * bb}`)}통이고 우리 교실 몫은 ${math(tex`${sb * bb}\div${gb}=${b}`)}통이다.`,
        "두 업체 중 한 곳의 교실 몫을 바르게 구했다.",
        "상자 수와 상자당 물감 수를 곱한 다음 교실 수로 나누는 혼합식으로 쓸 수 있다.",
        "전체 상자 속 물감 수를 우리 교실이 받은 양으로 봄",
      ),
      mark(
        `장부에서 되찾은 ${math(grant)}통과 같은 쪽은 ${winner} 업체뿐이다. 그 업체의 값을 장부에 넣으면 ${math(`${stock}+${issued}-${used}=${end}`)}이 되어 남은 양도 맞는다.`,
        "맞는 업체 또는 받은 수를 바르게 골랐다.",
        "두 업체의 경우에 마지막 남는 양까지 각각 구한 뒤 장부를 비교해도 된다.",
        "업체 전체 납품량의 크기만으로 판정함",
      ),
    );
  },
  check([stock, sa, ba, ga, sb, bb, gb, used, end]) {
    const amounts = [(sa * ba) / ga, (sb * bb) / gb];
    requireCondition(amounts.every(Number.isInteger));
    const index = only(
      amounts.flatMap((n, i) => (stock + n - used === end ? [i] : [])),
    );
    return proof(
      `${index === 0 ? "가" : "나"} 업체, ${math(amounts[index])}통`,
      [end + used, result(amounts[index])],
      amounts.map(result),
      [amounts[index], result(end)],
    );
  },
});

const kits = family({
  key: "limiting-badge-components",
  lesson: 3,
  difficulty: "심화하",
  title: "두 재고를 각각 정리해 꾸러미 수를 제한하는 물품 찾기",
  insight:
    "공급과 사용을 물품별로 계산하고 하나씩 필요한 두 물품 중 적은 양으로 최대 완성 수를 정한다.",
  prerequisites: ["e3-1-3-1-c1", "e5-1-1-1-c3"],
  prompt:
    "공작실에 카드가 $@$장 있었습니다. 카드 $@$장씩 든 묶음 $@$개를 $@$개 공작실에 남김없이 똑같이 나눈 한 몫을 받았고 카드 $@$장을 먼저 썼습니다. 끈은 처음에 $@$개 있었고, 끈 $@$개씩 든 묶음 $@$개를 $@$개 공작실에 남김없이 똑같이 나눈 한 몫을 받은 뒤 $@$개를 먼저 썼습니다. 남은 카드 한 장과 끈 한 개로 꾸러미 하나를 만듭니다. 꾸러미를 최대 몇 개 만들고 무엇이 몇 개 남는지 풀이 과정과 답을 쓰시오.",
  editions: [
    [11, 12, 4, 8, 5, 7, 14, 3, 7, 2],
    [9, 15, 4, 10, 3, 12, 12, 5, 6, 4],
    [14, 14, 4, 7, 6, 13, 10, 4, 8, 4],
    [15, 16, 3, 8, 4, 11, 15, 4, 12, 2],
  ],
  explain([a, sa, na, ga, ua, b, sb, nb, gb, ub]) {
    const cardShare = (sa * na) / ga,
      cordShare = (sb * nb) / gb;
    const cards = a + cardShare - ua,
      cords = b + cordShare - ub;
    const count = Math.min(cards, cords),
      gap = Math.abs(cards - cords);
    const left = cards > cords ? "카드" : "끈",
      unit = cards > cords ? "장" : "개";
    return response(
      `꾸러미 ${math(count)}개, 남는 ${left} ${math(gap)}${unit}`,
      mark(
        `카드는 묶음 속 전체 ${math(tex`${sa}\times${na}=${sa * na}`)}장을 ${math(ga)}개 공작실에 나누어 ${math(cardShare)}장 받는다. 처음 수를 더하고 미리 쓴 수를 빼면 ${math(`${a}+${cardShare}-${ua}=${cards}`)}장이 남는다.`,
        "나눈 카드 몫을 바르게 구했다.",
        "카드의 지급·사용을 괄호 없는 혼합식 하나로 나타내어 계산해도 된다.",
        "카드를 나누기 전에 공작실의 처음 카드까지 합침",
      ),
      mark(
        `끈도 묶음 속 전체 ${math(tex`${sb}\times${nb}=${sb * nb}`)}개를 ${math(gb)}개 공작실에 나누어 ${math(cordShare)}개 받는다. 준비된 끈은 ${math(`${b}+${cordShare}-${ub}=${cords}`)}개이다.`,
        "나눈 끈 몫을 바르게 구했다.",
        "처음 끈 수에서 쓴 끈 수를 빼고 받은 몫을 더해도 된다.",
        "끈의 받은 몫을 카드의 나누는 수로 구함",
      ),
      mark(
        `꾸러미 하나마다 카드와 끈이 하나씩 필요해 적은 쪽을 다 쓰면 더 만들 수 없다. 따라서 최대 ${math(count)}개를 만들고, 많은 쪽인 ${left}${left === "카드" ? "가" : "이"} ${math(`${Math.max(cards, cords)}-${count}=${gap}`)}${unit} 남는다.`,
        "적게 준비된 물품을 골랐다.",
        "카드와 끈을 하나씩 짝지어 남은 물품을 세어도 된다.",
        "많은 쪽 수만큼 꾸러미를 만들 수 있다고 봄",
      ),
    );
  },
  check([a, sa, na, ga, ua, b, sb, nb, gb, ub]) {
    requireCondition((sa * na) % ga === 0 && (sb * nb) % gb === 0);
    const cards = (ga * (a - ua) + sa * na) / ga,
      cords = (gb * (b - ub) + sb * nb) / gb;
    const feasible = range(0, cards + cords).filter(
      (n) => n <= cards && n <= cords,
    );
    const count = feasible[feasible.length - 1];
    requireCondition(cards !== cords && count > 0);
    const left = cards > cords ? "카드" : "끈",
      unit = cards > cords ? "장" : "개";
    return proof(
      `꾸러미 ${math(count)}개, 남는 ${left} ${math(Math.max(cards, cords) - count)}${unit}`,
      [(sa * na) / ga, result(cards)],
      [(sb * nb) / gb, result(cords)],
      [count, result(Math.max(cards, cords) - count)],
    );
  },
});

const shelfRange = family({
  key: "backward-shelf-interval",
  lesson: 3,
  difficulty: "심화중",
  title: "보관 범위를 배분하기 전의 열린 상자 수로 되돌리기",
  insight:
    "최종 재고의 양 끝을 되돌려 전체 투입 범위를 좁힌 다음 정확히 나누어떨어지는 후보만 남긴다.",
  prerequisites: ["e5-1-1-1-c1", "e4-1-3-5-c2", "e4-1-6-3-c2"],
  prompt:
    "한 상자에 손수건이 $@$장씩 들어 있습니다. 한 상자 이상 열어 그 안의 손수건을 $@$개 교실에 남김없이 똑같이 나눕니다. 우리 교실은 원래 손수건이 $@$장 있었고, 몫을 받은 뒤 $@$장을 씁니다. 그러고 나서 우리 교실에 손수건이 $@$장 이상 $@$장 이하로 남게 하려면 열 수 있는 상자 수를 모두 쓰고, 다른 상자 수는 안 되는 까닭을 풀이 과정에 쓰시오.",
  editions: [
    [12, 8, 7, 4, 12, 19],
    [10, 6, 6, 3, 12, 20],
    [15, 8, 8, 5, 16, 27],
    [14, 9, 9, 4, 13, 24],
  ],
  explain([size, rooms, stock, used, lo, hi]) {
    const q0 = lo + used - stock,
      q1 = hi + used - stock,
      min = q0 * rooms,
      max = q1 * rooms;
    const candidates = range(Math.ceil(min / size), Math.floor(max / size));
    const accepted = candidates.filter((n) => (size * n) % rooms === 0);
    return response(
      `${list(accepted)}상자`,
      mark(
        `마지막 재고에 쓴 ${math(used)}장을 다시 더하고 처음 ${math(stock)}장을 빼면 받은 몫이다. 아래쪽 끝은 ${math(`${lo}+${used}-${stock}=${q0}`)}장, 위쪽 끝은 ${math(`${hi}+${used}-${stock}=${q1}`)}장이다.`,
        "받은 몫의 범위 한쪽을 바르게 복원했다.",
        "최종 재고와 받은 몫의 차를 먼저 구해 양 끝에 같은 수를 반영해도 된다.",
        "마지막 재고 범위를 그대로 나눈 몫의 범위로 사용함",
      ),
      mark(
        `교실이 ${math(rooms)}개이므로 배분할 전체는 ${math(tex`${q0}\times${rooms}=${min}`)}장 이상 ${math(tex`${q1}\times${rooms}=${max}`)}장 이하이다. 한 상자에 ${math(size)}장씩 있으므로 이 범위의 전체를 만드는 상자 수는 ${list(candidates)}개이다.`,
        "배분할 전체 범위의 한쪽 끝이나 가능한 상자 범위를 찾았다.",
        "상자 수를 하나 늘릴 때마다 전체 수가 상자당 장수만큼 늘어나는 것을 이용해도 된다.",
        "받은 몫만 기준으로 열 상자 수를 정함",
      ),
      mark(
        `그 상자 수로 나오는 전체는 차례로 ${list(candidates.map((n) => size * n))}장이다. 이 가운데 ${math(rooms)}개 교실에 나누고 남지 않는 경우는 ${accepted.map((n) => `${math(n)}상자에서 한 교실에 ${math((n * size) / rooms)}장씩 받는 경우`).join(", ")}이다. 이 범위 밖의 상자 수는 마지막 재고 조건부터 맞지 않는다.`,
        "후보에 나누어떨어짐 조건을 바르게 적용했다.",
        "후보의 배분 몫을 구한 뒤 마지막 재고까지 대입해 확인할 수 있다.",
        "상자 수가 범위에 들면 손수건이 남는 경우도 허용함",
      ),
    );
  },
  check([size, rooms, stock, used, lo, hi]) {
    const eligible = range(1, hi * rooms).filter(
      (count) =>
        lo <= stock + (size * count) / rooms - used &&
        stock + (size * count) / rooms - used <= hi,
    );
    const accepted = eligible.filter((count) => (size * count) % rooms === 0);
    requireCondition(accepted.length > 0);
    return proof(
      `${list(accepted)}상자`,
      [result(lo - stock + used), result(hi - stock + used)],
      [
        result((lo - stock + used) * rooms),
        result((hi - stock + used) * rooms),
      ],
      accepted.map((count) => count * size),
    );
  },
});

const balanced = family({
  key: "sealed-envelope-equalization",
  lesson: 3,
  difficulty: "심화중",
  title: "두 배분 기록을 맞추는 온 봉투 이동",
  insight:
    "두 집단의 재고를 복원하고 옮길 때 줄고 늘어나는 양을 함께 반영해 필요한 교환 단위를 결정한다.",
  prerequisites: ["e5-1-1-2-c2", "e4-1-6-4-c2", "e4-1-3-5-c2"],
  prompt:
    "가 모둠은 처음에 스티커 $@$장이 있었습니다. $@$장씩 든 상자 $@$개의 스티커를 $@$개 모둠에 남김없이 똑같이 나눈 한 몫을 받은 뒤 $@$장을 썼습니다. 나 모둠은 처음에 $@$장이 있었고, 별도로 $@$장씩 든 상자 $@$개의 스티커를 $@$개 모둠에 남김없이 똑같이 나눈 한 몫을 받아 $@$장을 썼습니다. 가가 나에게 스티커를 한 봉투에 $@$장씩 담아 온전한 봉투째 보냅니다. 두 모둠에 같은 수가 남도록 하려면 가가 보내야 할 봉투 수와 그때 한 모둠에 남는 스티커 수를 풀이 과정과 함께 쓰시오.",
  editions: [
    [11, 14, 9, 3, 4, 6, 7, 5, 5, 8, 2],
    [13, 12, 9, 6, 5, 4, 11, 8, 8, 5, 4],
    [18, 13, 5, 5, 6, 11, 6, 3, 9, 8, 5],
    [10, 14, 4, 4, 8, 5, 11, 5, 5, 8, 2],
  ],
  explain([a, sa, na, ga, ua, b, sb, nb, gb, ub, envelope]) {
    const qa = (sa * na) / ga,
      qb = (sb * nb) / gb,
      first = a + qa - ua,
      second = b + qb - ub;
    const gap = first - second,
      delta = envelope * 2,
      sent = gap / delta,
      end = second + sent * envelope;
    return response(
      `봉투 ${math(sent)}개, 한 모둠에 ${math(end)}장`,
      mark(
        `가의 배분에서는 상자 속 ${math(sa * na)}장을 ${math(ga)}개 모둠에 나누어 ${math(qa)}장씩 받으므로 가의 남은 수는 ${math(`${a}+${qa}-${ua}=${first}`)}장이다. 나의 배분에서는 상자 속 ${math(sb * nb)}장을 ${math(gb)}개 모둠에 나누어 ${math(qb)}장씩 받으므로 나의 남은 수는 ${math(`${b}+${qb}-${ub}=${second}`)}장이다.`,
        "한 모둠의 나누어 받은 양과 마지막 수를 바르게 구했다.",
        "각 모둠의 스티커 수를 곱셈·나눗셈을 먼저 계산하는 혼합식으로 써도 된다.",
        "두 모둠이 서로 다른 곳에서 받은 상자를 한꺼번에 나눔",
      ),
      mark(
        `이때 가가 ${math(`${first}-${second}=${gap}`)}장 더 많다. 봉투 하나를 보내면 가에서 ${math(envelope)}장 줄고 나에서 ${math(envelope)}장 늘므로 두 모둠의 차이는 ${math(`${envelope}+${envelope}=${delta}`)}장 줄어든다.`,
        "봉투 하나가 양쪽 수에 각각 미치는 변화를 설명했다.",
        "가에서 줄어드는 만큼 나에서 늘어나는 모습을 막대로 나타내도 된다.",
        "두 모둠의 차이가 봉투 한 개의 장수만큼만 준다고 봄",
      ),
      mark(
        `차이가 사라지려면 봉투 ${math(tex`${gap}\div${delta}=${sent}`)}개를 보내야 한다. 이는 스티커 ${math(sent * envelope)}장이므로 가에서는 ${math(`${first}-${sent * envelope}=${end}`)}장, 나에서는 ${math(`${second}+${sent * envelope}=${end}`)}장이 남는다.`,
        "봉투 수나 같은 마지막 수를 바르게 구했다.",
        "두 모둠의 합을 반으로 나누어 목표 수를 알고 나가 더 받아야 할 수를 봉투 수로 바꾸어도 된다.",
        "장수의 차이를 그대로 봉투 수로 답함",
      ),
    );
  },
  check([a, sa, na, ga, ua, b, sb, nb, gb, ub, envelope]) {
    requireCondition((sa * na) % ga === 0 && (sb * nb) % gb === 0);
    const left = a - ua + (sa * na) / ga,
      right = b - ub + (sb * nb) / gb;
    const sent = only(
      range(1, Math.floor(left / envelope)).filter(
        (n) => left - envelope * n === right + envelope * n,
      ),
    );
    return proof(
      `봉투 ${math(sent)}개, 한 모둠에 ${math((left + right) / 2)}장`,
      [result(left), result(right)],
      [result(left - right), result(envelope * 2)],
      [result(sent), result((left + right) / 2)],
    );
  },
});

const reserve = family({
  key: "common-reserve-maximum",
  lesson: 3,
  difficulty: "심화상",
  title: "서로 다른 배분에서 남김을 막는 공통 최대 보관량",
  insight:
    "두 배분에 필요한 최소량으로 공통 보관량의 상한을 정하고 두 정확한 나눗셈을 동시에 확인한다.",
  prerequisites: ["e5-1-1-2-c3", "e4-1-3-6-c2", "e4-1-6-3-c2"],
  prompt:
    "가 작업대는 종이가 $@$장씩 든 상자 $@$개를, 나 작업대는 $@$장씩 든 상자 $@$개를 받았습니다. 두 작업대는 각자 같은 수의 종이를 예비용으로 떼어 두고 나머지를 가에서 $@$개 모둠, 나에서 $@$개 모둠에 남김없이 똑같이 나눕니다. 가의 각 모둠에는 종이 $@$장을 따로 주고 $@$장을 쓰게 하며, 나의 각 모둠에는 $@$장을 따로 주고 $@$장을 쓰게 합니다. 마지막에 가 모둠마다 $@$장 이상, 나 모둠마다 $@$장 이상을 남겨야 합니다. 각 작업대가 예비용으로 떼어 둘 수 있는 최대 장수와 그때 두 작업대의 한 모둠에 남는 장수를 각각 풀이 과정과 함께 쓰시오.",
  editions: [
    [10, 8, 11, 10, 3, 8, 5, 3, 9, 6, 9, 14],
    [12, 8, 13, 6, 4, 7, 7, 3, 9, 5, 12, 13],
    [11, 10, 12, 11, 5, 8, 5, 4, 9, 3, 10, 9],
    [12, 9, 12, 10, 3, 4, 7, 2, 7, 4, 16, 12],
  ],
  explain([a, ac, b, bc, ag, bg, giveA, useA, giveB, useB, needA, needB]) {
    const A = a * ac,
      B = b * bc,
      minA = needA + useA - giveA,
      minB = needB + useB - giveB;
    const maxA = A - minA * ag,
      maxB = B - minB * bg;
    const limit = Math.min(maxA, maxB);
    const candidates = range(0, limit)
      .filter((n) => (A - n) % ag === 0)
      .reverse();
    const keep = candidates.find((n) => (B - n) % bg === 0);
    requireCondition(keep !== undefined);
    const tried = candidates.filter((n) => keep <= n),
      endA = (A - keep) / ag + giveA - useA,
      endB = (B - keep) / bg + giveB - useB;
    return response(
      `각각 ${math(keep)}장 보관, 가 ${math(endA)}장, 나 ${math(endB)}장`,
      mark(
        `마지막 수에서 거꾸로 따지면 한 모둠이 처음 받아야 할 양은 가에서 최소 ${math(`${needA}+${useA}-${giveA}=${minA}`)}장, 나에서 최소 ${math(`${needB}+${useB}-${giveB}=${minB}`)}장이다. 가는 전체 ${math(`${A}`)}장 중 ${math(tex`${minA}\times${ag}=${minA * ag}`)}장을, 나는 전체 ${math(B)}장 중 ${math(tex`${minB}\times${bg}=${minB * bg}`)}장을 배분에 남겨야 한다.`,
        "한 작업대에서 처음 각 모둠이 받아야 할 최소 몫을 구했다.",
        "따로 주고 쓰는 과정이 모둠 종이 수를 얼마나 늘리는지 먼저 구해도 된다.",
        "마지막 최소량을 나눌 종이의 최소 몫으로 그대로 사용함",
      ),
      mark(
        `예비용은 가에서 ${math(`${A}-${minA * ag}=${maxA}`)}장까지, 나에서 ${math(`${B}-${minB * bg}=${maxB}`)}장까지 가능하므로 공통 상한은 ${math(limit)}장이다. 상한 이하에서 가의 나눗셈이 나누어떨어지는 예비용 수를 큰 것부터 살피면 ${list(tried)}장 순이다. 처음 가능한 수를 찾기 위해 나의 배분량을 각각 ${math(bg)}로 나누면 나머지는 차례로 ${list(tried.map((n) => (B - n) % bg))}이다.`,
        "두 보관량 상한 중 작은 것을 골랐거나 한쪽 정확한 나눗셈을 적용했다.",
        "상한부터 한 장씩 줄이며 두 작업대 모두에서 나머지가 없는 경우를 찾아도 된다.",
        "한 작업대의 상한이나 정확한 나눗셈만 적용함",
      ),
      mark(
        `따라서 최대 ${math(keep)}장을 떼어 둔다. 가는 한 모둠에 ${math(tex`(${A}-${keep})\div${ag}=${(A - keep) / ag}`)}장씩 나눈 뒤 ${math(`${(A - keep) / ag}+${giveA}-${useA}=${endA}`)}장이 남는다. 나는 ${math(tex`(${B}-${keep})\div${bg}=${(B - keep) / bg}`)}장씩 나눈 뒤 ${math(`${(B - keep) / bg}+${giveB}-${useB}=${endB}`)}장이 남는다.`,
        "가능한 예비용 수와 한 작업대의 마지막 수를 구했다.",
        "최대 후보를 각각의 배분식에 대입해 나머지와 최소량을 검산해도 된다.",
        "예비용 종이를 모둠마다 한 번씩 떼어 냄",
      ),
    );
  },
  check([a, ac, b, bc, ag, bg, giveA, useA, giveB, useB, needA, needB]) {
    const A = a * ac,
      B = b * bc;
    const valid = range(0, Math.min(A, B)).flatMap((n) => {
      const ga = (A - n) / ag,
        gb = (B - n) / bg;
      const ea = ga + giveA - useA,
        eb = gb + giveB - useB;
      return Number.isInteger(ga) &&
        Number.isInteger(gb) &&
        ea >= needA &&
        eb >= needB
        ? [{ n, ea, eb }]
        : [];
    });
    requireCondition(valid.length > 0);
    const { n, ea, eb } = valid[valid.length - 1];
    const maxA = A - ag * (needA + useA - giveA),
      maxB = B - bg * (needB + useB - giveB);
    return proof(
      `각각 ${math(n)}장 보관, 가 ${math(ea)}장, 나 ${math(eb)}장`,
      [A, B, result(A - maxA), result(B - maxB)],
      [result(maxA), result(maxB), n],
      [n, result(ea), result(eb)],
    );
  },
});

const formatPair = (packs: number, groups: number) =>
  math(`(${packs}, ${groups})`);
const twoDays = family({
  key: "matching-two-day-plans",
  lesson: 3,
  difficulty: "심화상",
  title: "두 날의 다른 배분 조건을 모두 만족하는 계획 수",
  insight:
    "첫날 조건을 기준으로 상자 수와 모둠 수의 짝을 모으고 다음 날의 정확한 나눗셈과 재고 범위로 거른다.",
  prerequisites: ["e3-2-6-2-c1", "e4-1-3-5-c1", "e5-1-1-2-c2"],
  prompt:
    "체험 교실에서 두 날에 같은 수의 상자를 열어 그 안의 자석을 모두 나누어 줍니다. 첫날은 한 상자에 $@$개, 다음 날은 한 상자에 $@$개가 들어 있습니다. 날마다 $@$상자 이상 $@$상자 이하를 열고, 첫날에는 $@$개 이상 $@$개 이하의 모둠에, 다음 날에는 첫날보다 한 모둠 더 많은 모둠에 자석을 남김없이 똑같이 나눕니다. 두 날 모두 모둠마다 빈 작업대에서 시작합니다. 첫날 각 모둠은 나눈 몫에 낱개 $@$개를 더 받아 $@$개를 쓰고 $@$개 이상 $@$개 이하를 남깁니다. 다음 날 각 모둠은 나눈 몫에 낱개 $@$개를 더 받아 $@$개를 쓰고 $@$개 이상 $@$개 이하를 남깁니다. 조건에 맞는 계획을 (날마다 열 상자 수, 첫날 모둠 수)의 짝으로 모두 쓰고 몇 가지인지 풀이 과정과 함께 쓰시오.",
  editions: [
    [8, 7, 3, 10, 3, 6, 3, 2, 13, 23, 9, 5, 12, 25],
    [14, 11, 3, 8, 4, 7, 7, 6, 13, 22, 7, 5, 8, 15],
    [12, 15, 5, 12, 4, 7, 3, 6, 14, 22, 3, 4, 14, 23],
    [12, 14, 3, 11, 3, 6, 7, 5, 8, 14, 8, 4, 10, 19],
  ],
  explain([a, b, p0, p1, g0, g1, xa, ya, la, ha, xb, yb, lb, hb]) {
    const lowA = la + ya - xa,
      highA = ha + ya - xa,
      lowB = lb + yb - xb,
      highB = hb + yb - xb;
    const rows = range(g0, g1).map((g) => ({
      g,
      candidates: range(
        Math.max(p0, Math.ceil((lowA * g) / a)),
        Math.min(p1, Math.floor((highA * g) / a)),
      ).filter((n) => (a * n) % g === 0),
    }));
    const eligible = rows.flatMap(({ g, candidates }) =>
      candidates.map((p) => ({
        p,
        g,
        q: Math.floor((b * p) / (g + 1)),
        rest: (b * p) % (g + 1),
      })),
    );
    const accepted = eligible
      .filter(({ q, rest }) => rest === 0 && lowB <= q && q <= highB)
      .sort((x, y) => x.p - y.p || x.g - y.g);
    return response(
      `${math(accepted.length)}가지, ${accepted.map(({ p, g }) => formatPair(p, g)).join(", ")}`,
      mark(
        `몫에 낱개를 더 받기 전으로 되돌리면 첫날에는 ${math(lowA)}개 이상 ${math(highA)}개 이하, 다음 날에는 ${math(lowB)}개 이상 ${math(highB)}개 이하를 나누어 받아야 한다. 마지막 수에 쓴 수를 더한 뒤 따로 받은 수를 뺐기 때문이다.`,
        "한 날의 처음 몫 범위를 복원했다.",
        "각 날짜에서 낱개의 증감이 몫을 얼마나 바꾸는지 먼저 구해도 된다.",
        "마지막 범위를 공동 배분 몫의 범위로 그대로 사용함",
      ),
      mark(
        `첫날 모둠 수별로 처음 몫의 두 끝에 모둠 수를 곱해 전체 범위를 찾는다. 예를 들어 ${math(g0)}모둠이면 전체가 ${math(tex`${lowA}\times${g0}=${lowA * g0}`)}개 이상 ${math(tex`${highA}\times${g0}=${highA * g0}`)}개 이하이다. 그 범위 안에서 상자당 ${math(a)}개씩 나오는 전체 중 모둠 수로 나누어떨어지는 경우를 남긴다. ${rows.map(({ g, candidates }) => `${math(g)}모둠에는 ${candidates.length ? `${list(candidates)}상자가 맞는다.` : "맞는 상자 수가 없다."}`).join(" ")}`,
        "첫날의 잘못된 상자 수를 제외하고 일부 짝을 바르게 구했다.",
        "허용된 상자 수와 첫날 모둠 수를 교차 표로 쓰고 정확히 나누어떨어지는 몫을 검사해도 된다.",
        "상자 수만 같으면 모둠 수도 두 날에 같다고 봄",
      ),
      mark(
        `다음 날은 각 짝에서 상자 수에 ${math(b)}를 곱하고 첫날보다 하나 큰 모둠 수로 나눈다. ${eligible.map(({ p, g, q, rest }) => `${formatPair(p, g)}에서는 ${rest ? `나머지가 ${math(rest)}개이다.` : `몫이 ${math(q)}개이다.`}`).join(" ")} 나머지가 없고 몫이 다음 날 범위에 드는 짝은 ${accepted.map(({ p, g }) => formatPair(p, g)).join(", ")}이므로 모두 ${math(accepted.length)}가지이다.`,
        "다음 날의 나누어떨어짐이나 몫의 범위를 적용해 일부 후보를 제외했다.",
        "다음 날 조건을 먼저 검사하고 그중 첫날에도 맞는 짝을 남겨도 된다.",
        "나머지가 있는 몫도 범위만 맞으면 세어 줌",
      ),
    );
  },
  check([a, b, p0, p1, g0, g1, xa, ya, la, ha, xb, yb, lb, hb]) {
    const first = range(p0, p1).flatMap((packs) =>
      range(g0, g1).flatMap((groups) => {
        const qa = (a * packs) / groups,
          end = qa + xa - ya;
        return Number.isInteger(qa) && la <= end && end <= ha
          ? [{ packs, groups }]
          : [];
      }),
    );
    const accepted = first.filter(({ packs, groups }) => {
      const qb = (b * packs) / (groups + 1),
        end = qb + xb - yb;
      return Number.isInteger(qb) && lb <= end && end <= hb;
    });
    requireCondition(accepted.length > 0);
    return proof(
      `${math(accepted.length)}가지, ${accepted.map(({ packs, groups }) => formatPair(packs, groups)).join(", ")}`,
      [la - xa + ya, ha - xa + ya, lb - xb + yb, hb - xb + yb],
      [
        result((la - xa + ya) * g0),
        result((ha - xa + ya) * g0),
        ...new Set(first.map(({ packs }) => math(packs))),
      ],
      accepted.map(({ packs, groups }) => formatPair(packs, groups)),
    );
  },
});

export const fourOperations = [
  delivery,
  kits,
  shelfRange,
  balanced,
  reserve,
  twoDays,
];
