import {
  div,
  family,
  list,
  mul,
  n,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

const sections = ["가", "나", "다"] as const;

export const planGraphs = [
  family({
    key: "count-layouts-with-limited-large-stickers",
    lesson: 2,
    difficulty: "심화상",
    title: "칸 수와 큰 스티커 수를 모두 맞추는 그리기 방법",
    insight:
      "줄마다 놓을 수 있는 큰 그림 수의 범위를 구하고, 전체 큰 그림 수를 따라 첫 줄부터 배정 범위를 좁혀 빠짐없이 센다.",
    prerequisites: [p.remainderBound, p.read, p.total],
    prompt:
      "텃밭 가, 나, 다에서 모종을 차례로 $@$개, $@$개, $@$개 받았습니다. 이를 세 줄짜리 그림그래프로 나타냅니다. 큰 그림 스티커 하나는 모종 $@$개, 작은 그림 스티커 하나는 한 개를 뜻합니다. 각 줄에는 스티커를 $@$개까지 붙일 수 있습니다. 큰 스티커는 가진 $@$개를 모두 쓰고 작은 스티커는 필요한 만큼 쓸 수 있습니다. 세 줄의 큰 스티커 수가 차례로 어떻게 될 수 있는지 모두 쓰고 몇 가지인지 설명하시오. 같은 줄 안에서 붙인 순서만 다른 방법은 한 가지로 셉니다.",
    editions: [
      [10, 11, 12, 5, 8, 4],
      [10, 11, 12, 4, 9, 5],
      [9, 10, 11, 3, 8, 6],
      [12, 13, 16, 4, 10, 6],
    ],
    marks: [
      [
        "한 줄 이상에서 큰 스티커를 놓을 수 있는 범위를 구한다.",
        "큰 스티커를 하나씩 붙이고 남은 칸과 낱개를 비교하는 표로 나타내도 된다.",
        "큰 스티커의 개수만 줄마다의 칸 수와 비교한다.",
      ],
      [
        "앞 두 줄의 큰 스티커 수를 정하고 남은 수로 마지막 줄을 확인한다.",
        "세 줄의 범위를 표에 적고 세 수의 합이 정해진 수인지 확인해도 된다.",
        "가능한 수를 줄마다 서로 따로 골라 붙인다.",
      ],
      [
        "붙인 순서가 같은 방법임을 명시하거나, 한 줄의 큰 수가 정해지면 작은 수가 하나로 정해짐을 보인다.",
        "서로 다른 큰 그림 수의 순서쌍 목록 대신 각 경우의 큰 그림 수와 작은 그림 수를 줄별 표로 적어도 된다.",
        "같은 줄에서 스티커 순서를 바꿔 새 방법으로 센다.",
      ],
    ],
    explain([a, b, c, k, cap, total]) {
      const amounts = [a, b, c];
      const options = amounts.map((v) => {
        const max = Math.floor(v / k);
        const min = Math.max(0, Math.ceil((v - cap) / (k - 1)));
        return range(min, max);
      });
      const triples: number[][] = [];
      const comparisons = options[0].map((i) => {
        const valid: string[] = [];
        const rest = total - i;
        const checks = options[1].map((j) => {
          const need = rest - j;
          if (!options[2].includes(need))
            return `나에 ${n(j)}개를 놓으면 다에는 ${sub(rest, j)}개가 필요해 다의 범위에서 벗어난다.`;
          triples.push([i, j, need]);
          valid.push(n(`(${i}, ${j}, ${need})`));
          return `나에 ${n(j)}개를 놓으면 다에는 ${sub(rest, j)}개를 놓을 수 있다.`;
        });
        return `가에 ${n(i)}개를 놓으면 나와 다에 합쳐 ${sub(total, i)}개를 놓는다. ${checks.join(" ")} ${valid.length ? `이때 되는 것은 ${valid.join(", ")}이다.` : "이때 되는 방법은 없다."}`;
      });
      const answer = triples
        .map((triple) => n(`(${triple.join(", ")})`))
        .join(", ");
      return [
        `${answer}, 모두 ${n(triples.length)}가지`,
        `전부 작은 스티커로 그리다가 ${n(k)}개를 큰 스티커 하나로 바꾸면 그림 자리가 ${sub(k, 1)}칸씩 줄어든다. ${amounts
          .map((amount, i) => {
            const sizes = options[i];
            const min = sizes[0];
            const max = sizes[sizes.length - 1];
            return `${sections[i]}에서는 작은 그림만 쓰면 ${n(amount)}칸이 필요하다. 큰 그림 ${n(min - 1)}개로 바꾸면 ${n(`${amount}-(${k}-1)\\times${min - 1}=${amount - (k - 1) * (min - 1)}`)}칸으로 ${n(cap)}칸을 넘는다. ${n(min)}개로 바꾸면 ${n(`${amount}-(${k}-1)\\times${min}=${amount - (k - 1) * min}`)}칸으로 들어맞는다. 큰 그림 ${n(max)}개는 모종 ${mul(k, max)}개를 나타내어 그릴 수 있지만, ${mul(k, max + 1)}은 모종 ${n(amount)}개를 넘는다. 따라서 큰 그림 수는 ${list(sizes)} 중 하나이다.`;
          })
          .join(" ")}`,
        `큰 스티커는 세 줄에 모두 ${n(total)}개를 붙여야 한다. 가의 가능한 큰 스티커 수마다 나의 가능한 수를 차례로 넣고 다에 남는 수를 확인한다. ${comparisons.join(" ")}`,
        `큰 스티커 수가 정해지면 해당 줄의 작은 스티커 수는 모종 수에서 큰 스티커가 나타내는 모종을 빼면 하나로 정해진다. 붙이는 순서는 세지 않으므로 ${answer}의 ${n(triples.length)}가지이다.`,
      ];
    },
    solve([a, b, c, k, cap, total]) {
      requireCondition(k > 1);
      const [r, s, t] = [a, b, c].map((value) =>
        range(0, cap).flatMap((large) =>
          range(0, cap - large)
            .filter((small) => large * k + small === value)
            .map(() => large),
        ),
      );
      const valid = r.flatMap((x) =>
        s.flatMap((y) =>
          t
            .filter((z) => x + y + z === total)
            .map((z) => n(`(${x}, ${y}, ${z})`)),
        ),
      );
      requireCondition(valid.length > 0);
      return [
        `${valid.join(", ")}, 모두 ${n(valid.length)}가지`,
        [[list(r), list(s), list(t)], valid, [...valid, valid.length]],
      ];
    },
  }),
  family({
    key: "pick-a-shared-legend-between-two-layout-limits",
    lesson: 2,
    difficulty: "심화상",
    title: "가장 긴 줄과 두 줄의 간격을 함께 맞추는 범례",
    insight:
      "범례 후보마다 세 줄을 모두 다시 그리고, 개별 줄의 칸 상한과 두 줄 사이의 그림 수 차이 하한을 함께 적용한다.",
    prerequisites: [p.inverse, p.exact, p.read],
    prompt:
      "가, 나, 다 모둠이 모은 종이 띠는 차례로 $@$개, $@$개, $@$개입니다. 한 줄에 최대 $@$칸이 있는 게시판에 세 줄의 그림그래프를 그립니다. 각 칸에 그림 하나를 그리며, 나 줄은 가 줄보다 그림이 적어도 $@$개 더 많아야 합니다. 그림 하나가 나타낼 수 있는 수는 $@$개, $@$개, $@$개 중 하나입니다. 모든 줄에 같은 값을 쓰고 종이 띠를 남김없이 나타낼 때 알맞은 값과 세 줄의 그림 수를 이유와 함께 쓰시오.",
    editions: [
      [12, 24, 36, 13, 4, 2, 3, 4],
      [16, 32, 48, 13, 4, 2, 4, 8],
      [12, 30, 42, 15, 6, 2, 3, 6],
      [24, 36, 48, 13, 3, 3, 4, 6],
    ],
    marks: [
      [
        "한 기준 이상에서 적어도 두 줄의 그림 수를 정확히 구한다.",
        "범례 후보로 같은 묶음을 만들어 그림 수를 세어도 된다.",
        "줄마다 다른 기준으로 그림 수를 셈한다.",
      ],
      [
        "한 기준 이상에서 칸 수와 가, 나의 그림 수 차이를 둘 다 확인한다.",
        "다 줄이 가장 길다는 점을 이용해 다 줄만 칸 수와 비교해도 된다.",
        "가 줄과 나 줄의 두 줄 합계를 차이로 본다.",
      ],
      [
        "틀린 두 범례 중 하나 이상을 어느 조건이 맞지 않는지 들어 제외한다.",
        "두 조건에서 필요한 그림 수 범위를 찾아 범례를 골라도 된다.",
        "한 조건만 맞으면 선택한다.",
      ],
    ],
    explain([a, b, c, cap, minGap, ...legends]) {
      const amounts = [a, b, c];
      const candidates = legends.map((unit) => ({
        unit,
        counts: amounts.map((v) => v / unit),
      }));
      const chosen = only(
        candidates.filter(
          ({ counts: [x, y, z] }) => z <= cap && y - x >= minGap,
        ),
      );
      const tooLong = only(candidates.filter(({ counts: [, , z] }) => z > cap));
      const tooClose = only(
        candidates.filter(({ counts: [x, y] }) => y - x < minGap),
      );
      return [
        `한 그림에 ${n(chosen.unit)}개, 가·나·다 순서로 ${list(chosen.counts)}개의 그림`,
        `한 그림의 값마다 각 줄의 종이 띠 수를 똑같이 묶는다. ${candidates
          .map(
            ({ unit }) =>
              `한 그림이 ${n(unit)}개일 때 가, 나, 다는 차례로 ${div(a, unit)}, ${div(b, unit)}, ${div(c, unit)}개의 그림으로 남김없이 나타난다.`,
          )
          .join(" ")}`,
        `어느 기준이든 다 줄이 가장 길므로 다 줄이 ${n(cap)}칸에 들면 나머지 두 줄도 들어간다. 한 그림이 ${n(tooLong.unit)}개일 때 다 줄이 ${n(tooLong.counts[2])}칸이라 너무 길다. 나 줄과 가 줄의 차이는 각 기준에서 차례로 ${candidates.map(({ counts: [x, y] }) => sub(y, x)).join(", ")}칸이다. 한 그림이 ${n(tooClose.unit)}개일 때 차이가 ${n(tooClose.counts[1] - tooClose.counts[0])}칸이라 적어도 ${n(minGap)}개 차이가 나야 하는 조건에 맞지 않는다.`,
        `한 그림을 ${n(chosen.unit)}개로 정하면 가장 긴 다 줄도 ${n(chosen.counts[2])}칸으로 들어간다. 나 줄은 가 줄보다 ${n(chosen.counts[1] - chosen.counts[0])}칸 더 길다. 따라서 두 조건을 함께 만족하는 기준은 이것 하나이고 그림 수는 가, 나, 다 순서로 ${list(chosen.counts)}개이다.`,
      ];
    },
    solve([a, b, c, cap, minGap, ...legends]) {
      const candidates = legends.map((k) => ({
        k,
        rows: [a, b, c].map((amount) =>
          only(range(1, c).filter((j) => j * k === amount)),
        ),
      }));
      const { k, rows } = only(
        candidates.filter(
          ({ rows: [x, y, z] }) =>
            [x, y, z].every((count) => count <= cap) && y >= x + minGap,
        ),
      );
      return [
        `한 그림에 ${n(k)}개, 가·나·다 순서로 ${list(rows)}개의 그림`,
        [
          candidates.flatMap(({ k }) => [div(a, k), div(b, k), div(c, k)]),
          candidates.map(({ rows: [x, y] }) => sub(y, x)),
          [k, list(rows)],
        ],
      ];
    },
  }),
];
