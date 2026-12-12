/**
 * Printed-task checks deliberately have no dependency on the case builders.
 * Work with whole dividends and whole products, not the authors' reductions.
 */
function read(content: string, pattern: RegExp) {
  const match = pattern.exec(content);
  if (!match || match[0] !== content) throw new Error("발문 형식 오류");
  return match.slice(1);
}

// Several arrangements can still give a single requested total.
function onlyAnswer(values: number[]) {
  if (new Set(values).size !== 1)
    throw new Error("답이 하나로 정해지지 않습니다.");
  return values[0]!;
}

export function solveBags(content: string) {
  const [red, blue, difference, clue] = read(
    content,
    /^빨간 구슬 \$([1-9][1-9])\$개와 파란 구슬 \$([1-9][1-9])\$개를 색깔별로 담아 봉지를 최대한 많이 채웠습니다\. 한 봉지에는 색깔에 관계없이 똑같은 수의 구슬이 들어가며, 그 수는 한 자리 수입니다\. 빨간 구슬이 파란 구슬보다 \$([1-8])\$개 더 남았습니다\. 남은 구슬을 (한데 모으면 한 봉지를 더 채울 수 있습니다|한데 모아도 한 봉지를 채우기에는 모자랍니다)\. 색깔별로 채운 봉지는 모두 몇 봉지인지 이유와 함께 쓰세요\.$/,
  );
  const totals: number[] = [];
  for (let size = 1; size <= 9; size++) {
    const leftRed = +red % size;
    const leftBlue = +blue % size;
    const oneMore = leftRed + leftBlue >= size;
    if (
      leftRed - leftBlue === +difference &&
      oneMore === clue.includes("더 채울")
    ) {
      totals.push(Math.floor(+red / size) + Math.floor(+blue / size));
    }
  }
  return `$${onlyAnswer(totals)}$봉지`;
}

export function solveCrossed(content: string) {
  const [description, total, yellow, blue] = read(
    content,
    /^노란 카드와 파란 카드에 (쓴 두 수의 합은|두 자리 수를 하나씩 썼습니다\. 두 수의 차는) \$([1-9]\d{0,2})\$입니다\. 노란 카드의 수를 \$([245789]\$로|[36]\$으로) 나누고 파란 카드의 수를 \$([245789]\$로|[36]\$으로) 나누었습니다\. 노란 쪽의 몫은 파란 쪽의 나머지와 같고, 노란 쪽의 나머지는 파란 쪽의 몫과 같습니다\. 노란 카드에 쓸 수 있는 수를 모두 구하고, 빠짐없이 찾은 까닭을 설명하세요\.$/,
  );
  const sum = description.endsWith("합은");
  const min = sum ? 0 : 10,
    max = sum ? +total : 99;
  const a = Number.parseInt(yellow, 10),
    d = Number.parseInt(blue, 10);
  const answers: number[] = [];
  for (let y = min; y <= max; y++) {
    for (let b = min; b <= max; b++) {
      if (
        (sum ? y + b : Math.abs(y - b)) === +total &&
        Math.floor(y / a) === b % d &&
        y % a === Math.floor(b / d)
      ) {
        answers.push(y);
      }
    }
  }
  if (!answers.length) throw new Error("조건에 맞는 카드가 없습니다.");
  return answers.map((value) => `$${value}$`).join(", ");
}

function readCards(list: string) {
  const digits = list.split(", ").map((card) => Number(card.slice(1, -1)));
  if (new Set(digits).size !== digits.length) throw new Error("카드 중복");
  return digits;
}

export function solvePartialProducts(content: string) {
  const [list, relation, value, tens] = read(
    content,
    /^숫자 카드 (\$[1-9]\$(?:, \$[1-9]\$){3}) 중 두 장을 골라 두 자리 수를 만들고, 어떤 세 자리 수에 이 두 자리 수를 곱했습니다\. 세 자리 수에 고른 두 카드의 숫자를 각각 곱해서 얻은 두 수의 (합은|차는) \$([1-9]\d{2})\$입니다\. 처음 구한 곱의 십의 자리 숫자는 \$(\d)\$입니다\. 처음 구한 곱은 얼마인지 이유와 함께 쓰세요\.$/,
  );
  const cards = readCards(list);
  const answers: number[] = [];
  for (let x = 100; x <= 999; x++) {
    for (const t of cards) {
      for (const u of cards) {
        if (t === u) continue;
        const first = x * t,
          second = x * u;
        const product = x * (10 * t + u);
        if (
          (relation === "합은" ? first + second : Math.abs(first - second)) ===
            +value &&
          Math.floor(product / 10) % 10 === +tens
        )
          answers.push(product);
      }
    }
  }
  return `$${onlyAnswer(answers)}$`;
}

export function solveEndings(content: string) {
  const [list, last, goal] = read(
    content,
    /^숫자 카드 (\$\d\$(?:, \$\d\$){5}) 중 다섯 장을 골라 한 번씩 사용하여 세 자리 수와 두 자리 수를 하나씩 만듭니다\. 두 수를 곱한 값의 끝 두 자리가 \$(\d\d)\$일 때, 만들 수 있는 가장 (큰|작은) 곱을 구하고 그 까닭을 설명하세요\.$/,
  );
  const cards = readCards(list);
  // Read a five-card arrangement as a three-digit and a two-digit number.
  const products: number[] = [];
  function deal(remaining: number[], prefix: number) {
    if (remaining.length === 1) {
      const value = Math.floor(prefix / 100) * (prefix % 100);
      if (value % 100 === +last) products.push(value);
      return;
    }
    for (const card of remaining) {
      if (!card && (remaining.length === 6 || remaining.length === 3)) continue;
      deal(
        remaining.filter((d) => d !== card),
        prefix * 10 + card,
      );
    }
  }
  deal(cards, 0);
  if (!products.length) throw new Error("끝 두 자리를 만들 수 없습니다.");
  return `$${goal === "큰" ? Math.max(...products) : Math.min(...products)}$`;
}
