import type { ReasoningCase, ReasoningFamily } from "../types";
import { readText } from "./printed";

// Number of booths, number affected, then the two capacities at each venue.
const problems = [
  ["변경", 23, 2, 8, 6, 3, 12],
  ["제외", 26, 4, 14, 10, 5, 15],
  ["변경", 27, 2, 13, 4, 5, 8],
  ["제외", 19, 4, 11, 5, 6, 15],
  ["변경", 32, 5, 12, 3, 6, 10],
  ["제외", 43, 3, 11, 4, 8, 12],
  ["변경", 36, 2, 13, 10, 5, 14],
  ["제외", 44, 5, 10, 3, 4, 13],
  ["변경", 37, 4, 11, 4, 6, 8],
  ["제외", 35, 5, 11, 3, 7, 9],
  ["변경", 37, 4, 12, 5, 8, 13],
  ["제외", 32, 3, 12, 5, 4, 14],
  ["변경", 43, 3, 13, 10, 7, 11],
  ["제외", 22, 5, 13, 6, 3, 11],
  ["변경", 44, 5, 9, 5, 4, 10],
  ["제외", 39, 4, 10, 6, 3, 8],
] as const;

function make([
  rule,
  n,
  h,
  p,
  q,
  r,
  s,
]: (typeof problems)[number]): ReasoningCase {
  const change = rule === "변경";
  const condition = change
    ? `장소가 정해지면 우리가 원하는 부스를 $${h}$개까지 골라 종류를 바꿀 수 있어.`
    : `장소가 정해지면 추첨으로 부스 $${h}$개를 뽑아 운영에서 빼. 어떤 부스들이 빠질지 미리 알 수 없고, 종류는 바꿀 수 없어.`;
  const content = `축제 장소는 운동장과 강당 중 한 곳이야. 장소가 정해지기 전에 부스 $${n}$개를 각각 공예 부스나 놀이 부스로 정해 둬야 해. 한 사람은 부스 한 곳만 이용해.\n\n운동장에서는 공예 부스 한 곳에 $${p}$명, 놀이 부스 한 곳에 $${q}$명까지 받을 수 있어. 강당에서는 공예 부스 한 곳에 $${r}$명, 놀이 부스 한 곳에 $${s}$명까지 받을 수 있어.\n\n${condition}\n\n어떤 경우에도 몇 명까지는 꼭 받을 수 있을까? 보장할 수 있는 최대 인원과 그때 가능한 처음 공예 부스 수를 모두 구하고, 더 나은 배정이 없는 이유를 설명해 봐.`;
  // In the central range the preferred booth count at each venue changes by
  // exactly h. Outside it, a type runs out, so bound those cases separately.
  const active = change ? n : n - h;
  const offset = change ? h : -h;
  const shift = change ? `+${h}` : `-${h}`;
  const moreField = p - q,
    moreHall = s - r;
  const field0 = active * q + moreField * offset,
    hall0 = active * r + moreHall * (n + offset);
  const field = `${field0}+${moreField}x`,
    hall = `${hall0}-${moreHall}x`;
  const boundary = hall0 - field0,
    coefficient = moreField + moreHall;
  const lower = Math.floor(boundary / coefficient);
  const exact = boundary % coefficient === 0;
  const candidates = exact ? [lower] : [lower, lower + 1];
  const outcome = (x: number) =>
    Math.min(field0 + moreField * x, hall0 - moreHall * x);
  const best = Math.max(...candidates.map(outcome));
  const optimal = candidates.filter((x) => outcome(x) === best);
  const edgeA = field0 + moreField * h,
    edgeB = hall0 - moreHall * (n - h);
  if (lower <= h || lower + 1 >= n - h || edgeA >= best || edgeB >= best)
    throw new Error("경계에서 같은 보장 인원이 나오는지 확인해야 합니다.");
  const answer = `최대 $${best}$명, 처음 공예 부스 ${optimal.map((x) => `$${x}$개`).join(" 또는 ")}`;
  const reasoning = change
    ? `운동장에서는 놀이를 공예로, 강당에서는 공예를 놀이로 바꾸는 것이 유리하다. 장소를 안 뒤에 바꾸므로 두 장소에서 다르게 골라도 된다. 바꿀 수 있는 만큼 바꾸면 각 장소에서 가장 많은 사람을 받을 수 있다.`
    : `자리가 더 많은 종류가 빠질수록 손해가 커진다. 따라서 운동장에서는 공예가, 강당에서는 놀이가 가능한 한 많이 빠지는 경우까지 견뎌야 한다.`;
  const center = change
    ? `두 종류가 모두 $${h}$개 이상이면 어느 장소든 $${h}$개를 전부 바꿀 수 있다. 운동장에서는 공예가 $x+${h}$개, 강당에서는 놀이가 $${n}-x+${h}$개가 된다. 운영하는 부스는 $${n}$개 그대로다.`
    : `두 종류가 모두 $${h}$개 이상이면 운동장에서 공예만 $${h}$개 빠지거나, 강당에서 놀이만 $${h}$개 빠질 수 있다. 이때 운동장에는 공예가 $x-${h}$개, 강당에는 놀이가 $${n}-x-${h}$개 남는다. 운영하는 부스는 $${n}-${h}=${active}$개다.`;
  const integerStep = exact
    ? `$${boundary}\\div ${coefficient}=${lower}$이므로 두 인원은 $x=${lower}$에서 같다. 이보다 작으면 운동장 인원이 더 적어지고, 이보다 크면 강당 인원이 더 적어진다. 따라서 이 범위에서는 $${lower}$개만 확인하면 된다.`
    : `$${coefficient}\\times ${lower}=${coefficient * lower}<${boundary}<${coefficient * (lower + 1)}=${coefficient}\\times ${lower + 1}$이다. $x$는 정수이므로 $x\\le ${lower}$일 때는 더 작은 운동장 인원이 $x$와 함께 늘고, $x\\ge ${lower + 1}$일 때는 더 작은 강당 인원이 $x$가 커질수록 준다. 따라서 두 범위에서 각각 가장 유리한 $${lower}$개와 $${lower + 1}$개만 비교하면 된다.`;
  const steps = [
    `처음 공예 부스를 $x$개로 정하면 놀이 부스는 $${n}-x$개다. 장소가 나중에 정해지므로 두 장소에서 모두 받을 수 있는 인원을 찾아야 한다. 두 장소에서 각각 확보할 수 있는 인원 중 작은 쪽이 그 배정으로 보장할 수 있는 인원이다.`,
    `운동장에서는 공예가 한 부스에 $${p}-${q}=${moreField}$명을 더 받고, 강당에서는 놀이가 $${s}-${r}=${moreHall}$명을 더 받는다. ${reasoning}`,
    `부스 수가 부족할 때와 충분할 때를 나눈다. 우선 $x\\ge ${h}$이고 $${n}-x\\ge ${h}$인 범위, 즉 $${h}\\le x\\le ${n - h}$부터 살핀다. ${center}`,
    `운동장에서 모든 부스에 놀이 기준으로 $${q}$명씩 잡은 뒤 공예 한 곳마다 $${moreField}$명을 더하면 된다. 따라서 확보하는 인원은 $${active}\\times ${q}+${moreField}(x${shift})=${field}$명이다.`,
    `강당에서는 모든 부스에 공예 기준으로 $${r}$명씩 잡은 뒤 놀이 한 곳마다 $${moreHall}$명을 더하면 된다. 따라서 확보하는 인원은 $${active}\\times ${r}+${moreHall}(${n}-x${shift})=${hall}$명이다.`,
    `공예를 한 곳 늘릴 때마다 운동장 인원은 $${moreField}$명 늘고 강당 인원은 $${moreHall}$명 줄어든다. 운동장 인원이 강당 인원 이하가 되는 조건은 $${field}\\le ${hall}$이다. $x$가 있는 항은 왼쪽에, 상수항은 오른쪽에 모으면 $(${moreField}+${moreHall})x\\le ${hall0}-${field0}$, 즉 $${coefficient}x\\le ${boundary}$이다.`,
    integerStep,
  ];
  for (const x of candidates) {
    const crafts = x + offset,
      play = n - x + offset;
    const a = field0 + moreField * x,
      b = hall0 - moreHall * x;
    const verb = change ? "바꾸면" : "빼면";
    steps.push(
      `처음 공예 $${x}$개, 놀이 $${n}-${x}=${n - x}$개일 때를 확인한다. 운동장에서 ${change ? "놀이를 공예로" : "공예를"} $${h}$개 ${verb} 공예 $${crafts}$개와 놀이 $${active - crafts}$개로 $${p}\\times ${crafts}+${q}\\times ${active - crafts}=${a}$명을 받는다. 강당에서 ${change ? "공예를 놀이로" : "놀이를"} $${h}$개 ${verb} 공예 $${active - play}$개와 놀이 $${play}$개로 $${r}\\times ${active - play}+${s}\\times ${play}=${b}$명을 받는다. 따라서 $${Math.min(a, b)}$명이 보장된다.`,
    );
  }
  const outside = change
    ? `처음 공예가 $${h}$개보다 적으면 운동장에서 놀이 $${h}$개를 공예로 바꿔도 공예가 $${2 * h}$개 미만이다. 처음 놀이가 $${h}$개보다 적으면 강당에서 놀이를 늘려도 $${2 * h}$개 미만이다.`
    : `처음 공예가 $${h}$개보다 적으면 운동장에서 공예가 전부 빠질 수 있다. 처음 놀이가 $${h}$개보다 적으면 강당에서 놀이가 전부 빠질 수 있다.`;
  steps.push(
    `이제 처음에 한 종류가 $${h}$개보다 적은 경우를 살핀다. ${outside} 따라서 앞의 경우는 운동장에서 $x=${h}$일 때의 $${field0}+${moreField}\\times ${h}=${edgeA}$명을, 뒤의 경우는 강당에서 $x=${n - h}$일 때의 $${hall0}-${moreHall}\\times ${n - h}=${edgeB}$명을 넘겨 보장할 수 없다. 둘 다 $${best}$명보다 적다.`,
    `이로써 $0$개부터 $${n}$개까지 전부 살폈다. ${optimal.length === 2 ? "이웃한 두 배정이 같은 최대 인원을 보장한다." : "최대 인원을 보장하는 배정은 하나다."} 답은 ${answer}다.`,
  );

  const need = best + 1;
  const small = Math.ceil((need - field0) / moreField),
    large = Math.floor((hall0 - need) / moreHall);
  return {
    parameters: { n, p, q, r, s, rule, h },
    branch: change ? "venue-first-change" : "uncontrolled-removal",
    content,
    answer,
    steps,
    methods: [
      {
        full: `공예 $x$개와 놀이 $${n}-x$개를 놓고 두 장소 중 적은 인원을 보장 인원으로 해석했다. ${reasoning}`,
        partial: `운동장에서는 공예가 $${moreField}$명, 강당에서는 놀이가 $${moreHall}$명 더 유리함을 계산했다.`,
        alternative: change
          ? `운동장과 강당에서 바꿀 수 있는 수를 각기 $0$개부터 $${h}$개까지 따져 최선의 선택을 구했다.`
          : `빠지는 $${h}$개 중 공예 수에 따라 두 장소의 운영 인원을 구하고 각 장소에서 가장 작은 값을 택했다.`,
        error: change
          ? `장소 발표 후 $${h}$개까지 바꿀 수 있는데도 두 장소에서 똑같이 바꿔야 한다고 보았다.`
          : `빠지는 부스 $${h}$개를 직접 골라 손해가 가장 적게 할 수 있다고 보았다.`,
      },
      {
        full: `$${h}\\le x\\le ${n - h}$에서 장소별 인원을 각각 $${field}$, $${hall}$ 두 식으로 구했다.`,
        partial: `두 종류가 각각 $${h}$개 이상일 때 운동장에서 확보할 공예 부스 수가 $x${shift}$개임을 구했다.`,
        alternative: `운동장은 운영하는 공예 $x${shift}$개와 나머지 놀이를, 강당은 놀이 $${n}-x${shift}$개와 나머지 공예를 따로 계산하여 두 식을 얻었다.`,
        error: `운영하는 부스는 $${active}$개인데 종류별 개수의 합이 달라지는 식을 세웠다.`,
      },
      {
        full: `$${coefficient}x\\le ${boundary}$에서 두 장소의 인원을 비교하고 양쪽에서 보장 인원이 변하는 방향을 근거로 후보를 좁혔다. ${integerStep}`,
        partial: `두 장소의 인원을 비교하는 부등식이 $${field}\\le ${hall}$임을 밝혔다.`,
        alternative: `$${need}$명을 보장하려면 두 종류가 각각 $${h}$개 이상일 때 두 조건 $x\\ge ${small}$, $x\\le ${large}$의 공통된 정수 해가 필요하나 그런 수가 없음을 보였다.`,
        error: exact
          ? `두 인원이 $x=${lower}$에서 같다는 사실만으로 최대라고 단정했다.`
          : `두 인원이 같아지는 값을 반올림만 하고 $${lower}$개와 $${lower + 1}$개의 보장 인원을 비교하지 않았다.`,
      },
      {
        full: `처음 공예가 $${h}$개 미만이면 $${edgeA}$명, 처음 놀이가 $${h}$개 미만이면 $${edgeB}$명을 넘겨 보장할 수 없음을 보이고 ${answer}임을 검산했다.`,
        partial: `처음 공예를 $${optimal[0]}$개로 정하면 두 장소에서 모두 $${best}$명을 받을 수 있음을 확인했다.`,
        alternative: `처음 공예가 $0$개부터 $${n}$개까지일 때의 보장 인원을 표로 만들어 $${best}$명이 가능한 모든 배정을 찾았다.`,
        error: `양 끝에서 부족한 종류의 부스 수까지 $${h}$개라고 가정해 가능하지 않은 배정을 계산했다.`,
      },
    ],
  };
}

// Try every allocation. At each site enumerate every allowed reassignment
// or deletion and take the site's best or worst actual capacity respectively.
function solve(text: string, figure?: Record<string, unknown>) {
  const [n, p, q, r, s, editable, removed] = readText(
    text,
    figure,
    /^축제 장소는 운동장과 강당 중 한 곳이야\. 장소가 정해지기 전에 부스 \$([1-9]\d?)\$개를 각각 공예 부스나 놀이 부스로 정해 둬야 해\. 한 사람은 부스 한 곳만 이용해\.\n\n운동장에서는 공예 부스 한 곳에 \$([1-9]\d?)\$명, 놀이 부스 한 곳에 \$([1-9]\d?)\$명까지 받을 수 있어\. 강당에서는 공예 부스 한 곳에 \$([1-9]\d?)\$명, 놀이 부스 한 곳에 \$([1-9]\d?)\$명까지 받을 수 있어\.\n\n장소가 정해지면 (?:우리가 원하는 부스를 \$([1-9]\d?)\$개까지 골라 종류를 바꿀 수 있어\.|추첨으로 부스 \$([1-9]\d?)\$개를 뽑아 운영에서 빼\. 어떤 부스들이 빠질지 미리 알 수 없고, 종류는 바꿀 수 없어\.)\n\n어떤 경우에도 몇 명까지는 꼭 받을 수 있을까\? 보장할 수 있는 최대 인원과 그때 가능한 처음 공예 부스 수를 모두 구하고, 더 나은 배정이 없는 이유를 설명해 봐\.$/,
  ).map(Number);
  const h = editable || removed;
  if (h >= n) throw new Error("부스 수를 확인하세요.");
  const guaranteed: number[] = [];
  for (let x = 0; x <= n; x++) {
    const venues = [
      [p, q],
      [r, s],
    ].map(([craft, play]) => {
      const allowed: number[] = [];
      for (let k = editable ? -h : 0; k <= h; k++) {
        const a = x - k,
          b = n - x + (editable ? k : k - h);
        if (a >= 0 && b >= 0) allowed.push(craft * a + play * b);
      }
      return editable ? Math.max(...allowed) : Math.min(...allowed);
    });
    guaranteed.push(Math.min(...venues));
  }
  const best = Math.max(...guaranteed);
  const choices = guaranteed.flatMap((value, x) =>
    value === best ? [`$${x}$개`] : [],
  );
  return `최대 $${best}$명, 처음 공예 부스 ${choices.join(" 또는 ")}`;
}

export const festivalBooths: ReasoningFamily = {
  id: "reasoning-m2-festival-booths",
  grade: "중2",
  section: "일차부등식의 활용(개수, 예금액, 유리한 방법)",
  difficulty: "심화상",
  title: "어느 행사장에서도 받을 수 있는 인원",
  insight:
    "장소에 따라 달라지는 유리한 선택 또는 가장 불리한 제외를 찾아야 한다. 두 장소 중 작은 인원을 비교하는 부등식으로 정수 후보를 만들고 부스가 부족한 양 끝까지 따져야 최대가 증명된다.",
  cases: problems.map(make),
  solve,
};
