import { int, need, only, range, res } from "../../check";
import { spec } from "../../spec";
import { ratio } from "./cells";

export const pair = (u: number, i: number) => `$${u}$, $${i}$`;
export const both = (u: number, i: number) => u * 1000 + i;
export const span = (n: number) => range(0, n);

// 각 조건을 칸의 수로 다시 읽는 검산은 해설의 연산을 거꾸로 호출하지 않는다.
export type Task = {
  branch: string;
  prompt: string;
  given: number[];
  solve: (...values: number[]) => {
    steps: string[];
    value: number;
    errors: number[];
  };
  verify: (...read: number[]) => number[];
  pair?: boolean;
};
type Options = {
  key: string;
  title: string;
  difficulty: "기본" | "응용" | "심화하";
  concept: number;
  plan: string;
  why: string;
};
export function partitionSpec(meta: Options, items: Task[]) {
  const identity = (i: number) =>
    meta.key + ":" + items[i].branch + ":" + ratio(...items[i].given);
  const error = (i: number) => {
    const { solve, given } = items[i];
    const { value, errors } = solve(...given);
    if (!Number.isInteger(value) || value < 1 || given.includes(value))
      return "발문의 수와 답";
    return errors.includes(value) ? "잘못 센 답이 같다" : false;
  };
  return spec<[number]>({
    ...meta,
    format: "단답형",
    ability: "reasoning",
    concepts: [meta.concept],
    pre: ["h2-02-04-c2", "h2-02-05-c3"],
    prompt: items.map((item) => item.prompt),
    args: [],
    more: {
      domain: "발문에 쓰인 각 칸의 원소 수는 100 이하의 정수",
      when: "각 칸에 놓을 수가 있고, 겹침이나 방향을 틀린 답이 바른 답과 다르다.",
      branch: items.map((it) => it.branch).join(" / "),
      load: "두 자리 수의 합과 차 또는 자연수의 비",
      count: items.length,
      each: () => items.map((_, i): [number] => [i]),
      test: error,
      twin: identity,
      same: (i) => [identity(i)],
      audit: error,
    },
    make(i) {
      const item = items[i],
        { value, steps } = item.solve(...item.given);
      return {
        branch: item.branch,
        slots: item.given,
        form: i,
        answer: item.pair
          ? pair(Math.floor(value / 1000), value % 1000)
          : `$${value}$`,
        steps,
      };
    },
    check(slots, form) {
      const args = slots.map(int);
      need(args.every((x) => x > 0 && x <= 100));
      const item = items[form],
        result = only([...new Set(item.verify(...args))]);
      return res(
        item.pair ? pair(Math.trunc(result / 1000), result % 1000) : result,
      );
    },
  });
}
