const empty = "없음";

export function stemRows(values: readonly number[]): string[][] {
  const stems = new Map<number, number[]>();
  for (const value of [...values].sort((a, b) => a - b)) {
    const stem = Math.floor(value / 10);
    const leaves = stems.get(stem) ?? [];
    leaves.push(value % 10);
    stems.set(stem, leaves);
  }
  return [...stems].map(([stem, leaves]) => [String(stem), leaves.join(" ")]);
}

export function leafFigure(headers: readonly string[], rows: string[][]) {
  return {
    version: "elem-1",
    kind: "table",
    headers: [...headers],
    align: headers.map((_, index) => (index % 2 ? "left" : "center")),
    rows,
  };
}

export function pairedRows(left: string[][], right: string[][]) {
  return Array.from({ length: Math.max(left.length, right.length) }, (_, i) => [
    ...(left[i] ?? [empty, empty]),
    ...(right[i] ?? [empty, empty]),
  ]);
}

export function readLeafColumns(
  figure: Record<string, unknown> | undefined,
  headers: readonly string[],
) {
  const expected = leafFigure(headers, []);
  if (
    figure?.version !== expected.version ||
    figure.kind !== expected.kind ||
    JSON.stringify(figure.headers) !== JSON.stringify(expected.headers) ||
    JSON.stringify(figure.align) !== JSON.stringify(expected.align) ||
    !Array.isArray(figure.rows) ||
    figure.rows.length < 1 ||
    figure.rows.length > 12 ||
    figure.rows.some(
      (row) => !Array.isArray(row) || row.length !== headers.length,
    )
  ) {
    throw Error("줄기와 잎 그림을 확인해야 합니다.");
  }
  const rows: unknown[][] = figure.rows;
  return Array.from({ length: headers.length / 2 }, (_, column) => {
    let lastStem = 0;
    let ended = false;
    const values: number[] = [];
    for (const row of rows) {
      const [stem, leaves] = row.slice(2 * column, 2 * column + 2);
      if (stem === empty && leaves === empty && headers.length > 2) {
        ended = true;
        continue;
      }
      if (
        ended ||
        typeof stem !== "string" ||
        !/^[1-9]\d?$/u.test(stem) ||
        typeof leaves !== "string" ||
        !/^\d(?: \d){0,8}$/u.test(leaves) ||
        Number(stem) <= lastStem
      )
        throw Error("줄기와 잎의 표기를 확인해야 합니다.");
      lastStem = Number(stem);
      const digits = leaves.split(" ").map(Number);
      if (
        digits.some((digit, index) => index > 0 && digit < digits[index - 1])
      ) {
        throw Error("잎은 작은 것부터 놓아야 합니다.");
      }
      values.push(...digits.map((digit) => 10 * lastStem + digit));
    }
    return values;
  });
}
