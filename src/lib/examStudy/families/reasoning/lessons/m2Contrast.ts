import {
  lesson,
  mark,
  only,
  proof,
  range,
  requireCondition,
  response,
} from "./shared";

export const m2ContrastLessons = [
  lesson("m2-lesson-first-mismatch", {
    title: "처음 두 자리가 같은 순환소수의 첫 차이",
    difficulty: "기본",
    insight:
      "순환마디 양 끝의 점을 읽어 첫 두 자리만으로는 판별할 수 없는 크기 관계를 결정한다.",
    branches: ["두 자리가 반복되는 수가 큼", "한 자리만 반복되는 수가 큼"],
    prompt:
      "두 순환소수 $A=0.\\dot{@}\\dot{@}$와 $B=0.@\\dot{@}$는 소수 둘째 자리까지 같으니 같은 수라고 한다. 각각 소수 넷째 자리까지 숫자를 늘어놓고 처음 달라지는 자리와 어느 쪽이 큰지 설명하시오.",
    givens(i, b) {
      const x = i + (b ? 0 : 2),
        y = i + 1;
      return [x, y, x, y];
    },
    explain([a, b, c, d]) {
      return response(
        `$A$는 $0.${a}${b}${a}${b}\\ldots$, $B$는 $0.${c}${d}${d}${d}\\ldots$, 소수 셋째 자리에서 ${a > b ? "$A>B$" : "$A<B$"}`,
        mark(
          `$A$는 두 점이 붙은 숫자 사이를 양 끝까지 포함해 반복한다. 따라서 $0.${a}${b}${a}${b}\\ldots$이다.`,
          "두 자리가 반복되는 곳을 찾았다.",
          "순환마디를 나란히 두 번 적어도 된다.",
          "첫째 자리 숫자만 반복했다.",
        ),
        mark(
          `$B$에서는 첫째 자리 $${c}$가 한 번만 나오고 $${d}$가 반복되므로 $0.${c}${d}${d}${d}\\ldots$이다.`,
          "반복되는 한 자리를 짚었다.",
          "순환마디 앞에 있는 숫자를 구분해 표시해도 된다.",
          "두 수의 순환마디가 같다고 보았다.",
        ),
        `둘 다 처음 두 자리는 차례로 $${a}$와 $${b}$이다.`,
        `소수 셋째 자리에서 처음 달라져 $A$는 $${a}$이고 $B$는 $${d}$이다.`,
        `이 자리에서 $${a}${a > d ? ">" : "<"}${d}$이므로 $A${a > d ? ">" : "<"}B$이다.`,
      );
    },
    check([a, b, c, d]) {
      const top = 10 * a + b,
        other = 9 * c + d;
      const digits = (x: number, y: number) =>
        String(Math.floor((x * 10000) / y)).padStart(4, "0");
      const x = digits(top, 99),
        y = digits(other, 90);
      requireCondition(x.slice(0, 2) === y.slice(0, 2) && x[2] !== y[2]);
      return proof(
        `$A$는 $0.${x}\\ldots$, $B$는 $0.${y}\\ldots$, 소수 셋째 자리에서 ${90 * top > 99 * other ? "$A>B$" : "$A<B$"}`,
        `$0.${x}\\ldots$`,
        `$0.${y}\\ldots$`,
      );
    },
  }),
  lesson("m2-lesson-minus-scope", {
    title: "괄호 안과 밖의 음의 부호",
    difficulty: "기본",
    insight:
      "음의 부호도 반복 곱셈에 들어가는지 구별하고 마지막 음수 인수까지 포함해 계수의 부호를 판정한다.",
    branches: [
      "짝수 거듭제곱이라 두 부호가 달라짐",
      "홀수 거듭제곱이라 두 부호가 같음",
    ],
    prompt:
      "$x>0$일 때 $(-x)^{@}\\times(-2x)$와 $-x^{@}\\times(-2x)$가 같은 식인지 살펴보자. 음의 부호가 곱해지는 횟수와 문자의 지수로 두 식을 각각 간단히 하여 설명하시오.",
    givens(i, b) {
      const n = 2 * (i + 1) + Number(b);
      return [n, n];
    },
    explain([n]) {
      const sign = n % 2 ? "" : "-";
      return response(
        `각각 $${sign}2x^{${n + 1}}$, $2x^{${n + 1}}$, ${sign ? "다르다" : "같다"}.`,
        "첫째 식에서는 괄호 안의 음의 부호까지 거듭제곱하고 둘째 식에서는 문자만 거듭제곱한다.",
        mark(
          `첫째는 마지막 인수까지 음의 부호가 $${n}+1=${n + 1}$번 곱해지므로 ${sign ? "홀수 번이라 음수" : "짝수 번이라 양수"}이다. 둘째는 항상 두 번이라 양수이다.`,
          "마지막 인수를 빼고 부호의 수를 셌다.",
          "음의 부호를 두 개씩 짝지어 지워도 된다.",
          "괄호 밖의 음의 부호까지 거듭제곱했다.",
        ),
        `두 식 모두 문자 부분은 $x^{${n}}\\times x=x^{${n + 1}}$이다.`,
        mark(
          `계수의 절댓값은 모두 $2$이므로 첫째는 $${sign}2x^{${n + 1}}$이고 둘째는 $2x^{${n + 1}}$이다.`,
          "문자의 지수만 맞혔다.",
          "거듭제곱을 같은 인수의 곱으로 풀어 써도 된다.",
          "같은 문자의 지수를 곱했다.",
        ),
        sign
          ? "문자 부분이 같아도 계수의 부호가 서로 다르다."
          : "계수의 부호와 문자 부분이 모두 같다.",
      );
    },
    check([n, m]) {
      const coeff = range(1, n).reduce((p) => -p, -2),
        d = range(0, n).length,
        e = range(0, m).length;
      requireCondition(
        coeff * 2 ** d === (-2) ** n * -4 && 2 * 2 ** e === -(2 ** m) * -4,
      );
      const x = `$${coeff}x^{${d}}$`,
        y = `$2x^{${e}}$`;
      return proof(
        `각각 ${x}, ${y}, ${coeff === 2 && d === e ? "같다" : "다르다"}.`,
        [`=${d}$`, coeff < 0 ? "홀수 번" : "짝수 번"],
        [x, y],
      );
    },
  }),

  lesson("m2-lesson-rebuild-dividend", {
    title: "나누었던 단항식으로 두 몫의 부호 검토하기",
    difficulty: "기본",
    insight:
      "음의 계수인 단항식으로 나눈 뒤 각 항의 부호를 정하고 분배법칙으로 원래 다항식이 복원되는지 확인한다.",
    branches: ["나눈 뒤 상수항이 음수", "나눈 뒤 상수항이 양수"],
    prompt: [
      "$x$가 영이 아닐 때 $(-@x^2+@x)\\div(-2x)$의 몫으로 $@x+@$와 $@x-@$가 나왔다. 어느 식이 맞는지 각 항을 나누어 설명하고 곱셈으로 확인하시오.",
      "$x$가 영이 아닐 때 $(-@x^2-@x)\\div(-2x)$의 몫으로 $@x+@$와 $@x-@$가 나왔다. 어느 식이 맞는지 각 항을 나누어 설명하고 곱셈으로 확인하시오.",
    ],
    givens(i, b) {
      const p = i + 2,
        q = b ? i + 4 : i + 3;
      return [2 * p, 2 * q, p, q, p, q];
    },
    explain([a, b], minus) {
      const p = a / 2,
        q = b / 2,
        s = minus ? "+" : "-",
        t = minus ? "-" : "+";
      return response(
        `${minus ? "첫째" : "둘째"}인 $${p}x${s}${q}$`,
        "$x$가 영이 아니므로 $-2x$로 각 항을 나눌 수 있다.",
        mark(
          `첫 항은 $(-${a}x^2)\\div(-2x)=${p}x$이다. 계수의 두 음의 부호가 없어지고 $x$가 하나 남는다.`,
          "첫 항의 계수만 구했다.",
          "공통인 문자를 약분해도 된다.",
          "제곱을 나눌 때 지수를 나누었다.",
        ),
        `둘째 항은 $(${minus ? "-" : ""}${b}x)\\div(-2x)=${minus ? "" : "-"}${q}$이다. 문자 부분은 약분되어 상수만 남는다.`,
        mark(
          `합치면 $${p}x${s}${q}$이고 다시 곱하면 $(-2x)(${p}x${s}${q})=-${a}x^2${t}${b}x$로 처음 두 항이 모두 돌아온다.`,
          "몫의 두 항을 구했으나 곱셈 검산을 생략했다.",
          "두 후보 각각에 나누는 식을 곱해도 된다.",
          "음수로 나눌 때 상수항의 부호를 바꾸지 않았다.",
        ),
        `따라서 ${minus ? "첫째" : "둘째"}가 맞고 다른 식은 다시 곱했을 때 $x$항의 부호가 반대이다.`,
      );
    },
    check([a, b, p, q, r, s], minus) {
      const [u, v] = only(
        [
          [p, q],
          [r, -s],
        ].filter(([m, n]) => -2 * m === -a && -2 * n === (minus ? -b : b)),
      );
      const f = `${u}x${v < 0 ? "" : "+"}${v}`;
      return proof(`${v > 0 ? "첫째" : "둘째"}인 $${f}$`, `=${u}x$`, [
        `$${f}$`,
        `=-${2 * u}x^2${v > 0 ? "-" : "+"}${2 * Math.abs(v)}x$`,
      ]);
    },
  }),
  lesson("m2-lesson-adjust-midpoint", {
    title: "한 끝점을 옮겨 평행한 중점 연결선 만들기",
    difficulty: "기본",
    insight:
      "한 변의 중점을 지나는 평행선이 다른 변의 중점을 지난다는 성질로 조정할 방향과 길이를 정한다.",
    branches: ["표시점을 꼭짓점에서 멀리 옮김", "표시점을 꼭짓점 쪽으로 옮김"],
    prompt:
      "삼각형 $\\triangle\\mathrm{ABC}$의 변 $\\overline{\\mathrm{AB}}$ 위에 $\\overline{\\mathrm{AD}}=\\overline{\\mathrm{DB}}=@$인 점 $\\mathrm{D}$가 있고 변 $\\overline{\\mathrm{AC}}$ 위에 $\\overline{\\mathrm{AE}}=@$, $\\overline{\\mathrm{EC}}=@$인 점 $\\mathrm{E}$가 있다. $\\overline{\\mathrm{BC}}=@$이다. 선분 $\\overline{\\mathrm{DE}}$가 $\\overline{\\mathrm{BC}}$와 평행하도록 $\\mathrm{E}$를 변 위에서 어느 쪽으로 얼마만큼 옮겨야 하는지, 옮긴 뒤의 선분 길이와 함께 설명하시오.",
    givens(i, b) {
      const k = i + 2,
        d = b ? 1 : -1;
      return [k + 1, k + d, k - d, 2 * k + 4];
    },
    explain([a, x, y, v]) {
      const h = (x + y) / 2,
        d = h - x;
      return response(
        `$\\mathrm{${d > 0 ? "C" : "A"}}$ 쪽으로 $${Math.abs(d)}$, 옮긴 뒤 길이 $${v / 2}$`,
        `$\\overline{\\mathrm{AD}}=\\overline{\\mathrm{DB}}=${a}$이므로 $\\mathrm{D}$는 변 $\\overline{\\mathrm{AB}}$의 중점이다.`,
        mark(
          "한 변의 중점을 지나 다른 변과 평행한 직선은 나머지 변의 중점을 지나므로 옮긴 점은 $\\overline{\\mathrm{AC}}$의 중점이어야 한다.",
          "점 하나가 중점임을 밝혔다.",
          "삼각형의 닮음으로 두 부분이 같아야 함을 보여도 된다.",
          "한쪽 점만 중점이면 이미 평행하다고 보았다.",
        ),
        `$\\overline{\\mathrm{AC}}=${x}+${y}=${x + y}$이므로 중점은 $\\mathrm{A}$에서 $${x + y}\\div2=${h}$만큼 떨어져 있다.`,
        mark(
          `지금 $\\overline{\\mathrm{AE}}=${x}$이므로 $\\mathrm{${d > 0 ? "C" : "A"}}$ 쪽으로 $${Math.max(x, h)}-${Math.min(x, h)}=${Math.abs(d)}$만큼 옮기면 양쪽 길이가 모두 $${h}$이 된다.`,
          "중점까지의 거리만 계산했다.",
          "옮기는 쪽은 줄고 다른 쪽은 늘어나는 점을 이용해도 된다.",
          "길이 차 전부를 옮겨야 한다고 보았다.",
        ),
        `두 변의 중점을 이은 선분은 $\\overline{\\mathrm{BC}}$와 평행하고 길이가 절반이다. 따라서 새 길이는 $${v}\\div2=${v / 2}$이다.`,
      );
    },
    check([a, x, y, v]) {
      const move = only(range(-x, y).filter((t) => x + t === y - t)),
        len = only(range(1, v).filter((n) => 2 * n === v));
      requireCondition(Math.abs(2 * a - (x + y)) < v && v < 2 * a + x + y);
      return proof(
        `$\\mathrm{${move > 0 ? "C" : "A"}}$ 쪽으로 $${Math.abs(move)}$, 옮긴 뒤 길이 $${len}$`,
        ["평행한 직선", "$\\overline{\\mathrm{AC}}$의 중점"],
        [
          `$\\mathrm{${move > 0 ? "C" : "A"}}$`,
          `=${Math.abs(move)}$`,
          x + move,
        ],
      );
    },
  }),
];
