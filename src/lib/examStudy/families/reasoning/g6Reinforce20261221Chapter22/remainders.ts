import {
  credit,
  d,
  exact,
  family,
  floor,
  hundred,
  list,
  m,
  only,
  proof,
  range,
  requireCondition,
  solution,
  times,
  u,
} from "./shared";

const h = (value: number) => d(value, 100);
const labels = ["가", "나", "다", "라"];

export const remainders = [
  family(5, {
    key: "quotient-fraction-to-weight",
    title: "용기 수의 소수 부분으로 되찾은 남는 무게",
    difficulty: "심화하",
    insight:
      "계산기에 표시된 몫의 소수 부분이 무게가 아닌 한 용기 분량의 일부임을 곱셈으로 해석한다.",
    prerequisites: ["e5-2-4-5-c1", "e6-2-2-2-c2"],
    prompt:
      "가루를 한 통에 $@$킬로그램씩 담습니다. 가루의 전체 무게를 한 통 분량으로 나눈 계산기의 정확한 몫은 $@$였습니다. 가득 채울 수 있는 통 수와 그 뒤 남는 가루의 무게를 구하고, 몫의 소수 부분을 그대로 킬로그램으로 읽어서는 안 되는 이유를 설명하시오.",
    editions: [
      [0.8, 3.375],
      [1.2, 4.5],
      [1.6, 5.25],
      [0.6, 6.75],
    ],
    explain([pack, quotient]) {
      const thousandths = Math.round(quotient * 1000),
        count = floor(thousandths, 1000);
      const fraction = d(thousandths % 1000, 1000);
      const remainder = h(exact(hundred(pack) * (thousandths % 1000), 1000));
      const used = h(hundred(pack) * count);
      return solution(
        `${u(count, "통")}, ${u(remainder, "킬로그램")}`,
        credit(
          `몫 ${m(quotient)}은 한 통 분량이 몇 번 들어 있는지를 나타낸다. 그중 자연수 부분이 ${m(count)}이므로 가득 채울 수 있는 통은 ${u(count, "통")}이다.`,
          "몫이 통 수를 기준으로 한다는 점은 설명했다.",
          "한 통 분량을 거듭 더하여 전체가 몇 통의 분량 사이에 있는지 살핀다.",
          "통 수를 반올림하여 가득 채우지 못한 통까지 센다.",
        ),
        credit(
          `소수 부분 ${m(fraction)}은 한 통 분량에서 남은 부분의 크기이다. 한 통이 ${u(pack, "킬로그램")}이므로 무게로 바꾸면 ${times(pack, fraction, remainder)}에서 ${u(remainder, "킬로그램")}이다.`,
          "몫의 소수 부분을 구했으나 무게로 바꾸지 않았다.",
          "전체 몫에 한 통 분량을 곱해 전체 무게를 되찾은 다음 가득 담은 양을 뺀다.",
          "몫의 소수 부분 뒤에 그대로 킬로그램을 붙인다.",
        ),
        credit(
          `가득 담은 무게는 ${u(used, "킬로그램")}이다. 남는 ${u(remainder, "킬로그램")}은 한 통 분량 ${u(pack, "킬로그램")}보다 작으므로 한 통을 더 채울 수 없다.`,
          "남는 무게가 한 통 분량보다 작다는 확인은 했으나 단위를 명확히 쓰지 않았다.",
          "한 통을 더 채우는 데 필요한 무게와 남은 무게를 비교한다.",
          "남는 값이 일보다 작은지만 보고 한 통을 더 채울 수 없는지 판단한다.",
        ),
        `계산기에 나타난 몫의 기준은 가루 한 통 분량이다.`,
        `원래 가루의 무게는 가득 담은 양과 남는 양을 합한 ${u(h(hundred(pack) * count + hundred(remainder)), "킬로그램")}임을 확인할 수 있다.`,
      );
    },
    check([pack, quotient]) {
      const p = hundred(pack),
        scaled = Math.round(1000 * quotient);
      const total = exact(p * scaled, 1000),
        n = floor(total, p),
        extra = total % p;
      return proof(
        `${u(n, "통")}, ${u(h(extra), "킬로그램")}`,
        [quotient, n],
        [d(scaled % 1000, 1000), h(extra)],
        [h(n * p), h(extra), pack],
      );
    },
  }),
  family(5, {
    key: "transfer-to-smaller",
    title: "남은 액체만 작은 통에 담기",
    difficulty: "심화하",
    insight:
      "첫 나눗셈의 실제 나머지만 두 번째 나눗셈에 넘겨 두 크기의 온전한 몫과 마지막 남는 양을 구한다.",
    prerequisites: ["e6-2-2-2-c2", "e5-2-1-5-c3"],
    prompt:
      "세척액 $@$리터가 있습니다. 먼저 큰 통에 $@$리터씩 최대한 많이 가득 담고, 남은 액만 작은 통에 $@$리터씩 최대한 많이 가득 담습니다. 큰 통과 작은 통은 각각 몇 개를 채울 수 있고 마지막에는 몇 리터가 남는지 풀이와 함께 구하시오.",
    editions: [
      [2.92, 0.6, 0.18],
      [3.6, 0.8, 0.25],
      [4.72, 1.1, 0.13],
      [5.48, 0.9, 0.07],
    ],
    explain([total, large, small]) {
      const t = hundred(total),
        g = hundred(large),
        s = hundred(small);
      const big = floor(t, g),
        rest = t - big * g,
        little = floor(rest, s),
        last = rest - little * s;
      return solution(
        `큰 통 ${u(big, "개")}, 작은 통 ${u(little, "개")}, ${u(h(last), "리터")} 남음`,
        credit(
          `모두 ${u(0.01, "리터")} 단위로 바꾸면 전체는 ${m(t)}, 큰 통 하나는 ${m(g)}이다. 큰 통에 ${u(big, "개")}를 채우면 ${u(h(big * g), "리터")}를 쓰고, ${u(big + 1, "개")}에 필요한 ${u(h((big + 1) * g), "리터")}는 처음 양보다 많다.`,
          "큰 통을 가득 채우는 개수는 구했으나 한 개를 더 채울 수 없는 이유를 쓰지 않았다.",
          "큰 통의 양을 한 통씩 빼 보아 그다음 한 통을 채우지 못하는 때까지 센다.",
          "마지막에 덜 찬 큰 통도 한 통으로 센다.",
        ),
        credit(
          `처음 양에서 큰 통에 담은 양을 빼면 ${u(h(rest), "리터")}가 남는다. 같은 단위로 쓴 ${m(rest)}을 작은 통 한 개의 ${m(s)}으로 나누면 온전히 채울 수 있는 작은 통은 ${u(little, "개")}이다.`,
          "큰 통에 담고 남은 실제 양을 구했다.",
          "남은 양 이하에서 작은 통 크기의 가장 큰 배수를 찾는다.",
          "처음 전체 양을 작은 통 크기로 다시 나눈다.",
        ),
        credit(
          `작은 통에는 합하여 ${u(h(little * s), "리터")}를 담았다. 이를 남았던 양에서 빼면 ${u(h(last), "리터")}로, 작은 통 한 개 분량보다 작다.`,
          "작은 통에 실제로 담은 양은 구했으나 마지막 나머지를 구하지 않았다.",
          "처음 양에서 큰 통과 작은 통에 담은 양을 한꺼번에 뺀다.",
          "작은 통에 담고 난 뒤에도 큰 통을 채운 직후의 나머지가 유지된다고 본다.",
        ),
        `큰 통을 다 채운 뒤에야 작은 통을 쓰므로 두 번에 나누어 계산해야 한다.`,
        `검산하면 큰 통과 작은 통에 들어 있는 양에 마지막 남은 양을 더한 것이 ${u(total, "리터")}로 처음 양과 같다.`,
      );
    },
    check([total, large, small]) {
      const t = hundred(total),
        g = hundred(large),
        s = hundred(small);
      const big = only(
        range(0, t).filter((n) => g * n <= t && t < g * (n + 1)),
      );
      const little = only(
        range(0, t).filter(
          (n) => g * big + s * n <= t && t < g * big + s * (n + 1),
        ),
      );
      const left = t - big * g - little * s;
      requireCondition(big > 0 && little > 0 && left > 0);
      return proof(
        `큰 통 ${u(big, "개")}, 작은 통 ${u(little, "개")}, ${u(h(left), "리터")} 남음`,
        [t, g, big, big + 1],
        [h(t - big * g), s, little],
        [h(little * s), h(left)],
      );
    },
  }),
  family(5, {
    key: "carry-or-empty",
    title: "다음 날까지 보관하는 통으로 늘어난 병 수",
    difficulty: "심화중",
    insight:
      "매일 따로 처리할 때의 세 나머지가 다음 날로 넘어가는지에 따라 누적 묶음 수와 마지막 잔량이 달라짐을 설명한다.",
    prerequisites: ["e6-2-2-2-c2", "e5-2-4-1-c1"],
    prompt:
      "세 날 동안 차례로 과즙 $@$리터, $@$리터, $@$리터가 들어옵니다. 들어오는 날마다 한 병에 $@$리터씩 가득 채울 수 있는 만큼 채웁니다. 비우기 방식은 그날 병에 넣지 못한 양을 매일 버립니다. 보관 방식은 그날 병에 넣지 못한 양을 다음 날 들어오는 과즙과 합쳐 쓰고 셋째 날 뒤에 남은 양은 통에 둡니다. 보관 방식에서 가득 채운 병이 세 날 합계로 몇 병 더 많은지와 셋째 날 뒤 통에 남은 양을 구하시오.",
    editions: [
      [1.55, 2.02, 1.89, 0.6],
      [1.57, 0.79, 2.34, 0.8],
      [2.35, 1.96, 2.57, 0.7],
      [1.76, 2.41, 3.51, 0.9],
    ],
    explain([a, b, c, unit]) {
      const amount = [a, b, c].map(hundred),
        p = hundred(unit);
      const separate = amount.map((x) => floor(x, p)),
        remainders = amount.map((x) => x % p);
      const sum = remainders.reduce((acc, n) => acc + n, 0),
        gain = floor(sum, p),
        left = sum % p;
      return solution(
        `${u(gain, "병")} 더 많음, ${u(h(left), "리터")} 남음`,
        credit(
          `과즙의 양을 ${u(0.01, "리터")} 단위로 세면 한 병은 ${m(p)}이다. 날마다 따로 나눈 병 수는 ${list(separate)}이고 남는 양은 리터 단위로 ${list(remainders.map(h))}이다.`,
          "버리는 방식에서 일부 날의 병 수나 나머지를 바르게 구했다.",
          "그날의 과즙에서 가득 채운 병의 분량을 빼서 넘기지 못한 양을 계산한다.",
          "세 날의 양을 바로 합쳐 매일 버렸을 때의 병 수로 계산한다.",
        ),
        credit(
          `보관하면 이미 채울 수 있었던 병 수에 더해, 원래 버릴 양도 나중에 병을 채울 때 쓰인다. 그 양을 모두 합한 ${u(h(sum), "리터")}에서 ${u(gain, "병")}을 더 채울 수 있다.`,
          "버리던 나머지들의 합은 구했으나 더 채울 수 있는 병 수를 구하지 않았다.",
          "매일 이전 날의 나머지를 그날 양에 더한 뒤 병 수와 새 나머지를 차례로 구한다.",
          "날마다 생기는 나머지가 한 병보다 작으므로 합쳐도 한 병을 만들 수 없다고 본다.",
        ),
        credit(
          `더 채운 병에 ${u(h(gain * p), "리터")}를 사용하므로 마지막에 남는 양은 ${u(`${h(sum)}-${h(gain * p)}=${h(left)}`, "리터")}이다. 이 양은 한 병보다 작다.`,
          "보관하며 더 채운 양을 구했으나 셋째 날이 끝날 때 남는 양을 구하지 않았다.",
          "세 날의 과즙 전체에서 보관 방식으로 가득 채운 모든 병의 양을 뺀다.",
          "더 채운 병에 든 양을 빼지 않고 나머지 세 개의 합을 답한다.",
        ),
        `각 날 가득 채우는 데 쓰인 과즙은 어느 방식에서나 같은 용량의 병 단위로 셀 수 있다.`,
        `처음에 받은 과즙의 합은 두 방식에서 같다. 버리던 부분을 한데 모을 때만 그 양을 포함하여 정해진 용량의 병을 더 채울 수 있다.`,
      );
    },
    check([a, b, c, unit]) {
      const deliveries = [a, b, c].map(hundred),
        p = hundred(unit);
      let stored = 0,
        difference = 0;
      for (const arrival of deliveries) {
        const today = arrival + stored;
        difference += floor(today, p) - floor(arrival, p);
        stored = today % p;
      }
      const separately = deliveries.map((x) => floor(x, p));
      const waste = deliveries.map((x) => x % p);
      const totalWaste = waste.reduce((sum, x) => sum + x, 0);
      return proof(
        `${u(difference, "병")} 더 많음, ${u(h(stored), "리터")} 남음`,
        [list(separately), list(waste.map(h))],
        [h(totalWaste), difference],
        [
          h(difference * p),
          m(`${h(totalWaste)}-${h(difference * p)}=${h(stored)}`),
        ],
      );
    },
  }),
  family(5, {
    key: "repeating-night-residue",
    title: "같은 나머지가 처음과 두 번째 나타나는 날",
    difficulty: "심화상",
    insight:
      "매일 달라지는 포장 나머지를 정수 단위로 추적하고, 처음 나머지가 없는 날의 다음 날부터 수열이 반복되는 까닭으로 두 시점을 확정한다.",
    prerequisites: ["e6-2-2-2-c2", "e5-1-2-1-c2"],
    prompt:
      "처음에 빈 통이 있습니다. 매일 아침 모래 $@$킬로그램을 보태고 한 봉지에 $@$킬로그램씩 그날 가득 채울 수 있는 만큼 채워 모두 내보냅니다. 봉지에 넣지 못한 모래는 통에 남겨 다음 날 모래와 합칩니다. 일을 마친 뒤 통에 정확히 $@$킬로그램이 남는 날은 시작부터 세어 처음 몇 번째 날과 두 번째 몇 번째 날인지 구하고 이유를 설명하시오.",
    editions: [
      [0.3, 0.8, 0.5],
      [0.4, 0.9, 0.2],
      [0.6, 1.4, 1.0],
      [0.24, 0.6, 0.36],
    ],
    explain([addition, size, goal]) {
      const a = hundred(addition),
        p = hundred(size),
        g = hundred(goal);
      const period = range(1, p).find((day) => (day * a) % p === 0);
      requireCondition(period !== undefined);
      const residues = range(1, period).map((day) => h((day * a) % p));
      const first = residues.indexOf(goal) + 1;
      requireCondition(
        first > 0 && residues.filter((x) => x === goal).length === 1,
      );
      return solution(
        `처음 ${m(first)}번째 날, 두 번째 ${m(first + period)}번째 날`,
        credit(
          `모래 ${u(0.01, "킬로그램")}을 한 단위로 세면 날마다 ${m(a)}단위가 들어오고 한 봉지에 ${m(p)}단위를 넣는다. 앞서 내보낸 것은 모두 온전한 봉지이므로 어느 날의 남는 양은 그날까지 들어온 단위 수를 ${m(p)}로 나눈 나머지이다.`,
          "한 봉지 분량과 하루에 들어오는 양을 같은 단위로 바꾸었으나 앞서 내보낸 모래가 없다고 가정할 수 있는 이유를 설명하지 않았다.",
          "매일 전날 나머지에 그날의 양을 더한 뒤 채울 수 있는 봉지의 분량을 빼 나머지를 구한다.",
          "그날 추가한 양만으로 나머지를 구해 전날 남은 양을 없앤다.",
        ),
        credit(
          `처음부터 나머지가 없어지는 날까지 남는 양을 킬로그램으로 쓰면 차례로 ${list(residues)}이다. 이때 ${u(h(g), "킬로그램")}은 ${m(first)}번째 날에 한 번만 나온다. 처음으로 나머지가 없는 날은 ${m(period)}번째 날이다.`,
          "처음 남는 날은 맞혔으나 빈 통이 다시 되는 날까지 조사하지 않았다.",
          "통이 처음 비는 때까지 매일의 나머지를 순서대로 표시하고 목표 나머지와 같은 곳을 찾는다.",
          "남는 양이 하루마다 같은 양씩 계속 증가한다고 생각한다.",
        ),
        credit(
          `그날의 끝에는 처음과 같이 통이 비어 있다. 이후 같은 양을 보태고 같은 크기의 봉지를 쓰므로 ${u(period, "일")}마다 이 순서가 반복된다. 따라서 두 번째는 ${m(`${first}+${period}=${first + period}`)}번째 날이다.`,
          "빈 통이 다시 되면 나머지가 되풀이됨을 알았으나 다음 날 번호를 찾지 못했다.",
          "빈 통이 되는 날 다음부터 다시 날마다 나머지를 구해 목표 양이 두 번째로 나타나는 때를 확인한다.",
          "처음 나타난 날에 하루만 더한다.",
        ),
        `가득 채운 봉지는 날마다 밖으로 나가고, 한 봉지를 채우기에 모자라는 양만 그대로 다음 날로 넘어간다.`,
        `첫 반복 안에서 목표 나머지가 한 번뿐이므로, 그 날과 다음 반복에서 같은 위치에 있는 날 사이에는 목표 나머지가 나오지 않는다.`,
      );
    },
    check([addition, size, goal]) {
      const a = hundred(addition),
        p = hundred(size),
        g = hundred(goal);
      let balance = 0,
        period = 0;
      const matches: number[] = [],
        firstCycle: number[] = [];
      for (const day of range(1, 2 * p)) {
        balance += a;
        while (balance >= p) balance -= p;
        if (!period) firstCycle.push(balance);
        if (!period && balance === 0) period = day;
        if (balance === g) matches.push(day);
        if (matches.length === 2) break;
      }
      requireCondition(
        period > 0 &&
          matches.length === 2 &&
          matches[1] === matches[0] + period,
      );
      return proof(
        `처음 ${m(matches[0])}번째 날, 두 번째 ${m(matches[1])}번째 날`,
        [a, p],
        [list(firstCycle.map(h)), matches[0], period],
        [period, m(`${matches[0]}+${period}=${matches[1]}`)],
      );
    },
  }),
  family(5, {
    key: "choose-paired-remainders",
    title: "두 작업대의 나머지로 만드는 새 묶음",
    difficulty: "심화상",
    insight:
      "네 나머지 중 두 개씩만 모을 수 있다는 제한에서 여섯 쌍을 비교하여 새 묶음의 최대 수와 최소 잔량을 차례로 최적화한다.",
    prerequisites: ["e6-2-2-2-c2", "e5-2-1-1-c1"],
    prompt:
      "가, 나, 다, 라 작업대에 반죽이 차례로 $@$킬로그램, $@$킬로그램, $@$킬로그램, $@$킬로그램 있습니다. 작업대마다 먼저 $@$킬로그램씩 최대한 많이 덜어 완전한 묶음을 만듭니다. 그런 뒤 서로 다른 두 작업대에서 남은 반죽만 전부 모아 같은 크기의 새 묶음을 최대한 많이 만듭니다. 새 묶음 수가 가장 많게 하되, 그런 방법이 여럿이면 두 작업대에서 모은 반죽 중 마지막에 남는 양이 가장 적어야 합니다. 어느 두 곳을 고르는지, 새 묶음 수와 마지막 남는 양을 구하고 이유를 설명하시오.",
    editions: [
      [2.6, 3.5, 4.7, 5.4, 0.8],
      [3.8, 3.2, 6.9, 5.3, 0.9],
      [3.9, 5.3, 5.8, 7.1, 1.2],
      [7.9, 6.6, 10, 7.3, 1.5],
    ],
    explain([a, b, c, e, unit]) {
      const p = hundred(unit),
        amounts = [a, b, c, e].map(hundred);
      const counts = amounts.map((x) => floor(x, p)),
        rem = amounts.map((x) => x % p);
      const pairs = rem.flatMap((x, i) =>
        rem.slice(i + 1).map((y, offset) => ({
          name: `${labels[i]}와 ${labels[i + offset + 1]}`,
          total: x + y,
        })),
      );
      const best = Math.min(
        ...pairs.filter((x) => x.total >= p).map((x) => x.total),
      );
      const picked = only(pairs.filter((x) => x.total === best));
      return solution(
        `${picked.name}, 새 묶음 ${u(1, "개")}, ${u(h(best - p), "킬로그램")} 남음`,
        credit(
          `모두 ${u(0.01, "킬로그램")} 단위로 바꾸면 한 묶음은 ${m(p)}단위이다. 가, 나, 다, 라에서 먼저 채운 묶음 수는 각각 ${list(counts)}이고, 남은 반죽은 킬로그램으로 ${list(rem.map(h))}이다. 어느 곳에서나 나머지는 한 묶음의 분량보다 작다.`,
          "작업대별 몫은 구했으나 실제 남은 양을 일부 빠뜨렸다.",
          "각 작업대에서 완전히 덜 수 있는 반죽의 양을 먼저 구한 뒤 전체량에서 뺀다.",
          "각 나눗셈의 몫을 소수로 적고 소수 부분을 그대로 남는 무게로 읽는다.",
        ),
        credit(
          `서로 다른 두 곳의 나머지를 합해도 두 묶음 분량에 이르지 못하므로 새 묶음은 많아야 ${u(1, "개")}이다. ${pairs.map(({ name, total }) => `${name}의 합은 ${u(h(total), "킬로그램")}`).join(", ")}이다. 이 중 한 묶음에 필요한 ${u(unit, "킬로그램")} 이상인 짝을 고른다.`,
          "새 묶음 수의 최대 또는 가능한 짝의 범위를 구했으나 둘을 모두 확인하지 않았다.",
          "고른 한 작업대의 나머지에 다른 한 곳씩 더해 새 묶음을 만들 수 있는지 검사한다.",
          "네 곳의 나머지를 모두 합쳐 새 묶음 수를 정한다.",
        ),
        credit(
          `새 묶음 하나를 채우는 짝은 모두 같은 양을 쓰므로 그중 합친 양이 가장 작은 짝이 마지막 잔량도 가장 작다. ${picked.name}의 ${u(h(best), "킬로그램")}이 그중 가장 작다. 한 묶음에 담고 나면 ${u(`${h(best)}-${unit}=${h(best - p)}`, "킬로그램")}이 남는다.`,
          "조건을 만족하는 두 곳을 찾았으나 그 방법이 잔량을 가장 작게 하는지 비교하지 않았다.",
          "가능한 모든 짝에서 한 묶음씩 덜어 본 뒤 남는 양을 직접 비교한다.",
          "새 묶음을 못 채우는 짝까지 포함해 합친 양이 가장 작은 두 곳을 고른다.",
        ),
        `처음 만든 묶음에 들어간 반죽은 다시 합치지 않으므로 작업대에 실제로 남은 양만 비교한다.`,
        `한 묶음을 만들 수 없는 짝은 잔량이 작아도 첫 조건에서 제외된다. 고른 짝은 새 묶음 수와 마지막 잔량 조건을 차례로 만족한다.`,
      );
    },
    check([a, b, c, e, unit]) {
      const p = hundred(unit),
        amounts = [a, b, c, e].map(hundred);
      const remainders = amounts.map((x) => x % p);
      const choices = range(0, 3).flatMap((i) =>
        range(i + 1, 3).map((j) => {
          const joint = remainders[i] + remainders[j];
          return { i, j, count: floor(joint, p), excess: joint % p };
        }),
      );
      const count = Math.max(...choices.map((v) => v.count));
      const candidates = choices.filter((v) => v.count === count);
      const excess = Math.min(...candidates.map((v) => v.excess));
      const chosen = only(candidates.filter((v) => v.excess === excess));
      requireCondition(
        count === 1 &&
          candidates.length > 1 &&
          candidates.length < choices.length,
      );
      const name = `${labels[chosen.i]}와 ${labels[chosen.j]}`;
      return proof(
        `${name}, 새 묶음 ${u(count, "개")}, ${u(h(excess), "킬로그램")} 남음`,
        [list(amounts.map((x) => floor(x, p))), list(remainders.map(h))],
        [count, unit],
        [name, h(excess + p), m(`${h(excess + p)}-${unit}=${h(excess)}`)],
      );
    },
  }),
];
