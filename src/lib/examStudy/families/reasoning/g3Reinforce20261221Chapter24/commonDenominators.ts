import {
  add,
  f,
  family,
  list,
  mixed,
  mul,
  n,
  only,
  p,
  range,
  sub,
} from "./shared";

const asPieces = (w: number, r: number, d: number) =>
  `${mul(w, d)}에 ${n(r)}개를 더하면 ${add(w * d, r)}`;

export const commonDenominators = [
  family({
    key: "longest-entry-strictly-under-limit",
    lesson: 6,
    difficulty: "심화하",
    title: "길이 제한에 닿는 후보를 빼고 고르기",
    insight:
      "같은 크기의 조각 수로 맞춰 제한과 같은 후보를 제외한 뒤, 남은 것 중 가장 큰 후보를 찾는다.",
    prerequisites: [p.convert, p.compare],
    prompt:
      "한 줄 길이를 $@$등분해 줄 길이를 셉니다. 가 줄은 $@\\frac{@}{@}$줄, 나 줄은 $\\frac{@}{@}$줄, 다 줄은 $\\frac{@}{@}$줄입니다. 현수막에 쓸 줄은 $@\\frac{@}{@}$줄보다 짧은 것 중 가장 긴 것이어야 합니다. 어느 줄이 알맞은지와 그 길이를 가분수로 쓰고 이유를 설명하시오.",
    editions: [
      [5, 2, 1, 5, 13, 5, 12, 5, 2, 3, 5],
      [6, 2, 3, 6, 17, 6, 16, 6, 2, 4, 6],
      [7, 2, 3, 7, 18, 7, 20, 7, 2, 4, 7],
      [8, 2, 3, 8, 22, 8, 18, 8, 2, 3, 8],
    ],
    marks: [
      [
        "대분수로 쓴 길이 중 하나를 작은 조각 수로 바꾼다.",
        "가분수를 대분수로 바꾸어도 된다.",
        "분수 부분의 분자만 비교한다.",
      ],
      [
        "제한과 정확히 같은 후보를 제외한다.",
        "갖고 있는 줄과 기준을 같은 눈금으로 읽어도 된다.",
        "기준과 같은 줄을 짧은 쪽에 넣는다.",
      ],
      [
        "남은 것 중 가장 긴 것을 뽑는다.",
        "분모가 같은 가분수들의 분자를 차례로 비교해도 된다.",
        "전체 후보에서 가장 긴 것을 바로 고른다.",
      ],
    ],
    explain([d, w, r, , b, , c, , u, v]) {
      const a = w * d + r,
        max = u * d + v,
        vals = [a, b, c],
        labels = ["가", "나", "다"];
      const best = Math.max(...vals.filter((i) => i < max)),
        label = labels[vals.indexOf(best)];
      return [
        `${label} 줄, ${f(best, d)}줄`,
        `온전한 한 줄은 ${n(d)}조각이다. 가는 ${asPieces(w, r, d)}개이다. 나와 다는 분자를 읽어 각각 ${n(b)}, ${n(c)}조각이다.`,
        `길이 제한은 ${asPieces(u, v, d)}개이다. 꼭 ${n(max)}개인 줄은 제한과 같아 쓸 수 없다. 그보다 짧은 줄은 ${vals.flatMap((i, j) => (i < max ? [`${labels[j]}의 ${n(i)}조각`] : [])).join(", ")}이다.`,
        `조각의 크기가 모두 같아 남은 후보 중 조각 수가 가장 많은 ${label}가 가장 길다. 그 길이는 ${n(best)}조각이므로 ${f(best, d)}줄이다.`,
      ];
    },
    solve([d, w, r, da, b, db, c, dc, u, v, dd]) {
      const labels = ["가", "나", "다"],
        vals = [w * d + r, b, c],
        bound = u * d + v;
      const i = only(
        range(0, 2).filter(
          (j) =>
            da === d &&
            db === d &&
            dc === d &&
            dd === d &&
            vals[j] < bound &&
            !vals.some((x) => x < bound && x > vals[j]),
        ),
      );
      return [
        `${labels[i]} 줄, ${f(vals[i], d)}줄`,
        [[add(w * d, r), b, c], [bound], [f(vals[i], d)]],
      ];
    },
  }),
  family({
    key: "compare-after-only-one-line-is-lengthened",
    lesson: 6,
    difficulty: "심화하",
    title: "한쪽에만 보탠 뒤 따라잡았는지 판단",
    insight:
      "같은 조각으로 통일해 처음 모자란 양을 구한다. 추가량이 그 차에 미치는 영향을 비교하여 동점도 판별한다.",
    prerequisites: [p.convert, p.compare, p.unitParts],
    prompt:
      "한 띠를 $@$조각으로 똑같이 나눈 크기로 길이를 셉니다. 처음에 가 띠는 $@\\frac{@}{@}$줄이고 나 띠는 $\\frac{@}{@}$줄입니다. 가 띠에만 같은 조각 $@$개를 붙였습니다. 붙인 뒤 어느 쪽이 긴지 또는 같은지 판단하고, 두 띠가 몇 조각 차이인지 구하고 이유를 설명하시오.",
    editions: [
      [5, 2, 1, 5, 14, 5, 2],
      [6, 1, 4, 6, 13, 6, 4],
      [7, 2, 2, 7, 19, 7, 3],
      [8, 2, 3, 8, 23, 8, 6],
    ],
    marks: [
      [
        "처음 두 길이를 같은 조각 수로 읽는다.",
        "두 길이를 모두 대분수로 맞추어 비교해도 된다.",
        "가 띠의 자연수 부분을 빼고 분수만 본다.",
      ],
      [
        "조각을 더한 쪽이 한 곳임을 반영한다.",
        "가에 보탠 수를 처음 두 띠의 차와 비교해도 된다.",
        "두 띠에 같은 수를 더한다.",
      ],
      [
        "길이의 순서나 조각 수의 차 중 하나를 맞게 구한다.",
        "첫 차이를 채우고 남은 조각으로 어느 쪽이 긴지 알아도 된다.",
        "차가 없는데 먼저 더 길었던 띠를 고른다.",
      ],
    ],
    explain([d, w, r, , b, , x]) {
      const a = w * d + r,
        a2 = a + x,
        delta = Math.abs(a2 - b),
        winner =
          a2 === b
            ? "두 띠의 길이가 같다"
            : a2 > b
              ? "가 띠가 더 길다"
              : "나 띠가 더 길다";
      return [
        `${winner}, ${n(delta)}조각 차이`,
        `가는 ${asPieces(w, r, d)}조각이고 나는 가분수의 분자를 읽어 ${n(b)}조각이다. 조각 크기가 같으므로 처음 나는 ${sub(b, a)}조각 더 길다.`,
        `가에만 ${n(x)}조각을 더해 ${add(a, x)}조각이 되었다. 나는 ${n(b)}조각 그대로이다.`,
        `${a2 === b ? `둘 다 ${n(b)}조각으로 같은 길이이다. 따라서 차는 ${n(0)}조각이다.` : `${a2 > b ? "가" : "나"}가 조각이 더 많아 길다. ${sub(Math.max(a2, b), Math.min(a2, b))}이므로 ${n(delta)}조각 차이이다.`}`,
      ];
    },
    solve([d, w, r, , b, , x]) {
      const old = b - (w * d + r),
        signed = x - old,
        gap = Math.abs(signed);
      return [
        `${signed === 0 ? "두 띠의 길이가 같다" : signed > 0 ? "가 띠가 더 길다" : "나 띠가 더 길다"}, ${n(gap)}조각 차이`,
        [[sub(b, w * d + r)], [add(w * d + r, x)], [gap]],
      ];
    },
  }),
  family({
    key: "largest-cross-drawer-difference",
    lesson: 6,
    difficulty: "심화중",
    title: "서로 다른 서랍에서 가장 멀리 떨어진 길이",
    insight:
      "차의 두 방향을 따로 보고 각 방향에서 가능한 끝값을 고른다. 두 끝값의 차를 비교해 서로 다른 서랍의 제한을 지킨다.",
    prerequisites: [p.convert, p.compare],
    prompt:
      "모두 같은 한 줄을 $@$등분하여 띠의 길이를 적었습니다. 가 서랍의 두 띠는 $@\\frac{@}{@}$줄과 $\\frac{@}{@}$줄, 나 서랍의 두 띠는 $@\\frac{@}{@}$줄과 $\\frac{@}{@}$줄입니다. 각 서랍에서 하나씩 골라 길이 차이가 가장 크게 하려 합니다. 가, 나 순서로 각각의 길이를 가분수로 쓰고 몇 조각 차이인지 설명하시오.",
    editions: [
      [5, 1, 2, 5, 14, 5, 2, 1, 5, 17, 5],
      [6, 2, 3, 6, 9, 6, 1, 5, 6, 16, 6],
      [7, 2, 3, 7, 10, 7, 2, 1, 7, 11, 7],
      [8, 1, 5, 8, 25, 8, 2, 4, 8, 21, 8],
    ],
    marks: [
      [
        "각 서랍에서 적어도 한 길이를 조각 수로 나타낸다.",
        "모두 대분수로 나타내어 순서를 먼저 정해도 된다.",
        "대분수에 있는 분수 부분만 비교한다.",
      ],
      [
        "두 방향 중 하나의 가장 큰 차를 구한다.",
        "각 서랍에서 하나씩 고른 가능한 네 쌍을 모두 비교해도 된다.",
        "서랍을 구별하지 않고 가장 긴 것과 가장 짧은 것을 고른다.",
      ],
      [
        "두 방향을 비교해 가, 나 순서로 답한다.",
        "네 쌍의 조각 수 차이를 표에 적어 최댓값을 골라도 된다.",
        "차이가 큰 쌍 대신 두 길이의 합이 큰 쌍을 고른다.",
      ],
    ],
    explain([d, w, r, , b, , u, v, , e]) {
      const a = w * d + r,
        c = u * d + v,
        glo = Math.min(a, b),
        ghi = Math.max(a, b),
        nlo = Math.min(c, e),
        nhi = Math.max(c, e);
      const first = ghi - nlo,
        second = nhi - glo,
        best = first > second ? [ghi, nlo] : [glo, nhi];
      return [
        `가 ${f(best[0], d)}줄, 나 ${f(best[1], d)}줄, ${n(Math.max(first, second))}조각 차이`,
        `같은 한 줄을 같은 수로 나눈 조각을 센다. 가 서랍은 ${asPieces(w, r, d)}개인 띠와 ${n(b)}개인 띠를 갖고 있다. 나 서랍은 ${asPieces(u, v, d)}개인 띠와 ${n(e)}개인 띠를 갖고 있다.`,
        `가가 더 긴 경우에는 가의 긴 띠와 나의 짧은 띠를 골라야 차가 가장 크다. 그 차는 ${sub(ghi, nlo)}조각이다. 나가 더 긴 경우에는 나의 긴 띠와 가의 짧은 띠를 골라 ${sub(nhi, glo)}조각의 차를 얻는다. 각 방향에서 짧은 쪽을 늘리거나 긴 쪽을 줄이면 차가 작아진다.`,
        `두 경우 중 큰 차이는 ${n(Math.max(first, second))}조각이다. 이때 가는 ${n(best[0])}조각, 나는 ${n(best[1])}조각이므로 각각 ${f(best[0], d)}, ${f(best[1], d)}줄이다.`,
      ];
    },
    solve([d, w, r, , b, , u, v, , e]) {
      const pairs = [w * d + r, b].flatMap((a) =>
        [u * d + v, e].map((c) => ({ a, c, gap: Math.abs(a - c) })),
      );
      const max = Math.max(...pairs.map(({ gap }) => gap)),
        { a, c } = only(pairs.filter(({ gap }) => gap === max));
      return [
        `가 ${f(a, d)}줄, 나 ${f(c, d)}줄, ${n(max)}조각 차이`,
        [
          [add(w * d, r), add(u * d, v)],
          [
            sub(Math.max(w * d + r, b), Math.min(u * d + v, e)),
            sub(Math.max(u * d + v, e), Math.min(w * d + r, b)),
          ],
          [f(a, d), f(c, d)],
        ],
      ];
    },
  }),
  family({
    key: "interval-labels-except-whole-lengths",
    lesson: 6,
    difficulty: "심화중",
    title: "열린 끝과 닫힌 끝이 있는 길이 표지",
    insight:
      "두 끝을 조각 수로 읽고 같은 길이가 허용되는 끝을 가른다. 그 사이의 자연수만 따로 제외해 전 후보를 낸다.",
    prerequisites: [p.convert, p.unpack, p.compare],
    prompt:
      "수조의 길이 눈금은 한 칸이 $\\frac{1}{@}$줄입니다. 길이가 $@\\frac{@}{@}$줄보다 크고 $\\frac{@}{@}$줄 이하인 모든 눈금 중 온전한 줄 수만 나타내는 눈금은 제외하고 표를 붙입니다. 표를 붙일 길이를 분모가 같은 가분수로 모두 쓰고 이유를 설명하시오.",
    editions: [
      [4, 1, 2, 4, 10, 4],
      [5, 2, 2, 5, 17, 5],
      [6, 1, 4, 6, 15, 6],
      [7, 2, 4, 7, 24, 7],
    ],
    marks: [
      [
        "아래쪽 기준을 눈금 칸의 수로 바꾼다.",
        "두 기준을 대분수로 통일해 어떤 눈금 사이인지 나타내도 된다.",
        "대분수의 분수 부분만 기준으로 삼는다.",
      ],
      [
        "더 큰 쪽의 끝과 이하인 쪽의 끝을 구별한다.",
        "낮은 끝 바로 다음 눈금부터 높은 끝까지 차례로 써도 된다.",
        "높은 기준과 같은 눈금도 제외한다.",
      ],
      [
        "온전한 줄 눈금을 제외한다.",
        "가분수의 분자를 분모로 나누어 나머지 없는 것을 걸러도 된다.",
        "구간에 있는 모든 눈금을 그대로 답한다.",
      ],
    ],
    explain([d, w, r, , hi]) {
      const lo = w * d + r,
        vals = range(lo + 1, hi),
        dropped = vals.filter((v) => v % d === 0),
        kept = vals.filter((v) => v % d !== 0);
      return [
        kept.map((v) => f(v, d)).join(", "),
        `아래쪽 기준은 ${asPieces(w, r, d)}칸이고 위쪽 기준은 분자가 ${n(hi)}이므로 ${n(hi)}칸이다. 눈금 한 칸의 크기는 두 기준에서 같다.`,
        `아래쪽 기준보다 커야 하므로 다음 칸인 ${add(lo, 1)}에서 시작하고, 위쪽 기준과 같은 것은 허용하므로 ${n(hi)}까지 센다. 조각 수 후보는 ${list(vals)}이다.`,
        `${n(d)}칸마다 온전한 줄을 나타내므로 나머지 없이 나누어지는 ${list(dropped)}칸 눈금은 제외한다. 남은 곳의 칸 수를 분자로 쓰면 ${kept.map((v) => f(v, d)).join(", ")}이다.`,
      ];
    },
    solve([d, w, r, e, hi, g]) {
      const threshold = w * d + r,
        vals = range(1, hi).filter(
          (v) => e === d && g === d && v > threshold && v % d !== 0,
        );
      return [
        vals.map((v) => f(v, d)).join(", "),
        [
          [add(w * d, r), hi],
          [add(threshold, 1), hi],
          vals.map((v) => f(v, d)),
        ],
      ];
    },
  }),
  family({
    key: "match-long-enough-straps-without-reusing-them",
    lesson: 6,
    difficulty: "심화상",
    title: "한 번씩만 쓰는 긴 손잡이 배정",
    insight:
      "작은 요구에도 부족한 띠를 먼저 찾고, 높은 기준을 만족시키는 띠의 자리 수로 상한을 세워 실제 짝으로 확인한다.",
    prerequisites: [p.convert, p.compare, p.unitParts],
    prompt:
      "같은 한 줄을 $@$등분해 길이를 잽니다. 손잡이용 띠 가, 나, 다의 길이는 각각 $@\\frac{@}{@}$줄, $\\frac{@}{@}$줄, $\\frac{@}{@}$줄입니다. 상자 첫째, 둘째, 셋째의 기준 길이는 차례로 $\\frac{@}{@}$줄, $\\frac{@}{@}$줄, $@\\frac{@}{@}$줄입니다. 상자마다 기준보다 긴 띠를 하나 달아야 하고 같은 띠는 다시 쓸 수 없습니다. 최대 몇 상자에 달 수 있는지와, 그때 달 수 있는 띠와 상자 짝의 배치를 모두 쓰고 이유를 설명하시오.",
    editions: [
      [5, 2, 2, 5, 14, 5, 17, 5, 12, 5, 14, 5, 3, 1, 5],
      [6, 2, 1, 6, 18, 6, 21, 6, 12, 6, 18, 6, 3, 2, 6],
      [7, 2, 4, 7, 15, 7, 25, 7, 15, 7, 18, 7, 3, 3, 7],
      [8, 2, 1, 8, 20, 8, 27, 8, 16, 8, 20, 8, 3, 4, 8],
    ],
    marks: [
      [
        "대분수인 띠와 기준을 같은 조각 수로 바꾼다.",
        "가분수를 대분수로 바꾸어도 된다.",
        "띠의 분수 부분만 기준과 비교한다.",
      ],
      [
        "길이 기준보다 큰 띠만 가능한 후보에 넣는다.",
        "띠마다 가능한 상자를 표로 나타내도 된다.",
        "기준과 같은 띠도 사용할 수 있다고 한다.",
      ],
      [
        "최대 배치의 개수를 구하고 중복 띠 없는 경우를 확인한다.",
        "상자에서 가장 제한된 자리부터 채우고 나머지 자리를 검사해도 된다.",
        "하나의 띠를 둘 이상의 상자에 넣는다.",
      ],
    ],
    explain([d, w, r, , b, , c, , lo, , mid, , u, v]) {
      const strips = [w * d + r, b, c],
        caps = [lo, mid, u * d + v],
        labels = ["가", "나", "다"],
        bins = ["첫째", "둘째", "셋째"];
      const allowed = caps.map((k) =>
        strips.flatMap((v, i) => (v > k ? [i] : [])),
      );
      const pairs = range(0, 2).flatMap((i) =>
        range(i + 1, 2).flatMap((j) =>
          allowed[i].flatMap((a) =>
            allowed[j]
              .filter((b) => a !== b)
              .map(
                (b) => `${bins[i]}에 ${labels[a]}, ${bins[j]}에 ${labels[b]}`,
              ),
          ),
        ),
      );
      const answer = `${n(2)}상자, ${pairs.join(" / ")}`;
      return [
        answer,
        `가 띠 길이는 ${asPieces(w, r, d)}조각이다. 나, 다는 각각 ${n(b)}, ${n(c)}조각이다. 상자의 기준은 첫째 ${n(lo)}조각, 둘째 ${n(mid)}조각이고 셋째는 ${asPieces(u, v, d)}조각이다.`,
        `각 기준보다 큰 띠만 고르면 ${allowed.map((ls, i) => `${bins[i]}는 ${ls.length ? ls.map((k) => labels[k]).join(", ") : "없음"}`).join(", ")}이다. 둘째나 셋째에 달 수 있는 띠를 모두 모아도 다 띠 하나뿐이다. 다 띠는 한 번만 쓸 수 있으므로 세 상자를 모두 채울 수 없다.`,
        `첫째를 빼면 둘째와 셋째 중 한 곳만 채울 수 있다. 두 상자를 채우려면 첫째에 하나를 달고 둘째 또는 셋째에 다 띠를 달아야 한다. 같은 띠를 두 번 쓰지 않는 배치는 ${pairs.join(" 또는 ")}이다. 이 배치로 두 상자를 채울 수 있으므로 최대는 ${n(2)}상자이다.`,
      ];
    },
    solve([d, w, r, , b, , c, , lo, , mid, , u, v]) {
      const labels = ["가", "나", "다"],
        bins = ["첫째", "둘째", "셋째"],
        strips = [w * d + r, b, c],
        caps = [lo, mid, u * d + v];
      const assignments = [-1, 0, 1, 2];
      const good = assignments
        .flatMap((a) =>
          assignments.flatMap((b) => assignments.map((c) => [a, b, c])),
        )
        .filter((xs) => {
          const used = xs.filter((a) => a !== -1);
          return (
            new Set(used).size === used.length &&
            xs.every((a, i) => a === -1 || strips[a] > caps[i])
          );
        });
      const max = Math.max(
        ...good.map((xs) => xs.filter((a) => a !== -1).length),
      );
      const plans = good
        .filter((xs) => xs.filter((a) => a !== -1).length === max)
        .sort((a, b) => {
          const firstEmpty = a.indexOf(-1),
            secondEmpty = b.indexOf(-1);
          return (
            secondEmpty - firstEmpty ||
            a[0] - b[0] ||
            a[1] - b[1] ||
            a[2] - b[2]
          );
        });
      const pairs = plans.map((xs) =>
        xs
          .flatMap((j, i) => (j < 0 ? [] : [`${bins[i]}에 ${labels[j]}`]))
          .join(", "),
      );
      return [
        `${n(max)}상자, ${pairs.join(" / ")}`,
        [
          [add(w * d, r), add(u * d, v)],
          ["둘째", "셋째"],
          [max, ...pairs],
        ],
      ];
    },
  }),
  family({
    key: "split-a-fixed-length-under-three-order-constraints",
    lesson: 6,
    difficulty: "심화상",
    title: "합친 길이는 같고 크기 조건은 다른 두 띠",
    insight:
      "서로 다른 분수 꼴의 세 기준을 조각 수로 바꾼다. 합이 고정된 짝을 남은 범위에서 만들고 가와 나의 대소까지 검사한다.",
    prerequisites: [p.convert, p.unpack, p.compare, p.unitParts],
    prompt:
      "같은 한 줄을 $@$등분한 조각 $@$개를 모두 사용해 가 띠와 나 띠를 하나씩 만듭니다. 가는 $@\\frac{@}{@}$줄 이상 $\\frac{@}{@}$줄 이하이고, 나는 $@\\frac{@}{@}$줄 이상입니다. 가 띠는 나 띠보다 길어야 합니다. 가, 나 순서로 가능한 모든 길이의 짝을 같은 분모의 가분수로 나타내고 이유를 설명하시오.",
    editions: [
      [5, 30, 2, 4, 5, 19, 5, 2, 2, 5],
      [6, 38, 3, 1, 6, 24, 6, 2, 3, 6],
      [7, 43, 3, 1, 7, 26, 7, 2, 4, 7],
      [8, 49, 3, 2, 8, 29, 8, 2, 4, 8],
    ],
    marks: [
      [
        "대분수인 기준 하나를 조각 수로 바꾼다.",
        "모든 기준을 같은 크기의 조각으로 직접 표시해도 된다.",
        "자연수 부분을 빼고 남은 분수만 기준으로 삼는다.",
      ],
      [
        "가의 후보마다 모두 썼을 때 나의 수를 구한다.",
        "나의 최솟값을 먼저 빼 가의 상한을 더 좁혀도 된다.",
        "두 띠의 합을 맞추지 않고 두 길이를 따로 고른다.",
      ],
      [
        "나의 하한과 가가 더 길다는 조건을 모두 확인한다.",
        "조각 수의 짝을 표로 만들고 두 조건을 함께 표시해도 된다.",
        "두 띠가 같은 길이인 후보를 포함한다.",
      ],
    ],
    explain([d, t, w, r, , hi, , u, v]) {
      const lo = w * d + r,
        cutoff = u * d + v,
        vals = range(lo, hi);
      const good = vals.filter((a) => t - a >= cutoff && a > t - a);
      const pairs = good.map((a) => `(${f(a, d)}, ${f(t - a, d)})`);
      return [
        pairs.join(", "),
        `한 줄은 ${n(d)}조각이다. 가의 아래 기준은 ${asPieces(w, r, d)}개이고 위 기준은 ${n(hi)}개이다. 나의 아래 기준은 ${asPieces(u, v, d)}개이다.`,
        `가는 양 끝을 포함해 ${list(vals)}개를 후보로 가진다. 모든 조각을 썼으므로 나의 양은 차례로 ${vals.map((a) => sub(t, a)).join(", ")}개이다. 이 짝 이외에는 합이 ${n(t)}개가 되지 않는다.`,
        `나에 ${n(cutoff)}개 이상이 있고 동시에 가가 나보다 큰 짝은 ${good.map((a) => `가 ${n(a)}개와 나 ${n(t - a)}개`).join(", ")}이다. 모든 조각의 크기가 같아 분자에 각 조각 수를 쓰면 ${pairs.join(", ")}이다.`,
      ];
    },
    solve([d, t, w, r, e, hi, g, u, v, h]) {
      const lo = w * d + r,
        cutoff = u * d + v;
      const vals = range(cutoff, t - 1)
        .filter(
          (b) =>
            e === d &&
            g === d &&
            h === d &&
            t - b >= lo &&
            t - b <= hi &&
            t - b > b,
        )
        .reverse();
      return [
        vals.map((b) => `(${f(t - b, d)}, ${f(b, d)})`).join(", "),
        [
          [add(w * d, r), hi, add(u * d, v)],
          [...vals.map((b) => sub(t, t - b))],
          [...vals.map((b) => n(b))],
        ],
      ];
    },
  }),
];
