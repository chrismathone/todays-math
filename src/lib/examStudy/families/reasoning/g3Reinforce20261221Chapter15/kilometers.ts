import {
  add,
  chooseTwo,
  halvingWork,
  family,
  mark,
  meters,
  mul,
  n,
  names,
  only,
  prerequisite as p,
  range,
  requireCondition,
  sub,
} from "./shared";

export const kilometerFamilies = [
  family({
    key: "outbound-versus-walking-log",
    lesson: 2,
    difficulty: "심화하",
    title: "되돌아온 걸음 두 번이 들어간 기록",
    insight:
      "총 걸은 거리에서 되돌아온 구간을 한 번만 빼야 가장 멀리 간 지점의 위치가 나온다.",
    prerequisites: [p.subtract],
    prompt: String.raw`곧은 산책로에서 출발해 안내판까지 갔다가 같은 길로 $@\,\mathrm{m}$를 되돌아와 멈췄다. 걸은 전체 거리는 $@\,\mathrm{km}\ @\,\mathrm{m}$이다. 출발점에서 안내판까지의 거리와 출발점에서 멈춘 곳까지의 거리를 각각 미터로 구하고 그 까닭을 설명하시오.`,
    editions: [
      [275, 1, 230],
      [360, 1, 540],
      [145, 1, 95],
      [315, 2, 140],
    ],
    answer: ([sign, stop]) =>
      `안내판까지 ${meters(sign)}, 멈춘 곳까지 ${meters(stop)}`,
    explain([back, k, m]) {
      const log = 1000 * k + m,
        sign = log - back,
        stop = sign - back;
      return [
        [sign, stop],
        mark(
          `킬로미터를 미터로 바꾸면 ${mul(k, 1000)}이다. 미터 부분까지 더한 전체 걸은 거리는 ${add(1000 * k, m)}, 곧 ${meters(log)}이다.`,
          "킬로미터 부분의 미터 수를 구했다.",
          "천 미터씩 모아 전체를 미터로 나타내도 된다.",
          "킬로미터 수와 미터 수를 그대로 합했다.",
        ),
        mark(
          `기록에는 안내판까지 걸은 거리와 되돌아온 거리가 함께 들어 있다. 되돌아온 거리를 한 번 빼면 ${sub(log, back)}이므로 안내판은 출발점에서 ${meters(sign)} 떨어져 있다.`,
          "전체 기록에서 되돌아온 거리를 빼는 식을 썼다.",
          "되돌아온 거리와 더해 기록을 만드는 수를 찾아도 된다.",
          "되돌아온 거리를 전체 기록에 더했다.",
        ),
        mark(
          `멈춘 곳은 안내판에서 출발점 쪽으로 되돌아온 곳이다. 안내판까지의 거리에서 다시 ${meters(back)}를 빼면 ${sub(sign, back)}, 곧 ${meters(stop)}이다.`,
          "멈춘 곳은 안내판보다 출발점에 가깝다고 밝혔다.",
          "전체 기록에서 왕복된 부분을 두 번 빼도 된다.",
          "안내판과 멈춘 곳의 출발점 기준 거리를 같게 보았다.",
        ),
      ];
    },
    solve([back, k, m]) {
      const stop = k * 1000 + m - back * 2;
      requireCondition(back > 0 && stop > 0);
      return [
        [stop + back, stop],
        [[meters(stop + 2 * back)], [meters(stop + back)], [meters(stop)]],
      ];
    },
  }),
  family({
    key: "different-distance-origins",
    lesson: 2,
    difficulty: "심화하",
    title: "서로 다른 출발 기준의 거리판",
    insight:
      "다른 기준에서 읽은 두 거리를 같은 기준으로 옮겨 어느 지점이 앞서는지 판단한다.",
    prerequisites: [p.add, p.subtract],
    prompt: String.raw`같은 방향으로 이어진 탐방로에서 문을 지나 $@\,\mathrm{m}$ 가면 거리 재기를 다시 시작하는 쉼터가 있다. 솔숲 표지에는 문에서 $@\,\mathrm{km}\ @\,\mathrm{m}$, 전망대 표지에는 쉼터에서 같은 방향으로 $@\,\mathrm{m}$라고 쓰여 있다. 문에서 출발해 같은 방향으로 갈 때 어느 곳을 먼저 만나고 그곳에서 다른 곳까지 몇 미터인지 설명하시오.`,
    editions: [
      [450, 1, 130, 760],
      [625, 1, 380, 665],
      [540, 1, 60, 710],
      [780, 1, 420, 515],
    ],
    answer: ([forestFirst, gap]) =>
      `${forestFirst ? "솔숲" : "전망대"}을 먼저 만나고 두 곳 사이는 ${meters(gap)}이다.`.replace(
        "전망대을",
        "전망대를",
      ),
    explain([s, k, m, v]) {
      const forest = k * 1000 + m,
        tower = s + v,
        first = Math.min(forest, tower),
        last = Math.max(forest, tower);
      return [
        [Number(forest < tower), last - first],
        mark(
          `솔숲까지의 킬로미터 몫은 ${mul(k, 1000)}이다. 미터 부분까지 합하면 ${add(k * 1000, m)}이므로 문에서 솔숲까지는 ${meters(forest)}이다.`,
          "솔숲 기록의 킬로미터를 미터로 바꾸었다.",
          "솔숲 기록을 천 미터 묶음과 낱 미터로 나타내도 된다.",
          "킬로미터를 백 미터로 바꾸었다.",
        ),
        mark(
          `전망대 기록은 쉼터에서 잰 거리이다. 문에서 비교하려면 쉼터까지의 거리를 보태야 한다. ${add(s, v)}이므로 문에서 전망대까지는 ${meters(tower)}이다.`,
          "전망대 기록에 쉼터까지의 거리를 더해야 함을 밝혔다.",
          "솔숲 기록에서도 쉼터까지의 거리를 빼고 비교해도 된다.",
          "쉼터 기준 전망대 거리를 문 기준 솔숲 거리와 그대로 비교했다.",
        ),
        mark(
          `문에서 재어 짧은 쪽은 ${meters(first)}이므로 ${forest < tower ? "솔숲" : "전망대"}에 먼저 닿는다. 두 곳 사이는 문에서의 거리 차인 ${sub(last, first)}, 곧 ${meters(last - first)}이다.`,
          "먼저 만나는 곳을 찾았다.",
          "두 지점을 한 방향으로 놓고 그 사이만 세어도 된다.",
          "문에서 두 지점까지의 거리를 더했다.",
        ),
      ];
    },
    solve([s, k, m, v]) {
      const distanceFromShelter = 1000 * k + m - s;
      requireCondition(distanceFromShelter > 0 && distanceFromShelter !== v);
      return [
        [Number(distanceFromShelter < v), Math.abs(distanceFromShelter - v)],
        [
          [meters(distanceFromShelter + s)],
          [meters(s + v)],
          [meters(Math.abs(distanceFromShelter - v))],
        ],
      ];
    },
  }),
  family({
    key: "midpoint-from-opposite-gates",
    lesson: 2,
    difficulty: "심화중",
    title: "반대쪽 문 기록으로 찾는 가운데 지점",
    insight:
      "서로 다른 끝에서 잰 거리로 한 구간을 복구하고 고정된 교대점이 가운데에 오도록 옮길 방향과 거리를 정한다.",
    prerequisites: [p.subtract, p.split],
    prompt: String.raw`곧은 길에서 동문과 서문의 거리는 $@\,\mathrm{km}\ @\,\mathrm{m}$이다. 두 문 사이에서 동문부터 $@\,\mathrm{m}$ 떨어진 곳에 임시 교대점이 있다. 두 사람이 각 문에서 걸어와 같은 거리를 걷도록 교대점을 어느 문 쪽으로 몇 미터 옮겨야 하는지와 새 교대점에서 각 문까지의 거리를 구하고 설명하시오.`,
    editions: [
      [1, 540, 685],
      [1, 730, 968],
      [1, 860, 814],
      [2, 280, 1265],
    ],
    answer: ([east, shift, half]) =>
      `${east ? "동문" : "서문"} 쪽으로 ${meters(shift)}, 각 문까지 ${meters(half)}`,
    explain([k, r, east]) {
      const total = k * 1000 + r,
        west = total - east,
        half = total / 2;
      const shift = Math.abs(east - half);
      return [
        [Number(east > half), shift, half],
        mark(
          `문 사이 거리는 ${mul(k, 1000)}에 미터 몫을 더한 ${add(k * 1000, r)}이다. 임시 교대점에서 서문까지는 남은 부분이므로 ${sub(total, east)}, 곧 ${meters(west)}이다.`,
          "두 문 사이의 거리를 미터로 나타냈다.",
          "문 사이 전체를 한 줄로 두고 남은 구간을 표시해도 된다.",
          "두 사람이 처음에 걷는 거리의 합을 문 사이 거리보다 크게 썼다.",
        ),
        mark(
          `두 사람이 각 문에서 교대점으로 오므로 두 거리를 합하면 늘 ${meters(total)}이다. 같은 거리를 걷게 하려면 전체를 반으로 나눈다. ${halvingWork(total)} 따라서 각각 ${meters(half)}를 걸어야 한다.`,
          "새 교대점까지의 거리 두 개가 전체를 똑같이 나눔을 밝혔다.",
          "처음 두 거리의 차를 반으로 나누고 긴 쪽에서 그만큼 덜어도 된다.",
          "새 교대점을 임시 교대점과 서문의 중간으로 잡았다.",
        ),
        mark(
          `동문 쪽에서 재면 처음 거리는 ${meters(east)}, 새 거리는 ${meters(half)}이다. 동문에서의 거리가 ${east > half ? "줄어야" : "늘어야"} 하므로 ${east > half ? "동문" : "서문"} 쪽으로 옮긴다. 옮기는 거리는 ${sub(Math.max(east, half), Math.min(east, half))}, 곧 ${meters(shift)}이다.`,
          "옮길 방향 또는 거리를 바르게 밝혔다.",
          "서문에서의 거리 변화로 옮길 방향과 거리를 구해도 된다.",
          "옮기는 거리로 처음 두 거리의 차 전부를 썼다.",
        ),
      ];
    },
    solve([k, r, east]) {
      const total = k * 1000 + r,
        west = total - east,
        difference = east - west;
      requireCondition(
        east > 0 && west > 0 && difference !== 0 && difference % 2 === 0,
      );
      const shift = Math.abs(difference) / 2;
      return [
        [Number(difference > 0), shift, east - difference / 2],
        [[meters(west)], [meters(east - difference / 2)], [meters(shift)]],
      ];
    },
  }),
  family({
    key: "duplicated-spur-in-distance-book",
    lesson: 2,
    difficulty: "심화중",
    title: "왕복 샛길이 들어간 거리 기록",
    insight:
      "본길을 직접 걸은 기록과 샛길을 왕복한 기록의 차로 샛길 편도를 복원한다.",
    prerequisites: [p.subtract, p.split],
    prompt: String.raw`안내소에서 마을로 가는 길 중간에 관찰대로 빠지는 샛길이 있다. 지난번에는 중간 갈림길에서 관찰대까지 갔다가 같은 샛길로 갈림길에 돌아와 마을로 갔더니 $@\,\mathrm{km}\ @\,\mathrm{m}$를 걸었다. 오늘은 샛길에 들어가지 않아 $@\,\mathrm{m}$만 걸었다. 안내소에서 갈림길까지 $@\,\mathrm{m}$라면 갈림길에서 관찰대까지의 거리와 안내소에서 갈림길을 거쳐 관찰대까지의 거리를 구하고 설명하시오.`,
    editions: [
      [2, 190, 1530, 720],
      [1, 965, 1285, 530],
      [2, 365, 1645, 840],
      [2, 540, 1700, 950],
    ],
    answer: ([spur, fromGate]) =>
      `갈림길에서 ${meters(spur)}, 안내소에서 ${meters(fromGate)}`,
    explain([k, r, road, toFork]) {
      const total = 1000 * k + r,
        doubled = total - road,
        spur = doubled / 2;
      return [
        [spur, toFork + spur],
        mark(
          `지난 기록을 미터로 바꾸면 킬로미터 몫이 ${mul(k, 1000)}이고, 모두 ${add(k * 1000, r)}, 곧 ${meters(total)}이다. 두 날 모두 안내소에서 마을까지 같은 본길을 걸었다.`,
          "지난번의 전체를 미터로 나타냈다.",
          "킬로미터 몫과 미터 몫을 따로 놓고 본길을 비교해도 된다.",
          "오늘 본길에 관찰대로 가는 거리가 들어 있다고 생각했다.",
        ),
        mark(
          `본길을 덜어 낸 ${sub(total, road)}는 갈림길과 관찰대 사이를 갔다 돌아온 거리이다. 두 방향의 거리가 같으므로 왕복 길이의 반이 한 번의 거리이다. ${halvingWork(doubled)} 따라서 한 번의 거리는 ${meters(spur)}이다.`,
          "두 기록의 차가 샛길을 두 번 간 거리임을 밝혔다.",
          "편도 거리를 두 번 보태었을 때 지난 기록이 되는지 확인해도 된다.",
          "두 기록의 차를 곧바로 편도로 썼다.",
        ),
        mark(
          `안내소에서 관찰대까지는 마을에 갈 필요 없이 갈림길에서 샛길을 한 번만 걷는다. ${add(toFork, spur)}이므로 ${meters(toFork + spur)}이다.`,
          "안내소에서 갈림길까지의 거리와 샛길 편도를 더했다.",
          "두 구간을 이어 그려 그 합을 찾아도 된다.",
          "갈림길에서 마을까지도 함께 더했다.",
        ),
      ];
    },
    solve([k, r, road, toFork]) {
      const total = 1000 * k + r;
      requireCondition(toFork < road);
      const spur = only(range(1, total).filter((d) => road + d + d === total));
      return [
        [spur, toFork + spur],
        [[meters(total)], [meters(spur)], [meters(toFork + spur)]],
      ];
    },
  }),
  family({
    key: "distance-budget-for-two-detours",
    lesson: 2,
    difficulty: "심화상",
    title: "필수 샛길과 함께 고르는 두 방문지",
    insight:
      "필수 방문지의 왕복과 본길을 먼저 확보한 다음 두 방문지의 조합을 최소·최대 거리 조건으로 가른다.",
    prerequisites: [p.add, p.subtract, p.tens],
    prompt: String.raw`본길 $@\,\mathrm{km}\ @\,\mathrm{m}$를 끝까지 걷는다. 도중에 갈림길에서 필수 방문지까지 $@\,\mathrm{m}$를 갔다가 그 갈림길로 돌아와야 한다. 본길의 다른 갈림길에서 가, 나, 다, 라 방문지까지 가는 편도 거리는 차례로 $@\,\mathrm{m}$, $@\,\mathrm{m}$, $@\,\mathrm{m}$, $@\,\mathrm{m}$이다. 이 네 곳 중 두 곳을 각각 그 갈림길에서 왕복한다. 걸은 전체가 $@\,\mathrm{km}\ @\,\mathrm{m}$ 이상, $@\,\mathrm{km}\ @\,\mathrm{m}$ 이하가 되는 방문지의 짝과 전체 거리를 구하고 설명하시오.`,
    editions: [
      [1, 120, 150, 105, 175, 255, 330, 2, 290, 2, 325],
      [1, 240, 125, 115, 185, 275, 370, 2, 250, 2, 290],
      [1, 320, 135, 150, 215, 300, 460, 2, 600, 2, 650],
      [1, 195, 165, 100, 215, 275, 445, 2, 455, 2, 540],
    ],
    answer: ([i, j, d]) => `${names[i]}와 ${names[j]}, 모두 ${meters(d)}`,
    explain([k, r, required, a, b, c, d, lk, lr, hk, hr]) {
      const road = 1000 * k + r,
        fixed = road + 2 * required,
        lower = 1000 * lk + lr,
        upper = 1000 * hk + hr;
      const min = lower - fixed,
        max = upper - fixed,
        options = [a, b, c, d];
      const rows = chooseTwo(4).map(([i, j]) => ({
        i,
        j,
        sum: options[i] + options[j],
      }));
      const { i, j, sum } = only(
        rows.filter(({ sum }) => min <= 2 * sum && 2 * sum <= max),
      );
      return [
        [i, j, fixed + 2 * sum],
        mark(
          `킬로미터를 미터로 바꾼다. 본길은 ${mul(k, 1000)}에 미터 몫을 보탠 ${add(k * 1000, r)}이다. 필수 방문지는 ${mul(required, 2)}만큼 왕복하므로 미리 정해진 거리는 ${add(road, required * 2)}, 곧 ${meters(fixed)}이다.`,
          "본길과 필수 왕복을 합산할 식을 썼다.",
          "본길에 필수 편도를 두 번 보태도 된다.",
          "필수 방문의 편도를 한 번만 더했다.",
        ),
        mark(
          `전체 거리의 양 끝도 ${mul(lk, 1000)}, ${mul(hk, 1000)}에 미터 몫을 보탠 ${add(lk * 1000, lr)}, ${add(hk * 1000, hr)}이다. 정해진 거리를 각각 빼면 ${sub(lower, fixed)}, ${sub(upper, fixed)}이다. 따라서 두 방문지의 왕복 거리 합은 ${meters(min)} 이상 ${meters(max)} 이하에 있어야 한다.`,
          "전체의 양 끝 중 하나에서 정해진 거리를 덜었다.",
          "각 짝의 전체 거리를 직접 구해 전체의 양 끝과 비교해도 된다.",
          "본길만 빼고 허용 범위를 정했다.",
        ),
        mark(
          `앞의 방문지를 하나씩 골라 뒤의 방문지와 짝지으면 빠짐이 없다. ${rows.map(({ i, j, sum }) => `${names[i]}와 ${names[j]}는 편도 합 ${add(options[i], options[j])}, 왕복 합 ${mul(sum, 2)}`).join(", ")}이다. 범위 안에 드는 짝은 ${names[i]}와 ${names[j]}뿐이고 전체는 ${add(fixed, 2 * sum)}, 곧 ${meters(fixed + 2 * sum)}이다.`,
          "짝을 여럿 비교해 범위에 드는 짝을 찾았다.",
          "허용 왕복 거리를 반으로 줄이고 편도 합을 비교해도 된다.",
          "한 방문지 거리만 허용 범위에 대조했다.",
        ),
      ];
    },
    solve([k, r, required, a, b, c, d, lk, lr, hk, hr]) {
      const fixed = k * 1000 + r + required + required,
        lower = lk * 1000 + lr,
        upper = hk * 1000 + hr;
      const options = [a, b, c, d];
      const [i, j, total] = only(
        chooseTwo(4).flatMap(([i, j]) => {
          const total = fixed + 2 * options[i] + 2 * options[j];
          return total >= lower && total <= upper ? [[i, j, total]] : [];
        }),
      );
      return [
        [i, j, total],
        [
          [meters(fixed)],
          [meters(lower - fixed), meters(upper - fixed)],
          [meters(total)],
        ],
      ];
    },
  }),
  family({
    key: "fewer-stops-with-maximum-leg",
    lesson: 2,
    difficulty: "심화상",
    title: "거리 제한을 지키면서 생략하는 쉼터",
    insight:
      "한 구간에 허용되는 최대 거리로 두 번 방문할 가능성을 증명하고 첫 쉼터 후보별로 가능한 마지막 쉼터를 찾는다.",
    prerequisites: [p.add, p.subtract],
    prompt: String.raw`곧은 길의 전체 길이는 $@\,\mathrm{km}\ @\,\mathrm{m}$이다. 출발점에서 가, 나, 다, 라 쉼터까지는 차례로 $@\,\mathrm{m}$, $@\,\mathrm{m}$, $@\,\mathrm{m}$, $@\,\mathrm{m}$이다. 출발점부터 첫 쉼터, 이웃한 두 방문 쉼터 사이, 마지막 쉼터부터 도착점까지를 각각 $@\,\mathrm{m}$ 이하로 걷는다. 조건을 지키며 쉼터에 가장 적게 들르는 횟수와 그때 들를 수 있는 쉼터의 조합을 모두 구하고 설명하시오.`,
    editions: [
      [1, 680, 400, 575, 1085, 1195, 620],
      [1, 790, 475, 620, 1090, 1260, 680],
      [1, 860, 460, 600, 1160, 1280, 710],
      [1, 705, 410, 595, 1080, 1240, 635],
    ],
    answer: ([count, ...pairs]) =>
      `${n(count)}곳, ${pairs.map((pair) => names[Math.floor(pair / 4)] + "와 " + names[pair % 4]).join(" 또는 ")}`,
    explain([k, r, a, b, c, d, limit]) {
      const total = 1000 * k + r,
        marks = [a, b, c, d],
        lower = total - limit;
      const first = [0, 1].filter((i) => marks[i] <= limit),
        last = [2, 3].filter((i) => marks[i] >= lower);
      const rows = first.flatMap((i) =>
        last.map((j) => ({ i, j, gap: marks[j] - marks[i] })),
      );
      const fits = rows.filter(({ gap }) => gap <= limit);
      return [
        [2, ...fits.map(({ i, j }) => 4 * i + j)],
        mark(
          `길이의 킬로미터 몫은 ${mul(k, 1000)}이고 미터까지 합하면 ${add(k * 1000, r)}, 곧 ${meters(total)}이다. 쉼터에 한 곳만 들르면 두 구간이다. 둘 다 한도까지 걸어도 ${add(limit, limit)}이므로 도착점에 못 미친다.`,
          "한 곳만 들를 때 두 구간이 생김을 밝혔다.",
          "어떤 쉼터도 출발점과 도착점 양쪽에서 한도 안에 있지 않음을 보여도 된다.",
          "쉼터 한 곳에 들르면 세 구간이라고 했다.",
        ),
        mark(
          `첫 쉼터의 눈금은 ${meters(limit)} 이하여야 한다. 그러므로 첫 후보는 ${first.map((i) => names[i]).join(", ")}이다. 마지막 쉼터는 끝에 ${meters(limit)}만큼만 남기거나 그보다 적게 남겨야 한다. 출발점에서 적어도 ${sub(total, limit)}, 곧 ${meters(lower)} 떨어져야 하므로 마지막 후보는 ${last.map((i) => names[i]).join(", ")}이다.`,
          "첫 후보 또는 마지막 후보를 바르게 좁혔다.",
          "도착점에서 거꾸로 한도만큼 가서 마지막 후보를 표시해도 된다.",
          "마지막 쉼터도 출발점에서 한도 이하만 남겼다.",
        ),
        mark(
          `남은 짝의 가운데 구간을 모두 구하면 ${rows.map(({ i, j }) => `${names[i]}와 ${names[j]}는 ${sub(marks[j], marks[i])}`).join(", ")}이다. ${meters(limit)} 이하인 짝은 ${fits.map(({ i, j }) => `${names[i]}와 ${names[j]}`).join(", ")}이다. 이 짝들로 갈 수 있으므로 필요한 쉼터는 적어도 두 곳이고 두 곳이면 충분하다.`,
          "가운데 구간을 한도와 비교해 가능한 짝을 찾았다.",
          "각 짝의 세 구간을 모두 써서 각각 한도를 넘지 않는지 보여도 된다.",
          "처음과 마지막 구간만 맞는 짝을 모두 답에 넣었다.",
        ),
      ];
    },
    solve([k, r, a, b, c, d, limit]) {
      const total = 1000 * k + r,
        marks = [a, b, c, d];
      requireCondition(
        total > 2 * limit && b <= limit && limit < c && b < total - limit,
      );
      const pairs = chooseTwo(4).filter(
        ([i, j]) =>
          Math.max(marks[i], marks[j] - marks[i], total - marks[j]) <= limit,
      );
      requireCondition(pairs.length > 0 && pairs.length < 4);
      return [
        [2, ...pairs.map(([i, j]) => 4 * i + j)],
        [
          [meters(total)],
          [meters(total - limit)],
          [...pairs.map(([i, j]) => sub(marks[j], marks[i]))],
        ],
      ];
    },
  }),
];
