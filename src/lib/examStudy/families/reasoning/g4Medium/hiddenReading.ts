import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type Reading = readonly [
  firstTick: number,
  scale: number,
  reference: "월" | "수" | "낮은",
  cells: number,
  separation: number,
  direction: "위" | "아래",
  longer: "먼저" | "나중",
  times: number,
];

// From a named point the separation is read in cells. From the lower
// point it is a measured difference in cm. Neither specifies Tuesday.
const readings: readonly Reading[] = [
  [40, 2, "월", 6, 3, "위", "먼저", 2],
  [55, 3, "월", 9, 4, "위", "나중", 3],
  [30, 4, "월", 10, 4, "아래", "먼저", 3],
  [20, 2, "월", 11, 6, "아래", "나중", 2],
  [50, 2, "수", 10, 3, "위", "먼저", 2],
  [25, 5, "수", 8, 4, "위", "나중", 3],
  [30, 3, "수", 5, 4, "아래", "먼저", 3],
  [45, 2, "수", 14, 6, "아래", "나중", 2],
  [35, 4, "낮은", 4, 12, "위", "먼저", 2],
  [65, 2, "낮은", 6, 8, "위", "나중", 3],
  [50, 3, "낮은", 8, 18, "아래", "먼저", 2],
  [25, 5, "낮은", 7, 20, "아래", "나중", 3],
];

function hidden([
  firstTick,
  scale,
  reference,
  cells,
  separation,
  direction,
  longer,
  times,
]: Reading): ReasoningCase {
  const up = direction === "위";
  const low = reference === "낮은";
  const first = longer === "먼저";
  const anchor = firstTick + cells * scale;
  const gap = low ? separation : scale * separation;
  const higher = up ? "수" : "월";
  const other = reference === "월" ? "수" : "월";
  const at = low ? (up ? "월" : "수") : reference;
  const rising = reference === "수" ? !up : up;
  const lowReading = up || low ? anchor : anchor - gap;
  const highReading = lowReading + gap;
  const mon = rising ? lowReading : highReading;
  const wed = rising ? highReading : lowReading;
  const layout = low
    ? `월요일 점과 수요일 점 중 낮은 점은 첫 눈금보다 $${cells}$칸 위에 있다. ${higher}요일의 물높이는 ${up ? "월" : "수"}요일보다 $${separation}$ cm 높다.`
    : `${reference}요일 점은 첫 눈금보다 $${cells}$칸 위에 있고, ${other}요일 점은 ${reference}요일 점보다 $${separation}$칸 ${direction}에 있다.`;
  const interval = first ? "월요일부터 화요일까지" : "화요일부터 수요일까지";
  const shorter = first ? "화요일부터 수요일까지" : "월요일부터 화요일까지";

  function path(turn: boolean) {
    const parts = turn ? times - 1 : times + 1;
    const small = gap / parts;
    const big = times * small;
    const before = first ? big : small;
    const after = first ? small : big;
    const goesUp = first || !turn ? rising : !rising;
    const endsUp = first && turn ? !rising : rising;
    const tue = goesUp ? mon + before : mon - before;
    check(Number.isInteger(small) && tue > firstTick);
    check((endsUp ? tue + after : tue - after) === wed);
    const shape = turn
      ? "도중에 방향이 바뀌면 큰 변화에서 작은 변화를 빼야 하므로"
      : "이틀 내내 같은 방향으로 변하면 두 변화가 더해지므로";
    return {
      tue,
      steps: [
        `${shape} $${times}${turn ? "-" : "+"}1=${parts}$묶음이 $${gap}$ cm이다. 작은 변화는 $${gap}\\div${parts}=${small}$ cm, 큰 변화는 $${small}\\times${times}=${big}$ cm이다.`,
        `월요일부터 화요일까지 $${before}$ cm ${goesUp ? "올라가므로" : "내려가므로"} 화요일에는 $${mon}${goesUp ? "+" : "-"}${before}=${tue}$ cm이다. 다음 날 $${after}$ cm ${endsUp ? "올라가면" : "내려가면"} $${tue}${endsUp ? "+" : "-"}${after}=${wed}$ cm로 수요일의 기록과 맞는다.`,
      ],
    };
  }
  const same = path(false),
    turn = path(true);
  const values = [same.tue, turn.tue].sort((a, b) => a - b);
  const answer = values.map((n) => `$${n}$ cm`).join(", ");
  return {
    parameters: {
      firstTick,
      scale,
      reference,
      cells,
      separation,
      direction,
      longer,
      times,
    },
    branch: `${first ? "첫날" : "다음 날"}의 변화가 크고 이틀 동안 ${rising ? "높아진" : "낮아진"} 경우`,
    content: `월요일부터 수요일까지 날마다 같은 시각에 잰 물높이를 꺾은선그래프로 나타냈다. 물결선 바로 위의 첫 눈금은 $${firstTick}$ cm이고 세로 한 칸은 $${scale}$ cm이다. ${layout}\n\n물높이가 오르든 내리든 두 물높이의 차를 변한 양으로 센다. ${interval} 변한 양은 ${shorter} 변한 양의 $${times}$배이다. 화요일의 물높이로 가능한 값을 모두 구하고, 다른 값이 나올 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `물결선 아래의 눈금이 생략되었으므로 첫 눈금의 값부터 센다. 그보다 $${cells}$칸 위는 $${cells}\\times${scale}=${cells * scale}$ cm 더 높은 곳이므로 ${at}요일의 물높이는 $${firstTick}+${cells * scale}=${anchor}$ cm이다.`,
      low
        ? `${higher}요일이 $${gap}$ cm 더 높으므로 그날의 물높이는 $${anchor}+${gap}=${highReading}$ cm이다.`
        : `두 점의 높이 차는 $${separation}\\times${scale}=${gap}$ cm이다. ${other}요일 점이 더 ${up ? "위" : "아래"}에 있으므로 ${other}요일의 물높이는 $${anchor}${up ? "+" : "-"}${gap}=${at === "월" ? wed : mon}$ cm이다.`,
      `수요일의 물높이는 월요일보다 $${gap}$ cm ${rising ? "높다" : "낮다"}. 변한 양이 더 큰 때는 ${interval}이다. 이때 물높이는 반드시 ${rising ? "올라간다" : "내려간다"}. 큰 변화가 반대 방향이라면 작은 변화로는 그만큼을 메울 수 없어 수요일의 물높이가 오히려 월요일보다 ${rising ? "낮아지기" : "높아지기"} 때문이다.`,
      `작은 변화를 한 묶음으로 보면 큰 변화는 $${times}$묶음이다. 작은 변화가 큰 변화와 같은 방향인지 반대 방향인지에 따라 나누면 모든 경우를 살필 수 있다.`,
      ...same.steps,
      ...turn.steps,
      `따라서 가능한 화요일의 물높이를 낮은 것부터 쓰면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `물결선 위의 눈금을 읽어 월요일 $${mon}$ cm와 수요일 $${wed}$ cm를 구하고, 큰 변화가 ${rising ? "위" : "아래"}를 향해야 하는 이유를 설명한다.`,
        `첫 눈금에서 $${cells}$칸 위의 물높이 $${anchor}$ cm를 구한다.`,
        `앞뒤 두 점을 눈금에 표시하고, 큰 변화를 거꾸로 그리면 수요일 점에 닿을 수 없음을 보인다.`,
        `첫 눈금을 $0$으로 읽어 ${at}요일의 물높이를 $${cells * scale}$ cm라고 한다.`,
      ),
      mark(
        `같은 방향일 때 $${times + 1}$묶음, 반대일 때 $${times - 1}$묶음이 $${gap}$ cm임을 이용하여 두 값을 찾고 수요일 점에 닿는지 확인한다.`,
        `같은 방향으로 변한 경우만 계산해 $${same.tue}$ cm를 얻는다.`,
        `화요일 점을 두 끝의 물높이 사이와 바깥쪽으로 나누고, 각 위치에서 수요일 쪽부터 거꾸로 같은 크기의 묶음을 그려 찾는다.`,
        `두 끝의 차를 언제나 $${times + 1}$묶음으로만 보아 $${turn.tue}$ cm가 되는 경우를 놓친다.`,
      ),
    ],
  };
}

export const hiddenReadingFamily = medium({
  id: "reasoning-g4-hidden-reading",
  section: "2-5-2 꺾은선그래프 내용 알아보기",
  title: "꺾인 방향을 모를 때 가능한 물높이",
  insight:
    "물결선 위의 눈금을 읽고, 하루씩 변한 두 양이 같은 방향이면 더하고 반대 방향이면 빼야 이틀 동안의 차가 됨을 이용한다.",
  cases: readings.map(hidden),
  solve(content, figure) {
    const [
      floor,
      cell,
      named,
      count,
      other,
      base,
      diff,
      position,
      lower,
      taller,
      shorter,
      cm,
      early,
      late,
      k,
    ] = read(
      content,
      /^월요일부터 수요일까지 날마다 같은 시각에 잰 물높이를 꺾은선그래프로 나타냈다\. 물결선 바로 위의 첫 눈금은 \$([1-9]\d?)\$ cm이고 세로 한 칸은 \$([1-9])\$ cm이다\. (?:(월|수)요일 점은 첫 눈금보다 \$([1-9]\d?)\$칸 위에 있고, (월|수)요일 점은 (월|수)요일 점보다 \$([1-9]\d?)\$칸 (위|아래)에 있다|월요일 점과 수요일 점 중 낮은 점은 첫 눈금보다 \$([1-9]\d?)\$칸 위에 있다\. (월|수)요일의 물높이는 (월|수)요일보다 \$([1-9]\d?)\$ cm 높다)\.\n\n물높이가 오르든 내리든 두 물높이의 차를 변한 양으로 센다\. (월요일부터 화요일까지|화요일부터 수요일까지) 변한 양은 (월요일부터 화요일까지|화요일부터 수요일까지) 변한 양의 \$([2-9])\$배이다\. 화요일의 물높이로 가능한 값을 모두 구하고, 다른 값이 나올 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    check(early !== late);
    // Avoid assigning into object members through array destructuring.
    // Turbopack optimized the previous [ticks.월, ticks.수] to [0, 0].
    let monday: number;
    let wednesday: number;
    if (named) {
      check(named === base && named !== other);
      const h = +floor + +count * +cell;
      const second =
        +floor + (+count + (position === "위" ? +diff : -Number(diff))) * +cell;
      monday = named === "월" ? h : second;
      wednesday = named === "월" ? second : h;
    } else {
      check(taller !== shorter);
      const h = +floor + +lower * +cell;
      monday = taller === "월" ? h + +cm : h;
      wednesday = taller === "월" ? h : h + +cm;
    }
    check(Math.min(monday, wednesday) >= +floor);
    // For a turn outside the two endpoints the shorter leg cannot exceed
    // their gap: the larger change is at least twice the smaller one.
    // Each shape admits at most one height. Require an exact integer
    // witness for BOTH, so no fractional position can have been missed.
    const distance = Math.abs(monday - wednesday);
    const result: string[] = [];
    for (let t = +floor; t <= Math.max(monday, wednesday) + distance; t++) {
      const a = Math.abs(t - monday),
        b = Math.abs(t - wednesday);
      if (early.startsWith("월") ? a === +k * b : b === +k * a)
        result.push(`$${t}$ cm`);
    }
    check(result.length === 2);
    return result.join(", ");
  },
});
