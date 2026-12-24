/**
 * 과정만 틀리고 답은 같은 흔한 오류(«밝히지 않았다» · «확인하지 않았다»)에 «답이 맞아도 이 기준의 점수를 주지
 * 않는다»를 붙인다(HC10110 · 10111 마지막 확인 뒤 총괄). 공개한 판의 글은 그대로 두고, 늘린 판의 손질(`patch`)
 * 뒤에 한 번 더 고친다.
 */
import type { More } from "../spec";
import type { HighCase } from "../spec";
import { retext } from "../more";

export const PROCESS_ONLY = "(답이 맞아도 이 기준의 점수를 주지 않는다)";
/** 문장 끝의 «.» 앞에 표지를 붙인 글 */
export const processOnly = (sentence: string) =>
  sentence.endsWith(PROCESS_ONLY) || sentence.endsWith(`${PROCESS_ONLY}.`)
    ? sentence
    : `${sentence.replace(/\.$/, "")}${PROCESS_ONLY}.`;

/** `keys`의 늘린 판에서, 적은 문장을 표지를 붙인 글로 바꾼다. */
export function markProcessOnly(
  all: Record<string, More<never>>,
  marks: Readonly<Record<string, readonly string[]>>,
): Record<string, More<never>> {
  return Object.fromEntries(
    Object.entries(all).map(([k, m]) => {
      const list = marks[k];
      if (!list) return [k, m];
      const p = m.patch as
        ((item: HighCase, ...a: unknown[]) => HighCase) | undefined;
      return [
        k,
        {
          ...m,
          patch: (item: HighCase, ...a: unknown[]) =>
            list.reduce(
              (out, s) => retext(out, s, processOnly(s)),
              p ? p(item, ...a) : item,
            ),
        } as unknown as More<never>,
      ];
    }),
  );
}
