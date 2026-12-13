export const section = "2-1-3 수의 범위를 알고 문제 해결하기";

export type Lower = "이상" | "초과";
export type Upper = "이하" | "미만";

export function limits(a: number, from: Lower, b: number, to: Upper) {
  const first = a + Number(from === "초과");
  const last = b - Number(to === "미만");
  const low = from === "초과" ? `$${a}+1=${first}$` : `$${a}$`;
  const high = to === "미만" ? `$${b}-1=${last}$` : `$${b}$`;
  const reason = `$${a}$ ${from}이므로 $${a}$을 ${from === "초과" ? "빼고" : "포함하고"}, $${b}$ ${to}이므로 $${b}$을 ${to === "미만" ? "뺀다" : "포함한다"}.`;
  return { first, last, low, high, reason };
}
