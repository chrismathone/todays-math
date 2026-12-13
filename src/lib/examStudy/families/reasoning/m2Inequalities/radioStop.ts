import type { ReasoningCase } from "../types";
import {
  integers,
  less,
  list,
  mark,
  medium,
  ratio,
  read,
  situations,
} from "./common";

// Marker spacing in metres, speeds in km/h, eligible markers, stop duration,
// broadcast window, minimum overlap (with equality?), return deadline (with equality?).
const trips = [
  [300, 6, 9, "모든", 7, 8, 29, 2, false, 42, false],
  [400, 8, 6, "모든", 9, 15, 27, 3, true, 93, false],
  [300, 9, 6, "모든", 11, 14, 26, 4, false, 61, true],
  [400, 6, 8, "모든", 13, 27, 54, 5, true, 76, true],
  [500, 10, 6, "홀수", 11, 8, 30, 6, false, 90, false],
  [200, 6, 4, "홀수", 8, 11, 20, 2, true, 58, false],
  [400, 12, 8, "홀수", 10, 13, 24, 3, false, 50, true],
  [300, 6, 3, "홀수", 12, 22, 34, 4, true, 129, true],
  [500, 6, 10, "짝수", 10, 10, 50, 5, false, 83, false],
  [300, 9, 3, "짝수", 12, 12, 27, 6, true, 76, false],
  [300, 6, 9, "짝수", 9, 17, 32, 2, false, 64, true],
  [400, 8, 12, "짝수", 11, 23, 36, 3, true, 67, true],
] as const;
const ask = "쉴 수 있는 표지판의 번호를 모두 구하고 그 이유를 설명하시오";
const speed = (n: number) => `시속 $${n}\\,\\mathrm{km}$`;

function make([
  gap,
  u,
  v,
  kind,
  rest,
  start,
  finish,
  minimum,
  weak,
  deadline,
  inTime,
]: (typeof trips)[number]): ReasoningCase {
  const p = (gap * 60) / (1000 * u),
    q = (gap * 60) / (1000 * v);
  const lo = start + minimum - rest,
    hi = finish - minimum,
    travel = deadline - rest;
  const left = weak ? Math.ceil(lo / p) : Math.floor(lo / p) + 1;
  const right = weak ? Math.floor(hi / p) : Math.ceil(hi / p) - 1;
  const latest = inTime
    ? Math.floor(travel / (p + q))
    : Math.ceil(travel / (p + q)) - 1;
  const end = Math.min(right, latest, 20);
  const options = integers(left, end).filter(
    (k) => kind === "모든" || k % 2 === Number(kind === "홀수"),
  );
  if (
    !options.length ||
    left < 1 ||
    !Number.isInteger(p) ||
    !Number.isInteger(q) ||
    Math.min(rest, finish - start) <= minimum
  )
    throw Error("방송 시간과 이동 시간을 확인하세요.");
  const answer = list(options),
    example = options[0];
  const cmp = less(weak),
    limit = less(inTime);
  const first = `${start}+${minimum}${cmp}${p}k+${rest}`;
  const last = `${p}k+${minimum}${cmp}${finish}`;
  const round = `${p + q}k+${rest}${limit}${deadline}`;
  const parity =
    kind === "모든"
      ? "이 범위의 모든 자연수를 고른다"
      : `이 중 ${kind}만 고른다`;
  const x = p * example,
    overlap = Math.min(finish, x + rest) - Math.max(start, x);
  return {
    parameters: {
      gap,
      u,
      v,
      kind,
      rest,
      start,
      finish,
      minimum,
      weak,
      deadline,
      inTime,
    },
    branch:
      right < latest
        ? "방송으로 위쪽 경계 결정"
        : right > latest
          ? "귀환 시각으로 위쪽 경계 결정"
          : "두 조건의 마지막 번호 일치",
    content: `산책로에는 출발점에서 $${gap}\\,\\mathrm{m}$ 간격으로 $1$번부터 $20$번까지 표지판이 차례로 있다. ${kind} 번호의 표지판 중 한 곳을 골라 거기까지 ${speed(u)}로 가고, $${rest}$분 동안 쉰 뒤 같은 길을 ${speed(v)}로 돌아온다. 출발 후 $${start}$분부터 $${finish}$분까지 방송이 나온다. 쉬는 시간과 방송 시간이 겹치는 길이가 $${minimum}$분 ${weak ? "이상" : "초과"}이고, 쉬는 시간을 포함한 왕복 시간은 $${deadline}$분 ${inTime ? "이하" : "미만"}이어야 한다. ${ask}.`,
    answer,
    steps: [
      `고른 표지판의 번호를 자연수 $k$라고 한다. 편도 거리는 $${gap}k\\,\\mathrm{m}$이고 $1\\,\\mathrm{km}$는 $1000\\,\\mathrm{m}$, 한 시간은 $60$분이다.`,
      `한 간격을 가는 시간은 $\\frac{${gap}\\times 60}{1000\\times ${u}}=${p}$분이고, 돌아올 때는 $\\frac{${gap}\\times 60}{1000\\times ${v}}=${q}$분이다. 따라서 갈 때 $${p}k$분, 올 때 $${q}k$분이 걸린다.`,
      `출발 뒤 지난 시간을 분으로 나타내면 쉬는 시간은 $${p}k$부터 $${p}k+${rest}$까지이다. 두 시간이 겹치는 부분은 두 시작 시각 중 늦은 때부터 두 종료 시각 중 이른 때까지이다.`,
      `겹치는 길이가 $${minimum}$분 ${weak ? "이상" : "초과"}이려면 각 시작 시각에 $${minimum}$을 더한 값이 두 종료 시각보다 모두 ${weak ? "작거나 같아야" : "작아야"} 한다. 이 조건을 만족하면 늦게 시작해도 일찍 끝나는 쪽까지 필요한 시간이 확보된다.`,
      `방송 길이는 $${finish}-${start}=${finish - start}$분이고 쉬는 시간은 $${rest}$분이므로 각각 $${minimum}$분보다 길다. 서로 다른 쪽의 시작과 끝을 비교하면 $${first}$와 $${last}$가 남는다.`,
      `$${start}+${minimum}-${rest}=${lo}$, $${finish}-${minimum}=${hi}$이므로 $${lo}${cmp}${p}k${cmp}${hi}$이다. $${ratio(lo, p)}${cmp}k${cmp}${ratio(hi, p)}$에서 정수만 남기면 $${left}\\le k\\le ${right}$이다.`,
      `왕복에는 한 간격마다 $${p}+${q}=${p + q}$분이 걸리고 한 번만 쉰다. $${round}$에서 $k${limit}${ratio(travel, p + q)}$이므로 $k\\le ${latest}$이다.`,
      `$1$번부터 $20$번까지 두 시간 조건을 모두 만족하는 범위는 $${left}\\le k\\le ${end}$이다. ${parity}.`,
      `예를 들어 $${example}$번에서 쉬면 $${x}$분부터 $${x + rest}$분까지 쉬므로 방송과 겹치는 길이는 $${Math.min(finish, x + rest)}-${Math.max(start, x)}=${overlap}$분이다. 왕복에는 $${p + q}\\times ${example}+${rest}=${(p + q) * example + rest}$분이 걸린다.`,
      `겹치는 시간과 왕복 시간의 조건을 모두 적용했으므로 가능한 번호는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `거리와 시간의 단위를 맞추고 갈 때 $${p}k$분, 올 때 $${q}k$분으로 나타냈다.`,
        `한 간격 $${gap}\\,\\mathrm{m}$를 가는 데 $${p}$분이 걸림을 구했다.`,
        `편도 거리를 $${ratio(gap, 1000)}k\\,\\mathrm{km}$로 놓고 두 시간에 각각 $60$을 곱했다.`,
        `두 속력 $${u}$와 $${v}$를 더해 반으로 나눈 값으로 왕복 시간을 계산했다.`,
      ),
      mark(
        `각 시간 자체가 충분히 긴 것을 확인하고 $${first}$와 $${last}$가 모두 필요한 이유와 이 조건으로 충분한 이유를 설명했다.`,
        `방송이 시작된 뒤에도 충분히 쉬려면 $${first}$가 필요함을 보였다.`,
        `쉬기 시작한 때가 방송 시작 $${start}$분보다 이른 경우와 늦은 경우로 나누어 겹치는 길이를 비교했다.`,
        `방송이 끝나는 $${finish}$분보다 먼저 도착하기만 하면 $${minimum}$분 조건을 채운다고 보았다.`,
      ),
      mark(
        `$${round}$에서 $k\\le ${latest}$를 얻고 방송 조건과 번호 조건을 모두 적용했다.`,
        `왕복 시간에 쉬는 시간 $${rest}$분을 더해 $${round}$를 세웠다.`,
        `방송 조건에 맞는 번호에서 $${p + q}k+${rest}$가 번호순으로 증가함을 이용해 마지막 가능한 번호를 확인했다.`,
        `제한 시간 $${deadline}$분과 움직이는 시간만 비교해 쉬는 시간을 빠뜨렸다.`,
      ),
    ],
  };
}

export const radioStop = medium({
  id: "reasoning-m2-inequalities-radio-stop",
  section: situations,
  title: "방송을 들을 수 있는 왕복 산책의 쉼터",
  insight:
    "두 구간이 겹치는 길이는 쉬기 시작하는 때와 마치는 때에 모두 제약을 준다. 갈 때와 올 때의 서로 다른 속력으로 왕복 시간까지 따져야 한다.",
  cases: trips.map(make),
  solve(content, figure) {
    const [[G], [kind, U, R, V], [S, F], [M, over, T, back]] = read(
      content,
      figure,
      /산책로에는 출발점에서 \$([1-9]\d{1,2})\\,\\mathrm\{m\}\$ 간격으로 \$1\$번부터 \$20\$번까지 표지판이 차례로 있다/,
      /(모든|홀수|짝수) 번호의 표지판 중 한 곳을 골라 거기까지 시속 \$([1-9]\d?)\\,\\mathrm\{km\}\$로 가고, \$([1-9]\d?)\$분 동안 쉰 뒤 같은 길을 시속 \$([1-9]\d?)\\,\\mathrm\{km\}\$로 돌아온다/,
      /출발 후 \$([1-9]\d?)\$분부터 \$([1-9]\d?)\$분까지 방송이 나온다/,
      /쉬는 시간과 방송 시간이 겹치는 길이가 \$([1-9]\d?)\$분 (이상|초과)이고, 쉬는 시간을 포함한 왕복 시간은 \$([1-9]\d{0,2})\$분 (이하|미만)이어야 한다/,
      ask,
    );
    const [gap, u, rest, v, start, finish, minimum, deadline] = [
      G,
      U,
      R,
      V,
      S,
      F,
      M,
      T,
    ].map(Number);
    // Scale elapsed minutes by the common denominator of both journeys
    // so the direct intersection test never rounds an equality.
    const scale = 1000 * u * v;
    const valid: number[] = [];
    for (let k = 1; k <= 20; k++) {
      const distance = gap * k;
      const arrive = distance * 60 * v,
        leave = arrive + rest * scale;
      const home = leave + distance * 60 * u;
      if (
        home > deadline * scale ||
        (back === "미만" && home === deadline * scale)
      )
        break;
      if (kind !== "모든" && k % 2 !== Number(kind === "홀수")) continue;
      const duration =
        Math.min(finish * scale, leave) - Math.max(start * scale, arrive);
      if (
        duration > minimum * scale ||
        (over === "이상" && duration === minimum * scale)
      )
        valid.push(k);
    }
    if (!valid.length) throw Error("조건에 맞는 표지판이 없습니다.");
    return list(valid);
  },
});
