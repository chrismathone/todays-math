import { lcm } from "@/lib/elementary/math";
import {
  credit,
  div,
  f,
  family,
  gcd,
  m,
  proof,
  range,
  ratio,
  requireCondition,
  simplest,
  solution,
} from "./shared";

const allocations = (a: number, b: number) => `가 ${m(a)}개, 나 ${m(b)}개`;

export const allocationFamilies = [
  family({
    key: "two-minimum-quotas",
    lesson: 5,
    difficulty: "심화하",
    title: "두 모둠의 최소 수량을 만족하는 몫 배정",
    insight:
      "비례배분에서 먼저 가능한 두 몫의 크기를 정한 뒤 어느 모둠에 큰 몫을 주어야 최소 수량을 함께 충족하는지 판단한다.",
    prerequisites: ["e6-2-4-1-c5"],
    prompt:
      "표찰 $@$개를 $@:@$로 비례배분하여 가와 나 모둠에 모두 줍니다. 큰 몫을 어느 모둠에 주어도 됩니다. 가 모둠에는 적어도 $@$개, 나 모둠에는 적어도 $@$개가 필요합니다. 두 조건을 동시에 만족하는 배정 방법을 모두 쓰고, 방법이 없으면 그 이유를 풀이에 쓰시오.",
    editions: [
      [48, 3, 5, 20, 14],
      [63, 2, 5, 15, 31],
      [72, 4, 5, 35, 37],
      [88, 3, 5, 36, 25],
    ],
    explain([t, a, b, minA, minB]) {
      const unit = t / (a + b),
        x = a * unit,
        y = b * unit,
        valid = [
          [x, y],
          [y, x],
        ].filter(([p, q]) => p >= minA && q >= minB);
      const answer = valid.length
        ? valid.map(([p, q]) => allocations(p, q)).join(" 또는 ")
        : "두 조건을 동시에 만족하는 배정은 없다.";
      const fails = (p: number, q: number) =>
        [
          ...(p < minA ? ["가 모둠이 필요한 수보다 적다"] : []),
          ...(q < minB ? ["나 모둠이 필요한 수보다 적다"] : []),
        ].join(", ") || "두 모둠이 필요한 수를 모두 받는다";
      return solution(
        answer,
        credit(
          `비가 ${ratio(a, b)}이므로 모든 표찰을 ${m(a + b)}몫으로 나눈다. 한 몫은 ${div(t, a + b, unit)}개이다.`,
          "두 항을 더해 전체 몫의 수를 정했다.",
          "전체에 각 항을 두 항의 합으로 나눈 분수를 곱해도 된다.",
          "큰 항만으로 전체를 나눔",
        ),
        credit(
          `작은 몫은 ${m(a)}몫인 ${m(x)}개이고 큰 몫은 ${m(b)}몫인 ${m(y)}개이다. 두 수를 더하면 처음 표찰 수가 된다.`,
          "한쪽 몫의 실제 표찰 수를 바르게 구했다.",
          "한 모둠의 몫을 구한 뒤 전체에서 빼 다른 몫을 구해도 된다.",
          "비에 적힌 수를 실제 표찰 수로 답함",
        ),
        credit(
          `가 모둠에 ${m(x)}개, 나 모둠에 ${m(y)}개를 주면 ${fails(x, y)}. 가 모둠에 ${m(y)}개, 나 모둠에 ${m(x)}개를 주면 ${fails(y, x)}. 두 모둠의 최소 수인 ${m(minA)}개와 ${m(minB)}개를 함께 따지면 ${valid.length ? `가능한 배정은 ${answer}이다.` : answer}`,
          "한 가지 배정에서 두 최소 수를 모두 확인했다.",
          "작은 몫을 받을 수 있는 모둠부터 확인한 뒤 다른 모둠에 큰 몫이 충분한지 확인해도 된다.",
          "각각의 모둠에 큰 몫을 준 두 경우를 합쳐 둘 다 충족한다고 함",
        ),
      );
    },
    check([t, a, b, minA, minB]) {
      const possible = range(1, t - 1).filter((x) => x * b === (t - x) * a);
      requireCondition(possible.length === 1 && a < b);
      const x = possible[0],
        y = t - x,
        valid = [
          [x, y],
          [y, x],
        ].filter(([p, q]) => p >= minA && q >= minB);
      requireCondition(valid.length <= 1);
      const answer = valid.length
        ? valid.map(([p, q]) => allocations(p, q)).join(" 또는 ")
        : "두 조건을 동시에 만족하는 배정은 없다.";
      return proof(
        answer,
        [a + b, div(t, a + b, x / a)],
        [x, y],
        [minA, minB, valid.length ? "가능한 배정은" : "배정은 없다."],
      );
    },
  }),
  family({
    key: "mixed-weight-allocation",
    lesson: 5,
    difficulty: "심화하",
    title: "분수와 소수 기록의 비로 나누는 관찰표",
    insight:
      "분수와 소수로 적힌 두 관찰 시간의 비를 자연수의 비로 바꾼 뒤 그 비를 관찰표 전체에 적용한다.",
    prerequisites: ["e6-2-4-2-c1", "e6-2-4-2-c3"],
    prompt:
      "가 모둠은 $\\frac{@}{@}$시간, 나 모둠은 $@$시간 동안 관찰했습니다. 새 관찰표 $@$개를 관찰한 시간의 비로 두 모둠에 비례배분합니다. 두 모둠이 받는 관찰표가 각각 몇 개인지 풀이 과정과 답을 쓰시오.",
    editions: [
      [3, 4, 1.25, 64],
      [2, 5, 0.6, 55],
      [7, 10, 0.5, 96],
      [3, 8, 0.45, 77],
    ],
    explain([a, b, decimal, total]) {
      const common = lcm(b, 100),
        p = (a * common) / b,
        q = (Math.round(decimal * 100) * common) / 100,
        g = gcd(p, q);
      const u = p / g,
        v = q / g,
        part = total / (u + v),
        x = u * part,
        y = v * part;
      return solution(
        allocations(x, y),
        credit(
          `가 모둠과 나 모둠의 시간에 모두 ${m(common)}을 곱하면 자연수의 비 ${ratio(p, q)}가 된다. 두 항을 최대공약수 ${m(g)}로 나누어 간단히 하면 ${ratio(u, v)}이다.`,
          "두 시간을 같은 배로 늘려 자연수의 비로 나타냈다.",
          "소수를 분수로 고친 뒤 통분하여 분자끼리의 비를 줄여도 된다.",
          "분수의 분자와 소수점 아래 숫자를 직접 비교함",
        ),
        credit(
          `시간의 비가 ${ratio(u, v)}이므로 관찰표 전체는 ${m(u + v)}개의 같은 몫으로 본다. 한 몫의 관찰표는 ${div(total, u + v, part)}개이다.`,
          "두 항의 합을 전체 몫의 수로 정했다.",
          `전체에 ${f(u, u + v)}과 ${f(v, u + v)}를 각각 곱해도 된다.`,
          "각 모둠에 전체의 절반을 줌",
        ),
        credit(
          `가 모둠은 ${m(u)}몫인 ${m(x)}개를, 나 모둠은 ${m(v)}몫인 ${m(y)}개를 받는다. 두 수의 합은 ${m(total)}이고 비는 관찰 시간의 비와 같다.`,
          "한 모둠의 관찰표 수를 바르게 구했다.",
          "한 모둠에 준 관찰표 수를 전체에서 빼 다른 모둠의 수를 구해도 된다.",
          "두 모둠에 줄 몫을 서로 바꾸어 답함",
        ),
      );
    },
    check([a, b, decimal, total]) {
      const right = Math.round(decimal * 100) * b,
        left = 100 * a;
      const candidates = range(1, total - 1).filter(
        (x) => x * right === (total - x) * left,
      );
      requireCondition(candidates.length === 1);
      const x = candidates[0],
        y = total - x,
        g = gcd(x, y),
        common = lcm(b, 100);
      return proof(
        allocations(x, y),
        [
          common,
          ratio((a * common) / b, (right * common) / (100 * b)),
          simplest(x, y),
        ],
        [total / g, div(total, total / g, g)],
        [x, y, total],
      );
    },
  }),
];
