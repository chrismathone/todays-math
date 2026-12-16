import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { TextbookExchange } from "@/contracts/textbookExchange.contract";
import { lectureQrPolicy } from "../lectureChecks";

/** Reserve the printed QR footprint before actual targets exist. These targets stay in memory. */
export function withMeasurementQrs(
  exchange: TextbookExchange,
  origin: string,
): TextbookExchange {
  const { skipItems, skipConcepts } = lectureQrPolicy(exchange);
  const editionId = exchange.edition.editionId;
  const target = (key: string) => {
    const slug = createHash("sha256").update(key).digest("hex").slice(0, 20);
    return {
      editionId,
      qrTargetId: randomUUID(),
      slug,
      url: `${origin}/q/${slug}`,
    };
  };
  const savedItems = new Map(exchange.qrTargets.map((qr) => [qr.itemId, qr]));
  const savedConcepts = new Map(
    exchange.conceptQrTargets?.map((qr) => [qr.conceptKey, qr]),
  );
  const qrTargets: TextbookExchange["qrTargets"] = [];
  const items = exchange.items.map((item) => {
    if (skipItems.has(item.itemId)) return item;
    const qr = savedItems.get(item.itemId) ?? {
      ...target(item.itemId),
      itemId: item.itemId,
    };
    qrTargets.push(qr);
    return { ...item, qrTargetId: qr.qrTargetId };
  });
  const conceptQrTargets = exchange.conceptIntegration?.concepts.flatMap(
    (concept) =>
      concept.sectionKey === null || skipConcepts.has(concept.conceptKey)
        ? []
        : [
            savedConcepts.get(concept.conceptKey) ?? {
              ...target(concept.conceptKey),
              conceptKey: concept.conceptKey,
            },
          ],
  );
  return {
    ...exchange,
    items,
    qrTargets,
    ...(conceptQrTargets?.length ? { conceptQrTargets } : {}),
  };
}
