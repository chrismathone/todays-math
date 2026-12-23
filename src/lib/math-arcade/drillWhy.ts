/**
 * 중등 연산 유형마다 «푸는 길» 한 줄 — 유형 계산에서 틀렸거나 모르겠다고 한 뒤에만 보인다.
 * 그 학년에서 배우는 말과 도구로만 쓴다. 답이나 그 문항의 수는 적지 않는다(유형마다 하나라 문항을 모른다).
 * 앞에서부터 처음 맞는 줄을 쓴다 — 좁은 것을 위에 둔다. 빠진 중등 유형이 없는지는 시험이 센다.
 */
const WHY: readonly (readonly [RegExp, string])[] = [
  /* ── 중1 수와 연산 ── */
  [
    /^m1-prime-factorization$/,
    "작은 소수부터 차례로 나누고, 몫이 소수가 되면 나눈 수와 마지막 몫을 곱으로 써요. 처음부터 소수이면 그 수를 그대로 써요.",
  ],
  [
    /^m1-(?:divisor-count|number-of-divisors|divisors?-)/,
    "소인수분해한 뒤 지수마다 1을 더해 모두 곱하면 약수의 개수예요.",
  ],
  [
    /^m1-(?:factor-gcd|gcd|greatest)/,
    "소인수분해해서 공통인 소인수를 모으고, 지수는 작은 쪽을 골라요.",
  ],
  [
    /^m1-(?:factor-lcm|lcm|least)/,
    "소인수분해해서 나온 소인수를 모두 모으고, 지수는 큰 쪽을 골라요.",
  ],
  [
    /^m1-square-multiplier$/,
    "소인수분해해서 지수가 홀수인 소인수를 찾아요. 그 소인수를 한 번씩 곱한 수가 가장 작은 $a$예요. 그 수를 곱하거나 그 수로 나누면 모든 지수가 짝수가 돼요.",
  ],
  [
    /^m1-(?:square|perfect)/,
    "소인수분해해서 지수가 홀수인 소인수를 찾아요. 모든 지수가 짝수가 되면 제곱수예요.",
  ],
  [
    /^m1-negative-square$/,
    "괄호가 없으면 수만 거듭제곱한 뒤 $-$를 붙이고, 괄호가 있으면 $-$까지 지수만큼 곱해요. $-2^{2}=-4$, $(-2)^{2}=4$, $(-2)^{3}=-8$이에요.",
  ],
  [/^m1-integer-power$/, "음수를 짝수 번 곱하면 $+$, 홀수 번 곱하면 $-$예요."],
  [
    /^m1-reciprocal$/,
    "역수는 곱해서 1이 되는 수예요. 소수는 분수로 고치고 정수는 분모를 1로 본 뒤, 부호는 그대로 두고 분자와 분모를 바꿔요.",
  ],
  [/^m1-absolute-value$/, "절댓값은 0까지의 거리라 부호를 뗀 수예요."],
  [
    /^m1-additive-opposite$/,
    "0에서 같은 거리만큼 반대쪽에 있는 수예요. 부호만 바꿔요.",
  ],
  [
    /^m1-integer-rational-quotient$/,
    "나눗셈을 분수로 쓰고 약분해요. 부호가 같으면 $+$, 다르면 $-$예요.",
  ],
  [
    /^m1-decimal-fraction-mixed$/,
    "소수를 분수로 고쳐요. 덧셈·뺄셈은 통분하고, 곱셈은 분자끼리 분모끼리 곱하고, 나눗셈은 역수를 곱해요.",
  ],
  [
    /^m1-integer-multiply$/,
    "부호부터 정해요. 같으면 $+$, 다르면 $-$. 그다음 절댓값끼리 곱해요.",
  ],
  [/^m1-integer-subtract$/, "빼는 수의 부호를 바꾸어 덧셈으로 고쳐요."],
  [
    /^m1-(?:rational|integer-fraction)-add$/,
    "분모가 다르면 통분해요. 부호가 같으면 절댓값을 더하고, 다르면 큰 절댓값에서 작은 절댓값을 빼요. 부호는 절댓값이 큰 쪽을 따라요.",
  ],
  [
    /^m1-(?:integer|rational|integer-fraction)-(?:multiply|divide)$/,
    "부호부터 정해요. 같으면 $+$, 다르면 $-$. 나눗셈은 역수를 곱해요.",
  ],
  [
    /^m1-(?:integer|rational|integer-fraction)-subtract$/,
    "빼는 수의 부호를 바꾸어 덧셈으로 고쳐요. 분수는 통분해요.",
  ],
  [
    /^m1-(?:integer|rational|integer-fraction)-add$/,
    "부호가 같으면 절댓값을 더하고, 다르면 큰 절댓값에서 작은 절댓값을 빼요. 부호는 절댓값이 큰 쪽을 따라요.",
  ],
  [
    /^m1-integer-add-chain/,
    "뺄셈을 덧셈으로 고친 뒤 양수끼리, 음수끼리 모아서 더해요.",
  ],
  [
    /^m1-(?:integer-(?:mixed|power)|numeric|rational-grouped)/,
    "괄호 안을 먼저, 그다음 거듭제곱 → 곱셈·나눗셈 → 덧셈·뺄셈의 차례로 계산해요. 같은 차례끼리는 앞에서부터 해요.",
  ],

  /* ── 중1 문자와 식 · 일차방정식 ── */
  [
    /^m1-(?:rational-)?like-terms$/,
    "문자와 차수가 같은 항은 계수끼리만 더해요.",
  ],
  [
    /^m1-linear-scalar-multiply$/,
    "괄호 앞의 수를 괄호 안의 모든 항에 곱해요. 부호도 같이 곱해요.",
  ],
  [
    /^m1-linear-scalar-divide$/,
    "괄호 안의 모든 항을 나누는 수로 각각 나눠요. 부호도 같이 정해요.",
  ],
  [
    /^m1-linear-subtract$/,
    "빼는 괄호를 풀 때 괄호 안의 모든 부호를 바꾼 뒤 동류항끼리 모아요.",
  ],
  [
    /^m1-linear-fraction-combine$/,
    "통분해서 분자끼리 괄호째 더하거나 빼요. 빼는 괄호는 안의 부호를 모두 바꿔요. 마지막에 약분해요.",
  ],
  [
    /^m1-linear-(?:add|distribute)/,
    "분배법칙으로 괄호를 풀고 동류항끼리 모아요.",
  ],
  [
    /^m1-.*substitution/,
    "문자 자리에 수를 괄호째 넣어요. 음수를 넣을 때 괄호를 빠뜨리지 않아요.",
  ],
  [
    /^m1-linear-equation-missing-coefficient$/,
    "해를 $x$에 넣으면 등식이 맞아야 해요. $k$에 대한 방정식이 돼요.",
  ],
  [
    /^m1-linear-equation-(?:fraction|decimal)$/,
    "양변에 같은 수를 곱해 계수를 정수로 고친 뒤 풀어요. 모든 항에 곱해요.",
  ],
  [
    /^m1-linear-equation/,
    "괄호를 풀고 $x$가 있는 항은 왼쪽, 수는 오른쪽으로 옮겨요. 옮긴 항은 부호가 바뀌어요. 마지막에 $x$의 계수로 양변을 나눠요.",
  ],

  /* ── 중1 좌표 · 비례 ── */
  [/^m1-fd-reflect-x/, "$x$축에 대하여 대칭이면 $y$좌표의 부호만 바뀌어요."],
  [/^m1-fd-reflect-y/, "$y$축에 대하여 대칭이면 $x$좌표의 부호만 바뀌어요."],
  [
    /^m1-fd-reflect-origin/,
    "원점에 대하여 대칭이면 $x$좌표와 $y$좌표의 부호가 모두 바뀌어요.",
  ],
  [/^m1-fd-distance-x-axis$/, "$x$축까지의 거리는 $y$좌표의 절댓값이에요."],
  [/^m1-fd-distance-y-axis$/, "$y$축까지의 거리는 $x$좌표의 절댓값이에요."],
  [
    /^m1-fd-(?:horizontal|vertical)-distance$/,
    "좌표가 같은 쪽은 두고, 다른 쪽 좌표의 큰 값에서 작은 값을 빼요.",
  ],
  [
    /^m1-fd-direct-constant$/,
    "정비례 $y=ax$에서는 $x$가 0이 아닐 때 $\\frac{y}{x}$가 늘 $a$예요.",
  ],
  [
    /^m1-fd-direct/,
    "정비례 관계의 식에 아는 값을 넣고 남은 문자에 대해 풀어요.",
  ],
  [
    /^m1-fd-inverse-constant$/,
    "반비례 $y=\\frac{a}{x}$에서는 $xy$가 늘 $a$예요.",
  ],
  [
    /^m1-fd-inverse/,
    "반비례에서는 $x$와 $y$의 곱이 늘 같아요. 그 곱을 아는 값으로 나눠요.",
  ],

  /* ── 중1 도형 ── */
  [
    /^m1-parallel-angle$/,
    "평행선에서 동위각과 엇각은 크기가 같고, 한 직선 위의 두 각을 더하면 $180^{\\circ}$예요.",
  ],
  [
    /^m1-polygon-vertex-diagonals$/,
    "$n$각형의 한 꼭짓점에서는 자기 자신과 이웃한 두 점을 뺀 $(n-3)$개를 그어요.",
  ],
  [
    /^m1-polygon-fan-triangles$/,
    "$n$각형은 한 꼭짓점에서 그은 대각선으로 삼각형 $(n-2)$개로 나뉘어요.",
  ],
  [
    /^m1-polygon-sides-vertex-diagonals$/,
    "한 꼭짓점에서 그은 대각선은 $(n-3)$개예요. 거기에 3을 더해요.",
  ],
  [
    /^m1-polygon-sides-fan-triangles$/,
    "나뉜 삼각형은 $(n-2)$개예요. 거기에 2를 더해요.",
  ],
  [
    /^m1-polygon-sides-sum$/,
    "내각의 크기의 합을 $180^{\\circ}$로 나누면 $n-2$예요.",
  ],
  [
    /^m1-triangle-(?:interior-)?exterior$/,
    "삼각형의 한 외각은 이웃하지 않는 두 내각의 합과 같아요.",
  ],
  [
    /^m1-polygon-sum$/,
    "$n$각형의 내각의 크기의 합은 $180^{\\circ}\\times(n-2)$예요.",
  ],
  [
    /^m1-polygon-interior$/,
    "내각의 합 $180^{\\circ}\\times(n-2)$를 $n$으로 나눠요.",
  ],
  [
    /^m1-polygon-exterior$/,
    "외각의 크기의 합은 늘 $360^{\\circ}$예요. 정$n$각형이면 $n$으로 나눠요.",
  ],
  [
    /^m1-polygon-sides-interior$/,
    "한 외각은 $180^{\\circ}$에서 내각을 뺀 것이에요. $360^{\\circ}$를 한 외각으로 나눠요.",
  ],
  [
    /^m1-polygon-sides-exterior$/,
    "외각의 합 $360^{\\circ}$를 한 외각으로 나누면 변의 수예요.",
  ],
  [
    /^m1-polygon-(?:sides-)?diagonals$/,
    "$n$각형의 대각선은 모두 $\\frac{n(n-3)}{2}$개예요.",
  ],
  [/^m1-circle-circumference$/, "원의 둘레는 $2\\pi r$예요."],
  [/^m1-circle-area$/, "원의 넓이는 $\\pi r^{2}$이에요."],
  [
    /^m1-circle-radius-circumference$/,
    "둘레 $2\\pi r$를 $2\\pi$로 나누면 반지름이에요.",
  ],
  [
    /^m1-circle-radius-area$/,
    "넓이를 $\\pi$로 나누면 $r^{2}$이에요. 제곱해서 그 수가 되는 양수를 찾아요.",
  ],
  [
    /^m1-sector-area-arc$/,
    "호의 길이가 $l$이면 부채꼴의 넓이는 $\\frac{1}{2}rl$이에요.",
  ],
  [
    /^m1-sector-arc$/,
    "호의 길이는 원의 둘레 $2\\pi r$에 $\\frac{(중심각)}{360}$을 곱해요.",
  ],
  [
    /^m1-sector-area$/,
    "부채꼴의 넓이는 원의 넓이 $\\pi r^{2}$에 $\\frac{(중심각)}{360}$을 곱해요.",
  ],
  [
    /^m1-sector-perimeter$/,
    "부채꼴의 둘레는 호의 길이에 반지름 두 개를 더해요.",
  ],
  [
    /^m1-sector-angle-arc$/,
    "호의 길이가 원의 둘레의 몇 분의 몇인지 구해 $360^{\\circ}$에 곱해요.",
  ],
  [
    /^m1-sector-angle-area$/,
    "부채꼴의 넓이가 원의 넓이의 몇 분의 몇인지 구해 $360^{\\circ}$에 곱해요.",
  ],
  [
    /^m1-sector-radius-arc$/,
    "$2\\pi r\\times\\frac{(중심각)}{360}$이 호의 길이가 되는 $r$를 찾아요.",
  ],
  [
    /^m1-sector-radius-area$/,
    "$\\pi r^{2}\\times\\frac{(중심각)}{360}$이 넓이가 되는 $r$를 찾아요.",
  ],
  [
    /^m1-(?:prism|frustum)-faces-count$/,
    "옆면이 밑면의 변의 수만큼 있고 밑면이 2개 있어요.",
  ],
  [
    /^m1-(?:prism|frustum)-base-from-faces$/,
    "면의 수에서 밑면 2개를 빼면 옆면의 수, 곧 밑면의 변의 수예요.",
  ],
  [
    /^m1-(?:prism|frustum)-(?:edges-count|base-from-edges)$/,
    "모서리는 두 밑면과 옆면 사이에 변의 수만큼씩, 모두 3배예요.",
  ],
  [
    /^m1-(?:prism|frustum)-(?:vertices-count|base-from-vertices)$/,
    "꼭짓점은 두 밑면에 변의 수만큼씩, 모두 2배예요.",
  ],
  [
    /^m1-pyramid-(?:faces-count|base-from-faces)$/,
    "각뿔은 옆면이 밑면의 변의 수만큼, 밑면이 1개예요.",
  ],
  [
    /^m1-pyramid-(?:edges-count|base-from-edges)$/,
    "각뿔의 모서리는 밑면의 변의 수의 2배예요.",
  ],
  [
    /^m1-pyramid-(?:vertices-count|base-from-vertices)$/,
    "각뿔의 꼭짓점은 밑면의 꼭짓점에 뿔의 꼭짓점 하나를 더해요.",
  ],
  [/^m1-prism-volume$/, "기둥의 부피는 (밑넓이) × (높이)예요."],
  [
    /^m1-prism-(?:base-area|height)-volume$/,
    "기둥의 부피는 (밑넓이) × (높이)예요. 부피를 아는 쪽으로 나눠요.",
  ],
  [
    /^m1-prism-surface$/,
    "겉넓이는 밑넓이의 2배에 옆넓이 (밑면의 둘레) × (높이)를 더해요.",
  ],
  [
    /^m1-prism-base-area-surface$/,
    "겉넓이에서 옆넓이 (밑면의 둘레) × (높이)를 빼고 2로 나눠요.",
  ],
  [
    /^m1-prism-height-surface$/,
    "겉넓이에서 밑넓이의 2배를 빼면 옆넓이예요. 밑면의 둘레로 나눠요.",
  ],
  [/^m1-cylinder-volume$/, "원기둥의 부피는 $\\pi r^{2}h$예요."],
  [
    /^m1-cylinder-(?:height|radius)-volume$/,
    "원기둥의 부피 $\\pi r^{2}h$에 아는 값을 넣고 남은 것을 구해요.",
  ],
  [
    /^m1-cylinder-lateral$/,
    "옆면을 펼치면 가로가 밑면의 둘레인 직사각형이에요. 옆넓이는 $2\\pi rh$예요.",
  ],
  [
    /^m1-cylinder-(?:height|radius)-lateral$/,
    "옆넓이 $2\\pi rh$에 아는 값을 넣고 남은 것을 구해요.",
  ],
  [
    /^m1-cylinder-(?:height-)?surface$/,
    "원기둥의 겉넓이는 $2\\pi r^{2}+2\\pi rh$예요.",
  ],
  [
    /^m1-pyramid-volume$/,
    "뿔의 부피는 $\\frac{1}{3}$ × (밑넓이) × (높이)예요.",
  ],
  [
    /^m1-pyramid-(?:base-area|height)-volume$/,
    "뿔의 부피에 3을 곱한 뒤 아는 쪽으로 나눠요.",
  ],
  [
    /^m1-pyramid-surface$/,
    "정사각뿔의 겉넓이는 밑면 하나와 옆면 삼각형 4개의 넓이를 더해요.",
  ],
  [
    /^m1-pyramid-slant-surface$/,
    "겉넓이에서 밑넓이를 빼면 옆면 삼각형 4개의 넓이예요. 한 개의 넓이에서 높이를 구해요.",
  ],
  [/^m1-cone-volume$/, "원뿔의 부피는 $\\frac{1}{3}\\pi r^{2}h$예요."],
  [
    /^m1-cone-(?:height|radius)-volume$/,
    "원뿔의 부피 $\\frac{1}{3}\\pi r^{2}h$에 아는 값을 넣고 남은 것을 구해요.",
  ],
  [
    /^m1-cone-(?:generator-)?surface$/,
    "모선이 $l$인 원뿔의 겉넓이는 $\\pi r^{2}+\\pi rl$이에요.",
  ],
  [
    /^m1-cone-(?:(?:radius|generator)-)?lateral$/,
    "모선이 $l$인 원뿔의 옆넓이는 $\\pi rl$이에요.",
  ],
  [/^m1-sphere-(?:radius-)?surface$/, "구의 겉넓이는 $4\\pi r^{2}$이에요."],
  [
    /^m1-sphere-(?:radius-)?volume$/,
    "구의 부피는 $\\frac{4}{3}\\pi r^{3}$이에요.",
  ],

  /* ── 중1 · 중3 통계 ── */
  [/^m[13]-fd-data-mean$/, "자료를 모두 더해 자료의 개수로 나눠요."],
  [
    /^m[13]-fd-data-even-median$/,
    "작은 값부터 늘어놓고, 가운데 두 값의 평균을 구해요.",
  ],
  [
    /^m[13]-fd-(?:data|stem-leaf)-median$/,
    "작은 값부터 늘어놓았을 때 한가운데 있는 값이에요.",
  ],
  [/^m[13]-fd-data-mode$/, "가장 많이 나온 값이에요."],
  [
    /^m[13]-fd-data-missing-mean$/,
    "평균에 개수를 곱하면 자료의 합이에요. 거기서 아는 값을 모두 빼요.",
  ],
  [/^m[13]-fd-data-range$/, "가장 큰 값에서 가장 작은 값을 빼요."],
  [/^m1-fd-frequency-total$/, "도수를 모두 더하면 전체 수예요."],
  [
    /^m1-fd-frequency-relative$/,
    "상대도수는 그 계급의 도수를 전체 도수로 나눈 값이에요.",
  ],
  [/^m1-fd-frequency-percent$/, "상대도수를 구한 뒤 100을 곱해요."],
  [
    /^m1-fd-frequency-combined$/,
    "조건에 맞는 점수의 도수를 모두 더해요. «이상»은 그 값도 들어가요.",
  ],
  [/^m1-fd-frequency-missing$/, "전체 도수에서 아는 도수를 모두 빼요."],
  [
    /^m1-fd-relative-inverse-count$/,
    "도수는 전체 도수에 상대도수를 곱한 값이에요.",
  ],
  [
    /^m1-fd-relative-inverse-total$/,
    "전체 도수는 도수를 상대도수로 나눈 값이에요.",
  ],
  [/^m1-fd-class-midpoint$/, "계급값은 계급의 양 끝 값을 더해 2로 나눠요."],
  [
    /^m1-fd-discrete-frequency-mean$/,
    "(점수) × (도수)를 모두 더해 전체 도수로 나눠요.",
  ],

  /* ── 중2 수와 식 ── */
  [
    /^m2-recurring-pure-fraction$/,
    "순환마디의 숫자 개수만큼 분모에 9를 쓰고, 분자에는 순환마디를 써서 약분해요.",
  ],
  [
    /^m2-recurring-mixed-fraction$/,
    "분자는 전체 수에서 순환하지 않는 부분을 빼고, 분모는 순환하는 숫자만큼 9, 순환하지 않는 숫자만큼 0을 써요.",
  ],
  [
    /^m2-recurring-rational-operations$/,
    "순환소수를 먼저 분수로 고쳐요. 덧셈·뺄셈은 통분하고, 나눗셈은 역수를 곱해요.",
  ],
  [
    /^m2-recurring-nth-digit$/,
    "소수로 나타내 순환마디를 찾고, 순환이 시작된 뒤의 자리 수를 마디의 길이로 나눈 나머지를 봐요. 나머지가 0이면 마디의 마지막 숫자예요.",
  ],
  [
    /^m2-terminating-minimum-multiplier$/,
    "약분한 뒤 분모를 소인수분해해요. 2와 5가 아닌 소인수를 모두 없애는 수를 곱해요.",
  ],
  [
    /^m2-terminating-decimal-places$/,
    "분모를 소인수분해해 2와 5의 지수 중 큰 쪽이 소수점 아래 자릿수예요.",
  ],
  [
    /^m2-exponent-product-missing$/,
    "밑이 같은 거듭제곱의 곱은 지수끼리 더해요.",
  ],
  [
    /^m2-exponent-quotient-missing$/,
    "밑이 같은 거듭제곱의 나눗셈에서 앞의 지수가 더 크면, 앞의 지수에서 뒤의 지수를 빼요.",
  ],
  [/^m2-exponent-power-missing$/, "거듭제곱의 거듭제곱은 지수끼리 곱해요."],
  [
    /^m2-exponent-(?:base-match|equation)$/,
    "양쪽을 같은 밑의 거듭제곱으로 고친 뒤 지수를 견줘요.",
  ],
  [
    /^m2-power-digit-count$/,
    "2와 5를 같은 개수씩 묶어 $10^{n}$을 만들고, 남은 수의 자릿수에 $n$을 더해요.",
  ],
  [
    /^m2-(?:monomial-power|product-power-two-variable)$/,
    "괄호 안의 수와 문자를 모두 거듭제곱해요. 문자는 지수끼리 곱해요.",
  ],
  [
    /^m2-monomial-multiply$/,
    "계수는 계수끼리, 문자는 문자끼리 곱해요. 같은 문자는 지수를 더해요.",
  ],
  [
    /^m2-monomial-divide$/,
    "나누는 식을 분모로 써요. 계수는 약분하고, 같은 문자는 큰 지수에서 작은 지수를 빼요. 지수가 같으면 약분되어 1이에요.",
  ],
  [
    /^m2-monomial-mixed/,
    "나눗셈을 역수의 곱셈으로 고치고, 부호 → 계수 → 문자의 차례로 계산해요.",
  ],
  [
    /^m2-polynomial-monomial-multiply$/,
    "분배법칙으로 단항식을 다항식의 모든 항에 곱해요.",
  ],
  [
    /^m2-polynomial-monomial-divide$/,
    "다항식의 모든 항을 단항식으로 각각 나눠요.",
  ],
  [
    /^m2-polynomial-(?:two-variable-)?subtract$/,
    "빼는 식의 모든 항의 부호를 바꾸고 동류항끼리 모아요.",
  ],
  [
    /^m2-polynomial-(?:two-variable-)?add$/,
    "문자와 차수가 모두 같은 항끼리만 모아 계수를 더해요.",
  ],
  [
    /^m2-polynomial-nested-braces$/,
    "안쪽 괄호부터 차례로 풀어요. 괄호 앞이 $-$이면 안의 부호가 모두 바뀌어요.",
  ],
  [
    /^m2-expression-substitute$/,
    "식을 괄호째 넣고 분배법칙으로 푼 뒤 동류항끼리 모아요.",
  ],
  [
    /^m2-formula-rearrange$/,
    "구하는 문자가 있는 항만 왼쪽에 남기고 옮긴 뒤, 그 문자의 계수로 양변을 나눠요.",
  ],

  /* ── 중2 부등식 · 연립방정식 ── */
  [
    /^m2-inequality-integer-bound$/,
    "부등식을 먼저 풀고, 그 범위에 드는 정수를 수직선에서 찾아요. 끝 값이 들어가는지 봐요.",
  ],
  [
    /^m2-linear-inequality-fraction$/,
    "양변에 분모의 최소공배수를 곱해요. 음수로 나눌 때는 부등호의 방향을 바꿔요.",
  ],
  [
    /^m2-linear-inequality/,
    "일차방정식처럼 옮겨서 풀어요. 양변을 음수로 나누거나 곱하면 부등호의 방향이 바뀌어요.",
  ],
  [
    /^m2-simultaneous-equations-(?:fraction|decimal)$/,
    "두 식의 계수를 먼저 정수로 고친 뒤, 한 문자를 없애서 풀어요.",
  ],
  [
    /^m2-simultaneous-equations-substitution$/,
    "$y=\\cdots$ 꼴의 식을 다른 식의 $y$ 자리에 괄호째 넣어요.",
  ],
  [
    /^m2-simultaneous-equations/,
    "한 문자의 계수를 같게 맞춘 뒤 두 식을 더하거나 빼서 그 문자를 없애요.",
  ],
  [
    /^m2-system-missing-coefficient$/,
    "해를 $k$가 있는 식에 넣으면 등식이 맞아야 해요.",
  ],

  /* ── 중2 일차함수 ── */
  [/^m2-fd-linear-(?:value|input)$/, "아는 값을 식에 넣고 남은 문자를 구해요."],
  [
    /^m2-fd-linear-(?:coefficient|constant)$/,
    "그래프가 지나는 점의 좌표를 $x$, $y$에 넣으면 등식이 맞아야 해요.",
  ],
  [
    /^m2-fd-two-points-slope$/,
    "기울기는 $\\frac{(y의\\ 변화량)}{(x의\\ 변화량)}$이에요. 두 점을 같은 차례로 빼요.",
  ],
  [
    /^m2-fd-two-points-equation$/,
    "두 점으로 기울기를 구하고, 한 점을 넣어 $b$를 구해요.",
  ],
  [
    /^m2-fd-change-slope$/,
    "기울기는 $y$의 변화량을 $x$의 변화량으로 나눈 값이에요.",
  ],
  [
    /^m2-fd-change-y-change$/,
    "$y$의 변화량은 기울기에 $x$의 변화량을 곱한 값이에요.",
  ],
  [
    /^m2-fd-change-x-change$/,
    "$x$의 변화량은 $y$의 변화량을 기울기로 나눈 값이에요.",
  ],
  [
    /^m2-fd-(?:implicit-)?x-intercept$/,
    "$x$절편은 $y=0$일 때의 $x$의 값이에요.",
  ],
  [
    /^m2-fd-(?:implicit-)?y-intercept$/,
    "$y$절편은 $x=0$일 때의 $y$의 값이에요.",
  ],
  [
    /^m2-fd-slope-point-equation$/,
    "$y=ax+b$에 기울기를 넣고, 지나는 점의 좌표로 $b$를 구해요.",
  ],
  [
    /^m2-fd-intercepts-equation$/,
    "두 절편은 두 점 $(p, 0)$, $(0, q)$예요. 기울기는 $-\\frac{q}{p}$예요.",
  ],
  [
    /^m2-fd-parallel-coefficient$/,
    "평행한 두 일차함수의 그래프는 기울기가 같아요.",
  ],
  [
    /^m2-fd-linear-translation$/,
    "$y$축 방향으로 $q$만큼 옮기면 식의 끝에 $q$를 더해요. 기울기는 그대로예요.",
  ],
  [/^m2-fd-implicit-slope$/, "$y=ax+b$ 꼴로 고치면 $x$의 계수가 기울기예요."],
  [/^m2-fd-intersection/, "교점의 좌표는 두 식을 연립한 방정식의 해예요."],

  /* ── 중2 도형의 성질 ── */
  [
    /^m2-obtuse-circum-central-angle$/,
    "외심에서 세 꼭짓점까지의 거리가 같아요. 꼭지각이 둔각이면 $\\angle BOC=360^{\\circ}-2\\angle A$예요.",
  ],
  [
    /^m2-obtuse-circum-vertex-angle$/,
    "꼭지각이 둔각이면 $\\angle BOC=360^{\\circ}-2\\angle A$예요. $\\angle A$에 대해 풀어요.",
  ],
  [
    /^m2-obtuse-circum-base-angle$/,
    "$\\angle BOC=360^{\\circ}-2\\angle A$를 구한 뒤, $OB=OC$인 이등변삼각형의 밑각을 구해요.",
  ],
  [
    /^m2-circum-(?:central|vertex)-angle$/,
    "예각삼각형의 외심에서는 $\\angle BOC=2\\angle A$예요.",
  ],
  [
    /^m2-circum-(?:radius-base|base-central)-angle$/,
    "$OB=OC$이므로 삼각형 $OBC$의 두 밑각이 같고, 세 각의 합은 $180^{\\circ}$예요.",
  ],
  [
    /^m2-circum-three-base-angles$/,
    "외심이 삼각형의 안에 있으면, 외심이 만드는 세 이등변삼각형의 밑각을 하나씩 더해 $90^{\\circ}$예요.",
  ],
  [/^m2-circum-equal-radii$/, "외심에서 세 꼭짓점까지의 거리는 모두 같아요."],
  [
    /^m2-right-(?:circum|radius)/,
    "직각삼각형의 외심은 빗변의 중점이에요. 외접원의 반지름은 빗변의 절반이에요.",
  ],
  [
    /^m2-incenter-(?:half|whole)-angle$/,
    "내심은 세 내각의 이등분선이 만나는 점이에요.",
  ],
  [
    /^m2-incenter-(?:central|inverse)-angle$/,
    "내심에서는 $\\angle BIC=90^{\\circ}+\\frac{1}{2}\\angle A$예요.",
  ],
  [
    /^m2-incenter-three-half-angles$/,
    "내심이 나눈 각을 하나씩 더하면 $180^{\\circ}$의 절반인 $90^{\\circ}$예요.",
  ],
  [
    /^m2-iso-incenter-base-half$/,
    "이등변삼각형의 밑각을 먼저 구하고, 내심이 그 각을 반으로 나누는 것을 써요.",
  ],
  [
    /^m2-incenter-part-area$/,
    "내심에서 변까지의 거리는 내접원의 반지름이에요. 그 거리가 삼각형 $IBC$의 높이예요.",
  ],
  [
    /^m2-incenter-right-radius$/,
    "삼각형의 넓이를 두 가지로 써요. (직각을 낀 두 변의 곱) ÷ 2 = $\\frac{1}{2}r$ × (둘레).",
  ],
  [
    /^m2-incenter-(?:area|radius|perimeter)$/,
    "내접원의 반지름이 $r$이면 삼각형의 넓이는 $\\frac{1}{2}r$ × (둘레)예요.",
  ],
  [
    /^m2-iso-bisector/,
    "이등변삼각형의 꼭지각의 이등분선은 밑변을 수직이등분해요.",
  ],
  [
    /^m2-parallelogram-adjacent$/,
    "평행사변형에서 이웃한 두 내각의 합은 $180^{\\circ}$예요.",
  ],
  [/^m2-parallelogram-diagonal/, "평행사변형의 두 대각선은 서로를 이등분해요."],
  [
    /^m2-parallelogram-area-quarter$/,
    "두 대각선은 평행사변형을 넓이가 같은 삼각형 4개로 나눠요.",
  ],
  [
    /^m2-rectangle-diagonal-half$/,
    "직사각형의 두 대각선은 길이가 같고 서로를 이등분해요.",
  ],
  [
    /^m2-rhombus-diagonal-angle$/,
    "마름모의 대각선은 꼭짓점의 각을 이등분해요.",
  ],
  [
    /^m2-isosceles-trapezoid-angle$/,
    "$AD\\parallel BC$이므로 $\\angle A$와 $\\angle B$의 합은 $180^{\\circ}$예요.",
  ],
  [
    /^m2-same-height-area-ratio$/,
    "높이가 같은 두 삼각형의 넓이의 비는 밑변의 길이의 비와 같아요.",
  ],

  /* ── 중2 닮음 · 활용 ── */
  [/^m2-centroid-area/, "세 중선은 삼각형을 넓이가 같은 6개로 나눠요."],
  [
    /^m2-centroid-median-sum$/,
    "꼭짓점에서 무게중심까지는 중선의 $\\frac{2}{3}$예요. 세 중선의 합에도 똑같이 써요.",
  ],
  [/^m2-centroid/, "무게중심은 중선을 꼭짓점 쪽부터 $2:1$로 나눠요."],
  [/^m2-triangle-median-area$/, "중선은 삼각형의 넓이를 이등분해요."],
  [
    /^m2-midsegment-area/,
    "두 변의 중점을 이은 작은 삼각형은 닮음비가 $1:2$, 넓이의 비가 $1:4$예요.",
  ],
  [
    /^m2-(?:triangle-midsegment|midsegment-to-base)$/,
    "두 변의 중점을 이은 선분은 나머지 변과 평행하고 길이는 그 절반이에요.",
  ],
  [
    /^m2-midpoint-triangle-perimeter/,
    "세 변의 중점을 이은 삼각형의 각 변은 처음 삼각형의 변의 절반이에요.",
  ],
  [
    /^m2-trapezoid-(?:midline|base)$/,
    "사다리꼴에서 두 중점을 이은 선분의 길이는 두 밑변의 합의 절반이에요.",
  ],
  [
    /^m2-trapezoid-diagonal-midpoints$/,
    "두 대각선의 중점을 이은 선분의 길이는 두 밑변의 차의 절반이에요.",
  ],
  [
    /^m2-trapezoid-parallel-section$/,
    "대각선을 하나 긋고 두 삼각형에서 평행선의 비를 각각 써서 더해요.",
  ],
  [
    /^m2-similarity-(?:ratio-power-1|length-(?:enlarge|reduce)|perimeter)$/,
    "닮은 도형에서 대응변의 길이의 비와 둘레의 비는 닮음비와 같아요.",
  ],
  [
    /^m2-similarity-(?:ratio-power-2|length-from-power-2|area)/,
    "닮음비가 $m:n$이면 넓이의 비는 $m^{2}:n^{2}$이에요.",
  ],
  [
    /^m2-similarity-(?:ratio-power-3|length-from-power-3|volume)/,
    "닮음비가 $m:n$이면 부피의 비는 $m^{3}:n^{3}$이에요.",
  ],
  [
    /^m2-parallel-triangle-base$/,
    "$DE\\parallel BC$이면 $AD:AB=DE:BC$예요. $AD:DB$와 헷갈리지 않아요.",
  ],
  [
    /^m2-parallel-triangle-whole-side$/,
    "$DE\\parallel BC$이면 $AD:DB=AE:EC$예요. $EC$를 구한 뒤 $AE$를 더하면 $AC$예요.",
  ],
  [/^m2-parallel-triangle/, "$DE\\parallel BC$이면 $AD:DB=AE:EC$예요."],
  [/^m2-triangle-bisector-segment$/, "내각의 이등분선이면 $AB:AC=BD:DC$예요."],
  [/^m2-external-bisector/, "외각의 이등분선이면 $AB:AC=BD:CD$예요."],
  [
    /^m2-right-altitude-product$/,
    "직각삼각형의 직각에서 빗변에 수선을 그으면 $BD^{2}=AD\\times DC$예요.",
  ],
  [
    /^m2-three-parallel-segments$/,
    "세 평행선이 두 직선을 자르면 잘린 선분의 길이의 비가 같아요.",
  ],

  /* ── 피타고라스 정리(중2 · 중3) ── */
  [
    /^m2-right-triangle-height$/,
    "넓이를 두 가지로 써요. (직각을 낀 두 변의 곱) = (빗변) × (빗변에 내린 높이).",
  ],
  [
    /^m[23]-(?:right-triangle-projection|right-leg-product)$/,
    "닮은 직각삼각형에서 $AB^{2}=AD\\times AC$예요.",
  ],
  [
    /^m2-right-triangle-area$/,
    "피타고라스 정리로 남은 변을 구한 뒤 직각을 낀 두 변으로 넓이를 구해요.",
  ],
  [
    /^m[23]-pythagoras-(?:leg|rectangle-side)/,
    "빗변의 제곱에서 다른 변의 제곱을 빼면 남은 변의 제곱이에요.",
  ],
  [
    /^m[23]-pythagoras-isosceles-height/,
    "이등변삼각형의 높이는 밑변을 반으로 나눠요. 반쪽 직각삼각형에 피타고라스 정리를 써요.",
  ],
  [
    /^m[23]-pythagoras-rhombus-side/,
    "마름모의 대각선은 서로를 수직이등분해요. 두 대각선의 절반으로 직각삼각형을 만들어요.",
  ],
  [/^m[23]-pythagoras/, "직각을 낀 두 변의 제곱의 합은 빗변의 제곱과 같아요."],

  /* ── 중2 확률 ── */
  [/^m2-fd-count-addition$/, "둘 중 하나만 고르면 경우의 수를 더해요."],
  [/^m2-fd-count-product$/, "둘을 함께 고르면 경우의 수를 곱해요."],
  [
    /^m2-fd-count-seating$/,
    "앞자리부터 앉을 수 있는 학생 수를 차례로 곱해요. 한 명씩 줄어요.",
  ],
  [
    /^m2-fd-count-pair$/,
    "차례로 뽑는 경우를 센 뒤 2로 나눠요. 두 대표의 순서는 구별하지 않아요.",
  ],
  [
    /^m2-fd-count-digits-with-zero$/,
    "맨 앞자리에는 0이 올 수 없어요. 앞자리부터 따로 세어 곱해요.",
  ],
  [
    /^m2-fd-count-digits-nonzero$/,
    "앞자리부터 쓸 수 있는 카드 수를 차례로 곱해요. 쓴 카드는 빼요.",
  ],
  [
    /^m2-fd-(?:coin-complement|balls-.*at-least)/,
    "«적어도 하나»는 1에서 «하나도 아닌» 확률을 빼요.",
  ],
  [
    /^m2-fd-coin/,
    "전체 경우는 2를 던진 횟수만큼 곱한 수예요. 앞면이 나오는 자리를 세요. 앞면이 0번이면 한 가지예요.",
  ],
  [/^m2-fd-single-die/, "전체 6가지 중 조건에 맞는 눈을 모두 세요."],
  [
    /^m2-fd-two-dice-at-least/,
    "전체 36가지에서 그 눈이 한 번도 안 나오는 25가지를 빼면 «적어도 한 번»이에요.",
  ],
  [
    /^m2-fd-two-dice/,
    "두 눈을 순서쌍으로 적으면 모두 36가지예요. 조건에 맞는 순서쌍을 빠짐없이 세요.",
  ],
  [
    /^m2-fd-card-union$/,
    "두 배수의 개수를 더하고, 두 번 센 공배수가 있으면 한 번 빼요.",
  ],
  [/^m2-fd-card-multiple/, "조건에 맞는 배수를 끝 수까지 늘어놓아 세요."],
  [
    /^m2-fd-balls-no-replace-different$/,
    "«빨강 다음 파랑»과 «파랑 다음 빨강»의 확률을 더해요. 두 번째에는 공이 하나 적어요.",
  ],
  [
    /^m2-fd-balls-no-replace/,
    "다시 넣지 않으면 두 번째에는 공이 하나 적어요. 두 확률을 곱해요.",
  ],
  [
    /^m2-fd-balls-replace-different$/,
    "«빨강 다음 파랑»과 «파랑 다음 빨강»의 확률을 더해요. 다시 넣으므로 확률이 그대로예요.",
  ],
  [
    /^m2-fd-balls-replace/,
    "다시 넣으므로 매번 확률이 같아요. 두 확률을 곱해요.",
  ],
  [
    /^m2-fd-balls-three-exact$/,
    "빨간 공이 몇 번째에 나오는지 나눠 센 뒤, 한 경우의 확률에 그 가짓수를 곱해요. 0번이면 한 가지예요.",
  ],
  [
    /^m2-fd-independent/,
    "두 주머니는 서로 영향을 주지 않으므로 각각의 확률을 곱해요.",
  ],

  /* ── 중3 실수 ── */
  [
    /^m3-radical-simplify$/,
    "근호 안을 소인수분해해 제곱인 인수를 밖으로 꺼내요. 제곱인 인수가 없으면 그대로 둬요.",
  ],
  [
    /^m3-radical-(?:add|subtract)$/,
    "근호 안의 수가 같은 것끼리 계수만 더하거나 빼요.",
  ],
  [
    /^m3-radical-multiply$/,
    "근호 밖은 밖끼리, 안은 안끼리 곱한 뒤 제곱인 인수를 꺼내요.",
  ],
  [
    /^m3-radical-divide$/,
    "근호 밖은 밖끼리, 안은 안끼리 나누고 분모에 근호가 남으면 유리화해요.",
  ],
  [/^m3-radical-rationalize$/, "분모의 근호를 분자와 분모에 똑같이 곱해요."],
  [
    /^m3-radical-three-terms$/,
    "먼저 각 근호를 간단히 한 뒤, 근호 안이 같은 것끼리 모아요.",
  ],
  [
    /^m3-radical-distribute$/,
    "분배법칙으로 모든 항에 곱한 뒤 근호를 간단히 해요.",
  ],
  [
    /^m3-radical-mixed$/,
    "곱셈과 유리화를 먼저 하고, 근호 안이 같은 것끼리 모아요.",
  ],
  [
    /^m3-sqrt-natural-multiplier$/,
    "근호 안의 수를 소인수분해해 지수가 홀수인 소인수를 찾아요. 그 소인수를 한 번씩 곱한 수가 가장 작은 $x$예요. 그 수를 곱하거나 그 수로 나누면 지수가 모두 짝수가 돼요.",
  ],
  [
    /^m3-sqrt-integer-part$/,
    "근호 안의 수를 이웃한 두 제곱수 사이에 끼워 정수 부분을 찾아요. 근호 밖에서 더하거나 뺀 정수도 함께 계산해요.",
  ],
  [/^m3-sqrt-decimal-part$/, "소수 부분은 수에서 그 정수 부분을 뺀 것이에요."],
  [
    /^m3-sqrt-integers-between$/,
    "세 수를 모두 제곱해서 견주면 $n^{2}$이 들어가는 범위가 보여요.",
  ],
  [
    /^m3-root-of-square-identity$/,
    "$\\sqrt{a^{2}}$은 $a$의 절댓값이에요. 음수가 되지 않아요.",
  ],
  [/^m3-square-of-root-identity$/, "$a$의 제곱근을 제곱하면 $a$예요."],

  /* ── 중3 곱셈 공식 · 인수분해 ── */
  [
    /^m3-polynomial-multiply$/,
    "앞 괄호의 각 항을 뒤 괄호의 모든 항에 곱하고 동류항끼리 모아요.",
  ],
  [
    /^m3-multiplication-(?:linear|bivariate)-square$/,
    "$(a\\pm b)^{2}=a^{2}\\pm 2ab+b^{2}$이에요. 가운데 $2ab$를 빠뜨리지 않아요.",
  ],
  [
    /^m3-multiplication-bivariate-conjugate$/,
    "$(a+b)(a-b)=a^{2}-b^{2}$이에요.",
  ],
  [
    /^m3-square-formula-substitution$/,
    "식을 완전제곱식으로 묶은 뒤 값을 넣으면 계산이 짧아요.",
  ],
  [
    /^m3-factor-common-binomial$/,
    "같은 식을 한 문자로 바꿔 인수분해한 뒤 원래 식을 다시 넣어요.",
  ],
  [
    /^m3-factor-common/,
    "모든 항에 들어 있는 수와 문자를 가장 크게 묶어 괄호 밖으로 꺼내요.",
  ],
  [
    /^m3-factor-(?:bivariate-)?difference-squares$/,
    "$a^{2}-b^{2}=(a+b)(a-b)$예요.",
  ],
  [
    /^m3-factor-(?:bivariate-)?perfect-square$/,
    "$a^{2}\\pm 2ab+b^{2}=(a\\pm b)^{2}$이에요. 가운데 항의 부호를 봐요.",
  ],
  [
    /^m3-factor-monic-quadratic$/,
    "곱하면 상수항, 더하면 $x$의 계수가 되는 두 수를 찾아요.",
  ],
  [
    /^m3-factor-nonmonic-quadratic$/,
    "$x^{2}$의 계수와 상수항을 각각 두 수의 곱으로 나눠, 엇갈려 곱한 합이 $x$의 계수가 되게 맞춰요.",
  ],
  [
    /^m3-(?:formula|factor)-numeric$/,
    "곱셈 공식의 꼴로 바꿔 보면 간단한 수의 곱이나 제곱이 돼요.",
  ],
  [
    /^m3-perfect-square-constant$/,
    "완전제곱식이면 가운데 항이 $2ab$예요. $b$를 구해 제곱해요.",
  ],
  [
    /^m3-perfect-square-linear-coefficient$/,
    "$x^{2}$의 계수와 상수항의 양의 제곱근을 $a$, $b$라 하면 양수인 가운데 계수는 $2ab$예요.",
  ],

  /* ── 중3 이차방정식 ── */
  [
    /^m3-quadratic-equation-square-root$/,
    "$x^{2}=k$ 꼴로 고치면 $x=\\pm\\sqrt{k}$예요.",
  ],
  [
    /^m3-quadratic-equation-perfect-square$/,
    "제곱한 식의 괄호 안이 될 수 있는 값을 모두 구해 각각 풀어요.",
  ],
  [
    /^m3-quadratic-equation-formula$/,
    "$ax^{2}+bx+c=0$의 근은 $x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}$예요.",
  ],
  [
    /^m3-quadratic-equation/,
    "인수분해해서 두 식의 곱이 0이 되게 해요. 곱이 0이면 둘 중 하나가 0이에요.",
  ],
  [
    /^m3-quadratic-missing-coefficient$/,
    "근을 $x$에 넣으면 등식이 맞아야 해요. $k$에 대해 풀어요.",
  ],
  [
    /^m3-quadratic-double-root/,
    "중근이면 (완전제곱식) $=0$ 꼴이에요. $b^{2}-4ac=0$을 써요.",
  ],

  /* ── 중3 이차함수 ── */
  [
    /^m3-fd-quadratic-extreme/,
    "$y=a(x-p)^{2}+q$ 꼴로 고쳐요. $a>0$이면 $q$가 최솟값, $a<0$이면 $q$가 최댓값이에요.",
  ],
  [
    /^m3-fd-quadratic-(?:vertex-[xy]|axis|vertex-form)/,
    "$y=a(x-p)^{2}+q$ 꼴로 고치면 꼭짓점은 $(p, q)$, 축은 $x=p$예요.",
  ],
  [/^m3-fd-quadratic-y-intercept$/, "$y$절편은 $x=0$일 때의 $y$의 값이에요."],
  [
    /^m3-fd-quadratic-(?:vertex-)?value$/,
    "$x$의 값을 괄호째 넣고 제곱부터 계산해요.",
  ],
  [
    /^m3-fd-quadratic-coefficient$/,
    "꼭짓점 $(p, q)$로 $y=a(x-p)^{2}+q$를 쓰고, 지나는 점을 넣어 $a$를 구해요.",
  ],
  [
    /^m3-fd-quadratic-expand/,
    "제곱을 먼저 전개하고 $a$를 모든 항에 곱한 뒤 상수항을 모아요.",
  ],
  [
    /^m3-fd-quadratic-translation$/,
    "$x$축 방향으로 $p$만큼 옮기면 $x$ 대신 $x-p$를 넣고, $y$축 방향으로 $q$만큼 옮기면 끝에 $q$를 더해요.",
  ],
  [
    /^m3-fd-quadratic-(?:integer|radical|tangent)-root/,
    "$x$축과 만나는 점은 $y=0$인 점이에요. 이차방정식을 풀어요.",
  ],

  /* ── 중3 삼각비 ── */
  [
    /^m3-trig-ratio$/,
    "각 $A$에서 $\\sin$은 (마주 보는 변)/(빗변), $\\cos$은 (붙어 있는 직각변)/(빗변), $\\tan$는 (마주 보는 변)/(붙어 있는 직각변)이에요. 모르는 변은 피타고라스 정리로 구해요.",
  ],
  [
    /^m3-trig-ratio-from-another$/,
    "주어진 삼각비대로 직각삼각형을 그리고, 남은 변을 피타고라스 정리로 구해요.",
  ],
  [
    /^m3-trig-special-(?:value|squared|expression)/,
    "$30^{\\circ}$, $45^{\\circ}$, $60^{\\circ}$의 $\\sin$은 차례로 $\\frac{1}{2}$, $\\frac{\\sqrt{2}}{2}$, $\\frac{\\sqrt{3}}{2}$이고 $\\cos$은 거꾸로예요. $\\tan$는 차례로 $\\frac{\\sqrt{3}}{3}$, $1$, $\\sqrt{3}$이에요.",
  ],
  [
    /^m3-trig-special-length$/,
    "구하는 변과 아는 변이 들어가는 삼각비를 골라 특수각의 값을 넣어요.",
  ],
  [
    /^m3-trig-(?:triangle-area|area-given-sine)$/,
    "삼각형의 넓이는 두 변의 길이와 그 끼인각의 $\\sin$을 곱한 값의 절반이에요.",
  ],
  [
    /^m3-trig-parallelogram-area/,
    "평행사변형의 넓이는 이웃한 두 변과 끼인각의 $\\sin$을 곱해요.",
  ],
  [
    /^m3-trig-(?:side-from-area-sine|sine-from-area)$/,
    "삼각형의 넓이는 두 변의 길이와 그 끼인각의 $\\sin$을 곱한 값의 절반이에요. 아는 값을 넣고 남은 것을 구해요.",
  ],
  [
    /^m3-trig-endpoint-values$/,
    "$\\sin0^{\\circ}=0$, $\\cos0^{\\circ}=1$, $\\tan0^{\\circ}=0$, $\\sin90^{\\circ}=1$, $\\cos90^{\\circ}=0$이에요.",
  ],
  [
    /^m3-trig-inverse-special-angle$/,
    "특수각 $30^{\\circ}$, $45^{\\circ}$, $60^{\\circ}$의 삼각비의 값과 견줘요.",
  ],
  [
    /^m3-trig-complementary-ratio$/,
    "$\\angle A+\\angle B=90^{\\circ}$이면 $\\sin A=\\cos B$, $\\cos A=\\sin B$예요.",
  ],
  [
    /^m3-trig-length-given-ratio$/,
    "삼각비를 두 변의 비로 쓰고, 아는 변의 길이를 넣어 등식을 풀어요.",
  ],

  /* ── 중3 원 ── */
  [
    /^m3-circle-(?:inscribed|central)$/,
    "한 호에 대한 원주각의 크기는 중심각의 절반이에요.",
  ],
  [/^m3-circle-same-arc$/, "한 호에 대한 원주각의 크기는 모두 같아요."],
  [
    /^m3-circle-cyclic-opposite$/,
    "원에 내접하는 사각형에서 마주 보는 두 각의 합은 $180^{\\circ}$예요.",
  ],
  [
    /^m3-circle-chord/,
    "중심에서 현에 내린 수선은 현을 이등분해요. 반지름을 빗변으로 피타고라스 정리를 써요.",
  ],
  [
    /^m3-circle-tangent-angle$/,
    "접선은 접점을 지나는 반지름과 수직이에요. 삼각형의 세 각의 합을 써요.",
  ],
  [
    /^m3-circle-tangent-chord$/,
    "접선과 현이 이루는 각은 그 안의 호에 대한 원주각과 같아요. 중심각의 절반이에요.",
  ],
  [
    /^m3-circle-equal-tangents$/,
    "원 밖의 한 점에서 그은 두 접선의 길이는 같아요.",
  ],

  /* ── 중3 산포도 ── */
  [
    /^m3-fd-(?:data-)?deviation$/,
    "편차는 자료의 값에서 평균을 뺀 값이에요. 평균부터 구해요.",
  ],
  [/^m3-fd-missing-deviation$/, "편차를 모두 더하면 늘 0이에요."],
  [
    /^m3-fd-(?:data-)?variance$/,
    "분산은 편차를 제곱한 것의 평균이에요. 평균 → 편차 → 제곱 → 평균의 차례예요.",
  ],
  [
    /^m3-fd-(?:data-)?standard-deviation$/,
    "표준편차는 분산의 음이 아닌 제곱근이에요.",
  ],
  [
    /^m3-fd-transformed-mean$/,
    "모든 자료를 $ax+b$로 바꾸면 평균도 $a$배 한 뒤 $b$를 더한 값이에요.",
  ],
  [
    /^m3-fd-transformed-variance$/,
    "모든 자료를 $ax+b$로 바꾸면 분산은 $a^{2}$배예요. 더한 수는 퍼진 정도를 바꾸지 않아요.",
  ],
  [
    /^m3-fd-transformed-standard-deviation$/,
    "모든 자료를 $ax+b$로 바꾸면 표준편차는 $a$의 절댓값 배예요.",
  ],
];

/** 유형의 푸는 길. 아직 안 쓴 유형(초등)은 빈 글. */
export const drillWhy = (typeId: string): string =>
  WHY.find(([pattern]) => pattern.test(typeId))?.[1] ?? "";
