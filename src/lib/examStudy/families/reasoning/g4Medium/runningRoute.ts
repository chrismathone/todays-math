import { fracLatex } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";
import { addition, borrowing, pieces, readLengths } from "./fractionLengths";

type Route = readonly [
  denominator: number,
  course: number,
  reference: "출발선" | "도착선",
  flag: "흰" | "파란",
  distance: number,
  finish: "도착선" | "출발선" | "깃발",
  total: number,
];

const routes: readonly Route[] = [
  [7, 25, "출발선", "흰", 8, "도착선", 29],
  [8, 30, "도착선", "흰", 19, "도착선", 36],
  [9, 41, "출발선", "파란", 13, "도착선", 47],
  [6, 29, "도착선", "파란", 7, "도착선", 33],
  [7, 20, "출발선", "흰", 10, "출발선", 44],
  [9, 31, "도착선", "흰", 20, "출발선", 70],
  [8, 31, "출발선", "파란", 11, "출발선", 66],
  [7, 27, "도착선", "파란", 10, "출발선", 58],
  [9, 31, "출발선", "흰", 11, "깃발", 57],
  [10, 38, "도착선", "흰", 15, "깃발", 61],
  [7, 32, "출발선", "파란", 10, "깃발", 58],
  [8, 37, "도착선", "파란", 17, "깃발", 58],
];

function training([
  denominator,
  course,
  reference,
  flag,
  distance,
  finish,
  total,
]: Route): ReasoningCase {
  const d = denominator;
  const f = (n: number) => fracLatex(n, d);
  const km = (n: number) => `$${f(n)}$ km`;
  const fromStart = reference === "출발선";
  const white = flag === "흰";
  const missing = white ? "파란" : "흰";
  const known = fromStart ? distance : course - distance;
  const back =
    finish === "도착선" ? 0 : finish === "출발선" ? course : course - known;
  const direct = course + back;
  const extra = total - direct;
  const gap = extra / 2;
  const unknown = white ? known + gap : known - gap;
  check(
    Number.isInteger(gap) &&
      gap > 0 &&
      extra < d &&
      unknown > 0 &&
      unknown < course,
  );
  const ending =
    finish === "도착선"
      ? "도착선에서 멈췄다"
      : `이어서 ${finish === "출발선" ? finish : `${flag} 깃발`}까지 곧장 되돌아와 멈췄다`;
  const baseLocation = fromStart
    ? km(distance)
    : `$${f(course)}-${f(distance)}=${f(known)}$ km`;
  const home =
    finish === "도착선"
      ? `도착선에서 멈췄으므로 깃발 사이를 따로 왕복하지 않았다면 출발선부터 도착선까지 ${km(course)}만 달렸을 것이다.`
      : finish === "출발선"
        ? `도착선까지 간 뒤 출발선으로 돌아오는 길도 ${km(course)}이다. 깃발 사이를 따로 왕복하지 않았을 때의 거리를 구한다. ${addition(course, back, d)} km이다.`
        : `도착선부터 ${flag} 깃발까지 되돌아온 거리는 ${fromStart ? `$${f(course)}-${f(known)}=${f(back)}$ km` : km(back)}이다. 깃발 사이를 따로 왕복하지 않았을 때의 거리는 다음과 같다. ${addition(course, back, d)} km이다.`;
  const answer = `두 깃발 사이는 ${km(gap)}, 출발선에서 ${missing} 깃발까지는 ${km(unknown)}`;
  const checkGap = white
    ? `$${f(unknown)}-${f(known)}=${f(gap)}$`
    : `$${f(known)}-${f(unknown)}=${f(gap)}$`;
  return {
    parameters: {
      denominator,
      course,
      reference,
      flag,
      distance,
      finish,
      total,
    },
    branch: `${finish === "깃발" ? "알려진 깃발" : finish}에서 멈추고 ${missing} 깃발 찾기`,
    content: `곧은 길에 출발선, 흰 깃발, 파란 깃발, 도착선이 이 순서로 있다. 출발선에서 도착선까지는 ${km(course)}이고, ${reference}에서 ${flag} 깃발까지는 ${km(distance)}이다.\n\n선수가 출발선에서 파란 깃발까지 달리고, 흰 깃발로 돌아온 뒤 다시 도착선까지 달렸다. ${ending}. 모두 ${km(total)}를 달렸다. 두 깃발 사이의 거리와 출발선에서 ${missing} 깃발까지의 거리를 구하고, 달린 길을 되짚어 그 이유를 설명하시오.`,
    answer,
    steps: [
      `출발선에서 파란 깃발까지 가는 길에 흰 깃발을 이미 한 번 지난다. 파란 깃발에서 흰 깃발로 돌아온 뒤 다시 파란 깃발로 가므로 두 깃발 사이만 두 번 더 달린다.`,
      home,
      `두 번 더 달린 거리를 구하려면 전체 ${km(total)}에서 ${km(direct)}를 뺀다.`,
      ...borrowing(total, direct, d),
      `두 번 더 달린 거리는 $${f(total)}-${f(direct)}=${f(extra)}$ km이다. 이것은 ${km(1)}씩 $${extra}$조각이다. 같은 길을 두 번 달렸으므로 한 번은 $${extra}\\div2=${gap}$조각, 곧 ${km(gap)}이다.`,
      `출발선에서 ${flag} 깃발까지는 ${baseLocation}이다. ${missing} 깃발은 그보다 출발선에서 더 ${white ? "멀리" : "가까이"} 있으므로 출발선에서 ${missing} 깃발까지는 $${f(known)}${white ? "+" : "-"}${f(gap)}=${f(unknown)}$ km이다.`,
      `실제로 두 깃발 사이의 거리는 ${checkGap} km이고 왕복하면 $${f(gap)}+${f(gap)}=${f(extra)}$ km이다. 이 거리를 더해 처음 기록을 확인한다. ${addition(direct, extra, d)} km로 전체 거리와 같다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${finish === "깃발" ? `${flag} 깃발` : finish}까지의 길 중 따로 왕복한 부분을 제외하면 ${km(direct)}이고, 두 깃발 사이를 두 번 더 지났음을 밝힌다.`,
        `파란 깃발에서 흰 깃발로 돌아간 길과 다시 파란 깃발까지 간 길의 길이가 같다고 설명한다.`,
        `달린 길을 겹치지 않게 나란히 그린다. ${back ? `마지막에 되돌아온 ${km(back)}를 먼저 지운 뒤 ` : ""}출발선부터 도착선까지 ${km(course)}에 해당하는 길을 한 번씩 지워 두 깃발 사이의 길만 두 번 남음을 보인다.`,
        back
          ? `도착선부터 더 달린 ${km(back)}까지 깃발 사이를 추가로 달린 거리에 포함한다.`
          : `도착선까지 한 번 가는 길에도 두 깃발 사이가 들어 있음을 놓쳐 같은 거리를 세 번 더한 것으로 본다.`,
      ),
      mark(
        `자연수 $1$을 $${pieces(d, d)}$로 바꿔 차 ${km(extra)}를 구하고 $${extra}$조각을 둘로 똑같이 나누어 ${km(gap)}를 찾는다.`,
        `추가로 달린 거리 ${km(extra)}만 정확히 구한다.`,
        `전체 $${total}$조각에서 따로 왕복하지 않을 때의 $${direct}$조각을 빼고 남은 조각을 둘씩 짝지어 한쪽 수를 센다.`,
        `${km(extra)}가 두 번 달린 길이임을 잊고 두 깃발 사이의 거리로 답한다.`,
      ),
      mark(
        `출발선에서 ${flag} 깃발까지 ${km(known)}를 기준으로 ${km(gap)}를 ${white ? "더해" : "빼서"} 다른 깃발의 위치를 구하고 전체 길이를 확인한다.`,
        `주어진 거리를 출발선에서 잰 길이로 바꾸거나 두 깃발 중 어느 쪽이 출발선에 가까운지 밝힌다.`,
        `도착선에서 ${flag} 깃발까지의 거리 ${km(course - known)}에서 시작하여 ${missing} 깃발까지의 거리를 구한 뒤 전체 길이에서 뺀다.`,
        `${missing} 깃발이 출발선에서 더 ${white ? "가깝다" : "멀다"}고 보아 두 깃발 사이의 거리를 반대로 ${white ? "뺀다" : "더한다"}.`,
      ),
    ],
  };
}

export const runningRouteFamily = medium({
  id: "reasoning-g4-running-route",
  section: "2-1-4 대분수의 뺄셈",
  title: "깃발 사이를 되돌아 달린 거리",
  insight:
    "처음부터 끝까지 한 번씩 지나는 길을 따로 가려내고, 받아내림으로 구한 나머지가 두 깃발 사이를 두 번 달린 거리임을 알아야 한다.",
  cases: routes.map(training),
  solve(content, figure) {
    const [d, ref, flag, c, stop, t, missing] = read(
      content,
      /^곧은 길에 출발선, 흰 깃발, 파란 깃발, 도착선이 이 순서로 있다\. 출발선에서 도착선까지는 \$([^$]{1,20})\$ km이고, (출발선|도착선)에서 (흰|파란) 깃발까지는 \$([^$]{1,20})\$ km이다\.\n\n선수가 출발선에서 파란 깃발까지 달리고, 흰 깃발로 돌아온 뒤 다시 도착선까지 달렸다\. (도착선에서 멈췄다|이어서 (?:출발선|흰 깃발|파란 깃발)까지 곧장 되돌아와 멈췄다)\. 모두 \$([^$]{1,20})\$ km를 달렸다\. 두 깃발 사이의 거리와 출발선에서 (흰|파란) 깃발까지의 거리를 구하고, 달린 길을 되짚어 그 이유를 설명하시오\.$/,
      figure,
    );
    check(flag !== missing && (!stop.includes("깃발") || stop.includes(flag)));
    const {
      denominator,
      counts: [finish, known, total],
    } = readLengths(d, c, t);
    check(known < finish);
    // Place the unknown flag at every possible mark and walk the route
    // as printed, in chronological order. No baseline subtraction.
    const solutions: string[] = [];
    for (let pos = 1; pos < finish; pos++) {
      const fixed = ref === "출발선" ? known : finish - known;
      const white = flag === "흰" ? fixed : pos;
      const blue = flag === "파란" ? fixed : pos;
      if (white >= blue) continue;
      const end = stop.startsWith("도착선")
        ? finish
        : stop.includes("출발선")
          ? 0
          : fixed;
      const path = [0, blue, white, finish, end];
      let length = 0;
      for (let i = 1; i < path.length; i++)
        length += Math.abs(path[i] - path[i - 1]);
      if (length === total)
        solutions.push(
          `두 깃발 사이는 $${fracLatex(blue - white, denominator)}$ km, 출발선에서 ${missing} 깃발까지는 $${fracLatex(pos, denominator)}$ km`,
        );
    }
    check(solutions.length === 1);
    return solutions[0];
  },
});
