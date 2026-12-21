import {
  area,
  cc,
  cm,
  div,
  family,
  m,
  mark,
  only,
  proof,
  range,
  requireCondition,
  solution,
  times,
} from "./shared";

const layered = family({
  key: "two-width-layers",
  lesson: 2,
  title: "같은 층으로 묶어 무대 단의 부피 구하기",
  difficulty: "심화하",
  insight: "넓이가 다른 두 가지 층을 같은 크기끼리 묶고 각 층 수를 곱한다.",
  prerequisites: ["e5-1-6-2-c4"],
  prompt: `한 모서리가 ${cm(1)}인 정육면체를 빈틈없이 맞붙여 무대 단의 모형을 만듭니다. 아래 ${m("@")}층은 모두 가로 ${m("@")}개, 세로 ${m("@")}개를 직사각형으로 채웠습니다. 그 위 ${m("@")}층은 모두 가로 개수는 아래층과 같고 세로 개수는 아래층보다 ${m("@")}개씩 적습니다. 모형의 부피를 구하고, 맨 아래 한 층의 개수에 전체 층 수를 곱하면 얼마나 더 크게 나오는지 설명하세요.`,
  editions: [
    [2, 5, 7, 3, 2],
    [3, 6, 8, 2, 3],
    [2, 7, 9, 4, 2],
    [4, 8, 6, 3, 1],
  ],
  explain([low, w, d, high, skip]) {
    const floor = w * d,
      upper = w * (d - skip),
      total = floor * low + upper * high;
    const mistaken = floor * (low + high),
      difference = mistaken - total;
    return solution(
      layerAnswer(total, difference),
      mark(
        `작은 정육면체 한 개의 부피는 ${cc(1)}이다. 아래쪽 한 층에는 ${m(`${w}${times}${d}=${floor}`)}개, 위쪽 한 층에는 ${m(`${w}${times}(${d}-${skip})=${upper}`)}개가 들어간다.`,
        "두 종류 중 한 층의 개수를 구했다.",
        "한 줄의 개수를 줄 수만큼 반복해서 더해도 된다.",
        "위층에서도 아래층과 같은 세로 개수를 썼다.",
      ),
      mark(
        `같은 넓이끼리 층을 묶으면 아래쪽에 ${m(`${floor}${times}${low}=${floor * low}`)}개, 위쪽에 ${m(`${upper}${times}${high}=${upper * high}`)}개가 있다. 따라서 전체 부피는 ${cc(`${floor * low}+${upper * high}=${total}`)}이다.`,
        "한 층의 개수에 그 층이 반복되는 수를 곱했다.",
        "전체 개수를 빈 부분이 없는 큰 상자에서 덜어 내어 구해도 된다.",
        "한 층씩만 더했다.",
      ),
      mark(
        `아래 한 층의 개수를 모든 층에 쓰면 ${cc(`${floor}${times}(${low}+${high})=${mistaken}`)}가 된다. 위쪽에서도 실제로는 비어 있는 줄을 채웠다고 센 것이므로 ${cc(`${mistaken}-${total}=${difference}`)}만큼 더 크다.`,
        "위쪽에서 빠진 줄이 중복 계산되었음을 설명했다.",
        "위층에서 빠진 한 층의 개수에 위층 수를 곱해도 된다.",
        "빠진 줄 수만 부피로 적었다.",
      ),
    );
  },
  check([low, w, d, high, skip]) {
    requireCondition(d > skip);
    const difference = high * w * skip;
    const total = w * d * (low + high) - difference;
    return proof(
      layerAnswer(total, difference),
      [m(w * d).slice(1), m(w * d - w * skip).slice(1)],
      cc(`=${total}`).slice(1),
      cc(`=${difference}`).slice(1),
    );
  },
});

function layerAnswer(total: number, difference: number) {
  return `모형 부피 ${cc(total)}, 잘못 센 값은 ${cc(difference)} 더 큼`;
}

const shell = family({
  key: "closed-shell-volume",
  lesson: 2,
  title: "겉넓이 기록에서 상자의 내부 부피 되찾기",
  difficulty: "심화하",
  insight:
    "겉넓이에서 윗면과 밑면을 덜어 높이를 구한 다음 밑면 넓이와 높이로 부피를 구한다.",
  prerequisites: ["e6-1-6-1-c2", "e5-1-6-1-c4"],
  prompt: `종이 두께를 무시할 수 있는 닫힌 직육면체 상자가 있습니다. 밑면은 가로 ${cm("@")}, 세로 ${cm("@")}인 직사각형이고, 겉넓이 기록은 ${area("@")}입니다. 상자의 높이와 내부 부피를 구하세요. 겉넓이 기록을 높이를 알아내는 데 어떻게 썼는지 설명하세요.`,
  editions: [
    [5, 3, 126],
    [6, 4, 148],
    [8, 3, 202],
    [9, 5, 314],
  ],
  explain([w, d, total]) {
    const base = w * d,
      walls = total - 2 * base,
      perimeter = 2 * (w + d),
      h = walls / perimeter;
    const volume = base * h;
    return solution(
      shellAnswer(h, volume),
      mark(
        `밑면과 윗면의 넓이는 각각 ${area(`${w}${times}${d}=${base}`)}이다. 따라서 네 옆면의 넓이를 합하면 ${area(`${total}-2${times}${base}=${walls}`)}이다.`,
        "윗면과 밑면 중 한 면의 넓이를 구했다.",
        "마주 보는 면을 한 장씩 골라 겉넓이 절반에서 밑면을 빼도 된다.",
        "밑면을 한 장만 뺐다.",
      ),
      mark(
        `네 옆면을 높이가 같도록 나란히 두면 가로가 밑면 둘레 ${cm(`(${w}+${d})${times}2=${perimeter}`)}인 직사각형이 된다. 그러므로 높이는 ${cm(`${walls}${div}${perimeter}=${h}`)}이다.`,
        "높이를 구할 때 밑면 둘레로 나누는 까닭을 설명했다.",
        "가로 방향과 세로 방향의 옆면 넓이를 나누어 생각해도 된다.",
        "옆면 넓이 합을 밑면 넓이로 나눴다.",
      ),
      mark(
        `부피는 밑면의 넓이에 높이를 곱한 ${cc(`${base}${times}${h}=${volume}`)}이다.`,
        "부피를 구하려고 밑면의 넓이와 높이를 곱했다.",
        "한 층에 들어가는 단위 부피의 개수에 층 수를 곱해도 된다.",
        "넓이 단위를 부피의 단위로 적었다.",
      ),
    );
  },
  check([w, d, total]) {
    const h = only(
      range(1, total).filter(
        (x) => w * d + w * d + w * x + w * x + d * x + d * x === total,
      ),
    );
    const volume = w * h * d;
    return proof(
      shellAnswer(h, volume),
      [area(`=${w * d}`).slice(1), area(`=${2 * (w * h + d * h)}`).slice(1)],
      cm(`=${h}`).slice(1),
      cc(`=${volume}`).slice(1),
    );
  },
});

function shellAnswer(h: number, volume: number) {
  return `높이 ${cm(h)}, 내부 부피 ${cc(volume)}`;
}

const crossed = family({
  key: "crossed-grooves",
  lesson: 2,
  title: "서로 가로지르는 두 홈을 낸 뒤의 부피",
  difficulty: "심화중",
  insight:
    "두 홈의 부피를 따로 뺄 때 교차 부분이 두 번 빠지므로 한 번 되돌린다.",
  prerequisites: ["e5-1-6-2-c4"],
  prompt: `윗면이 가로 ${cm("@")}, 세로 ${cm("@")}이고 높이가 ${cm("@")}인 직육면체 나무토막에 홈 두 줄을 팝니다. 한 줄은 가로 방향 양 끝까지 이어지고 폭은 ${cm("@")}입니다. 다른 줄은 세로 방향 양 끝까지 이어지고 폭은 ${cm("@")}입니다. 윗면에서 보면 두 홈은 서로 직각으로 가로지르는 직사각형 띠입니다. 두 홈 모두 윗면에서 깊이 ${cm("@")}까지 수직으로 같은 폭을 유지합니다. 남은 나무의 부피를 구하고 홈 두 줄을 따로 계산할 때 주의할 점을 설명하세요.`,
  editions: [
    [10, 8, 6, 2, 3, 2],
    [13, 9, 7, 3, 4, 3],
    [14, 11, 8, 4, 2, 3],
    [16, 12, 9, 3, 5, 4],
  ],
  explain([w, d, h, s, t, cut]) {
    const initial = w * d * h,
      first = w * s * cut,
      second = d * t * cut;
    const overlap = s * t * cut,
      removed = first + second - overlap;
    return solution(
      cc(initial - removed),
      mark(
        `두 홈은 윗면부터 깊이가 같다. 가로로 낸 홈의 부피는 ${cc(`${w}${times}${s}${times}${cut}=${first}`)}, 세로로 낸 홈의 부피는 ${cc(`${d}${times}${t}${times}${cut}=${second}`)}이다.`,
        "홈 하나를 직육면체로 보고 그 부피를 구했다.",
        "홈마다 윗면의 띠 넓이를 먼저 구한 뒤 깊이를 곱해도 된다.",
        "홈의 윗면 넓이를 구하고 깊이는 곱하지 않았다.",
      ),
      mark(
        `두 줄이 만나는 부분은 두 폭을 변으로 하는 직사각형이 같은 깊이까지 이어진 모양이다. 그 부피 ${cc(`${s}${times}${t}${times}${cut}=${overlap}`)}가 두 홈에 모두 들어 있다. 실제로 파낸 부피는 ${cc(`${first}+${second}-${overlap}=${removed}`)}이다.`,
        "만나는 부분이 두 번 포함됨을 설명하거나 그 부피를 구했다.",
        "한 줄 전체와 다른 줄에서 만나지 않는 두 부분을 더해도 된다.",
        "만나는 부분까지 두 번 깎인 것으로 계산했다.",
      ),
      mark(
        `처음 나무토막의 부피는 ${cc(`${w}${times}${d}${times}${h}=${initial}`)}이다. 깎인 부분을 빼면 남은 부피는 ${cc(`${initial}-${removed}=${initial - removed}`)}이다.`,
        "처음 부피를 구하고 깎인 부피를 빼려 했다.",
        "홈 아래쪽과 위에 남은 부분으로 나누어 더해도 된다.",
        "깎아 낸 부피를 남은 부피로 답했다.",
      ),
    );
  },
  check([w, d, h, s, t, cut]) {
    requireCondition(w > t && d > s && h > cut);
    const sum = w * d * (h - cut) + (w - t) * (d - s) * cut;
    return proof(
      cc(sum),
      [cc(`=${w * s * cut}`).slice(1), cc(`=${d * t * cut}`).slice(1)],
      cc(`=${s * t * cut}`).slice(1),
      cc(`=${sum}`).slice(1),
    );
  },
});

const steps = family({
  key: "three-step-widths",
  lesson: 2,
  title: "세 높이의 단에서 부피로 폭 되찾기",
  difficulty: "심화상",
  insight:
    "높이가 같다고 놓은 모형에 생기는 부족분과 더해지는 양을 짝지어 두 바깥 단의 폭 차를 구한다.",
  prerequisites: ["e5-1-2-1-c2", "e5-2-1-1-c3"],
  prompt: `깊이가 모두 ${cm("@")}인 직육면체 받침 세 개를 바닥에 나란히 놓습니다. 앞에서 볼 때 왼쪽, 가운데, 오른쪽 순으로 틈 없이 붙어 있고, 높이는 왼쪽이 ${cm("@")}, 가운데는 왼쪽보다 ${cm("@")} 높고 오른쪽은 가운데보다 같은 길이만큼 더 높습니다. 가로 폭을 더하면 ${cm("@")}이고 세 받침의 전체 부피는 ${cc("@")}입니다. 세 폭을 센티미터로 나타내면 각각 자연수입니다. 왼쪽 폭은 ${cm("@")} 이상 ${cm("@")} 이하이고 가운데 폭을 나타내는 수는 ${m("@")}의 배수입니다. 왼쪽, 가운데, 오른쪽의 폭을 구하고 다른 경우가 없는 까닭을 설명하세요.`,
  editions: [
    [4, 3, 2, 18, 384, 2, 5, 3],
    [5, 3, 3, 22, 720, 3, 6, 5],
    [6, 5, 2, 24, 1032, 4, 7, 7],
    [7, 5, 3, 26, 1561, 3, 6, 11],
  ],
  explain([d, h, jump, w, total, lo, hi, multiple]) {
    const mid = h + jump;
    const flat = d * w * mid;
    const perWidth = jump * d;
    const difference = (total - flat) / perWidth;
    const rows = range(lo, hi).map((left) => [
      left,
      w - 2 * left - difference,
      left + difference,
    ]);
    const [left, center, right] = only(
      rows.filter(([, c]) => c > 0 && c % multiple === 0),
    );
    return solution(
      stepAnswer(left, center, right),
      mark(
        `세 받침이 모두 가운데 높이 ${cm(mid)}라고 생각하면 부피가 ${cc(`${d}${times}${w}${times}${mid}=${flat}`)}이다. 실제로는 왼쪽이 그보다 ${cm(jump)} 낮고 오른쪽은 같은 길이만큼 높으므로 실제 부피가 ${cc(`${total}-${flat}=${total - flat}`)} 더 크다.`,
        "가운데 높이로 맞췄을 때의 부피를 구했다.",
        "앞면에서 높이 차만큼의 띠를 비교해도 된다.",
        "가운데 높이 대신 가장 높은 단의 높이를 썼다.",
      ),
      mark(
        `낮아진 부분과 높아진 부분은 깊이와 높이 차가 같다. 폭 ${cm(1)}마다 부피가 ${cc(`${d}${times}${jump}=${perWidth}`)}씩 달라지므로 남은 차는 오른쪽 폭이 왼쪽보다 ${cm(`${total - flat}${div}${perWidth}=${difference}`)} 더 넓다는 뜻이다.`,
        "폭이 일 센티미터 달라질 때의 부피를 구했다.",
        "전체를 깊이로 나누어 앞면 넓이의 차부터 구해도 된다.",
        "부피 차를 폭의 차로 그대로 적었다.",
      ),
      mark(
        `왼쪽 폭을 허용 범위에서 작은 것부터 대입하고, 오른쪽 폭과 전체 폭에서 남은 가운데 폭을 구하면 센티미터 단위로 ${rows.map((triple) => m(`(${triple.join(",")})`)).join(", ")}이다. 가운데 폭이 ${m(multiple)}의 배수인 것은 ${cm(center)}뿐이다. 이때 부피는 ${cc(`${d}${times}(${left}${times}${h}+${center}${times}${mid}+${right}${times}${h + 2 * jump})=${total}`)}로 기록과 일치한다.`,
        "가능한 폭 한 쌍에서 가운데 폭을 구하거나 배수 조건을 적용했다.",
        "가운데 폭을 정해진 수의 배수로 차례로 놓고 나머지 두 폭을 찾아도 된다.",
        "가로 폭의 합만 맞추고 가운데 폭의 배수 조건을 확인하지 않았다.",
      ),
    );
  },
  check([d, h, jump, w, total, lo, hi, multiple]) {
    const candidates = range(lo, hi).flatMap((l) =>
      range(1, w - l - 1)
        .map((c) => [l, c, w - l - c])
        .filter(
          ([, c, r]) =>
            d * l * h + d * c * (h + jump) + d * r * (h + 2 * jump) === total,
        ),
    );
    requireCondition(candidates.length > 1);
    const [l, c, r] = only(candidates.filter(([, c]) => c % multiple === 0));
    const flat = d * w * (h + jump);
    return proof(
      stepAnswer(l, c, r),
      [cc(`=${flat}`).slice(1), cc(`=${total - flat}`).slice(1)],
      cm(`=${r - l}`).slice(1),
      [m(`(${l},${c},${r})`), cc(`=${total}`).slice(1)],
    );
  },
});

function stepAnswer(left: number, center: number, right: number) {
  return `왼쪽 ${cm(left)}, 가운데 ${cm(center)}, 오른쪽 ${cm(right)}`;
}

export const volumeFamilies = [layered, shell, crossed, steps];
