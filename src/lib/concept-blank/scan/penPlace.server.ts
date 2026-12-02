import "server-only";
import sharp from "sharp";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import type {
  ScanMarkupNote,
  ScanNotePlace,
} from "@/contracts/conceptBlankScanMarkup.contract";
import { scanRegistrationSchema } from "@/contracts/conceptBlankScanPhoto.contract";
import { findScanPenRows, placeScanNotes } from "./penPlace";

/**
 * 채점 때 한 쪽의 첨삭들에 사진 위 자리를 준다(H1 «빨간 펜»).
 * 펴진(matched) 사진만 · 실패하면 전부 null — 채점과 첨삭 저장은 그대로 간다.
 */
export async function placeScanPageNotes(input: {
  photo: { registration: unknown; bytes: () => Promise<Buffer> };
  layout: ScanLayoutPage | undefined;
  notes: readonly ScanMarkupNote[];
  /** 칸 id → 원 판독 글(인용을 찾은 그 글) */
  texts: ReadonlyMap<string, string>;
}): Promise<(ScanNotePlace | null)[]> {
  const none = input.notes.map(() => null);
  const registration = scanRegistrationSchema.safeParse(
    input.photo.registration,
  );
  if (
    !input.notes.length ||
    !input.layout ||
    !registration.success ||
    registration.data.status !== "matched"
  )
    return none;
  const { data, info } = await sharp(await input.photo.bytes())
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const gray = {
    width: info.width,
    height: info.height,
    data: new Uint8Array(data.buffer, data.byteOffset, data.length),
  };
  const places: (ScanNotePlace | null)[] = [...none];
  const bySlot = new Map<string, number[]>();
  input.notes.forEach((note, index) =>
    bySlot.set(note.slotId, [...(bySlot.get(note.slotId) ?? []), index]),
  );
  for (const [slotId, indexes] of bySlot) {
    const slot = input.layout.slots.find((s) => s.slotId === slotId);
    const text = input.texts.get(slotId);
    if (!slot || !text) continue;
    const rows = findScanPenRows(gray, slot.box);
    placeScanNotes({
      box: slot.box,
      rows,
      text,
      notes: indexes.map((i) => input.notes[i]),
    }).forEach((place, k) => (places[indexes[k]] = place));
  }
  return places;
}
