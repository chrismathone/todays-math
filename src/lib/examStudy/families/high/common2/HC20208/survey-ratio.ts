import { counts, guard, ratio, recount } from "./cells";
import { spec } from "../../spec";

const events = [
  ["숲 탐방", "벽화 그리기"],
  ["별자리 관측", "야간 산책"],
  ["연극 공연", "합창 공연"],
  ["농구 경기", "축구 경기"],
  ["환경 정화", "나무 심기"],
  ["사진 전시", "시 낭송"],
];
const other = [0, 0, 0, 13, 21, 25];
type Row = [a: number, b: number, m: number, n: number, k: number];
const rows: Row[] = [
  [24, 23, 3, 1, 0],
  [35, 34, 5, 2, 1],
  [27, 25, 2, 1, 2],
  [47, 9, 2, 3, 3],
  [53, 11, 4, 3, 4],
  [59, 13, 5, 2, 5],
];

export const surveyRatio = spec<Row>({
  key: "survey-ratio",
  title: "두 활동에 참여한 인원과 비",
  format: "단답형",
  difficulty: "응용",
  ability: "reasoning",
  concepts: [3],
  pre: ["h2-02-04-c2", "h2-02-05-c3"],
  plan: "비의 두 항에 해당하는 학생을 구별하고 두 부류의 합을 구해 한 부류의 인원을 정한다.",
  why: "한 활동에만 참여한 수와 그 활동에 참여한 전체 수를 구별하고, 두 활동에 모두 참여한 수가 어느 쪽에 포함되는지 판단한다.",
  prompt: events.map(([a, b], i) =>
    i < 3
      ? `한 학교에서 ${a}에 참여한 학생은 $@$명, ${b}에 참여한 학생은 $@$명이다. ${a}에만 참여한 학생 수와 두 활동에 모두 참여한 학생 수의 비가 $@:@$일 때, 두 활동 중 적어도 하나에 참여한 학생 수를 구하시오.`
      : `학생 $@$명을 대상으로 ${a}와 ${b} 참여 여부를 조사하였다. ${a}에만 참여한 학생은 $@$명, ${b}에만 참여한 학생은 $@$명이다. 두 활동 중 어느 것에도 참여하지 않은 학생 수와 두 활동에 모두 참여한 학생 수의 비가 $@:@$일 때, ${a}에 참여한 학생 수를 구하시오.`,
  ),
  args: [],
  more: {
    domain: "서로 다른 여섯 활동 짝, 인원 60명 이하, 비의 항은 1부터 5까지",
    when: "비를 바꿔도 정수로 나뉘며 한쪽만을 전체로 읽은 답과 다르다.",
    branch: "한 활동 안을 둘로 나누기 / 양쪽 한 곳씩을 제외하고 나누기",
    load: "자연수의 비례배분",
    count: 6,
    each: () => rows,
    test(a, b, m, n, k) {
      const rest = k >= 3 ? a - b - other[k] : a;
      const both = (rest * n) / (m + n);
      const ans = k >= 3 ? b + both : a + b - both;
      if (!Number.isInteger(both) || both <= 0 || (k < 3 && b <= both))
        return "인원";
      return guard(
        ans,
        [a, b, m, n, other[k]],
        [
          k >= 3 ? b + rest - both : b + both,
          k >= 3 ? both : a + b,
          k >= 3 ? b + rest : a + b - (a * n) / m,
          k >= 3 ? b - both : a + b - 2 * both,
        ],
      );
    },
    twin: (a, b, m, n, k) => ratio(a, b, m, n, other[k]),
    same: (a, b, m, n, k) => ["survey:" + ratio(a, b, other[k], m, n)],
  },
  make(a, b, m, n, k) {
    const total = k >= 3 ? a - b - other[k] : a;
    const both = (total * n) / (m + n);
    const answer = k >= 3 ? b + both : a + b - both;
    return {
      form: k,
      slots: k >= 3 ? [a, b, other[k], m, n] : [a, b, m, n],
      branch: k >= 3 ? "두 부류를 제외" : "첫 활동의 참여자",
      answer: `$${answer}$`,
      steps: [
        k >= 3
          ? `어느 것에도 참여하지 않은 학생과 두 활동에 모두 참여한 학생을 합하면 $${a}-${b}-${other[k]}=${total}$명이다.`
          : `${events[k][0]}에 참여한 $${a}$명은 이 활동에만 참여한 학생과 두 활동에 모두 참여한 학생으로 나뉜다.`,
        `두 활동에 모두 참여한 학생은 $${total}\\times\\dfrac{${n}}{${m}+${n}}=${both}$명이다.`,
        k >= 3
          ? `따라서 ${events[k][0]}에 참여한 학생은 $${b}+${both}=${answer}$명이다.`
          : `두 활동에 모두 참여한 학생을 한 번씩만 세면 구하는 학생 수는 $${a}+${b}-${both}=${answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    return recount(slots, (...s) => {
      if (form < 3) {
        const [a, b, m, n] = s;
        return counts(a + b).filter((u) => {
          const x = u - b,
            y = u - a,
            z = a - x;
          return x > 0 && y > 0 && z > 0 && x * n === z * m;
        });
      }
      const [u, x, y, m, n] = s;
      return counts(u).filter((a) => {
        const z = a - x,
          o = u - y - a;
        return z > 0 && o > 0 && o * n === z * m;
      });
    });
  },
});
