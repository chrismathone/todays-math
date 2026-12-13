import type { ConceptUnit } from "@/contracts/conceptAdmin.contract";

type Source = {
  unitCode: string;
  videoSha256: string;
  upload: { sha256: string } | null;
};
export const mismatch = (entry: Source) =>
  !!entry.upload && entry.upload.sha256 !== entry.videoSha256;
type Production = NonNullable<ConceptUnit["production"]>;
export function withProduction(
  units: ConceptUnit[],
  entries: readonly Source[] | null,
): ConceptUnit[] {
  if (entries === null) return units;
  const byCode = new Map<string, Production>();
  for (const item of entries) {
    const previous = byCode.get(item.unitCode);
    byCode.set(item.unitCode, {
      produced: true,
      uploaded: !!(previous?.uploaded || item.upload),
      mismatch: !!previous?.mismatch || mismatch(item),
    });
  }
  return units.map((u) => ({
    ...u,
    production: byCode.get(u.code) ?? {
      produced: false,
      uploaded: false,
      mismatch: false,
    },
  }));
}

export const unitLevel = (grade: string) =>
  grade.startsWith("초") ? "초등" : grade.startsWith("중") ? "중등" : "고등";
export const hasLectures = ({ lectures: c }: ConceptUnit) =>
  c.published + c.archived + c.draft > 0;

/** 같은 차시의 게시 강의가 여러 편이어도 ‘게시’ 한 차시다. */
export function unitStats(units: readonly ConceptUnit[]) {
  const registered = units.filter(hasLectures).length;
  return {
    total: units.length,
    produced: units.filter((u) => u.production?.produced).length,
    registered,
    empty: units.length - registered,
    uploaded: units.filter((u) => u.production?.uploaded).length,
    published: units.filter((u) => u.lectures.published > 0).length,
    mismatch: units.filter((u) => u.production?.mismatch).length,
  };
}
