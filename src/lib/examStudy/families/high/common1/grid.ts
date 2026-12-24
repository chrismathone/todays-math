/** 확장 판의 후보를 세는 도구. 난수를 쓰지 않는다. */
import { sha256 } from "../../../identity";

/** 축마다의 값을 모두 짝지은 후보. 앞 축부터 사전순이다. */
export function grid<const T extends readonly (readonly unknown[])[]>(
  ...axes: T
): { -readonly [K in keyof T]: T[K][number] }[] {
  let out: unknown[][] = [[]];
  for (const axis of axes)
    out = out.flatMap((head) => axis.map((v) => [...head, v]));
  return out as { -readonly [K in keyof T]: T[K][number] }[];
}
/**
 * 정해진 차례로 섞는다. 같은 후보는 언제나 같은 자리에 온다. 사전순 그대로 세면 앞 축의 값이 같은 후보가
 * 몰려 뽑히므로, 후보의 글로 만든 지문의 차례를 쓴다.
 */
export const spread = <T>(list: Iterable<T>, salt = ""): T[] =>
  [...list]
    .map((v) => [sha256([salt, v]), v] as const)
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([, v]) => v);
/** a 이상 b 이하의 정수 */
export const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** 절댓값이 1 이상 k 이하인 정수 */
export const nonzero = (k: number) =>
  span(-k, k).filter((v) => v !== 0);
