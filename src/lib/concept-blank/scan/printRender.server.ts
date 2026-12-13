import "server-only";
import type { ScanIssuedLayout } from "@/contracts/conceptBlankScanIssued.contract";
import { printVariantBank } from "../printVariants";
import type { PrintDraft, RenderedPrintBatch } from "./printBatch";
import { matchScanLayout } from "./layout";
import { measureIssuedScanArtifact } from "./paperPage.server";
import { prepareScanPaper } from "./paper.server";
import { SCAN_QR_TOLERANCE_MM } from "./registration";
import { ScanPaperError } from "./renderQueue";

type PreparedPaper = Awaited<ReturnType<typeof prepareScanPaper>>;

/** 같은 글꼴과 CSS로 여러 부를 한 번에 잰다. 서버에서만 만든 지면 배열이며 손님이 HTML을 보내지 않는다. */
export async function measurePrintCopies(
  papers: PreparedPaper[],
): Promise<ScanIssuedLayout[]> {
  const layouts: ScanIssuedLayout[] = [];
  let index = 0;
  while (index < papers.length) {
    const start = index,
      base = papers[start].artifact;
    let length = 0;
    do {
      length += papers[index++].artifact.pages.length;
    } while (
      index < papers.length &&
      length + papers[index].artifact.pages.length <= 160
    );
    const group = papers.slice(start, index);
    const pages = group.flatMap(({ artifact }) => artifact.pages);
    const inventory = group.flatMap(({ artifact, snapshot }) =>
      artifact.pages.map((p) =>
        p.part === "key" ? null : snapshot.pages[p.number - 1],
      ),
    );
    const measured = await measureIssuedScanArtifact(
      { ...base, pages },
      inventory,
    );
    if (measured.overflow.some((px) => px > 1))
      throw new ScanPaperError(
        "지면이 넘칩니다. 문항 수를 줄여 다시 인쇄해 주세요.",
      );
    let offset = 0;
    for (const { artifact, snapshot } of group) {
      const next = offset + artifact.pages.length;
      layouts.push(
        matchScanLayout(snapshot, {
          version: 1,
          pages: measured.layout.pages.slice(offset, next),
        }),
      );
      offset = next;
    }
  }
  return layouts;
}

function sameCoordinates(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number")
    return Math.abs(a - b) <= 0.001;
  if (a && b && typeof a === "object" && typeof b === "object")
    return Object.entries(a).every(([key, value]) =>
      sameCoordinates(value, (b as Record<string, unknown>)[key]),
    );
  return a === b;
}

/** 최초 발행과 모든 부의 쪽·표식·QR·문항·번호·답 칸이 원래 지면의 0.001 mm 안이어야 한다. */
export function checkPrintCoordinates(
  original: ScanIssuedLayout,
  current: ScanIssuedLayout,
) {
  if (
    original.pages.length !== current.pages.length ||
    !sameCoordinates(original.pages, current.pages)
  )
    throw new ScanPaperError(
      "지면 머리와 답 칸의 위치가 달라졌습니다. 제목과 학생·반 이름 길이를 확인해 주세요.",
    );
  for (const page of current.pages) {
    if (page.part === "key") continue;
    const { qr, classBox, slots } = page;
    if (
      !qr ||
      !classBox ||
      slots.some((s) => s.box.y < qr.y + qr.height + SCAN_QR_TOLERANCE_MM)
    )
      throw new ScanPaperError(
        "학생 정보와 답 칸을 분리할 수 없어 발행하지 않았습니다.",
      );
  }
}

/** 같은 문제를 여러 장 내더라도 QR은 매 부·매 쪽 다르다. 교사용 채점표는 문제 묶음당 하나만 그린다. */
export async function renderPrintBatch(
  draft: PrintDraft,
  origin: string,
  measure = measurePrintCopies,
): Promise<RenderedPrintBatch> {
  const { selection, variants } = draft;
  const input = (index: number) => ({
    origin,
    selection,
    id: draft.versions[index].id,
    variant: variants,
    bank: printVariantBank(
      draft.bank,
      selection.sections,
      draft.versions[index].order,
    ),
  });
  const originals: PreparedPaper[] = [],
    copies: PreparedPaper[] = [];
  for (const [i] of draft.versions.entries())
    originals.push(await prepareScanPaper(input(i)));
  for (const [i, copy] of draft.copies.entries()) {
    copies.push(
      await prepareScanPaper({
        ...input(copy.version - 1),
        assignmentId: copy.id,
        identity: copy.identity,
        studentOnly: i >= draft.versions.length,
      }),
    );
  }
  const layouts = await measure([...originals, ...copies]);
  const issued = layouts.slice(originals.length);
  for (const [i, { version }] of draft.copies.entries()) {
    const reference = layouts[version - 1];
    const pages =
      i < originals.length
        ? reference.pages
        : reference.pages.filter((p) => p.part === "student");
    checkPrintCoordinates({ ...reference, pages }, issued[i]);
    if (
      copies[i].snapshot.bankFingerprint !==
      originals[version - 1].snapshot.bankFingerprint
    )
      throw new ScanPaperError("배정 지면과 문항이 달라졌습니다.");
  }
  return {
    issues: draft.versions.map((_, i) => ({ ...copies[i], layout: issued[i] })),
    copies: copies.map((c) =>
      c.artifact.pages.filter((p) => p.part === "student"),
    ),
  };
}
