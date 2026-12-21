import {
  author,
  cm,
  deg,
  eq,
  join,
  list,
  m,
  mark,
  only,
  pair,
  pairs,
  range,
  response,
} from "./shared";

const low = author(5, "심화하");
const middle = author(5, "심화중");
const high = author(5, "심화상");
const A = "$\\mathrm{A}$",
  B = "$\\mathrm{B}$",
  C = "$\\mathrm{C}$",
  D = "$\\mathrm{D}$";
const AB = "$\\overline{\\mathrm{AB}}$",
  BC = "$\\overline{\\mathrm{BC}}$";
const CD = "$\\overline{\\mathrm{CD}}$",
  DA = "$\\overline{\\mathrm{DA}}$";
const shape = "$\\mathrm{ABCD}$";

export const parallelogramFamilies = [
  low({
    key: "opposite-corner-walks",
    title: "건너편 꼭짓점까지 이어진 두 테두리 길",
    insight:
      "맞은편 꼭짓점까지의 두 테두리 길이 합이 같은 이유를 변의 짝으로 설명하고, 한 경로에 설치할 장식의 실제 길이를 찾는다.",
    prerequisites: ["e3-1-2-1-c1", "e3-1-5-1-c2"],
    prompt: `평행사변형 ${shape}의 꼭짓점 ${A}에서 ${B}를 지나 ${C}에 가는 테두리 길과, ${D}를 지나 ${C}에 가는 테두리 길이 있다. ${AB}에는 $@$ cm가, ${BC}에는 $@$ mm가 적혔다. ${D}를 지나는 길에만 장식을 놓되 양 끝에서 각각 $@$ mm씩 비운다. 장식하는 길이와 어느 변이 더 긴지 쓰시오. 더 긴 변은 ${D}를 지나는 길에서 고른다.`,
    editions: [
      [8, 53, 10],
      [6, 74, 12],
      [9, 68, 15],
      [7, 86, 8],
    ],
    explain([a, b, s]) {
      const ac = 10 * a + b,
        deco = ac - 2 * s,
        longest = 10 * a > b ? CD : DA;
      return response(
        `장식 ${m(deco + "\\,\\mathrm{mm}")}, 더 긴 변 ${longest}`,
        mark(
          `평행사변형의 맞은편 변 길이는 같다. ${CD}는 ${AB}와 같고, ${DA}는 ${BC}와 같다. ${cm(a)}는 ${eq(`${a}\\times10`, 10 * a)} mm이므로 ${D}를 지나는 길은 ${m(b)} mm와 ${m(10 * a)} mm로 이루어진다.`,
          "맞은편 변의 짝을 바르게 밝혔다.",
          "한 경로의 변 길이를 다른 쪽의 맞은편에 써 넣어도 된다.",
          "이웃한 두 변을 같은 길이로 보았다.",
        ),
        mark(
          `두 길이를 비교하면 ${longest}가 길다. ${D}를 지나는 전체 길이는 ${eq(`${b}+${10 * a}`, ac)} mm이다. 두 경로는 같은 길이의 두 변을 순서만 바꾸어 지나므로 전체 길이는 서로 같다.`,
          "단위를 맞춘 뒤 길이를 비교했다.",
          "다른 경로의 총 길이와 비교하여 같은지 검산해도 된다.",
          "센티미터 수를 밀리미터 수와 바로 비교했다.",
        ),
        mark(
          `길의 양 끝에서 ${m(s)} mm씩 비우므로 빈 길이는 ${eq(`${s}\\times2`, 2 * s)} mm이다. 따라서 장식할 길이는 ${eq(`${ac}-${2 * s}`, deco)} mm이다.`,
          "장식하지 않는 두 부분을 찾았다.",
          "두 변 각각에서 한 끝의 빈 길이를 빼고 더해도 된다.",
          "빈 부분을 한쪽에서만 뺐다.",
        ),
      );
    },
    check([a, b, s]) {
      const sizes = [b, a * 10];
      const length = sizes.map((n) => n - s).reduce((x, y) => x + y);
      return [
        `장식 ${m(length + "\\,\\mathrm{mm}")}, 더 긴 변 ${sizes[0] > sizes[1] ? DA : CD}`,
        `=${sizes[1]}$`,
        `=${sizes[0] + sizes[1]}$`,
        `=${length}$`,
      ];
    },
  }),
  low({
    key: "forged-corner-readings",
    title: "평행사변형의 잘못 복사된 모서리 기록",
    insight:
      "마주 보는 각의 같은 값을 이용해 한 기록만 틀린 조건에서 어느 값이 맞는지, 변별에 필요한 이웃 각의 합으로 판단한다.",
    prerequisites: ["e4-1-2-6-c1", "e3-1-3-1-c1"],
    prompt: `평행사변형 ${shape}에서 ${A}, ${B}, ${C}, ${D}의 안쪽 각을 순서대로 $@^\\circ$, $@^\\circ$, $@^\\circ$, $@^\\circ$라고 옮겨 적었다. 기록 하나만 틀렸다. 어느 꼭짓점에서 틀렸는지와 바르게 고친 각도를 구하시오.`,
    editions: [
      [61, 119, 68, 119],
      [132, 53, 132, 48],
      [77, 103, 87, 103],
      [126, 54, 126, 60],
    ],
    explain([a, b, c]) {
      const pairAC = a !== c;
      const certain = pairAC ? b : a,
        trueValue = 180 - certain;
      const bad = pairAC ? (a === trueValue ? C : A) : b === trueValue ? D : B;
      return response(
        `${bad}, ${deg(trueValue)}`,
        mark(
          `평행사변형에서 마주 보는 각끼리 크기가 같다. 기록에서 ${pairAC ? B : A}와 ${pairAC ? D : C}의 각이 모두 ${deg(certain)}이므로 틀린 각은 다른 한 쌍에 있다. 같은 값 두 개 중 하나만 바꾸면 오히려 맞은편과 달라진다.`,
          "기록이 불일치한 맞은편 짝을 골랐다.",
          "서로 마주 보는 두 쌍을 표에 놓고 맞는 쌍을 찾을 수 있다.",
          "서로 이웃한 각 두 개가 같아야 한다고 보았다.",
        ),
        mark(
          `네 각의 합은 ${deg(360)}이다. 맞은편의 같은 각을 한 번씩만 세면 이웃한 두 각의 합은 ${eq("360\\div2", 180)}도이다. 따라서 바뀌어야 하는 한 쌍의 값은 ${eq(`180-${certain}`, trueValue)}도이다.`,
          "이웃한 각의 합이 곧은 각임을 밝혔다.",
          "정확한 각 두 개를 전체에서 빼고 남은 각을 둘로 똑같이 나누어도 된다.",
          "사각형 네 각을 모두 같은 크기로 나눴다.",
        ),
        mark(
          `틀린 짝 중 ${deg(trueValue)}가 아닌 각은 ${bad}의 기록 하나이다. 그 각을 ${deg(trueValue)}로 고치면 두 맞은편 쌍이 각각 같고 네 각의 합도 ${deg(360)}가 된다.`,
          "맞는 값과 다른 기록의 꼭짓점을 골랐다.",
          "네 기록의 합이 얼마나 어긋나는지 먼저 구해 한 각을 바꿔도 된다.",
          "서로 다른 기록을 둘 다 바꿨다.",
        ),
      );
    },
    check([a, b, c, d]) {
      const old = [a, b, c, d],
        labels = [A, B, C, D];
      const [index, value] = only(
        old.flatMap((previous, i) =>
          range(1, 179)
            .filter((n) => {
              if (n === previous) return false;
              const q = old.with(i, n);
              return (
                q[0] === q[2] &&
                q[1] === q[3] &&
                q.reduce((x, y) => x + y) === 360
              );
            })
            .map((n) => [i, n]),
        ),
      );
      return [
        `${labels[index]}, ${deg(value)}`,
        deg(a === c ? a : b),
        `=${value}$`,
        labels[index],
      ];
    },
  }),
  middle({
    key: "pair-the-unequal-strips",
    title: "길이가 다른 띠를 짝지을 때 가장 적은 잘라냄",
    insight:
      "각 맞은편 쌍을 짧은 띠에 맞출 때 손실이 최솟값임을 밝히고, 네 띠를 두 쌍으로 나누는 세 방법을 비교한다.",
    prerequisites: ["e3-1-2-1-c1", "e4-2-4-2-c1"],
    prompt:
      "폭이 아주 좁은 곧은 띠 네 개의 길이는 $@$ cm, $@$ cm, $@$ cm, $@$ cm이다. 네 띠를 한 개씩 써 평행사변형의 네 변을 만들되, 각 띠는 짧게 자를 수만 있다. 맞은편에 놓을 두 쌍을 어떻게 고르고 어느 길이로 맞추어야 잘라내는 길이의 합이 가장 작은지 쓰시오.",
    editions: [
      [4, 6, 10, 13],
      [5, 8, 12, 14],
      [7, 8, 11, 15],
      [6, 11, 14, 17],
    ],
    explain([a, b, c, d]) {
      const best = b - a + d - c,
        other = c - a + d - b,
        third = d - a + c - b;
      return response(
        `${cm(a)}와 ${cm(b)}를 ${cm(a)}로, ${cm(c)}와 ${cm(d)}를 ${cm(c)}로, 잘라낸 합 ${cm(best)}`,
        mark(
          "평행사변형은 마주 보는 변이 같은 길이이다. 한 쌍에서 자르는 길이를 가장 적게 하려면 짧은 띠는 그대로 쓰고 긴 띠만 그것에 맞춘다.",
          "맞은편 두 띠를 같은 길이로 해야 함을 밝혔다.",
          "더 짧게 잘랐을 때는 두 띠에서 더 많이 잘라 내는 것을 비교해도 된다.",
          "긴 띠를 기준으로 짧은 띠를 늘렸다.",
        ),
        mark(
          `가장 짧은 ${cm(a)}의 짝은 나머지 세 띠 중 하나이다. ${cm(b)}와 짝지으면 잘라내는 길이는 ${eq(`(${b}-${a})+(${d}-${c})`, best)} cm이다. ${cm(c)}와 짝지으면 ${eq(`(${c}-${a})+(${d}-${b})`, other)} cm, ${cm(d)}와 짝지으면 ${eq(`(${d}-${a})+(${c}-${b})`, third)} cm이다.`,
          "세 짝짓기 중 하나의 전체 잘라내는 길이를 구했다.",
          "가장 긴 띠를 먼저 고정하고 세 가지 짝을 찾아도 된다.",
          "각 짝의 긴 띠 전체를 손실로 셌다.",
        ),
        mark(
          `${list([best, other, third])} 중 ${m(best)}이 가장 작다. 따라서 ${cm(a)}와 ${cm(b)}를 ${cm(a)}로, ${cm(c)}와 ${cm(d)}를 ${cm(c)}로 맞춘다. 이렇게 하면 같은 길이의 두 띠를 두 방향에 평행하게 하나씩 놓아 틀을 만들 수 있다.`,
          "가장 적게 자르는 짝을 선택했다.",
          "남는 띠의 총 길이가 가장 큰 짝을 골라도 된다.",
          "잘라낸 길이가 가장 큰 경우를 골랐다.",
        ),
      );
    },
    check([a, b, c, d]) {
      const values = [a, b, c, d];
      const options = pairs([0, 1, 2, 3])
        .filter(([i]) => i === 0)
        .map(([i, j]) => {
          const u = values[i],
            v = values[j];
          const [w, x] = values.filter((_, k) => k !== i && k !== j);
          return { u, v, w, x, waste: a + b + c + d - 2 * (u + w) };
        });
      const { u, v, w, x, waste } = only(
        options.filter((p) => options.every((q) => q.waste >= p.waste)),
      );
      return [
        `${cm(u)}와 ${cm(v)}를 ${cm(u)}로, ${cm(w)}와 ${cm(x)}를 ${cm(w)}로, 잘라낸 합 ${cm(waste)}`,
        "짧은 띠",
        "=" + waste + "$",
        cm(u),
      ];
    },
  }),
  middle({
    key: "diagonal-corner-part",
    title: "대각선 양끝에서 가려진 각",
    insight:
      "대각선이 만든 삼각형의 각에서 맞은편 꼭짓점의 각을 연결한다. 한 꼭짓점에서 전체 각과 일부 각을 따로 읽는다.",
    prerequisites: ["e4-1-2-5-c1", "e4-1-2-4-c2"],
    prompt: `평행사변형 ${shape}에서 마주 보는 점 ${A}와 ${C}를 선분 $\\overline{\\mathrm{AC}}$로 이었다. ${B}의 안쪽 각은 $@^\\circ$이고, $\\angle\\mathrm{BAC}$는 $@^\\circ$이다. $\\angle\\mathrm{BCA}$와 $\\angle\\mathrm{ACD}$를 이 순서로 구하시오.`,
    editions: [
      [113, 23],
      [125, 19],
      [107, 26],
      [118, 35],
    ],
    explain([b, x]) {
      const y = 180 - b - x,
        z = x;
      return response(
        `${deg(y)}, ${deg(z)}`,
        mark(
          `삼각형 $\\mathrm{ABC}$의 세 각의 합은 ${deg(180)}이다. 알고 있는 두 각의 합은 ${eq(`${b}+${x}`, b + x)}도이므로 $\\angle\\mathrm{BCA}$는 ${eq(`180-${b + x}`, y)}도이다.`,
          "삼각형의 세 각의 합을 사용했다.",
          "알고 있는 두 각을 곧은 각에 포개 나머지를 읽어도 된다.",
          "삼각형의 합에 사각형의 네 각의 합을 썼다.",
        ),
        mark(
          `평행사변형의 맞은편 각이 같으므로 ${D}의 각도 ${deg(b)}이다. ${A}와 ${C}의 안쪽 각 역시 같으므로 ${C}의 전체 안쪽 각은 ${eq(`(360-2\\times${b})\\div2`, 180 - b)}도이다.`,
          "같은 각이 맞은편 두 곳에 있음을 찾았다.",
          "이웃한 각의 합이 곧은 각이라는 사실에서 전체 각을 구해도 된다.",
          "이웃한 두 각을 같은 크기라 했다.",
        ),
        mark(
          `${C}의 전체 안쪽 각은 대각선 양쪽의 두 각을 합친 것이다. 따라서 $\\angle\\mathrm{ACD}$는 ${eq(`${180 - b}-${y}`, z)}도이다.`,
          "전체 각에서 대각선 한쪽 각을 빼려 했다.",
          "삼각형 $\\mathrm{ACD}$의 세 각을 순서대로 확인해도 된다.",
          "꼭짓점 전체의 각을 작은 각 하나로 보았다.",
        ),
      );
    },
    check([b, x]) {
      const [y, z] = only(
        range(1, 179).flatMap((y) =>
          range(1, 179)
            .filter((z) => x + y + b === 180 && 2 * (y + z) + 2 * b === 360)
            .map((z) => [y, z]),
        ),
      );
      return [`${deg(y)}, ${deg(z)}`, `=${y}$`, `=${y + z}$`, `=${z}$`];
    },
  }),
  high({
    key: "put-back-last-pin",
    title: "네 번째 꼭짓점에 쓸 수 있는 판 찾기",
    insight:
      "마주 보는 변의 평행과 길이 보존을 동시에 써서 여러 판의 네 번째 꼭짓점을 각각 복원한다. 위쪽 허용 범위와 아래쪽 여백 조건을 함께 적용한다.",
    prerequisites: ["e4-2-4-2-c1", "e4-1-4-2-c3"],
    prompt:
      "모눈판에서 아래 가로줄의 왼쪽 못은 $2$번 세로줄에 있다. 같은 가로줄에 오른쪽 못을 박되 두 못 사이의 길이를 $@$칸, $@$칸, $@$칸, $@$칸 중 하나로 정한다. 위쪽 가로줄에는 왼쪽 못이 $@$번 세로줄에 있다. 위쪽 오른쪽 못을 박아 평행사변형을 만든다. 위 오른쪽 못은 $@$번부터 $@$번 사이의 세로줄에 놓여야 하며 양끝을 포함한다. 아래 오른쪽 못은 $@$번 세로줄을 넘을 수 없다. 가능한 아래 두 못 사이의 길이와 위 오른쪽 못의 세로줄 번호를 짝지어 모두 구하시오.",
    editions: [
      [3, 5, 6, 9, 4, 9, 14, 9],
      [2, 4, 7, 10, 6, 10, 16, 9],
      [4, 6, 8, 11, 5, 13, 16, 10],
      [5, 7, 9, 13, 7, 14, 20, 9],
    ],
    explain([a, b, c, d, top, L, R, edge]) {
      const opts = [a, b, c, d];
      const upper = opts.filter((n) => top + n >= L && top + n <= R);
      const hits = upper.filter((n) => 2 + n <= edge);
      return response(
        join(hits.map((n) => pair(n, top + n))),
        mark(
          `위와 아래는 서로 다른 가로선에 놓여 평행이다. 평행사변형의 맞은편 변은 길이가 같으므로 위 변의 길이도 아래 두 못의 간격과 같아야 한다. 따라서 위 왼쪽 ${m(top)}번에서 오른쪽으로 같은 칸 수만큼 간다.`,
          "맞은편으로 놓이는 위 변과 아래 변을 찾았다.",
          "아래 가로 변을 위 왼쪽 못으로 밀어 끝자리를 표시해도 된다.",
          "위 오른쪽 못을 아래 오른쪽 못과 같은 세로줄에 두었다.",
        ),
        mark(
          `네 길이를 각각 쓰면 위 오른쪽 못은 ${opts.map((n) => eq(`${top}+${n}`, top + n)).join(", ")}번이다. 각 배치에서 왼쪽 옆변을 오른쪽으로 아래 변 길이만큼 밀면 오른쪽 옆변에 포개져 두 옆변도 평행하다.`,
          "후보 한 곳의 오른쪽 끝을 올바르게 구했다.",
          "양쪽 옆변의 위아래 이동이 같은지 표로 확인해도 된다.",
          "위 왼쪽 못의 번호를 빼서 오른쪽 번호를 찾았다.",
        ),
        mark(
          `${m(L)}번부터 ${m(R)}번까지에 드는 길이는 ${list(upper)}칸이다. 이들 길이에서 아래 오른쪽 못은 각각 ${upper.map((n) => eq(`2+${n}`, 2 + n)).join(", ")}번이다. ${m(edge)}번을 넘는 경우를 빼면 길이와 위 오른쪽 번호의 짝은 ${join(hits.map((n) => pair(n, top + n)))}이다. 아래 길이를 모두 대입했고 같은 길이에서 위 오른쪽 못은 한 곳이므로 빠진 짝은 없다.`,
          "지정된 범위 밖의 후보를 제외했다.",
          "아래 오른쪽 못이 허용되는 길이만 고른 뒤 위쪽 범위에 드는지 확인해도 된다.",
          "범위 바로 밖의 못까지 허용했다.",
        ),
      );
    },
    check([a, b, c, d, top, L, R, edge]) {
      const slots = range(L, R).flatMap((x) =>
        [a, b, c, d]
          .filter((length) => x - top === length && length + 2 <= edge)
          .map((length) => [length, x]),
      );
      return [
        join(slots.map(([length, x]) => pair(length, x))),
        m(top) + "번",
        `=${top + a}$`,
        join(slots.map(([length, x]) => pair(length, x))),
      ];
    },
  }),
  high({
    key: "straight-edge-assembly",
    title: "서로 다른 평행사변형 모서리로 채운 곧은 틈",
    insight:
      "두 판마다 이웃한 각을 먼저 복원하고, 정해진 수의 모서리 조각에서 작은 각과 큰 각의 조합을 분류하여 곧은 틈을 메우는 방법을 찾는다.",
    prerequisites: ["e4-1-2-6-c1", "e4-1-2-4-c2"],
    prompt:
      "가 평행사변형의 한 각은 $@^\\circ$, 나 평행사변형의 한 각은 $@^\\circ$이다. 모서리는 본을 떠 필요한 만큼 만들 수 있다. 곧은 $180^\\circ$ 틈을 가의 모서리 두 개와 나의 모서리 한 개로, 겹치거나 남지 않게 채운다. 가의 각을 작은 것부터 쓰고 나의 각을 마지막에 써, 가능한 조합을 모두 구하시오.",
    editions: [
      [35, 70],
      [31, 118],
      [42, 84],
      [47, 86],
    ],
    explain([a, b]) {
      const ac = 180 - a,
        bc = 180 - b;
      const lo = Math.min(a, ac),
        hi = Math.max(a, ac);
      const opts = [
        [lo, lo],
        [lo, hi],
        [hi, hi],
      ];
      const works = opts
        .map(([x, y]) => [x, y, 180 - x - y])
        .filter(([, , z]) => z === b || z === bc);
      const show = (rows: readonly (readonly number[])[]) =>
        join(rows.map((row) => row.map(deg).join("·")));
      return response(
        show(works),
        mark(
          `맞은편 각이 각각 같아 네 각의 합 ${deg(360)}에는 이웃한 두 각의 합이 두 번 들어 있다. 이웃한 각의 합은 ${deg(180)}이다. 가는 ${deg(a)}와 ${deg(ac)}, 나는 ${deg(b)}와 ${deg(bc)} 모서리를 쓸 수 있다.`,
          "어느 판에서든 각 한 종류의 이웃 각을 찾았다.",
          "같은 각 두 개를 전체에서 뺀 뒤 둘로 나누어도 된다.",
          "주어진 각과 이웃한 각이 같다고 보았다.",
        ),
        mark(
          `가의 두 조각은 작은 것 둘, 하나씩, 큰 것 둘의 세 경우이다. 합은 각각 ${opts.map(([x, y]) => eq(`${x}+${y}`, x + y)).join(", ")}도이다. 하나씩은 곧은 각을 전부 차지하고 큰 것 둘은 곧은 각을 넘으므로 둘 다 나 조각을 넣을 수 없다.`,
          "가의 조각 두 개가 만드는 합 한 경우를 구했다.",
          "나의 모서리부터 골라 가에 허용되는 나머지 각을 검사해도 된다.",
          "두 조각의 순서까지 다른 조합으로 셌다.",
        ),
        mark(
          `작은 것 둘에서는 ${eq(`180-${2 * lo}`, 180 - 2 * lo)}도가 남아 나의 모서리 중 하나가 딱 맞는다. 남는 조합은 ${show(works)}이다.`,
          "곧은 틈에서 가의 두 각을 빼었다.",
          "맞는 세 모서리의 합이 곧은 각인지 확인해도 된다.",
          "나 조각이 남는 각과 같아야 함을 확인하지 않았다.",
        ),
      );
    },
    check([a, b]) {
      const choices = [a, 180 - a].sort((x, y) => x - y);
      const answer = choices.flatMap((x, i) =>
        choices
          .slice(i)
          .flatMap((y) =>
            [b, 180 - b].filter((z) => x + y + z === 180).map((z) => [x, y, z]),
          ),
      );
      return [
        join(answer.map((row) => row.map(deg).join("·"))),
        deg(180 - b),
        `=${2 * choices[0]}$`,
        `=${answer[0][2]}$`,
      ];
    },
  }),
];
