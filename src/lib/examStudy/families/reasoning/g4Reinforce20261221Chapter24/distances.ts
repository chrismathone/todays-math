import {
  author,
  cm,
  eq,
  list,
  m,
  mark,
  mm,
  only,
  range,
  response,
} from "./shared";

const low = author(3, "심화하");
const middle = author(3, "심화중");
const high = author(3, "심화상");

export const distanceFamilies = [
  low({
    key: "two-spacer-test",
    title: "두 받침 중 선 사이에 꼭 맞는 것",
    insight:
      "시작 눈금이 영점이 아닌 수직 측정값을 길이로 고치고, 다른 위치의 받침 기록을 두 단위에서 맞춰 본다.",
    prerequisites: ["e3-1-5-1-c2", "e3-1-5-1-c3"],
    prompt:
      "평행한 두 직선에 수직으로 자를 대었다. 한 선은 $@$ cm 눈금, 다른 선은 $@$ cm 눈금에 닿았다. 다른 자리에서 두 직선을 수직으로 이으려고 길이가 각각 $@$ mm인 가 받침, $@$ mm인 나 받침을 가져왔다. 어느 받침이 꼭 맞고, 다른 받침은 몇 mm 길거나 짧은지 쓰시오.",
    editions: [
      [3, 9, 60, 54],
      [5, 13, 91, 80],
      [4, 11, 70, 78],
      [6, 15, 83, 90],
    ],
    explain([a, b, g, n]) {
      const d = b - a,
        width = d * 10,
        name = g === width ? "가" : "나",
        other = g === width ? n : g;
      const diff = Math.abs(other - width),
        type = other < width ? "짧음" : "김";
      return response(
        `${name} 받침, 다른 받침 ${mm(diff)} ${type}`,
        mark(
          `자는 두 직선에 수직으로 놓였다. 거리에는 눈금 ${m(a)}부터 ${m(b)}까지가 들어가므로 ${eq(`${b}-${a}`, d)} cm이다.`,
          "수직으로 잰 길이를 써야 함을 밝혔다.",
          "시작 눈금부터 끝 눈금까지 큰 눈금 간격을 세어도 된다.",
          "끝 눈금의 값을 그대로 폭으로 사용했다.",
        ),
        mark(
          `평행선 사이 거리는 자리를 바꾸어도 같다. ${cm(1)}가 ${mm(10)}이므로 폭은 ${eq(`${d}\\times10`, width)} mm이다. 따라서 ${name} 받침이 꼭 맞는다.`,
          "비교 전에 단위를 맞추어야 함을 밝혔다.",
          "받침의 길이를 자에 대고 같은 센티미터 간격을 차지하는지 비교해도 된다.",
          "서로 다른 단위의 수만 직접 비교했다.",
        ),
        mark(
          `다른 받침은 ${mm(other)}이다. 폭보다 ${eq(`${Math.max(width, other)}-${Math.min(width, other)}`, diff)} mm만큼 ${other < width ? "짧다" : "길다"}.`,
          "다른 받침이 폭보다 긴지 짧은지 맞혔다.",
          "두 길이의 끝이 얼마나 어긋나는지 작은 눈금으로 세어도 된다.",
          "두 받침의 길이 차의 방향을 반대로 썼다.",
        ),
      );
    },
    check([a, b, g, n]) {
      const widths = range(a * 10, b * 10).slice(1);
      const actual = widths.length;
      const fit = only(
        [
          ["가", g],
          ["나", n],
        ].filter(([, v]) => v === actual),
      )[0];
      const other = fit === "가" ? n : g,
        diff = Math.abs(other - actual);
      return [
        `${fit} 받침, 다른 받침 ${mm(diff)} ${other < actual ? "짧음" : "김"}`,
        `=${actual / 10}$`,
        `=${actual}$`,
        `=${diff}$`,
      ];
    },
  }),
  low({
    key: "spacing-kit",
    title: "같은 수직 간격으로 늘어선 전시줄",
    insight:
      "선 개수와 선 사이 간격 개수를 구별해 반복되는 폭을 얻고, 한 줄을 더 설치할 위치를 복원한다.",
    prerequisites: ["e3-1-3-1-c1", "e4-1-4-1-c2"],
    prompt:
      "서로 평행인 전시줄 $@$개를 이웃한 줄 사이의 거리가 모두 같게 설치했다. 양끝 두 줄을 수직으로 이으면 $@$ cm이다. 맨 오른쪽 줄 바깥쪽에 기존과 같은 간격으로 전시줄을 하나 더 단다. 이웃한 두 줄 사이의 거리와, 설치 후 맨 왼쪽부터 새 줄까지의 거리를 구하시오.",
    editions: [
      [4, 12],
      [5, 20],
      [6, 30],
      [7, 42],
    ],
    explain([n, total]) {
      const g = n - 1,
        d = total / g;
      return response(
        `사이 ${cm(d)}, 설치 후 ${cm(total + d)}`,
        mark(
          `평행한 줄 사이의 거리는 줄을 수직으로 이은 길이이다. 왼쪽부터 이웃한 줄 사이만 세면 ${eq(`${n}-1`, g)}칸 너비가 전체 거리 안에 들어 있다.`,
          "이웃한 줄의 간격 수를 줄 수와 구별했다.",
          "수직선을 긋고 첫 줄부터 마지막 줄까지의 틈을 표시해도 된다.",
          "줄의 수만큼 간격이 있다고 보았다.",
        ),
        mark(
          `그 간격들은 서로 같으므로 하나의 폭은 ${eq(`${total}\\div${g}`, d)} cm이다.`,
          "전체를 간격 수로 똑같이 나눴다.",
          "같은 길이의 막대로 수직선을 한 구간씩 나누어도 된다.",
          "전체를 줄 개수로 나누었다.",
        ),
        mark(
          `새 줄까지는 맨 오른쪽에 같은 폭을 한 번 더 보탠다. 새 줄과 처음 줄도 평행하므로 수직으로 이어 재면 ${eq(`${total}+${d}`, total + d)} cm이다.`,
          "새 줄이 한 간격을 더 만듦을 밝혔다.",
          "새 줄을 포함한 간격 수에 하나의 폭을 곱해도 된다.",
          "새 줄의 길이를 전체 거리라고 보았다.",
        ),
      );
    },
    check([n, total]) {
      const d = only(
        range(1, total).filter(
          (k) => range(1, n - 1).reduce((s) => s + k, 0) === total,
        ),
      );
      return [
        `사이 ${cm(d)}, 설치 후 ${cm(n * d)}`,
        `=${n - 1}$`,
        `=${d}$`,
        `=${n * d}$`,
      ];
    },
  }),
  middle({
    key: "wider-service-strip",
    title: "장비가 지나는 쪽의 폭을 조절한 칸막이",
    insight:
      "가운데 선을 옮길 때 두 수직 폭의 한쪽은 늘고 다른 쪽은 줄어 차가 이동량의 두 배만큼 바뀐다.",
    prerequisites: ["e4-1-4-2-c3", "e3-1-3-1-c1"],
    prompt:
      "위아래의 평행한 두 경계에서 똑같이 떨어진 곳에 두 경계와 나란한 칸막이가 있다. 두 경계 사이의 거리는 $@$ cm이다. 칸막이의 방향은 그대로 두고 수직으로 옮겨, 위쪽 띠를 아래쪽 띠보다 $@$ cm 넓게 만든다. 어느 쪽으로 몇 cm 옮겨야 하며 옮긴 뒤 위쪽 띠의 폭은 얼마인지 설명하시오.",
    editions: [
      [16, 4],
      [22, 6],
      [26, 8],
      [34, 10],
    ],
    explain([all, diff]) {
      const mid = all / 2,
        move = diff / 2,
        wide = mid + move;
      return response(
        `아래쪽으로 ${cm(move)}, 위쪽 폭 ${cm(wide)}`,
        mark(
          `평행선 사이 폭은 수직으로 잰다. 처음 칸막이는 두 경계에서 같은 거리에 있으므로 위와 아래의 폭이 모두 ${eq(`${all}\\div2`, mid)} cm이다.`,
          "처음 두 폭이 같다고 했다.",
          "양끝을 수직으로 이은 선분의 한가운데를 찾아도 된다.",
          "전체 폭을 한쪽 띠의 폭으로 보았다.",
        ),
        mark(
          `칸막이가 아래로 가면 위쪽 폭은 옮긴 만큼 늘고 아래쪽 폭은 그만큼 줄어든다. 따라서 위쪽이 더 넓어지며 두 폭의 차에는 이동 거리가 두 번 들어가 ${eq(`${diff}\\div2`, move)} cm를 옮겨야 한다.`,
          "칸막이를 옮길 방향을 맞혔다.",
          "같은 수만큼 넓은 쪽에 더하고 좁은 쪽에서 빼 차를 맞춰도 된다.",
          "폭의 차 전체만큼 칸막이를 옮겼다.",
        ),
        mark(
          `위쪽은 ${eq(`${mid}+${move}`, wide)} cm, 아래쪽은 ${eq(`${mid}-${move}`, mid - move)} cm이다. 두 폭의 차가 ${eq(`${wide}-${mid - move}`, diff)} cm이므로 맞는다.`,
          "옮긴 뒤 위쪽 폭에 이동량을 더했다.",
          "전체 폭에서 새 아래쪽 폭을 빼도 된다.",
          "처음 폭에서 이동량을 빼 위쪽 폭으로 삼았다.",
        ),
      );
    },
    check([all, diff]) {
      const width = only(
        range(1, all - 1).filter((w) => w - (all - w) === diff),
      );
      return [
        `아래쪽으로 ${cm(width - all / 2)}, 위쪽 폭 ${cm(width)}`,
        `=${all / 2}$`,
        `=${width - all / 2}$`,
        `=${width}$`,
      ];
    },
  }),
  middle({
    key: "ruler-end-clearance",
    title: "두 평행 경계에 닿기 전에 끝나는 레일",
    insight:
      "수직 레일의 길이에 양쪽 안전 여백을 포함한다. 필요한 최소 길이를 먼저 확보한 뒤 눈금 간격에 맞는 레일을 최대화한다.",
    prerequisites: ["e3-1-3-4-c3", "e3-1-2-1-c1"],
    prompt:
      "평행한 두 경계 사이의 거리는 $@$ cm이다. 두 경계에 수직인 방향으로 레일 하나를 놓되, 위쪽 끝은 위 경계에서 적어도 $@$ cm, 아래쪽 끝은 아래 경계에서 적어도 $@$ cm 떨어져야 한다. 레일은 $@$ cm 길이의 조각을 자르지 않고 끝끼리 빈틈 없이 이어서 만든다. 만들 수 있는 가장 긴 레일의 길이와, 두 끝에 최소 거리만 남기는 데서 더 남게 되는 폭을 구하시오.",
    editions: [
      [27, 4, 5, 4],
      [31, 5, 4, 6],
      [35, 6, 4, 7],
      [38, 3, 6, 5],
    ],
    explain([w, u, d, p]) {
      const margin = u + d,
        limit = w - margin,
        k = Math.floor(limit / p),
        length = k * p,
        extra = limit - length;
      return response(
        `레일 ${cm(length)}, 더 남는 폭 ${cm(extra)}`,
        mark(
          `경계 사이를 수직으로 따라가면 위 여백, 레일, 아래 여백이 이어진다. 두 끝에 필요한 최소 여백은 ${eq(`${u}+${d}`, margin)} cm이다.`,
          "두 끝에서 각각 여백이 필요함을 밝혔다.",
          "수직선 위에 양끝 여백을 따로 표시해도 된다.",
          "한쪽 여백만 남겼다.",
        ),
        mark(
          `레일에 쓸 수 있는 길이는 ${eq(`${w}-${margin}`, limit)} cm까지이다. 한 조각은 ${cm(p)}이므로 ${m(k)}개는 ${eq(`${p}\\times${k}`, length)} cm이고 한 개 더 쓰면 ${eq(`${p}\\times${k + 1}`, length + p)} cm가 되어 쓸 수 있는 길이를 넘는다.`,
          "여백을 뺀 한계를 구했다.",
          "짧은 레일부터 한 조각씩 이어 처음 한계를 넘는 경우를 확인해도 된다.",
          "한 조각을 잘라 한계까지 채웠다.",
        ),
        mark(
          `위쪽에 최소 여백을 두고 ${cm(length)}의 레일을 설치하면 아래쪽에도 최소 여백을 남길 수 있다. 최소 여백을 빼고도 남는 길이는 ${eq(`${limit}-${length}`, extra)} cm이다.`,
          "쓸 수 있는 길이와 실제 레일 길이의 차를 구했다.",
          "전체 폭에서 레일과 두 최소 여백의 합을 빼도 된다.",
          "최소 여백까지 더 남는 폭에 포함했다.",
        ),
      );
    },
    check([w, u, d, p]) {
      const last = range(1, w)
        .map((n) => n * p)
        .filter((length) => range(u, w).some((top) => w - top - length >= d))
        .at(-1)!;
      return [
        `레일 ${cm(last)}, 더 남는 폭 ${cm(w - last - u - d)}`,
        `=${u + d}$`,
        `=${last}$`,
        `=${w - last - u - d}$`,
      ];
    },
  }),
  high({
    key: "shared-boundary-limits",
    title: "기계를 양쪽에 놓을 수 있는 칸막이 눈금",
    insight:
      "두 방의 최소·최대 폭을 한 수직선의 후보 눈금으로 바꾼 뒤, 설치 눈금 간격까지 적용해 가능한 자리 전체를 구한다.",
    prerequisites: ["e3-1-5-1-c3", "e3-1-3-4-c3"],
    prompt:
      "서로 평행한 두 경계를 수직 눈금자로 이었다. 위 경계는 $0$ cm, 아래 경계는 $@$ cm 눈금이다. 두 경계와 평행한 칸막이를 설치하려는 눈금은 $@$ cm씩 늘어나는 눈금만 쓸 수 있다. 위쪽 방의 폭은 적어도 $@$ cm이고, 아래쪽 방의 폭은 $@$ cm 이상 $@$ cm 이하여야 한다. 설치 가능한 눈금을 모두 구하고 가장 위에 설치할 때의 아래쪽 방 폭을 쓰시오.",
    editions: [
      [30, 3, 16, 9, 17],
      [38, 4, 18, 8, 23],
      [44, 5, 23, 12, 27],
      [50, 6, 27, 12, 29],
    ],
    explain([w, step, min, dmin, dmax]) {
      const a = w - dmax,
        b = w - dmin,
        lo = Math.max(a, min),
        xs = range(lo, b).filter((x) => x % step === 0);
      return response(
        `눈금 ${list(xs)} cm, 아래쪽 폭 ${cm(w - xs[0])}`,
        mark(
          `칸막이 눈금이 위쪽 방의 수직 폭이다. 아래쪽 방이 ${cm(dmax)}보다 넓지 않으려면 눈금이 ${eq(`${w}-${dmax}`, a)} cm 이상이어야 한다. 아래쪽이 ${cm(dmin)}보다 좁지 않으려면 ${eq(`${w}-${dmin}`, b)} cm 이하여야 한다.`,
          "아래쪽 폭의 두 기준 중 하나를 위에서 센 눈금으로 바꾸었다.",
          "아래 경계를 기준으로 두 끝 위치를 표시한 뒤 위에서 읽어도 된다.",
          "아래쪽 폭 자체를 칸막이 눈금으로 옮겼다.",
        ),
        mark(
          `위쪽 폭도 ${cm(min)} 이상이어야 한다. 두 조건을 함께 쓰면 ${cm(lo)}부터 ${cm(b)}까지이고, 그 안에서 ${cm(step)}씩 늘어나는 눈금은 ${list(xs)} cm이다.`,
          "위쪽과 아래쪽의 조건에 맞는 범위를 구했다.",
          "설치할 수 있는 모든 눈금을 작은 쪽부터 써서 맞는 자리만 표시해도 된다.",
          "범위 안의 자연수 눈금을 전부 골랐다.",
        ),
        mark(
          `가장 위에 있는 눈금은 가장 작은 ${cm(xs[0])}이다. 전체 폭에서 위쪽 폭을 빼므로 이때 아래쪽 방 폭은 ${eq(`${w}-${xs[0]}`, w - xs[0])} cm이다.`,
          "가장 작은 눈금을 선택했다.",
          "선택한 위치에서 아래 경계까지 수직 눈금을 세어도 된다.",
          "눈금이 가장 큰 칸막이를 가장 위로 보았다.",
        ),
      );
    },
    check([w, step, min, dmin, dmax]) {
      const xs = range(1, w)
        .map((k) => k * step)
        .filter((x) => x >= min && w - x >= dmin && w - x <= dmax);
      return [
        `눈금 ${list(xs)} cm, 아래쪽 폭 ${cm(w - xs[0])}`,
        `=${w - dmax}$`,
        list(xs),
        `=${w - xs[0]}$`,
      ];
    },
  }),
  high({
    key: "recover-outside-order",
    title: "양쪽에 놓인 선의 순서를 찾는 거리 기록",
    insight:
      "한 선에서 같은 수직 거리에 놓이는 좌우 후보를 모두 세운 뒤, 다른 선에서 잰 거리로 각 후보의 방향을 결정하고 두 선의 순서를 복원한다.",
    prerequisites: ["e3-1-5-1-c3", "e4-1-4-1-c1"],
    prompt:
      "평행한 세로 직선 가, 나, 다, 라가 있다. 가에서 오른쪽으로 $@$ cm에 나가 있다. 가에서 다까지의 거리와 가에서 라까지의 거리는 각각 $@$ cm, $@$ cm이다. 나에서 다까지는 $@$ cm, 나에서 라까지는 $@$ cm이다. 왼쪽에서 오른쪽으로 네 직선의 이름을 모두 쓰고, 맨 왼쪽과 맨 오른쪽 직선 사이의 거리를 구하시오.",
    editions: [
      [9, 4, 6, 13, 3],
      [10, 7, 3, 3, 13],
      [12, 5, 8, 17, 4],
      [14, 9, 4, 5, 18],
    ],
    explain([b, c, d, bc, bd]) {
      const leftC = bc === b + c;
      const l = leftC ? c : d,
        r = leftC ? d : c;
      const labels = leftC ? "다, 가, 라, 나" : "라, 가, 다, 나";
      return response(
        `${labels}, 양끝 ${cm(l + b)}`,
        mark(
          `평행한 세로선의 거리는 가로로 수직을 이루는 선에 모아 읽을 수 있다. 다는 가에서 ${cm(c)} 떨어졌으므로 가의 양쪽에 후보가 하나씩 생긴다. 다가 왼쪽이면 나까지 ${eq(`${b}+${c}`, b + c)} cm, 오른쪽이면 ${eq(`${b}-${c}`, b - c)} cm이다. 기록 ${cm(bc)}에 맞는 쪽은 ${leftC ? "왼쪽" : "오른쪽"}이다.`,
          "다에 대해 한 후보의 나까지 거리를 구했다.",
          "가와 나를 수평선에 표시하고 다를 양쪽에 놓아 눈금을 읽어도 된다.",
          "가에서 잰 거리만으로 다의 쪽을 정했다.",
        ),
        mark(
          `라도 가의 양쪽에 놓아 본다. 왼쪽이면 나까지 ${eq(`${b}+${d}`, b + d)} cm, 오른쪽이면 ${eq(`${b}-${d}`, b - d)} cm이다. 기록 ${cm(bd)}이므로 라는 ${leftC ? "오른쪽" : "왼쪽"}이다.`,
          "라의 후보에서 나까지의 거리를 구했다.",
          "나로부터 기록된 거리에 있는 위치를 먼저 그리고 가까지의 거리를 대조해도 된다.",
          "다에서 가까지와 라에서 가까지의 거리를 뒤바꾸었다.",
        ),
        mark(
          `가의 오른쪽에 있는 나머지 선은 가에서 ${cm(r)} 떨어졌으므로, 가에서 ${cm(b)}에 있는 나보다 왼쪽이다. 순서는 ${labels}이다. 맨 왼쪽부터 가까지 ${cm(l)}, 가에서 나까지 ${cm(b)}가 이어져 양끝 사이는 ${eq(`${l}+${b}`, l + b)} cm이다.`,
          "올바른 순서로 배치했다.",
          "맨 왼쪽을 시작 눈금으로 잡고 네 선의 위치를 차례로 읽어도 된다.",
          "양끝 직선 사이에 넣지 않아야 할 폭을 두 번 더했다.",
        ),
      );
    },
    check([b, c, d, bc, bd]) {
      const positions = range(0, 2 * (b + c + d));
      const zero = b + c + d,
        right = zero + b;
      const C = only(
        positions.filter(
          (x) => Math.abs(x - zero) === c && Math.abs(x - right) === bc,
        ),
      );
      const D = only(
        positions.filter(
          (x) => Math.abs(x - zero) === d && Math.abs(x - right) === bd,
        ),
      );
      const sorted = (
        [
          ["가", zero],
          ["나", right],
          ["다", C],
          ["라", D],
        ] as const
      ).toSorted((x, y) => x[1] - y[1]);
      const width = sorted[3][1] - sorted[0][1];
      return [
        `${sorted.map(([label]) => label).join(", ")}, 양끝 ${cm(width)}`,
        cm(bc),
        cm(bd),
        `=${width}$`,
      ];
    },
  }),
];
