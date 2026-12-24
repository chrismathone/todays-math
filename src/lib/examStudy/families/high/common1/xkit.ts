/**
 * 공통수학1 확장 판(`x0*.ts`)이 함께 쓰는 작은 도구. 공용 틀(`more.ts` · `spec.ts` · `family.ts`)은 고치지 않고,
 * 확장 판의 `more` 목록을 감싸 늘린 문항의 글만 손질한다.
 */
import type { HighCase, More } from "../spec";

/** 한글 낱자에 받침이 있는가 */
const batchim = (ch: string) => {
  const c = ch.charCodeAt(0) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 !== 0;
};
/**
 * 갈래 이름의 «…이/가 양수» 조사를 앞 낱자의 받침에 맞춘다. 공개한 유형의 `sign(v, "더한 수")`는 «더한 수이
 * 양수»처럼 늘 «이»를 붙인다(공개한 판의 메타데이터는 그대로 두고 늘린 판에서만 고친다).
 */
export const branchJosa = (branch: string) =>
  branch.replace(/([가-힣])[이가] (?=양수|음수|0)/g, (_, ch: string) => `${ch}${batchim(ch) ? "이" : "가"} `);

/** 늘린 판의 모든 유형에서 풀이 함수가 낸 갈래 이름의 조사를 맞춘다(그 유형의 `patch` 뒤에). */
export function josaBranches(more: Record<string, More<never>>): Record<string, More<never>> {
  return Object.fromEntries(
    Object.entries(more).map(([key, m]) => {
      const own = m.patch as ((item: HighCase, ...a: unknown[]) => HighCase) | undefined;
      const patch = (item: HighCase, ...a: unknown[]) => {
        const out = own ? own(item, ...a) : item;
        return { ...out, branch: branchJosa(out.branch) };
      };
      return [key, { ...m, patch } as unknown as More<never>];
    }),
  );
}

/** 수 뒤의 조사 «을/를»(끝자리의 읽는 소리로 가른다: 0 영 · 1 일 · 3 삼 · 6 육 · 7 칠 · 8 팔에 받침) */
export const eulOf = (v: number) => ([0, 1, 3, 6, 7, 8].includes(Math.abs(v) % 10) ? "을" : "를");
/** 수 뒤의 조사 «으로/로»(0 영 · 3 삼 · 6 육은 «으로», ㄹ 받침인 1 · 7 · 8과 받침 없는 수는 «로») */
export const roOf = (v: number) => ([0, 3, 6].includes(Math.abs(v) % 10) ? "으로" : "로");
/** 수 뒤의 조사 «이/가» */
export const iOf = (v: number) => ([0, 1, 3, 6, 7, 8].includes(Math.abs(v) % 10) ? "이" : "가");
