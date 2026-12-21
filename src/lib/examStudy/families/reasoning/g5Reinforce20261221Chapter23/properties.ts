import {
  add,
  angle,
  cm,
  criterion as mark,
  deg,
  div,
  family,
  list,
  m,
  mul,
  names,
  result,
  side,
  sub,
} from "./shared";

const abc = names("ABC"),
  pqr = names("PQR");
const ab = side("AB"),
  bc = side("BC"),
  ca = side("CA");
const qr = side("QR"),
  rp = side("RP"),
  pq = side("PQ");
const mapping = `점 ${names("A")}, ${names("B")}, ${names("C")}는 각각 ${names("Q")}, ${names("R")}, ${names("P")}에 대응한다.`;

export const propertyFamilies = [
  family({
    key: "trace-two-routes",
    lesson: 2,
    difficulty: "심화하",
    title: "두 사본에 나눠 적은 테두리 기록 합치기",
    insight:
      "같은 두 꼭짓점을 잇는 서로 다른 둘레 경로를 한 도형으로 옮겨 합친다.",
    prerequisites: ["e5-1-6-1-c1"],
    prompt: `서로 합동인 사각형 ${names("ABCD")}와 ${names("PQRS")}에서 ${names("A")}, ${names("B")}, ${names("C")}, ${names("D")}는 차례로 ${names("Q")}, ${names("P")}, ${names("S")}, ${names("R")}에 대응한다. 각 사각형의 이름은 꼭짓점을 둘레를 따라 적은 것이다. 첫 사각형에서 ${names("A")}에서 ${names("B")}를 지나 ${names("C")}까지의 테두리 길이는 $@$ cm이다. 둘째 사각형에서 ${names("Q")}에서 ${names("R")}를 지나 ${names("S")}까지의 테두리 길이는 앞의 기록보다 $@$ cm 길다. ${side("AD")}의 길이가 $@$ cm일 때 둘째 사각형의 둘레와 ${side("RS")}의 길이를 설명하시오.`,
    editions: [
      [15, 5, 9],
      [18, 2, 8],
      [17, 7, 10],
      [22, 4, 14],
    ],
    explain([first, gap, ad]) {
      const second = first + gap;
      return result(
        `둘레 ${cm(first + second)}, ${side("RS")}는 ${cm(second - ad)}`,
        mark(
          `${side("AB")}와 ${side("BC")}는 둘째 사각형의 ${pq}와 ${side("PS")}에 대응한다. 대응변 길이가 같아 이 두 변의 합은 ${cm(first)}이다.`,
          "두 대응변 중 한 변만 정확히 옮겼다.",
          "대응점 네 쌍을 표에 적고 길이 기록을 둘째 도형에 표시한다.",
          "같은 자리의 꼭짓점을 순서만 보고 짝짓는다.",
        ),
        mark(
          `다른 두 변 ${side("QR")}와 ${side("RS")}의 합은 ${add(first, gap)}로 ${cm(second)}이다. 두 경로는 둘레를 한 번씩 나누어 지나므로 둘레는 ${add(first, second)}로 ${cm(first + second)}이다.`,
          "긴 경로의 길이는 계산했으나 두 경로를 둘레로 합치지 않았다.",
          "두 경로에 들어간 변 네 개를 표시해서 빠진 변과 반복된 변이 없음을 확인한다.",
          "길이가 다른 두 경로를 한쪽 길이의 두 배로 센다.",
        ),
        mark(
          `${side("AD")}에 대응하는 ${qr}는 ${cm(ad)}이다. 긴 경로에서 이 변을 빼면 ${side("RS")}는 ${sub(second, ad)}로 ${cm(second - ad)}이다.`,
          "대응변은 찾았으나 나머지 길이를 계산하지 않았다.",
          "긴 경로에서 끝쪽의 모르는 길이와 이미 아는 길이를 더해 기록과 맞춘다.",
          `짧은 경로에서 ${side("AD")}의 길이를 뺀다.`,
        ),
      );
    },
    solve([first, gap, ad]) {
      const rs = first + gap - ad;
      if (rs <= 0 || ad >= first + rs)
        throw Error("사각형을 만들 수 없습니다.");
      return `둘레 ${cm(2 * first + gap)}, ${side("RS")}는 ${cm(rs)}`;
    },
  }),
  family({
    key: "angle-mask",
    lesson: 2,
    difficulty: "심화하",
    title: "창에 가려진 두 사본의 대응각",
    insight:
      "한 사본에서 보이는 각에 가려진 부분을 되돌린 뒤 그 각을 다른 사본으로 옮겨 읽는다.",
    prerequisites: ["e4-1-2-1-c2", "e4-1-2-5-c1"],
    prompt: `삼각형 ${abc}와 ${pqr}는 서로 합동이다. ${mapping} ${angle("B")}의 꼭짓점과 두 변은 가림판을 대기 전에 표시해 두었다. 가림판의 한 모서리는 꼭짓점 ${names("B")}에 놓이고 두 변 사이의 각 중 한쪽 $@^\\circ$만 가린다. 가림판 밖으로 남은 ${angle("B")}의 부분은 $@^\\circ$이다. 복사본에서 ${angle("P")}가 $@^\\circ$일 때 복사본의 나머지 두 각을 설명하시오.`,
    editions: [
      [18, 36, 71],
      [25, 37, 69],
      [19, 28, 64],
      [28, 46, 57],
    ],
    explain([hidden, visible, p]) {
      const r = hidden + visible,
        q = 180 - r - p;
      return result(
        `${angle("Q")}는 ${deg(q)}, ${angle("R")}는 ${deg(r)}`,
        mark(
          `가림판이 각을 가린 부분과 보이는 부분으로 나누었다. 두 부분은 겹치지 않으므로 ${deg(hidden)}와 ${deg(visible)}을 합친다. 원래 ${angle("B")}는 ${add(hidden, visible)}이므로 ${deg(r)}이다.`,
          "두 부분을 합쳐야 함을 설명했다.",
          "보이는 각의 끝 변에서 가려진 각의 끝 변까지 연달아 돌아간 각도를 더한다.",
          "가려진 각의 크기를 보이는 각에서 뺀다.",
        ),
        mark(
          `점 ${names("B")}가 ${names("R")}와 포개지므로 대응각 ${angle("R")}는 ${deg(r)}이다.`,
          "대응점을 알았으나 각의 크기를 쓰지 않았다.",
          "두 삼각형을 점 표시대로 포개어 이미 복원한 각을 읽는다.",
          "이름을 가나다 순서처럼 맞추어 복사본의 두 번째 각으로 옮긴다.",
        ),
        mark(
          `${angle("P")}와 ${angle("R")}의 합은 ${add(p, r)}이므로 ${deg(p + r)}이다. 삼각형의 세 각은 합이 ${deg(180)}이므로 ${angle("Q")}는 ${sub(180, p + r)}로 ${deg(q)}이다.`,
          "두 각의 합을 구했으나 세 번째 각을 구하지 않았다.",
          "세 각이 평각을 이루도록 알고 있는 두 부분을 빼고 남은 각을 잰다.",
          "세 각의 합을 한 바퀴의 크기로 사용한다.",
        ),
      );
    },
    solve([h, v, p]) {
      const r = h + v,
        q = 180 - p - r;
      if (q <= 0 || Math.min(h, v, p) < 1)
        throw Error("세 각이 성립하지 않습니다.");
      return `${angle("Q")}는 ${deg(q)}, ${angle("R")}는 ${deg(r)}`;
    },
  }),
  family({
    key: "rounded-angle",
    lesson: 2,
    difficulty: "심화중",
    title: "두 사본에 남은 어림 각도 좁히기",
    insight:
      "대응각을 한 삼각형에 모으고 각도 합과 반올림 범위를 함께 적용한다.",
    prerequisites: ["e5-2-1-6-c1", "e4-1-2-5-c1"],
    prompt: `삼각형 ${abc}와 ${pqr}는 서로 합동이다. ${mapping} 모든 각의 크기는 도 단위의 자연수이다. 첫 도형의 ${angle("A")}를 반올림하여 십의 자리까지 나타내면 $@^\\circ$이고 ${angle("B")}는 정확히 $@^\\circ$이다. 둘째 도형의 ${angle("P")}는 $@^\\circ$ 이상 $@^\\circ$ 이하의 짝수라고 적혀 있다. 둘째 도형의 세 각의 크기를 설명하시오.`,
    editions: [
      [40, 68, 76, 88],
      [50, 63, 60, 65],
      [60, 66, 58, 64],
      [70, 53, 61, 78],
    ],
    explain([rounded, b, lo, hi]) {
      const first = rounded - 5,
        last = rounded + 4,
        sum = 180 - b;
      const low = Math.max(lo, sum - last),
        high = Math.min(hi, sum - first);
      const p = low + (low % 2),
        q = sum - p;
      return result(
        `${angle("P")}는 ${deg(p)}, ${angle("Q")}는 ${deg(q)}, ${angle("R")}는 ${deg(b)}`,
        mark(
          `${angle("A")}와 ${angle("Q")}가 대응한다. 십의 자리까지 반올림한 값이 ${deg(rounded)}이므로 ${angle("Q")}의 정확한 값은 자연수로 ${deg(first)} 이상 ${deg(last)} 이하이다.`,
          "어림값과 정확한 값이 다를 수 있음을 설명했으나 정확한 끝값을 쓰지 않았다.",
          "경계 양쪽의 수를 직접 반올림하여 처음과 마지막을 찾는다.",
          "반올림한 각도를 그대로 정확한 각도로 쓴다.",
        ),
        mark(
          `${angle("R")}는 ${angle("B")}에 대응하여 ${deg(b)}이다. 다른 두 각의 합은 ${sub(180, b)}이므로 ${deg(sum)}이다. ${angle("Q")}가 가장 클 때 ${angle("P")}는 ${sub(sum, last)}로 가장 작고, ${angle("Q")}가 가장 작을 때는 ${sub(sum, first)}로 가장 크다. 따라서 ${angle("P")}의 후보 범위는 ${deg(sum - last)} 이상 ${deg(sum - first)} 이하이다.`,
          "두 각의 합은 구했으나 가능한 범위를 옮기지 않았다.",
          `다른 두 각의 합에서 가능한 ${angle("Q")}를 하나씩 빼고, 그때마다 나오는 ${angle("P")}를 표에 적는다.`,
          "두 각의 합을 구할 때 대응각과 원래 각을 두 번 뺀다.",
        ),
        mark(
          `두 범위에 모두 들어가려면 ${angle("P")}는 ${deg(low)} 이상 ${deg(high)} 이하이다. 이 사이의 짝수 각은 ${deg(p)}뿐이고 ${angle("Q")}는 ${sub(sum, p)}로 ${deg(q)}이다.`,
          "두 범위의 공통 부분은 찾았으나 짝수 조건을 빠뜨렸다.",
          "적힌 짝수들을 먼저 쓰고 각에 대응하는 반올림 결과를 대조한다.",
          "한쪽 기록에만 맞는 짝수 값도 답에 포함한다.",
        ),
      );
    },
    solve([rounded, b, lo, hi]) {
      const hits = [];
      for (let p = lo; p <= hi; p++) {
        const q = 180 - b - p;
        if (
          p > 0 &&
          q > 0 &&
          p % 2 === 0 &&
          Math.round(q / 10) * 10 === rounded
        )
          hits.push([p, q]);
      }
      if (hits.length !== 1) throw Error("각도 후보가 하나여야 합니다.");
      const [[p, q]] = hits;
      return `${angle("P")}는 ${deg(p)}, ${angle("Q")}는 ${deg(q)}, ${angle("R")}는 ${deg(b)}`;
    },
  }),
  family({
    key: "copied-cord-orders",
    lesson: 2,
    difficulty: "심화중",
    title: "서로 다른 주문 두 건에서 읽는 변의 길이",
    insight: "복사본의 변 이름을 원본에 대응시켜 두 주문의 공통 묶음을 없앤다.",
    prerequisites: ["e5-1-1-1-c1", "e5-1-1-2-c3"],
    prompt: `삼각형 판 ${abc}와 복사본 ${pqr}는 합동이다. ${mapping} 첫 주문에서는 ${ab} 길이 끈 $@$개와 ${rp} 길이 끈 $@$개를 잘라 전체가 $@$ cm였다. 두 번째 주문에서는 ${qr} 길이 끈 $@$개와 ${ca} 길이 끈 $@$개를 잘라 전체가 $@$ cm였다. 두 변의 길이를 각각 설명하시오.`,
    editions: [
      [2, 2, 34, 2, 5, 61],
      [3, 4, 74, 5, 4, 94],
      [3, 1, 38, 3, 5, 70],
      [2, 3, 52, 5, 3, 76],
    ],
    explain([a, c, t, b, d, u]) {
      const same = a === b,
        extra = (u - t) / (same ? d - c : b - a);
      const abLen = same ? (t - c * extra) / a : extra,
        caLen = same ? extra : (t - a * extra) / c;
      return result(
        `${ab}는 ${cm(abLen)}, ${ca}는 ${cm(caLen)}`,
        mark(
          `${ab}는 ${qr}에, ${ca}는 ${rp}에 대응한다. 그러므로 ${ab} 길이와 ${ca} 길이로 통일해 세면 첫 주문은 각각 ${m(a)}개와 ${m(c)}개, 둘째 주문은 각각 ${m(b)}개와 ${m(d)}개이다.`,
          "끈 종류 중 하나만 같은 길이로 묶었다.",
          "복사본의 각 변 표시를 대응하는 원본 변 표시로 바꿔 두 주문을 표에 쓴다.",
          "표시 이름이 다르다는 이유로 끈을 모두 다른 길이로 본다.",
        ),
        mark(
          `두 주문에서 ${same ? ab : ca} 길이 끈은 수가 같다. 둘째 주문에서 더 긴 ${sub(u, t)} cm는 ${same ? ca : ab} 길이 끈 ${sub(same ? d : b, same ? c : a)}개의 길이이다. 따라서 그 끈 한 개는 ${div(u - t, same ? d - c : b - a)}로 ${cm(extra)}이다.`,
          "전체 길이 차이를 구했으나 어느 종류가 몇 개 더 있는지 설명하지 않았다.",
          "첫 주문과 똑같이 잘라 보고 둘째 주문에서 더 필요한 끈만 따로 잰다.",
          "총길이의 차를 두 주문에 공통으로 있는 끈의 수로 나눈다.",
        ),
        mark(
          `첫 주문에서 방금 구한 종류의 길이는 ${mul(extra, same ? c : a)} cm이다. 이를 빼면 ${sub(t, extra * (same ? c : a))} cm가 다른 종류 ${m(same ? a : c)}개의 길이이므로 한 개는 ${div(t - extra * (same ? c : a), same ? a : c)}이다.`,
          "한 종류의 한 개 길이만 구했다.",
          "구한 길이를 첫 주문의 전체 합에 넣어 남은 같은 길이들의 개수를 센다.",
          "개수만 빼고 이미 구한 끈들의 길이를 총길이에서 빼지 않는다.",
        ),
      );
    },
    solve([a, c, t, b, d, u]) {
      const x = (t * d - u * c) / (a * d - b * c),
        y = (a * u - b * t) / (a * d - b * c);
      if (![x, y].every((n) => Number.isInteger(n) && n > 0))
        throw Error("두 변의 길이가 정해지지 않습니다.");
      return `${ab}는 ${cm(x)}, ${ca}는 ${cm(y)}`;
    },
  }),
  family({
    key: "trapezoid-audit",
    lesson: 2,
    difficulty: "심화상",
    title: "뒤집혀 적힌 사다리꼴의 길이 오류 감사",
    insight:
      "두 직각을 이용해 포개는 방향을 두 가지로 줄이고, 서로 다른 변의 불일치 개수로 방향과 정정값을 정한다.",
    prerequisites: ["e4-2-4-1-c1", "e4-2-4-4-c1"],
    prompt: `합동인 사다리꼴 ${names("ABCD")}와 ${names("PQRS")}의 꼭짓점은 각각 둘레를 따라 적었다. 직각인 꼭짓점은 첫 도형에서 ${names("A")}와 ${names("B")}, 둘째 도형에서 ${names("P")}와 ${names("Q")}뿐이다. 첫 도형에서 ${ab}, ${bc}, ${side("CD")}, ${side("DA")}의 정확한 길이는 순서대로 $@, @, @, @$ cm이다. 둘째 도형에서 ${pq}, ${qr}, ${side("RS")}, ${side("SP")}의 길이를 순서대로 $@, @, @, @$ cm로 적었으나 네 기록 중 정확히 하나가 틀렸다. ${names("A")}의 대응점과 틀린 변의 이름 및 정확한 길이를 설명하시오.`,
    editions: [
      [4, 11, 5, 8, 4, 10, 5, 8],
      [8, 20, 10, 14, 8, 14, 10, 19],
      [12, 29, 15, 20, 12, 29, 15, 22],
      [16, 37, 20, 25, 16, 27, 20, 37],
    ],
    explain([a, b, c, d, p, q, r, s]) {
      const direct = [a, b, c, d],
        reverse = [a, d, c, b],
        seen = [p, q, r, s],
        edges = [pq, qr, side("RS"), side("SP")];
      const errors = (row: number[]) =>
        row.flatMap((x, k) => (x === seen[k] ? [] : [k]));
      const e = errors(direct),
        f = errors(reverse),
        forward = e.length === 1;
      const k = (forward ? e : f)[0],
        value = (forward ? direct : reverse)[k],
        pt = names(forward ? "P" : "Q");
      const by = (row: number[], misses: number[]) =>
        `${list(row)} cm이며 ${misses.map((i) => edges[i]).join(", ")}에서 ${m(misses.length)}곳이 다르다`;
      return result(
        `${names("A")}의 대응점은 ${pt}, ${edges[k]}는 ${cm(value)}`,
        mark(
          `직각은 직각에 대응하므로 ${names("A")}의 짝은 ${names("P")} 또는 ${names("Q")}이다. ${names("B")}는 남은 직각에 대응한다. 둘레를 따라 남은 두 점도 정해져 ${names("ABCD")}에 대응하는 순서는 ${names("PQRS")} 또는 ${names("QPSR")}이다.`,
          "두 직각으로 첫 꼭짓점의 후보는 좁혔으나 전체 순서를 쓰지 않았다.",
          "직각에 해당하는 변을 먼저 포갠 다음 둘레의 두 진행 방향을 그려 본다.",
          "직각이 아닌 점도 직각 꼭짓점과 포개질 수 있다고 생각한다.",
        ),
        mark(
          `대응변의 길이는 같아야 한다. ${names("A")}가 ${names("P")}이면 둘째 도형의 변 길이는 순서대로 ${by(direct, e)}. ${names("A")}가 ${names("Q")}이면 ${by(reverse, f)}.`,
          "두 방향 가운데 하나에서만 변 기록을 확인했다.",
          "두 순서 각각에서 변 이름과 대응 길이를 두 줄의 표로 적어 비교한다.",
          "처음 어긋난 기록만 고쳐 보고 나머지 기록을 읽지 않는다.",
        ),
        mark(
          `틀린 곳이 하나뿐인 순서를 택해야 하므로 ${names("A")}는 ${pt}에 대응한다. ${edges[k]}의 기록 ${cm(seen[k])}을 대응변과 같은 ${cm(value)}로 고치면 나머지 세 기록도 맞는다.`,
          "맞는 방향을 고른 뒤 정확한 길이를 적지 않았다.",
          "고친 기록을 넣고 네 대응변이 모두 같은 순서만 남김을 확인한다.",
          "두 기록이 바뀌어야 하는 후보도 남겨 둔다.",
        ),
      );
    },
    solve([a, b, c, d, p, q, r, s]) {
      const given = [p, q, r, s],
        candidates = [
          [a, b, c, d],
          [a, d, c, b],
        ];
      const hits = candidates.flatMap((row, i) => {
        const mismatch = row
          .map((n, j) => (n === given[j] ? -1 : j))
          .filter((n) => n >= 0);
        return mismatch.length === 1
          ? [{ i, j: mismatch[0], value: row[mismatch[0]] }]
          : [];
      });
      if (hits.length !== 1) throw Error("기록 정정이 하나여야 합니다.");
      const [{ i, j, value }] = hits;
      return `${names("A")}의 대응점은 ${names(i ? "Q" : "P")}, ${[pq, qr, side("RS"), side("SP")][j]}는 ${cm(value)}`;
    },
  }),
  family({
    key: "mixed-edge-envelopes",
    lesson: 2,
    difficulty: "심화상",
    title: "같은 대응변끼리 만나지 않는 세 봉투",
    insight:
      "복사본의 변을 대응시켜 금지 짝을 지우고, 남은 배치에서 길이 상한을 비교한다.",
    prerequisites: ["e5-2-1-1-c2"],
    prompt: `삼각형 판 ${abc}와 ${pqr}는 합동이다. ${mapping} ${ab}, ${bc}, ${ca}의 길이는 차례로 $@, @, @$ cm이다. 두 판에서 각각 세 변의 길이만큼 색이 다른 직선 띠를 한 개씩 만들었다. 봉투 세 개에 첫 판의 띠와 둘째 판의 띠를 하나씩 넣는다. 같은 대응변의 띠끼리는 한 봉투에 넣을 수 없으며, 봉투 안에서 두 띠는 끝을 이어 곧게 놓는다. 한 봉투는 길이 $@$ cm인 것만 있고, 나머지 두 봉투는 길이가 같은 제품으로 사야 한다. 고정된 봉투에도 반드시 두 띠를 넣을 때, 새로 살 봉투의 최소 길이와 고정된 봉투에 들어갈 수 있는 모든 변의 쌍을 설명하시오.`,
    editions: [
      [5, 8, 10, 13],
      [6, 9, 13, 22],
      [7, 11, 15, 26],
      [9, 13, 17, 22],
    ],
    explain([a, b, c, cap]) {
      const lengths = [a + b, b + c, a + c];
      const fixed = Math.max(...lengths.filter((x) => x <= cap));
      const actual = lengths.indexOf(fixed);
      const labels = [
        `${ab}와 ${rp} 또는 ${bc}와 ${qr}`,
        `${bc}와 ${pq} 또는 ${ca}와 ${rp}`,
        `${ab}와 ${pq} 또는 ${ca}와 ${qr}`,
      ];
      const least = Math.max(...lengths.filter((_, i) => i !== actual));
      return result(
        `${cm(least)}, ${labels[actual]}`,
        mark(
          `둘째 판의 ${qr}, ${rp}, ${pq}는 각각 첫 판의 ${ab}, ${bc}, ${ca}에 대응한다. 따라서 그 길이는 차례로 ${list([a, b, c])} cm이다. 대응하는 두 띠를 한 봉투에 넣을 수 없다.`,
          "둘째 판의 길이 가운데 두 개까지 옮겼다.",
          "둘째 판 변의 양 끝에 첫 판의 대응점을 표시한다.",
          "길이를 새로 재어야만 둘째 판의 띠를 비교할 수 있다고 생각한다.",
        ),
        mark(
          `첫 판의 ${ab}는 ${rp} 또는 ${pq}와 짝이 된다. ${rp}를 쓰면 ${ca}는 ${qr}, ${bc}는 ${pq}와 짝이 된다. ${pq}를 쓰면 ${bc}는 ${qr}, ${ca}는 ${rp}와 짝이 된다. 어느 경우든 필요한 길이는 ${add(a, b)}, ${add(b, c)}, ${add(a, c)}로 세 가지가 같다.`,
          "가능한 짝짓기를 한 가지로만 제한했다.",
          "첫 판의 세 띠와 둘째 판의 세 띠를 행과 열에 놓고 대응 칸을 지운 뒤 서로 다른 열을 고른다.",
          "처음 띠의 짝을 정한 후 금지된 대응 쌍을 남은 봉투에 넣는다.",
        ),
        mark(
          `가장 긴 묶음은 ${cm(Math.max(...lengths))}이다. ${cap >= Math.max(...lengths) ? `고정 봉투 ${cm(cap)}에 이 묶음을 넣으면 두 새 봉투는 더 짧아질 수 있다. 이 묶음을 새 봉투에 넣으면 새 봉투 길이는 적어도 ${cm(Math.max(...lengths))}이다` : `고정 봉투 ${cm(cap)}에는 이 묶음이 들어가지 않아 새 봉투 길이가 적어도 ${cm(least)}여야 한다. 고정 봉투에 들어갈 수 있는 길이를 확인하면 ${cm(fixed)}뿐이다`}. 고정 봉투에 넣을 변은 ${labels[actual]}이고 새 봉투의 최소 길이는 ${cm(least)}이다.`,
          "최소 길이는 찾았으나 그 길이에서 가능한 변의 쌍을 모두 쓰지 않았다.",
          "두 짝짓기 안에서 고정 봉투에 들어가는 묶음을 각각 넣어 보고 남은 두 묶음 중 긴 길이를 비교한다.",
          "봉투보다 긴 묶음을 고정 봉투로 보낸다.",
        ),
      );
    },
    solve([a, b, c, cap]) {
      const lens = [a, b, c],
        originals = [ab, bc, ca],
        copies = [qr, rp, pq];
      const outcomes = [
        [
          [0, 1],
          [1, 2],
          [2, 0],
        ],
        [
          [0, 2],
          [1, 0],
          [2, 1],
        ],
      ].flatMap((row) =>
        row.flatMap(([i, j], k) => {
          if (lens[i] + lens[j] > cap) return [];
          return [
            {
              i,
              j,
              cost: Math.max(
                ...row
                  .filter((_, q) => q !== k)
                  .map(([x, y]) => lens[x] + lens[y]),
              ),
            },
          ];
        }),
      );
      const best = Math.min(...outcomes.map((r) => r.cost));
      const labels = outcomes
        .filter((x) => x.cost === best)
        .sort((x, y) => x.i - y.i)
        .map(({ i, j }) => `${originals[i]}와 ${copies[j]}`);
      if (labels.length !== 2)
        throw Error("최적 배치의 쌍을 확인할 수 없습니다.");
      return `${cm(best)}, ${labels.join(" 또는 ")}`;
    },
  }),
];
