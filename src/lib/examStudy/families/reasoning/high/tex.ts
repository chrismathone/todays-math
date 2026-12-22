/** 고등 서술형의 지면 표기. 수학 판단은 하지 않고 정해진 값을 글자로만 바꾼다. */
export type Frac = { readonly n: number; readonly d: number };
export function frac(n: number, d = 1): Frac {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0)
    throw Error("유리수 범위 오류");
  let [x, y] = [Math.abs(n), Math.abs(d)];
  while (y) [x, y] = [y, x % y];
  const g = (x || 1) * Math.sign(d);
  return { n: n / g || 0, d: d / g };
}
export const add = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const mul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
export const less = (a: Frac, b: Frac) => a.n * b.d < b.n * a.d;

export function num({ n, d }: Frac): string {
  return d === 1
    ? String(n)
    : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`;
}
/** 문자나 괄호 앞의 계수. 1은 쓰지 않고 -1은 부호만 쓴다. */
export function lead(v: Frac): string {
  if (v.d === 1 && Math.abs(v.n) === 1) return v.n < 0 ? "-" : "";
  return num(v);
}
/** 차수가 높은 항부터 계수를 받는다. */
export function poly(coefficients: readonly Frac[], symbol = "x"): string {
  const top = coefficients.length - 1;
  let out = "";
  coefficients.forEach((c, i) => {
    if (!c.n) return;
    const degree = top - i;
    const body = degree
      ? lead(c) + symbol + (degree > 1 ? `^${degree}` : "")
      : num(c);
    out += out && !body.startsWith("-") ? `+${body}` : body;
  });
  return out || "0";
}
export const integers = (...values: number[]) => values.map((v) => frac(v));
/** x에서 r을 뺀 일차식. r이 0이면 괄호 없이 x만 쓴다. */
export const minus = (r: number) =>
  r === 0 ? "x" : `(x${r < 0 ? "+" : "-"}${Math.abs(r)})`;

export type Matrix = readonly [Frac, Frac, Frac, Frac];
export const matrix = (cells: readonly string[]) =>
  `\\begin{pmatrix}${cells[0]}&${cells[1]}\\\\${cells[2]}&${cells[3]}\\end{pmatrix}`;
export const matrixOf = (m: Matrix) => matrix(m.map(num));

/** 문자에 정수를 곱한 항. 0이면 "0"이고, 이어 붙일 때는 빈 글이다. */
export const term = (c: number, s: string) =>
  c === 0 ? "0" : c === 1 ? s : c === -1 ? `-${s}` : `${c}${s}`;
export const plusTerm = (c: number, s: string) =>
  c === 0 ? "" : c > 0 ? `+${term(c, s)}` : term(c, s);
/** cx+dy+k 꼴의 성분 */
export function linear(x: number, y: number, k = 0): string {
  const letters = [
    ...(x ? [term(x, "x")] : []),
    ...(y ? [term(y, "y")] : []),
    ...(k ? [String(k)] : []),
  ];
  return letters.join("+").replaceAll("+-", "-") || "0";
}

/** 괄호로 끝나는 식에 붙는 조사. 공용 교정기는 이런 식의 끝소리를 정하지 않으므로 여기서
 * 읽는 대로 붙인다. `(x-3)`은 «삼», `(x-1)^2`은 «제곱», 문자는 받침이 없다. */
export function josa(tex: string, pair: "을를" | "은는" | "이가" | "으로로") {
  const end = /(\^)?([0-9a-zA-Z])[)}]*$/.exec(tex);
  if (!end) throw Error(`조사를 정할 수 없습니다. ${tex}`);
  const rieul = !end[1] && "178".includes(end[2]);
  const closed = Boolean(end[1]) || rieul || "036".includes(end[2]);
  if (pair === "으로로") return `$${tex}$${closed && !rieul ? "으로" : "로"}`;
  return `$${tex}$${pair[closed ? 0 : 1]}`;
}

/** 경계 셋과 그 사이에서 정해진 개수를, 개수마다 묶은 범위로 쓴다. */
export function countRegions(
  symbol: string,
  breaks: readonly Frac[],
  /** 구간, 경계, 구간, … 의 차례 */
  counts: readonly number[],
): { count: number; range: string }[] {
  if (counts.length !== 2 * breaks.length + 1) throw Error("구간 개수 오류");
  const runs: { from: number; to: number; count: number }[] = [];
  counts.forEach((count, i) => {
    const last = runs.at(-1);
    if (last?.count === count) last.to = i;
    else runs.push({ from: i, to: i, count });
  });
  const edge = (i: number) => num(breaks[(i - 1) / 2]);
  const write = ({ from, to }: { from: number; to: number }) => {
    if (from === to && from % 2) return `$${symbol}=${edge(from)}$`;
    const left =
      from === 0 ? "" : from % 2 ? `${edge(from)}\\le ` : `${edge(from - 1)}<`;
    const last = to === counts.length - 1;
    const right = last ? "" : to % 2 ? `\\le ${edge(to)}` : `<${edge(to + 1)}`;
    if (!left) return `$${symbol}${right}$`;
    if (!right)
      return `$${symbol}${from % 2 ? "\\ge " : ">"}${from % 2 ? edge(from) : edge(from - 1)}$`;
    return `$${left}${symbol}${right}$`;
  };
  return [...new Set(counts)]
    .sort((a, b) => b - a)
    .map((count) => ({
      count,
      range: runs
        .filter((r) => r.count === count)
        .map(write)
        .join(" 또는 "),
    }));
}
