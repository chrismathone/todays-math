import { unitNum } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  advanced,
  applicationSection,
  coefficient,
  gcd,
  mark,
  ratio,
  read,
  signed,
} from "./common";

// The last number is one distance record. No turn, pickup or total time is stored.
const trips = [
  [60, 80, 240, "같음", 0, "걷기", 1200],
  [90, 60, 180, "같음", 0, "편도", 1440],
  [50, 100, 200, "같음", 0, "태움", 8400],
  [80, 60, 240, "같음", 0, "전체", 13440],
  [60, 100, 300, "속력", 100, "걷기", 4500],
  [80, 60, 240, "속력", 120, "편도", 3360],
  [60, 45, 180, "속력", 60, "태움", 2880],
  [60, 120, 240, "속력", 120, "전체", 1680],
  [90, 45, 180, "정차", 1, "걷기", 720],
  [60, 75, 300, "정차", 2, "편도", 7500],
  [80, 120, 240, "정차", 2, "태움", 3120],
  [45, 60, 180, "정차", 4, "전체", 3960],
] as const;

const intro =
  "가 팀과 나 팀이 같은 곳에서 동시에 출발하여 한 길을 따라 같은 목적지에 동시에 도착했다";
const route =
  "차는 처음부터 한 팀을 태우고 가다가 도중에 내려 준 뒤 되돌아와 걸어오던 다른 팀을 만나자마자 태우고 목적지까지 갔다";
const walking =
  "두 팀은 차에 타지 않은 동안 계속 목적지를 향해 걸었고 승하차 시간은 없었다";
const ask =
  "먼저 탈 수 있는 팀을 모두 찾고, 각 경우 처음 내린 곳과 다음 팀이 탄 곳이 출발지에서 각각 얼마나 떨어져 있는지와 총 걸린 시간을 구하여 그 이유를 설명하시오";
const records = {
  걷기: "두 팀이 걸은 거리의 합",
  편도: "출발지부터 목적지까지의 거리",
  태움: "차가 사람을 태우고 달린 거리의 합",
  전체: "빈 차로 달린 거리까지 포함한 차의 총 이동 거리",
};
const meters = (distance: number | string) => unitNum(distance, "m");

function make([
  a,
  b,
  c,
  mode,
  detail,
  record,
  length,
]: (typeof trips)[number]): ReasoningCase {
  const v = mode === "속력" ? detail : c,
    wait = mode === "정차" ? detail : 0;
  const motion =
    mode === "정차"
      ? `차는 처음 내려 준 자리에서 $${wait}$분간 멈춘 뒤 되돌아오고 달릴 때는 항상 분속 ${meters(c)}이다`
      : mode === "속력"
        ? `차는 멈추지 않고 사람을 태우면 분속 ${meters(c)}, 빈 차로 돌아올 때는 분속 ${meters(v)}로 달린다`
        : `차는 멈추지 않고 내내 분속 ${meters(c)}로 달린다`;
  // Multiplying all travel times by the loaded speed leaves a common
  // excess over the one-way distance, in metres.
  const p = c / a - 1,
    q = c / b - 1,
    r = 1 + c / v,
    delay = c * wait;
  const k = { 걷기: 0, 편도: 1, 태움: 2, 전체: 3 }[record];
  const recorded = `x+y${k === 0 ? "" : `+${coefficient(k)}z`}`;
  const factor = (p + q) * r + p * q * k,
    extra = (p + q) * delay;
  const z = (p * q * length - extra) / factor;
  const x = (r * z + delay) / p,
    y = (r * z + delay) / q;
  const d = x + y + z,
    t = (d + r * z + delay) / c;
  if (
    [p, q, r, z, x, y, d, t, x / c, y / c, z / v].some(
      (n) => n <= 0 || !Number.isInteger(n),
    )
  )
    throw Error("구간별 이동 시간을 확인하세요.");
  const clue = {
    걷기: `두 팀이 걸은 거리를 더하면 $x+y$이다.`,
    편도: `목적지까지의 거리는 $d=x+y+z$이다.`,
    태움: `사람을 태우고 간 거리는 $(d-x)+(d-y)=2d-x-y=x+y+2z$이다.`,
    전체: `빈 차로 돌아온 거리까지 더하면 $(d-x)+(d-y)+z=2d-x-y+z=x+y+3z$이다.`,
  }[record];
  const extraTerm = signed(delay);
  const check = (
    label: string,
    first: number,
    second: number,
    one: number,
    two: number,
  ) => {
    const drop = d - first,
      hit = second;
    const begin = drop / c,
      meet = begin + wait + z / v;
    return `${label} 팀이 먼저 타면 출발지에서 $${d}-${first}=${drop}$인 곳에 내린다. 차가 되돌아와 다음 팀을 만나는 곳은 $${drop}-${z}=${hit}$인 곳이다. 차가 그곳에 도착하는 시각은 출발 후 $${drop}\\div${c}${signed(wait)}+${z}\\div${v}=${begin}${signed(wait)}+${z / v}=${meet}$분이고, 걸어온 팀도 $${hit}\\div${two}=${meet}$분 만에 그곳에 이른다. 먼저 내린 팀은 $${begin}+${first}\\div${one}=${t}$분, 나중에 탄 팀은 $${meet}+(${d}-${hit})\\div${c}=${t}$분 만에 목적지에 이른다.`;
  };
  const answer = `가 팀 먼저 ${meters(d - x)}, ${meters(y)}, 나 팀 먼저 ${meters(d - y)}, ${meters(x)}, 모두 $${t}$분`;
  return {
    parameters:
      mode === "같음"
        ? { a, b, c, mode, record, length }
        : { a, b, c, mode, detail, record, length },
    branch: {
      걷기: "걷는 두 구간만 합산",
      편도: "편도 거리에서 빈 차 구간 분리",
      태움: "태우고 두 번 지난 구간",
      전체: "차가 세 번 지난 구간",
    }[record],
    content: `${intro}. ${route}. ${walking}. 가 팀과 나 팀은 각각 분속 ${meters(a)}, ${meters(b)}로 걷는다. ${motion}. ${records[record]}${records[record].endsWith("합") ? "은" : "는"} ${meters(length)}이다. ${ask}.`,
    answer,
    steps: [
      `어느 팀이 먼저 탔든 각 팀은 길을 한 번씩만 지난다. 길이의 단위는 $\\mathrm{m}$, 시간의 단위는 분으로 두고 목적지까지의 거리를 $d$, 가 팀과 나 팀이 걸은 거리를 각각 $x$, $y$, 빈 차로 돌아온 거리를 $z$로 나타낸다.`,
      `먼저 탄 팀은 내린 뒤 남은 길을 걷고 다른 팀은 차를 만날 때까지 걷는다. 차가 되돌아와야 다음 팀을 만나므로 차를 타지 않고 걸은 두 구간은 겹치지 않는다. 그 사이가 빈 차로 돌아온 구간이다. 따라서 $d=x+y+z$이고 전체 거리에서 각 팀이 걸은 거리를 빼면 차로 간 거리는 각각 $d-x$, $d-y$이다.`,
      `각 팀의 이동 시간은 걷는 시간과 차를 타는 시간의 합이다. 두 팀과 차가 동시에 도착하므로 각각의 시간에 차가 사람을 태웠을 때의 속력 $${c}$를 곱해 비교한다. 가 팀은 $${c}\\times\\frac{x}{${a}}+(d-x)=${c / a}x+d-x=d+${coefficient(p)}x$이고 나 팀은 $${c}\\times\\frac{y}{${b}}+(d-y)=${c / b}y+d-y=d+${coefficient(q)}y$이다.`,
      `차가 목적지를 향해 달린 거리는 두 팀을 태운 거리의 합 $2d-x-y=d+z$이다. 돌아온 시간을 같은 방식으로 바꾸면 $${c}\\times\\frac{z}{${v}}=${coefficient(c / v)}z$이다. ${wait ? `멈춘 시간도 $${c}\\times${wait}=${delay}$만큼 더한다. ` : ""}따라서 차의 전체 시간에 $${c}$를 곱한 값은 $d+z+${coefficient(c / v)}z${extraTerm}=d+${r}z${extraTerm}$이다.`,
      `세 식에서 $d$를 빼면 $${coefficient(p)}x=${coefficient(q)}y=${r}z${extraTerm}$이다. ${clue} 그러므로 $${recorded}=${length}$이다.`,
      `$x$, $y$를 없애기 위해 기록의 양변에 $${p}\\times${q}=${p * q}$를 곱한다. $${coefficient(q)}(${r}z${extraTerm})+${coefficient(p)}(${r}z${extraTerm})${k ? `+${coefficient(p * q * k)}z` : ""}=${p * q}\\times${length}$이다. 정리하면 $${factor}z${signed(extra)}=${p * q * length}$이므로 $z=(${p * q * length}${signed(-extra)})\\div${factor}=${z}$이다.`,
      `$${r}\\times${z}${extraTerm}=${r * z + delay}$이므로 $x=${r * z + delay}\\div${p}=${x}$, $y=${r * z + delay}\\div${q}=${y}$이다. 따라서 $d=${x}+${y}+${z}=${d}$이고 주어진 기록도 $${x}+${y}${k ? `+${k}\\times${z}` : ""}=${length}$로 맞는다.`,
      check("가", x, y, a, b),
      check("나", y, x, b, a),
      `두 경우 모두 차를 만나기 전까지 걸은 거리가 양수이고, 만나는 곳은 처음 내린 곳보다 $${z}$만큼 출발지에 가깝다. 두 지점은 모두 출발지와 목적지 사이에 있다. 세 거리가 하나씩 정해지고 순서는 두 가지뿐이므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `각 팀이 걷는 구간이 양끝에 있음을 밝히고 $d=x+y+z$ 및 $${recorded}=${length}$를 얻었다.`,
        `분속 $${a}$로 걷는 가 팀과 분속 $${b}$로 걷는 나 팀에서 각각 전체 거리에서 걸은 거리를 빼서 차로 간 거리가 $d-x$, $d-y$임을 나타냈다.`,
        `출발지에서 먼저 내린 곳까지를 $u$, 다음 팀이 탄 곳까지를 $v$로 나타내어 두 팀이 걷는 거리를 $d-u$, $v$로 구분하고 $${["d-u+v", "d", "u+d-v", "u+d-v+(u-v)"][k]}=${length}$라는 식을 세웠다.`,
        `빈 차로 돌아오는 구간 ${meters(z)}를 두 팀 중 한 팀이 걸어야 하는 길이라고 보았다.`,
      ),
      mark(
        `두 팀과 차의 시간을 같은 단위로 비교하여 $${coefficient(p)}x=${coefficient(q)}y=${r}z${extraTerm}$를 얻었다.`,
        `가 팀의 전체 시간을 $\\frac{x}{${a}}+\\frac{d-x}{${c}}$로 표현했다.`,
        `두 팀과 차의 이동 시간에서 각각 $\\frac{d}{${c}}$를 빼고 걷는 데 더 걸린 시간과 되돌아오는 데 더 든 시간을 비교했다.`,
        wait
          ? `멈춘 $${wait}$분에도 두 팀은 계속 걷는데 차의 전체 시간에서 그 시간을 빼 버렸다.`
          : `차가 앞으로 달린 거리도 $d$뿐이라고 보고 다시 지나가는 거리 $z$를 빠뜨렸다.`,
      ),
      mark(
        `$z=${z}$에서 걸은 거리 $${x}$, $${y}$를 얻고 두 순서에서 만나는 시각과 도착 시간이 각각 맞음을 확인했다.`,
        `가 팀이 먼저 탈 때 두 지점까지의 거리 $${d - x}$, $${y}$를 구했다.`,
        `각 순서에서 차와 두 번째 팀이 서로 접근하는 속력을 이용해 만남을 구하고, 두 팀에 남은 시간을 비교하여 두 배치 모두 $${t}$분에 도착함을 보였다.`,
        `걸은 거리의 값이 하나씩 나온다는 이유로 나 팀이 먼저 타서 $${d - y}$인 곳에 내리는 경우를 조사하지 않았다.`,
      ),
    ],
  };
}

export const shuttle = advanced({
  id: "reasoning-m2-bridge-shuttle",
  section: applicationSection,
  title: "두 팀이 차 한 대를 나누어 타고 동시에 도착하는 두 순서",
  insight:
    "먼저 탄 팀이 남은 길을 걷고 다른 팀이 처음에 걷는다는 사실로 돌아온 거리를 분리한다. 두 팀과 차가 쓴 세 시간이 같다는 조건은 순서에 관계없지만 실제로 두 순서에서 모두 만날 수 있는지 따로 확인해야 한다.",
  cases: trips.map(make),
  solve(content, figure) {
    const [, , , [a, b], [motion], [given, size]] = read(
      content,
      figure,
      intro,
      route,
      walking,
      /가 팀과 나 팀은 각각 분속 \$([1-9]\d{0,2})\\,\\mathrm\{m\}\$, \$([1-9]\d{0,2})\\,\\mathrm\{m\}\$로 걷는다/,
      /(차는 멈추지 않고 내내 분속 \$[1-9]\d{0,2}\\,\\mathrm\{m\}\$로 달린다|차는 멈추지 않고 사람을 태우면 분속 \$[1-9]\d{0,2}\\,\\mathrm\{m\}\$, 빈 차로 돌아올 때는 분속 \$[1-9]\d{0,2}\\,\\mathrm\{m\}\$로 달린다|차는 처음 내려 준 자리에서 \$[1-9]\d?\$분간 멈춘 뒤 되돌아오고 달릴 때는 항상 분속 \$[1-9]\d{0,2}\\,\\mathrm\{m\}\$이다)/,
      /(두 팀이 걸은 거리의 합은|출발지부터 목적지까지의 거리는|차가 사람을 태우고 달린 거리의 합은|빈 차로 달린 거리까지 포함한 차의 총 이동 거리는) \$([1-9]\d{0,4})\\,\\mathrm\{m\}\$이다/,
      ask,
    );
    const [first, other] = motion.match(/\d+/g)!.map(Number);
    const wait = motion.includes("멈춘 뒤") ? first : 0,
      c = wait ? other : first,
      v = wait ? c : (other ?? c);
    if (c <= Math.max(Number(a), Number(b)))
      throw Error("차가 두 팀보다 빨라야 합니다.");
    // Solve directly for the turn and meeting positions P,Q, not the
    // distances walked. Compare clocks in exact ticks per minute.
    const unit = [c, v, Number(a), Number(b)].reduce(
      (u, k) => (u / gcd(u, k)) * k,
    );
    const orders = [];
    let minutes = "";
    for (const [name, one, two] of [
      ["가", Number(a), Number(b)],
      ["나", Number(b), Number(a)],
    ] as const) {
      const distance = (p: number, q: number) =>
        Number(size) +
        (given.startsWith("두 팀")
          ? p - q
          : given.startsWith("출발지")
            ? 0
            : given.startsWith("차가")
              ? q - p
              : 2 * (q - p));
      function times(p: number, q: number) {
        const d = distance(p, q);
        const arrival =
          p * (unit / c) +
          wait * unit +
          (p - q) * (unit / v) -
          q * (unit / two);
        const finish =
          p * (unit / c) +
          (d - p) * (unit / one) -
          q * (unit / two) -
          (d - q) * (unit / c);
        return [arrival, finish];
      }
      const [i, j] = times(0, 0),
        [l, m] = times(1, 0),
        [r, s] = times(0, 1);
      const det = (l - i) * (s - j) - (r - i) * (m - j);
      const sign = Math.sign(det),
        den = Math.abs(det);
      const p = (r * j - i * s) * sign,
        q = (m * i - l * j) * sign,
        d = Number(size) * den + distance(p, q) - Number(size);
      if (!Number.isSafeInteger(d) || !den || !(d > p && p > q && q > 0))
        throw Error("두 승하차 지점의 순서가 맞지 않습니다.");
      const time = ratio(p * one + (d - p) * c, c * one * den);
      if (minutes && minutes !== time) throw Error("도착 시간을 확인하세요.");
      minutes = time;
      orders.push(
        `${name} 팀 먼저 ${meters(ratio(p, den))}, ${meters(ratio(q, den))}`,
      );
    }
    return `${orders.join(", ")}, 모두 $${minutes}$분`;
  },
});
