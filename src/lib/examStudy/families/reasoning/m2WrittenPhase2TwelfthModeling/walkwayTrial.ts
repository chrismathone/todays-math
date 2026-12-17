import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { rates } from "../m2Systems/common";

function prompt(
  wait: number,
  forward: number,
  turn: number,
  read: number,
  recorded: number,
  stop: number,
) {
  return `긴 이동 보도에서 민지는 바닥의 출발 표시와 나란한 곳에 서서 실험을 시작했다. 보도는 일정한 속력으로 한 방향으로 움직인다. 바닥에서 출발 표시의 위치는 $0\\,\\mathrm{cm}$이고, 보도가 움직이는 쪽을 양의 방향으로 정한다. 민지는 처음 $${wait}$초 동안 보도 위에 서 있다가 보도 위를 같은 방향으로 $${forward}$초 동안 걸었다. 방향을 바꾸기 직전 민지의 위치는 $${turn}$ 센티미터였다. 방향을 바꾼 지 $${read}$초 후의 위치는 $${recorded}$ 센티미터였다. 민지가 보도에 대해 걷는 속력은 두 방향에서 같다. 방향을 바꾼 뒤 $${stop}$초가 되는 순간에 실험을 끝냈다. 보도의 속력과 민지가 보도에 대해 걷는 속력을 각각 구하시오. 방향을 바꾼 뒤 실험이 끝나는 순간까지 민지가 다시 출발 표시와 나란해지는지 판단하고, 나란해진다면 방향을 바꾼 지 몇 초 후인지 구하시오.`;
}

const verdict = (returns: boolean, back: number) =>
  returns
    ? `방향을 바꾼 지 $${back}$초 후 출발 표시와 다시 나란해진다.`
    : "실험이 끝날 때까지 출발 표시와 다시 나란해지지 않는다.";

const result = (belt: number, walk: number, back: number, stop: number) =>
  `보도의 속력은 초속 $${belt}$ 센티미터이고, 민지가 보도에 대해 걷는 속력은 초속 $${walk}$ 센티미터이다. ${verdict(back <= stop, back)}`;

function make(
  belt: number,
  walk: number,
  wait: number,
  forward: number,
  read: number,
  stop: number,
) {
  const turn = wait * belt + forward * (belt + walk);
  const recorded = turn + read * (belt - walk);
  const back = turn / (walk - belt);
  const final = turn + stop * (belt - walk);
  const answer = result(belt, walk, back, stop);
  return {
    parameters: { wait, forward, turn, read, recorded, stop },
    branch:
      back <= stop
        ? "종료 시각까지 출발 표시를 다시 지남"
        : "출발 표시 전에 실험이 끝남",
    content: prompt(wait, forward, turn, read, recorded, stop),
    ...response(
      answer,
      "바닥 기준 위치에는 보도의 움직임이 계속 반영된다.",
      mark(
        `보도의 속력과 보도에 대한 민지의 걷는 속력을 각각 초속 $x$ 센티미터, $y$ 센티미터라 한다. 서 있을 때에는 민지가 바닥을 기준으로 초속 $x$ 센티미터로 이동한다. 같은 방향으로 걸을 때에는 초속 $x+y$ 센티미터로 이동한다. 따라서 방향을 바꿀 때의 위치는 $${wait}x+${forward}(x+y)=${turn}$이다.`,
        "서 있을 때나 같은 방향으로 걸을 때 중 한 구간의 이동 거리를 올바르게 나타냈다.",
        "보도가 전체 시간 동안 움직인 거리와 걷는 동안 더해진 거리를 따로 더해도 된다.",
        "민지가 보도 위에 서 있는 동안 바닥 기준 위치도 일정하다고 보았다.",
      ),
      mark(
        `반대 방향으로 걸을 때 바닥 기준 위치는 매초 $x-y$ 센티미터씩 변한다. 두 기록을 비교하면 $${read}(x-y)=${recorded}-${turn}$이므로 $y=x+${walk - belt}$이다. 이를 첫 식에 대입하면 $${wait + 2 * forward}x+${forward * (walk - belt)}=${turn}$이므로 $x=${belt}$, $y=${walk}$이다. 두 속력은 양수이고, 방향을 바꾸기 전 위치는 $${wait}\\times${belt}+${forward}\\times(${belt}+${walk})=${turn}$이며 그 뒤의 기록도 $${turn}-${read}\\times${walk - belt}=${recorded}$이다.`,
        "방향을 바꾼 후 두 위치의 차로 두 속력의 차를 구했다.",
        "방향을 바꾼 뒤 바닥 기준 속력을 먼저 구해 첫 기록을 한 미지수로 나타내도 된다.",
        "뒤로 걸을 때 위치가 증가하는지 감소하는지 구분하지 않았다.",
      ),
      "방향을 바꾼 뒤에는 바닥 기준으로 출발 표시 쪽을 향해 움직인다.",
      mark(
        `방향을 바꾸고 $t$초가 지났을 때 위치는 $${turn}-${walk - belt}t$ 센티미터이다. 이 값은 계속 감소하고, $0$이 되는 때는 $t=${back}$이다. 실험 구간은 $0\\le t\\le ${stop}$이고 끝날 때 위치는 $${turn}-${walk - belt}\\times${stop}=${final}$ 센티미터이다. ${verdict(back <= stop, back)}`,
        "출발 표시로 돌아올 때의 위치를 영으로 놓고 걸린 시간을 구했다.",
        "종료 위치의 부호로 통과 여부를 판단한 뒤 방향을 바꾼 곳부터 표시까지의 거리를 속력으로 나누어도 된다.",
        "구한 시각이 방향을 바꾼 뒤의 실험 구간에 들어가는지 확인하지 않았다.",
      ),
    ),
  };
}

export const walkwayTrial = written({
  id: "reasoning-m2-lower-walkway-trial",
  grade: "중2",
  section: rates,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "이동 보도에서 출발 표시를 다시 지나는 때",
  insight:
    "보도 위에서 서 있거나 걷는 동안의 기준을 통일한다. 첫 위치에는 서 있던 시간도 반영하고, 둘째 위치는 방향을 바꾼 뒤의 변화로 해석한다.",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(20, 40, 2, 4, 5, 15),
    make(18, 54, 2, 5, 7, 9),
    make(24, 40, 2, 4, 12, 19),
    make(15, 45, 2, 6, 4, 11),
    make(18, 30, 4, 3, 7, 19),
    make(16, 48, 4, 4, 5, 7),
    make(25, 50, 3, 5, 19, 21),
    make(20, 60, 4, 6, 9, 10),
  ],
  inspect(content) {
    const [wait, forward, turn, read, recorded, stop] = readGivens(
      content,
      prompt,
    );
    requireCondition(
      wait > 0 &&
        forward > 0 &&
        turn > 0 &&
        read > 0 &&
        stop > read &&
        recorded < turn,
    );
    const [belt, walk] = only(
      range(1, Math.floor(turn / (wait + forward))).flatMap((speed) => {
        const walking = (turn - (wait + forward) * speed) / forward;
        return walking > speed && recorded + read * (walking - speed) === turn
          ? [[speed, walking]]
          : [];
      }),
    );
    const back = turn / (walk - belt);
    requireCondition(Number.isSafeInteger(back));
    return proof(
      result(belt, walk, back, stop),
      `$${wait}x+${forward}(x+y)=${turn}$`,
      `$${read}(x-y)=${recorded}-${turn}$`,
      [`$t=${back}$`, `$0\\le t\\le ${stop}$`],
    );
  },
});
