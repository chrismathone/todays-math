export const sum = (xs: number[]) => xs.reduce((s, v) => s + v, 0);
export const set = (xs: number[]) => "\\{" + xs.join(", ") + "\\}";
export function differs(ans: number, printed: number[], wrong: number[]) {
  if (!Number.isInteger(ans) || ans <= 0 || printed.includes(ans))
    return "답의 범위";
  return wrong.includes(ans) ? "수량을 잘못 읽어도 같은 답" : false;
}
