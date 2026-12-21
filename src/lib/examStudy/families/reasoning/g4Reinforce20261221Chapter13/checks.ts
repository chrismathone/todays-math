import { requireCondition, only } from "../foundations/shared";
import { proof, range } from "../lessons/shared";

type Givens = readonly number[];
type Check = (givens: Givens) => ReturnType<typeof proof>;
const m = (n: number) => "$" + n + "$";
const pair = (a: number, b: number) => "$(" + a + "," + b + ")$";
const multiply = (a: number, b: number) =>
  "$" + a + "\\times" + b + "=" + a * b + "$";
const plus = (a: number, b: number) => "$" + a + "+" + b + "=" + (a + b) + "$";
const minus = (a: number, b: number) => "$" + a + "-" + b + "=" + (a - b) + "$";
const divide = (a: number, b: number) =>
  "$" + a + "\\div" + b + "=" + a / b + "$";

function pack(n: number, d: number) {
  const q = Math.trunc(n / d);
  return { q, r: n - q * d };
}

function nearest(n: number, unit: number) {
  const bottom = n - (n % unit);
  return (n - bottom) * 2 < unit ? bottom : bottom + unit;
}

const estimate = (stock: number, size: number) =>
  pack(nearest(stock, 100), nearest(size, 10)).q;

// These checks consume the numbers from the printed question. The displayed
// explanations and finite case table are never used to obtain their answers.
export const checks: Readonly<Record<string, Check>> = {
  "paired-crates": ([a, b, count, left]) => {
    const transported = a * count + b * count;
    return proof(
      m(transported + left) + "장",
      plus(a, b),
      m(count / 10),
      plus(transported, left),
    );
  },
  "sealed-permit": ([per, count, stock]) => {
    const needed = Array(count)
      .fill(per)
      .reduce((a, b) => a + b, 0);
    const marks = pack(needed - stock, 10);
    const runs = marks.q + Number(marks.r > 0);
    return proof(
      m(runs) + "번",
      m(count / 10),
      minus(needed, stock),
      multiply(runs, 10),
    );
  },
  "reused-tens": ([old, total, next, spoiled]) => {
    const pages = total / old;
    return proof(
      m(pages * next + spoiled) + "장",
      m(old / 10),
      multiply(pages * 10, next / 10),
      plus(pages * next, spoiled),
    );
  },
  "packed-used": ([count, difference, used, left]) => {
    const originalB = count * left + used;
    const diff = count * difference;
    const total = originalB * 2 - diff;
    return proof(
      "더 받은 수 " + m(diff) + "장, 처음 전체 " + m(total) + "장",
      plus(left, used / count),
      m(diff),
      m(total),
    );
  },
  "minimum-mixed-pallets": ([small, big, count, need]) => {
    const eligible = range(1, count - 1).map((k) => ({
      k,
      available: (count - k) * small * 10 + k * big * 10,
    }));
    const excess = Math.min(
      ...eligible
        .filter((p) => p.available >= need)
        .map((p) => p.available - need),
    );
    const picked = only(eligible.filter((p) => p.available === need + excess));
    return proof(
      "큰 상자 " + m(picked.k * 10) + "개, 남는 종이 " + m(excess) + "장",
      minus(big, small),
      m(picked.available),
      minus(picked.available, need),
    );
  },
  "tail-and-range": ([per, first, last, min, max, digit]) => {
    const stock =
      only(
        range(Math.ceil(min / per), Math.floor(max / per)).filter(
          (k) =>
            k % 10 === 0 &&
            first <= k &&
            k <= last &&
            Math.trunc((k * per) / 100) % 10 === digit,
        ),
      ) * per;
    return proof(
      m(stock / per) + "롤, " + m(stock) + "장",
      m(stock),
      m(digit),
      m(stock),
    );
  },
  "withheld-units": ([per, booked, sold]) =>
    proof(
      m(per * sold) + "장",
      multiply(per, booked),
      multiply(per, booked - sold),
      minus(per * booked, per * (booked - sold)),
    ),
  "paired-labels": ([white, black, times]) => {
    const w = times * white;
    const b = times * black;
    const low = Math.min(white, black);
    return proof(
      m(Math.min(w, b)) +
        "봉투, " +
        (w > b ? "흰" : "검은") +
        " 라벨 " +
        m(Math.abs(w - b)) +
        "장",
      m(low),
      m(Math.min(w, b)),
      m(Math.abs(w - b)),
    );
  },
  "estimate-label": ([per, a, b, c, total]) => {
    const price = nearest(per, 100);
    const count = only(
      [a, b, c].filter((n) => price * nearest(n, 10) === total),
    );
    return proof(
      "실제 " +
        m(count) +
        "상자, 어림에 쓴 수 " +
        m(price) +
        ", " +
        m(nearest(count, 10)),
      m(price),
      multiply(price, nearest(count, 10)),
      m(count),
    );
  },
  "tied-shelf": ([a, b, c, d]) => {
    const first = a * b;
    const next = c * d;
    return proof(
      (first > next ? "가" : "나") +
        " 선반에 " +
        m(Math.abs(first - next)) +
        "개 더 있다.",
      multiply(nearest(a, 100), nearest(b, 10)),
      multiply(c, d),
      minus(Math.max(first, next), Math.min(first, next)),
    );
  },
  "opposite-error-parts": ([a, b]) => {
    const rounded = nearest(a, 100) * nearest(b, 10);
    const difference = rounded - a * b;
    return proof(
      "어림값 " +
        m(rounded) +
        "장, 실제보다 " +
        m(Math.abs(difference)) +
        "장 " +
        (difference > 0 ? "크다" : "작다") +
        ".",
      minus(nearest(a, 100), a),
      minus(b, nearest(b, 10)),
      multiply(nearest(a, 100), nearest(b, 10)),
    );
  },
  "mixed-line-rounding": ([a, b, count]) => {
    const actual = count * a + count * b;
    const first = (nearest(a, 100) + nearest(b, 100)) * count;
    const second = nearest(a + b, 100) * count;
    const closer = Math.abs(first - actual) - Math.abs(second - actual);
    return proof(
      "나의 어림이 " + m(closer) + "개만큼 더 가깝다.",
      plus(a, b),
      m(Math.abs(second - actual) / count),
      multiply(closer / count, count),
    );
  },
  "double-round-catalog": ([a, b, c, d, extra, first, second]) => {
    const p = only(
      [a, b]
        .flatMap((load) => [c, d].map((n) => ({ load, n })))
        .filter(({ load, n }) => {
          const base = nearest(load, 100);
          return (
            nearest(n, 10) * base === first &&
            nearest(n + extra, 10) * base === second
          );
        }),
    );
    return proof(
      "처음 " + m(p.n) + "대, 한 대에 " + m(p.load) + "개",
      m(p.load),
      m(second),
      m(p.n),
    );
  },
  "estimate-budget-max": ([per, first, last, min, max, cap]) => {
    const cost = nearest(per, 100);
    const k = range(first, last)
      .reverse()
      .find(
        (n) =>
          n * per <= cap &&
          min <= cost * nearest(n, 10) &&
          cost * nearest(n, 10) <= max,
      );
    requireCondition(k !== undefined);
    return proof(
      m(k) + "세트, 약 " + m(cost * nearest(k, 10)) + "개",
      m(cost),
      multiply(per, k),
      multiply(cost, nearest(k, 10)),
    );
  },
  "loose-and-tens": ([bands, loose, size]) => {
    const total = bands * 10 + loose;
    const q = pack(bands * 10, size).q;
    return proof(
      m(q) + "꾸러미, " + m(total - size * q) + "장",
      m(size / 10),
      multiply(size / 10, q),
      m(total - size * q),
    );
  },
  "same-quotient-loss": ([stock, size]) => {
    const { q, r } = pack(stock, size);
    return proof(
      "최대 " + m(r) + "개, 한 개 더 늦으면 " + m(q - 1) + "상자",
      m(Math.trunc(stock / 10)),
      minus(stock, size * q),
      multiply(size, q - 1),
    );
  },
  "joined-parcels": ([first, second, size]) => {
    const a = pack(first, size),
      b = pack(second, size),
      together = pack(first + second, size);
    return proof(
      "따로 " +
        m(a.q + b.q) +
        "상자, 한곳에서 " +
        m(together.q) +
        "상자, " +
        m(together.r) +
        "장 남음",
      multiply(size, a.q),
      plus(a.r, b.r),
      m(together.r),
    );
  },
  "rescued-label": ([size, q, r, sentSize, sent]) => {
    const total = size * q + sentSize * sent + r;
    const boxes = pack(total, size);
    return proof(
      "처음 " +
        m(total) +
        "권, " +
        m(boxes.q) +
        "상자와 낱권 " +
        m(boxes.r) +
        "권",
      multiply(size, q),
      multiply(sentSize, sent),
      minus(total, boxes.q * size),
    );
  },
  "tens-remainder-codes": ([first, q, second, r2, third, r3]) => {
    const n = only(
      range(q * first, (q + 1) * first - 1).filter(
        (n) => n % 10 === 0 && n % second === r2 && n % third === r3,
      ),
    );
    return proof(m(n) + "개", multiply(first, q + 1), m(n), m(n));
  },
  "maximum-balanced-load": ([a, b, da, db, limit]) => {
    const n = range(0, limit).find(
      (n) => pack(a - 10 * n, da).q === pack(b + 10 * n, db).q,
    );
    requireCondition(n !== undefined);
    const quota = pack(a - 10 * n, da).q;
    return proof(
      m(n) + "묶음, 각각 " + m(quota) + "개",
      m(pack(a, da).q),
      m(n - 1),
      minus(a, n * 10),
    );
  },
  "missing-row-piece": ([inside, outside, total]) => {
    const per = inside + outside;
    const q = only(
      range(1, total).filter((i) => inside * i + outside * i === total),
    );
    return proof(m(q) + "줄", plus(inside, outside), divide(total, per), m(q));
  },
  "spare-seat-row": ([total, kept, size, first]) => {
    const rest = total - kept - size * first;
    requireCondition(rest % size === 0);
    return proof(
      m(rest / size) + "줄, " + m(rest) + "장",
      minus(total, kept),
      divide(total - kept, size),
      multiply(size, rest / size),
    );
  },
  "relay-lines": ([total, playersPer, game]) => {
    const initial = total / (playersPer + 1),
      players = initial * playersPer;
    requireCondition(Number.isInteger(players / game));
    return proof(
      "출발 " +
        m(initial) +
        "조, 선수 " +
        m(players) +
        "명, 경기 " +
        m(players / game) +
        "조",
      plus(playersPer, 1),
      minus(total, initial),
      divide(players, game),
    );
  },
  "interval-catalog": ([min, max, size, digit]) => {
    const n = only(
      range(min, max).filter((n) => n % size === 0 && n % 10 === digit),
    );
    const before = pack(min - 1, size).q;
    return proof(
      m(n) + "명, " + m(n / size) + "모둠",
      multiply(size, before),
      m(digit),
      divide(n, size),
    );
  },
  "digit-total-pairs": ([total, first, last, minimum, digitSum]) => {
    const d = only(
      range(first, last).filter((p) => {
        const { q, r } = pack(total, p);
        return r === 0 && q >= minimum && (p % 10) + (q % 10) === digitSum;
      }),
    );
    return proof(
      "정원 " + m(d) + "명, " + m(total / d) + "편대",
      pair(d, total / d),
      m(digitSum),
      multiply(d, total / d),
    );
  },
  "minimum-two-halls": ([start, a, b, cap]) => {
    const total = range(start, start + cap).find(
      (n) => n % a === 0 && n % b === 0,
    );
    requireCondition(total !== undefined);
    return proof(
      m(total - start) +
        "명 추가, 가 " +
        m(total / a) +
        "줄, 나 " +
        m(total / b) +
        "줄",
      m(total),
      m(total - a),
      minus(total, start),
    );
  },
  "spill-from-full": ([size, count, loss]) => {
    const stock = size * count - loss;
    const { q, r } = pack(stock, size);
    return proof(
      m(q) + "포장, " + m(r) + "개",
      m(loss),
      minus(size, loss),
      m(stock),
    );
  },
  "partial-cart": ([stock, size, tickets]) => {
    const { q, r } = pack(stock, size);
    const trips = Math.ceil(stock / size);
    const diff = tickets - trips;
    const message =
      diff > 0
        ? "표 " + m(diff) + "장 남음"
        : diff < 0
          ? "표 " + m(-diff) + "장 부족"
          : "표가 꼭 맞음";
    return proof(
      m(trips) + "회, 마지막 " + m(r) + "개, " + message,
      minus(stock, q * size),
      plus(q, 1),
      message,
    );
  },
  "minimum-move": ([a, b, size]) => {
    const qa = pack(a, size).q,
      qb = pack(b, size).q;
    const k = range(0, a).find(
      (k) => pack(a - k, size).q === qa && pack(b + k, size).q === qb + 1,
    );
    requireCondition(k !== undefined);
    return proof(
      m(k) + "개 이동, 가의 낱개 " + m(pack(a - k, size).r) + "개",
      minus(a, qa * size),
      minus(size, pack(b, size).r),
      minus(pack(a, size).r, k),
    );
  },
  "printed-slip": ([size, first, second, returned, current]) => {
    const before = pack(current - returned, size),
      after = pack(current, size);
    requireCondition(
      [first, second].includes(before.q) && [first, second].includes(before.r),
    );
    return proof(
      "전에는 몫 " +
        m(before.q) +
        ", 나머지 " +
        m(before.r) +
        ", 지금은 몫 " +
        m(after.q) +
        ", 나머지 " +
        m(after.r),
      minus(current, returned),
      m(before.q),
      minus(current, after.q * size),
    );
  },
  "remainder-exchange": ([a, b, da, db, limit]) => {
    const originalA = pack(a, da).q,
      originalB = pack(b, db).q;
    const moves = range(1, a).filter((n) => {
      const left = pack(a - n, da),
        right = pack(b + n, db);
      return (
        right.q === originalB + 2 &&
        left.q + right.q === originalA + originalB &&
        left.r >= limit
      );
    });
    requireCondition(moves.length > 0);
    return proof(
      m(moves[0]) + "개 이상 " + m(moves[moves.length - 1]) + "개 이하",
      m(originalB + 2),
      m(limit),
      m(moves[0]),
    );
  },
  "minimum-pack-waste": ([a, b, x, y, z, w, minimum]) => {
    const trials = [x, y, z, w].map((d) => {
      const l = pack(a, d),
        r = pack(b, d);
      return {
        d,
        count: l.q + r.q,
        gap: Math.max(l.r, r.r) - Math.min(l.r, r.r),
        remainders: pair(l.r, r.r),
      };
    });
    const candidates = trials.filter((p) => p.count >= minimum);
    const p = only(
      candidates.filter((p) => candidates.every((other) => other.gap >= p.gap)),
    );
    return proof(
      m(p.d) + "개들이 용기, 차 " + m(p.gap) + "개",
      m(p.count),
      p.remainders,
      m(p.gap),
    );
  },
  "biased-quotient": ([stock, size]) => {
    const q = estimate(stock, size);
    return proof(
      m(q) +
        "상자로 어림, " +
        (stock >= q * size ? "채울 수 있음" : "채울 수 없음"),
      m(nearest(stock, 100)),
      divide(nearest(stock, 100), nearest(size, 10)),
      multiply(size, q),
    );
  },
  "closer-stock-benchmark": ([stock, size, low, high]) => {
    const near = stock * 2 < low + high ? low : high,
      d = nearest(size, 10);
    return proof(
      "가위 수 " + m(near) + "개, 약 " + m(near / d) + "상자",
      m(d),
      m(near),
      divide(near, d),
    );
  },
  "minimum-reserve": ([a, b, da, db]) => {
    const reqA = estimate(a, da) * da,
      reqB = estimate(b, db) * db,
      reserve = reqA + reqB - a - b;
    return proof(
      "최소 " + m(reserve) + "그루, 나에서 가로 " + m(b - reqB) + "그루",
      m(estimate(a, da)),
      minus(b, reqB),
      minus(reqA - a, b - reqB),
    );
  },
  "estimate-splits": ([a, b, size]) => {
    const first = estimate(a, size) + estimate(b, size),
      second = estimate(a + b, size),
      actual = pack(a + b, size).q;
    const delta = Math.abs(first - actual) - Math.abs(second - actual);
    return proof(
      (delta < 0 ? "가" : "나") +
        "의 어림이 " +
        m(Math.abs(delta)) +
        "상자만큼 더 가깝다.",
      m(first),
      multiply(size, actual),
      m(Math.abs(delta)),
    );
  },
  "estimate-audit-grid": ([a, b, x, y, z, guessed, least]) => {
    const entry = only(
      [a, b]
        .flatMap((n) => [x, y, z].map((d) => ({ n, d, ...pack(n, d) })))
        .filter(
          ({ n, d, q, r }) =>
            estimate(n, d) === guessed && q < guessed && r >= least,
        ),
    );
    return proof(
      "재고 " +
        m(entry.n) +
        "개, 상자 크기 " +
        m(entry.d) +
        "개, " +
        m(entry.q) +
        "상자, " +
        m(entry.r) +
        "개 남음",
      pair(entry.n, entry.d),
      m(entry.r),
      minus(entry.n, entry.d * entry.q),
    );
  },
  "forecast-on-two-logs": ([a, b, qa, qb, lo, hi]) => {
    const minimum = range(lo, hi).find(
      (n) =>
        estimate(n, a) === qa &&
        estimate(n, b) === qb &&
        pack(n, a).q === qa &&
        pack(n, b).q === qb - 1,
    );
    requireCondition(minimum !== undefined);
    return proof(
      m(minimum) + "개",
      multiply(nearest(a, 10), qa),
      m(b * (qb - 1)),
      m(minimum),
    );
  },
};
