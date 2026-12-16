/** A product of prime powers for the calculations shown in the model solution. */
export function primeProduct(value: number) {
  const powers = [];
  for (let prime = 2; prime <= value; prime++) {
    let exponent = 0;
    while (value % prime === 0) {
      value /= prime;
      exponent++;
    }
    if (exponent > 0)
      powers.push(exponent === 1 ? String(prime) : `${prime}^{${exponent}}`);
  }
  return powers.join("\\times") || "1";
}
