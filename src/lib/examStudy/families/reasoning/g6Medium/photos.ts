import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

// Whole centimetres avoid any rounding of the printed lengths in metres.
type Board = [width: number, photo: number, gap: number];
const metres = (cm: number) => unitNum(cm / 100, "m");
const length = (calculation: string) => unitNum(calculation, "m");

function arrange(ends: boolean, [width, photo, gap]: Board): ReasoningCase {
  const space = photo + gap;
  const usable = ends ? width - gap : width + gap;
  const count = Math.floor(usable / space);
  const rest = usable % space;
  const gaps = ends ? count + 1 : count - 1;
  const used = count * photo + gaps * gap;
  const wrong = Math.floor(width / space);
  const answer = `사진 $${count}$장, 남는 길이 ${metres(rest)}`;
  return {
    parameters: {
      width: width / 100,
      photo: photo / 100,
      gap: gap / 100,
      ends,
    },
    branch: ends
      ? "양 끝에도 간격을 두는 경우"
      : "사진 사이에만 간격을 두는 경우",
    content: `가로가 ${metres(width)}인 게시판에 가로가 ${metres(photo)}인 사진을 왼쪽부터 한 줄로 붙인다. 이웃한 사진 사이에는 ${metres(gap)}씩 띄운다. ${ends ? "첫 사진 앞과 마지막 사진 뒤에도 같은 간격을 한 번씩 둔다." : "첫 사진 앞과 마지막 사진 뒤에는 따로 간격을 두지 않는다."} 남는 부분은 오른쪽에 모아 둔다.\n\n사진을 돌리거나 자르지 않을 때 붙일 수 있는 가장 많은 장수와 정해진 간격까지 빼고 남는 길이를 구하고, 한 장 더 붙일 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `사진 한 장과 그 뒤의 간격 하나를 묶으면 길이가 늘 같은 묶음이 된다. 한 묶음의 길이는 ${length(`${photo / 100}+${gap / 100}=${space / 100}`)}이다.`,
      ends
        ? `마지막 사진 뒤에도 간격이 있으므로 모든 사진에 간격 하나씩을 붙여 묶을 수 있다. 첫 사진 앞의 간격만 따로 빼면 묶음을 놓을 길이는 ${length(`${width / 100}-${gap / 100}=${usable / 100}`)}이다.`
        : `사진 뒤에 간격을 하나씩 붙여 세면 마지막 사진 뒤의 간격 하나가 실제보다 많아진다. 게시판의 길이도 그만큼 늘려 생각하면 모든 사진을 같은 묶음으로 셀 수 있다. 이때 길이는 ${length(`${width / 100}+${gap / 100}=${usable / 100}`)}이다.`,
      `묶음 수를 구하는 나눗셈은 $${usable / 100}\\div${space / 100}$이다. 두 길이를 모두 ${metres(1)} 단위로 바꾸면 $${usable}\\div${space}$이 된다. $${space}\\times${count}=${space * count}$이고 $${usable}-${space * count}=${rest}$이다.`,
      `나머지 $${rest}$은 한 묶음의 길이를 나타내는 $${space}$보다 작다. 따라서 온전한 묶음은 $${count}$개이고 남는 길이는 ${length(`0.01\\times${rest}=${rest / 100}`)}이다. ${ends ? "첫 간격은 미리 빼 두었으므로 이 길이가 그대로 남는다." : "마지막 간격을 없애고 늘린 길이도 똑같이 줄이면 남는 길이는 변하지 않는다."}`,
      `실제로 사진 $${count}$장 사이의 간격은 $${count}-1=${count - 1}$곳이다. ${ends ? `양 끝까지 합하면 $${count - 1}+2=${gaps}$곳이다. ` : ""}사진의 가로 길이의 합은 ${length(`${photo / 100}\\times${count}=${(count * photo) / 100}`)}, 간격의 길이의 합은 ${length(`${gap / 100}\\times${gaps}=${(gaps * gap) / 100}`)}이다.`,
      `합하면 ${length(`${(count * photo) / 100}+${(gaps * gap) / 100}=${used / 100}`)}이므로 게시판에서 남는 길이는 ${length(`${width / 100}-${used / 100}=${rest / 100}`)}로 앞과 같다.`,
      `${ends ? "남는 길이가 사진 한 장의 가로보다 길어도 새 사진과 앞 사진 사이에 간격이 더 필요하다." : "사진을 한 장 더 붙이려면 그 앞에 간격도 하나 더 필요하다."} 필요한 전체 길이는 ${length(`${used / 100}+${space / 100}=${(used + space) / 100}`)}로 게시판보다 길다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `사진 한 장과 간격을 묶어 ${metres(space)}로 보고 ${ends ? "첫 간격을 빼서" : "마지막 간격을 더한 것으로 보아"} ${metres(usable)}에서 묶음 수를 찾는다.`,
        `사진과 간격의 길이를 더해 ${metres(space)}를 구한다.`,
        `첫 사진을 놓을 때만 ${metres(ends ? photo + 2 * gap : photo)}가 필요하고 다음부터는 한 장마다 ${metres(space)}가 더 필요함을 보인다.`,
        `사진 수와 간격 수를 같게 보아 사진을 $${wrong}$장 붙일 수 있다고 한다.`,
      ),
      mark(
        `${metres(1)} 단위로 나누어 몫 $${count}$와 나머지 $${rest}$을 구하고 나머지를 ${metres(rest)}로 되돌린다.`,
        `붙일 수 있는 사진 수는 몫의 자연수 부분임을 이용해 $${count}$장을 구한다.`,
        `사진 $${count}$장과 간격 $${gaps}$곳의 길이를 각각 구해 게시판에서 뺀다.`,
        `소수점을 옮겨 계산하고 남은 수 $${rest}$을 그대로 ${unitNum(rest, "m")}로 읽는다.`,
      ),
      mark(
        `사진 $${count}$장의 배치가 가능하고 한 장을 더 붙이면 ${metres(used + space)}가 필요하여 불가능함을 확인한다.`,
        `사진과 간격에 필요한 ${metres(used)}가 게시판에 들어감을 확인한다.`,
        `남은 ${metres(rest)}와 한 장을 더 붙일 때 필요한 ${metres(space)}를 직접 비교한다.`,
        ends
          ? "남는 길이가 사진의 가로보다 길다는 이유만으로 한 장 더 붙인다고 한다."
          : "사진을 더 붙이면서 기존 간격 수만 유지해도 된다고 본다.",
      ),
    ],
  };
}

export const photosFamily = sixth({
  id: "reasoning-g6-photo-gaps",
  section: "2-2-5 나누어 주고 남는 양 알아보기",
  title: "사진 사이의 간격과 게시판에 남는 길이",
  insight:
    "사진 수와 간격 수가 하나 차이 나는 까닭을 파악해 같은 묶음끼리 나눌 수 있도록 길이를 조정하고, 남은 길이로 한 장을 더 놓을 수 있는지 검토한다.",
  cases: [
    ...(
      [
        [268, 32, 7],
        [276, 26, 9],
        [324, 45, 10],
        [245, 38, 12],
        [295, 28, 5],
        [306, 36, 8],
        [308, 43, 9],
        [276, 24, 11],
      ] satisfies Board[]
    ).map((data) => arrange(false, data)),
    ...(
      [
        [312, 35, 9],
        [293, 22, 7],
        [306, 42, 8],
        [361, 33, 11],
        [283, 25, 6],
        [307, 47, 13],
        [276, 34, 5],
        [357, 31, 8],
      ] satisfies Board[]
    ).map((data) => arrange(true, data)),
  ],
  solve(content, figure) {
    const [board, item, spacing, rule] = readPrompt(
      content,
      /^가로가 \$([1-9]\.\d{1,2})\\,\\mathrm\{m\}\$인 게시판에 가로가 \$(0\.\d{1,2})\\,\\mathrm\{m\}\$인 사진을 왼쪽부터 한 줄로 붙인다\. 이웃한 사진 사이에는 \$(0\.\d{1,2})\\,\\mathrm\{m\}\$씩 띄운다\. (첫 사진 앞과 마지막 사진 뒤에도 같은 간격을 한 번씩 둔다|첫 사진 앞과 마지막 사진 뒤에는 따로 간격을 두지 않는다)\. 남는 부분은 오른쪽에 모아 둔다\.\n\n사진을 돌리거나 자르지 않을 때 붙일 수 있는 가장 많은 장수와 정해진 간격까지 빼고 남는 길이를 구하고, 한 장 더 붙일 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    const [limit, photo, gap] = [board, item, spacing].map((s) =>
      Math.round(Number(s) * 100),
    );
    if (!photo || !gap) throw Error("사진과 간격에 길이가 필요합니다.");
    const margin = rule.includes("뒤에도") ? gap : 0;
    // Place pictures one at a time, retaining the required right margin.
    let edge = margin,
      count = 0;
    while (edge + (count ? gap : 0) + photo + margin <= limit) {
      if (count) edge += gap;
      edge += photo;
      count++;
    }
    if (!count) throw Error("게시판에 사진을 붙일 수 없습니다.");
    return `사진 $${count}$장, 남는 길이 ${metres(limit - edge - margin)}`;
  },
});
