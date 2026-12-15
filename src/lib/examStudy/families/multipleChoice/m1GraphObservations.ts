import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

type Point = [time: number, value: number];

const printPoints = (points: Point[]) =>
  points.map(([time, value]) => `(${time},${value})`).join(", ");

const parsePoints = (text: string): Point[] =>
  [...text.matchAll(/\((\d+),(\d+)\)/g)].map(([, time, value]) => [
    Number(time),
    Number(value),
  ]);

export const M1_GRAPH_OBSERVATION_MCQ = [
  nativeNumericChoice({
    key: "graph-overlapping-thresholds-on-two-clocks",
    title: "시계가 다른 두 그래프에서 두 표시값이 동시에 기준 이상인 시간",
    grade: "중1",
    section: "그래프의 이해",
    difficulty: "심화중",
    basis:
      "같은 신호의 시각으로 두 그래프의 시간 기준을 맞춘 뒤, 각 그래프에서 읽은 두 구간의 겹치는 길이를 구한다.",
    make(rng) {
      const startA = intBetween(rng, 18, 27);
      const startB = startA + intBetween(rng, -4, 4);
      const widthA = 2 * intBetween(rng, 4, 7);
      const widthB = 2 * intBetween(rng, 4, 7);
      const syncA = intBetween(rng, 12, 15);
      const lag = intBetween(rng, 6, 10) * (intBetween(rng, 0, 1) ? 1 : -1);
      const syncB = syncA + lag;
      const endA = startA + widthA;
      const endB = startB + widthB;
      const graph = (start: number, width: number): Point[] => [
        [start - 1, 0],
        [start, 2],
        [start + width / 2, 4],
        [start + width, 2],
        [start + width + 1, 0],
      ];
      const pointsA = graph(startA, widthA);
      const pointsB = graph(startB + lag, widthB);
      const start = Math.max(startA, startB);
      const end = Math.min(endA, endB);
      const answer = end - start;
      const direction = lag > 0 ? "앞선다" : "늦다";
      const clockGap = `$${Math.max(syncA, syncB)}-${Math.min(syncA, syncB)}=${Math.abs(lag)}$`;
      return {
        parameters: { pointsA, pointsB, syncA, syncB },
        stem: `두 관측기 가와 나의 표시값을 그린 꺾은선 그래프가 있다. 각 그래프의 가로좌표는 그 관측기에 달린 시계의 시각(분)이고, 세로좌표는 표시값이다. 가의 그래프는 점 $${printPoints(pointsA)}$를, 나의 그래프는 점 $${printPoints(pointsB)}$를 차례로 이은 것이다. 두 관측기의 시계는 같은 속도로 움직인다. 같은 시작 신호에서 가의 시계는 $${syncA}$분, 나의 시계는 $${syncB}$분을 가리켰다. 두 표시값이 모두 $2$ 이상인 시간은 몇 분인가?`,
        answer,
        distractors: [answer - 1, answer + 1, 2 * answer, 2 * answer + 1],
        solution: `같은 순간에 나의 시계가 가의 시계보다 ${clockGap}분 ${direction}. 가의 표시값은 가의 시계로 $${startA}$분부터 $${endA}$분까지 $2$ 이상이다. 나의 표시값은 나의 시계로 $${startB + lag}$분부터 $${endB + lag}$분까지 $2$ 이상이므로, 가의 시계로는 $${startB}$분부터 $${endB}$분까지이다. 두 구간은 $${start}$분부터 $${end}$분까지 겹친다. 따라서 $${end}-${start}=${answer}$분이다.`,
      };
    },
    solve(stem) {
      const graphs = stem.match(
        /가의 그래프는 점 \$([\d(), ]+)\$를, 나의 그래프는 점 \$([\d(), ]+)\$/,
      );
      if (!graphs) return NaN;
      const [syncA, syncB, threshold] = readNumbers(
        stem,
        /같은 시작 신호에서 가의 시계는 \$(\d+)\$분, 나의 시계는 \$(\d+)\$분.*모두 \$(\d+)\$ 이상/,
      );
      const a = parsePoints(graphs[1]);
      const b = parsePoints(graphs[2]);
      const activeSegments = (points: Point[]): Point[] =>
        points.slice(1).flatMap(([x, y], i) => {
          const [previousX, previousY] = points[i];
          if (previousY >= threshold && y >= threshold) return [[previousX, x]];
          if (previousY < threshold && y < threshold) return [];
          const crossing =
            previousX +
            ((threshold - previousY) * (x - previousX)) / (y - previousY);
          return previousY < threshold
            ? [[crossing, x]]
            : [[previousX, crossing]];
        });
      const lag = syncB - syncA;
      const segmentsB = activeSegments(b);
      let minutes = 0;
      for (const [startA, endA] of activeSegments(a)) {
        for (const [startB, endB] of segmentsB) {
          const start = Math.max(startA, startB - lag);
          const end = Math.min(endA, endB - lag);
          minutes += Math.max(0, end - start);
        }
      }
      return minutes;
    },
  }),
  nativeNumericChoice({
    key: "graph-equal-readings-at-paired-observation-times",
    title: "시각의 합과 같은 표시값으로 앞선 관측 시각 찾기",
    grade: "중1",
    section: "그래프의 이해",
    difficulty: "심화중",
    basis:
      "한 그래프의 증가 구간과 감소 구간을 따로 읽고, 시각의 합을 유지하며 두 값을 같게 만드는 관측 시각을 찾는다.",
    make(rng) {
      const first = intBetween(rng, 1, 4);
      const earlier = first + intBetween(rng, 2, 6);
      const later = earlier + intBetween(rng, 7, 13);
      const upEnd = earlier + intBetween(rng, 1, 3);
      const downStart = later - intBetween(rng, 1, 2);
      const last = later + intBetween(rng, 1, 4);
      const up = intBetween(rng, 1, 4);
      const downDraw = intBetween(rng, 1, 4);
      const down = downDraw >= up ? downDraw + 1 : downDraw;
      const height = intBetween(rng, 30, 45);
      const firstValue = height - up * (earlier - first);
      const lastValue = height - down * (last - later);
      const sum = earlier + later;
      const earliest = Math.max(first, sum - last);
      const paired = sum - earliest;
      const earlyValue = firstValue + up * (earliest - first);
      const pairedValue = lastValue + down * (last - paired);
      const gain = Math.abs(up - down);
      const difference = Math.abs(earlyValue - pairedValue);
      const points: Point[] = [
        [first, firstValue],
        [upEnd, height + up * (upEnd - earlier)],
        [downStart, height + down * (later - downStart)],
        [last, lastValue],
      ];
      return {
        parameters: { points, sum },
        stem: `시간에 따른 표시값을 나타낸 꺾은선 그래프는 점 $${printPoints(points)}$를 차례로 이은 것이다. 가로좌표의 단위는 분이다. 정수인 두 시각에 표시값을 읽었다. 앞 시각은 $${first}$분 이상 $${upEnd}$분 이하이고, 뒤 시각은 $${downStart}$분 이상 $${last}$분 이하이다. 두 시각의 합이 $${sum}$이고 표시값이 서로 같을 때, 앞 시각은 몇 분인가?`,
        answer: earlier,
        distractors: [earlier - 1, earlier + 1, Math.floor(sum / 2), later],
        solution: `첫 구간에서 표시값은 $1$분마다 $${up}$씩 늘고, 마지막 구간에서 표시값은 $1$분마다 $${down}$씩 줄어든다. 두 시각의 합이 $${sum}$이고 뒤 시각은 $${last}$분을 넘을 수 없으므로 가능한 가장 이른 앞 시각은 $${earliest}$분이다. 그때 뒤 시각은 $${paired}$분이다. 두 표시값은 각각 $${firstValue}+${up}\\times${earliest - first}=${earlyValue}$, $${lastValue}+${down}\\times${last - paired}=${pairedValue}$이다. 앞 시각을 $1$분 늦추고 뒤 시각을 $1$분 당기면 두 표시값은 각각 $${up}$, $${down}$씩 늘어 두 값의 차가 $${gain}$씩 좁혀진다. 처음 차는 $${difference}$이므로 $${difference}\\div${gain}=${earlier - earliest}$분 뒤에 값이 같아진다. 따라서 앞 시각은 $${earliest}+${earlier - earliest}=${earlier}$분이다.`,
      };
    },
    solve(stem) {
      const match = stem.match(/그래프는 점 \$([\d(), ]+)\$를/);
      if (!match) return NaN;
      const points = parsePoints(match[1]);
      const [first, upEnd, downStart, last, sum] = readNumbers(
        stem,
        /앞 시각은 \$(\d+)\$분 이상 \$(\d+)\$분 이하이고, 뒤 시각은 \$(\d+)\$분 이상 \$(\d+)\$분 이하.*합이 \$(\d+)\$/,
      );
      const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
      const dx1 = x1 - x0;
      const dx2 = x3 - x2;
      const matches: number[] = [];
      for (let t = first; t <= upEnd; t++) {
        const s = sum - t;
        if (s < downStart || s > last) continue;
        const left = y0 * dx1 + (y1 - y0) * (t - x0);
        const right = y2 * dx2 + (y3 - y2) * (s - x2);
        if (left * dx2 === right * dx1) matches.push(t);
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
