import { only, requireCondition } from "../foundations/shared";
import { proof, range } from "../lessons/shared";
import { add, f, list, mixed, n, pieces, sub, tex } from "./format";

// The caller supplies values freshly read from the visible question. These
// checks do not load the editions, their model solutions or their rubric rows.
export function verifyPrinted(key: string, values: readonly number[]) {
  const [a, b, c, d, e, g, h, j, k] = values;
  switch (key) {
    case "shared-panel-standard": {
      const same = [c, d].reduce((sum, count) => sum + count, 0);
      const length = a * same + b * e;
      return proof(
        `${f(same, 12)}, ${n(length)} cm`,
        add(c, d, 12),
        n(tex`${same}\times${a}=${a * same}`),
        n(`${a * same}+${b * e}=${length}`),
      );
    }
    case "transfer-invariant": {
      const after = [a - c, b + c];
      requireCondition(after[0] >= 0 && after[0] !== after[1]);
      const total = after[0] + after[1];
      const name = after[0] > after[1] ? "가" : "나";
      return proof(
        `합은 ${f(total, 12)}로 그대로, ${name} 접시 ${f(Math.max(...after), 12)}`,
        add(a, b, 12),
        add(b, c, 12),
        n(`${after[0]}+${after[1]}=${total}`),
      );
    }
    case "first-full-signal": {
      const records = [a, b, c].map((_, index) =>
        values.slice(0, index + 1).reduce((sum, amount) => sum + amount, 0),
      );
      const first = records.findIndex((amount) => amount >= 12) + 1;
      requireCondition(first > 1);
      const extra = f(records[2] - 12, 12);
      return proof(
        `${n(first)}번째, ${extra} L`,
        add(a, b, 12),
        first === 2 ? "두 번째에 처음" : add(a + b, c, 12),
        extra,
      );
    }
    case "shortcut-with-leg-limit": {
      const routes = [
        [a, b],
        [c, d],
        [e, g],
      ].map(([x, y], index) => ({
        name: ["가", "나", "다"][index],
        x,
        y,
        longest: Math.max(x, y),
        sum: x + y,
      }));
      const allowed = routes.filter((route) => route.longest <= h);
      const excluded = only(routes.filter((route) => route.longest > h));
      const best = only(
        allowed.filter((route) =>
          allowed.every((other) => other.sum >= route.sum),
        ),
      );
      const length = mixed(best.sum, 12);
      return proof(
        `${best.name} 쉼터, ${length} km`,
        f(excluded.longest, 12),
        add(best.x, best.y, 12),
        length,
      );
    }
    case "least-waste-two-packets": {
      const first = [a, b, c];
      const pairs = first.flatMap((x) =>
        [d, e, g].map((y) => ({ x, y, excess: x + y - 12 })),
      );
      const viable = pairs.filter(({ excess }) => excess >= 0);
      const best = only(
        viable.filter(({ excess }) =>
          viable.every((row) => excess <= row.excess),
        ),
      );
      const rowTotals = first.flatMap((x) => {
        const available = viable.filter((row) => row.x === x);
        return available.length
          ? [12 + Math.min(...available.map((row) => row.excess))]
          : [];
      });
      const extra = best.excess === 0 ? n(0) : f(best.excess, 12);
      return proof(
        `(${f(best.x, 12)}, ${f(best.y, 12)}) L, ${extra} L`,
        list(first.map((x) => 12 - x)),
        list(rowTotals),
        extra,
      );
    }
    case "switches-with-equal-totals": {
      const totals = new Map<number, number>();
      for (const x of [a, b])
        for (const y of [c, d])
          for (const z of [e, g]) {
            const sum = x + y + z;
            if (h <= sum && sum <= j)
              totals.set(sum, (totals.get(sum) ?? 0) + 1);
          }
      const answers = [...totals].sort(([x], [y]) => x - y);
      requireCondition(answers.length > 0);
      return proof(
        answers
          .map(([sum, count]) => `${f(sum, 12)} L ${n(count)}가지`)
          .join(", "),
        list([b - a, d - c, g - e]),
        n(8),
        f(answers[0][0], 12),
      );
    }
    case "equal-deductions-preserve-gap": {
      const silver = f(a - c, 20),
        gold = f(b - c, 20),
        gap = f(Math.abs(a - b), 20);
      requireCondition(a !== b && a >= c && b >= c);
      return proof(
        `은색 ${silver} m, 금색 ${gold} m, ${a > b ? "은색" : "금색"} 끈이 ${gap} m 더 긺`,
        sub(a, c, 20),
        sub(b, c, 20),
        sub(Math.max(a, b), Math.min(a, b), 20),
      );
    }
    case "usable-space-after-margins": {
      const fit = [d, e, g].filter((width) => width + b + c <= a);
      requireCondition(fit.length > 0);
      const width = Math.max(...fit);
      const remaining = a - (b + c + width);
      const rest = remaining === 0 ? n(0) : f(remaining, 20);
      return proof(
        `${f(width, 20)} m, ${rest} m`,
        sub(a - b, c, 20),
        f(width, 20),
        rest,
      );
    }
    case "unlogged-refill": {
      const used = b - (c - a);
      const other = d - e;
      requireCondition(used !== other && Math.min(used, other) > 0);
      const diff = f(Math.abs(used - other), 20);
      return proof(
        `가 날 ${f(used, 20)} L, 나 날 ${f(other, 20)} L, ${used > other ? "가" : "나"} 날에 ${diff} L 더 사용`,
        add(a, b, 20),
        sub(a + b, c, 20),
        sub(Math.max(used, other), Math.min(used, other), 20),
      );
    }
    case "recorded-gauge-interval": {
      const step = only(range(1, 19).filter((gap) => c + gap * b === a));
      const end = a - (b + d) * step;
      requireCondition(end > 0);
      return proof(
        `한 칸 ${f(step, 20)} L, 마지막 표식 ${f(end, 20)} L`,
        sub(a, c, 20),
        f(step, 20),
        sub(c, d * step, 20),
      );
    }
    case "start-marks-around-defect": {
      const starts = range(0, a).filter(
        (start) => start + d <= a && (start + d <= b || start >= c),
      );
      const left = starts.filter((start) => start < b);
      const right = starts.filter((start) => start >= c);
      requireCondition(right.length > 0);
      const leftText =
        left.length === 0
          ? "왼쪽에는 없음"
          : left.length === 1
            ? "왼쪽 끝"
            : `왼쪽 끝부터 ${f(left[left.length - 1], 20)} m까지`;
      const end = right[right.length - 1];
      const rightText =
        right.length === 1
          ? `${f(c, 20)} m 눈금 하나`
          : `${f(c, 20)} m부터 ${f(end, 20)} m까지`;
      return proof(
        `${leftText}, ${rightText}, 모두 ${n(starts.length)}가지`,
        n(left.length),
        sub(a, d, 20),
        n(`${left.length}+${right.length}=${starts.length}`),
      );
    }
    case "hidden-overlap-from-uncovered": {
      const firstCells = new Set(range(a, b - 1));
      const start = only(
        range(a + 1, b - 1).filter(
          (mark) =>
            mark + c > b &&
            new Set([...firstCells, ...range(mark, mark + c - 1)]).size === d,
        ),
      );
      const finish = start + c;
      return proof(
        `왼쪽 ${f(start, 20)} m, 오른쪽 ${f(finish, 20)} m`,
        sub(d, b - a, 20),
        sub(c, finish - b, 20),
        sub(b, b - start, 20),
      );
    }
    case "container-overflow-or-room": {
      const capacity = a * 10 + b,
        total = (c + e) * 10 + (d + g);
      const diff = total - capacity;
      const show = mixed(total, 10);
      const result =
        diff === 0
          ? "딱 맞음"
          : `${diff > 0 ? "넘친 양" : "남은 공간"} ${mixed(Math.abs(diff), 10)} L`;
      return proof(
        `합 ${show} L, ${result}`,
        show,
        n(`${total}${diff === 0 ? "=" : diff > 0 ? ">" : "<"}${capacity}`),
        diff === 0
          ? n(0)
          : n(
              `${Math.max(total, capacity)}-${Math.min(total, capacity)}=${Math.abs(diff)}`,
            ),
      );
    }
    case "whole-roll-share": {
      const total = (a + c) * 10 + b + d;
      const each = range(0, total)
        .filter((count) => 10 * count * e <= total)
        .at(-1)!;
      const leftover = mixed(total - each * e * 10, 10);
      return proof(
        `모둠마다 ${n(each)}개, 남은 끈 ${leftover}개 분량`,
        mixed(total, 10),
        n(each),
        leftover,
      );
    }
    case "whole-only-vs-exact-estimate": {
      const estimateA = a + c,
        estimateB = e + h;
      const actualA = 10 * estimateA + b + d,
        actualB = 10 * estimateB + g + j;
      const estimate =
        estimateA === estimateB ? "같음" : estimateA > estimateB ? "가" : "나";
      const actual = actualA > actualB ? "가" : "나";
      const diff = mixed(Math.abs(actualA - actualB), 10);
      requireCondition(actualA !== actualB);
      return proof(
        `표는 ${estimate}, 실제는 ${actual}가 ${diff} L 더 사용`,
        n(`${a}+${c}=${estimateA}`),
        mixed(actualA, 10),
        diff,
      );
    }
    case "pooling-separate-leftovers": {
      const x = 10 * (a + c) + b + d,
        y = 10 * (e + h) + g + j;
      const filledA = Math.floor(x / 10),
        filledB = Math.floor(y / 10);
      const total = x + y;
      const rest = mixed(total % 10, 10);
      return proof(
        `가 ${n(filledA)}병, 나 ${n(filledB)}병, 새로 ${n(Math.floor(total / 10) - filledA - filledB)}병, 남은 양 ${rest} L`,
        mixed(x, 10),
        mixed(y, 10),
        rest,
      );
    }
    case "fewest-jugs-exactly": {
      const small = 10 * a + b,
        big = 10 * c + d,
        target = 10 * g + h;
      const fits = range(0, Math.floor(target / small)).flatMap((x) =>
        range(0, e)
          .filter((y) => small * x + big * y === target)
          .map((y) => ({ x, y, count: x + y })),
      );
      const best = only(
        fits.filter(({ count }) => fits.every((row) => row.count >= count)),
      );
      return proof(
        `작은 병 ${n(best.x)}개, 큰 병 ${n(best.y)}개, 모두 ${n(best.count)}개`,
        pieces(g, h, 10),
        n(fits.length),
        n(best.count),
      );
    }
    case "two-fill-limits": {
      const [maxAWhole, maxATop, minBWhole, minBTop, maxBWhole, maxBTop] =
        values.slice(9);
      const left = 10 * a + b,
        right = 10 * c + d;
      const minA = 10 * j + k,
        maxA = 10 * maxAWhole + maxATop,
        minB = 10 * minBWhole + minBTop,
        maxB = 10 * maxBWhole + maxBTop;
      const fills = range(10 * e + g, 10 * e + h);
      const common = fills.filter(
        (fill) =>
          fill >= Math.max(minA - left, minB - right) &&
          fill <= Math.min(maxA - left, maxB - right),
      );
      const text = common.map((value) => mixed(value, 10)).join(", ");
      return proof(
        `${text} L`,
        fills.map((fill) => mixed(left + fill, 10)).join(", "),
        fills.map((fill) => mixed(right + fill, 10)).join(", "),
        text,
      );
    }
    case "sealed-roll-reserve": {
      const left = 10 * a + b - (10 * c + d);
      const sealed = range(0, a)
        .filter((count) => count * 10 <= left)
        .at(-1)!;
      requireCondition(b < d);
      const length = mixed(left, 10);
      return proof(
        `남은 끈 ${length}개 분량, 밀봉 ${n(sealed)}개, 기준 ${sealed >= e ? "충족" : "미충족"}`,
        n(`${b}<${d}`),
        length,
        n(`${a}-${c}-1=${sealed}`),
      );
    }
    case "mirrored-measuring-marks": {
      const blue = 10 * c + d,
        total = 10 * a + b,
        right = 10 * e + g;
      const orange = only(
        range(0, total).filter((mark) => mark + right === total),
      );
      requireCondition(orange !== blue);
      const which = blue < orange ? "파랑" : "주황";
      const distance = mixed(Math.abs(blue - orange), 10);
      return proof(
        `${which} 표시, ${distance} m`,
        mixed(orange, 10),
        which,
        distance,
      );
    }
    case "two-roll-reserve-window": {
      const [maxWhole, maxTop] = values.slice(9);
      const left = 10 * a + b,
        right = 10 * c + d,
        min = 10 * j + k,
        max = 10 * maxWhole + maxTop;
      const all = range(10 * e + g, 10 * e + h);
      const eligible = all.filter(
        (cut) =>
          3 * cut <= left - min && 2 * cut >= right - max && 2 * cut <= right,
      );
      requireCondition(eligible.length > 0);
      const longest = Math.max(...eligible);
      const text = eligible.map((cut) => mixed(cut, 10)).join(", ");
      return proof(
        `가능한 길이 ${text} m, 가장 긴 후보일 때 가 ${mixed(left - 3 * longest, 10)} m, 나 ${mixed(right - 2 * longest, 10)} m 남음`,
        all.map((cut) => n(tex`${left}-${cut}\times3=${left - 3 * cut}`)),
        all.map((cut) => n(tex`${right}-${cut}\times2=${right - 2 * cut}`)),
        mixed(longest, 10),
      );
    }
    case "two-days-both-borrow": {
      const initial = 10 * a + b,
        total = 10 * c + d;
      const from = 10 * g + h,
        to = 10 * j + k;
      const matchingDays = range(from, to)
        .map((middle) => ({ middle, first: initial - middle }))
        .filter(({ first }) => first > 10 * e && first < 10 * (e + 1))
        .reverse();
      const valid = matchingDays
        .map(({ middle, first }) => ({ first, second: total - first, middle }))
        .filter(
          ({ first, second, middle }) =>
            first % 10 > b &&
            second % 10 > middle % 10 &&
            second > 0 &&
            second <= middle,
        );
      const pairs = valid
        .map(
          ({ first, second }) => `(${mixed(first, 10)}, ${mixed(second, 10)})`,
        )
        .join(", ");
      return proof(
        `${pairs} m`,
        list(matchingDays.map(({ first }) => first % 10)),
        list(valid.map(({ first }) => first % 10)),
        pairs,
      );
    }
    default:
      throw new Error("분수 단원 풀이 검산 규칙을 찾을 수 없습니다.");
  }
}
