import {
  classification,
  degree,
  degrees,
  degreeUnit,
  division,
  family,
  joinAngles,
  num,
  only,
  proof,
  range,
  requireCondition,
  solution,
  tex,
} from "./shared";

const eq = num;
const two = (a: number, b: number) => `${degrees([a, b])}`;
const span = (lo: number, hi: number) => `${degree(lo)}부터 ${degree(hi)}까지`;

export const triangleFamilies = [
  family(5, {
    key: "copied-corner-multiples",
    difficulty: "심화하",
    title: "크기가 몇 배인 두 꼭짓점",
    insight:
      "알려진 각을 떼어 낸 각도에 같은 작은 각이 모두 몇 몫 들어가는지 세어 두 각을 복원한다.",
    prerequisites: [division, classification],
    prompt: tex`삼각형에서 가 각의 크기는 $@^\circ$이다. 나 각의 크기는 다 각의 $@$배이다. 다 각과 나 각의 크기를 이 순서로 구하고, 세 각 중 어떤 각이 가장 큰지 풀이를 쓰시오.`,
    editions: [
      [65, 4],
      [44, 3],
      [87, 2],
      [30, 5],
    ],
    explain([known, multiple]) {
      const left = 180 - known,
        small = left / (multiple + 1),
        large = small * multiple;
      const largest = known > large ? "가" : "나";
      return solution(
        `다 각 ${degree(small)}, 나 각 ${degree(large)}, 가장 큰 각 ${largest}`,
        [
          `삼각형의 세 각의 합은 $180^\\circ$이다. 가 각이 ${degree(known)}이므로 나 각과 다 각의 합은 ${eq(tex`180^\circ-${known}^\circ=${left}^\circ`)}이다.`,
          "전체 각도에서 알려진 각을 빼었다.",
          "가 각을 먼저 한 줄로 그려 곧게 펴지는 나머지를 찾아도 된다.",
          "두 미지의 각을 합쳐서 가 각과 같다고 보았다.",
        ],
        [
          `다 각을 한 몫으로 보면 나는 ${num(multiple)}몫이다. 두 각을 합친 ${degree(left)}는 ${num(multiple + 1)}몫이므로 다 각은 ${eq(tex`${left}^\circ\div${multiple + 1}=${small}^\circ`)}이다. 나 각은 ${eq(tex`${small}^\circ\times${multiple}=${large}^\circ`)}이다.`,
          "작은 각 하나까지 포함해서 전체 몫의 수를 정했다.",
          "다 각을 복사해 나 각을 채운다고 설명해도 된다.",
          "나 각의 몫 수로만 나누었다.",
        ],
        [
          `다 각은 나 각보다 작으므로 가장 큰 각은 가와 나 중 하나이다. ${degree(known)}와 ${degree(large)}를 비교하면 ${largest} 각이 가장 크다. 세 각의 합은 ${eq(tex`${known}^\circ+${small}^\circ+${large}^\circ=180^\circ`)}이다.`,
          "복원한 각과 처음 각을 대조하여 최댓값도 정했다.",
          "세 각을 모두 작은 것부터 나열해도 된다.",
          "배수가 있는 나 각이 언제나 삼각형에서 가장 크다고 했다.",
        ],
      );
    },
    check([known, multiple]) {
      const small = only(
          range(1, 179).filter((x) => known + x + multiple * x === 180),
        ),
        large = multiple * small;
      requireCondition(known !== large && multiple > 1);
      return proof(
        `다 각 ${degree(small)}, 나 각 ${degree(large)}, 가장 큰 각 ${known > large ? "가" : "나"}`,
        `=${180 - known}^\\circ`,
        [`=${small}^\\circ`, `=${large}^\\circ`],
        "가장 크다",
      );
    },
  }),
  family(5, {
    key: "minimum-corner-clearance",
    difficulty: "심화하",
    title: "두 모서리에 남겨 둘 최소 벌어짐",
    insight:
      "작아도 되는 한 각을 가능한 아래 끝에 놓으면 다른 각이 가장 커진다는 점을 삼각형의 각 합으로 확인한다.",
    prerequisites: [degreeUnit, classification],
    prompt: tex`삼각형 모양 주문판에서 한 각을 $@^\circ$로 고정했다. 남은 두 각은 모두 $@^\circ$보다 작을 수 없다. 남은 두 각 중 한 각의 최대 크기와 그때 다른 한 각의 크기를 구하고, 남은 두 각 중 직각이 나올 수 있는지도 설명하시오.`,
    editions: [
      [50, 35],
      [71, 24],
      [63, 27],
      [45, 48],
    ],
    explain([fixed, min]) {
      const budget = 180 - fixed,
        max = budget - min,
        can = min <= 90 && max >= 90;
      return solution(
        `최대 ${degree(max)}, 그때 다른 각 ${degree(min)}, 직각 ${can ? "가능" : "불가능"}`,
        [
          `삼각형의 전체 각은 $180^\\circ$이다. 고정한 ${degree(fixed)}를 빼면 남은 두 각에 쓸 수 있는 값은 ${eq(tex`180^\circ-${fixed}^\circ=${budget}^\circ`)}이다.`,
          "고정 각을 빼 남은 두 각의 합을 구했다.",
          "고정 각 다음부터 곧게 펴질 때까지의 각을 구해도 된다.",
          "고정 각만 고려하고 나머지 두 각이 합쳐지는 것을 빠뜨렸다.",
        ],
        [
          `한쪽을 가장 크게 하려면 다른 쪽을 허용되는 가장 작은 ${degree(min)}로 둔다. 최대는 ${eq(tex`${budget}^\circ-${min}^\circ=${max}^\circ`)}이다. 반대쪽이 이보다 작게 허용되지 않으므로 더 큰 각은 나오지 않는다.`,
          "다른 각을 가장 작게 두어 최대를 정했다.",
          "남은 두 각을 합이 같은 짝으로 써도 된다.",
          "주어진 최솟값을 최대 크기로 답했다.",
        ],
        [
          `직각을 하나 두면 다른 각은 ${eq(tex`${budget}^\circ-90^\circ=${budget - 90}^\circ`)}이다. 이 크기는 ${degree(min)}보다 ${can ? "작지 않아 두 각을 실제로 만들 수 있다" : "작아 최소 조건에 맞지 않는다"}. 따라서 남은 두 각 중 직각이 나오는 것은 ${can ? "가능하다" : "불가능하다"}.`,
          "직각의 짝이 되는 각이 최솟값을 만족하는지 보았다.",
          "직각이 남은 각의 허용 범위에 들어 있는지 확인해도 된다.",
          "직각의 짝이 되는 각을 고려하지 않았다.",
        ],
      );
    },
    check([fixed, min]) {
      const values = range(min, 179).filter((a) => 180 - fixed - a >= min);
      requireCondition(values.length > 0 && 180 - fixed > 90);
      const max = Math.max(...values);
      return proof(
        `최대 ${degree(max)}, 그때 다른 각 ${degree(180 - fixed - max)}, 직각 ${values.includes(90) ? "가능" : "불가능"}`,
        `=${180 - fixed}^\\circ`,
        `=${max}^\\circ`,
        `=${180 - fixed - 90}^\\circ`,
      );
    },
  }),
  family(5, {
    key: "shared-stamp-budget",
    difficulty: "심화중",
    title: "두 삼각형에 다시 찍은 모서리 각",
    insight:
      "두 삼각형의 전체 각도에서 스탬프가 들어가지 않은 네 각의 합을 빼고 남은 공통 각의 두 몫을 분리한다.",
    prerequisites: [degreeUnit, division],
    prompt: tex`가, 나 삼각형의 꼭짓점 하나씩에 같은 각 모양 스탬프를 찍었다. 스탬프의 두 변은 해당 삼각형의 두 변과 정확히 같은 방향을 가리킨다. 스탬프를 찍지 않은 각 네 개의 합은 $@^\circ$이다. 스탬프를 찍지 않은 각 중 가에서는 한 각이 $@^\circ$, 나에서는 한 각이 $@^\circ$이다. 스탬프의 각과 가, 나의 남은 각을 차례로 구하시오.`,
    editions: [
      [248, 48, 74],
      [230, 63, 42],
      [274, 53, 61],
      [206, 49, 71],
    ],
    explain([plain, p, q]) {
      const stamped = 360 - plain,
        s = stamped / 2,
        balance = 180 - s,
        a = balance - p,
        b = balance - q;
      return solution(
        `스탬프 ${degree(s)}, 가의 남은 각 ${degree(a)}, 나의 남은 각 ${degree(b)}`,
        [
          "삼각형 한 장의 세 각의 합은 $180^\\circ$이다. 두 장의 모든 각을 합하면 $180^\\circ+180^\\circ=360^\\circ$이다.",
          "두 삼각형의 각도를 함께 합했다.",
          "두 삼각형을 따로 적고 각 합을 두 번 사용해도 된다.",
          "두 장의 합도 한 삼각형과 같다고 했다.",
        ],
        [
          `스탬프를 찍지 않은 네 각을 제외하면 스탬프를 찍은 각 두 개만 남는다. 그 합은 ${eq(tex`360^\circ-${plain}^\circ=${stamped}^\circ`)}이고 같은 크기 두 개이므로 스탬프 각은 ${eq(tex`${stamped}^\circ\div2=${s}^\circ`)}이다.`,
          "네 각을 제거한 뒤 스탬프가 두 번 들어 있음을 반영했다.",
          "공통 각을 두 꼭짓점에 하나씩 표시해도 된다.",
          "나머지 전체를 스탬프 하나의 각이라고 했다.",
        ],
        [
          `각 삼각형에서 스탬프 각을 뺀 두 각의 합은 ${eq(tex`180^\circ-${s}^\circ=${balance}^\circ`)}이다. 따라서 가는 ${eq(tex`${balance}^\circ-${p}^\circ=${a}^\circ`)}, 나는 ${eq(tex`${balance}^\circ-${q}^\circ=${b}^\circ`)}가 남는다. 이 두 각과 앞서 알려진 두 각을 합치면 ${degree(plain)}와 같다.`,
          "두 삼각형의 각 합을 따로 사용해 각각의 마지막 각을 복원했다.",
          "구한 각을 각 삼각형에 다시 더해도 된다.",
          "가의 알려진 각을 나에서도 뺐다.",
        ],
      );
    },
    check([plain, p, q]) {
      const s = only(
        range(1, 179).filter(
          (x) =>
            p + q + (180 - x - p) + (180 - x - q) === plain &&
            180 - x - p > 0 &&
            180 - x - q > 0,
        ),
      );
      const a = 180 - s - p,
        b = 180 - s - q;
      return proof(
        `스탬프 ${degree(s)}, 가의 남은 각 ${degree(a)}, 나의 남은 각 ${degree(b)}`,
        "360^\\circ",
        `=${s}^\\circ`,
        [`=${a}^\\circ`, `=${b}^\\circ`],
      );
    },
  }),
  family(5, {
    key: "overlapping-corner-sums",
    difficulty: "심화중",
    title: "한 꼭짓점이 두 영수증에 찍힌 삼각형",
    insight:
      "두 합 기록을 합치면 공통 꼭짓점만 두 번 들어 있다는 점에서 삼각형의 각을 복원하고 비교한다.",
    prerequisites: [degreeUnit, joinAngles],
    prompt: tex`삼각형의 세 각을 가, 나, 다라고 한다. 기록지 하나에는 가와 나의 각도 합이 $@^\circ$, 다른 기록지에는 나와 다의 각도 합이 $@^\circ$라고 적혀 있다. 각 가, 나, 다의 크기를 차례로 구하고, 가장 큰 각이 어느 기록에 들어 있는지 설명하시오.`,
    editions: [
      [109, 118],
      [126, 112],
      [137, 141],
      [97, 125],
    ],
    explain([ab, bc]) {
      const b = ab + bc - 180,
        a = ab - b,
        c = bc - b;
      const biggest = Math.max(a, b, c);
      const record =
        biggest === b
          ? "두 기록 모두"
          : biggest === a
            ? "가와 나의 기록"
            : "나와 다의 기록";
      return solution(
        `가·나·다 ${degrees([a, b, c])}, 가장 큰 각은 ${record}`,
        [
          `삼각형의 세 각의 합은 $180^\\circ$이다. 두 기록을 더하면 ${eq(tex`${ab}^\circ+${bc}^\circ=${ab + bc}^\circ`)}이고, 이 합에는 가와 다가 한 번씩, 나가 두 번 들어 있다.`,
          "공통인 나 각이 두 번 들어 있다는 점을 찾았다.",
          "맞닿지 않은 기록 속 각을 이름별로 표시해도 된다.",
          "기록 두 개 속의 모든 각이 서로 다르다고 보았다.",
        ],
        [
          `삼각형 세 각을 한 번씩 덜어 내면 나 하나만 남으므로 나는 ${eq(tex`${ab + bc}^\circ-180^\circ=${b}^\circ`)}이다. 가는 ${eq(tex`${ab}^\circ-${b}^\circ=${a}^\circ`)}, 다는 ${eq(tex`${bc}^\circ-${b}^\circ=${c}^\circ`)}이다.`,
          "공통 각과 두 기록의 나머지를 모두 계산했다.",
          "삼각형 합에서 한 기록을 빼 나머지 각부터 구해도 된다.",
          "각 기록에서 서로 다른 기준값을 뺐다.",
        ],
        [
          `세 값 ${degrees([a, b, c])} 중 가장 큰 각은 ${degree(biggest)}이다. 이 각은 ${record}에 들어 있다. 각 세 개의 합과 두 기록의 합이 모두 맞는다.`,
          "최댓값의 꼭짓점이 등장한 기록을 찾아냈다.",
          "가장 큰 각의 이름을 각 기록과 대조해도 된다.",
          "숫자가 더 큰 기록에만 가장 큰 각이 있다고 단정했다.",
        ],
      );
    },
    check([ab, bc]) {
      const a = 180 - bc,
        c = 180 - ab,
        b = 180 - a - c;
      requireCondition(Math.min(a, b, c) > 0);
      const biggest = only([a, b, c].filter((x) => x === Math.max(a, b, c)));
      return proof(
        `가·나·다 ${degrees([a, b, c])}, 가장 큰 각은 ${biggest === b ? "두 기록 모두" : biggest === a ? "가와 나의 기록" : "나와 다의 기록"}`,
        "나가 두 번",
        [`=${a}^\\circ`, `=${b}^\\circ`, `=${c}^\\circ`],
        degree(biggest),
      );
    },
  }),
  family(5, {
    key: "triangular-divider-window",
    difficulty: "심화상",
    title: "삼각형 칸막이를 그을 수 있는 범위",
    insight:
      "한 삼각형의 각 합과 일직선의 각을 차례로 사용해 움직이는 꼭짓점에서 서로 다른 두 조건이 요구하는 경계를 구한다.",
    prerequisites: [classification, joinAngles, "e3-1-2-1-c1"],
    prompt: tex`삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{ABC}$는 $@^\circ$, $\angle\mathrm{ACB}$는 $@^\circ$이다. 선분 $\overline{\mathrm{BC}}$의 양 끝이 아닌 곳에 점 $\mathrm{D}$를 찍고 선분 $\overline{\mathrm{AD}}$를 그었다. $\angle\mathrm{BAD}$는 자연수 도이다. $\angle\mathrm{ADB}$는 둔각이고 $\angle\mathrm{DAC}$는 $\angle\mathrm{ADC}$보다 크지 않아야 한다. 가능한 $\angle\mathrm{BAD}$의 범위를 구하시오.`,
    editions: [
      [54, 67],
      [47, 55],
      [48, 51],
      [65, 38],
    ],
    explain([b, c]) {
      const a = 180 - b - c;
      const lo = Math.ceil((a - b) / 2),
        max = 90 - b - 1;
      return solution(
        span(lo, max),
        [
          `삼각형 $\\mathrm{ABC}$의 세 각 합이 $180^\\circ$이므로 $\\angle\\mathrm{BAC}$는 ${eq(tex`180^\circ-${b}^\circ-${c}^\circ=${a}^\circ`)}이다. 선분 $\\overline{\\mathrm{AD}}$가 그 각을 두 부분으로 가른다.`,
          "전체에서 알려진 두 꼭짓점의 각을 빼서 나뉠 각을 구했다.",
          "삼각형의 꼭짓점 각을 반원에 모아서 바깥 각을 찾아도 된다.",
          "점의 위치를 좌우 한가운데라고 가정했다.",
        ],
        [
          `삼각형 $\\mathrm{ABD}$에서 점 $\\mathrm{D}$의 각이 둔각이면 나머지 두 각의 합은 $90^\\circ$보다 작다. 점 $\\mathrm{B}$의 각이 ${degree(b)}이므로 $\\angle\\mathrm{BAD}$는 ${eq(tex`90^\circ-${b}^\circ=${max + 1}^\circ`)}보다 작아야 한다. 자연수 도에서는 ${degree(max)}가 마지막이다.`,
          "둔각의 경계에서 다른 두 각의 합의 윗값을 찾았다.",
          "직각이 되는 위치를 먼저 구하고 거기 미만만 남겨도 된다.",
          "직각이 되는 경계까지 넣었다.",
        ],
        [
          `점 $\\mathrm{D}$에서 두 각은 일직선을 이루므로 $\\angle\\mathrm{ADC}$는 $\\angle\\mathrm{BAD}$에 ${degree(b)}를 더한 값이다. $\\angle\\mathrm{DAC}$는 전체 ${degree(a)}에서 $\\angle\\mathrm{BAD}$를 뺀 크기이다. 앞의 두 값을 비교하면 $\\angle\\mathrm{BAD}$를 두 번 모은 값이 ${eq(tex`${a}^\circ-${b}^\circ=${a - b}^\circ`)}보다 작지 않아야 한다. 따라서 가장 작은 자연수 도는 ${degree(lo)}이다. ${span(lo, max)}는 모두 전체 ${degree(a)} 안에 있어 해당 방향으로 그은 선이 선분 $\\overline{\\mathrm{BC}}$ 안에서 만나며, 두 조건을 다 만족한다.`,
          "일직선의 조건으로 두 번째 삼각형의 각을 표현하고 아래 끝을 구했다.",
          "가능한 자연수 도마다 왼쪽과 오른쪽 삼각형의 각을 구해도 된다.",
          "왼쪽 삼각형의 조건만 적용했다.",
        ],
      );
    },
    check([b, c]) {
      const a = 180 - b - c;
      const fits = range(1, a - 1).filter((x) => {
        const left = 180 - b - x;
        const angleAtA = a - x;
        const right = 180 - c - angleAtA;
        return left > 90 && right >= angleAtA;
      });
      requireCondition(
        fits.length > 0 && fits.length === fits[fits.length - 1] - fits[0] + 1,
      );
      return proof(
        span(fits[0], fits[fits.length - 1]),
        `=${a}^\\circ`,
        degree(fits[fits.length - 1]),
        [degree(fits[0]), span(fits[0], fits[fits.length - 1])],
      );
    },
  }),
  family(5, {
    key: "balanced-permitted-corners",
    difficulty: "심화상",
    title: "가장 큰 꼭짓점이 낮은 삼각형 설계",
    insight:
      "남은 두 각의 합을 복원한 뒤 지정 각 후보를 대입하여 최소 조건을 통과하는 설계만 최댓값으로 비교한다.",
    prerequisites: [degreeUnit, classification],
    prompt: tex`삼각형의 가 각은 $@^\circ$로 고정했다. 나 각은 $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$ 중 하나여야 하고, 다 각은 $@^\circ$보다 작지 않아야 한다. 세 각 중 가장 큰 각을 가능한 한 작게 만들려 한다. 그때의 가장 큰 각과 가능한 나·다의 각도 짝을 모두 구하시오.`,
    editions: [
      [52, 44, 60, 68, 75, 61],
      [61, 33, 51, 68, 78, 51],
      [48, 59, 68, 72, 81, 59],
      [56, 42, 49, 75, 80, 50],
    ],
    explain([a, w, x, y, z, floor]) {
      const budget = 180 - a;
      const cases = [w, x, y, z].map((b) => ({
        b,
        c: budget - b,
        peak: Math.max(a, b, budget - b),
      }));
      const fits = cases.filter((r) => r.c >= floor);
      const min = Math.min(...fits.map((r) => r.peak));
      const pairs = fits
        .filter((r) => r.peak === min)
        .map(({ b, c }) => `(${two(b, c)})`)
        .join(", ");
      return solution(
        `가장 큰 각 ${degree(min)}, 나·다 ${pairs}`,
        [
          `삼각형의 각 합 $180^\\circ$에서 가 각 ${degree(a)}를 빼면 나와 다에 남는 합은 ${eq(tex`180^\circ-${a}^\circ=${budget}^\circ`)}이다. 나 각을 고르면 둘의 합에서 빼서 다 각이 한 가지로 정해진다.`,
          "고정한 각을 빼고 후보 하나마다 다른 값이 정해짐을 설명했다.",
          "나와 다의 각을 맞붙여 남는 각과 대조해도 된다.",
          "나와 다의 각을 서로 상관없는 값으로 결정했다.",
        ],
        [
          `${cases.map(({ b, c, peak }) => `나가 ${degree(b)}이면 다는 ${degree(c)}이고 ${c < floor ? `아래 기준 ${degree(floor)}보다 작아 제외한다` : `아래 기준을 지키며 가까지 포함한 가장 큰 각은 ${degree(peak)}이다`}`).join(". ")}.`,
          "나 각 후보마다 다를 도출하여 아래 기준을 점검했다.",
          "나와 다의 짝을 모두 표로 쓰고 작은 값을 표시해도 된다.",
          "다 각의 아래 기준에 맞지 않는 짝을 남겨 두었다.",
        ],
        [
          `가능한 설계에서 가장 큰 각만 모으면 ${degrees(fits.map((r) => r.peak))}이고 그중 최소는 ${degree(min)}이다. 그 최소가 나오는 짝은 ${pairs}이다. 나의 후보를 모두 대입했으므로 이 밖의 짝은 없다.`,
          "가능한 설계의 최댓값끼리 비교하고 동률도 빠짐없이 찾았다.",
          "서로 비슷한 각부터 확인하고 다른 조합도 같은지 확인해도 된다.",
          "나 각만 가장 작은 설계를 골랐다.",
        ],
      );
    },
    check([a, w, x, y, z, floor]) {
      const cases = range(floor, 179).flatMap((c) =>
        [w, x, y, z].filter((b) => a + b + c === 180).map((b) => [b, c]),
      );
      const best = range(1, 179).find(
        (k) => k >= a && cases.some((row) => row.every((v) => v <= k)),
      );
      requireCondition(best !== undefined);
      const pairs = cases
        .filter((row) => row.every((v) => v <= best))
        .sort((a, b) => a[0] - b[0])
        .map((row) => `(${degrees(row)})`)
        .join(", ");
      return proof(
        `가장 큰 각 ${degree(best)}, 나·다 ${pairs}`,
        `=${180 - a}^\\circ`,
        "아래 기준",
        [degree(best), pairs],
      );
    },
  }),
];
