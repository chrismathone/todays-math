import { author, cm, deg, eq, m, mark, only, range, response } from "./shared";

const low = author(6, "심화하");
const middle = author(6, "심화중");
const high = author(6, "심화상");

export const rhombusFamilies = [
  low({
    key: "inside-lamps-on-rim",
    title: "마름모 꽃밭의 모서리에는 하나씩만 달기",
    insight:
      "마름모에서 한 변의 같은 길이를 복원하고 양끝을 포함한 한 변의 장식 개수와 모서리가 겹치는 전체 개수를 구별한다.",
    prerequisites: ["e3-1-3-1-c1", "e4-1-4-1-c2"],
    prompt:
      "마름모 꽃밭의 네 변 길이의 합은 $@$ m이다. 각 변에 $@$ m 간격으로 조명을 달고, 변의 양끝 꼭짓점에도 빠짐없이 단다. 한 꼭짓점에는 조명을 하나만 단다. 한 변에서 양끝을 포함하면 조명이 몇 개 보이는지와 꽃밭 전체에 조명이 몇 개 필요한지 쓰시오.",
    editions: [
      [48, 3],
      [56, 2],
      [72, 3],
      [80, 4],
    ],
    explain([p, d]) {
      const s = p / 4,
        gaps = s / d,
        whole = gaps * 4;
      return response(
        `한 변 ${m(gaps + 1)}개, 전체 ${m(whole)}개`,
        mark(
          `마름모는 네 변 길이가 모두 같다. 따라서 한 변의 길이는 ${eq(`${p}\\div4`, s)} m이다.`,
          "네 변이 같은 길이임을 설명했다.",
          "네 변 길이의 합이 되는 같은 길이 네 개를 찾아도 된다.",
          "한 변을 두 변의 길이 합으로 잘못 구했다.",
        ),
        mark(
          `한 변 안에 ${m(d)} m짜리 간격이 ${eq(`${s}\\div${d}`, gaps)}개 있다. 처음과 끝의 조명을 모두 보면 간격보다 하나 많아 ${eq(`${gaps}+1`, gaps + 1)}개이다.`,
          "조명 사이 간격 수를 구했다.",
          "한쪽 끝에서 간격만큼 움직일 때마다 위치를 표시해도 된다.",
          "간격 수를 조명 수로 그대로 썼다.",
        ),
        mark(
          `각 변에서 양끝까지 그대로 세면 꼭짓점마다 이웃한 두 변에서 두 번 센다. 중복 네 개를 하나씩 빼면 ${eq(`${gaps + 1}\\times4-4`, whole)}개이다.`,
          "꼭짓점이 중복으로 세어짐을 설명했다.",
          "한 변마다 도착 쪽 끝만 세어 네 변의 간격 수와 같다고 보아도 된다.",
          "꼭짓점에 조명을 두 개씩 달았다.",
        ),
      );
    },
    check([p, d]) {
      const s = only(range(1, p).filter((k) => k + k + k + k === p));
      const one = range(0, s).filter((k) => k % d === 0).length;
      const loop = range(0, p - 1).filter((k) => k % d === 0).length;
      return [
        `한 변 ${m(one)}개, 전체 ${m(loop)}개`,
        `=${s}$`,
        `=${one}$`,
        `=${loop}$`,
      ];
    },
  }),
  low({
    key: "side-length-versus-tilt",
    title: "같은 마름모 테두리 길이로 다른 모서리 만들기",
    insight:
      "유연한 꼭짓점에서 변의 길이를 고정한 채 각을 바꾸는 상황을 읽고, 맞은편 각이 함께 바뀌는 양과 둘레의 불변을 구별한다.",
    prerequisites: ["e4-1-2-1-c1", "e4-1-2-4-c2"],
    prompt:
      "같은 길이의 단단한 막대 네 개를 움직일 수 있는 꼭짓점으로 이어 마름모 틀을 만들었다. 한 막대는 $@$ cm이다. 처음 왼쪽 각은 $@^\\circ$였는데, 막대를 자르거나 늘이지 않고 마름모인 채 움직여 왼쪽 각을 $@^\\circ$만큼 넓혔다. 그 뒤 오른쪽 맞은편 각과 네 변 길이의 합을 구하시오.",
    editions: [
      [4, 55, 16],
      [6, 64, 13],
      [7, 58, 28],
      [9, 72, 24],
    ],
    explain([s, a, k]) {
      const angle = a + k,
        p = s * 4;
      return response(
        `오른쪽 ${deg(angle)}, 네 변 합 ${cm(p)}`,
        mark(
          `왼쪽 각을 ${deg(k)}만큼 넓혔으므로 새 왼쪽 각은 ${eq(`${a}+${k}`, angle)}도이다.`,
          "넓힘을 각의 덧셈으로 읽었다.",
          "처음 각 옆에 넓어진 부분을 붙여 전체를 구해도 된다.",
          "각을 넓히는 값을 뺐다.",
        ),
        mark(
          `마름모에서 서로 마주 보는 각은 같다. 오른쪽은 왼쪽의 맞은편이므로 움직인 뒤에 ${deg(angle)}이다.`,
          "왼쪽의 맞은편이 오른쪽임을 밝혔다.",
          `오른쪽 각의 변화도 왼쪽과 같이 ${deg(k)}임을 설명해도 된다.`,
          "왼쪽에 이웃한 각을 오른쪽 각으로 보았다.",
        ),
        mark(
          `막대를 움직여도 길이는 각각 ${cm(s)}이다. 원래와 같이 네 변이 같은 길이라 네 변 길이의 합은 ${eq(`4\\times${s}`, p)} cm이다.`,
          "각을 바꾸어도 각 막대의 길이가 그대로임을 밝혔다.",
          "길이 같은 네 막대를 일렬로 놓았을 때의 길이로 구해도 된다.",
          "각의 증가량만큼 둘레도 늘어난다고 보았다.",
        ),
      );
    },
    check([s, a, k]) {
      const angle = only(range(1, 179).filter((n) => n - a === k));
      return [
        `오른쪽 ${deg(angle)}, 네 변 합 ${cm(s + s + s + s)}`,
        `=${angle}$`,
        deg(angle),
        `=${s + s + s + s}$`,
      ];
    },
  }),
  middle({
    key: "diamond-string-packages",
    title: "서로 다른 길이의 잘린 줄로 만드는 마름모",
    insight:
      "한 줄에서 나오는 온전한 마름모의 수와, 나머지를 새 줄에 이어 쓸 수 없는 조건을 분리해 계산한다.",
    prerequisites: ["e3-1-3-4-c3", "e3-1-3-1-c1"],
    prompt:
      "한 변이 $@$ cm인 마름모마다 한 가닥의 끈으로 네 변을 빈틈없이 두른다. 길이가 $@$ cm, $@$ cm, $@$ cm인 끈 세 가닥이 있다. 한 가닥에서 여럿에 쓸 길이를 잘라 낼 수 있지만 나머지를 다른 끈과 이을 수는 없다. 완성하는 마름모 수를 최대한 늘릴 때 몇 개를 두를 수 있고, 남는 끈의 길이의 합은 몇 cm인지 구하시오.",
    editions: [
      [3, 31, 26, 21],
      [4, 36, 47, 27],
      [5, 49, 69, 34],
      [6, 59, 77, 45],
    ],
    explain([s, a, b, c]) {
      const p = 4 * s,
        stock = [a, b, c];
      const cuts = stock.map((n) => Math.floor(n / p));
      const remainders = stock.map((n, i) => n - cuts[i] * p);
      const count = cuts.reduce((x, y) => x + y);
      const rem = remainders.reduce((x, y) => x + y);
      return response(
        `${m(count)}개, ${cm(rem)} 남음`,
        mark(
          `마름모는 네 변의 길이가 같으므로 한 마름모에는 ${eq(`4\\times${s}`, p)} cm가 필요하다. 한 마름모는 이 길이의 끈을 한 가닥 안에서 온전히 얻어야 한다.`,
          "마름모 한 개의 끈 길이를 구했다.",
          "같은 길이의 네 조각에 대응하는 총길이로 확인해도 된다.",
          "한 변 길이만큼의 끈으로 마름모 하나를 둘렀다.",
        ),
        mark(
          `각 끈에서 ${cm(p)}씩 가능한 만큼 자른다. ${stock.map((n, i) => `${cm(n)}에서는 ${m(cuts[i])}개를 자르고 ${eq(`${n}-${p}\\times${cuts[i]}`, remainders[i])} cm가 남는다`).join(". ")}. 나머지는 각각 ${cm(p)}보다 짧다.`,
          "끈 한 가닥에서 온전한 길이를 몇 번 얻는지 찾았다.",
          "한 가닥마다 사용 가능한 눈금을 표시해 하나씩 잘라도 된다.",
          "끈 세 가닥의 길이부터 합쳐 나눴다.",
        ),
        mark(
          `나머지를 이을 수 없으므로 이보다 더 두를 수 없다. 모두 ${eq(cuts.join("+"), count)}개를 두를 수 있고 남은 끈의 합은 ${eq(remainders.join("+"), rem)} cm이다.`,
          "세 가닥의 완성 수 또는 남은 길이를 합쳤다.",
          "잘라 쓴 전체 길이를 처음 총길이에서 빼어 남은 양을 구해도 된다.",
          "나머지를 이어 마름모를 추가했다.",
        ),
      );
    },
    check([s, a, b, c]) {
      const p = s * 4,
        lengths = [a, b, c];
      const max = lengths.map(
        (n) => range(1, n).filter((k) => k * p <= n).length,
      );
      const count = max.reduce((x, y) => x + y),
        rem = a + b + c - count * p;
      return [
        `${m(count)}개, ${cm(rem)} 남음`,
        `=${p}$`,
        `=${a - max[0] * p}$`,
        `=${rem}$`,
      ];
    },
  }),
  middle({
    key: "isosceles-seam-angle",
    title: "마름모를 가른 재봉선 옆 각",
    insight:
      "이어진 두 같은 변을 이등변삼각형의 두 변으로 읽고, 어떤 각끼리 같아 재봉선 양옆에 놓이는지 삼각형별로 확인한다.",
    prerequisites: ["e4-2-2-2-c2", "e4-2-2-2-c3", "e4-1-2-5-c1"],
    prompt:
      "마름모 $\\mathrm{ABCD}$에서 마주 보는 꼭짓점 $\\mathrm{A}$와 $\\mathrm{C}$를 재봉선 $\\overline{\\mathrm{AC}}$로 이었다. $\\mathrm{B}$의 안쪽 각은 $@^\\circ$이다. 재봉선을 기준으로 $\\mathrm{A}$의 안쪽 각을 나눈 두 부분의 크기와 $\\mathrm{A}$의 전체 안쪽 각을 구하시오.",
    editions: [[112], [124], [106], [128]],
    explain([b]) {
      const two = 180 - b,
        part = two / 2;
      return response(
        `${deg(part)}씩, 전체 ${deg(two)}`,
        mark(
          "마름모에서 이웃한 두 변의 길이가 같다. 따라서 재봉선으로 나뉜 두 삼각형에서 각각 재봉선은 길이가 같은 두 변을 제외한 변으로 볼 수 있다. 재봉선의 양 끝에 놓인 각은 각 삼각형 안에서 서로 같다.",
          "재봉선 한쪽에 있는 같은 길이의 두 변을 찾았다.",
          "두 삼각형이 각각 이등변삼각형임을 말하고 같은 각을 표시해도 된다.",
          "모든 각이 같은 삼각형으로 보았다.",
        ),
        mark(
          `${deg(b)}는 점 $\\mathrm{B}$의 각이고 맞은편 점 $\\mathrm{D}$의 각도 그와 같다. 각 삼각형에서 재봉선의 두 끝에 있는 각의 합은 ${eq(`180-${b}`, two)}도이다. 두 각이 같으므로 각각 ${eq(`${two}\\div2`, part)}도이다.`,
          "맞은편 꼭짓점의 각이 같음을 이용했다.",
          "두 삼각형에서 같은 크기의 꼭짓각을 뺀 나머지를 각각 둘로 나누어도 된다.",
          "마름모의 전체 각의 합을 삼각형 하나에서 사용했다.",
        ),
        mark(
          `점 $\\mathrm{A}$에서 재봉선 양옆에 놓인 두 각이 각각 ${deg(part)}이다. 따라서 그 꼭짓점의 전체 각은 ${eq(`${part}+${part}`, two)}도이다.`,
          "두 부분을 같은 꼭짓점에서 합쳤다.",
          "사각형의 각 합에서 맞은편 두 각을 빼고 두 곳에 나누어 전체 각을 확인해도 된다.",
          "한쪽 각만 전체 각으로 썼다.",
        ),
      );
    },
    check([b]) {
      const part = only(range(1, 89).filter((k) => k + k + b === 180));
      return [
        `${deg(part)}씩, 전체 ${deg(part * 2)}`,
        "각 삼각형 안에서 서로 같다",
        `=${part}$`,
        `=${part * 2}$`,
      ];
    },
  }),
  high({
    key: "maximize-large-diamonds",
    title: "두 크기의 마름모를 두르고 남는 끈",
    insight:
      "작은 마름모의 필요 수를 먼저 확보하고, 큰 마름모 수를 고를 때 남겨야 할 꼬리 길이까지 포함한다. 남은 끈으로 작은 것을 추가할 수 있는지도 확인한다.",
    prerequisites: ["e3-1-3-4-c3", "e3-1-2-1-c1"],
    prompt:
      "작은 마름모의 한 변은 $@$ cm, 큰 마름모의 한 변은 $@$ cm이다. $@$ cm인 끈을 잘라 둘레를 두른다. 작은 마름모를 적어도 $@$개 두르고, 매듭 연습용으로 적어도 $@$ cm를 남겨야 한다. 이를 지키면서 큰 마름모를 가장 많이 두른 뒤, 남는 끈에서 매듭 연습용 길이를 먼저 확보하고 작은 마름모를 더 두른다. 큰 것과 작은 것의 최종 개수와 연습용으로 남긴 몫 외에 더 남는 길이를 구하시오.",
    editions: [
      [3, 5, 90, 2, 7],
      [4, 7, 154, 3, 9],
      [5, 8, 161, 2, 11],
      [6, 10, 217, 3, 13],
    ],
    explain([s, l, total, min, reserve]) {
      const small = s * 4,
        large = l * 4,
        budget = total - min * small - reserve;
      const big = Math.floor(budget / large),
        rest = budget - big * large;
      const add = Math.floor(rest / small),
        leftover = rest - add * small;
      return response(
        `큰 것 ${m(big)}개, 작은 것 ${m(min + add)}개, 더 남는 길이 ${cm(leftover)}`,
        mark(
          `마름모의 네 변은 모두 같다. 작은 것은 ${eq(`4\\times${s}`, small)} cm, 큰 것은 ${eq(`4\\times${l}`, large)} cm를 쓴다. 작은 것 ${m(min)}개와 연습용 몫을 먼저 남기면 ${eq(`${total}-${small}\\times${min}-${reserve}`, budget)} cm를 쓸 수 있다.`,
          "두 마름모 중 하나의 필요 끈 길이를 구했다.",
          "작은 마름모의 필요 길이와 연습용 몫을 먼저 더한 후 전체에서 빼도 된다.",
          "연습용 길이까지 큰 마름모에 쓸 수 있다고 보았다.",
        ),
        mark(
          `큰 것 ${m(big)}개에는 ${eq(`${large}\\times${big}`, big * large)} cm가 필요하지만 한 개 더 두르면 ${eq(`${large}\\times${big + 1}`, (big + 1) * large)} cm여서 쓸 수 있는 ${cm(budget)}를 넘는다.`,
          "가능한 큰 마름모 수를 하나 시험했다.",
          "큰 마름모를 한 개씩 늘리며 언제 길이 한계를 넘는지 확인해도 된다.",
          "전체 끈에서 큰 마름모를 만들고 남는 길이로 최소 요구를 채우려 했다.",
        ),
        mark(
          `추가에 쓸 수 있는 길이는 ${eq(`${budget}-${big * large}`, rest)} cm이다. ${m(add)}개를 더 두르면 ${eq(`${rest}-${small}\\times${add}`, leftover)} cm가 남아 작은 것 한 개를 또 두를 수 없다. 따라서 작은 것은 ${eq(`${min}+${add}`, min + add)}개이다.`,
          "큰 마름모를 두른 뒤 더 쓸 수 있는 길이를 구했다.",
          "가능한 작은 것의 수를 끝에서부터 시험해도 된다.",
          "연습용 몫을 최종 추가 길이로 다시 사용했다.",
        ),
      );
    },
    check([s, l, total, min, reserve]) {
      const candidates = range(0, total).flatMap((big) =>
        range(min, total)
          .filter((small) => 4 * l * big + 4 * s * small + reserve <= total)
          .map((small) => [big, small]),
      );
      const big = Math.max(...candidates.map(([b]) => b));
      const small = Math.max(
        ...candidates.filter(([b]) => b === big).map(([, s]) => s),
      );
      const extra = total - reserve - 4 * l * big - 4 * s * small;
      return [
        `큰 것 ${m(big)}개, 작은 것 ${m(small)}개, 더 남는 길이 ${cm(extra)}`,
        `=${total - min * 4 * s - reserve}$`,
        `=${4 * l * big}$`,
        `=${extra}$`,
      ];
    },
  }),
  high({
    key: "equal-side-corner-sets",
    title: "변 길이와 모서리 검사를 모두 통과한 마름모",
    insight:
      "한 길이로 쓸 수 있는 막대의 수를 정하고, 같은 길이를 쓰는 모서리 기록에서 맞은편과 이웃각 조건을 독립 적용하여 제작 가능한 판을 제한한다.",
    prerequisites: ["e4-1-2-6-c1", "e3-1-3-1-c1"],
    prompt:
      "마름모 조립 가, 나, 다가 있다. 같은 길이의 막대 네 개를 골라 각 장을 만들며 막대를 줄일 수 없다. 짧은 크기의 막대가 $@$개, 긴 크기의 막대가 $@$개 있다. 가와 나는 짧은 막대를 쓰고, 다는 긴 막대를 쓴다. 세 조립도에서 이웃한 두 각의 기록은 가가 $@^\\circ$와 $@^\\circ$, 나가 $@^\\circ$와 $@^\\circ$, 다가 $@^\\circ$와 $@^\\circ$이다. 기록에 맞는 마름모만 조립하고 같은 조립도는 한 번만 쓴다. 작은 두 조립도를 함께 쓰는 데 막대가 모자라면, 그중 더 작은 안쪽 각이 더 작은 조립도를 택한다. 조립할 수 있는 최대 개수와 그때 택할 조립도 및 남는 짧은 막대 수를 쓰시오.",
    editions: [
      [7, 5, 54, 126, 68, 112, 77, 103],
      [6, 6, 73, 107, 54, 126, 61, 119],
      [5, 7, 65, 115, 53, 117, 82, 98],
      [4, 8, 57, 123, 48, 132, 72, 107],
    ],
    explain([s, l, a, b, e, f, c, d]) {
      const valid = [a + b === 180, e + f === 180, c + d === 180];
      const picked =
        valid[0] && (!valid[1] || Math.min(a, b) < Math.min(e, f))
          ? "가"
          : "나";
      const use = valid[2] ? "와 다" : "";
      return response(
        `${m(1 + Number(valid[2]))}개, ${picked}${use}, 짧은 막대 ${m(s - 4)}개 남음`,
        mark(
          `마름모의 마주 보는 각은 같다. 사각형의 네 각의 합 ${deg(360)}에는 이웃한 두 각의 합이 두 번 들어가므로 이웃한 두 각은 모아 ${deg(180)}이어야 한다. 세 기록의 합은 차례로 ${eq(`${a}+${b}`, a + b)}, ${eq(`${e}+${f}`, e + f)}, ${eq(`${c}+${d}`, c + d)}도이다.`,
          "이웃한 각이 만드는 합으로 조립도 하나를 판정했다.",
          "기록한 두 각을 각각 두 번씩 더해 네 각의 합을 검사해도 된다.",
          "이웃한 두 각의 크기가 같아야 한다고 보았다.",
        ),
        mark(
          `한 장에 같은 길이의 막대가 네 개 필요하다. 짧은 막대 ${m(s)}개로는 한 장만 만든다. ${valid[0] && valid[1] ? `가의 작은 각은 ${deg(Math.min(a, b))}, 나의 작은 각은 ${deg(Math.min(e, f))}이므로 ${picked}를 선택한다.` : `각 조건에 맞는 작은 조립도가 ${picked}뿐이므로 그것을 고른다.`}`,
          "짧은 막대가 두 장분이 되지 않음을 확인했다.",
          "두 작은 조립도를 만드는 데 필요한 여덟 개부터 비교해도 된다.",
          "다른 길이의 막대를 섞어 작은 조립도를 둘 다 만들었다.",
        ),
        mark(
          `다의 각 기록은 ${valid[2] ? "조건에 맞고" : "조건에 맞지 않고"} 긴 막대는 ${m(l)}개이다. ${valid[2] ? "작은 것 한 개와 다를 함께 만들 수 있다" : "다를 만들 수 없어 작은 것만 만든다"}. 남는 짧은 막대는 ${eq(`${s}-4`, s - 4)}개이다.`,
          "긴 막대의 수와 다의 각을 함께 확인했다.",
          "선택한 조립도마다 같은 막대 네 개씩을 실제로 빼 보아도 된다.",
          "짧은 막대로 다를 만들었다.",
        ),
      );
    },
    check([s, l, a, b, e, f, c, d]) {
      const cards = [
        [a, b],
        [e, f],
        [c, d],
      ];
      const valid = cards.map(([p, q]) => p + p + q + q === 360);
      const options = range(1, 7)
        .map((mask) => [0, 1, 2].filter((i) => mask & (1 << i)))
        .filter(
          (xs) =>
            xs.every((i) => valid[i]) &&
            xs.filter((i) => i < 2).length * 4 <= s &&
            xs.filter((i) => i === 2).length * 4 <= l,
        );
      const best = options.sort(
        (x, y) =>
          y.length - x.length ||
          Math.min(...cards[x[0]]) - Math.min(...cards[y[0]]),
      )[0];
      return [
        `${m(best.length)}개, ${best.map((i) => ["가", "나", "다"][i]).join("와 ")}, 짧은 막대 ${m(s - best.filter((i) => i < 2).length * 4)}개 남음`,
        `=${a + b}$`,
        "한 장만",
        `=${s - 4}$`,
      ];
    },
  }),
];
