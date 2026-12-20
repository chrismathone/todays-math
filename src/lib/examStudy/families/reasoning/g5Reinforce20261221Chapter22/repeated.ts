import { gcd, lcm } from "@/lib/elementary/math";
import {
  bounds,
  comparing,
  family,
  frac,
  m,
  mark,
  mixedForm,
  only,
  proof,
  range,
  raw,
  reduction,
  requireCondition,
  response,
  roundingUp,
  subtracting,
  tex,
  fractionForm,
} from "./shared";

const net = (a: number, b: number, size: number, d: number) =>
  `${a > b ? "가" : "나"}가 ${frac(Math.abs(a - b) * size, d)}킬로그램 더 담음`;
const scoop = (top: number, bottom: number) => `${frac(top, bottom)}리터`;
const rolls = (shared: number, saved: number) =>
  `함께 사면 ${m(shared)}통, ${m(saved)}통 절약`;
const countList = (counts: number[]) =>
  counts.map((n) => `${m(n)}회`).join(", ");

const equalDivision = "e3-1-3-1-c1";
const stripAnswer = (long: number, short: number) =>
  `긴 띠 ${m(long)}장, 짧은 띠 ${m(short)}장`;

export const repeated = [
  family({
    key: "matched-packets",
    lesson: 1,
    difficulty: "심화하",
    title: "짝지어 보낸 곡물 봉투",
    insight:
      "두 수레의 봉투를 하나씩 짝지어 공통 분량을 없앤 뒤, 한 쌍의 차를 반복한 총차를 구한다.",
    prerequisites: [subtracting],
    prompt: tex`곡물 가게에서 가 수레와 나 수레에 각각 $@$봉투를 실었다. 가 수레의 봉투에는 한 봉투에 ${mixedForm}킬로그램씩, 나 수레의 봉투에는 한 봉투에 ${mixedForm}킬로그램씩 들어 있다. 빈 수레와 봉투 무게는 빼고 생각한다. 더 많은 곡물을 실은 수레와 두 수레의 곡물 무게 차를 구하시오. 봉투를 하나씩 짝지으면 무게 차를 어떻게 구할 수 있는지 설명하시오.`,
    editions: [
      [4, 1, 3, 8, 1, 1, 8],
      [5, 1, 1, 6, 1, 4, 6],
      [6, 2, 3, 7, 2, 2, 7],
      [8, 1, 2, 9, 1, 5, 9],
    ],
    explain([n, aw, a, d, bw, b, e]) {
      const left = aw * d + a,
        right = bw * e + b,
        diff = Math.abs(left - right);
      const heavier = left > right ? "가" : "나";
      return response(
        net(left, right, n, d),
        mark(
          `가와 나에서 봉투를 하나씩 고르면 ${m(n)}쌍이 생기고 각 쌍의 차는 같다. 한 봉투의 무게를 가분수로 쓰면 가는 ${m(raw(left, d))}킬로그램, 나는 ${m(raw(right, e))}킬로그램이다.`,
          "두 무게를 같은 분수 단위로 나타냈다.",
          "같은 자연수 부분을 서로 지운 뒤 비교할 수도 있다.",
          "양쪽 봉투를 한꺼번에 한 쌍으로 셌다.",
        ),
        mark(
          `한 쌍에서 ${heavier} 수레 쪽이 ${m(`${raw(Math.max(left, right), d)}-${raw(Math.min(left, right), d)}=${raw(diff, d)}`)}킬로그램 더 무겁다.`,
          "두 수레의 봉투를 한 개씩 비교해 더 무거운 쪽을 밝혔다.",
          "같은 무게만큼을 양쪽에서 덜어 내어 차를 구할 수 있다.",
          "봉투 한 쌍의 무게를 더했다.",
        ),
        mark(
          `더 무거운 쪽은 모든 쌍에서 같으므로 그 차를 ${m(n)}번 더한다. 따라서 ${heavier} 수레에 ${m(tex`${raw(diff, d)}\times${n}=${raw(diff * n, d)}`)}킬로그램, 즉 ${frac(diff * n, d)}킬로그램 더 실었다.`,
          "한 쌍의 차에 봉투 수를 곱했다.",
          "양쪽 무게를 각각 곱해 구한 뒤 빼도 된다.",
          "양쪽을 합한 봉투 수만큼 차를 곱했다.",
        ),
      );
    },
    check([n, aw, a, d, bw, b, e]) {
      requireCondition(d === e && a < d && b < e && aw * d + a !== bw * e + b);
      const x = n * (aw * d + a),
        y = n * (bw * e + b),
        difference = Math.abs(x - y);
      return proof(
        net(x, y, 1, d),
        [n, m(raw(x / n, d)), m(raw(y / n, d))],
        raw(difference / n, d),
        frac(difference, d),
      );
    },
  }),
  family({
    key: "meter-after-flush",
    lesson: 1,
    difficulty: "심화하",
    title: "눈금으로 되찾은 한 번의 물 양",
    insight:
      "시작과 끝 물의 차에서 한 번 버린 물을 빼고, 남은 같은 눈금 수를 시험 횟수로 나누어 반복량을 복원한다.",
    prerequisites: [subtracting, equalDivision],
    prompt: tex`물통에 $@$리터의 물이 있었다. 기계를 처음 씻을 때만 ${fractionForm}리터를 버렸다. 그런 다음 같은 양의 물을 $@$번 새 병에 담았다. 다 담고 나니 물통에 ${fractionForm}리터가 남았다. 병 하나에 담은 물의 양을 구하고, 그 양을 병 수만큼 더하여 맞는지 확인하시오.`,
    editions: [
      [2, 1, 8, 3, 6, 8],
      [2, 2, 7, 4, 8, 7],
      [3, 3, 10, 5, 7, 10],
      [2, 3, 9, 3, 3, 9],
    ],
    explain([start, waste, d, count, rest, e]) {
      const spent = start * d - rest,
        poured = spent - waste,
        each = poured / count;
      return response(
        scoop(each, d),
        mark(
          `물통에서 줄어든 물에는 씻을 때 버린 양도 들어 있다. 처음 물은 ${m(raw(start * d, d))}리터이므로 ${m(`${raw(start * d, d)}-${raw(rest, e)}=${raw(spent, d)}`)}리터가 줄었다.`,
          "처음 물을 남은 물과 같은 분모로 고쳤다.",
          "그림으로 처음 물과 남은 물의 차를 표시해도 된다.",
          "줄어든 물을 전부 병에 담은 양으로 보았다.",
        ),
        mark(
          `씻을 때 버린 물을 빼면 병에 담은 물은 ${m(`${raw(spent, d)}-${raw(waste, d)}=${raw(poured, d)}`)}리터이다. ${m(raw(1, d))}리터짜리 눈금 ${m(poured)}칸을 똑같이 나누면 병마다 ${m(tex`${poured}\div${count}=${each}`)}칸씩 들어간다.`,
          "씻을 때 버린 물을 제외했다.",
          "물의 양 대신 눈금 수로 처음부터 계산해도 된다.",
          "버린 물도 모든 병에 똑같이 담았다고 생각했다.",
        ),
        mark(
          `병 하나에는 ${scoop(each, d)}씩 담았다. 이를 확인하면 ${m(tex`${raw(each, d)}\times${count}=${raw(poured, d)}`)}리터이고, 버린 물과 남은 물을 더하면 ${m(tex`${raw(poured, d)}+${raw(waste, d)}+${raw(rest, e)}=${start}`)}리터로 처음과 같다.`,
          "병 하나의 양에 병 수를 곱해 확인했다.",
          "병에 든 물과 씻은 물을 처음 물에서 차례로 빼서 확인해도 된다.",
          "병 수를 곱할 때 분모에도 병 수를 곱했다.",
        ),
      );
    },
    check([start, waste, d, count, rest, e]) {
      requireCondition(d === e);
      const each = only(
        range(1, start * d).filter(
          (p) => p * count + waste + rest === start * d,
        ),
      );
      const all = each * count;
      return proof(
        scoop(each, d),
        raw(all + waste, d),
        m(tex`${all}\div${count}=${each}`),
        [raw(all, d), `=${start}$`],
      );
    },
  }),
  family({
    key: "long-strip-upgrades",
    lesson: 1,
    difficulty: "심화중",
    title: "전체 길이가 맞도록 바꾼 띠",
    insight:
      "모든 띠를 짧다고 둔 기준 합부터 만들고, 실제 합과의 차를 한 장 교체량으로 나누어 구성과 유일성을 밝힌다.",
    prerequisites: [subtracting, equalDivision],
    prompt: tex`작업대에 짧은 띠와 긴 띠를 합해 $@$장 놓았다. 짧은 띠 한 장은 ${fractionForm}미터이고 긴 띠 한 장은 ${fractionForm}미터이다. 띠를 겹치지 않게 끝끼리 이어 놓은 전체 길이는 ${fractionForm}미터이다. 긴 띠와 짧은 띠가 각각 몇 장인지 구하고, 띠 한 장씩을 바꿀 때 전체 길이의 변화를 이용해 설명하시오.`,
    editions: [
      [7, 2, 5, 4, 5, 20, 5],
      [8, 1, 6, 5, 6, 28, 6],
      [9, 3, 8, 6, 8, 39, 8],
      [10, 2, 9, 5, 9, 38, 9],
    ],
    explain([count, a, d, b, e, target, f]) {
      const base = a * count,
        extra = target - base,
        jump = b - a,
        long = extra / jump;
      return response(
        stripAnswer(long, count - long),
        mark(
          `모두 짧은 띠라면 전체 길이는 ${m(tex`${raw(a, d)}\times${count}=${raw(base, d)}`)}미터이다. 이때가 가장 짧고, 실제 띠는 이보다 ${m(`${raw(target, f)}-${raw(base, d)}=${raw(extra, d)}`)}미터 더 길다.`,
          "모두 짧은 띠일 때의 길이를 구했다.",
          "모두 긴 띠라고 두고 줄어든 길이로 풀이해도 된다.",
          "짧은 띠 하나와 긴 띠 하나만 더한 뒤 비교했다.",
        ),
        mark(
          `짧은 띠 한 장을 긴 띠 한 장으로 바꿀 때마다 ${m(`${raw(b, e)}-${raw(a, d)}=${raw(jump, d)}`)}미터 늘어난다. 한 장을 바꿀 때 ${m(raw(1, d))}미터짜리 조각 ${m(jump)}개가 늘어나므로 ${m(tex`${extra}\div${jump}=${long}`)}장을 긴 띠로 바꿔야 한다.`,
          "한 장을 바꿀 때 늘어나는 길이를 구했다.",
          "짧은 띠를 한 장씩 바꾸어 합을 적어도 된다.",
          "긴 띠의 길이 전체를 늘어난 길이로 셌다.",
        ),
        mark(
          `긴 띠는 ${m(long)}장이고 짧은 띠는 ${m(`${count}-${long}=${count - long}`)}장이다. 두 종류의 길이를 따로 곱해 더하면 ${m(tex`${raw(b, e)}\times${long}+${raw(a, d)}\times${count - long}=${raw(target, f)}`)}미터이다. 한 장씩 바꿀 때 길이가 일정하게 늘어나므로 이 합을 이루는 다른 장수는 없다.`,
          "짧은 띠 장수를 구하고 두 장수가 모두 가능한지 확인했다.",
          "바꿀 장수를 하나 늘리거나 줄일 때의 차를 보여도 된다.",
          "긴 띠와 짧은 띠의 장수가 전체 장수인지 확인하지 않았다.",
        ),
      );
    },
    check([count, a, d, b, e, target, f]) {
      requireCondition(d === e && d === f && b > a);
      const z = only(
        range(0, count).filter((n) => a * (count - n) + b * n === target),
      );
      return proof(
        stripAnswer(z, count - z),
        raw(target - a * count, d),
        m(tex`${target - a * count}\div${b - a}=${z}`),
        m(`${count}-${z}=${count - z}`),
      );
    },
  }),
  family({
    key: "separate-or-pooled-tins",
    lesson: 1,
    difficulty: "심화중",
    title: "두 반이 물감 통을 함께 사는 날",
    insight:
      "반별 곱을 구한 뒤 각각의 정수 올림과 전체를 합한 뒤의 올림을 비교해 마지막 통을 함께 쓸 수 있는지 판단한다.",
    prerequisites: [roundingUp, comparing],
    prompt: tex`가 반은 판 $@$장, 나 반은 판 $@$장을 칠한다. 판 한 장마다 ${fractionForm}리터를 쓴다. 물감은 한 통에 $1$리터씩 팔며 통을 나누어 살 수 없다. 반마다 필요한 최소 통 수만 따로 사는 대신 두 반이 필요한 물감을 함께 사서 나눌 수 있다. 함께 살 때 최소 몇 통이 필요하며, 따로 살 때보다 몇 통 아끼는지 구하시오.`,
    editions: [
      [3, 5, 2, 7],
      [5, 5, 2, 9],
      [3, 6, 2, 5],
      [5, 10, 3, 8],
    ],
    explain([a, b, p, d]) {
      const x = a * p,
        y = b * p,
        both = x + y,
        first = Math.ceil(x / d),
        second = Math.ceil(y / d),
        shared = Math.ceil(both / d);
      return response(
        rolls(shared, first + second - shared),
        mark(
          `한 장에 쓰는 물감에 장수를 곱한다. 가 반은 ${m(tex`${raw(p, d)}\times${a}=${raw(x, d)}`)}리터, 나 반은 ${m(tex`${raw(p, d)}\times${b}=${raw(y, d)}`)}리터가 필요하다.`,
          "한 반의 필요량을 바르게 계산했다.",
          "한 장의 양을 각 반의 장수만큼 더해도 된다.",
          "통 수를 올림한 다음에 판의 장수를 곱했다.",
        ),
        mark(
          `가 반에 ${m(first - 1)}통, 나 반에 ${m(second - 1)}통을 주면 각각 필요한 양에 못 미친다. 따로 사면 가 반 ${m(first)}통과 나 반 ${m(second)}통이 필요하므로 ${m(`${first}+${second}=${first + second}`)}통을 사야 한다.`,
          "반마다 모자라지 않게 올림해야 함을 밝혔다.",
          "각 반의 필요량이 어느 두 자연수 사이인지 따져도 된다.",
          "한 반의 필요량을 버림했다.",
        ),
        mark(
          `함께 사면 ${m(`${raw(x, d)}+${raw(y, d)}=${raw(both, d)}`)}리터가 필요하다. ${m(shared - 1)}통으로는 모자라고 ${m(shared)}통이면 충분하므로, 따로 살 때보다 ${m(`${first + second}-${shared}=${first + second - shared}`)}통을 아낀다.`,
          "두 반의 물감 양을 먼저 합한 후 최소 통 수를 구했다.",
          "남는 물감을 한 통에 함께 담을 수 있는지 비교해도 된다.",
          "반마다 구한 통 수를 더하는 것으로 함께 살 때의 통 수를 정했다.",
        ),
      );
    },
    check([a, b, p, d]) {
      const buy = (panels: number) =>
        range(0, panels).find((t) => t * d >= panels * p) ?? 0;
      const x = buy(a),
        y = buy(b),
        both = buy(a + b);
      requireCondition(
        (a * p) % d !== 0 && (b * p) % d !== 0 && ((a + b) * p) % d !== 0,
      );
      return proof(
        rolls(both, x + y - both),
        [raw(a * p, d), raw(b * p, d)],
        m(`${x}+${y}=${x + y}`),
        m(`${x + y}-${both}=${x + y - both}`),
      );
    },
  }),
  family({
    key: "two-dispenser-windows",
    lesson: 1,
    difficulty: "심화상",
    title: "가려진 두 계량기의 작동 횟수",
    insight:
      "두 장치의 허용 투입량을 각각 자연수 횟수 범위로 되돌린 뒤 교집합을 구하고, 양쪽의 열린 경계가 빼는 후보를 밝힌다.",
    prerequisites: [bounds, comparing],
    prompt: tex`가 장치는 한 번에 ${fractionForm}리터씩, 나 장치는 한 번에 ${fractionForm}리터씩 물을 내보낸다. 두 장치는 같은 양의 물을 내보낼 필요는 없지만 반드시 같은 횟수로 작동한다. 가 장치에서 내보낸 양은 ${fractionForm}리터 이상 ${fractionForm}리터 미만이다. 나 장치에서 내보낸 양은 ${fractionForm}리터 초과 ${fractionForm}리터 이하이다. 두 조건을 함께 만족하는 작동 횟수를 모두 쓰고 빠진 횟수가 없는 까닭을 설명하시오.`,
    editions: [
      [2, 5, 3, 5, 6, 5, 14, 5, 9, 5, 24, 5],
      [3, 8, 5, 8, 12, 8, 27, 8, 25, 8, 50, 8],
      [2, 7, 3, 7, 10, 7, 20, 7, 18, 7, 33, 7],
      [3, 7, 4, 7, 18, 7, 36, 7, 32, 7, 52, 7],
    ],
    explain([a, d, b, e, lo, ld, hi, hd, c, cd, k, kd]) {
      const minA = Math.ceil(lo / a),
        maxA = Math.ceil(hi / a) - 1,
        minB = Math.floor(c / b) + 1,
        maxB = Math.floor(k / b);
      const valid = range(Math.max(minA, minB), Math.min(maxA, maxB));
      return response(
        countList(valid),
        mark(
          `가 장치는 한 번에 ${m(raw(1, d))}리터짜리 ${m(a)}칸만큼 물을 내보낸다. 따라서 ${m(minA)}회에는 ${m(raw(a * minA, d))}리터, 바로 앞의 ${m(minA - 1)}회에는 ${m(raw(a * (minA - 1), d))}리터로, ${m(raw(lo, ld))}리터 이상인 처음 횟수는 ${m(minA)}회이다. ${m(maxA + 1)}회에는 ${m(raw(a * (maxA + 1), d))}리터가 되어 ${m(raw(hi, hd))}리터 미만이 아니고, ${m(maxA)}회에는 ${m(raw(a * maxA, d))}리터로 미만이다. 가는 ${m(minA)}회부터 ${m(maxA)}회까지 가능하다.`,
          "가의 두 경계 중 한 경계에 맞는 횟수를 구했다.",
          "가 장치의 양을 작은 횟수부터 적어도 된다.",
          "가 장치에서 위쪽 기준과 같아도 된다고 했다.",
        ),
        mark(
          `나 장치에서는 ${m(minB - 1)}회가 ${m(raw(b * (minB - 1), e))}리터, ${m(minB)}회가 ${m(raw(b * minB, e))}리터이다. 처음으로 ${m(raw(c, cd))}리터를 초과하는 것은 ${m(minB)}회이다. ${m(maxB)}회에 ${m(raw(b * maxB, e))}리터, ${m(maxB + 1)}회에 ${m(raw(b * (maxB + 1), e))}리터이므로 ${m(raw(k, kd))}리터 이하인 마지막 횟수는 ${m(maxB)}회이다. 나는 ${m(minB)}회부터 ${m(maxB)}회까지 가능하다.`,
          "나의 두 경계 중 한 경계에 맞는 횟수를 구했다.",
          "나 장치의 양을 큰 쪽부터 역으로 비교해도 된다.",
          "나 장치에서 아래쪽 기준과 같아도 된다고 했다.",
        ),
        mark(
          `횟수가 늘 때마다 각 장치의 물 양은 한 번분씩 늘어난다. 두 범위에 동시에 있는 ${countList(valid)}에만 두 조건이 모두 맞는다. 두 범위 중 하나에서라도 벗어난 횟수는 답에 넣을 수 없다.`,
          "두 범위를 함께 적용해 가능한 횟수를 일부 구했다.",
          "같은 횟수 줄에 두 장치의 결과를 나란히 놓고 걸러도 된다.",
          "두 범위 중 어느 한쪽에만 든 횟수도 답에 넣었다.",
        ),
      );
    },
    check([a, d, b, e, lo, ld, hi, hd, c, cd, k, kd]) {
      const trials = range(1, Math.max(hi * d, k * e));
      const aOk = trials.filter(
        (n) => a * n * ld >= lo * d && a * n * hd < hi * d,
      );
      const bOk = trials.filter(
        (n) => b * n * cd > c * e && b * n * kd <= k * e,
      );
      const common = aOk.filter((n) => bOk.includes(n));
      requireCondition(
        common.length >= 2 &&
          common.length < aOk.length &&
          common.length < bOk.length,
      );
      return proof(
        countList(common),
        [aOk[0], aOk.at(-1)!],
        [bOk[0], bOk.at(-1)!],
        countList(common),
      );
    },
  }),
  family({
    key: "whole-liters-together",
    lesson: 1,
    difficulty: "심화상",
    title: "두 물탱크가 함께 정수 눈금에 닿는 횟수",
    insight:
      "각 분수의 기약분모가 요구하는 횟수의 배수를 구한 뒤 공배수와 시험 횟수 범위를 함께 적용한다.",
    prerequisites: ["e5-1-2-5-c3", "e5-1-2-6-c1", reduction, bounds],
    prompt: tex`서로 다른 두 물탱크를 동시에 채운다. 매회 가 물탱크에는 ${fractionForm}리터, 나 물탱크에는 ${fractionForm}리터를 붓는다. 두 탱크는 모두 비어 있는 상태에서 시작한다. 주어진 작동 횟수 범위는 $@$회 이상 $@$회 이하이다. 두 탱크의 물 양이 모두 자연수 리터가 되는 작동 횟수를 모두 쓰고, 왜 그 횟수들뿐인지 설명하시오.`,
    editions: [
      [2, 6, 2, 8, 8, 36],
      [2, 10, 2, 12, 9, 67],
      [3, 12, 3, 18, 15, 52],
      [2, 14, 2, 8, 20, 60],
    ],
    explain([a, d, b, e, from, to]) {
      const da = d / gcd(a, d),
        db = e / gcd(b, e),
        period = lcm(da, db);
      const hits = range(Math.ceil(from / period), Math.floor(to / period)).map(
        (n) => n * period,
      );
      return response(
        countList(hits),
        mark(
          `가 물탱크의 한 번분은 ${m(`${raw(a, d)}=${raw(a / gcd(a, d), da)}`)}리터이다. 기약분수의 분자와 분모에는 공약수가 없으므로 횟수가 분모 ${m(da)}의 배수일 때에만 곱이 자연수이다.`,
          "가의 한 번분을 기약분수로 나타냈다.",
          "가 물탱크가 자연수 리터가 되는 처음 몇 횟수를 찾아 규칙을 설명해도 된다.",
          "약분하기 전 분모의 배수만 된다고 했다.",
        ),
        mark(
          `나 물탱크의 한 번분은 ${m(`${raw(b, e)}=${raw(b / gcd(b, e), db)}`)}리터이다. 따라서 나의 조건은 ${m(db)}의 배수이다. ${m(da)}의 배수를 작은 것부터 적으면 ${range(
            1,
            period / da,
          )
            .map((n) => m(da * n))
            .join(
              ", ",
            )}이고, 그중 ${m(db)}의 배수와 처음 겹치는 수가 ${m(period)}이다. 두 탱크에 공통으로 가능한 횟수는 이 최소공배수의 배수이다.`,
          "나의 탱크 조건을 배수로 나타냈다.",
          "한 탱크의 배수를 먼저 적고 다른 탱크의 배수만 남겨도 된다.",
          "두 분모를 더해 두 조건이 만나는 횟수를 구했다.",
        ),
        mark(
          `${m(period)}의 배수 가운데 ${m(from)}회 이상 ${m(to)}회 이하인 것은 ${countList(hits)}뿐이다. 이보다 바로 작은 배수는 ${m(hits[0] - period)}이고 바로 큰 배수는 ${m(hits.at(-1)! + period)}이므로 주어진 범위를 벗어난다.`,
          "공배수를 찾고 그중 범위에 드는 횟수를 일부 가렸다.",
          "범위의 수를 직접 대입하여 두 탱크를 각각 확인해도 된다.",
          "범위를 벗어난 공배수도 그대로 답에 포함했다.",
        ),
      );
    },
    check([a, d, b, e, from, to]) {
      const aa = range(1, to).filter((n) => (a * n) % d === 0),
        bb = range(1, to).filter((n) => (b * n) % e === 0);
      const hits = aa.filter((n) => n >= from && bb.includes(n));
      requireCondition(hits.length >= 2 && aa[0] !== bb[0]);
      return proof(
        countList(hits),
        [raw(a, d), aa[0]],
        [bb[0], aa.find((n) => bb.includes(n))!],
        countList(hits),
      );
    },
  }),
];
