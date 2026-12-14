import {
  lesson,
  mark,
  only,
  proof,
  range,
  requireCondition,
  response,
} from "./shared";

export const m2MiddleLessons = [
  lesson("m2-lesson-middle-exact-hundredths", {
    title: "정확히 두 자리에서 끝나는 분자 세기",
    difficulty: "심화중",
    insight:
      "유한소수가 되는 분자 중 한 자리 또는 정수에서 이미 끝나는 경우를 따로 제외한다.",
    branches: ["마지막 배수가 제외됨", "마지막 배수가 남음"],
    prompt:
      "$1$부터 $@$까지의 자연수 $n$ 중 $\\frac{n}{@}$을 소수로 썼을 때 소수점 아래 둘째 자리에서 정확히 끝나는 경우의 수와 가장 큰 $n$을 구하시오. 끝의 불필요한 영은 쓰지 않으며 한 자리에서 끝나는 수는 제외해야 하는 이유도 설명하시오.",
    givens(i, b) {
      const p = b ? 7 : 3;
      return [p * (10 * (i + 1) + (b ? 4 : 0)) + 1, p * 100];
    },
    explain([N, D]) {
      const p = D / 100,
        k = Math.floor(N / p),
        m = Math.floor(k / 10),
        x = p * (k % 10 ? k : k - 1);
      return response(
        `$${k - m}$개, 가장 큰 분자 $${x}$`,
        `$${D}=100\\times${p}$이다. 소인수 $${p}$가 약분되지 않으면 분모를 십의 거듭제곱으로 만들 수 없다.`,
        mark(
          `따라서 $n$은 $${p}$의 배수이다. $${N}=${p}\\times${k}+${N % p}$이므로 $n=${p}a$로 쓰면 $a$는 $1$부터 $${k}$까지이다.`,
          "없애야 할 소인수를 찾았다.",
          "백 배 했을 때 정수가 되는 조건을 써도 된다.",
          "분모에 다른 소인수가 있어 모두 제외했다.",
        ),
        "약분하면 $\\frac{a}{100}$이다. 둘째 자리 숫자가 영이면 십으로 한 번 더 약분되어 첫째 자리까지만 써도 된다.",
        mark(
          `그러므로 $a$가 $10$의 배수인 경우를 제외한다. $${k}=10\\times${m}+${k % 10}$이므로 남는 개수는 $${k}-${m}=${k - m}$개이다.`,
          "한 자리에서 끝나는 조건을 찾았다.",
          "열 수마다 아홉 개씩 묶어도 된다.",
          "십의 배수를 두 자리 소수에 넣었다.",
        ),
        `마지막 후보 $${k}$은 $10$의 배수${k % 10 ? "가 아니므로 그대로 남는다" : "이므로 바로 앞의 수를 택한다"}.`,
        mark(
          `가장 큰 분자는 $${p}\\times${x / p}=${x}$이다. 이때 $\\frac{${x / p}}{100}$의 둘째 자리 숫자는 $${(x / p) % 10}$이어서 영이 아니다.`,
          "마지막 배수가 제외되는지 판단했다.",
          "범위의 큰 수부터 두 자리 조건을 확인해도 된다.",
          "분자를 약분한 뒤의 수로 답했다.",
        ),
      );
    },
    check([n, d]) {
      const good = range(1, n).filter(
          (k) => (100 * k) % d === 0 && (10 * k) % d !== 0,
        ),
        x = good[good.length - 1],
        c = range(1, n).filter((k) => (100 * k) % d === 0).length;
      return proof(
        `$${good.length}$개, 가장 큰 분자 $${x}$`,
        [`n=${d / 100}a`, c],
        [`=${good.length}$`, 10],
        [`=${x}$`, ((100 * x) / d) % 10],
      );
    },
  }),
  lesson("m2-lesson-middle-matching-cycles", {
    title: "길이가 다른 순환마디에서 일치하는 자리의 수",
    difficulty: "심화중",
    insight:
      "각 숫자가 놓일 수 있는 위치를 두 마디의 공통 주기 안에서 대조하고 끝의 일부만 더 센다.",
    branches: ["끝에 한 자리만 일치", "끝에 세 자리 모두 일치"],
    prompt:
      "두 순환소수는 소수점 아래 첫째 자리부터 각각 $1,5,7$과 $7,9,5,1$을 이 순서로 끝없이 반복한다. 소수점 아래 첫째 자리부터 제$@$자리까지 두 소수의 같은 자리 숫자가 일치하는 횟수와 마지막으로 일치하는 자리 번호를 구하고, 빠진 경우가 없음을 설명하시오.",
    givens: (i, b) => [12 * (i + 4) + (b ? 11 : 8)],
    explain([n]) {
      const t = Math.floor(n / 12),
        r = n % 12,
        k = r === 8 ? 1 : 3,
        j = r === 8 ? 4 : 11;
      return response(
        `$${3 * t + k}$회, 제$${12 * t + j}$자리`,
        mark(
          "마디 길이가 각각 $3$과 $4$라서 두 마디의 첫 자리가 다시 함께 시작하는 간격은 최소공배수 $12$이다. 따라서 처음 열두 자리의 비교가 되풀이된다.",
          "두 순환마디의 길이를 확인했다.",
          "두 소수의 자리 배열을 나란히 써도 된다.",
          "마디의 길이를 더해 주기로 썼다.",
        ),
        "첫 소수에서 $1$은 제$1,4,7,10$자리에 있고 둘째에서는 제$4,8,12$자리에 있다. 공통은 제$4$자리이다.",
        "같은 방법으로 $5$는 각각 제$2,5,8,11$자리와 제$3,7,11$자리에, $7$은 제$3,6,9,12$자리와 제$1,5,9$자리에 있다.",
        mark(
          "따라서 한 주기에서 일치하는 자리는 제$4,9,11$자리뿐이다. 나머지 숫자 $9$는 첫 소수에 나타나지 않는다.",
          "공통으로 나타나는 한 숫자의 일치 위치를 구했다.",
          "열두 쌍을 순서대로 비교해도 된다.",
          "공통인 숫자가 나오기만 하면 센다.",
        ),
        `$${n}=12\\times${t}+${r}$이므로 완전한 주기 $${t}$개 뒤에 $${r}$자리가 남는다. 남은 부분에서는 $${k}$번 일치하며 마지막은 그 부분의 제$${j}$자리이다.`,
        mark(
          `따라서 $3\\times${t}+${k}=${3 * t + k}$회 일치하고 마지막은 제$12\\times${t}+${j}=${12 * t + j}$자리이다.`,
          "마지막 일부에서 일치하는 자리를 골랐다.",
          "각 일치 위치를 기준으로 열두 자리씩 건너뛰어 세어도 된다.",
          "마지막 부분을 한 주기로 셌다.",
        ),
      );
    },
    check([n]) {
      const t = range(1, n).filter(
          (i) => [1, 5, 7][(i - 1) % 3] === [7, 9, 5, 1][(i - 1) % 4],
        ),
        m = t[t.length - 1];
      return proof(
        `$${t.length}$회, 제$${m}$자리`,
        [3, 4, 12],
        t.slice(0, 3).join(","),
        [`=${t.length}$`, `=${m}$`],
      );
    },
  }),
  lesson("m2-lesson-middle-terminating-total", {
    title: "두 순환소수의 계산이 끝나는 소수가 되도록 숫자 찾기",
    difficulty: "심화중",
    insight:
      "반복 부분을 분수로 바꾼 다음 분모의 소인수 삼을 모두 없애야 한다는 조건으로 숫자를 한정한다.",
    branches: ["합이 유한소수", "차가 유한소수"],
    prompt: [
      "$A$는 소수점 아래에 $6$을 한 번 쓰고 이어서 $@$를 계속 반복한 수이고 $B$는 소수점 아래 첫째 자리부터 숫자 $d$만 반복한 수이다. 둘의 정수 부분은 $0$이다. $d$가 $1$부터 $8$까지의 숫자일 때 $A+2B$가 유한소수가 되는 $d$와 그 값을 구하고 유일한 이유를 설명하시오.",
      "$A$는 소수점 아래에 $6$을 한 번 쓰고 이어서 $@$를 계속 반복한 수이고 $B$는 소수점 아래 첫째 자리부터 숫자 $d$만 반복한 수이다. 둘의 정수 부분은 $0$이다. $d$가 $1$부터 $8$까지의 숫자일 때 $A-2B$가 유한소수가 되는 $d$와 그 값을 구하고 유일한 이유를 설명하시오.",
    ],
    givens: (i) => [i + 1],
    explain([c], sub) {
      const s = sub ? "-" : "+",
        a = 54 + c,
        t = sub ? (c % 2 ? -9 : 0) : c % 2 ? 9 : 18,
        d = Math.abs(t - c) / 2,
        v = (a + (sub ? -20 : 20) * d) / 90;
      return response(
        `$d=${d}$, 값 $${v}$`,
        `$100A$와 $10A$의 소수 부분은 같으므로 $90A=${60 + c}-6=${a}$이다. 같은 방법으로 $10B-B=d$이다.`,
        mark(
          `따라서 $A=\\frac{${a}}{90}$, $B=\\frac{d}{9}$이고 구할 식은 $\\frac{${a}${s}20d}{90}$이다.`,
          "한 순환소수를 분수로 고쳤다.",
          "반복 부분만 떼어 내어 분수로 바꿔도 된다.",
          "순환하는 숫자를 한 자리에서 끊었다.",
        ),
        `$90=9\\times10$이므로 분자가 $9$로 나누어떨어져야 하고 이때 분모는 $10$으로 만들 수 있다. $54$와 $18d$는 모두 $9$의 배수이다.`,
        mark(
          `따라서 $${c}${s}2d$가 $9$의 배수이면 된다. 이 값은 $${sub ? c - 16 : c + 2}$부터 $${sub ? c - 2 : c + 16}$까지이며 $${c}$와 홀짝이 같다.`,
          "분모에 남기면 안 되는 인수를 찾았다.",
          "여덟 숫자를 통분한 분자에 차례로 대입해도 된다.",
          "삼으로 한 번만 나누어지면 된다고 했다.",
        ),
        `이 범위에서 같은 홀짝인 $9$의 배수는 $${t}$뿐이다. 따라서 $${c}${s}2d=${t}$에서 $d=${d}$이다.`,
        mark(
          `실제로 대입하면 $\\frac{${a}${s}${20 * d}}{90}=${v}$이므로 $d=${d}$일 때 유한소수가 된다.`,
          "해당하는 숫자를 찾았다.",
          "기약분수의 분모를 직접 확인해도 된다.",
          "분모를 바꾸면서 분자를 그대로 두었다.",
        ),
      );
    },
    check([c], sub) {
      const f = (i: number) => 60 + c - 6 + (sub ? -1 : 1) * 20 * i,
        d = only(range(1, 8).filter((i) => (10 * f(i)) % 90 === 0)),
        v = f(d) / 90;
      return proof(
        `$d=${d}$, 값 $${v}$`,
        [`{${60 + c - 6}}{90}`, "{d}{9}"],
        [`${c}${sub ? "-" : "+"}2d`, 9],
        [`=${v}$`, `d=${d}`],
      );
    },
  }),
  lesson("m2-lesson-middle-last-nonzero", {
    title: "뒤쪽 영을 만드는 인수와 남는 인수",
    difficulty: "심화중",
    insight:
      "세 밑을 소인수로 통일해 약분한 뒤 이와 오의 짝을 모두 제거하고 더는 십으로 나누어지지 않음을 보인다.",
    branches: ["이가 더 많이 남음", "오가 더 많이 남음"],
    prompt:
      "자연수 $12^{@}\\times25^{@}\\div6^{@}$을 십진법으로 쓸 때 맨 오른쪽부터 이어지는 $0$은 몇 개인지 구하시오. 그 영을 모두 지운 수를 소인수의 곱으로 나타내고 더 이상 영이 붙지 않는 까닭을 쓰시오.",
    givens: (i, b) => [i + 6, i + (b ? 6 : 3), i % 2 ? 3 : 2],
    explain([a, b, c]) {
      const x = 2 * a - c,
        y = a - c,
        z = 2 * b,
        k = Math.min(x, z),
        p = x - k,
        q = z - k,
        s = p ? `2^{${p}}\\times3^{${y}}` : `3^{${y}}\\times5^{${q}}`;
      return response(
        `영 $${k}$개, 남은 수 $${s}$`,
        "각 밑을 소인수의 곱으로 나타내면 $12=2^2\\times3$, $25=5^2$, $6=2\\times3$이다.",
        mark(
          `거듭제곱한 뒤 나누는 수의 지수를 빼면 $2$의 지수는 $2\\times${a}-${c}=${x}$, $3$의 지수는 $${a}-${c}=${y}$, $5$의 지수는 $2\\times${b}=${z}$이다.`,
          "세 밑을 소인수로 나타냈다.",
          "먼저 같은 횟수의 십이와 육을 약분해도 된다.",
          "곱 전체를 거듭제곱할 때 한 인수의 지수만 바꾸었다.",
        ),
        "맨 뒤의 영 하나를 지우는 것은 십으로 한 번 나누는 일이다. 십 하나에는 이와 오가 한 개씩 필요하다.",
        mark(
          `$2$가 $${x}$개, $5$가 $${z}$개라서 짝을 만들 수 있는 횟수는 작은 쪽인 $${k}$회이다.`,
          "십을 이루는 인수의 짝을 찾았다.",
          "십의 거듭제곱을 직접 묶어도 된다.",
          "두 지수를 더한 만큼 영이 붙는다고 했다.",
        ),
        `남는 $2$의 개수는 $${x}-${k}=${p}$개이고 $5$는 $${z}-${k}=${q}$개이다. $3$은 사라지지 않는다.`,
        mark(
          `따라서 $${s}$가 남는다. 여기에는 인수 $${p ? 5 : 2}$가 없어 더는 $10$으로 나누어떨어지지 않는다.`,
          "짝을 만든 뒤의 지수를 구했다.",
          "남은 소인수 목록에서 빠진 인수를 확인해도 된다.",
          "짝을 이룬 뒤에도 삼의 지수까지 줄였다.",
        ),
      );
    },
    check([a, b, c]) {
      let v =
        (BigInt(12) ** BigInt(a) * BigInt(25) ** BigInt(b)) /
        BigInt(6) ** BigInt(c);
      const strip = (n: number) => {
        let count = 0;
        while (v > BigInt(0) && v % BigInt(n) === BigInt(0)) {
          v /= BigInt(n);
          count++;
        }
        return count;
      };
      const k = strip(10),
        p = strip(2),
        y = strip(3),
        q = strip(5);
      requireCondition(v === BigInt(1) && p > 0 !== q > 0);
      const s = p ? `2^{${p}}\\times3^{${y}}` : `3^{${y}}\\times5^{${q}}`;
      return proof(
        `영 $${k}$개, 남은 수 $${s}$`,
        [`=${p + k}$`, `=${y}$`, `=${q + k}$`],
        k,
        [s, p ? 5 : 2],
      );
    },
  }),
  lesson("m2-lesson-middle-product-quotient", {
    title: "곱과 몫의 기록에서 두 단항식 복원",
    difficulty: "심화중",
    insight:
      "곱과 몫에서 지수의 합과 차를 분리하고 계수의 부호와 크기를 모두 고정해 두 항을 복원한다.",
    branches: ["두 계수 모두 양수", "두 번째 계수가 음수"],
    prompt:
      "$x\\ne0$일 때 두 단항식 $A=ax^m$, $B=bx^n$에서 $a,m,n$은 자연수이고 $b$는 영이 아닌 정수이다. $AB=@x^{@}$이고 $A\\div B=@x^{@}$이다. $A$와 $B$를 구하고 다른 부호와 지수가 불가능한 이유를 설명하시오.",
    givens(i, b) {
      const k = i + 2,
        n = i + 2,
        t = b ? -2 : 3;
      return [t * k * k, 2 * n + (b ? 3 : 2), t, b ? 3 : 2];
    },
    explain([p, s, q, d]) {
      const n = (s - d) / 2,
        m = n + d,
        u = Math.sqrt(p / q),
        a = u * Math.abs(q),
        b = u * Math.sign(q);
      return response(
        `$A=${a}x^{${m}}$, $B=${b}x^{${n}}$`,
        "두 식을 곱하면 지수를 더한다. 몫의 문자 부분이 분자에 남으므로 첫째 지수에서 둘째 지수를 뺀 값은 양수이다.",
        mark(
          `따라서 $m+n=${s}$이고 $m-n=${d}$이다. 두 식을 더하면 $2m=${s + d}$에서 $m=${m}$이고 $n=${s}-${m}=${n}$이다.`,
          "지수의 합이나 차를 구했다.",
          "작은 지수부터 몫에 맞는 짝을 만들어도 된다.",
          "계수처럼 지수도 곱했다.",
        ),
        `곱의 계수에서 $ab=${p}$이고 몫의 계수에서 $a=${q}b$이다. $a$가 양수이므로 $b$는 ${q > 0 ? "양수" : "음수"}이다.`,
        mark(
          `$ab$에서 $a$를 바꾸어 넣으면 $${q}b^2=${p}$이고 $b^2=${u * u}=${u}^2$이다. 부호까지 맞는 값은 $b=${b}$뿐이다.`,
          "계수의 곱과 몫을 각각 식으로 나타냈다.",
          "곱의 약수들을 나열해 몫에 맞는 짝만 골라도 된다.",
          "제곱이 양수이므로 원래 계수도 양수로만 보았다.",
        ),
        `따라서 $a=${q}\\times(${b})=${a}$이다. 계수와 지수가 각각 하나씩 정해졌다.`,
        mark(
          `$A=${a}x^{${m}}$, $B=${b}x^{${n}}$이다. 곱하면 $${p}x^{${s}}$이고 나누면 $${q}x^{${d}}$이어서 두 기록에 모두 맞는다.`,
          "두 항 중 하나를 복원했다.",
          "나누는 식과 몫의 곱이 첫째 식인지 확인해도 된다.",
          "몫의 순서를 뒤집었다.",
        ),
      );
    },
    check([p, s, q, d]) {
      const a = only(
          range(1, Math.abs(p)).filter((x) => p % x === 0 && x === q * (p / x)),
        ),
        b = p / a,
        m = only(range(1, s).filter((k) => k - d === s - k)),
        n = s - m;
      const u = `A=${a}x^{${m}}`,
        v = `B=${b}x^{${n}}`;
      return proof(
        `$${u}$, $${v}$`,
        [`m=${m}`, `=${n}$`],
        [`b=${b}`, `=${b * b}=`],
        [u, v],
      );
    },
  }),
  lesson("m2-lesson-middle-hidden-difference", {
    title: "두 이차식의 합과 차에서 사라진 식 복원",
    difficulty: "심화중",
    insight:
      "합과 차를 괄호째 묶어 중복되는 항과 사라지는 항을 찾아 원래 식과 잘못 뺀 순서를 구분한다.",
    branches: ["앞 식이 두 번 남음", "뒤 식이 두 번 남음"],
    prompt: [
      "두 다항식의 기록은 $A+B=@x^2+@x+10$, $A-B=2x^2-4x+2$이다. $A$를 구하고 $A-(B-A)$를 동류항끼리 정리하시오. 빼는 식의 부호가 어떻게 바뀌는지 보이시오.",
      "두 다항식의 기록은 $A+B=@x^2+@x+10$, $A-B=2x^2-4x+2$이다. $B$를 구하고 $B-(A-B)$를 동류항끼리 정리하시오. 빼는 식의 부호가 어떻게 바뀌는지 보이시오.",
    ],
    givens: (i, b) => [2 * (i + 6), 2 * (i + (b ? 10 : 11))],
    explain([a, b], second) {
      const u = second ? -1 : 1,
        p = (a + 2 * u) / 2,
        q = (b - 4 * u) / 2,
        c = 5 + u,
        f = `${p}x^2+${q}x+${c}`,
        g = `${p + 2 * u}x^2+${q - 4 * u}x+${c + 2 * u}`,
        name = second ? "B" : "A";
      return response(
        `$${name}=${f}$, 정리한 식 $${g}$`,
        mark(
          second
            ? "합의 식에서 차의 식을 통째로 뺀다. $(A+B)-(A-B)=A+B-A+B=2B$이다."
            : "합의 식과 차의 식을 더한다. $(A+B)+(A-B)=A+B+A-B=2A$이다.",
          "필요 없는 식의 부호를 맞췄다.",
          "합에서 한 식을 나타내어 차에 대입해도 된다.",
          "두 식을 빼면서 마지막 부호를 그대로 두었다.",
        ),
        `우변에서도 같은 차수끼리 ${second ? "빼면" : "더하면"} 이차항은 $(${a}${second ? "-" : "+"}2)x^2$, 일차항은 $(${b}${second ? "+" : "-"}4)x$, 상수항은 $10${second ? "-" : "+"}2$이다.`,
        mark(
          `$2${name}=${2 * p}x^2+${2 * q}x+${2 * c}$이다. 각 항을 $2$로 나누면 $${name}=${f}$이다.`,
          "동류항 두 종류를 정리했다.",
          "계수별로 먼저 절반을 취해도 된다.",
          "첫 항만 이로 나누었다.",
        ),
        second
          ? "$B-(A-B)$는 구한 $B$에서 차의 식 전체를 빼므로 세 항의 부호가 모두 바뀐다."
          : "$B-A$는 $A-B$의 부호를 바꾼 식이다. 따라서 $A-(B-A)=A+(A-B)$가 된다.",
        `이차항의 계수는 $${p}${second ? "-" : "+"}2=${p + 2 * u}$, 일차항의 계수는 $${q}${second ? "+" : "-"}4=${q - 4 * u}$이다.`,
        mark(
          `상수항은 $${c}${second ? "-" : "+"}2=${c + 2 * u}$이므로 정리한 식은 $${g}$이다.`,
          "겹괄호의 부호를 정리했다.",
          "두 다항식을 모두 구하여 원래 식에 넣어도 된다.",
          "빼는 괄호의 일차항 부호를 바꾸지 않았다.",
        ),
      );
    },
    check([a, b], second) {
      const value = (x: number) => {
        const s = a * x * x + b * x + 10,
          d = 2 * x * x - 4 * x + 2;
        const p = (s + d) / 2,
          q = s - p;
        return second ? [q, 2 * q - p] : [p, 2 * p - q];
      };
      const coeff = (i: number) => {
        const c = value(0)[i],
          u = (value(1)[i] - value(-1)[i]) / 2;
        return `${value(1)[i] - u - c}x^2+${u}x+${c}`;
      };
      const f = `${second ? "B" : "A"}=${coeff(0)}`,
        g = coeff(1);
      return proof(`$${f}$, 정리한 식 $${g}$`, second ? "=2B" : "=2A", f, g);
    },
  }),
  lesson("m2-lesson-middle-stable-choice", {
    title: "두 다항식의 합과 차 중 입력에 관계없이 정해지는 몫",
    difficulty: "심화중",
    insight:
      "두 식을 항별로 나누고 다른 문자에 대한 조건을 통째로 대입하여 어느 쪽만 일정한지 반례로 구분한다.",
    branches: ["합을 나눈 값이 일정", "차를 나눈 값이 일정"],
    prompt: [
      "$x\\ne0$이고 $y=@-4x$이다. $P=x(3x+2y)$, $Q=x(x-y)$일 때 $\\frac{P+Q}{x}$와 $\\frac{P-Q}{x}$ 중 하나만 $x$에 관계없이 값이 일정하다. 그 식과 값을 구하고 다른 식에는 두 가지 예를 들어 설명하시오.",
      "$x\\ne0$이고 $y=@-\\frac{2}{3}x$이다. $P=x(3x+2y)$, $Q=x(x-y)$일 때 $\\frac{P+Q}{x}$와 $\\frac{P-Q}{x}$ 중 하나만 $x$에 관계없이 값이 일정하다. 그 식과 값을 구하고 다른 식에는 두 가지 예를 들어 설명하시오.",
    ],
    givens: (i, b) => [i + (b ? 4 : 10)],
    explain([c], sub) {
      const m = sub ? "-" : "+",
        z = sub ? 3 * c : c,
        a = sub ? c + 10 : 3 * c - 30,
        b = sub ? c + 20 : 3 * c - 60;
      return response(
        `$\\frac{P${m}Q}{x}=${z}$`,
        "두 식을 전개하면 $P=3x^2+2xy$, $Q=x^2-xy$이다. $x$는 영이 아니므로 각 항을 $x$로 나눌 수 있다.",
        mark(
          "합을 나누면 $4x+y$이고 차를 나누면 $2x+3y$이다. 차에서 $-xy$를 빼는 것은 $xy$를 더하는 것이다.",
          "두 몫 중 하나를 정리했다.",
          "두 식을 먼저 나눈 뒤 합과 차를 구해도 된다.",
          "빼는 식에서 한 항의 부호만 바꾸었다.",
        ),
        mark(
          sub
            ? `차의 몫에 대입하면 $2x+3(${c}-\\frac{2}{3}x)=2x+${3 * c}-2x=${z}$이다.`
            : `합의 몫에 대입하면 $4x+(${c}-4x)=${z}$이다.`,
          "대입할 식 전체를 괄호로 묶었다.",
          "주어진 조건을 일정한 값의 식으로 고쳐도 된다.",
          "식의 일부에만 계수를 곱했다.",
        ),
        sub
          ? `나머지 몫은 $4x+${c}-\\frac{2}{3}x=\\frac{10}{3}x+${c}$이다.`
          : `나머지 몫은 $2x+3(${c}-4x)=${3 * c}-10x$이다.`,
        `이 식에서 $x=3$이면 값은 $${a}$이고 $x=6$이면 값은 $${b}$이다.`,
        mark(
          `$${a}\\ne ${b}$이므로 나머지 몫은 일정하지 않다. 따라서 $\\frac{P${m}Q}{x}=${z}$만 항상 성립한다.`,
          "다른 몫에서 두 입력 중 하나의 값을 구했다.",
          "변수의 계수가 영이 아님을 보인 뒤 두 값을 확인해도 된다.",
          "한 값만 넣어 항상 같다고 결론지었다.",
        ),
      );
    },
    check([c], sub) {
      function quot(x: number, sign: number) {
        const y = c - (sub ? (2 * x) / 3 : 4 * x);
        return (x * (3 * x + 2 * y) + sign * x * (x - y)) / x;
      }
      const s = only([-1, 1].filter((j) => quot(3, j) === quot(6, j))),
        z = quot(-3, s),
        a = quot(3, -s),
        b = quot(6, -s),
        f = `\\frac{P${s > 0 ? "+" : "-"}Q}{x}=${z}`;
      return proof(`$${f}$`, ["4x+y", "2x+3y"], `=${z}$`, [`${a}\\ne ${b}`, f]);
    },
  }),
  lesson("m2-lesson-middle-middle-offer", {
    title: "가운데 요금제가 단독으로 가장 저렴한 이용 횟수",
    difficulty: "심화중",
    insight:
      "두 경쟁 요금과의 비교가 반대 방향의 경계를 만든다는 점을 이용해 동점인 횟수를 제외한다.",
    branches: ["두 경계 모두 동점", "위쪽 경계만 두 정수 사이"],
    prompt:
      "한 달 이용 횟수가 $x$일 때 가, 나, 다의 요금은 각각 $500x$원, $(300x+@)$원, $(100x+@)$원이다. 나가 다른 두 방법보다 모두 저렴한 자연수 $x$의 최솟값과 최댓값, 가능한 횟수의 개수를 구하고 동점의 처리 방법을 설명하시오.",
    givens(i, b) {
      const k = i + 2;
      return [200 * k, 200 * (2 * k + i + 5) + (b ? 100 : 0)];
    },
    explain([a, c]) {
      const l = a / 200,
        h = (c - a) / 200,
        m = l + 1,
        n = Math.ceil(h) - 1;
      return response(
        `최소 $${m}$회, 최대 $${n}$회, $${n - m + 1}$가지`,
        "나가 가장 저렴하려면 두 비교에서 모두 비용이 적어야 하므로 같은 요금은 제외한다.",
        mark(
          `가와 비교하면 $300x+${a}<500x$이다. $${a}<200x$이므로 $x>${l}$이다.`,
          "첫 요금과 비교하는 부등식을 썼다.",
          "두 요금의 차가 양수가 되는 때를 찾아도 된다.",
          "동점인 이용 횟수를 포함했다.",
        ),
        mark(
          `다와 비교하면 $300x+${a}<100x+${c}$이다. 따라서 $200x<${c - a}$이고 $x<${h}$이다.`,
          "두 번째 비교를 식으로 나타냈다.",
          "이용 한 번당 차이를 이용해도 된다.",
          "두 번째 부등호도 첫 번째와 같은 방향으로 정리했다.",
        ),
        `$${l}$회에는 가와 나가 같다. 위쪽 경계 $${h}$는 ${Number.isInteger(h) ? "나와 다가 동점이어서 제외한다" : "정수가 아니므로 바로 아래 자연수까지만 가능하다"}.`,
        `두 조건을 동시에 만족하려면 $${m}$부터 $${n}$까지여야 한다.`,
        mark(
          `양 끝도 가능하므로 이용 횟수는 최소 $${m}$회, 최대 $${n}$회이고 모두 $${n}-${m}+1=${n - m + 1}$가지이다.`,
          "두 범위의 공통 부분을 찾았다.",
          "양 끝 안팎의 요금을 직접 비교해도 된다.",
          "두 조건 중 한 가지만 만족해도 세었다.",
        ),
      );
    },
    check([a, c]) {
      const valid = range(1, 100).filter(
          (x) => 300 * x + a < Math.min(500 * x, 100 * x + c),
        ),
        m = valid[0],
        n = valid[valid.length - 1];
      return proof(
        `최소 $${m}$회, 최대 $${n}$회, $${valid.length}$가지`,
        `x>${m - 1}`,
        `x<${(c - a) / 200}`,
        [m, n, `=${valid.length}$`],
      );
    },
  }),
  lesson("m2-lesson-middle-one-absent-quadrant", {
    title: "한 사분면을 비우면서 기준선과 평행하지 않은 기울기",
    difficulty: "심화중",
    insight:
      "빠진 사분면과 나머지 세 사분면에서 계수와 절편의 부호를 모두 정하고 평행한 후보만 따로 거른다.",
    branches: ["넷째 사분면만 지나지 않음", "둘째 사분면만 지나지 않음"],
    prompt: [
      "정수 $k$에 대하여 $y=(k-@)x+(@-k)$의 그래프가 제$4$사분면을 제외한 세 사분면을 모두 지나고 $y=2x-1$과 평행하지 않다. 가능한 $k$의 개수와 합을 구하고 이유를 설명하시오.",
      "정수 $k$에 대하여 $y=(@-k)x+(3-k)$의 그래프가 제$2$사분면을 제외한 세 사분면을 모두 지나고 $y=2x+1$과 평행하지 않다. 가능한 $k$의 개수와 합을 구하고 이유를 설명하시오.",
    ],
    givens: (i, b) => (b ? [i + 9] : [i + 2, 2 * i + 7]),
    explain([a, b], second) {
      const l = second ? 3 : a,
        h = second ? a : b,
        p = second ? h - 2 : l + 2,
        t = h - l - 1,
        u = ((l + h) * t) / 2;
      return response(
        `$${t - 1}$개, 합 $${u - p}$`,
        "첫째와 셋째 사분면을 모두 지나야 하므로 오른쪽으로 갈수록 올라가는 직선이다. 세 사분면을 지나려면 원점을 지나지 않아야 한다.",
        mark(
          second
            ? "둘째 사분면을 비우고 넷째 사분면을 지나려면 세로축과 원점 아래에서 만난다. 기울기는 양수이고 절편은 음수이다."
            : "넷째 사분면을 비우고 둘째 사분면을 지나려면 세로축과 원점 위에서 만난다. 기울기와 절편이 모두 양수이다.",
          "기울기의 부호를 정했다.",
          "각 사분면에서 가로와 세로 좌표의 부호를 대조해도 된다.",
          "원점을 지나는 직선도 세 사분면을 지난다고 했다.",
        ),
        second
          ? `$${h}-k>0$이고 $3-k<0$이므로 $3<k<${h}$이다.`
          : `$k-${l}>0$이고 $${h}-k>0$이므로 $${l}<k<${h}$이다.`,
        mark(
          `기울기가 $2$인 후보는 $k=${p}$뿐이다. 이때 기준선과 절편의 부호가 달라 두 직선이 평행하므로 이 값은 뺀다.`,
          "기준선과 기울기가 같은 값을 찾았다.",
          "기울기와 절편을 함께 대입해도 된다.",
          "기울기가 같으면 반드시 일치한다고 보았다.",
        ),
        `제외하기 전에는 $${l + 1}$부터 $${h - 1}$까지 $${t}$개이다. 오름차순과 내림차순으로 두 번 더하면 마주 보는 두 수의 합이 항상 $${l + h}$이다.`,
        mark(
          `그래서 처음 합은 $${l + h}\\times${t}\\div2=${u}$이다. 하나를 제외하면 $${t - 1}$개이고 합은 $${u}-${p}=${u - p}$이다.`,
          "제외하기 전의 개수를 구했다.",
          "가능한 정수를 하나씩 적고 더해도 된다.",
          "개수만 줄이고 합에서는 제외하지 않았다.",
        ),
      );
    },
    check([a, b], second) {
      const values = range(-50, 50).filter((k) => {
          const m = second ? a - k : k - a,
            z = second ? 3 - k : b - k;
          return m > 0 && m !== 2 && (second ? z < 0 : z > 0);
        }),
        t = values.reduce((u, v) => u + v);
      return proof(
        `$${values.length}$개, 합 $${t}$`,
        second ? ["기울기는 양수", "절편은 음수"] : ["원점 위", "모두 양수"],
        `k=${second ? a - 2 : a + 2}`,
        [values.length, `=${t}$`],
      );
    },
  }),
  lesson("m2-lesson-middle-reversed-labels", {
    title: "두 점의 세로 좌표를 알맞게 짝지어 평행선 복원",
    difficulty: "심화중",
    insight:
      "세로 좌표의 순서 두 가지에서 나오는 기울기를 가려 평행한 직선의 식과 일치하지 않는 이유를 보인다.",
    branches: ["양의 기울기와 음의 절편", "음의 기울기와 양의 절편"],
    prompt:
      "첫째 직선이 지나는 두 점은 가로 좌표가 $1,4$이고 세로 좌표가 $@$와 $@$이지만 어느 것끼리 짝인지 알 수 없다. 둘째 직선은 첫째 직선과 평행하고 점 $(-1,@)$을 지나며 $y$절편이 $@$이다. 두 직선의 식과 짝을 결정한 이유를 설명하시오.",
    givens(i, b) {
      const r = i + 2,
        c = b ? 12 : -12;
      return [i + 6, i + 6 + 3 * r, c - (b ? -r : r), c];
    },
    explain([u, v, z, c]) {
      const m = c - z,
        a = m > 0 ? u : v,
        d = a - m,
        f = `y=${m}x+${d}`,
        g = `y=${m}x${c > 0 ? "+" : ""}${c}`;
      return response(
        `첫째 $${f}$, 둘째 $${g}$`,
        `둘째 직선의 세로축 위의 점은 $(0,${c})$이다. 주어진 다른 점과 가로 좌표의 차가 $1$이다.`,
        mark(
          `기울기는 $\\frac{${c}-(${z})}{0-(-1)}=${m}$이다. 따라서 둘째 직선의 식은 $${g}$이다.`,
          "둘째 직선의 두 점을 찾았다.",
          "기울기를 미지수로 두고 주어진 좌표를 대입해도 된다.",
          "세로축 위의 점과 다른 점의 순서를 한 좌표에서만 바꿨다.",
        ),
        `첫째 직선에서 세로 좌표가 작은 값부터 놓이면 기울기는 $\\frac{${v}-${u}}{4-1}=${(v - u) / 3}$이고 반대이면 $${(u - v) / 3}$이다.`,
        mark(
          `두 직선은 평행하므로 같은 기울기 $${m}$를 택한다. 따라서 첫째 직선은 $(1,${a})$와 $(4,${a + 3 * m})$를 지난다.`,
          "가능한 두 기울기를 구했다.",
          "기울기의 부호로 먼저 짝을 정해도 된다.",
          "기울기의 크기만 같으면 평행하다고 했다.",
        ),
        `첫째 직선의 식을 $y=${m}x+b$라 하면 $${a}=${m}+b$이므로 $b=${a}-(${m})=${d}$이다.`,
        mark(
          `따라서 첫째 직선의 식은 $${f}$이다. 두 절편 $${d}$와 $${c}$가 다르므로 일치하지 않고 평행하다.`,
          "첫째 직선의 절편을 구했다.",
          "두 점을 각각 식에 대입해도 된다.",
          "같은 기울기를 같은 절편으로 생각했다.",
        ),
      );
    },
    check([u, v, z, c]) {
      const [a, b] = only(
          [
            [u, v],
            [v, u],
          ].filter(([p, q]) => q - p === 3 * (c - z)),
        ),
        m = (b - a) / 3,
        d = b - 4 * m;
      requireCondition(d !== c && d > 0);
      const f = `y=${m}x+${d}`,
        g = `y=${m}x${c > 0 ? "+" : ""}${c}`;
      return proof(
        `첫째 $${f}$, 둘째 $${g}$`,
        g,
        [`(1,${a})`, `(4,${b})`],
        [f, c, d],
      );
    },
  }),
  lesson("m2-lesson-middle-stationary-pair", {
    title: "두 특수한 직선으로 모든 식에 공통인 점 찾기",
    difficulty: "심화중",
    insight:
      "계수가 영이 되는 두 경우를 먼저 살펴 공통인 좌표를 제한하고 임의의 값에서도 등식이 맞는지 확인한다.",
    branches: ["가로선부터 읽기", "세로선부터 읽기"],
    prompt: [
      "$k$의 값에 따라 달라지는 방정식 $k(x-@)+(k-1)(y-@)=0$이 있다. $k=0$과 $k=1$일 때의 그래프 중 $y$가 $x$의 함수가 아닌 것을 밝히고, 모든 $k$의 그래프가 함께 지나는 점을 빠짐없이 설명하시오.",
      "$k$의 값에 따라 달라지는 방정식 $(k-1)(x-@)+k(y-@)=0$이 있다. $k=0$과 $k=1$일 때의 그래프 중 $y$가 $x$의 함수가 아닌 것을 밝히고, 모든 $k$의 그래프가 함께 지나는 점을 빠짐없이 설명하시오.",
    ],
    givens: (i, b) => [i + 2, i + (b ? 13 : 4)],
    explain([a, b], reverse) {
      const k = reverse ? 0 : 1;
      return response(
        `$k=${k}$일 때 함수가 아니다. 공통점 $(${a},${b})$`,
        `어느 $k$에서도 두 계수 $k$와 $k-1$은 동시에 영이 되지 않으므로 각 방정식의 그래프는 직선이다.`,
        mark(
          `$k=${1 - k}$이면 $x$항이 사라져 $y=${b}$이고 $k=${k}$이면 $y$항이 사라져 $x=${a}$이다.`,
          "특수한 값 하나를 넣고 남은 식을 적었다.",
          "두 그래프에서 고정된 좌표를 먼저 찾아도 된다.",
          "사라진 항의 문자를 영으로 정했다.",
        ),
        mark(
          `가로선 $y=${b}$에서는 각 $x$에 대응하는 값이 하나이다. 반면 $x=${a}$에서는 $y$가 어떤 값이어도 되므로 $k=${k}$일 때 함수가 아니다.`,
          "가로선과 세로선을 구별했다.",
          "같은 가로 좌표를 가진 서로 다른 두 점을 예로 들어도 된다.",
          "가로선도 일차함수가 아니므로 함수가 아니라 했다.",
        ),
        `모든 직선이 지나는 점이라면 이 두 직선에도 있어야 하므로 후보는 $(${a},${b})$뿐이다.`,
        mark(
          `이 점에서 $x-${a}=0$이고 $y-${b}=0$이다. 각 항이 $k$의 값과 관계없이 영이 되므로 $(${a},${b})$만 모든 직선 위에 있다.`,
          "두 특수한 직선의 교점을 구했다.",
          "서로 다른 두 값으로 후보를 구한 뒤 원식에 대입해도 된다.",
          "두 그래프만 확인하고 모든 경우라고 했다.",
        ),
      );
    },
    check([a, b], rev) {
      const pair = only(
        range(1, 30)
          .flatMap((x) => range(1, 30).map((y) => [x, y]))
          .filter(([x, y]) =>
            [2, 3].every(
              (k) =>
                (k - Number(rev)) * (x - a) + (k - Number(!rev)) * (y - b) ===
                0,
            ),
          ),
      );
      const [u, v] = pair,
        k = Number(!rev);
      return proof(
        `$k=${k}$일 때 함수가 아니다. 공통점 $(${u},${v})$`,
        [`x=${u}`, `y=${v}`],
        [`k=${k}`, `x=${u}`],
        [`(${u},${v})`, `x-${u}=0`, `y-${v}=0`],
      );
    },
  }),
  lesson("m2-lesson-middle-three-intersections", {
    title: "세 직선의 교점이 두 곳뿐인 경우",
    difficulty: "심화중",
    insight:
      "고정된 두 직선의 교점을 찾고 세 번째 직선이 평행하거나 공통점을 지나는 경우를 나눠 서로 다른 교점을 센다.",
    branches: ["첫 직선과만 평행", "둘째 직선과만 평행"],
    prompt: [
      "세 직선 $y=x+@$, $y=-x+@$와 $y=kx+@$가 있다. $k$는 양수이다. 서로 다른 교점이 정확히 두 개가 되는 $k$와 그 두 교점을 구하고 다른 값이 안 되는 이유를 설명하시오.",
      "세 직선 $y=x+@$, $y=-x+@$와 $y=kx+@$가 있다. $k$는 음수이다. 서로 다른 교점이 정확히 두 개가 되는 $k$와 그 두 교점을 구하고 다른 값이 안 되는 이유를 설명하시오.",
    ],
    givens: (i, b) => [2 * i + 2, 2 * i + 12, 2 * i + (b ? 8 : 6)],
    explain([a, b, c], neg) {
      const x = (b - a) / 2,
        y = a + x,
        k = neg ? -1 : 1,
        t = neg ? (c - a) / 2 : (b - c) / 2,
        u = k * t + c;
      return response(
        `$k=${k}$, $(${x},${y})$, $(${t},${u})$`,
        mark(
          `앞 두 식에서 $x+${a}=-x+${b}$이므로 $2x=${b - a}$이다. 따라서 $x=${x}$, $y=${x}+${a}=${y}$이고 첫 교점은 $(${x},${y})$이다.`,
          "앞 두 식을 연립했다.",
          "두 식을 더해 세로 좌표를 먼저 찾아도 된다.",
          "절편만으로 교점을 정했다.",
        ),
        "세 번째 직선이 앞의 두 직선을 모두 만나면 두 만남이 같은 점이거나 서로 다른 점이다. 같은 점이면 세 직선이 한 점을 지나고 서로 다르면 첫 교점과도 달라 총 세 점이다.",
        mark(
          `따라서 한 직선과만 평행해야 한다. 절편 $${c}$는 앞의 두 절편과 다르고 기울기가 ${neg ? "음수" : "양수"}이므로 $k=${k}$만 가능하다.`,
          "평행한 두 직선이 필요함을 찾았다.",
          "기울기별로 교점 수를 표로 정리해도 된다.",
          "세 직선이 한 점을 지나면 두 교점으로 셌다.",
        ),
        neg
          ? `남는 두 식의 우변을 같게 놓으면 $x+${a}=-x+${c}$이므로 $2x=${c - a}$이다.`
          : `남는 두 식의 우변을 같게 놓으면 $x+${c}=-x+${b}$이므로 $2x=${b - c}$이다.`,
        mark(
          `따라서 $x=${t}$이고 $y=${t}+${neg ? a : c}=${u}$이다. 새 교점 $(${t},${u})$는 첫 교점과 달라 두 점이 된다.`,
          "남은 두 식을 연립했다.",
          "세 식에 교점의 좌표를 직접 넣어도 된다.",
          "평행한 두 직선의 교점을 구하려 했다.",
        ),
      );
    },
    check([a, b, c], neg) {
      const k = neg ? -1 : 1,
        values = [
          (x: number) => a + x,
          (x: number) => b - x,
          (x: number) => k * x + c,
        ];
      const points = range(-30, 30).flatMap((x) =>
        [...new Set(values.map((f) => f(x)))]
          .filter((y) => values.filter((f) => f(x) === y).length === 2)
          .map((y) => [x, y]),
      );
      requireCondition(points.length === 2);
      const [p, q] = [
        only(points.filter(([x, y]) => x + a === y && b - x === y)),
        only(points.filter(([x, y]) => k * x + c === y)),
      ].map((t) => `(${t.join(",")})`);
      return proof(`$k=${k}$, $${p}$, $${q}$`, p, [c, `k=${k}`], q);
    },
  }),
  lesson("m2-lesson-middle-opposite-bars", {
    title: "꼭짓점 양쪽의 평행한 가로대에서 길이 복원",
    difficulty: "심화중",
    insight:
      "내부와 연장선 위의 두 닮음을 따로 세워 각각의 가로대 길이와 꼭짓점까지 길이의 비를 통일한다.",
    branches: ["안쪽 선분이 더 김", "바깥쪽 선분이 더 김"],
    prompt: [
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=@$, $\\overline{\\mathrm{BC}}=@$이다. $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{AC}}$ 내부에 각각 $\\mathrm{D},\\mathrm{E}$를 잡고 두 변을 $\\mathrm{A}$ 너머로 연장하여 각각 $\\mathrm{F},\\mathrm{G}$를 잡았다. $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}\\parallel\\overline{\\mathrm{FG}}$이고 $\\overline{\\mathrm{DF}}=@$이다. $\\overline{\\mathrm{DE}}$가 $\\overline{\\mathrm{FG}}$보다 $@$ 길 때 두 평행한 선분 $\\overline{\\mathrm{DE}}$와 $\\overline{\\mathrm{FG}}$의 길이를 근거와 함께 구하시오.",
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}=@$, $\\overline{\\mathrm{BC}}=@$이다. $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{AC}}$ 내부에 각각 $\\mathrm{D},\\mathrm{E}$를 잡고 두 변을 $\\mathrm{A}$ 너머로 연장하여 각각 $\\mathrm{F},\\mathrm{G}$를 잡았다. $\\overline{\\mathrm{DE}}\\parallel\\overline{\\mathrm{BC}}\\parallel\\overline{\\mathrm{FG}}$이고 $\\overline{\\mathrm{DF}}=@$이다. $\\overline{\\mathrm{FG}}$가 $\\overline{\\mathrm{DE}}$보다 $@$ 길 때 두 평행한 선분 $\\overline{\\mathrm{DE}}$와 $\\overline{\\mathrm{FG}}$의 길이를 근거와 함께 구하시오.",
    ],
    givens: (i) => [5 * (i + 5), 6 * (i + 5), 5 * (i + 3), 6 * (i + 1)],
    explain([a, b, s, d], outside) {
      const t = (b * s) / a,
        u = (t - d) / 2,
        v = t - u,
        x = outside ? u : v,
        y = t - x;
      return response(
        `$\\overline{\\mathrm{DE}}=${x}$, $\\overline{\\mathrm{FG}}=${y}$`,
        "안쪽에서 공통인 각과 평행선의 동위각으로 $\\triangle\\mathrm{ADE}$와 $\\triangle\\mathrm{ABC}$는 닮음이다.",
        mark(
          `따라서 $\\overline{\\mathrm{DE}}:\\overline{\\mathrm{AD}}=\\overline{\\mathrm{BC}}:\\overline{\\mathrm{AB}}=${b}:${a}=6:5$이다.`,
          "안쪽의 닮은 삼각형을 찾았다.",
          "닮음비로 두 가로대 중 하나를 문자로 나타내어도 된다.",
          "남은 조각을 대응변으로 보았다.",
        ),
        mark(
          "바깥의 $\\triangle\\mathrm{AFG}$와 $\\triangle\\mathrm{ABC}$도 맞꼭지각과 평행선의 엇각이 같아 닮음이다. 따라서 $\\overline{\\mathrm{FG}}:\\overline{\\mathrm{AF}}=6:5$이다.",
          "바깥의 맞꼭지각을 확인했다.",
          "안쪽과 바깥쪽의 삼각형을 바로 비교해도 된다.",
          "연장선에서는 대응하는 변의 순서를 뒤집었다.",
        ),
        `$\\mathrm{A}$가 두 점 사이에 있어 $\\overline{\\mathrm{AD}}+\\overline{\\mathrm{AF}}=${s}$이다. 위의 두 비에 따라 $\\overline{\\mathrm{DE}}+\\overline{\\mathrm{FG}}=${s}\\times\\frac{6}{5}=${t}$이다.`,
        `합에서 차를 빼면 짧은 쪽의 두 배이다. 따라서 짧은 쪽은 $(${t}-${d})\\div2=${u}$이고 긴 쪽은 $${u}+${d}=${v}$이다.`,
        mark(
          `${outside ? "바깥" : "안"}쪽이 길다고 했으므로 $\\overline{\\mathrm{DE}}=${x}$, $\\overline{\\mathrm{FG}}=${y}$이다. $\\overline{\\mathrm{DE}}$는 $\\overline{\\mathrm{BC}}$보다 짧아 내부 조건에도 맞는다.`,
          "합과 차에서 두 길이를 구했다.",
          "두 거리의 합으로 식을 세워 풀어도 된다.",
          "두 길이의 순서를 바꾸었다.",
        ),
      );
    },
    check([a, b, s, d], outside) {
      const v = only(
          range(1, a - 1).filter(
            (t) => b * (2 * t - s) === (outside ? -d : d) * a,
          ),
        ),
        x = (v * b) / a,
        y = ((s - v) * b) / a;
      requireCondition(b * 5 === a * 6);
      return proof(
        `$\\overline{\\mathrm{DE}}=${x}$, $\\overline{\\mathrm{FG}}=${y}$`,
        [`${b}:${a}=6:5`, "AD}}"],
        ["FG}", "AF}}=6:5"],
        [`DE}}=${x}$`, `FG}}=${y}$`],
      );
    },
  }),
  lesson("m2-lesson-middle-two-bisectors", {
    title: "내각과 외각의 이등분선 사이에서 밑변 복원",
    difficulty: "심화중",
    insight:
      "같은 비가 밑변의 안쪽에서는 두 부분의 합으로, 바깥에서는 두 거리의 차로 쓰임을 구별한다.",
    branches: [
      "외각의 이등분선이 오른쪽으로 만남",
      "외각의 이등분선이 왼쪽으로 만남",
    ],
    prompt:
      "삼각형 $\\mathrm{ABC}$에서 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{AC}}=@:@$이다. 꼭짓점 $\\mathrm{A}$의 내각과 외각의 이등분선이 직선 $\\overleftrightarrow{\\mathrm{BC}}$와 만나는 점을 각각 $\\mathrm{D},\\mathrm{E}$라 한다. $\\overline{\\mathrm{DE}}=@$일 때 $\\mathrm{E}$가 어느 꼭짓점 너머에 있는지 밝히고 $\\overline{\\mathrm{BC}}$와 $\\overline{\\mathrm{BD}}$의 길이를 구하시오.",
    givens: (i, b) => [b ? 2 : 3, b ? 3 : 2, 12 * (i + 2)],
    explain([a, b, t]) {
      const x = t / 12,
        end = a > b ? "C" : "B";
      return response(
        `$\\mathrm{${end}}$ 너머, $\\overline{\\mathrm{BC}}=${5 * x}$, $\\overline{\\mathrm{BD}}=${a * x}$`,
        mark(
          `내각의 이등분선에 의해 $\\overline{\\mathrm{BD}}:\\overline{\\mathrm{DC}}=${a}:${b}$이다. 두 길이를 $${a}x$, $${b}x$로 놓으면 $\\overline{\\mathrm{BC}}=5x$이다.`,
          "안쪽 두 조각의 비를 구했다.",
          "밑변 전체를 미지수로 놓아도 된다.",
          "내각을 반으로 나누므로 밑변도 반으로 나누었다.",
        ),
        `외각의 이등분선에 의해서도 $\\overline{\\mathrm{BE}}:\\overline{\\mathrm{CE}}=${a}:${b}$이다. 두 길이 중 $\\overline{\\mathrm{${a > b ? "CE" : "BE"}}}$가 짧다.`,
        mark(
          `따라서 $\\mathrm{E}$는 $\\mathrm{${end}}$ 너머이다. 바깥 두 거리의 차가 $\\overline{\\mathrm{BC}}=5x$이고 비의 차가 한 몫이므로 짧은 거리는 $2\\times5x=10x$이다.`,
          "외각의 이등분선이 놓인 쪽을 골랐다.",
          "두 거리 중 하나에서 밑변을 뺀 길이로 비례식을 써도 된다.",
          "외부에서 두 거리의 합이 밑변이라고 했다.",
        ),
        `$\\mathrm{D}$에서 $\\mathrm{${end}}$까지의 길이는 $2x$이다. 따라서 $\\overline{\\mathrm{DE}}=2x+10x=12x$이다.`,
        mark(
          `$12x=${t}$이므로 $x=${x}$이다. 따라서 $\\overline{\\mathrm{BC}}=5\\times${x}=${5 * x}$이고 $\\overline{\\mathrm{BD}}=${a}\\times${x}=${a * x}$이다.`,
          "두 이등분선 사이 길이를 식으로 나타냈다.",
          "먼 쪽 거리에서 안쪽의 긴 부분을 빼도 된다.",
          "안쪽과 바깥쪽의 한 몫이 같다고 가정했다.",
        ),
      );
    },
    check([a, b, t]) {
      const [L, e] = only(
          range(1, t)
            .flatMap((l) =>
              [(a * l) / (a + b) - t, (a * l) / (a + b) + t].map((v) => [l, v]),
            )
            .filter(
              ([l, v]) =>
                (v < 0 || v > l) && Math.abs(v) * b === Math.abs(v - l) * a,
            ),
        ),
        end = e < 0 ? "B" : "C",
        d = e + (e < 0 ? t : -t);
      return proof(
        `$\\mathrm{${end}}$ 너머, $\\overline{\\mathrm{BC}}=${L}$, $\\overline{\\mathrm{BD}}=${d}$`,
        [`${a}:${b}`, "5x"],
        [`\\mathrm{${end}}`, "10x"],
        [`=${L}$`, `=${d}$`],
      );
    },
  }),
  lesson("m2-lesson-middle-overlap-transversals", {
    title: "겹쳐 잰 두 구간과 평행선 네 개",
    difficulty: "심화중",
    insight:
      "두 측정의 공통 구간을 빼서 양 끝 길이의 차를 복원하고 다른 직선의 비로 세 구간을 모두 찾는다.",
    branches: ["첫 간격이 더 김", "마지막 간격이 더 김"],
    prompt:
      "네 평행선을 두 직선이 가로지른다. 같은 순서로 한 직선에서는 $\\mathrm{A},\\mathrm{B},\\mathrm{C},\\mathrm{D}$를, 다른 직선에서는 $\\mathrm{E},\\mathrm{F},\\mathrm{G},\\mathrm{H}$를 교점으로 얻었다. $\\overline{\\mathrm{AC}}=@$, $\\overline{\\mathrm{BD}}=@$, $\\overline{\\mathrm{EF}}=@$, $\\overline{\\mathrm{GH}}=@$이다. $\\overline{\\mathrm{BC}}$와 $\\overline{\\mathrm{FG}}$를 구하고 겹쳐 잰 길이를 이용한 이유를 설명하시오.",
    givens(i, b) {
      const r = i + 3,
        s = i + 4,
        v = (b ? 3 : 2) * r + 1;
      return [
        (b ? 2 : 3) * r + v,
        (b ? 3 : 2) * r + v,
        (b ? 2 : 3) * s,
        (b ? 3 : 2) * s,
      ];
    },
    explain([u, v, e, h]) {
      const a = e > h ? 3 : 2,
        b = 5 - a,
        d = Math.abs(u - v),
        z = u - a * d;
      return response(
        `$\\overline{\\mathrm{BC}}=${z}$, $\\overline{\\mathrm{FG}}=\\frac{${z * (e / a)}}{${d}}$`,
        mark(
          `평행선이므로 $\\overline{\\mathrm{AB}}:\\overline{\\mathrm{CD}}=\\overline{\\mathrm{EF}}:\\overline{\\mathrm{GH}}=${e}:${h}=${a}:${b}$이다.`,
          "대응하는 양 끝 구간을 찾았다.",
          "전체 비에서 가운데 항을 잠시 빼고 비교해도 된다.",
          "양쪽 직선의 순서를 한쪽에서만 뒤집었다.",
        ),
        "겹쳐 잰 두 길이에서 공통인 가운데 조각을 빼면 처음과 마지막 조각의 차만 남는다.",
        mark(
          `$\\overline{\\mathrm{AC}}$와 $\\overline{\\mathrm{BD}}$의 차는 $${Math.max(u, v)}-${Math.min(u, v)}=${d}$이다. 비의 차가 한 몫이므로 $\\overline{\\mathrm{AB}}=${a}\\times${d}=${a * d}$이다.`,
          "공통 부분의 길이가 사라짐을 밝혔다.",
          "양 끝을 각각 비율에 맞는 문자식으로 놓아도 된다.",
          "겹친 두 길이 자체의 비를 사용했다.",
        ),
        `따라서 $\\overline{\\mathrm{BC}}=${u}-${a * d}=${z}$이다. 양쪽의 한 몫은 각각 $${d}$와 $${e / a}$이다.`,
        mark(
          `가운데 조각의 비도 같으므로 $\\overline{\\mathrm{FG}}=${z}\\times\\frac{${e / a}}{${d}}=\\frac{${z * (e / a)}}{${d}}$이다.`,
          "한쪽 가운데 구간을 찾았다.",
          "겹친 구간 전체를 다른 직선으로 옮긴 후 빼도 된다.",
          "두 직선에서 대응하는 길이가 무조건 같다고 보았다.",
        ),
      );
    },
    check([u, v, e, h]) {
      const z = only(
          range(1, Math.min(u, v) - 1).filter(
            (m) => (u - m) * h === (v - m) * e,
          ),
        ),
        d = Math.abs(u - v),
        n = z * Math.abs(e - h);
      requireCondition(n * (v - z) === d * z * h);
      return proof(
        `$\\overline{\\mathrm{BC}}=${z}$, $\\overline{\\mathrm{FG}}=\\frac{${n}}{${d}}$`,
        [`${e}:${h}`, "CD}"],
        [`=${d}$`, `=${u - z}$`],
        [`${z}\\times`, `{${n}}{${d}}`],
      );
    },
  }),
  lesson("m2-lesson-middle-nested-parallels", {
    title: "두 번 접힌 중점 연결선의 합과 차",
    difficulty: "심화중",
    insight:
      "평행선을 이용해 주어지지 않은 두 중점을 차례로 확인하고 서로 다른 두 삼각형의 절반을 구분한다.",
    branches: ["두 선분의 합이 주어짐", "두 선분의 차가 주어짐"],
    prompt: [
      "삼각형 $\\mathrm{ABC}$에서 $\\mathrm{D}$는 $\\overline{\\mathrm{AB}}$의 중점이다. $\\mathrm{D}$를 지나 $\\overline{\\mathrm{BC}}$와 평행한 직선은 $\\overline{\\mathrm{AC}}$와 $\\mathrm{E}$에서 만난다. $\\overline{\\mathrm{AD}}$의 중점 $\\mathrm{P}$를 지나 $\\overline{\\mathrm{DE}}$와 평행한 직선은 $\\overline{\\mathrm{AE}}$와 $\\mathrm{Q}$에서 만난다. $\\overline{\\mathrm{DE}}+\\overline{\\mathrm{PQ}}=@$, $\\overline{\\mathrm{AC}}=@$일 때 $\\overline{\\mathrm{BC}}$와 $\\overline{\\mathrm{QC}}$를 근거와 함께 구하시오.",
      "삼각형 $\\mathrm{ABC}$에서 $\\mathrm{D}$는 $\\overline{\\mathrm{AB}}$의 중점이다. $\\mathrm{D}$를 지나 $\\overline{\\mathrm{BC}}$와 평행한 직선은 $\\overline{\\mathrm{AC}}$와 $\\mathrm{E}$에서 만난다. $\\overline{\\mathrm{AD}}$의 중점 $\\mathrm{P}$를 지나 $\\overline{\\mathrm{DE}}$와 평행한 직선은 $\\overline{\\mathrm{AE}}$와 $\\mathrm{Q}$에서 만난다. $\\overline{\\mathrm{DE}}-\\overline{\\mathrm{PQ}}=@$, $\\overline{\\mathrm{AC}}=@$일 때 $\\overline{\\mathrm{BC}}$와 $\\overline{\\mathrm{QC}}$를 근거와 함께 구하시오.",
    ],
    givens: (i, b) => [(i + (b ? 13 : 4)) * (b ? 1 : 3), 4 * (i + 6)],
    explain([k, s], diff) {
      const u = k / (diff ? 1 : 3),
        w = s / 4;
      return response(
        `$\\overline{\\mathrm{BC}}=${4 * u}$, $\\overline{\\mathrm{QC}}=${3 * w}$`,
        mark(
          `삼각형 $\\mathrm{ABC}$에서 중점 $\\mathrm{D}$를 지나는 평행선은 다른 변의 중점 $\\mathrm{E}$를 지난다. 따라서 $\\overline{\\mathrm{AE}}=${s}\\div2=${2 * w}$이고 $\\overline{\\mathrm{DE}}$는 $\\overline{\\mathrm{BC}}$의 절반이다.`,
          "첫 평행선에서 중점을 확인했다.",
          "큰 삼각형에서 닮음비를 구해도 된다.",
          "평행하다는 조건 없이 중점을 정했다.",
        ),
        "삼각형 $\\mathrm{ADE}$에서도 같은 이유로 $\\mathrm{Q}$는 $\\overline{\\mathrm{AE}}$의 중점이다. $\\overline{\\mathrm{PQ}}$의 길이는 $\\overline{\\mathrm{DE}}$의 절반이다.",
        mark(
          `$\\overline{\\mathrm{PQ}}=x$라 하면 $\\overline{\\mathrm{DE}}=2x$이므로 $2x${diff ? "-" : "+"}x=${k}$이다. 따라서 $x=${u}$이다.`,
          "작은 삼각형에서 중점 연결선의 비를 정했다.",
          "큰 삼각형의 밑변을 미지수로 잡아도 된다.",
          "두 선분을 모두 원래 밑변의 절반으로 보았다.",
        ),
        `원래 밑변은 $\\overline{\\mathrm{DE}}$의 두 배이므로 $\\overline{\\mathrm{BC}}=4\\times${u}=${4 * u}$이다.`,
        `한편 $\\overline{\\mathrm{AQ}}=${2 * w}\\div2=${w}$이다.`,
        mark(
          `$\\overline{\\mathrm{QC}}$는 $\\overline{\\mathrm{AC}}$에서 $\\overline{\\mathrm{AQ}}$를 뺀 부분이므로 $${s}-${w}=${3 * w}$이다.`,
          "두 번째 중점까지의 길이를 구했다.",
          "두 조각을 더해도 된다.",
          "두 번째 중점을 큰 변의 중점으로 보았다.",
        ),
      );
    },
    check([k, s], diff) {
      const b = only(
          range(1, 150).filter((t) => t / 2 + ((diff ? -1 : 1) * t) / 4 === k),
        ),
        v = only(range(1, s).filter((j) => s - j === j - s / 2));
      return proof(
        `$\\overline{\\mathrm{BC}}=${b}$, $\\overline{\\mathrm{QC}}=${v}$`,
        [`=${s / 2}$`, "절반"],
        [`=${k}$`, `x=${b / 4}`],
        `${s}-${s - v}=${v}`,
      );
    },
  }),
  lesson("m2-lesson-middle-nested-centres", {
    title: "한 중선 위에 놓이는 두 무게중심의 순서와 넓이",
    difficulty: "심화중",
    insight:
      "두 삼각형에 공통인 변의 중점을 찾고 중선의 분할과 넓이의 삼등분을 각각 두 번 적용한다.",
    branches: [
      "두 무게중심 사이의 거리",
      "원래 꼭짓점에서 둘째 무게중심까지의 거리",
    ],
    prompt: [
      "삼각형 $\\mathrm{ABC}$의 무게중심은 $\\mathrm{G}$이고 삼각형 $\\mathrm{ABG}$의 무게중심은 $\\mathrm{H}$이다. $\\overline{\\mathrm{AB}}$의 중점이 $\\mathrm{M}$이고 $\\overline{\\mathrm{GH}}=@$이다. 삼각형 $\\mathrm{ABH}$의 넓이가 $@$일 때 네 점 $\\mathrm{C},\\mathrm{G},\\mathrm{H},\\mathrm{M}$의 순서와 $\\overline{\\mathrm{CM}}$의 길이, 삼각형 $\\mathrm{ABC}$의 넓이를 설명하시오.",
      "삼각형 $\\mathrm{ABC}$의 무게중심은 $\\mathrm{G}$이고 삼각형 $\\mathrm{ABG}$의 무게중심은 $\\mathrm{H}$이다. $\\overline{\\mathrm{AB}}$의 중점이 $\\mathrm{M}$이고 $\\overline{\\mathrm{CH}}=@$이다. 삼각형 $\\mathrm{ABH}$의 넓이가 $@$일 때 네 점 $\\mathrm{C},\\mathrm{G},\\mathrm{H},\\mathrm{M}$의 순서와 $\\overline{\\mathrm{CM}}$의 길이, 삼각형 $\\mathrm{ABC}$의 넓이를 설명하시오.",
    ],
    givens: (i, b) => [(i + (b ? 11 : 2)) * (b ? 8 : 2), i + (b ? 6 : 4)],
    explain([d, a], far) {
      const x = d / (far ? 8 : 2);
      return response(
        `$\\mathrm{C},\\mathrm{G},\\mathrm{H},\\mathrm{M}$ 순서, $\\overline{\\mathrm{CM}}=${9 * x}$, 넓이 $${9 * a}$`,
        mark(
          "두 삼각형에서 공통인 변의 중점은 $\\mathrm{M}$이다. 첫 중선 $\\overline{\\mathrm{CM}}$의 내부에 $\\mathrm{G}$가 있고 둘째 중선 $\\overline{\\mathrm{GM}}$의 내부에 $\\mathrm{H}$가 있어 순서는 $\\mathrm{C},\\mathrm{G},\\mathrm{H},\\mathrm{M}$이다.",
          "공통인 중점을 찾았다.",
          "무게중심을 지나는 두 중선을 차례로 표시해도 된다.",
          "두 번째 중선을 첫 중선 전체로 보았다.",
        ),
        "무게중심은 꼭짓점에서부터 중선을 $2:1$로 나눈다. $\\overline{\\mathrm{HM}}=x$로 놓으면 $\\overline{\\mathrm{GH}}=2x$, $\\overline{\\mathrm{GM}}=3x$, $\\overline{\\mathrm{CG}}=6x$이다.",
        mark(
          `따라서 ${far ? "$\\overline{\\mathrm{CH}}=6x+2x=8x$" : "$\\overline{\\mathrm{GH}}=2x$"}에서 $${far ? 8 : 2}x=${d}$이므로 $x=${x}$이다. 중선 전체는 $\\overline{\\mathrm{CM}}=9\\times${x}=${9 * x}$이다.`,
          "한 무게중심의 길이 비를 적용했다.",
          "중선 전체의 몇 분의 몇인지 나타내어도 된다.",
          "짧은 쪽을 꼭짓점에 붙였다.",
        ),
        "무게중심에서 세 꼭짓점을 이으면 넓이가 같은 세 삼각형이 된다. 이를 작은 삼각형과 큰 삼각형에 한 번씩 적용한다.",
        `삼각형 $\\mathrm{ABG}$의 넓이는 $3\\times${a}=${3 * a}$이다.`,
        mark(
          `삼각형 $\\mathrm{ABC}$의 넓이는 다시 그 세 배이므로 $3\\times${3 * a}=${9 * a}$이다.`,
          "작은 삼각형의 넓이에서 한 번 거슬러 올라갔다.",
          "밑변이 같고 나머지 꼭짓점이 한 중선 위에 있으므로 높이의 비를 써도 된다.",
          "두 번의 삼등분을 더해 육등분으로 보았다.",
        ),
      );
    },
    check([d, a], far) {
      const m = only(
          range(1, 300).filter((t) => {
            const g = t / 3,
              h = g / 3;
            return (far ? t : g) - h === d;
          }),
        ),
        s = only(range(1, 200).filter((q) => (q * m) / 9 === a * m));
      return proof(
        `$\\mathrm{C},\\mathrm{G},\\mathrm{H},\\mathrm{M}$ 순서, $\\overline{\\mathrm{CM}}=${m}$, 넓이 $${s}$`,
        "\\mathrm{C},\\mathrm{G},\\mathrm{H},\\mathrm{M}",
        [`x=${m / 9}`, `=${m}$`],
        `=${s}$`,
      );
    },
  }),
  lesson("m2-lesson-middle-unknown-hypotenuse", {
    title: "빗변 표시가 지워진 피타고라스 수 복원",
    difficulty: "심화중",
    insight:
      "큰 쪽의 주어진 변이 빗변일 때와 아닐 때를 모두 점검하고 연속한 제곱수로 한 경우를 배제한다.",
    branches: ["누락된 변이 빗변", "주어진 긴 변이 빗변"],
    prompt:
      "세 변의 길이가 모두 자연수인 직각삼각형에서 두 길이 $@$와 $@$만 알려져 있다. 나머지 길이를 구하시오. 어느 것이 빗변인지 미리 정하지 말고 불가능한 경우에는 이웃한 두 자연수의 제곱으로 설명하시오.",
    givens: (i, b) => [(i + 2) * (b ? 4 : 3), (i + 2) * (b ? 5 : 4)],
    explain([a, b]) {
      const sum = a * a + b * b,
        diff = b * b - a * a,
        leg = Number.isInteger(Math.sqrt(diff)),
        z = leg ? sum : diff,
        r = Math.floor(Math.sqrt(z)),
        v = Math.sqrt(leg ? diff : sum);
      return response(
        `나머지 길이 $${v}$, 빗변 $${leg ? b : v}$`,
        `빗변은 세 변 중 가장 길므로 $${a}$는 빗변일 수 없다. 남은 변을 $x$라 하고 두 경우를 살핀다.`,
        mark(
          `$x$가 빗변이면 $x^2=${a}^2+${b}^2=${sum}$이다. $${b}$가 빗변이면 $x^2=${b}^2-${a}^2=${diff}$이다.`,
          "한 경우에 맞는 제곱의 관계를 썼다.",
          "세 변 위 정사각형의 넓이 관계를 사용해도 된다.",
          "알려진 두 변이 직각을 낀다고 단정했다.",
        ),
        `$${r}^2=${r * r}$이고 $${r + 1}^2=${(r + 1) ** 2}$이다.`,
        mark(
          `$${r * r}<${z}<${(r + 1) ** 2}$이므로 $x^2=${z}$을 만족하는 자연수는 없다. 따라서 ${leg ? "빠진 변" : "주어진 긴 변"}이 빗변인 경우는 제외한다.`,
          "이웃한 두 제곱수를 찾았다.",
          "자연수의 제곱을 작은 것부터 확인해도 된다.",
          "가까운 자연수로 반올림했다.",
        ),
        `남은 경우에는 $x^2=${v * v}=${v}^2$이고 길이는 양수이므로 $x=${v}$이다.`,
        mark(
          `실제로 $${a}^2+${leg ? v : b}^2=${leg ? b : v}^2$이고 두 짧은 변의 합이 빗변보다 크다. 따라서 나머지 길이는 $${v}$이다.`,
          "남은 제곱에 맞는 양의 길이를 구했다.",
          "세 수를 피타고라스 정리의 역에 대입해도 된다.",
          "음의 값도 길이로 썼다.",
        ),
      );
    },
    check([a, b]) {
      const x = only(
          range(1, a + b - 1).filter(
            (t) => a * a + b * b + t * t === 2 * Math.max(a, b, t) ** 2,
          ),
        ),
        h = Math.max(b, x),
        m = h === b ? a * a + b * b : b * b - a * a;
      const r = only(
        range(1, a + b).filter((t) => t * t < m && m < (t + 1) ** 2),
      );
      return proof(
        `나머지 길이 $${x}$, 빗변 $${h}$`,
        [`=${a * a + b * b}$`, `=${b * b - a * a}$`],
        `${r * r}<${m}<${(r + 1) ** 2}`,
        [x, `=${h}^2`],
      );
    },
  }),
  lesson("m2-lesson-middle-four-places", {
    title: "네 자리에 꼭 들어갈 두 사람의 위치 제한",
    difficulty: "심화중",
    insight:
      "먼저 필요한 두 자리의 모양을 빠짐없이 나누고 자리를 바꾸는 경우와 남은 사람의 순서를 각각 센다.",
    branches: ["두 사람이 이웃하지 않음", "두 사람 중 정확히 한 명만 끝에 섬"],
    prompt: [
      "학생 $@$명 중 네 명을 뽑아 한 줄로 세운다. 민아와 준호가 모두 포함되되 서로 이웃하지 않도록 세우는 경우의 수를 구하고 중복이 없는 이유를 설명하시오.",
      "학생 $@$명 중 네 명을 뽑아 한 줄로 세운다. 민아와 준호가 모두 포함되되 두 사람 중 정확히 한 명만 줄의 맨 앞이나 맨 뒤에 서는 경우의 수를 구하고 중복이 없는 이유를 설명하시오.",
    ],
    givens: (i) => [i + 5],
    explain([n], end) {
      const k = end ? 4 : 3,
        v = (n - 2) * (n - 3);
      return response(
        `$${2 * k * v}$가지`,
        "왼쪽부터 네 자리에 차례로 번호를 붙이고 두 사람이 설 자리만 먼저 정한다.",
        mark(
          end
            ? "한 자리는 양 끝 $1,4$ 중 하나이고 다른 자리는 가운데 $2,3$ 중 하나이다. 자리의 짝은 $2\\times2=4$가지이다."
            : "앞쪽 자리가 첫째이면 뒤쪽은 셋째 또는 넷째이다. 앞쪽이 둘째이면 뒤쪽은 넷째뿐이다. 따라서 자리의 짝은 $(1,3),(1,4),(2,4)$의 $3$가지이다.",
          "조건에 맞는 자리의 짝을 하나 찾았다.",
          "조건에 맞지 않는 짝을 먼저 제외해도 된다.",
          "두 사람의 자격과 자리의 짝을 섞어 중복했다.",
        ),
        mark(
          `자리 한 쌍마다 민아와 준호가 자리를 바꿀 수 있다. 두 사람의 배치는 $${k}\\times2=${2 * k}$가지이다.`,
          "한 자리의 주인을 정했다.",
          "두 사람 중 한 명의 위치를 먼저 골라 세어도 된다.",
          "두 사람을 바꾸어도 같은 줄이라고 했다.",
        ),
        `남은 두 자리에는 다른 $${n - 2}$명 중 한 명을 먼저 놓고 나머지 $${n - 3}$명 중 한 명을 놓아 $${n - 2}\\times${n - 3}=${v}$가지이다.`,
        "완성된 줄을 보면 두 사람이 서 있는 자리와 그 순서, 나머지 두 사람의 순서가 모두 하나로 정해진다.",
        mark(
          `따라서 중복 없이 $${2 * k}\\times${v}=${2 * k * v}$가지이다.`,
          "남은 두 자리에 들어갈 사람을 순서 있게 셌다.",
          "고정된 두 사람 이외의 배치부터 세어도 된다.",
          "남은 사람의 순서를 구별하지 않았다.",
        ),
      );
    },
    check([n], end) {
      const slots = range(1, 4),
        ordered = slots.flatMap((a) =>
          slots
            .filter(
              (b) =>
                a !== b &&
                (end
                  ? (a === 1 || a === 4) !== (b === 1 || b === 4)
                  : Math.abs(a - b) > 1),
            )
            .map((b) => [a, b]),
        ),
        v = range(1, n - 2).reduce((s) => s + (n - 3), 0),
        t = v * ordered.length;
      return proof(
        `$${t}$가지`,
        end ? `=${ordered.length / 2}$` : ordered.length / 2,
        `=${ordered.length}$`,
        [`\\times${v}=`, `=${t}$`],
      );
    },
  }),
];
