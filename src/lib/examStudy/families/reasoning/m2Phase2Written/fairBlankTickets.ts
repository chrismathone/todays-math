import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { fraction } from "../middle/shared";
import { readGivens } from "./readGivens";

function prompt(labels: number, blanks: number) {
  return `서랍에 서로 다른 당첨 번호가 하나씩 적힌 표 $${labels}$장과 빈 표 $${blanks}$장이 있다. 가 방식에서는 모든 표를 섞어 줄로 놓되 어느 순서든 같은 가능성으로 나오게 하고, 앞에서부터 확인해 처음 만나는 당첨 번호를 결과로 삼는다. 나 방식에서는 빈 표마다 원래 당첨 번호 중 하나를 미리 적은 뒤, 각 표가 뽑힐 가능성이 같도록 한 장을 뽑아 적힌 번호를 결과로 삼는다. 나 방식에서 모든 번호의 당첨 확률을 가 방식과 같게 할 수 있는지 설명하시오. 또한 나 방식에서 가장 당첨되기 쉬운 번호의 확률을 가능한 한 낮추면 그 확률은 얼마인지 구하시오.`;
}

function answerFor(equal: boolean, amount: number, total: number) {
  return `가 방식과 번호별 확률을 같게 할 수 ${equal ? "있고" : "없고"}, 가장 큰 번호별 확률의 최솟값은 $${fraction(amount, total)}$이다.`;
}

function make(labels: number, blanks: number) {
  const total = labels + blanks;
  const q = Math.floor(blanks / labels);
  const r = blanks % labels;
  const amount = 1 + q + Number(r > 0);
  const answer = answerFor(r === 0, amount, total);
  return {
    parameters: { labels, blanks },
    branch:
      r === 0
        ? "모든 번호의 표를 같은 수로 맞출 수 있음"
        : "번호별 표 수가 적어도 하나 달라야 함",
    content: prompt(labels, blanks),
    ...response(
      answer,
      "두 방식은 결과로 나오는 번호의 종류가 같지만 같은 가능성으로 세어야 할 경우가 다르다.",
      mark(
        `가 방식에서 특정 번호가 당첨된 줄마다, 그 번호의 표와 비교하는 다른 번호의 표 위치만 맞바꾸면 다른 번호가 당첨된 줄이 된다. 다시 맞바꾸면 처음의 줄이 되므로 두 번호가 당첨되는 줄의 수가 같다. 어느 줄에서도 반드시 한 번호가 나오므로 각 번호가 당첨될 확률은 $\\frac{1}{${labels}}$이다.`,
        "첫 당첨 표의 번호가 무엇이든 확률이 같다는 결론을 밝혔다.",
        "당첨 번호가 적힌 표들만 줄에서 읽으면 번호의 상대적 순서가 모두 같은 가능성을 가지므로 맨 앞의 번호도 고르게 정해진다고 설명해도 된다.",
        "전체 표에서 한 번만 뽑는 것처럼 빈 표도 결과가 된다고 보았다.",
      ),
      mark(
        `나 방식에서는 $${total}$장 중 번호가 같은 표의 수가 그 번호가 당첨되는 경우의 수이다. 번호별 확률이 모두 같으려면 모든 번호의 표 수가 같아야 한다. 처음에는 번호마다 한 장씩 있으므로 빈 표를 $${labels}$개의 번호에 같은 수만큼 나눌 수 있어야 한다. $${blanks}=${labels}\\times${q}+${r}$이므로 ${r === 0 ? "번호마다 같은 수를 더할 수 있다." : "남는 표 때문에 번호마다 같은 수를 더할 수 없다."}`,
        "번호별 확률을 같게 하려면 빈 표를 각 번호에 같은 수로 나누어야 한다는 조건을 밝혔다.",
        `전체 $${total}$장이 번호의 개수인 $${labels}$로 나누어떨어지는지 확인해도 된다.`,
        "번호의 가짓수가 같다는 이유만으로 각 번호의 당첨 확률도 같다고 보았다.",
      ),
      mark(
        `${r === 0 ? `모든 번호에 빈 표 $${q}$장씩을 더하면 원래 표까지 번호마다 $${amount}$장이다. 어느 번호도 $${amount}$장에 못 미친다면 $${total}$장을 모두 배정할 수 없으므로, 이때 가장 큰 표 수가 최소이다.` : `모든 번호에 빈 표를 $${q}$장 이하씩만 배정하면 $${labels}\\times${q}=${labels * q}$장까지만 쓸 수 있다. 따라서 어느 번호에는 원래 표까지 적어도 $${amount}$장이 있어야 한다. 실제로 모든 번호에 빈 표 $${q}$장씩 주고, 남은 $${r}$장을 서로 다른 번호에 한 장씩 주면 가장 많은 번호의 표가 $${amount}$장이다.`} 같은 가능성을 갖는 전체 $${total}$장 중 $${amount}$장을 차지하므로 가장 큰 확률을 $${fraction(amount, total)}$까지 낮출 수 있다.`,
        "빈 표를 가능한 한 고르게 배정한 예와 그때 가장 큰 표 수를 구했다.",
        "한 번호의 표 수가 다른 번호보다 두 장 이상 많을 때 한 장을 옮겨 수의 차를 줄인 뒤 가장 고른 배정을 확인해도 된다.",
        "나누고 남은 표를 무시해 실제보다 가장 큰 확률이 작아진다고 보았다.",
      ),
      answer,
    ),
  };
}

const restrictedEnd =
  "가장 당첨되기 쉬운 번호의 확률을 가능한 한 낮추면 그 확률과 가 번호의 확률은 각각 얼마인지 설명하시오.";
const restrictedPrompt = (labels: number, blanks: number) =>
  `서로 다른 당첨 번호가 하나씩 적힌 표 $${labels}$장과 빈 표 $${blanks}$장이 있다. 처음 번호 중 가 번호는 빈 표에 더 적지 않고, 다른 번호는 빈 표에 여러 번 적어도 된다. 모든 빈 표에 번호를 적은 뒤, 각 표가 뽑힐 가능성이 같도록 한 장을 뽑는다. ${restrictedEnd}`;
const restrictedAnswer = (amount: number, total: number) =>
  `가장 큰 번호별 확률의 최솟값은 $${fraction(amount, total)}$이고, 가 번호의 확률은 $${fraction(1, total)}$이다.`;

function makeRestricted(labels: number, blanks: number) {
  const eligible = labels - 1;
  const total = labels + blanks;
  const q = Math.floor(blanks / eligible);
  const r = blanks % eligible;
  const amount = 1 + q + Number(r > 0);
  const answer = restrictedAnswer(amount, total);
  return {
    parameters: { labels, blanks, restricted: true },
    branch: "빈 표를 받을 수 없는 번호를 제외하고 나머지의 상한을 낮춤",
    content: restrictedPrompt(labels, blanks),
    ...response(
      answer,
      "같은 가능성을 갖는 것은 번호가 아니라 표 한 장 한 장이다.",
      mark(
        `가 번호가 적힌 표는 계속 $1$장이다. 전체 표는 $${total}$장이므로 가 번호가 당첨될 확률은 $${fraction(1, total)}$이다.`,
        "가 번호가 적힌 표가 계속 한 장이라고 밝혔다.",
        "가 번호가 적힌 표 하나를 결과로 갖는 표 전체의 목록을 생각해 한 장의 확률을 구했다.",
        "빈 표 배정 전에 있었던 표만 분모로 셌다.",
      ),
      mark(
        `빈 표는 가를 제외한 $${eligible}$개의 번호에만 배정한다. $${blanks}=${eligible}\\times${q}+${r}$이다. 먼저 빈 표를 $${q}$장씩 주고 남은 표를 서로 다른 번호에 한 장씩 주면 가장 많은 번호의 표는 처음 표까지 $${amount}$장이다.`,
        "빈 표 배정에 가 번호를 제외하고 다른 번호에 고르게 배정했다.",
        "한 번호가 가진 표 수를 다른 번호로 옮기면서 가능한 가장 고른 상태를 만들었다.",
        "모든 번호가 빈 표를 받을 수 있다고 보고 번호 수 전체로 나누었다.",
      ),
      mark(
        `가 이외의 모든 번호에서 표 수가 $${amount}$장보다 적다면 전체 표 수는 많아도 $1+${eligible}\\times${amount - 1}=${1 + eligible * (amount - 1)}$장이다. 이는 $${total}$장보다 적어 불가능하므로 가장 큰 확률을 $${fraction(amount, total)}$보다 작게 만들 수 없다.`,
        "더 작은 상한에서 전체 표를 나눌 수 없다는 이유를 밝혔다.",
        "가 이외의 번호들에서는 가장 큰 표 수가 평균 이상이어야 하므로 올림한 값이 하한이 된다고 설명했다.",
        "가 번호의 확률이 낮으므로 모든 번호의 확률을 그 값까지 낮출 수 있다고 했다.",
      ),
      answer,
    ),
  };
}

export const fairBlankTickets = written({
  id: "reasoning-m2-lower-fair-blank-tickets",
  section: "확률의 뜻과 성질",
  grade: "중2",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-01-05-c1", "m2-09-02-c1"],
  title: "빈 표를 배정해서 가장 큰 확률 낮추기",
  insight:
    "가 방식은 번호를 바꿔 얻는 순서의 짝으로 공평함을 보인다. 나 방식의 같은 가능성은 번호가 아니라 표마다 주어지므로, 표를 가능한 한 고르게 배정해 가장 큰 확률을 줄인다.",
  cases: [
    ...range(3, 6).flatMap((labels) =>
      [labels, labels + 1, 2 * labels - 1].map((blanks) =>
        make(labels, blanks),
      ),
    ),
    ...range(3, 6).map((labels) => makeRestricted(labels, 2 * labels - 3)),
  ],
  inspect(content) {
    if (content.endsWith(restrictedEnd)) {
      const [labels, blanks] = readGivens(content, restrictedPrompt);
      requireCondition(
        labels >= 2 && labels <= 10 && blanks > 0 && blanks <= 40,
      );
      const total = labels + blanks;
      const cap = range(1, total).find((n) => 1 + (labels - 1) * n >= total)!;
      return {
        answer: restrictedAnswer(cap, total),
        methods: [
          [`$${fraction(1, total)}$`],
          [`$${labels - 1}$개`, `$${cap}$장`],
          [`$${fraction(cap, total)}$`],
        ],
      };
    }
    const [labels, blanks] = readGivens(content, prompt);
    requireCondition(labels >= 2 && labels <= 10 && blanks > 0 && blanks <= 40);
    // Find the smallest possible ceiling by trying one ticket count at a
    // time. Every cap enables exactly the extra tickets from zero to cap - 1
    // at each label. This does not use the quotient/remainder of the proof.
    const total = labels + blanks;
    let achievable = new Set([0]);
    let cap = 0;
    do {
      cap++;
      achievable = new Set([0]);
      for (let label = 0; label < labels; label++) {
        const extra = range(0, cap - 1);
        achievable = new Set(
          [...achievable].flatMap((n) =>
            extra.map((k) => n + k).filter((sum) => sum <= blanks),
          ),
        );
      }
    } while (!achievable.has(blanks));
    const equal = labels * cap === total;
    return {
      answer: answerFor(equal, cap, total),
      methods: [
        ["위치만 맞바꾸면", `$\\frac{1}{${labels}}$`],
        ["같은 수만큼", equal ? "더할 수 있다" : "더할 수 없다"],
        [`$${cap}$장`, `$${fraction(cap, total)}$까지`],
      ],
    };
  },
});
