import { lcm } from "@/lib/elementary/math";
import {
  equals,
  f,
  forLesson,
  fraction as u,
  mark,
  math as m,
  only,
  proof,
  range,
  requireCondition as need,
  response,
  tex,
} from "./shared";

const family = forLesson(2);
const earlier = "e6-2-1-1-c1";

function common(a: number, b: number, c: number, d: number) {
  const units = lcm(b, d);
  return [a * (units / b), c * (units / d), units] as const;
}

export const unlikeDenominators = [
  family({
    key: "margin-as-standard",
    title: "허용 오차 한 칸에서 실제 오차가 차지하는 부분",
    difficulty: "심화하",
    insight:
      "측정값 자체와 목표의 차이를 구별하고, 오차를 허용량과 같은 단위로 맞춰 잰다.",
    prerequisites: ["e5-1-5-3-c1", earlier],
    prompt: tex`목표 두께는 ${u("@", "@")}센티미터인데 실제로는 ${u("@", "@")}센티미터였다. 두께가 목표보다 크거나 작은 차이를 오차라고 한다. 허용 오차가 ${u("@", "@")}센티미터일 때 실제 오차는 허용 오차의 얼마인지 구하시오. 나눗셈에서 한 조각의 크기를 맞춘 과정을 쓰시오.`,
    editions: [
      [2, 3, 3, 5, 1, 8],
      [4, 7, 2, 3, 1, 6],
      [5, 8, 4, 7, 1, 9],
      [5, 9, 2, 3, 1, 7],
    ],
    explain([a, b, c, d, h, j]) {
      const [x, y, k] = common(a, b, c, d);
      const error = Math.abs(x - y);
      const [p, q, t] = common(error, k, h, j);
      return response(
        f(p, q),
        mark(
          `두 두께를 통분하면 목표는 ${u(x, k)}, 실제는 ${u(y, k)}센티미터이다. 큰 두께에서 작은 두께를 빼면 오차는 ${f(error, k)}센티미터이다.`,
          "두께를 같은 분모로 맞췄다.",
          "작은 두께에 얼마를 더하면 큰 두께가 되는지 찾아도 된다.",
          "실제 두께 자체를 오차로 삼았다.",
        ),
        mark(
          `허용 오차를 기준으로 실제 오차가 차지하는 부분을 구해야 한다. 두 오차를 ${u(1, t)}센티미터 단위로 세면 각각 ${m(p)}개와 ${m(q)}개이다.`,
          "오차를 허용 오차로 나누는 식을 세웠다.",
          "처음부터 세 분수의 공통분모를 잡아도 된다.",
          "허용 오차를 실제 오차로 나누었다.",
        ),
        mark(
          tex`같은 크기의 조각 수끼리 나누므로 몫은 ${m(tex`${p}\div${q}=${f(p, q).slice(1, -1)}`)}이다. 실제 오차는 허용 오차의 ${f(p, q)}이다.`,
          "통분한 분수의 분자끼리 나누었다.",
          "허용 오차의 이 분수만큼을 곱하여 실제 오차가 되는지 확인해도 된다.",
          "조각 수를 뒤집어 나누었다.",
        ),
      );
    },
    check([a, b, c, d, h, j]) {
      const error = Math.abs(a * d - b * c);
      need(error > 0 && error * j < h * b * d);
      const t = lcm(lcm(b, d), j);
      return proof(
        f(error * j, b * d * h),
        f(error, b * d),
        [u(1, t), (error * t) / (b * d), (h * t) / j],
        f(error * j, b * d * h),
      );
    },
  }),
  family({
    key: "slice-calibration",
    title: "여러 칸을 함께 잰 뒤 한 칸으로 바꾸기",
    difficulty: "심화하",
    insight:
      "여러 칸이 이어진 견본을 자연수로 나누어 단위를 되찾고 다른 길이의 칸 몫을 환산한다.",
    prerequisites: ["e6-1-1-2-c3", earlier],
    prompt: tex`똑같은 칸으로 나뉜 이동 장치에서 ${m("@")}칸을 움직이는 거리를 한꺼번에 재니 ${u("@", "@")}미터이다. 다른 장치의 ${u("@", "@")}미터 움직임은 첫 장치의 몇 칸 몫인가? 한 칸보다 작은 움직임도 분수로 세고 통분한 식을 쓰시오.`,
    editions: [
      [3, 2, 5, 3, 7],
      [4, 3, 7, 5, 8],
      [5, 4, 9, 3, 5],
      [6, 5, 11, 2, 3],
    ],
    explain([n, a, b, c, d]) {
      const [x, y, t] = common(c, d, a, b * n);
      return response(
        `${f(x, y)}칸 몫`,
        mark(
          tex`한 칸은 재어 놓은 거리의 ${u(1, n)}이다. ${m(tex`${u(a, b).slice(1, -1)}\div${n}=${u(a, b * n).slice(1, -1)}`)}이므로 한 칸에 ${u(a, b * n)}미터 움직인다.`,
          "전체 거리에서 한 칸의 길이를 구하는 나눗셈을 세웠다.",
          "처음 분수의 단위 조각을 칸 수만큼 똑같이 나누어도 된다.",
          "여러 칸의 거리를 한 칸으로 사용했다.",
        ),
        mark(
          `다른 장치의 움직임과 첫 장치의 한 칸을 통분하면 ${u(x, t)}, ${u(y, t)}미터이다. 두 길이를 같은 크기의 조각으로 세어야 한다.`,
          "두 분수에 쓸 공통분모를 찾았다.",
          "각 분모의 곱을 공통분모로 써도 된다.",
          "처음 장치의 여러 칸과 다른 장치의 움직임을 통분했다.",
        ),
        mark(
          tex`다른 장치의 거리 안에 첫 장치의 한 칸이 몇 번 들어가는지 구하려면 ${m(tex`${x}\div${y}=${f(x, y).slice(1, -1)}`)}을 계산한다. 따라서 ${f(x, y)}칸 몫이다.`,
          "같은 분모에서 분자끼리 나누었다.",
          "여러 칸 몫을 먼저 구하고 그 몫을 칸 수만큼 늘려도 된다.",
          "몫의 자연수 부분만 적었다.",
        ),
      );
    },
    check([n, a, b, c, d]) {
      const t = lcm(b * n, d);
      need(b * n !== d && a < b && c < d);
      return proof(
        `${f(c * b * n, a * d)}칸 몫`,
        u(a, b * n),
        [u((c * t) / d, t), u((a * t) / (b * n), t)],
        f(c * b * n, a * d),
      );
    },
  }),
  family({
    key: "closing-distance",
    title: "두 모형이 마주 달려 처음 만나는 때",
    difficulty: "심화중",
    insight:
      "마주 보는 두 이동 거리를 합쳐 줄어드는 간격을 만든 뒤 처음 간격으로 필요한 시간을 찾는다.",
    prerequisites: ["e5-1-5-1-c2", earlier, "e5-2-2-3-c2"],
    prompt: tex`두 모형이 ${u("@", "@")}미터 떨어져 있다. 동시에 출발하여 서로를 향해 일정하게 움직인다. 가는 $1$초에 ${u(1, "@")}미터, 나는 $1$초에 ${u(1, "@")}미터를 간다. 처음 만나는 데 걸리는 시간과 그때 가가 움직인 거리를 구하시오.`,
    editions: [
      [3, 4, 6, 10],
      [5, 6, 8, 12],
      [7, 8, 10, 15],
      [4, 5, 9, 12],
    ],
    explain([a, d, b, c]) {
      const k = lcm(b, c),
        rate = k / b + k / c;
      const [x, y, t] = common(a, d, rate, k);
      return response(
        `${f(x, y)}초, 가 ${f(x, y * b)}미터`,
        mark(
          `두 모형이 서로를 향하므로 간격은 두 이동 거리의 합만큼 줄어든다. $1$초에 줄어드는 양은 ${u(k / b, k)} 더하기 ${u(k / c, k)}, 즉 ${f(rate, k)}미터이다.`,
          "두 이동 거리를 더해야 하는 이유를 설명했다.",
          "간격 자체가 짧아지는 모습을 말로 설명해도 된다.",
          "빠른 쪽에서 느린 쪽의 거리를 뺐다.",
        ),
        mark(
          tex`처음 간격과 $1$초 동안 줄어드는 거리를 ${u(x, t)}, ${u(y, t)}미터로 통분한다. 두 길이를 나누면 만날 때까지 ${m(tex`${x}\div${y}=${f(x, y).slice(1, -1)}`)}초가 걸린다.`,
          "처음 간격을 합한 이동 거리로 나누었다.",
          "두 모형이 이 시간 동안 간 거리를 더해 간격이 되는지 확인해도 된다.",
          "한 모형의 이동 거리로만 전체 간격을 나누었다.",
        ),
        mark(
          tex`가는 $1$초에 ${u(1, b)}미터를 가므로 ${m(tex`${u(1, b).slice(1, -1)}\times${f(x, y).slice(1, -1)}=${f(x, y * b).slice(1, -1)}`)}미터 움직였다.`,
          "가의 일 초 이동 거리와 걸린 시간을 곱하는 식을 세웠다.",
          "전체 간격에서 나가 간 거리를 빼도 된다.",
          "두 모형이 움직인 거리의 합을 가의 거리로 썼다.",
        ),
      );
    },
    check([a, d, b, c]) {
      need(b !== c && a < d);
      const p = a * b * c,
        q = d * (b + c);
      return proof(
        `${f(p, q)}초, 가 ${f(p, q * b)}미터`,
        f(b + c, b * c),
        equals(p, q),
        equals(p, q * b),
      );
    },
  }),
  family({
    key: "nearest-calibration-mark",
    title: "눈금 바깥 여백을 지나 가장 가까운 검사선",
    difficulty: "심화중",
    insight:
      "영점이 아닌 첫 눈금 기준으로 위치를 나누고, 몫의 분수 부분을 반 칸과 비교해 반올림의 근거를 세운다.",
    prerequisites: ["e5-1-5-3-c1", earlier, "e5-2-1-6-c1"],
    prompt: tex`자에 첫 검사선을 영점에서 ${u(1, "@")}미터 떨어진 곳에 긋고 그 선에 $0$번을 적었다. 오른쪽으로 ${u(1, "@")}미터마다 $1$부터 차례대로 번호를 붙인다. 영점에서 ${u("@", "@")}미터인 점과 가장 가까운 검사선의 번호와 그 점에서 검사선까지의 거리를 구하시오.`,
    editions: [
      [10, 6, 2, 3],
      [12, 7, 5, 8],
      [8, 9, 7, 11],
      [14, 8, 4, 7],
    ],
    explain([a, b, c, d]) {
      const k = lcm(lcm(a, b), d);
      const offset = k / a,
        width = k / b,
        point = (c * k) / d,
        gap = point - offset;
      const n = Math.floor(gap / width),
        rest = gap % width;
      const choose = n + Number(rest * 2 > width),
        distance = Math.min(rest, width - rest);
      return response(
        `${m(choose)}번, ${f(distance, k)}미터`,
        mark(
          `영점과 $0$번 검사선은 다르다. 두 위치를 ${u(1, k)}미터 단위로 나타내면 점은 ${m(point)}조각, $0$번 검사선은 ${m(offset)}조각 떨어져 있다. 따라서 $0$번부터 점까지는 ${m(gap)}조각이다.`,
          "점의 위치에서 첫 검사선 위치를 뺐다.",
          "점과 첫 검사선의 위치를 따로 통분해 뺄 수도 있다.",
          "영점부터 잰 거리를 그대로 한 칸 길이로 나누었다.",
        ),
        mark(
          tex`검사선 한 칸은 ${m(width)}조각이다. 같은 분모로 맞춘 길이를 나누면 ${m(tex`${gap}\div${width}=${f(gap, width).slice(1, -1)}`)}칸이므로 점은 ${m(n)}번과 ${m(n + 1)}번 사이에 있다.`,
          "같은 단위의 분자끼리 나누었다.",
          "두 검사선의 위치를 직접 곱셈으로 찾을 수도 있다.",
          "몫의 자연수 부분을 곧바로 가장 가까운 번호로 썼다.",
        ),
        mark(
          `${m(n)}번까지 ${m(rest)}조각, ${m(n + 1)}번까지 ${m(width - rest)}조각이므로 ${m(choose)}번이 더 가깝다. 다른 검사선은 이 두 검사선 바깥에 있어 더 멀다. 거리는 ${f(distance, k)}미터이다.`,
          "두 이웃 검사선 중 가까운 쪽을 골랐다.",
          "몫의 분수 부분을 반 칸과 비교해도 된다.",
          "조각 수를 미터로 바꾸지 않았다.",
        ),
      );
    },
    check([a, b, c, d]) {
      const step = a * d,
        gap = (a * c - d) * b,
        k = a * b * d;
      need(gap > 0);
      const scores = range(0, Math.ceil(gap / step) + 1).map((n) =>
        Math.abs(gap - step * n),
      );
      const distance = Math.min(...scores);
      const n = only(scores.flatMap((x, i) => (x === distance ? [i] : [])));
      return proof(
        `${m(n)}번, ${f(distance, k)}미터`,
        "$0$번부터",
        equals(gap, step),
        [`${m(n)}번이 더 가깝다`, f(distance, k)],
      );
    },
  }),
  family({
    key: "same-long-offcuts",
    title: "길고 같은 두 자투리를 남기는 절단 규격",
    difficulty: "심화상",
    insight:
      "두 막대의 나머지가 같은지와 그 나머지가 한 토막의 절반을 넘는지를 독립적으로 판별한다.",
    prerequisites: [earlier, "e5-1-4-4-c2"],
    prompt: tex`길이가 ${u("@", "@")}미터, ${u("@", "@")}미터인 막대를 각각 끝에서부터 같은 규격으로 최대한 자른다. 규격은 ${u("@", "@")}미터, ${u("@", "@")}미터, ${u("@", "@")}미터 중 하나이다. 두 막대에서 남는 자투리의 길이가 같고 그 길이가 한 토막의 절반보다 길게 하려면 어떤 규격을 골라야 하는가? 그 규격으로 만들 수 있는 온전한 토막 수의 합도 구하시오.`,
    editions: [
      [3, 10, 4, 5, 1, 8, 1, 12, 1, 13],
      [1, 3, 7, 12, 1, 11, 1, 4, 1, 8],
      [5, 12, 2, 3, 1, 4, 1, 11, 1, 8],
      [1, 2, 4, 5, 1, 10, 3, 10, 2, 11],
    ],
    explain([a, b, c, d, p, q, r, s, v, w]) {
      const options = [
        [p, q],
        [r, s],
        [v, w],
      ] as const;
      const rows = options.map(([n, e]) => {
        const [x, y, k] = common(a, b, n, e),
          [z, t, j] = common(c, d, n, e);
        return {
          n,
          e,
          k,
          j,
          x,
          y,
          z,
          t,
          left: x % y,
          right: z % t,
          first: Math.floor(x / y),
          second: Math.floor(z / t),
        };
      });
      const winner = only(
        rows.filter(
          ({ left, right, k, j, y }) => left * j === right * k && left * 2 > y,
        ),
      );
      return response(
        `${f(winner.n, winner.e)}미터 규격, 온전한 토막 합 ${m(winner.first + winner.second)}개`,
        mark(
          tex`막대 길이와 후보 규격을 각각 통분한다. 같은 분모가 되면 분자끼리 나누고 온전한 몫과 남는 조각을 확인할 수 있다. ${rows.map(({ n, e, x, y, z, t, k, j }) => tex`${f(n, e)}미터 규격에서는 ${m(tex`${x}\div${y}`)}과 ${m(tex`${z}\div${t}`)}을 쓰며, 각각 ${u(1, k)}, ${u(1, j)}미터 단위이다.`).join(" ")}`,
          "한 가지 규격에 두 막대의 공통 단위를 맞췄다.",
          "후보마다 세 길이 모두의 공통분모를 잡아도 된다.",
          "규격마다 두 막대 중 하나만 나누었다.",
        ),
        mark(
          `${rows.map(({ n, e, left, right, k, j, y }) => `${f(n, e)}미터 규격의 두 나머지는 ${f(left, k)}, ${f(right, j)}미터이며, 한 토막의 절반은 ${f(y, 2 * k)}미터이다. ${left * j !== right * k ? "두 나머지가 다르다." : left * 2 > y ? "두 나머지가 같고 그 길이가 절반보다 길다." : "두 나머지는 같지만 절반보다 길지 않다."}`).join(" ")}`,
          "두 조건 중 하나로 적어도 한 규격을 제외했다.",
          "두 몫의 분수 부분을 각각 비교해도 된다.",
          "한 토막의 절반 대신 막대의 절반과 비교했다.",
        ),
        mark(
          `두 조건에 모두 맞는 것은 ${f(winner.n, winner.e)}미터 규격뿐이다. 짧은 막대는 ${m(winner.first)}토막, 긴 막대는 ${m(winner.second)}토막을 온전히 만들 수 있어 총 ${m(winner.first + winner.second)}개이다.`,
          "알맞은 규격과 한 막대의 온전한 토막 수를 구했다.",
          "같은 자투리를 뺀 두 막대 길이의 합을 한 토막의 길이로 나누어도 된다.",
          "두 자투리까지 토막 수에 더했다.",
        ),
      );
    },
    check([a, b, c, d, p, q, r, s, v, w]) {
      const k = lcm(lcm(lcm(lcm(b, d), q), s), w);
      const x = (a * k) / b,
        y = (c * k) / d;
      const choices = [
        [p, q],
        [r, s],
        [v, w],
      ].map(([n, e]) => ({ n, e, k: (n * k) / e }));
      need(x < y && new Set(choices.map((i) => i.k)).size === 3);
      need(choices.some((i) => (y - x) % i.k === 0 && (x % i.k) * 2 <= i.k));
      need(choices.some((i) => (y - x) % i.k !== 0 && (x % i.k) * 2 > i.k));
      const winner = only(
        choices.filter((i) => (y - x) % i.k === 0 && (x % i.k) * 2 > i.k),
      );
      const left = x % winner.k;
      const sum = (x + y - 2 * left) / winner.k;
      return proof(
        `${f(winner.n, winner.e)}미터 규격, 온전한 토막 합 ${m(sum)}개`,
        "분자끼리",
        f(left, k),
        [f(winner.n, winner.e), sum],
      );
    },
  }),
  family({
    key: "alternating-travel",
    title: "두 속도로 반복 이동하는 장치의 정지 시점",
    difficulty: "심화상",
    insight:
      "두 차례를 한 주기로 묶고 남은 거리에서 어느 차례인지 판단한 뒤 그 차례의 시간으로 바꾼다.",
    prerequisites: ["e5-1-5-1-c2", earlier, "e5-2-1-5-c3"],
    prompt: tex`작업대 위의 이동 장치는 처음 $1$초 동안 ${u(1, "@")}미터를 일정하게 가고, 다음 $1$초 동안 ${u(1, "@")}미터를 일정하게 간다. 이후에도 이 두 차례를 같은 순서로 반복한다. 처음 위치에서 ${u("@", "@")}미터 떨어진 곳에 처음 도착할 때 작동 시간은 몇 초인가? 마지막에는 두 차례 중 어느 차례를 보내고 있는지도 구하시오.`,
    editions: [
      [7, 5, 3, 5],
      [6, 8, 2, 3],
      [8, 5, 5, 6],
      [9, 6, 7, 12],
    ],
    explain([a, b, c, d]) {
      const k = lcm(lcm(a, b), d);
      const x = k / a,
        y = k / b,
        goal = (c * k) / d,
        cycle = x + y;
      const rounds = Math.floor(goal / cycle),
        rest = goal % cycle;
      const second = rest > x,
        last = second ? y : x,
        partial = second ? rest - x : rest;
      return response(
        `${f((2 * rounds + Number(second)) * last + partial, last)}초, ${second ? "둘째" : "첫째"} 차례`,
        mark(
          tex`두 차례를 묶으면 $2$초마다 ${u(x, k)}와 ${u(y, k)}미터를 더한 ${u(cycle, k)}미터를 움직인다. 목표 거리 ${u(goal, k)}미터를 이 주기 거리로 나누면 ${m(tex`${goal}\div${cycle}`)}이다. 온전한 주기는 ${m(rounds)}번이다.`,
          "두 차례의 합을 먼저 구했다.",
          "두 초마다 가는 거리를 차례대로 더해도 된다.",
          "두 속도 중 하나만으로 온전한 주기 수를 구했다.",
        ),
        mark(
          `온전한 주기를 지난 뒤 목표까지 ${u(rest, k)}미터 남는다. 첫째 차례는 ${u(x, k)}미터를 움직이므로 ${second ? "첫째 차례를 마치고 둘째 차례로 들어간다" : "첫째 차례가 끝나기 전에 멈춘다"}. 마지막 차례에서 실제로 움직이는 거리는 ${u(partial, k)}미터이다.`,
          "남은 거리와 첫 차례의 이동 거리를 비교했다.",
          "다음 두 초의 경계마다 도달한 거리를 따로 적어도 된다.",
          "둘째 차례에 들어가는데 첫째 차례의 거리를 빼지 않았다.",
        ),
        mark(
          tex`마지막 차례에서 $1$초 동안 움직이는 거리 ${u(last, k)}미터로 실제 이동 거리를 나누면 ${m(tex`${partial}\div${last}=${f(partial, last).slice(1, -1)}`)}초이다. 온전한 주기의 ${m(2 * rounds)}초${second ? "와 지나간 첫째 차례의 $1$초" : ""}에 이 시간을 더하면 ${f((2 * rounds + Number(second)) * last + partial, last)}초가 된다.`,
          "마지막 차례의 분수 시간을 구했다.",
          "도착 시간까지의 이동 거리를 더해 확인해도 된다.",
          "남은 거리의 수를 초 단위 시간으로 그대로 썼다.",
        ),
      );
    },
    check([a, b, c, d]) {
      const first = b * d,
        second = a * d,
        goal = a * b * c;
      let traveled = 0,
        seconds = 0;
      for (const step of range(0, goal)) {
        const width = step % 2 === 0 ? first : second;
        if (traveled + width >= goal) {
          need(traveled + width !== goal && step >= 2);
          const name = step % 2 === 0 ? "첫째" : "둘째";
          const time = f(seconds * width + goal - traveled, width);
          const remainder = goal - Math.floor(step / 2) * (first + second);
          const k = lcm(lcm(a, b), d);
          return proof(
            `${time}초, ${name} 차례`,
            Math.floor(step / 2),
            u((remainder * k) / (a * b * d), k),
            [equals(goal - traveled, width), time],
          );
        }
        traveled += width;
        seconds++;
      }
      throw new Error("목표 위치를 지나지 못했습니다.");
    },
  }),
];
