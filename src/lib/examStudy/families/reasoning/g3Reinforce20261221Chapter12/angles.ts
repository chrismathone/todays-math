import {
  cm,
  direction,
  explain,
  family,
  high,
  low,
  m,
  mark,
  middle,
  only,
  prior,
  range,
} from "./shared";

const turns = (n: number) => (n === 1 ? "오른쪽" : "왼쪽");
const plus = (a: number, b: number) => m(`${a}+${b}=${a + b}`);
const minus = (a: number, b: number) => m(`${a}-${b}=${a - b}`);
const repeat = (count: number, value: number) =>
  range(1, count).fill(value).join("+");

export const angles = [
  family({
    key: "corner-two-cords",
    lesson: 2,
    difficulty: low,
    title: "모서리에 포갤 두 끈",
    insight:
      "길이 순서가 아니라 같은 꼭짓점에서 보이는 두 방향을 사용해 직각을 이루는 짝을 고른다.",
    prerequisites: [prior.ray, prior.difference],
    prompt:
      "같은 못에서 북쪽으로 빨간 끈 $@\\,\\mathrm{cm}$, 남쪽으로 흰 끈 $@\\,\\mathrm{cm}$, 동쪽으로 파란 끈 $@\\,\\mathrm{cm}$가 곧게 뻗어 있다. 삼각자의 직각 꼭짓점을 못에 맞추고 한 변을 빨간 끈에 댄다. 나머지 변에도 끈 하나를 맞추려면 어느 끈에 대어야 하는지 쓰고, 두 끈의 길이 차를 구하시오. 각의 크기를 어떻게 비교했는지도 설명하시오.",
    editions: [
      [8, 8, 3],
      [5, 5, 9],
      [10, 8, 3],
      [8, 11, 10],
    ],
    explain([r, w, b]) {
      const gap = Math.abs(r - b);
      const answer = `파란 끈, 길이 차 ${cm(gap)}`;
      return explain(
        answer,
        "각의 꼭짓점은 두 변이 함께 시작하는 점이다.",
        mark(
          "삼각자의 직각 꼭짓점을 못에 맞추고 한 변을 북쪽으로 뻗은 빨간 끈에 포갠다.",
          "공통 꼭짓점을 못에 놓았다.",
          "삼각자의 한 변과 끈의 방향을 맞춘다고 설명한다.",
          "삼각자를 끈 끝에 놓는다.",
        ),
        mark(
          `흰 끈 ${cm(w)}는 빨간 끈과 한 곧은 줄에서 반대쪽으로 뻗어 직각의 나머지 변과 맞지 않는다. 파란 끈이 뻗은 동쪽과 빨간 끈이 뻗은 북쪽은 직각을 이루므로 파란 끈이 나머지 변에 닿는다.`,
          "파란 끈의 방향이 맞음을 보였다.",
          "같은 못에서 북쪽과 동쪽으로 향하는 모서리와 비교한다.",
          "길이가 같거나 가까운 끈을 고른다.",
        ),
        mark(
          `포개는 데 끈의 길이는 영향을 주지 않는다. 두 끈의 길이 차는 ${minus(Math.max(r, b), Math.min(r, b))}이므로 ${cm(gap)}이다.`,
          "비교해야 할 두 끈의 길이를 골랐다.",
          "짧은 끈 길이에 더하여 긴 끈 길이가 되는 수를 구한다.",
          "삼각자에 파란 끈 전체가 꼭 맞아야 직각이라고 본다.",
        ),
        `그러므로 닿는 끈은 파란 끈이고 길이 차는 ${cm(gap)}이다.`,
      );
    },
    check([r, w, b]) {
      const cords = [
        [0, "빨간", r],
        [2, "흰", w],
        [1, "파란", b],
      ] as const;
      const [, name, length] = only(
        cords.filter(([heading]) => heading % 2 === 1),
      );
      return [
        `${name} 끈, 길이 차 ${cm(Math.abs(r - length))}`,
        "빨간 끈",
        `흰 끈 ${cm(w)}`,
        cm(Math.abs(r - length)),
      ];
    },
  }),
  family({
    key: "finish-corner-with-wedges",
    lesson: 2,
    difficulty: low,
    title: "직각이 되게 같은 쐐기 더 놓기",
    insight:
      "같은 꼭짓점에 이어 붙인 각 조각의 벌어진 정도를 단위로 삼아 직각과의 차를 찾는다.",
    prerequisites: [prior.ray, prior.difference],
    prompt:
      "꼭짓점에서 벌어진 정도가 모두 같은 각 조각이 있다. 꼭짓점을 한데 맞추고 틈이나 겹침 없이 차례로 놓으면 $@$개가 모여 직각이 된다. 파란 줄 위에서 시작해 조각 $@$개를 이어 놓았다. 그 각을 파란 줄 쪽 변은 그대로 두고 직각으로 만드는 데 같은 조각을 몇 개 더 이어야 하는지 설명하시오.",
    editions: [
      [5, 2],
      [7, 3],
      [6, 1],
      [9, 3],
    ],
    explain([full, used]) {
      const missing = full - used,
        answer = `${m(missing)}개`;
      return explain(
        answer,
        "각의 크기는 꼭짓점에서 두 변이 벌어진 정도이다.",
        mark(
          `조각의 꼭짓점과 변을 틈 없이 맞추면 벌어진 정도가 조각 ${m(full)}개만큼일 때 직각이 된다.`,
          "직각이 되는 조각 수를 읽었다.",
          "삼각자 위에 필요한 수만큼 포개어 확인한다.",
          "조각을 감싸는 바깥 길이로 직각을 정한다.",
        ),
        mark(
          `지금은 ${m(used)}개만큼 벌어져 있다. 파란 줄 쪽은 고정하고 다른 변 쪽에 이어 놓아야 이미 놓은 조각과 겹치지 않는다.`,
          "파란 줄 쪽이 고정됨을 밝혔다.",
          "있는 조각이 차지한 각을 한 부분으로 표시한다.",
          "두 변 쪽에 아무렇게나 조각을 붙인다.",
        ),
        mark(
          `부족한 조각 수는 ${minus(full, used)}이다. 이어 붙인 뒤에는 처음 조각과 새 조각이 함께 직각을 채운다.`,
          "목표 수에서 이미 놓은 조각 수를 빼는 뜻을 보였다.",
          "이미 놓은 수부터 직각을 채우는 수까지 한 개씩 센다.",
          "두 수를 더한다.",
        ),
        `따라서 조각을 ${answer} 더 이어야 한다.`,
      );
    },
    check([full, used]) {
      const n = only(range(0, full).filter((i) => used + i === full));
      return [`${m(n)}개`, full, used, minus(full, used)];
    },
  }),
  family({
    key: "corner-card-pairs",
    lesson: 2,
    difficulty: middle,
    title: "이웃한 방향 카드의 짝",
    insight:
      "같은 방향과 반대 방향인 짝을 버린 뒤, 특정 방향 카드가 들어가는 짝을 서로 겹치지 않게 모은다.",
    prerequisites: [prior.ray, prior.sum],
    prompt:
      "북쪽 방향표 $@$장, 동쪽 방향표 $@$장, 남쪽 방향표 $@$장, 서쪽 방향표 $@$장이 있다. 두 장을 골라 화살표의 시작점을 겹쳐 놓는다. 두 화살표가 직각을 이루고 북쪽 방향표는 쓰지 않는 짝은 모두 몇 가지인지 구하시오. 같은 방향표끼리도 장마다 구별하며, 두 장을 고르는 순서는 구별하지 않는다. 빠짐없이 센 까닭을 설명하시오.",
    editions: [
      [2, 3, 2, 2],
      [1, 2, 3, 3],
      [3, 4, 2, 4],
      [2, 2, 4, 3],
    ],
    explain([north, east, south, west]) {
      const e = east * south,
        w = west * south,
        total = e + w;
      const answer = `${m(total)}가지`;
      return explain(
        answer,
        "두 방향표가 각을 이루는 변이 되려면 시작점을 같은 꼭짓점에 놓는다.",
        mark(
          `북쪽 방향표 ${m(north)}장을 쓰지 않으면 동쪽과 남쪽, 남쪽과 서쪽만 직각의 두 변이 된다. 동쪽과 서쪽은 한 곧은 줄에서 서로 반대 방향이다.`,
          "직각을 이루는 두 방향의 짝 하나를 찾았다.",
          "남쪽을 기준으로 좌우의 방향표를 맞추어 본다.",
          "동쪽과 서쪽을 직각인 짝으로 센다.",
        ),
        mark(
          `남쪽 방향표 한 장마다 동쪽은 ${m(east)}장, 서쪽은 ${m(west)}장씩 짝지을 수 있다. 남쪽 방향표가 ${m(south)}장이어서 동쪽과 짝짓는 수는 ${m(`${repeat(south, east)}=${e}`)}이므로 ${m(e)}가지이다. 서쪽과 짝짓는 수는 ${m(`${repeat(south, west)}=${w}`)}이므로 ${m(w)}가지이다.`,
          "동쪽 또는 서쪽을 쓰는 짝의 수 한 가지를 맞게 구했다.",
          "각 남쪽 방향표 옆에 맞는 카드를 하나씩 짝지어 기록한다.",
          "방향이 같다는 이유로 서로 다른 장을 하나로 센다.",
        ),
        mark(
          `한 짝에는 남쪽 방향표가 반드시 한 장 있으므로 두 종류의 짝이 겹치지 않는다. 전부 합하면 ${plus(e, w)}이다.`,
          "두 종류를 합해야 함을 밝혔다.",
          "동쪽과 서쪽 카드를 한 묶음으로 보고 남쪽 카드 각각과 이어 세어도 된다.",
          "카드를 고른 순서를 바꾼 짝을 다시 센다.",
        ),
        `따라서 조건에 맞는 짝은 ${answer}이다.`,
      );
    },
    check(counts) {
      const cards = counts.flatMap((n, d) => Array<number>(n).fill(d));
      let east = 0,
        west = 0;
      for (const [i, a] of cards.entries())
        for (const b of cards.slice(i + 1)) {
          if (a === 0 || b === 0 || Math.abs(a - b) !== 1) continue;
          if (a === 1 || b === 1) east++;
          else west++;
        }
      return [
        `${m(east + west)}가지`,
        counts[0],
        [east, west],
        plus(east, west),
      ];
    },
  }),
  family({
    key: "slide-corner-check",
    lesson: 2,
    difficulty: middle,
    title: "맞닿은 부분을 지나 옮긴 직각자",
    insight:
      "한 변씩 같은 방향으로 옮긴 두 직각에 공통으로 들어간 부분과 양 바깥쪽 부분을 구별하여 가려진 각의 크기를 복원한다.",
    prerequisites: [prior.ray, prior.difference],
    prompt:
      "한 점에서 뻗은 네 반직선이 왼쪽부터 가, 나, 다, 라 순서로 놓여 있다. 가와 라 사이의 벌어진 정도는 직각 두 개를 이은 것보다 작고, 그 안에 나와 다가 있다. 가와 다 사이, 나와 라 사이가 각각 직각이다. 이 직각을 똑같이 벌어진 작은 각으로 채우면 $@$개가 딱 들어가고, 가와 나 사이는 그 작은 각 $@$개만큼 벌어져 있다. 나와 다 사이, 다와 라 사이를 채우는 데 각각 작은 각 몇 개가 필요한지 이유를 들어 설명하시오.",
    editions: [
      [6, 2],
      [7, 2],
      [8, 3],
      [9, 2],
    ],
    explain([full, left]) {
      const overlap = full - left,
        right = full - overlap;
      const answer = `나와 다 사이 ${m(overlap)}개, 다와 라 사이 ${m(right)}개`;
      return explain(
        answer,
        "각을 재는 작은 각은 모두 같은 꼭짓점에서 꼭 맞게 이어 놓는다.",
        mark(
          `가와 다 사이의 직각에는 가와 나 사이 및 나와 다 사이가 들어 있다. 두 부분을 합하면 작은 각 ${m(full)}개만큼이다.`,
          "먼저 살핀 직각의 양 끝을 밝혔다.",
          "네 방향을 차례로 짧은 표로 적어 두 직각에 들어가는 부분을 표시한다.",
          "가와 나 사이만 직각으로 본다.",
        ),
        mark(
          `가에서 나까지 작은 각 ${m(left)}개만큼 벌어졌으므로 나와 다 사이는 ${minus(full, left)}개만큼이다. 이 부분은 나와 라 사이의 직각에도 들어 있다.`,
          "가에서 나까지의 벌어진 정도를 직각에서 빼야 함을 밝혔다.",
          "가와 다 사이에 조각을 늘어놓고 나보다 왼쪽인 조각을 덜어 낸다.",
          "직각 두 개를 서로 겹침 없이 놓였다고 본다.",
        ),
        mark(
          `두 번째 직각에서 나와 다 사이를 빼면 다와 라 사이가 남는다. 따라서 ${minus(full, overlap)}개만큼으로 가와 나 사이와 벌어진 정도가 같다.`,
          "두 번째 직각에서 겹친 부분을 빼야 함을 밝혔다.",
          "두 직각의 같은 부분을 지우고 양쪽에 남은 벌어진 정도를 비교한다.",
          "앞서 구한 가운데의 작은 각 수를 그대로 쓴다.",
        ),
        `따라서 ${answer}가 필요하다.`,
      );
    },
    check([full, left]) {
      const [mid, right] = only(
        range(1, full - 1).flatMap((mid) =>
          range(1, full - 1)
            .filter((right) => left + mid === full && mid + right === full)
            .map((right) => [mid, right]),
        ),
      );
      return [
        `나와 다 사이 ${m(mid)}개, 다와 라 사이 ${m(right)}개`,
        full,
        minus(full, left),
        minus(full, mid),
      ];
    },
  }),
  family({
    key: "right-corner-wedge-matching",
    lesson: 2,
    difficulty: high,
    title: "각 조각 두 개씩 맞춰 만드는 직각",
    insight:
      "조각의 벌어진 정도를 비교 단위로 삼아 가능한 두 종류의 짝과 재고가 각 짝에 주는 한계를 모두 적용한다.",
    prerequisites: [prior.ray, prior.sum, prior.difference],
    prompt:
      "똑같이 벌어진 작은 각 여섯 개를 빈틈없이 이어 놓으면 직각이 된다. 가 조각은 작은 각 $1$개, 나 조각은 $2$개, 다 조각은 $4$개, 라 조각은 $5$개만큼 벌어져 있다. 가, 나, 다, 라 조각이 각각 $@$개, $@$개, $@$개, $@$개 있다. 꼭짓점을 맞추고 서로 다른 종류의 조각 두 개를 빈틈이나 겹침 없이 이어 직각 하나를 만들며 쓴 조각은 다시 쓰지 않는다. 직각을 가장 많이 만들었을 때 직각 수와 남는 조각 수를 구하고 그 까닭을 설명하시오.",
    editions: [
      [3, 2, 4, 1],
      [2, 5, 2, 4],
      [4, 3, 6, 2],
      [6, 4, 3, 3],
    ],
    explain([a, b, c, d]) {
      const ad = Math.min(a, d),
        bc = Math.min(b, c),
        best = ad + bc,
        left = a + b + c + d - 2 * best;
      const answer = `직각 ${m(best)}개, 남는 조각 ${m(left)}개`;
      return explain(
        answer,
        "같은 꼭짓점에서 변을 맞추면 두 조각의 벌어진 정도를 합한 만큼 각이 생긴다.",
        mark(
          `작은 각 ${m(6)}개만큼 벌어져야 한다. 가와 라는 ${plus(1, 5)}, 나와 다는 ${plus(2, 4)}이다. 가는 나나 다와 이으면 모자라고, 라는 가보다 더 벌어진 나나 다와 이으면 넘는다. 이 두 짝만 직각이다.`,
          "정확히 직각이 되는 짝 한 가지를 찾았다.",
          "여섯에서 각 조각이 차지하는 수를 빼어 필요한 상대를 찾는다.",
          "합이 여섯보다 큰 조각도 직각 그대로라고 본다.",
        ),
        mark(
          `가 ${m(a)}개와 라 ${m(d)}개 중 적은 쪽만큼 짝지으면 ${m(ad)}개, 나 ${m(b)}개와 다 ${m(c)}개 중 적은 쪽만큼 짝지으면 ${m(bc)}개이다. 두 묶음에 같은 조각이 들어가지 않아 두 종류의 짝을 동시에 모두 만들 수 있다.`,
          "두 종류 중 하나에서 적은 쪽이 한계임을 보였다.",
          "상대 종류가 바닥날 때까지 각각 한 쌍씩 표시한다.",
          "가와 라의 수를 합한 뒤 두 조각씩 임의로 묶는다.",
        ),
        mark(
          `직각은 ${plus(ad, bc)}개이다. 원래 조각은 ${m(a + b + c + d)}개이고 직각 하나에 두 개씩 ${plus(best, best)}개를 사용하므로 ${minus(a + b + c + d, 2 * best)}개가 남는다.`,
          "직각을 가장 많이 만드는 수를 찾았다.",
          "두 묶음에서 짝이 없는 조각만 각각 세어 더한다.",
          "만든 직각 하나당 조각을 한 개씩만 뺀다.",
        ),
        `따라서 직각은 최대 ${m(best)}개이고 그때 ${m(left)}개가 남는다.`,
      );
    },
    check([a, b, c, d]) {
      const options = range(0, a).flatMap((x) =>
        range(0, b)
          .filter((y) => x <= d && y <= c)
          .map((y) => [x, y]),
      );
      const max = Math.max(...options.map(([x, y]) => x + y));
      const [x, y] = only(options.filter(([x, y]) => x + y === max));
      return [
        `직각 ${m(max)}개, 남는 조각 ${m(a + b + c + d - max - max)}개`,
        [plus(1, 5), plus(2, 4)],
        [x, y],
        plus(x, y),
      ];
    },
  }),
  family({
    key: "recover-pair-of-turn-notes",
    lesson: 2,
    difficulty: high,
    title: "출발 방향과 끝 방향으로 회전 기록 복원",
    insight:
      "한 직각씩 돌아가는 여러 후보를 계산하고 서로 다른 두 사람의 끝 방향 조건을 동시에 만족하는 회전 기록을 고른다.",
    prerequisites: [prior.straight, prior.ray, prior.difference],
    prompt:
      "북쪽, 동쪽, 남쪽, 서쪽 방향표를 시계가 도는 방향으로 이어 놓았다. 방향표의 가운데에 선 안내원이 북쪽을 향한다. 한 번에 몸을 제자리에서 왼쪽이나 오른쪽으로 직각만큼 돌린다. 안내원은 처음에 오른쪽으로 $@$번, 왼쪽으로 $@$번 돌았고 그 뒤에 두 번 더 돌았다. 마지막 두 번의 방향은 모른다. 다른 안내원은 같은 시작 방향에서 처음 기록의 오른쪽과 왼쪽 횟수를 서로 바꾸어 돌았다. 그 뒤 첫 안내원의 마지막 두 회전 중 첫 회전을 반대쪽으로 한 번 따라 하고 멈췄다. 방향 번호를 북쪽 $1$, 동쪽 $2$, 남쪽 $3$, 서쪽 $4$로 할 때 두 사람의 끝 방향 번호가 각각 $@$와 $@$라고 한다. 첫 안내원의 마지막 두 번의 회전 방향을 차례로 쓰고, 첫 안내원이 끝에 바라보는 방향을 함께 설명하시오.",
    editions: [
      [3, 2, 4, 3],
      [4, 2, 3, 2],
      [2, 3, 4, 3],
      [2, 4, 1, 4],
    ],
    explain([r, l, first, last]) {
      const options = [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ];
      const rows = options.map(([x, y]) => ({
        x,
        y,
        a: direction(r - l + x + y),
        b: direction(l - r - x),
      }));
      const [targetA, targetB] = [direction(first - 1), direction(last - 1)];
      const valid = only(
        rows.filter(({ a, b }) => a === targetA && b === targetB),
      );
      const answer = `${turns(valid.x)}, ${turns(valid.y)}. 끝 방향은 ${targetA}.`;
      return explain(
        answer,
        "한 직각만큼 오른쪽으로 돌면 방향표의 순서대로 한 칸 가고, 왼쪽으로 돌면 반대로 한 칸 간다.",
        mark(
          `오른쪽 한 번과 왼쪽 한 번의 결과가 서로 없어지므로, 마지막 두 번 전에는 첫 안내원이 ${direction(r - l)}을 향하고, 다른 안내원은 ${direction(l - r)}을 향한다.`,
          "한쪽 회전과 반대 회전을 짝지어 없앨 수 있음을 밝혔다.",
          "두 안내원의 처음 회전을 방향표에서 각각 추적한다.",
          "다른 안내원도 같은 횟수만큼 같은 쪽으로 돌렸다고 본다.",
        ),
        mark(
          `첫 안내원의 마지막 두 회전을 정하여 두 사람의 끝 방향을 각각 살핀다. ${rows.map(({ x, y, a, b }) => `${turns(x)}·${turns(y)}이면 ${a}과 ${b}`).join(", ")}이다.`,
          "첫 회전만 반대로 한 번 적용하여 두 사람의 끝 방향을 한 경우 계산했다.",
          "한 사람씩 네 가지 기록을 표의 같은 줄에 적는다.",
          "다른 안내원도 마지막의 둘째 회전을 했다고 본다.",
        ),
        mark(
          `끝 방향 기록은 번호 ${m(first)}와 ${m(last)}, 곧 ${targetA}과 ${targetB}이다. 두 방향을 모두 만족하는 경우는 ${turns(valid.x)}·${turns(valid.y)}뿐이다.`,
          "첫 안내원의 끝 방향 기록과 맞는 후보를 찾았다.",
          "끝 방향에서 거꾸로 걸어 두 사람의 기록을 대조한다.",
          "첫 안내원의 방향만 확인하고 멈춘다.",
        ),
        `따라서 첫 안내원은 ${turns(valid.x)}으로 한 번, ${turns(valid.y)}으로 한 번 돌고 ${targetA}을 향한다.`,
      );
    },
    check([r, l, a, b]) {
      function walk(seq: number[]) {
        let i = 0;
        for (const step of seq) i = (i + step + 4) % 4;
        return i + 1;
      }
      const steps = [...Array<number>(r).fill(1), ...Array<number>(l).fill(-1)];
      const rows = [1, -1].flatMap((x) => [1, -1].map((y) => [x, y]));
      const [x, y] = only(
        rows.filter(
          ([x, y]) =>
            walk([...steps, x, y]) === a &&
            walk([...steps.map((n) => -n), -x]) === b,
        ),
      );
      return [
        `${turns(x)}, ${turns(y)}. 끝 방향은 ${direction(a - 1)}.`,
        direction(walk(steps) - 1),
        [turns(x), turns(y)],
        [a, b],
      ];
    },
  }),
];
