import {
  add,
  div,
  f,
  family,
  list,
  mul,
  n,
  only,
  p,
  range,
  split,
  sub,
} from "./shared";

export const multipleShares = [
  family({
    key: "recover-whole-from-known-selected-bundles",
    lesson: 3,
    difficulty: "심화하",
    title: "완성한 팔찌에서 준비한 전체 되찾기",
    insight:
      "알려 준 수가 전체의 여러 묶음임을 파악하고, 고른 묶음 수와 전체 묶음 수를 역순으로 적용한다.",
    prerequisites: [p.oneShare, p.reverse],
    prompt:
      "공방에서 같은 양의 끈이 드는 팔찌를 준비했습니다. 처음 준비한 끈의 $\\frac{@}{@}$만큼을 써서 팔찌 $@$개를 만들었습니다. 남은 끈까지 모두 같은 팔찌에 쓰면 모두 몇 개를 만들 수 있는지, 남은 끈으로 만들 개수도 함께 구하고 이유를 설명하시오.",
    editions: [
      [2, 5, 8],
      [3, 7, 9],
      [2, 7, 10],
      [4, 9, 8],
    ],
    marks: [
      [
        "처음 전체의 묶음 수와 쓴 묶음 수를 확인한다.",
        "같은 길이의 묶음을 그림으로 나타내도 된다.",
        "처음 쓴 끈을 한 묶음으로 본다.",
      ],
      [
        "알고 있는 팔찌 수를 쓴 묶음 수로 나눈다.",
        "그 수가 되도록 팔찌를 같은 묶음으로 그려도 된다.",
        "쓴 팔찌 수를 분모로 나눈다.",
      ],
      [
        "전체 또는 남은 끈으로 가능한 수 중 하나를 구한다.",
        "남은 묶음의 수부터 찾아 전체를 확인해도 된다.",
        "묶음 수를 곧바로 팔찌 수로 쓴다.",
      ],
    ],
    explain([a, d, u]) {
      const k = u / a,
        t = k * d,
        r = t - u;
      return [
        `모두 ${n(t)}개, 남은 끈으로 ${n(r)}개`,
        `처음 끈을 똑같이 ${n(d)}묶음으로 보고, 그중 ${n(a)}묶음으로 팔찌 ${n(u)}개를 만들었다. 팔찌마다 같은 양의 끈을 쓰므로 같은 묶음에서 같은 수의 팔찌를 만든다.`,
        `팔찌 ${n(u)}개가 ${n(a)}묶음에 해당하므로 한 묶음으로 ${div(u, a)}개, 곧 ${n(k)}개를 만든다.`,
        `처음 전체는 ${n(d)}묶음이라 ${mul(k, d)}개를 만들 수 있다. 남은 끈은 ${sub(d, a)}묶음이므로 ${mul(k, d - a)}개를 더 만들 수 있다. 쓴 것과 더 만들 것을 합하면 ${add(u, r)}개이다.`,
      ];
    },
    solve([a, d, u]) {
      const k = only(range(1, u).filter((i) => i * a === u));
      return [
        `모두 ${n(k * d)}개, 남은 끈으로 ${n(k * (d - a))}개`,
        [[a, d], [k], [mul(k, d), mul(k, d - a)]],
      ];
    },
  }),
  family({
    key: "combine-same-share-from-separate-stock",
    lesson: 3,
    difficulty: "심화하",
    title: "두 상자에서 같은 분수만큼 모은 표본",
    insight:
      "두 상자의 한 몫을 한 쌍으로 모아 한 쌍의 수와 뽑은 쌍의 수를 구별한다.",
    prerequisites: [p.oneShare, p.groups],
    prompt:
      "가 상자에는 나무 집게 $@$개, 나 상자에는 $@$개가 있습니다. 각 상자에서 그 상자 전체의 $\\frac{@}{@}$만큼을 꺼냅니다. 가의 한 묶음과 나의 한 묶음을 짝지을 때 한 짝에는 몇 개가 들어가며, 꺼낸 집게는 모두 몇 개인지 구하고 이유를 설명하시오.",
    editions: [
      [16, 28, 2, 4],
      [25, 35, 3, 5],
      [24, 42, 4, 6],
      [28, 49, 3, 7],
    ],
    marks: [
      [
        "각 상자에서 분모만큼 묶는다는 점을 밝힌다.",
        "같은 수의 묶음 칸을 두 줄에 그려도 된다.",
        "두 상자를 합한 수로 각 상자의 한 묶음을 구한다.",
      ],
      [
        "한 쌍에 넣는 묶음 수를 안다.",
        "각 상자의 한 묶음을 나란히 적어 더해도 된다.",
        "분자를 한 짝에 들어가는 집게 수로 쓴다.",
      ],
      [
        "꺼낸 묶음 짝 수를 분자로 정한다.",
        "각 상자에서 꺼낸 양을 먼저 곱해 더해도 된다.",
        "한 짝만 꺼냈다고 답한다.",
      ],
    ],
    explain([a, b, u, d]) {
      const k = (a + b) / d;
      return [
        `한 짝 ${n(k)}개, 꺼낸 집게 ${n(k * u)}개`,
        `각 상자를 ${n(d)}묶음씩 똑같이 나눈다. 가의 한 묶음은 ${div(a, d)}개이고 나의 한 묶음은 ${div(b, d)}개이다.`,
        `한 짝은 가에서 한 묶음과 나에서 한 묶음을 함께 센 것이다. ${add(a / d, b / d)}이므로 한 짝에는 ${n(k)}개가 있다.`,
        `각 상자에서 분자만큼인 ${n(u)}묶음을 꺼내므로 꺼낸 묶음을 짝지으면 ${n(u)}짝이다. ${mul(k, u)}이므로 모두 ${n(k * u)}개를 꺼냈다.`,
      ];
    },
    solve([a, b, u, d]) {
      const samples = range(1, u).flatMap(() => [a / d, b / d]),
        k = a / d + b / d;
      return [
        `한 짝 ${n(k)}개, 꺼낸 집게 ${n(samples.reduce((s, v) => s + v, 0))}개`,
        [[div(a, d), div(b, d)], [k], [u, mul(k, u)]],
      ];
    },
  }),
  family({
    key: "order-of-delivery-and-fraction-pick",
    lesson: 3,
    difficulty: "심화중",
    title: "배송과 표본을 꺼낸 순서 복원",
    insight:
      "추가 배송의 앞뒤에 분수만큼을 꺼내는 경우를 각각 계산한 다음, 최종 수로 실제 순서를 판별한다.",
    prerequisites: [p.whole, p.oneShare],
    prompt:
      "준비실에 천 주머니 $@$개가 있었습니다. 추가로 $@$개를 받고, 한 번은 그때 준비실에 있던 수의 $\\frac{@}{@}$만큼을 밖으로 내보냈습니다. 두 일을 모두 하니 $@$개가 남았습니다. 어느 일을 먼저 했는지와 내보낸 주머니 수를 구하고 이유를 설명하시오.",
    editions: [
      [30, 15, 2, 5, 33],
      [36, 18, 4, 6, 18],
      [32, 16, 4, 8, 32],
      [45, 18, 4, 9, 35],
    ],
    marks: [
      [
        "두 순서에서 분수의 기준이 다름을 밝힌다.",
        "나중에 내보내는 경우의 전체와 먼저 내보내는 경우의 전체를 따로 써도 된다.",
        "항상 추가분을 넣은 수의 분수만큼을 구한다.",
      ],
      [
        "한 순서에서 내보낸 수와 끝의 수를 구한다.",
        "끝의 수와 추가한 수를 이용해 실제 내보낸 수부터 찾아도 된다.",
        "분모만큼 내보낸다고 계산한다.",
      ],
      [
        "바른 순서를 결정한다.",
        "두 경우의 내보낸 수를 실제 감소량과 대조해도 된다.",
        "내보낸 수와 남은 수를 혼동한다.",
      ],
    ],
    explain([a, b, u, d, r]) {
      const after = ((a + b) / d) * u,
        before = (a / d) * u;
      const first = a + b - after === r ? "추가로 받기" : "내보내기";
      return [
        `${first} 먼저, 내보낸 수 ${n(a + b - r)}개`,
        `먼저 추가로 받으면 전체는 ${add(a, b)}개이다. 한 묶음이 ${div(a + b, d)}개이므로 ${mul((a + b) / d, u)}개를 내보내고 ${sub(a + b, after)}개가 남는다.`,
        `먼저 내보내면 처음 ${n(a)}개가 기준이다. 한 묶음이 ${div(a, d)}개이므로 ${mul(a / d, u)}개를 내보낸다. ${sub(a, before)}개가 남은 뒤 추가로 받으면 ${add(a - before, b)}개가 된다.`,
        `실제로 ${n(r)}개가 남는 것은 ${first}가 먼저인 경우뿐이다. 내보낸 수는 ${sub(a + b, r)}로 ${n(a + b - r)}개이다.`,
      ];
    },
    solve([a, b, u, d, r]) {
      const picked = a + b - r,
        base = only([a, a + b].filter((v) => picked * d === v * u));
      return [
        `${base === a ? "내보내기" : "추가로 받기"} 먼저, 내보낸 수 ${n(picked)}개`,
        [[add(a, b)], [mul(a / d, u)], [picked]],
      ];
    },
  }),
  family({
    key: "complete-supply-with-whole-group-purchases",
    lesson: 3,
    difficulty: "심화중",
    title: "모둠마다 조금 모자라는 도안 보충",
    insight:
      "선택된 묶음들에 똑같이 부족한 양을 구하고, 판매 단위 때문에 남는 도안이 생기는 최소 구매를 찾는다.",
    prerequisites: [p.oneShare, p.remainder],
    prompt:
      "도안 $@$장을 같은 수로 묶어 $\\frac{@}{@}$만큼을 골랐습니다. 고른 묶음마다 도안이 $@$장씩 들어 있도록 추가하려 합니다. 추가 도안은 $@$장씩 든 봉투로만 살 수 있고 봉투를 열어 낱장으로 나누어 넣을 수 있습니다. 사야 할 최소 봉투 수와 사서 쓰고 남은 낱장 수를 구하고 이유를 설명하시오.",
    editions: [
      [24, 3, 6, 7, 5],
      [35, 4, 7, 8, 7],
      [32, 5, 8, 7, 4],
      [54, 4, 9, 10, 6],
    ],
    marks: [
      [
        "한 묶음에 처음 든 수를 찾는다.",
        "같은 수의 묶음들을 그려 확인해도 된다.",
        "분자를 처음 한 묶음의 장수로 본다.",
      ],
      [
        "한 묶음의 부족분과 선택한 묶음 수를 연결한다.",
        "고른 묶음의 목표 전체에서 현재 전체를 빼도 된다.",
        "선택하지 않은 묶음에도 도안을 보탠다.",
      ],
      [
        "최소 봉투 수나 남는 낱장 수를 구한다.",
        "봉투를 하나씩 늘려 처음 충분해지는 수를 골라도 된다.",
        "몫만 보고 모자란 한 봉투를 사지 않는다.",
      ],
    ],
    explain([t, a, d, target, s]) {
      const k = t / d,
        need = (target - k) * a,
        bags = Math.ceil(need / s);
      return [
        `${n(bags)}봉투, ${n(bags * s - need)}장 남음`,
        `전체를 ${n(d)}묶음으로 나누면 ${div(t, d)}로 한 묶음에는 ${n(k)}장이 있다. 그중 분자만큼인 ${n(a)}묶음을 골랐다.`,
        `고른 묶음 하나마다 ${sub(target, k)}장이 모자란다. ${n(a)}묶음에 보태야 하는 도안은 ${mul(target - k, a)}장이다.`,
        `${n(bags - 1)}봉투에는 ${mul(bags - 1, s)}장뿐이라 모자라고 ${n(bags)}봉투에는 ${mul(bags, s)}장이 있어 충분하다. 따라서 최소 ${n(bags)}봉투를 사고 ${sub(bags * s, need)}장이 남는다.`,
      ];
    },
    solve([t, a, d, target, s]) {
      const used = (a * t) / d,
        need = target * a - used,
        bags = range(1, need).find((k) => s * k >= need)!;
      return [
        `${n(bags)}봉투, ${n(bags * s - need)}장 남음`,
        [[t / d], [mul(target - t / d, a)], [bags, sub(s * bags, need)]],
      ];
    },
  }),
  family({
    key: "maximize-complete-kits-by-two-ingredients",
    lesson: 3,
    difficulty: "심화상",
    title: "천을 두 용도로 나누어 완성 세트 늘리기",
    insight:
      "세 분수로 나눈 두 재료의 정수 몫을 구한다. 한 용도의 최대보다 두 용도 모두 만들 수 있는 최댓값을 비교하고 구성한다.",
    prerequisites: [p.oneShare, p.remainder, p.groups],
    prompt:
      "같은 천 조각 $@$개가 있습니다. 전체의 $\\frac{@}{@}$, $\\frac{@}{@}$, $\\frac{@}{@}$ 중 하나만큼을 주머니용에 쓰고 나머지를 덮개용에 씁니다. 완성 세트 한 개에는 주머니용 조각 $@$개와 덮개용 조각 $@$개가 필요합니다. 완성 세트를 가장 많이 만들려면 어떤 분수만큼을 주머니용으로 두어야 하는지와 그때의 세트 수를 구하고 이유를 설명하시오.",
    editions: [
      [36, 2, 6, 3, 6, 4, 6, 2, 4],
      [40, 2, 8, 3, 8, 5, 8, 3, 4],
      [50, 2, 10, 4, 10, 6, 10, 3, 5],
      [54, 2, 9, 4, 9, 6, 9, 2, 3],
    ],
    marks: [
      [
        "한 후보에서 양쪽에 쓰는 조각을 바르게 구한다.",
        "같은 분모의 한 묶음씩 그려서 양쪽에 나누어도 된다.",
        "두 용도 모두에게 주머니 몫만큼을 준다.",
      ],
      [
        "두 필요량으로 나눈 몫 중 작은 쪽으로 완성 수를 제한한다.",
        "한 세트씩 짝지어 두 재료 중 먼저 모자라는 쪽을 찾아도 된다.",
        "두 용도의 몫을 더해 세트 수로 쓴다.",
      ],
      [
        "최대인 후보와 세트 수를 고른다.",
        "최대 후보의 두 재료로 직접 세트를 만든 뒤 다른 후보의 한계를 설명해도 된다.",
        "주머니용으로 가장 많이 쓰는 분수를 바로 고른다.",
      ],
    ],
    explain([t, a, d, b, e, c, g, x, y]) {
      const options = [
          [a, d],
          [b, e],
          [c, g],
        ],
        portions = options.map(([v, h]) => (t / h) * v);
      const scores = portions.map((u) =>
          Math.min(Math.floor(u / x), Math.floor((t - u) / y)),
        ),
        max = Math.max(...scores);
      const i = scores.indexOf(max),
        [v, h] = options[i];
      return [
        `${f(v, h)}만큼, ${n(max)}세트`,
        `주머니용 양을 구하려면 분모만큼 나눈 한 묶음에 분자를 곱한다. ${options.map(([k, j]) => `${f(k, j)}는 ${div(t, j)} 뒤 ${mul(t / j, k)}`).join(", ")}이다. 덮개용은 각각 ${portions.map((u) => sub(t, u)).join(", ")}개이다.`,
        `두 재료는 한 세트에 각각 ${n(x)}개, ${n(y)}개씩 필요하다. ${portions.map((u, j) => `${f(...(options[j] as [number, number]))}인 경우 ${split(u, x)}과 ${split(t - u, y)}`).join(", ")}이다. 한쪽 재료라도 모자라면 완성할 수 없으므로 각각 두 몫 중 작은 값인 ${list(scores)}세트가 한계이자 만들 수 있는 수이다.`,
        `가장 큰 값은 ${n(max)}이다. 이때 주머니용으로 ${mul(max, x)}개, 덮개용으로 ${mul(max, y)}개를 쓰면 양쪽에 있는 수를 넘지 않는다. 따라서 ${f(v, h)}만큼을 주머니용으로 둘 때 ${n(max)}세트로 가장 많다.`,
      ];
    },
    solve([t, a, d, b, e, c, g, x, y]) {
      const options = [
          [a, d],
          [b, e],
          [c, g],
        ],
        scores = options.map(([u, h]) =>
          range(0, t)
            .filter((k) => k * x <= (t / h) * u && k * y <= t - (t / h) * u)
            .at(-1)!,
        );
      const max = Math.max(...scores),
        i = only(range(0, 2).filter((i) => scores[i] === max)),
        [u, h] = options[i];
      return [
        `${f(u, h)}만큼, ${n(max)}세트`,
        [[mul(t / h, u), sub(t, (t / h) * u)], [max], [f(u, h), max]],
      ];
    },
  }),
  family({
    key: "count-batches-for-two-workstations",
    lesson: 3,
    difficulty: "심화상",
    title: "두 작업대 기준을 동시에 채우는 상자 주문",
    insight:
      "상자 수가 정해질 때마다 한 묶음이 얼마나 늘어나는지 읽고, 두 작업대의 별도 수량 범위를 모두 만족하는 주문을 센다.",
    prerequisites: [p.oneShare, p.groups, p.reverse],
    prompt:
      "작업실에는 색종이 $@$장씩 든 상자가 몇 개 있습니다. 한 상자 이상 $@$상자 이하입니다. 상자 속 색종이를 모두 꺼내고 그 전체의 $\\frac{@}{@}$만큼을 가에, 남은 것을 나에 보냅니다. 가에는 $@$장 이상 $@$장 이하, 나에는 $@$장 이상 보내야 합니다. 가능한 처음 상자 수를 모두 구하고, 각각 두 곳에 보내는 장수도 설명하시오.",
    editions: [
      [12, 5, 2, 6, 7, 17, 15],
      [15, 5, 2, 5, 10, 24, 20],
      [18, 6, 4, 6, 24, 48, 21],
      [16, 6, 3, 8, 17, 33, 21],
    ],
    marks: [
      [
        "한 상자가 가와 나에 각각 보탤 양을 계산한다.",
        "각 후보의 전체를 계산한 뒤 분수만큼을 직접 나누어도 된다.",
        "나에도 가와 같은 분수만큼 보낸다.",
      ],
      [
        "가의 하한과 상한을 적용한다.",
        "한 상자씩 늘려 처음 가의 범위에 들고 다시 벗어나는 곳을 찾아도 된다.",
        "가의 하한만 보고 상한은 무시한다.",
      ],
      [
        "나의 하한까지 확인하고 가능한 후보를 빠짐없이 고른다.",
        "두 조건의 가능한 상자 수 목록에서 공통으로 드는 수만 골라도 된다.",
        "가와 나 중 한 곳만 맞는 후보를 답에 넣는다.",
      ],
    ],
    explain([size, limit, u, d, lo, hi, need]) {
      const eachG = (size / d) * u,
        eachN = size - eachG;
      const candidates = range(1, limit),
        ga = candidates.filter((k) => k * eachG >= lo && k * eachG <= hi),
        ok = ga.filter((k) => k * eachN >= need);
      return [
        `${list(ok)}상자`,
        `한 상자가 더해질 때 같은 전체 묶음 ${n(d)}개에 각각 ${div(size, d)}장씩 더해진다. 가에는 ${n(u)}묶음이므로 상자 하나마다 ${mul(size / d, u)}장, 나에는 ${sub(d, u)}묶음이므로 ${mul(size / d, d - u)}장이 간다.`,
        `가에 가는 장수는 한 상자부터 ${n(limit)}상자까지 ${candidates.map((k) => mul(k, eachG)).join(", ")}장이다. ${n(lo)}장 이상 ${n(hi)}장 이하만 고르면 ${list(ga)}상자가 남는다.`,
        `같은 후보 순으로 나에 가는 장수는 ${ga.map((k) => mul(k, eachN)).join(", ")}장이다. ${n(need)}장 이상인 경우만 남기면 ${list(ok)}상자이다. ${ok.map((k) => `${n(k)}상자라면 가에 ${n(k * eachG)}장, 나에 ${n(k * eachN)}장`).join(", ")}을 보낸다.`,
      ];
    },
    solve([size, limit, u, d, lo, hi, need]) {
      const pairs = range(1, limit).map((k) => {
        const t = k * size;
        const a = (t / d) * u;
        return { k, a, b: t - a };
      });
      const ga = pairs.filter(({ a }) => lo <= a && a <= hi),
        found = ga.filter(({ b }) => b >= need);
      return [
        `${list(found.map(({ k }) => k))}상자`,
        [
          [div(size, d)],
          [...ga.map(({ a, k }) => mul(k, a / k))],
          [...found.flatMap(({ a, b }) => [a, b])],
        ],
      ];
    },
  }),
];
