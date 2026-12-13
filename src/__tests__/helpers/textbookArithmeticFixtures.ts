/** Vary the operation tree and the location of a missing operand. Different
 * numbers alone must not supply a test with an entire lesson of questions. */
export function distinctArithmetic(index: number, offset = 0) {
  if (index < 0 || index >= 32) throw new Error("Unsupported fixture");
  const operands = [521 + offset, 167, 121, 105];
  const operator = (i: number) => (index & (1 << (i - 1)) ? "-" : "+");
  const expression = (values: Array<string | number>) =>
    values.map((v, i) => (i ? ` ${operator(i)} ${v}` : String(v))).join("");
  const value = operands.reduce((v, x, i) =>
    operator(i) === "+" ? v + x : v - x,
  );
  const solution = `$${expression(operands)}=${value}$ 이다.`;
  const missing = Math.floor(index / 8);
  if (missing === 0)
    return {
      content: `$${expression(operands)}$을 계산하시오.`,
      answer: String(value),
      solution,
    };
  const i = missing - 1;
  const blank = operands.map((n, j) => (j === i ? "\\square" : n));
  return {
    content: `$${expression(blank)}=${value}$에서 $\\square$ 안에 알맞은 수를 구하시오.`,
    answer: String(operands[i]),
    solution,
  };
}
