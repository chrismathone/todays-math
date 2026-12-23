/** 셀(차시 × 난도 × 형식)마다 몇 문항을 더할지. 순수 계산. */
export type Cell = {
  key: string;
  grade: string;
  current: number;
  /** 이 셀에 새로 낼 수 있는 문항 수 */
  capacity: number;
};
export const THIN = 10;

/**
 * 1) 모든 셀을 두 배로, 그래도 10 이 안 되면 10 까지. 2) 넘친 만큼은 큰 셀에서 고르게 덜고,
 * 3) 모자란 만큼은 같은 학년 → 전체 순으로 여유 있는 셀에 돌린다. 합은 여유가 되는 한 정확히 `total`.
 */
export function allocate(cells: readonly Cell[], total: number) {
  const floor = new Map<string, number>();
  const add = new Map<string, number>();
  for (const c of cells) {
    const lift = Math.min(c.capacity, Math.max(0, THIN - c.current));
    floor.set(c.key, lift);
    add.set(c.key, Math.min(c.capacity, Math.max(lift, c.current)));
  }
  const sum = () => [...add.values()].reduce((a, b) => a + b, 0);
  /** 한 번에 하나씩 옮기되, 두 배에 견준 비율이 가장 치우친 셀부터. */
  const step = (list: readonly Cell[], count: number, sign: 1 | -1) => {
    let left = count;
    while (left > 0) {
      const open = list.filter((c) =>
        sign > 0
          ? add.get(c.key)! < c.capacity
          : add.get(c.key)! > floor.get(c.key)!,
      );
      if (!open.length) break;
      const ratio = (c: Cell) => add.get(c.key)! / Math.max(1, c.current);
      open.sort(
        (a, b) => sign * (ratio(a) - ratio(b)) || (a.key < b.key ? -1 : 1),
      );
      // 뒤쪽 절반은 다음 바퀴에 — 비율이 비슷해지도록 앞에서부터 덜고 채운다.
      for (const c of open.slice(0, Math.max(1, open.length >> 1))) {
        if (!left) break;
        add.set(c.key, add.get(c.key)! + sign);
        left -= 1;
      }
    }
    return left;
  };
  const over = sum() - total;
  if (over > 0) step(cells, over, -1);
  else if (over < 0) {
    const grades = [...new Set(cells.map((c) => c.grade))];
    for (const grade of grades) {
      const mine = cells.filter((c) => c.grade === grade);
      const want = mine.reduce((n, c) => n + c.current, 0);
      const have = mine.reduce((n, c) => n + add.get(c.key)!, 0);
      if (want > have) step(mine, Math.min(want - have, total - sum()), 1);
    }
    step(cells, total - sum(), 1);
  }
  return add;
}
